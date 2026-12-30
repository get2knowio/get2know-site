import type { ReactNode } from 'react';
import localFont from 'next/font/local';

import '@/app/globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import type { AboutLinks } from '@/lib/about/links';
import { getSiteShellLayout } from '@/lib/site-shell';

import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

// The files and their licenses are in app/fonts. next/font also measures each
// one against Arial, so text doesn't move when the real font arrives.
const manrope = localFont({
  src: '../../app/fonts/Manrope-Variable.woff2',
  weight: '200 800',
  variable: '--font-manrope',
  display: 'swap',
});

const inter = localFont({
  src: '../../app/fonts/Inter-Variable.woff2',
  weight: '100 900',
  variable: '--font-inter',
  display: 'swap',
});

// Not preloaded: only a page with italics on it needs this one.
const interItalic = localFont({
  src: '../../app/fonts/Inter-Variable-Italic.woff2',
  weight: '100 900',
  style: 'italic',
  variable: '--font-inter-italic',
  display: 'swap',
  preload: false,
});

const jetBrainsMono = localFont({
  src: '../../app/fonts/JetBrainsMono-Variable.woff2',
  weight: '100 800',
  variable: '--font-jetbrains',
  display: 'swap',
});

const fonts = [manrope, inter, interItalic, jetBrainsMono].map((font) => font.variable).join(' ');

/**
 * The whole page around the content: fonts, theme, skip link, menu and footer.
 * The site's layout and its "not found" page both use it, because Next.js
 * renders an unknown address outside every layout when there is more than one.
 */
export function SiteDocument({ children, about }: { children: ReactNode; about: AboutLinks }) {
  const { navigationLinks, footer } = getSiteShellLayout(about);
  return (
    // The variables go on <html>, because the tokens on :root are built from them.
    <html lang="en" className={fonts} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem disableTransitionOnChange>
          <a href="#main-content" className="g2k-skip label">
            Skip to main content
          </a>
          <SiteHeader links={navigationLinks} />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter footer={footer} />
        </ThemeProvider>
      </body>
    </html>
  );
}
