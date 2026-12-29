/**
 * Blog Post Not Found Page
 * @see /specs/006-blog-post-route/tasks.md T022, T025
 */
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Notice } from '@/components/ui/Notice';

export default function NotFound() {
  return (
    <Notice
      title="Post Not Found"
      text="The blog post you're looking for doesn't exist or may have been moved."
    >
      <ButtonLink href="/blog" variant="primary">
        Back to Blog
      </ButtonLink>
      <ButtonLink href="/projects">Projects</ButtonLink>
    </Notice>
  );
}
