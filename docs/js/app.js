(() => {
  const C = window.BODA;
  const $ = (id) => document.getElementById(id);

  // ───────── Invitado (viene codificado en el enlace: ?i=...) ─────────
  function leerInvitado() {
    const codigo = new URLSearchParams(location.search).get('i');
    if (!codigo) return null;
    try {
      const b64 = codigo.replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const datos = JSON.parse(new TextDecoder().decode(bytes));
      return { nombre: String(datos.n || '').trim(), pases: Math.max(1, parseInt(datos.p, 10) || 1) };
    } catch {
      return null;
    }
  }
  const invitado = leerInvitado();

  if (invitado && invitado.nombre) {
    $('sobreNombre').textContent = invitado.nombre;
    $('sobrePara').hidden = false;
    document.title = `${invitado.nombre} · Boda de ${C.novio} & ${C.novia}`;
  }
  if (invitado) {
    $('pases').hidden = false;
    $('pasesNumero').textContent = invitado.pases;
    $('pasesTexto').textContent = invitado.pases === 1 ? 'lugar para ti' : 'lugares para ustedes';
  }

  // ───────── Sobre + música (tocadiscos) ─────────
  const audio = $('cancion');
  const sobre = $('sobre');
  const tocadiscos = $('tocadiscos');
  const discoMini = $('discoMini');
  audio.volume = 0.6;

  function actualizarMusica() {
    const sonando = !audio.paused;
    document.body.classList.toggle('sonando', sonando);
    $('estadoMusica').textContent = sonando ? 'Sonando' : 'En pausa';
    const etiqueta = sonando ? 'Pausar música' : 'Reproducir música';
    tocadiscos.setAttribute('aria-label', etiqueta);
    discoMini.setAttribute('aria-label', etiqueta);
  }
  const alternar = () => (audio.paused ? audio.play().catch(() => {}) : audio.pause());

  let abierta = false;
  function abrir() {
    if (abierta) return;
    abierta = true;
    audio.play().catch(() => {});
    sobre.classList.add('abriendo');
    setTimeout(() => {
      document.body.classList.remove('cerrado');
      document.body.classList.add('listo');
      sobre.classList.add('abierto');
    }, 1100);
  }
  $('abrir').addEventListener('click', abrir);
  $('abrir2').addEventListener('click', abrir);
  tocadiscos.addEventListener('click', alternar);
  discoMini.addEventListener('click', alternar);
  audio.addEventListener('play', actualizarMusica);
  audio.addEventListener('pause', actualizarMusica);
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });

  // El disco pequeño aparece cuando el tocadiscos de la portada sale de la pantalla
  new IntersectionObserver(([e]) => {
    discoMini.classList.toggle('visible', abierta && !e.isIntersecting);
  }).observe(tocadiscos);

  // ───────── Cuenta regresiva ─────────
  const objetivo = new Date(C.fecha).getTime();
  const celdas = {};
  document.querySelectorAll('#cuenta [data-u]').forEach((el) => (celdas[el.dataset.u] = el));
  function tic() {
    let resta = Math.max(0, objetivo - Date.now());
    if (resta === 0) {
      $('cuenta').hidden = true;
      $('cuentaFin').hidden = false;
      return;
    }
    const d = Math.floor(resta / 864e5); resta -= d * 864e5;
    const h = Math.floor(resta / 36e5); resta -= h * 36e5;
    const m = Math.floor(resta / 6e4); resta -= m * 6e4;
    const s = Math.floor(resta / 1e3);
    celdas.d.textContent = d;
    celdas.h.textContent = String(h).padStart(2, '0');
    celdas.m.textContent = String(m).padStart(2, '0');
    celdas.s.textContent = String(s).padStart(2, '0');
  }
  tic();
  setInterval(tic, 1000);

  // ───────── Enlaces: mapa, calendario, WhatsApp ─────────
  $('btnMapa').href = C.mapa;

  const utc = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const cal = new URL('https://calendar.google.com/calendar/render');
  cal.searchParams.set('action', 'TEMPLATE');
  cal.searchParams.set('text', `Boda de ${C.novio} & ${C.novia}`);
  cal.searchParams.set('dates', `${utc(C.fecha)}/${utc(C.fin)}`);
  cal.searchParams.set('details', `Ceremonia cristiana · 11:00 am\nCódigo de vestimenta: Formal / Elegante\n${location.origin + location.pathname}`);
  cal.searchParams.set('location', `${C.lugar} — ${C.mapa}`);
  $('btnCalendario').href = cal.toString();

  const quien = invitado && invitado.nombre ? invitado.nombre : '';
  const msjSi = quien
    ? `¡Hola ${C.novio} y ${C.novia}! Soy ${quien}. Con mucha alegría confirmo nuestra asistencia a su boda (${invitado.pases} ${invitado.pases === 1 ? 'pase' : 'pases'}). 🤍`
    : `¡Hola ${C.novio} y ${C.novia}! Con mucha alegría confirmo mi asistencia a su boda. Mi nombre es: `;
  const msjNo = quien
    ? `¡Hola ${C.novio} y ${C.novia}! Soy ${quien}. Lamentablemente no podré acompañarlos, pero les deseo muchas bendiciones. 🤍`
    : `¡Hola ${C.novio} y ${C.novia}! Lamentablemente no podré acompañarlos, pero les deseo muchas bendiciones. Mi nombre es: `;
  const wa = (texto) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`;
  $('btnSi').href = wa(msjSi);
  $('btnNo').href = wa(msjNo);
  if (C.confirmarAntesDe) $('confirmarFecha').textContent = ` antes del ${C.confirmarAntesDe}`;

  // ───────── Datos bancarios ─────────
  const b = C.banco;
  $('bancoNombre').textContent = b.nombre;
  $('bancoTipo').textContent = b.tipo;
  $('bancoNumero').textContent = `N° ${b.numero}`;
  $('bancoTitular').textContent = b.titular;
  $('bancoCedula').textContent = `C.I. ${b.cedula}`;

  function aviso(texto) {
    const el = $('aviso');
    el.textContent = texto;
    el.classList.add('visible');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => el.classList.remove('visible'), 2200);
  }
  $('copiar').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.numero);
      aviso('Número de cuenta copiado ✓');
    } catch {
      aviso(`N° ${b.numero}`);
    }
  });

  // ───────── Aparición al hacer scroll ─────────
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.revela').forEach((el) => io.observe(el));
})();
