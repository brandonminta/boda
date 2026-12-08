// Genera un enlace FIJO por invitado a partir de invitados/invitados.csv
// Uso: npm run invitaciones   (y luego npm run publicar para subir los datos)
//
// Columnas del CSV: nombre,pases,saludo,telefono,codigo
//   saludo   (opcional): Querido, Querida, Queridos, Estimada, Estimado...
//            Si falta: "Estimada" para familias, "Queridos" con varios pases, si no "Querido(a)".
//   telefono (opcional): formato 5939XXXXXXXX. Solo se usa aquí, nunca se publica.
//   codigo   lo pone el script la primera vez. NO lo borres ni lo cambies:
//            es lo que hace que el enlace de cada invitado sea siempre el mismo.
//
// Cómo funciona:
//   · El enlace es  https://boda.brapho.com/?i=<codigo>  y no cambia aunque edites
//     el nombre, los pases o el saludo.
//   · Los datos (nombre, pases, saludo) se publican CIFRADOS en docs/datos/invitados.json.
//     Cada fila solo se puede leer con su propio código: la lista no queda expuesta.
//   · Los teléfonos no se publican.
//
// Resultado:
//   invitados/invitados.csv      → se le agrega la columna "codigo" (tus datos no cambian)
//   invitados/enlaces.csv        → nombre, pases, enlace
//   invitados/enviar.html        → un botón de WhatsApp por invitado
//   docs/datos/invitados.json    → datos cifrados que lee la invitación
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE = process.env.BASE_URL || 'https://boda.brapho.com/';
const DIR = path.join(__dirname, '..', 'invitados');
const CSV = path.join(DIR, 'invitados.csv');
const DATOS = path.join(__dirname, '..', 'docs', 'datos', 'invitados.json');

// ───────── CSV (acepta comas o punto y coma, y textos entre comillas) ─────────
function leerCSV(texto) {
  texto = texto.replace(/^﻿/, '');
  const primera = texto.split(/\r?\n/)[0];
  const sep = (primera.match(/;/g) || []).length > (primera.match(/,/g) || []).length ? ';' : ',';
  const filas = [];
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(campo); filas.push(fila); fila = []; campo = '';
    } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const utiles = filas.filter((f) => f.some((v) => v.trim()));
  const cab = utiles.shift().map((c) => c.trim().toLowerCase());
  return { sep, cab, filas: utiles.map((v) => Object.fromEntries(cab.map((c, i) => [c, (v[i] || '').trim()]))) };
}
function escribirCSV(archivo, sep, cab, filas) {
  const celda = (v) => (/[",;\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const lineas = [cab.join(sep), ...filas.map((f) => cab.map((c) => celda(f[c] || '')).join(sep))];
  fs.writeFileSync(archivo, '﻿' + lineas.join('\r\n') + '\r\n');
}

// ───────── Códigos y cifrado ─────────
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789'; // sin letras confusas (i, l, o, 0, 1)
const nuevoCodigo = () => Array.from(crypto.randomBytes(8), (b) => LETRAS[b % LETRAS.length]).join('');
const sha = (t) => crypto.createHash('sha256').update(t).digest();
function cifrar(codigo, datos) {
  const plano = Buffer.from(JSON.stringify(datos), 'utf8');
  // IV derivado del contenido: el archivo no cambia si los datos no cambian
  const iv = crypto.createHmac('sha256', sha('clave:' + codigo)).update(plano).digest().subarray(0, 12);
  const c = crypto.createCipheriv('aes-256-gcm', sha('clave:' + codigo), iv);
  const cuerpo = Buffer.concat([c.update(plano), c.final(), c.getAuthTag()]);
  return Buffer.concat([iv, cuerpo]).toString('base64');
}
const referencia = (codigo) => sha('ref:' + codigo).toString('hex').slice(0, 16);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ───────── Mensaje de WhatsApp ─────────
// Mismo trato que la invitación: varios lugares → ustedes · «Apreciado/a», «Estimado/a» → usted · «Querido/a» → tú.
// Sin emojis: al pasar por el enlace de WhatsApp algunos llegaban como «�» (carácter desconocido).
function mensajeWhatsApp(nombre, pases, saludoCSV, enlace) {
  const uno = pases === 1;
  const saludo = saludoCSV || (/^familia\b/i.test(nombre) ? 'Estimada' : uno ? 'Querido(a)' : 'Queridos');
  const forma = !uno ? 'ustedes' : /^(estimad|apreciad)/i.test(saludo) ? 'usted' : 'tu';
  const [acompanar, compartir] = {
    ustedes: ['nos acompañarán', 'les compartimos'],
    usted: ['nos acompañará', 'le compartimos'],
    tu: ['nos acompañarás', 'te compartimos'],
  }[forma];
  return `${saludo} ${nombre}:\n\nGracias por confirmar que ${acompanar}. Con mucha alegría ${compartir} la invitación oficial a nuestra boda:\n${enlace}\n\nCon cariño,\nBrandon y Andrea`;
}
// api.whatsapp.com conserva mejor los acentos y caracteres especiales que wa.me
const enlaceWhatsApp = (telefono, mensaje) =>
  `https://api.whatsapp.com/send?${telefono ? `phone=${telefono}&` : ''}text=${encodeURIComponent(mensaje)}`;

// ───────── Lista de invitados ─────────
if (!fs.existsSync(CSV)) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(CSV, '﻿nombre,pases,saludo,telefono,codigo\r\nFamilia Ejemplo,4,Estimada,,\r\nAmigo Ejemplo,1,Querido,,\r\n');
  console.log('✓ Creé invitados/invitados.csv: llénalo y vuelve a correr npm run invitaciones');
  process.exit(0);
}
const { sep, cab, filas: invitados } = leerCSV(fs.readFileSync(CSV, 'utf8'));
for (const c of ['nombre', 'pases', 'saludo', 'telefono', 'codigo']) if (!cab.includes(c)) cab.push(c);

const usados = new Set(invitados.map((g) => g.codigo).filter(Boolean));
let nuevos = 0;
for (const g of invitados) {
  if (!g.nombre) continue;
  if (!/^[a-z0-9]{8}$/.test(g.codigo || '')) {
    let c; do c = nuevoCodigo(); while (usados.has(c));
    g.codigo = c; usados.add(c); nuevos++;
  }
}
escribirCSV(CSV, sep, cab, invitados);

let totalPases = 0;
const sinSaludo = [];
const tabla = {};
const filas = invitados.filter((g) => g.nombre).map((g) => {
  const pases = Math.max(1, parseInt(g.pases, 10) || 1);
  totalPases += pases;
  const datos = { n: g.nombre, p: pases };
  if (g.saludo) datos.s = g.saludo;
  else if (pases === 1 && !/^familia\b/i.test(g.nombre)) sinSaludo.push(g.nombre);
  tabla[referencia(g.codigo)] = cifrar(g.codigo, datos);

  const enlace = `${BASE}?i=${g.codigo}`;
  const mensaje = mensajeWhatsApp(g.nombre, pases, g.saludo, enlace);
  const telefono = (g.telefono || '').replace(/\D/g, '');
  const wa = enlaceWhatsApp(telefono, mensaje);
  return { nombre: g.nombre, pases, telefono, enlace, wa, mensaje };
});

// Datos cifrados para la invitación (ordenados: el archivo solo cambia si cambian los datos)
fs.mkdirSync(path.dirname(DATOS), { recursive: true });
const ordenada = Object.fromEntries(Object.keys(tabla).sort().map((k) => [k, tabla[k]]));
const antes = fs.existsSync(DATOS) ? fs.readFileSync(DATOS, 'utf8') : '';
const ahora = JSON.stringify(ordenada, null, 1) + '\n';
fs.writeFileSync(DATOS, ahora);

escribirCSV(path.join(DIR, 'enlaces.csv'), ',', ['nombre', 'pases', 'enlace', 'wa'], filas);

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
// Recuerda las enviadas por enlace (fijo por invitado)
const k='enviadas-v3';let s;try{s=new Set(JSON.parse(localStorage.getItem(k)||'[]'))}catch{s=new Set()}
document.querySelectorAll('tr[data-k]').forEach(tr=>{if(s.has(tr.dataset.k))tr.classList.add('hecho')});
function marcar(a){const tr=a.closest('tr');s.add(tr.dataset.k);tr.classList.add('hecho');try{localStorage.setItem(k,JSON.stringify([...s]))}catch{}}
</script>`);

console.log(`✓ ${filas.length} invitaciones (${totalPases} pases)${nuevos ? ` · ${nuevos} código(s) nuevo(s)` : ''}`);
console.log('  → invitados/enlaces.csv, invitados/enviar.html y docs/datos/invitados.json');
if (sinSaludo.length) console.log(`⚠ Sin "saludo" (se mostrará "Querido(a)"): ${sinSaludo.join(', ')}`);
if (antes !== ahora) console.log('➜ Hay cambios en los datos: corre  npm run publicar  para que se vean en la invitación.');
