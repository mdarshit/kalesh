# Writes the phone mockups: the room in portrait (390x844) and landscape (844x390), and the Create Room screen with
# its Players, Rules and Style tabs. Colours, tables and avatars come from the room styles in gen_styles.py.
import json, math, pathlib, re

HERE = pathlib.Path('scratch/kalesh')
OUT = pathlib.Path('scratch/kalesh-canvas/project')
src = (HERE / 'gen_styles.py').read_text()
exec(src[:src.index('for name, v in STYLES.items():')])   # STYLES, flower(), rosette(), figure(), dance_ring(), warli_sun() ...

FONTS = ('https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Inter:wght@500;600;700&family=Space+Grotesk:wght@600;700'
         '&family=Rozha+One&family=Eczar:wght@700;800&family=Poppins:wght@600;700&family=Laila:wght@600;700&family=Kalam:wght@700&display=swap')
ORDER = [('Neon', 'Neon Line', 'neon'), ('Flat', 'Flat Mono', 'flat'), ('Bauhaus', 'Bauhaus', 'geo'), ('Paper', 'Paper Cut', 'paper'),
         ('Comic', 'Comic', 'comic'), ('Clay', 'Soft Clay', 'clay'), ('Truck', 'Truck Art', 'truck'), ('Block', 'Block Print', 'block'),
         ('Kolam', 'Kolam', 'kolam'), ('Jaali', 'Jaali', 'jaali'), ('Warli', 'Warli', 'warli')]


def phone_table(css):
    # Desktop tables use radii up to 210px; on a phone table that would make a circle.
    return re.sub(r'border-radius: (\d+)px', lambda m: f'border-radius: {round(int(m.group(1)) * 0.55) if int(m.group(1)) >= 150 else m.group(1)}px', css)


def warli_inner_sized(col, W, H):
    tri = []
    for x in range(40, W - 58, 18):
        tri.append(f'<polygon points="{x},12 {x + 9},23 {x + 18},12" fill="{col}"></polygon>')
        tri.append(f'<polygon points="{x},{H - 12} {x + 9},{H - 23} {x + 18},{H - 12}" fill="{col}"></polygon>')
    return '\n'.join([
        f'    <svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="position: absolute; left: 0; top: 0; opacity: 0.7">{"".join(tri)}</svg>',
        f'    <div style="position: absolute; inset: 32px 16px; border-radius: 18px; border: 2px dashed {col}; opacity: 0.55"></div>',
    ])


def svg_layer(W, H, inner, opacity=1):
    return f'    <svg viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="position: absolute; left: 0; top: 0; opacity: {opacity}">{inner}</svg>'


STRIPES = 'repeating-linear-gradient(90deg, #E8383D 0 40px, #FFC21A 40px 80px, #17A65B 80px 120px, #2570E8 120px 160px)'


def truck_bands(scallop):
    return '\n'.join([
        f'    <div style="position: absolute; left: 0; right: 0; top: 0; height: 6px; background: {STRIPES}"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 6px; background: {STRIPES}"></div>',
        f'    <div style="position: absolute; left: 0; right: 0; bottom: 6px; height: 7px; background: radial-gradient(circle at 50% 100%, {scallop} 6px, rgba(0,0,0,0) 6.5px) 0 0 / 16px 7px repeat-x"></div>',
    ])


# Phone background art: only in free space, never under buttons, seats or cards.
def scene_for(key, W, H):
    v = STYLES[key]
    if key.startswith('Truck'):
        ink = 'none' if v['THEME'] == 'dark' else '#141216'
        sw = 0 if ink == 'none' else 2
        if W < H:
            fl = flower(38, 588, 24, '#FFC21A', '#FF4F9A', '#17A65B', stroke=ink, sw=sw) + flower(352, 588, 24, '#4C9DFF', '#FFC21A', '#E8383D', stroke=ink, sw=sw)
        else:
            fl = flower(92, 330, 26, '#FFC21A', '#FF4F9A', '#17A65B', stroke=ink, sw=sw) + flower(752, 330, 26, '#4C9DFF', '#FFC21A', '#E8383D', stroke=ink, sw=sw)
        return truck_bands(v['LEAVE_BG']) + '\n' + svg_layer(W, H, fl)
    if key == 'KolamLight':
        fills = ['#E23D8B', '#F5B800', '#14A651', '#1F6FEB', '#E5312F', '#7C4DFF']
        r = rosette(38, 588, 30, '#FFFFFF', fills) + rosette(352, 588, 30, '#FFFFFF', fills) if W < H else rosette(92, 330, 34, '#FFFFFF', fills) + rosette(752, 330, 34, '#FFFFFF', fills)
        return svg_layer(W, H, r, 0.9)
    if key == 'KolamDark':
        r = rosette(38, 588, 30, '#F4F4F6') + rosette(352, 588, 30, '#F4F4F6') if W < H else rosette(92, 330, 34, '#F4F4F6') + rosette(752, 330, 34, '#F4F4F6')
        return svg_layer(W, H, r, 0.55)
    if key.startswith('Warli'):
        col = '#F5EADB' if v['THEME'] == 'dark' else '#9C4A2E'
        if W < H:
            art = warli_sun(38, 588, 12, col) + warli_sun(352, 588, 12, col)
        else:
            art = ''.join(figure(56 + i * 26, 378, 0, 0.62, col, 13) for i in range(4)) + warli_sun(752, 330, 16, col)
        return svg_layer(W, H, art, 0.6)
    return ''


def status_bar(fg):
    return f'''  <div aria-hidden="true" style="position: absolute; left: 0; right: 0; top: 0; height: 47px; display: flex; align-items: center; justify-content: space-between; padding: 0 30px 0 34px; box-sizing: border-box; color: {fg}; font: 600 16px Inter, system-ui, sans-serif">
    <span>9:41</span>
    <svg viewBox="0 0 70 14" width="70" height="14"><rect x="0" y="9" width="3.5" height="5" rx="1" fill="{fg}"></rect><rect x="5.5" y="6" width="3.5" height="8" rx="1" fill="{fg}"></rect><rect x="11" y="3" width="3.5" height="11" rx="1" fill="{fg}"></rect><rect x="16.5" y="0" width="3.5" height="14" rx="1" fill="{fg}"></rect><path d="M28 5.5 A9 9 0 0 1 42 5.5 M31 8.5 A5 5 0 0 1 39 8.5" fill="none" stroke="{fg}" stroke-width="2" stroke-linecap="round"></path><circle cx="35" cy="11.5" r="1.6" fill="{fg}"></circle><rect x="46.5" y="1" width="20" height="12" rx="3.5" fill="none" stroke="{fg}" stroke-width="1.4" opacity="0.5"></rect><rect x="48.5" y="3" width="16" height="8" rx="2" fill="{fg}"></rect><rect x="67.5" y="4.5" width="1.8" height="5" rx="0.9" fill="{fg}" opacity="0.5"></rect></svg>
  </div>'''


def home_bar(fg):
    return f'  <div aria-hidden="true" style="position: absolute; left: 128px; bottom: 8px; width: 134px; height: 5px; border-radius: 3px; background: {fg}; opacity: 0.55"></div>'


ICONS = {
    'log': '<path d="M8 7 H20 M8 12 H20 M8 17 H16" stroke="C" stroke-width="2" stroke-linecap="round"></path><circle cx="4.5" cy="7" r="1.3" fill="C"></circle><circle cx="4.5" cy="12" r="1.3" fill="C"></circle><circle cx="4.5" cy="17" r="1.3" fill="C"></circle>',
    'sound': '<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="C"></path><path d="M15.5 9 A4 4 0 0 1 15.5 15 M18 6.5 A7.5 7.5 0 0 1 18 17.5" fill="none" stroke="C" stroke-width="2" stroke-linecap="round"></path>',
    'back': '<path d="M15 5 L8 12 L15 19" fill="none" stroke="C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>',
    'share': '<path d="M12 3.5 V14 M7.5 8 L12 3.5 L16.5 8" fill="none" stroke="C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M8 11 H6.5 A1.5 1.5 0 0 0 5 12.5 V19 A1.5 1.5 0 0 0 6.5 20.5 H17.5 A1.5 1.5 0 0 0 19 19 V12.5 A1.5 1.5 0 0 0 17.5 11 H16" fill="none" stroke="C" stroke-width="2" stroke-linecap="round"></path>',
    'x': '<path d="M7 7 L17 17 M17 7 L7 17" stroke="C" stroke-width="2.2" stroke-linecap="round"></path>',
    'plus': '<path d="M12 6 V18 M6 12 H18" stroke="C" stroke-width="2.2" stroke-linecap="round"></path>',
    'check': '<path d="M6 12.5 L10 16.5 L18 8" fill="none" stroke="C" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"></path>',
    'chev': '<path d="M9 5 L16 12 L9 19" fill="none" stroke="C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path>',
}


def icon(name, col, size=22):
    return f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true">{ICONS[name].replace("C", col)}</svg>'


def btn(v, label, ic=None, size=40, primary=False, font=15):
    bg, fg, bd = (v['LEAVE_BG'], v['LEAVE_FG'], '0') if primary else (v['PILL_BG'], v['PILL_FG'], f"{v['PILL_BW']} solid {v['PILL_BORDER']}")
    if ic and not label:
        return (f'<button type="button" aria-label="{ic.title()}" style="width: {size}px; height: {size}px; padding: 0; border-radius: {v["BTN_R"]}; border: {bd}; background: {bg}; box-shadow: {v["PILL_SHADOW"]}; '
                f'display: flex; align-items: center; justify-content: center; cursor: pointer">{icon(ic, fg, 20)}</button>')
    return (f'<button type="button" style="height: {size}px; padding: 0 16px; border-radius: {v["BTN_R"]}; border: {bd}; background: {bg}; box-shadow: {v["PILL_SHADOW"] if not primary else "none"}; color: {fg}; '
            f'font: 600 {font}px Inter, system-ui, sans-serif; display: flex; align-items: center; gap: 6px; cursor: pointer">{icon(ic, fg, 18) if ic else ""}{label}</button>')


def seat_block(v, S, FW):
    FH = round(FW * 1.5)
    face = round(S * 0.58)
    return f'''  <sc-for list="{{{{seats}}}}" as="s" hint-placeholder-count="3">
    <div style="position: absolute; left: {{{{s.fx}}}}px; top: {{{{s.fy}}}}px; width: 0; height: 0; transform: rotate({{{{s.fanRot}}}}deg)">
      <sc-for list="{{{{s.fan}}}}" as="f" hint-placeholder-count="5">
        <div style="position: absolute; left: -{FW // 2}px; top: -{FH}px; width: {FW}px; height: {FH}px; transform: rotate({{{{f.rot}}}}deg); transform-origin: 50% 100%"><dc-import name="Card" theme="{{{{f.theme}}}}" trim="{{{{f.trim}}}}" faces="{{{{f.faces}}}}" face="back" w="{FW}" hint-size="{FW}px,{FH}px"></dc-import></div>
      </sc-for>
    </div>
    <span style="position: absolute; left: {{{{s.nx}}}}px; top: {{{{s.ny}}}}px; transform: {{{{s.ntf}}}}; padding: 2px 10px; border-radius: 999px; background: {v['NAME_BG']}; color: {v['NAME_FG']}; font-weight: 600; font-size: 13px; line-height: 18px; white-space: nowrap; border: {v['NAME_BORDER']}">{{{{s.name}}}}</span>
    <div style="position: absolute; left: {{{{s.ax}}}}px; top: {{{{s.ay}}}}px; width: {S}px; height: {S}px">
      <div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: {{{{s.avR}}}}; background: {{{{s.avBg}}}}; border: {{{{s.avBw}}}}px solid {{{{s.avBc}}}}; box-shadow: {{{{s.avShadow}}}}; clip-path: {{{{s.avClip}}}}; display: flex; align-items: center; justify-content: center; padding-top: {{{{s.facePad}}}}px">
        <svg viewBox="0 0 40 40" width="{face}" height="{face}" aria-hidden="true"><circle cx="13" cy="17" r="5" fill="{{{{s.eye}}}}"></circle><circle cx="27" cy="17" r="5" fill="{{{{s.eye}}}}"></circle><circle cx="{{{{s.px1}}}}" cy="{{{{s.py}}}}" r="2.4" fill="{{{{s.pupil}}}}"></circle><circle cx="{{{{s.px2}}}}" cy="{{{{s.py}}}}" r="2.4" fill="{{{{s.pupil}}}}"></circle><path d="{{{{s.mouth}}}}" fill="none" stroke="{{{{s.mouthC}}}}" stroke-width="2.6" stroke-linecap="round"></path></svg>
      </div>
      <span style="position: absolute; right: -6px; top: -4px; min-width: 24px; height: 24px; padding: 0 4px; box-sizing: border-box; border-radius: 12px; background: {v['BADGE_BG']}; color: {v['BADGE_FG']}; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.3)">{{{{s.count}}}}</span>
    </div>
  </sc-for>'''


def pile_block(v, x, y, W, count_gap):
    H = round(W * 1.5)
    backs = ''.join(f'<div style="position: absolute; left: {d}px; top: {d + d // 3}px"><dc-import name="Card" theme="{{{{theme}}}}" trim="{{{{trim}}}}" faces="{{{{faces}}}}" face="back" w="{W}" hint-size="{W}px,{H}px"></dc-import></div>' for d in (6, 3, 0))
    return (f'  <div style="position: absolute; left: {x}px; top: {y}px; width: {W + 6}px; height: {H + 8}px">{backs}'
            f'<span style="position: absolute; left: {W // 2 - 20}px; top: {H - count_gap}px; width: 40px; text-align: center; padding: 2px 0; border-radius: 999px; background: {v["PILL_BG"]}; color: {v["PILL_FG"]}; font-size: 12px; font-weight: 600; border: 1px solid {v["PILL_BORDER"]}">64</span></div>')


def discard_block(x, y, W):
    H = round(W * 1.5)
    out = [f'  <div style="position: absolute; left: {x}px; top: {y}px; width: {W}px; height: {H}px">']
    for rot, col, face in ((-10, 'blue', '7'), (8, 'yellow', '3'), (-2, 'green', '7')):
        out.append(f'<div style="position: absolute; left: 0; top: 0; transform: rotate({rot}deg)"><dc-import name="Card" theme="{{{{theme}}}}" trim="{{{{trim}}}}" faces="{{{{faces}}}}" color="{col}" face="{face}" w="{W}" hint-size="{W}px,{H}px"></dc-import></div>')
    out.append('</div>')
    return ''.join(out)


def arcs(v, cx, top, bot, half, ry):
    a = f'M{cx - half} {top} A{half + 10} {ry} 0 0 1 {cx + half} {top}'
    b = f'M{cx + half} {bot} A{half + 10} {ry} 0 0 1 {cx - half} {bot}'
    head1 = f'M{cx + half - 4} {top - 15} L{cx + half} {top} L{cx + half - 15} {top - 3}'
    head2 = f'M{cx - half + 4} {bot + 15} L{cx - half} {bot} L{cx - half + 15} {bot + 3}'
    return ''.join(f'<path d="{d}" fill="none" stroke="{v["RING"]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="{v["DASH"] if d in (a, b) else "none"}"></path>' for d in (a, b, head1, head2))


def side_arcs(v, uid, lx, rx, top, bot, bulge):
    half = (bot - top) / 2
    ry = half + 6
    mk = f'<defs><marker id="ah{uid}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1 L7 5 L1 9" fill="none" stroke="{v['RING']}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></marker></defs>'
    a = f'<path d="M{lx} {bot} A{bulge} {ry} 0 0 1 {lx} {top}" fill="none" stroke="{v['RING']}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="{v['DASH']}" marker-end="url(#ah{uid})"></path>'
    b = f'<path d="M{rx} {top} A{bulge} {ry} 0 0 1 {rx} {bot}" fill="none" stroke="{v['RING']}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="{v['DASH']}" marker-end="url(#ah{uid})"></path>'
    return mk + a + b


def prompt_row(v, top, h=44, font=16):
    ring = round(h * 0.68)
    inner = ring - 8
    return f'''  <div style="position: absolute; left: 0; right: 0; top: {top}px; display: flex; justify-content: center; align-items: center; gap: 10px">
    <div style="display: flex; align-items: center; gap: 8px; height: {h}px; box-sizing: border-box; padding: 0 18px 0 7px; border-radius: {v['BTN_R']}; background: {v['PROMPT_BG']}; color: {v['PROMPT_FG']}; border: {v['PROMPT_BORDER']}; font-weight: 600; font-size: {font}px">
      <span style="width: {ring}px; height: {ring}px; border-radius: 50%; background: conic-gradient({v['PROMPT_FG']} 0 72%, rgba(128,128,128,0.25) 0); display: flex; align-items: center; justify-content: center"><span style="width: {inner}px; height: {inner}px; border-radius: 50%; background: {v['PROMPT_BG']}; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700">22</span></span>
      <span>Your turn</span>
    </div>
    {btn(v, 'Draw', size=h, font=font)}
  </div>'''


def last_move(v, style):
    return (f'  <div style="position: absolute; {style}; display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 12px; box-sizing: border-box; border-radius: {v["BTN_R"]}; background: {v["PILL_BG"]}; box-shadow: {v["PILL_SHADOW"]}; '
            f'color: {v["PILL_FG"]}; border: {v["PILL_BW"]} solid {v["PILL_BORDER"]}; font-size: 12px; font-weight: 500; white-space: nowrap"><span style="width: 8px; height: 8px; border-radius: 50%; background: {v["PINK"]}"></span><span>Pinky played Green 7</span></div>')


HAND_SPEC = "[['red', '7', 1], ['yellow', '2', 0], ['green', 'skip', 1], ['blue', '9', 0], ['red', 'wild', 1], ['red', 'draw2', 0], ['red', 'wild4', 1], ['yellow', 'reverse', 0]]"


def script(v, W, H, seats_js, hand_js):
    return f'''<script type="text/x-dc" data-dc-script data-props='{{"cards":{{"editor":"enum","options":["neon","colourful"],"default":"colourful"}},"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    const theme = '{v['THEME']}';
    const trim = '{v['TRIM']}';
    const faces = (this.props.cards ?? 'colourful') === 'colourful' ? 'colour' : 'mono';
    const spec = {HAND_SPEC};
    const n = spec.length;
    const hand = spec.map(([color, face, ok], i) => {{
      const k = i - (n - 1) / 2;
      {hand_js}
      return {{ theme, trim, faces, color, face, x: Math.round(x), y: Math.round(y), rot: Math.round(rot * 10) / 10, glow: ok ? '{v['GLOW']}' : 'none' }};
    }});
    const fan = (count, step) => {{
      const m = Math.min(count, 5);
      return Array.from({{ length: m }}, (_, i) => ({{ theme, trim, faces, rot: Math.round((i - (m - 1) / 2) * step) }}));
    }};
    const av = {v['AVATAR']};
    const seat = (base, i) => Object.assign(base, av(base.hue, i));
    const seats = {seats_js};
    return {{ theme, trim, faces, hand, seats }};
  }}
}}
</script>'''


def head(title):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="{FONTS}">
<style>
body{{margin:0}}
</style>
</helmet>'''


FACES_JS = {
    'Pinky': "px1: 15, px2: 29, py: 17, mouth: 'M13 27 Q20 32 27 27'",
    'Golu': "px1: 13, px2: 27, py: 19, mouth: 'M17.5 27.5 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0'",
    'Chintu': "px1: 11, px2: 25, py: 17, mouth: 'M14 28 Q22 30 27 25'",
}


def portrait_room(key, label):
    v = STYLES[key]
    W, H = 390, 844
    fg = '#FFFFFF' if v['THEME'] == 'dark' else '#111114'
    S, FW = 56, 30
    # Seats sit on an arc above the table; card fans hang onto the table edge.
    seats = []
    for i, (name, hue, count, cx, top) in enumerate((('Pinky', 'PINK', 5, 66, 132), ('Golu', 'VIOLET', 7, 195, 118), ('Chintu', 'ORANGE', 3, 324, 132))):
        seats.append(f"seat({{ name: '{name}', hue: '{v[hue]}', count: {count}, ax: {cx - S // 2}, ay: {top}, nx: {cx}, ny: {top - 28}, ntf: 'translateX(-50%)', "
                     f"fx: {cx}, fy: {top + S + 4}, fanRot: 180, {FACES_JS[name]}, fan: fan({count}, 10) }}, {i})")
    seats_js = '[' + ', '.join(seats) + ']'
    hand_js = "const x = 24 + i * 36.9, y = 656 + k * k * 1.1 - (ok ? 14 : 0), rot = k * 1.8;"
    tl, tt, tw, th = 12, 238, 366, 316
    body = f'''<div style="position: relative; width: {W}px; height: {H}px; overflow: hidden; background: {v['ROOT_BG']}; font-family: Inter, system-ui, sans-serif">
  <div aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">
{scene_for(key, W, H)}
  </div>
{status_bar(fg)}
  <div style="position: absolute; left: 16px; right: 16px; top: 52px; height: 44px; display: flex; justify-content: space-between; align-items: center">
    <span style="{v['WORD_FONT']}; font-size: 28px; line-height: 1; color: {v['WORD']}; text-shadow: {v['WORD_GLOW']}">Kalesh</span>
    <div style="display: flex; gap: 8px">{btn(v, '', 'log')}{btn(v, '', 'sound')}{btn(v, 'Leave', primary=True)}</div>
  </div>
  <div style="position: absolute; left: {tl}px; top: {tt}px; width: {tw}px; height: {th}px; box-sizing: border-box; {phone_table(v['TABLE_STYLE'])}">
{phone_table(warli_inner_sized('#F5EADB' if v['THEME'] == 'dark' else '#9C4A2E', tw - 6, th - 6) if key.startswith('Warli') else v['TABLE_INNER'])}
  </div>
  <svg aria-hidden="true" viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="position: absolute; left: 0; top: 0; pointer-events: none">{arcs(v, 195, 322, 474, 122, 62)}</svg>
{seat_block(v, S, FW)}
{pile_block(v, 91, 330, 88, 8)}
{discard_block(211, 330, 88)}
{last_move(v, 'left: 50%; top: 512px; transform: translateX(-50%)')}
{prompt_row(v, 568)}
  <sc-for list="{{{{hand}}}}" as="c" hint-placeholder-count="8">
    <div style="position: absolute; left: {{{{c.x}}}}px; top: {{{{c.y}}}}px; width: 84px; height: 126px; border-radius: 9px; transform: rotate({{{{c.rot}}}}deg); transform-origin: 50% 150%; box-shadow: {{{{c.glow}}}}"><dc-import name="Card" theme="{{{{c.theme}}}}" trim="{{{{c.trim}}}}" faces="{{{{c.faces}}}}" color="{{{{c.color}}}}" face="{{{{c.face}}}}" w="84" hint-size="84px,126px"></dc-import></div>
  </sc-for>
{home_bar(fg)}
</div>'''
    return head(f'Kalesh phone: {label}') + '\n' + body + '\n</x-dc>\n' + script(v, W, H, seats_js, hand_js) + '\n</body>\n</html>\n'


def landscape_room(key, label):
    v = STYLES[key]
    W, H = 844, 390
    S, FW = 48, 28
    seats_js = '[' + ', '.join([
        f"seat({{ name: 'Pinky', hue: '{v['PINK']}', count: 5, ax: 68, ay: 132, nx: 92, ny: 100, ntf: 'translateX(-50%)', fx: 124, fy: 156, fanRot: 90, {FACES_JS['Pinky']}, fan: fan(5, 12) }}, 0)",
        f"seat({{ name: 'Golu', hue: '{v['VIOLET']}', count: 7, ax: 398, ay: 8, nx: 390, ny: 20, ntf: 'translateX(-100%)', fx: 422, fy: 58, fanRot: 180, {FACES_JS['Golu']}, fan: fan(7, 12) }}, 1)",
        f"seat({{ name: 'Chintu', hue: '{v['ORANGE']}', count: 3, ax: 728, ay: 132, nx: 752, ny: 100, ntf: 'translateX(-50%)', fx: 720, fy: 156, fanRot: -90, {FACES_JS['Chintu']}, fan: fan(3, 12) }}, 2)",
    ]) + ']'
    hand_js = "const x = 206 + i * 52, y = 304 + k * k * 0.9 - (ok ? 10 : 0), rot = k * 2.2;"
    tl, tt, tw, th = 150, 66, 544, 186
    body = f'''<div style="position: relative; width: {W}px; height: {H}px; overflow: hidden; background: {v['ROOT_BG']}; font-family: Inter, system-ui, sans-serif">
  <div aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">
{scene_for(key, W, H)}
  </div>
  <div style="position: absolute; left: 44px; top: 12px; height: 40px; display: flex; align-items: center"><span style="{v['WORD_FONT']}; font-size: 24px; line-height: 1; color: {v['WORD']}; text-shadow: {v['WORD_GLOW']}">Kalesh</span></div>
  <div style="position: absolute; right: 44px; top: 12px; display: flex; gap: 8px">{btn(v, '', 'log')}{btn(v, '', 'sound')}{btn(v, 'Leave', primary=True)}</div>
  <div style="position: absolute; left: {tl}px; top: {tt}px; width: {tw}px; height: {th}px; box-sizing: border-box; {phone_table(v['TABLE_STYLE'])}">
{warli_inner_sized('#F5EADB' if v['THEME'] == 'dark' else '#9C4A2E', tw - 6, th - 6) if key.startswith('Warli') else phone_table(v['TABLE_INNER'])}
  </div>
  <svg aria-hidden="true" viewBox="0 0 {W} {H}" width="{W}" height="{H}" style="position: absolute; left: 0; top: 0; pointer-events: none">{side_arcs(v, 'w' + key, 324, 520, 114, 204, 34)}</svg>
{seat_block(v, S, FW)}
{pile_block(v, 344, 110, 64, 6)}
{discard_block(436, 110, 64)}
{last_move(v, 'left: 44px; top: 262px')}
{prompt_row(v, 258, 36, 14)}
  <sc-for list="{{{{hand}}}}" as="c" hint-placeholder-count="8">
    <div style="position: absolute; left: {{{{c.x}}}}px; top: {{{{c.y}}}}px; width: 66px; height: 99px; border-radius: 7px; transform: rotate({{{{c.rot}}}}deg); transform-origin: 50% 150%; box-shadow: {{{{c.glow}}}}"><dc-import name="Card" theme="{{{{c.theme}}}}" trim="{{{{c.trim}}}}" faces="{{{{c.faces}}}}" color="{{{{c.color}}}}" face="{{{{c.face}}}}" w="66" hint-size="66px,99px"></dc-import></div>
  </sc-for>
</div>'''
    return head(f'Kalesh phone, sideways: {label}') + '\n' + body + '\n</x-dc>\n' + script(v, W, H, seats_js, hand_js) + '\n</body>\n</html>\n'


# ---------------- Create Room ----------------
def seg(v, options, chosen, h=40, font=14, faces_hole=None):
    radius = v['BTN_R']
    inner_r = radius if radius in ('0', '999px') else f"{max(0, int(radius[:-2]) - 4)}px"
    cells = []
    for o in options:
        on = o == chosen
        if faces_hole:
            bg, fg = f'{{{{seg_{faces_hole}_{o[:3].lower()}_bg}}}}', f'{{{{seg_{faces_hole}_{o[:3].lower()}_fg}}}}'
        else:
            bg, fg = (v['PROMPT_BG'], v['PROMPT_FG']) if on else ('transparent', v['PILL_FG'])
        cells.append(f'<button type="button" role="radio" aria-checked="{str(on).lower()}" style="flex: 1; min-width: 0; height: {h - 8}px; border: 0; border-radius: {inner_r}; background: {bg}; color: {fg}; font: 600 {font}px Inter, system-ui, sans-serif; white-space: nowrap; cursor: pointer">{o}</button>')
    return (f'<div role="radiogroup" style="display: flex; gap: 2px; padding: 4px; box-sizing: border-box; height: {h}px; border-radius: {radius}; background: {v["PILL_BG"]}; '
            f'border: {v["PILL_BW"]} solid {v["PILL_BORDER"]}; box-shadow: {v["PILL_SHADOW"]}">{"".join(cells)}</div>')


def label(v, text, extra=''):
    return f'<div style="font-size: 13px; font-weight: 600; color: {v["PILL_FG"]}; opacity: 0.72; margin: 0 0 6px 4px{extra}">{text}</div>'


def row_radius(v):
    return v['BTN_R'] if v['BTN_R'] in ('0', '10px', '12px', '14px') else '18px'


def lobby_frame(key, tab, content, extra_js='', props='{}'):
    v = STYLES[key]
    W, H = 390, 844
    fg = '#FFFFFF' if v['THEME'] == 'dark' else '#111114'
    tabs = seg(v, ['Players', 'Rules', 'Style'], tab, h=46, font=15)
    scene = truck_bands(v['LEAVE_BG']) if key.startswith('Truck') else ''
    body = f'''<div style="position: relative; width: {W}px; height: {H}px; overflow: hidden; background: {v['ROOT_BG']}; font-family: Inter, system-ui, sans-serif; color: {v['PILL_FG']}">
  <div aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">
{scene}
  </div>
{status_bar(fg)}
  <div style="position: absolute; left: 16px; right: 16px; top: 52px; height: 44px; display: flex; justify-content: space-between; align-items: center">
    {btn(v, '', 'back')}
    <span aria-label="Room code K X 4 D" style="font: 700 28px 'Space Grotesk', system-ui, sans-serif; letter-spacing: 7px; margin-right: -7px; color: {v['WORD']}">KX4D</span>
    {btn(v, 'Share', 'share')}
  </div>
  <div style="position: absolute; left: 16px; right: 16px; top: 110px">{tabs}</div>
  <div style="position: absolute; left: 16px; right: 16px; top: 172px">
{content}
  </div>
  <div style="position: absolute; left: 16px; right: 16px; top: 748px"><button type="button" style="width: 100%; height: 54px; border-radius: {v['BTN_R']}; border: {v['PROMPT_BORDER']}; background: {v['PROMPT_BG']}; color: {v['PROMPT_FG']}; font: 700 17px Inter, system-ui, sans-serif; cursor: pointer">Start game</button></div>
{home_bar(fg)}
</div>'''
    js = f'''<script type="text/x-dc" data-dc-script data-props='{props}'>
class Component extends DCLogic {{
  renderVals() {{
{extra_js}
  }}
}}
</script>'''
    return head(f'Kalesh phone: Create room, {tab}') + '\n' + body + '\n</x-dc>\n' + js + '\n</body>\n</html>\n'


def players_tab(key):
    v = STYLES[key]
    rr = row_radius(v)
    teal = '#3DD6D0' if v['THEME'] == 'dark' else '#0E9F9A'
    people = [('You', teal, 'Host', False, "px1: 13, px2: 27, py: 17, mouth: 'M13 26 Q20 31 27 26'"), ('Pinky', v['PINK'], '', False, FACES_JS['Pinky']),
              ('Golu', v['VIOLET'], 'Bot, Normal', True, FACES_JS['Golu']), ('Chintu', v['ORANGE'], 'Bot, Hard', True, FACES_JS['Chintu'])]
    row = f'''    <sc-for list="{{{{people}}}}" as="p" hint-placeholder-count="4">
      <div style="display: flex; align-items: center; gap: 12px; height: 60px; padding: 0 10px 0 10px; margin-bottom: 8px; box-sizing: border-box; border-radius: {rr}; background: {v['PILL_BG']}; border: {v['PILL_BW']} solid {v['PILL_BORDER']}; box-shadow: {v['PILL_SHADOW']}">
        <div style="position: relative; width: 40px; height: 40px; flex: none; box-sizing: border-box; border-radius: {{{{p.avR}}}}; background: {{{{p.avBg}}}}; border: {{{{p.avBw}}}}px solid {{{{p.avBc}}}}; box-shadow: {{{{p.avShadow}}}}; clip-path: {{{{p.avClip}}}}; display: flex; align-items: center; justify-content: center; padding-top: {{{{p.facePad}}}}px">
          <svg viewBox="0 0 40 40" width="24" height="24" aria-hidden="true"><circle cx="13" cy="17" r="5" fill="{{{{p.eye}}}}"></circle><circle cx="27" cy="17" r="5" fill="{{{{p.eye}}}}"></circle><circle cx="{{{{p.px1}}}}" cy="{{{{p.py}}}}" r="2.4" fill="{{{{p.pupil}}}}"></circle><circle cx="{{{{p.px2}}}}" cy="{{{{p.py}}}}" r="2.4" fill="{{{{p.pupil}}}}"></circle><path d="{{{{p.mouth}}}}" fill="none" stroke="{{{{p.mouthC}}}}" stroke-width="2.6" stroke-linecap="round"></path></svg>
        </div>
        <span style="flex: 1; font-size: 16px; font-weight: 600">{{{{p.name}}}}</span>
        <sc-if value="{{{{p.hasTag}}}}" hint-placeholder-val="{{{{ true }}}}">
          <span style="padding: 3px 10px; border-radius: 999px; border: 1.5px solid {{{{p.hue}}}}; font-size: 12px; font-weight: 600">{{{{p.tag}}}}</span>
        </sc-if>
        <sc-if value="{{{{p.bot}}}}" hint-placeholder-val="{{{{ false }}}}">
          <button type="button" aria-label="Remove {{{{p.name}}}}" style="width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; background: transparent; display: flex; align-items: center; justify-content: center; cursor: pointer">{icon('x', v['PILL_FG'], 18)}</button>
        </sc-if>
      </div>
    </sc-for>'''
    invite = (f'    <button type="button" style="width: 100%; height: 56px; margin-bottom: 22px; border-radius: {rr}; border: 2px dashed {v["PILL_BORDER"]}; background: transparent; color: {v["PILL_FG"]}; '
              f'font: 600 15px Inter, system-ui, sans-serif; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer">{icon("plus", v["PILL_FG"], 20)}Invite friends</button>')
    bots = '    ' + label(v, 'Add a bot') + '\n    <div style="display: flex; gap: 8px">' + ''.join(
        f'<button type="button" style="flex: 1; height: 46px; border-radius: {v["BTN_R"]}; border: {v["PILL_BW"]} solid {v["PILL_BORDER"]}; background: {v["PILL_BG"]}; box-shadow: {v["PILL_SHADOW"]}; color: {v["PILL_FG"]}; font: 600 15px Inter, system-ui, sans-serif; cursor: pointer">{b}</button>'
        for b in ('Easy', 'Normal', 'Hard')) + '</div>'
    count = f'    <div style="display: flex; justify-content: space-between; align-items: baseline; margin: 0 4px 8px">{label(v, "Players", "; margin: 0")}<span style="font-size: 13px; font-weight: 600; opacity: 0.72">4 of 10</span></div>'
    content = '\n'.join([count, row, invite, bots])
    people_js = ', '.join(
        f"Object.assign({{ name: '{n}', hue: '{h}', tag: '{t}', hasTag: {str(bool(t)).lower()}, bot: {str(b).lower()}, {fj} }}, av('{h}', {i}))"
        for i, (n, h, t, b, fj) in enumerate(people))
    js = f"    const av = {v['AVATAR']};\n    return {{ people: [{people_js}] }};"
    return lobby_frame(key, 'Players', content, js)


def rules_tab(key):
    v = STYLES[key]
    rr = row_radius(v)
    groups = [('Deck', ['Classic', 'Two Sides', 'Brutal'], 'Classic'), ('Scoring', ['To 500', 'Lowest at 500', 'One round'], 'To 500'),
              ('Turn timer', ['Off', '15 s', '30 s', '60 s'], '30 s'), ('Forgot to call Kalesh!', ['Draw 2 at once', 'Others catch'], 'Others catch'),
              ('Catch grace (3 extra seconds)', ['Off', 'On'], 'Off')]
    parts = [f'    <div style="margin-bottom: 16px">{label(v, t)}{seg(v, o, c)}</div>' for t, o, c in groups]
    parts.append(f'    <button type="button" style="width: 100%; height: 54px; padding: 0 12px 0 16px; border-radius: {rr}; border: {v["PILL_BW"]} solid {v["PILL_BORDER"]}; background: {v["PILL_BG"]}; box-shadow: {v["PILL_SHADOW"]}; color: {v["PILL_FG"]}; '
                 f'font: 600 15px Inter, system-ui, sans-serif; display: flex; align-items: center; gap: 8px; cursor: pointer"><span style="flex: 1; text-align: left">House rules</span><span style="font-size: 13px; opacity: 0.72">Stacking, 7-0</span>{icon("chev", v["PILL_FG"], 18)}</button>')
    return lobby_frame(key, 'Rules', '\n'.join(parts), '    return {};')


def tile_html(v, name, disp, trim, chosen, theme):
    # A small picture of each room: its background art and table, shrunk, with two of its cards on top.
    s = 84 / 460
    x0, y0 = 838, 440
    ring = f'0 0 0 3px {v["PROMPT_BG"]}' if chosen else 'none'
    check = (f'<span style="position: absolute; right: -7px; top: -7px; width: 24px; height: 24px; border-radius: 50%; background: {v["PROMPT_BG"]}; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.3)">{icon("check", v["PROMPT_FG"], 16)}</span>'
             if chosen else '')
    return f'''      <div role="radio" aria-checked="{str(chosen).lower()}" aria-label="{disp}" style="width: 110px">
        <div style="position: relative; width: 110px; height: 84px; border-radius: 12px; box-shadow: {ring}">
          <div style="position: absolute; inset: 0; border-radius: 12px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(128,128,128,0.3)">
            <div style="position: absolute; left: {-x0 * s:.1f}px; top: {-y0 * s:.1f}px; width: 1440px; height: 900px; transform: scale({s:.4f}); transform-origin: 0 0; background: {STYLES[name]['ROOT_BG']}">
              <div style="position: absolute; inset: 0">
{STYLES[name]['SCENE']}
              </div>
              <div style="position: absolute; left: 210px; top: 196px; width: 1020px; height: 420px; box-sizing: border-box; {STYLES[name]['TABLE_STYLE']}">
{STYLES[name]['TABLE_INNER']}
              </div>
            </div>
            <div style="position: absolute; left: 10px; top: 14px; transform: rotate(-9deg)"><dc-import name="Card" theme="{theme}" trim="{trim}" faces="{{{{faces}}}}" face="back" w="30" hint-size="30px,45px"></dc-import></div>
            <div style="position: absolute; left: 40px; top: 16px; transform: rotate(7deg)"><dc-import name="Card" theme="{theme}" trim="{trim}" faces="{{{{faces}}}}" color="red" face="7" w="30" hint-size="30px,45px"></dc-import></div>
          </div>
          {check}
        </div>
        <div style="margin-top: 6px; text-align: center; font-size: 12px; font-weight: {700 if chosen else 600}; white-space: nowrap">{disp}</div>
      </div>'''


def style_tab(key, chosen_base):
    v = STYLES[key]
    theme = v['THEME']
    suffix = 'Dark' if theme == 'dark' else 'Light'
    tiles = [tile_html(v, base + suffix, disp, trim, base == chosen_base, theme) for base, disp, trim in ORDER]
    cards = seg(v, ['Colourful', 'Neon'], 'Colourful', faces_hole='c')
    content = f'''    <div style="margin-bottom: 18px">{label(v, 'Cards')}{cards}</div>
    {label(v, 'Room')}
    <div style="display: grid; grid-template-columns: repeat(3, 110px); justify-content: space-between; row-gap: 12px; padding-top: 4px">
{chr(10).join(tiles)}
    </div>'''
    js = f'''    const colourful = (this.props.cards ?? 'colourful') === 'colourful';
    const on = ['{v['PROMPT_BG']}', '{v['PROMPT_FG']}'], off = ['transparent', '{v['PILL_FG']}'];
    return {{ faces: colourful ? 'colour' : 'mono', seg_c_col_bg: (colourful ? on : off)[0], seg_c_col_fg: (colourful ? on : off)[1], seg_c_neo_bg: (colourful ? off : on)[0], seg_c_neo_fg: (colourful ? off : on)[1] }};'''
    props = '{"cards":{"editor":"enum","options":["colourful","neon"],"default":"colourful"},"$preview":{"width":390,"height":844}}'
    return lobby_frame(key, 'Style', content, js, props).replace(f'<title>Kalesh phone: Create room, Style</title>', f'<title>Kalesh phone: Create room, Style ({theme})</title>')


BOARDS = {
    'PhoneLobbyPlayers': (players_tab('NeonDark'), 390, 844, 'Create room: Players tab (Neon Line, dark)'),
    'PhoneLobbyRules': (rules_tab('NeonDark'), 390, 844, 'Create room: Rules tab (Neon Line, dark)'),
    'PhoneLobbyStyleDark': (style_tab('TruckDark', 'Truck'), 390, 844, 'Create room: Style tab, Truck Art picked (dark phone)'),
    'PhoneLobbyStyleLight': (style_tab('KolamLight', 'Kolam'), 390, 844, 'Create room: Style tab, Kolam picked (light phone)'),
    'PhoneRoomNeonDark': (portrait_room('NeonDark', 'Neon Line, dark'), 390, 844, 'Phone: Neon Line, dark'),
    'PhoneRoomTruckDark': (portrait_room('TruckDark', 'Truck Art, dark'), 390, 844, 'Phone: Truck Art, dark'),
    'PhoneRoomKolamLight': (portrait_room('KolamLight', 'Kolam, light'), 390, 844, 'Phone: Kolam, light'),
    'PhoneWideNeonDark': (landscape_room('NeonDark', 'Neon Line, dark'), 844, 390, 'Phone sideways: Neon Line, dark'),
    'PhoneWideWarliLight': (landscape_room('WarliLight', 'Warli, light'), 844, 390, 'Phone sideways: Warli, light'),
}

if __name__ == '__main__':
    for name, (html, *_rest) in BOARDS.items():
        left = re.findall(r'\{[A-Z_]{3,}\}', html)
        assert not left, (name, left)
        (OUT / f'{name}.dc.html').write_text(html)
        print(name, len(html))
    # Canvas layout: a Phone section to the right of the cards.
    cpath = OUT / 'canvas.json'
    c = json.loads(cpath.read_text())
    X0 = 3400
    place = {'PhoneLobbyPlayers': (X0, 0), 'PhoneLobbyRules': (X0 + 470, 0), 'PhoneLobbyStyleDark': (X0 + 940, 0), 'PhoneLobbyStyleLight': (X0 + 1410, 0),
             'PhoneRoomNeonDark': (X0, 1080), 'PhoneRoomTruckDark': (X0 + 470, 1080), 'PhoneRoomKolamLight': (X0 + 940, 1080),
             'PhoneWideNeonDark': (X0, 2160), 'PhoneWideWarliLight': (X0 + 924, 2160)}
    for name, (x, y) in place.items():
        _, w, h, title = BOARDS[name]
        c['boards'][f'{name}.dc.html'] = {'x': x, 'y': y, 'w': w, 'h': h, 'title': title}
        if f'{name}.dc.html' not in c['order']:
            c['order'].append(f'{name}.dc.html')
    c['notes']['t4'] = {'x': X0, 'y': -260, 'text': 'Phone', 'kind': 'title1', 'maxW': 1800, 'w': 240}
    cpath.write_text(json.dumps(c, separators=(',', ':')))
