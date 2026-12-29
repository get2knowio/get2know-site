# Quickstart: Safe Announcing

## Check it on a copy

Never run these against the live database or with real AWS keys. Point the AWS SDK at a stand-in with `AWS_ENDPOINT_URL`.

1. Restore a backup into a scratch database, and unpack the uploaded files into `public/media`.
2. Build the site from the commit before this one and keep its `out/`.
3. Apply the change: `NODE_ENV=production npx payload migrate`. Every published project has an announced date.
4. Build and start the server, sign in, and press **Update the site now** on the dashboard. Compare `out/` with the first one, with inline scripts and build ids removed (SC-003).
5. Create a draft project called Lantern with an image, a logo and a repository. Link a published post to it and publish the post. Search `out/` for all of them (SC-001).
6. Mention Lantern in the post. The update stops, and the dashboard names both (SC-002, SC-006).
7. Allow the name and try again. Then take the name out and turn the switch off.
8. Publish Lantern, look for it on every page, and unpublish it without touching anything else (SC-004).
9. With an assistant's key, try to publish, unpublish, create and change a project (SC-005).
10. Restart the server during an update. It starts another by itself.

## Release it

Merging does not update the live CMS. When the owner says to release:

1. Take a fresh backup of the database **and** the uploaded files. The daily backup covers only the database.
2. Check that the live CMS already runs spec 013, and that no `dev` row is in its list of applied changes (see [spec 013's quickstart](../013-project-fields/quickstart.md)).
3. Tag the merged commit on `main` as `cms-v<version>`, which builds the image. Then update the package that pins the image, and update the app in place.
4. Open the dashboard. It can't compare the site yet, so press **Update the site now**. If the update stops, an old post or page already mentions a draft: follow the dashboard.
5. Anything outside the CMS that reads `/api/media` without signing in stops working. The site itself doesn't.

## Go back

Return to the earlier image and restore the backup from step 1. The migration's `down` also works, and discards the announced dates and the record of the live site.
