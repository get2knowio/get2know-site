/**
 * The ten project colors of the redesign (spec 013, "Palette").
 *
 * A project entry stores only the color's name (`value`). The values live here,
 * so a shade can change without editing any project. Light grounds carry ink
 * text and deep grounds carry paper text; every pair is at least 4.5:1
 * (tests/unit/project-palette.test.ts).
 */
const INK = '#173039';
const PAPER = '#F7F6F1';

export interface ProjectColor {
  /** Stored in the CMS. Never rename one that is in use. */
  value: string;
  label: string;
  ground: string;
  text: string;
}

export const PROJECT_PALETTE = [
  { value: 'sunflower', label: 'Sunflower', ground: '#FAD03E', text: INK },
  { value: 'sky', label: 'Sky', ground: '#9BDBFD', text: INK },
  { value: 'coral', label: 'Coral', ground: '#FFA28F', text: INK },
  { value: 'lilac', label: 'Lilac', ground: '#D8BCFA', text: INK },
  { value: 'mint', label: 'Mint', ground: '#8DEFC5', text: INK },
  { value: 'emerald', label: 'Emerald', ground: '#076450', text: PAPER },
  { value: 'navy', label: 'Navy', ground: '#1F3957', text: PAPER },
  { value: 'plum', label: 'Plum', ground: '#6C2E54', text: PAPER },
  { value: 'indigo', label: 'Indigo', ground: '#433E7B', text: PAPER },
  { value: 'brick', label: 'Brick', ground: '#883324', text: PAPER },
] as const satisfies readonly ProjectColor[];
