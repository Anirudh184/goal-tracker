import { copy } from '../copy';

/** The mark: a tick inside a ring of seven days, one of them a small dot. Decorative; the name beside it is the label. */
export function Logo() {
  return (
    <p className="flex items-center gap-2 font-semibold text-logo">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        width="32"
        height="32"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M39.62 11.37A40 40 0 0 1 60.38 11.37M89.97 48.48A40 40 0 0 1 85.35 68.72M76.11 80.3A40 40 0 0 1 57.41 89.31M42.59 89.31A40 40 0 0 1 23.89 80.3M14.65 68.72A40 40 0 0 1 10.03 48.48M13.33 34.03A40 40 0 0 1 26.27 17.8" />
        <circle cx="81.27" cy="25.06" r="5.8" fill="#F09A00" stroke="none" />
        <path d="M34 51L46 63L67 39" />
      </svg>
      {copy.appName}
    </p>
  );
}
