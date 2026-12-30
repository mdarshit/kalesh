# Writes src/web/styles/scenes.data.ts: the room art of every style, built with the design's own drawing functions
# (design/tools/gen_styles.py, styles_extra.py, styles_india.py, gen_phone.py). Pieces are either "backdrop" (tonal
# layers and edge bands that sit behind everything, as in the mockups) or "art" (objects, kept off every UI box).
# Desktop placements follow the mockups; a few moved or shrank to clear the extra seats of 6 to 9 player tables.
# Run: python3 tools/gen-scenes.py
import json, math, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / 'design' / 'tools'
src = (D / 'gen_styles.py').read_text()
src = src[:src.index('for name, v in STYLES.items():')]
src = re.sub(r"exec\(open\('[^']*/(styles_\w+\.py)'\)\.read\(\)\)", lambda m: f"exec(open({str(D / m.group(1))!r}).read())", src)
g = {}
exec(src, g)
STYLES, flower, rosette, paisley, jaali_window = g['STYLES'], g['flower'], g['rosette'], g['paisley'], g['jaali_window']
dance_ring, warli_sun, figure, burst, n = g['dance_ring'], g['warli_sun'], g['figure'], g['burst'], g['n']
DARK_PAL, LIGHT_PAL = g['DARK_PAL'], g['LIGHT_PAL']
STRIPES = 'repeating-linear-gradient(90deg, #E8383D 0 40px, #FFC21A 40px 80px, #17A65B 80px 120px, #2570E8 120px 160px)'


def svg_piece(node, box, markup, opacity=1, ax='l', ay='t'):
    x, y, w, h = box
    return dict(node=node, layer='art', x=x, y=y, w=w, h=h, ax=ax, ay=ay, vb=f'{n(x)} {n(y)} {n(w)} {n(h)}', svg=markup, opacity=opacity)


def css_piece(node, box, css, layer='art', ax='l', ay='t'):
    x, y, w, h = box
    return dict(node=node, layer=layer, x=x, y=y, w=w, h=h, ax=ax, ay=ay, css=css)


def flower_piece(cx, cy, R, c1, c2, centre, ink, sw, **kw):
    return svg_piece('flower', (cx - R, cy - R, 2 * R, 2 * R), flower(cx, cy, R, c1, c2, centre, stroke=ink, sw=sw), **kw)


def rosette_piece(cx, cy, R, stroke, fills, opacity, **kw):
    return svg_piece('rosette', (cx - R, cy - R, 2 * R, 2 * R), rosette(cx, cy, R, stroke, fills), opacity, **kw)


def paisley_piece(x, y, size, rot, c1, c2, fill):
    # Box: the paisley's drawing rectangle (10..90 x 2..96 of 100) turned about the piece centre.
    k, c = size / 100, size / 2
    pts = []
    for px, py in ((10, 2), (90, 2), (90, 96), (10, 96)):
        dx, dy = px * k - c, py * k - c
        a = math.radians(rot)
        pts.append((x + c + dx * math.cos(a) - dy * math.sin(a), y + c + dx * math.sin(a) + dy * math.cos(a)))
    x0, y0 = math.floor(min(p[0] for p in pts)) - 2, math.floor(min(p[1] for p in pts)) - 2
    x1, y1 = math.ceil(max(p[0] for p in pts)) + 2, math.ceil(max(p[1] for p in pts)) + 2
    return svg_piece('paisley', (x0, y0, x1 - x0, y1 - y0), paisley(x, y, size, rot, c1, c2, fill))


def ring_piece(cx, cy, R, count, s, col, opacity):
    e = R + 52 * s
    return svg_piece('dance_ring', (cx - e, cy - e, 2 * e, 2 * e), dance_ring(cx, cy, R, count, s, col), opacity)


def sun_piece(cx, cy, r, col, opacity, **kw):
    e = r + 21
    return svg_piece('sun', (cx - e, cy - e, 2 * e, 2 * e), warli_sun(cx, cy, r, col), opacity, **kw)


def figures_piece(xs, foot, s, col, arm, opacity, **kw):
    x0, x1 = min(xs) - arm * s - 2, max(xs) + arm * s + 2
    return svg_piece('figures', (x0, foot - 50 * s - 1, x1 - x0, 52 * s + 2), ''.join(figure(x, foot, 0, s, col, arm) for x in xs), opacity, **kw)


def circle_css(x, y, d, bg, extra=''):
    return css_piece('circle', (x, y, d, d), f'border-radius: 50%; background: {bg}{extra}')


# ------------------------------------------------------------------ desktop (1440 x 900)
def desktop(key):
    v, dark = STYLES[key], STYLES[key]['THEME'] == 'dark'
    out = []
    if key == 'NeonDark':
        out.append(css_piece('glow', (160, 150, 1120, 520), 'background: radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.05), rgba(255,255,255,0) 65%)', 'backdrop'))
    if key.startswith('Bauhaus'):
        c, ink = (DARK_PAL, '#F2EFE8') if dark else (LIGHT_PAL, '#111113')
        out += [circle_css(1220, 680, 440, c['yellow']), circle_css(1340, 84, 100, c['blue']), circle_css(40, 84, 96, c['green']),
                svg_piece('triangle', (40, 560, 120, 110), f'<polygon points="100,560 160,670 40,670" fill="{c["red"]}"></polygon>'),
                css_piece('bar', (40, 700, 200, 6), f'background: {ink}'), css_piece('bar', (1330, 480, 6, 170), f'background: {ink}')]
    if key.startswith('Paper'):
        t1, t2, t3, sh = ('#272A33', '#2E323D', '#363B48', '0 -6px 18px rgba(0,0,0,0.35)') if dark else ('#E4DCCF', '#D8CEBE', '#CBBFAB', '0 -6px 18px rgba(80,60,30,0.14)')
        for cx, cy, radii in ((0, 900, (240, 175, 110)), (1440, 0, (260, 190, 120))):
            for r, col in zip(radii, (t1, t2, t3)):
                out.append(css_piece('paper_stack', (cx - r, cy - r, 2 * r, 2 * r), f'border-radius: 50%; background: {col}; box-shadow: {sh}', 'backdrop'))
    if key.startswith('Comic'):
        ink, dots = ('#F4F4F6', 'rgba(255,255,255,0.08)') if dark else ('#111114', 'rgba(17,17,20,0.10)')
        out.append(css_piece('halftone', (0, 0, 1440, 900), f'background-image: radial-gradient(circle, {dots} 1.4px, rgba(0,0,0,0) 1.9px); background-size: 12px 12px', 'backdrop'))
        out.append(svg_piece('burst', (1200, 660, 400, 400), f'<polygon points="{burst(1400, 860, 200, 128)}" fill="#FFD12E" stroke="{ink}" stroke-width="5" stroke-linejoin="round"></polygon>'))
        out.append(svg_piece('burst', (38, 74, 100, 100), f'<polygon points="{burst(88, 124, 48, 30, 10)}" fill="#FF4B4B" stroke="{ink}" stroke-width="4" stroke-linejoin="round"></polygon>'))
        out.append(svg_piece('lines', (46, 596, 108, 108), f'<path d="M60 600 L150 640 M50 640 L140 670 M70 680 L150 700" stroke="{ink}" stroke-width="4" stroke-linecap="round"></path>'))
    if key.startswith('Clay'):
        light = not dark
        sh = '0 16px 30px rgba(0,0,0,0.4)' if dark else '0 16px 30px rgba(30,40,70,0.22)'
        def ball(x, y, d, mid, lo):
            return css_piece('clay_ball', (x, y, d, d), f'border-radius: 50%; background: radial-gradient(circle at 34% 30%, #FFFFFF 0%, {mid} 34%, {lo} 100%); box-shadow: {sh}')
        out += [ball(40, 84, 92, '#9DBBFF' if light else '#6E8FD8', '#5C84DA' if light else '#3B5BA8'),
                ball(1336, 70, 110, '#FFE08A' if light else '#E8C25A', '#F0B21E' if light else '#B88A12'),
                ball(1286, 690, 260, '#FF9C9C' if light else '#D86A6A', '#E8474B' if light else '#A8302F'),
                ball(64, 590, 80, '#8EE3B4' if light else '#5DB989', '#26B66A' if light else '#1C7F4A')]
    if key.startswith('Truck'):
        scallop = '#FFC21A' if dark else '#141216'
        ink, sw = ('none', 0) if dark else ('#141216', 2.5)
        out += [css_piece('stripes', (0, 0, 1440, 10), f'background: {STRIPES}', 'backdrop'),
                css_piece('scallop', (0, 10, 1440, 9), f'background: radial-gradient(circle at 50% 0, {scallop} 8px, rgba(0,0,0,0) 8.5px) 0 0 / 20px 9px repeat-x', 'backdrop'),
                css_piece('stripes', (0, 890, 1440, 10), f'background: {STRIPES}', 'backdrop')]
        fl = [(1380, 840, 190, '#FFC21A', '#FF4F9A', '#17A65B'), (84, 650, 70, '#2EDB7F', '#FFC21A', '#E8383D'), (1384, 120, 50, '#4C9DFF', '#FFC21A', '#E8383D')] if dark else \
             [(1380, 840, 190, '#F5B800', '#E23D8B', '#17A65B'), (84, 650, 70, '#17A65B', '#F5B800', '#E8383D'), (1384, 120, 50, '#2570E8', '#F5B800', '#E8383D')]
        out += [flower_piece(*f, ink, sw) for f in fl]
    if key.startswith('Block'):
        line, dot, p1, p2, fill = ('#F4ECDD', '#E0675A', 'rgba(244,236,221,0.55)', '#E0675A', '#141B30') if dark else ('#1F3470', '#B2362C', '#1F3470', '#B2362C', '#F4ECDD')
        dots = f'background: radial-gradient(circle, {dot} 2.2px, rgba(0,0,0,0) 2.7px) 0 0 / 12px 6px repeat-x'
        out += [css_piece('band', (0, 0, 1440, 5), f'background: {line}', 'backdrop'), css_piece('band', (0, 8, 1440, 6), dots, 'backdrop'),
                css_piece('band', (0, 886, 1440, 6), dots, 'backdrop'), css_piece('band', (0, 895, 1440, 5), f'background: {line}', 'backdrop'),
                paisley_piece(1250, 650, 300, -24, p1, p2, fill), paisley_piece(36, 560, 150, 28, p1, p2, fill), paisley_piece(1325, 79, 90, 200, p1, p2, fill)]
    if key.startswith('Kolam'):
        stroke, fills, op = ('#F4F4F6', None, 0.55) if dark else ('#FFFFFF', ['#E23D8B', '#F5B800', '#14A651', '#1F6FEB', '#E5312F', '#7C4DFF'], 0.9)
        out += [rosette_piece(1410, 880, 220, stroke, fills, op), rosette_piece(64, 640, 120, stroke, fills, op), rosette_piece(1384, 124, 56, stroke, fills, op)]
    if key.startswith('Jaali'):
        args = ('jd', '#C9A24A', '#0D0F15', '#FFD58A', '#B0561A') if dark else ('jl', '#B4553A', '#B4553A', '#FFF8EA', '#E9D7BA')
        tag, rest = args[0], args[1:]
        for i, x in enumerate((30, 1292)):
            out.append(svg_piece('jaali_window', (x - 14, 482, 146, 320), jaali_window(f'{tag}{i}', x, 488, 118, 300, *rest)))
    if key.startswith('Warli'):
        col = '#F5EADB' if dark else '#9C4A2E'
        out += [ring_piece(1420, 890, 180, 18, 0.95, col, 0.5), ring_piece(1420, 890, 95, 10, 0.75, col, 0.5), sun_piece(96, 620, 34, col, 0.5),
                figures_piece([70 + i * 46 for i in range(4)], 800, 1.0, col, 23, 0.5)]
    return out


# ------------------------------------------------------------------ phones (gen_phone.py scene_for), reference 390x844 / 844x390
def bands(scallop, ax='full'):
    return [css_piece('stripes', (0, 0, 0, 6), f'background: {STRIPES}', 'backdrop', ax=ax),
            css_piece('stripes', (0, -6, 0, 6), f'background: {STRIPES}', 'backdrop', ax=ax, ay='b'),
            css_piece('scallop', (0, -13, 0, 7), f'background: radial-gradient(circle at 50% 100%, {scallop} 6px, rgba(0,0,0,0) 6.5px) 0 0 / 16px 7px repeat-x', 'backdrop', ax=ax, ay='b')]


def phone(key, portrait):
    v, dark = STYLES[key], STYLES[key]['THEME'] == 'dark'
    out = []
    # Two spots beside the prompt row (upright) or beside the hand (sideways).
    if portrait:
        spots = [dict(cx=38, cy=588, ax='l', ay='b'), dict(cx=352, cy=588, ax='l', ay='b')]
        refH = 844
    else:
        spots = [dict(cx=92, cy=330, ax='l', ay='t'), dict(cx=752, cy=330, ax='r', ay='t')]
        refH = 390
    if key.startswith('Truck'):
        ink = 'none' if dark else '#141216'
        sw = 0 if ink == 'none' else 2
        out += bands(v['LEAVE_BG'])
        R = 24 if portrait else 26
        cols = [('#FFC21A', '#FF4F9A', '#17A65B'), ('#4C9DFF', '#FFC21A', '#E8383D')]
        for s, c in zip(spots, cols):
            cx, cy = s['cx'], s['cy']
            p = flower_piece(cx, cy, R, *c, ink, sw, ax=s['ax'], ay=s['ay'])
            out.append(p)
    if key.startswith('Kolam'):
        R = 30 if portrait else 34
        if dark: stroke, fills, op = '#F4F4F6', None, 0.55
        else: stroke, fills, op = '#FFFFFF', ['#E23D8B', '#F5B800', '#14A651', '#1F6FEB', '#E5312F', '#7C4DFF'], 0.9
        for s in spots:
            out.append(rosette_piece(s['cx'], s['cy'], R, stroke, fills, op, ax=s['ax'], ay=s['ay']))
    if key.startswith('Warli'):
        col = '#F5EADB' if dark else '#9C4A2E'
        if portrait:
            for s in spots:
                out.append(sun_piece(s['cx'], s['cy'], 12, col, 0.6, ax=s['ax'], ay=s['ay']))
        else:
            out.append(figures_piece([56 + i * 26 for i in range(4)], 378, 0.62, col, 13, 0.6))
            out.append(sun_piece(752, 330, 16, col, 0.6, ax='r'))
    # Pieces anchored to the bottom: keep the drawing in reference coordinates; record the offset from the bottom.
    for p in out:
        if p['ay'] == 'b' and p['layer'] == 'art':
            p['y'] = p['y'] - refH
    return out


IDS = {'Neon': 'neon', 'Flat': 'flat', 'Bauhaus': 'bauhaus', 'Paper': 'paper', 'Comic': 'comic', 'Clay': 'clay',
       'Truck': 'truck', 'Block': 'block', 'Kolam': 'kolam', 'Jaali': 'jaali', 'Warli': 'warli'}
data = {}
for base, sid in IDS.items():
    data[sid] = {}
    for theme in ('dark', 'light'):
        key = base + theme.capitalize()
        data[sid][theme] = {'desktop': desktop(key), 'portrait': phone(key, True), 'landscape': phone(key, False)}

out = ['// Generated by tools/gen-scenes.py from design/tools. Do not edit by hand.',
       "import type { StyleId } from '../../shared/protocol.ts';",
       "import type { Theme } from './tokens.ts';",
       '',
       "export type ArtNode = 'flower' | 'rosette' | 'paisley' | 'jaali_window' | 'dance_ring' | 'sun' | 'figures' | 'burst' | 'lines' | 'circle' | 'triangle' | 'bar' | 'paper_stack' | 'clay_ball' | 'stripes' | 'scallop' | 'band' | 'halftone' | 'glow';",
       '/** A piece in reference stage coordinates (1440x900, 390x844 or 844x390). ax: l = fixed, r = moves with the right edge, full = stage width.',
       ' *  ay: t = fixed, b = y is measured up from the bottom edge (negative). svg markup uses the reference coordinates of vb. */',
       "export interface ScenePiece { node: ArtNode; layer: 'art' | 'backdrop'; x: number; y: number; w: number; h: number; ax: 'l' | 'r' | 'full'; ay: 't' | 'b'; vb?: string; svg?: string; css?: string; opacity?: number }",
       "export const SCENES: Record<StyleId, Record<Theme, Record<'desktop' | 'portrait' | 'landscape', ScenePiece[]>>> = " + json.dumps(data, separators=(',', ':')) + ';']
(ROOT / 'src' / 'web' / 'styles' / 'scenes.data.ts').write_text('\n'.join(out) + '\n')
print('wrote scenes.data.ts', sum(len(m) for s in data.values() for t in s.values() for m in t.values()), 'pieces')
