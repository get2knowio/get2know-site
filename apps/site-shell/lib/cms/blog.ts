/** What the blog's list and a post's page are given (spec 019). */
import { blogEntry, type BlogEntry } from '@/lib/blog/entry';
import { postPage, type PostPage } from '@/lib/blog/post';

import { getAuthor } from './about';
import { getPostBySlug, getPublishedPosts } from './posts';

export async function getBlog(): Promise<BlogEntry[]> {
  return (await getPublishedPosts()).map(blogEntry);
}

/**
 * `draft` gives the latest saved version instead of the published one, and is
 * only for the preview, after it has checked that the person is signed in.
 */
export async function getPostPage(slug: string, draft = false): Promise<PostPage | null> {
  const post = await getPostBySlug(slug, draft);
  return post && postPage(post, { posts: await getPublishedPosts(), author: await getAuthor() });
}
