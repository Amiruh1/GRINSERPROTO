/* Guía con fotos para llegar a la Tienda Jr. Lampa (tienda principal).
   Cada paso: foto, texto y, si se quiere, la personita (walk: desde → hasta) y un marcador (mark).
   Las posiciones son porcentajes sobre la foto (x: izquierda→derecha, y: arriba→abajo); ajústalas aquí si hace falta. */
(() => {
  'use strict';
  const GR = window.GR;
  const root = document.querySelector('#guia-llegada');
  if (!GR || !root) return;

  const PASOS = [
    {
      foto: 'img/guia/1-colmena.png',
      titulo: 'Punto de partida: Estación Colmena',
      texto: 'Ubícate en la Estación Colmena del Metropolitano, en la esquina con Jr. Lampa.',
      mark: { x: 21, y: 27, label: 'Jr. Lampa' },
      walk: { from: { x: 58, y: 84 }, to: { x: 58, y: 84 } },
    },
    {
      foto: 'img/guia/1-colmena.png',
      titulo: 'Cruza la pista',
      texto: 'Usa el paso peatonal y cruza hacia la vereda de Jr. Lampa.',
      walk: { from: { x: 58, y: 84 }, to: { x: 16, y: 74 } },
    },
    {
      foto: 'img/guia/2-jne.png',
      titulo: 'Llegas al Jurado Nacional de Elecciones',
      texto: 'Al cruzar quedarás frente al edificio del Jurado Nacional de Elecciones (JNE). Sigue por esta vereda.',
      mark: { x: 47, y: 35, label: 'JNE' },
      walk: { from: { x: 40, y: 92 }, to: { x: 46, y: 80 } },
    },
    {
      foto: 'img/guia/3-fachada.png',
      titulo: 'Camina hasta la galería',
      texto: 'Avanza por la vereda del JNE. A pocos pasos verás una entrada con arco y letreros de Ricoh y Konica Minolta.',
      mark: { x: 35, y: 50, label: 'Galería Jr. Lampa 960' },
      walk: { from: { x: 82, y: 78 }, to: { x: 40, y: 72 } },
    },
    {
      foto: 'img/guia/4-entrada.png',
      titulo: 'Ingresa por el arco',
      texto: 'Esta es la entrada de la galería en Jr. Lampa 960. Entra por el arco.',
      mark: { x: 53, y: 52, label: 'Entrada' },
      walk: { from: { x: 30, y: 88 }, to: { x: 53, y: 76 } },
    },
    {
      foto: 'img/guia/5-pasadizo.png',
      titulo: 'Sigue por el pasadizo',
      texto: 'En la entrada hay tres tiendas: una a la izquierda, una a la derecha y una al medio. No es ninguna de ellas: sigue por el pasadizo hasta ver nuestro letrero.',
      mark: { x: 65, y: 40, label: 'Fotocopiadoras Grinser' },
    },
    {
      foto: 'img/guia/6-tienda.png',
      titulo: '¡Llegaste!',
      texto: 'Bienvenido a Fotocopiadoras Grinser, Jr. Lampa 960, Interior 104-105.',
      mark: { x: 50, y: 18, label: '¡Aquí estamos!' },
    },
  ];

  const WALKER = `<svg viewBox="0 0 40 64" aria-hidden="true"><circle cx="20" cy="9" r="7"/><path class="b" d="M20 17 L20 38"/><path class="arm a1" d="M20 22 L11 32"/><path class="arm a2" d="M20 22 L29 32"/><path class="leg l1" d="M20 38 L12 58"/><path class="leg l2" d="M20 38 L28 58"/></svg>`;

  root.innerHTML = `
    <div class="gd-stage">
      <img class="gd-img" alt="">
      <div class="gd-mark" hidden><span class="gd-ring"></span><span class="gd-label"></span></div>
      <div class="gd-walker" hidden>${WALKER}</div>
      <span class="gd-count"></span>
    </div>
    <div class="gd-side">
      <span class="kicker">Paso <b class="gd-n"></b> de ${PASOS.length}</span>
      <h3 class="gd-title"></h3>
      <p class="gd-text" aria-live="polite"></p>
      <ol class="gd-dots">${PASOS.map((p, i) => `<li><button type="button" data-i="${i}" aria-label="Paso ${i + 1}: ${GR.esc(p.titulo)}"></button></li>`).join('')}</ol>
      <div class="gd-nav">
        <button type="button" class="btn gd-prev">← Anterior</button>
        <button type="button" class="btn btn-primary gd-next">Siguiente →</button>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const img = $('.gd-img'), mark = $('.gd-mark'), walker = $('.gd-walker');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, timer;

  const place = (el, p) => { el.style.left = `${p.x}%`; el.style.top = `${p.y}%`; };

  const show = (i) => {
    current = (i + PASOS.length) % PASOS.length;
    const paso = PASOS[current];
    clearTimeout(timer);
    $('.gd-n').textContent = current + 1;
    $('.gd-count').textContent = `${current + 1}/${PASOS.length}`;
    $('.gd-title').textContent = paso.titulo;
    $('.gd-text').textContent = paso.texto;
    $('.gd-prev').disabled = current === 0;
    $('.gd-next').textContent = current === PASOS.length - 1 ? 'Volver a empezar ↺' : 'Siguiente →';
    root.querySelectorAll('.gd-dots button').forEach((b, k) => b.classList.toggle('on', k === current));

    const src = GR.assetPath ? GR.assetPath(paso.foto) : paso.foto;
    const sameImg = img.dataset.src === src;
    img.alt = paso.titulo;
    mark.hidden = true; walker.hidden = true;
    walker.classList.remove('is-walking');

    const run = () => {
      if (paso.mark) {
        place(mark, paso.mark);
        $('.gd-label').textContent = paso.mark.label;
        mark.hidden = false;
      }
      if (paso.walk) {
        const { from, to } = paso.walk;
        walker.style.transition = 'none';
        place(walker, from);
        walker.classList.toggle('is-left', to.x < from.x);
        walker.hidden = false;
        void walker.offsetWidth; // reinicia la transición
        if (!reduce && (from.x !== to.x || from.y !== to.y)) {
          walker.style.transition = '';
          walker.classList.add('is-walking');
          place(walker, to);
          timer = setTimeout(() => walker.classList.remove('is-walking'), 2600);
        } else place(walker, to);
      }
    };

    if (sameImg) { run(); return; }
    img.classList.add('is-fading');
    setTimeout(() => {
      img.onload = () => { img.classList.remove('is-fading'); run(); };
      img.dataset.src = src;
      img.src = src;
    }, img.src ? 250 : 0);
  };

  $('.gd-prev').addEventListener('click', () => show(current - 1));
  $('.gd-next').addEventListener('click', () => show(current + 1));
  root.querySelectorAll('.gd-dots button').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.i))));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft' && current > 0) show(current - 1);
  });
  show(0);
})();
