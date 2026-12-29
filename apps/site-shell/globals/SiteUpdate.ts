import type { GlobalConfig } from 'payload';

/**
 * What is on the live site, and whether an update is owed (spec 014, FR-015).
 *
 * Kept in the database so that restarting the CMS loses nothing. Only the CMS
 * itself reads or writes it: it can hold the name of a project that hasn't been
 * announced (FR-021). The dashboard gets its part from /api/publish-status.
 */
export const SiteUpdate: GlobalConfig = {
  slug: 'site-update',
  label: 'Site update',
  graphQL: false,
  admin: { hidden: true },
  access: { read: () => false, update: () => false },
  fields: [{ name: 'state', type: 'json' }],
};
