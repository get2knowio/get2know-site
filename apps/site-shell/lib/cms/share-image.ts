/**
 * The picture that social sites show with a link to a post (spec 019, FR-016):
 * its own, cut to their shape. The file is made with the finished site
 * (lib/build/share-images.ts), from the original and not one of its smaller
 * sizes.
 */
import type { Media, Post } from '@/payload-types';

export const SHARE_IMAGE_DIR = 'media/share';

export interface PostShareImage {
  url: string;
  alt: string;
  /** The original's file name. */
  from: string;
  /** The new file's name. */
  to: string;
}

export function postShareImage(post: Pick<Post, 'hero'>): PostShareImage | null {
  const image: Media | number | null | undefined = post.hero?.image;
  if (!image || typeof image !== 'object' || !image.filename) return null;
  const to = `${image.filename}.jpg`;
  return { url: `/${SHARE_IMAGE_DIR}/${encodeURIComponent(to)}`, alt: image.alt, from: image.filename, to };
}
