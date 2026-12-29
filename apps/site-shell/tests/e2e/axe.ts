import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import type { Page } from '@playwright/test';

// eslint-config-next already brings axe-core along, so it isn't a dependency of ours.
const here = createRequire(path.resolve('package.json'));
const nextTo = (name: string) => createRequire(here.resolve(name));
const plugin = nextTo('eslint-config-next').resolve('eslint-plugin-jsx-a11y');
const axeSource = readFileSync(createRequire(plugin).resolve('axe-core/axe.min.js'), 'utf8');

interface AxeResult {
  violations: { id: string; impact: string; nodes: { target: string[]; failureSummary: string }[] }[];
}

/** What axe calls serious or critical on the page as it stands. */
export async function serious(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  const result = await page.evaluate(
    () => (window as unknown as { axe: { run: () => Promise<unknown> } }).axe.run(),
  );
  return (result as AxeResult).violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.failureSummary}`));
}
