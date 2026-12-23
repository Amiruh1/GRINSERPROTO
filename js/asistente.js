'use strict';
// Grinser · asistente virtual con Claude (Anthropic) (botón flotante debajo del de WhatsApp).
// Habla con /api/asistente (functions/api/asistente.js), que guarda la llave de Anthropic en Cloudflare.
// Con el micrófono, lo que dices se escribe en la caja de texto (reconocimiento de voz del navegador).
// Va después de js/data.js y js/whatsapp-widget.js. Si la página tiene js/busqueda-productos.js,
// envía los productos del catálogo que coinciden con la pregunta, con su precio y stock reales.
(function () {
  const GR = window.GR;
  if (!GR || document.querySelector('#ai')) return;

  const API = '/api/asistente';
  const CLAVE = 'grinser_asistente';
  const SALUDO = '¡Hola! Soy **Grini**, el asistente de Grinser. Pregúntame por fotocopiadoras, tóner, repuestos, servicio técnico o tu pedido. También puedes hablarme con el micrófono 🎤';
  const SUGERENCIAS = ['¿Tienen tóner para Ricoh IM C3000?', '¿Hacen mantenimiento de fotocopiadoras?', '¿Cómo pago y hacen envíos?'];
  const ICONO_CHAT = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="3"/></svg>';
  const ICONO_MIC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></svg>';
  const ICONO_ENVIAR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></svg>';

  // ── Estado (se conserva al cambiar de página, mientras la pestaña siga abierta) ──
  let mensajes = [];
  try { mensajes = JSON.parse(sessionStorage.getItem(CLAVE) || '[]'); } catch {}
  if (!Array.isArray(mensajes)) mensajes = [];
  const guardar = () => { try { sessionStorage.setItem(CLAVE, JSON.stringify(mensajes.slice(-30))); } catch {} };
  let ocupado = false;
  const ingles = () => typeof GR.getLanguage === 'function' && GR.getLanguage() === 'en';

  // ── Interfaz ──
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.id = 'ai';
  boton.className = 'ai-btn';
  boton.setAttribute('aria-label', 'Abrir el asistente virtual');
  boton.setAttribute('aria-expanded', 'false');
  boton.innerHTML = `<span class="ai-ic">${ICONO_CHAT}</span><span class="ai-copy"><small>Asistente</small><b>Pregúntame</b></span>`;

  const panel = document.createElement('section');
  panel.className = 'ai-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Asistente virtual de Grinser');
  panel.innerHTML = `
    <header class="ai-head">
      <span class="ai-avatar">${ICONO_CHAT}</span>
      <div><b>Grini · Asistente Grinser</b><small>Respuestas automáticas con IA</small></div>
      <button type="button" class="ai-reset" title="Nueva conversación" aria-label="Nueva conversación">↺</button>
      <button type="button" class="ai-close" aria-label="Cerrar el asistente"><i data-icon="x" data-size="18"></i></button>
    </header>
    <div class="ai-log" aria-live="polite"></div>
    <div class="ai-sugs"></div>
    <form class="ai-form" autocomplete="off">
      <button type="button" class="ai-mic" aria-label="Hablar" title="Hablar" hidden>${ICONO_MIC}</button>
      <textarea class="ai-input" rows="1" maxlength="1000" placeholder="Escribe o habla tu consulta…" aria-label="Tu mensaje"></textarea>
      <button type="submit" class="ai-send" aria-label="Enviar">${ICONO_ENVIAR}</button>
    </form>
    <p class="ai-note">Puede equivocarse. Para cotizar o confirmar, escríbenos por <a target="_blank" rel="noopener">WhatsApp</a>.</p>`;

  const contenedor = document.querySelector('#wa');
  if (contenedor) contenedor.append(boton); // debajo del botón de WhatsApp, así su globo de saludo no lo tapa
  else { const solo = document.createElement('div'); solo.className = 'wa'; solo.append(boton); document.body.append(solo); }
  const fondo = document.createElement('div');
  fondo.className = 'ai-backdrop';
  fondo.hidden = true;
  document.body.append(fondo, panel);
  GR.paintIcons(panel);

  const log = panel.querySelector('.ai-log');
  const sugs = panel.querySelector('.ai-sugs');
  const form = panel.querySelector('.ai-form');
  const input = panel.querySelector('.ai-input');
  const enviar = panel.querySelector('.ai-send');
  const mic = panel.querySelector('.ai-mic');
  panel.querySelector('.ai-note a').href = GR.waLink('Hola Grinser, vengo del asistente de la página y quisiera ayuda.');

  // ── Texto con formato mínimo y seguro: **negrita**, [enlace](ruta), listas con «-» ──
  function formato(texto) {
    const enlace = (url) => /^\/[\w\-/?=&%.#]*$/.test(url) || /^https:\/\/(www\.)?(grinsersac\.com|wa\.me)\//.test(url);
    return GR.esc(texto).split('\n').map((linea) => {
      let html = linea
        .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (todo, t, url) => {
          const real = url.replace(/&amp;/g, '&');
          if (!enlace(real)) return t;
          const fuera = real.startsWith('https://wa.me/');
          return `<a href="${GR.esc(real)}"${fuera ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
        });
      if (/^\s*[-•*]\s+/.test(linea)) html = `<span class="ai-li">${html.replace(/^\s*[-•*]\s+/, '')}</span>`;
      return html;
    }).join('<br>').replace(/<br>(<span class="ai-li">)/g, '$1').replace(/(<\/span>)<br>/g, '$1');
  }

  function burbuja(rol, texto) {
    const div = document.createElement('div');
    div.className = `ai-msg ai-${rol}`;
    div.innerHTML = formato(texto);
    log.append(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function pintar() {
    log.innerHTML = '';
    burbuja('asistente', SALUDO);
    mensajes.forEach((m) => burbuja(m.rol, m.texto));
    sugs.innerHTML = '';
    if (!mensajes.length) {
      SUGERENCIAS.forEach((s) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = s;
        b.addEventListener('click', () => preguntar(b.textContent)); // ya traducida si la página está en inglés
        sugs.append(b);
      });
    }
  }

  // ── Productos reales del catálogo relacionados con la pregunta ──
  // El buscador (y el que entiende «IMC 2000/2500») no viene en todas las páginas: se carga al abrir el chat.
  const BASE_JS = (document.currentScript && document.currentScript.src || '').replace(/asistente\.js.*$/, '');
  let buscador = null;
  function cargarBuscador() {
    if (typeof GR.buscarProductos === 'function') return Promise.resolve();
    if (buscador) return buscador;
    const cargar = (archivo) => new Promise((ok) => {
      const s = document.createElement('script');
      s.src = `${BASE_JS}${archivo}`;
      s.onload = ok;
      s.onerror = ok;
      document.head.append(s);
    });
    buscador = (typeof GR.modelosEnTexto === 'function' ? Promise.resolve() : cargar('toner-compatible.js?v=20261221-modelo-1'))
      .then(() => cargar('busqueda-productos.js?v=20261221-modelo-2'));
    return buscador;
  }
  const corto = (valor, max) => String(valor || '').replace(/\s+/g, ' ').trim().slice(0, max);
  function fichaPara(p) {
    const specs = typeof GR.specsOf === 'function' ? GR.specsOf(p) : [];
    const compatibles = specs.filter((s) => /compatib/i.test(s.nombre)).map((s) => s.valor).join(', ');
    const detalles = specs.filter((s) => !/compatib/i.test(s.nombre)).slice(0, 8).map((s) => `${s.nombre}: ${s.valor}`).join('; ');
    return {
      nombre: p.nombre,
      categoria: GR.cat && p.categoria ? GR.cat(p.categoria).nombre : '',
      marca: p.marca || '',
      precio: typeof GR.precioFinal === 'function' ? GR.money(GR.precioFinal(p)) : '',
      stock: p.stock,
      compatibles: corto(compatibles, 400),
      detalles: corto(detalles, 400),
      descripcion: corto(p.descripcion, 250),
      ruta: `/paginas_html/producto?id=${encodeURIComponent(p.id)}`,
    };
  }

  function productosPara(texto) {
    if (typeof GR.buscarProductos !== 'function') return [];
    try {
      const previas = mensajes.filter((m) => m.rol === 'usuario').slice(-2).map((m) => m.texto);
      let lista = GR.buscarProductos(texto, { limit: 8 });
      if (lista.length < 3 && previas.length) lista = lista.concat(GR.buscarProductos(`${previas.join(' ')} ${texto}`, { limit: 8 }));
      const vistos = new Set();
      return lista.filter((p) => !vistos.has(p.id) && vistos.add(p.id)).slice(0, 8).map(fichaPara);
    } catch { return []; }
  }

  async function preguntar(texto) {
    texto = String(texto || '').trim().slice(0, 1000);
    if (!texto || ocupado) return;
    detenerVoz();
    ocupado = true;
    enviar.disabled = true;
    sugs.innerHTML = '';
    input.value = '';
    ajustar();
    await cargarBuscador();
    const productos = productosPara(texto);
    mensajes.push({ rol: 'usuario', texto });
    burbuja('usuario', texto);
    const div = burbuja('asistente', '');
    div.classList.add('ai-escribiendo');
    let respuesta = '';
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: mensajes.slice(-12), productos, pagina: document.title, idioma: ingles() ? 'en' : 'es' }),
      });
      if (!res.body) throw new Error('sin respuesta');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        respuesta += decoder.decode(value, { stream: true });
        div.classList.remove('ai-escribiendo');
        div.innerHTML = formato(respuesta);
        log.scrollTop = log.scrollHeight;
      }
      if (!respuesta.trim()) throw new Error('vacía');
    } catch {
      respuesta = respuesta.trim() || (ingles()
        ? "I couldn't connect right now. Message us on WhatsApp at 986 385 044 and we'll help you."
        : 'No pude conectarme en este momento. Escríbenos por WhatsApp al 986 385 044 y te atendemos.');
      div.innerHTML = formato(respuesta);
    }
    div.classList.remove('ai-escribiendo');
    mensajes.push({ rol: 'asistente', texto: respuesta.trim() });
    guardar();
    ocupado = false;
    enviar.disabled = false;
    if (window.matchMedia('(min-width: 601px)').matches) input.focus();
  }

  // ── Reconocimiento de voz: lo que se dice va llenando la caja de texto ──
  const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
  let voz = null;
  let escuchando = false;
  function detenerVoz() { if (voz && escuchando) voz.stop(); }
  if (Reconocimiento) {
    mic.hidden = false;
    let base = '';
    mic.addEventListener('click', () => {
      if (escuchando) { voz.stop(); return; }
      voz = new Reconocimiento();
      voz.lang = ingles() ? 'en-US' : 'es-PE';
      voz.interimResults = true;
      voz.continuous = false;
      voz.maxAlternatives = 1;
      base = input.value.trim() ? `${input.value.trim()} ` : '';
      voz.onstart = () => { escuchando = true; mic.classList.add('on'); mic.setAttribute('aria-label', 'Dejar de escuchar'); input.placeholder = 'Te escucho…'; };
      voz.onresult = (e) => {
        let texto = '';
        for (let i = 0; i < e.results.length; i += 1) texto += e.results[i][0].transcript;
        input.value = (base + texto).slice(0, 1000);
        ajustar();
      };
      voz.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') GR.toast && GR.toast('Permite el uso del micrófono para hablarle al asistente.');
        else if (e.error === 'no-speech') GR.toast && GR.toast('No te escuché. Toca el micrófono e inténtalo de nuevo.');
      };
      voz.onend = () => {
        escuchando = false;
        mic.classList.remove('on');
        mic.setAttribute('aria-label', 'Hablar');
        input.placeholder = 'Escribe o habla tu consulta…';
        input.focus();
      };
      try { voz.start(); } catch {}
    });
  }

  // ── Abrir, cerrar, escribir ──
  function ajustar() { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight + 2, 120)}px`; input.style.overflowY = input.scrollHeight > 120 ? 'auto' : 'hidden'; }
  function abrir() {
    cargarBuscador();
    pintar();
    panel.hidden = false;
    fondo.hidden = false;
    boton.setAttribute('aria-expanded', 'true');
    document.body.classList.add('ai-open');
    const burbujaWa = document.querySelector('#wa-bubble');
    if (burbujaWa) burbujaWa.hidden = true;
    if (window.matchMedia('(min-width: 601px)').matches) input.focus();
  }
  function cerrar() {
    detenerVoz();
    panel.hidden = true;
    fondo.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('ai-open');
    boton.focus();
  }
  boton.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
  panel.querySelector('.ai-close').addEventListener('click', cerrar);
  fondo.addEventListener('click', cerrar);
  panel.querySelector('.ai-reset').addEventListener('click', () => { if (ocupado) return; mensajes = []; guardar(); pintar(); input.focus(); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); preguntar(input.value); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); preguntar(input.value); } });
  input.addEventListener('input', ajustar);
})();
