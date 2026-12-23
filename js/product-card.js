'use strict';
// Grinser · tarjeta de producto (mismo diseño que el catálogo de Novatech) y carrito compartido
// por la página de Productos y la ficha del producto.
(function () {
  const GR = window.GR;
  const MAX_QTY = 99;

  GR.productHref = (product) => `${GR.pagePath('producto.html')}?id=${encodeURIComponent(product.id)}`;

  // «S/ 4,990» grande; los céntimos solo se muestran si existen.
  // Formateadores creados una sola vez: toLocaleString arma uno nuevo en cada llamada y es lento con cientos de tarjetas.
  const PRECIO_ENTERO = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const PRECIO_CENTIMOS = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  GR.priceNumber = (value) => {
    const n = Number(value || 0);
    const decimals = Math.round(n * 100) % 100 !== 0;
    return (decimals ? PRECIO_CENTIMOS : PRECIO_ENTERO).format(n);
  };
  GR.shortMoney = (value) => `S/ ${GR.priceNumber(value)}`;

  GR.productMedia = (product, size = 54) => GR.productArtwork(product, product.imagen, {
    alt: '',
    placeholder: `<span class="pc-ph ph-${GR.esc(product.categoria)}">${GR.icon(GR.cat(product.categoria).icon, size)}</span>`,
  });

  // ── Variantes por capacidad ───────────────────────────────────────────────
  // Productos con el mismo nombre salvo la capacidad («… 160 GB …» / «… 500 GB …») se muestran como uno solo,
  // con botones de capacidad. Siguen siendo productos aparte en el catálogo (precio, stock y SKU propios).
  const CAPACIDAD = /\s*\b(\d+(?:[.,]\d+)?)\s*(GB|TB)\b/i;
  const capacidadMb = (p) => { const m = String(p.nombre).match(CAPACIDAD); return m ? parseFloat(m[1].replace(',', '.')) * (/tb/i.test(m[2]) ? 1e6 : 1e3) : 0; };
  /** «Plotter HP DesignJet T1700 A0 42" 500 GB (importado)» → «Plotter HP DesignJet T1700 A0 42" (importado)». */
  GR.nombreBase = (product) => String(product.nombre || '').replace(CAPACIDAD, '').replace(/\s{2,}/g, ' ').trim();
  /** «500 GB» ('' si el nombre no tiene capacidad). */
  GR.capacidadDe = (product) => { const m = String(product.nombre || '').match(CAPACIDAD); return m ? `${m[1]} ${m[2].toUpperCase()}` : ''; };
  /** Las versiones del mismo equipo (de menor a mayor capacidad), o [] si no tiene otras. */
  // Índice «categoría + nombre base» → variantes, armado una sola vez por dibujado (se descarta al terminar la tarea):
  // GR.getProducts() copia todo el catálogo, y antes se llamaba una vez por tarjeta.
  const claveVariante = (p) => `${p.categoria}\u0000${GR.nombreBase(p).toLowerCase()}`;
  let indiceVariantes = null;
  const variantesIndexadas = () => {
    if (indiceVariantes) return indiceVariantes;
    indiceVariantes = new Map();
    GR.getProducts().forEach((p) => {
      if (p.activo === false || !CAPACIDAD.test(p.nombre || '')) return;
      const clave = claveVariante(p);
      if (!indiceVariantes.has(clave)) indiceVariantes.set(clave, []);
      indiceVariantes.get(clave).push(p);
    });
    indiceVariantes.forEach((list) => list.sort((a, b) => capacidadMb(a) - capacidadMb(b)));
    window.setTimeout(() => { indiceVariantes = null; }, 0);
    return indiceVariantes;
  };
  GR.subscribeCatalogUpdates?.(() => { indiceVariantes = null; });
  const guardarProductos = GR.saveProducts;
  GR.saveProducts = (list) => { indiceVariantes = null; return guardarProductos(list); };
  GR.variantesDe = (product, products) => {
    if (!product || !CAPACIDAD.test(product.nombre || '')) return [];
    if (!products) {
      const list = variantesIndexadas().get(claveVariante(product)) || [];
      return list.length > 1 ? list.slice() : [];
    }
    const base = GR.nombreBase(product).toLowerCase();
    const list = products.filter((p) => p.activo !== false && p.categoria === product.categoria
      && CAPACIDAD.test(p.nombre || '') && GR.nombreBase(p).toLowerCase() === base);
    return list.length > 1 ? list.sort((a, b) => capacidadMb(a) - capacidadMb(b)) : [];
  };
  /** Deja una sola tarjeta por equipo con variantes (en la posición de la primera que aparezca en la lista). */
  GR.unirVariantes = (list) => {
    const seen = new Set();
    return list.filter((p) => {
      const variantes = GR.variantesDe(p);
      if (!variantes.length) return true;
      if (seen.has(variantes[0].id)) return false;
      seen.add(variantes[0].id);
      return true;
    });
  };

  GR.productCard = (item) => {
    // Equipo con variantes: la tarjeta muestra el nombre sin capacidad, el precio más bajo («Desde») y lleva a elegir.
    const variantes = GR.variantesDe(item);
    const product = variantes.length ? variantes.reduce((a, b) => (GR.precioFinal(b) < GR.precioFinal(a) ? b : a)) : item;
    if (variantes.length) return variantCard(product, variantes);
    const final = GR.precioFinal(product);
    const offer = GR.muestraDescuento(product);
    const ahorro = offer ? product.precio - final : 0;
    const descuento = offer ? Math.round((ahorro / product.precio) * 100) : 0;
    const href = GR.productHref(product);
    const stock = Number(product.stock) || 0;
    return `
      <article class="pc ${product.categoria === 'toner' ? 'is-toner' : ''} ${stock <= 0 ? 'is-out' : ''}">
        <div class="pc-tags">
          ${descuento > 0 ? `<span class="pc-discount" title="Con descuento">-${descuento}%</span>` : ''}
          <span class="pc-chip">${GR.esc(GR.cat(product.categoria).nombre)}</span>
        </div>
        <a href="${href}" class="pc-img" tabindex="-1" aria-hidden="true">${GR.productMedia(product)}</a>
        <div class="pc-body">
          <span class="pc-brand">${GR.esc(product.marca || GR.cat(product.categoria).nombre)}</span>
          <h3 class="pc-name"><a href="${href}" title="${GR.esc(product.nombre)}">${GR.esc(product.nombre)}</a></h3>
          <p class="pc-meta">
            <span><b>Stock:</b> ${stock > 10 ? 'Más de 10' : stock}</span>
            ${product.sku ? `<span><b>Ref.:</b> ${GR.esc(product.sku)}</span>` : ''}
          </p>
          <div class="pc-price-row">
            <div>
              <span class="pc-price"><small>S/</small> ${GR.priceNumber(final)}</span>
              ${offer ? `<span class="pc-old">${GR.money(product.precio)}</span>` : ''}
            </div>
            ${offer ? `<span class="pc-save"><small>Ahorra</small>${GR.shortMoney(ahorro)}</span>` : ''}
          </div>
          ${offer ? '<span class="pc-offer-tag">Con descuento</span>' : ''}
          <span class="pc-ship">${GR.icon('truck', 14)} Envío gratis</span>
          ${stock <= 0 ? '<span class="pc-badge bad">Agotado</span>' : stock <= 3 ? `<span class="pc-badge low">¡Últimas ${stock}!</span>` : ''}
          <button type="button" class="btn pc-add" data-add="${GR.esc(product.id)}" ${stock <= 0 ? 'disabled' : ''}>
            ${GR.icon('cart', 17)} ${stock > 0 ? '<span>Agregar<span class="pc-add-long"> al carrito</span></span>' : 'Sin stock'}
          </button>
        </div>
      </article>`;
  };

  function variantCard(product, variantes) {
    const final = GR.precioFinal(product);
    const distintos = new Set(variantes.map(GR.precioFinal)).size > 1;
    const href = GR.productHref(product);
    const stock = variantes.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const nombre = GR.nombreBase(product);
    return `
      <article class="pc ${stock <= 0 ? 'is-out' : ''}">
        <div class="pc-tags"><span class="pc-chip">${GR.esc(GR.cat(product.categoria).nombre)}</span></div>
        <a href="${href}" class="pc-img" tabindex="-1" aria-hidden="true">${GR.productMedia(product)}</a>
        <div class="pc-body">
          <span class="pc-brand">${GR.esc(product.marca || GR.cat(product.categoria).nombre)}</span>
          <h3 class="pc-name"><a href="${href}" title="${GR.esc(nombre)}">${GR.esc(nombre)}</a></h3>
          <p class="pc-meta"><span><b>Capacidad:</b> ${variantes.map((p) => GR.esc(GR.capacidadDe(p))).join(' · ')}</span></p>
          <p class="pc-meta"><span><b>Stock:</b> ${stock > 10 ? 'Más de 10' : stock}</span></p>
          <div class="pc-price-row">
            <div><span class="pc-price">${distintos ? '<small class="pc-from">Desde</small> ' : ''}<small>S/</small> ${GR.priceNumber(final)}</span></div>
          </div>
          <span class="pc-ship">${GR.icon('truck', 14)} Envío gratis</span>
          ${stock <= 0 ? '<span class="pc-badge bad">Agotado</span>' : stock <= 3 ? `<span class="pc-badge low">¡Últimas ${stock}!</span>` : ''}
          <a class="btn pc-add" href="${href}">${GR.icon('cart', 17)} <span>Elegir<span class="pc-add-long"> capacidad</span></span></a>
        </div>
      </article>`;
  }

  // ── Carrito ────────────────────────────────────────────────────────────
  /** Artículos del carrito con los datos actuales del producto (se quitan los que ya no existen o no tienen stock). */
  GR.cartItems = () => {
    const products = GR.getProducts();
    return GR.read('carrito', []).map((item) => {
      const p = products.find((x) => x.id === item.id && x.activo !== false);
      if (!p || p.stock <= 0) return null;
      const cantidad = Math.max(1, Math.min(Number(item.cantidad) || 1, p.stock, MAX_QTY));
      return { id: p.id, nombre: p.nombre, marca: p.marca, imagen: p.imagen, sku: p.sku, stock: p.stock,
        categoria: p.categoria, especificaciones: p.especificaciones, cantidad, precio: GR.precioFinal(p), precio_lista: GR.precioLista(p) };
    }).filter(Boolean);
  };
  const saveCart = (items) => {
    GR.write('carrito', items.map((i) => ({ id: i.id, cantidad: i.cantidad })));
    window.dispatchEvent(new CustomEvent('gr:cart'));
  };
  GR.setCartQty = (id, cantidad) => saveCart(GR.cartItems().map((i) => (i.id === id
    ? { ...i, cantidad: Math.max(1, Math.min(Number(cantidad) || 1, i.stock, MAX_QTY)) } : i)));
  GR.removeFromCart = (id) => saveCart(GR.cartItems().filter((i) => i.id !== id));
  GR.clearCart = () => saveCart([]);
  /** subtotal ya trae restado el descuento por kit de 4 colores de tóner (bruto = antes del descuento). */
  GR.cartTotals = (items = GR.cartItems()) => {
    const t = items.reduce((acc, i) => {
      acc.count += i.cantidad;
      acc.bruto += i.precio * i.cantidad;
      acc.ahorro += Math.max(0, i.precio_lista - i.precio) * i.cantidad;
      return acc;
    }, { count: 0, bruto: 0, ahorro: 0 });
    t.kit = GR.tonerKit(items);
    t.descuento = Math.min(t.kit.descuento, t.bruto);
    t.subtotal = Math.round((t.bruto - t.descuento) * 100) / 100;
    return t;
  };
  const COLOR_LABEL = { negro: 'negro', cian: 'cian', magenta: 'magenta', amarillo: 'amarillo' };
  const listJoin = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list[list.length - 1]}` : list[0] || '');
  /** Texto de la promo para un tipo de tóner ('recarga' o 'cartucho'). */
  GR.tonerPromoText = (tipo) => `Llevando los 4 colores de ${GR.TONER_KIT.tipos[tipo]} (negro, cian, magenta y amarillo) te descontamos ${GR.money(GR.TONER_KIT.descuento)}.`;
  /** Aviso de la promoción de tóner para el carrito: uno por cada tipo (recargas / cartuchos) que haya en él. */
  GR.tonerKitNotice = (totals) => totals.kit.grupos.filter((g) => g.any).map((g) => {
    const promo = GR.tonerPromoText(g.tipo);
    if (g.kits > 0) {
      return `<p class="toner-promo is-on">${GR.icon('check', 18)}<span><b>¡Descuento aplicado: −${GR.money(g.kits * GR.TONER_KIT.descuento)}!</b> ${promo}</span></p>`;
    }
    return `<p class="toner-promo">${GR.icon('tag', 18)}<span><b>Ahorra ${GR.money(GR.TONER_KIT.descuento)}:</b> ${promo} Te falta: ${listJoin(g.faltan.map((c) => COLOR_LABEL[c]))}.</span></p>`;
  }).join('');

  GR.cartQty = (id) => (GR.read('carrito', []).find((item) => item.id === id) || {}).cantidad || 0;

  /** Agrega al carrito sin pasar del stock. Devuelve true si se agregó. */
  GR.addToCart = (id, cantidad = 1) => {
    const product = GR.getProducts().find((entry) => entry.id === id);
    if (!product || product.activo === false || product.stock <= 0) {
      GR.toast('Producto sin stock.', 'error');
      return false;
    }
    const cart = GR.read('carrito', []);
    const item = cart.find((entry) => entry.id === id);
    const limit = Math.min(product.stock, MAX_QTY);
    const current = item ? item.cantidad : 0;
    if (current >= limit) {
      GR.toast(`Solo hay ${product.stock} unidad${product.stock === 1 ? '' : 'es'} disponible${product.stock === 1 ? '' : 's'}.`, 'error');
      return false;
    }
    const added = Math.min(cantidad, limit - current);
    if (item) item.cantidad += added;
    else cart.push({ id, cantidad: added });
    GR.write('carrito', cart);
    window.dispatchEvent(new CustomEvent('gr:cart'));
    GR.toast(added < cantidad ? `Solo se agregaron ${added}: es todo el stock disponible.` : 'Agregado al carrito.');
    return true;
  };
})();
