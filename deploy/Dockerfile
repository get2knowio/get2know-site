# syntax=docker/dockerfile:1
#
# Homelab editing server for the Payload CMS (spec 012).
# Builds the Next.js 16 + Payload app as a *server* (NOT the static export) so
# the /admin route group works. The public static build is produced separately
# by `npm run -w apps/site-shell build:static` and synced to Amplify.
#
# Build context is the repo root (see docker-compose `context: ..`), so paths
# below are relative to the monorepo root, not deploy/.

# ── Stage 1: install workspace deps ────────────────────────────────────────
FROM node:22.23.4-alpine AS deps
# sharp on alpine needs libc6-compat; vips is pulled in by the prebuilt binary
# but keep the compat shim so the musl build resolves cleanly.
RUN apk add --no-cache libc6-compat vips
WORKDIR /app

# This repo's .npmrc uses install-strategy=nested; copy it so `npm ci` honors it.
COPY package.json package-lock.json .npmrc ./
COPY apps/site-shell/package.json apps/site-shell/package.json
# npm ci runs site-shell's `postinstall` (symlinks react into styled-jsx for the
# nested install), so the script must be present before install.
COPY apps/site-shell/scripts/postinstall.js apps/site-shell/scripts/postinstall.js
RUN npm ci

# ── Stage 2: build the server bundle ───────────────────────────────────────
FROM node:22.23.4-alpine AS builder
RUN apk add --no-cache libc6-compat vips
WORKDIR /app
# install-strategy=nested puts the site-shell workspace's own deps (tsx, zod,
# next, …) under apps/site-shell/node_modules — copy BOTH trees, not just root,
# or the build can't resolve them (npx would refetch tsx, and zod goes missing).
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/site-shell/node_modules ./apps/site-shell/node_modules
COPY . .
# Payload needs a generated import map to resolve admin UI components at build
# time. Regenerate it here from installed dependencies (the repo's checked-in
# copy may be stale or empty during `docker build`).
RUN npm run -w apps/site-shell generate:importmap
# Server build (admin + API + site). NOT build:static — that drops the admin.
RUN npm run -w apps/site-shell build

# ── Stage 3: runtime ───────────────────────────────────────────────────────
FROM node:22.23.4-alpine AS runner
# The publish → deploy toolchain (scripts/deploy-static.ts) uses the AWS SDK
# (@aws-sdk/client-amplify + client-s3) directly — no `aws` CLI or `zip` binary
# in the image. Credentials + region come from the standard AWS_* env.
RUN apk add --no-cache libc6-compat vips
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
# This image has the redesign, which isn't launched. Until it is, nothing done in
# this CMS may change the live site (spec 016, FR-003). Launch takes this out.
ENV DISABLE_PUBLISH_PIPELINE=1

# Run as a non-root user.
RUN addgroup -g 1001 -S nodejs \
  && adduser -u 1001 -S nextjs -G nodejs

# Bring over the fully built workspace (deps + .next + source needed by `next start`).
COPY --from=builder --chown=nextjs:nodejs /app ./

# Media uploads live under public/media (also mounted as a volume in compose)
# so the static export can bundle them; make sure the runtime user owns it.
RUN mkdir -p /app/apps/site-shell/public/media \
  && chown -R nextjs:nodejs /app/apps/site-shell/public/media

USER nextjs
EXPOSE 3000

# Boot = wait-for-Postgres → conditional migrate → `next start` (serves /admin,
# /api and the site). Logic lives in the entrypoint so it versions with the
# image; see deploy/docker-entrypoint.sh for why migrate is conditional.
CMD ["sh", "/app/deploy/docker-entrypoint.sh"]
