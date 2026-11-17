import { collectionNoun, firstName, relativeTime, shortDate } from '@/lib/admin/format';

/**
 * Helpers behind the admin dashboard's wording ("Hi, Paul.", "dated Jun 17,
 * 2026 (5 months ago)"). The one that matters most is `shortDate`: post dates
 * are stored as UTC midnight, so formatting in local time would show the
 * previous day to anyone west of Greenwich.
 */
describe('admin format helpers', () => {
  const now = Date.parse('2026-11-17T12:00:00Z');

  it('describes elapsed time in plain units', () => {
    expect(relativeTime('2026-11-17T11:59:50Z', now)).toBe('just now');
    expect(relativeTime('2026-11-17T11:59:00Z', now)).toBe('1 minute ago');
    expect(relativeTime('2026-11-17T09:00:00Z', now)).toBe('3 hours ago');
    expect(relativeTime('2026-11-10T12:00:00Z', now)).toBe('7 days ago');
    expect(relativeTime('2026-06-17T00:00:00Z', now)).toBe('5 months ago');
    expect(relativeTime('2024-11-17T12:00:00Z', now)).toBe('2 years ago');
  });

  it('never claims a time it cannot read', () => {
    expect(relativeTime(null, now)).toBe('unknown');
    expect(relativeTime('not a date', now)).toBe('unknown');
  });

  it('formats a stored post date as its UTC calendar day', () => {
    expect(shortDate('2026-06-17T00:00:00.000Z')).toBe('Jun 17, 2026');
    expect(shortDate(undefined)).toBe('');
  });

  it('greets by first name, falling back to the email', () => {
    expect(firstName('Paul Example', 'x@example.com')).toBe('Paul');
    expect(firstName('', 'author@example.com')).toBe('Author');
    expect(firstName(null, 'jane.doe@example.com')).toBe('Jane');
    expect(firstName(null, null)).toBe('');
  });

  it('names collections the way the nav does', () => {
    expect(collectionNoun('posts')).toBe('Post');
    expect(collectionNoun('media')).toBe('Image');
    expect(collectionNoun('unknown-thing')).toBe('unknown-thing');
  });
});
