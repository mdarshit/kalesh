# Indian contemporary room styles (Truck Art, Block Print, Kolam, Jaali, Warli); exec'd by gen_styles.py with its globals.
import math


def n(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


# ---------- Truck Art ----------
def flower(cx, cy, R, c1, c2, centre, stroke='none', sw=0):
    s = [f'<g transform="translate({n(cx)} {n(cy)})">']
    for k in range(8):
        s.append(f'<ellipse cx="0" cy="{n(-R * 0.55)}" rx="{n(R * 0.22)}" ry="{n(R * 0.42)}" fill="{c1 if k % 2 == 0 else c2}" stroke="{stroke}" stroke-width="{sw}" transform="rotate({k * 45})"></ellipse>')
    for k in range(8):
        s.append(f'<ellipse cx="0" cy="{n(-R * 0.9)}" rx="{n(R * 0.07)}" ry="{n(R * 0.11)}" fill="{c2 if k % 2 == 0 else c1}" transform="rotate({k * 45 + 22.5})"></ellipse>')
    s.append(f'<circle r="{n(R * 0.27)}" fill="{centre}" stroke="{stroke}" stroke-width="{sw}"></circle><circle r="{n(R * 0.12)}" fill="{c1}"></circle>')
    s.append('</g>')
    return ''.join(s)


def truck_scene(scallop, flowers, ink):
    stripes = 'repeating-linear-gradient(90deg, #E8383D 0 40px, #FFC21A 40px 80px, #17A65B 80px 120px, #2570E8 120px 160px)'
    svg = ''.join(flower(*f, stroke=ink, sw=2.5 if ink != 'none' else 0) for f in flowers)
    return '\n'.join([
        f'    <div style="position: absolute; left: 0; right: 0; top: 0; height: 10px; background: {stripes}"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; top: 10px; height: 9px; background: radial-gradient(circle at 50% 0, {scallop} 8px, rgba(0,0,0,0) 8.5px) 0 0 / 20px 9px repeat-x"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: {stripes}"></div>',
        f'    <svg viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0">{svg}</svg>',
    ])


def truck_inner(scallop, ring):
    return '\n'.join([
        f'    <div style="position: absolute; left: 44px; right: 44px; top: 0; height: 12px; background: radial-gradient(circle at 50% 0, {scallop} 9px, rgba(0,0,0,0) 9.5px) 0 0 / 22px 12px repeat-x"></div>',
        f'    <div style="position: absolute; left: 44px; right: 44px; bottom: 0; height: 12px; background: radial-gradient(circle at 50% 100%, {scallop} 9px, rgba(0,0,0,0) 9.5px) 0 0 / 22px 12px repeat-x"></div>',
        f'    <div style="position: absolute; inset: 24px; border-radius: 18px; border: 3px dashed {ring}"></div>',
    ])


AV_TRUCK = lambda ring, outer: ("(hue) => ({ avR: '50%', avBg: hue, avBw: 4, avBc: 'RING', avShadow: '0 0 0 3px OUTER', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#141216', mouthC: '#141216' })"
                                .replace('RING', ring).replace('OUTER', outer))

# ---------- Block Print ----------
PAISLEY = 'M50 96 C26 96 10 80 10 60 C10 40 26 28 40 22 C52 16 56 8 50 2 C64 4 76 14 80 28 C88 46 90 70 78 84 C70 93 60 96 50 96 Z'


def paisley(x, y, size, rot, c1, c2, fill):
    k = size / 100
    return (f'<g transform="translate({x} {y}) rotate({rot} {n(size / 2)} {n(size / 2)}) scale({n(k)})">'
            f'<path d="{PAISLEY}" fill="{fill}" stroke="{c1}" stroke-width="{n(3 / k)}"></path>'
            f'<path d="{PAISLEY}" fill="none" stroke="{c2}" stroke-width="{n(2 / k)}" stroke-dasharray="{n(0.1 / k)} {n(7 / k)}" stroke-linecap="round" transform="translate(9 11) scale(0.82)"></path>'
            f'<path d="{PAISLEY}" fill="none" stroke="{c1}" stroke-width="{n(2.4 / k)}" transform="translate(24 30) scale(0.52)"></path>'
            f'<circle cx="50" cy="70" r="5" fill="{c2}"></circle></g>')


def block_scene(line, dot, p1, p2, fill):
    svg = paisley(1200, 600, 300, -24, p1, p2, fill) + paisley(36, 560, 150, 28, p1, p2, fill) + paisley(1300, 120, 110, 200, p1, p2, fill)
    return '\n'.join([
        f'    <div style="position: absolute; left: 0; right: 0; top: 0; height: 5px; background: {line}"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; top: 8px; height: 6px; background: radial-gradient(circle, {dot} 2.2px, rgba(0,0,0,0) 2.7px) 0 0 / 12px 6px repeat-x"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; bottom: 8px; height: 6px; background: radial-gradient(circle, {dot} 2.2px, rgba(0,0,0,0) 2.7px) 0 0 / 12px 6px repeat-x"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: {line}"></div>',
        f'    <svg viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0">{svg}</svg>',
    ])


def block_inner(line, dot):
    return '\n'.join([
        f'    <div style="position: absolute; inset: 10px; border-radius: 14px; border: 2px solid {line}"></div>',
        f'    <div style="position: absolute; inset: 17px; border-radius: 10px; border: 4px dotted {dot}"></div>',
        f'    <div style="position: absolute; inset: 28px; border-radius: 6px; border: 1.5px solid {line}"></div>',
    ])


AV_RINGED = lambda ring, outer, w=3: ("(hue) => ({ avR: '50%', avBg: hue, avBw: W, avBc: 'RING', avShadow: '0 0 0 2px OUTER', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })"
                                      .replace('RING', ring).replace('OUTER', outer).replace('W', str(w)))


# ---------- Kolam / Rangoli ----------
def rosette(cx, cy, R, stroke, fills=None):
    s = [f'<g transform="translate({n(cx)} {n(cy)})">']
    r1 = R * 0.42
    inner = f'M0 {n(-R * 0.07)} C {n(R * 0.14)} {n(-R * 0.17)}, {n(R * 0.12)} {n(-r1 * 0.85)}, 0 {n(-r1)} C {n(-R * 0.12)} {n(-r1 * 0.85)}, {n(-R * 0.14)} {n(-R * 0.17)}, 0 {n(-R * 0.07)} Z'
    outer = f'M0 {n(-R * 0.5)} C {n(R * 0.08)} {n(-R * 0.58)}, {n(R * 0.06)} {n(-R * 0.76)}, 0 {n(-R * 0.84)} C {n(-R * 0.06)} {n(-R * 0.76)}, {n(-R * 0.08)} {n(-R * 0.58)}, 0 {n(-R * 0.5)} Z'
    sw = n(max(2, R * 0.014))
    for k in range(8):
        fill = fills[k % 2] if fills else 'none'
        s.append(f'<path d="{inner}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" transform="rotate({k * 45})"></path>')
    for k in range(16):
        fill = fills[2 + k % 4] if fills else 'none'
        s.append(f'<path d="{outer}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" transform="rotate({k * 22.5 + 11.25})"></path>')
    dot = fills[0] if fills else stroke
    for k in range(8):
        a = math.radians(22.5 + k * 45)
        s.append(f'<circle cx="{n(R * 0.3 * math.sin(a))}" cy="{n(-R * 0.3 * math.cos(a))}" r="{n(R * 0.025)}" fill="{dot}"></circle>')
    for k in range(32):
        a = math.radians(k * 360 / 32)
        s.append(f'<circle cx="{n(R * 0.93 * math.sin(a))}" cy="{n(-R * 0.93 * math.cos(a))}" r="{n(R * 0.02)}" fill="{fills[1] if fills else stroke}"></circle>')
    s.append(f'<circle r="{n(R * 0.47)}" fill="none" stroke="{stroke if not fills else fills[1]}" stroke-width="{sw}" stroke-dasharray="0.1 {n(R * 0.06)}" stroke-linecap="round"></circle>')
    s.append(f'<circle r="{n(R * 0.06)}" fill="{fills[4] if fills else stroke}"></circle></g>')
    return ''.join(s)


def kolam_scene(stroke, fills, opacity):
    svg = rosette(1390, 860, 280, stroke, fills) + rosette(64, 640, 120, stroke, fills) + rosette(1392, 186, 86, stroke, fills)
    return f'    <svg viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0; opacity: {opacity}">{svg}</svg>'


def kolam_inner(dot, line):
    return '\n'.join([
        f'    <div style="position: absolute; inset: 10px; border-radius: 200px; border: 3px dotted {dot}"></div>',
        f'    <div style="position: absolute; inset: 21px; border-radius: 189px; border: 1.5px solid {line}"></div>',
    ])


AV_KOLAM = lambda bg, ring: ("(hue) => ({ avR: '50%', avBg: hue, avBw: 0, avBc: hue, avShadow: '0 0 0 3px BG, 0 0 0 5px RING', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })"
                             .replace('BG', bg).replace('RING', ring))


# ---------- Jaali ----------
def jaali_window(uid, x, y, W, H, frame, lattice, glow_in, glow_out):
    A = W * 0.8
    path = (f'M{n(x)} {n(y + H)} V{n(y + A)} C{n(x)} {n(y + A * 0.45)} {n(x + W * 0.28)} {n(y + A * 0.18)} {n(x + W / 2)} {n(y)} '
            f'C{n(x + W * 0.72)} {n(y + A * 0.18)} {n(x + W)} {n(y + A * 0.45)} {n(x + W)} {n(y + A)} V{n(y + H)} Z')
    return (f'<defs><radialGradient id="g{uid}" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="{glow_in}"></stop><stop offset="1" stop-color="{glow_out}"></stop></radialGradient>'
            f'<pattern id="p{uid}" width="22" height="22" patternUnits="userSpaceOnUse" x="{n(x)}" y="{n(y)}">'
            f'<path d="M0 11 L11 0 L22 11 L11 22 Z" fill="none" stroke="{lattice}" stroke-width="2.2"></path>'
            f'<rect x="7" y="7" width="8" height="8" fill="none" stroke="{lattice}" stroke-width="1.6"></rect>'
            f'<rect x="7" y="7" width="8" height="8" fill="none" stroke="{lattice}" stroke-width="1.6" transform="rotate(45 11 11)"></rect></pattern>'
            f'<clipPath id="c{uid}"><path d="{path}"></path></clipPath></defs>'
            f'<path d="{path}" fill="url(#g{uid})"></path>'
            f'<rect x="{n(x)}" y="{n(y)}" width="{n(W)}" height="{n(H)}" fill="url(#p{uid})" clip-path="url(#c{uid})"></rect>'
            f'<path d="{path}" fill="none" stroke="{frame}" stroke-width="9" stroke-linejoin="round"></path>'
            f'<rect x="{n(x - 10)}" y="{n(y + H)}" width="{n(W + 20)}" height="10" rx="2" fill="{frame}"></rect>')


def jaali_scene(tag, frame, lattice, glow_in, glow_out):
    svg = jaali_window(tag + 'a', 30, 488, 118, 300, frame, lattice, glow_in, glow_out) + jaali_window(tag + 'b', 1292, 488, 118, 300, frame, lattice, glow_in, glow_out)
    return f'    <svg viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0">{svg}</svg>'


def jaali_inner(gold):
    return '\n'.join([
        f'    <div style="position: absolute; inset: 10px; border-radius: 50px; border: 1.5px solid {gold}"></div>',
        f'    <div style="position: absolute; inset: 16px; border-radius: 44px; border: 1px solid {gold}; opacity: 0.6"></div>',
    ])


AV_ARCH = lambda ring: ("(hue) => ({ avR: '38px 38px 12px 12px', avBg: hue, avBw: 3, avBc: 'RING', avShadow: '0 6px 14px rgba(0,0,0,0.25)', avClip: 'none', facePad: 6, eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })"
                        .replace('RING', ring))


# ---------- Warli ----------
def figure(tx, ty, rot, s, col, arm):
    # Feet at the origin, head up; arm = horizontal reach of each hand.
    return (f'<g transform="translate({n(tx)} {n(ty)}) rotate({n(rot)}) scale({n(s)})">'
            f'<circle cx="0" cy="-44" r="5.5" fill="{col}"></circle>'
            f'<polygon points="-8,-36 8,-36 0,-24" fill="{col}"></polygon><polygon points="0,-24 -8,-12 8,-12" fill="{col}"></polygon>'
            f'<path d="M-4 -12 L-9 0 M4 -12 L9 0 M-7 -35 L{n(-arm)} -30 M7 -35 L{n(arm)} -30" fill="none" stroke="{col}" stroke-width="2.6" stroke-linecap="round"></path></g>')


def dance_ring(cx, cy, R, count, s, col):
    half = R * math.sin(math.pi / count) / s
    out = [f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n(R - 6)}" fill="none" stroke="{col}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"></circle>']
    for k in range(count):
        a = k * 360 / count
        out.append(f'<g transform="translate({n(cx)} {n(cy)}) rotate({n(a)}) translate(0 {n(-R)})">' + figure(0, 0, 0, s, col, half) + '</g>')
    return ''.join(out)


def warli_sun(cx, cy, r, col):
    rays = ''.join(f'<polygon points="-5,{n(-r - 4)} 5,{n(-r - 4)} 0,{n(-r - 20)}" fill="{col}" transform="rotate({k * 30})"></polygon>' for k in range(12))
    return f'<g transform="translate({cx} {cy})"><circle r="{r}" fill="none" stroke="{col}" stroke-width="3"></circle><circle r="{n(r * 0.55)}" fill="{col}"></circle>{rays}</g>'


def warli_scene(col, opacity):
    row = ''.join(figure(70 + i * 46, 800, 0, 1.0, col, 23) for i in range(5))
    svg = dance_ring(1400, 880, 230, 18, 1.15, col) + dance_ring(1400, 880, 120, 10, 0.9, col) + warli_sun(96, 620, 34, col) + row
    return f'    <svg viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0; opacity: {opacity}">{svg}</svg>'


def warli_inner(col):
    tri = []
    for x in range(64, 950, 18):
        tri.append(f'<polygon points="{x},14 {x + 9},26 {x + 18},14" fill="{col}"></polygon>')
        tri.append(f'<polygon points="{x},400 {x + 9},388 {x + 18},400" fill="{col}"></polygon>')
    return '\n'.join([
        f'    <svg viewBox="0 0 1014 414" width="1014" height="414" style="position: absolute; left: 0; top: 0; opacity: 0.7">{"".join(tri)}</svg>',
        f'    <div style="position: absolute; inset: 38px 22px; border-radius: 22px; border: 2px dashed {col}; opacity: 0.55"></div>',
    ])


F_TRUCK = "font-family: 'Rozha One', Georgia, serif; font-weight: 400"
F_BLOCK = "font-family: Eczar, Georgia, serif; font-weight: 800"
F_KOLAM = "font-family: Poppins, system-ui, sans-serif; font-weight: 700"
F_JAALI = "font-family: Laila, Georgia, serif; font-weight: 700"
F_WARLI = "font-family: Kalam, system-ui, sans-serif; font-weight: 700"

INDIA_STYLES = {
    'TruckDark': dict(TITLE='Kalesh style: Truck Art, dark', THEME='dark', TRIM='truck', **DARK_SEATS,
        ROOT_BG='#141216', SCENE=truck_scene('#FFC21A', [(1380, 840, 190, '#FFC21A', '#FF4F9A', '#17A65B'), (84, 650, 70, '#2EDB7F', '#FFC21A', '#E8383D'), (1384, 196, 56, '#4C9DFF', '#FFC21A', '#E8383D')], 'none'),
        TABLE_STYLE='border-radius: 40px; background: #1E1A22; border: 6px solid #FFC21A; box-shadow: 0 20px 50px rgba(0,0,0,0.5)',
        TABLE_INNER=truck_inner('#FFC21A', '#FF4F9A'),
        WORD='#FFC21A', WORD_FONT=F_TRUCK, WORD_GLOW='3px 3px 0 #E8383D', BTN_R='999px', PILL_BW='2px',
        PILL_BG='#1E1A22', PILL_FG='#FFF3D6', PILL_BORDER='#FFC21A', LEAVE_BG='#FFC21A', LEAVE_FG='#141216',
        PROMPT_BG='#FFC21A', PROMPT_FG='#141216', NAME_BG='#141216', NAME_FG='#FFF3D6', NAME_BORDER='2px solid #FFC21A',
        BADGE_BG='#FFC21A', BADGE_FG='#141216', RING='rgba(255,194,26,0.7)', DASH='2 10', GLOW='0 0 0 3px #FFC21A', AVATAR=AV_TRUCK('#FFC21A', '#E8383D')),
    'TruckLight': dict(TITLE='Kalesh style: Truck Art, light', THEME='light', TRIM='truck', **LIGHT_SEATS,
        ROOT_BG='#FFF4DC', SCENE=truck_scene('#141216', [(1380, 840, 190, '#F5B800', '#E23D8B', '#17A65B'), (84, 650, 70, '#17A65B', '#F5B800', '#E8383D'), (1384, 196, 56, '#2570E8', '#F5B800', '#E8383D')], '#141216'),
        TABLE_STYLE='border-radius: 40px; background: #FFFDF6; border: 6px solid #F5B800; box-shadow: 0 0 0 2px #141216, 0 18px 40px rgba(120,80,0,0.15)',
        TABLE_INNER=truck_inner('#F5B800', '#E23D8B'),
        WORD='#141216', WORD_FONT=F_TRUCK, WORD_GLOW='3px 3px 0 #F5B800', BTN_R='999px', PILL_BW='2px',
        PILL_BG='#FFFFFF', PILL_FG='#141216', PILL_BORDER='#141216', LEAVE_BG='#141216', LEAVE_FG='#FFF4DC',
        PROMPT_BG='#F5B800', PROMPT_FG='#141216', PROMPT_BORDER='2px solid #141216', NAME_BG='#FFFFFF', NAME_FG='#141216', NAME_BORDER='2px solid #141216',
        BADGE_BG='#141216', BADGE_FG='#FFFFFF', RING='rgba(20,18,22,0.5)', DASH='2 10', GLOW='0 0 0 3px #141216', AVATAR=AV_TRUCK('#F5B800', '#141216')),
    'BlockDark': dict(TITLE='Kalesh style: Block Print, dark', THEME='dark', TRIM='block', **DARK_SEATS,
        ROOT_BG='radial-gradient(circle, rgba(244,236,221,0.08) 2px, rgba(0,0,0,0) 2.6px) 0 0 / 30px 30px, radial-gradient(circle, rgba(224,103,90,0.16) 1.5px, rgba(0,0,0,0) 2px) 15px 15px / 30px 30px, #141B30',
        SCENE=block_scene('#F4ECDD', '#E0675A', 'rgba(244,236,221,0.55)', '#E0675A', '#141B30'),
        TABLE_STYLE='border-radius: 22px; background: #1B2441; box-shadow: 0 20px 50px rgba(0,0,0,0.45)',
        TABLE_INNER=block_inner('rgba(244,236,221,0.75)', '#E0675A'),
        WORD='#F4ECDD', WORD_FONT=F_BLOCK, WORD_GLOW='none', BTN_R='10px', PILL_BW='1.5px',
        PILL_BG='#1B2441', PILL_FG='#F4ECDD', PILL_BORDER='rgba(244,236,221,0.6)', LEAVE_BG='#F4ECDD', LEAVE_FG='#141B30',
        PROMPT_BG='#F4ECDD', PROMPT_FG='#141B30', NAME_BG='#1B2441', NAME_FG='#F4ECDD', NAME_BORDER='1.5px solid {{s.hue}}',
        BADGE_BG='#E0675A', BADGE_FG='#FFFFFF', RING='rgba(244,236,221,0.5)', DASH='2 8', GLOW='0 0 0 3px #F4ECDD', AVATAR=AV_RINGED('#1B2441', '#F4ECDD')),
    'BlockLight': dict(TITLE='Kalesh style: Block Print, light', THEME='light', TRIM='block', **LIGHT_SEATS,
        ROOT_BG='radial-gradient(circle, rgba(31,52,110,0.13) 2px, rgba(0,0,0,0) 2.6px) 0 0 / 30px 30px, radial-gradient(circle, rgba(178,54,44,0.12) 1.5px, rgba(0,0,0,0) 2px) 15px 15px / 30px 30px, #F4ECDD',
        SCENE=block_scene('#1F3470', '#B2362C', '#1F3470', '#B2362C', '#F4ECDD'),
        TABLE_STYLE='border-radius: 22px; background: #FBF7EE; box-shadow: 0 14px 36px rgba(60,40,20,0.14)',
        TABLE_INNER=block_inner('#1F3470', '#B2362C'),
        WORD='#1F3470', WORD_FONT=F_BLOCK, WORD_GLOW='none', BTN_R='10px', PILL_BW='1.5px',
        PILL_BG='#FBF7EE', PILL_FG='#1F3470', PILL_BORDER='#1F3470', LEAVE_BG='#1F3470', LEAVE_FG='#F4ECDD',
        PROMPT_BG='#1F3470', PROMPT_FG='#F4ECDD', NAME_BG='#FBF7EE', NAME_FG='#1F3470', NAME_BORDER='1.5px solid {{s.hue}}',
        BADGE_BG='#B2362C', BADGE_FG='#FFFFFF', RING='rgba(31,52,110,0.45)', DASH='2 8', GLOW='0 0 0 3px #1F3470', AVATAR=AV_RINGED('#FBF7EE', '#1F3470')),
    'KolamDark': dict(TITLE='Kalesh style: Kolam, dark', THEME='dark', TRIM='kolam', **DARK_SEATS,
        ROOT_BG='radial-gradient(circle, rgba(255,255,255,0.07) 1.3px, rgba(0,0,0,0) 1.8px) 0 0 / 26px 26px, #18171B',
        SCENE=kolam_scene('#F4F4F6', None, 0.55),
        TABLE_STYLE='border-radius: 210px; background: #211F25; box-shadow: 0 20px 50px rgba(0,0,0,0.5)',
        TABLE_INNER=kolam_inner('rgba(255,255,255,0.7)', 'rgba(255,255,255,0.16)'),
        WORD='#F4F4F6', WORD_FONT=F_KOLAM, WORD_GLOW='none', BTN_R='999px', PILL_BW='1.5px',
        PILL_BG='#211F25', PILL_FG='#F4F4F6', PILL_BORDER='rgba(255,255,255,0.35)', LEAVE_BG='#F4F4F6', LEAVE_FG='#18171B',
        PROMPT_BG='#F4F4F6', PROMPT_FG='#18171B', NAME_BG='#211F25', NAME_FG='#F4F4F6', NAME_BORDER='2px dotted {{s.hue}}',
        BADGE_BG='#F4F4F6', BADGE_FG='#18171B', RING='rgba(255,255,255,0.6)', DASH='0.1 9', GLOW='0 0 0 3px #F4F4F6', AVATAR=AV_KOLAM('#18171B', 'rgba(255,255,255,0.6)')),
    'KolamLight': dict(TITLE='Kalesh style: Kolam, light', THEME='light', TRIM='kolam', **LIGHT_SEATS,
        ROOT_BG='radial-gradient(circle, rgba(20,20,30,0.07) 1.3px, rgba(0,0,0,0) 1.8px) 0 0 / 26px 26px, #FBF7F0',
        SCENE=kolam_scene('#FFFFFF', ['#E23D8B', '#F5B800', '#14A651', '#1F6FEB', '#E5312F', '#7C4DFF'], 0.9),
        TABLE_STYLE='border-radius: 210px; background: #FFFFFF; box-shadow: 0 18px 44px rgba(80,40,60,0.12)',
        TABLE_INNER=kolam_inner('#E23D8B', '#F5B800'),
        WORD='#1A1A22', WORD_FONT=F_KOLAM, WORD_GLOW='none', BTN_R='999px', PILL_BW='1.5px',
        PILL_BG='#FFFFFF', PILL_FG='#1A1A22', PILL_BORDER='rgba(0,0,0,0.2)', LEAVE_BG='#1A1A22', LEAVE_FG='#FFFFFF',
        PROMPT_BG='#1A1A22', PROMPT_FG='#FFFFFF', NAME_BG='#FFFFFF', NAME_FG='#1A1A22', NAME_BORDER='2px dotted {{s.hue}}',
        BADGE_BG='#1A1A22', BADGE_FG='#FFFFFF', RING='rgba(26,26,34,0.45)', DASH='0.1 9', GLOW='0 0 0 3px #1A1A22', AVATAR=AV_KOLAM('#FBF7F0', '#E23D8B')),
    'JaaliDark': dict(TITLE='Kalesh style: Jaali, dark', THEME='dark', TRIM='jaali', **DARK_SEATS,
        ROOT_BG='radial-gradient(ellipse 1200px 760px at 50% 45%, #171A24 0%, #0D0F15 75%)',
        SCENE=jaali_scene('jd', '#C9A24A', '#0D0F15', '#FFD58A', '#B0561A'),
        TABLE_STYLE='border-radius: 60px; background: #1A1C25; border: 3px solid #C9A24A; box-shadow: 0 20px 50px rgba(0,0,0,0.5)',
        TABLE_INNER=jaali_inner('#C9A24A'),
        WORD='#D4AF5A', WORD_FONT=F_JAALI, WORD_GLOW='none', BTN_R='12px', PILL_BW='1.5px',
        PILL_BG='#1A1C25', PILL_FG='#F2E6CF', PILL_BORDER='rgba(201,162,74,0.7)', LEAVE_BG='#C9A24A', LEAVE_FG='#0D0F15',
        PROMPT_BG='#F2E6CF', PROMPT_FG='#0D0F15', NAME_BG='#1A1C25', NAME_FG='#F2E6CF', NAME_BORDER='1.5px solid #C9A24A',
        BADGE_BG='#C9A24A', BADGE_FG='#0D0F15', RING='rgba(212,175,90,0.6)', DASH='2 10', GLOW='0 0 0 3px #D4AF5A, 0 0 24px rgba(212,175,90,0.35)', AVATAR=AV_ARCH('#C9A24A')),
    'JaaliLight': dict(TITLE='Kalesh style: Jaali, light', THEME='light', TRIM='jaali', **LIGHT_SEATS,
        ROOT_BG='linear-gradient(115deg, rgba(0,0,0,0) 38%, rgba(150,125,95,0.07) 39%, rgba(0,0,0,0) 43%), linear-gradient(160deg, rgba(0,0,0,0) 60%, rgba(150,125,95,0.06) 61%, rgba(0,0,0,0) 63%), #F5F0E6',
        SCENE=jaali_scene('jl', '#B4553A', '#B4553A', '#FFF8EA', '#E9D7BA'),
        TABLE_STYLE='border-radius: 60px; background: #FFFFFF; border: 3px solid #B4553A; box-shadow: 0 18px 40px rgba(80,50,30,0.14)',
        TABLE_INNER=jaali_inner('#C9A24A'),
        WORD='#8C3A26', WORD_FONT=F_JAALI, WORD_GLOW='none', BTN_R='12px', PILL_BW='1.5px',
        PILL_BG='#FFFFFF', PILL_FG='#5A2A1C', PILL_BORDER='#B4553A', LEAVE_BG='#B4553A', LEAVE_FG='#FFFFFF',
        PROMPT_BG='#5A2A1C', PROMPT_FG='#F5F0E6', NAME_BG='#FFFFFF', NAME_FG='#5A2A1C', NAME_BORDER='1.5px solid #C9A24A',
        BADGE_BG='#B4553A', BADGE_FG='#FFFFFF', RING='rgba(180,85,58,0.5)', DASH='2 10', GLOW='0 0 0 3px #C9A24A', AVATAR=AV_ARCH('#C9A24A')),
    'WarliDark': dict(TITLE='Kalesh style: Warli, dark', THEME='dark', TRIM='warli', **DARK_SEATS,
        ROOT_BG='radial-gradient(ellipse 1100px 700px at 50% 45%, #3A2216 0%, #24140D 75%)',
        SCENE=warli_scene('#F5EADB', 0.5),
        TABLE_STYLE='border-radius: 44px; background: #3A2217; border: 3px solid #F5EADB; box-shadow: 0 20px 50px rgba(0,0,0,0.45)',
        TABLE_INNER=warli_inner('#F5EADB'),
        WORD='#F5EADB', WORD_FONT=F_WARLI, WORD_GLOW='none', BTN_R='999px', PILL_BW='2px',
        PILL_BG='#2B1810', PILL_FG='#F5EADB', PILL_BORDER='rgba(245,234,219,0.7)', LEAVE_BG='#F5EADB', LEAVE_FG='#2B1810',
        PROMPT_BG='#F5EADB', PROMPT_FG='#2B1810', NAME_BG='#2B1810', NAME_FG='#F5EADB', NAME_BORDER='2px dashed rgba(245,234,219,0.7)',
        BADGE_BG='#F5EADB', BADGE_FG='#2B1810', RING='rgba(245,234,219,0.6)', DASH='6 8', GLOW='0 0 0 3px #F5EADB', AVATAR=AV_RINGED('#F5EADB', '#2B1810')),
    'WarliLight': dict(TITLE='Kalesh style: Warli, light', THEME='light', TRIM='warli', **LIGHT_SEATS,
        ROOT_BG='#F3E6D3',
        SCENE=warli_scene('#9C4A2E', 0.5),
        TABLE_STYLE='border-radius: 44px; background: #FBF3E6; border: 3px solid #9C4A2E; box-shadow: 0 16px 40px rgba(90,40,20,0.14)',
        TABLE_INNER=warli_inner('#9C4A2E'),
        WORD='#7A3520', WORD_FONT=F_WARLI, WORD_GLOW='none', BTN_R='999px', PILL_BW='2px',
        PILL_BG='#FBF3E6', PILL_FG='#5A2716', PILL_BORDER='#9C4A2E', LEAVE_BG='#9C4A2E', LEAVE_FG='#FBF3E6',
        PROMPT_BG='#5A2716', PROMPT_FG='#FBF3E6', NAME_BG='#FBF3E6', NAME_FG='#5A2716', NAME_BORDER='2px dashed #9C4A2E',
        BADGE_BG='#9C4A2E', BADGE_FG='#FFFFFF', RING='rgba(156,74,46,0.55)', DASH='6 8', GLOW='0 0 0 3px #5A2716', AVATAR=AV_RINGED('#FBF3E6', '#9C4A2E')),
}
STYLES.update(INDIA_STYLES)
