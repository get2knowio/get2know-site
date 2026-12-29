import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const APP = path.resolve(__dirname, '../..');
const css = readFileSync(path.join(APP, 'app/styles/tokens.css'), 'utf8');

function theme(selector: string): Partial<Record<string, string>> {
  const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0] ?? '';
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map(([, name = '', value = '']) => [name, value] as const),
  );
}

const THEMES = { light: theme("[data-theme='light']"), dark: theme("[data-theme='dark']") };

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Every pair the styles use. Add one here when a new pair appears. */
const TEXT_ON: [string, string[]][] = [
  ['canvas', ['ink', 'ink-muted', 'teal-ink', 'copper-ink']],
  ['surface', ['ink', 'ink-muted', 'teal-ink', 'copper-ink']],
  ['surface-sunken', ['ink', 'ink-muted', 'teal-ink']],
  ['mist', ['ink', 'ink-muted', 'teal-ink']],
  ['copper-soft', ['copper-ink']],
  ['danger-soft', ['danger']],
  ['ink', ['on-ink']],
];
const MARKS_ON: [string, string[]][] = [
  ['canvas', ['line-strong', 'teal', 'slate', 'focus']],
  ['surface', ['line-strong', 'teal', 'copper', 'slate', 'focus']],
  ['surface-sunken', ['line-strong', 'teal', 'focus']],
];

describe.each(Object.entries(THEMES))('%s theme', (_name, tokens) => {
  const value = (token: string) => {
    const found = tokens[token === 'focus' ? 'teal-ink' : token];
    if (!found) throw new Error(`No color called ${token}`);
    return found;
  };
  const pairs = (list: [string, string[]][]) => list.flatMap(([ground, on]) => on.map((c) => [c, ground] as const));

  it.each(pairs(TEXT_ON))('%s text on %s is at least 4.5:1', (color, ground) => {
    expect(contrast(value(color), value(ground))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(pairs(MARKS_ON))('%s marks on %s are at least 3:1', (color, ground) => {
    expect(contrast(value(color), value(ground))).toBeGreaterThanOrEqual(3);
  });
});

it('gives both themes the same colors', () => {
  expect(Object.keys(THEMES.dark).sort()).toEqual(Object.keys(THEMES.light).sort());
  expect(Object.keys(THEMES.light).length).toBeGreaterThan(15);
});

describe('the public site', () => {
  // The CMS has its own styles, in the two folders left out here.
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'app', 'components'], {
    cwd: APP,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((file) => /\.(tsx?|css)$/.test(file))
    .filter((file) => !/^(app\/\(payload\)|app\/my-route|components\/admin)/.test(file))
    .filter((file) => file !== 'app/styles/tokens.css');

  const lines = files.flatMap((file) => {
    try {
      return readFileSync(path.join(APP, file), 'utf8')
        .split('\n')
        .map((text, i) => ({ at: `${file}:${i + 1}`, text: text.trim() }));
    } catch {
      return []; // deleted, not yet committed
    }
  });
  const matching = (pattern: RegExp) => lines.filter((line) => pattern.test(line.text)).map((l) => `${l.at} ${l.text}`);

  it('takes every color from a token', () => {
    expect(matching(/(?<![\w&/#])#[0-9a-f]{3,8}\b(?!-)|\b(rgba?|hsla?|oklch)\(/i)).toEqual([]);
    expect(
      matching(/\b(text|bg|border|ring|fill|stroke|from|via|to)-(gray|zinc|neutral|stone|red|amber|yellow|green|blue|indigo|purple|pink|white|black)\b/),
    ).toEqual([]);
  });

  it('has no gradient, glow or blur', () => {
    expect(matching(/gradient\(|bg-gradient|drop-shadow|backdrop-filter|blur\(|\bblur-/)).toEqual([]);
  });

  it('has none of the old look left', () => {
    // The CMS stores a diagram's accent under its old name, so that one file may say it.
    const old = /robot|custom-?cursor|righteous|lexend|irish grover|g2k-(brass|coral|copper|teal|bg-|fg-)|shell-(ink|muted|accent|border|bg)/i;
    expect(matching(old).filter((line) => !line.startsWith('components/ui/FlowDiagram.tsx') && !/robots(\.txt|:)/.test(line))).toEqual([]);
  });

  it('asks no other site for a font', () => {
    expect(matching(/next\/font\/google|fonts\.(googleapis|gstatic)/)).toEqual([]);
  });
});
