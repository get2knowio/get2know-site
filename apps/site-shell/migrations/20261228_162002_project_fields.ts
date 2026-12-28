import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_posts_topics" AS ENUM('agentic-engineering', 'trust-by-design', 'building-platforms', 'applied-intelligence');
  CREATE TYPE "public"."enum__posts_v_version_topics" AS ENUM('agentic-engineering', 'trust-by-design', 'building-platforms', 'applied-intelligence');
  CREATE TYPE "public"."enum_projects_color" AS ENUM('sunflower', 'sky', 'coral', 'lilac', 'mint', 'emerald', 'navy', 'plum', 'indigo', 'brick');
  CREATE TYPE "public"."enum_projects_picture_kind" AS ENUM('screenshot', 'terminal', 'none');
  CREATE TYPE "public"."enum_projects_family" AS ENUM('developer-tools', 'self-hosted-infrastructure', 'applications');
  CREATE TYPE "public"."enum_projects_lifecycle" AS ENUM('active', 'preview', 'research', 'deprecated', 'archived');
  CREATE TYPE "public"."enum__projects_v_version_color" AS ENUM('sunflower', 'sky', 'coral', 'lilac', 'mint', 'emerald', 'navy', 'plum', 'indigo', 'brick');
  CREATE TYPE "public"."enum__projects_v_version_picture_kind" AS ENUM('screenshot', 'terminal', 'none');
  CREATE TYPE "public"."enum__projects_v_version_family" AS ENUM('developer-tools', 'self-hosted-infrastructure', 'applications');
  CREATE TYPE "public"."enum__projects_v_version_lifecycle" AS ENUM('active', 'preview', 'research', 'deprecated', 'archived');
  CREATE TYPE "public"."enum_artwork_kind" AS ENUM('logo', 'screenshot');
  CREATE TYPE "public"."enum_whats_next_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__whats_next_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_about_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__about_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "posts_topics" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_posts_topics",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "posts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"projects_id" integer
  );
  
  CREATE TABLE "_posts_v_version_topics" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__posts_v_version_topics",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_posts_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"projects_id" integer
  );
  
  CREATE TABLE "projects_what_it_does_benefits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "projects_how_it_works_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "projects_getting_started_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "projects_related" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"project_id" integer,
  	"note" varchar
  );
  
  CREATE TABLE "_projects_v_version_what_it_does_benefits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_projects_v_version_how_it_works_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_projects_v_version_getting_started_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_projects_v_version_related" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"project_id" integer,
  	"note" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "artwork" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_artwork_kind" NOT NULL,
  	"alt" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric
  );
  
  CREATE TABLE "whats_next" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar DEFAULT 'get 2 know what''s next.',
  	"line" varchar DEFAULT 'We add new projects as they''re ready, so check back soon.',
  	"link_label" varchar DEFAULT 'Follow by RSS',
  	"link_url" varchar DEFAULT '/rss.xml',
  	"_status" "enum_whats_next_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_whats_next_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_headline" varchar DEFAULT 'get 2 know what''s next.',
  	"version_line" varchar DEFAULT 'We add new projects as they''re ready, so check back soon.',
  	"version_link_label" varchar DEFAULT 'Follow by RSS',
  	"version_link_url" varchar DEFAULT '/rss.xml',
  	"version__status" "enum__whats_next_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "about_principles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar
  );
  
  CREATE TABLE "about_founder_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "about" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"introduction" varchar,
  	"belief" varchar,
  	"families_developer_tools_title" varchar,
  	"families_developer_tools_description" varchar,
  	"families_self_hosted_infrastructure_title" varchar,
  	"families_self_hosted_infrastructure_description" varchar,
  	"families_applications_title" varchar,
  	"families_applications_description" varchar,
  	"founder_portrait_id" integer,
  	"founder_name" varchar,
  	"founder_role" varchar,
  	"founder_biography" varchar,
  	"founder_quote" varchar,
  	"contact_heading" varchar,
  	"contact_text" varchar,
  	"contact_button_label" varchar,
  	"contact_button_url" varchar,
  	"_status" "enum_about_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_about_v_version_principles" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_about_v_version_founder_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_about_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_headline" varchar,
  	"version_introduction" varchar,
  	"version_belief" varchar,
  	"version_families_developer_tools_title" varchar,
  	"version_families_developer_tools_description" varchar,
  	"version_families_self_hosted_infrastructure_title" varchar,
  	"version_families_self_hosted_infrastructure_description" varchar,
  	"version_families_applications_title" varchar,
  	"version_families_applications_description" varchar,
  	"version_founder_portrait_id" integer,
  	"version_founder_name" varchar,
  	"version_founder_role" varchar,
  	"version_founder_biography" varchar,
  	"version_founder_quote" varchar,
  	"version_contact_heading" varchar,
  	"version_contact_text" varchar,
  	"version_contact_button_label" varchar,
  	"version_contact_button_url" varchar,
  	"version__status" "enum__about_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "projects" ADD COLUMN "phrase" varchar;
  ALTER TABLE "projects" ADD COLUMN "color" "enum_projects_color";
  ALTER TABLE "projects" ADD COLUMN "logo_id" integer;
  ALTER TABLE "projects" ADD COLUMN "picture_kind" "enum_projects_picture_kind";
  ALTER TABLE "projects" ADD COLUMN "picture_screenshot_id" integer;
  ALTER TABLE "projects" ADD COLUMN "picture_terminal" varchar;
  ALTER TABLE "projects" ADD COLUMN "what_it_does_heading" varchar;
  ALTER TABLE "projects" ADD COLUMN "what_it_does_lead" varchar;
  ALTER TABLE "projects" ADD COLUMN "how_it_works_heading" varchar;
  ALTER TABLE "projects" ADD COLUMN "getting_started_heading" varchar;
  ALTER TABLE "projects" ADD COLUMN "getting_started_code" varchar;
  ALTER TABLE "projects" ADD COLUMN "repository" varchar;
  ALTER TABLE "projects" ADD COLUMN "runs_on" varchar;
  ALTER TABLE "projects" ADD COLUMN "family" "enum_projects_family";
  ALTER TABLE "projects" ADD COLUMN "lifecycle" "enum_projects_lifecycle";
  ALTER TABLE "projects" ADD COLUMN "on_homepage" boolean DEFAULT false;
  ALTER TABLE "_projects_v" ADD COLUMN "version_phrase" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_color" "enum__projects_v_version_color";
  ALTER TABLE "_projects_v" ADD COLUMN "version_logo_id" integer;
  ALTER TABLE "_projects_v" ADD COLUMN "version_picture_kind" "enum__projects_v_version_picture_kind";
  ALTER TABLE "_projects_v" ADD COLUMN "version_picture_screenshot_id" integer;
  ALTER TABLE "_projects_v" ADD COLUMN "version_picture_terminal" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_what_it_does_heading" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_what_it_does_lead" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_how_it_works_heading" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_getting_started_heading" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_getting_started_code" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_repository" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_runs_on" varchar;
  ALTER TABLE "_projects_v" ADD COLUMN "version_family" "enum__projects_v_version_family";
  ALTER TABLE "_projects_v" ADD COLUMN "version_lifecycle" "enum__projects_v_version_lifecycle";
  ALTER TABLE "_projects_v" ADD COLUMN "version_on_homepage" boolean DEFAULT false;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "artwork_id" integer;
  ALTER TABLE "posts_topics" ADD CONSTRAINT "posts_topics_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_projects_fk" FOREIGN KEY ("projects_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_version_topics" ADD CONSTRAINT "_posts_v_version_topics_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_projects_fk" FOREIGN KEY ("projects_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_what_it_does_benefits" ADD CONSTRAINT "projects_what_it_does_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_how_it_works_steps" ADD CONSTRAINT "projects_how_it_works_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_getting_started_steps" ADD CONSTRAINT "projects_getting_started_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects_related" ADD CONSTRAINT "projects_related_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "projects_related" ADD CONSTRAINT "projects_related_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_version_what_it_does_benefits" ADD CONSTRAINT "_projects_v_version_what_it_does_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_projects_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_version_how_it_works_steps" ADD CONSTRAINT "_projects_v_version_how_it_works_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_projects_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_version_getting_started_steps" ADD CONSTRAINT "_projects_v_version_getting_started_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_projects_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_projects_v_version_related" ADD CONSTRAINT "_projects_v_version_related_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_projects_v_version_related" ADD CONSTRAINT "_projects_v_version_related_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_projects_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_principles" ADD CONSTRAINT "about_principles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_founder_links" ADD CONSTRAINT "about_founder_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about" ADD CONSTRAINT "about_founder_portrait_id_media_id_fk" FOREIGN KEY ("founder_portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_about_v_version_principles" ADD CONSTRAINT "_about_v_version_principles_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_v_version_founder_links" ADD CONSTRAINT "_about_v_version_founder_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_v" ADD CONSTRAINT "_about_v_version_founder_portrait_id_media_id_fk" FOREIGN KEY ("version_founder_portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "posts_topics_order_idx" ON "posts_topics" USING btree ("order");
  CREATE INDEX "posts_topics_parent_idx" ON "posts_topics" USING btree ("parent_id");
  CREATE INDEX "posts_rels_order_idx" ON "posts_rels" USING btree ("order");
  CREATE INDEX "posts_rels_parent_idx" ON "posts_rels" USING btree ("parent_id");
  CREATE INDEX "posts_rels_path_idx" ON "posts_rels" USING btree ("path");
  CREATE INDEX "posts_rels_projects_id_idx" ON "posts_rels" USING btree ("projects_id");
  CREATE INDEX "_posts_v_version_topics_order_idx" ON "_posts_v_version_topics" USING btree ("order");
  CREATE INDEX "_posts_v_version_topics_parent_idx" ON "_posts_v_version_topics" USING btree ("parent_id");
  CREATE INDEX "_posts_v_rels_order_idx" ON "_posts_v_rels" USING btree ("order");
  CREATE INDEX "_posts_v_rels_parent_idx" ON "_posts_v_rels" USING btree ("parent_id");
  CREATE INDEX "_posts_v_rels_path_idx" ON "_posts_v_rels" USING btree ("path");
  CREATE INDEX "_posts_v_rels_projects_id_idx" ON "_posts_v_rels" USING btree ("projects_id");
  CREATE INDEX "projects_what_it_does_benefits_order_idx" ON "projects_what_it_does_benefits" USING btree ("_order");
  CREATE INDEX "projects_what_it_does_benefits_parent_id_idx" ON "projects_what_it_does_benefits" USING btree ("_parent_id");
  CREATE INDEX "projects_how_it_works_steps_order_idx" ON "projects_how_it_works_steps" USING btree ("_order");
  CREATE INDEX "projects_how_it_works_steps_parent_id_idx" ON "projects_how_it_works_steps" USING btree ("_parent_id");
  CREATE INDEX "projects_getting_started_steps_order_idx" ON "projects_getting_started_steps" USING btree ("_order");
  CREATE INDEX "projects_getting_started_steps_parent_id_idx" ON "projects_getting_started_steps" USING btree ("_parent_id");
  CREATE INDEX "projects_related_order_idx" ON "projects_related" USING btree ("_order");
  CREATE INDEX "projects_related_parent_id_idx" ON "projects_related" USING btree ("_parent_id");
  CREATE INDEX "projects_related_project_idx" ON "projects_related" USING btree ("project_id");
  CREATE INDEX "_projects_v_version_what_it_does_benefits_order_idx" ON "_projects_v_version_what_it_does_benefits" USING btree ("_order");
  CREATE INDEX "_projects_v_version_what_it_does_benefits_parent_id_idx" ON "_projects_v_version_what_it_does_benefits" USING btree ("_parent_id");
  CREATE INDEX "_projects_v_version_how_it_works_steps_order_idx" ON "_projects_v_version_how_it_works_steps" USING btree ("_order");
  CREATE INDEX "_projects_v_version_how_it_works_steps_parent_id_idx" ON "_projects_v_version_how_it_works_steps" USING btree ("_parent_id");
  CREATE INDEX "_projects_v_version_getting_started_steps_order_idx" ON "_projects_v_version_getting_started_steps" USING btree ("_order");
  CREATE INDEX "_projects_v_version_getting_started_steps_parent_id_idx" ON "_projects_v_version_getting_started_steps" USING btree ("_parent_id");
  CREATE INDEX "_projects_v_version_related_order_idx" ON "_projects_v_version_related" USING btree ("_order");
  CREATE INDEX "_projects_v_version_related_parent_id_idx" ON "_projects_v_version_related" USING btree ("_parent_id");
  CREATE INDEX "_projects_v_version_related_project_idx" ON "_projects_v_version_related" USING btree ("project_id");
  CREATE INDEX "artwork_updated_at_idx" ON "artwork" USING btree ("updated_at");
  CREATE INDEX "artwork_created_at_idx" ON "artwork" USING btree ("created_at");
  CREATE UNIQUE INDEX "artwork_filename_idx" ON "artwork" USING btree ("filename");
  CREATE INDEX "whats_next__status_idx" ON "whats_next" USING btree ("_status");
  CREATE INDEX "_whats_next_v_version_version__status_idx" ON "_whats_next_v" USING btree ("version__status");
  CREATE INDEX "_whats_next_v_created_at_idx" ON "_whats_next_v" USING btree ("created_at");
  CREATE INDEX "_whats_next_v_updated_at_idx" ON "_whats_next_v" USING btree ("updated_at");
  CREATE INDEX "_whats_next_v_latest_idx" ON "_whats_next_v" USING btree ("latest");
  CREATE INDEX "about_principles_order_idx" ON "about_principles" USING btree ("_order");
  CREATE INDEX "about_principles_parent_id_idx" ON "about_principles" USING btree ("_parent_id");
  CREATE INDEX "about_founder_links_order_idx" ON "about_founder_links" USING btree ("_order");
  CREATE INDEX "about_founder_links_parent_id_idx" ON "about_founder_links" USING btree ("_parent_id");
  CREATE INDEX "about_founder_founder_portrait_idx" ON "about" USING btree ("founder_portrait_id");
  CREATE INDEX "about__status_idx" ON "about" USING btree ("_status");
  CREATE INDEX "_about_v_version_principles_order_idx" ON "_about_v_version_principles" USING btree ("_order");
  CREATE INDEX "_about_v_version_principles_parent_id_idx" ON "_about_v_version_principles" USING btree ("_parent_id");
  CREATE INDEX "_about_v_version_founder_links_order_idx" ON "_about_v_version_founder_links" USING btree ("_order");
  CREATE INDEX "_about_v_version_founder_links_parent_id_idx" ON "_about_v_version_founder_links" USING btree ("_parent_id");
  CREATE INDEX "_about_v_version_founder_version_founder_portrait_idx" ON "_about_v" USING btree ("version_founder_portrait_id");
  CREATE INDEX "_about_v_version_version__status_idx" ON "_about_v" USING btree ("version__status");
  CREATE INDEX "_about_v_created_at_idx" ON "_about_v" USING btree ("created_at");
  CREATE INDEX "_about_v_updated_at_idx" ON "_about_v" USING btree ("updated_at");
  CREATE INDEX "_about_v_latest_idx" ON "_about_v" USING btree ("latest");
  ALTER TABLE "projects" ADD CONSTRAINT "projects_logo_id_artwork_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."artwork"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "projects" ADD CONSTRAINT "projects_picture_screenshot_id_artwork_id_fk" FOREIGN KEY ("picture_screenshot_id") REFERENCES "public"."artwork"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_projects_v" ADD CONSTRAINT "_projects_v_version_logo_id_artwork_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."artwork"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_projects_v" ADD CONSTRAINT "_projects_v_version_picture_screenshot_id_artwork_id_fk" FOREIGN KEY ("version_picture_screenshot_id") REFERENCES "public"."artwork"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_artwork_fk" FOREIGN KEY ("artwork_id") REFERENCES "public"."artwork"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "projects_logo_idx" ON "projects" USING btree ("logo_id");
  CREATE INDEX "projects_picture_picture_screenshot_idx" ON "projects" USING btree ("picture_screenshot_id");
  CREATE INDEX "_projects_v_version_version_logo_idx" ON "_projects_v" USING btree ("version_logo_id");
  CREATE INDEX "_projects_v_version_picture_version_picture_screenshot_idx" ON "_projects_v" USING btree ("version_picture_screenshot_id");
  CREATE INDEX "payload_locked_documents_rels_artwork_id_idx" ON "payload_locked_documents_rels" USING btree ("artwork_id");`)

  // What's next starts published, so the last homepage tab always has words to
  // show (spec 013, FR-021). Plain SQL rather than the Local API: a publish
  // through Payload would start a site build in the middle of a migration, and
  // later schema changes would break an old migration that relies on it. The
  // words are the column defaults above. About has no row, so it starts empty.
  await db.execute(sql`
   INSERT INTO "whats_next" ("_status", "updated_at", "created_at")
   VALUES ('published', now(), now());
   INSERT INTO "_whats_next_v" ("version__status", "version_updated_at", "version_created_at", "latest")
   VALUES ('published', now(), now(), true);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_posts_v_version_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_posts_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_what_it_does_benefits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_how_it_works_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_getting_started_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_related" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_projects_v_version_what_it_does_benefits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_projects_v_version_how_it_works_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_projects_v_version_getting_started_steps" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_projects_v_version_related" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "artwork" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "whats_next" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_whats_next_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "about_principles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "about_founder_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "about" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_about_v_version_principles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_about_v_version_founder_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_about_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "posts_topics" CASCADE;
  DROP TABLE "posts_rels" CASCADE;
  DROP TABLE "_posts_v_version_topics" CASCADE;
  DROP TABLE "_posts_v_rels" CASCADE;
  DROP TABLE "projects_what_it_does_benefits" CASCADE;
  DROP TABLE "projects_how_it_works_steps" CASCADE;
  DROP TABLE "projects_getting_started_steps" CASCADE;
  DROP TABLE "projects_related" CASCADE;
  DROP TABLE "_projects_v_version_what_it_does_benefits" CASCADE;
  DROP TABLE "_projects_v_version_how_it_works_steps" CASCADE;
  DROP TABLE "_projects_v_version_getting_started_steps" CASCADE;
  DROP TABLE "_projects_v_version_related" CASCADE;
  DROP TABLE "artwork" CASCADE;
  DROP TABLE "whats_next" CASCADE;
  DROP TABLE "_whats_next_v" CASCADE;
  DROP TABLE "about_principles" CASCADE;
  DROP TABLE "about_founder_links" CASCADE;
  DROP TABLE "about" CASCADE;
  DROP TABLE "_about_v_version_principles" CASCADE;
  DROP TABLE "_about_v_version_founder_links" CASCADE;
  DROP TABLE "_about_v" CASCADE;
  ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS "projects_logo_id_artwork_id_fk";
  
  ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS "projects_picture_screenshot_id_artwork_id_fk";
  
  ALTER TABLE "_projects_v" DROP CONSTRAINT IF EXISTS "_projects_v_version_logo_id_artwork_id_fk";
  
  ALTER TABLE "_projects_v" DROP CONSTRAINT IF EXISTS "_projects_v_version_picture_screenshot_id_artwork_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_artwork_fk";
  
  DROP INDEX "projects_logo_idx";
  DROP INDEX "projects_picture_picture_screenshot_idx";
  DROP INDEX "_projects_v_version_version_logo_idx";
  DROP INDEX "_projects_v_version_picture_version_picture_screenshot_idx";
  DROP INDEX "payload_locked_documents_rels_artwork_id_idx";
  ALTER TABLE "projects" DROP COLUMN "phrase";
  ALTER TABLE "projects" DROP COLUMN "color";
  ALTER TABLE "projects" DROP COLUMN "logo_id";
  ALTER TABLE "projects" DROP COLUMN "picture_kind";
  ALTER TABLE "projects" DROP COLUMN "picture_screenshot_id";
  ALTER TABLE "projects" DROP COLUMN "picture_terminal";
  ALTER TABLE "projects" DROP COLUMN "what_it_does_heading";
  ALTER TABLE "projects" DROP COLUMN "what_it_does_lead";
  ALTER TABLE "projects" DROP COLUMN "how_it_works_heading";
  ALTER TABLE "projects" DROP COLUMN "getting_started_heading";
  ALTER TABLE "projects" DROP COLUMN "getting_started_code";
  ALTER TABLE "projects" DROP COLUMN "repository";
  ALTER TABLE "projects" DROP COLUMN "runs_on";
  ALTER TABLE "projects" DROP COLUMN "family";
  ALTER TABLE "projects" DROP COLUMN "lifecycle";
  ALTER TABLE "projects" DROP COLUMN "on_homepage";
  ALTER TABLE "_projects_v" DROP COLUMN "version_phrase";
  ALTER TABLE "_projects_v" DROP COLUMN "version_color";
  ALTER TABLE "_projects_v" DROP COLUMN "version_logo_id";
  ALTER TABLE "_projects_v" DROP COLUMN "version_picture_kind";
  ALTER TABLE "_projects_v" DROP COLUMN "version_picture_screenshot_id";
  ALTER TABLE "_projects_v" DROP COLUMN "version_picture_terminal";
  ALTER TABLE "_projects_v" DROP COLUMN "version_what_it_does_heading";
  ALTER TABLE "_projects_v" DROP COLUMN "version_what_it_does_lead";
  ALTER TABLE "_projects_v" DROP COLUMN "version_how_it_works_heading";
  ALTER TABLE "_projects_v" DROP COLUMN "version_getting_started_heading";
  ALTER TABLE "_projects_v" DROP COLUMN "version_getting_started_code";
  ALTER TABLE "_projects_v" DROP COLUMN "version_repository";
  ALTER TABLE "_projects_v" DROP COLUMN "version_runs_on";
  ALTER TABLE "_projects_v" DROP COLUMN "version_family";
  ALTER TABLE "_projects_v" DROP COLUMN "version_lifecycle";
  ALTER TABLE "_projects_v" DROP COLUMN "version_on_homepage";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "artwork_id";
  DROP TYPE "public"."enum_posts_topics";
  DROP TYPE "public"."enum__posts_v_version_topics";
  DROP TYPE "public"."enum_projects_color";
  DROP TYPE "public"."enum_projects_picture_kind";
  DROP TYPE "public"."enum_projects_family";
  DROP TYPE "public"."enum_projects_lifecycle";
  DROP TYPE "public"."enum__projects_v_version_color";
  DROP TYPE "public"."enum__projects_v_version_picture_kind";
  DROP TYPE "public"."enum__projects_v_version_family";
  DROP TYPE "public"."enum__projects_v_version_lifecycle";
  DROP TYPE "public"."enum_artwork_kind";
  DROP TYPE "public"."enum_whats_next_status";
  DROP TYPE "public"."enum__whats_next_v_version_status";
  DROP TYPE "public"."enum_about_status";
  DROP TYPE "public"."enum__about_v_version_status";`)
}
