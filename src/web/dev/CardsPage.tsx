// /dev/cards: every card (11 styles x 2 face sets x 16 faces) at width 120 on a grey board, for the symmetry check.
// Same layout as design/tools/symcheck.js. ?set=new shows the Two Sides and Brutal faces instead (18 columns),
// ?w= changes the card width. ?show=<style> lays the new faces out by deck with their names, for review.
// Only in dev builds and e2e builds.
import { useEffect } from 'react';
import type { Colour } from '../../game/types.ts';
import { STYLE_IDS } from '../../shared/protocol.ts';
import { Card } from '../cards/Card.tsx';
import type { CardFace } from '../cards/geometry.ts';
import { NEW_SHEET } from '../cards/sheet.ts';
import type { SheetCard } from '../cards/sheet.ts';
import { useTheme } from '../styles/theme.ts';
import type { Theme } from '../styles/tokens.ts';

const FACES: CardFace[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2', 'wild', 'wild4', 'back'];
const COLOURS: Colour[] = ['red', 'yellow', 'green', 'blue'];
const PAD = 20;
const CLASSIC: SheetCard[] = FACES.map((face, i) => {
  const wildish = face === 'wild' || face === 'wild4' || face === 'back';
  return { face, colour: wildish ? null : COLOURS[i % 4], side: 'light' };
});

export default function CardsPage() {
  const q = new URLSearchParams(location.search);
  const asked = q.get('theme');
  const cols = q.get('set') === 'new' ? NEW_SHEET : CLASSIC;
  const W = Number(q.get('w')) || 120, PX = Math.round(W * 1.25), PY = Math.round(W * 1.75);
  const device = useTheme();
  const theme: Theme = asked === 'dark' || asked === 'light' ? asked : device;
  useEffect(() => {
    document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
  }, []);
  const show = q.get('show');
  if (show && (STYLE_IDS as readonly string[]).includes(show)) return <Review style={show as (typeof STYLE_IDS)[number]} theme={theme} W={W} />;
  const rows = STYLE_IDS.flatMap((style) => (['colour', 'mono'] as const).map((faces) => ({ style, faces })));
  return (
    <div style={{ position: 'relative', width: PAD * 2 + cols.length * PX, height: PAD * 2 + rows.length * PY, background: '#7F7F7F' }}>
      {rows.map(({ style, faces }, row) => cols.map((c, i) => (
        <div key={`${style}-${faces}-${i}`} style={{ position: 'absolute', left: PAD + i * PX, top: PAD + row * PY }}>
          <Card style={style} theme={theme} faces={faces} face={c.face} colour={c.colour} side={c.side} width={W} />
        </div>
      )))}
    </div>
  );
}

/** The new faces of one style, grouped by deck with names, in both face sets. */
function Review({ style, theme, W }: { style: (typeof STYLE_IDS)[number]; theme: Theme; W: number }) {
  const groups = [...new Set(NEW_SHEET.map((c) => c.group!))];
  const fg = theme === 'dark' ? '#F4F4F6' : '#111114';
  return (
    <div data-review="" style={{ display: 'inline-flex', flexDirection: 'column', gap: 28, padding: 28, background: theme === 'dark' ? '#16161A' : '#EDEDF0', color: fg, font: '600 15px Inter, system-ui, sans-serif' }}>
      {(['colour', 'mono'] as const).map((faces) => (
        <div key={faces} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ font: '800 26px Inter, system-ui, sans-serif' }}>{faces === 'colour' ? 'Colourful cards' : 'Plain cards'}</div>
          {groups.map((gname) => (
            <div key={gname} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ font: '700 18px Inter, system-ui, sans-serif', opacity: 0.75 }}>{gname}</div>
              <div style={{ display: 'flex', gap: Math.round(W * 0.18) }}>
                {NEW_SHEET.filter((c) => c.group === gname).map((c, i) => (
                  <div key={i} style={{ width: W, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <Card style={style} theme={theme} faces={faces} face={c.face} colour={c.colour} side={c.side} width={W} />
                    <div style={{ textAlign: 'center', lineHeight: 1.2 }}>{c.name}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
