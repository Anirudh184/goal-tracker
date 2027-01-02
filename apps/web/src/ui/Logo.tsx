import { copy } from '../copy';

const MARK_PATHS =
  'M39.62 11.37A40 40 0 0 1 60.38 11.37M89.97 48.48A40 40 0 0 1 85.35 68.72M76.11 80.3A40 40 0 0 1 57.41 89.31M42.59 89.31A40 40 0 0 1 23.89 80.3M14.65 68.72A40 40 0 0 1 10.03 48.48M13.33 34.03A40 40 0 0 1 26.27 17.8';

/** The mark: a tick inside a ring of seven days, one of them a small dot. Decorative. */
export function Mark({ size }: { size: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path stroke="#F3F7F4" d={MARK_PATHS} />
      <circle cx="81.27" cy="25.06" r="5.8" fill="#FFB224" />
      <path stroke="#F3F7F4" d="M34 51L46 63L67 39" />
    </svg>
  );
}

/** The mark on its green tile, for the app icon look. */
export function LogoTile({ size = 32 }: { size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center bg-logo-tile"
      style={{ width: size, height: size, borderRadius: size * 0.28 }}
    >
      <Mark size={Math.round(size * 0.72)} />
    </span>
  );
}

/** The tile and the name, as at the top of the dashboard (FR-017). */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <p className="flex items-center gap-2.5 font-heading text-[17px] font-bold tracking-tight text-logo">
      <LogoTile size={size} />
      {copy.brand}
    </p>
  );
}
