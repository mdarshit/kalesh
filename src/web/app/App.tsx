// Routes: / (home), /solo, /r/CODE (a room), and /dev/cards, /dev/fx and /dev/og in development and test builds.
import { lazy, Suspense } from 'react';
import { Home } from '../home/Home.tsx';
import { usePath } from '../hooks.ts';
import { RoomPage } from '../room/RoomPage.tsx';
import SoloPage from '../solo/SoloPage.tsx';

const DEV_PAGES = import.meta.env.DEV || import.meta.env.VITE_DEV_PAGES === '1';
const CardsPage = DEV_PAGES ? lazy(() => import('../dev/CardsPage.tsx')) : null;
const FxPage = DEV_PAGES ? lazy(() => import('../dev/FxPage.tsx')) : null;
const OgPage = DEV_PAGES ? lazy(() => import('../dev/OgPage.tsx')) : null;
const ROOM_PATH = /^\/r\/([A-HJKMNP-Za-hjkmnp-z2-9]{4})\/?$/;

export function App() {
  const path = usePath();
  if (CardsPage && path === '/dev/cards') return <Suspense fallback={null}><CardsPage /></Suspense>;
  if (FxPage && path === '/dev/fx') return <Suspense fallback={null}><FxPage /></Suspense>;
  if (OgPage && path === '/dev/og') return <Suspense fallback={null}><OgPage /></Suspense>;
  if (path === '/solo') return <SoloPage />;
  const room = ROOM_PATH.exec(path);
  if (room) return <RoomPage key={room[1].toUpperCase()} code={room[1].toUpperCase()} />;
  return <Home />;
}
