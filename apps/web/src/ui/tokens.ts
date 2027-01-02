/**
 * Design tokens (QLT-05). The colours here are the same as in app/globals.css, and a test
 * keeps them in step. Every text and background pair must reach WCAG AA (4.5:1).
 */
export const MIN_TAP_PX = 44;

export interface ColorPair {
  name: string;
  text: string;
  background: string;
}

export const colorPairs: readonly ColorPair[] = [
  { name: 'page', text: '#111827', background: '#ffffff' },
  { name: 'muted', text: '#4b5563', background: '#ffffff' },
  { name: 'link', text: '#1d4ed8', background: '#ffffff' },
  { name: 'on track', text: '#14532d', background: '#dcfce7' },
  { name: 'slipping', text: '#713f12', background: '#fef9c3' },
  { name: 'off track', text: '#7f1d1d', background: '#fee2e2' },
  { name: 'yes button', text: '#ffffff', background: '#166534' },
  { name: 'no button', text: '#ffffff', background: '#374151' },
  { name: 'logo name', text: '#0f3d33', background: '#ffffff' },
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
