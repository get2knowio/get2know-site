import type { Config } from 'tailwindcss';

/**
 * Colors are the design tokens in app/styles/tokens.css and nothing else:
 * Tailwind's own palette is replaced, not extended, so `text-gray-600` builds
 * to nothing instead of slipping a stray color in (spec 016, FR-004).
 *
 * The CMS admin doesn't use Tailwind.
 */
const token = (name: string) => `var(--${name})`;

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    screens: { md: '720px', lg: '1000px' },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      canvas: token('canvas'),
      surface: { DEFAULT: token('surface'), sunken: token('surface-sunken') },
      mist: token('mist'),
      ink: { DEFAULT: token('ink'), muted: token('ink-muted') },
      slate: token('slate'),
      line: { DEFAULT: token('line'), strong: token('line-strong') },
      teal: { DEFAULT: token('teal'), ink: token('teal-ink') },
      copper: { DEFAULT: token('copper'), ink: token('copper-ink'), soft: token('copper-soft') },
      danger: { DEFAULT: token('danger'), soft: token('danger-soft') },
      'on-ink': token('on-ink'),
    },
    fontFamily: {
      display: token('font-display'),
      sans: token('font-sans'),
      mono: token('font-mono'),
    },
    borderRadius: {
      none: '0',
      sm: token('radius-sm'),
      md: token('radius-md'),
      lg: token('radius-lg'),
      xl: token('radius-xl'),
      full: token('radius-full'),
    },
    boxShadow: { none: 'none', raised: token('shadow-raised'), overlay: token('shadow-overlay') },
  },
  plugins: [],
};

export default config;
