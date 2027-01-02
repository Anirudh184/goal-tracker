import type { ReactNode } from 'react';

/** A raised panel on the page. The element is chosen by the caller so lists and articles stay real. */
export function Card({
  as: Tag = 'div',
  className = '',
  children,
}: {
  as?: 'div' | 'article' | 'section' | 'li' | 'fieldset';
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={`rounded-2xl border border-card-border bg-card p-4 ${className}`}>{children}</Tag>
  );
}
