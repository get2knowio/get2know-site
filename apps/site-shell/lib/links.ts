/** Hosts that are this site, so a link to them doesn't leave it. */
const OWN_HOSTS = new Set(['get2know.io', 'www.get2know.io']);

/**
 * Whether following a link takes the visitor to another site. Relative
 * addresses, anchors, `mailto:` and unreadable addresses don't.
 */
export function leavesSite(href: string): boolean {
  if (!/^(https?:)?\/\//i.test(href)) return false;
  try {
    return !OWN_HOSTS.has(new URL(href, 'https://www.get2know.io').hostname.toLowerCase());
  } catch {
    return false;
  }
}
