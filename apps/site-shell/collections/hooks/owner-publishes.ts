import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
  type PayloadRequest,
} from 'payload';

import { updatesAreOff } from '../../lib/site-update/switch';

import { hasPublicCopy, wasPublic } from './publish';

/**
 * Only the owner announces a project (spec 014, FR-013 and FR-014).
 *
 * An AI assistant's key can write a project, but what it writes is always a
 * draft. Enforced here rather than in the assistant's instructions, because its
 * tool applies a change to the live entry unless it remembers to ask for a
 * draft.
 */

/**
 * A request made with an assistant's key rather than by someone signed in. The
 * MCP plugin runs as the key's owner, so the user alone doesn't tell.
 */
export const isAssistant = (req: PayloadRequest): boolean =>
  (req.payloadAPI as string) === 'MCP' ||
  Boolean(req.user && (req.user as { collection?: string }).collection !== 'users');

/** Fields that decide what may be said about a project before it is announced. */
const OWNER_FIELDS = ['announcedAt', 'nameAllowed'] as const;

const refuse = (what: string): never => {
  throw new APIError(
    `Only the site owner can ${what}, signed in to the CMS. You can save changes as a draft, and the owner publishes them.`,
    403,
    null,
    true,
  );
};

type ProjectData = Record<string, unknown> & { _status?: string };

export const assistantsSaveDrafts: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (!isAssistant(req)) return args;

  if (operation === 'delete' || operation === 'deleteByID') refuse('delete a project');
  if ((operation as string) === 'restoreVersion') refuse('restore an older version of a project');
  if (operation !== 'create' && operation !== 'update' && operation !== 'updateByID') return args;

  const { id, data } = args as { id?: number | string; data?: ProjectData };
  if (!data) return args;
  const { _status: status, ...changes } = data;
  const changesNothingElse = Object.values(changes).every((value) => value === undefined);
  const isLive = id !== undefined && (await hasPublicCopy(req, 'projects', id));

  // Changing a live project while calling it published is an ordinary edit, so
  // it becomes a draft. Anything else that asks to publish is refused.
  if (status === 'published' && (!isLive || changesNothingElse)) refuse('publish a project');
  if (status === 'draft' && isLive && changesNothingElse) refuse('take a project off the site');

  // An assistant may send back a whole entry it has read. What only the owner
  // sets is ignored rather than refused, and keeps its value.
  for (const field of OWNER_FIELDS) delete changes[field];

  return { ...args, data: { ...changes, _status: 'draft' }, draft: true };
};

/**
 * The last word, whatever route a change took: no key ever publishes.
 *
 * While updates to the live site are off, publishing announces nothing, so no
 * date is set and the name stays protected. The first save or take-down after
 * they are turned on sets it.
 */
export const keepAnnouncedDate: CollectionBeforeChangeHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  const project = data as ProjectData & { announcedAt?: string | null };
  const isPublishing = project._status === 'published';
  const now = updatesAreOff() ? null : new Date().toISOString();
  if (isPublishing && isAssistant(req)) refuse('publish a project');

  if (operation === 'create') {
    // A copy of an announced project hasn't been announced itself.
    return { ...data, announcedAt: isPublishing ? now : null };
  }

  const id = (originalDoc as { id?: number | string } | undefined)?.id;
  if (project.announcedAt) return data;
  if (wasPublic(req, collection.slug, id)) {
    // Published means announced, so the date can only be cleared after the
    // project has been taken down.
    const row = await req.payload.db.findOne<{ id: number; announcedAt?: string | null }>({
      collection: 'projects',
      req,
      where: { id: { equals: id } },
    });
    return { ...data, announcedAt: row?.announcedAt ?? now };
  }
  return isPublishing ? { ...data, announcedAt: now } : data;
};

export const ownerDeletes: CollectionBeforeDeleteHook = ({ req }) => {
  if (isAssistant(req)) refuse('delete a project');
};
