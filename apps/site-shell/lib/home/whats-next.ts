/** How the last homepage tab is named in an address. */
export const WHATS_NEXT_TAB = 'whats-next';

/**
 * What the last tab says until the owner changes it in the CMS, and again if
 * that item is ever unpublished: the band always ends with it (spec 017).
 */
export const WHATS_NEXT_START = {
  headline: "get 2 know what's next.",
  line: "We add new projects as they're ready, so check back soon.",
  linkLabel: 'Follow by RSS',
  linkUrl: '/rss.xml',
} as const;
