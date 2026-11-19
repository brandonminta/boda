// Convierte las fotos elegidas a WebP livianas para teléfono.
// Uso: npm run fotos
const sharp = require('sharp');
const path = require('path');

const ORIGEN = path.join(__dirname, '..', 'fotos-novios', 'Propuesta');
const DESTINO = path.join(__dirname, '..', 'docs', 'assets', 'img');

// nombre de salida -> archivo original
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

(async () => {
  for (const [nombre, archivo] of Object.entries(FOTOS)) {
    const out = path.join(DESTINO, `${nombre}.webp`);
    await sharp(path.join(ORIGEN, archivo))
      .rotate()
      .resize({ width: 1080, height: 1440, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 74 })
      .toFile(out);
    console.log('✓', nombre);
  }
})();

// Imagen de vista previa para WhatsApp (1200×630, JPG)
(async () => {
  await sharp(path.join(ORIGEN, FOTOS.portada)).rotate()
    .resize(1200, 630, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 78 }).toFile(path.join(DESTINO, 'vista-previa.jpg'));
  console.log('✓ vista-previa');
})();
