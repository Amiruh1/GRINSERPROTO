'use strict';
(function () {
  const GR = window.GR;
  let seasonalCanvas = null;
  let seasonalFrame = 0;
  let seasonalResizeObserver = null;
  let seasonalEventId = null;
  // Con el login, el carrito o el asistente abiertos, la decoración se queda quieta: así la ventana abre fluida.
  const ventanaAbierta = () => document.body.classList.contains('no-scroll') || document.body.classList.contains('ai-open');

  function stopSeasonalAnimation() {
    if (seasonalFrame) cancelAnimationFrame(seasonalFrame);
    seasonalFrame = 0;
    if (seasonalResizeObserver) seasonalResizeObserver.disconnect();
    seasonalResizeObserver = null;
    if (seasonalCanvas) seasonalCanvas.remove();
    seasonalCanvas = null;
  }

  function startSnow() {
    const canvas = document.createElement('canvas');
    canvas.className = 'seasonal-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('2d');
    if (!context) return;
    seasonalCanvas = canvas;
    document.body.appendChild(canvas);

    // Tamaño del área de la página (layout viewport), no window.innerWidth/innerHeight: en iPhone esos
    // cambian al pellizcar para hacer zoom y la nieve se estiraba o se dibujaba fuera de la página.
    let width = 0;
    let height = 0;
    const resize = () => {
      const { clientWidth, clientHeight } = document.documentElement;
      if (clientWidth === width && clientHeight === height) return;
      width = clientWidth;
      height = clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    // No basta el evento «resize» de la ventana: no se dispara cuando aparece la barra de scroll, y la
    // franja que esta ocupa quedaba sin borrar, con el rastro de los copos en el borde derecho.
    seasonalResizeObserver = new ResizeObserver(resize);
    seasonalResizeObserver.observe(canvas);

    // El copo (con su sombra) se dibuja una sola vez en un lienzo aparte y luego
    // solo se copia en cada fotograma: la sombra en vivo es lo que más cuesta.
    const BASE_RADIUS = 3;
    const BLUR = 4;
    const PAD = BASE_RADIUS + BLUR * 2;
    const spriteRatio = Math.min(window.devicePixelRatio || 1, 2);
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = Math.ceil(PAD * 2 * spriteRatio);
    const spriteContext = sprite.getContext('2d');
    spriteContext.scale(spriteRatio, spriteRatio);
    spriteContext.shadowColor = 'rgba(22, 70, 122, .38)';
    spriteContext.shadowBlur = BLUR * spriteRatio;
    spriteContext.fillStyle = 'rgba(255, 255, 255, .86)';
    spriteContext.beginPath();
    spriteContext.arc(PAD, PAD, BASE_RADIUS, 0, Math.PI * 2);
    spriteContext.fill();

    // En celulares, la mitad de copos.
    const isSmallScreen = window.matchMedia('(max-width: 768px)').matches;
    const flakes = Array.from({ length: isSmallScreen ? 32 : 64 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.5 + Math.random() * 3,
      speed: .5 + Math.random() * 1.5,
      drift: (Math.random() - .5) * .8,
    }));
    // 30 fotogramas por segundo (a la vista igual de fluido) y cada copo avanza el doble por fotograma.
    let last = 0;
    const animate = (now) => {
      seasonalFrame = requestAnimationFrame(animate);
      if (ventanaAbierta() || now - last < 32) return;
      last = now;
      context.clearRect(0, 0, width, height);
      flakes.forEach((flake) => {
        flake.y += flake.speed * 2;
        flake.x += (flake.drift + Math.sin(flake.y / 35) * .35) * 2;
        if (flake.y > height + flake.radius) {
          flake.y = -flake.radius;
          flake.x = Math.random() * width;
        }
        const half = PAD * (flake.radius / BASE_RADIUS);
        context.drawImage(sprite, flake.x - half, flake.y - half, half * 2, half * 2);
      });
    };
    // La nieve empieza cuando la página ya cargó: así no compite con el armado del catálogo.
    const empezar = () => window.setTimeout(() => {
      if (seasonalCanvas === canvas && !seasonalFrame) seasonalFrame = requestAnimationFrame(animate);
    }, 1500);
    if (document.readyState === 'complete') empezar();
    else window.addEventListener('load', empezar, { once: true });
  }

  // ── Decoración bajo la cabecera ──────────────────────────────────────────
  // Generador con semilla: la decoración sale igual cada vez que se redibuja.
  const seededRandom = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fitCanvas(canvas, width, height) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const context = canvas.getContext('2d');
    if (context) context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return context;
  }

  // Navidad: guirnalda de luces que cubre todo el ancho. Verde, amarillo y rojo parpadean
  // por turnos (animaciones xl-blink-* en styles.css). [claro, base, oscuro, apagado]
  const BULBS = [
    ['#b4f58a', '#2fb52a', '#14780f', '#2c5a2a'],
    ['#fffbb0', '#ffdf00', '#d9a000', '#85742c'],
    ['#ff9d9d', '#f01a1a', '#a30008', '#6d2527'],
  ];

  function buildLights(decor) {
    const width = decor.clientWidth;
    const height = decor.clientHeight;
    const small = width < 600;
    const scale = small ? .55 : .62;
    const wave = small ? 180 : 250;
    const wireY = (x) => (19 + 11 * Math.sin((x / wave) * Math.PI * 2 + 2.4) + 4 * Math.sin(x / 131)) * scale;
    const wire = (twist) => {
      let path = '';
      for (let x = -10; x <= width + 10; x += 5) {
        path += `${path ? 'L' : 'M'}${x} ${(wireY(x) + twist * 1.9 * Math.sin(x / 15)).toFixed(1)}`;
      }
      return path;
    };
    const count = Math.max(6, Math.round(width / (small ? 26 : 32)));
    const step = width / count;
    const random = seededRandom(77);
    const bulbs = Array.from({ length: count }, (_, index) => {
      const x = step * (index + .5);
      const slope = Math.atan2(wireY(x + 2) - wireY(x - 2), 4) * 180 / Math.PI;
      const angle = slope * .7 + (random() - .5) * 22;
      const color = index % BULBS.length;
      return `
        <g transform="translate(${x.toFixed(1)} ${wireY(x).toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})">
          <path d="M-4.6 11C-8 18-7.4 29 0 38.5 7.4 29 8 18 4.6 11Z" fill="${BULBS[color][3]}"/>
          <g class="xl-lit xl-lit-${color}">
            <ellipse cy="25" rx="25" ry="29" fill="url(#xl-glow-${color})"/>
            <path d="M-4.6 11C-8 18-7.4 29 0 38.5 7.4 29 8 18 4.6 11Z" fill="url(#xl-bulb-${color})"/>
            <ellipse cy="22" rx="2.6" ry="7" fill="#fff" opacity=".6"/>
          </g>
          <path d="M-3.8 15.5c-1.6 4-1.7 8-.4 12" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>
          <rect x="-4.8" y="-1.5" width="9.6" height="13" rx="2" fill="#17231b"/>
          <path d="M-4.8 3h9.6M-4.8 7h9.6" stroke="#4b5f52"/>
        </g>`;
    }).join('');
    decor.innerHTML = `
      <svg class="xl-lights" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <defs>${BULBS.map(([light, base, dark], index) => `
          <linearGradient id="xl-bulb-${index}"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
          <radialGradient id="xl-glow-${index}"><stop offset="0" stop-color="${base}" stop-opacity=".6"/><stop offset=".5" stop-color="${base}" stop-opacity=".22"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></radialGradient>`).join('')}
        </defs>
        <path d="${wire(1)}" fill="none" stroke="#101a14" stroke-width="2"/>
        <path d="${wire(-1)}" fill="none" stroke="#2f4737" stroke-width="1.6"/>
        ${bulbs}
      </svg>`;
  }

  // Año que se celebra, según la fecha de Perú: en diciembre ya anuncia el siguiente
  // y desde enero es el año en curso.
  function newYearNumber(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', year: 'numeric', month: 'numeric' }).formatToParts(date);
    const value = (type) => Number(parts.find((part) => part.type === type).value);
    return value('month') > 6 ? value('year') + 1 : value('year');
  }

  // Año Nuevo: cielo nocturno con fuegos artificiales dorados.
  // Devuelve la función que detiene la animación.
  function buildFireworks(decor) {
    const width = decor.clientWidth;
    const height = decor.clientHeight;
    decor.innerHTML = `
      <canvas></canvas>
      <p class="ny-title"><span>FELIZ AÑO NUEVO</span> <b>${newYearNumber()}</b></p>`;
    const context = fitCanvas(decor.querySelector('canvas'), width, height);
    if (!context) return null;
    const random = seededRandom(2027);
    const between = (min, max) => min + random() * (max - min);

    const stars = Array.from({ length: Math.round(width / 9) }, () => ({
      x: random() * width, y: random() * height, size: between(.5, 1.9), phase: random() * 6.3, speed: between(.6, 2),
    }));
    const slots = Math.max(3, Math.round(width / (height * .8)));
    const palette = [['255,178,66', '255,226,160'], ['255,158,48', '255,212,130'], ['255,200,104', '255,240,205']];
    const ignite = (burst, slot) => {
      burst.x = ((slot + between(.15, .85)) / slots) * width;
      burst.y = height * (slot % 2 ? between(.36, .56) : between(.16, .36));
      burst.radius = height * between(.3, .52);
      burst.duration = between(3.6, 5.4);
      burst.color = palette[Math.floor(random() * palette.length)];
      const rays = Math.round(between(44, 66));
      burst.rays = Array.from({ length: rays }, (_, index) => ({
        angle: ((index + random() * .8) / rays) * Math.PI * 2,
        length: random() < .3 ? between(.35, .65) : between(.75, 1.05),
      }));
      return burst;
    };
    const bursts = Array.from({ length: slots }, (_, slot) => {
      const burst = ignite({}, slot);
      burst.age = burst.duration * ((slot * .37) % 1);
      return burst;
    });

    const drawBurst = (burst) => {
      const progress = burst.age / burst.duration;
      const grow = 1 - (1 - Math.min(progress / .4, 1)) ** 3;
      const fade = progress < .5 ? 1 : 1 - (progress - .5) / .5;
      const tail = Math.max(0, (progress - .25) / .75) * .72;
      const drop = burst.radius * .3 * progress * progress;
      const point = (ray, t) => {
        const distance = burst.radius * ray.length * grow * t;
        return [burst.x + Math.cos(ray.angle) * distance, burst.y + Math.sin(ray.angle) * distance + drop * t * t];
      };
      const [warm, pale] = burst.color;
      const flash = burst.radius * (.3 + .5 * grow);
      const halo = context.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, flash);
      halo.addColorStop(0, `rgba(${warm},${.6 * fade * (1 - progress)})`);
      halo.addColorStop(1, `rgba(${warm},0)`);
      context.fillStyle = halo;
      context.fillRect(burst.x - flash, burst.y - flash, flash * 2, flash * 2);
      // Tres tramos por rayo: tenue en el centro y brillante en la punta.
      [[0, .45, .3, .8, warm], [.4, .8, .6, 1.1, warm], [.75, 1, 1, 1.6, pale]].forEach(([from, to, alpha, line, color]) => {
        const start = Math.max(from, tail);
        if (start >= to) return;
        context.beginPath();
        burst.rays.forEach((ray) => {
          context.moveTo(...point(ray, start));
          context.lineTo(...point(ray, to));
        });
        context.strokeStyle = `rgba(${color},${alpha * fade})`;
        context.lineWidth = line;
        context.stroke();
      });
      context.beginPath();
      burst.rays.forEach((ray) => {
        const [x, y] = point(ray, 1);
        context.moveTo(x + 1.5, y);
        context.arc(x, y, 1.5, 0, Math.PI * 2);
      });
      context.fillStyle = `rgba(255,252,240,${fade})`;
      context.fill();
    };

    const draw = (time) => {
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = 'lighter';
      stars.forEach((star) => {
        context.fillStyle = `rgba(226,240,255,${.3 + .6 * Math.abs(Math.sin(star.phase + time * star.speed))})`;
        context.beginPath();
        context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        context.fill();
        if (star.size > 1.5) {
          context.fillRect(star.x - star.size * 2.6, star.y - .35, star.size * 5.2, .7);
          context.fillRect(star.x - .35, star.y - star.size * 2.6, .7, star.size * 5.2);
        }
      });
      bursts.forEach(drawBurst);
      context.globalCompositeOperation = 'source-over';
    };

    if (reducedMotion()) {
      bursts.forEach((burst) => { burst.age = burst.duration * .42; });
      draw(0);
      return null;
    }
    let frame = 0;
    let last = 0;
    const animate = (now) => {
      frame = requestAnimationFrame(animate);
      const elapsed = last ? Math.min((now - last) / 1000, .05) : 0;
      last = now;
      if (ventanaAbierta() || decor.getBoundingClientRect().bottom < 0) return;
      bursts.forEach((burst, slot) => {
        burst.age += elapsed;
        if (burst.age >= burst.duration) { ignite(burst, slot); burst.age = 0; }
      });
      draw(now / 1000);
    };
    draw(0);
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }

  // Fiestas Patrias: telón rojiblanco metalizado, abanicos, letras y parejas de danzantes.
  function drawCurtain(canvas, width, height) {
    const context = fitCanvas(canvas, width, height);
    if (!context) return;
    const random = seededRandom(1821);
    const reds = ['#6f0710', '#8f0a17', '#b30f1f', '#cf1a2b', '#e23140', '#f0606a', '#a20d1b'];
    const whites = ['#ffffff', '#f7f7f9', '#e9eaee', '#d9dbe1', '#fdfdfd', '#f1f1f4'];
    for (let x = 0; x < width;) {
      const strip = 2 + random() * 4.5;
      const isWhite = x > width / 3 && x < width * 2 / 3;
      const colors = isWhite ? whites : reds;
      context.fillStyle = colors[Math.floor(random() * colors.length)];
      context.fillRect(x, 0, strip + .5, height);
      // Destellos: cada tira metálica refleja la luz a distinta altura.
      for (let shine = 0; shine < 2; shine += 1) {
        const top = random() * height;
        const length = height * (.08 + random() * .28);
        const gradient = context.createLinearGradient(0, top, 0, top + length);
        const light = isWhite ? '150,156,172' : (random() < .6 ? '255,190,190' : '60,0,6');
        gradient.addColorStop(0, `rgba(${light},0)`);
        gradient.addColorStop(.5, `rgba(${light},${isWhite ? .28 : .5})`);
        gradient.addColorStop(1, `rgba(${light},0)`);
        context.fillStyle = gradient;
        context.fillRect(x, top, strip, length);
      }
      x += strip;
    }
  }

  function fanTile() {
    const ring = (radius, fill) => `<path d="M${100 - radius} 0A${radius} ${radius} 0 0 0 ${100 + radius} 0Z" fill="${fill}"/>`;
    let pleats = '';
    for (let degrees = 6; degrees < 180; degrees += 6) {
      const angle = degrees * Math.PI / 180;
      pleats += `M100 0L${(100 + 97 * Math.cos(angle)).toFixed(1)} ${(97 * Math.sin(angle)).toFixed(1)}`;
    }
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="104" viewBox="0 0 200 104">
      ${ring(99, '#fff')}${ring(95, '#d3152a')}${ring(69, '#fff')}${ring(40, '#d3152a')}
      <path d="${pleats}" stroke="#4a0008" stroke-opacity=".2" stroke-width="1.5"/>
      ${ring(13, '#f5c542')}<path d="M0 0H200V5H0Z" fill="#a30d1e"/></svg>`)}`;
  }

  const limb = (path, color, width) => `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, radius, fill) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>`;
  const flower = (x, y, size, petal, center = '#ffd23f') => [0, 72, 144, 216, 288].map((degrees) => {
    const angle = (degrees - 90) * Math.PI / 180;
    return dot((x + Math.cos(angle) * size).toFixed(1), (y + Math.sin(angle) * size).toFixed(1), size * .72, petal);
  }).join('') + dot(x, y, size * .6, center);
  // Rostro centrado en 0,0; el pelo y los sombreros se añaden alrededor.
  const face = (skin, lashes) => `
    ${dot(-27, 3, 5.5, skin)}${dot(27, 3, 5.5, skin)}
    <ellipse rx="27" ry="26" fill="${skin}"/>
    <ellipse cx="-10" cy="4" rx="3.6" ry="5" fill="#2a1712"/><ellipse cx="10" cy="4" rx="3.6" ry="5" fill="#2a1712"/>
    ${dot(-8.8, 2, 1.4, '#fff')}${dot(11.2, 2, 1.4, '#fff')}
    ${lashes ? '<path d="M-13 3l-4.5-.8M13 3l4.5-.8" stroke="#2a1712" stroke-width="1.8" stroke-linecap="round"/>' : ''}
    <path d="M-14-6q4-3 8-1M14-6q-4-3-8-1" fill="none" stroke="#2a1712" stroke-width="1.7" stroke-linecap="round"/>
    <ellipse cx="-17" cy="11" rx="5" ry="3.2" fill="#f0606a" opacity=".45"/><ellipse cx="17" cy="11" rx="5" ry="3.2" fill="#f0606a" opacity=".45"/>
    <path d="M-7 12q7 8.5 14 0Z" fill="#a3202c"/>`;
  const letters = (items, fill) => items.map(([letter, x, y, angle]) => `
    <text transform="translate(${x} ${y}) rotate(${angle})" text-anchor="middle" fill="url(#${fill})" stroke="#fff">${letter}</text>`).join('');

  const DANCERS = {
    // Marinera
    marinera: () => `
      <path d="M34 286q8-15 34-12 20-12 46-3 30-9 52 3 28-8 46 4 34-5 52 8 6 10-8 10H42q-12 0-8-10Z" fill="#4c5b50"/>
      <path d="M50 285q40-9 90-4t110 1" fill="none" stroke="#71836f" stroke-width="3" stroke-linecap="round"/>
      <g>
        ${limb('M86 262v14M110 262v14', '#e8ad82', 9)}
        <path d="M78 188C62 218 44 240 36 262q14 10 30 5 14 8 32 2 18 6 32-2 16 4 28-6-14-24-36-73Z" fill="#1d1b22"/>
        <path d="M36 262q14 10 30 5 14 8 32 2 18 6 32-2 16 4 28-6" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
        <path d="M84 200q-12 28-24 52M100 202v54M116 200q10 28 22 50" fill="none" stroke="#44414e" stroke-width="2.5"/>
        <path d="M78 148h42l4 44H74Z" fill="#fff"/>
        ${limb('M80 156Q50 150 46 122', '#fff', 14)}${limb('M46 124L48 106', '#e8ad82', 9)}
        <path d="M48 106c-20-2-26-18-20-30 8 6 18 2 24-4 4 12 4 24-4 34Z" fill="#fff" stroke="#cfd6e2" stroke-width="1.5"/>
        ${limb('M118 158Q138 172 120 188', '#fff', 14)}${dot(116, 189, 6, '#e8ad82')}
        <path d="M74 152q25 18 50 0l2 12q-27 16-54 0Z" fill="#f3f5fa" stroke="#cfd6e2" stroke-width="1.5"/>
        <path d="M74 188h50v7H74Z" fill="#d3152a"/>
        <g transform="translate(98 122) rotate(-5)">
          <path d="M-31 8C-38-34 38-34 31 8 34 24 24 30 20 26H-20C-26 30-34 24-31 8Z" fill="#1c1416"/>
          ${face('#f0bb92', true)}
          <path d="M-28 0C-26-34 26-34 28 0 18-6 6-12 0-20-6-12-18-6-28 0Z" fill="#1c1416"/>
          ${flower(-23, -16, 6, '#e5233a')}
          <path d="M-27 10v8M27 10v8" stroke="#f5c542" stroke-width="3.5" stroke-linecap="round"/>
        </g>
      </g>
      <g>
        <path d="M184 206h44l6 66h-22l-5-44-5 44h-22Z" fill="#fff"/>
        <path d="M207 212v18" stroke="#cfd6e2" stroke-width="2"/>
        <path d="M178 278q2-9 13-9h9v9ZM214 278v-9h9q11 0 13 9Z" fill="#2c2422"/>
        <path d="M184 150h44q6 30 4 60h-52q-2-30 4-60Z" fill="#fdfdff" stroke="#d9deea" stroke-width="1.5"/>
        ${limb('M188 160Q164 172 160 148', '#eef1f7', 14)}${dot(159, 142, 7, '#e0a072')}
        ${limb('M226 160Q254 152 254 124', '#eef1f7', 14)}${dot(254, 115, 7, '#e0a072')}
        <path d="M254 112c-6-14 2-28 14-30 2 8 10 12 16 12-2 14-14 24-30 18Z" fill="#fff" stroke="#cfd6e2" stroke-width="1.5"/>
        ${dot(206, 182, 1.8, '#b9c1d0')}${dot(206, 194, 1.8, '#b9c1d0')}
        <path d="M188 148q18 12 36 0l-6 12-9 4 6 20-9-6-9 6 6-20-9-4Z" fill="#d3152a"/>
        <path d="M181 203h50v8h-50Z" fill="#d3152a"/>
        <g transform="translate(206 122) rotate(5)">
          ${face('#e6aa7c', false)}
          <path d="M-28 2q-3-18 4-22h48q7 4 4 22l-5-12h-46Z" fill="#1c1416"/>
          <ellipse cy="-17" rx="44" ry="9" fill="#eccb83"/>
          <path d="M-23-18C-24-46 24-46 23-18q-23 7-46 0Z" fill="#f7dfa3"/>
          <path d="M-23-25q23 8 46 0v8q-23 7-46 0Z" fill="#1f1b22"/>
        </g>
      </g>`,
    // Huaylas
    huaylas: () => `
      <ellipse cx="150" cy="282" rx="126" ry="13" fill="#5f9e35"/><ellipse cx="150" cy="279" rx="112" ry="8" fill="#82c04d"/>
      <g>
        ${limb('M104 214Q110 240 106 264', '#1b2a56', 18)}${limb('M86 214Q72 232 52 238', '#1b2a56', 18)}
        <path d="M96 276v-11h17q10 2 11 11ZM54 248l-10 3q-9-9-6-20l8-2Z" fill="#17131a"/>
        <path d="M74 152h44l4 66H72Z" fill="#fff"/>
        <path d="M74 152h14l6 58H71ZM118 152h-14l-6 58h25Z" fill="#e8353f"/>
        <path d="M74 166l14 2M73 182l17 2M72 198l20 1M118 166l-14 2M119 182l-17 2M120 198l-20 1" stroke="#ffd23f" stroke-width="4"/>
        ${dot(81, 175, 3, '#2fb5e8')}${dot(82, 191, 3, '#6dd04a')}${dot(111, 175, 3, '#2fb5e8')}${dot(110, 191, 3, '#6dd04a')}
        <path d="M71 207h52v11H71Z" fill="#ffb71b"/><path d="M71 212h52" stroke="#d3152a" stroke-width="3" stroke-dasharray="5 4"/>
        ${limb('M78 160Q52 172 70 198', '#1b2a56', 14)}${dot(73, 202, 6.5, '#e0a072')}
        ${limb('M114 160Q136 168 150 150', '#1b2a56', 14)}
        <g transform="translate(96 122) rotate(7)">
          ${face('#e6aa7c', false)}
          <path d="M-29 4C-36-38 36-40 29 4 26-8 18-12 12-14 2-8-14-10-20-12-26-8-27-2-29 4Z" fill="#1c1416"/>
        </g>
      </g>
      <g>
        ${limb('M190 262v10M214 262v10', '#e0a072', 9)}
        <path d="M180 277q1-8 10-8h6v8ZM208 277v-8h6q9 0 10 8Z" fill="#17131a"/>
        <path d="M184 196C160 214 148 240 144 258q58 22 120 0-6-24-38-62Z" fill="#1669c9"/>
        <path d="M144 258q58 22 120 0l-3-13q-56 20-113 0Z" fill="#e8353f"/>
        <path d="M151 236q52 17 106 0" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
        <path d="M150 256q54 17 108 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
        ${flower(176, 226, 5, '#ff6fb5')}${flower(204, 229, 6, '#ff8a1f', '#fff')}${flower(233, 226, 5, '#7ddc5a')}${flower(204, 209, 4, '#ffd23f', '#e8353f')}
        <path d="M184 152h42l4 46h-50Z" fill="#e8353f"/>
        ${limb('M190 160Q168 170 154 152', '#e8353f', 14)}${dot(151, 147, 7, '#e0a072')}
        ${limb('M220 160Q246 172 248 196', '#e8353f', 14)}${dot(249, 202, 6.5, '#e0a072')}
        <path d="M180 152q24 14 50 0l8 20-30 24-34-24Z" fill="#23a094"/>
        <path d="M178 166l30 22 28-22" fill="none" stroke="#ffd23f" stroke-width="4"/><path d="M182 158l26 19 24-19" fill="none" stroke="#ff6fb5" stroke-width="3.5"/>
        <g transform="translate(206 122) rotate(-6)">
          <path d="M-29 2C-34-30 34-30 29 2l3 42q-6 6-10 0L20 14H-20l-2 30q-5 6-10 0Z" fill="#1c1416"/>
          ${face('#edb389', true)}
          <path d="M-28 0q4-16 28-18 24 2 28 18Q16-8 0-9-16-8-28 0Z" fill="#1c1416"/>
          <ellipse cy="-18" rx="43" ry="9" fill="#e2b866"/>
          <path d="M-22-19C-23-46 23-46 22-19q-22 7-44 0Z" fill="#f3d793"/>
          <path d="M-22-26q22 8 44 0v8q-22 7-44 0Z" fill="#d3152a"/>
          ${flower(17, -24, 6, '#ff6fb5')}
          ${dot(-27, 44, 4, '#e8353f')}${dot(27, 44, 4, '#e8353f')}
        </g>
      </g>`,
    // Danza de la selva
    selva: () => {
      const feathers = [['#1fa34a', -34], ['#ffd23f', -17], ['#e8353f', 0], ['#2fb5e8', 17], ['#ff8a1f', 34]].map(([color, angle]) => `
        <g transform="rotate(${angle})"><path d="M0-22C-8-32-6-46 0-54 6-46 8-32 0-22Z" fill="${color}"/><path d="M0-24v-24" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/></g>`).join('');
      const child = (girl) => {
        const hem = girl ? 34 : 28;
        return `
        ${limb('M-12 244v24M12 244v24', '#c98450', 12)}
        <path d="M-24 278q0-10 12-10h6v10ZM24 278q0-10-12-10H6v10Z" fill="#c98450"/>
        <path d="M-18 252h12M6 252h12" stroke="#e8353f" stroke-width="4"/>
        ${limb('M-18 164Q-42 176 -38 202', '#c98450', 12)}
        ${limb('M18 162Q42 150 45 120', '#c98450', 12)}
        <path d="M37 138l14 3M-44 188l13 1" stroke="#ffd23f" stroke-width="4"/>
        <path d="M-20 150h40L${hem} 242q-${hem} 9-${hem * 2} 0Z" fill="#8a4b22"/>
        <path d="M-22 172l7.3 8 7.3-8 7.4 8 7.3-8 7.3 8 7.4-8" fill="none" stroke="#f6d9a0" stroke-width="3.5"/>
        <path d="M-25 204h50v10h-50Z" fill="#f6d9a0"/><path d="M-22 209h46" stroke="#b5271f" stroke-width="5" stroke-dasharray="5 5"/>
        <path d="M-26 226l6.5 8 6.5-8 6.5 8 6.5-8 6.5 8 6.5-8 6.5 8 6.5-8" fill="none" stroke="#f6d9a0" stroke-width="3"/>
        <path d="M-${hem} 242q${hem} 9 ${hem * 2} 0" fill="none" stroke="#d99a4e" stroke-width="7" stroke-dasharray="3 3"/>
        <path d="M-16 150q16 22 32 0" fill="none" stroke="#e8353f" stroke-width="4.5" stroke-dasharray="1 6" stroke-linecap="round"/>
        <g transform="translate(0 122)">
          ${feathers}
          <path d="${girl ? 'M-30 2C-36-34 36-34 30 2l5 40q-8 8-14 0L20 14H-20l-1 28q-6 8-14 0Z' : 'M-30 4C-36-34 36-34 30 4l1 12q-5 6-9 0H-22q-4 6-9 0Z'}" fill="#1c1416"/>
          ${face('#d5935f', girl)}
          <path d="M-28-2C-24-30 24-30 28-2 12-11-12-11-28-2Z" fill="#1c1416"/>
          <path d="M-29-11Q0-25 29-11v8Q0-17-29-3Z" fill="#b5271f"/><path d="M-26-9Q0-21 26-9" fill="none" stroke="#ffd23f" stroke-width="3" stroke-dasharray="4 4"/>
          <path d="M-22 8l8 2M-21 13l7 1M22 8l-8 2M21 13l-7 1" stroke="#b5271f" stroke-width="2.2" stroke-linecap="round"/>
        </g>`;
      };
      return `
        <path d="M36 284q10-17 34-12 16-9 34-2 22-9 46-1 24-8 46 1 18-7 34 2 24-5 34 12 2 9-10 9H46q-12 0-10-9Z" fill="#3f9b3a"/>
        ${flower(52, 282, 4.5, '#ff5fa8')}${flower(150, 280, 4.5, '#ff5fa8')}${flower(248, 282, 4.5, '#ff5fa8')}
        <g transform="translate(98 0)">${child(false)}</g>
        <g transform="translate(202 0) scale(-1 1)">${child(true)}</g>
        ${dot(144, 116, 7.5, '#c98450')}${dot(156, 116, 7.5, '#c98450')}`;
    },
  };

  function buildFiestasPatrias(decor) {
    const panel = (dancers, text) => `
      <svg class="fp-panel" viewBox="0 -10 300 308">
        <g class="fp-letters">${text}</g>
        <g filter="url(#fp-sticker)">${DANCERS[dancers]()}</g>
      </svg>`;
    decor.innerHTML = `
      <canvas></canvas>
      <svg width="0" height="0" style="position:absolute"><defs>
        <filter id="fp-sticker" x="-10%" y="-10%" width="120%" height="120%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="edge"/>
          <feFlood flood-color="#fff"/><feComposite in2="edge" operator="in" result="border"/>
          <feDropShadow in="border" dx="1" dy="3" stdDeviation="2.5" flood-color="#30000a" flood-opacity=".45" result="base"/>
          <feMerge><feMergeNode in="base"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <linearGradient id="fp-gold" x2="0" y2="1"><stop offset="0" stop-color="#ffe98a"/><stop offset=".45" stop-color="#f0b429"/><stop offset="1" stop-color="#b3730a"/></linearGradient>
        <linearGradient id="fp-red" x2="0" y2="1"><stop offset="0" stop-color="#ee3a4a"/><stop offset="1" stop-color="#a30d1e"/></linearGradient>
      </defs></svg>
      <div class="fp-panels">
        ${panel('marinera', letters([['F', 38, 47, -11], ['E', 94, 57, -5], ['L', 148, 61, 0], ['I', 194, 59, 4], ['Z', 244, 51, 10]], 'fp-gold'))}
        ${panel('huaylas', letters([['D', 86, 56, -6], ['Í', 150, 61, 0], ['A', 213, 56, 6]], 'fp-red'))}
        ${panel('selva', letters([['P', 56, 51, -10], ['E', 117, 60, -4], ['R', 181, 60, 4], ['Ú', 245, 51, 10]], 'fp-gold'))}
      </div>
      <div class="fp-fans"></div>`;
    decor.querySelector('.fp-fans').style.backgroundImage = `url("${fanTile()}")`;
    drawCurtain(decor.querySelector('canvas'), decor.clientWidth, decor.clientHeight);
  }

  const DECOR_BUILDERS = { navidad: buildLights, ano_nuevo: buildFireworks, fiestas_patrias: buildFiestasPatrias };
  let stopDecor = null;
  let decorWidth = 0;
  function renderDecor(decor, eventId) {
    if (stopDecor) stopDecor();
    stopDecor = null;
    decorWidth = decor.clientWidth;
    decor.replaceChildren();
    if (eventId) stopDecor = DECOR_BUILDERS[eventId](decor) || null;
  }

  function renderSeasonalEvent() {
    let decor = document.querySelector('#seasonal-decor');
    if (!decor) {
      decor = document.createElement('div');
      decor.id = 'seasonal-decor';
      decor.className = 'seasonal-decor';
      decor.hidden = true;
      decor.setAttribute('aria-hidden', 'true');
      const header = document.querySelector('.site-header');
      if (header) header.after(decor);
      else document.body.prepend(decor);
    }

    const event = GR.getActiveEvent();
    const eventId = event ? event.id : '';
    const logo = document.querySelector('.brand img');
    const logoSources = {
      navidad: 'img/logo-grinser1-navidad.webp',
      fiestas_patrias: 'img/logo-grinser1-fiestas-patrias.webp',
    };
    const logoSource = event && logoSources[event.id] ? logoSources[event.id] : 'img/logo-grinser1-azul.webp';
    if (logo && logo.getAttribute('src') !== GR.assetPath(logoSource)) {
      logo.setAttribute('src', GR.assetPath(logoSource));
    }
    if (event) {
      document.documentElement.dataset.seasonalEvent = event.id;
      decor.dataset.event = event.id;
      decor.hidden = false;
    } else {
      delete document.documentElement.dataset.seasonalEvent;
      decor.hidden = true;
      delete decor.dataset.event;
    }
    if (eventId === seasonalEventId) return;
    stopSeasonalAnimation();
    seasonalEventId = eventId;
    renderDecor(decor, eventId);
    if (eventId === 'navidad' && document.visibilityState === 'visible' && !reducedMotion()) startSnow();
  }

  GR.renderSeasonalEvent = renderSeasonalEvent;
  document.addEventListener('DOMContentLoaded', () => {
    renderSeasonalEvent();
    GR.dataReady.then(renderSeasonalEvent);
    GR.subscribeEventUpdates(renderSeasonalEvent);
    window.setInterval(renderSeasonalEvent, 60000);
    window.addEventListener('focus', renderSeasonalEvent);
    // La decoración se dibuja a la medida de la ventana.
    window.addEventListener('resize', () => {
      const decor = document.querySelector('#seasonal-decor');
      if (decor && seasonalEventId && decor.clientWidth !== decorWidth) renderDecor(decor, seasonalEventId);
    });
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => {
      seasonalEventId = null;
      renderSeasonalEvent();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') renderSeasonalEvent();
      else {
        stopSeasonalAnimation();
        seasonalEventId = null;
      }
    });
  });
})();
