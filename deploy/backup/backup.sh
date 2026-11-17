#!/usr/bin/env bash
#
# Daily Postgres backup for the Payload CMS (spec 012).
# - pg_dump the Payload database (custom format, gzipped)
# - copy the dump OFF-HOST (default: `aws s3 cp` to $BACKUP_S3_URI)
# - prune local dumps older than $RETENTION_DAYS (default 30)
#
# Connection: reads standard PG* env vars, or parses DATABASE_URI if PG* unset.
# Off-host copy: aws s3 cp is used here, but rclone or scp work equally well —
# swap the OFFHOST_COPY block below for your transport of choice.
#
# Install as a cron job — see deploy/backup/README.md.

set -euo pipefail

# ── Config (env-overridable) ────────────────────────────────────────────────
BACKUP_DIR="${BACKUP_DIR:-/var/backups/payload}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
BACKUP_S3_URI="${BACKUP_S3_URI:-}"   # e.g. s3://<BACKUP_S3_BUCKET>/payload
DATABASE_URI="${DATABASE_URI:-}"

log() { echo "[backup] $(date -u +%Y-%m-%dT%H:%M:%SZ) $*"; }

# ── Derive PG* connection from DATABASE_URI when not explicitly set ──────────
# DATABASE_URI form: postgres://user:pass@host:port/dbname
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
  : "${PGDATABASE:=${hostpart#*/}}"
  # Strip any ?query string from the database name.
  PGDATABASE="${PGDATABASE%%\?*}"
  export PGUSER PGPASSWORD PGHOST PGDATABASE
  [[ -n "${PGPORT:-}" ]] && export PGPORT
fi

: "${PGHOST:=localhost}"
: "${PGPORT:=5432}"
: "${PGUSER:=payload}"
: "${PGDATABASE:=payload}"
export PGHOST PGPORT PGUSER PGDATABASE

# ── Run ─────────────────────────────────────────────────────────────────────
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
dump_file="${BACKUP_DIR}/payload-${PGDATABASE}-${timestamp}.dump.gz"

mkdir -p "$BACKUP_DIR"

log "Dumping ${PGDATABASE} from ${PGHOST}:${PGPORT} as ${PGUSER}"
# -Fc = custom format (needed by pg_restore); pipe through gzip.
pg_dump --format=custom --no-owner --no-privileges "$PGDATABASE" \
  | gzip -9 > "$dump_file"
log "Wrote $(du -h "$dump_file" | cut -f1) -> ${dump_file}"

# ── Off-host copy (aws s3 cp shown; rclone/scp interchangeable) ──────────────
if [[ -n "$BACKUP_S3_URI" ]]; then
  log "Copying off-host: ${dump_file} -> ${BACKUP_S3_URI%/}/"
  aws s3 cp "$dump_file" "${BACKUP_S3_URI%/}/$(basename "$dump_file")"
  log "Off-host copy complete"
else
  log "BACKUP_S3_URI unset — skipping off-host copy (LOCAL ONLY, not durable!)"
fi

# ── Prune local dumps older than retention window ───────────────────────────
log "Pruning local dumps older than ${RETENTION_DAYS} days in ${BACKUP_DIR}"
find "$BACKUP_DIR" -type f -name 'payload-*.dump.gz' -mtime "+${RETENTION_DAYS}" -print -delete \
  | sed 's/^/[backup] pruned /' || true

log "Done"
