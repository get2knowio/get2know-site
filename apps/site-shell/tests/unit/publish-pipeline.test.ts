import {
  createPublishPipeline,
  timeoutFromEnv,
  type PipelineLogger,
  type SpawnedProcess,
} from '@/lib/build/publish-pipeline';
import { EXIT_LIVE_WITH_WARNING, EXIT_STOPPED } from '@/lib/site-update/report';
import { summarizePublishStatus } from '@/lib/build/publish-status';

/**
 * A single hung `next build` disabled publishing for 2.5 days (#63): the old
 * `building` boolean was cleared only by the child's `exit` event, so a child
 * that never exited pinned it true and every later publish hit a silent early
 * return. These tests pin the three ways that used to happen — a hang, a spawn
 * that errors, and a child that ignores SIGTERM — and the log line whose
 * absence made the outage invisible.
 */

class FakeChild implements SpawnedProcess {
  readonly pid = 4242;
  private exitListeners: ((code: number | null, signal: NodeJS.Signals | null) => void)[] = [];
  private errorListeners: ((err: Error) => void)[] = [];
  /** Set when the harness decides this child obeys signals. */
  respondsToSigterm = true;

  on(event: 'exit', listener: (code: number | null, signal: NodeJS.Signals | null) => void): this;
  on(event: 'error', listener: (err: Error) => void): this;
  on(event: 'error' | 'exit', listener: (...args: never[]) => void): this {
    if (event === 'exit') {
      this.exitListeners.push(listener as unknown as (typeof this.exitListeners)[number]);
    } else {
      this.errorListeners.push(listener as unknown as (typeof this.errorListeners)[number]);
    }
    return this;
  }

  exit(code: number | null, signal: NodeJS.Signals | null = null): void {
    for (const listener of this.exitListeners) listener(code, signal);
  }

  fail(err: Error): void {
    for (const listener of this.errorListeners) listener(err);
  }
}

interface Harness {
  children: { script: string; child: FakeChild; detached: boolean }[];
  signals: { pid: number; signal: NodeJS.Signals }[];
  logger: PipelineLogger & { lines: string[] };
}

function harness(): Harness {
  const lines: string[] = [];
  return {
    children: [],
    signals: [],
    logger: {
      lines,
      log: (m) => lines.push(m),
      warn: (m) => lines.push(m),
      error: (m) => lines.push(m),
    },
  };
}

function build(h: Harness, overrides: Record<string, unknown> = {}) {
  return createPublishPipeline({
    spawn: (_command, args, options) => {
      const child = new FakeChild();
      h.children.push({ script: args[1] ?? '', child, detached: options.detached });
      return child;
    },
    kill: (pid, signal) => {
      h.signals.push({ pid, signal });
      const target = h.children.at(-1);
      if (signal === 'SIGTERM' && target?.child.respondsToSigterm) {
        target.child.exit(null, 'SIGTERM');
      }
    },
    cwd: '/app',
    env: process.env,
    now: () => Date.now(),
    logger: h.logger,
    buildTimeoutMs: 60_000,
    deployTimeoutMs: 30_000,
    killGraceMs: 10_000,
    ...overrides,
  });
}

/** Indexed access is `| undefined` under noUncheckedIndexedAccess. */
function spawned(h: Harness, index: number): { script: string; child: FakeChild } {
  const entry = h.children[index];
  if (!entry) throw new Error(`expected a spawned child at index ${index}`);
  return entry;
}

const flush = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

describe('publish pipeline', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-09-03T12:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('runs deploy only after a successful build', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request('posts/hello published');
    expect(h.children).toHaveLength(1);
    expect(spawned(h, 0).script).toBe('build:static');

    spawned(h, 0).child.exit(0);
    await flush();

    expect(h.children).toHaveLength(2);
    expect(spawned(h, 1).script).toBe('deploy-static');
  });

  it('leaves the live site alone when the build fails', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request();
    spawned(h, 0).child.exit(1);
    await flush();

    expect(h.children).toHaveLength(1);
    expect(h.logger.lines.join('\n')).toContain('live site left unchanged');
    expect(pipeline.status().state).toBe('idle');
  });

  it('spawns detached so the whole process group can be signalled', () => {
    const h = harness();
    build(h).request();
    expect(h.children[0]?.detached).toBe(true);
  });

  it('kills a hung build and returns to a working state', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request('posts/first published');
    // The 2026-09-01 hang: compiled, then parked in epoll_wait forever.
    jest.advanceTimersByTime(60_000);
    await flush();

    // Negative pid — the group, not just the `npm` child, because the hang is
    // in the grandchild `next build`.
    expect(h.signals).toEqual([{ pid: -4242, signal: 'SIGTERM' }]);
    expect(pipeline.status().state).toBe('idle');
    expect(pipeline.status().lastRun?.outcome).toBe('timed-out');

    // The wedge is over: the next publish actually builds.
    pipeline.request('posts/second published');
    expect(h.children).toHaveLength(2);
    expect(spawned(h, 1).script).toBe('build:static');
  });

  it('escalates to SIGKILL and recovers when the child ignores SIGTERM', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request();
    spawned(h, 0).child.respondsToSigterm = false;

    jest.advanceTimersByTime(60_000);
    await flush();
    expect(pipeline.status().state).toBe('running');

    jest.advanceTimersByTime(10_000);
    await flush();

    expect(h.signals).toEqual([
      { pid: -4242, signal: 'SIGTERM' },
      { pid: -4242, signal: 'SIGKILL' },
    ]);
    // Settled without an `exit` event — an unkillable child must not hold the
    // pipeline shut, which is the entire point of #63.
    expect(pipeline.status().state).toBe('idle');
    expect(pipeline.status().lastRun?.outcome).toBe('timed-out');

    pipeline.request();
    expect(h.children).toHaveLength(2);
  });

  it('does not wedge when spawn emits an error instead of exiting', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request();
    spawned(h, 0).child.fail(Object.assign(new Error('spawn npm ENOENT'), { code: 'ENOENT' }));
    await flush();

    expect(pipeline.status().state).toBe('idle');
    expect(pipeline.status().lastRun?.outcome).toBe('spawn-error');

    pipeline.request();
    expect(h.children).toHaveLength(2);
  });

  it('does not wedge when spawn throws synchronously', async () => {
    const h = harness();
    let throwOnce = true;
    const pipeline = createPublishPipeline({
      spawn: (_command, args, options) => {
        if (throwOnce) {
          throwOnce = false;
          throw new Error('EAGAIN');
        }
        const child = new FakeChild();
        h.children.push({ script: args[1] ?? '', child, detached: options.detached });
        return child;
      },
      kill: () => undefined,
      cwd: '/app',
      env: process.env,
      logger: h.logger,
    });

    pipeline.request();
    await flush();
    expect(pipeline.status().state).toBe('idle');

    pipeline.request();
    expect(h.children).toHaveLength(1);
  });

  it('names the in-flight build when it coalesces a publish', () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request('posts/first published');
    jest.advanceTimersByTime(30_000); // 30s into a 60s ceiling — watchdog unfired
    pipeline.request('projects/second published');

    const line = h.logger.lines.find((l) => l.includes('coalesced'));
    expect(line).toContain('projects/second published');
    expect(line).toContain('2026-09-03T12:00:00.000Z');
    expect(line).toContain('1 publish(es) now pending');
    expect(h.children).toHaveLength(1);
  });

  it('runs one rebuild for N publishes coalesced during a build', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request();
    pipeline.request();
    pipeline.request();
    expect(h.children).toHaveLength(1);

    spawned(h, 0).child.exit(0);
    await flush();
    spawned(h, 1).child.exit(0); // deploy
    await flush();

    // One rebuild, not three.
    expect(h.children.map((c) => c.script)).toEqual([
      'build:static',
      'deploy-static',
      'build:static',
    ]);
    expect(pipeline.status().queued).toBe(0);
  });

  it('reports a site the check refused as stopped, and sends nothing', async () => {
    const h = harness();
    const seen: string[] = [];
    const pipeline = build(h, {
      observer: {
        onWaiting: () => Promise.resolve(void seen.push('waiting')),
        onStart: () => Promise.resolve(void seen.push('started')),
        onFinish: (last: { outcome: string }) => Promise.resolve(void seen.push(last.outcome)),
      },
    });

    pipeline.request();
    await flush();
    spawned(h, 0).child.exit(EXIT_STOPPED);
    await flush();
    await flush();

    expect(h.children).toHaveLength(1);
    expect(seen).toEqual(['waiting', 'started', 'stopped']);
    expect(pipeline.status().state).toBe('idle');
  });

  it('counts a deploy as live when only its redirect rules failed', async () => {
    const h = harness();
    const pipeline = build(h);

    pipeline.request();
    spawned(h, 0).child.exit(0);
    await flush();
    spawned(h, 1).child.exit(EXIT_LIVE_WITH_WARNING);
    await flush();

    expect(pipeline.status().lastRun).toMatchObject({
      outcome: 'success',
      detail: 'the redirect rules did not update',
    });
  });

  it('keeps updating the site when its record cannot be written', async () => {
    const h = harness();
    const broken = () => Promise.reject(new Error('no database'));
    const pipeline = build(h, { observer: { onWaiting: broken, onStart: broken, onFinish: broken } });

    pipeline.request();
    await flush();
    await flush();
    spawned(h, 0).child.exit(0);
    await flush();

    expect(spawned(h, 1).script).toBe('deploy-static');
  });

  it('starts one update for changes made close together', async () => {
    const h = harness();
    const pipeline = build(h, { startDelayMs: 2_000 });

    pipeline.request('one');
    pipeline.request('two');
    expect(h.children).toHaveLength(0);

    await jest.advanceTimersByTimeAsync(2_000);
    expect(h.children).toHaveLength(1);
    expect(pipeline.status().queued).toBe(0);
  });
});

describe('timeoutFromEnv', () => {
  it('uses the override when it is a sane positive number', () => {
    expect(timeoutFromEnv({ T: '90000' }, 'T', 1_000)).toBe(90_000);
  });

  it('falls back rather than disabling the watchdog on a bad value', () => {
    expect(timeoutFromEnv({ T: '0' }, 'T', 1_000)).toBe(1_000);
    expect(timeoutFromEnv({ T: '-5' }, 'T', 1_000)).toBe(1_000);
    expect(timeoutFromEnv({ T: 'twenty minutes' }, 'T', 1_000)).toBe(1_000);
    expect(timeoutFromEnv({}, 'T', 1_000)).toBe(1_000);
  });
});

describe('summarizePublishStatus', () => {
  const idle = {
    state: 'idle' as const,
    step: null,
    runStartedAt: null,
    stepStartedAt: null,
    queued: 0,
    lastRun: null,
    lastSuccessAt: null,
  };

  it('distinguishes "nobody published lately" from a wedge', () => {
    const now = Date.parse('2026-09-03T12:00:00Z');

    expect(summarizePublishStatus(idle, now).stalled).toBe(false);
    expect(summarizePublishStatus(idle, now).summary).toContain('No publish has run');

    const wedged = summarizePublishStatus(
      {
        ...idle,
        state: 'running',
        step: 'build:static',
        runStartedAt: now - 56 * 60 * 60_000,
        queued: 7,
      },
      now,
    );
    expect(wedged.stalled).toBe(true);
    expect(wedged.summary).toContain('STALLED');
    expect(wedged.summary).toContain('7 publish(es)');
  });

  it('treats a normal in-flight build as healthy', () => {
    const now = Date.parse('2026-09-03T12:00:00Z');
    const report = summarizePublishStatus(
      { ...idle, state: 'running', step: 'build:static', runStartedAt: now - 4 * 60_000 },
      now,
    );
    expect(report.stalled).toBe(false);
    expect(report.runningForMs).toBe(4 * 60_000);
  });
});
