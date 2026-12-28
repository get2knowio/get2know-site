# Research: Project Fields in the CMS

## 1. Where artwork is stored

**Decision**: `private-artwork/`, a folder inside the media folder, with its own `artwork` collection.

**Rationale**: The media folder is the only persistent volume the CMS has, so this survives updates and is in the same backup as today's images (FR-017), with no change to how the CMS is deployed.

**Cost**: The media folder is also `public/media`, so artwork has to be closed off on purpose. Testing found that a plain rewrite was not enough. Three public routes reached it, and each now has a guard and a test:

| Route | What was open | Guard |
|---|---|---|
| The server's `public/` folder | Any address with one letter percent-encoded, such as `/media/%70rivate-artwork/…`. Next matches rewrites before decoding and files after | `PRIVATE_ARTWORK_SOURCE` matches every spelling |
| Payload's image endpoint | `/api/media/file/private-artwork%2F…`. Payload checks only that the path stays inside the image folder | `refuseNestedFiles` on Media |
| The static export | Next copies `public/` into the site | `removePrivateArtwork`, which fails the build if any is left |

**Alternatives considered**: A second volume needs no guards, but changes the deployed package and the backup, and an update without that change would lose files silently. It is the better home if the package changes for another reason.

## 2. Keeping files as uploaded

**Decision**: No image options on the collection, plus a hook that puts a WebP's original bytes back.

**Rationale**: Payload stores PNG and SVG untouched when no options are set. It re-encodes every WebP, because it treats WebP as possibly animated, and has no setting for that. Found by comparing bytes.

## 3. Unsafe SVGs

**Decision**: Rely on Payload's own check for scripts, event handlers and embedded pages, and add a check for links to outside files. The added check allows only what is known to be safe (references within the file, and embedded PNG, JPEG, WebP or GIF) and refuses the rest.

**Rationale**: A list of what to refuse can be written around with escapes and encodings.

## 4. Rules that apply only when publishing

**Decision**: "A homepage project needs a family, phrase and color" is a field `validate`. "Not itself, not twice" is a `beforeValidate` hook.

**Rationale**: Payload skips `validate` when saving a draft, which is what FR-010 asks for. The related-project rules must hold for drafts too.

## 5. Names in the database

**Decision**: The new status is the field `lifecycle`, labeled "Status".

**Rationale**: `status` is today's field and `_status` is Payload's draft state. A third status column with a similar name invites the enum clash that spec 012 hit.

## 6. What's next starts published

**Decision**: The migration inserts and publishes it.

**Rationale**: Default values appear in the form but are not saved until someone publishes, and FR-021 needs words from the start.

## 7. Generating the migration

Run `migrate:create` and `generate:types` with `NODE_ENV` unset. With `production`, local sign-in is off, so Payload wants to drop the sessions table and stops at a prompt.

The generated `down` failed: it drops the artwork table with `CASCADE`, then drops constraints that are already gone. Those now use `IF EXISTS`.
