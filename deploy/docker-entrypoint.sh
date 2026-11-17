#!/bin/sh
# Container boot for the Payload CMS server (spec 012).
#
# Order: wait for Postgres → (conditionally) migrate → verify schema → start the
# server. This lives in the image (not the compose command) so the boot contract
# ships and versions with the runtime.
#
# Why the migrate is CONDITIONAL: `payload migrate` shows an interactive
# "It looks like you've run Payload in dev mode…" prompt — and HANGS in a
# non-TTY container — whenever payload_migrations carries a dev-push sentinel
# (name='dev', batch=-1). A database restored from a dev-environment dump
# inherits that sentinel, so we must not run `migrate` blindly.
#
# How the condition is decided: deploy/migrate-guard.cjs queries Postgres
# directly (payload_migrations rows vs. the migration files on disk). It replaced
# a `payload migrate:status | grep '│' | grep -qw 'No'` heuristic that FAILED
# OPEN — any condition that stopped it seeing the "No" rows (slow first
# connection, an error swallowed by `2>/dev/null`, colorized output rendering
# differently under a pipe) read as "up to date", and the server booted on an
# empty database and 500'd on every content page.
#
# The contract now: an indeterminate state is a BOOT FAILURE, not a skip. Every
# step below either succeeds or exits non-zero, and nothing is sent to /dev/null
# that could hide the reason.
set -eu

cd /app

echo "[boot] waiting for Postgres…"
# Derive host/port from DATABASE_URI so the image isn't coupled to the compose
# service name. Bounded — never wait forever without saying why.
WAIT_ATTEMPTS=60
attempt=1
while [ "$attempt" -le "$WAIT_ATTEMPTS" ]; do
  if node -e "const u=new URL(process.env.DATABASE_URI);require('net').createConnection(Number(u.port)||5432,u.hostname).on('connect',()=>process.exit(0)).on('error',()=>process.exit(1))" 2>/dev/null; then
    break
  fi
  if [ "$attempt" -eq "$WAIT_ATTEMPTS" ]; then
    echo "[boot] FATAL: Postgres not reachable after ${WAIT_ATTEMPTS} attempts" >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 2
done
echo "[boot] Postgres reachable."

# Decide from the database itself, not from parsed CLI output. stderr is left
# attached so any failure lands in the container log.
if ! DECISION="$(node /app/deploy/migrate-guard.cjs decide)"; then
  echo "[boot] FATAL: could not determine migration state — refusing to start the server" >&2
  exit 1
fi

cd /app/apps/site-shell
case "$DECISION" in
  migrate)
    echo "[boot] pending migrations — running migrate"
    # </dev/null so an unexpected interactive prompt fails fast instead of
    # hanging the container forever.
    ./node_modules/.bin/payload migrate </dev/null
    ;;
  skip-up-to-date)
    echo "[boot] schema up to date — skipping migrate"
    ;;
  skip-dev-sentinel)
    echo "[boot] dev-push sentinel present — skipping migrate (see warnings above)"
    ;;
  *)
    echo "[boot] FATAL: unrecognized migration decision '${DECISION}'" >&2
    exit 1
    ;;
esac

# Never start the server on a schema that isn't there. This is the check that
# would have caught the original failure at boot instead of at request time.
cd /app
if ! node /app/deploy/migrate-guard.cjs verify; then
  echo "[boot] FATAL: schema verification failed — refusing to start the server" >&2
  exit 1
fi

echo "[boot] starting server"
exec npm run -w apps/site-shell start
