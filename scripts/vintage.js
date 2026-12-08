// Efecto foto antigua: tono cálido de película, negros ligeramente lavados
// (sin perder contraste), viñeta, grano, polvo, rayones y zonas desgastadas.
// Determinista: la misma semilla produce siempre el mismo desgaste.

function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ruido de valor suave (para manchas de desgaste)
function ruido(w, h, celda, rnd) {
  const gw = Math.ceil(w / celda) + 2, gh = Math.ceil(h / celda) + 2;
  const g = new Float32Array(gw * gh).map(() => rnd());
  const out = new Float32Array(w * h);
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++) {
    const fy = y / celda, iy = fy | 0, ty = sm(fy - iy);
    for (let x = 0; x < w; x++) {
      const fx = x / celda, ix = fx | 0, tx = sm(fx - ix);
      const a = g[iy * gw + ix], b = g[iy * gw + ix + 1];
      const c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
      out[y * w + x] = (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
    }
  }
  return out;
}

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// fuerza: 1 = efecto completo; 0.5 = la mitad (mezcla con la foto original).
function vintage(data, w, h, ch, seed = 1, fuerza = 1) {
  const original = fuerza < 1 ? Uint8Array.from(data) : null;
  const rnd = prng(seed);
  const n1 = ruido(w, h, Math.max(w, h) / 5, rnd);
  const n2 = ruido(w, h, Math.max(w, h) / 14, rnd);
  const n3 = ruido(w, h, Math.max(w, h) / 40, rnd);
  const papel = [238, 226, 200];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * ch, k = y * w + x;
      let r = data[i], g = data[i + 1], b = data[i + 2];

      // 1. Curva en S suave (mantiene contraste) y saturación algo menor
      const L = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 0.78;
      r = L + (r - L) * sat; g = L + (g - L) * sat; b = L + (b - L) * sat;
      const s = (v) => { const t = v / 255; return 255 * (t - 0.07 * Math.sin(2 * Math.PI * t)); };
      r = s(r); g = s(g); b = s(b);

      // 2. Virado: sombras cálidas/café, luces crema
      const l = L / 255;
      const sombra = 1 - smooth(0, 0.55, l), luz = smooth(0.5, 1, l);
      r += 10 * sombra + 8 * luz;
      g += 4 * sombra + 3 * luz;
      b += -8 * sombra - 16 * luz;

      // 3. Negros apenas lavados, luces sin quemar
      r = 16 + r * (244 - 16) / 255;
      g = 13 + g * (240 - 13) / 255;
      b = 10 + b * (226 - 10) / 255;

      // 4. Viñeta
      const dx = (x / w - 0.5) * 2, dy = (y / h - 0.5) * 2;
      const d = Math.sqrt(dx * dx * 0.9 + dy * dy * 0.8);
      const vig = 1 - 0.38 * smooth(0.55, 1.45, d);
      r *= vig; g *= vig; b *= vig * 0.97;

      // 5. Desgaste: manchas descoloridas, más hacia bordes y esquinas
      const borde = smooth(0.62, 1.25, Math.max(Math.abs(dx), Math.abs(dy)) * 0.75 + d * 0.35);
      const mancha = smooth(0.7, 0.9, n1[k] * 0.6 + n2[k] * 0.4) * (0.25 + 0.75 * borde) * 0.14;
      const roce = smooth(0.6, 0.95, n2[k] * 0.4 + n3[k] * 0.6) * borde * borde * 0.5;
      const des = Math.min(0.6, mancha + roce);
      r += (papel[0] - r) * des; g += (papel[1] - g) * des; b += (papel[2] - b) * des;

      // 6. Grano
      const gr = (rnd() + rnd() + rnd() - 1.5) * 14;
      r += gr; g += gr * 0.95; b += gr * 0.9;

      data[i] = clamp(r); data[i + 1] = clamp(g); data[i + 2] = clamp(b);
    }
  }

  const pinta = (cx, cy, rad, col, alfa) => {
    const R = Math.ceil(rad + 1);
    for (let y = Math.max(0, cy - R | 0); y < Math.min(h, cy + R + 1); y++) {
      for (let x = Math.max(0, cx - R | 0); x < Math.min(w, cx + R + 1); x++) {
        const dd = Math.hypot(x - cx, y - cy);
        const a = alfa * (1 - smooth(rad * 0.4, rad, dd));
        if (a <= 0) continue;
        const i = (y * w + x) * ch;
        for (let c = 0; c < 3; c++) data[i + c] = clamp(data[i + c] + (col[c] - data[i + c]) * a);
      }
    }
  };

  const escala = w / 1080;
  // 7. Polvo claro y motas oscuras
  for (let j = 0; j < 90; j++) pinta(rnd() * w, rnd() * h, (0.8 + rnd() * 2.2) * escala, [250, 244, 230], 0.55 + rnd() * 0.4);
  for (let j = 0; j < 30; j++) pinta(rnd() * w, rnd() * h, (0.7 + rnd() * 1.6) * escala, [40, 32, 22], 0.35 + rnd() * 0.35);

  // 8. Pelos/hilos finos y rayones verticales
  for (let j = 0; j < 3; j++) {
    let x = rnd() * w, y = rnd() * h, ang = rnd() * Math.PI * 2;
    const largo = (40 + rnd() * 90) * escala, oscuro = rnd() < 0.5;
    for (let t = 0; t < largo; t++) {
      ang += (rnd() - 0.5) * 0.25;
      x += Math.cos(ang); y += Math.sin(ang);
      pinta(x, y, 0.9 * escala, oscuro ? [50, 40, 28] : [245, 238, 222], 0.45);
    }
  }
  for (let j = 0; j < 2 + (rnd() * 3 | 0); j++) {
    const x0 = rnd() * w, y0 = rnd() * h * 0.6, largo = h * (0.25 + rnd() * 0.6);
    const alfa = 0.18 + rnd() * 0.25;
    for (let y = y0; y < Math.min(h, y0 + largo); y++) {
      const x = x0 + Math.sin(y / (h * 0.3)) * 3 * escala;
      pinta(x, y, 0.7 * escala, [248, 242, 228], alfa * (0.6 + 0.4 * rnd()));
    }
  }
  if (original) for (let i = 0; i < data.length; i++) data[i] = Math.round(original[i] + (data[i] - original[i]) * fuerza);
  return data;
}

module.exports = { vintage };
