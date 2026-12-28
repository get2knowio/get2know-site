# Contract: Artwork Stays Private

Artwork can show a project that has not been announced. Until a later spec puts artwork on a page, all of this holds:

1. **On the CMS server**, artwork is served only by `/api/artwork/file/<name>`, only to someone signed in, and never cached by anything shared.
2. **Every other address answers 404**, including percent-encoded spellings, the image optimizer and `/api/media/file/…`.
3. **The static export contains no artwork.** `build:static` deletes the folder before anything else looks at `out/`, and fails if a file remains.
4. **AI assistant keys** can set a project's `logo` and screenshot by id, but have no artwork tools and cannot open the files.

Covered by `tests/unit/private-artwork.test.ts` and `tests/unit/private-artwork-access.test.ts`.

A later spec that puts artwork on a public page must copy only the files that a published page uses. It must not remove these guards.
