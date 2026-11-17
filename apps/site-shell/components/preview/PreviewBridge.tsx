/**
 * Server half of the Live Preview bridge (FR-016).
 *
 * Reads the admin's origin server-side — `PAYLOAD_PUBLIC_SERVER_URL` is not a
 * `NEXT_PUBLIC_` var, so the client component cannot read it itself — and hands
 * it to `RefreshOnSave`, which uses it to reject postMessages from any other
 * origin. Render this only on a preview request.
 */

import { RefreshOnSave } from './RefreshOnSave';

export function PreviewBridge() {
  const serverURL = process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000';
  return <RefreshOnSave serverURL={serverURL} />;
}
