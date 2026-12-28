# Payload backups (spec 012)

Daily `pg_dump` of the Payload Postgres database, copied off-host and retained
~30 days. Includes a restore drill to satisfy **SC-007**.

The dump holds the database only. Uploaded images and project artwork are files in
the `media` volume (artwork in its `private-artwork/` folder), so back that volume
up too, and keep the copy private: artwork can show unannounced projects.

## Scripts

- `backup.sh` — dump + gzip + off-host copy + prune. Run daily via cron.
- `restore.sh` — restore drill into a scratch DB, then verify row counts.

## Environment variables

Both scripts read the Postgres connection from standard `PG*` vars, or parse
`DATABASE_URI` (`postgres://user:pass@host:port/db`) when `PG*` are unset.

| Var              | Default                 | Used by  | Notes                                   |
| ---------------- | ----------------------- | -------- | --------------------------------------- |
| `DATABASE_URI`   | —                       | both     | Parsed into PG\* if those are unset.    |
| `PGHOST`         | `localhost`             | both     |                                         |
| `PGPORT`         | `5432`                  | both     |                                         |
| `PGUSER`         | `payload`               | both     |                                         |
| `PGPASSWORD`     | —                       | both     | Prefer a `~/.pgpass` file over env.     |
| `PGDATABASE`     | `payload`               | backup   | Source DB to dump.                      |
| `BACKUP_DIR`     | `/var/backups/payload`  | backup   | Local dump directory.                   |
| `RETENTION_DAYS` | `30`                    | backup   | Local prune window.                     |
| `BACKUP_S3_URI`  | —                       | both     | e.g. `s3://<BACKUP_S3_BUCKET>/payload`.   |
| `RESTORE_DB`     | `payload_restore_test`  | restore  | Scratch DB; prod is never touched.      |

> Off-host copy uses `aws s3 cp` by default. `rclone copy` or `scp` work just as
> well — swap the copy line in `backup.sh` for your transport of choice.

## Install the daily cron

Dump every day at 02:15 local time and log to syslog:

```cron
# m h  dom mon dow  command
15 2 * * * BACKUP_S3_URI=s3://<BACKUP_S3_BUCKET>/payload \
  DATABASE_URI=postgres://payload:CHANGE_ME@localhost:5432/payload \
  /path/to/site/deploy/backup/backup.sh >> /var/log/payload-backup.log 2>&1
```

For the dockerized homelab stack you can run it from the host against the
published port, or `docker compose exec` into the `postgres` service.

## Run the restore drill (SC-007)

Do this periodically (e.g. monthly) to prove the backups actually restore:

```bash
# Restore the latest off-host dump into the scratch DB and print row counts:
BACKUP_S3_URI=s3://<BACKUP_S3_BUCKET>/payload \
DATABASE_URI=postgres://payload:CHANGE_ME@localhost:5432/payload \
  deploy/backup/restore.sh

# ...or restore a specific local dump file:
deploy/backup/restore.sh /var/backups/payload/payload-payload-20260701T021500Z.dump.gz
```

The script recreates `payload_restore_test`, restores into it, and echoes the
`posts` / `projects` / `merch` row counts. Production is never modified.
