import { NextResponse } from 'next/server';
import { log } from './logger';

/** A JSON answer, or an empty one, logged by route and status only (QLT-11). */
export function reply(route: string, status: number, body?: object): NextResponse {
  log({ event: 'request', route, status });
  return body ? NextResponse.json(body, { status }) : new NextResponse(null, { status });
}
