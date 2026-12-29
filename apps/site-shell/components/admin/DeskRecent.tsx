import type { ServerProps } from 'payload';
import React from 'react';

import { relativeTime, shortDate } from '../../lib/admin/format';
import type { PendingKind } from '../../lib/publish-queue/pending';
import { getPendingPublish } from '../../lib/publish-queue/query';

/**
 * "Recent posts" and "Projects" side by side on the dashboard
 * (admin.components.beforeDashboard, after the pending-publish panel).
 *
 * Each row says, in words, whether the thing is on the public site. The
 * collection lists cannot: a live doc with newer draft edits still reads
 * "Published" there. The live/draft state comes from the same
 * `getPendingPublish` query that drives the pending panel and the MCP
 * endpoint, so all three agree.
 */

const RECENT_POSTS = 6;

type LiveState = PendingKind | 'live';

const STATE_LABEL: Record<LiveState, string> = {
  live: 'Live',
  changed: 'Live, edits not published',
  new: 'Draft',
  withdrawn: 'Taken down',
};

const PROJECT_STATUS: Record<string, string> = {
  ready: 'Ready',
  'in-progress': 'In progress',
  'coming-soon': 'Coming soon',
};

const StateTag = ({ state }: { state: LiveState }) => (
  <span className={`g2k-state g2k-state--${state}`}>{STATE_LABEL[state]}</span>
);

export const DeskRecent = async ({ payload, user }: ServerProps) => {
  if (!user) return null;
  const adminRoute = payload.config.routes.admin;

  const [posts, projects, pending] = await Promise.all([
    payload.find({
      collection: 'posts',
      depth: 0,
      // Latest working copy, so a retitled draft shows its new title.
      draft: true,
      limit: RECENT_POSTS,
      overrideAccess: false,
      sort: '-updatedAt',
      user,
    }),
    payload.find({
      collection: 'projects',
      depth: 0,
      draft: true,
      limit: 50,
      overrideAccess: false,
      pagination: false,
      sort: 'order',
      user,
    }),
    getPendingPublish(payload),
  ]);

  const pendingKind = new Map(
    pending.items.map((item) => [`${item.collection}:${String(item.id)}`, item.kind] as const),
  );
  const stateOf = (collection: string, id: number | string): LiveState =>
    pendingKind.get(`${collection}:${String(id)}`) ?? 'live';

  return (
    <div className="g2k-recent">
      <section aria-labelledby="g2k-recent-posts" className="g2k-recent__col">
        <header className="g2k-recent__head">
          <h2 id="g2k-recent-posts">Recent posts</h2>
          <a href={`${adminRoute}/collections/posts`}>All posts</a>
        </header>
        {posts.docs.length === 0 ? (
          <p className="g2k-recent__empty">
            No posts yet. <a href={`${adminRoute}/collections/posts/create`}>Write the first one</a>.
          </p>
        ) : (
          <ul className="g2k-recent__list">
            {posts.docs.map((post) => (
              <li key={post.id}>
                <a className="g2k-recent__title" href={`${adminRoute}/collections/posts/${String(post.id)}`}>
                  {post.title}
                </a>
                <span className="g2k-recent__meta">
                  {shortDate(post.date)}
                  <span className="g2k-recent__sep" aria-hidden="true" />
                  edited {relativeTime(post.updatedAt)}
                </span>
                <StateTag state={stateOf('posts', post.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="g2k-recent-projects" className="g2k-recent__col">
        <header className="g2k-recent__head">
          <h2 id="g2k-recent-projects">Projects</h2>
          <a href={`${adminRoute}/collections/projects`}>All projects</a>
        </header>
        {projects.docs.length === 0 ? (
          <p className="g2k-recent__empty">
            No projects yet. <a href={`${adminRoute}/collections/projects/create`}>Add one</a>.
          </p>
        ) : (
          <ul className="g2k-recent__list">
            {projects.docs.map((project) => (
              <li key={project.id}>
                <a
                  className="g2k-recent__title"
                  href={`${adminRoute}/collections/projects/${String(project.id)}`}
                >
                  {project.name}
                </a>
                <span className="g2k-recent__meta">
                  {project.status ? (PROJECT_STATUS[project.status] ?? project.status) : 'No status'}
                  <span className="g2k-recent__sep" aria-hidden="true" />
                  {project.tier === 'side-quest' ? 'Side quest' : 'Core'}
                </span>
                <StateTag state={stateOf('projects', project.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
