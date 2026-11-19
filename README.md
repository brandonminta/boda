# Boda · Brandon & Andrea — 23.01.2027

Invitación digital pensada para teléfono, con música, cuenta regresiva y un enlace
personalizado para cada invitado (nombre + número de pases).

## Estructura

```
docs/                    ← el sitio publicado (GitHub Pages sirve esta carpeta)
  index.html             ← la invitación
  css/estilos.css        ← diseño (verde oliva principal · vino acento · crema)
  js/config.js           ← ✏️ datos editables: fecha, lugar, WhatsApp, banco
  js/app.js              ← lógica (sobre, música, cuenta regresiva, confirmación)
  assets/img/            ← fotos optimizadas (WebP) y logo del lugar
  assets/ornamentos/     ← ramos, rosas y hojas en SVG (generados, sin derechos de terceros)
  assets/audio/          ← canción
invitados/invitados.csv  ← ✏️ lista de invitados
scripts/                 ← herramientas (fotos, logo, ornamentos, enlaces)
formato invitacion.docx  ← orden y textos originales
```

## Uso

```bash
npm install                 # una sola vez
npm run ver                 # ver la invitación en http://localhost:8080
```

### Invitados (60–70 invitaciones)

1. Llena `invitados/invitados.csv` (puedes editarlo en Excel/Google Sheets y exportar a CSV):

   | nombre               | pases | telefono      |
   |----------------------|-------|---------------|
   | Familia Pérez        | 4     | 593991234567  |
   | Juan y María         | 2     |               |

2. `npm run invitaciones` genera:
   - `invitados/enlaces.csv` — el enlace único de cada invitado.
   - `invitados/enviar.html` — ábrelo en el navegador: un botón de **WhatsApp** por invitado
     con el mensaje listo; se marcan las que ya enviaste.

Cada enlace lleva el nombre y los pases codificados (`?i=...`), así la lista completa de
invitados **no** queda publicada en el sitio.

### Confirmaciones

Los botones *Confirmar asistencia* / *No podré asistir* abren WhatsApp con un mensaje
prellenado (nombre + pases). Pon el número que recibirá las confirmaciones en
`docs/js/config.js` → `whatsapp`.

### Cambiar fotos

Edita la lista `FOTOS` en `scripts/optimizar-fotos.js` y ejecuta `npm run fotos`.
Los originales en `fotos-novios/` no se suben al repositorio (son ~340 MB).

### Música

`docs/assets/audio/cancion.mp3`. Los teléfonos no permiten reproducir audio automáticamente,
por eso la invitación abre con un "sobre": al tocar **Abrir invitación** empieza la canción.
Un tocadiscos con vinilo girando en la portada (y un disco pequeño flotante al bajar) permite pausarla.
