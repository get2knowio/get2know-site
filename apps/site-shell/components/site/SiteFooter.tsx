import Link from 'next/link';

import { ExternalMark } from '@/components/ui/ExternalMark';
import { Logo } from '@/components/ui/Logo';
import { leavesSite } from '@/lib/links';
import type { FooterContent } from '@/lib/types';

export function SiteFooter({ footer }: { footer: FooterContent }) {
  return (
    <footer className="g2k-footer">
      <div className="g2k-container">
        <div className="g2k-footer__grid">
          <p className="g2k-footer__signature display-sm">{footer.text}</p>
          {footer.groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="g2k-footer__heading eyebrow">{group.title}</h2>
              <ul className="g2k-footer__links">
                {group.links.map((link) => (
                  <li key={link.href}>
                    {leavesSite(link.href) ? (
                      <a className="g2k-footer__link body-sm" href={link.href} rel="noopener">
                        {link.label}
                        <ExternalMark />
                      </a>
                    ) : (
                      <Link className="g2k-footer__link body-sm" href={link.href}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="g2k-footer__base">
          <Logo small />
        </div>
      </div>
    </footer>
  );
}
