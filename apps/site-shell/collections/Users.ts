import type { CollectionConfig } from 'payload';

/**
 * Admin identities (US4 / FR-008). In production, local password auth is
 * disabled and access is via Authentik OIDC (see payload.config.ts). The
 * `sub` field is populated by the OAuth2 plugin with the OIDC subject.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  auth: process.env.NODE_ENV === 'production' ? { disableLocalStrategy: true } : true,
  admin: {
    useAsTitle: 'email',
    group: 'Settings',
    defaultColumns: ['email', 'name', 'updatedAt'],
    description: 'People who can sign in to this CMS.',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['admin'],
      options: [{ label: 'Admin', value: 'admin' }],
    },
    {
      name: 'sub',
      type: 'text',
      unique: true,
      admin: {
        readOnly: true,
        description: 'OIDC subject (set by the SSO plugin)',
      },
    },
  ],
};
