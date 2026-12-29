import type { ReactNode } from 'react';

export interface SectionHeadingProps {
  title: ReactNode;
  /** The page's own title is `h1`; everything under it is `h2` or lower. */
  as?: 'h1' | 'h2' | 'h3';
  size?: 'display-xl' | 'display-lg' | 'display-md' | 'display-sm';
  eyebrow?: string;
  lead?: ReactNode;
  id?: string;
}

export function SectionHeading({ title, as: Tag = 'h2', size, eyebrow, lead, id }: SectionHeadingProps) {
  return (
    <div className="g2k-section-heading">
      {eyebrow ? <p className="g2k-eyebrow eyebrow">{eyebrow}</p> : null}
      <Tag className={size ?? (Tag === 'h1' ? 'display-lg' : 'display-md')} {...(id ? { id } : {})}>
        {title}
      </Tag>
      {lead ? <p className="g2k-section-heading__lead body">{lead}</p> : null}
    </div>
  );
}
