import { toNoonUtc } from '@/lib/cms/day-only-date';

/**
 * Post dates are day-only. Stored at 00:00 UTC they render as the previous day
 * in the admin for anyone west of Greenwich; stored at 12:00 UTC (what
 * Payload's own picker does) they read the same from UTC-11 to UTC+11.
 */
describe('toNoonUtc', () => {
  it('moves a bare YYYY-MM-DD (midnight UTC) to noon on the same day', () => {
    expect(toNoonUtc('2026-06-17')).toBe('2026-06-17T12:00:00.000Z');
  });

  it('accepts a Date, as gray-matter yields for unquoted frontmatter dates', () => {
    expect(toNoonUtc(new Date('2026-06-17T00:00:00.000Z'))).toBe('2026-06-17T12:00:00.000Z');
  });

  it('leaves a value the admin picker already stored at noon unchanged', () => {
    expect(toNoonUtc('2026-06-17T12:00:00.000Z')).toBe('2026-06-17T12:00:00.000Z');
  });

  it('keeps the UTC calendar day for any other time of day', () => {
    expect(toNoonUtc('2026-06-17T23:59:59.999Z')).toBe('2026-06-17T12:00:00.000Z');
  });

  it('shows the same day in US time zones', () => {
    const stored = toNoonUtc('2026-06-17');
    const inLosAngeles = new Date(stored).toLocaleDateString('en-CA', {
      timeZone: 'America/Los_Angeles',
    });
    expect(inLosAngeles).toBe('2026-06-17');
  });

  it('passes empty and unparseable values through for validation to report', () => {
    expect(toNoonUtc(null)).toBeNull();
    expect(toNoonUtc(undefined)).toBeUndefined();
    expect(toNoonUtc('')).toBe('');
    expect(toNoonUtc('not a date')).toBe('not a date');
  });
});
