// Convierte el logo del lugar (crema sobre verde) en un PNG transparente verde oliva.
const sharp = require('sharp');
const path = require('path');
const COLOR = { r: 0x3A, g: 0x43, b: 0x2A }; // verde oliva oscuro
(async () => {
  const src = path.join(__dirname, '..', 'logo-lugar.jpg');
  const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true });
  // fondo ≈ 45 de luminancia, trazo ≈ 230 → normalizamos a alfa
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) {
    const a = Math.max(0, Math.min(255, ((data[i] - 70) / (210 - 70)) * 255));
    out[i * 4] = COLOR.r; out[i * 4 + 1] = COLOR.g; out[i * 4 + 2] = COLOR.b; out[i * 4 + 3] = a;
  }
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png().toFile(path.join(__dirname, '..', 'docs', 'assets', 'img', 'logo-lugar.png'));
  console.log('✓ logo');
})();
