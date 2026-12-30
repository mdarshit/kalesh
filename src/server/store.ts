// Rooms saved in SQLite so a restart resumes every game.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { RoomSnapshot } from './room.ts';

export interface Store {
  save(code: string, snap: RoomSnapshot, now: number): void;
  loadAll(since: number): RoomSnapshot[];
  remove(code: string): void;
  prune(before: number): number;
  close(): void;
}

export function openStore(path: string): Store {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, json TEXT NOT NULL, updated INTEGER NOT NULL)');
  const put = db.prepare('INSERT INTO rooms (code, json, updated) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET json = excluded.json, updated = excluded.updated');
  const all = db.prepare('SELECT json FROM rooms WHERE updated >= ?');
  const del = db.prepare('DELETE FROM rooms WHERE code = ?');
  const old = db.prepare('DELETE FROM rooms WHERE updated < ?');
  return {
    save: (code, snap, now) => { put.run(code, JSON.stringify(snap), now); },
    loadAll: (since) => all.all(since).flatMap((row) => {
      try { return [JSON.parse(String((row as { json: string }).json)) as RoomSnapshot]; } catch { return []; }
    }),
    remove: (code) => { del.run(code); },
    prune: (before) => Number(old.run(before).changes),
    close: () => db.close(),
  };
}
