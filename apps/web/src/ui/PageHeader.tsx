import type { ReactNode } from 'react';

/** A small line above a large heading, as on the dashboard and the preview. */
export function PageHeader({ eyebrow, title }: { eyebrow?: ReactNode; title: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 px-1">
      {eyebrow && <p className="text-[13px] font-medium text-muted-text">{eyebrow}</p>}
      <h1 className="text-[28px] leading-[34px] font-bold tracking-tight">{title}</h1>
    </div>
  );
}
