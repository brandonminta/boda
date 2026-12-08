# Boda · Brandon & Andrea — 23.01.2027

Invitación digital pensada para teléfono, con música, cuenta regresiva y un enlace
personalizado para cada invitado (nombre + número de pases).

## Estructura

```
docs/                    ← el sitio publicado (GitHub Pages sirve esta carpeta)
  index.html             ← la invitación
  css/estilos.css        ← diseño (verde oliva principal · salvia · crema)
  js/config.js           ← ✏️ datos editables: fecha, lugar, WhatsApp, banco
  js/app.js              ← lógica (sobre, música, cuenta regresiva, confirmación)
  assets/img/            ← fotos optimizadas (WebP) y logo del lugar
  assets/audio/          ← canción
invitados/invitados.csv  ← ✏️ lista de invitados
scripts/                 ← herramientas (fotos, logo, enlaces)
formato invitacion.docx  ← orden y textos originales
```

## Uso

```bash
npm install                 # una sola vez
npm run ver                 # ver la invitación en http://localhost:8080
```

### Invitados

1. Llena `invitados/invitados.csv` en Excel o Google Sheets (comas o punto y coma):

   | nombre               | pases | saludo    | telefono      | codigo   |
   |----------------------|-------|-----------|---------------|----------|
   | Familia Pérez        | 4     | Estimada  | 593991234567  |          |
   | Juan y María         | 2     | Queridos  |               |          |
   | Marcos               | 1     | Querido   |               |          |

   - `saludo` arma el saludo: «Estimada Familia Pérez:», «Querido Marcos:».
     «Estimado/a» o «Apreciado/a» con 1 lugar trata de usted; «Querido/a», de tú; varios lugares, de ustedes.
   - `telefono` es opcional y **nunca se publica** (solo arma el botón de WhatsApp).
   - `codigo` déjalo vacío: el script lo llena la primera vez. **No lo borres ni lo cambies.**

2. `npm run invitaciones` → asigna códigos, crea `invitados/enlaces.csv`, `invitados/enviar.html`
   y los datos cifrados `docs/datos/invitados.json`.
3. `npm run publicar` → sube los datos (1–2 min y ya se ven en la invitación).
4. Abre `invitados/enviar.html`: «abrir» para revisar, «WhatsApp» para enviar.
5. **Desde el iPhone:** `npm run enviar-pdf` crea `invitados/enviar.pdf` (formato de teléfono).
   Pásalo al iPhone (AirDrop, iCloud Drive o envíatelo por WhatsApp), ábrelo y toca «WhatsApp»
   en cada invitado: se abre WhatsApp con el mensaje listo y eliges el chat. (El PDF no marca los ya enviados.)

**El enlace de cada invitado es fijo** (`https://boda.brapho.com/?i=k7p2x9ma`): puedes cambiar
su nombre, saludo o lugares, correr los pasos 2 y 3, y el mismo enlace mostrará los datos nuevos.
Si borras a alguien de la lista, su enlace muestra la invitación general (sin carta ni lugares).

**Privacidad:** los nombres, saludos y lugares se publican cifrados; cada invitado solo puede
leer los suyos con su enlace. La carpeta `invitados/` nunca se sube a GitHub.

### Avisos de inasistencia

Los invitados ya confirmaron, así que no hay botón de confirmar. Si llenas
`docs/js/config.js` → `whatsapp`, la carta personal muestra un enlace discreto
«Avisar a los novios» para quien no pueda asistir.

### Cambiar fotos

Edita la lista `FOTOS` en `scripts/optimizar-fotos.js` y ejecuta `npm run fotos`
(o `npm run fotos portada` para regenerar solo una). La intensidad del efecto antiguo de cada
foto se ajusta en `FUERZA` (la portada va al 45 %).
Los originales en `fotos-novios/` no se suben al repositorio (son ~340 MB).

### Música

1. Reemplaza `docs/assets/audio/cancion.mp3` por tu nueva canción **con el mismo nombre**
   (formato MP3; ideal que pese menos de 4 MB para que cargue rápido en celulares).
2. Si quieres que empiece en otro momento (p. ej. saltar la introducción), cambia
   `cancionInicio` en `docs/js/config.js` (en segundos). Al terminar, vuelve a ese punto.
3. Sube el cambio (`git add -A && git commit -m "Nueva canción" && git push`).
   En 1–2 minutos queda publicada; los enlaces ya enviados no cambian.

Los teléfonos no permiten reproducir audio automáticamente, por eso la invitación abre
con un sobre: al tocar el sello empieza la canción. El tocadiscos de la portada (y el disco
flotante al bajar) permite pausarla.

## Publicar (GitHub Pages)

1. `git push` para subir los cambios.
2. En GitHub: **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main** · carpeta **/docs** → **Save**
3. A los 1–2 minutos estará en `https://boda.brapho.com/` (dominio en Cloudflare: CNAME `boda` → `brandonminta.github.io`, solo DNS).
4. Genera los enlaces: `npm run invitaciones` y abre `invitados/enviar.html`.

La carpeta `invitados/` **no** se sube a GitHub: la lista de invitados y teléfonos
queda solo en tu computadora. Cada enlace ya lleva su nombre, saludo y lugares.
