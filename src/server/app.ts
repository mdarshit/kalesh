// HTTP (health, static files) and WebSocket server. Never logs player names or tokens.
import { randomBytes, randomInt } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import { MAX_MESSAGE_BYTES, parseClientMsg } from '../shared/protocol.ts';
import type { ServerMsg } from '../shared/protocol.ts';
import { newCode } from './codes.ts';
import { tokenBucket, windowLimit } from './limits.ts';
import { IDLE_MS, Room } from './room.ts';
import type { Conn, Scheduler } from './room.ts';
import { openStore } from './store.ts';

export const MAX_ROOMS = 200;
const ROOMS_PER_IP_PER_HOUR = 10;
const SAVE_DEBOUNCE_MS = 200;

const realClock: { now(): number; schedule: Scheduler } = {
  now: () => Date.now(),
  schedule: { at: (when, fn) => { const t = setTimeout(() => fn(Date.now()), Math.max(0, when - Date.now())); return () => clearTimeout(t); } },
};

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};
const COMPRESS = new Set(['.html', '.js', '.css', '.svg', '.json', '.txt', '.webmanifest']);
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'",
};

export interface ServerOptions {
  port: number; dbPath: string; webDir: string | null; origins: string[];
  trustProxy?: boolean; host?: string; roomsPerIpPerHour?: number; version?: string;
  clock?: { now(): number; schedule: Scheduler };
  log?: (line: string) => void;
}

export async function startServer(o: ServerOptions): Promise<{ port: number; close(): Promise<void> }> {
  const clock = o.clock ?? realClock;
  const log = o.log ?? ((line: string) => console.log(line));
  const store = openStore(o.dbPath);
  const rooms = new Map<string, Room>();
  const sockets = new Map<string, WebSocket>();
  const saveTimers = new Map<string, NodeJS.Timeout>();
  const createLimit = windowLimit(o.roomsPerIpPerHour ?? ROOMS_PER_IP_PER_HOUR, 60 * 60 * 1000);

  const send = (to: Conn, msg: ServerMsg) => {
    const ws = sockets.get(to.id);
    if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  };
  const saveNow = (code: string) => {
    saveTimers.delete(code);
    const room = rooms.get(code);
    if (room) store.save(code, room.toJSON(), clock.now());
  };
  const deps = (code: string) => ({
    send,
    schedule: clock.schedule,
    onChange: () => {
      if (!saveTimers.has(code)) saveTimers.set(code, setTimeout(() => saveNow(code), SAVE_DEBOUNCE_MS));
    },
    onClose: (reason: string) => {
      clearTimeout(saveTimers.get(code));
      saveTimers.delete(code);
      rooms.delete(code);
      store.remove(code);
      log(`room ${code} closed (${reason}), ${rooms.size} open`);
    },
  });

  // Resume saved rooms.
  const since = clock.now() - IDLE_MS;
  store.prune(since);
  for (const snap of store.loadAll(since)) {
    try {
      rooms.set(snap.code, Room.fromJSON(snap, deps(snap.code), clock.now()));
    } catch (e) {
      log(`room ${snap.code} could not be resumed: ${(e as Error).message}`);
    }
  }
  if (rooms.size) log(`resumed ${rooms.size} rooms`);

  // ---- HTTP ----
  const webRoot = o.webDir ? resolve(o.webDir) : null;
  const gzCache = new Map<string, { mtime: number; body: Buffer; gz: Buffer | null }>();
  async function serveFile(req: IncomingMessage, res: ServerResponse, file: string, cache: string, room = false): Promise<boolean> {
    let st;
    try { st = await stat(file); } catch { return false; }
    if (!st.isFile()) return false;
    const key = room ? `${file}#room` : file;
    let entry = gzCache.get(key);
    if (!entry || entry.mtime !== st.mtimeMs) {
      const body = room ? Buffer.from(roomPreview((await readFile(file)).toString('utf8'))) : await readFile(file);
      entry = { mtime: st.mtimeMs, body, gz: COMPRESS.has(extname(file)) && body.length > 1024 ? gzipSync(body) : null };
      gzCache.set(key, entry);
    }
    const useGz = entry.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    const body = useGz ? entry.gz! : entry.body;
    res.writeHead(200, {
      ...SECURITY_HEADERS, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': cache,
      'Content-Length': body.length, ...(useGz ? { 'Content-Encoding': 'gzip' } : {}), Vary: 'Accept-Encoding',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return true;
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://x');
      if (url.pathname === '/healthz') {
        res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
        res.end('ok');
        return;
      }
      // The commit this build came from: a deploy is done when the site answers with the new one.
      if (url.pathname === '/version') {
        res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
        res.end(o.version ?? 'dev');
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
      if (!webRoot) { res.writeHead(404); res.end(); return; }
      const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
      const file = join(webRoot, rel);
      if (file.startsWith(webRoot + sep) && rel && !rel.endsWith('index.html')) {
        // Only Vite's hashed files never change under the same name.
        // The worker that clears the old site's offline copy must be checked fresh each time.
        const cache = rel.startsWith('assets' + sep) ? 'public, max-age=31536000, immutable' : rel === 'sw.js' ? 'no-cache' : 'public, max-age=3600';
        if (await serveFile(req, res, file, cache)) return;
        if (extname(rel)) { res.writeHead(404); res.end(); return; }
      }
      const room = ROOM_LINK.test(url.pathname);
      if (!(await serveFile(req, res, join(webRoot, 'index.html'), 'no-cache', room))) { res.writeHead(404); res.end(); }
    } catch {
      if (!res.headersSent) res.writeHead(400);
      res.end();
    }
  });

  // ---- WebSocket ----
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
  const allowed = new Set(o.origins);
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const origin = req.headers.origin;
    const sameHost = origin ? safeHost(origin) === req.headers.host : true;
    if (url.pathname !== '/ws' || (origin && !sameHost && !allowed.has(origin))) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => onSocket(ws, clientIp(req, o.trustProxy ?? false)));
  });

  function onSocket(ws: WebSocket, ip: string): void {
    const conn: Conn = { id: randomBytes(9).toString('base64url') };
    sockets.set(conn.id, ws);
    const bucket = tokenBucket(20, 40);
    let refused = 0;
    let room: Room | null = null;
    let alive = true;
    ws.on('pong', () => { alive = true; });
    const beat = setInterval(() => {
      if (!alive) { ws.terminate(); return; }
      alive = false;
      ws.ping();
    }, 30_000);
    const err = (code: Parameters<typeof send>[1] extends infer _ ? string : never) => send(conn, { m: 'error', code } as ServerMsg);
    const leaveCurrent = (now: number) => { room?.disconnect(conn, now); room = null; };

    ws.on('message', (data, isBinary) => {
      const now = clock.now();
      if (isBinary) { ws.close(1003); return; }
      if (!bucket.take(Date.now())) {
        if (refused++ % 20 === 0) err('slow_down');
        if (refused > 60) ws.close(1008, 'too many messages');
        return;
      }
      const msg = parseClientMsg(data.toString());
      if (!msg) { err('bad_message'); return; }
      switch (msg.m) {
        case 'ping': send(conn, { m: 'pong' }); return;
        case 'create': {
          if (rooms.size >= MAX_ROOMS || !createLimit.hit(ip, Date.now())) { err('too_many_rooms'); return; }
          leaveCurrent(now);
          const code = newCode(new Set(rooms.keys()), () => randomInt(0, 1 << 30) / (1 << 30));
          const r = new Room({ code, now, ...deps(code) });
          rooms.set(code, r);
          const e = r.join(conn, msg.name, undefined, now);
          if (e) { rooms.delete(code); err(e); return; }
          room = r;
          log(`room ${code} created, ${rooms.size} open`);
          return;
        }
        case 'join': {
          const r = rooms.get(msg.code);
          if (!r || r.closed) { err('no_room'); return; }
          if (room !== r) leaveCurrent(now);
          const e = r.join(conn, msg.name, msg.token, now);
          if (e) { err(e); return; }
          room = r;
          return;
        }
        default: {
          if (!room || room.closed) { room = null; err('no_room'); return; }
          let e: string | null = null;
          if (msg.m === 'act') e = room.act(conn, msg.action, now);
          else if (msg.m === 'host') e = room.host(conn, msg.op, now);
          else if (msg.m === 'react') e = room.react(conn, msg, now);
          else if (msg.m === 'leave') { room.leave(conn, now); room = null; }
          if (e) err(e);
        }
      }
    });
    ws.on('close', () => {
      clearInterval(beat);
      sockets.delete(conn.id);
      room?.disconnect(conn, clock.now());
    });
    ws.on('error', () => ws.terminate());
  }

  const sweep = setInterval(() => {
    const now = clock.now();
    for (const r of rooms.values()) if (r.isIdle(now)) r.close('expired');
    createLimit.sweep(Date.now());
  }, 5 * 60 * 1000);

  await new Promise<void>((ok) => server.listen(o.port, o.host ?? '0.0.0.0', ok));
  const port = (server.address() as { port: number }).port;
  log(`kalesh listening on ${port}`);

  let closing: Promise<void> | null = null;
  return {
    port,
    close() {
      closing ??= shutdown();
      return closing;
    },
  };

  async function shutdown(): Promise<void> {
      clearInterval(sweep);
      for (const code of [...saveTimers.keys()]) { clearTimeout(saveTimers.get(code)); saveNow(code); }
      for (const r of rooms.values()) { store.save(r.code, r.toJSON(), clock.now()); r.shutdown(); }
      for (const ws of sockets.values()) ws.terminate();
      await new Promise<void>((ok) => wss.close(() => ok()));
      await new Promise<void>((ok) => server.close(() => ok()));
      store.close();
  }
}

// A shared room link previews as an invitation; index.html carries the home page's preview text.
const ROOM_LINK = /^\/r\/[A-Za-z0-9]{4}\/?$/;
const JOIN_TEXT = 'Tap to join. No install needed.';
function roomPreview(html: string): string {
  return html.replace('<meta property="og:title" content="Kalesh">', '<meta property="og:title" content="Join a Kalesh room">')
    .replace(/(<meta (?:property="og:description"|name="description") content=")[^"]*"/g, `$1${JOIN_TEXT}"`);
}

function safeHost(origin: string): string | null {
  try { return new URL(origin).host; } catch { return null; }
}

function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  const fwd = req.headers['x-forwarded-for'];
  if (trustProxy && typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress ?? 'unknown';
}
