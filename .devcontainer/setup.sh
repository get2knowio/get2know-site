#!/usr/bin/env bash
#
# Dev container post-create setup.
#   1. take ownership of the node_modules named volumes (see fix_volume_ownership)
#   2. npm install (install-strategy=nested, see .npmrc)
#   3. install `oras` — the OCI client used to publish Hola app packages
#      (see deploy/hola/README.md and pofallon/hola-apps).
#   4. install Playwright browsers so `npm run test:e2e` works on first run.
#
# Set PLAYWRIGHT_BROWSERS to change what step 4 installs, e.g.
#   PLAYWRIGHT_BROWSERS="chromium firefox webkit"   (all playwright.config.ts projects)
#   PLAYWRIGHT_BROWSERS=""                          (skip entirely)
set -euo pipefail

ORAS_VERSION="1.2.0"
PLAYWRIGHT_BROWSERS="${PLAYWRIGHT_BROWSERS-chromium}"

# The node_modules named volumes declared in docker-compose.yml, workspace-relative.
NODE_MODULES_VOLUMES=(
  "node_modules"
  "apps/site-shell/node_modules"
)

# Docker creates a named volume root-owned when the image has no content at the
# mount path to seed ownership from — which is the case for both node_modules
# mounts, since the workspace itself is a bind mount. The non-root `node` user
# then can't write into them and step 2 dies with:
#   npm error EACCES: permission denied, mkdir '/workspaces/site/node_modules/@types'
# The mountpoints are empty on creation, so a non-recursive chown is enough.
# Idempotent: already-writable volumes (i.e. every run after the first) are skipped.
fix_volume_ownership() {
  local dir
  for dir in "${NODE_MODULES_VOLUMES[@]}"; do
    if [ -d "$dir" ] && [ ! -w "$dir" ]; then
      echo "==> taking ownership of $dir"
      sudo chown "$(id -u):$(id -g)" "$dir"
    fi
  done
}

install_deps() {
  echo "==> npm install"
  npm install
}

# `oras version` prints several lines. Piping it to `head -1` lets head exit and
# close the pipe while oras is still writing, so oras dies of SIGPIPE and
# `set -o pipefail` turns that into exit 141 — a race that intermittently killed
# post-create right after a successful install. `sed -n 1p` reads the stream to
# EOF, so there is no early close and nothing gets SIGPIPE'd.
oras_version_line() {
  oras version | sed -n '1p'
}

install_oras() {
  if command -v oras >/dev/null 2>&1; then
    echo "==> oras already installed: $(oras_version_line)"
    return 0
  fi

  local oras_arch
  case "$(uname -m)" in
    x86_64 | amd64) oras_arch=amd64 ;;
    aarch64 | arm64) oras_arch=arm64 ;;
    *) echo "!! unsupported arch $(uname -m); skipping oras install" >&2; return 0 ;;
  esac

  echo "==> installing oras ${ORAS_VERSION} (${oras_arch})"
  local tmp
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' RETURN
  curl -fsSL \
    "https://github.com/oras-project/oras/releases/download/v${ORAS_VERSION}/oras_${ORAS_VERSION}_linux_${oras_arch}.tar.gz" \
    -o "$tmp/oras.tar.gz"
  tar -xzf "$tmp/oras.tar.gz" -C "$tmp" oras
  sudo install -m 0755 "$tmp/oras" /usr/local/bin/oras
  oras_version_line
}

install_playwright_browsers() {
  if [ -z "$PLAYWRIGHT_BROWSERS" ]; then
    echo "==> skipping Playwright browsers (PLAYWRIGHT_BROWSERS empty)"
    return 0
  fi

  echo "==> installing Playwright browsers: ${PLAYWRIGHT_BROWSERS}"
  # Non-fatal: a browser download failure shouldn't block the whole container.
  # shellcheck disable=SC2086
  if ! npm exec -w apps/site-shell -- playwright install --with-deps $PLAYWRIGHT_BROWSERS; then
    echo "!! Playwright browser install failed; run it manually with" >&2
    echo "   npm exec -w apps/site-shell -- playwright install --with-deps" >&2
  fi
}

fix_volume_ownership
install_deps
install_oras
install_playwright_browsers

echo "==> dev container ready: node $(node --version), npm $(npm --version)"
