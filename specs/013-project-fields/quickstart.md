# Quickstart: Project Fields in the CMS

## Check it on a copy

Never run these against the live database.

1. Restore a backup into a scratch database, and unpack the uploaded files into `public/media`.
2. Build the site from the commit before this one and keep its `out/`.
3. Apply the change: `NODE_ENV=production npx payload migrate`.
4. Open, save and publish every project and post with no new field filled in (SC-001).
5. Create a draft project called Lantern with every field filled in, a logo and a screenshot. Link a published post to it.
6. Run `npm run build:static` and compare `out/` with the first one (SC-002). Two builds of the *same* commit already differ in the build id and in the order of some script data, so compare the pages with their inline scripts removed. Sitemap times change for entries saved in step 4.
7. Search `out/` for `lantern` and `private-artwork`. There must be nothing (SC-003).
8. Download each artwork file while signed in and compare it with the original (SC-005). Then try it signed out.

## Release it

Merging does not update the live CMS. When the owner says to release:

1. Take a fresh backup of the database **and** the uploaded files. The daily backup covers only the database.
2. Check which version the live CMS runs.
3. Check that no `dev` row is in its list of applied changes. With one, the startup check skips new changes and the CMS runs without the new fields:
   ```sql
   select name, batch from payload_migrations where batch = -1;
   ```
4. Tag the merged commit on `main` as `cms-v<version>`, which builds the image. Then update the package that pins the image, and update the app in place. (`deploy/release-cms.sh` releases from a branch and refuses to run on `main`.)
5. The change is applied at startup. Open a project and look for the Look and Page sections tabs, then open What's next.

## Go back

Return to the earlier image and restore the backup from step 1. The migration's `down` also works, but discards anything typed into the new fields.
