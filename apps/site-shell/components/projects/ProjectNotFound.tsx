/**
 * Project not found component for soft 404
 * @see /specs/010-projects-section/contracts/routes.md
 */
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Notice } from '@/components/ui/Notice';

export default function ProjectNotFound({ attemptedSlug }: { attemptedSlug: string }) {
  return (
    <Notice
      title="Project Not Found"
      text={<>We couldn&apos;t find a project with the slug &quot;{attemptedSlug}&quot;.</>}
    >
      <ButtonLink href="/projects" variant="primary">
        Back to Projects
      </ButtonLink>
      <ButtonLink href="/blog">Blog</ButtonLink>
    </Notice>
  );
}
