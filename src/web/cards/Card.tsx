// One card, drawn from cardGeometry() with the same boxes and drawings as the design canvas.
import { memo, useMemo } from 'react';
import { IconArt, MotifArt } from './art.tsx';
import { cardGeometry } from './geometry.ts';
import type { CardProps } from './geometry.ts';

const abs = 'absolute' as const;

export const Card = memo(function Card(p: CardProps) {
  const g = useMemo(() => cardGeometry(p), [p.style, p.theme, p.faces, p.colour, p.face, p.width, p.side]);
  return (
    <div aria-hidden="true" data-card="" style={{ position: 'relative', width: g.w, height: g.h, boxSizing: 'border-box', borderRadius: g.r, background: g.edge, padding: g.bw, boxShadow: g.shadow, fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: g.ri, background: g.bgc, boxShadow: g.faceShadow, overflow: 'hidden' }}>
        {g.showPaper && <div style={{ position: abs, inset: g.pi, borderRadius: g.pir, background: g.bgc, boxShadow: g.pshadow }} />}
        {g.dots.map((d) => (
          <div key={d.rot} style={{
            position: abs, left: d.x, top: d.y, width: d.w, height: d.h, transform: `rotate(${d.rot}deg)`,
            backgroundImage: `radial-gradient(circle, ${d.col} 30%, transparent 34%)`, backgroundSize: `${d.ds}px ${d.ds}px`, opacity: 0.55,
            WebkitMaskImage: 'linear-gradient(225deg, #000 25%, transparent 75%)', maskImage: 'linear-gradient(225deg, #000 25%, transparent 75%)',
          }} />
        ))}
        {g.geos.map((c) => (
          <div key={c.rot} style={{ position: abs, left: c.x, top: c.y, width: c.s, height: c.s, transform: `rotate(${c.rot}deg)`, background: c.fill, borderBottomLeftRadius: '100%' }} />
        ))}
        {g.frames.map((f, i) => <div key={i} style={{ position: abs, inset: f.i, border: f.b, borderRadius: f.r }} />)}
        {g.motifs.map((m) => (
          <div key={m.rot} style={{ position: abs, left: m.x, top: m.y, width: m.s, height: m.s, transform: `rotate(${m.rot}deg)` }}><MotifArt m={m} /></div>
        ))}
        {g.glyphs.map((gl, i) => (
          <div key={i} style={{ position: abs, left: gl.x, top: gl.y, width: gl.bw, height: gl.bh, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${gl.rot}deg)` }}>
            {gl.kind === 'text' ? (
              <span style={{
                fontFamily: gl.ff, fontWeight: gl.fw, fontSize: gl.fs, lineHeight: 1, whiteSpace: 'nowrap', color: gl.ink, textShadow: gl.tsh,
                WebkitTextStroke: gl.stroke, paintOrder: 'stroke fill', transform: `translate(${gl.tx}px, ${gl.ty}px)`,
              }}>{gl.text}</span>
            ) : gl.kind === 'bar' ? (
              <div style={{ width: '100%', height: '100%', borderRadius: gl.br, background: gl.ink, boxShadow: gl.bsh }} />
            ) : <IconArt g={gl} />}
          </div>
        ))}
        {g.showPanel && <div style={{ position: abs, inset: g.bi, borderRadius: g.bir, border: `1px solid ${g.bline}` }} />}
      </div>
    </div>
  );
});
