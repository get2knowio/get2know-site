'use client';

import { useEffect, useState } from 'react';

import type { Heading } from '@/lib/rich-text/headings';

/** A section is being read once its heading has passed this much of the window. */
const READING_LINE = 0.3;

function useSectionBeingRead(sections: readonly Heading[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      const passed = sections.filter(({ id }) => {
        const heading = document.getElementById(id);
        return heading !== null && heading.getBoundingClientRect().top <= line;
      });
      setCurrent(passed.at(-1)?.id ?? null);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sections]);
  return current;
}

function Links({ sections, current = null }: { sections: readonly Heading[]; current?: string | null }) {
  return (
    <ol className="body-sm">
      {sections.map(({ id, text }) => (
        <li key={id}>
          <a href={`#${id}`} {...(current === id ? { 'aria-current': 'true' as const } : {})}>
            {text}
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * A post's main sections (spec 019, FR-011): beside the text on a wide screen,
 * marking the one being read, and closed above it on a narrow one. Only one of
 * the two shows at a time (globals.css).
 */
export function SectionList({ sections }: { sections: readonly Heading[] }) {
  const current = useSectionBeingRead(sections);
  return (
    <>
      <nav className="site-sections" aria-label="On this page">
        <p className="g2k-eyebrow eyebrow">On this page</p>
        <Links sections={sections} current={current} />
      </nav>
      <details className="site-sections-closed">
        <summary className="label">On this page</summary>
        <nav aria-label="On this page">
          <Links sections={sections} />
        </nav>
      </details>
    </>
  );
}
