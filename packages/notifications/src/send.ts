/** Sending one message with Web Push (TEC-06, NTF-04). */
import { createHash } from 'node:crypto';
import { sendNotification } from 'web-push';
import type { Payload } from './wording.js';

export interface Subscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface Vapid {
  subject: string;
  publicKey: string;
  privateKey: string;
}

/** `expired` means the push service no longer knows the phone (404 or 410). */
export type PushResult = 'sent' | 'expired' | 'error';

/** The push `Topic` header allows 32 URL-safe characters, so a long tag is shortened the same way each time. */
export function topicFor(tag: string): string {
  return createHash('sha256').update(tag).digest('base64url').slice(0, 32);
}

export async function sendPush(
  subscription: Subscription,
  payload: Payload,
  vapid: Vapid,
): Promise<PushResult> {
  try {
    await sendNotification(subscription, JSON.stringify(payload), {
      vapidDetails: vapid,
      urgency: 'high',
      TTL: 3600,
      topic: topicFor(payload.tag),
    });
    return 'sent';
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    return status === 404 || status === 410 ? 'expired' : 'error';
  }
}
