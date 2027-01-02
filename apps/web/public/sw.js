// Written by hand (docs/tech-stack.md). In release 1 it only shows a message and opens the right page.
// It never stores answers or calls the app's data routes.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// The payload holds a title, a body, a fixed tag and the link (TEC-06). The same tag replaces a copy already shown (NTF-04).
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'Goal tracker', {
      body: data.body || '',
      tag: data.tag,
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      data: { url: data.url || '/' },
    }),
  );
});

// A tap opens the link, which is /check-in?date=<date> for the evening reminder (CHK-06).
// An open window is reused and brought to the front.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const open = windows.find((w) => 'focus' in w);
      if (open) {
        const navigated = 'navigate' in open ? await open.navigate(url).catch(() => null) : null;
        return (navigated || open).focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
