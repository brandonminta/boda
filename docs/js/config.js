// ─────────────────────────────────────────────────────────────
//  Configuración general de la invitación.
//  Cambia aquí los datos y se actualizan en toda la página.
// ─────────────────────────────────────────────────────────────
window.BODA = {
  novio: 'Brandon',
  novia: 'Andrea',

  // Fecha y hora de la ceremonia (hora de Ecuador, UTC-5)
  fecha: '2027-01-23T10:30:00-05:00',
  fin: '2027-01-23T17:00:00-05:00', // solo para el recordatorio de calendario

  // Canción: reemplaza el archivo en docs/assets/audio/ y, si quieres,
  // indica desde qué segundo empieza (ej. 32 para saltar la introducción).
  cancion: 'assets/audio/cancion.mp3',
  cancionInicio: 0,

  lugar: 'Casa Felix de Leon',
  mapa: 'https://maps.app.goo.gl/KG8xvCY8AztUD1Lm9',

  // Número de WhatsApp para recibir avisos de quienes no podrán asistir.
  // Formato internacional sin "+" ni espacios. Ej. Ecuador: 5939XXXXXXXX
  // Si está vacío, no se muestra el enlace "Avisar a los novios".
  whatsapp: '',

  // Datos para transferencia (sección «Lluvia de sobres»)
  banco: {
    nombre: 'Banco Pichincha',
    tipo: 'Cuenta de ahorros',
    numero: '2204385003',
    titular: 'Andrea Zaldumbide',
    cedula: '1726681768',
  },
};
