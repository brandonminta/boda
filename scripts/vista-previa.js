// Genera la imagen que WhatsApp muestra al compartir el enlace (1200×630).
// Una sola foto de la pareja, centrada (WhatsApp a veces la recorta a un cuadro), con efecto antiguo.
// Uso: npm run vista-previa
const path = require('path');
const sharp = require('sharp');
const { vintage } = require('./vintage');

const ORIGEN = path.join(__dirname, '..', 'fotos-novios', 'Propuesta', 'IMG_6390.JPG');
const DESTINO = path.join(__dirname, '..', 'docs', 'assets', 'img', 'vista-previa.jpg');
const ANCHO = 1200, ALTO = 630;
const CENTRO_Y = 0.6; // altura (0–1) donde queda el centro del recorte: rostros y torso

(async () => {
  const base = await sharp(ORIGEN).rotate().resize({ width: ANCHO }).toBuffer();
  const { height } = await sharp(base).metadata();
  const top = Math.round(Math.min(height - ALTO, Math.max(0, height * CENTRO_Y - ALTO / 2)));
  const { data, info } = await sharp(base).extract({ left: 0, top, width: ANCHO, height: ALTO })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  vintage(data, info.width, info.height, info.channels, 5);
  await sharp(data, { raw: { width: ANCHO, height: ALTO, channels: info.channels } })
    .jpeg({ quality: 82, mozjpeg: true }).toFile(DESTINO);
  console.log('✓ docs/assets/img/vista-previa.jpg');
})();
