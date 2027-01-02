/**
 * Design tokens (QLT-05). The colours here are the same as in app/globals.css, and a test
 * keeps them in step. The look is dark only (FR-014). Every text and background pair must
 * reach WCAG AA (4.5:1), and every graphic that carries meaning 3:1.
 */
export const MIN_TAP_PX = 44;

export interface ColorPair {
  name: string;
  text: string;
  background: string;
}

export interface GraphicPair {
  name: string;
  colour: string;
  background: string;
}

/** Text on its background. Each pair reaches WCAG AA, 4.5:1 (FR-003, QLT-05). */
export const colorPairs: readonly ColorPair[] = [
  { name: 'page', text: '#e8ecf1', background: '#0b0d10' },
  { name: 'card', text: '#f2f5f8', background: '#14171c' },
  { name: 'secondary', text: '#b4bcc7', background: '#14171c' },
  { name: 'muted', text: '#8d97a5', background: '#14171c' },
  { name: 'chip', text: '#c9d1db', background: '#14171c' },
  { name: 'link', text: '#c9d1db', background: '#0b0d10' },
  { name: 'primary button', text: '#0b0d10', background: '#e8ecf1' },
  { name: 'disabled button', text: '#8d97a5', background: '#1c2027' },
  { name: 'on track', text: '#4ade80', background: '#1a2f28' },
  { name: 'slipping', text: '#fbbf24', background: '#302b1d' },
  { name: 'off track', text: '#fb923c', background: '#322720' },
  { name: 'warning', text: '#e8ecf1', background: '#1e1b12' },
  { name: 'logo name', text: '#f2f5f8', background: '#0b0d10' },
];

/** Graphics that carry meaning, on the card colour. Each reaches 3:1 (FR-003). */
export const graphicPairs: readonly GraphicPair[] = [
  { name: 'good dot', colour: '#4ade80', background: '#14171c' },
  { name: 'not good diamond', colour: '#f59e6b', background: '#14171c' },
  { name: 'not answered cross', colour: '#6b7483', background: '#14171c' },
  { name: 'still open ring', colour: '#c9d1db', background: '#14171c' },
  { name: 'not scheduled dash', colour: '#6b7483', background: '#14171c' },
  { name: 'control border', colour: '#6b7483', background: '#14171c' },
];

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** The WCAG contrast ratio between two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}
