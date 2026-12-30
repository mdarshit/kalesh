// /dev/fx: a fixed table where window.kaleshFx(name) plays one scripted moment ('wild4', 'skip', 'away',
// 'kalesh', 'win', 'reset'), for the animation tests. Only in dev builds and e2e builds.
import { useEffect, useState } from 'react';
import type { Card, GameEvent, PlayerAction, SeatView } from '../../game/types.ts';
import { DEFAULT_CONFIG } from '../../game/types.ts';
import type { PublicSeat } from '../../shared/protocol.ts';
import { DEFAULT_SETTINGS } from '../../shared/protocol.ts';
import { TableScreen } from '../table/TableScreen.tsx';
import type { RoundResult } from '../table/RoundEnd.tsx';

declare global { interface Window { kaleshFx?: (name: string) => void } }

const SEATS: PublicSeat[] = ['You', 'Pinky', 'Golu'].map((name, i) => ({ name, kind: i ? 'bot' : 'human', level: i ? 'normal' : null, connected: true, away: false }));
const HAND: Card[] = [
  { id: 1, colour: 'red', face: '7' }, { id: 2, colour: 'red', face: 'skip' }, { id: 3, colour: 'yellow', face: '3' }, { id: 4, colour: 'green', face: '9' },
  { id: 5, colour: 'blue', face: '2' }, { id: 6, colour: 'blue', face: 'reverse' }, { id: 7, colour: null, face: 'wild' },
];
const START: SeatView = {
  you: 0, hand: HAND, counts: [7, 6, 5], top: { id: 50, colour: 'red', face: '5' }, colour: 'red', direction: 1, turn: 0, dealer: 2, deckCount: 70, stack: 0,
  pending: null, out: [false, false, false], called: [false, false, false], catchable: [], deadline: null, away: [false, false, false], scores: [0, 0, 0], round: 1, phase: 'playing',
  winners: [], side: 'light', backs: [null, null, null], deckBack: null, legal: [1, 2, 7], canCall: false, config: DEFAULT_CONFIG,
};

interface Moment { view: SeatView; events: GameEvent[]; log: string[]; last: RoundResult | null }
const begin: Moment = { view: START, events: [], log: ['Golu dealt'], last: null };

function script(name: string, m: Moment): Moment {
  const v = m.view;
  switch (name) {
    case 'wild4': {
      const card: Card = { id: 60, colour: null, face: 'wild4' };
      const extra: Card[] = [{ id: 61, colour: 'green', face: '1' }, { id: 62, colour: 'yellow', face: '8' }, { id: 63, colour: 'blue', face: '6' }, { id: 64, colour: 'red', face: 'draw2' }];
      return { ...m, view: { ...v, top: card, colour: 'blue', counts: [(v.counts[0] ?? 0) + 4, (v.counts[1] ?? 0) - 1, v.counts[2]], hand: [...v.hand, ...extra], turn: 2, legal: [] },
        events: [{ e: 'played', seat: 1, card, colour: 'blue', jumpIn: false }, { e: 'drew', seat: 0, count: 4, reason: 'penalty' }], log: [...m.log, 'Pinky played Wild +4, Blue', 'You picked up 4'] };
    }
    case 'skip': {
      const card = v.hand.find((c) => c.face === 'skip') ?? { id: 70, colour: 'red', face: 'skip' } as Card;
      return { ...m, view: { ...v, top: card, colour: card.colour ?? 'red', hand: v.hand.filter((c) => c.id !== card.id), counts: [(v.counts[0] ?? 0) - 1, v.counts[1], v.counts[2]], turn: 2, legal: [] },
        events: [{ e: 'played', seat: 0, card, colour: card.colour ?? 'red', jumpIn: false }, { e: 'skipped', seat: 1 }], log: [...m.log, 'You played Red Skip', 'Pinky was skipped'] };
    }
    case 'away': {
      const away = [...v.away]; away[0] = true;
      return { ...m, view: { ...v, away }, events: [{ e: 'away', seat: 0, away: true }], log: [...m.log, 'You are away'] };
    }
    case 'kalesh':
      return { ...m, view: { ...v, counts: [v.counts[0], 1, v.counts[2]], called: [false, true, false] }, events: [{ e: 'kalesh', seat: 1 }], log: [...m.log, 'Pinky: Kalesh!'] };
    case 'win': {
      const card: Card = { id: 80, colour: 'red', face: '9' };
      const points = [0, 0, 64];
      return { view: { ...v, top: card, counts: [v.counts[0], v.counts[1], 0], phase: 'round_over', winners: [2], scores: points, legal: [] },
        events: [{ e: 'played', seat: 2, card, colour: 'red', jumpIn: false }, { e: 'round_over', winners: [2], points, scores: points }],
        log: [...m.log, 'Golu played Red 9', 'Golu won the round'], last: { winners: [2], points } };
    }
    default: return begin;
  }
}

export default function FxPage() {
  const [m, setM] = useState<Moment>(begin);
  useEffect(() => {
    window.kaleshFx = (name) => setM((cur) => script(name, cur));
    return () => { delete window.kaleshFx; };
  }, []);
  // The only action this page answers: back after being away.
  const onAction = (a: PlayerAction) => {
    if (a.t === 'back') setM((cur) => ({ ...cur, view: { ...cur.view, away: cur.view.away.map((x, i) => (i === 0 ? false : x)) }, events: [{ e: 'away', seat: 0, away: false }] }));
  };
  return <TableScreen view={m.view} seats={SEATS} settings={DEFAULT_SETTINGS} log={m.log} events={m.events} lastRound={m.last} onAction={onAction} onLeave={() => {}} />;
}
