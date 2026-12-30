# Writes Card.dc.html: one card component for every trim (room style) and both face options.
# Layout rules: every card is point-symmetric (turn it upside down and it looks the same). Four equal corner cells sit the
# same distance from the card edge: index top-left and (turned) bottom-right, corner art top-right and (turned) bottom-left.
# Text is sized and centred from measured ink boxes, so every font gives the same digit height, truly centred.
import json, math, pathlib, statistics

HERE = pathlib.Path('scratch/kalesh')
OUT = pathlib.Path('scratch/kalesh-canvas/project/Card.dc.html')
f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')

# Font metrics: per font, dh = median digit ink height; per string [dx, dy, inkWidth] (fractions of font-size).
raw = json.loads((HERE / 'font-metrics.json').read_text())
FM = {}
for k, table in raw.items():
    dh = statistics.median(table[str(d)][2] for d in range(10))
    FM[k] = {'dh': round(dh, 3), 's': {s: [v[0], v[1], v[3], v[2]] for s, v in table.items()}}
FANS = json.loads((HERE / 'fan-boxes.json').read_text())
# Leftover offsets measured from rendered pixels (symcheck.js), folded in per font.
for k, c in json.loads((HERE / 'font-calibration.json').read_text()).items():
    FM[k]['c'] = c

# Truck-art flower: 8 petals alternating two paints, centre disc.
flower = ''.join(f'<ellipse cx="0" cy="-27" rx="11" ry="21" fill="{{{{mp.{"m1" if k % 2 == 0 else "m2"}}}}}" transform="rotate({k * 45})"></ellipse>' for k in range(8))
flower += '<circle r="13" fill="{{mp.m2}}"></circle><circle r="6" fill="{{mp.c}}"></circle>'

# Kolam rosette: 8 looped petals, a dot between each pair, dotted outer ring.
kolam = ''.join(f'<path d="M0 -6 C 12 -16, 10 -36, 0 -44 C -10 -36, -12 -16, 0 -6 Z" fill="none" stroke="{{{{mp.m1}}}}" stroke-width="3.2" stroke-linejoin="round" transform="rotate({k * 45})"></path>' for k in range(8))
kolam += ''.join(f'<circle cx="{f(27 * math.sin(math.radians(22.5 + k * 45)))}" cy="{f(-27 * math.cos(math.radians(22.5 + k * 45)))}" r="3.4" fill="{{{{mp.m1}}}}"></circle>' for k in range(8))
kolam += '<circle r="4.5" fill="{{mp.m1}}"></circle><circle r="47" fill="none" stroke="{{mp.m1}}" stroke-width="5" stroke-dasharray="0.1 9.128" stroke-linecap="round"></circle>'

# Paisley (buta) for block print, centred in its box.
PAISLEY = 'M50 96 C26 96 10 80 10 60 C10 40 26 28 40 22 C52 16 56 8 50 2 C64 4 76 14 80 28 C88 46 90 70 78 84 C70 93 60 96 50 96 Z'
paisley = ('<g transform="translate(0 1)">'
           f'<path d="{PAISLEY}" fill="none" stroke="{{{{mp.m1}}}}" stroke-width="5" stroke-linejoin="round"></path>'
           f'<path d="{PAISLEY}" fill="none" stroke="{{{{mp.m1}}}}" stroke-width="7" stroke-linejoin="round" transform="translate(24 30) scale(0.52)"></path>'
           '<circle cx="50" cy="70" r="6" fill="{{mp.m1}}"></circle></g>')

# Warli: two dancers holding hands, centred in the box.
def dancer(cx, outer):
    return (f'<circle cx="{cx}" cy="17" r="7" fill="{{{{mp.m1}}}}"></circle>'
            f'<polygon points="{cx - 11},29 {cx + 11},29 {cx},49" fill="{{{{mp.m1}}}}"></polygon>'
            f'<polygon points="{cx},49 {cx - 11},69 {cx + 11},69" fill="{{{{mp.m1}}}}"></polygon>'
            f'<path d="M{cx - 6} 69 L{cx - 12} 90 M{cx + 6} 69 L{cx + 12} 90 M{cx + outer * 10} 30 L{cx + outer * 22} 15 M{cx - outer * 10} 30 L50 44" '
            'fill="none" stroke="{{mp.m1}}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"></path>')
warli = '<g transform="translate(0 2.5)">' + dancer(28, -1) + dancer(72, 1) + '</g>'

TEMPLATE = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kalesh card</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Space+Grotesk:wght@600;700&family=Rozha+One&family=Eczar:wght@700;800&family=Poppins:wght@600;700&family=Laila:wght@600;700&family=Kalam:wght@700&display=swap">
<style>
body{margin:0}
</style>
</helmet>
<div style="position: relative; width: {{w}}px; height: {{h}}px; box-sizing: border-box; border-radius: {{r}}px; background: {{edge}}; padding: {{bw}}px; box-shadow: {{shadow}}; font-family: 'Space Grotesk', system-ui, sans-serif">
  <div style="position: relative; height: 100%; border-radius: {{ri}}px; background: {{bgc}}; box-shadow: {{faceShadow}}; overflow: hidden; opacity: 1; width: 100%">
    <sc-if value="{{showPaper}}" hint-placeholder-val="{{ false }}">
      <div style="position: absolute; inset: {{pi}}px; border-radius: {{pir}}px; background: {{bgc}}; box-shadow: {{pshadow}}"></div>
    </sc-if>
    <sc-for list="{{dots}}" as="dp" hint-placeholder-count="0">
      <div style="position: absolute; left: {{dp.x}}px; top: {{dp.y}}px; width: {{dp.w}}px; height: {{dp.h}}px; transform: rotate({{dp.rot}}deg); background-image: radial-gradient(circle, {{dp.col}} 30%, transparent 34%); background-size: {{dp.ds}}px {{dp.ds}}px; opacity: 0.55; -webkit-mask-image: linear-gradient(225deg, #000 25%, transparent 75%); mask-image: linear-gradient(225deg, #000 25%, transparent 75%)"></div>
    </sc-for>
    <sc-for list="{{geos}}" as="gp" hint-placeholder-count="0">
      <div style="position: absolute; left: {{gp.x}}px; top: {{gp.y}}px; width: {{gp.s}}px; height: {{gp.s}}px; transform: rotate({{gp.rot}}deg); background: {{gp.fill}}; border-bottom-left-radius: 100%"></div>
    </sc-for>
    <sc-for list="{{frames}}" as="fr" hint-placeholder-count="0">
      <div style="position: absolute; inset: {{fr.i}}px; border: {{fr.b}}; border-radius: {{fr.r}}px"></div>
    </sc-for>
    <sc-for list="{{motifs}}" as="mp" hint-placeholder-count="0">
      <div style="position: absolute; left: {{mp.x}}px; top: {{mp.y}}px; width: {{mp.s}}px; height: {{mp.s}}px; transform: rotate({{mp.rot}}deg)">
        <sc-if value="{{mp.isFlower}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="-50 -50 100 100" width="{{mp.s}}" height="{{mp.s}}" aria-hidden="true" style="display: block">FLOWER</svg>
        </sc-if>
        <sc-if value="{{mp.isKolam}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="-50 -50 100 100" width="{{mp.s}}" height="{{mp.s}}" aria-hidden="true" style="display: block">KOLAM</svg>
        </sc-if>
        <sc-if value="{{mp.isPaisley}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 100" width="{{mp.s}}" height="{{mp.s}}" aria-hidden="true" style="display: block">PAISLEY</svg>
        </sc-if>
        <sc-if value="{{mp.isWarli}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 100" width="{{mp.s}}" height="{{mp.s}}" aria-hidden="true" style="display: block">WARLI</svg>
        </sc-if>
        <sc-if value="{{mp.isLattice}}" hint-placeholder-val="{{ false }}">
          <div style="width: 100%; height: 100%; box-sizing: border-box; border-bottom-left-radius: 100%; border-bottom: {{mp.lw}}px solid {{mp.m1}}; border-left: {{mp.lw}}px solid {{mp.m1}}; background: repeating-linear-gradient(45deg, {{mp.m1}} 0 {{mp.lw}}px, transparent {{mp.lw}}px {{mp.st}}px), repeating-linear-gradient(-45deg, {{mp.m1}} 0 {{mp.lw}}px, transparent {{mp.lw}}px {{mp.st}}px)"></div>
        </sc-if>
      </div>
    </sc-for>
    <sc-for list="{{glyphs}}" as="g" hint-placeholder-count="2">
      <div style="position: absolute; left: {{g.x}}px; top: {{g.y}}px; width: {{g.bw}}px; height: {{g.bh}}px; display: flex; align-items: center; justify-content: center; transform: rotate({{g.rot}}deg)">
        <sc-if value="{{g.isText}}" hint-placeholder-val="{{ true }}">
          <span style="font-family: {{g.ff}}; font-weight: {{g.fw}}; font-size: {{g.fs}}px; line-height: 1; white-space: nowrap; color: {{g.ink}}; text-shadow: {{g.tsh}}; -webkit-text-stroke: {{g.stroke}}; paint-order: stroke fill; transform: translate({{g.tx}}px, {{g.ty}}px)">{{g.text}}</span>
        </sc-if>
        <sc-if value="{{g.isBar}}" hint-placeholder-val="{{ false }}">
          <div style="width: 100%; height: 100%; border-radius: {{g.br}}px; background: {{g.ink}}; box-shadow: {{g.bsh}}"></div>
        </sc-if>
        <sc-if value="{{g.isSkip}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 100" width="{{g.bw}}" height="{{g.bh}}" style="filter: {{g.fx}}" aria-hidden="true"><circle cx="50" cy="50" r="32" fill="none" stroke="{{g.ink}}" stroke-width="10"></circle><line x1="28" y1="72" x2="72" y2="28" stroke="{{g.ink}}" stroke-width="10" stroke-linecap="round"></line></svg>
        </sc-if>
        <sc-if value="{{g.isRev}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 100" width="{{g.bw}}" height="{{g.bh}}" style="filter: {{g.fx}}" aria-hidden="true"><path d="M20 36 H76 M60 20 L78 36 L60 52" fill="none" stroke="{{g.ink}}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"></path><path d="M80 64 H24 M40 48 L22 64 L40 80" fill="none" stroke="{{g.ink}}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"></path></svg>
        </sc-if>
        <sc-if value="{{g.isWild}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 100" width="{{g.bw}}" height="{{g.bh}}" style="filter: {{g.fx}}" aria-hidden="true"><path d="M50 50 L50 8 A42 42 0 0 0 8 50 Z" fill="{{g.pr}}"></path><path d="M50 50 L92 50 A42 42 0 0 0 50 8 Z" fill="{{g.py}}"></path><path d="M50 50 L50 92 A42 42 0 0 0 92 50 Z" fill="{{g.pg}}"></path><path d="M50 50 L8 50 A42 42 0 0 0 50 92 Z" fill="{{g.pb}}"></path><path d="M50 4 V96 M4 50 H96" stroke="{{g.bgc}}" stroke-width="7"></path></svg>
        </sc-if>
        <sc-if value="{{g.isFan2}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 80" width="{{g.bw}}" height="{{g.bh}}" style="filter: {{g.fx}}" aria-hidden="true"><rect x="33" y="10" width="30" height="42" rx="5" transform="rotate(-13 48 70)" fill="{{g.bgc}}" stroke="{{g.ink}}" stroke-width="4"></rect><rect x="37" y="10" width="30" height="42" rx="5" transform="rotate(11 52 70)" fill="{{g.ink}}" stroke="{{g.bgc}}" stroke-width="3"></rect></svg>
        </sc-if>
        <sc-if value="{{g.isFan4}}" hint-placeholder-val="{{ false }}">
          <svg viewBox="0 0 100 80" width="{{g.bw}}" height="{{g.bh}}" style="filter: {{g.fx}}" aria-hidden="true"><rect x="36" y="10" width="28" height="40" rx="5" transform="rotate(-27 50 72)" fill="{{g.pr}}" stroke="{{g.bgc}}" stroke-width="3"></rect><rect x="36" y="10" width="28" height="40" rx="5" transform="rotate(-9 50 72)" fill="{{g.py}}" stroke="{{g.bgc}}" stroke-width="3"></rect><rect x="36" y="10" width="28" height="40" rx="5" transform="rotate(9 50 72)" fill="{{g.pg}}" stroke="{{g.bgc}}" stroke-width="3"></rect><rect x="36" y="10" width="28" height="40" rx="5" transform="rotate(27 50 72)" fill="{{g.pb}}" stroke="{{g.bgc}}" stroke-width="3"></rect></svg>
        </sc-if>
      </div>
    </sc-for>
    <sc-if value="{{showPanel}}" hint-placeholder-val="{{ false }}">
      <div style="position: absolute; inset: {{bi}}px; border-radius: {{bir}}px; border: 1px solid {{bline}}"></div>
    </sc-if>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"theme":{"editor":"enum","options":["dark","light"],"default":"dark"},"trim":{"editor":"enum","options":["neon","flat","geo","paper","comic","clay","truck","block","kolam","jaali","warli"],"default":"neon"},"faces":{"editor":"enum","options":["colour","mono"],"default":"colour"},"color":{"editor":"enum","options":["red","yellow","green","blue"],"default":"red"},"face":{"editor":"enum","options":["0","1","2","3","4","5","6","7","8","9","skip","reverse","draw2","wild","wild4","back"],"default":"7"},"w":{"editor":"int","min":40,"max":400,"default":200},"$preview":{"width":200,"height":300}}'>
class Component extends DCLogic {
  renderVals() {
    const theme = this.props.theme ?? 'dark';
    const trim = this.props.trim ?? 'neon';
    const faces = this.props.faces ?? 'colour';
    const color = this.props.color ?? 'red';
    const face = String(this.props.face ?? '7');
    const w = Number(this.props.w ?? 200);
    const h = Math.round(w * 1.5);
    const q = (n) => Math.round(n * 10) / 10;
    const dark = theme !== 'light';
    const colourful = faces === 'colour' || faces === 'colourful';
    const DARK = { red: '#FF4B4B', yellow: '#FFD12E', green: '#2EDB7F', blue: '#4C9DFF' };
    const LIGHT = { red: '#E5312F', yellow: '#F2B200', green: '#14A651', blue: '#1F6FEB' };
    const SOLID = { red: '#E8383D', yellow: '#F5B800', green: '#17A65B', blue: '#2570E8' };
    const EDGE = { red: '#A51C1C', yellow: '#946800', green: '#0B6B33', blue: '#1349A8' };
    const pal = colourful ? SOLID : dark ? DARK : LIGHT;
    // Measured font ink boxes: dh = digit ink height, s[string] = [ink centre x offset, ink centre y offset, ink width, ink height], all per 1px of font-size.
    const FM = FONT_METRICS;
    const FONTS = {
      sg: ["'Space Grotesk', system-ui, sans-serif", 700], rozha: ["'Rozha One', Georgia, serif", 400], eczar: ['Eczar, Georgia, serif', 800],
      poppins: ['Poppins, system-ui, sans-serif', 700], laila: ['Laila, Georgia, serif', 700], kalam: ['Kalam, system-ui, sans-serif', 700], baloo: ["'Baloo 2', system-ui, sans-serif", 800]
    };
    // Indian trims: plain faces (dark, light), wild/back face in the colourful set, font, accent for wild/back (dark, light).
    const INDIA = {
      truck: { mono: ['#0A0A0C', '#FFFFFF'], wild: '#141216', font: 'rozha', acc: ['#FFC21A', '#D99A00'] },
      block: { mono: ['#121A2E', '#F8F2E6'], wild: '#18223D', font: 'eczar', acc: ['#F4ECDD', '#1F3470'] },
      kolam: { mono: ['#131316', '#FFFFFF'], wild: '#19181D', font: 'poppins', acc: ['#F4F4F6', '#D6337A'] },
      jaali: { mono: ['#14110F', '#FBF8F1'], wild: '#18140F', font: 'laila', acc: ['#D4AF5A', '#A8822A'] },
      warli: { mono: ['#2A1911', '#F5EADB'], wild: '#2E1B12', font: 'kalam', acc: ['#F5EADB', '#9C4A2E'] }
    };
    const T = INDIA[trim];
    const font = T ? T.font : 'sg';
    const isBack = face === 'back';
    const isNum = /^[0-9]$/.test(face);
    const wildish = face === 'wild' || face === 'wild4';
    const coloured = !isBack && !wildish;
    const neon = trim === 'neon', flat = trim === 'flat', geo = trim === 'geo', paper = trim === 'paper', comic = trim === 'comic', clay = trim === 'clay', truck = trim === 'truck';
    let bgc;
    if (T) bgc = colourful ? (coloured ? SOLID[color] : T.wild) : T.mono[dark ? 0 : 1];
    else if (colourful) bgc = coloured ? SOLID[color] : dark ? '#0A0A0C' : '#17171B';
    else if (paper || clay) bgc = dark ? '#1C1D23' : '#FFFFFF';
    else bgc = dark ? '#0A0A0C' : '#FFFFFF';
    const ink = colourful ? '#FFFFFF' : dark ? '#F4F4F6' : '#111114';
    const lineInk = dark ? '#F4F4F6' : '#111114';
    const col = coloured ? (colourful ? '#FFFFFF' : pal[color]) : ink;
    const tint = coloured ? pal[color] : null;
    const conic = `conic-gradient(from -45deg, ${pal.red} 0 25%, ${pal.yellow} 0 50%, ${pal.green} 0 75%, ${pal.blue} 0)`;
    const neutral = dark ? '#34343C' : '#D9D9DE';
    const white = dark ? 'rgba(255,255,255,0.85)' : '#FFFFFF';
    const acc = !T ? null : colourful ? (coloured ? 'rgba(255,255,255,0.92)' : T.acc[0]) : (coloured ? pal[color] : T.acc[dark ? 0 : 1]);
    let bw = 0, edge = 'transparent', r = q(w * 0.11);
    if (neon) { bw = q(Math.max(1.5, w * 0.025)); edge = coloured ? (colourful ? white : col) : conic; }
    else if (flat) { bw = q(Math.max(2, w * 0.04)); edge = colourful ? (dark ? '#0A0A0C' : '#FFFFFF') : coloured ? col : neutral; }
    else if (geo) { bw = q(Math.max(1.5, w * 0.02)); edge = neutral; r = q(w * 0.05); }
    else if (paper) { r = q(w * 0.08); }
    else if (comic) { bw = q(Math.max(2, w * 0.035)); edge = colourful ? '#111114' : lineInk; r = q(w * 0.09); }
    else if (clay) { r = q(w * 0.16); }
    else if (truck) { bw = q(Math.max(2, w * 0.03)); edge = colourful ? '#111114' : coloured ? pal[color] : T.acc[dark ? 0 : 1]; r = q(w * 0.09); }
    else if (trim === 'block') { r = q(w * 0.06); }
    else if (trim === 'kolam') { r = q(w * 0.1); }
    else if (trim === 'jaali') { bw = q(Math.max(1, w * 0.012)); edge = acc; r = q(w * 0.07); }
    else if (trim === 'warli') { r = q(w * 0.08); }
    bw = bw ? Math.max(1, Math.round(bw)) : 0;
    const ri = Math.max(0, q(r - bw));
    const lift = dark ? `0 ${q(w * 0.04)}px ${q(w * 0.08)}px rgba(0,0,0,0.6)` : `0 ${q(w * 0.025)}px ${q(w * 0.06)}px rgba(0,0,0,0.14)`;
    let shadow = lift;
    if (neon && dark) shadow = `0 0 ${q(w * 0.1)}px ${tint ? tint + '66' : 'rgba(255,255,255,0.18)'}, ${lift}`;
    if (neon && !dark) shadow = `0 ${q(w * 0.03)}px ${q(w * 0.09)}px ${tint ? tint + '40' : 'rgba(0,0,0,0.16)'}, 0 1px 2px rgba(0,0,0,0.12)`;
    if (paper) shadow = `0 1px 0 rgba(0,0,0,0.06), 0 ${q(w * 0.03)}px ${q(w * 0.05)}px rgba(0,0,0,${dark ? 0.45 : 0.16}), 0 ${q(w * 0.08)}px ${q(w * 0.16)}px rgba(0,0,0,${dark ? 0.35 : 0.1})`;
    if (clay) shadow = `0 ${q(w * 0.05)}px ${q(w * 0.1)}px rgba(0,0,0,${dark ? 0.5 : 0.22})`;
    if (comic) shadow = 'none';
    const faceShadow = clay ? `inset 0 ${q(w * 0.03)}px ${q(w * 0.04)}px rgba(255,255,255,${colourful || !dark ? 0.45 : 0.08}), inset 0 -${q(w * 0.04)}px ${q(w * 0.06)}px rgba(0,0,0,${dark ? 0.35 : 0.16})` : 'none';
    const glowOn = neon && dark && !colourful;
    const truckShadow = colourful ? '#111114' : dark ? (color === 'yellow' && coloured ? '#FF4B4B' : '#FFC21A') : '#111114';
    const tshFor = (k, size) => glowOn ? `0 0 ${q(size * 0.078)}px ${k}AA` : truck ? `${q(Math.max(0.8, size * 0.05))}px ${q(Math.max(0.8, size * 0.05))}px 0 ${truckShadow}` : clay ? `0 ${q(w * 0.02)}px 0 rgba(0,0,0,0.18)` : paper ? '0 1px 0 rgba(0,0,0,0.08)' : 'none';
    // Outline width grows with the text size, so small and big numbers carry the same weight.
    const strokeW = (k, size) => {
      if (truck) return 0;
      if (comic) return q(Math.max(0.7, size * 0.039));
      if (colourful && coloured) return q(Math.max(0.6, size * 0.031));
      if (!colourful && !dark && coloured && k !== ink) return q(Math.max(0.5, size * 0.019));
      return 0;
    };
    const strokeC = comic ? (colourful ? '#111114' : lineInk) : EDGE[color];
    const iw = w - 2 * bw, ih = h - 2 * bw;
    const base = (kind, cx, cy, bwid, bhgt, k, snap) => ({
      x: snap ? Math.round(cx) - Math.round(bwid / 2) : q(cx - bwid / 2), y: snap ? Math.round(cy) - Math.round(bhgt / 2) : q(cy - bhgt / 2),
      bw: snap ? 2 * Math.round(bwid / 2) : q(bwid), bh: snap ? 2 * Math.round(bhgt / 2) : q(bhgt), rot: 0, fs: 0, text: '', tx: 0, ty: 0, br: 0, bsh: 'none',
      ff: FONTS[font][0], fw: FONTS[font][1], ink: k, bgc, pr: pal.red, py: pal.yellow, pg: pal.green, pb: pal.blue, tsh: 'none', stroke: '0px transparent',
      fx: glowOn ? `drop-shadow(0 0 ${q(w * 0.035)}px ${k}99)` : 'none',
      isText: kind === 'text', isBar: kind === 'bar', isSkip: kind === 'skip', isRev: kind === 'reverse', isWild: kind === 'wild', isFan2: kind === 'fan2', isFan4: kind === 'fan4'
    });
    // Text centred on (cx, cy) by its measured ink box; size = digit ink height (or ink width for the wordmark).
    const text = (str, cx, cy, inkH, k, fkey, inkW, snap) => {
      const m = FM[fkey || font], v = m.s[str];
      const fsz = inkW ? inkW / v[2] : inkH / m.dh;
      const o = base('text', cx, cy, fsz * 2.2, fsz * 2.2, k, snap);
      const sw = strokeW(k, fsz);
      const so = truck ? Math.max(0.8, fsz * 0.05) / 2 : 0;   // centre digit and hard shadow together
      return Object.assign(o, { fs: q(fsz), text: str, tx: q(-(v[0] + (m.c ? m.c[0] : 0)) * fsz - so), ty: q(-(v[1] + (m.c ? m.c[1] : 0)) * fsz - so), tsh: tshFor(k, fsz), stroke: sw ? `${sw}px ${strokeC}` : '0px transparent',
        ff: FONTS[fkey || font][0], fw: FONTS[fkey || font][1] });
    };
    // A digit, with the bar under 6 and 9; the pair is centred as one group.
    const digit = (d, cx, cy, H, k, snap) => {
      if (d !== '6' && d !== '9') return [text(d, cx, cy, H, k, null, null, snap)];
      const gap = H * 0.1, t = Math.max(1, H * 0.08), m = FM[font];
      const out = [text(d, cx, cy - (gap + t) / 2, H, k, null, null, snap)];
      const bwid = m.s[d][2] * (H / m.dh) * 0.62;
      const bar = base('bar', cx, cy - (gap + t) / 2 + H / 2 + gap + t / 2, bwid, t, k, snap);
      const sw = strokeW(k, H / m.dh);
      const parts = [];
      if (sw) parts.push(`0 0 0 ${q(sw / 2)}px ${strokeC}`);
      if (glowOn) parts.push(`0 0 ${q((H / m.dh) * 0.078)}px ${k}AA`);
      if (truck) parts.push(`${q(Math.max(0.8, H * 0.07))}px ${q(Math.max(0.8, H * 0.07))}px 0 ${truckShadow}`);
      out.push(Object.assign(bar, { br: q(t / 2), bsh: parts.length ? parts.join(', ') : 'none' }));
      return out;
    };
    // Icons drawn in a 100-unit box; ink spans 'ink' of the box, so box = wanted ink / ink.
    const icon = (kind, cx, cy, inkH, k, snap) => { const frac = { skip: 0.74, reverse: 0.69, wild: 0.84 }[kind]; const s = inkH / frac; return base(kind, cx, cy, s, s, k, snap); };
    const glyphs = [];
    // Shared grid (fractions of card width, measured from the outer edge): margin m, cell c.
    const M = w * 0.08, C = w * 0.2;
    const cell0 = M - bw + C / 2;                       // centre of the top-left cell, face coordinates
    const ccx = iw / 2, ccy = ih / 2;
    const H = w * 0.46, HI = w * 0.13;                  // big digit ink height, corner digit ink height
    if (!isBack) {
      if (isNum) glyphs.push(...digit(face, ccx, ccy, H, col));
      else if (face === 'skip' || face === 'reverse') glyphs.push(icon(face, ccx, ccy, face === 'skip' ? w * 0.5 : H, col));
      else if (face === 'wild') glyphs.push(icon('wild', ccx, ccy, w * 0.5, col));
      else {
        const fb = FAN_BOXES[face === 'draw2' ? 'fan2' : 'fan4'];
        const fw2 = w * 0.5, k = fw2 / 100, fanH = (fb[3] - fb[1]) * k, Ht = w * 0.2, gap = w * 0.06;
        const top = ccy - (fanH + gap + Ht) / 2;
        const fan = base(face === 'draw2' ? 'fan2' : 'fan4', 0, 0, fw2, fw2 * 0.8, col);
        fan.x = q(ccx - ((fb[0] + fb[2]) / 2) * k); fan.y = q(top - fb[1] * k);
        glyphs.push(fan, text(face === 'draw2' ? '+2' : '+4', ccx, top + fanH + gap + Ht / 2, Ht, face === 'draw2' ? col : ink));
      }
      const idx = [];
      if (isNum) idx.push(...digit(face, cell0, cell0, HI, col, true));
      else if (face === 'draw2' || face === 'wild4') idx.push(text(face === 'draw2' ? '+2' : '+4', cell0, cell0, HI * 0.8, face === 'draw2' ? col : ink, null, null, true));
      else if (face === 'wild') idx.push(icon('wild', cell0, cell0, HI * 1.08, col, true));
      else idx.push(icon(face, cell0, cell0, face === 'skip' ? HI * 1.08 : HI, col, true));
      // Top-left index, and the same turned 180 degrees about the card centre.
      for (const g of idx) {
        g.rot = 0.01;   // same rasterisation path as the turned copy
        glyphs.push(g);
        glyphs.push(Object.assign({}, g, { x: q(iw - g.x - g.bw), y: q(ih - g.y - g.bh), rot: 180 }));
      }
    } else {
      // Back: disc and wordmark, centred as one group.
      const disc = w * 0.3, gap = w * 0.05, bkey = T ? font : 'baloo', ww = w * 0.56;
      const m = FM[bkey], wh = (ww / m.s.Kalesh[2]) * m.s.Kalesh[3];
      const top = ccy - (disc * 0.84 + gap + wh) / 2;
      const d = base('wild', ccx, top + disc * 0.42, disc, disc, ink);
      glyphs.push(d, text('Kalesh', ccx, top + disc * 0.84 + gap + wh / 2, 0, ink, bkey, ww));
    }
    // Frames of the Indian trims, all inside the margin.
    const lw = q(Math.max(1, w * 0.009));
    const fr = (i, b) => ({ i: q(Math.max(0, w * i - bw)), b, r: q(Math.max(2, ri - (w * i - bw))) });
    let frames = [];
    if (trim === 'truck') frames = [fr(0.05, `${q(Math.max(1.5, w * 0.016))}px solid ${acc}`)];
    if (trim === 'block') frames = [fr(0.03, `${lw}px solid ${acc}`), fr(0.044, `${q(Math.max(2, w * 0.018))}px dotted ${acc}`), fr(0.066, `${lw}px solid ${acc}`)];
    if (trim === 'kolam') frames = [fr(0.04, `${q(Math.max(2, w * 0.022))}px dotted ${acc}`)];
    if (trim === 'jaali') frames = [fr(0.035, `${lw}px solid ${acc}`), fr(0.055, `${q(Math.max(0.8, w * 0.005))}px solid ${acc}`)];
    if (trim === 'warli') frames = [fr(0.04, `${lw}px solid ${acc}`), fr(0.06, `${lw}px dashed ${acc}`)];
    // Corner art: top-right cell, and the same turned 180 degrees in the bottom-left cell.
    const motifs = [];
    if (T) {
      const s = q(C);
      const m2 = truck ? (colourful ? (coloured ? (color === 'yellow' ? '#E8383D' : '#FFD23F') : '#E8383D') : (dark ? '#F4F4F6' : '#111114')) : acc;
      const mo = { s, m1: acc, m2, c: bgc, lw: q(Math.max(0.8, w * 0.007)), st: q(Math.max(4, w * 0.04)),
        isFlower: trim === 'truck', isKolam: trim === 'kolam', isPaisley: trim === 'block', isWarli: trim === 'warli', isLattice: trim === 'jaali' };
      const cs = 2 * Math.round(C / 2), x = Math.round(iw - (M - bw) - C), y = Math.round(M - bw);
      mo.s = cs;
      motifs.push(Object.assign({}, mo, { x, y, rot: 0 }), Object.assign({}, mo, { x: iw - x - cs, y: ih - y - cs, rot: 180 }));
    }
    const geos = [];
    if (geo && !isBack) {
      const s = q(w * 0.3), fill = coloured ? (colourful ? '#FFFFFF' : col) : conic;
      geos.push({ x: q(iw - s), y: 0, s, rot: 0, fill }, { x: 0, y: q(ih - s), s, rot: 180, fill });
    }
    const dots = [];
    if (comic && !isBack) {
      const dw = q(w * 0.5), dh = q(w * 0.45), dcol = colourful ? 'rgba(0,0,0,0.35)' : coloured ? col : lineInk, ds = q(w * 0.07);
      dots.push({ x: q(iw - dw), y: 0, w: dw, h: dh, rot: 0, col: dcol, ds }, { x: 0, y: q(ih - dh), w: dw, h: dh, rot: 180, col: dcol, ds });
    }
    return {
      w, h, r, ri, bw, edge, shadow, bgc, faceShadow, glyphs, frames, motifs, geos, dots,
      showPaper: paper, pi: q(w * 0.05), pir: q(Math.max(2, r - w * 0.03)), pshadow: `0 ${q(w * 0.012)}px ${q(w * 0.03)}px rgba(0,0,0,${dark ? 0.5 : 0.18})`,
      showPanel: isBack && !T, bi: q(w * 0.06 - bw), bir: q(Math.max(2, r - w * 0.06)), bline: colourful || dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'
    };
  }
}
</script>
</body>
</html>
'''
html = (TEMPLATE.replace('FLOWER', flower).replace('KOLAM', kolam).replace('PAISLEY', paisley).replace('WARLI', warli)
        .replace('FONT_METRICS', json.dumps(FM, separators=(',', ':'))).replace('FAN_BOXES', json.dumps(FANS, separators=(',', ':'))))
OUT.write_text(html)
print(len(html))
