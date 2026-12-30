// A seat's robot face in the style's avatar look.
import { memo } from 'react';
import type { Expression } from '../fx/faces.ts';
import type { AvatarLook } from './tokens.ts';

export type { Expression };
// Pupils (left x, right x, y) and mouth in the face's 40-unit box; grin, shock and smug are the mockup faces.
// Closed eyes are drawn as lids.
export const FACES: Record<Expression, { px1: number; px2: number; py: number; mouth: string; shut?: boolean }> = {
  calm: { px1: 13, px2: 27, py: 17, mouth: 'M14 27 Q20 30 26 27' },
  grin: { px1: 15, px2: 29, py: 17, mouth: 'M13 27 Q20 32 27 27' },
  shock: { px1: 13, px2: 27, py: 19, mouth: 'M17.5 27.5 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0' },
  smug: { px1: 11, px2: 25, py: 17, mouth: 'M14 28 Q22 30 27 25' },
  sleepy: { px1: 13, px2: 27, py: 17, mouth: 'M16 28 H24', shut: true },
  sulk: { px1: 13, px2: 27, py: 20, mouth: 'M14 30 Q20 25 26 30' },
};

export const Avatar = memo(function Avatar({ look, size, expression = 'calm' }: { look: AvatarLook; size: number; expression?: Expression }) {
  const f = FACES[expression];
  const k = Math.min(1, size / 56);
  const face = Math.round(size * 0.58);
  return (
    <div aria-hidden="true" style={{
      width: size, height: size, boxSizing: 'border-box', borderRadius: look.avR, background: look.avBg,
      border: `${look.avBw ? Math.max(1, Math.round(look.avBw * k)) : 0}px solid ${look.avBc}`, boxShadow: look.avShadow, clipPath: look.avClip,
      display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: Math.round(look.facePad * (size / 76)),
    }}>
      <svg viewBox="0 0 40 40" width={face} height={face}>
        {f.shut
          ? <path d="M8.5 18 Q13 21 17.5 18 M22.5 18 Q27 21 31.5 18" fill="none" stroke={look.mouthC} strokeWidth="2.4" strokeLinecap="round" />
          : <>
            <circle cx="13" cy="17" r="5" fill={look.eye} /><circle cx="27" cy="17" r="5" fill={look.eye} />
            <circle cx={f.px1} cy={f.py} r="2.4" fill={look.pupil} /><circle cx={f.px2} cy={f.py} r="2.4" fill={look.pupil} />
          </>}
        <path d={f.mouth} fill="none" stroke={look.mouthC} strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </div>
  );
});
