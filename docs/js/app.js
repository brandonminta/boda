(() => {
  const C = window.BODA;
  const $ = (id) => document.getElementById(id);

  // ───────── Invitado ─────────
  // Enlace nuevo: ?i=<código fijo de 8 letras>. Los datos están cifrados en datos/invitados.json
  // y solo se pueden leer con ese código (la lista completa no queda expuesta).
  // Enlace antiguo: ?i=<datos en base64>, se sigue aceptando.
  const enc = new TextEncoder();
  const b64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const normalizar = (d) => ({
    nombre: String(d.n || '').trim(),
    pases: Math.max(1, parseInt(d.p, 10) || 1),
    saludo: String(d.s || '').trim(),
  });

  async function leerInvitado() {
    const codigo = (new URLSearchParams(location.search).get('i') || '').trim();
    if (!codigo) return null;
    try {
      if (/^[a-z0-9]{8}$/i.test(codigo)) {
        const id = codigo.toLowerCase();
        const ref = hex(await crypto.subtle.digest('SHA-256', enc.encode('ref:' + id))).slice(0, 16);
        const tabla = await (await fetch('datos/invitados.json', { cache: 'no-cache' })).json();
        if (!tabla[ref]) return null;
        const bruto = b64(tabla[ref]);
        const clave = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('clave:' + id)), 'AES-GCM', false, ['decrypt']);
        const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bruto.slice(0, 12) }, clave, bruto.slice(12));
        return normalizar(JSON.parse(new TextDecoder().decode(plano)));
      }
      return normalizar(JSON.parse(new TextDecoder().decode(b64(codigo))));
    } catch {
      return null;
    }
  }

  function aplicar(invitado) {
    const uno = invitado.pases === 1;
    const nombre = invitado.nombre;
    // Saludo: viene en el enlace (columna "saludo" del CSV) o se deduce
    const saludo = invitado.saludo
      || (/^familia\b/i.test(nombre) ? 'Estimada' : uno ? 'Querido(a)' : 'Queridos');
    // Registro: plural → ustedes · "Estimado/a" o "Apreciado/a" → usted · "Querido/a" → tú
    const forma = !uno ? 'ustedes' : /^(estimad|apreciad)/i.test(saludo) ? 'usted' : 'tu';
    const T = (ustedes, usted, tu) => ({ ustedes, usted, tu })[forma];

    if (nombre) document.title = `${nombre} · Boda de ${C.novio} & ${C.novia}`;
    const lineaSaludo = nombre ? `${saludo} ${nombre}:` : `${saludo}:`;

    $('sobreSaludo').textContent = lineaSaludo;
    $('sobreSaludo').hidden = false;
    $('sobreTexto').textContent = T(
      'Gracias por acompañarnos en esta fecha tan especial. Con mucho agrado les presentamos su invitación a nuestra boda.',
      'Gracias por acompañarnos en esta fecha tan especial. Con mucho agrado le presentamos su invitación a nuestra boda.',
      'Gracias por acompañarnos en esta fecha tan especial. Con mucho agrado te presentamos tu invitación a nuestra boda.');

    $('saludo').textContent = lineaSaludo;
    $('mensajeTexto').textContent = T(
      'Con mucha alegría queremos que sean parte del día en que uniremos nuestras vidas ante Dios.',
      'Con mucha alegría queremos que sea parte del día en que uniremos nuestras vidas ante Dios.',
      'Con mucha alegría queremos que seas parte del día en que uniremos nuestras vidas ante Dios.');
    $('pasesNumero').textContent = invitado.pases;
    $('pasesTexto').textContent = T(
      `${invitado.pases === 1 ? 'lugar' : 'lugares'} para ustedes`, 'lugar para usted', 'lugar para ti');
    $('pasesNota').textContent = T(
      'Si no pudieran acompañarnos, les pedimos avisarnos lo antes posible.',
      'Si no pudiera acompañarnos, le pedimos avisarnos lo antes posible.',
      'Si no pudieras acompañarnos, te pedimos avisarnos lo antes posible.');
    $('mensaje').hidden = false;

    // Aviso discreto por WhatsApp (solo si hay número configurado y viene un invitado)
    if (C.whatsapp) {
      const quien = invitado.nombre ? `Soy ${invitado.nombre}. ` : '';
      const texto = `¡Hola ${C.novio} y ${C.novia}! ${quien}Lamentablemente no podremos acompañarlos en su boda. Les deseamos muchas bendiciones. 🤍`;
      $('btnAviso').href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`;
      $('btnAviso').hidden = false;
    }
  }


  // El saludo del sobre aparece suavemente cuando ya se leyó el invitado
  leerInvitado().then((invitado) => {
    if (invitado) aplicar(invitado);
    document.body.classList.add('invitado-listo');
  });

  // ───────── Sobre + música (tocadiscos) ─────────
  const audio = $('cancion');
  const sobre = $('sobre');
  const tocadiscos = $('tocadiscos');
  const discoMini = $('discoMini');
  audio.volume = 0.6;
  audio.src = C.cancion || 'assets/audio/cancion.mp3';
  const inicio = Number(C.cancionInicio) || 0;
  // Empieza en el segundo elegido y, al terminar, vuelve a ese mismo punto
  audio.addEventListener('loadedmetadata', () => { if (inicio && audio.currentTime < inicio) audio.currentTime = inicio; }, { once: true });
  audio.addEventListener('ended', () => { audio.currentTime = inicio; audio.play().catch(() => {}); });

  function actualizarMusica() {
    const sonando = !audio.paused;
    document.body.classList.toggle('sonando', sonando);
    $('estadoMusica').textContent = sonando ? 'Sonando' : 'En pausa';
    const etiqueta = sonando ? 'Pausar música' : 'Reproducir música';
    tocadiscos.setAttribute('aria-label', etiqueta);
    discoMini.setAttribute('aria-label', etiqueta);
  }
  const alternar = () => (audio.paused ? audio.play().catch(() => {}) : audio.pause());

  // Al recargar, el navegador volvería a la sección donde estaba: siempre empezamos desde arriba
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  let abierta = false;
  function abrir() {
    if (abierta) return;
    abierta = true;
    window.scrollTo(0, 0);
    audio.play().catch(() => {});
    const rapido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = rapido ? [0, 0, 0] : [1000, 2100, 2800];
    // 1) se rompe el sello y se abre la solapa
    sobre.classList.add('abriendo');
    // 2) la carta sale del sobre
    setTimeout(() => sobre.classList.add('carta-fuera'), t[0]);
    // 3) se acerca y la luz inunda la pantalla
    setTimeout(() => sobre.classList.add('final'), t[1]);
    // 4) aparece la invitación
    setTimeout(() => {
      window.scrollTo(0, 0);
      document.body.classList.remove('cerrado');
      document.body.classList.add('listo');
      sobre.classList.add('abierto');
    }, t[2]);
  }
  $('abrir').addEventListener('click', abrir);
  $('cartaSobre').addEventListener('click', abrir);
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
  cal.searchParams.set('details', `Ceremonia cristiana · 10:30 a. m.\nCódigo de vestimenta: Formal\n${location.origin + location.pathname}`);
  cal.searchParams.set('location', `${C.lugar} — ${C.mapa}`);
  $('btnCalendario').href = cal.toString();

  // ───────── Datos para transferencia ─────────
  const b = C.banco;
  if (b) {
    $('bancoNombre').textContent = b.nombre;
    $('bancoTipo').textContent = b.tipo;
    $('bancoNumero').textContent = `N° ${b.numero}`;
    $('bancoTitular').textContent = b.titular;
    $('bancoCedula').textContent = `C.I. ${b.cedula}`;
    const copiar = $('copiar');
    const original = copiar.textContent;
    copiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.numero);
        copiar.textContent = 'Número copiado ✓';
      } catch {
        copiar.textContent = `N° ${b.numero}`;
      }
      clearTimeout(copiar.t);
      copiar.t = setTimeout(() => (copiar.textContent = original), 2400);
    });
  }

  // ───────── Aparición al hacer scroll ─────────
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.revela').forEach((el) => io.observe(el));
})();
