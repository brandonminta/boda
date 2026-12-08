// Convierte las fotos elegidas a WebP livianas para teléfono, con efecto de foto antigua.
const sharp = require('sharp');
const path = require('path');
const { vintage } = require('./vintage');

const ORIGEN = path.join(__dirname, '..', 'fotos-novios', 'Propuesta');
const DESTINO = path.join(__dirname, '..', 'docs', 'assets', 'img');

// nombre de salida -> archivo original
// Intensidad del efecto antiguo por foto (1 = completo). La portada va más suave.
const FUERZA = { portada: 0.45 };

const FOTOS = {
  portada: 'IMG_6390.JPG',
  padres: 'IMG_6384.JPG',
  propuesta: 'IMG_6377.JPG',
  anillo: 'IMG_6407.JPG',
  manos: 'IMG_6395.JPG',
  arco: 'IMG_6393.JPG',
  montana: 'IMG_6401.JPG',
  ventana: 'IMG_6365.JPG',
  cierre: 'IMG_6411.JPG',
};

async function antigua(entrada, ajuste, semilla, fuerza = 1) {
  const { data, info } = await sharp(entrada).rotate().resize(ajuste).removeAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  vintage(data, info.width, info.height, info.channels, semilla, fuerza);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
}

// Uso: npm run fotos            → todas
//      npm run fotos portada    → solo las indicadas
(async () => {
  const solo = process.argv.slice(2);
  let semilla = 7;
  for (const [nombre, archivo] of Object.entries(FOTOS)) {
    const s = semilla++;
    if (solo.length && !solo.includes(nombre)) continue;
    const img = await antigua(path.join(ORIGEN, archivo),
      { width: 1080, height: 1440, fit: 'inside', withoutEnlargement: true }, s, FUERZA[nombre] ?? 1);
    await img.webp({ quality: 78 }).toFile(path.join(DESTINO, `${nombre}.webp`));
    console.log('✓', nombre);
  }
})();
