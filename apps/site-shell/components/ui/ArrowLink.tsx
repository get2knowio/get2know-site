import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import type { ArtworkImage } from '@/lib/cms/public-artwork';
import { leavesSite } from '@/lib/links';

import { ExternalMark } from './ExternalMark';

export interface ArrowLinkProps {
  link: { href: string; label: string; logo: ArtworkImage | null };
  className: string;
}

/** A project's logo. Its name is the picture's text, so it stands in for the name. */
export function ProjectLogo({ logo }: { logo: ArtworkImage }) {
  // eslint-disable-next-line @next/next/no-img-element -- a static site can't resize images on request
  return <img src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} />;
}

/** A link in large type with an arrow, on a project's color. */
export function ArrowLink({ link, className }: ArrowLinkProps) {
  const inside = link.logo ? <ProjectLogo logo={link.logo} /> : link.label;
  // The feed isn't a page, so it isn't fetched ahead like one.
  if (leavesSite(link.href) || !/^\/(?!.*\.\w+$)/.test(link.href)) {
    return (
      <a className={className} href={link.href} rel="noopener">
        {inside}
        {leavesSite(link.href) ? <ExternalMark /> : <ArrowRight aria-hidden="true" strokeWidth={1.5} />}
      </a>
    );
  }
  return (
    <Link className={className} href={link.href}>
      {inside}
      <ArrowRight aria-hidden="true" strokeWidth={1.5} />
    </Link>
  );
}
