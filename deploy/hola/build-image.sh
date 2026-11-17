#!/usr/bin/env bash
#
# LOCAL FALLBACK — build + push the get2know.io CMS runtime image to GHCR.
#
# The canonical path is CI: push a `cms-v<version>` tag (or run the workflow
# manually) and .github/workflows/publish-cms-image.yml builds + pushes the image
# and prints the digest to pin. Use this script only for a local one-off (no CI,
# or iterating before you tag).
#
# This repo owns the IMAGE only. The Hola *package* (compose.yaml + manifest.json)
# and catalog live in pofallon/hola-apps; pin the digest this prints into that
# repo's src/get2know-cms/src/compose.yaml, then let its CI publish the package.
#
# Prereqs: docker (buildx), and `docker login ghcr.io`.
# Run from the repo root:  OWNER=<your-gh-namespace> deploy/hola/build-image.sh
set -euo pipefail

OWNER="${OWNER:?set OWNER to the image GHCR namespace, e.g. OWNER=get2knowio}"
# Must match the package version in hola-apps/src/get2know-cms/src/manifest.json.
VERSION="${VERSION:-0.1.0}"
IMAGE="ghcr.io/${OWNER}/hola-get2know-cms-web"

echo "==> Building + pushing ${IMAGE}:${VERSION} (server build: admin + API + site)"
docker buildx build -f deploy/Dockerfile -t "${IMAGE}:${VERSION}" --push .

echo "==> Resolving pushed digest"
DIGEST="$(docker buildx imagetools inspect "${IMAGE}:${VERSION}" --format '{{ .Manifest.Digest }}')"
case "${DIGEST}" in
  sha256:*) ;;
  *) echo "ERROR: could not resolve a sha256 digest (got: '${DIGEST}')" >&2; exit 1 ;;
esac

echo
echo "    Pin this in pofallon/hola-apps -> src/get2know-cms/src/compose.yaml:"
echo "      image: ${IMAGE}@${DIGEST}"
echo "    then: node scripts/generate-catalog.mjs && commit (that repo's CI publishes the package)."
