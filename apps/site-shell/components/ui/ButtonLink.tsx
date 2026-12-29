import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

import { leavesSite } from '@/lib/links';
import { ExternalMark } from './ExternalMark';

export interface ButtonLinkProps {
  href: string;
  /** One primary at most on a page. Quiet is a text link with room to press. */
  variant?: 'primary' | 'secondary' | 'quiet';
  /** Points on to the next page. Links that leave the site get their own arrow. */
  arrow?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

/** Every button on the site is a link, so there is no separate button element. */
export function ButtonLink({ href, variant = 'secondary', arrow = false, onClick, children }: ButtonLinkProps) {
  const className = `g2k-btn g2k-btn-${variant} label`;
  if (leavesSite(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...(onClick ? { onClick } : {})}>
        {children}
        <ExternalMark newTab />
      </a>
    );
  }
  return (
    <Link href={href} className={className} {...(onClick ? { onClick } : {})}>
      {children}
      {arrow ? <ArrowRight aria-hidden="true" strokeWidth={1.5} /> : null}
    </Link>
  );
}
