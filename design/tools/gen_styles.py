# Writes every room art style artboard (dark and light) from one table layout.
import json, pathlib

OUT = pathlib.Path('scratch/kalesh-canvas/project')

TEMPLATE = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{TITLE}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Inter:wght@500;600&family=Space+Grotesk:wght@600;700&family=Rozha+One&family=Eczar:wght@700;800&family=Poppins:wght@600;700&family=Laila:wght@600;700&family=Kalam:wght@700&display=swap">
<style>
body{margin:0}
</style>
</helmet>
<div style="position: relative; width: 1440px; height: 900px; overflow: hidden; background: {ROOT_BG}; font-family: Inter, system-ui, sans-serif">
  <div aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">
{SCENE}
  </div>
  <div style="position: absolute; left: 210px; top: 196px; width: 1020px; height: 420px; box-sizing: border-box; {TABLE_STYLE}">
{TABLE_INNER}
  </div>
  <svg aria-hidden="true" viewBox="0 0 1440 900" width="1440" height="900" style="position: absolute; left: 0; top: 0; pointer-events: none">
    <path d="M520 323 A240 150 0 0 1 920 323" fill="none" stroke="{RING}" stroke-width="3" stroke-linecap="round" stroke-dasharray="{DASH}"></path>
    <path d="M916 307 L920 323 L904 320" fill="none" stroke="{RING}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
    <path d="M920 489 A240 150 0 0 1 520 489" fill="none" stroke="{RING}" stroke-width="3" stroke-linecap="round" stroke-dasharray="{DASH}"></path>
    <path d="M524 505 L520 489 L536 492" fill="none" stroke="{RING}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>
  <sc-for list="{{seats}}" as="s" hint-placeholder-count="3">
    <div style="position: absolute; left: {{s.fx}}px; top: {{s.fy}}px; width: 0; height: 0; transform: rotate({{s.fanRot}}deg)">
      <sc-for list="{{s.fan}}" as="f" hint-placeholder-count="5">
        <div style="position: absolute; left: -23px; top: -69px; width: 46px; height: 69px; transform: rotate({{f.rot}}deg); transform-origin: 50% 100%"><dc-import name="Card" theme="{{f.theme}}" trim="{{f.trim}}" faces="{{f.faces}}" face="back" w="46" hint-size="46px,69px"></dc-import></div>
      </sc-for>
    </div>
    <div style="position: absolute; left: {{s.ax}}px; top: {{s.ay}}px; width: 76px; display: flex; flex-direction: column; align-items: center; gap: 6px">
      <span style="padding: 3px 12px; border-radius: 999px; background: {NAME_BG}; color: {NAME_FG}; font-weight: 600; font-size: 14px; line-height: 20px; white-space: nowrap; border: {NAME_BORDER}">{{s.name}}</span>
      <div style="position: relative; width: 76px; height: 76px">
        <div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: {{s.avR}}; background: {{s.avBg}}; border: {{s.avBw}}px solid {{s.avBc}}; box-shadow: {{s.avShadow}}; clip-path: {{s.avClip}}; display: flex; align-items: center; justify-content: center; padding-top: {{s.facePad}}px">
          <svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true"><circle cx="13" cy="17" r="5" fill="{{s.eye}}"></circle><circle cx="27" cy="17" r="5" fill="{{s.eye}}"></circle><circle cx="{{s.px1}}" cy="{{s.py}}" r="2.4" fill="{{s.pupil}}"></circle><circle cx="{{s.px2}}" cy="{{s.py}}" r="2.4" fill="{{s.pupil}}"></circle><path d="{{s.mouth}}" fill="none" stroke="{{s.mouthC}}" stroke-width="2.6" stroke-linecap="round"></path></svg>
        </div>
        <span style="position: absolute; right: -6px; bottom: -4px; min-width: 28px; height: 28px; border-radius: 14px; background: {BADGE_BG}; color: {BADGE_FG}; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.3)">{{s.count}}</span>
      </div>
    </div>
  </sc-for>
  <div style="position: absolute; left: 584px; top: 318px; width: 124px; height: 185px">
    <div style="position: absolute; left: 6px; top: 8px"><dc-import name="Card" theme="{{theme}}" trim="{{trim}}" faces="{{faces}}" face="back" w="118" hint-size="118px,177px"></dc-import></div>
    <div style="position: absolute; left: 3px; top: 4px"><dc-import name="Card" theme="{{theme}}" trim="{{trim}}" faces="{{faces}}" face="back" w="118" hint-size="118px,177px"></dc-import></div>
    <div style="position: absolute; left: 0; top: 0"><dc-import name="Card" theme="{{theme}}" trim="{{trim}}" faces="{{faces}}" face="back" w="118" hint-size="118px,177px"></dc-import></div>
    <span style="position: absolute; left: 34px; top: 172px; width: 52px; text-align: center; padding: 3px 0; border-radius: 999px; background: {PILL_BG}; color: {PILL_FG}; font-size: 13px; font-weight: 600; border: 1px solid {PILL_BORDER}">64</span>
  </div>
  <div style="position: absolute; left: 738px; top: 318px; width: 118px; height: 177px">
    <div style="position: absolute; left: 0; top: 0; transform: rotate(-10deg)"><dc-import name="Card" theme="{{theme}}" trim="{{trim}}" faces="{{faces}}" color="blue" face="7" w="118" hint-size="118px,177px"></dc-import></div>
    <div style="position: absolute; left: 0; top: 0; transform: rotate(8deg)"><dc-import name="Card" theme="{{theme}}" trim="{{trim}}" faces="{{faces}}" color="yellow" face="3" w="118" hint-size="118px,177px"></dc-import></div>
    <div style="position: absolute; left: 0; top: 0; transform: rotate(-2deg)"><dc-import name="Card" theme="{{theme}}" trim="{{trim}}" faces="{{faces}}" color="green" face="7" w="118" hint-size="118px,177px"></dc-import></div>
  </div>
  <div style="position: absolute; left: 28px; right: 28px; top: 20px; display: flex; justify-content: space-between; align-items: center">
    <span style="{WORD_FONT}; font-size: 34px; line-height: 1; color: {WORD}; text-shadow: {WORD_GLOW}">Kalesh</span>
    <div style="display: flex; gap: 8px">
      <button type="button" style="height: 44px; padding: 0 18px; border-radius: {BTN_R}; border: {PILL_BW} solid {PILL_BORDER}; background: {PILL_BG}; box-shadow: {PILL_SHADOW}; color: {PILL_FG}; font: 600 15px Inter, system-ui, sans-serif; cursor: pointer">Log</button>
      <button type="button" style="height: 44px; padding: 0 18px; border-radius: {BTN_R}; border: {PILL_BW} solid {PILL_BORDER}; background: {PILL_BG}; box-shadow: {PILL_SHADOW}; color: {PILL_FG}; font: 600 15px Inter, system-ui, sans-serif; cursor: pointer">Sound</button>
      <button type="button" style="height: 44px; padding: 0 20px; border-radius: {BTN_R}; border: 0; background: {LEAVE_BG}; color: {LEAVE_FG}; font: 600 15px Inter, system-ui, sans-serif; cursor: pointer">Leave</button>
    </div>
  </div>
  <div style="position: absolute; left: 0; right: 0; top: 622px; display: flex; justify-content: center; align-items: center; gap: 12px">
    <div style="display: flex; align-items: center; gap: 10px; height: 44px; box-sizing: border-box; padding: 0 20px 0 7px; border-radius: {BTN_R}; background: {PROMPT_BG}; color: {PROMPT_FG}; border: {PROMPT_BORDER}; font-weight: 600; font-size: 16px">
      <span style="width: 30px; height: 30px; border-radius: 50%; background: conic-gradient({PROMPT_FG} 0 72%, rgba(128,128,128,0.25) 0); display: flex; align-items: center; justify-content: center"><span style="width: 22px; height: 22px; border-radius: 50%; background: {PROMPT_BG}; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700">22</span></span>
      <span>Your turn</span>
    </div>
    <button type="button" style="height: 44px; padding: 0 24px; border-radius: {BTN_R}; border: {PILL_BW} solid {PILL_BORDER}; background: {PILL_BG}; box-shadow: {PILL_SHADOW}; color: {PILL_FG}; font: 600 16px Inter, system-ui, sans-serif; cursor: pointer">Draw</button>
  </div>
  <sc-for list="{{hand}}" as="c" hint-placeholder-count="8">
    <div style="position: absolute; left: {{c.x}}px; top: {{c.y}}px; width: 118px; height: 177px; border-radius: 13px; transform: rotate({{c.rot}}deg); transform-origin: 50% 150%; box-shadow: {{c.glow}}"><dc-import name="Card" theme="{{c.theme}}" trim="{{c.trim}}" faces="{{c.faces}}" color="{{c.color}}" face="{{c.face}}" w="118" hint-size="118px,177px"></dc-import></div>
  </sc-for>
  <div style="position: absolute; left: 28px; bottom: 28px; display: flex; align-items: center; gap: 10px; height: 40px; padding: 0 16px; border-radius: {BTN_R}; background: {PILL_BG}; box-shadow: {PILL_SHADOW}; color: {PILL_FG}; border: {PILL_BW} solid {PILL_BORDER}; font-size: 14px; font-weight: 500">
    <span style="width: 10px; height: 10px; border-radius: 50%; background: {PINK}"></span>
    <span>Pinky played Green 7</span>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"cards":{"editor":"enum","options":["neon","colourful"],"default":"{CARDS}"},"$preview":{"width":1440,"height":900}}'>
class Component extends DCLogic {
  renderVals() {
    const theme = '{THEME}';
    const trim = '{TRIM}';
    const faces = (this.props.cards ?? '{CARDS}') === 'colourful' ? 'colour' : 'mono';
    const spec = [['red', '7', 1], ['yellow', '2', 0], ['green', 'skip', 1], ['blue', '9', 0], ['red', 'wild', 1], ['red', 'draw2', 0], ['red', 'wild4', 1], ['yellow', 'reverse', 0]];
    const n = spec.length;
    const hand = spec.map(([color, face, ok], i) => {
      const k = i - (n - 1) / 2;
      return { theme, trim, faces, color, face, x: Math.round(339 + i * 92), y: Math.round(694 + k * k * 2.2 - (ok ? 20 : 0)), rot: Math.round(k * 32) / 10, glow: ok ? '{GLOW}' : 'none' };
    });
    const fan = (count) => {
      const m = Math.min(count, 6);
      return Array.from({ length: m }, (_, i) => ({ theme, trim, faces, rot: Math.round((i - (m - 1) / 2) * 11) }));
    };
    const av = {AVATAR};
    const seat = (base, i) => Object.assign(base, av(base.hue, i));
    const seats = [
      seat({ name: 'Pinky', hue: '{PINK}', count: 5, ax: 92, ay: 330, fx: 156, fy: 404, fanRot: 90, px1: 15, px2: 29, py: 17, mouth: 'M13 27 Q20 32 27 27', fan: fan(5) }, 0),
      seat({ name: 'Golu', hue: '{VIOLET}', count: 7, ax: 682, ay: 58, fx: 720, fy: 150, fanRot: 180, px1: 13, px2: 27, py: 19, mouth: 'M17.5 27.5 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0', fan: fan(7) }, 1),
      seat({ name: 'Chintu', hue: '{ORANGE}', count: 3, ax: 1272, ay: 330, fx: 1284, fy: 404, fanRot: -90, px1: 11, px2: 25, py: 17, mouth: 'M14 28 Q22 30 27 25', fan: fan(3) }, 2)
    ];
    return { theme, trim, faces, hand, seats };
  }
}
</script>
</body>
</html>
'''

DARK_SEATS = dict(PINK='#FF5FA2', VIOLET='#A47BFF', ORANGE='#FF9142')
LIGHT_SEATS = dict(PINK='#E23D8B', VIOLET='#7C4DFF', ORANGE='#EE7417')

# Avatar styles: a JS function (hue, seatIndex) -> fields.
AV_NEON = lambda bg: "(hue) => ({ avR: '50%', avBg: 'BGC', avBw: 3, avBc: hue, avShadow: `0 0 16px ${hue}88, inset 0 0 12px ${hue}44`, avClip: 'none', facePad: 0, eye: hue, pupil: 'BGC', mouthC: hue })".replace('BGC', bg)
AV_FLAT = "(hue) => ({ avR: '50%', avBg: hue, avBw: 0, avBc: hue, avShadow: 'none', avClip: 'none', facePad: 0, eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })"
AV_GEO = ("(hue, i) => ({ avR: ['50%', '10px', '0'][i], avBg: hue, avBw: 0, avBc: hue, avShadow: 'none', "
          "avClip: ['none', 'none', 'polygon(50% 2%, 98% 94%, 2% 94%)'][i], facePad: [0, 0, 22][i], "
          "eye: '#FFFFFF', pupil: '#141418', mouthC: '#141418' })")

def bauhaus_scene(c, ink):
    return f'''    <div style="position: absolute; left: 1220px; top: 680px; width: 440px; height: 440px; border-radius: 50%; background: {c['yellow']}"></div>
    <div style="position: absolute; left: 1350px; top: 110px; width: 180px; height: 180px; border-radius: 50%; background: {c['blue']}"></div>
    <div style="position: absolute; left: 40px; top: 150px; width: 100px; height: 100px; border-radius: 50%; background: {c['green']}"></div>
    <svg viewBox="0 0 120 110" width="120" height="110" style="position: absolute; left: 40px; top: 560px"><polygon points="60,0 120,110 0,110" fill="{c['red']}"></polygon></svg>
    <div style="position: absolute; left: 40px; top: 700px; width: 240px; height: 6px; background: {ink}"></div>
    <div style="position: absolute; left: 1330px; top: 480px; width: 6px; height: 170px; background: {ink}"></div>'''

DARK_PAL = dict(red='#FF4B4B', yellow='#FFD12E', green='#2EDB7F', blue='#4C9DFF')
LIGHT_PAL = dict(red='#E5312F', yellow='#F2B200', green='#14A651', blue='#1F6FEB')

STYLES = {
  'NeonDark': dict(TITLE='Kalesh style: Neon Line, dark', THEME='dark', TRIM='neon', **DARK_SEATS,
    ROOT_BG='radial-gradient(ellipse 1200px 760px at 50% 45%, #111217 0%, #060607 70%)',
    SCENE='    <div style="position: absolute; left: 160px; top: 150px; width: 1120px; height: 520px; background: radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.05), rgba(255,255,255,0) 65%)"></div>',
    TABLE_STYLE='border-radius: 210px; border: 2px solid rgba(255,255,255,0.88); background: rgba(255,255,255,0.015); box-shadow: 0 0 22px rgba(255,255,255,0.16), inset 0 0 22px rgba(255,255,255,0.07)',
    TABLE_INNER='    <div style="position: absolute; inset: 18px; border-radius: 190px; border: 1px solid rgba(255,255,255,0.16)"></div>',
    WORD='#FFFFFF', WORD_GLOW='0 0 14px rgba(255,255,255,0.35)', BTN_R='999px', PILL_BW='1.5px',
    PILL_BG='transparent', PILL_FG='#F2F2F4', PILL_BORDER='rgba(255,255,255,0.4)', LEAVE_BG='#FFFFFF', LEAVE_FG='#0A0A0C',
    PROMPT_BG='#FFFFFF', PROMPT_FG='#0A0A0C', NAME_BG='#0A0A0C', NAME_FG='#F2F2F4', BADGE_BG='#FFFFFF', BADGE_FG='#0A0A0C',
    RING='rgba(255,255,255,0.6)', DASH='2 10', GLOW='0 0 0 2px #FFFFFF, 0 0 22px rgba(255,255,255,0.35)', AVATAR=AV_NEON('#0A0A0C')),
  'NeonLight': dict(TITLE='Kalesh style: Neon Line, light', THEME='light', TRIM='neon', **LIGHT_SEATS,
    ROOT_BG='#FFFFFF', SCENE='',
    TABLE_STYLE='border-radius: 210px; border: 2px solid #121214; background: #F2F2F0; box-shadow: 0 24px 60px rgba(0,0,0,0.07)',
    TABLE_INNER='    <div style="position: absolute; inset: 18px; border-radius: 190px; border: 1px solid rgba(0,0,0,0.12)"></div>',
    WORD='#121214', WORD_GLOW='none', BTN_R='999px', PILL_BW='1.5px',
    PILL_BG='#FFFFFF', PILL_FG='#121214', PILL_BORDER='rgba(0,0,0,0.25)', LEAVE_BG='#121214', LEAVE_FG='#FFFFFF',
    PROMPT_BG='#121214', PROMPT_FG='#FFFFFF', NAME_BG='#FFFFFF', NAME_FG='#121214', BADGE_BG='#121214', BADGE_FG='#FFFFFF',
    RING='rgba(0,0,0,0.4)', DASH='2 10', GLOW='0 0 0 2px #121214, 0 10px 24px rgba(0,0,0,0.18)', AVATAR=AV_NEON('#FFFFFF')),
  'FlatDark': dict(TITLE='Kalesh style: Flat Mono, dark', THEME='dark', TRIM='flat', **DARK_SEATS,
    ROOT_BG='#0E0E10', SCENE='',
    TABLE_STYLE='border-radius: 44px; background: #1A1A1E', TABLE_INNER='',
    WORD='#F2F2F4', WORD_GLOW='none', BTN_R='14px', PILL_BW='0px',
    PILL_BG='#1E1E23', PILL_FG='#F2F2F4', PILL_BORDER='transparent', LEAVE_BG='#F2F2F4', LEAVE_FG='#0E0E10',
    PROMPT_BG='#F2F2F4', PROMPT_FG='#0E0E10', NAME_BG='#1E1E23', NAME_FG='#F2F2F4', BADGE_BG='#F2F2F4', BADGE_FG='#0E0E10',
    RING='rgba(255,255,255,0.25)', DASH='none', GLOW='0 0 0 3px #F2F2F4', AVATAR=AV_FLAT),
  'FlatLight': dict(TITLE='Kalesh style: Flat Mono, light', THEME='light', TRIM='flat', **LIGHT_SEATS,
    ROOT_BG='#FFFFFF', SCENE='',
    TABLE_STYLE='border-radius: 44px; background: #F0F0F2', TABLE_INNER='',
    WORD='#111114', WORD_GLOW='none', BTN_R='14px', PILL_BW='0px',
    PILL_BG='#F0F0F2', PILL_FG='#111114', PILL_BORDER='transparent', LEAVE_BG='#111114', LEAVE_FG='#FFFFFF',
    PROMPT_BG='#111114', PROMPT_FG='#FFFFFF', NAME_BG='#F0F0F2', NAME_FG='#111114', BADGE_BG='#111114', BADGE_FG='#FFFFFF',
    RING='rgba(0,0,0,0.22)', DASH='none', GLOW='0 0 0 3px #111114', AVATAR=AV_FLAT),
  'BauhausDark': dict(TITLE='Kalesh style: Bauhaus, dark', THEME='dark', TRIM='geo', **DARK_SEATS,
    ROOT_BG='#111113', SCENE=bauhaus_scene(DARK_PAL, '#F2EFE8'),
    TABLE_STYLE='border-radius: 0; border: 4px solid #F2EFE8; background: #1B1B1F', TABLE_INNER='',
    WORD='#F2EFE8', WORD_GLOW='none', BTN_R='0', PILL_BW='2px',
    PILL_BG='#111113', PILL_FG='#F2EFE8', PILL_BORDER='#F2EFE8', LEAVE_BG='#F2EFE8', LEAVE_FG='#111113',
    PROMPT_BG='#FFD12E', PROMPT_FG='#111113', NAME_BG='#111113', NAME_FG='#F2EFE8', BADGE_BG='#F2EFE8', BADGE_FG='#111113',
    RING='rgba(242,239,232,0.55)', DASH='none', GLOW='0 0 0 3px #FFD12E', AVATAR=AV_GEO),
  'BauhausLight': dict(TITLE='Kalesh style: Bauhaus, light', THEME='light', TRIM='geo', **LIGHT_SEATS,
    ROOT_BG='#F4EFE6', SCENE=bauhaus_scene(LIGHT_PAL, '#111113'),
    TABLE_STYLE='border-radius: 0; border: 4px solid #111113; background: #FFFFFF', TABLE_INNER='',
    WORD='#111113', WORD_GLOW='none', BTN_R='0', PILL_BW='2px',
    PILL_BG='#FFFFFF', PILL_FG='#111113', PILL_BORDER='#111113', LEAVE_BG='#111113', LEAVE_FG='#F4EFE6',
    PROMPT_BG='#F2B200', PROMPT_FG='#111113', NAME_BG='#FFFFFF', NAME_FG='#111113', BADGE_BG='#111113', BADGE_FG='#FFFFFF',
    RING='rgba(17,17,19,0.5)', DASH='none', GLOW='0 0 0 3px #111113', AVATAR=AV_GEO),
}

exec(open('scratch/kalesh/styles_extra.py').read())
exec(open('scratch/kalesh/styles_india.py').read())
for v in STYLES.values():
    v.setdefault('NAME_BORDER', '2px solid {{s.hue}}'); v.setdefault('PROMPT_BORDER', 'none'); v.setdefault('PILL_SHADOW', 'none'); v['CARDS'] = 'colourful'; v.setdefault('WORD_FONT', "font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 800")

KEYS = ['TITLE', 'THEME', 'TRIM', 'ROOT_BG', 'SCENE', 'TABLE_STYLE', 'TABLE_INNER', 'WORD', 'WORD_GLOW', 'BTN_R', 'PILL_BW',
        'PILL_BG', 'PILL_FG', 'PILL_BORDER', 'LEAVE_BG', 'LEAVE_FG', 'PROMPT_BG', 'PROMPT_FG', 'NAME_BG', 'NAME_FG',
        'BADGE_BG', 'BADGE_FG', 'RING', 'DASH', 'GLOW', 'AVATAR', 'PINK', 'VIOLET', 'ORANGE', 'NAME_BORDER', 'PROMPT_BORDER', 'PILL_SHADOW', 'CARDS', 'WORD_FONT']
for name, v in STYLES.items():
    html = TEMPLATE
    for k in KEYS:
        html = html.replace('{' + k + '}', v[k])
    import re
    left = re.findall(r'\{[A-Z_]{3,}\}', html)
    assert not left, (name, left)
    (OUT / f'{name}.dc.html').write_text(html)
    print(name, len(html))
