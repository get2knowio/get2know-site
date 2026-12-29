import type { JSX } from 'react';

import type { Project } from '@/payload-types';

export type Lifecycle = NonNullable<Project['lifecycle']>;

/** Each status has its own shape as well as its own color, so it reads in gray. */
const BADGES: Record<Lifecycle, { word: string; shape: JSX.Element }> = {
  active: { word: 'Active', shape: <circle cx="4" cy="4" r="4" fill="currentColor" /> },
  preview: {
    word: 'Preview',
    shape: (
      <>
        <circle cx="4" cy="4" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4 .75a3.25 3.25 0 0 1 0 6.5z" fill="currentColor" />
      </>
    ),
  },
  research: {
    word: 'Research',
    shape: <path d="M4 1 7 4 4 7 1 4z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />,
  },
  deprecated: { word: 'Deprecated', shape: <path d="M4 .8 7.7 7.2H.3z" fill="currentColor" /> },
  archived: {
    word: 'Archived',
    shape: <rect x="1" y="1" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />,
  },
};

/**
 * How mature a project is (spec 013's `lifecycle`). With no status there is no
 * badge. Never fill it in from the older `status` field: "Coming Soon" and
 * "Preview" don't mean the same thing.
 */
export function LifecycleBadge({ lifecycle }: { lifecycle: Lifecycle | null | undefined }) {
  const badge = lifecycle ? BADGES[lifecycle] : undefined;
  if (!badge) return null;
  return (
    <span className={`g2k-badge g2k-badge-${lifecycle} meta`}>
      <svg viewBox="0 0 8 8" aria-hidden="true">
        {badge.shape}
      </svg>
      {badge.word}
    </span>
  );
}
