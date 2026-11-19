// Genera adornos botánicos en SVG (hojas, bayas y flores) con la paleta de la boda.
// Uso: npm run ornamentos
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'docs', 'assets', 'ornamentos');

const C = { salvia: '#A8B08C', salviaClara: '#C5CBAE', oliva: '#666B54', vino: '#572932', vinoClaro: '#7A3B47' };

// punto y ángulo sobre una curva cúbica
function bez(p, t) {
  const m = 1 - t;
  const x = m*m*m*p[0][0] + 3*m*m*t*p[1][0] + 3*m*t*t*p[2][0] + t*t*t*p[3][0];
  const y = m*m*m*p[0][1] + 3*m*m*t*p[1][1] + 3*m*t*t*p[2][1] + t*t*t*p[3][1];
  const dx = 3*m*m*(p[1][0]-p[0][0]) + 6*m*t*(p[2][0]-p[1][0]) + 3*t*t*(p[3][0]-p[2][0]);
  const dy = 3*m*m*(p[1][1]-p[0][1]) + 6*m*t*(p[2][1]-p[1][1]) + 3*t*t*(p[3][1]-p[2][1]);
  return { x, y, a: Math.atan2(dy, dx) * 180 / Math.PI };
}
const f = n => +n.toFixed(2);
const curve = p => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;

function hoja(x, y, ang, len = 26, fill = C.salvia) {
  const w = len * 0.23;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">
  <path d="M0 0 C${f(len*.25)} ${f(-w)} ${f(len*.65)} ${f(-w)} ${len} 0 C${f(len*.65)} ${f(w)} ${f(len*.25)} ${f(w)} 0 0Z" fill="${fill}"/>
  <path d="M1 0 L${f(len*.85)} 0" stroke="${C.oliva}" stroke-width=".5" opacity=".55"/></g>`;
}
function rama(p, n, opts = {}) {
  const { len = 24, desde = .08, hasta = .95, abre = 38, stroke = 1.1 } = opts;
  let s = `<path d="${curve(p)}" fill="none" stroke="${C.oliva}" stroke-width="${stroke}" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) {
    const t = desde + (hasta - desde) * i / (n - 1);
    const q = bez(p, t);
    const lado = i % 2 ? 1 : -1;
    const l = len * (1 - t * .35);
    const fill = i % 3 === 0 ? C.salviaClara : (i % 3 === 1 ? C.salvia : C.oliva);
    s += hoja(q.x, q.y, q.a + lado * abre, l, fill);
  }
  const fin = bez(p, 1);
  s += hoja(fin.x, fin.y, fin.a, len * .7, C.salvia);
  return s;
}
function bayas(x, y, r = 2.6) {
  const pts = [[0,0],[r*2.1,-r*1.2],[r*.6,-r*2.4],[-r*1.6,-r*1.4]];
  return pts.map(([dx,dy],i)=>`<circle cx="${f(x+dx)}" cy="${f(y+dy)}" r="${f(r*(i?0.85:1))}" fill="${i%2?C.vinoClaro:C.vino}"/>`).join('');
}
function flor(x, y, r = 11, rot = 0) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})">`;
  for (let i = 0; i < 5; i++) s += `<ellipse cx="0" cy="${f(-r*.55)}" rx="${f(r*.42)}" ry="${f(r*.6)}" fill="${C.vino}" opacity=".88" transform="rotate(${i*72})"/>`;
  for (let i = 0; i < 5; i++) s += `<ellipse cx="0" cy="${f(-r*.32)}" rx="${f(r*.25)}" ry="${f(r*.36)}" fill="${C.vinoClaro}" transform="rotate(${i*72+36})"/>`;
  s += `<circle r="${f(r*.2)}" fill="#2E1418"/>`;
  for (let i = 0; i < 8; i++) { const a = i * 45 * Math.PI/180; s += `<circle cx="${f(Math.cos(a)*r*.3)}" cy="${f(Math.sin(a)*r*.3)}" r=".8" fill="#2E1418"/>`; }
  return s + '</g>';
}
const svg = (vb, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>\n`;

// 1) Divisor horizontal simétrico
const lado = [[0,25],[40,22],[85,30],[130,17]];
const divLado = rama(lado, 9, { len: 20, abre: 42, stroke: 1 });
fs.writeFileSync(path.join(OUT, 'divisor.svg'), svg('-140 0 280 50',
  `<g>${divLado}</g><g transform="scale(-1 1)">${divLado}</g>${bayas(-2,27,2.4)}${bayas(6,27,2)}`));

// 2) Esquina floral (se rota con CSS para cada esquina)
let esq = '';
esq += rama([[6,214],[40,150],[95,80],[205,30]], 14, { len: 30, abre: 40, stroke: 1.3 });
esq += rama([[60,130],[40,100],[30,70],[18,20]], 8, { len: 22, abre: 40 });
esq += rama([[120,62],[140,80],[170,95],[215,100]], 7, { len: 20, abre: 42 });
esq += bayas(150, 46, 3) + bayas(35, 95, 2.6) + bayas(185, 98, 2.4);
esq += flor(70, 112, 15, 10) + flor(98, 86, 10, 40) + flor(44, 150, 9, -20);
fs.writeFileSync(path.join(OUT, 'esquina.svg'), svg('0 0 220 220', esq));

// 3) Ramita vertical pequeña (para tarjetas)
fs.writeFileSync(path.join(OUT, 'ramita.svg'), svg('0 0 60 140',
  rama([[30,138],[26,100],[36,60],[30,8]], 10, { len: 18, abre: 48 }) + flor(30, 12, 8)));
console.log('✓ ornamentos');
