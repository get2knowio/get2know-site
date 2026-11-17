import type { Access } from 'payload';

/**
 * Public read returns only published content (FR-003); authenticated admins
 * see drafts too (needed for in-CMS preview, FR-016). Applied to Posts,
 * Projects, and Merch so drafts never reach the static build, feeds, or sitemap.
 */
export const publishedOrAuth: Access = ({ req }) => {
  if (req.user) return true;
  return {
    _status: { equals: 'published' },
  };
};
