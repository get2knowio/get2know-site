#!/usr/bin/env bash
#
# release-cms.sh — ship a CMS change from a feature branch to a pinned GHCR image.
#
# Automates the path described in .github/workflows/publish-cms-image.yml:
#
#   push branch -> PR -> checks -> merge -> tag cms-v<version> -> Action builds
#   & pushes the image -> resolve the immutable digest to pin in hola-apps.
#
# It deliberately stops at the digest. The final step (editing compose.yaml in
# pofallon/hola-apps, regenerating the catalog, publishing) touches a different
# repo and is left to you.
#
# Usage:
#   deploy/release-cms.sh                 # branch = current, version = next patch
#   deploy/release-cms.sh 0.2.0           # explicit version
#   DRY_RUN=1 deploy/release-cms.sh       # print what would happen, change nothing
#
# Requires: gh (authenticated), git. Run from anywhere inside the repo.

set -euo pipefail

REPO="get2knowio/get2know-site"
IMAGE="ghcr.io/get2knowio/hola-get2know-cms-web"
BASE_BRANCH="main"
DRY_RUN="${DRY_RUN:-0}"

# ---------------------------------------------------------------- helpers

bold() { printf '\033[1m%s\033[0m\n' "$*"; }
info() { printf '  %s\n' "$*"; }
die()  { printf '\033[31merror:\033[0m %s\n' "$*" >&2; exit 1; }

step() { printf '\n'; bold "==> $*"; }

# Echo the command, then run it unless DRY_RUN.
run() {
  printf '    $ %s\n' "$*"
  if [[ "$DRY_RUN" != "1" ]]; then
    "$@"
  fi
}

confirm() {
  local prompt="$1"
  read -r -p "    ${prompt} [y/N] " reply
  [[ "$reply" =~ ^[Yy]$ ]] || die "aborted"
}

# ---------------------------------------------------------------- preflight

step "Preflight"

command -v gh  >/dev/null || die "gh CLI not found — https://cli.github.com"
command -v git >/dev/null || die "git not found"
gh auth status >/dev/null 2>&1 || die "gh is not authenticated — run: gh auth login"

cd "$(git rev-parse --show-toplevel)" || die "not inside a git repo"

actual_repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
[[ "$actual_repo" == "$REPO" ]] || die "expected $REPO, got $actual_repo"

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[[ "$BRANCH" != "$BASE_BRANCH" ]] || die "you are on $BASE_BRANCH — check out the feature branch first"

# Uncommitted work would silently not ship; the tag is cut from origin/$BASE_BRANCH.
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  die "working tree has uncommitted tracked changes — commit or stash them first"
fi

info "repo:   $REPO"
info "branch: $BRANCH"
info "base:   $BASE_BRANCH"
[[ "$DRY_RUN" == "1" ]] && info "MODE:   dry run (no changes will be made)"

# ---------------------------------------------------------------- version

step "Determine version"

git fetch --tags --quiet origin || true

if [[ $# -ge 1 ]]; then
  VERSION="$1"
else
  # Latest cms-vX.Y.Z, bump the patch. sort -V so 0.1.11 > 0.1.9.
  latest="$(git tag -l 'cms-v*' | sort -V | tail -1)"
  [[ -n "$latest" ]] || die "no existing cms-v* tag — pass a version explicitly"
  IFS='.' read -r maj min pat <<<"${latest#cms-v}"
  VERSION="${maj}.${min}.$((pat + 1))"
  info "latest tag: $latest"
fi

[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must be X.Y.Z, got '$VERSION'"

TAG="cms-v${VERSION}"
git rev-parse -q --verify "refs/tags/${TAG}" >/dev/null && die "tag ${TAG} already exists"

info "new tag:    $TAG"
info "image tag:  $VERSION"

confirm "Proceed?"

# ---------------------------------------------------------------- PR

step "Push branch and open PR"

run git push -u origin "$BRANCH"

if [[ "$DRY_RUN" != "1" ]] && gh pr view "$BRANCH" --json number >/dev/null 2>&1; then
  info "PR already exists for $BRANCH — reusing it"
else
  run gh pr create \
    --base "$BASE_BRANCH" \
    --head "$BRANCH" \
    --fill
fi

step "Wait for CI"

# `gh pr checks` exits non-zero in THREE situations, not two:
#
#   1. a check failed                      -> abort
#   2. the repo has no checks at all       -> ask the operator
#   3. checks exist but GitHub has not
#      registered them YET                 -> wait, then re-ask
#
# Case 3 is the trap. Straight after `gh pr create` there is a window where
# GitHub has not scheduled the workflow, and `gh pr checks` reports exactly
# what it reports for case 2 — "no checks reported", exit 1. Conflating them
# degrades toward LESS safety: the script asks "Merge anyway?" about a PR
# whose CI is about to run and would have gated it. On cms-v0.1.22 that is
# precisely what happened; the release aborted at the merge prompt while the
# CI run was already in_progress.
#
# So poll for checks to APPEAR before believing they never will, and only
# treat "no checks" as real once the window has closed.
CHECKS_WAIT_SECONDS="${CHECKS_WAIT_SECONDS:-60}"

if [[ "$DRY_RUN" == "1" ]]; then
  printf '    $ %s\n' "gh pr checks $BRANCH --watch"
else
  checks_out=""
  checks_rc=0
  checks_deadline=$(( SECONDS + CHECKS_WAIT_SECONDS ))

  while :; do
    checks_out=""
    checks_rc=0
    checks_out="$(gh pr checks "$BRANCH" --watch 2>&1)" || checks_rc=$?

    # Anything other than "no checks reported" is a real answer — a pass, or a
    # genuine failure. Stop polling and let the logic below classify it.
    if [[ $checks_rc -eq 0 ]] || ! grep -qi 'no checks reported' <<<"$checks_out"; then
      break
    fi
    (( SECONDS >= checks_deadline )) && break

    info "no checks registered yet — waiting for GitHub to schedule them..."
    sleep 5
  done

  printf '%s\n' "$checks_out" | sed 's/^/    /'

  if [[ $checks_rc -ne 0 ]]; then
    if grep -qi 'no checks reported' <<<"$checks_out"; then
      printf '\n'
      info "WARNING: no CI checks appeared within ${CHECKS_WAIT_SECONDS}s —"
      info "nothing verified lint, tests or build."
      confirm "Merge anyway?"
    else
      die "CI checks failed — fix them, then re-run this script"
    fi
  fi
fi

step "Merge"
confirm "Squash-merge $BRANCH into $BASE_BRANCH?"
run gh pr merge "$BRANCH" --squash --delete-branch

# ---------------------------------------------------------------- tag

step "Tag $BASE_BRANCH"

run git checkout "$BASE_BRANCH"
run git pull --ff-only origin "$BASE_BRANCH"

if [[ "$DRY_RUN" != "1" ]]; then
  info "tagging $(git rev-parse --short HEAD): $(git log -1 --pretty=%s)"
fi

run git tag "$TAG"
run git push origin "$TAG"

# ---------------------------------------------------------------- build

step "Watch the image build"

if [[ "$DRY_RUN" == "1" ]]; then
  info "(dry run) would watch workflow 'Publish CMS image' for tag $TAG"
else
  # The push event needs a moment to register before the run is queryable.
  sleep 10
  run_id="$(gh run list \
    --workflow "Publish CMS image" \
    --limit 1 \
    --json databaseId,headBranch \
    --jq '.[0].databaseId')"
  [[ -n "$run_id" && "$run_id" != "null" ]] \
    || die "could not find the workflow run — check: gh run list --workflow 'Publish CMS image'"

  info "run id: $run_id"
  gh run watch "$run_id" --exit-status
fi

# ---------------------------------------------------------------- digest

step "Resolve the image digest"

DIGEST=""
if [[ "$DRY_RUN" != "1" ]]; then
  # The GitHub Packages API maps a version tag back to its immutable digest.
  # Needs the read:packages scope: gh auth refresh -s read:packages
  for endpoint in \
    "/orgs/get2knowio/packages/container/hola-get2know-cms-web/versions" \
    "/users/get2knowio/packages/container/hola-get2know-cms-web/versions"
  do
    DIGEST="$(gh api --paginate "$endpoint" \
      --jq ".[] | select(.metadata.container.tags[]? == \"${VERSION}\") | .name" \
      2>/dev/null | head -1 || true)"
    [[ -n "$DIGEST" ]] && break
  done

  # Fallback: ask the registry directly.
  if [[ -z "$DIGEST" ]] && command -v docker >/dev/null; then
    info "packages API returned nothing — trying the registry"
    DIGEST="$(docker buildx imagetools inspect "${IMAGE}:${VERSION}" \
      --format '{{.Manifest.Digest}}' 2>/dev/null || true)"
  fi
fi

printf '\n'
if [[ -n "$DIGEST" ]]; then
  bold "Pin this in pofallon/hola-apps -> src/get2know-cms/src/compose.yaml (web service):"
  # Tag AND digest — the existing pin carries both. The tag is human-readable
  # provenance; the digest is what actually resolves.
  printf '\n    image: %s:%s@%s\n' "$IMAGE" "$VERSION" "$DIGEST"
else
  bold "Could not resolve the digest automatically."
  info "It is printed in the workflow job summary:"
  info "  gh run view --web --workflow 'Publish CMS image'"
  info "Or grant the scope and retry: gh auth refresh -s read:packages"
fi

cat <<EOF

Remaining steps (different repo: pofallon/hola-apps):

  1. Pin the image above in  src/get2know-cms/src/compose.yaml
  2. Set the PACKAGE version to ${VERSION} in that app's package.json AND
     src/manifest.json. Since package 0.1.20 the package version is kept in
     LOCKSTEP with the image tag, deliberately, so "which image is bundle X
     running?" needs no lookup table. (They diverged up to 0.1.19 — package
     0.1.19 shipped image 0.1.15 — which is why older notes here said to just
     bump the patch. Don't; match the image.)
  3. node scripts/generate-catalog.mjs
     Not a publish step — CI regenerates catalog.json on merge. But the PR
     gate FAILS on a stale catalog.json, so commit the regenerated file.
  4. Push, open a PR, merge. CI does the rest:
       .github/workflows/publish.yml  oras-pushes the package to GHCR
       .github/workflows/catalog.yml  regenerates + commits catalog.json
     No oras and no docker login needed locally.
  5. UPDATE the app in Hola — promote in place. Never uninstall to update:
     that drops the Postgres and media volumes.

EOF
