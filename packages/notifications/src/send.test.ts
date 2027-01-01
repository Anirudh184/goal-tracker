import { sendNotification as realSend } from 'web-push';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendPush, topicFor } from './send.js';

// web-push 4 has named exports only.
vi.mock('web-push', () => ({ sendNotification: vi.fn() }));
const sendNotification = vi.mocked(realSend);

const subscription = { endpoint: 'https://push.example/abc', keys: { p256dh: 'p', auth: 'a' } };
const vapid = { subject: 'mailto:owner@example.com', publicKey: 'pub', privateKey: 'priv' };
const payload = { title: 'Two goals to answer.', body: 'It takes about a minute.', tag: 'evening-2026-12-18', url: 'https://x/check-in?date=2026-12-18' };

beforeEach(() => sendNotification.mockReset());

// NTF-04, TEC-06
describe('sendPush', () => {
  it('sends with high urgency, a 60-minute lifetime and the tag as the topic', async () => {
    sendNotification.mockResolvedValue({ statusCode: 201, body: '', headers: {} });
    expect(await sendPush(subscription, payload, vapid)).toBe('sent');
    const [sub, body, options] = sendNotification.mock.calls[0] as [unknown, string, Record<string, unknown>];
    expect(sub).toEqual(subscription);
    expect(JSON.parse(body)).toEqual(payload);
    expect(options).toMatchObject({ urgency: 'high', TTL: 3600, topic: topicFor(payload.tag) });
    expect(options.vapidDetails).toEqual(vapid);
  });

  it('reports a 404 or 410 as expired', async () => {
    sendNotification.mockRejectedValueOnce(Object.assign(new Error('gone'), { statusCode: 410 }));
    expect(await sendPush(subscription, payload, vapid)).toBe('expired');
    sendNotification.mockRejectedValueOnce(Object.assign(new Error('missing'), { statusCode: 404 }));
    expect(await sendPush(subscription, payload, vapid)).toBe('expired');
  });

  it('reports any other problem as an error', async () => {
    sendNotification.mockRejectedValueOnce(Object.assign(new Error('busy'), { statusCode: 503 }));
    expect(await sendPush(subscription, payload, vapid)).toBe('error');
    sendNotification.mockRejectedValueOnce(new Error('network down'));
    expect(await sendPush(subscription, payload, vapid)).toBe('error');
  });
});

describe('topicFor', () => {
  it('is the same for the same tag, at most 32 URL-safe characters', () => {
    const topic = topicFor('evening-2026-12-18-3f1c2b0e-1111-2222-3333-444455556666');
    expect(topic).toBe(topicFor('evening-2026-12-18-3f1c2b0e-1111-2222-3333-444455556666'));
    expect(topic).toMatch(/^[A-Za-z0-9_-]{1,32}$/);
    expect(topicFor('evening-2026-12-19')).not.toBe(topicFor('evening-2026-12-18'));
  });
});
