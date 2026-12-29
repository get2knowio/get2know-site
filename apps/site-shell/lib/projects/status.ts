import type { ProjectStatus } from './types';

/**
 * The words for today's three-value `status` field. The redesign's badge has
 * five values of its own (components/ui/LifecycleBadge.tsx) and isn't derived
 * from this one.
 */
export const STATUS_LABELS: Record<ProjectStatus, string> = {
  ready: 'Give it a Try!',
  'in-progress': 'In Progress',
  'coming-soon': 'Coming Soon',
};
