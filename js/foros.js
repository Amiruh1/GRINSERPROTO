'use strict';
// Grinser · Foros y tutoriales por rol (paginas_html/foros.html).
// Cada cuenta ve solo el foro de su rol: cliente, técnico o distribuidor. El administrador ve los tres.
// Para ver los foros hay que iniciar sesión.
//
// CÓMO AGREGAR O CAMBIAR UN VIDEO: en FOROS, busca el tema y pega el enlace en «video».
// Sirve un enlace de YouTube (youtube.com/watch?v=…, youtu.be/…, youtube.com/shorts/…), que se ve dentro
// de la página, o cualquier otro enlace (TikTok, Facebook, Drive…), que se abre con el botón «Ver video».
// Mientras «video» esté vacío, el tema muestra la guía paso a paso y el aviso «Video próximamente».
(function () {
  const GR = window.GR;

  const FOROS = {
    cliente: {
      titulo: 'Foro de clientes',
      intro: 'Guías y videos para usar tu fotocopiadora o impresora en el día a día.',
      temas: [
        {
          id: 'cambiar-toner',
          icono: 'drop',
          titulo: 'Cómo cambiar el tóner',
          resumen: 'Reemplaza el cartucho o la botella de tóner cuando el equipo te avise que se agotó.',
          video: '',
          pasos: [
            'Cuando el equipo muestre «Tóner agotado» o «Reemplace el tóner», ten a mano el tóner de tu modelo. El código está en el tóner usado o en el manual; si tienes dudas, escríbenos.',
            'Abre la puerta frontal del equipo.',
            'Retira el tóner usado: según el modelo, gira la palanca o el propio tóner y jálalo hacia ti con cuidado.',
            'Agita el tóner nuevo de lado a lado 5 o 6 veces para soltar el polvo.',
            'Quita la cinta o la tapa de protección, si tiene.',
            'Inserta el tóner nuevo hasta el fondo y gíralo o baja la palanca hasta que quede fijo.',
            'Cierra la puerta y espera a que el equipo termine de prepararse.',
          ],
          consejo: 'No toques la boca del tóner ni los rodillos. Guarda el tóner usado en la bolsa del nuevo para no ensuciar.',
        },
        {
          id: 'ver-contador',
          icono: 'info',
          titulo: 'Cómo ver el contador de copias',
          resumen: 'Consulta cuántas copias e impresiones lleva tu equipo, en blanco y negro y a color.',
          video: '',
          pasos: [
            'Busca en el panel la tecla o el menú del contador. Suele estar en: Ricoh → «Herramientas de usuario / Contador»; Canon → tecla «Contador / Información del dispositivo»; Konica Minolta → «Utilidad» → «Contador»; Kyocera → «Menú Sistema / Contador».',
            'Elige «Contador» en la pantalla.',
            'Anota el total. En equipos a color aparecen por separado el contador de blanco y negro y el de color.',
            'Si el equipo lo permite, pulsa «Imprimir lista del contador» para tenerlo en papel.',
          ],
          consejo: 'Si te pedimos el contador para un servicio, envíanos una foto de la pantalla por WhatsApp.',
        },
        {
          id: 'atasco-papel',
          icono: 'copier',
          titulo: 'Cómo retirar un atasco de papel',
          resumen: 'Saca el papel atascado sin dañar el equipo.',
          video: '',
          pasos: [
            'Mira la pantalla: el equipo indica dónde está el atasco (bandeja, puerta lateral o salida).',
            'Abre solo la puerta o bandeja que indica la pantalla.',
            'Jala el papel despacio, con las dos manos y en la dirección en que avanza, para que no se rompa.',
            'Si se rompió, revisa que no queden pedazos dentro.',
            'Cierra todas las puertas. El aviso debe desaparecer solo.',
          ],
          consejo: 'Cuidado: la zona del fusor (cerca de la salida del papel) puede estar muy caliente. Si el atasco se repite, escríbenos.',
        },
        {
          id: 'cargar-papel',
          icono: 'file',
          titulo: 'Cómo cargar papel en las bandejas',
          resumen: 'Coloca el papel correctamente para evitar atascos y hojas torcidas.',
          video: '',
          pasos: [
            'Jala la bandeja hasta el tope.',
            'Airea las hojas abanicándolas para que no se peguen entre sí.',
            'Coloca el papel y ajusta las guías laterales y del fondo al tamaño de la hoja.',
            'No pases la marca de llenado máximo que tiene la bandeja.',
            'Cierra la bandeja y, si la pantalla lo pide, confirma el tamaño y tipo de papel.',
          ],
          consejo: 'Usa papel seco y sin arrugas. El papel húmedo es una de las causas más comunes de atascos.',
        },
        {
          id: 'limpiar-vidrio',
          icono: 'eye',
          titulo: 'Cómo limpiar el vidrio de exposición',
          resumen: 'Elimina las manchas y líneas que salen en las copias o escaneos.',
          video: '',
          pasos: [
            'Levanta la tapa o el alimentador de originales.',
            'Humedece ligeramente con agua un paño suave que no suelte pelusa. No rocíes líquido directamente sobre el vidrio.',
            'Limpia el vidrio grande y también la franja angosta de vidrio que está a su lado: esa franja es la que lee las hojas del alimentador.',
            'Seca con un paño seco y cierra la tapa.',
          ],
          consejo: 'Si en las copias sale una línea siempre en el mismo lugar, casi siempre es suciedad en la franja angosta del vidrio.',
        },
      ],
    },
    tecnico: {
      titulo: 'Foro de técnicos',
      intro: 'Guías técnicas, códigos de error y procedimientos para técnicos aceptados por Grinser.',
      temas: [],
    },
    distribuidor: {
      titulo: 'Foro de distribuidores',
      intro: 'Material comercial, novedades y guías para nuestros distribuidores.',
      temas: [],
    },
  };
  // Qué foro ve cada rol. El contador (personal de la empresa) ve el de clientes.
  const FORO_DE_ROL = { cliente: 'cliente', tecnico: 'tecnico', distribuidor: 'distribuidor', contador: 'cliente' };

  const app = document.querySelector('#foros-app');
  if (!app) return;
  let foroAdmin = 'cliente';

  function youtubeId(url) {
    const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : '';
  }

  function videoDe(tema) {
    const id = youtubeId(tema.video);
    if (id) {
      return `<div class="foro-video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${GR.esc(tema.titulo)}" loading="lazy"
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
    }
    if (/^https:\/\//.test(tema.video || '')) {
      return `<a class="foro-video foro-video-link" href="${GR.esc(tema.video)}" target="_blank" rel="noopener">${GR.icon('camera', 34)}<b>Ver video</b><small>Se abre en otra pestaña</small></a>`;
    }
    return `<div class="foro-video foro-video-empty">${GR.icon('camera', 34)}<b>Video próximamente</b><small>Mientras tanto, sigue la guía paso a paso.</small></div>`;
  }

  function temaHtml(tema) {
    return `
      <article class="foro-tema" id="${GR.esc(tema.id)}">
        ${videoDe(tema)}
        <div class="foro-tema-body">
          <h3>${GR.icon(tema.icono || 'info', 20)} ${GR.esc(tema.titulo)}</h3>
          <p class="muted">${GR.esc(tema.resumen)}</p>
          <details>
            <summary>Ver la guía paso a paso</summary>
            <ol>${tema.pasos.map((paso) => `<li>${GR.esc(paso)}</li>`).join('')}</ol>
            ${tema.consejo ? `<p class="foro-consejo">${GR.icon('info', 16)} ${GR.esc(tema.consejo)}</p>` : ''}
          </details>
        </div>
      </article>`;
  }

  function foroHtml(clave) {
    const foro = FOROS[clave];
    return `
      <div class="foro-head">
        <h2>${GR.esc(foro.titulo)}</h2>
        <p class="muted">${GR.esc(foro.intro)}</p>
      </div>
      ${foro.temas.length ? `<div class="foro-grid">${foro.temas.map(temaHtml).join('')}</div>`
        : `<div class="foro-vacio">${GR.icon('clock', 30)}<b>Muy pronto</b><p>Estamos preparando las guías y videos de este foro.</p></div>`}
      <div class="foro-ayuda">
        <div><b>¿No encuentras lo que buscas?</b><p>Escríbenos y te ayudamos con tu equipo.</p></div>
        <a class="btn btn-primary" href="${GR.waLink('Hola Grinser, tengo una consulta sobre mi equipo.')}" target="_blank" rel="noopener">${GR.waIcon(18)} Escríbenos por WhatsApp</a>
      </div>`;
  }

  function render() {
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
          ${Object.keys(FOROS).map((clave) => `<button type="button" role="tab" aria-selected="${clave === foroAdmin}" class="foro-tab${clave === foroAdmin ? ' active' : ''}" data-foro="${clave}">${GR.esc(FOROS[clave].titulo)}</button>`).join('')}
        </div>
        <p class="note">Como administrador ves los tres foros. Cada cliente, técnico o distribuidor ve solo el suyo.</p>
        ${foroHtml(foroAdmin)}`;
      return;
    }
    app.innerHTML = foroHtml(FORO_DE_ROL[user.rol] || 'cliente');
  }

  app.addEventListener('click', (e) => {
    if (e.target.closest('[data-foro-login]')) GR.openAuth('login', { onSuccess: render });
    const tab = e.target.closest('[data-foro]');
    if (tab) { foroAdmin = tab.dataset.foro; render(); }
  });
  window.addEventListener('gr:session', render);
  (GR.authReady || Promise.resolve()).then(render);
})();
