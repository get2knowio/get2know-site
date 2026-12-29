import { withPayload } from '@payloadcms/next/withPayload';

import { distDirFor } from './lib/build/dist-dirs.mjs';
import {
  STATIC_EXPORT_CPUS,
  STATIC_GENERATION_MAX_CONCURRENCY,
  STATIC_GENERATION_MIN_PAGES_PER_WORKER,
  STATIC_PAGE_GENERATION_TIMEOUT_SECONDS,
} from './lib/build/static-export-workers.mjs';
import { PRIVATE_ARTWORK_SOURCE } from './lib/cms/private-artwork.mjs';

// The homelab runs the full app as a server so the Payload admin works.
// `npm run build:static` sets STATIC_EXPORT=1 to emit a static export of the
// public (site) routes for hand-off to Amplify. See deploy/README.md for the
// admin-vs-static-export build split (the (payload) group is server-only).
const isStaticExport = process.env.STATIC_EXPORT === '1';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['next-mdx-remote'],
  // The server build gets its OWN distDir, and this is load-bearing: the publish
  // hook runs `build:static` *inside the live serving container*, and Next 16's
  // Turbopack builder clears and rewrites `.next` no matter what `distDir` says.
  // Pointing the static export at `.next-static` is therefore NOT enough to
  // protect the server — measured on this image, one static build changed
  // `.next/BUILD_ID` and cut `.next/static/chunks` from 79 to 15 while
  // `next start` was serving from it. The running server kept its old build
  // manifest in memory, so every HTML page referenced chunk filenames that no
  // longer existed: CSS still loaded, every JS chunk 500'd, React never
  // hydrated, and the site rendered as a blank dark page until the container
  // was recreated.
  //
  // So we invert the guard. `.next` becomes disposable Turbopack scratch that
  // nothing serves, and the server is served from `.next-server`, which no
  // other build writes. Publishing is then survivable by construction rather
  // than by hoping Turbopack honors distDir.
  distDir: distDirFor(isStaticExport),
  // Both branches below turn on `globalNotFound`, which app/global-not-found.tsx
  // needs: with two root layouts, an unknown address has no layout of its own.
  ...(isStaticExport
    ? {
        output: 'export',
        // Static export can't use the Next image optimizer; media ships with
        // pre-generated responsive sizes + blur placeholders (FR-017).
        images: { unoptimized: true },
        // The static pages read content via the Payload Local API at build time
        // (SSG). Keep Payload's server-only graph external so Turbopack doesn't
        // try to bundle its native/binary deps (drizzle-kit's esbuild binary,
        // libsql, sharp) into the export — which fails to parse.
        serverExternalPackages: [
          'payload',
          '@payloadcms/db-postgres',
          '@payloadcms/next',
          '@payloadcms/richtext-lexical',
          'drizzle-kit',
          'sharp',
        ],
        // Each static-generation worker creates its own Payload/Postgres client,
        // so parallelism buys nothing for an infrequent publish job and has
        // twice cost everything — see lib/build/static-export-workers.mjs for
        // which knob governs which phase, and issue #64 for the hang that
        // proved `staticGenerationMinPagesPerWorker` alone does not serialize
        // `Collecting page data`.
        experimental: {
          globalNotFound: true,
          cpus: STATIC_EXPORT_CPUS,
          staticGenerationMaxConcurrency: STATIC_GENERATION_MAX_CONCURRENCY,
          staticGenerationMinPagesPerWorker: STATIC_GENERATION_MIN_PAGES_PER_WORKER,
        },
        staticPageGenerationTimeout: STATIC_PAGE_GENERATION_TIMEOUT_SECONDS,
      }
    : {
        experimental: { globalNotFound: true },
        // Project artwork is stored under public/media but is private until a
        // page uses it (spec 013, FR-017). `beforeFiles` runs ahead of the
        // public folder, so every spelling of the address answers 404 and Payload's
        // signed-in endpoint is the only way in. The export has no rewrites;
        // scripts/build-static.ts deletes the folder there.
        rewrites: async () => ({
          beforeFiles: [
            { source: PRIVATE_ARTWORK_SOURCE, destination: '/private-artwork-not-found' },
          ],
          afterFiles: [],
          fallback: [],
        }),
      }),
};

// In static-export mode we skip the Payload wrapper (the admin needs a server).
export default isStaticExport ? nextConfig : withPayload(nextConfig);
