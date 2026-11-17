/**
 * publish-status.ts (#63) — turn the pipeline's raw state into something a
 * human (or a check script) can read at a glance.
 *
 * Kept separate from the runner so it stays pure: no timers, no processes, just
 * state + a clock in, a JSON-able report out.
 */
import type { PublishStatus } from './publish-pipeline';

/**
 * Past this, an in-flight run is not slow — it is wedged, because the runner's
 * own watchdogs (build + deploy + kill grace) should have fired well before.
 * A `stalled: true` therefore means the watchdog itself failed, which is worth
 * a non-200 so a probe can catch it.
 */
export const STALL_THRESHOLD_MS = 45 * 60_000;

export interface PublishStatusReport {
  state: 'idle' | 'running';
  step: string | null;
  queued: number;
  stalled: boolean;
  runStartedAt: string | null;
  runningForMs: number | null;
  lastRun: {
    step: string;
    outcome: string;
    finishedAt: string;
    durationMs: number;
    detail?: string;
  } | null;
  lastSuccessAt: string | null;
  /** One line fit for a log or a terminal, saying what is actually going on. */
  summary: string;
}

const iso = (epochMs: number | null): string | null =>
  epochMs === null ? null : new Date(epochMs).toISOString();

const minutes = (ms: number): string => `${Math.round(ms / 60_000)}m`;

export function summarizePublishStatus(
  status: PublishStatus,
  now: number,
  stallThresholdMs: number = STALL_THRESHOLD_MS,
): PublishStatusReport {
  const runningForMs = status.runStartedAt === null ? null : now - status.runStartedAt;
  const stalled = runningForMs !== null && runningForMs > stallThresholdMs;

  const lastRun = status.lastRun
    ? {
        step: status.lastRun.step,
        outcome: status.lastRun.outcome,
        finishedAt: new Date(status.lastRun.finishedAt).toISOString(),
        durationMs: status.lastRun.durationMs,
        ...(status.lastRun.detail ? { detail: status.lastRun.detail } : {}),
      }
    : null;

  let summary: string;
  if (stalled && runningForMs !== null) {
    summary =
      `STALLED: ${status.step ?? 'a run'} has been in flight for ${minutes(runningForMs)} — ` +
      `past every watchdog. ${status.queued} publish(es) waiting behind it.`;
  } else if (status.state === 'running' && runningForMs !== null) {
    summary =
      `Running ${status.step ?? 'a step'} for ${minutes(runningForMs)}` +
      (status.queued > 0 ? `, ${status.queued} publish(es) queued behind it.` : '.');
  } else if (lastRun) {
    summary = `Idle. Last step ${lastRun.step} ${lastRun.outcome} at ${lastRun.finishedAt}.`;
  } else {
    summary = 'Idle. No publish has run since this server started.';
  }

  return {
    state: status.state,
    step: status.step,
    queued: status.queued,
    stalled,
    runStartedAt: iso(status.runStartedAt),
    runningForMs,
    lastRun,
    lastSuccessAt: iso(status.lastSuccessAt),
    summary,
  };
}
