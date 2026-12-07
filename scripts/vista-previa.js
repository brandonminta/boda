// Genera la imagen que WhatsApp muestra al compartir el enlace (1200×630).
// Foto del anillo + panel verde oliva con nombres y fecha.
// Uso: npm run vista-previa   (necesita internet para cargar las fuentes)
const path = require('path');
const { chromium } = require('playwright');

const IMG = path.join(__dirname, '..', 'docs', 'assets', 'img');
const foto = 'data:image/webp;base64,' + require('fs').readFileSync(path.join(IMG, 'anillo.webp')).toString('base64');

const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@1,6..96,400;1,6..96,500&family=EB+Garamond:ital@0;1&family=Marcellus&display=block" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; display: grid; grid-template-columns: 540px 1fr; background: #4B5535; overflow: hidden; }
  .foto { position: relative; background: url("${foto}") 20% 42% / 150% auto no-repeat; filter: sepia(.2) saturate(.82) contrast(.9) brightness(1.05) hue-rotate(-6deg); }
  .foto::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent 70%, rgba(75,85,53,.55)); }
  .panel {
    display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    color: #F8F4EC; padding: 0 50px;
    background: radial-gradient(80% 60% at 50% 0%, rgba(167,176,138,.25), transparent 70%), #4B5535;
  }
  .rotulo { font-family: Marcellus, serif; font-size: 22px; letter-spacing: .32em; text-transform: uppercase; color: #D9DDC9; }
  .nombres { margin: 26px 0 8px; font-family: 'Bodoni Moda', serif; font-style: italic; font-weight: 500; font-size: 84px; line-height: 1.02; }
  .nombres span { display: block; font-size: .5em; color: #D9DDC9; margin: 6px 0; }
  .linea { width: 220px; height: 12px; margin: 22px 0; background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M5 0L10 5L5 10L0 5Z' fill='%23D9DDC9'/%3E%3C/svg%3E") center / 10px no-repeat,
    linear-gradient(90deg, transparent, rgba(217,221,201,.7)) left center / 95px 1px no-repeat,
    linear-gradient(90deg, rgba(217,221,201,.7), transparent) right center / 95px 1px no-repeat; }
  .fecha { font-family: 'EB Garamond', serif; font-size: 34px; }
</style></head><body>
  <div class="foto"></div>
  <div class="panel">
    <p class="rotulo">Nuestra boda</p>
    <p class="nombres">Brandon<span>&amp;</span>Andrea</p>
    <div class="linea"></div>
    <p class="fecha">Sábado 23 de enero de 2027</p>
  </div>
</body></html>`;

(async () => {
  const navegador = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const png = await p.screenshot();
  await navegador.close();
  await require('sharp')(png).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(IMG, 'vista-previa.jpg'));
  console.log('✓ docs/assets/img/vista-previa.jpg');
})();
