# Extra room styles (Paper Cut, Comic, Soft Clay); exec'd by gen_styles.py with its globals.
import math


def burst(cx, cy, R, r, n=12):
    pts = []
    for i in range(2 * n):
        a = math.pi * i / n - math.pi / 2
        rad = R if i % 2 == 0 else r
        pts.append(f"{cx + rad * math.cos(a):.0f},{cy + rad * math.sin(a):.0f}")
    return ' '.join(pts)


def paper_scene(t1, t2, t3, sh):
    def stack(cx, cy, radii):
        out = []
        for rad, col in zip(radii, (t1, t2, t3)):
            out.append(f'    <div style="position: absolute; left: {cx - rad}px; top: {cy - rad}px; width: {2 * rad}px; height: {2 * rad}px; border-radius: 50%; background: {col}; box-shadow: {sh}"></div>')
        return out
    return '\n'.join(stack(0, 900, (240, 175, 110)) + stack(1440, 0, (260, 190, 120)))


def comic_scene(ink, dots):
    a = f'    <div style="position: absolute; inset: 0; background-image: radial-gradient(circle, {dots} 1.4px, rgba(0,0,0,0) 1.9px); background-size: 12px 12px"></div>'
    b = (f'    <svg viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0">'
         f'<polygon points="{burst(1400, 860, 200, 128)}" fill="#FFD12E" stroke="{ink}" stroke-width="5" stroke-linejoin="round"></polygon>'
         f'<polygon points="{burst(92, 200, 58, 36, 10)}" fill="#FF4B4B" stroke="{ink}" stroke-width="4" stroke-linejoin="round"></polygon>'
         f'<path d="M60 600 L150 640 M50 640 L140 670 M70 680 L150 700" stroke="{ink}" stroke-width="4" stroke-linecap="round"></path></svg>')
    return a + '\n' + b


def clay_scene(sh, k):
    light = k == 'l'

    def ball(x, y, d, mid, lo):
        return f'    <div style="position: absolute; left: {x}px; top: {y}px; width: {d}px; height: {d}px; border-radius: 50%; background: radial-gradient(circle at 34% 30%, #FFFFFF 0%, {mid} 34%, {lo} 100%); box-shadow: {sh}"></div>'
    return '\n'.join([
        ball(56, 140, 100, '#9DBBFF' if light else '#6E8FD8', '#5C84DA' if light else '#3B5BA8'),
        ball(1330, 104, 130, '#FFE08A' if light else '#E8C25A', '#F0B21E' if light else '#B88A12'),
        ball(1286, 690, 260, '#FF9C9C' if light else '#D86A6A', '#E8474B' if light else '#A8302F'),
        ball(64, 590, 80, '#8EE3B4' if light else '#5DB989', '#26B66A' if light else '#1C7F4A'),
    ])


AV_PAPER = "(hue) => ({ avR: '50%', avBg: hue, avBw: 0, avBc: hue, avShadow: '0 6px 14px rgba(0,0,0,0.22), inset 0 -4px 0 rgba(0,0,0,0.12)', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })"


def AV_COMIC(ink):
    return "(hue) => ({ avR: '50%', avBg: hue, avBw: 3, avBc: 'INK', avShadow: 'none', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#111114', mouthC: '#111114' })".replace('INK', ink)


AV_CLAY = "(hue) => ({ avR: '50%', avBg: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.6), rgba(255,255,255,0) 46%), ${hue}`, avBw: 0, avBc: hue, avShadow: '0 8px 18px rgba(0,0,0,0.25), inset 0 -6px 10px rgba(0,0,0,0.18)', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })"

STYLES.update({
    'PaperDark': dict(TITLE='Kalesh style: Paper Cut, dark', THEME='dark', TRIM='paper', CARDS='colourful', **DARK_SEATS,
        ROOT_BG='#1F2128', SCENE=paper_scene('#272A33', '#2E323D', '#363B48', '0 -6px 18px rgba(0,0,0,0.35)'),
        TABLE_STYLE='border-radius: 48px; background: #2A2D36; box-shadow: 0 2px 0 rgba(255,255,255,0.03), 0 22px 48px rgba(0,0,0,0.45)',
        TABLE_INNER='    <div style="position: absolute; inset: 22px; border-radius: 30px; background: #23262E; box-shadow: inset 0 3px 10px rgba(0,0,0,0.45)"></div>',
        WORD='#F3EEE5', WORD_GLOW='none', BTN_R='999px', PILL_BW='0px', PILL_SHADOW='0 4px 12px rgba(0,0,0,0.35)',
        PILL_BG='#2E323D', PILL_FG='#F3EEE5', PILL_BORDER='transparent', LEAVE_BG='#F3EEE5', LEAVE_FG='#1F2128',
        PROMPT_BG='#F3EEE5', PROMPT_FG='#1F2128', NAME_BG='#2E323D', NAME_FG='#F3EEE5', BADGE_BG='#F3EEE5', BADGE_FG='#1F2128',
        RING='rgba(243,238,229,0.35)', DASH='2 10', GLOW='0 0 0 3px #F3EEE5, 0 14px 28px rgba(0,0,0,0.45)', AVATAR=AV_PAPER),
    'PaperLight': dict(TITLE='Kalesh style: Paper Cut, light', THEME='light', TRIM='paper', CARDS='colourful', **LIGHT_SEATS,
        ROOT_BG='#EFE9DF', SCENE=paper_scene('#E4DCCF', '#D8CEBE', '#CBBFAB', '0 -6px 18px rgba(80,60,30,0.14)'),
        TABLE_STYLE='border-radius: 48px; background: #F9F6F0; box-shadow: 0 2px 0 rgba(0,0,0,0.04), 0 18px 40px rgba(80,60,30,0.16)',
        TABLE_INNER='    <div style="position: absolute; inset: 22px; border-radius: 30px; background: #F1EBE1; box-shadow: inset 0 3px 8px rgba(80,60,30,0.14)"></div>',
        WORD='#2A2622', WORD_GLOW='none', BTN_R='999px', PILL_BW='0px', PILL_SHADOW='0 4px 12px rgba(80,60,30,0.16)',
        PILL_BG='#FBF8F3', PILL_FG='#2A2622', PILL_BORDER='transparent', LEAVE_BG='#2A2622', LEAVE_FG='#F9F6F0',
        PROMPT_BG='#2A2622', PROMPT_FG='#F9F6F0', NAME_BG='#FBF8F3', NAME_FG='#2A2622', BADGE_BG='#2A2622', BADGE_FG='#F9F6F0',
        RING='rgba(42,38,34,0.3)', DASH='2 10', GLOW='0 0 0 3px #2A2622, 0 14px 28px rgba(80,60,30,0.25)', AVATAR=AV_PAPER),
    'ComicDark': dict(TITLE='Kalesh style: Comic, dark', THEME='dark', TRIM='comic', CARDS='colourful', **DARK_SEATS,
        ROOT_BG='#15141A', SCENE=comic_scene('#F4F4F6', 'rgba(255,255,255,0.08)'),
        TABLE_STYLE='border-radius: 36px; border: 5px solid #F4F4F6; background: radial-gradient(circle, rgba(255,255,255,0.06) 1.3px, rgba(0,0,0,0) 1.7px) 0 0 / 10px 10px, #1E1D24',
        TABLE_INNER='',
        WORD='#FFD12E', WORD_GLOW='none', BTN_R='14px', PILL_BW='3px',
        PILL_BG='#15141A', PILL_FG='#F4F4F6', PILL_BORDER='#F4F4F6', LEAVE_BG='#F4F4F6', LEAVE_FG='#15141A',
        PROMPT_BG='#FFD12E', PROMPT_FG='#111114', PROMPT_BORDER='3px solid #F4F4F6', NAME_BG='#15141A', NAME_FG='#F4F4F6', NAME_BORDER='2.5px solid #F4F4F6',
        BADGE_BG='#F4F4F6', BADGE_FG='#15141A', RING='rgba(244,244,246,0.6)', DASH='none', GLOW='0 0 0 4px #FFD12E', AVATAR=AV_COMIC('#F4F4F6')),
    'ComicLight': dict(TITLE='Kalesh style: Comic, light', THEME='light', TRIM='comic', CARDS='colourful', **LIGHT_SEATS,
        ROOT_BG='#FFF8E7', SCENE=comic_scene('#111114', 'rgba(17,17,20,0.10)'),
        TABLE_STYLE='border-radius: 36px; border: 5px solid #111114; background: radial-gradient(circle, rgba(17,17,20,0.06) 1.3px, rgba(0,0,0,0) 1.7px) 0 0 / 10px 10px, #FFFFFF',
        TABLE_INNER='',
        WORD='#111114', WORD_GLOW='none', BTN_R='14px', PILL_BW='3px',
        PILL_BG='#FFFFFF', PILL_FG='#111114', PILL_BORDER='#111114', LEAVE_BG='#111114', LEAVE_FG='#FFF8E7',
        PROMPT_BG='#FFD12E', PROMPT_FG='#111114', PROMPT_BORDER='3px solid #111114', NAME_BG='#FFFFFF', NAME_FG='#111114', NAME_BORDER='2.5px solid #111114',
        BADGE_BG='#111114', BADGE_FG='#FFFFFF', RING='rgba(17,17,20,0.55)', DASH='none', GLOW='0 0 0 4px #111114', AVATAR=AV_COMIC('#111114')),
    'ClayDark': dict(TITLE='Kalesh style: Soft Clay, dark', THEME='dark', TRIM='clay', CARDS='colourful', **DARK_SEATS,
        ROOT_BG='#1E2230', SCENE=clay_scene('0 16px 30px rgba(0,0,0,0.4)', 'd'),
        TABLE_STYLE='border-radius: 64px; background: #262B3B; box-shadow: inset 0 6px 12px rgba(255,255,255,0.06), inset 0 -10px 18px rgba(0,0,0,0.35), 0 24px 48px rgba(0,0,0,0.45)',
        TABLE_INNER='    <div style="position: absolute; inset: 26px; border-radius: 44px; background: #222636; box-shadow: inset 0 8px 16px rgba(0,0,0,0.4), inset 0 -4px 8px rgba(255,255,255,0.04)"></div>',
        WORD='#E9ECF2', WORD_GLOW='none', BTN_R='18px', PILL_BW='0px', PILL_SHADOW='0 4px 10px rgba(0,0,0,0.35), inset 0 2px 3px rgba(255,255,255,0.06)',
        PILL_BG='#2A3042', PILL_FG='#E9ECF2', PILL_BORDER='transparent', LEAVE_BG='#E9ECF2', LEAVE_FG='#1E2230',
        PROMPT_BG='#E9ECF2', PROMPT_FG='#1E2230', NAME_BG='#2A3042', NAME_FG='#E9ECF2', BADGE_BG='#E9ECF2', BADGE_FG='#1E2230',
        RING='rgba(233,236,242,0.35)', DASH='2 10', GLOW='0 0 0 3px #E9ECF2, 0 16px 30px rgba(0,0,0,0.45)', AVATAR=AV_CLAY),
    'ClayLight': dict(TITLE='Kalesh style: Soft Clay, light', THEME='light', TRIM='clay', CARDS='colourful', **LIGHT_SEATS,
        ROOT_BG='#E9ECF2', SCENE=clay_scene('0 16px 30px rgba(30,40,70,0.22)', 'l'),
        TABLE_STYLE='border-radius: 64px; background: #E9ECF2; box-shadow: inset 0 6px 12px rgba(255,255,255,0.9), inset 0 -10px 18px rgba(30,40,70,0.12), 0 24px 48px rgba(30,40,70,0.18)',
        TABLE_INNER='    <div style="position: absolute; inset: 26px; border-radius: 44px; background: #E2E6EE; box-shadow: inset 0 8px 16px rgba(30,40,70,0.14), inset 0 -4px 8px rgba(255,255,255,0.8)"></div>',
        WORD='#2B3245', WORD_GLOW='none', BTN_R='18px', PILL_BW='0px', PILL_SHADOW='0 4px 10px rgba(30,40,70,0.15), inset 0 2px 3px rgba(255,255,255,0.9)',
        PILL_BG='#EEF1F6', PILL_FG='#2B3245', PILL_BORDER='transparent', LEAVE_BG='#2B3245', LEAVE_FG='#FFFFFF',
        PROMPT_BG='#2B3245', PROMPT_FG='#FFFFFF', NAME_BG='#EEF1F6', NAME_FG='#2B3245', BADGE_BG='#2B3245', BADGE_FG='#FFFFFF',
        RING='rgba(43,50,69,0.3)', DASH='2 10', GLOW='0 0 0 3px #2B3245, 0 16px 30px rgba(30,40,70,0.3)', AVATAR=AV_CLAY),
})
