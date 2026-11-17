'use client';

/**
 * Server-side Live Preview bridge (FR-016).
 *
 * The public routes are React Server Components that read drafts through the
 * Payload Local API, so there is no client-side data layer for Payload's
 * client live-preview hook to patch. `RefreshRouteOnSave` is the server-side
 * half of that contract: it listens for the admin's `payload-live-preview`
 * postMessage and re-runs the server render, so saving a draft updates the
 * iframe in place instead of leaving a stale page behind.
 *
 * Rendered only by the `/preview/...` routes, which the static export never
 * builds — so this never reaches the published site.
 */

import { RefreshRouteOnSave as PayloadLivePreview } from '@payloadcms/live-preview-react';
import { useRouter } from 'next/navigation';

export function RefreshOnSave({ serverURL }: { serverURL: string }) {
  const router = useRouter();
  // Wrapped rather than passed as `router.refresh` so the method keeps its
  // router `this` binding (@typescript-eslint/unbound-method).
  return <PayloadLivePreview refresh={() => router.refresh()} serverURL={serverURL} />;
}
