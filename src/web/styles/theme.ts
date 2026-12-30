// The room follows the device's light or dark setting, live.
import { useSyncExternalStore } from 'react';
import type { Theme } from './tokens.ts';

const QUERY = '(prefers-color-scheme: light)';

export function currentTheme(): Theme {
  return typeof matchMedia === 'function' && matchMedia(QUERY).matches ? 'light' : 'dark';
}

function subscribe(onChange: () => void): () => void {
  if (typeof matchMedia !== 'function') return () => {};
  const m = matchMedia(QUERY);
  m.addEventListener('change', onChange);
  return () => m.removeEventListener('change', onChange);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => 'dark');
}
