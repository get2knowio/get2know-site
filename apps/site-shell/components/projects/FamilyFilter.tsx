'use client';

import { useState, type ReactNode } from 'react';

import { FilterButtons } from '@/components/ui/FilterButtons';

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
  const families = groups.flatMap((group) => (group.label === null ? [] : [{ ...group, label: group.label }]));

  const pick = (group: FilterGroup | null) => {
    setPicked(group?.id ?? null);
    const count = group?.count ?? groups.reduce((sum, one) => sum + one.count, 0);
    setSaid(`Showing ${count} ${count === 1 ? 'project' : 'projects'}${group?.label ? ` in ${group.label}` : ''}.`);
  };

  return (
    <>
      {families.length > 1 ? (
        <FilterButtons
          label="Show projects by family"
          all="All projects"
          options={families}
          picked={picked}
          onPick={(id) => {
            pick(families.find((family) => family.id === id) ?? null);
          }}
        />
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
