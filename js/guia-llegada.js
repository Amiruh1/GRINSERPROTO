/* Guía ilustrada para llegar a la Tienda Jr. Lampa (tienda principal).
   Cada paso tiene su foto (w × h = tamaño de referencia) y, en esas mismas medidas:
   otros = contornos de otras tiendas (se ven en blanco y negro), equis = X encima de ellas,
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
      texto: 'Ingresa por el arco de Jr. Lampa 960. Al fondo verás el Stand 126.',
      ruta: 'M1640,1000 L1010,985 Q880,970 860,880 L845,740',
      otros: ['605,380 900,375 912,520 905,590 922,610 918,703 828,703 797,690 793,630 778,603 738,587 700,603 684,640 690,690 680,698 555,697 553,640 600,600 597,495'],
      punto: { x: 1173, y: 312, label: 'Jr. Lampa 960', arriba: true },
      globo: { x: 738, y: 578, texto: 'Es aquí, pasa' },
    },
    {
      foto: '5-stand.webp', w: 1200, h: 1600,
      titulo: 'Ubica el Stand 126',
      texto: 'De frente verás el Stand 126. No es nuestra tienda: pasa por su lado derecho.',
      ruta: 'M420,1440 Q720,1260 900,1150 Q1060,1060 1120,925',
      otros: [
        '302,232 1108,150 1112,505 1088,605 1062,640 1034,1032 798,1012 636,992 318,958 296,935 296,600 290,525 303,520',
        '112,566 143,574 152,700 160,800 128,765 118,640', '226,590 288,602 292,838 236,852',
      ],
      equis: { x: 690, y: 400, r: 165, label: 'No es aquí' },
      punto: { x: 1142, y: 588, label: 'Grinser' },
      globo: { x: 238, y: 905, texto: 'Por la derecha' },
    },
    {
      foto: '7-letrero.webp', w: 1200, h: 1520,
      titulo: 'Busca nuestro letrero',
      texto: 'Mira hacia la derecha: verás el letrero de Fotocopiadoras Grinser sobre las puertas azules.',
      ruta: 'M850,1450 Q800,1240 705,1070',
      otros: ['0,0 380,0 410,222 468,240 472,412 440,420 460,640 484,900 484,965 490,1040 478,1130 476,1168 85,1190 0,1195', '1045,345 1062,0 1200,0 1200,318'],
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
  const DURACION = 3500; // ms por paso en la reproducción automática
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
    const recorte = (zona) => {
      const puntos = zona.split(' ').map((p) => { const [x, y] = p.split(','); return `${((x / paso.w) * 100).toFixed(2)}% ${((y / paso.h) * 100).toFixed(2)}%`; }).join(',');
      return `-webkit-clip-path:polygon(${puntos});clip-path:polygon(${puntos})`;
    };
    const equis = ({ x, y, r, label }) => {
      const trazos = [`M${x - r},${y - r} Q${x + r * 0.1},${y - r * 0.12} ${x + r},${y + r}`, `M${x + r},${y - r} Q${x - r * 0.12},${y - r * 0.05} ${x - r},${y + r}`];
      return `<svg class="gd-x" viewBox="0 0 ${paso.w} ${paso.h}" aria-hidden="true">
          ${['borde', 'trazo'].map((c) => trazos.map((d, n) => `<path class="${c} t${n}" pathLength="100" stroke-width="${r * (c === 'borde' ? 0.36 : 0.24)}" d="${d}"/>`).join('')).join('')}
        </svg>
        ${label ? `<span class="gd-no" style="${pos({ x, y: y + r * 1.25 })}">${GR.esc(label)}</span>` : ''}`;
    };
    const el = document.createElement('div');
    el.className = 'gd-scene';
    el.innerHTML = `
      <img class="gd-back" src="${src(paso)}" alt="" aria-hidden="true">
      <div class="gd-frame" style="--r:${paso.w / paso.h}">
        <img class="gd-img" src="${src(paso)}" alt="${GR.esc(paso.titulo)}">
        ${(paso.otros || []).map((zona) => `<img class="gd-gray" src="${src(paso)}" alt="" aria-hidden="true" style="${recorte(zona)}">`).join('')}
        ${paso.equis ? equis(paso.equis) : ''}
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
    const entrar = () => {
      if (PASOS[actual] !== paso) return;
      const anteriores = [...stage.children];
      stage.append(nueva);
      nueva.classList.add(adelante ? 'is-in' : 'is-in-back');
      anteriores.forEach((vieja) => {
        vieja.classList.add(adelante ? 'is-out' : 'is-out-back');
        setTimeout(() => vieja.remove(), quieto ? 0 : 650);
      });
    };
    // Espera la foto, pero nunca más de 1,2 s: Safari a veces no avisa cuando termina.
    let lista = false;
    const unaVez = () => { if (!lista) { lista = true; entrar(); } };
    const foto = nueva.querySelector('.gd-img');
    if (!stage.children.length || foto.complete) unaVez();
    else { foto.onload = unaVez; foto.onerror = unaVez; setTimeout(unaVez, 1200); }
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
  mostrar(0);
  new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting !== visible) { visible = entrada.isIntersecting; programar(); }
  }, { threshold: 0.3 }).observe(stage);
})();
