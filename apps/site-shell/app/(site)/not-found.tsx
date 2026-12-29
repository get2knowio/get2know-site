import { ButtonLink } from '@/components/ui/ButtonLink';
import { Notice } from '@/components/ui/Notice';

export default function NotFound() {
  return (
    <Notice
      eyebrow="Page not found"
      title="There's nothing at this address."
      text="The page may have moved, or the link may be mistyped. These two are good places to start again."
    >
      <ButtonLink href="/projects" variant="primary">
        Projects
      </ButtonLink>
      <ButtonLink href="/blog">Blog</ButtonLink>
    </Notice>
  );
}
