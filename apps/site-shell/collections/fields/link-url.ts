/**
 * Accept what a button or link on the site can point at: a page on this site
 * (`/rss.xml`), a web address or an email address. Blank is fine; the field's
 * own `required` decides whether it may stay blank.
 */
export const validLinkUrl = (value: unknown): true | string => {
  if (value === undefined || value === null || value === '') return true;
  return (
    (typeof value === 'string' && /^(?:\/(?!\/)\S*|https:\/\/\S+|mailto:\S+@\S+)$/.test(value)) ||
    'Start with https://, mailto: or / for a page on this site.'
  );
};
