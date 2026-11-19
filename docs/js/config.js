// ─────────────────────────────────────────────────────────────
//  Configuración general de la invitación.
//  Cambia aquí los datos y se actualizan en toda la página.
// ─────────────────────────────────────────────────────────────
window.BODA = {
  novio: 'Brandon',
  novia: 'Andrea',

  // Fecha y hora de la ceremonia (hora de Ecuador, UTC-5)
  fecha: '2027-01-23T11:00:00-05:00',
  fin: '2027-01-23T17:00:00-05:00', // solo para el recordatorio de calendario

  lugar: 'Casa Felix de Leon',
  mapa: 'https://maps.app.goo.gl/KG8xvCY8AztUD1Lm9',

  // Número de WhatsApp que recibe las confirmaciones.
  // Formato internacional sin "+" ni espacios. Ej. Ecuador: 5939XXXXXXXX
  whatsapp: '',

  // Fecha límite para confirmar (texto libre). Déjalo vacío para no mostrarla.
  confirmarAntesDe: '',

  banco: {
    nombre: 'Banco Pichincha',
    tipo: 'Cuenta de ahorros',
    numero: '2204385004',
    titular: 'Andrea Zaldumbide',
    cedula: '1726681768',
  },
};
