'use strict';
// Grinser · página Foros y tutoriales (paginas_html/foros.html).
// Cada cuenta ve solo el foro de su rol: cliente, técnico o distribuidor. El administrador ve los tres.
// Para verlos hay que iniciar sesión. El contenido está en js/foros-data.js y lo que el administrador agrega
// o edita en el panel llega desde Google Sheets (GR.cargarTemasForo).
// Los videos de YouTube se muestran como miniatura y se cargan al hacer clic (la página no se vuelve pesada).
// Además: diagnóstico guiado en el foro de clientes («¿Qué le pasa a tu equipo?», GR.FOROS_DIAGNOSTICO),
// «¿Te sirvió esta guía?» en cada tema y Preguntas de la comunidad (se responden desde el panel).
(function () {
  const GR = window.GR;
  const app = document.querySelector('#foros-app');
  if (!app) return;

  // Qué foro ve cada rol. El contador (personal de la empresa) ve el de clientes.
  const FORO_DE_ROL = { cliente: 'cliente', tecnico: 'tecnico', distribuidor: 'distribuidor', contador: 'cliente' };
  let temas = GR.forosTemas(GR.read(GR.sheetsConfigured ? 'foros_temas_cache' : 'foros_temas', []));
  let foroAdmin = 'cliente';
  let busqueda = '';
  // Preguntas publicadas (Google Sheets o, sin Sheets, este navegador) y votos hechos en este navegador.
  let preguntas = GR.sheetsConfigured ? GR.read('foros_preguntas_cache', []) : GR.read('foros_preguntas', []).filter((q) => q.estado === 'respondida' && q.publicada !== 'no');
  const misVotos = GR.read('foros_votos_mios', {});
  let borrador = '';
  let temaPregunta = '';
  let enviando = false;
  let diag = { paso: 'inicio', ruta: [], resultado: null };
  const randomId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  let envioPregunta = randomId();
  const foroActual = () => {
    const user = GR.currentUser();
    if (!user) return null;
    return user.rol === 'admin' ? foroAdmin : (FORO_DE_ROL[user.rol] || 'cliente');
  };

  function portada(video, tema) {
    const id = GR.youtubeId(video.url);
    const titulo = video.titulo || tema.titulo;
    if (id) {
      return `<button type="button" class="foro-video foro-video-play" data-yt="${id}" data-titulo="${GR.esc(titulo)}" aria-label="Reproducir: ${GR.esc(titulo)}">
        <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
        <span class="foro-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
      </button>`;
    }
    return `<a class="foro-video foro-video-link" href="${GR.esc(video.url)}" target="_blank" rel="noopener">${GR.icon('camera', 34)}<b>Ver video</b><small>Se abre en otra pestaña</small></a>`;
  }

  const credito = (video) => (video.titulo || video.autor)
    ? `<p class="foro-credito">${GR.icon('camera', 14)} ${GR.esc(video.titulo || 'Video')}${video.autor ? ` · <span>${GR.esc(video.autor)}</span>` : ''}</p>` : '';

  function temaHtml(tema) {
    const videos = (tema.videos || []).filter((video) => video && video.url);
    const enlace = tema.enlace && tema.enlace.pagina
      ? `<a class="foro-enlace" href="${GR.pagePath(tema.enlace.pagina)}">${GR.esc(tema.enlace.texto || 'Ver más')} ${GR.icon('arrow-right', 15)}</a>` : '';
    return `
      <article class="foro-tema" id="${GR.esc(tema.id)}" data-tema="${GR.esc(tema.id)}">
        ${videos.length ? `<div class="foro-media">${portada(videos[0], tema)}</div>${credito(videos[0])}`
          : `<div class="foro-video foro-video-empty">${GR.icon(tema.icono || 'info', 34)}<b>Guía paso a paso</b><small>Sigue las indicaciones de abajo.</small></div>`}
        ${videos.length > 1 ? `<div class="foro-mas" role="group" aria-label="Más videos de este tema">
          ${videos.map((video, index) => `<button type="button" class="foro-mas-btn${index === 0 ? ' on' : ''}" data-video="${index}" title="${GR.esc(video.titulo || `Video ${index + 1}`)}">${GR.icon('camera', 14)} Video ${index + 1}</button>`).join('')}
        </div>` : ''}
        <div class="foro-tema-body">
          <h3>${GR.icon(tema.icono || 'info', 20)} ${GR.esc(tema.titulo)}</h3>
          ${tema.resumen ? `<p class="muted">${GR.esc(tema.resumen)}</p>` : ''}
          ${(tema.pasos || []).length || tema.consejo ? `<details>
            <summary>Ver la guía paso a paso</summary>
            ${(tema.pasos || []).length ? `<ol>${tema.pasos.map((paso) => `<li>${GR.esc(paso)}</li>`).join('')}</ol>` : ''}
            ${tema.consejo ? `<p class="foro-consejo">${GR.icon('info', 16)} ${GR.esc(tema.consejo)}</p>` : ''}
            <div class="foro-voto" data-voto-tema="${GR.esc(tema.id)}">${votoHtml(tema)}</div>
          </details>` : ''}
          ${enlace}
        </div>
      </article>`;
  }

  // ── «¿Te sirvió esta guía?» ────────────────────────────────────────────────
  function votoHtml(tema) {
    const voto = misVotos[tema.id];
    if (voto === 'si') return `<span class="foro-voto-ok">${GR.icon('check', 16)} ¡Gracias! Nos alegra que te haya servido.</span>`;
    if (voto === 'no') {
      return `<span class="foro-voto-ok">Gracias por avisarnos. Vamos a mejorar esta guía.</span>
        <a class="foro-voto-wa" href="${GR.waLink(`Hola Grinser, la guía «${tema.titulo}» no me sirvió. Necesito ayuda con: `)}" target="_blank" rel="noopener">${GR.waIcon(15)} Cuéntanos qué te faltó</a>`;
    }
    return `<span>¿Te sirvió esta guía?</span>
      <button type="button" class="foro-voto-btn" data-votar="si">Sí</button>
      <button type="button" class="foro-voto-btn" data-votar="no">No</button>`;
  }

  function votar(temaId, voto) {
    misVotos[temaId] = voto;
    GR.write('foros_votos_mios', misVotos);
    const tema = temas.find((t) => t.id === temaId);
    const box = app.querySelector(`[data-voto-tema="${CSS.escape(temaId)}"]`);
    if (box && tema) box.innerHTML = votoHtml(tema);
    if (GR.sheetsConfigured) {
      GR.votarGuiaForo(temaId, voto).catch(() => {});
    } else {
      const votos = GR.read('foros_votos', {});
      votos[temaId] = votos[temaId] || { si: 0, no: 0 };
      votos[temaId][voto] += 1;
      GR.write('foros_votos', votos);
    }
  }

  // ── Diagnóstico guiado (foro de clientes) ──────────────────────────────────
  function diagHtml() {
    const D = GR.FOROS_DIAGNOSTICO;
    const ruta = diag.ruta.length ? `<p class="diag-ruta">${diag.ruta.map((t) => GR.esc(t)).join(' <span aria-hidden="true">›</span> ')}</p>` : '';
    if (diag.resultado) {
      const r = diag.resultado;
      const guias = (r.guias || []).map((id) => temas.find((t) => t.id === id && t.activo !== false)).filter(Boolean);
      return `
        <div class="diag-head"><b>${GR.icon('check', 18)} Esto te puede ayudar</b><button type="button" class="link-btn" data-diag-reset>Empezar de nuevo</button></div>
        ${ruta}
        ${r.nota ? `<p class="diag-nota">${GR.esc(r.nota)}</p>` : ''}
        ${guias.length ? `<div class="diag-guias">${guias.map((t) => `<button type="button" class="diag-guia" data-ir-guia="${GR.esc(t.id)}">${GR.icon(t.icono || 'info', 18)}<span>${GR.esc(t.titulo)}</span>${GR.icon('arrow-right', 16)}</button>`).join('')}</div>` : ''}
        <div class="diag-wa">
          <p>${guias.length ? '¿No se resolvió? Escríbenos y te ayudamos.' : 'Este caso lo vemos mejor contigo: escríbenos y ya va el problema escrito.'}</p>
          <div class="diag-wa-campos">
            <label>Modelo de tu equipo (opcional)<input data-diag-modelo maxlength="60" placeholder="Ej. Ricoh IM C3000"></label>
            ${r.pedirCodigo ? '<label>Código de error (opcional)<input data-diag-codigo maxlength="30" placeholder="Ej. SC 542"></label>' : ''}
          </div>
          <button type="button" class="btn btn-primary" data-diag-wa>${GR.waIcon(18)} Escribir por WhatsApp</button>
        </div>`;
    }
    const paso = D[diag.paso] || D.inicio;
    return `
      <div class="diag-head"><b>${GR.icon('headset', 18)} Diagnóstico rápido</b>${diag.ruta.length ? '<button type="button" class="link-btn" data-diag-back>← Volver</button>' : ''}</div>
      ${ruta}
      <h3 class="diag-pregunta">${GR.esc(paso.pregunta)}</h3>
      <div class="diag-opciones">${paso.opciones.map((op, i) => `<button type="button" class="diag-op" data-diag-op="${i}">${op.icono ? GR.icon(op.icono, 18) : ''}<span>${GR.esc(op.texto)}</span>${GR.icon('chevron-right', 16)}</button>`).join('')}</div>`;
  }

  function pintarDiag() {
    const box = app.querySelector('#foro-diag');
    if (box) box.innerHTML = diagHtml();
  }

  function elegirDiag(index) {
    const paso = GR.FOROS_DIAGNOSTICO[diag.paso];
    const op = paso && paso.opciones[index];
    if (!op) return;
    diag.ruta.push(op.texto);
    diag.historial = [...(diag.historial || []), diag.paso];
    if (op.ir) diag.paso = op.ir;
    else diag.resultado = op;
    pintarDiag();
  }

  function irAGuia(id) {
    let card = app.querySelector(`[data-tema="${CSS.escape(id)}"]`);
    if (!card && busqueda) { busqueda = ''; render(); card = app.querySelector(`[data-tema="${CSS.escape(id)}"]`); }
    if (!card) return;
    const details = card.querySelector('details');
    if (details) details.open = true;
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card.classList.remove('foro-destacado');
    void card.offsetWidth;
    card.classList.add('foro-destacado');
  }

  function whatsappDiag() {
    const r = diag.resultado || {};
    const modelo = (app.querySelector('[data-diag-modelo]') || {}).value || '';
    const codigo = (app.querySelector('[data-diag-codigo]') || {}).value || '';
    const lineas = ['Hola Grinser, necesito ayuda con mi equipo.', r.whatsapp || `Problema: ${diag.ruta.join(' › ')}`];
    if (r.whatsapp) lineas.push(`(${diag.ruta.join(' › ')})`);
    if (modelo.trim()) lineas.push(`Modelo: ${modelo.trim()}`);
    if (codigo.trim()) lineas.push(`Código de error: ${codigo.trim()}`);
    window.open(GR.waLink(lineas.join('\n')), '_blank', 'noopener');
  }

  // ── Preguntas de la comunidad ──────────────────────────────────────────────
  function preguntasHtml(clave) {
    const user = GR.currentUser();
    const lista = preguntas.filter((q) => q.rol === clave);
    const delForo = temas.filter((t) => t.rol === clave && t.activo !== false);
    const tituloTema = (id) => (temas.find((t) => t.id === id) || {}).titulo;
    return `
      <div class="foro-preg-head">
        <h2>${GR.icon('users', 22)} Preguntas de la comunidad</h2>
        <p class="muted">Preguntas de otras cuentas de este foro, respondidas por el equipo de Grinser.</p>
      </div>
      ${lista.length ? `<div class="foro-preg-lista">${lista.map((q) => `
        <details class="foro-preg">
          <summary><span class="foro-preg-q">${GR.esc(q.pregunta)}</span>${tituloTema(q.tema) ? `<span class="pill">${GR.esc(tituloTema(q.tema))}</span>` : ''}</summary>
          <div class="foro-preg-r"><b>${GR.icon('check', 15)} Respuesta de Grinser</b><p>${GR.esc(q.respuesta)}</p></div>
          <small class="muted">Preguntó ${GR.esc(q.nombre || 'un usuario')} · ${GR.esc(q.fecha || '')}</small>
        </details>`).join('')}</div>`
        : '<p class="foro-preg-vacio">Aún no hay preguntas publicadas en este foro. ¡Haz la primera!</p>'}
      <form class="foro-preg-form" id="foro-preg-form" novalidate>
        <h3>Haz tu pregunta</h3>
        <div class="foro-preg-campos">
          <label>Sobre qué tema (opcional)<select data-preg-tema><option value="">Pregunta general</option>${delForo.map((t) => `<option value="${GR.esc(t.id)}"${t.id === temaPregunta ? ' selected' : ''}>${GR.esc(t.titulo)}</option>`).join('')}</select></label>
          <label class="foro-preg-texto">Tu pregunta<textarea data-preg-texto rows="3" maxlength="1200" placeholder="Cuéntanos qué necesitas: modelo del equipo, qué intentaste y qué pasa.">${GR.esc(borrador)}</textarea></label>
          <input type="text" name="website" tabindex="-1" autocomplete="off" class="sr-only" aria-hidden="true">
        </div>
        <p class="err" id="foro-preg-err" role="alert" hidden></p>
        <div class="foro-preg-pie">
          <small class="muted">Te responderemos por correo a ${GR.esc(user.email)}. Si la respuesta sirve a otros, la publicaremos aquí solo con tu nombre de pila.</small>
          <button class="btn btn-primary" ${enviando ? 'disabled' : ''}>${GR.icon('mail', 16)} Enviar pregunta</button>
        </div>
      </form>`;
  }

  async function enviarPregunta(form) {
    const err = form.querySelector('#foro-preg-err');
    const texto = borrador.trim();
    if (texto.length < 10) { err.textContent = 'Escribe tu pregunta con un poco más de detalle.'; err.hidden = false; return; }
    const user = GR.currentUser();
    const datos = { rol: foroActual(), tema: temaPregunta, nombre: user.nombre, email: user.email, pregunta: texto };
    enviando = true;
    err.hidden = true;
    form.querySelector('button').disabled = true;
    try {
      if (GR.sheetsConfigured) {
        await GR.preguntarForo(datos, envioPregunta, form.elements.website.value);
      } else {
        const todas = GR.read('foros_preguntas', []);
        todas.unshift({ ...datos, id: `PF-${Date.now()}`, fecha: new Date().toLocaleString('es-PE'), estado: 'pendiente', publicada: 'no' });
        GR.write('foros_preguntas', todas);
      }
      borrador = ''; temaPregunta = ''; envioPregunta = randomId();
      GR.toast('¡Pregunta enviada! Te avisaremos por correo cuando la respondamos.');
      const box = app.querySelector('#foro-preguntas');
      if (box) box.innerHTML = preguntasHtml(foroActual());
    } catch (error) {
      err.textContent = /no reconocida/i.test(error.message)
        ? 'Las preguntas todavía no están activas. Mientras tanto, escríbenos por WhatsApp.'
        : `No se pudo enviar la pregunta: ${error.message}`;
      err.hidden = false;
    } finally {
      enviando = false;
      const btn = app.querySelector('#foro-preg-form button');
      if (btn) btn.disabled = false;
    }
  }

  function foroHtml(clave) {
    const info = GR.FOROS_INFO[clave];
    const q = busqueda.trim().toLowerCase();
    const delForo = temas.filter((tema) => tema.rol === clave && tema.activo !== false);
    const lista = q ? delForo.filter((tema) => [tema.titulo, tema.resumen, ...(tema.pasos || [])].join(' ').toLowerCase().includes(q)) : delForo;
    return `
      <div class="foro-head">
        <div><h2>${GR.esc(info.titulo)}</h2><p class="muted">${GR.esc(info.intro)}</p></div>
        ${delForo.length > 3 ? `<label class="search search-sm foro-buscar"><span class="sr-only">Buscar en el foro</span>${GR.icon('search', 16)}<input type="search" data-foro-buscar placeholder="Buscar una guía…" value="${GR.esc(busqueda)}"></label>` : ''}
      </div>
      ${clave === 'cliente' && !q ? `<section class="foro-diag" id="foro-diag" aria-live="polite">${diagHtml()}</section>` : ''}
      ${lista.length ? `<div class="foro-grid">${lista.map(temaHtml).join('')}</div>`
        : delForo.length ? `<div class="foro-vacio">${GR.icon('search', 30)}<b>Sin resultados</b><p>No encontramos guías con «${GR.esc(busqueda)}». Prueba con otra palabra o escríbenos.</p></div>`
          : `<div class="foro-vacio">${GR.icon('clock', 30)}<b>Muy pronto</b><p>Estamos preparando las guías y videos de este foro.</p></div>`}
      <section class="foro-preguntas" id="foro-preguntas">${preguntasHtml(clave)}</section>
      <p class="foro-aviso">Los videos son de sus autores (fabricantes, distribuidores y técnicos) y se muestran desde YouTube. El procedimiento puede variar según el modelo de tu equipo.</p>
      <div class="foro-ayuda">
        <div><b>¿No encuentras lo que buscas?</b><p>Escríbenos y te ayudamos con tu equipo.</p></div>
        <a class="btn btn-primary" href="${GR.waLink('Hola Grinser, tengo una consulta sobre mi equipo.')}" target="_blank" rel="noopener">${GR.waIcon(18)} Escríbenos por WhatsApp</a>
      </div>`;
  }

  function render() {
    const foco = document.activeElement && document.activeElement.matches('[data-foro-buscar]');
    const user = GR.currentUser();
    if (!user) {
      app.innerHTML = `
        <div class="foro-login">
          ${GR.icon('lock', 34)}
          <h2>Inicia sesión para ver tu foro</h2>
          <p>Cada cuenta ve las guías y videos de su tipo: clientes, técnicos o distribuidores.</p>
          <button type="button" class="btn btn-primary" data-foro-login>Iniciar sesión o crear cuenta</button>
        </div>`;
      return;
    }
    if (user.rol === 'admin') {
      app.innerHTML = `
        <div class="foro-tabs" role="tablist" aria-label="Foros">
          ${Object.keys(GR.FOROS_INFO).map((clave) => `<button type="button" role="tab" aria-selected="${clave === foroAdmin}" class="foro-tab${clave === foroAdmin ? ' active' : ''}" data-foro="${clave}">${GR.esc(GR.FOROS_INFO[clave].titulo)}</button>`).join('')}
        </div>
        <p class="note">Como administrador ves los tres foros. Cada cliente, técnico o distribuidor ve solo el suyo. Para agregar o editar temas: panel → «Foros y tutoriales».</p>
        ${foroHtml(foroAdmin)}`;
    } else {
      app.innerHTML = foroHtml(FORO_DE_ROL[user.rol] || 'cliente');
    }
    if (foco) {
      const input = app.querySelector('[data-foro-buscar]');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    }
  }

  function reproducir(boton) {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${boton.dataset.yt}?autoplay=1&rel=0`;
    iframe.title = boton.dataset.titulo || 'Video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    const caja = document.createElement('div');
    caja.className = 'foro-video';
    caja.appendChild(iframe);
    boton.replaceWith(caja);
  }

  app.addEventListener('click', (e) => {
    if (e.target.closest('[data-foro-login]')) GR.openAuth('login', { onSuccess: render });
    const tab = e.target.closest('[data-foro]');
    if (tab) { foroAdmin = tab.dataset.foro; busqueda = ''; render(); return; }
    const votoBtn = e.target.closest('[data-votar]');
    if (votoBtn) { votar(votoBtn.closest('[data-voto-tema]').dataset.votoTema, votoBtn.dataset.votar); return; }
    const op = e.target.closest('[data-diag-op]');
    if (op) { elegirDiag(Number(op.dataset.diagOp)); return; }
    if (e.target.closest('[data-diag-back]')) {
      diag.paso = (diag.historial || []).pop() || 'inicio';
      diag.ruta.pop();
      pintarDiag();
      return;
    }
    if (e.target.closest('[data-diag-reset]')) { diag = { paso: 'inicio', ruta: [], resultado: null }; pintarDiag(); return; }
    if (e.target.closest('[data-diag-wa]')) { whatsappDiag(); return; }
    const guia = e.target.closest('[data-ir-guia]');
    if (guia) { irAGuia(guia.dataset.irGuia); return; }
    const play = e.target.closest('[data-yt]');
    if (play) { reproducir(play); return; }
    const cambiar = e.target.closest('[data-video]');
    if (cambiar) {
      const card = cambiar.closest('[data-tema]');
      const tema = temas.find((item) => item.id === card.dataset.tema);
      const video = tema && tema.videos[Number(cambiar.dataset.video)];
      if (!video) return;
      card.querySelector('.foro-media').innerHTML = portada(video, tema);
      const cred = card.querySelector('.foro-credito');
      if (cred) cred.outerHTML = credito(video);
      card.querySelectorAll('[data-video]').forEach((b) => b.classList.toggle('on', b === cambiar));
      const nuevo = card.querySelector('[data-yt]');
      if (nuevo) reproducir(nuevo);
    }
  });
  app.addEventListener('input', (e) => {
    if (e.target.matches('[data-foro-buscar]')) { busqueda = e.target.value; render(); }
    if (e.target.matches('[data-preg-texto]')) borrador = e.target.value;
  });
  app.addEventListener('change', (e) => {
    if (e.target.matches('[data-preg-tema]')) temaPregunta = e.target.value;
  });
  app.addEventListener('submit', (e) => {
    if (e.target.id !== 'foro-preg-form') return;
    e.preventDefault();
    if (!enviando) enviarPregunta(e.target);
  });
  async function cargarPreguntas() {
    if (!GR.sheetsConfigured) return GR.read('foros_preguntas', []).filter((q) => q.estado === 'respondida' && q.publicada !== 'no');
    try {
      const result = await GR.listarPreguntasForo();
      const lista = (result.data && Array.isArray(result.data.preguntas)) ? result.data.preguntas : [];
      GR.write('foros_preguntas_cache', lista);
      return lista;
    } catch (error) {
      return GR.read('foros_preguntas_cache', []);
    }
  }

  window.addEventListener('gr:session', render);
  (GR.authReady || Promise.resolve()).then(async () => {
    render();
    const [guardados, publicadas] = await Promise.all([GR.cargarTemasForo(), cargarPreguntas()]);
    temas = GR.forosTemas(guardados);
    preguntas = publicadas;
    render();
  });
})();
