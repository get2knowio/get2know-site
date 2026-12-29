'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';

import { ExternalMark } from '@/components/ui/ExternalMark';
import { Logo } from '@/components/ui/Logo';
import { leavesSite } from '@/lib/links';
import type { NavigationLink } from '@/lib/types';
import { ThemeButton } from './ThemeButton';

/**
 * `page` for the link to this very page, `true` for the section it is in.
 * A draft preview (`/preview/blog/…`) belongs to the section it previews.
 */
function currentFor(href: string, pathname: string): 'page' | 'true' | undefined {
  const path = pathname.replace(/^\/preview(?=\/)/, '').replace(/(.)\/$/, '$1');
  if (path === href) return 'page';
  return path.startsWith(`${href}/`) ? 'true' : undefined;
}

/**
 * The menu, on every page. Under 720px wide the links move into a panel
 * (globals.css); without JavaScript they stay in the bar.
 */
export function SiteHeader({ links }: { links: NavigationLink[] }) {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
  };

  return (
    <header className="g2k-nav">
      <div className="g2k-container g2k-nav__bar">
        <Logo />
        <nav aria-label="Primary">
          <button
            ref={toggle}
            type="button"
            className="g2k-nav__toggle"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => {
              setOpen((was) => !was);
            }}
          >
            {open ? <X aria-hidden="true" strokeWidth={1.5} /> : <Menu aria-hidden="true" strokeWidth={1.5} />}
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          </button>
          <ul id="site-menu" className="g2k-nav__links" data-open={open}>
            {links.map((link) => (
              <li key={link.path}>
                {leavesSite(link.path) ? (
                  <a className="g2k-nav__link label" href={link.path} rel="noopener" onClick={close}>
                    {link.label}
                    <ExternalMark />
                  </a>
                ) : (
                  <Link
                    className="g2k-nav__link label"
                    href={link.path}
                    aria-current={currentFor(link.path, pathname)}
                    onClick={close}
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <ThemeButton />
      </div>
    </header>
  );
}
