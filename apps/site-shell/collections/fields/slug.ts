import type { Field } from 'payload';

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const kebab = (input: string): string =>
  input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/**
 * URL-preserving slug field (FR-006, SC-002). Lowercase kebab-case, unique and
 * indexed. Auto-derived from `source` when left blank, but existing slugs are
 * imported verbatim so URLs never change.
 *
 * `section` is only used to spell out the resulting address in the admin
 * description (e.g. `blog` → get2know.io/blog/<slug>); it has no effect on
 * storage or validation.
 */
export const slugField = (source = 'title', section?: string): Field => ({
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  label: 'URL slug',
  admin: {
    position: 'sidebar',
    placeholder: 'e.g. my-new-thing',
    description: section
      ? `The address: get2know.io/${section}/<slug>. Lowercase words and hyphens. Changing it on something already live breaks old links.`
      : 'Lowercase words and hyphens. Changing it on something already live breaks old links.',
  },
  validate: (value: string | null | undefined) => {
    if (!value || !SLUG_RE.test(value)) {
      return 'Slug must be lowercase kebab-case (a-z, 0-9, hyphens).';
    }
    return true;
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === 'string' && value.length > 0) return value;
        const src = data && typeof data[source] === 'string' ? data[source] : '';
        return kebab(src);
      },
    ],
  },
});
