// /dev/og: the link preview picture (public/og.png, 1200x630) in Truck Art dark: the title, a fan of cards and the
// room art around them. tests/e2e/tools/og-image.mjs takes the screenshot. Only in dev builds and e2e builds.
import { useEffect } from 'react';
import type { Colour } from '../../game/types.ts';
import { Card } from '../cards/Card.tsx';
import type { CardFace } from '../cards/geometry.ts';
import { homeArt } from '../home/homeArt.ts';
import { ScenePieces } from '../styles/scenes.tsx';
import { STYLES } from '../styles/tokens.ts';
import { Wordmark } from '../ui.tsx';

const W = 1200, H = 630, CW = 156, PIVOT = 2.6;
const FAN: { face: CardFace; colour: Colour | null; rot: number }[] = [
  { face: '7', colour: 'red', rot: -24 }, { face: 'draw2', colour: 'yellow', rot: -12 }, { face: 'wild4', colour: null, rot: 0 },
  { face: 'skip', colour: 'green', rot: 12 }, { face: 'reverse', colour: 'blue', rot: 24 },
];
const FAN_TOP = 326;
// Kept clear of room art: the title and the fan's reach (cards turn about a point PIVOT card heights below their top).
// The fan's box stops above the bottom band, which may run behind the cards.
const CONTENT = [{ x: 380, y: 40, w: 440, h: 250 }, { x: 250, y: FAN_TOP - 40, w: 700, h: H - FAN_TOP + 40 - 30 }];

export default function OgPage() {
  const t = STYLES.truck.dark;
  useEffect(() => { document.fonts.ready.then(() => { document.body.dataset.ready = '1'; }); }, []);
  return (
    <div style={{ position: 'relative', width: W, height: H, overflow: 'hidden', background: t.rootBg }}>
      <ScenePieces pieces={homeArt('truck', 'dark', { w: W, h: H }, CONTENT)} w={W} h={H} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 58, display: 'flex', justifyContent: 'center' }}>
        <Wordmark t={t} style="truck" size={168} />
      </div>
      {FAN.map((c) => (
        <div key={c.rot} style={{ position: 'absolute', left: (W - CW) / 2, top: FAN_TOP, transform: `rotate(${c.rot}deg)`, transformOrigin: `50% ${PIVOT * 100}%` }}>
          <Card style="truck" theme="dark" faces="colour" face={c.face} colour={c.colour} width={CW} />
        </div>
      ))}
    </div>
  );
}
