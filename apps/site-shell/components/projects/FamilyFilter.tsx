'use client';

import { useState, type ReactNode } from 'react';

export interface FilterGroup {
  id: string;
  /** On its button. A group without one shows only among all projects. */
  label: string | null;
  count: number;
  content: ReactNode;
}

/**
 * The Projects page's groups, with a button for each family once there are two
 * (spec 018, FR-006). Without JavaScript the buttons don't show and every group
 * does.
 */
export function FamilyFilter({ groups }: { groups: readonly FilterGroup[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const families = groups.filter((group) => group.label !== null);

  const pick = (group: FilterGroup | null) => {
    setPicked(group?.id ?? null);
    const count = group?.count ?? groups.reduce((sum, one) => sum + one.count, 0);
    setSaid(`Showing ${count} ${count === 1 ? 'project' : 'projects'}${group?.label ? ` in ${group.label}` : ''}.`);
  };

  return (
    <>
      {families.length > 1 ? (
        <div className="site-filter" role="group" aria-label="Show projects by family">
          {[null, ...families].map((group) => (
            <button
              key={group?.id ?? 'all'}
              type="button"
              className="site-filter__button label"
              aria-pressed={picked === (group?.id ?? null)}
              onClick={() => {
                pick(group);
              }}
            >
              {group?.label ?? 'All projects'}
            </button>
          ))}
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      {groups.map((group) => (
        <div key={group.id} hidden={picked !== null && picked !== group.id}>
          {group.content}
        </div>
      ))}
    </>
  );
}
