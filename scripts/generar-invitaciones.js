// Genera un enlace personalizado por invitado a partir de invitados/invitados.csv
// Uso: npm run invitaciones
//
// Columnas del CSV: nombre,pases,saludo,telefono
//   saludo   (opcional): Querido, Querida, Queridos, Estimada, Estimado...
//            Si falta: "Estimada" para familias, "Queridos" con varios pases, si no "Querido(a)".
//   telefono (opcional): formato 5939XXXXXXXX
// Resultado:
//   invitados/enlaces.csv   → nombre, pases, enlace (para Excel / Google Sheets)
//   invitados/enviar.html   → ábrelo en tu navegador: un botón de WhatsApp por invitado
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'https://boda.brapho.com/';
const DIR = path.join(__dirname, '..', 'invitados');

function leerCSV(texto) {
  const filas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  const sep = filas[0].includes(';') ? ';' : ',';
  const cab = filas.shift().split(sep).map((c) => c.trim().toLowerCase());
  return filas.map((l) => {
    const v = l.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    return Object.fromEntries(cab.map((c, i) => [c, v[i] || '']));
  });
}
const codificar = (obj) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSV = path.join(DIR, 'invitados.csv');
if (!fs.existsSync(CSV)) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(CSV, 'nombre,pases,saludo,telefono\nFamilia Ejemplo,4,Estimada,\nAmigo Ejemplo,1,Querido,\n');
  console.log('✓ Creé invitados/invitados.csv: llénalo y vuelve a correr npm run invitaciones');
  process.exit(0);
}
const invitados = leerCSV(fs.readFileSync(CSV, 'utf8'));

// Enlaces de la corrida anterior, para avisar si alguno cambió
const ANTES = path.join(DIR, 'enlaces.csv');
const previos = new Map();
if (fs.existsSync(ANTES)) {
  for (const f of leerCSV(fs.readFileSync(ANTES, 'utf8'))) if (f.enlace) previos.set(f.nombre, f.enlace);
}
let totalPases = 0;
const sinSaludo = [];
const filas = invitados.map((g) => {
  const pases = Math.max(1, parseInt(g.pases, 10) || 1);
  totalPases += pases;
  const datos = { n: g.nombre, p: pases };
  if (g.saludo) datos.s = g.saludo;
  else if (pases === 1 && !/^familia\b/i.test(g.nombre)) sinSaludo.push(g.nombre);
  const enlace = `${BASE}?i=${codificar(datos)}`;
  const mensaje = `${g.nombre} 🤍\n\nGracias por confirmar que nos acompañarán. Con mucha alegría les compartimos la invitación oficial a nuestra boda:\n${enlace}\n\nCon cariño, Brandon & Andrea`;
  const telefono = (g.telefono || '').replace(/\D/g, '');
  const wa = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
  return { nombre: g.nombre, pases, telefono, enlace, wa };
});

fs.writeFileSync(path.join(DIR, 'enlaces.csv'),
  '﻿nombre,pases,telefono,enlace\n' + filas.map((f) => `"${f.nombre}",${f.pases},${f.telefono},${f.enlace}`).join('\n') + '\n');

fs.writeFileSync(path.join(DIR, 'enviar.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Enviar invitaciones</title>
<style>body{font:15px system-ui;max-width:720px;margin:2rem auto;padding:0 1rem;color:#3A2F2D;background:#FBF8F3}
h1{font-weight:500;color:#4B5535}table{width:100%;border-collapse:collapse}td,th{padding:.55rem .4rem;border-bottom:1px solid #e3ddd2;text-align:left}
a{color:#4B5535}.wa{background:#4B5535;color:#fff;padding:.35rem .8rem;border-radius:99px;text-decoration:none;white-space:nowrap}
tr.hecho{opacity:.4}</style>
<h1>Invitaciones · ${filas.length} invitaciones · ${totalPases} pases</h1>
<p>Toca <b>WhatsApp</b> para abrir el chat con el mensaje listo. La fila se marca al enviarla (solo en este navegador).</p>
<table><tr><th>Invitado</th><th>Pases</th><th>Ver</th><th></th></tr>
${filas.map((f) => `<tr data-k="${esc(f.enlace)}"><td>${esc(f.nombre)}</td><td>${f.pases}</td><td><a href="${esc(f.enlace)}" target="_blank">abrir</a></td><td><a class="wa" href="${esc(f.wa)}" target="_blank" onclick="marcar(this)">WhatsApp</a></td></tr>`).join('\n')}
</table>
<script>
// Recuerda las enviadas por enlace (no por fila), así puedes agregar invitados en cualquier orden
const k='enviadas-v2';let s;try{s=new Set(JSON.parse(localStorage.getItem(k)||'[]'))}catch{s=new Set()}
document.querySelectorAll('tr[data-k]').forEach(tr=>{if(s.has(tr.dataset.k))tr.classList.add('hecho')});
function marcar(a){const tr=a.closest('tr');s.add(tr.dataset.k);tr.classList.add('hecho');try{localStorage.setItem(k,JSON.stringify([...s]))}catch{}}
</script>`);

console.log(`✓ ${filas.length} invitaciones (${totalPases} pases) → invitados/enlaces.csv y invitados/enviar.html`);
if (sinSaludo.length) {
  console.log(`⚠ Sin columna "saludo" (se mostrará "Querido(a)"): ${sinSaludo.join(', ')}`);
}
const cambiados = filas.filter((f) => previos.has(f.nombre) && previos.get(f.nombre) !== f.enlace);
if (cambiados.length) {
  console.log(`⚠ Cambió el enlace de: ${cambiados.map((f) => f.nombre).join(', ')}`);
  console.log('  (editaste sus pases o saludo). Si ya les enviaste el anterior, sigue funcionando');
  console.log('  pero con los datos viejos: reenvíales el nuevo.');
}
