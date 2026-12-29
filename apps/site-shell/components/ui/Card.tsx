import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

import type { ProcessedImage } from '@/lib/mdx/types';
import { CoverImage } from './CoverImage';
import { LogoSymbol } from './Logo';
import { TagList } from './TagList';

export interface CardProps {
  href: string;
  title: string;
  text: string;
  /** A short line above the title, like a date or a status. */
  meta?: ReactNode;
  tags?: readonly string[];
  /** Leave it out for a card with no picture; `null` keeps the space for one. */
  image?: ProcessedImage | null;
  /** The title's level, so headings stay in order on the page around it. */
  as?: 'h2' | 'h3';
}

/** A project or a post in a grid. The whole card is one link. */
export function Card({ href, title, text, meta, tags = [], image, as: Tag = 'h3' }: CardProps) {
  return (
    <Link href={href} className="g2k-card">
      {image ? <CoverImage image={image} sizes="(max-width: 720px) 100vw, 50vw" className="g2k-card__cover" /> : null}
      {image === null ? (
        <span className="g2k-card__cover g2k-card__cover-empty" aria-hidden="true">
          <LogoSymbol />
        </span>
      ) : null}
      {meta ? <p className="meta muted">{meta}</p> : null}
      <Tag className="display-sm">{title}</Tag>
      <p className="g2k-card__text body-sm">{text}</p>
      <div className="g2k-card__foot">
        <TagList tags={tags} />
        <ArrowRight aria-hidden="true" strokeWidth={1.5} />
      </div>
    </Link>
  );
}
