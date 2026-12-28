import { writeFile } from 'fs/promises';
import path from 'path';

import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  RequestContext,
} from 'payload';

/**
 * Keep a WebP upload exactly as it arrived (spec 013, FR-017).
 *
 * Payload treats every WebP as possibly animated and re-encodes it, lossily,
 * even when the collection sets no image options, and has no setting to stop
 * it. It also swaps the re-encoded bytes into `req.file`. So hold on to the
 * upload before Payload sees it, and put it back once Payload has written its
 * own version. PNG and SVG are already stored untouched.
 */
const KEY = 'originalUpload';

const original = (context: RequestContext, mimeType: unknown): Uint8Array | undefined =>
  mimeType === 'image/webp' ? (context[KEY] as Uint8Array | undefined) : undefined;

export const holdOriginalFile: CollectionBeforeOperationHook = ({ args, req }) => {
  req.context[KEY] = req.file?.data;
  return args;
};

export const recordOriginalSize: CollectionBeforeChangeHook = ({ data, req }) => {
  const bytes = original(req.context, data.mimeType);
  return bytes ? { ...data, filesize: bytes.length } : data;
};

export const restoreOriginalFile =
  (staticDir: string): CollectionAfterChangeHook =>
  async ({ doc, req }) => {
    const { filename, mimeType } = doc as { filename?: string; mimeType?: string };
    const bytes = original(req.context, mimeType);
    if (bytes && filename) await writeFile(path.join(staticDir, path.basename(filename)), bytes);
    return doc as Record<string, unknown>;
  };
