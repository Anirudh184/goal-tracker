import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary';

/** Every button is at least 44 by 44 pixels (FR-003, QLT-05). The primary one is 52 high. */
const SHAPE: Record<Variant, string> = {
  primary:
    'h-[52px] rounded-[14px] bg-primary text-base font-bold text-on-primary disabled:bg-disabled-bg disabled:text-muted-text',
  secondary:
    'min-h-12 rounded-xl border border-control bg-transparent px-4 text-[15px] font-semibold text-page-text disabled:opacity-60',
};
const BASE = 'tap-target flex w-full items-center justify-center gap-2 text-center';

export const buttonClass = (variant: Variant, extra = '') => `${BASE} ${SHAPE[variant]} ${extra}`;

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...rest} />;
}

/** A link that looks like a button. It is an app link, so a loading screen can show at once. */
export function ButtonLink({
  href,
  variant = 'primary',
  className = '',
  children,
  disabled = false,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
  /** A link cannot be disabled, so it looks disabled and is taken out of the tab order. */
  disabled?: boolean;
}) {
  const look = disabled ? 'bg-disabled-bg text-muted-text pointer-events-none' : '';
  return (
    <Link
      href={href}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      className={`${buttonClass(variant, className)} ${look}`}
    >
      {children}
    </Link>
  );
}
