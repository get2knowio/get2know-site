import type { CollectionConfig } from 'payload';

type UploadConfig = Exclude<CollectionConfig['upload'], boolean | undefined>;
type FileHandler = NonNullable<UploadConfig['handlers']>[number];

/**
 * Serve files that sit directly in the collection's folder, and nothing below
 * it (spec 013, FR-004).
 *
 * Images are public and private artwork is stored in a folder inside the image
 * folder, so without this `/api/media/file/private-artwork%2Flogo.svg` would
 * hand artwork to anyone. Payload checks only that the path stays inside the
 * image folder. No real image has a slash in its name.
 */
export const refuseNestedFiles: FileHandler = (_req, { params }) => {
  if (/[/\\]/.test(params.filename)) {
    return Response.json({ errors: [{ message: 'Not found.' }] }, { status: 404 });
  }
  return undefined;
};
