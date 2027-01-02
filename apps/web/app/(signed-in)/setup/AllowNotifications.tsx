'use client';

import { useState } from 'react';
import { copy } from '../../../src/copy';
import { Button } from '../../../src/ui/Button';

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
      <Button onClick={allow}>{copy.setup.allowButton}</Button>
      <p role="status" className="text-[13px] leading-[19px] text-secondary-text empty:hidden">
        {message}
      </p>
    </>
  );
}
