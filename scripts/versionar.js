// Añade ?v=<huella> a los CSS, JS e imágenes locales de docs/index.html.
// La huella cambia sólo cuando cambia el archivo, así los teléfonos descargan la versión nueva
// sin tener que borrar caché. Se ejecuta solo antes de cada commit (ver .githooks/pre-commit).
// Uso manual: npm run versionar
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DOCS = path.join(__dirname, '..', 'docs');
const INDEX = path.join(DOCS, 'index.html');

const html = fs.readFileSync(INDEX, 'utf8');
const nuevo = html.replace(
  /(\b(?:href|src)=")((?:css|js|assets)\/[^"?#]+)(?:\?v=[\w]*)?(")/g,
  (todo, antes, ruta, despues) => {
    const archivo = path.join(DOCS, ruta);
    if (!fs.existsSync(archivo)) return todo;
    const huella = crypto.createHash('sha1').update(fs.readFileSync(archivo)).digest('hex').slice(0, 8);
    return `${antes}${ruta}?v=${huella}${despues}`;
  }
);

if (nuevo !== html) {
  fs.writeFileSync(INDEX, nuevo);
  console.log('index.html: versiones actualizadas');
}
