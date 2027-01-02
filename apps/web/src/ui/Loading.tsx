import { copy } from '../copy';

/** Shown at once while a page loads on a slow phone connection. */
export function Loading() {
  return (
    <div className="mx-auto flex max-w-xl items-center gap-3 p-4" aria-busy="true">
      <span
        aria-hidden="true"
        className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-muted-text border-t-transparent motion-reduce:animate-none"
      />
      <p role="status">{copy.loading}</p>
    </div>
  );
}
