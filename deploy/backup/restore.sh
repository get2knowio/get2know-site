#!/usr/bin/env bash
#
# Restore drill for the Payload Postgres backups (spec 012, satisfies SC-007).
# Restores a dump into a SCRATCH database (default: payload_restore_test) so the
# drill never touches production, then verifies row counts of the core
# collections (posts / projects / merch) and echoes them.
#
# Usage:
#   deploy/backup/restore.sh [/path/to/payload-*.dump.gz]
#   # With no arg, fetches the latest dump from $BACKUP_S3_URI.
#
# See deploy/backup/README.md.

set -euo pipefail

RESTORE_DB="${RESTORE_DB:-payload_restore_test}"
BACKUP_S3_URI="${BACKUP_S3_URI:-}"
WORK_DIR="${WORK_DIR:-/tmp/payload-restore}"
DATABASE_URI="${DATABASE_URI:-}"

log() { echo "[restore] $(date -u +%Y-%m-%dT%H:%M:%SZ) $*"; }

# ── Derive PG* connection (same logic as backup.sh) ─────────────────────────
if [[ -n "$DATABASE_URI" ]]; then
  proto_removed="${DATABASE_URI#*://}"
  creds="${proto_removed%%@*}"
  hostpart="${proto_removed#*@}"
  : "${PGUSER:=${creds%%:*}}"
  : "${PGPASSWORD:=${creds#*:}}"
  hostport="${hostpart%%/*}"
  : "${PGHOST:=${hostport%%:*}}"
  _port="${hostport#*:}"
  [[ "$_port" != "$hostport" ]] && : "${PGPORT:=$_port}"
  export PGUSER PGPASSWORD PGHOST
  [[ -n "${PGPORT:-}" ]] && export PGPORT
fi

: "${PGHOST:=localhost}"
: "${PGPORT:=5432}"
: "${PGUSER:=payload}"
export PGHOST PGPORT PGUSER

# ── Resolve the dump file (arg or latest from S3) ───────────────────────────
dump_file="${1:-}"
if [[ -z "$dump_file" ]]; then
  [[ -n "$BACKUP_S3_URI" ]] || { echo "No dump arg and BACKUP_S3_URI unset" >&2; exit 1; }
  mkdir -p "$WORK_DIR"
  log "No dump given; finding latest under ${BACKUP_S3_URI}"
  latest_key="$(aws s3 ls "${BACKUP_S3_URI%/}/" | sort | tail -n1 | awk '{print $4}')"
  [[ -n "$latest_key" ]] || { echo "No dumps found at ${BACKUP_S3_URI}" >&2; exit 1; }
  dump_file="${WORK_DIR}/${latest_key}"
  log "Downloading ${BACKUP_S3_URI%/}/${latest_key}"
  aws s3 cp "${BACKUP_S3_URI%/}/${latest_key}" "$dump_file"
fi
[[ -f "$dump_file" ]] || { echo "Dump file not found: ${dump_file}" >&2; exit 1; }
log "Using dump: ${dump_file}"

# ── (Re)create the scratch DB so the drill is idempotent ────────────────────
log "Recreating scratch database ${RESTORE_DB} (prod is never touched)"
psql -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${RESTORE_DB};"
psql -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${RESTORE_DB};"

# ── Restore (gunzip -> pg_restore) ──────────────────────────────────────────
log "Restoring into ${RESTORE_DB}"
gunzip -c "$dump_file" \
  | pg_restore --no-owner --no-privileges --clean --if-exists --dbname="$RESTORE_DB"

# ── Verify: row counts of the core collections ──────────────────────────────
log "Verifying row counts in ${RESTORE_DB}:"
for tbl in posts projects merch; do
  if count="$(psql -d "$RESTORE_DB" -tAc "SELECT count(*) FROM ${tbl};" 2>/dev/null)"; then
    log "  ${tbl}: ${count} rows"
  else
    log "  ${tbl}: table not found (check collection slug / plural naming)"
  fi
done

log "Restore drill complete. Scratch DB '${RESTORE_DB}' left in place for inspection."
