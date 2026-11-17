import type { ServerProps } from 'payload';
import React from 'react';

import { firstName, relativeTime, shortDate } from '../../lib/admin/format';
import { SiteStatus } from './SiteStatus';

/**
 * Top of the admin dashboard (admin.components.beforeDashboard, first entry).
 *
 * Answers the three questions an author opens the CMS with: whose desk is
 * this, when did I last post, and how do I start something new. The default
 * dashboard is a grid of collection names, which says none of that.
 *
 * Server component: it reads through the Local API with the signed-in user's
 * access (`overrideAccess: false`), so it shows no more than the lists would.
 */
export const DeskHeader = async ({ payload, user }: ServerProps) => {
  if (!user) return null;

  const adminRoute = payload.config.routes.admin;
  // `user` can also be an MCP API key principal, which has no name or email.
  const name = 'email' in user ? firstName(user.name, user.email) : '';

  const latest = await payload.find({
    collection: 'posts',
    depth: 0,
    limit: 1,
    overrideAccess: false,
    pagination: false,
    sort: '-date',
    user,
    where: { _status: { equals: 'published' } },
  });
  const lastPost = latest.docs[0];

  return (
    <section aria-labelledby="g2k-desk-hello" className="g2k-desk">
      <div className="g2k-desk__intro">
        <h1 className="g2k-desk__hello" id="g2k-desk-hello">
          {name ? `Hi, ${name}.` : 'Hi there.'}
        </h1>
        <p className="g2k-desk__lede">
          {lastPost ? (
            <>
              Your latest post is{' '}
              <a href={`${adminRoute}/collections/posts/${String(lastPost.id)}`}>{lastPost.title}</a>,
              dated {shortDate(lastPost.date)} ({relativeTime(lastPost.date)}).
            </>
          ) : (
            'Nothing is published yet. Start with Write a post.'
          )}
        </p>
        <SiteStatus />
      </div>
      <nav aria-label="Start something new" className="g2k-desk__actions">
        <a className="g2k-action g2k-action--primary" href={`${adminRoute}/collections/posts/create`}>
          Write a post
        </a>
        <a className="g2k-action" href={`${adminRoute}/collections/projects/create`}>
          Add a project
        </a>
        <a className="g2k-action" href={`${adminRoute}/collections/media/create`}>
          Upload an image
        </a>
      </nav>
    </section>
  );
};
