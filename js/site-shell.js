'use strict';
(function () {
  const GR = window.GR;
  const header = document.querySelector('#site-header');
  const footer = document.querySelector('#site-footer');

  header.innerHTML = `
    <div class="wrap hdr-main">
      <a href="${GR.appPath('index.html')}" class="brand"><img src="${GR.assetPath('img/logo-grinser1-azul.webp')}" alt="Grinser SAC – Grupo Innova Service" width="168" height="53"></a>
      <form class="hdr-search" role="search" action="${GR.pagePath('productos.html')}" method="get">
        <label for="q" class="sr-only">Buscar productos</label>
        <input id="q" name="q" type="search" placeholder="Buscar producto, marca o modelo (ej. imc 2000)…" autocomplete="off">
        <button type="submit" aria-label="Buscar">${GR.icon('search', 18)}</button>
      </form>
      <details class="lang-menu">
        <summary class="lang-btn" aria-label="Cambiar idioma"><img class="lang-flag" src="${GR.assetPath('img/flag-es.webp')}" alt="" width="24" height="16"> Español <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
        <div class="lang-pop">
          <button type="button" class="on" data-language="es" aria-current="true"><img class="lang-flag" src="${GR.assetPath('img/flag-es.webp')}" alt="" width="24" height="16"> Español</button>
          <button type="button" data-language="en"><img class="lang-flag" src="${GR.assetPath('img/flag-en.webp')}" alt="" width="24" height="16"> English</button>
        </div>
      </details>
      <div id="user-area" class="account"></div>
    </div>
    <nav class="hdr-nav" aria-label="Principal">
      <div class="wrap hdr-nav-in">
        <div class="cat-menu">
          <button type="button" id="cat-toggle" class="cat-toggle" aria-expanded="false" aria-controls="cat-drop">
            ${GR.icon('menu', 18)}<span>Productos</span>${GR.icon('chevron-down', 16)}
          </button>
          <div id="cat-drop" class="cat-drop" hidden></div>
        </div>
        <ul class="nav-links" id="nav-links">
          <li><a href="${GR.appPath('index.html')}">Inicio</a></li>
          <li><a href="${GR.appPath('index.html?categoria=ofertas#tienda')}" class="hot">Ofertas</a></li>
          <li><a href="${GR.pagePath('empresa.html')}">Empresa</a></li>
          <li><a href="${GR.pagePath('servicio-tecnico.html')}">Servicio Técnico</a></li>
          <li><a href="${GR.pagePath('repuestos-insumos.html')}">Repuestos e Insumos</a></li>
          <li><a href="${GR.pagePath('copia-express.html')}">Copia Express</a></li>
        </ul>
        <a href="${GR.pagePath('carrito.html')}" id="cart-btn" class="cart-pill" aria-label="Abrir carrito">
          <span class="cart-ic">${GR.icon('cart', 20)}<b id="cart-count">0</b></span>
          <span id="cart-sum">S/ 0.00</span>
        </a>
      </div>
    </nav>`;

  // Pie de página en columnas (igual que el de index.html): marca, Tienda, Grinser y Contacto; debajo,
  // «Trabaja con nosotros» (js/solicitud-rol.js) y la franja final con los enlaces legales.
  footer.innerHTML = `
    <div class="wrap footer-grid">
      <div class="footer-brand">
        <img src="${GR.assetPath('img/logo-grinser1-letras-azules.webp')}" alt="Grinser SAC – Grupo Innova Service" width="210" height="66">
        <p class="footer-about">Fotocopiadoras, impresoras, plotters, tóner y repuestos, con servicio técnico propio.</p>
        <div class="footer-social">
          <a href="https://www.facebook.com/Fotocopiadorasgrinser" target="_blank" rel="noopener" aria-label="Facebook de Grinser"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.6c0-.9.6-1.1 1-1.1h2.6V1.5L14 1.5C10.1 1.5 9.3 4.4 9.3 6.3v2.2H7v4h2.3V22.5H14V12.5h3.2l.4-4z"/></svg> Facebook</a>
          <a href="https://www.tiktok.com/@grinsergrupoinnova" target="_blank" rel="noopener" aria-label="TikTok de Grinser"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16.6 1.5h-3.9v14.6a3.2 3.2 0 1 1-3.2-3.2c.3 0 .7 0 1 .1V9a7.2 7.2 0 1 0 6.1 7.1V8.7a8.9 8.9 0 0 0 5.2 1.7V6.5a5.1 5.1 0 0 1-5.2-5z"/></svg> TikTok</a>
        </div>
      </div>
      <nav class="footer-col" aria-label="Tienda">
        <h2>Tienda</h2>
        <a href="${GR.appPath('index.html')}">Inicio</a>
        <a href="${GR.appPath('index.html?categoria=ofertas#tienda')}">Ofertas</a>
        <a href="${GR.pagePath('productos.html')}">Productos</a>
        <a href="${GR.pagePath('repuestos-insumos.html')}">Repuestos e Insumos</a>
        <a href="${GR.pagePath('copia-express.html')}">Copia Express</a>
      </nav>
      <nav class="footer-col" aria-label="Grinser">
        <h2>Grinser</h2>
        <a href="${GR.pagePath('empresa.html')}">Empresa</a>
        <a href="${GR.pagePath('servicio-tecnico.html')}">Servicio Técnico</a>
        <a href="${GR.pagePath('empresa.html')}#tiendas">Nuestras tiendas</a>
        <a href="${GR.pagePath('foros.html')}">Foros y tutoriales</a>
        <a class="wa-text-link" target="_blank" rel="noopener">Contáctenos</a>
      </nav>
      <div class="footer-col">
        <h2>Contacto</h2>
        <ul class="footer-contact">
          <li>${GR.icon('pin', 18)}<a id="f-dir" target="_blank" rel="noopener"></a></li>
          <li>${GR.icon('phone', 18)}<a id="f-tel"></a></li>
          <li>${GR.icon('mail', 18)}<a id="f-mail"></a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="wrap footer-bottom-in">
        <p>© <span id="year"></span> Todos los derechos reservados por Grinser S.A.C.<br>GRUPO INNOVA SERVICE S.A.C. · RUC 20601873223</p>
        <nav class="footer-legal" aria-label="Información legal">
          <a href="${GR.pagePath('terminos-condiciones.html')}">Términos y condiciones</a>
          <a href="${GR.pagePath('cambios-devoluciones.html')}">Cambios y devoluciones</a>
          <a class="footer-libro" href="${GR.pagePath('libro-reclamaciones.html')}">${GR.icon('file', 18)}<span>Libro de Reclamaciones</span></a>
        </nav>
      </div>
    </div>`;
  GR.setLanguage(GR.getLanguage());

  const userArea = document.querySelector('#user-area');
  const catDrop = document.querySelector('#cat-drop');
  const catToggle = document.querySelector('#cat-toggle');
  const renderCategories = () => {
    const categories = [...GR.CATEGORIAS];
    GR.getProducts().forEach((product) => {
      if (product.categoria && !categories.some((category) => category.id === product.categoria)) {
        categories.push(GR.cat(product.categoria));
      }
    });
    const products = GR.getProducts().filter((product) => product.activo !== false);
    catDrop.innerHTML = `${categories.map((category) => `
      <a href="${GR.pagePath('productos.html')}?categoria=${encodeURIComponent(category.id)}">
        ${GR.icon(category.icon, 18)}<span>${GR.esc(category.nombre)}</span>
        <small>${products.filter((product) => product.categoria === category.id).length}</small>
      </a>`).join('')}
      <a href="${GR.pagePath('productos.html')}?categoria=ofertas" class="hot">${GR.icon('percent', 18)}<span>Ofertas</span>
        <small>${products.filter(GR.enOferta).length}</small>
      </a>
      <a class="cat-drop-all" href="${GR.pagePath('productos.html')}">${GR.icon('grid', 18)}<span>Ver catálogo</span>${GR.icon('arrow-right', 16)}</a>`;
  };
  const closeCategories = () => {
    catDrop.hidden = true;
    catToggle.setAttribute('aria-expanded', 'false');
  };
  const renderUser = () => {
    const user = GR.currentUser();
    if (!user) {
      userArea.innerHTML = `<button type="button" class="acc-btn" data-login><span class="acc-ic">${GR.icon('user', 18)}</span><span class="acc-copy"><small>Mi cuenta</small><b>Iniciar sesión</b></span></button>`;
      return;
    }
    userArea.innerHTML = `
      <details class="user-menu">
        <summary class="acc-btn" aria-label="Menú de ${GR.esc(user.nombre)}">
          <span class="avatar" aria-hidden="true">${GR.esc(user.nombre.trim()[0].toUpperCase())}</span>
          <span class="acc-copy"><small>${GR.ROLES[user.rol]}</small><b>Hola, ${GR.esc(user.nombre.split(' ')[0])}</b></span>
          ${GR.icon('chevron-down', 16)}
        </summary>
        <div class="um-pop">
          <p class="um-mail">${GR.esc(user.email)}</p>
          ${user.rol === 'admin' ? `<a href="${GR.pagePath('admin.html')}">${GR.icon('grid', 16)} Panel empresa</a>` : ''}
          <button type="button" data-logout>${GR.icon('logout', 16)} Cerrar sesión</button>
        </div>
      </details>`;
  };

  const renderCartSummary = () => {
    const cart = GR.read('carrito', []);
    const products = GR.getProducts();
    const totals = cart.reduce((result, item) => {
      const product = products.find((entry) => entry.id === item.id && entry.activo !== false);
      if (product) {
        result.count += item.cantidad;
        result.total += GR.precioFinal(product) * item.cantidad;
      }
      return result;
    }, { count: 0, total: 0 });
    document.querySelector('#cart-count').textContent = totals.count;
    document.querySelector('#cart-sum').textContent = GR.money(totals.total);
    document.querySelector('#cart-btn').setAttribute('aria-label', `Abrir carrito: ${totals.count} productos, ${GR.money(totals.total)}`);
  };

  const renderStores = () => {
    const stores = document.querySelector('#stores');
    if (!stores) return;
    stores.innerHTML = GR.TIENDAS.map((store, index) => {
      const mapQuery = encodeURIComponent(store.mapa);
      return `
        <article class="store">
          <div class="store-card">
            <div class="store-photo ${store.foto ? '' : 'is-empty'}">
              ${store.foto ? `<img src="${GR.esc(GR.assetPath(store.foto))}" alt="Fachada de ${GR.esc(store.nombre)}" loading="lazy">` : ''}
              ${store.etiqueta ? `<span class="store-tag">${GR.esc(store.etiqueta)}</span>` : ''}
            </div>
            <div class="store-info">
              <span class="store-num">0${index + 1}</span><h3>${GR.esc(store.nombre)}</h3>
              <p class="store-addr">${GR.icon('pin', 18)}<span><b>${GR.esc(store.direccion)}</b><small>${GR.esc(store.referencia)}</small></span></p>
              <p class="store-line">${GR.icon('phone', 16)} <a href="${GR.waLink(`Hola Grinser, quisiera información de la ${store.nombre} (${store.direccion}).`)}" target="_blank" rel="noopener" aria-label="Escribir por WhatsApp al ${GR.esc(store.telefono)}">${GR.esc(store.telefono)}</a></p>
              <div class="store-actions">
                <a class="btn btn-primary" href="https://www.google.com/maps/dir/?api=1&destination=${mapQuery}" target="_blank" rel="noopener">${GR.icon('route', 16)} Cómo llegar</a>
                <a class="btn btn-wa" href="${GR.waLink(`Hola Grinser, quisiera información de la ${store.nombre} (${store.direccion}).`)}" target="_blank" rel="noopener">${GR.waIcon(16)} WhatsApp</a>
              </div>
            </div>
          </div>
          <div class="store-map">${GR.MAPAS_TIENDA?.[store.mapaPropio] || `<iframe title="Mapa de ${GR.esc(store.nombre)}: ${GR.esc(store.direccion)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${GR.esc(store.mapaEmbed || `https://maps.google.com/maps?q=${mapQuery}&z=17&output=embed`)}"></iframe>`}</div>
        </article>`;
    }).join('');
  };

  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    const company = GR.EMPRESA;
    document.querySelector('#year').textContent = new Date().getFullYear();
    document.querySelector('#f-dir').textContent = company.direccion;
    document.querySelector('#f-dir').href = company.mapa;
    document.querySelector('#f-tel').textContent = company.telefono;
    Object.assign(document.querySelector('#f-tel'), { href: GR.waLink(), target: '_blank', rel: 'noopener' });
    document.querySelector('#f-mail').textContent = company.correo;
    document.querySelector('#f-mail').href = `mailto:${company.correo}`;
    document.querySelectorAll('.wa-text-link').forEach((link) => { link.href = GR.waLink(); });
    renderCategories();
    GR.dataReady.then(() => { renderCategories(); renderCartSummary(); });
    renderUser();
    renderCartSummary();
    renderStores();

    catToggle.addEventListener('click', () => {
      const open = catDrop.hidden;
      closeCategories();
      catDrop.hidden = !open;
      catToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (event) => {
      const target = event.target.closest('button, a');
      if (target?.hasAttribute('data-login')) GR.openAuth('login');
      if (target?.hasAttribute('data-logout')) GR.logout();
      if (!event.target.closest('.cat-menu')) closeCategories();
    });
    window.addEventListener('gr:session', renderUser);
    GR.subscribeCatalogUpdates(() => { renderCategories(); renderCartSummary(); });
    window.addEventListener('storage', (event) => {
      if (event.key === 'grinser_carrito' || event.key === 'grinser_productos') renderCartSummary();
    });
    window.addEventListener('gr:cart', renderCartSummary);
    GR.paintIcons(document);
  });
})();
