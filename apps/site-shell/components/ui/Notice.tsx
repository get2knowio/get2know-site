import type { ReactNode } from 'react';

export interface NoticeProps {
  eyebrow?: string;
  title: string;
  text: ReactNode;
  /** Where to go from here, as buttons. */
  children?: ReactNode;
}

/** A page with nothing on it but a message: "not found", for a page, a post or a project. */
export function Notice({ eyebrow, title, text, children }: NoticeProps) {
  return (
    <div className="g2k-container">
      <div className="g2k-notice">
        {eyebrow ? <p className="g2k-eyebrow eyebrow">{eyebrow}</p> : null}
        <h1 className="display-lg">{title}</h1>
        <p className="lead muted">{text}</p>
        {children ? <div className="g2k-notice__links">{children}</div> : null}
      </div>
    </div>
  );
}
