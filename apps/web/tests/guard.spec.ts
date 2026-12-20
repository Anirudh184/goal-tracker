import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { fingerprintOf, signSession } from '../src/auth/session';
import { at, connect, PASSWORD, START } from './support/app';
import { E2E_SESSION_SECRET } from './support/env';

// Walks app/, so a page or route added later is checked without editing this spec (QLT-03).
const APP = fileURLToPath(new URL('../app', import.meta.url));
const OPEN = new Set(['/login', '/api/health', '/api/session']);

const files = readdirSync(APP, { recursive: true, encoding: 'utf8' })
  .map((f) => join(APP, f))
  .filter((f) => /[/\\](page\.tsx|route\.ts)$/.test(f));

function urlOf(file: string): string {
  const parts = relative(APP, file)
    .split(/[/\\]/)
    .slice(0, -1)
    .filter((p) => !/^\(.*\)$/.test(p))
    .map((p) => (p.startsWith('[') ? '00000000-0000-0000-0000-000000000000' : p));
  return `/${parts.join('/')}`;
}

const pages = files.filter((f) => f.endsWith('page.tsx')).map(urlOf);
const routes = files
  .filter((f) => f.endsWith('route.ts'))
  .map((f) => ({
    url: urlOf(f),
    methods: [...readFileSync(f, 'utf8').matchAll(/export (?:async )?function (GET|POST|PUT|PATCH|DELETE)\b/g)].map(
      (m) => m[1] as string,
    ),
  }));

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());

test('the walk finds the pages and routes', () => {
  expect(pages).toEqual(
    expect.arrayContaining(['/', '/login', '/settings', '/goals/new', '/goals/00000000-0000-0000-0000-000000000000', '/check-in']),
  );
  expect(routes.map((r) => r.url)).toEqual(expect.arrayContaining(['/api/health', '/api/session']));
});

test('without a session, pages redirect and requests get nothing', async ({ request }) => {
  for (const url of pages.filter((u) => !OPEN.has(u))) {
    const response = await request.get(url, { maxRedirects: 0, headers: at(START) });
    expect(response.status(), url).toBe(307);
    expect(response.headers().location, url).toBe('/login');
  }
  for (const { url, methods } of routes.filter((r) => !OPEN.has(r.url))) {
    for (const method of methods) {
      const response = await request.fetch(url, { method, headers: at(START) });
      expect(response.status(), `${method} ${url}`).toBe(401);
      expect(await response.text()).toBe('');
    }
  }
});

// A cookie with a good signature passes the proxy, so this checks each page's own gate.
test('a cookie from an old password gets nothing', async ({ request }) => {
  process.env.SESSION_SECRET = E2E_SESSION_SECRET;
  const stale = signSession(fingerprintOf('an earlier hash'), START);
  const headers = { ...at(START), cookie: `session=${stale}` };
  for (const url of pages.filter((u) => !OPEN.has(u))) {
    const response = await request.get(url, { maxRedirects: 0, headers });
    expect(response.status(), url).toBe(307);
    expect(response.headers().location, url).toBe('/login');
  }
  for (const { url, methods } of routes.filter((r) => !OPEN.has(r.url))) {
    for (const method of methods) {
      const response = await request.fetch(url, { method, headers });
      expect(response.status(), `${method} ${url}`).toBe(401);
    }
  }
});

test('static files and the open endpoints carry no data', async ({ request }) => {
  for (const url of ['/sw.js', '/manifest.webmanifest']) {
    const response = await request.get(url, { maxRedirects: 0 });
    expect([200, 404], url).toContain(response.status());
  }
  expect(await (await request.get('/api/health')).json()).toEqual({ ok: true });
  const wrong = await request.post('/api/session', {
    data: { password: 'not the password' },
    headers: at(START, '10.9.9.9'),
  });
  expect(wrong.status()).toBe(401);
  expect(await wrong.text()).toBe('');
});
