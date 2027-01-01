'use client';

import { useState } from 'react';
import { copy } from '../../../src/copy';

function toBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=');
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Asks for permission, subscribes this phone and sends the subscription to the app (NTF-05). */
export function AllowNotifications({ publicKey }: { publicKey: string }) {
  const [message, setMessage] = useState<string | null>(null);

  async function allow() {
    setMessage(null);
    if (!publicKey) return setMessage(copy.setup.notConfigured);
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return setMessage(copy.setup.unsupported);
    }
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setMessage(copy.setup.denied);
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) }));
      const response = await fetch('/api/push/subscriptions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      });
      setMessage(response.ok ? copy.setup.allowed : copy.setup.unreachable);
    } catch {
      setMessage(copy.setup.unreachable);
    }
  }

  return (
    <>
      <button type="button" onClick={allow} className="tap-target rounded bg-yes-bg px-4 py-2 font-semibold text-on-button">
        {copy.setup.allowButton}
      </button>
      <p role="status" className="mt-2">
        {message}
      </p>
    </>
  );
}
