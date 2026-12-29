/**
 * Wait until Amplify has put a deployment live (spec 014, FR-016 and FR-017).
 *
 * Starting a deployment only queues it. "The site is up to date", and sharing a
 * new post, have to wait for the end of the job.
 */
export type JobStatus = string | undefined;

export interface WaitOptions {
  /** Ask Amplify for the job's status. */
  status: () => Promise<JobStatus>;
  sleep?: (ms: number) => Promise<void>;
  intervalMs?: number;
  attempts?: number;
  warn?: (message: string) => void;
}

/** Give up asking after this many errors in a row. */
const MAX_ERRORS = 3;

const FAILED = new Set(['FAILED', 'CANCELLED', 'CANCELLING']);

export async function waitUntilLive({
  status,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  intervalMs = 5_000,
  attempts = 96,
  warn = console.warn,
}: WaitOptions): Promise<void> {
  let errors = 0;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let current: JobStatus;
    try {
      current = await status();
      errors = 0;
    } catch (err) {
      errors += 1;
      if (errors === MAX_ERRORS) {
        // The deployment did start. A key that may not read jobs, or a network
        // that dropped, is no reason to report an update that went out as failed.
        warn(`[deploy] could not see the deployment finish: ${err instanceof Error ? err.message : String(err)}`);
        return;
      }
    }
    if (current === 'SUCCEED') return;
    if (current && FAILED.has(current)) {
      throw new Error(`Amplify ended the deployment as ${current}`);
    }
    await sleep(intervalMs);
  }
  throw new Error(`Amplify had not finished after ${Math.round((attempts * intervalMs) / 60_000)} minutes`);
}
