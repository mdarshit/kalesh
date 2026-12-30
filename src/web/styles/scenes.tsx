// The room's art behind the table: backdrop layers first, then the art pieces.
import { memo, useMemo } from 'react';
import type { StyleId } from '../../shared/protocol.ts';
import type { Mode } from '../table/layout.ts';
import { cssToStyle } from './css.ts';
import { clearOf, sceneArt } from './sceneArt.ts';
import type { ArtPiece } from './sceneArt.ts';
import type { Theme } from './tokens.ts';

export { sceneArt } from './sceneArt.ts';
export type { ArtPiece } from './sceneArt.ts';

export const Scene = memo(function Scene({ style, theme, mode, w, h, avoid }: {
  style: StyleId; theme: Theme; mode: Mode; w: number; h: number;
  /** Boxes the art must keep clear of (the lobby's seats and table); the game's own layout needs none. */
  avoid?: { x: number; y: number; w: number; h: number }[];
}) {
  const avoidKey = avoid ? JSON.stringify(avoid) : '';
  const pieces = useMemo(
    () => (avoid ? clearOf(sceneArt(style, theme, mode, w, h), avoid, { w, h }) : sceneArt(style, theme, mode, w, h)),
    [style, theme, mode, w, h, avoidKey],
  );
  return <ScenePieces pieces={pieces} w={w} h={h} />;
});

/** Draws placed art pieces: backdrop layers first, then the art. */
export const ScenePieces = memo(function ScenePieces({ pieces, w, h }: { pieces: ArtPiece[]; w: number; h: number }) {
  const ordered = useMemo(() => [...pieces.filter((p) => p.layer === 'backdrop'), ...pieces.filter((p) => p.layer === 'art')], [pieces]);
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, pointerEvents: 'none', overflow: 'hidden' }}>
      {ordered.map((p, i) => p.props.svg ? (
        <svg key={i} viewBox={p.props.vb} width={p.w} height={p.h} style={{ position: 'absolute', left: p.x, top: p.y, opacity: p.props.opacity, overflow: 'visible' }}
          dangerouslySetInnerHTML={{ __html: p.props.svg }} />
      ) : (
        <div key={i} style={{ position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, ...cssToStyle(p.props.css ?? '') }} />
      ))}
    </div>
  );
});
