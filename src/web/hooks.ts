import { useEffect, useState, useSyncExternalStore } from 'react';

function subscribeResize(fn: () => void): () => void {
  window.addEventListener('resize', fn);
  window.visualViewport?.addEventListener('resize', fn);
  return () => { window.removeEventListener('resize', fn); window.visualViewport?.removeEventListener('resize', fn); };
}
let cached = { w: 0, h: 0 };
function readViewport() {
  const w = window.innerWidth, h = window.innerHeight;
  if (w !== cached.w || h !== cached.h) cached = { w, h };
  return cached;
}
export function useViewport(): { w: number; h: number } {
  return useSyncExternalStore(subscribeResize, readViewport, () => ({ w: 1440, h: 900 }));
}

/** The clock, ticking only while active (the turn timer is the one idle loop allowed). */
export function useNow(active: boolean, every = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [active, every]);
  return now;
}

export function readStored<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
export function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => readStored(key, fallback));
  return [v, (next: T) => { setV(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* not saved */ } }];
}

export function navigate(path: string): void {
  history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
export function usePath(): string {
  return useSyncExternalStore((fn) => { window.addEventListener('popstate', fn); return () => window.removeEventListener('popstate', fn); }, () => location.pathname, () => '/');
}
