/**
 * The file `build:static` leaves for the two that come after it: the deploy
 * step, which refuses to send a site that wasn't checked, and the CMS server,
 * which shows what was found. It sits outside `out/`, so it is never published.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'fs';
import path from 'path';

import type { BuildReport } from './types';

const FILE = '.site-update-report.json';

/** `build:static` finished, and the check stopped it. */
export const EXIT_STOPPED = 3;
/** `deploy-static` put the site live, but the redirect rules didn't update. */
export const EXIT_LIVE_WITH_WARNING = 4;

const fileIn = (appRoot: string): string => path.join(appRoot, FILE);

export function clearReport(appRoot: string): void {
  rmSync(fileIn(appRoot), { force: true });
}

export function writeReport(appRoot: string, report: BuildReport): void {
  writeFileSync(fileIn(appRoot), JSON.stringify(report), { mode: 0o600 });
}

export function readReport(appRoot: string): BuildReport | null {
  const file = fileIn(appRoot);
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as BuildReport) : null;
}
