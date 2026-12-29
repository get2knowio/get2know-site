/**
 * publish-pipeline.ts (#63) — the watchdog'd runner behind the CMS publish hook.
 *
 * The hook used to guard concurrent publishes with a bare `building` boolean
 * cleared only by the child's `exit` event. When `next build` hung instead of
 * exiting (#64), that flag stayed true forever and EVERY later publish hit the
 * early return and was silently discarded — the live site sat 2.5 days stale
 * while authors kept publishing and nothing in the log said so.
 *
 * So the runner is built around one rule: a hung build costs one build, never
 * the pipeline. Every step is bounded by a watchdog, every exit path (exit,
 * error, timeout) routes through a single idempotent settle, and the state is
 * readable without shelling into the container (see endpoints/publish-status).
 *
 * Everything is injected — spawn, kill, clock, logger — so the timeout and
 * kill-escalation paths are unit-testable with fake timers and a child that
 * ignores SIGTERM.
 */

import { EXIT_LIVE_WITH_WARNING, EXIT_STOPPED } from '../site-update/report';

/** Healthy build measures ~4 minutes; this is a ceiling, not a target. */
export const DEFAULT_BUILD_TIMEOUT_MS = 20 * 60_000;
/** Upload + Amplify start-deployment; smaller job, smaller ceiling. */
export const DEFAULT_DEPLOY_TIMEOUT_MS = 15 * 60_000;
/** Grace between SIGTERM and SIGKILL on the process group. */
export const DEFAULT_KILL_GRACE_MS = 30_000;

/** `stopped`: the build worked, and the check refused to send it (spec 014). */
export type StepOutcome = 'success' | 'stopped' | 'failed' | 'timed-out' | 'spawn-error';

export interface StepRecord {
  step: string;
  outcome: StepOutcome;
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  detail?: string;
}

export interface PublishStatus {
  state: 'idle' | 'running';
  /** Step currently executing, and when the in-flight run started. */
  step: string | null;
  runStartedAt: number | null;
  stepStartedAt: number | null;
  /** Publishes coalesced into the next run. */
  queued: number;
  lastRun: StepRecord | null;
  lastSuccessAt: number | null;
}

export interface SpawnedProcess {
  readonly pid?: number | undefined;
  on(
    event: 'exit',
    listener: (code: number | null, signal: NodeJS.Signals | null) => void,
  ): unknown;
  on(event: 'error', listener: (err: Error) => void): unknown;
}

export interface SpawnOptionsLike {
  cwd: string;
  env: NodeJS.ProcessEnv;
  stdio: 'inherit';
  /**
   * Load-bearing. The hang is in the GRANDCHILD (`next build`), not the `npm`
   * child, and build-static.ts is blocked in `spawnSync` so it cannot service
   * its own SIGTERM handler while wedged. Killing only the child would orphan a
   * `next build` still holding `.next/lock`, breaking the NEXT build too — so
   * the child leads its own process group and we signal the whole group.
   */
  detached: true;
}

export type SpawnFn = (
  command: string,
  args: readonly string[],
  options: SpawnOptionsLike,
) => SpawnedProcess;

export interface PipelineLogger {
  log: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
}

export interface PublishPipelineDeps {
  spawn: SpawnFn;
  cwd: string;
  env: NodeJS.ProcessEnv;
  kill?: (pid: number, signal: NodeJS.Signals) => void;
  now?: () => number;
  logger?: PipelineLogger;
  buildTimeoutMs?: number;
  deployTimeoutMs?: number;
  killGraceMs?: number;
  /**
   * How long to wait before starting, so that several changes made together
   * share one update, and the save that asked for it has finished.
   */
  startDelayMs?: number;
  /** Told as an update is asked for, starts and ends, to keep a lasting record. */
  observer?: PipelineObserver;
}

export interface PipelineObserver {
  onWaiting: () => Promise<void>;
  onStart: () => Promise<void>;
  /** The step that ended the run: the deploy, or whatever went wrong before it. */
  onFinish: (last: StepRecord) => Promise<void>;
}

export interface PublishPipeline {
  /** Request a publish. Coalesces into the in-flight run if one is going. */
  request: (reason?: string) => void;
  status: () => PublishStatus;
}

const formatMs = (ms: number): string => {
  const seconds = Math.round(ms / 1000);
  if (seconds < 90) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m${String(seconds % 60).padStart(2, '0')}s`;
};

const iso = (epochMs: number): string => new Date(epochMs).toISOString();

/**
 * Read a positive-integer millisecond override from the environment. Publish
 * timeouts are the kind of thing an operator wants to widen at 2am without
 * rebuilding the image, so they are tunable — but a typo must not silently
 * disable the watchdog, hence the fallback on anything non-finite or <= 0.
 */
export function timeoutFromEnv(
  env: Record<string, string | undefined>,
  name: string,
  fallbackMs: number,
): number {
  const raw = env[name];
  if (!raw) return fallbackMs;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallbackMs;
  return Math.floor(parsed);
}

export function createPublishPipeline(deps: PublishPipelineDeps): PublishPipeline {
  const {
    spawn,
    cwd,
    env,
    kill = (pid, signal) => process.kill(pid, signal),
    now = () => Date.now(),
    logger = console,
    buildTimeoutMs = DEFAULT_BUILD_TIMEOUT_MS,
    deployTimeoutMs = DEFAULT_DEPLOY_TIMEOUT_MS,
    killGraceMs = DEFAULT_KILL_GRACE_MS,
    startDelayMs = 0,
    observer,
  } = deps;

  let running = false;
  let runStartedAt: number | null = null;
  let stepStartedAt: number | null = null;
  let currentStep: string | null = null;
  let queued = 0;
  let lastRun: StepRecord | null = null;
  let lastSuccessAt: number | null = null;
  let startTimer: ReturnType<typeof setTimeout> | undefined;

  /** The record is useful but never worth losing an update over. */
  const tell = async (what: string, call: () => Promise<void>): Promise<void> => {
    try {
      await call();
    } catch (err) {
      logger.error(
        `[publish] could not record that the update ${what}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  /**
   * Signal the child's whole process group. `-pid` is the group; falling back
   * to the bare pid covers the (test/edge) case where the child never became a
   * group leader. ESRCH just means it is already gone — that is a success.
   */
  const killTree = (pid: number | undefined, signal: NodeJS.Signals): void => {
    if (!pid) {
      logger.error(`[publish] cannot signal ${signal}: the child never reported a pid`);
      return;
    }
    try {
      kill(-pid, signal);
      return;
    } catch {
      // Fall through to the direct child below.
    }
    try {
      kill(pid, signal);
    } catch {
      // Already reaped.
    }
  };

  const runStep = (step: string, script: string, timeoutMs: number): Promise<StepRecord> => {
    const startedAt = now();
    currentStep = step;
    stepStartedAt = startedAt;
    logger.log(`[publish] ${step} started (npm run ${script}, timeout ${formatMs(timeoutMs)})`);

    return new Promise<StepRecord>((resolve) => {
      let settled = false;
      let timedOut = false;
      let watchdog: ReturnType<typeof setTimeout> | undefined;
      let escalation: ReturnType<typeof setTimeout> | undefined;

      const settle = (outcome: StepOutcome, detail?: string): void => {
        if (settled) return;
        settled = true;
        if (watchdog) clearTimeout(watchdog);
        if (escalation) clearTimeout(escalation);

        const finishedAt = now();
        const record: StepRecord = {
          step,
          outcome,
          startedAt,
          finishedAt,
          durationMs: finishedAt - startedAt,
          ...(detail ? { detail } : {}),
        };
        lastRun = record;
        if (outcome === 'success') lastSuccessAt = finishedAt;

        const summary =
          `[publish] ${step} ${outcome} after ${formatMs(record.durationMs)}` +
          (detail ? ` — ${detail}` : '');
        if (outcome === 'success') logger.log(summary);
        else logger.error(summary);

        resolve(record);
      };

      let child: SpawnedProcess;
      try {
        child = spawn('npm', ['run', script], { cwd, env, stdio: 'inherit', detached: true });
      } catch (err) {
        // A synchronous spawn throw is the third way `building` used to wedge.
        settle('spawn-error', err instanceof Error ? err.message : String(err));
        return;
      }

      // Without this, an ENOENT/EAGAIN spawn emits 'error' and may never emit
      // 'exit' — the same permanent wedge by a different route.
      child.on('error', (err) => {
        settle('spawn-error', err.message);
      });

      child.on('exit', (code, signal) => {
        if (code === 0) {
          settle('success');
        } else if (code === EXIT_STOPPED && script === 'build:static') {
          settle('stopped', 'the finished site mentions something that is not public');
        } else if (code === EXIT_LIVE_WITH_WARNING && script === 'deploy-static') {
          settle('success', 'the redirect rules did not update');
        } else if (timedOut) {
          settle('timed-out', `killed after ${formatMs(timeoutMs)}`);
        } else {
          settle('failed', `exit code ${code ?? 'null'}${signal ? `, signal ${signal}` : ''}`);
        }
      });

      watchdog = setTimeout(() => {
        timedOut = true;
        logger.error(
          `[publish] ${step} exceeded ${formatMs(timeoutMs)} (started ${iso(startedAt)}) — ` +
            `sending SIGTERM to process group ${child.pid ?? 'unknown'}`,
        );
        // SIGTERM first so `next build` dies, `spawnSync` returns, and
        // build-static.ts runs its own restore() to put the stashed route
        // trees back before the process goes away.
        killTree(child.pid, 'SIGTERM');

        escalation = setTimeout(() => {
          logger.error(
            `[publish] ${step} ignored SIGTERM for ${formatMs(killGraceMs)} — SIGKILL, and ` +
              `abandoning this run so the pipeline recovers (build:static self-heals a ` +
              `half-stashed tree on the next run)`,
          );
          killTree(child.pid, 'SIGKILL');
          // Settle without waiting for 'exit': an unkillable child must not be
          // allowed to hold the pipeline shut, which is the whole point of #63.
          settle('timed-out', `killed after ${formatMs(timeoutMs)}, unresponsive to SIGTERM`);
        }, killGraceMs);
      }, timeoutMs);
    });
  };

  const run = async (reason: string): Promise<void> => {
    running = true;
    runStartedAt = now();
    logger.log(`[publish] pipeline started (${reason})`);
    if (observer) await tell('started', observer.onStart);

    try {
      let last = await runStep('build:static', 'build:static', buildTimeoutMs);
      if (last.outcome === 'success') {
        last = await runStep('deploy-static', 'deploy-static', deployTimeoutMs);
      } else {
        logger.error('[publish] static build did not succeed; live site left unchanged');
      }
      if (observer) await tell('ended', () => observer.onFinish(last));
    } catch (err) {
      // Nothing above rejects today; this is the belt to the finally's braces.
      logger.error(
        `[publish] pipeline aborted: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      running = false;
      runStartedAt = null;
      stepStartedAt = null;
      currentStep = null;

      if (queued > 0) {
        const coalesced = queued;
        queued = 0;
        void run(`${coalesced} publish(es) queued while the last run was in flight`);
      }
    }
  };

  const request = (reason = 'content publish'): void => {
    if (observer) void tell('is waiting', observer.onWaiting);
    if (running) {
      queued += 1;
      const age = runStartedAt === null ? 0 : now() - runStartedAt;
      // The single line whose absence turned a 30-second diagnosis into a
      // /proc archaeology session.
      logger.warn(
        `[publish] ${reason} coalesced — ${currentStep ?? 'a run'} in flight since ` +
          `${runStartedAt === null ? 'unknown' : iso(runStartedAt)} (${formatMs(age)} ago); ` +
          `${queued} publish(es) now pending`,
      );
      return;
    }
    if (startDelayMs === 0) {
      void run(reason);
      return;
    }
    if (startTimer) return;
    startTimer = setTimeout(() => {
      startTimer = undefined;
      void run(reason);
    }, startDelayMs);
  };

  const status = (): PublishStatus => ({
    state: running ? 'running' : 'idle',
    step: currentStep,
    runStartedAt,
    stepStartedAt,
    queued,
    lastRun,
    lastSuccessAt,
  });

  return { request, status };
}
