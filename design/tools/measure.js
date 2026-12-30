// Measures ink boxes of every card string in every card font, as fractions of font-size, for a CSS box with line-height 1.
const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_CORE);
const FONTS = {
  sg: ["700", "'Space Grotesk'"], rozha: ["400", "'Rozha One'"], eczar: ["800", "Eczar"], poppins: ["700", "Poppins"],
  laila: ["700", "Laila"], kalam: ["700", "Kalam"], baloo: ["800", "'Baloo 2'"],
};
const STR = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', '+4', 'Kalesh'];
(async () => {
  const br = await chromium.launch({ executablePath: process.env.CHROME });
  const p = await br.newPage();
  await p.setContent('<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Space+Grotesk:wght@600;700&family=Rozha+One&family=Eczar:wght@700;800&family=Poppins:wght@600;700&family=Laila:wght@600;700&family=Kalam:wght@700&display=swap"></head><body></body></html>', { waitUntil: 'networkidle' });
  const out = await p.evaluate(async ({ FONTS, STR }) => {
    const res = {};
    const c = document.createElement('canvas').getContext('2d');
    for (const [k, [wt, fam]] of Object.entries(FONTS)) {
      const spec = `${wt} 1000px ${fam}`;
      await document.fonts.load(spec, STR.join(''));
      if (!document.fonts.check(spec, '0')) { res[k] = 'NOT LOADED'; continue; }
      c.font = spec;
      res[k] = {};
      for (const s of STR) {
        const m = c.measureText(s);
        const A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent;
        const base = (1000 - (A + D)) / 2 + A;              // baseline from top of the 1em line box
        const inkCy = base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        const inkCx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
        const r = (v) => Math.round(v) / 1000;
        res[k][s] = [r(inkCx - m.width / 2), r(inkCy - 500), r(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), r(m.actualBoundingBoxLeft + m.actualBoundingBoxRight)];
      }
    }
    return res;
  }, { FONTS, STR });
  fs.writeFileSync('font-metrics.json', JSON.stringify(out));
  for (const [k, v] of Object.entries(out)) console.log(k, typeof v === 'string' ? v : Object.entries(v).map(([s, a]) => `${s}:${a.join('/')}`).join('  '));
  await br.close();
})();
