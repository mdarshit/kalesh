// The game connection: one WebSocket that reconnects with backoff and takes your seat back with the saved token.
import type { ClientMsg, ServerMsg } from '../../shared/protocol.ts';

export const BACKOFF_MS = [500, 1000, 2000, 4000, 8000];
const PING_EVERY_MS = 25_000;
const PONG_WITHIN_MS = 10_000;
const QUEUE_MAX = 20;

export type Status = 'connecting' | 'open' | 'reconnecting';
export interface Connection {
  readonly status: Status;
  send(m: ClientMsg): void;
  on(fn: (m: ServerMsg) => void): () => void;
  onStatus(fn: (s: Status) => void): () => void;
  /** Forget the current room (after Leave) so a reconnect does not rejoin it. */
  forget(): void;
  close(): void;
}
export interface SocketDeps {
  WebSocket: typeof WebSocket;
  storage: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void } | null;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
}

export const seatKey = (code: string) => `kalesh.seat.${code}`;

export function savedToken(code: string, storage: SocketDeps['storage'] = typeof localStorage === 'undefined' ? null : localStorage): string | undefined {
  try { return storage?.getItem(seatKey(code)) ?? undefined; } catch { return undefined; }
}

const browserDeps = (): SocketDeps => ({
  WebSocket, storage: localStorage, setTimeout: (fn, ms) => window.setTimeout(fn, ms), clearTimeout: (id) => window.clearTimeout(id as number),
});

export function connect(url: string, deps: SocketDeps = browserDeps()): Connection {
  const listeners = new Set<(m: ServerMsg) => void>();
  const statusListeners = new Set<(s: Status) => void>();
  let ws: WebSocket | null = null;
  let status: Status = 'connecting';
  let attempt = 0;
  let closed = false;
  let queue: ClientMsg[] = [];
  let current: { code: string; name: string } | null = null;
  let retry: unknown = null, ping: unknown = null, pong: unknown = null;
  const store = {
    get: (k: string) => { try { return deps.storage?.getItem(k) ?? null; } catch { return null; } },
    set: (k: string, v: string) => { try { deps.storage?.setItem(k, v); } catch { /* not saved */ } },
    del: (k: string) => { try { deps.storage?.removeItem(k); } catch { /* ignore */ } },
  };

  const setStatus = (s: Status) => { if (s !== status) { status = s; for (const f of statusListeners) f(s); } };
  const clearTimers = () => { for (const t of [retry, ping, pong]) if (t !== null) deps.clearTimeout(t); retry = ping = pong = null; };
  const raw = (m: ClientMsg) => { ws?.send(JSON.stringify(m)); };

  function schedulePing(): void {
    if (ping !== null) deps.clearTimeout(ping);
    ping = deps.setTimeout(() => {
      ping = null;
      raw({ m: 'ping' });
      pong = deps.setTimeout(() => { pong = null; ws?.close(); }, PONG_WITHIN_MS);
    }, PING_EVERY_MS);
  }

  function open(): void {
    const sock = new deps.WebSocket(url);
    ws = sock;
    sock.onopen = () => {
      if (ws !== sock) return;
      attempt = 0;
      setStatus('open');
      // Back into the room we were in; a create still waiting in the queue has no code yet.
      if (current?.code) {
        const token = store.get(seatKey(current.code));
        raw(token ? { m: 'join', code: current.code, name: current.name, token } : { m: 'join', code: current.code, name: current.name });
      }
      const q = queue;
      queue = [];
      for (const m of q) if (!(current && m.m === 'join' && m.code === current.code)) raw(m);
      schedulePing();
    };
    sock.onmessage = (e: MessageEvent | { data: string }) => {
      if (ws !== sock) return;
      if (pong !== null) { deps.clearTimeout(pong); pong = null; }
      schedulePing();
      let m: ServerMsg;
      try { m = JSON.parse(String(e.data)) as ServerMsg; } catch { return; }
      if (m.m === 'room') {
        if (m.room.token) store.set(seatKey(m.room.code), m.room.token);
        if (current && current.code !== m.room.code) current = { code: m.room.code, name: current.name };
        else if (!current) current = { code: m.room.code, name: '' };
      } else if (m.m === 'closed') {
        if (current) store.del(seatKey(current.code));
        current = null;
      } else if (m.m === 'error' && m.code === 'no_room' && current) {
        store.del(seatKey(current.code));
        current = null;
      }
      for (const f of listeners) f(m);
    };
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null;
      clearTimers();
      if (closed) return;
      setStatus('reconnecting');
      const wait = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)];
      attempt++;
      retry = deps.setTimeout(() => { retry = null; if (!closed) open(); }, wait);
    };
    sock.onerror = () => { /* onclose follows */ };
  }

  open();
  return {
    get status() { return status; },
    send(m) {
      if (m.m === 'join' || m.m === 'create') current = m.m === 'join' ? { code: m.code, name: m.name } : { code: '', name: m.name };
      if (m.m === 'leave') { if (current) store.del(seatKey(current.code)); current = null; }
      if (status === 'open' && ws) raw(m);
      else if (queue.length < QUEUE_MAX) queue.push(m);
    },
    on(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    onStatus(fn) { statusListeners.add(fn); return () => { statusListeners.delete(fn); }; },
    forget() { current = null; },
    close() { closed = true; clearTimers(); const s = ws; ws = null; s?.close(); listeners.clear(); statusListeners.clear(); },
  };
}
