'use strict';
// Grinser · panel: «Foros y tutoriales». Agrega, edita, oculta y borra temas de los foros por rol.
// Los temas de fábrica (js/foros-data.js) no se borran: al editarlos u ocultarlos se guarda una copia con el
// mismo id en Google Sheets (google-apps-script/ForosGrinser.gs), y «Restaurar original» la quita.
// Sin Google Sheets, los cambios quedan solo en este navegador.
// También: Preguntas de la comunidad (responder, publicar, borrar) y los votos «¿Te sirvió esta guía?» de cada tema.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const NOMBRE = { cliente: 'Clientes', tecnico: 'Técnicos', distribuidor: 'Distribuidores' };
  let guardados = [];
  let cargado = false;
  let foro = 'cliente';
  let editando = null;
  let ocupado = false;
  let preguntas = [];
  let votos = {};
  let pregEstado = 'cargando'; // cargando | ok | sin-script | error
  let verRespondidas = false;

  const temas = () => GR.forosTemas(guardados);
  const votosDe = (id) => {
    const v = votos[id];
    if (!v || !(v.si + v.no)) return '';
    const pct = Math.round((v.si / (v.si + v.no)) * 100);
    return ` · <span class="fo-votos${pct < 60 ? ' bajo' : ''}" title="«¿Te sirvió esta guía?»">👍 ${v.si} · 👎 ${v.no} (${pct} % útil)</span>`;
  };
  const slug = (text) => String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

  async function cargar() {
    const note = $('#fo-note');
    try {
      if (GR.sheetsConfigured) {
        const result = await GR.listarForos();
        guardados = (result.data && Array.isArray(result.data.temas)) ? result.data.temas : [];
        GR.write('foros_temas_cache', guardados);
        note.hidden = true;
      } else {
        guardados = GR.read('foros_temas', []);
        note.textContent = 'Google Sheets no está conectado: los cambios se guardan solo en este navegador.';
        note.hidden = false;
      }
    } catch (error) {
      guardados = GR.read('foros_temas_cache', []);
      note.textContent = /no reconocida/i.test(error.message)
        ? 'Falta instalar ForosGrinser.gs en Google Apps Script (instrucciones al inicio del archivo). Mientras tanto ves los temas de fábrica y no se pueden guardar cambios.'
        : `No se pudieron cargar los temas guardados: ${error.message}`;
      note.hidden = false;
    }
    cargado = true;
    render();
    cargarPreguntas();
  }

  // ── Preguntas de la comunidad y votos ──────────────────────────────────────
  async function cargarPreguntas() {
    pregEstado = 'cargando';
    renderPreguntas();
    try {
      if (GR.sheetsConfigured) {
        const result = await GR.adminPreguntasForo(GR.adminKey('ver las preguntas del foro'));
        preguntas = (result.data && Array.isArray(result.data.preguntas)) ? result.data.preguntas : [];
        votos = (result.data && result.data.votos) || {};
      } else {
        preguntas = GR.read('foros_preguntas', []);
        votos = GR.read('foros_votos', {});
      }
      pregEstado = 'ok';
    } catch (error) {
      pregEstado = /no reconocida/i.test(error.message) ? 'sin-script' : 'error';
      if (pregEstado === 'error') { GR.forgetAdminKey?.(); GR.toast(`No se pudieron cargar las preguntas: ${error.message}`, 'error'); }
    }
    renderPreguntas();
    render();
  }

  function renderPreguntas() {
    const box = $('#fo-preguntas');
    if (!box) return;
    const pendientes = preguntas.filter((q) => q.estado !== 'respondida');
    const respondidas = preguntas.filter((q) => q.estado === 'respondida');
    const lista = verRespondidas ? preguntas : pendientes;
    const tituloTema = (id) => (temas().find((t) => t.id === id) || {}).titulo;
    box.innerHTML = `
      <div class="rq-head">
        <h3>${GR.icon('users', 18)} Preguntas de la comunidad ${pendientes.length ? `<b class="rq-count">${pendientes.length}</b>` : ''}</h3>
        <div class="rq-tools">
          ${respondidas.length ? `<button type="button" class="link-btn" data-fq-toggle>${verRespondidas ? 'Ver solo pendientes' : `Ver también respondidas (${respondidas.length})`}</button>` : ''}
          <button type="button" class="btn btn-sm" data-fq-refresh>${GR.icon('refresh', 15)} Actualizar</button>
        </div>
      </div>
      ${pregEstado === 'cargando' ? '<p class="muted rq-empty">Cargando preguntas…</p>'
        : pregEstado === 'sin-script' ? '<p class="muted rq-empty">Falta instalar ForosGrinser.gs en Google Apps Script para recibir preguntas.</p>'
          : pregEstado === 'error' ? '<p class="muted rq-empty">No se pudieron cargar las preguntas.</p>'
            : !lista.length ? '<p class="muted rq-empty">No hay preguntas pendientes. Llegan desde la página «Foros y tutoriales».</p>'
              : `<ul class="rq-list">${lista.map((q) => `
                <li class="rq-item fq-item${q.estado === 'respondida' ? ' rq-aceptada' : ''}" data-fq="${GR.esc(q.id)}">
                  <div class="rq-main">
                    <div class="rq-title"><span class="pill rq-rol">${NOMBRE[q.rol] || GR.esc(q.rol)}</span><b>${GR.esc(q.nombre)}</b><span class="muted">· ${GR.esc(q.email)}</span>${tituloTema(q.tema) ? `<span class="pill">${GR.esc(tituloTema(q.tema))}</span>` : ''}</div>
                    <p class="rq-msg">${GR.esc(q.pregunta)}</p>
                    <label class="fq-label">Respuesta<textarea data-fq-resp rows="3" maxlength="3000" placeholder="Escribe la respuesta…">${GR.esc(q.respuesta || '')}</textarea></label>
                    <div class="fq-opciones">
                      <label class="l-check"><input type="checkbox" data-fq-pub ${q.estado === 'respondida' && q.publicada === 'no' ? '' : 'checked'}> Publicar en el foro</label>
                      <label class="l-check"><input type="checkbox" data-fq-avisar ${q.estado === 'respondida' ? '' : 'checked'}> Avisarle por correo</label>
                    </div>
                    <small class="muted">${GR.esc(q.fecha || '')}${q.respondida ? ` · Respondida el ${GR.esc(q.respondida)}${q.publicada === 'no' ? ' (no publicada)' : ''}` : ''}</small>
                  </div>
                  <div class="rq-actions">
                    <button type="button" class="btn btn-primary btn-sm" data-fq-save ${ocupado ? 'disabled' : ''}>${GR.icon('check', 15)} ${q.estado === 'respondida' ? 'Actualizar' : 'Responder'}</button>
                    <button type="button" class="icon-btn danger" data-fq-del aria-label="Eliminar pregunta" ${ocupado ? 'disabled' : ''}>${GR.icon('trash', 16)}</button>
                  </div>
                </li>`).join('')}</ul>`}`;
  }

  async function responder(item) {
    const id = item.dataset.fq;
    const respuesta = item.querySelector('[data-fq-resp]').value.trim();
    const publicada = item.querySelector('[data-fq-pub]').checked;
    const avisar = item.querySelector('[data-fq-avisar]').checked;
    if (respuesta.length < 2) { GR.toast('Escribe la respuesta.', 'error'); item.querySelector('[data-fq-resp]').focus(); return; }
    ocupado = true; renderPreguntas();
    try {
      if (GR.sheetsConfigured) {
        const result = await GR.responderPreguntaForo(GR.adminKey('responder la pregunta'), id, respuesta, publicada, avisar);
        const actual = (result.data && result.data.pregunta) || {};
        preguntas = preguntas.map((q) => (q.id === id ? { ...q, ...actual } : q));
      } else {
        preguntas = preguntas.map((q) => (q.id === id ? { ...q, respuesta, estado: 'respondida', publicada: publicada ? 'si' : 'no', respondida: new Date().toLocaleString('es-PE') } : q));
        GR.write('foros_preguntas', preguntas);
      }
      GR.toast(publicada ? 'Respuesta guardada y publicada en el foro.' : 'Respuesta guardada (no publicada).');
    } catch (error) {
      GR.toast(`No se pudo guardar la respuesta: ${error.message}`, 'error');
    } finally {
      ocupado = false; renderPreguntas();
    }
  }

  async function borrarPregunta(id) {
    if (!confirm('¿Eliminar esta pregunta? Si estaba publicada, deja de verse en el foro.')) return;
    ocupado = true; renderPreguntas();
    try {
      if (GR.sheetsConfigured) await GR.borrarPreguntaForo(GR.adminKey('borrar la pregunta'), id);
      preguntas = preguntas.filter((q) => q.id !== id);
      if (!GR.sheetsConfigured) GR.write('foros_preguntas', preguntas);
      GR.toast('Pregunta eliminada.');
    } catch (error) {
      GR.toast(`No se pudo eliminar: ${error.message}`, 'error');
    } finally {
      ocupado = false; renderPreguntas();
    }
  }

  function render() {
    const todos = temas();
    $('#fo-roles').innerHTML = Object.keys(NOMBRE).map((clave) => {
      const n = todos.filter((t) => t.rol === clave && t.activo !== false).length;
      return `<button type="button" class="foro-tab${clave === foro ? ' active' : ''}" data-fo-rol="${clave}" aria-pressed="${clave === foro}">${NOMBRE[clave]} <b>${n}</b></button>`;
    }).join('');
    const lista = todos.filter((t) => t.rol === foro);
    $('#fo-list').innerHTML = !cargado ? '<p class="muted">Cargando temas…</p>'
      : !lista.length ? '<p class="muted">Este foro aún no tiene temas. Crea el primero con «Nuevo tema».</p>'
        : `<ul class="fo-list">${lista.map((t) => {
          const videos = (t.videos || []).length;
          const estado = t.activo === false ? '<span class="pill">Oculto</span>'
            : t.deFabrica && t.editado ? '<span class="pill fo-pill-edit">De fábrica · editado</span>'
              : t.deFabrica ? '<span class="pill">De fábrica</span>' : '<span class="pill ok">Agregado por ti</span>';
          return `
            <li class="fo-item${t.activo === false ? ' off' : ''}">
              <span class="fo-ic">${GR.icon(t.icono || 'info', 20)}</span>
              <div class="fo-main">
                <b>${GR.esc(t.titulo)}</b>
                <small class="muted">${videos} ${videos === 1 ? 'video' : 'videos'} · ${(t.pasos || []).length} pasos · orden ${t.orden || 0}${votosDe(t.id)}</small>
              </div>
              ${estado}
              <div class="fo-actions">
                <button type="button" class="btn btn-sm" data-fo-edit="${GR.esc(t.id)}" ${ocupado ? 'disabled' : ''}>${GR.icon('edit', 15)} Editar</button>
                <button type="button" class="btn btn-sm" data-fo-toggle="${GR.esc(t.id)}" ${ocupado ? 'disabled' : ''}>${t.activo === false ? 'Mostrar' : 'Ocultar'}</button>
                ${t.deFabrica && t.editado ? `<button type="button" class="btn btn-sm" data-fo-restore="${GR.esc(t.id)}" ${ocupado ? 'disabled' : ''}>Restaurar original</button>` : ''}
                ${!t.deFabrica ? `<button type="button" class="icon-btn danger" data-fo-del="${GR.esc(t.id)}" aria-label="Eliminar ${GR.esc(t.titulo)}" ${ocupado ? 'disabled' : ''}>${GR.icon('trash', 16)}</button>` : ''}
              </div>
            </li>`;
        }).join('')}</ul>`;
  }

  // ── Guardar / borrar (Google Sheets o este navegador) ──────────────────────
  async function guardar(tema) {
    if (GR.sheetsConfigured) {
      const result = await GR.guardarTemaForo(GR.adminKey('guardar el tema del foro'), tema);
      const saved = (result.data && result.data.tema) || tema;
      guardados = [...guardados.filter((t) => t.id !== tema.id), saved];
      GR.write('foros_temas_cache', guardados);
    } else {
      guardados = [...guardados.filter((t) => t.id !== tema.id), tema];
      GR.write('foros_temas', guardados);
    }
  }

  async function borrar(id) {
    if (GR.sheetsConfigured) {
      await GR.borrarTemaForo(GR.adminKey('borrar el tema del foro'), id);
      guardados = guardados.filter((t) => t.id !== id);
      GR.write('foros_temas_cache', guardados);
    } else {
      guardados = guardados.filter((t) => t.id !== id);
      GR.write('foros_temas', guardados);
    }
  }

  async function accion(fn, okMsg) {
    ocupado = true; render();
    try {
      await fn();
      if (okMsg) GR.toast(okMsg);
      return true;
    } catch (error) {
      if (/clave|autoriz|admin/i.test(error.message)) GR.forgetAdminKey?.();
      GR.toast(/no reconocida/i.test(error.message)
        ? 'Falta instalar ForosGrinser.gs en Google Apps Script para guardar cambios.'
        : `No se pudo guardar: ${error.message}`, 'error');
      return false;
    } finally {
      ocupado = false; render();
    }
  }

  // Lo que se guarda: el tema completo, sin las marcas internas.
  const limpio = (t) => ({
    id: t.id, rol: t.rol, orden: t.orden || 0, icono: t.icono || 'info', titulo: t.titulo, resumen: t.resumen || '',
    videos: t.videos || [], pasos: t.pasos || [], consejo: t.consejo || '', activo: t.activo !== false,
  });

  // ── Formulario ─────────────────────────────────────────────────────────────
  function abrir(tema) {
    editando = tema || null;
    const form = $('#fo-form');
    form.reset();
    $('#fo-err').hidden = true;
    $('#fo-title').textContent = tema ? 'Editar tema' : 'Nuevo tema';
    $('#fo-icono').innerHTML = GR.FOROS_ICONOS.map((ic) => `<option value="${ic}">${ic}</option>`).join('');
    const f = form.elements;
    const delForo = temas().filter((t) => t.rol === foro);
    f.rol.value = tema ? tema.rol : foro;
    f.icono.value = (tema && tema.icono) || 'info';
    f.titulo.value = tema ? tema.titulo : '';
    f.resumen.value = (tema && tema.resumen) || '';
    f.videos.value = ((tema && tema.videos) || []).map((v) => [v.url, v.titulo, v.autor].filter(Boolean).join(' | ')).join('\n');
    f.pasos.value = ((tema && tema.pasos) || []).join('\n');
    f.consejo.value = (tema && tema.consejo) || '';
    f.orden.value = tema ? (tema.orden || 0) : (Math.max(0, ...delForo.map((t) => t.orden || 0)) + 10);
    f.activo.checked = !tema || tema.activo !== false;
    $('#fo-dialog').showModal();
    f.titulo.focus();
  }

  function leer() {
    const f = $('#fo-form').elements;
    const titulo = f.titulo.value.trim();
    if (titulo.length < 3) throw [f.titulo, 'Escribe el título del tema.'];
    const videos = [];
    for (const linea of f.videos.value.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const [url, vTitulo = '', autor = ''] = linea.split('|').map((x) => x.trim());
      if (!/^https:\/\/\S+$/.test(url)) throw [f.videos, `Este enlace no es válido: «${url}». Debe empezar con https://`];
      videos.push({ url, titulo: vTitulo, autor });
    }
    if (videos.length > 8) throw [f.videos, 'Máximo 8 videos por tema.'];
    const pasos = f.pasos.value.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!videos.length && !pasos.length) throw [f.videos, 'Agrega al menos un video o un paso de la guía.'];
    const base = editando || {};
    return {
      ...base,
      id: base.id || `${slug(titulo) || 'tema'}-${Date.now().toString(36).slice(-4)}`,
      rol: f.rol.value, icono: f.icono.value, titulo, resumen: f.resumen.value.trim(), videos, pasos,
      consejo: f.consejo.value.trim(), orden: Number(f.orden.value) || 0, activo: f.activo.checked,
    };
  }

  $('#fo-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    let tema;
    try {
      tema = leer();
    } catch ([field, message]) {
      $('#fo-err').textContent = message; $('#fo-err').hidden = false; field?.focus();
      return;
    }
    $('#fo-save').disabled = true;
    const ok = await accion(() => guardar(limpio(tema)), 'Tema guardado. Ya se ve en la página de foros.');
    $('#fo-save').disabled = false;
    if (ok) { foro = tema.rol; $('#fo-dialog').close(); render(); }
  });
  $('#fo-dialog').addEventListener('click', (e) => {
    if (e.target === e.currentTarget || e.target.closest('[data-fo-close]')) $('#fo-dialog').close();
  });

  $('#fo-new').addEventListener('click', () => abrir(null));
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !t.closest('#tab-foros')) return;
    const byId = (id) => temas().find((tema) => tema.id === id);
    if (t.hasAttribute('data-fq-refresh')) { cargarPreguntas(); return; }
    if (t.hasAttribute('data-fq-toggle')) { verRespondidas = !verRespondidas; renderPreguntas(); return; }
    if (t.hasAttribute('data-fq-save')) { responder(t.closest('[data-fq]')); return; }
    if (t.hasAttribute('data-fq-del')) { borrarPregunta(t.closest('[data-fq]').dataset.fq); return; }
    if (t.dataset.foRol) { foro = t.dataset.foRol; render(); }
    if (t.dataset.foEdit) abrir(byId(t.dataset.foEdit));
    if (t.dataset.foToggle) {
      const tema = byId(t.dataset.foToggle);
      accion(() => guardar(limpio({ ...tema, activo: tema.activo === false })), tema.activo === false ? 'El tema vuelve a verse en la tienda.' : 'Tema oculto en la tienda.');
    }
    if (t.dataset.foRestore && confirm('¿Volver a la versión original de este tema? Se perderán tus cambios.')) {
      accion(() => borrar(t.dataset.foRestore), 'Tema restaurado a su versión original.');
    }
    if (t.dataset.foDel) {
      const tema = byId(t.dataset.foDel);
      if (tema && confirm(`¿Eliminar el tema «${tema.titulo}»?`)) accion(() => borrar(tema.id), 'Tema eliminado.');
    }
  });

  document.addEventListener('grinser:tab', (e) => { if (e.detail && e.detail.tab === 'foros') cargar(); });
})();
