/**
 * One pass of the reminder service (TEC-05, TEC-07, TEC-09). In order: close days and rebuild
 * scores (NTF-02), create due evening rows, drop late ones (NTF-03), then claim and send.
 * The worker always passes the real time. It never reads a test override.
 */
import { addDays, closesAt, todayInZone } from '@goal-tracker/core';
import {
  claim,
  closeDueDays,
  createDueEvening,
  dropNotification,
  expireLate,
  getCheckInState,
  getOwner,
  listDue,
  listSubscriptions,
  markSent,
  recordFailure,
  recordSuccess,
  removeSubscription,
  type Db,
} from '@goal-tracker/db';
import {
  eveningLink,
  eveningWording,
  tagFor,
  type Payload,
  type PushResult,
  type Subscription,
} from '@goal-tracker/notifications';
import { log } from './logger.js';

export interface PassDeps {
  db: Db;
  /** Builds the links inside messages. */
  appUrl: string;
  send: (subscription: Subscription, payload: Payload) => Promise<PushResult>;
}

const LATE_MS = 60 * 60_000;

/** Returns how many messages were sent. */
export async function runPass(now: Date, { db, appUrl, send }: PassDeps): Promise<number> {
  const owner = await getOwner(db);
  await closeDueDays(db, now, owner);

  // A reminder is made once its evening time has come, and only while it can still be sent:
  // an older one is dropped, never sent late (NTF-01, NTF-03).
  const today = todayInZone(now, owner.timeZone);
  for (const date of [addDays(today, -1), today]) {
    const dueAt = closesAt(addDays(date, -1), owner.timeZone, owner.eveningTime);
    if (dueAt.getTime() > now.getTime() || now.getTime() - dueAt.getTime() > LATE_MS) continue;
    const state = await getCheckInState(db, date, now);
    if (state.goals.some((g) => g.result === null)) await createDueEvening(db, date, dueAt);
  }

  await expireLate(db, now);

  let sent = 0;
  for (const due of await listDue(db, now)) {
    const row = await claim(db, due.id, now);
    if (!row) continue;
    try {
      // Re-read at send time, so an answer given since the row was made is respected (NTF-01).
      const waiting = (await getCheckInState(db, row.date, now)).goals.filter((g) => g.result === null).length;
      if (waiting === 0) {
        await dropNotification(db, row.id);
        continue;
      }
      const phones = await listSubscriptions(db);
      const wording = eveningWording(waiting);
      if (phones.length === 0) {
        await markSent(db, row.id, 'no_phone', wording.title, now);
        continue;
      }
      const payload: Payload = {
        ...wording,
        tag: tagFor('evening', row.date),
        url: eveningLink(appUrl, row.date),
      };
      let delivered = false;
      for (const phone of phones) {
        const result = await send(phone, payload);
        if (result === 'sent') {
          delivered = true;
          await recordSuccess(db, phone.endpoint, now);
        } else if (result === 'expired') {
          await removeSubscription(db, phone.endpoint);
        } else {
          await recordFailure(db, phone.endpoint, now);
        }
      }
      await markSent(db, row.id, delivered ? 'sent' : 'error', wording.title, now);
      if (delivered) sent += 1;
    } catch {
      // The claim stays, so the row is tried again after two minutes with the same tag (TEC-07).
      log({ event: 'error', errorCode: 'send_interrupted' });
    }
  }
  return sent;
}
