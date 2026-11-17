import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Data-only migration (no schema change).
 *
 * Post dates are day-only. Payload's picker stores them at 12:00 UTC, but posts
 * written by the content import, the REST API or the MCP server were stored at
 * 00:00 UTC, which the admin renders as the previous day in any time zone west
 * of Greenwich. Move every stored post date to noon UTC on its UTC calendar
 * day, in both the live rows and the version history. The public site formats
 * these dates in UTC, so what readers see does not change.
 *
 * Idempotent: rows already at noon are left alone.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "posts"
   SET "date" = (date_trunc('day', "date" AT TIME ZONE 'UTC') + interval '12 hours') AT TIME ZONE 'UTC'
   WHERE "date" IS NOT NULL
     AND "date" <> (date_trunc('day', "date" AT TIME ZONE 'UTC') + interval '12 hours') AT TIME ZONE 'UTC';`)
  await db.execute(sql`
   UPDATE "_posts_v"
   SET "version_date" = (date_trunc('day', "version_date" AT TIME ZONE 'UTC') + interval '12 hours') AT TIME ZONE 'UTC'
   WHERE "version_date" IS NOT NULL
     AND "version_date" <> (date_trunc('day', "version_date" AT TIME ZONE 'UTC') + interval '12 hours') AT TIME ZONE 'UTC';`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Not reversible, and nothing to undo: the original times of day were an
  // accident of how each row was written and carried no meaning.
}
