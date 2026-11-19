// Genera los ramos y adornos botánicos (SVG) con la paleta de la boda:
// verde oliva (principal) · vino (acento) · rubor y crema (suavidad).
// Uso: npm run ornamentos
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'docs', 'assets', 'ornamentos');

const f = (n) => +n.toFixed(2);

// ───────── Paletas ─────────
const ROSAS = {
  vino:  ['#3E1219', '#6B2433', '#94495A'],
  rubor: ['#B98275', '#DDB7AB', '#F2DFD7'],
  crema: ['#CDBB9C', '#E9DEC9', '#FAF5EA'],
};
const VERDES = {
  olivo:     ['#46512F', '#6B7650'],
  eucalipto: ['#7F8C72', '#B3BCA2'],
  salvia:    ['#8D9873', '#C2C8AC'],
};

function defs() {
  let d = '<defs>';
  for (const [k, [a, b, c]] of Object.entries(ROSAS)) {
    d += `<radialGradient id="r-${k}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="52">
      <stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  }
  for (const [k, [a, b]] of Object.entries(VERDES)) {
    d += `<linearGradient id="h-${k}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  }
  d += `<radialGradient id="baya" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#9B4A5A"/><stop offset="1" stop-color="#40141C"/></radialGradient>
  <filter id="acuarela" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7"/>
    <feDisplacementMap in="SourceGraphic" scale="3.5"/>
  </filter>
  <filter id="lavado" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>`;
  return d;
}

// ───────── Curvas ─────────
function bez(p, t) {
  const m = 1 - t;
  const x = m*m*m*p[0][0] + 3*m*m*t*p[1][0] + 3*m*t*t*p[2][0] + t*t*t*p[3][0];
  const y = m*m*m*p[0][1] + 3*m*m*t*p[1][1] + 3*m*t*t*p[2][1] + t*t*t*p[3][1];
  const dx = 3*m*m*(p[1][0]-p[0][0]) + 6*m*t*(p[2][0]-p[1][0]) + 3*t*t*(p[3][0]-p[2][0]);
  const dy = 3*m*m*(p[1][1]-p[0][1]) + 6*m*t*(p[2][1]-p[1][1]) + 3*t*t*(p[3][1]-p[2][1]);
  return { x, y, a: Math.atan2(dy, dx) * 180 / Math.PI };
}
const curva = (p) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;
const tallo = (p, w = 1.2, c = '#55603C') =>
  `<path d="${curva(p)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

// ───────── Hojas ─────────
function hojaLarga(x, y, ang, len, tono = 'olivo', op = 1) {
  const w = len * 0.2;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})" opacity="${op}">
  <path d="M0 0 C${f(len*.3)} ${f(-w*1.1)} ${f(len*.7)} ${f(-w)} ${len} 0 C${f(len*.7)} ${f(w*.9)} ${f(len*.3)} ${f(w)} 0 0Z" fill="url(#h-${tono})"/>
  <path d="M2 0 Q${f(len*.5)} ${f(-w*.15)} ${f(len*.88)} 0" fill="none" stroke="#3A4426" stroke-width=".45" opacity=".45"/></g>`;
}
function ramaOlivo(p, n, { len = 26, abre = 34, tono = 'olivo', desde = .1, hasta = .96 } = {}) {
  let s = tallo(p, 1.1);
  for (let i = 0; i < n; i++) {
    const t = desde + (hasta - desde) * i / Math.max(1, n - 1);
    const q = bez(p, t);
    const lado = i % 2 ? 1 : -1;
    s += hojaLarga(q.x, q.y, q.a + lado * abre, len * (1 - t * .3), i % 3 === 2 ? 'salvia' : tono, .95);
  }
  const fin = bez(p, 1);
  return s + hojaLarga(fin.x, fin.y, fin.a, len * .7, tono);
}
function ramaEucalipto(p, n, { r = 9 } = {}) {
  let s = tallo(p, .9, '#6F7A5E');
  for (let i = 0; i < n; i++) {
    const t = .08 + .9 * i / (n - 1);
    const q = bez(p, t);
    const lado = i % 2 ? 1 : -1;
    const rad = q.a * Math.PI / 180 + lado * Math.PI / 2;
    const rr = r * (1 - t * .45);
    const cx = q.x + Math.cos(rad) * rr * .75, cy = q.y + Math.sin(rad) * rr * .75;
    s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr)}" ry="${f(rr*.86)}" transform="rotate(${f(q.a)} ${f(cx)} ${f(cy)})" fill="url(#h-eucalipto)" opacity=".92"/>`;
    s += `<path d="M${f(q.x)} ${f(q.y)} L${f(cx)} ${f(cy)}" stroke="#5E6A4E" stroke-width=".4" opacity=".5"/>`;
  }
  return s;
}

// ───────── Flores ─────────
function petalo(r, w) {
  return `M0 0 C${f(-w)} ${f(-r*.2)} ${f(-w*1.1)} ${f(-r*.9)} ${f(-w*.25)} ${f(-r)} Q0 ${f(-r*1.05)} ${f(w*.25)} ${f(-r)} C${f(w*1.1)} ${f(-r*.9)} ${f(w)} ${f(-r*.2)} 0 0Z`;
}
// Rosa vista desde arriba (dibujada a radio 50 y escalada)
function rosa(x, y, R, tono = 'vino', rot = 0) {
  const borde = ROSAS[tono][0];
  const luz = ROSAS[tono][2];
  const anillos = [
    { n: 6, r: 50, w: 27, off: 0 },
    { n: 5, r: 41, w: 24, off: 30 },
    { n: 5, r: 31, w: 19, off: 8 },
    { n: 4, r: 21, w: 14, off: 52 },
    { n: 3, r: 12, w: 9, off: 20 },
  ];
  let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(R/50)})">`;
  anillos.forEach((a) => {
    for (let i = 0; i < a.n; i++) {
      s += `<path d="${petalo(a.r, a.w)}" transform="rotate(${f(a.off + i * 360 / a.n)})" fill="url(#r-${tono})" stroke="${luz}" stroke-width="1.3" stroke-opacity=".75"/>`;
      s += `<path d="M0 ${f(-a.r*.25)} Q${f(-a.w*.5)} ${f(-a.r*.75)} 0 ${f(-a.r*.92)}" transform="rotate(${f(a.off + i * 360 / a.n + 14)})" fill="none" stroke="${borde}" stroke-width="1.6" stroke-opacity=".35"/>`;
    }
  });
  s += `<path d="M0 0 m-5 0 a5 5 0 1 1 10 0 a3.6 3.6 0 1 1 -7 0 a2 2 0 1 1 4 0" fill="none" stroke="${borde}" stroke-width="1" opacity=".55"/>`;
  return s + '</g>';
}
// Capullo de perfil
function capullo(x, y, s = 1, ang = 0, tono = 'vino') {
  const [a, b, c] = ROSAS[tono];
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${ang}) scale(${s})">
  <path d="M0 0 C-9 -4 -10 -18 0 -26 C10 -18 9 -4 0 0Z" fill="${b}"/>
  <path d="M0 -2 C-6 -6 -6 -17 1 -24 C-2 -14 2 -7 0 -2Z" fill="${a}" opacity=".7"/>
  <path d="M-1 -25 C3 -22 6 -18 5 -12" fill="none" stroke="${c}" stroke-width="1" opacity=".7"/>
  <path d="M0 2 C-7 0 -11 -7 -10 -13 C-6 -8 -3 -5 0 -4 C3 -5 6 -8 10 -13 C11 -7 7 0 0 2Z" fill="#5A6640"/>
  <path d="M0 2 L0 14" stroke="#55603C" stroke-width="1.2"/></g>`;
}
function bayas(x, y, r = 3, n = 5, semilla = 1) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 137.5 + semilla * 40) * Math.PI / 180;
    const d = r * 1.9 * Math.sqrt(i);
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
    s += `<path d="M${f(x)} ${f(y)} L${f(cx)} ${f(cy)}" stroke="#55603C" stroke-width=".5" opacity=".6"/>`;
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * (i ? .85 : 1))}" fill="url(#baya)"/>`;
  }
  return s;
}
function gypsophila(x, y, n = 9, esp = 14, semilla = 1) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 97 + semilla * 61) * Math.PI / 180;
    const d = esp * Math.sqrt((i + 1) / n);
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * .8;
    s += `<path d="M${f(x)} ${f(y + esp)} Q${f((x + cx) / 2)} ${f(cy + esp * .5)} ${f(cx)} ${f(cy)}" fill="none" stroke="#7F8A66" stroke-width=".4"/>`;
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(1.6 + (i % 3) * .4)}" fill="#FBF7EE" stroke="#D9CFBE" stroke-width=".4"/>`;
  }
  return s;
}
const lavado = (cx, cy, rx, ry, color, op) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${op}" filter="url(#lavado)"/>`;
const svg = (vb, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${defs()}${body}</svg>\n`;
const acuarela = (body) => `<g filter="url(#acuarela)">${body}</g>`;

// ═════════ 1) Guirnalda: corona sobre la foto en arco ═════════
{
  let s = lavado(200, 92, 150, 34, '#A7B08A', .35) + lavado(200, 96, 70, 26, '#C99A8E', .25);
  let g = '';
  g += ramaOlivo([[200, 92], [150, 70], [90, 66], [12, 82]], 11, { len: 26 });
  g += ramaOlivo([[200, 92], [250, 70], [312, 64], [390, 80]], 11, { len: 26 });
  g += ramaEucalipto([[195, 98], [150, 118], [95, 124], [42, 112]], 9, { r: 9 });
  g += ramaEucalipto([[205, 98], [250, 120], [305, 126], [358, 114]], 9, { r: 9 });
  g += ramaOlivo([[200, 90], [185, 60], [176, 40], [160, 24]], 5, { len: 18, tono: 'salvia' });
  g += ramaOlivo([[200, 90], [215, 60], [226, 42], [242, 26]], 5, { len: 18, tono: 'salvia' });
  g += gypsophila(150, 70, 10, 16, 2) + gypsophila(256, 68, 10, 16, 5);
  g += bayas(118, 100, 3, 6, 1) + bayas(286, 102, 3, 6, 3);
  g += capullo(132, 80, .9, -62, 'rubor') + capullo(270, 78, .9, 60, 'vino');
  g += rosa(160, 100, 19, 'crema', 15) + rosa(243, 102, 21, 'rubor', 40);
  g += rosa(201, 92, 29, 'vino', 5);
  s += acuarela(g);
  fs.writeFileSync(path.join(OUT, 'guirnalda.svg'), svg('0 0 400 160', s));
}

// ═════════ 2) Ramo de esquina (base abajo-izquierda) ═════════
{
  let s = lavado(95, 225, 80, 60, '#A7B08A', .4) + lavado(95, 255, 50, 34, '#C99A8E', .3);
  let g = '';
  g += ramaOlivo([[50, 250], [120, 260], [200, 262], [292, 250]], 12, { len: 28 });
  g += ramaOlivo([[50, 250], [40, 180], [38, 110], [52, 10]], 12, { len: 28 });
  g += ramaEucalipto([[60, 240], [110, 200], [160, 160], [215, 130]], 10, { r: 10 });
  g += ramaEucalipto([[55, 245], [20, 220], [10, 190], [14, 150]], 6, { r: 8 });
  g += ramaOlivo([[60, 240], [90, 180], [110, 120], [140, 70]], 8, { len: 20, tono: 'salvia' });
  g += gypsophila(120, 205, 12, 18, 3) + gypsophila(30, 175, 9, 14, 6) + gypsophila(170, 240, 9, 14, 8);
  g += bayas(150, 222, 3.2, 7, 2) + bayas(78, 160, 3, 5, 4);
  g += capullo(36, 196, 1, -18, 'vino') + capullo(176, 232, 1, 70, 'rubor') + capullo(104, 170, .85, 25, 'crema');
  g += rosa(118, 238, 24, 'rubor', 30) + rosa(48, 214, 21, 'crema', 10);
  g += rosa(74, 246, 34, 'vino', 0);
  s += acuarela(g);
  fs.writeFileSync(path.join(OUT, 'esquina.svg'), svg('0 0 300 300', s));
}

// ═════════ 3) Divisor horizontal ═════════
{
  let lado = ramaOlivo([[0, 26], [40, 22], [85, 30], [132, 18]], 9, { len: 20, abre: 40 });
  let s = `<g>${lado}</g><g transform="scale(-1 1)">${lado}</g>`;
  s += gypsophila(-14, 18, 5, 8, 2) + gypsophila(14, 18, 5, 8, 4);
  s += rosa(0, 25, 9, 'vino', 10);
  fs.writeFileSync(path.join(OUT, 'divisor.svg'), svg('-140 0 280 52', acuarela(s)));
}

// ═════════ 4) Ramito vertical (tarjetas) ═════════
{
  let s = lavado(30, 70, 24, 50, '#A7B08A', .3);
  s += acuarela(
    ramaOlivo([[30, 150], [26, 110], [36, 70], [30, 26]], 9, { len: 18, abre: 44 }) +
    gypsophila(22, 40, 5, 8, 3) + capullo(34, 30, .7, 12, 'vino') + rosa(28, 34, 9, 'rubor', 0)
  );
  fs.writeFileSync(path.join(OUT, 'ramito.svg'), svg('0 0 60 154', s));
}

// ═════════ 5) Rosa sola (sello / detalles) ═════════
fs.writeFileSync(path.join(OUT, 'rosa.svg'), svg('-56 -56 112 112', acuarela(rosa(0, 0, 50, 'vino'))));

for (const v of ['ramita.svg']) { try { fs.unlinkSync(path.join(OUT, v)); } catch {} }
console.log('✓ ornamentos');
