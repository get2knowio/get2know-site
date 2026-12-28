import { type CollectionBeforeValidateHook, ValidationError } from 'payload';

interface RelatedRow {
  project?: number | { id: number } | null;
}

const projectId = (row: RelatedRow): number | undefined => {
  const { project } = row;
  return typeof project === 'object' && project !== null ? project.id : (project ?? undefined);
};

/**
 * Related projects (spec 013, FR-015): drop rows whose project was deleted, so
 * the entry still saves, and refuse a link to itself or the same project twice.
 *
 * A hook rather than field `validate`, because Payload skips `validate` when it
 * saves a draft.
 */
export const tidyRelatedProjects: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  const incoming = (data as { related?: RelatedRow[] | null } | undefined)?.related;
  if (!data || !Array.isArray(incoming)) return data;

  const related = incoming.filter((row) => projectId(row) !== undefined);
  const ownId = (originalDoc as { id?: number } | undefined)?.id;
  const seen = new Set<number>();

  related.forEach((row, index) => {
    const id = projectId(row);
    if (id === undefined) return;
    const message =
      id === ownId
        ? 'A project cannot be related to itself.'
        : seen.has(id)
          ? 'This project is already in the list.'
          : null;
    if (message) {
      throw new ValidationError(
        { collection: 'projects', errors: [{ path: `related.${index}.project`, message }] },
        req.t,
      );
    }
    seen.add(id);
  });

  return { ...data, related };
};
