import path from 'path';
import { fileURLToPath } from 'url';

import { postgresAdapter } from '@payloadcms/db-postgres';
import { mcpPlugin } from '@payloadcms/plugin-mcp';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { buildConfig } from 'payload';
import { OAuth2Plugin } from 'payload-oauth2';
import sharp from 'sharp';

import { Artwork } from './collections/Artwork';
import { Media } from './collections/Media';
import { Merch } from './collections/Merch';
import { Posts } from './collections/Posts';
import { Projects } from './collections/Projects';
import { Users } from './collections/Users';
import { pendingPublishEndpoint, publishPendingEndpoint } from './endpoints/pending-publish';
import { publishStatusEndpoint, updateSiteEndpoint } from './endpoints/publish-status';
import { resumeSiteUpdate } from './collections/hooks/publish';
import { About } from './globals/About';
import { SiteUpdate } from './globals/SiteUpdate';
import { WhatsNext } from './globals/WhatsNext';
import { quietForeignBearerTokens } from './lib/auth/oauth-token-noise';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const serverURL = process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000';

/**
 * Authentik OIDC via the community payload-oauth2 plugin (FR-008, US4).
 *
 * The plugin is ALWAYS enabled (`enabled: true`) so that `modifyAuthCollection`
 * runs at Next build time and the authorize/callback endpoints + the
 * `authentik` auth strategy bake into the server bundle and the admin SPA.
 * The `OIDC_*` env vars are only needed at *runtime* (when the authorize
 * endpoint is actually hit) — they resolve the real issuer/client/secret.
 * When they are absent (local dev) the endpoints still exist but clicking the
 * button would fail; that's fine because local dev keeps
 * `disableLocalStrategy: false` (see Users.ts) so the built-in login form is
 * the primary path.
 *
 * The "Login with Authentik" button itself is rendered by a custom
 * `admin.components.afterLogin` component (components/admin/AuthentikLoginButton)
 * because Payload's `LoginView` skips the built-in `LoginForm` when
 * `disableLocalStrategy` is true, and the plugin does NOT auto-register a
 * login button — without the custom component the login page is logo-only.
 *
 * `clientId`/`clientSecret` are typed as required `string` on the plugin
 * options but are only read at request time; empty strings are safe placeholder
 * values when OIDC isn't configured — no secret ever leaks into the build.
 */
/**
 * Authentik's per-application OIDC *issuer* is `<host>/application/o/<app-slug>/`,
 * but the shared authorize/token/userinfo endpoints live one level up at
 * `<host>/application/o/` (confirm via the issuer's
 * `.well-known/openid-configuration`). So we strip the trailing slash AND the
 * final `<app-slug>` segment to derive the endpoint base — appending
 * `/authorize/` to the raw issuer yields `.../<app-slug>/authorize/`, which 404s.
 */
const oidcIssuer = (process.env.OIDC_ISSUER || '').replace(/\/$/, '');
const oidcBase = oidcIssuer.replace(/\/[^/]+$/, '');

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname), autoGenerate: false },
    components: {
      afterLogin: [{ path: '/components/admin/AuthentikLoginButton', exportName: 'AuthentikLoginButton' }],
      // get2know's own marks instead of Payload's: Logo on the login page,
      // Icon at the start of every breadcrumb.
      graphics: {
        Logo: { path: '/components/admin/Logo', exportName: 'Logo' },
        Icon: { path: '/components/admin/Icon', exportName: 'Icon' },
      },
      // The dashboard, top to bottom: greeting + "start something" actions +
      // publish-pipeline status; the queue of unpublished changes; then recent
      // posts and projects with their live/draft state. Payload's own
      // collection cards still follow.
      //
      // The pending panel exists because the collection lists cannot show it:
      // a doc that is live but edited since still reads "Published" there,
      // because the newer draft lives only in `_versions`. That is what MCP
      // editing produces.
      beforeDashboard: [
        { path: '/components/admin/DeskHeader', exportName: 'DeskHeader' },
        { path: '/components/admin/PendingPublishPanel', exportName: 'PendingPublishPanel' },
        { path: '/components/admin/DeskRecent', exportName: 'DeskRecent' },
      ],
    },
    // Shorter than Payload's default ("MMMM do yyyy, h:mm a") so list columns
    // and the document header fit on one line.
    dateFormat: 'MMM d, yyyy, h:mm a',
    meta: {
      titleSuffix: '· get2know CMS',
      icons: [{ rel: 'icon', type: 'image/x-icon', url: '/favicon.ico' }],
    },
    // Device sizes offered in the Live Preview toolbar (FR-016). Per-collection
    // `livePreview.url` decides *what* the iframe loads; this decides how it is
    // framed. The widths match the site's Tailwind breakpoints so an author
    // checks the same cutovers visitors hit.
    livePreview: {
      breakpoints: [
        { name: 'mobile', label: 'Mobile', width: 390, height: 844 },
        { name: 'tablet', label: 'Tablet', width: 768, height: 1024 },
        { name: 'desktop', label: 'Desktop', width: 1440, height: 900 },
      ],
    },
  },
  // Order is nav order: the things you write first, account settings last.
  collections: [Posts, Projects, Media, Artwork, Merch, Users],
  globals: [WhatsNext, About, SiteUpdate],
  // Operational visibility for the publish pipeline (#63) — a wedged build used
  // to be indistinguishable from an idle one without SSH and /proc.
  endpoints: [publishStatusEndpoint, updateSiteEndpoint, pendingPublishEndpoint, publishPendingEndpoint],
  // Pick up a site update that a restart cut off (spec 014, FR-015). Only in the
  // running server: scripts and builds load this config too. The container's
  // health check reaches the API within seconds of a start, which is when
  // Payload runs this.
  onInit: async (payload) => {
    const isServer =
      process.env.NEXT_RUNTIME === 'nodejs' &&
      process.env.STATIC_EXPORT !== '1' &&
      process.env.NEXT_PHASE !== 'phase-production-build';
    if (isServer) await resumeSiteUpdate(payload);
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI || '' },
  }),
  sharp,
  plugins: [
    OAuth2Plugin({
      enabled: true,
      strategyName: 'authentik',
      useEmailAsIdentity: true,
      serverURL,
      authCollection: Users.slug,
      clientId: process.env.OIDC_CLIENT_ID ?? '',
      clientSecret: process.env.OIDC_CLIENT_SECRET ?? '',
      tokenEndpoint: `${oidcBase}/token/`,
      providerAuthorizationUrl: `${oidcBase}/authorize/`,
      scopes: ['openid', 'email', 'profile'],
      onUserNotFoundBehavior: 'create',
      getUserInfo: async (accessToken: string) => {
        const res = await fetch(`${oidcBase}/userinfo/`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) {
          throw new Error(`OIDC userinfo failed: ${res.status}`);
        }
        const profile = (await res.json()) as { sub?: string; email?: string; name?: string };
        return {
          email: profile.email,
          name: profile.name,
          sub: profile.sub,
        };
      },
      successRedirect: () => '/admin',
      failureRedirect: () => '/admin/login?error=oauth',
    }),
    // Agentic content management over MCP. Mounts an MCP server at POST
    // /api/mcp — reachable through Traefik at the CMS hostname like the rest of
    // the app (no separate ingress). Auth is per-key Bearer tokens minted in
    // the admin (MCP → API Keys); each key's capabilities are granted there and
    // still respect the associated user's collection access. Scope is
    // deliberately narrow: Posts/Projects read+write (no delete), Media
    // read-only; Users, Merch, Artwork and the globals are not exposed. Adjust
    // per-collection/op here.
    mcpPlugin({
      collections: {
        posts: { enabled: { find: true, create: true, update: true }, description: 'Blog posts' },
        projects: {
          enabled: { find: true, create: true, update: true },
          description:
            'Portfolio projects. Whatever you create or change here is saved as a draft: only the site owner can publish a project, take it down or delete it. Never mention an unpublished project in a post.',
        },
        media: { enabled: { find: true }, description: 'Uploaded media (read-only)' },
      },
      // Admin presentation only: file the API keys with the other settings
      // instead of under their own "MCP" heading in the nav.
      overrideApiKeyCollection: (collection) => ({
        ...collection,
        labels: { singular: 'MCP API key', plural: 'MCP API keys' },
        admin: {
          ...collection.admin,
          group: 'Settings',
          description: 'Keys that let an AI assistant read and edit content over MCP. Each key has its own permissions.',
        },
      }),
    }),
    // MUST stay last: it wraps the strategy OAuth2Plugin installs above. Every
    // MCP call arrives as `Authorization: Bearer <opaque api key>`, which
    // `extractJWT` also feeds to the authentik strategy — where it failed
    // `jwtVerify` and logged a full stack trace per request (#65). Ignore
    // credentials that cannot be a Payload JWT, quietly and rate-limited.
    quietForeignBearerTokens({ strategyName: 'authentik', authCollection: Users.slug }),
  ],
});
