import { Inter, Literata, Righteous } from 'next/font/google';

/**
 * Typefaces for the Payload admin, self-hosted by next/font (no request to
 * Google from the editor's browser).
 *
 * - Inter: the interface. Same body face as the public site, so the admin
 *   reads as the same person's tool.
 * - Literata: the writing surface. Payload renders the Lexical editor and
 *   version diffs in `--font-serif`; a screen-reading serif makes drafting a
 *   post feel like writing rather than filling in a form.
 * - Righteous: the site's wordmark face. Used only in the admin Logo/Icon.
 *
 * Each exposes a CSS variable that `app/(payload)/layout.tsx` puts on <html>
 * and `app/(payload)/custom.scss` maps onto Payload's own `--font-body` /
 * `--font-serif`.
 */
export const adminSans = Inter({
  subsets: ['latin'],
  variable: '--font-g2k-sans',
  display: 'swap',
});

export const adminSerif = Literata({
  subsets: ['latin'],
  variable: '--font-g2k-serif',
  display: 'swap',
  style: ['normal', 'italic'],
});

export const adminBrand = Righteous({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-g2k-brand',
  display: 'swap',
});
