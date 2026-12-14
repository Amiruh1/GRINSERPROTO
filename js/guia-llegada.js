/* Guía ilustrada para llegar a la Tienda Jr. Lampa (tienda principal).
   Cada paso tiene su foto (w × h = tamaño de referencia) y, en esas mismas medidas:
   ruta = camino animado, punto = lugar señalado (arriba: true sube su cartel), globo = frase del guía (x, y = encima de su cabeza). */
(() => {
  'use strict';
  const GR = window.GR;
  const root = document.querySelector('#guia-llegada');
  if (!GR || !root) return;

  const PASOS = [
    {
      foto: '1-estacion.webp', w: 2000, h: 984,
      titulo: 'Sal de la Estación Colmena',
      texto: 'Baja en la Estación Colmena del Metropolitano y cruza por el paso peatonal hacia el Jurado Nacional de Elecciones.',
      ruta: 'M1330,690 L1060,690 Q970,628 860,628 L690,606 L110,622',
      punto: { x: 235, y: 190, label: 'Jurado Nacional de Elecciones', arriba: true },
      globo: { x: 1485, y: 545, texto: '¡Hola! Te guío' },
    },
    {
      foto: '2-jne.webp', w: 2268, h: 1636,
      titulo: 'Llega a la esquina del JNE',
      texto: 'Al cruzar estarás en la esquina del Jurado Nacional de Elecciones. Sigue por la vereda de Jr. Lampa, con el edificio a tu derecha.',
      ruta: 'M2050,1545 Q1500,1625 1180,1612 L640,1612 L90,1560',
      punto: { x: 1240, y: 320, label: 'JNE' },
      globo: { x: 853, y: 1355, texto: 'Por Jr. Lampa' },
    },
    {
      foto: '3-vereda.webp', w: 1600, h: 1248,
      titulo: 'Camina por Jr. Lampa',
      texto: 'Avanza unos pasos por la vereda hasta encontrar el número 960 en la pared.',
      ruta: 'M950,850 Q900,960 780,1050 L470,1215',
      punto: { x: 357, y: 424, label: 'N.º 960' },
      globo: { x: 1015, y: 735, texto: 'Ya falta poco' },
    },
    {
      foto: '4-entrada.webp', w: 1800, h: 1032,
      titulo: 'Entra a la galería',
      texto: 'Ingresa por el arco de Jr. Lampa 960. Al fondo verás los letreros de Konica Minolta y Ricoh.',
      ruta: 'M1640,1000 L1010,985 Q880,970 860,880 L845,740',
      punto: { x: 1173, y: 312, label: 'Jr. Lampa 960', arriba: true },
      globo: { x: 738, y: 578, texto: 'Es aquí, pasa' },
    },
    {
      foto: '5-stand.webp', w: 1200, h: 1600,
      titulo: 'Ubica el Stand 126',
      texto: 'De frente verás el Stand 126. No es nuestra tienda: pasa por su lado derecho.',
      ruta: 'M420,1440 Q720,1260 900,1150 Q1060,1060 1120,925',
      punto: { x: 575, y: 498, label: 'Stand 126' },
      globo: { x: 238, y: 905, texto: 'Por la derecha' },
    },
    {
      foto: '6-pasadizo.webp', w: 1200, h: 1488,
      titulo: 'Toma el pasadizo',
      texto: 'Entra por el pasadizo que está a la derecha del Stand 126.',
      ruta: 'M870,1420 Q830,1150 738,940 L662,745',
      punto: { x: 652, y: 590, label: 'Pasadizo', arriba: true },
      globo: { x: 672, y: 872, texto: 'Sígueme' },
    },
    {
      foto: '7-letrero.webp', w: 1200, h: 1520,
      titulo: 'Busca nuestro letrero',
      texto: 'Mira hacia la derecha: verás el letrero de Fotocopiadoras Grinser sobre las puertas azules.',
      ruta: 'M850,1450 Q800,1240 705,1070',
      punto: { x: 600, y: 445, label: 'Fotocopiadoras Grinser', arriba: true },
      globo: { x: 590, y: 795, texto: '¡Ahí está!' },
    },
    {
      foto: '8-tienda.webp', w: 1600, h: 1200,
      titulo: '¡Llegaste a Grinser!',
      texto: 'Te esperamos en Jr. Lampa 960, Interior 104-105. Pregunta por equipos, repuestos, insumos y servicio técnico.',
      globo: { x: 270, y: 535, texto: '¡Bienvenido!' },
      fiesta: true,
    },
  ];
  const DURACION = 7000; // ms por paso en la reproducción automática
  const total = PASOS.length;
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = (paso) => GR.assetPath(`img/guia/${paso.foto}`);

  root.style.setProperty('--gd-time', `${DURACION}ms`);
  root.innerHTML = `
    <div class="gd-stage"></div>
    <div class="gd-side">
      <span class="kicker">Paso <b class="gd-n"></b> de ${total}</span>
      <h3 class="gd-title"></h3>
      <p class="gd-text" aria-live="polite"></p>
      <ol class="gd-steps">${PASOS.map((paso, i) => `<li><button type="button" data-i="${i}" aria-label="${GR.esc(paso.titulo)}">${i + 1}</button></li>`).join('')}</ol>
      <div class="gd-nav">
        <button type="button" class="btn gd-prev" aria-label="Anterior">←</button>
        <button type="button" class="btn gd-play"></button>
        <button type="button" class="btn btn-primary gd-next"></button>
      </div>
    </div>`;

  const $ = (selector) => root.querySelector(selector);
  const stage = $('.gd-stage');
  let actual = 0;
  let reproduciendo = false;
  let visible = false;
  let timer;

  const escena = (paso) => {
    const u = Math.max(paso.w / 750, paso.h / 562); // 1 px en pantalla, en medidas de la foto
    const flecha = `M${-9 * u},${-9 * u} L${3 * u},0 L${-9 * u},${9 * u}`;
    const pos = (p) => `left:${(p.x / paso.w) * 100}%;top:${(p.y / paso.h) * 100}%`;
    const lado = (p) => (p.x / paso.w < 0.22 ? 'is-left' : p.x / paso.w > 0.78 ? 'is-right' : '');
    const el = document.createElement('div');
    el.className = 'gd-scene';
    el.innerHTML = `
      <img class="gd-back" src="${src(paso)}" alt="" aria-hidden="true">
      <div class="gd-frame" style="--r:${paso.w / paso.h}">
        <img class="gd-img" src="${src(paso)}" alt="${GR.esc(paso.titulo)}">
        ${paso.ruta ? `<svg class="gd-route" viewBox="0 0 ${paso.w} ${paso.h}" aria-hidden="true">
          <path class="base" pathLength="1" d="${paso.ruta}"/>
          ${[0, 1, 2, 3].map((n) => `<path class="chev" d="${flecha}"><animateMotion dur="3.2s" begin="${-n * 0.8}s" repeatCount="indefinite" rotate="auto" path="${paso.ruta}"/></path>`).join('')}
        </svg>` : ''}
        ${paso.punto ? `<div class="gd-mark ${lado(paso.punto)} ${paso.punto.arriba ? 'is-up' : ''}" style="${pos(paso.punto)}"><span class="gd-ring"></span><span class="gd-label">${GR.esc(paso.punto.label)}</span></div>` : ''}
        <span class="gd-bubble" style="${pos(paso.globo)}">${GR.esc(paso.globo.texto)}</span>
      </div>
      ${paso.fiesta && !quieto ? `<div class="gd-confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, n) => `<i style="left:${(n * 37) % 100}%;--d:${(n % 7) * 0.18}s;--s:${2.4 + (n % 5) * 0.35}s;--c:var(--${['cyan', 'magenta', 'yellow', 'blue'][n % 4]})"></i>`).join('')}</div>` : ''}`;
    if (quieto) el.querySelectorAll('animateMotion').forEach((a) => { a.setAttribute('repeatCount', '1'); a.setAttribute('dur', '0.01s'); a.setAttribute('fill', 'freeze'); });
    return el;
  };

  const programar = () => {
    clearTimeout(timer);
    const corre = reproduciendo && visible;
    root.classList.toggle('is-playing', corre);
    if (corre) timer = setTimeout(() => (actual === total - 1 ? pausar() : mostrar(actual + 1)), DURACION);
  };
  const botonPlay = () => { $('.gd-play').textContent = reproduciendo ? 'Pausar' : 'Reproducir'; };
  const pausar = () => { reproduciendo = false; botonPlay(); programar(); };

  const mostrar = (i) => {
    const adelante = i >= actual;
    actual = i;
    const paso = PASOS[i];
    const nueva = escena(paso);
    const anteriores = [...stage.children];
    const entrar = () => {
      if (PASOS[actual] !== paso) return;
      stage.append(nueva);
      nueva.classList.add(adelante ? 'is-in' : 'is-in-back');
      anteriores.forEach((vieja) => {
        vieja.classList.add(adelante ? 'is-out' : 'is-out-back');
        setTimeout(() => vieja.remove(), quieto ? 0 : 650);
      });
    };
    const foto = nueva.querySelector('.gd-img');
    foto.decode().then(entrar, entrar);
    if (PASOS[i + 1]) new Image().src = src(PASOS[i + 1]);

    $('.gd-n').textContent = i + 1;
    $('.gd-title').textContent = paso.titulo;
    $('.gd-text').textContent = paso.texto;
    $('.gd-prev').disabled = i === 0;
    $('.gd-next').textContent = i === total - 1 ? 'Ver de nuevo' : 'Siguiente';
    root.querySelectorAll('.gd-steps button').forEach((boton, n) => {
      boton.classList.toggle('done', n < i);
      boton.classList.toggle('on', n === i);
      if (n === i) boton.setAttribute('aria-current', 'step'); else boton.removeAttribute('aria-current');
    });
    programar();
  };
  const irA = (i) => { pausar(); mostrar(Math.max(0, i) % total); };

  $('.gd-prev').addEventListener('click', () => irA(actual - 1));
  $('.gd-next').addEventListener('click', () => irA(actual + 1));
  $('.gd-play').addEventListener('click', () => {
    if (reproduciendo) { pausar(); return; }
    reproduciendo = true;
    botonPlay();
    if (actual === total - 1) mostrar(0); else programar();
  });
  root.querySelectorAll('.gd-steps button').forEach((boton) => boton.addEventListener('click', () => irA(Number(boton.dataset.i))));
  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' && actual < total - 1) irA(actual + 1);
    if (event.key === 'ArrowLeft' && actual > 0) irA(actual - 1);
  });

  // Deslizar con el dedo en el celular.
  let toqueX = null;
  stage.addEventListener('touchstart', (event) => { toqueX = event.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (event) => {
    const delta = event.changedTouches[0].clientX - toqueX;
    if (delta < -45 && actual < total - 1) irA(actual + 1);
    if (delta > 45 && actual > 0) irA(actual - 1);
  });

  // Empieza sola cuando el cliente llega a la sección, y se detiene si sale de ella.
  reproduciendo = !quieto;
  botonPlay();
  let iniciada = false;
  new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting && !iniciada) { iniciada = true; visible = true; mostrar(0); return; }
    if (entrada.isIntersecting !== visible) { visible = entrada.isIntersecting; programar(); }
  }, { threshold: 0.3 }).observe(stage);
  // Textos del primer paso desde el inicio, aunque la foto se cargue después.
  $('.gd-n').textContent = 1;
  $('.gd-title').textContent = PASOS[0].titulo;
  $('.gd-text').textContent = PASOS[0].texto;
  $('.gd-next').textContent = 'Siguiente';
  $('.gd-prev').disabled = true;
  $('.gd-steps button').classList.add('on');
})();
