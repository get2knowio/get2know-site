import config from '@payload-config';
import { getPayload, type Payload } from 'payload';

/**
 * Payload Local API client (in-process). Used by the static build to read
 * content with no HTTP round-trip (contracts/content-model.md, FR-014).
 * Cached across calls within a single build/runtime.
 */
let cached: Promise<Payload> | undefined;

export const getCms = (): Promise<Payload> => {
  if (!cached) {
    cached = getPayload({ config });
  }
  return cached;
};
