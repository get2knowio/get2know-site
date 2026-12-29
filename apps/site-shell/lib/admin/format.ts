/**
 * Small formatting helpers shared by the admin dashboard components. Plain
 * functions (no React, no Payload) so they can be unit-tested in isolation.
 */

/** "just now", "12 minutes ago", "3 hours ago", "5 days ago", "4 months ago". */
export function relativeTime(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return 'unknown';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 'unknown';
  const minutes = Math.max(0, Math.round((now - then) / 60_000));
  const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
  if (minutes < 1) return 'just now';
  if (minutes < 60) return plural(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return plural(hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 45) return plural(days, 'day');
  const months = Math.round(days / 30.44);
  if (months < 18) return plural(months, 'month');
  return plural(Math.round(days / 365.25), 'year');
}

/** A post's calendar date as the author thinks of it: "Jun 17, 2026". */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  // Post dates are stored as UTC midnight (dayOnly picker), so format in UTC
  // or the day slips backwards west of Greenwich.
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Singular, human label for a content collection slug. */
export function collectionNoun(slug: string): string {
  switch (slug) {
    case 'posts':
      return 'Post';
    case 'projects':
      return 'Project';
    case 'merch':
      return 'Merch item';
    case 'media':
      return 'Image';
    case 'whats-next':
    case 'about':
      return 'Single page';
    default:
      return slug;
  }
}

/** Where to edit something: an entry in a collection, or a single item such as About. */
export function editPath(collection: string, id: number | string, adminRoute = '/admin'): string {
  return String(id) === collection
    ? `${adminRoute}/globals/${collection}`
    : `${adminRoute}/collections/${collection}/${String(id)}`;
}

/** The first name to greet someone by, from a display name or an email. */
export function firstName(name: string | null | undefined, email: string | null | undefined): string {
  const fromName = name?.trim().split(/\s+/)[0];
  if (fromName) return fromName;
  const local = email?.split('@')[0]?.split(/[._-]/)[0];
  if (!local) return '';
  return local.charAt(0).toUpperCase() + local.slice(1);
}
