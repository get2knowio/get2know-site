/**
 * Day-only dates (a post's `date`) carry no meaningful time of day, but they
 * are stored as timestamps. Payload's `dayOnly` picker saves them at 12:00 UTC
 * so the calendar day reads the same in every time zone from UTC-11 to UTC+11.
 *
 * Anything that writes a date without going through the picker — the content
 * import, the REST API, the MCP server — tends to send a bare `YYYY-MM-DD`,
 * which parses to 00:00 UTC. That is the right day in UTC but the *previous*
 * day anywhere west of Greenwich, so the admin showed June 16 for a June 17
 * post. Normalizing every write to noon UTC keeps the stored convention the
 * same no matter where the value came from.
 */

/**
 * Pin a date to 12:00:00.000 UTC on its UTC calendar day.
 *
 * Returns an ISO string. Values that are empty or unparseable are returned
 * unchanged so field validation can report them.
 */
export function toNoonUtc<T>(value: T): T | string {
  if (value === null || value === undefined || value === '') return value;
  if (!(value instanceof Date) && typeof value !== 'string' && typeof value !== 'number') {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12),
  ).toISOString();
}
