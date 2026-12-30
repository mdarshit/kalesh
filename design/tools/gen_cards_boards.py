# Writes Main.dc.html (card faces) and Trims.dc.html (every room style's card trim).
import pathlib
OUT = pathlib.Path('scratch/kalesh-canvas/project')
HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>TITLE</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap">
<style>
body{margin:0}
</style>
</helmet>
'''
def strip(bg, fg, sub, name, note, theme, trim, faces, w, label_w=150, listname='cards'):
    return f'''  <div style="display: flex; align-items: center; gap: 24px; padding: 24px 28px; border-radius: 20px; background: {bg}">
    <div style="width: {label_w}px; flex-shrink: 0; display: flex; flex-direction: column; gap: 6px">
      <span style="font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 700; font-size: 24px; line-height: 1.1; color: {fg}">{name}</span>
      <span style="font-size: 14px; color: {sub}">{note}</span>
    </div>
    <div style="display: flex; gap: 12px; align-items: center">
      <sc-for list="{{{{{listname}}}}}" as="card" hint-placeholder-count="10">
        <dc-import name="Card" theme="{theme}" trim="{trim}" faces="{faces}" color="{{{{card.color}}}}" face="{{{{card.face}}}}" w="{w}" hint-size="{w}px,{int(w * 1.5)}px"></dc-import>
      </sc-for>
    </div>
  </div>
'''
D = ('#050506', '#F3F3F5', '#A9A9B2'); L = ('#F2F2F0', '#111114', '#55555E')
SET = "[['red', '7'], ['yellow', '4'], ['green', '9'], ['blue', '6'], ['green', 'skip'], ['blue', 'reverse'], ['red', 'draw2'], ['red', 'wild'], ['red', 'wild4'], ['red', 'back']]"
rows = [(*D, 'Colourful', 'Dark theme (default)', 'dark', 'neon', 'colour'), (*L, 'Colourful', 'Light theme (default)', 'light', 'neon', 'colour'),
        (*D, 'Neon', 'Dark theme', 'dark', 'neon', 'mono'), (*L, 'Neon', 'Light theme', 'light', 'neon', 'mono')]
main = HEAD.replace('TITLE', 'Kalesh cards') + '''<div style="width: 1440px; height: 1030px; box-sizing: border-box; padding: 48px; background: #1B1C21; font-family: Inter, system-ui, sans-serif; display: flex; flex-direction: column; gap: 22px">
  <h1 style="margin: 0 0 4px; font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 800; font-size: 44px; line-height: 1; color: #F3F3F5">Cards</h1>
''' + ''.join(strip(*r, 100) for r in rows) + '''</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":1030}}'>
class Component extends DCLogic {
  renderVals() {
    const set = ''' + SET + ''';
    return { cards: set.map(([color, face]) => ({ color, face })) };
  }
}
</script>
</body>
</html>
'''
(OUT / 'Main.dc.html').write_text(main)

TRIMS = [('neon', 'Neon Line'), ('flat', 'Flat Mono'), ('geo', 'Bauhaus'), ('paper', 'Paper Cut'), ('comic', 'Comic'), ('clay', 'Soft Clay'),
         ('truck', 'Truck Art'), ('block', 'Block Print'), ('kolam', 'Kolam'), ('jaali', 'Jaali'), ('warli', 'Warli')]
row = '''  <div style="display: flex; align-items: center; gap: 20px">
    <div style="width: 150px; flex-shrink: 0; font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 700; font-size: 24px; line-height: 1.1; color: #F3F3F5">NAME</div>
    <div style="display: flex; gap: 10px; align-items: center; padding: 18px 20px; border-radius: 16px; background: #050506">
      <sc-for list="{{cards}}" as="card" hint-placeholder-count="6">
        <dc-import name="Card" theme="dark" trim="TRIM" faces="{{faces}}" color="{{card.color}}" face="{{card.face}}" w="84" hint-size="84px,126px"></dc-import>
      </sc-for>
    </div>
    <div style="display: flex; gap: 10px; align-items: center; padding: 18px 20px; border-radius: 16px; background: #F2F2F0">
      <sc-for list="{{cards}}" as="card" hint-placeholder-count="6">
        <dc-import name="Card" theme="light" trim="TRIM" faces="{{faces}}" color="{{card.color}}" face="{{card.face}}" w="84" hint-size="84px,126px"></dc-import>
      </sc-for>
    </div>
  </div>
'''
H = 140 + len(TRIMS) * 176
trims = HEAD.replace('TITLE', 'Kalesh card trims') + f'''<div style="width: 1440px; height: {H}px; box-sizing: border-box; padding: 48px; background: #1B1C21; font-family: Inter, system-ui, sans-serif; display: flex; flex-direction: column; gap: 14px">
  <h1 style="margin: 0 0 8px; font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 800; font-size: 44px; line-height: 1; color: #F3F3F5">Each style's cards</h1>
''' + ''.join(row.replace('NAME', n).replace('TRIM', t) for t, n in TRIMS) + '''</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"cards":{"editor":"enum","options":["colourful","neon"],"default":"colourful"},"$preview":{"width":1440,"height":''' + str(H) + '''}}'>
class Component extends DCLogic {
  renderVals() {
    const set = [['red', '7'], ['yellow', '2'], ['green', 'skip'], ['blue', 'draw2'], ['red', 'wild4'], ['red', 'back']];
    const faces = (this.props.cards ?? 'colourful') === 'neon' ? 'mono' : 'colour';
    return { faces, cards: set.map(([color, face]) => ({ color, face })) };
  }
}
</script>
</body>
</html>
'''
(OUT / 'Trims.dc.html').write_text(trims)
print('Trims height', H)
