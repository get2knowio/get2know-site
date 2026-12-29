import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_update" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"state" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "projects" ADD COLUMN "announced_at" timestamp(3) with time zone;
  ALTER TABLE "projects" ADD COLUMN "name_allowed" boolean DEFAULT false;
  ALTER TABLE "_projects_v" ADD COLUMN "version_announced_at" timestamp(3) with time zone;
  ALTER TABLE "_projects_v" ADD COLUMN "version_name_allowed" boolean DEFAULT false;`)

  // Whatever was public before this version has been announced already: the
  // projects that are published now, and any that a kept version shows were
  // published once. Dated by the oldest published version still on record.
  await db.execute(sql`
  WITH "announced" AS (
    SELECT "projects"."id", COALESCE(MIN("_projects_v"."created_at"), "projects"."created_at") AS "at"
    FROM "projects"
    LEFT JOIN "_projects_v"
      ON "_projects_v"."parent_id" = "projects"."id" AND "_projects_v"."version__status" = 'published'
    GROUP BY "projects"."id"
    HAVING "projects"."_status" = 'published' OR COUNT("_projects_v"."id") > 0
  ), "main" AS (
    UPDATE "projects" SET "announced_at" = "announced"."at"
    FROM "announced" WHERE "projects"."id" = "announced"."id"
  )
  UPDATE "_projects_v" SET "version_announced_at" = "announced"."at"
  FROM "announced" WHERE "_projects_v"."parent_id" = "announced"."id";`)

  // Posts that were public before count as shared, so none is shared again.
  await db.execute(sql`
  INSERT INTO "site_update" ("state", "updated_at", "created_at")
  SELECT jsonb_build_object('shared', COALESCE(jsonb_agg("public"."id"::text), '[]'::jsonb)), now(), now()
  FROM (
    SELECT "id" FROM "posts" WHERE "_status" = 'published'
    UNION
    SELECT "parent_id" FROM "_posts_v" WHERE "version__status" = 'published' AND "parent_id" IS NOT NULL
  ) AS "public";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "site_update" CASCADE;
  ALTER TABLE "projects" DROP COLUMN "announced_at";
  ALTER TABLE "projects" DROP COLUMN "name_allowed";
  ALTER TABLE "_projects_v" DROP COLUMN "version_announced_at";
  ALTER TABLE "_projects_v" DROP COLUMN "version_name_allowed";`)
}
