'use client';

import { useEffect } from 'react';

/** Registers the hand-written service worker so the app installs and can receive reminders (NTF-05). */
export function RegisterServiceWorker() {
  useEffect(() => {
    // The check-in works without it (QLT-08), so a problem here is ignored.
    if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
