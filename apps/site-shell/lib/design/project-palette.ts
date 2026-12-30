import type { CSSProperties } from 'react';

/**
 * The ten project colors of the redesign (spec 013, "Palette").
 *
 * A project entry stores only the color's name (`value`). The values live here,
 * so a shade can change without editing any project. Light grounds carry ink
 * text and deep grounds carry paper text. Both of its texts are at least 4.5:1 on
 * every ground (tests/unit/project-palette.test.ts).
 */
const INK = '#173039';
const PAPER = '#F7F6F1';

/** A background and what is written on it. */
export interface Ground {
  ground: string;
  text: string;
  /** For small, secondary text such as a project's family. */
  softText: string;
}

export interface ProjectColor extends Ground {
  /** Stored in the CMS. Never rename one that is in use. */
  value: string;
  label: string;
}

export const PROJECT_PALETTE = [
  { value: 'sunflower', label: 'Sunflower', ground: '#FAD03E', text: INK, softText: '#545B3A' },
  { value: 'sky', label: 'Sky', ground: '#9BDBFD', text: INK, softText: '#385B6A' },
  { value: 'coral', label: 'Coral', ground: '#FFA28F', text: INK, softText: '#45474A' },
  { value: 'lilac', label: 'Lilac', ground: '#D8BCFA', text: INK, softText: '#3E4C60' },
  { value: 'mint', label: 'Mint', ground: '#8DEFC5', text: INK, softText: '#2F5655' },
  { value: 'emerald', label: 'Emerald', ground: '#076450', text: PAPER, softText: '#C7D9D1' },
  { value: 'navy', label: 'Navy', ground: '#1F3957', text: PAPER, softText: '#9CA7B0' },
  { value: 'plum', label: 'Plum', ground: '#6C2E54', text: PAPER, softText: '#C8B2BC' },
  { value: 'indigo', label: 'Indigo', ground: '#433E7B', text: PAPER, softText: '#D3D1D9' },
  { value: 'brick', label: 'Brick', ground: '#883324', text: PAPER, softText: '#E1CFC8' },
] as const satisfies readonly ProjectColor[];

/** The studio's own ink, for what belongs to no project. The same in both themes. */
export const STUDIO_GROUND: Ground = { ground: INK, text: PAPER, softText: '#CACECC' };

/** A project without a color gets the studio's. */
export function groundOf(color: string | null | undefined): Ground {
  const found = PROJECT_PALETTE.find(({ value }) => value === color);
  return found ? { ground: found.ground, text: found.text, softText: found.softText } : STUDIO_GROUND;
}

/**
 * Put this on an element with the class `g2k-ground` and everything inside,
 * shared parts included, is drawn in the project's color (spec 017, FR-012).
 */
export const groundStyle = ({ ground, text, softText }: Ground): CSSProperties =>
  ({ '--pick': ground, '--pick-ink': text, '--pick-soft': softText }) as CSSProperties;
