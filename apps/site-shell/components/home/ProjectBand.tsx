'use client';

import Link from 'next/link';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';

import { CodeBlock } from '@/components/ui/CodeBlock';
import { ExternalMark } from '@/components/ui/ExternalMark';
import { LogoWords } from '@/components/ui/Logo';
import { groundStyle } from '@/lib/design/project-palette';
import { spokenHeading, type BandHeading, type BandTab } from '@/lib/home/band';
import { WHATS_NEXT_TAB } from '@/lib/home/whats-next';
import { leavesSite } from '@/lib/links';

import { useBandMotion, useMotionWish } from './useBandMotion';

export interface ProjectBandProps {
  /** Projects in order, then What's next. */
  tabs: BandTab[];
  /** The tab to open on, by id. The first one otherwise. */
  startOn?: string;
  /** Never moves by itself. */
  staysPut?: boolean;
}

const lettersOf = (words: string): string[] => Array.from(words);

/**
 * One line of the heading. The copies that only keep room for the tallest one
 * have an empty box in place of the lettering, which is heavy to repeat.
 */
function HeadingWords({ heading, letters, isSizer = false }: { heading: BandHeading; letters?: number | null; isSizer?: boolean }) {
  const words = letters == null ? heading.words : lettersOf(heading.words).slice(0, letters).join('');
  return (
    <>
      {heading.hasMark ? isSizer ? <span className="site-band__mark-space" /> : <LogoWords /> : null}
      {heading.hasMark ? ' ' : null}
      {heading.lead}
      <span className={heading.isUnderlined ? 'site-band__words' : undefined}>{words}</span>
    </>
  );
}

function TabLink({ link }: { link: NonNullable<BandTab['link']> }) {
  const inside = link.logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- a static site can't resize images on request
    <img src={link.logo.src} alt={link.logo.alt} width={link.logo.width} height={link.logo.height} />
  ) : (
    link.label
  );
  // The feed isn't a page, so it isn't fetched ahead like one.
  if (leavesSite(link.href) || !/^\/(?!.*\.\w+$)/.test(link.href)) {
    return (
      <a className="site-band__link" href={link.href} rel="noopener">
        {inside}
        {leavesSite(link.href) ? <ExternalMark /> : <ArrowRight aria-hidden="true" strokeWidth={1.5} />}
      </a>
    );
  }
  return (
    <Link className="site-band__link" href={link.href}>
      {inside}
      <ArrowRight aria-hidden="true" strokeWidth={1.5} />
    </Link>
  );
}

function PanelContent({ tab, isFirst }: { tab: BandTab; isFirst: boolean }) {
  return (
    <>
      <div className="site-band__copy">
        {tab.line ? <p className="site-band__line">{tab.line}</p> : null}
        {tab.link ? <TabLink link={tab.link} /> : null}
      </div>
      {tab.picture?.kind === 'screenshot' ? (
        <div className="site-band__shot">
          {/* eslint-disable-next-line @next/next/no-img-element -- the sizes are made with the site */}
          <img
            {...tab.picture.image}
            alt={tab.picture.image.alt}
            sizes="(min-width: 1200px) 660px, (min-width: 760px) 55vw, 100vw"
            loading={isFirst ? 'eager' : 'lazy'}
            decoding="async"
          />
        </div>
      ) : null}
      {tab.picture?.kind === 'terminal' ? (
        <div className="site-band__terminal">
          <CodeBlock code={tab.picture.code} language="bash" title="Quick start" />
        </div>
      ) : null}
    </>
  );
}

/**
 * The homepage's band (spec 017): "get 2 know your…", one tab for each project,
 * each in its own color. It moves by itself until the visitor picks a tab,
 * pauses it, or has asked their device for less motion.
 *
 * Before its script runs, and without JavaScript, the tabs are plain links to
 * the projects' pages.
 */
export function ProjectBand({ tabs, startOn, staysPut = false }: ProjectBandProps) {
  const id = useId();
  const motion = useMotionWish();
  const [isPicked, setIsPicked] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [spoken, setSpoken] = useState('');
  const buttons = useRef<(HTMLAnchorElement | null)[]>([]);

  const hasTabs = tabs.length > 1;
  const canMove = motion === 'full' && hasTabs && !staysPut && !isPicked;
  const { index, lettersShown, hasTyped, pick } = useBandMotion(
    tabs.map((tab) => lettersOf(tab.heading.words).length),
    Math.max(0, tabs.findIndex((tab) => tab.id === startOn)),
    canMove && !isPaused,
    isHovered || isFocused,
  );
  const shown = tabs[index];
  const next = tabs.at(-1);
  if (!shown || !next) return null;

  const isReady = motion !== 'unknown';
  const tabId = (i: number) => `${id}-tab-${i}`;
  const panelId = (i: number) => `${id}-panel-${i}`;

  const choose = (i: number) => {
    const tab = tabs[i];
    if (!tab) return;
    setIsPicked(true);
    pick(i);
    setSpoken(spokenHeading(tab.heading));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, i: number) => {
    const to = {
      ArrowRight: (i + 1) % tabs.length,
      ArrowLeft: (i - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
      ' ': i,
    }[event.key];
    if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    choose(to);
    buttons.current[to]?.focus();
  };

  // It holds under the mouse or the keyboard, but not on the button that starts it.
  const isOnButton = (target: EventTarget) => target instanceof Element && target.closest('[data-motion]') !== null;
  const holding = {
    onPointerOver: (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setIsHovered(!isOnButton(event.target));
    },
    onPointerLeave: () => {
      setIsHovered(false);
    },
    onFocus: (event: FocusEvent) => {
      setIsFocused(!isOnButton(event.target));
    },
    onBlur: (event: FocusEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
    },
  };

  return (
    <section
      id="projects"
      className="site-band g2k-ground"
      style={groundStyle(shown.ground)}
      aria-labelledby={`${id}-heading`}
      {...(isReady && !canMove ? { 'data-settled': '' } : {})}
      {...holding}
    >
      {/* The menu's logo and the blog heading follow the band. */}
      <style>{`:root{--pick:${shown.ground.ground};--pick-ink:${shown.ground.text}}`}</style>

      <div className="site-band__top">
        <h2 id={`${id}-heading`} className="site-band__heading display-lg">
          <span className="sr-only">{spokenHeading(shown.heading)}</span>
          <span className="site-band__stack" aria-hidden="true">
            {tabs.map((tab) => (
              <span key={tab.id} className="site-band__sizer">
                <HeadingWords heading={tab.heading} isSizer />
              </span>
            ))}
            <span>
              <HeadingWords heading={shown.heading} letters={lettersShown} />
              {canMove && hasTyped ? (
                <span className={`site-band__caret${lettersShown === null ? ' site-band__caret-done' : ''}`} />
              ) : null}
            </span>
          </span>
        </h2>
        {hasTabs && !staysPut ? (
          <div className="site-band__motion" data-motion="">
            {canMove ? (
              <button
                type="button"
                onClick={() => {
                  setIsPaused((was) => !was);
                }}
              >
                {isPaused ? <Play aria-hidden="true" strokeWidth={1.5} /> : <Pause aria-hidden="true" strokeWidth={1.5} />}
                <span className="sr-only">
                  {isPaused ? 'Start moving through the projects' : 'Stop moving through the projects'}
                </span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>

      {hasTabs ? (
        <ul className="site-band__tabs" {...(isReady ? { role: 'tablist', 'aria-label': 'Choose a project' } : {})}>
          {tabs.map((tab, i) => (
            <li key={tab.id} {...(isReady ? { role: 'presentation' } : {})}>
              <a
                ref={(element) => {
                  buttons.current[i] = element;
                }}
                className="site-band__tab"
                href={tab.id === WHATS_NEXT_TAB ? `#${WHATS_NEXT_TAB}` : tab.link?.href}
                {...(i === index ? { 'data-shown': '' } : {})}
                {...(isReady
                  ? {
                      id: tabId(i),
                      role: 'tab',
                      'aria-selected': i === index,
                      'aria-controls': panelId(i),
                      tabIndex: i === index ? 0 : -1,
                      onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => {
                        onKeyDown(event, i);
                      },
                    }
                  : {})}
                onClick={(event) => {
                  // A new tab or window is still the project's page.
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  choose(i);
                }}
              >
                <span className="site-band__tab-name">{tab.name}</span>
                {tab.family ? <span className="meta">{tab.family}</span> : null}
                {tab.isDraft ? <span className="site-band__draft meta">Draft</span> : null}
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="site-band__stack">
        {tabs.map((tab, i) => (
          <div
            key={tab.id}
            className={`site-band__panel${tab.picture ? ' site-band__panel-split' : ''}`}
            {...(i === index ? { 'data-shown': '' } : {})}
            {...(isReady && hasTabs ? { id: panelId(i), role: 'tabpanel', 'aria-labelledby': tabId(i) } : {})}
          >
            <PanelContent tab={tab} isFirst={i === 0} />
          </div>
        ))}
      </div>

      {hasTabs ? (
        <noscript>
          <p id={WHATS_NEXT_TAB} className="site-band__aside">
            {spokenHeading(next.heading)} {next.line}{' '}
            {next.link ? <a href={next.link.href}>{next.link.label}</a> : null}
          </p>
        </noscript>
      ) : null}
    </section>
  );
}
