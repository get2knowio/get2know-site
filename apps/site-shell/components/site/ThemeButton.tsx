'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

/**
 * Switches between light and dark. Both faces are in the page and the theme on
 * <html> picks one (globals.css), so the button is right before React starts
 * and has nothing to correct afterwards.
 */
export function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      className="g2k-theme"
      onClick={() => {
        setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
      }}
    >
      <span className="g2k-theme__to-dark">
        <Moon aria-hidden="true" strokeWidth={1.5} />
        <span className="sr-only">Switch to dark theme</span>
      </span>
      <span className="g2k-theme__to-light">
        <Sun aria-hidden="true" strokeWidth={1.5} />
        <span className="sr-only">Switch to light theme</span>
      </span>
    </button>
  );
}
