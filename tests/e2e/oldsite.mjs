// A returning visitor of the old Game Lab site has its offline copy: a service worker that answers every page from
// its cache. After games.mdarshit.dev moves to this app, the visitor must get the new app on the next visit, and the
// old worker and its caches must be gone. One local address plays the old site first, then passes everything to the new server.
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { request as requestTls } from 'node:https';

const OLD_PAGE = '<!doctype html><title>Game Lab</title><script>navigator.serviceWorker.register("/sw.js", { scope: "/" })</script>';
// Like the old site's Workbox worker: takes over at once and answers every page with the cached index.html.
const OLD_WORKER = `self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open('workbox-precache-v2').then((c) => c.addAll(['/index.html']))); });
self.addEventListener('fetch', (e) => { if (e.request.mode === 'navigate') e.respondWith(caches.match('/index.html')); });`;

export default async function oldsite({ url, browser }) {
  const target = new URL(url);
  const send = target.protocol === 'https:' ? requestTls : request;
  // E2E_RESOLVE (host=ip) reaches a name this box's DNS does not know, as the browser does.
  const [mapped, ip] = (process.env.E2E_RESOLVE ?? '').split('=');
  const connect = mapped === target.hostname && ip ? ip : target.hostname;
  let old = true;
  const site = createServer((req, res) => {
    if (old) {
      const worker = new URL(req.url, 'http://x').pathname === '/sw.js';
      res.writeHead(200, { 'Content-Type': worker ? 'text/javascript' : 'text/html' });
      res.end(worker ? OLD_WORKER : OLD_PAGE);
      return;
    }
    const up = send({ host: connect, servername: target.hostname, port: target.port, path: req.url, method: req.method, headers: { ...req.headers, host: target.host } }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    up.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(up);
  });
  await new Promise((ok) => site.listen(0, '127.0.0.1', ok));
  const here = `http://localhost:${site.address().port}`;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const state = () => page.evaluate(async () => ({
    workers: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length, title: document.title,
  }));
  try {
    await page.goto(here);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'the old worker should control the page');
    assert.equal((await state()).title, 'Game Lab');

    old = false;
    await page.goto(here);
    await page.getByRole('heading', { name: 'Kalesh' }).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(500);
    assert.deepEqual(await state(), { workers: 0, caches: 0, title: 'Kalesh' });
    await page.goto(`${here}/r/ABCD`);
    await page.getByRole('heading', { name: 'Kalesh' }).waitFor({ timeout: 5_000 });
    assert.deepEqual(await state(), { workers: 0, caches: 0, title: 'Kalesh' });
  } finally {
    await ctx.close();
    site.close();
  }
}
