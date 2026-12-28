import { PROJECT_PALETTE } from '@/lib/design/project-palette';

/** WCAG relative luminance of a `#RRGGBB` color. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('project palette (spec 013, SC-006)', () => {
  it('has ten differently named colors', () => {
    expect(new Set(PROJECT_PALETTE.map((c) => c.value)).size).toBe(10);
  });

  it.each(PROJECT_PALETTE.map((c) => [c.label, c.ground, c.text]))(
    '%s keeps its text readable',
    (_label, ground, text) => {
      expect(contrast(ground, text)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
