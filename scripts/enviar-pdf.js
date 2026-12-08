// Crea invitados/enviar.pdf: la lista de envío en formato de teléfono, con enlaces que se pueden tocar.
// Pásalo al iPhone (AirDrop, iCloud Drive o enviándotelo por WhatsApp/correo), ábrelo y toca
// «WhatsApp» en cada invitado: se abre el chat con el mensaje listo.
// Uso: npm run invitaciones  y luego  npm run enviar-pdf
// El PDF queda en invitados/ y NUNCA se sube a GitHub (tiene la lista de invitados).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const DIR = path.join(__dirname, '..', 'invitados');
const CSV = path.join(DIR, 'enlaces.csv');
const PDF = path.join(DIR, 'enviar.pdf');
const MENSAJE = (nombre, enlace) =>
  `${nombre} 🤍\n\nGracias por confirmar que nos acompañarán. Con mucha alegría les compartimos la invitación oficial a nuestra boda:\n${enlace}\n\nCon cariño, Brandon & Andrea`;

if (!fs.existsSync(CSV)) { console.error('Primero corre: npm run invitaciones'); process.exit(1); }

// enlaces.csv: nombre,pases,enlace (con comillas si hace falta)
function leer(texto) {
  const filas = []; let fila = [], campo = '', q = false;
  texto = texto.replace(/^﻿/, '');
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (q) { if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') q = false; else campo += c; }
    else if (c === '"') q = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && texto[i + 1] === '\n') i++; fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter((f) => f.some((v) => v.trim())).slice(1)
    .map(([nombre, pases, enlace]) => ({ nombre, pases: +pases, enlace }));
}
const invitados = leer(fs.readFileSync(CSV, 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const total = invitados.reduce((a, g) => a + g.pases, 0);

const html = `<!doctype html><meta charset="utf-8">
<style>
  @page { size: 100mm 180mm; margin: 8mm 7mm; }
  body { margin: 0; font: 11pt Georgia, serif; color: #2B2820; }
  h1 { margin: 0 0 1mm; font-weight: normal; font-style: italic; font-size: 17pt; color: #2C3320; }
  .sub { margin: 0 0 5mm; font-size: 9pt; color: #5A6442; }
  .g { display: flex; align-items: center; gap: 3mm; padding: 2.6mm 0; border-bottom: .3mm solid #D9DDC9; break-inside: avoid; }
  .n { flex: 1; line-height: 1.25; }
  .n small { display: block; font-size: 8.5pt; color: #5A6442; }
  a { text-decoration: none; }
  .ver { font-size: 9pt; color: #4B5535; }
  .wa { padding: 1.6mm 3.2mm; border-radius: 99mm; background: #4B5535; color: #fff; font: 9pt system-ui, sans-serif; }
</style>
<h1>Enviar invitaciones</h1>
<p class="sub">${invitados.length} invitaciones · ${total} lugares · toca «WhatsApp» y elige el chat</p>
${invitados.map((g) => `<div class="g"><div class="n">${esc(g.nombre)}<small>${g.pases} ${g.pases === 1 ? 'lugar' : 'lugares'}</small></div>
<a class="ver" href="${esc(g.enlace)}">ver</a>
<a class="wa" href="https://wa.me/?text=${encodeURIComponent(MENSAJE(g.nombre, g.enlace))}">WhatsApp</a></div>`).join('\n')}`;

// Usa el navegador de Playwright; si la versión exacta no está, busca otro instalado.
async function abrirNavegador() {
  try { return await chromium.launch(); } catch (e) {
    const base = path.join(os.homedir(), '.cache', 'ms-playwright');
    const carpetas = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse() : [];
    for (const d of carpetas) {
      const exe = path.join(base, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe });
    }
    throw e;
  }
}

(async () => {
  const nav = await abrirNavegador();
  const p = await nav.newPage();
  await p.setContent(html);
  await p.pdf({ path: PDF, preferCSSPageSize: true, printBackground: true });
  await nav.close();
  console.log(`✓ invitados/enviar.pdf (${invitados.length} invitaciones)`);
  console.log('  Pásalo a tu iPhone (AirDrop / iCloud Drive / envíatelo por WhatsApp) y toca «WhatsApp» en cada invitado.');
})();
