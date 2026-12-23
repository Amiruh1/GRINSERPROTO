'use strict';
// Grinser · panel de empresa: ventas, catálogo, categorías y usuarios.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  let products = [];
  let remoteUsers = [];
  let remoteOrders = [];
  let usersLoaded = false;
  // Filtro de «Usuarios y roles»: '' = todas las cuentas.
  let userRoleFilter = '';
  const USER_ROLE_FILTERS = [
    ['', 'Todos los usuarios', 'users'], ['cliente', 'Clientes', 'user'],
    ['tecnico', 'Técnicos', 'wrench'], ['distribuidor', 'Distribuidores', 'truck'], ['contador', 'Contadores', 'file'],
  ];
  let ordersLoaded = false;
  let editing = null; // id del producto que se edita (null = nuevo)
  let stockEditing = null;
  let categoryEditing = null;
  let imageUploading = false;
  let salesPeriod = 'todo';
  let sheetsWriteKey = '';
  let catalogSyncing = false;
  let eventSyncing = false;
  let catalogRefreshInProgress = false;
  let catalogRefreshFailed = false;
  const ORDER_STATUSES = ['pendiente', 'prueba', 'pagado', 'enviado', 'entregado', 'cancelado'];

  // ── Acceso: sin sesión se pide ingresar como empresa; un cliente vuelve a la tienda ──
  function guard() {
    const u = GR.currentUser();
    if (!u) {
      $('#admin').hidden = true;
      $('#guard').hidden = false;
      $('#guard').innerHTML = `<div class="guard-card"><img src="${GR.assetPath('img/logo-grinser1-azul.webp')}" alt="Grinser" width="220" height="69"><h1>Panel de empresa</h1><p class="muted">Inicia sesión con una cuenta de administrador.</p><button type="button" class="btn btn-primary" data-login>${GR.icon('lock', 17)} Ingresar</button><a class="link-btn" href="${GR.appPath('index.html')}">Volver a la tienda</a></div>`;
      GR.openAuth('login', { modo: 'empresa', onSuccess: guard });
      return false;
    }
    if (!GR.panelRole(u)) {
      GR.toast('No tienes permisos para ver el panel de empresa.', 'error');
      setTimeout(() => { location.href = GR.appPath('index.html'); }, 900);
      $('#guard').innerHTML = '<p class="muted">Redirigiendo a la tienda…</p>';
      return false;
    }
    $('#guard').hidden = true;
    $('#admin').hidden = false;
    const contador = u.rol === 'contador';
    document.body.classList.toggle('rol-contador', contador);
    $('#as-user').innerHTML = `<span class="avatar" aria-hidden="true">${GR.esc(u.nombre.trim()[0].toUpperCase())}</span><span class="um-copy"><b>${GR.esc(u.nombre.split(' ')[0])}</b><small>${contador ? 'Contador' : 'Administrador'}</small></span>`;
    // El contador entra directo a sus comprobantes: no carga productos, ventas ni usuarios.
    if (contador) { showTab('facturacion'); return true; }
    products = GR.getProducts();
    renderProductCategoryOptions();
    renderAll();
    return true;
  }

  function renderAll() { renderStats(); renderProducts(); renderUsers(); renderSales(); renderCategories(); renderEvents(); }

  function updateCatalogSourceNote() {
    if (GR.sheetsConnected) {
      ['#p-reset', '#c-export'].forEach((selector) => { $(selector).disabled = true; });
      $('#p-new').disabled = false;
      $('#c-new').disabled = false;
      $('#p-source-note').textContent = 'Catálogo conectado a Sheets. Los cambios se guardan en la hoja al confirmarlos; la primera vez se solicitará la clave de administración.';
      $('#c-source-note').textContent = 'Categorías sincronizadas con Sheets. Los cambios se guardan al confirmarlos; la primera vez se solicitará la clave de administración.';
    } else if (GR.sheetsConfigured) {
      ['#p-new', '#p-reset', '#c-new', '#c-export'].forEach((selector) => { $(selector).disabled = true; });
      $('#p-source-note').textContent = 'Google Sheets está configurado, pero no se pudo conectar. No se permiten cambios hasta recuperar la conexión.';
      $('#c-source-note').textContent = 'Google Sheets está configurado, pero no se pudo conectar. No se permiten cambios hasta recuperar la conexión.';
    }
    updateEventsSourceNote();
  }

  function updateEventsSourceNote() {
    const note = $('#event-source-note');
    const connected = GR.sheetsConfigured && GR.sheetsConnected;
    const hasEnabledEvent = GR.EVENTS.some((event) => event.enabled);
    if (!GR.sheetsConfigured) {
      note.textContent = 'Configura Google Sheets para guardar estos controles y compartirlos con todos los visitantes.';
    } else if (!connected) {
      note.textContent = 'Google Sheets no está conectado. Los eventos no se pueden modificar hasta recuperar la conexión.';
    } else if (GR.EVENT_MODE === 'manual') {
      const selected = GR.EVENT_DEFINITIONS.find((event) => event.id === GR.MANUAL_EVENT_ID);
      note.textContent = `${selected ? selected.name : 'El evento elegido'} se muestra ahora a todos los visitantes. Cambia a automático para volver al calendario.`;
    } else {
      note.textContent = 'Conectado a Google Sheets. Automático usa el calendario de Perú. Puedes elegir aquí la temporada que se usará al activar el modo manual.';
    }
    note.classList.toggle('event-source-warning', !connected);
    $('#event-mode').disabled = !connected || eventSyncing;
    $('#event-mode').querySelector('option[value="manual"]').disabled = !hasEnabledEvent;
    $('#event-manual').disabled = !connected || eventSyncing || !hasEnabledEvent;
    $('#event-list').querySelectorAll('[data-event-toggle]').forEach((input) => {
      input.disabled = !connected || eventSyncing;
    });
  }

  async function refreshCatalogFromSheets() {
    if (!GR.sheetsConfigured || catalogRefreshInProgress ||
        catalogSyncing || eventSyncing || document.visibilityState !== 'visible' ||
        ['#p-dialog', '#c-dialog', '#stock-dialog', '#l-dialog', '#imp-dialog'].some((selector) => $(selector).open)) return;
    catalogRefreshInProgress = true;
    try {
      const changed = await GR.refreshCatalog();
      catalogRefreshFailed = false;
      updateCatalogSourceNote();
      if (changed) {
        products = GR.getProducts();
        renderProductCategoryOptions();
        renderAll();
      }
    } catch (error) {
      if (!catalogRefreshFailed) GR.toast(`No se pudo actualizar el catálogo: ${error.message}`, 'error');
      catalogRefreshFailed = true;
    } finally {
      catalogRefreshInProgress = false;
    }
  }

  function renderProductCategoryOptions() {
    const categories = [...GR.CATEGORIAS];
    const knownIds = new Set(categories.map((category) => category.id));
    [...new Set(products.map((product) => product.categoria))].forEach((id) => {
      if (id && !knownIds.has(id)) categories.push(GR.cat(id));
    });
    $('#p-cat').innerHTML = '<option value="" disabled selected>Selecciona una categoría</option>'
      + categories.map((category) => `<option value="${GR.esc(category.id)}">${GR.esc(category.nombre)}</option>`).join('');
  }

  async function syncCatalog(nextProducts, nextCategories) {
    if (GR.sheetsConfigured && !GR.sheetsConnected) throw new Error('No hay conexión con Google Sheets. Recarga el panel cuando la conexión esté disponible.');
    if (!GR.sheetsConfigured) return;
    if (catalogSyncing) throw new Error('Espera a que termine la sincronización actual.');
    catalogSyncing = true;
    try {
      if (!sheetsWriteKey) {
        const key = window.prompt('Ingresa la clave privada de Google Sheets para guardar los cambios:');
        if (key == null || !key.trim()) throw new Error('Se canceló la sincronización.');
        sheetsWriteKey = key.trim();
      }
      await GR.saveCatalogToSheets(sheetsWriteKey, { products: nextProducts, categories: nextCategories });
    } catch (error) {
      sheetsWriteKey = '';
      throw error;
    } finally {
      catalogSyncing = false;
    }
  }

  function ensureSheetsWriteKey(purpose) {
    if (sheetsWriteKey) return sheetsWriteKey;
    const key = window.prompt(`Ingresa la clave privada de Google Sheets para ${purpose}:`);
    if (key == null || !key.trim()) throw new Error('Se canceló la operación.');
    sheetsWriteKey = key.trim();
    return sheetsWriteKey;
  }

  // Compartido con js/facturacion.js (misma clave de administración y mismos pedidos).
  GR.adminKey = ensureSheetsWriteKey;
  GR.forgetAdminKey = () => { sheetsWriteKey = ''; };
  /** true si ya se ingresó la clave en esta sesión (para cargar historiales sin volver a pedirla). */
  GR.tieneClaveAdmin = () => Boolean(sheetsWriteKey);
  GR.adminOrders = () => (GR.sheetsConfigured ? remoteOrders : GR.read('pedidos', []));

  // Compartido con js/import-excel.js: leer el catálogo del panel y guardarlo (en Sheets si está conectado).
  GR.adminCatalog = {
    products: () => products.map((product) => ({ ...product })),
    canEdit: () => !(GR.sheetsConfigured && !GR.sheetsConnected),
    save: async (nextProducts, stockMovements = []) => {
      await syncCatalog(nextProducts, GR.CATEGORIAS);
      products = nextProducts;
      GR.saveProducts(products);
      if (stockMovements.length) {
        const stored = GR.read('movimientos_stock', []);
        GR.write('movimientos_stock', [...(Array.isArray(stored) ? stored : []), ...stockMovements]);
      }
      renderStats(); renderProducts();
    },
  };

  function renderStats() {
    // Con Google Sheets solo se cuentan las cuentas de la hoja (no las que quedaron en la memoria de este
    // navegador); hasta cargarlas desde «Usuarios» se muestra «—».
    const known = !GR.sheetsConfigured || usersLoaded;
    const users = GR.sheetsConfigured ? remoteUsers : GR.getUsers();
    const count = (rol) => (known ? users.filter((u) => u.rol === rol).length : '—');
    // Clientes, técnicos y distribuidores se ven por rol en «Usuarios y roles».
    const items = [
      ['box', 'Productos', products.length, ''],
      ['x', 'Agotados', products.filter((p) => p.stock <= 0).length, ''],
      ['briefcase', 'Administradores', count('admin'), 'stat-admin'],
    ];
    $('#stats').innerHTML = items.map(([ic, l, v, cls]) => `<div class="stat ${cls}">${GR.icon(ic, 20)}<span><b>${v}</b><small>${l}</small></span></div>`).join('');
  }

  // ── Productos ──────────────────────────────────────────────────────────
  // Los precios por rol solo llegan al panel si la sesión de administrador sigue vigente en Sheets.
  GR.rolePricesEditable = () => !GR.sheetsConfigured || GR.catalogPriceRole === 'admin';
  const roleCell = (p) => {
    const value = GR.precioEspecial(p);
    return value != null ? `<br><small class="muted role-prices">Téc./Dist. ${GR.money(value)}</small>` : '';
  };

  // La tabla se muestra por páginas: dibujar todo el catálogo con sus fotos hacía lento el panel.
  // En el celular cada producto es una tarjeta alta: 20 por página para no hacer tan largo el scroll.
  const productsPerPage = () => (window.matchMedia('(max-width: 720px)').matches ? 20 : 50);
  let productPage = 1;

  function renderProducts() {
    const q = $('#p-q').value.trim();
    const model = $('#p-compat').value.trim();
    const compat = model ? GR.tonersCompatibles(products, model) : null;
    // Búsqueda flexible: «imc2000» muestra la copiadora, sus tóners y luego los repuestos, en ese orden.
    const found = q ? GR.buscarProductos(q, { limit: Infinity, soloActivos: false, productos: products }) : products;
    const list = found.filter((p) => !compat || compat.modelos.has(p.id));
    const compatCell = (p) => {
      const names = compat ? compat.modelos.get(p.id) : [];
      return names.length ? `<small class="compat-models">Compatible con ${GR.esc(names.join(', '))}</small>` : '';
    };
    const note = $('#p-compat-note');
    note.hidden = !compat;
    note.classList.toggle('is-warn', Boolean(compat) && (!list.length || !compat.exacto));
    if (compat) {
      note.textContent = !compat.modelos.size ? `Ningún tóner tiene registrado el modelo «${model}». Si tienes uno compatible, edítalo y agrégalo en «Modelos compatibles».`
        : !list.length ? `Hay tóneres compatibles con «${model}», pero ninguno coincide con «${$('#p-q').value.trim()}» en Buscar producto.`
          : !compat.exacto ? `No hay coincidencia exacta con «${model}». Se muestran modelos parecidos: revisa el modelo antes de vender.`
            : `${list.length} ${list.length === 1 ? 'tóner compatible' : 'tóneres compatibles'} con «${model}».`;
    }
    const PRODUCTS_PER_PAGE = productsPerPage();
    const pages = Math.max(1, Math.ceil(list.length / PRODUCTS_PER_PAGE));
    productPage = Math.min(Math.max(1, productPage), pages);
    const start = (productPage - 1) * PRODUCTS_PER_PAGE;
    const visible = list.slice(start, start + PRODUCTS_PER_PAGE);
    renderProductPager(list.length, pages, start, visible.length);
    $('#p-table').innerHTML = `
      <thead><tr><th>Producto</th><th>Categoría</th><th class="num">Precio</th><th class="num">Stock</th><th>Estado</th><th class="actions"><span class="sr-only">Acciones</span></th></tr></thead>
      <tbody>${visible.length ? visible.map((p) => `
        <tr>
          <td><div class="t-prod"><span class="t-thumb">${p.imagen ? `<img src="${GR.esc(GR.assetPath(p.imagen, { width: 120 }))}" alt="" width="44" height="44" loading="lazy" decoding="async">` : GR.icon(GR.cat(p.categoria).icon, 20)}</span><span><b>${GR.esc(p.nombre)}</b><small>${GR.esc(p.sku || 'sin SKU')} · ${GR.esc(p.marca || 'sin marca')}</small>${compatCell(p)}</span></div></td>
          <td>${GR.esc(GR.cat(p.categoria).nombre)}</td>
          <td class="num">${GR.money(GR.precioFinal(p))}${GR.enOferta(p) ? `<br><s class="muted">${GR.money(p.precio)}</s>` : ''}${roleCell(p)}</td>
          <td class="num"><span class="stock ${p.stock <= 0 ? 'out' : p.stock <= 5 ? 'low' : ''}">${p.stock}</span></td>
          <td><span class="pill ${p.activo !== false ? 'ok' : ''}">${p.activo !== false ? 'Visible' : 'Oculto'}</span></td>
          <td class="actions">${GR.sheetsConfigured && !GR.sheetsConnected ? '<span class="pill">Sheets sin conexión</span>' : `
            <button type="button" class="icon-btn" data-stock="${p.id}" aria-label="Registrar movimiento de stock de ${GR.esc(p.nombre)}">${GR.icon('refresh', 16)}</button>
            <button type="button" class="icon-btn" data-edit="${p.id}" aria-label="Editar ${GR.esc(p.nombre)}">${GR.icon('edit', 16)}</button>
            <button type="button" class="icon-btn danger" data-del="${p.id}" aria-label="Eliminar ${GR.esc(p.nombre)}">${GR.icon('trash', 16)}</button>
          `}</td>
        </tr>`).join('') : '<tr><td colspan="6" class="muted center">Sin productos.</td></tr>'}</tbody>`;
  }

  function renderProductPager(total, pages, start, shown) {
    const pager = $('#p-pager');
    pager.hidden = pages < 2;
    if (pager.hidden) { pager.innerHTML = ''; return; }
    pager.innerHTML = `
      <button type="button" class="btn" data-product-page="-1"${productPage === 1 ? ' disabled' : ''}>Anterior</button>
      <span role="status">${start + 1}–${start + shown} de ${total} productos</span>
      <label>Página <select id="p-page">${Array.from({ length: pages }, (_, i) => `<option${i + 1 === productPage ? ' selected' : ''}>${i + 1}</option>`).join('')}</select> de ${pages}</label>
      <button type="button" class="btn" data-product-page="1"${productPage === pages ? ' disabled' : ''}>Siguiente</button>`;
  }

  function goToProductPage(page) {
    productPage = page;
    renderProducts();
    $('#p-table').closest('.table-wrap').scrollIntoView({ block: 'start' });
  }

  // Al escribir se espera un instante para no redibujar la tabla con cada letra.
  let productSearchTimer = 0;
  function searchProducts() {
    window.clearTimeout(productSearchTimer);
    productSearchTimer = window.setTimeout(() => { productPage = 1; renderProducts(); }, 150);
  }

  const dateKey = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  const orderStatusLabel = (status) => status.charAt(0).toUpperCase() + status.slice(1);
  const shouldShowShippingLabels = (order) => {
    const province = String(order.direccion?.provincia || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    return Boolean(province) && province !== 'lima';
  };

  function filteredOrders() {
    const storedOrders = GR.sheetsConfigured ? (ordersLoaded ? remoteOrders : []) : GR.read('pedidos', []);
    const clientQuery = $('#s-client').value.trim().toLowerCase();
    const productQuery = $('#s-product').value.trim().toLowerCase();
    const status = $('#s-status').value;
    const today = dateKey(new Date());
    const now = new Date();
    let defaultFrom = '';
    if (salesPeriod === 'hoy') defaultFrom = today;
    if (salesPeriod === '7dias') { const week = new Date(now); week.setDate(week.getDate() - 6); defaultFrom = dateKey(week); }
    if (salesPeriod === 'mes') defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const from = $('#s-from').value || defaultFrom;
    const to = $('#s-to').value || (salesPeriod === 'todo' ? '' : today);
    return (Array.isArray(storedOrders) ? storedOrders : []).filter((order) => {
      const customer = `${order.nombre || ''} ${order.email || ''} ${order.id || ''}`.toLowerCase();
      const items = Array.isArray(order.items) ? order.items : [];
      const productsText = items.map((item) => `${item.nombre || ''} ${item.id || ''}`).join(' ').toLowerCase();
      const day = dateKey(order.fecha);
      return (!clientQuery || customer.includes(clientQuery)) &&
        (!productQuery || productsText.includes(productQuery)) &&
        (!status || (order.estado || 'pendiente') === status) &&
        (!from || day >= from) && (!to || day <= to);
    }).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }

  function renderSales() {
    if (!$('#s-table')) return;
    const orders = filteredOrders();
    const revenueOrders = orders.filter((order) => !['cancelado', 'prueba'].includes(order.estado || 'pendiente'));
    const revenue = revenueOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const stats = [
      ['box', 'Pedidos visibles', orders.length],
      ['card', 'Facturación visible', GR.money(revenue)],
      ['target', 'Ticket promedio', GR.money(revenueOrders.length ? revenue / revenueOrders.length : 0)],
      ['refresh', 'Pendientes', orders.filter((order) => (order.estado || 'pendiente') === 'pendiente').length],
      ['check', 'Entregados', orders.filter((order) => order.estado === 'entregado').length],
    ];
    $('#sales-stats').innerHTML = stats.map(([icon, label, value], i) => `
      <div class="stat sales-stat sales-stat-${i}">${GR.icon(icon, 20)}<span><small>${label}</small><b>${value}</b></span></div>`).join('');
    $('#s-table').innerHTML = `
      <thead><tr><th>Pedido</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th class="num">Total</th><th class="actions">Detalle</th></tr></thead>
      <tbody>${orders.length ? orders.map((order) => {
        const status = ORDER_STATUSES.includes(order.estado) ? order.estado : 'pendiente';
        const customer = order.nombre || GR.getUsers().find((user) => user.id === order.usuario)?.nombre || 'Cliente';
        const items = Array.isArray(order.items) ? order.items : [];
        return `
          <tr>
            <td><button type="button" class="order-code" data-order-toggle="${GR.esc(order.id)}" aria-expanded="false">${GR.esc(order.id)}</button></td>
            <td><div class="order-customer"><b>${GR.esc(customer)}</b><small>${GR.esc(order.email || '—')}</small></div></td>
            <td>${new Date(order.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}</td>
            <td><select class="order-status status-${status}" data-order-status="${GR.esc(order.id)}" aria-label="Estado del pedido ${GR.esc(order.id)}">
              ${ORDER_STATUSES.map((value) => `<option value="${value}" ${status === value ? 'selected' : ''}>${orderStatusLabel(value)}</option>`).join('')}
            </select></td>
            <td class="num"><b>${GR.money(order.total)}</b></td>
            <td class="actions"><button type="button" class="icon-btn order-expand" data-order-toggle="${GR.esc(order.id)}" aria-label="Ver detalle de ${GR.esc(order.id)}" aria-expanded="false">${GR.icon('chevron-down', 16)}</button></td>
          </tr>
          <tr class="order-detail-row" id="order-detail-${GR.esc(order.id)}" hidden><td colspan="6">
            <div class="order-detail"><b>Productos del pedido</b>
              ${items.length ? `<ul>${items.map((item) => `<li><span>${GR.esc(item.nombre)} <small>× ${Number(item.cantidad) || 0}</small></span><b>${GR.money(Number(item.precio || 0) * Number(item.cantidad || 0))}</b></li>`).join('')}</ul>` : '<p class="muted">No hay detalle de productos disponible.</p>'}
              ${order.direccion ? `<div class="order-address"><b>Datos de envío</b><span>${GR.esc(order.direccion.destinatario || customer)}</span><small>DNI: ${GR.esc(order.cliente?.dni || '—')} · Tel: ${GR.esc(order.cliente?.telefono || order.direccion.telefono_contacto || '—')}</small><small>${GR.esc([order.direccion.direccion_linea1, order.direccion.distrito, order.direccion.provincia, order.direccion.departamento, order.direccion.referencia].filter(Boolean).join(', ') || 'Sin dirección')}</small></div>` : ''}
              ${shouldShowShippingLabels(order) ? `<div class="label-actions">
                <button type="button" class="btn btn-sm" data-print-label="${GR.esc(order.id)}">Imprimir rótulo con Grinser</button>
                <button type="button" class="btn btn-sm" data-print-label="${GR.esc(order.id)}" data-label-branded="false">Sin Grinser</button>
                <button type="button" class="btn btn-sm" data-print-label="${GR.esc(order.id)}" data-label-fragile="true">FRÁGIL con Grinser</button>
                <button type="button" class="btn btn-sm" data-print-label="${GR.esc(order.id)}" data-label-branded="false" data-label-fragile="true">FRÁGIL sin Grinser</button>
              </div>` : ''}
              <div class="label-actions">
                <button type="button" class="btn btn-sm" data-bill-order="${GR.esc(order.id)}">${GR.icon('file', 15)} Emitir comprobante</button>
                <button type="button" class="btn btn-sm" data-guide-order="${GR.esc(order.id)}">${GR.icon('truck', 15)} Guía de remisión</button>
              </div>
            </div>
          </td></tr>`;
      }).join('') : '<tr><td colspan="6" class="muted center">No hay pedidos para estos filtros.</td></tr>'}</tbody>`;
    document.querySelectorAll('[data-period]').forEach((button) => {
      button.classList.toggle('on', button.dataset.period === salesPeriod);
    });
  }

  // Ventana «Editar producto» (mismo diseño que el panel de Novatech).
  function openProduct(id) {
    editing = id || null;
    const p = products.find((x) => x.id === id) || { nombre: '', categoria: '', marca: '', precio: '', precio_oferta: '', stock: 0, descripcion: '', imagen: '', activo: true };
    const f = $('#p-form');
    $('#p-dlg-title').textContent = id ? 'Editar producto' : 'Nuevo producto';
    $('#p-dlg-sub').textContent = id ? p.nombre : 'Completa los datos; podrás editarlos cuando quieras.';
    $('#p-save span').textContent = id ? 'Guardar cambios' : 'Crear producto';
    $('#p-err').hidden = true;
    $('#p-err').textContent = '';
    for (const k of ['nombre', 'sku', 'marca', 'precio', 'stock', 'descripcion', 'imagen', 'garantia']) f.elements[k].value = p[k] ?? '';
    galleryDraft = GR.imagesOf(p);
    specsDraft = GR.specsOf(p)
      .filter((spec) => spec.nombre.toLocaleLowerCase('es') !== 'marca')
      .map((spec) => ({ ...spec }));
    if (p.categoria === 'toner' && !specsDraft.some((spec) => spec.nombre.toLocaleLowerCase('es') === 'tipo de copiadora')) {
      specsDraft.push({ grupo: 'Impresión', nombre: 'Tipo de copiadora', valor: '', categoryDefault: true });
    }
    selectedSpecCategory = p.categoria || '';
    $('#pf-gal-url').value = '';
    $('#pf-image-file').value = '';
    $('#pf-gal-files').value = '';
    renderGalleryDraft();
    renderSpecsDraft();
    f.elements.precio_oferta.value = p.precio_oferta ?? '';
    const roleEditable = GR.rolePricesEditable();
    const special = f.elements.precio_especial;
    special.value = roleEditable ? (GR.precioEspecial(p) ?? '') : '';
    special.disabled = !roleEditable;
    special.placeholder = roleEditable ? '' : 'No disponible';
    $('#pf-role-note').textContent = roleEditable
      ? 'Si dejas vacío el precio de técnico y distribuidor, esas cuentas pagan el precio final de la tienda. Si la oferta es menor, se cobra la oferta.'
      : 'Para ver y editar el precio de técnico y distribuidor, cierra sesión y vuelve a ingresar al panel (la sesión de administrador dura 1 día) y verifica que esté publicada la última versión de Code.gs. Al guardar, se conservan los precios que ya tiene la hoja.';
    $('#pf-role-note').classList.toggle('is-warn', !roleEditable);
    f.elements.categoria.value = p.categoria;
    f.elements.activo.checked = p.activo !== false;
    // Al editar, el stock no se cambia aquí: se usa «Movimiento de stock» para dejar registro.
    $('#pf-stock-wrap').hidden = Boolean(id);
    $('#pf-stock-now-wrap').hidden = !id;
    $('#pf-stock-note').hidden = !id;
    $('#pf-stock-now').value = `${p.stock} unid.`;
    $('#p-marcas').innerHTML = [...new Set(products.map((x) => x.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))
      .map((m) => `<option value="${GR.esc(m)}"></option>`).join('');
    setProductSaving(false);
    updateProductPreview();
    $('#p-dialog').showModal();
    $('#p-dialog .pm-body').scrollTop = 0;
    f.elements.nombre.focus();
  }

  // ── Fotos adicionales y especificaciones (borradores mientras la ventana está abierta) ──
  let galleryDraft = [];
  let specsDraft = [];
  let selectedSpecCategory = '';
  // Garantía que se escribe sola en las fotocopiadoras (también la usa js/cargar-equipos.js).
  GR.GARANTIA_FOTOCOPIADORA = '12 meses de garantía o 10,000 copias';
  GR.GARANTIA_PLOTTER = '12 meses de garantía o 5,000 m²';

  // ── Serie, contador, especificaciones y garantía en facturas, boletas y boletas simples (js/facturacion.js, js/boleta-simple.js) ──
  // Son opcionales y se agregan al final de la descripción del producto, que es lo que se imprime y va a SUNAT.
  const LINE_EXTRAS = [['serie', 'Serie', 40], ['contador', 'Contador', 20], ['especificaciones', 'Especificaciones', 600], ['garantia', 'Garantía', 80]];
  const isCopier = (id) => ['fotocopiadoras', 'plotter'].includes((GR.getProducts().find((p) => p.id === id) || {}).categoria);
  /** Se muestran en las fotocopiadoras, en las líneas libres y en las que ya tienen alguno escrito. */
  GR.lineaConExtras = (line) => !line.productId || isCopier(line.productId) || LINE_EXTRAS.some(([k]) => String(line[k] || '').trim());
  GR.camposExtraLinea = (line, i) => `<div class="bill-extra">${LINE_EXTRAS.map(([k, label, max]) => (k === 'especificaciones'
    ? `<textarea class="bill-cell" data-line-k="${k}" rows="2" maxlength="${max}" placeholder="${label} (opcional): velocidad, formato, funciones…" aria-label="${label} de la línea ${i + 1} (opcional)">${GR.esc(line[k] || '')}</textarea>`
    : `<input class="bill-cell" data-line-k="${k}" value="${GR.esc(line[k] || '')}" maxlength="${max}" placeholder="${label} (opcional)" aria-label="${label} de la línea ${i + 1} (opcional)">`)).join('')}</div>`;
  /** «RICOH IM C3000 - Serie: X - Contador: 12500 - Garantía: …» (sep = ' - ' o salto de línea). */
  GR.descripcionConExtras = (line, sep, max) => {
    const text = (k) => String(line[k] || '').trim();
    const base = text('descripcion');
    const armar = (specs, compacto) => [base,
      text('serie') && (compacto ? 'S/N ' : 'Serie: ') + text('serie'),
      text('contador') && (compacto ? 'Cont. ' : 'Contador: ') + text('contador'),
      specs,
      text('garantia') && (compacto ? 'Gar. ' : 'Garantía: ') + text('garantia')].filter(Boolean).join(sep);
    const specs = text('especificaciones');
    const completo = armar(specs, false);
    if (!max || completo.length <= max) return completo;
    // Pasa del límite (SUNAT: 250 por descripción): primero se acortan los rótulos y, si aún no cabe,
    // se dejan solo las primeras especificaciones que quepan (las más importantes van primero).
    const compacto = armar(specs, true);
    if (compacto.length <= max) return compacto;
    const partes = specs.split(/\s*(?:·|;|\n)\s*/).filter(Boolean);
    for (let n = partes.length - 1; n >= 1; n -= 1) {
      const candidato = armar(partes.slice(0, n).join(' · '), true);
      if (candidato.length <= max) return candidato;
    }
    return armar('', true);
  };
  // Especificaciones sugeridas: lo último que se escribió para ese modelo o, si no hay, las más importantes del catálogo.
  const claveModelo = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const ESPEC_CLAVE = [[/^color\/?b&n$|^tipo de copiadora$/i, ''], [/velocidad/i, ''], [/^formato/i, 'Formato '], [/conectividad/i, '']];
  /** Las más importantes primero y sin rótulos largos: «Blanco y negro · 43 ppm · Formato A4 · LAN y USB». */
  GR.especificacionesDe = (product) => {
    const specs = GR.specsOf(product).filter((spec) => spec.valor);
    return ESPEC_CLAVE.map(([re, prefijo]) => { const spec = specs.find((item) => re.test(item.nombre)); return spec ? prefijo + spec.valor : ''; })
      .filter(Boolean).join(' · ').slice(0, 200);
  };
  GR.especificacionesSugeridas = (line) => {
    const saved = GR.read('espec_modelo', {})[claveModelo(line.descripcion)];
    if (saved) return saved;
    const key = claveModelo(line.descripcion);
    const product = GR.getProducts().find((p) => p.id === line.productId) || (key && GR.getProducts().find((p) => claveModelo(p.nombre) === key));
    return product && ['fotocopiadoras', 'plotter'].includes(product.categoria) ? GR.especificacionesDe(product) : '';
  };
  /** Guarda las especificaciones escritas en cada línea para ofrecerlas la próxima vez que se venda el mismo modelo. */
  GR.recordarEspecificaciones = (lines) => {
    const map = GR.read('espec_modelo', {});
    lines.forEach((line) => {
      const key = claveModelo(line.descripcion);
      const text = String(line.especificaciones || '').trim();
      if (!key || !text) return;
      delete map[key];
      map[key] = text;
    });
    GR.write('espec_modelo', Object.fromEntries(Object.entries(map).slice(-300)));
  };
  /** Al escribir un modelo que ya se vendió o está en el catálogo, rellena las especificaciones si están vacías. */
  GR.autocompletarEspecificaciones = (event, line, row) => {
    if (!line || event.target.dataset.lineK !== 'descripcion' || String(line.especificaciones || '').trim()) return;
    const text = GR.especificacionesSugeridas(line);
    const box = row.querySelector('[data-line-k="especificaciones"]');
    if (!text || !box) return;
    line.especificaciones = text;
    box.value = text;
  };
  /** Garantía del producto para una línea nueva. */
  GR.garantiaDe = (product) => {
    const own = String((product && product.garantia) || '').trim();
    // Plotter: si el catálogo no tiene una garantía propia (vacía o la genérica «Garantía incluida»), va la de plotters.
    return product && product.categoria === 'plotter' && (!own || /^garant[ií]a incluida$/i.test(own)) ? GR.GARANTIA_PLOTTER : own;
  };

  // La búsqueda flexible (GR.buscarProductos) está en js/busqueda-productos.js: la usan el panel y la tienda.

  /**
   * Buscador de productos con casillas: se marcan varios (aunque se cambie lo buscado) y se agregan juntos.
   * Enter agrega los marcados o, si no hay ninguno, el primero de la lista.
   * opts: input, list (ul), search(query) → productos, price(product) → texto, add(productos), empty (texto sin resultados).
   */
  GR.selectorProductos = ({ input, list, search, price, add, empty }) => {
    let picked = [];
    const box = input.closest('.bill-product-search') || list.parentElement;
    function render() {
      const query = input.value;
      const results = query.trim() ? search(query) : [];
      list.hidden = !query.trim() && !picked.length;
      const count = picked.length;
      list.innerHTML = (results.length
        ? results.map((p) => {
          const on = picked.includes(p.id);
          return `<li><label class="bill-prod-opt${on ? ' on' : ''}">
            <input type="checkbox" data-pick="${GR.esc(p.id)}"${on ? ' checked' : ''} aria-label="Seleccionar ${GR.esc(p.nombre)}">
            <span><b>${GR.esc(p.nombre)}</b><small>${GR.esc(p.sku || p.id)} · ${GR.esc(p.marca || 'sin marca')} · Stock: ${Number(p.stock) || 0}</small></span>
            <em>${price(p)}</em></label></li>`;
        }).join('')
        : query.trim() ? `<li class="muted bill-prod-empty">${GR.esc(empty)}</li>` : '')
        + `<li class="bill-prod-foot">
            <span>${count ? `${count} seleccionado${count === 1 ? '' : 's'}` : 'Marca los productos y agrégalos juntos'}</span>
            ${count ? '<button type="button" class="btn btn-sm" data-pick-clear>Quitar selección</button>' : ''}
            <button type="button" class="btn btn-sm btn-primary" data-pick-add${count ? '' : ' disabled'}>Agregar${count ? ` ${count}` : ''}</button>
          </li>`;
    }
    function addIds(ids) {
      const catalog = GR.getProducts();
      const products = ids.map((id) => catalog.find((p) => p.id === id)).filter(Boolean);
      picked = [];
      input.value = '';
      list.hidden = true;
      if (products.length) add(products);
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', () => { if (picked.length || input.value.trim()) render(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (picked.length) addIds(picked);
        else {
          const [first] = search(input.value);
          if (first) addIds([first.id]);
        }
      }
      if (e.key === 'Escape') { input.value = ''; list.hidden = true; }
    });
    list.addEventListener('change', (e) => {
      const id = e.target.dataset.pick;
      if (!id) return;
      picked = e.target.checked ? [...new Set([...picked, id])] : picked.filter((item) => item !== id);
      render();
    });
    list.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-pick-add') && picked.length) addIds(picked);
      if (button.hasAttribute('data-pick-clear')) { picked = []; render(); input.focus(); }
    });
    // composedPath: el botón pulsado puede haberse redibujado ya y no estar dentro de la lista.
    document.addEventListener('click', (e) => { if (!e.composedPath().includes(box)) list.hidden = true; });
    return {
      /** Vuelve a dibujar la lista si está abierta (p. ej. al cambiar la moneda o la lista de precios). */
      refresh() { if (!list.hidden) render(); },
      reset() { picked = []; input.value = ''; list.hidden = true; },
    };
  };

  // ── Clientes con historial (facturación, boleta simple y cotización) ──
  // Cada formulario registra los clientes de su historial; al escribir el nombre se sugieren los de todos:
  // un cliente al que solo se le cotizó también aparece al hacerle la factura o la boleta.
  const clientSources = new Map(); // fuente → [{ tipo, numero, nombre, direccion, email, telefono, atencion, fecha }]
  const plainClient = (text) => String(text == null ? '' : text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const CLIENT_FIELDS = ['direccion', 'email', 'telefono', 'atencion'];
  // Cargadores de historial de cada formulario: al usar el autocompletado se cargan también los de los otros.
  const clientLoaders = new Map();
  /** fuente → { cargar(silencioso), cargando() } */
  GR.registrarCargaClientes = (fuente, cargar, cargando) => clientLoaders.set(fuente, { cargar, cargando });
  const docTypeOf = (c, numero) => c.tipo || (numero.length === 11 ? 'RUC' : numero.length === 8 ? 'DNI' : numero ? 'CE' : '');

  /** items: comprobantes, boletas o cotizaciones con { cliente, fecha }. */
  GR.registrarClientes = (fuente, items) => {
    clientSources.set(fuente, (Array.isArray(items) ? items : [])
      .filter((item) => item && item.cliente && String(item.cliente.nombre || '').trim())
      .map((item) => ({ ...item.cliente, fecha: String(item.fecha || item.creado || '') })));
  };

  /** Un cliente por documento (o por nombre, si se le cotizó sin documento), con sus datos más recientes. */
  GR.clientesConHistorial = () => {
    const map = new Map();
    clientSources.forEach((list) => list.forEach((c) => {
      const numero = String(c.numero || '').trim();
      const tipo = docTypeOf(c, numero);
      if (tipo === 'VARIOS') return;
      const nombre = String(c.nombre).trim();
      const key = numero ? `${tipo}:${numero}` : `nombre:${plainClient(nombre)}`;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, { key, tipo, numero, nombre, fecha: c.fecha, count: 1, ...Object.fromEntries(CLIENT_FIELDS.map((k) => [k, String(c[k] || '').trim()])) });
        return;
      }
      prev.count += 1;
      const newer = c.fecha >= prev.fecha;
      if (newer) { prev.fecha = c.fecha; prev.nombre = nombre; }
      // Cada dato se toma del registro más reciente que lo tenga.
      CLIENT_FIELDS.forEach((k) => { const v = String(c[k] || '').trim(); if (v && (newer || !prev[k])) prev[k] = v; });
    }));
    return [...map.values()];
  };

  /** Cliente con historial que tiene ese número de documento (y tipo, si se indica). */
  GR.clientePorNumero = (numero, tipo) => {
    const n = String(numero || '').trim();
    return n ? GR.clientesConHistorial().find((c) => c.numero === n && (!tipo || c.tipo === tipo)) || null : null;
  };

  /**
   * Sugerencias de clientes debajo del campo «Nombre o razón social».
   * opts: input, list (ul dentro de un .bill-autocomplete), tipos() → tipos de documento admitidos (null = todos),
   * onPick(cliente), fuente: el formulario (los errores al cargar su historial sí se avisan).
   */
  GR.autocompletarCliente = ({ input, list, tipos = () => null, onPick, fuente }) => {
    // El campo nunca pide la clave: ya la pide la pestaña al abrirse. Con la clave ingresada se cargan, en silencio,
    // los historiales que falten (el del propio formulario y los de los otros); sin clave, se espera a que la ingresen.
    const cargar = () => {
      if (!GR.tieneClaveAdmin()) return;
      clientLoaders.forEach((loader, name) => loader.cargar(name !== fuente));
    };
    const cargando = () => [...clientLoaders.values()].some((loader) => loader.cargando());
    const box = input.closest('.bill-autocomplete') || list.parentElement;
    let shown = [];
    function search(query) {
      const q = plainClient(query);
      if (q.length < 2) return [];
      const words = q.split(/\s+/);
      const allowed = tipos();
      return GR.clientesConHistorial()
        .filter((c) => !allowed || !c.numero || allowed.includes(c.tipo))
        .map((client) => ({ client, text: plainClient(`${client.nombre} ${client.numero}`) }))
        .filter(({ text }) => words.every((word) => text.includes(word)))
        .sort((a, b) => Number(b.text.startsWith(q)) - Number(a.text.startsWith(q)) || b.client.count - a.client.count || b.client.fecha.localeCompare(a.client.fecha))
        .slice(0, 8)
        .map(({ client }) => client);
    }
    function render() {
      shown = search(input.value);
      if (!shown.length) {
        // Mientras carga el historial se avisa; si no hay coincidencias no se muestra nada (es un cliente nuevo).
        list.hidden = !(plainClient(input.value).length >= 2 && cargando());
        list.innerHTML = list.hidden ? '' : '<li class="muted bill-prod-empty">Cargando clientes con historial…</li>';
        return;
      }
      list.hidden = false;
      list.innerHTML = shown.map((c, i) => `<li><button type="button" role="option" data-client-index="${i}">
          <span><b>${GR.esc(c.nombre)}</b><small>${c.numero ? `${GR.esc(c.tipo)} ${GR.esc(c.numero)}` : 'Sin documento'}${c.direccion ? ` · ${GR.esc(c.direccion)}` : ''}</small></span>
          <em class="bill-client-count">${c.count} registro${c.count === 1 ? '' : 's'}</em></button></li>`).join('');
    }
    function pick(i) {
      const client = shown[i];
      list.hidden = true;
      if (client) onPick(client);
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', () => { cargar(); if (input.value.trim()) render(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') list.hidden = true;
      const first = !list.hidden && list.querySelector('[data-client-index]');
      if (!first) return;
      if (e.key === 'Enter') { e.preventDefault(); pick(0); }
      if (e.key === 'ArrowDown') { e.preventDefault(); first.focus(); }
    });
    list.addEventListener('keydown', (e) => {
      const items = [...list.querySelectorAll('[data-client-index]')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i >= 0 && items[i + 1]) { e.preventDefault(); items[i + 1].focus(); }
      if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (items[i - 1] || input).focus(); }
      if (e.key === 'Escape') { list.hidden = true; input.focus(); }
    });
    list.addEventListener('click', (e) => {
      const button = e.target.closest('[data-client-index]');
      if (button) pick(Number(button.dataset.clientIndex));
    });
    // El clic en una sugerencia no le quita el foco al campo; se cierra al salir del campo.
    list.addEventListener('mousedown', (e) => e.preventDefault());
    box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) list.hidden = true; });
    return {
      /** Vuelve a buscar si el campo tiene el foco (p. ej. cuando termina de cargar el historial). */
      refresh() { if (document.activeElement === input) render(); },
      hide() { list.hidden = true; },
    };
  };
  const SPEC_GROUPS = ['Información del producto', 'Impresión', 'Copiado', 'Escaneo', 'Conectividad', 'Consumibles', 'Papel', 'Características físicas', 'Compatibilidad'];
  const CATEGORY_DEFAULT_SPECS = {
    fotocopiadoras: [
      'Formato estándar',
      'Color/B&N',
      'Tecnología',
      'Velocidad de numeración A4',
      'Gramaje mínimo de papel',
      'Gramaje máximo de papel',
    ],
    // Basado en la «Lista de plotter importados»: las filas que no apliquen (p. ej. escaneo en un
    // plotter que solo imprime) pueden dejarse vacías y no se guardan.
    plotter: [
      'Modelo',
      'Tecnología',
      'Color/B&N',
      'Formato estándar',
      'Ancho máximo de impresión',
      'Funciones',
      { grupo: 'Impresión', nombre: 'Velocidad de impresión' },
      { grupo: 'Impresión', nombre: 'Impresiones A1 por hora' },
      { grupo: 'Impresión', nombre: 'Resolución de impresión' },
      { grupo: 'Impresión', nombre: 'Área no imprimible (hoja cortada)' },
      { grupo: 'Impresión', nombre: 'Memoria' },
      { grupo: 'Impresión', nombre: 'Disco duro' },
      { grupo: 'Impresión', nombre: 'Lenguajes / software de impresión' },
      { grupo: 'Escaneo', nombre: 'Resolución de escaneo' },
      { grupo: 'Escaneo', nombre: 'Velocidad de escaneo' },
      { grupo: 'Escaneo', nombre: 'Tamaño máximo de escaneo' },
      { grupo: 'Escaneo', nombre: 'Formatos de escaneo' },
      { grupo: 'Copiado', nombre: 'Reducción/ampliación' },
      { grupo: 'Copiado', nombre: 'Máximo de copias' },
      { grupo: 'Conectividad', nombre: 'Conectividad' },
      { grupo: 'Papel', nombre: 'Alimentación por rollo' },
      { grupo: 'Papel', nombre: 'Alimentador automático de hojas' },
      { grupo: 'Papel', nombre: 'Alimentación manual' },
      { grupo: 'Consumibles', nombre: 'Tintas' },
      { grupo: 'Consumibles', nombre: 'Cabezal de impresión' },
      { grupo: 'Características físicas', nombre: 'Dimensiones (an x f x al)' },
      { grupo: 'Características físicas', nombre: 'Peso' },
      { grupo: 'Características físicas', nombre: 'Peso del embalaje' },
    ],
    toner: [
      'Código de producto',
      'Color',
      'Tipo de copiadora',
      'Tipo de producto',
      'Modelos compatibles',
      'Estado',
    ],
  };

  // ── Autocompletar especificaciones desde un modelo que ya está en el catálogo ──
  // Al crear un producto (p. ej. otro color del mismo tóner), si su nombre o su «Modelo» coincide con
  // uno existente, se copian sus especificaciones vacías, salvo el color y el código del producto.
  const plainText = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const SPEC_NOT_COPIED = /^color$|c[oó]digo|^sku$|n[uú]mero de parte|part number/;
  const COLOR_WORDS = /\b(negro|negra|black|bk|cian|cyan|magenta|amarillo|amarilla|yellow)\b/g;
  const specValue = (specs, name) => (specs.find((s) => plainText(s.nombre) === name) || {}).valor || '';
  function modelKey(nombre, specs) {
    let key = plainText(nombre);
    for (const s of specs) {
      if (SPEC_NOT_COPIED.test(plainText(s.nombre)) && plainText(s.valor).length >= 3) key = key.split(plainText(s.valor)).join(' ');
    }
    return key.replace(COLOR_WORDS, ' ').replace(/[()\-–_,/|]+/g, ' ').replace(/\s+(k|c|m|y)$/, '').replace(/\s+/g, ' ').trim();
  }
  let autofillBusy = false;
  function autofillFromModel() {
    if (editing || autofillBusy) return;
    const f = $('#p-form');
    const modelo = plainText(specValue(specsDraft, 'modelo'));
    const key = modelKey(f.elements.nombre.value, specsDraft);
    if (!modelo && key.length < 4) return;
    const category = f.elements.categoria.value;
    const candidates = products.filter((p) => {
      const specs = GR.specsOf(p);
      if (!specs.some((s) => !SPEC_NOT_COPIED.test(plainText(s.nombre)) && plainText(s.nombre) !== 'marca')) return false;
      if (modelo && plainText(specValue(specs, 'modelo')) === modelo) return true;
      return key.length >= 4 && modelKey(p.nombre, specs) === key;
    });
    if (!candidates.length) return;
    // Se prefiere la misma categoría y el producto con más especificaciones.
    const score = (p) => (category && p.categoria === category ? 1000 : 0) + GR.specsOf(p).length;
    const source = candidates.sort((a, b) => score(b) - score(a))[0];
    if (!category && source.categoria) {
      autofillBusy = true;
      f.elements.categoria.value = source.categoria;
      $('#p-cat').dispatchEvent(new Event('change'));
      autofillBusy = false;
    }
    if (!f.elements.marca.value.trim() && source.marca) { f.elements.marca.value = source.marca; updateProductPreview(); }
    let filled = 0;
    for (const spec of GR.specsOf(source)) {
      const name = plainText(spec.nombre);
      if (SPEC_NOT_COPIED.test(name) || name === 'marca') continue;
      const current = specsDraft.find((s) => plainText(s.nombre) === name);
      if (current) {
        if (!current.valor.trim()) { current.valor = spec.valor; filled += 1; }
      } else if (specsDraft.length < 40) {
        specsDraft.push({ ...spec });
        filled += 1;
      }
    }
    if (!filled) return;
    renderSpecsDraft();
    GR.toast(`Especificaciones completadas desde «${source.nombre}». Revisa el color y el código.`);
  }

  function renderGalleryDraft() {
    $('#pf-gal-label').textContent = `Fotos adicionales (${galleryDraft.length}/8)`;
    $('#pf-gallery').innerHTML = galleryDraft.map((url, i) => `
      <div class="pm-gal-thumb">
        <img src="${GR.esc(GR.assetPath(url))}" alt="Foto ${i + 2}">
        <div>
          <button type="button" class="btn btn-sm" data-gal-move="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Mover a la izquierda">←</button>
          <button type="button" class="btn btn-sm" data-gal-move="${i}" data-d="1" ${i === galleryDraft.length - 1 ? 'disabled' : ''} aria-label="Mover a la derecha">→</button>
          <button type="button" class="btn btn-sm pm-danger" data-gal-del="${i}" aria-label="Quitar foto ${i + 2}">✕</button>
        </div>
      </div>`).join('');
    $('#pf-gallery').hidden = !galleryDraft.length;
    $('#pf-gal-add').hidden = galleryDraft.length >= 8;
    $('#pf-gal-file-btn').hidden = galleryDraft.length >= 8;
  }

  function addGalleryUrl() {
    const url = $('#pf-gal-url').value.trim();
    if (!url) return;
    if (/^\s*(javascript|vbscript|data):/i.test(url)) return GR.toast('Usa una URL https:// o una ruta del repositorio.', 'error');
    if (galleryDraft.includes(url)) return GR.toast('Esa foto ya está en la galería.', 'error');
    galleryDraft = [...galleryDraft, url].slice(0, 8);
    $('#pf-gal-url').value = '';
    renderGalleryDraft();
  }

  // El quitador de fondo (WASM + modelo de IA) se carga solo la primera vez que se sube una imagen.
  const BG_REMOVAL_MODULE = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/dist/index.mjs';
  let backgroundRemoverPromise = null;

  function loadBackgroundRemover() {
    if (!backgroundRemoverPromise) {
      backgroundRemoverPromise = import(BG_REMOVAL_MODULE)
        .then((module) => module.removeBackground)
        .catch((error) => {
          backgroundRemoverPromise = null;
          throw error;
        });
    }
    return backgroundRemoverPromise;
  }

  // Fotos de estudio con fondo blanco/liso: se borra solo el fondo conectado a los bordes.
  // Conserva por completo envases oscuros o de color, que la IA puede recortar mal.
  async function removePlainBackground(file) {
    const bitmap = await createImageBitmap(file);
    const w = bitmap.width;
    const h = bitmap.height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    const image = ctx.getImageData(0, 0, w, h);
    const d = image.data;
    const TOL = 40;
    const isBg = (i) => d[i * 4 + 3] < 20 || (255 - d[i * 4] < TOL && 255 - d[i * 4 + 1] < TOL && 255 - d[i * 4 + 2] < TOL);
    // Solo se aplica si casi todo el borde ya es fondo claro; si no, se usa la IA.
    let border = 0;
    let bgBorder = 0;
    const probe = (x, y) => { border++; if (isBg(y * w + x)) bgBorder++; };
    for (let x = 0; x < w; x++) { probe(x, 0); probe(x, h - 1); }
    for (let y = 1; y < h - 1; y++) { probe(0, y); probe(w - 1, y); }
    if (bgBorder / border < 0.95) return null;
    const seen = new Uint8Array(w * h);
    const stack = [];
    const push = (x, y) => { const i = y * w + x; if (!seen[i] && isBg(i)) { seen[i] = 1; stack.push(i); } };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (stack.length) {
      const i = stack.pop();
      const x = i % w;
      const y = (i / w) | 0;
      if (x > 0) push(x - 1, y);
      if (x < w - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < h - 1) push(x, y + 1);
    }
    for (let i = 0; i < w * h; i++) if (seen[i]) d[i * 4 + 3] = 0;
    ctx.putImageData(image, 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  // Devuelve un PNG con fondo transparente. Si falla, no se sube la imagen original con fondo.
  async function removeImageBackground(file) {
    try {
      const plain = await removePlainBackground(file);
      if (plain) return plain;
    } catch (error) { /* se intenta con la IA */ }
    let removeBackground;
    try {
      removeBackground = await loadBackgroundRemover();
    } catch (error) {
      throw new Error('No se pudo cargar el quitador de fondo. Revisa tu conexión e inténtalo de nuevo.');
    }
    try {
      return await removeBackground(file, { output: { format: 'image/png' } });
    } catch (error) {
      throw new Error('No se pudo quitar el fondo de la imagen. Prueba con otra foto.');
    }
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
      reader.readAsDataURL(blob);
    });
  }

  // Toda imagen que se sube se guarda en WebP (conserva la transparencia) y con 1200 px como máximo.
  async function toWebp(blob, maxSide = 1200) {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const webp = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
    if (!webp || webp.type !== 'image/webp') throw new Error('Este navegador no puede convertir imágenes a WebP. Usa Chrome, Edge o Firefox.');
    return webp;
  }

  async function uploadProductImage(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) throw new Error('Elige una imagen JPG, PNG, WebP o GIF.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Cada imagen debe pesar 5 MB o menos.');
    if (!GR.sheetsConfigured || !GR.sheetsConnected) {
      throw new Error('Conecta Google Sheets antes de subir imágenes.');
    }
    if (!sheetsWriteKey) {
      const key = window.prompt('Ingresa la clave privada de Google Sheets para subir la imagen:');
      if (key == null || !key.trim()) throw new Error('Se canceló la subida de la imagen.');
      sheetsWriteKey = key.trim();
    }
    GR.toast('Quitando el fondo de la imagen…');
    const cutout = await removeImageBackground(file);
    const base64 = await blobToBase64(await toWebp(cutout));
    try {
      const result = await GR.uploadImageToSheets(sheetsWriteKey, {
        filename: `${file.name.replace(/\.[^.]+$/, '') || 'imagen'}.webp`,
        mimeType: 'image/webp',
        base64,
      });
      if (!result.data || !result.data.url) throw new Error('Google Drive no devolvió la URL de la imagen.');
      return result.data.url;
    } catch (error) {
      sheetsWriteKey = '';
      throw error;
    }
  }

  async function withImageUpload(task) {
    if (imageUploading) return;
    imageUploading = true;
    ['#pf-image-file-btn', '#pf-gal-file-btn', '#pf-gal-btn'].forEach((selector) => { $(selector).disabled = true; });
    $('#p-dialog .pm-close').disabled = true;
    document.querySelectorAll('#p-dialog [data-dlg-close]').forEach((button) => { button.disabled = true; });
    $('#p-save').disabled = true;
    try {
      await task();
    } catch (error) {
      GR.toast(`No se pudo subir la imagen: ${error.message}`, 'error');
    } finally {
      imageUploading = false;
      ['#pf-image-file-btn', '#pf-gal-file-btn', '#pf-gal-btn'].forEach((selector) => { $(selector).disabled = false; });
      $('#p-dialog .pm-close').disabled = false;
      document.querySelectorAll('#p-dialog [data-dlg-close]').forEach((button) => { button.disabled = false; });
      $('#p-save').disabled = false;
    }
  }

  function renderSpecsDraft() {
    $('#spec-groups').innerHTML = [...new Set([...SPEC_GROUPS, ...products.flatMap((x) => GR.specsOf(x).map((spec) => spec.grupo))])]
      .filter(Boolean).map((g) => `<option value="${GR.esc(g)}"></option>`).join('');
    $('#pf-specs').innerHTML = specsDraft.map((spec, i) => {
      const isCopierType = spec.nombre.trim().toLocaleLowerCase('es') === 'tipo de copiadora';
      const copierType = spec.valor.trim().toLocaleLowerCase('es');
      const valueInput = isCopierType
        ? `<select class="pm-input" data-spec-i="${i}" data-spec-k="valor" aria-label="Tipo de copiadora para la especificación ${i + 1}">
            <option value=""${!copierType ? ' selected' : ''}>Selecciona el tipo</option>
            <option value="Color"${copierType === 'color' || copierType === 'a color' ? ' selected' : ''}>Color</option>
            <option value="Blanco y negro"${copierType === 'blanco y negro' ? ' selected' : ''}>Blanco y negro</option>
          </select>`
        : `<input class="pm-input" placeholder="" value="${GR.esc(spec.valor)}" data-spec-i="${i}" data-spec-k="valor" maxlength="300" aria-label="Valor ${i + 1}">`;
      return `
        <div class="pm-spec-row">
          <input class="pm-input" list="spec-groups" placeholder="Grupo (ej. Impresión)" value="${GR.esc(spec.grupo)}" data-spec-i="${i}" data-spec-k="grupo" maxlength="60" aria-label="Grupo de la especificación ${i + 1}">
          <input class="pm-input" placeholder="Característica (ej. Velocidad)" value="${GR.esc(spec.nombre)}" data-spec-i="${i}" data-spec-k="nombre" maxlength="80" aria-label="Característica ${i + 1}">
          ${valueInput}
          <div class="pm-spec-actions">
            <button type="button" class="btn btn-sm" data-spec-move="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir especificación ${i + 1}" title="Subir">↑</button>
            <button type="button" class="btn btn-sm" data-spec-move="${i}" data-d="1" ${i === specsDraft.length - 1 ? 'disabled' : ''} aria-label="Bajar especificación ${i + 1}" title="Bajar">↓</button>
            <button type="button" class="btn btn-sm pm-danger" data-spec-del="${i}" aria-label="Quitar especificación ${i + 1}" title="Quitar">✕</button>
          </div>
        </div>`;
    }).join('');
    $('#pf-spec-btn').hidden = specsDraft.length >= 40;
  }

  const moveItem = (list, i, d) => { const next = [...list]; [next[i], next[i + d]] = [next[i + d], next[i]]; return next; };

  function updateProductPreview() {
    const f = $('#p-form').elements;
    const precio = Number(f.precio.value);
    const oferta = f.precio_oferta.value === '' ? null : Number(f.precio_oferta.value);
    const valida = oferta != null && oferta > 0 && oferta < precio;
    $('#pf-final').value = precio > 0 ? GR.money(valida ? oferta : precio) : '—';
    $('#pf-final-hint').textContent = valida ? `Descuento de ${Math.round((1 - oferta / precio) * 100)}% sobre ${GR.money(precio)}.`
      : oferta != null && precio > 0 ? 'La oferta debe ser menor al precio de venta.' : 'Se calcula solo.';
    $('#pf-final-hint').classList.toggle('is-warn', oferta != null && precio > 0 && !valida);
    const url = f.imagen.value.trim();
    $('#pf-preview').innerHTML = url
      ? GR.productArtwork({ marca: f.marca.value }, url, { alt: 'Vista previa', loading: 'eager' })
      : GR.icon('image', 26);
    const img = $('#pf-preview .product-artwork-image');
    if (img) img.addEventListener('error', () => { $('#pf-preview').innerHTML = GR.icon('image', 26); }, { once: true });
  }

  function setProductSaving(busy) {
    const btn = $('#p-save');
    btn.disabled = busy;
    btn.innerHTML = busy ? '<span class="spinner" aria-hidden="true"></span> <span>Guardando…</span>'
      : `${GR.icon('check', 17)} <span>${editing ? 'Guardar cambios' : 'Crear producto'}</span>`;
  }

  async function saveProduct() {
    if (imageUploading) return;
    const f = $('#p-form').elements;
    const err = (m, el) => { setProductSaving(false); $('#p-err').textContent = m; $('#p-err').hidden = false; el?.focus(); };
    const nombre = f.nombre.value.trim();
    const precio = Number(f.precio.value);
    const oferta = f.precio_oferta.value === '' ? null : Number(f.precio_oferta.value);
    const current = editing ? products.find((x) => x.id === editing) : null;
    const stock = current ? current.stock : Number(f.stock.value);
    if (nombre.length < 3) return err('Escribe el nombre del producto.', f.nombre);
    if (!f.categoria.value) return err('Selecciona una categoría para el producto.', f.categoria);
    if (!(precio > 0)) return err('El precio debe ser mayor que 0.', f.precio);
    if (oferta != null && !(oferta > 0 && oferta < precio)) return err('El precio de oferta debe ser menor que el precio normal.', f.precio_oferta);
    if (!Number.isInteger(stock) || stock < 0) return err('El stock debe ser un número entero de 0 o más.', f.stock);
    let rolePrices = {};
    if (GR.rolePricesEditable()) {
      const value = f.precio_especial.value === '' ? null : Number(f.precio_especial.value);
      if (value != null && !(value > 0)) return err('El precio de técnico y distribuidor debe ser mayor que 0 (o déjalo vacío).', f.precio_especial);
      rolePrices = GR.camposPrecioEspecial(value);
    }
    const sku = f.sku.value.trim();
    if (sku && products.some((x) => x.id !== editing && String(x.sku || '').toLowerCase() === sku.toLowerCase())) return err('Ya hay otro producto con ese SKU.', f.sku);
    const brand = f.marca.value.trim();
    // Las filas sugeridas por la categoría que se dejaron sin valor no aplican a este producto.
    const unusedDefault = (spec) => spec.categoryDefault && !spec.valor.trim();
    const especificaciones = specsDraft
      .filter((spec) => !unusedDefault(spec))
      .map((spec) => ({ grupo: spec.grupo.trim() || 'Información del producto', nombre: spec.nombre.trim().replace(/\s*:+\s*$/, ''), valor: spec.valor.trim() }))
      .filter((spec) => spec.nombre || spec.valor)
      .filter((spec) => spec.nombre.toLocaleLowerCase('es') !== 'marca');
    const incompleta = specsDraft.findIndex((spec) => !unusedDefault(spec) && (spec.nombre.trim() || spec.valor.trim()) && !(spec.nombre.trim() && spec.valor.trim()));
    if (incompleta >= 0) {
      const campo = specsDraft[incompleta].nombre.trim() ? 'valor' : 'nombre';
      return err(`Completa la característica y el valor de la especificación ${incompleta + 1} (o quítala).`, $(`[data-spec-i="${incompleta}"][data-spec-k="${campo}"]`));
    }
    if (brand) especificaciones.push({ grupo: 'Información del producto', nombre: 'Marca', valor: brand });
    const data = {
      nombre, categoria: f.categoria.value, marca: brand, precio, precio_oferta: oferta, stock,
      descripcion: f.descripcion.value.trim(), imagen: f.imagen.value.trim(), activo: f.activo.checked,
      sku, imagenes: [...galleryDraft], especificaciones, garantia: f.garantia.value.trim(),
      ...rolePrices,
    };
    const wasEditing = Boolean(editing);
    $('#p-err').hidden = true;
    setProductSaving(true);
    const updatedProducts = editing
      ? products.map((p) => (p.id === editing ? { ...p, ...data } : p))
      : [...products, { id: GR.uid('p'), ...data }];
    try {
      await syncCatalog(updatedProducts, GR.CATEGORIAS);
    } catch (error) {
      return err(`No se guardó el producto en Google Sheets: ${error.message}`, f.nombre);
    }
    products = updatedProducts;
    GR.saveProducts(products);
    $('#p-dialog').close();
    GR.toast(wasEditing ? 'Producto actualizado.' : 'Producto creado.');
    renderStats(); renderProducts();
  }

  function exportCategories() {
    const js = `// Categorías de Grinser exportadas el ${new Date().toLocaleString('es-PE')}.\n// Reemplaza js/categorias.js del repositorio con este archivo.\nwindow.GRINSER_CATEGORIAS = ${JSON.stringify(GR.CATEGORIAS, null, 2)};\n`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([js], { type: 'text/javascript' }));
    a.download = 'categorias.js';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function updateOrderStatus(id, status) {
    if (!ORDER_STATUSES.includes(status)) return GR.toast('Estado de pedido no válido.', 'error');
    if (GR.sheetsConfigured) {
      try {
        await GR.updateOrderStatusInSheets(ensureSheetsWriteKey('actualizar el estado del pedido'), id, status);
        remoteOrders = remoteOrders.map((order) => order.id === id ? { ...order, estado: status } : order);
        GR.toast('Estado del pedido actualizado.');
        renderSales();
        return;
      } catch (error) {
        sheetsWriteKey = '';
        GR.toast(`No se pudo actualizar el pedido: ${error.message}`, 'error');
        renderSales();
        return;
      }
    }
    const orders = GR.read('pedidos', []);
    const order = orders.find((item) => item.id === id);
    if (!order) return GR.toast('No se encontró el pedido. Actualiza la lista.', 'error');
    GR.write('pedidos', orders.map((item) => item.id === id ? { ...item, estado: status } : item));
    GR.toast('Estado del pedido actualizado.');
    renderSales();
  }

  // ── Rótulos de envío (A4 horizontal) ─────────────────────────────────────
  const norm = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

  /** ¿El pedido incluye una fotocopiadora? (por la categoría del producto; si no existe, por el nombre). */
  function orderHasCopier(order) {
    return (Array.isArray(order.items) ? order.items : []).some((item) => {
      const product = products.find((p) => p.id === item.id);
      if (product) return norm(product.categoria) === 'fotocopiadoras';
      return /fotocopiadora|copiadora/.test(norm(item.nombre));
    });
  }

  /** Destino del rótulo: solo la provincia en Lima; provincia y departamento fuera de Lima. */
  function labelDestination(provincia, departamento) {
    const prov = String(provincia || '').trim();
    const dep = String(departamento || '').trim();
    if (!dep || norm(dep) === 'lima') return prov || dep;
    return prov ? `${prov} — ${dep}` : dep;
  }

  function printOrderLabel(orderId, branded = true, fragile = false) {
    const orders = GR.sheetsConfigured ? remoteOrders : GR.read('pedidos', []);
    const order = orders.find((item) => item.id === orderId);
    if (!order) return GR.toast('No se encontró el pedido.', 'error');
    const address = order.direccion || {};
    const client = order.cliente || {};
    const receipt = order.comprobante || {};
    const isInvoice = (receipt.tipo || order.tipo_comprobante) === 'factura' && (receipt.ruc || order.ruc);
    printLabel({
      title: order.id,
      nombre: order.nombre || address.destinatario || 'Cliente',
      docTipo: isInvoice ? 'RUC' : 'DNI',
      doc: isInvoice ? (receipt.ruc || order.ruc) : (client.dni || order.dni || ''),
      celular: client.telefono || order.telefono || address.telefono_contacto || '',
      provincia: address.provincia || '',
      departamento: address.departamento || '',
    }, { branded, fragile, copier: fragile && orderHasCopier(order) });
  }

  /** Imprime un rótulo. data: { nombre, docTipo, doc, celular, provincia, departamento, title }. */
  function printLabel(data, { branded = true, fragile = false, copier = false } = {}) {
    const popup = window.open('', '_blank', 'width=760,height=560');
    if (!popup) return GR.toast('Permite ventanas emergentes para imprimir el rótulo.', 'error');
    const destination = labelDestination(data.provincia, data.departamento);
    const logo = GR.esc(GR.assetPath('img/logo-grinser1-azul.webp'));
    const brandHeader = branded ? `<header class="brand-header"><img src="${logo}" alt="Grinser"></header>` : '';
    const footer = branded ? `<footer class="footer"><span>RUC&nbsp; 20601873223</span><b class="web">grinsersac.com</b><span class="wa">${GR.waIcon(34)}<b>+51 ${GR.esc(GR.EMPRESA.whatsapp.slice(2).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3'))}</b></span></footer>` : '';
    const arrow = '<svg class="up-arrow" viewBox="0 0 160 500" preserveAspectRatio="none" aria-hidden="true"><path d="M80 0 160 170h-50v330H50V170H0z"/></svg>';
    // Fotocopiadora: arriba «MANIPULAR CON CUIDADO» y abajo «FOTOCOPIADORA». Otros productos: igual que antes.
    const fragileArt = `<section class="fragile-art" aria-label="Frágil, mantener en posición vertical">
      <div class="arrows arrows-left">${arrow}${arrow}</div>
      <div class="fragile-center">
        <span class="fragile-top">${copier ? 'MANIPULAR CON CUIDADO' : 'ESTE LADO ARRIBA'}</span>
        <strong>FRÁGIL</strong>
        <span class="fragile-sub">${copier ? 'FOTOCOPIADORA' : 'MANIPULAR CON CUIDADO'}</span>
        <span class="peru-flag" role="img" aria-label="Bandera del Perú"><i></i><i></i><i></i></span>
      </div>
      <div class="arrows arrows-right">${arrow}${arrow}</div>
    </section>`;
    const row = (label, value, wrap = false) => `<div class="r-row"><dt>${label}</dt><dd class="${wrap ? 'wrap' : ''}"><span class="fit">${GR.esc(value || '—')}</span></dd></div>`;
    const recipient = `<dl class="recipient">
      ${row('NOMBRE', data.nombre, true)}
      ${row(GR.esc(data.docTipo || 'DNI'), data.doc)}
      ${row('CELULAR', data.celular)}
    </dl>`;
    popup.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Rótulo ${GR.esc(data.title || data.nombre || '')}</title>
      <style>
        @page{size:A4 landscape;margin:0}
        *{box-sizing:border-box}
        html,body{width:297mm;height:210mm;margin:0}
        body{font-family:Arial,Helvetica,sans-serif;color:#080808;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
        .label{position:relative;width:297mm;height:210mm;overflow:hidden;padding:5mm 8mm 3mm;background:#fff;display:flex;flex-direction:column}
        .brand-header{height:31mm;flex:none;display:flex;justify-content:center;align-items:center}
        .brand-header img{width:125mm;max-height:29mm;object-fit:contain}
        .recipient{flex:1;margin:0;padding:4mm 2mm;display:flex;flex-direction:column;justify-content:center;min-height:0}
        .r-row{display:grid;grid-template-columns:62mm 1fr;align-items:center;gap:6mm;padding:4.5mm 0;border-bottom:.6mm solid #d5d9e0}
        .r-row:last-child{border-bottom:0}
        .r-row dt{font-size:24pt;font-weight:900;letter-spacing:1pt;color:#176a8a;text-transform:uppercase}
        .r-row dd{margin:0;min-width:0;overflow:hidden;white-space:nowrap}
        .r-row dd.wrap{white-space:normal}.r-row dd.wrap .fit{display:block}
        .r-row .fit{display:inline-block;font-size:44pt;font-weight:800;line-height:1.1;color:#000;text-transform:uppercase}
        .destination{flex:none;display:flex;align-items:center;justify-content:center;gap:7mm;min-height:24mm;padding:2mm 7mm;border-top:1.4mm solid #176a8a;border-bottom:1.4mm solid #176a8a;text-align:center}
        .destination small{font-size:13pt;font-weight:800;letter-spacing:3pt;color:#176a8a}
        .destination b{font-size:30pt;font-weight:800;letter-spacing:2pt;text-transform:uppercase;white-space:nowrap}
        .footer{height:16mm;flex:none;display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:4mm;padding:2mm 0 0;font-size:12pt}
        .web{justify-self:center;color:#245e9e;font-size:13pt;font-weight:800}
        .wa{justify-self:end;display:flex;align-items:center;gap:3mm;font-weight:800;white-space:nowrap}.wa svg{width:8mm;height:8mm;color:#25d366}
        .fragile-art{position:relative;flex:1;display:flex;align-items:center;justify-content:center;min-height:0}
        .arrows{position:absolute;top:2mm;bottom:2mm;display:flex;gap:5mm}
        .arrows-left{left:0}.arrows-right{right:0}
        .up-arrow{height:100%;width:30mm;fill:#050505}
        .fragile-center{display:flex;flex-direction:column;align-items:center;gap:4mm;z-index:1}
        .fragile-top{font-size:15pt;font-weight:800;letter-spacing:5pt}
        .fragile-center strong{font-size:74pt;line-height:1;font-weight:900;letter-spacing:2pt;color:#d9102a;padding:3mm 6mm;border-top:2.2mm solid #050505;border-bottom:2.2mm solid #050505}
        .fragile-sub{font-size:17pt;font-weight:800;letter-spacing:3pt}
        .peru-flag{margin-top:3mm;width:27mm;height:18mm;display:flex;border:1px solid #ddd}
        .peru-flag i{flex:1}.peru-flag i:first-child,.peru-flag i:last-child{background:#d9102a}
        @media print{html,body{width:297mm;height:210mm}.label{break-after:avoid}}
      </style></head><body><main class="label ${branded ? 'branded' : ''} ${fragile ? 'is-fragile' : ''}">
        ${brandHeader}
        ${fragile ? fragileArt : recipient}
        ${!fragile && destination ? `<div class="destination"><small>DESTINO</small><b class="fit-dest">${GR.esc(destination)}</b></div>` : ''}
        ${footer}
      </main><script>
        // Los textos largos se achican hasta entrar (el nombre puede usar hasta 2 líneas), así todos los rótulos tienen el mismo formato.
        function fit(el, box, min){let size=parseFloat(getComputedStyle(el).fontSize);const wrap=box.classList.contains('wrap');const over=()=>wrap?el.offsetHeight>size*1.1*2+2:el.scrollWidth>box.clientWidth;while(over()&&size>min){size-=1;el.style.fontSize=size+'px';}}
        window.onload=()=>{
          document.querySelectorAll('.fit').forEach((el)=>fit(el, el.parentElement, 20));
          const dest=document.querySelector('.fit-dest'); if(dest) fit(dest, dest.parentElement, 18);
          setTimeout(()=>window.print(),300);
        };
      <\/script></body></html>`);
    popup.document.close();
  }

  // ── Crear rótulo a mano (botón «Crear rótulo» en Ventas) ─────────────────
  function openLabelMaker() {
    const form = $('#l-form');
    form.reset();
    $('#l-err').hidden = true;
    syncLabelMaker();
    $('#l-dialog').showModal();
    form.elements.nombre.focus();
  }

  function syncLabelMaker() {
    const form = $('#l-form').elements;
    const fragile = form.tipo.value === 'fragil';
    document.querySelectorAll('#l-form [data-l-recipient]').forEach((el) => { el.hidden = fragile; });
    document.querySelectorAll('#l-form [data-l-fragile]').forEach((el) => { el.hidden = !fragile; });
    const ruc = form.docTipo.value === 'RUC';
    form.doc.maxLength = ruc ? 11 : 8;
    form.doc.placeholder = ruc ? '11 dígitos' : '8 dígitos';
    form.doc.value = form.doc.value.replace(/\D/g, '').slice(0, form.doc.maxLength);
    form.celular.value = form.celular.value.replace(/\D/g, '').slice(0, 9);
  }

  function printLabelMaker() {
    const form = $('#l-form').elements;
    const fragile = form.tipo.value === 'fragil';
    const options = { branded: form.branded.checked, fragile, copier: fragile && form.copier.checked };
    if (fragile) { printLabel({ title: 'FRÁGIL' }, options); $('#l-dialog').close(); return; }
    const data = {
      nombre: form.nombre.value.trim(), docTipo: form.docTipo.value, doc: form.doc.value.trim(),
      celular: form.celular.value.trim(), provincia: form.provincia.value.trim(), departamento: form.departamento.value.trim(),
    };
    const err = data.nombre.length < 3 ? 'Escribe el nombre del destinatario.'
      : data.doc && data.doc.length !== form.doc.maxLength ? `El ${data.docTipo} debe tener ${form.doc.maxLength} dígitos.`
      : data.celular && data.celular.length !== 9 ? 'El celular debe tener 9 dígitos.'
      : !data.provincia && !data.departamento ? 'Indica la provincia o el departamento de destino.' : '';
    if (err) { $('#l-err').textContent = err; $('#l-err').hidden = false; return; }
    printLabel({ ...data, title: data.nombre }, options);
    $('#l-dialog').close();
  }

  function exportSales() {
    const csvValue = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Pedido', 'Cliente', 'Correo', 'Fecha', 'Estado', 'Total', 'Productos'],
      ...filteredOrders().map((order) => [
        order.id,
        order.nombre || 'Cliente',
        order.email || '',
        new Date(order.fecha).toLocaleString('es-PE'),
        order.estado || 'pendiente',
        Number(order.total || 0).toFixed(2),
        (Array.isArray(order.items) ? order.items : []).map((item) => `${item.nombre} x${item.cantidad}`).join('; '),
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(csvValue).join(',')).join('\r\n')}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `ventas-${dateKey(new Date())}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function openStock(id) {
    stockEditing = products.find((product) => product.id === id);
    if (!stockEditing) return GR.toast('No se encontró el producto.', 'error');
    const form = $('#stock-form');
    form.reset();
    form.elements.cantidad.value = 1;
    $('#stock-title').textContent = 'Movimiento de stock';
    $('#stock-product-name').textContent = `${stockEditing.nombre}${stockEditing.marca ? ` · ${stockEditing.marca}` : ''}`;
    $('#stock-current').textContent = stockEditing.stock;
    $('#stock-err').hidden = true;
    updateStockPreview();
    renderStockHistory(stockEditing.id);
    $('#stock-dialog').showModal();
  }

  function updateStockPreview() {
    if (!stockEditing) return;
    const form = $('#stock-form').elements;
    const type = form.tipo.value;
    const quantity = Number(form.cantidad.value);
    form.cantidad.min = type === 'ajuste' ? '0' : '1';
    if (!Number.isInteger(quantity) || quantity < Number(form.cantidad.min)) {
      $('#stock-after').textContent = '—';
      return;
    }
    const after = type === 'entrada' ? stockEditing.stock + quantity
      : type === 'salida' ? stockEditing.stock - quantity : quantity;
    $('#stock-after').textContent = after >= 0 ? after : '—';
  }

  function renderStockHistory(productId) {
    const storedHistory = GR.read('movimientos_stock', []);
    const history = (Array.isArray(storedHistory) ? storedHistory : []).filter((entry) => entry.productoId === productId)
      .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    $('#stock-history-table').innerHTML = `
      <thead><tr><th>Fecha</th><th>Tipo</th><th>Cant.</th><th>Antes → después</th><th>Motivo</th></tr></thead>
      <tbody>${history.length ? history.map((entry) => `
        <tr><td>${new Date(entry.fecha).toLocaleString('es-PE')}</td><td><span class="movement-tag movement-${entry.tipo}">${GR.esc(entry.tipo)}</span></td>
        <td>${entry.cantidad}</td><td><b>${entry.antes} → ${entry.despues}</b></td><td>${GR.esc(entry.motivo)}</td></tr>`).join('')
        : '<tr><td colspan="5" class="muted center">Todavía no hay movimientos.</td></tr>'}</tbody>`;
  }

  async function saveStockMovement() {
    if (!stockEditing) return;
    const form = $('#stock-form').elements;
    const type = form.tipo.value;
    const quantity = Number(form.cantidad.value);
    const reason = form.motivo.value.trim();
    const min = type === 'ajuste' ? 0 : 1;
    const showError = (message, field) => {
      $('#stock-err').textContent = message;
      $('#stock-err').hidden = false;
      field?.focus();
    };
    if (!Number.isInteger(quantity) || quantity < min) return showError(`Ingresa una cantidad entera de ${min} o más.`, form.cantidad);
    if (reason.length < 2) return showError('Escribe el motivo del movimiento.', form.motivo);
    const before = stockEditing.stock;
    const after = type === 'entrada' ? before + quantity : type === 'salida' ? before - quantity : quantity;
    if (after < 0) return showError('La salida no puede dejar el stock por debajo de cero.', form.cantidad);

    const updatedProducts = products.map((product) => product.id === stockEditing.id ? { ...product, stock: after } : product);
    try {
      await syncCatalog(updatedProducts, GR.CATEGORIAS);
    } catch (error) {
      return showError(`No se guardó el stock en Google Sheets: ${error.message}`, form.cantidad);
    }
    products = updatedProducts;
    GR.saveProducts(products);
    const storedMovements = GR.read('movimientos_stock', []);
    const movements = Array.isArray(storedMovements) ? storedMovements : [];
    movements.push({
      id: GR.uid('mov'), productoId: stockEditing.id, tipo: type, cantidad: quantity,
      antes: before, despues: after, motivo: reason, fecha: new Date().toISOString(),
    });
    GR.write('movimientos_stock', movements);
    $('#stock-dialog').close();
    GR.toast('Movimiento de stock registrado.');
    stockEditing = null;
    renderStats(); renderProducts();
  }

  function renderCategories() {
    if (!$('#c-table')) return;
    $('#c-table').innerHTML = `
      <thead><tr><th>Categoría</th><th>Productos</th><th class="actions"><span class="sr-only">Acciones</span></th></tr></thead>
      <tbody>${GR.CATEGORIAS.length ? GR.CATEGORIAS.map((category) => {
        const count = products.filter((product) => product.categoria === category.id).length;
        return `<tr><td><div class="category-name">${GR.icon(category.icon, 20)}<b>${GR.esc(category.nombre)}</b></div></td>
          <td><span class="pill">${count} producto${count === 1 ? '' : 's'}</span></td>
          <td class="actions">${GR.sheetsConfigured && !GR.sheetsConnected ? '<span class="pill">Sheets sin conexión</span>' : `<button type="button" class="icon-btn" data-category-edit="${GR.esc(category.id)}" aria-label="Editar ${GR.esc(category.nombre)}">${GR.icon('edit', 16)}</button>
            <button type="button" class="icon-btn danger" data-category-delete="${GR.esc(category.id)}" aria-label="Eliminar ${GR.esc(category.nombre)}">${GR.icon('trash', 16)}</button>`}</td></tr>`;
      }).join('') : '<tr><td colspan="3" class="muted center">No hay categorías configuradas.</td></tr>'}</tbody>`;
  }

  function openCategory(id) {
    categoryEditing = id || null;
    const category = GR.CATEGORIAS.find((item) => item.id === id);
    const form = $('#c-form');
    form.reset();
    $('#c-err').hidden = true;
    $('#c-dlg-title').textContent = category ? 'Editar categoría' : 'Nueva categoría';
    form.elements.nombre.value = category?.nombre || '';
    form.elements.icono.value = category?.icon || 'box';
    $('#c-dialog').showModal();
  }

  async function saveCategory() {
    const form = $('#c-form').elements;
    const name = form.nombre.value.trim();
    const icon = form.icono.value;
    const fail = (message) => { $('#c-err').textContent = message; $('#c-err').hidden = false; form.nombre.focus(); };
    if (name.length < 3) return fail('El nombre debe tener al menos 3 caracteres.');
    if (GR.CATEGORIAS.some((item) => item.nombre.toLowerCase() === name.toLowerCase() && item.id !== categoryEditing)) {
      return fail('Ya existe una categoría con ese nombre.');
    }
    let updated;
    if (categoryEditing) {
      updated = GR.CATEGORIAS.map((item) => item.id === categoryEditing ? { ...item, nombre: name, icon } : item);
    } else {
      const id = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id || GR.CATEGORIAS.some((item) => item.id === id)) return fail('Ese nombre genera un identificador repetido. Prueba otro nombre.');
      updated = [...GR.CATEGORIAS, { id, nombre: name, icon }];
    }
    try {
      await syncCatalog(products, updated);
    } catch (error) {
      return fail(`No se guardó la categoría en Google Sheets: ${error.message}`);
    }
    GR.CATEGORIAS = updated;
    GR.saveCategories(updated);
    $('#c-dialog').close();
    categoryEditing = null;
    refreshCategoryViews();
    GR.toast('Categoría guardada.');
  }

  async function deleteCategory(id) {
    const category = GR.CATEGORIAS.find((item) => item.id === id);
    if (!category) return;
    if (products.some((product) => product.categoria === id)) return GR.toast('No puedes eliminar una categoría que tiene productos asignados.', 'error');
    if (!confirm(`¿Eliminar la categoría «${category.nombre}»?`)) return;
    const updated = GR.CATEGORIAS.filter((item) => item.id !== id);
    try {
      await syncCatalog(products, updated);
    } catch (error) {
      return GR.toast(`No se eliminó la categoría en Google Sheets: ${error.message}`, 'error');
    }
    GR.CATEGORIAS = updated;
    GR.saveCategories(GR.CATEGORIAS);
    refreshCategoryViews();
    GR.toast('Categoría eliminada.');
  }

  function refreshCategoryViews() {
    renderProductCategoryOptions();
    renderCategories(); renderProducts();
  }

  async function deleteProduct(id) {
    const product = products.find((item) => item.id === id);
    if (!product || !confirm(`¿Eliminar «${product.nombre}»?`)) return;
    const updatedProducts = products.filter((item) => item.id !== id);
    try {
      await syncCatalog(updatedProducts, GR.CATEGORIAS);
    } catch (error) {
      return GR.toast(`No se eliminó el producto en Google Sheets: ${error.message}`, 'error');
    }
    products = updatedProducts;
    GR.saveProducts(products);
    renderStats(); renderProducts();
    GR.toast('Producto eliminado.');
  }

  // ── Usuarios y roles ───────────────────────────────────────────────────
  // Siempre debe quedar al menos un administrador activo.
  const adminsLeft = (users, exceptId) => users.filter((u) => u.rol === 'admin' && u.activo && u.id !== exceptId).length;

  function renderUsers() {
    const me = GR.currentUser();
    const q = $('#u-q').value.trim().toLowerCase();
    const users = GR.sheetsConfigured ? remoteUsers : GR.getUsers();
    const known = !GR.sheetsConfigured || usersLoaded;
    $('#u-roles').innerHTML = USER_ROLE_FILTERS.map(([rol, label, icon]) => {
      const n = known ? users.filter((u) => !rol || u.rol === rol).length : '—';
      const on = userRoleFilter === rol;
      return `<button type="button" class="stat role-card role-${rol || 'todos'} ${on ? 'on' : ''}" data-urole="${rol}" aria-pressed="${on}">
        ${GR.icon(icon, 20)}<span><b>${n}</b><small>${label}</small></span></button>`;
    }).join('');
    const list = users.filter((u) => (!userRoleFilter || u.rol === userRoleFilter)
      && (!q || `${u.nombre} ${u.email}`.toLowerCase().includes(q)));
    const roleName = GR.ROLES[userRoleFilter] || '';
    $('#u-source-note').textContent = GR.sheetsConfigured
      ? (usersLoaded ? 'Cuentas compartidas desde Google Sheets. La contraseña y sus hashes no se muestran aquí.' : 'Actualiza la lista para cargar las cuentas de la tienda.')
      : 'Estas cuentas solo están guardadas en este navegador. Configura Google Sheets para compartirlas entre dispositivos.';
    $('#u-table').innerHTML = `
      <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Creado</th><th class="actions"><span class="sr-only">Acciones</span></th></tr></thead>
      <tbody>${list.length ? list.map((u) => {
        const self = u.id === me?.id;
        return `
        <tr>
          <td><div class="t-prod"><span class="avatar sm" aria-hidden="true">${GR.esc(u.nombre.trim()[0].toUpperCase())}</span><span><b>${GR.esc(u.nombre)}${self ? ' <em class="muted">(tú)</em>' : ''}</b><small>${GR.esc(u.email)}</small></span></div></td>
          <td><select data-rol="${u.id}" aria-label="Rol de ${GR.esc(u.nombre)}" ${self ? 'disabled title="No puedes cambiar tu propio rol"' : ''}>
            ${Object.entries(GR.ROLES).map(([k, l]) => `<option value="${k}" ${u.rol === k ? 'selected' : ''}>${l}</option>`).join('')}
          </select></td>
          <td><button type="button" class="pill pill-btn ${u.activo ? 'ok' : ''}" data-toggle="${u.id}" ${self ? 'disabled' : ''} aria-label="${u.activo ? 'Desactivar' : 'Activar'} a ${GR.esc(u.nombre)}">${u.activo ? 'Activo' : 'Inactivo'}</button></td>
          <td>${new Date(u.creado).toLocaleDateString('es-PE')}</td>
          <td class="actions"><button type="button" class="icon-btn danger" data-udel="${u.id}" ${self ? 'disabled' : ''} aria-label="Eliminar a ${GR.esc(u.nombre)}">${GR.icon('trash', 16)}</button></td>
        </tr>`;
      }).join('') : `<tr><td colspan="5" class="muted">${GR.sheetsConfigured && !usersLoaded ? 'Las cuentas aún no se han cargado.' : userRoleFilter && !q ? `No hay cuentas con el rol ${roleName.toLowerCase()}.` : 'No hay usuarios para mostrar.'}</td></tr>`}</tbody>`;
  }

  async function loadUsers() {
    if (!GR.sheetsConfigured) {
      remoteUsers = GR.getUsers();
      usersLoaded = true;
      renderUsers();
      return;
    }
    try {
      const result = await GR.listUsersFromSheets(ensureSheetsWriteKey('consultar las cuentas'));
      if (!result.data || !Array.isArray(result.data.users)) throw new Error('Google Sheets devolvió una lista de usuarios no válida.');
      remoteUsers = result.data.users;
      usersLoaded = true;
      renderStats();
      renderUsers();
    } catch (error) {
      sheetsWriteKey = '';
      GR.toast(`No se pudieron cargar las cuentas: ${error.message}`, 'error');
    }
  }

  async function loadOrders(forceKey = false) {
    if (!GR.sheetsConfigured) {
      remoteOrders = GR.read('pedidos', []);
      ordersLoaded = true;
      renderSales();
      renderStats();
      return;
    }
    try {
      const result = await GR.listOrdersFromSheets(ensureSheetsWriteKey(forceKey ? 'consultar los pedidos remotos' : 'consultar los pedidos'));
      if (!result.data || !Array.isArray(result.data.orders)) throw new Error('Google Sheets devolvió una lista de pedidos no válida.');
      remoteOrders = result.data.orders;
      ordersLoaded = true;
      renderSales();
      renderStats();
    } catch (error) {
      sheetsWriteKey = '';
      GR.toast(`No se pudieron cargar los pedidos: ${error.message}`, 'error');
    }
  }

  async function updateUser(id, change) {
    const users = GR.sheetsConfigured ? remoteUsers : GR.getUsers();
    const cur = users.find((u) => u.id === id);
    if (!cur) return false;
    const losesAdmin = cur.rol === 'admin' && cur.activo
      && (change === 'delete' || (change.rol != null && change.rol !== 'admin') || change.activo === false);
    if (losesAdmin && !adminsLeft(users, id)) { GR.toast('Debe quedar al menos un administrador activo.', 'error'); renderUsers(); return false; }
    if (GR.sheetsConfigured) {
      try {
        const changePayload = change === 'delete' ? { delete: true } : change;
        const result = await GR.updateUserInSheets(ensureSheetsWriteKey('actualizar las cuentas'), id, changePayload);
        if (result.data && result.data.deleted) remoteUsers = remoteUsers.filter((user) => user.id !== id);
        else if (result.data && result.data.user) remoteUsers = remoteUsers.map((user) => user.id === id ? result.data.user : user);
        else throw new Error('Google Sheets no confirmó la actualización del usuario.');
        GR.toast(change === 'delete' ? 'Usuario eliminado.' : 'Usuario actualizado.');
        renderStats(); renderUsers();
        return true;
      } catch (error) {
        sheetsWriteKey = '';
        GR.toast(`No se pudo actualizar el usuario: ${error.message}`, 'error');
        await loadUsers();
        return false;
      }
    }
    GR.saveUsers(change === 'delete' ? users.filter((u) => u.id !== id) : users.map((u) => (u.id === id ? { ...u, ...change } : u)));
    GR.toast(change === 'delete' ? 'Usuario eliminado.' : 'Usuario actualizado.');
    renderStats(); renderUsers();
    return true;
  }
  // Compartido con js/admin-solicitudes.js: aceptar una solicitud cambia el rol de la cuenta.
  GR.adminUsers = {
    all: async () => { if (!usersLoaded) await loadUsers(); return GR.sheetsConfigured ? remoteUsers : GR.getUsers(); },
    update: (id, change) => updateUser(id, change),
  };

  async function createUser() {
    const f = $('#u-form').elements;
    try {
      const user = { nombre: f.nombre.value, email: f.email.value, password: f.password.value, rol: f.rol.value };
      if (GR.sheetsConfigured) {
        if (String(user.password || '').length < 8 || String(user.password || '').length > 64) {
          throw new Error('La contraseña debe tener entre 8 y 64 caracteres.');
        }
        const verifier = await GR.passwordVerifier(user.password);
        const result = await GR.createUserInSheets(ensureSheetsWriteKey('crear usuarios'), {
          ...user,
          ...verifier,
        });
        if (!result.data || !result.data.user) throw new Error('Google Sheets no confirmó la creación del usuario.');
        if (usersLoaded) remoteUsers = [...remoteUsers, result.data.user];
        else await loadUsers();
      } else {
        await GR.createUser(user);
      }
      $('#u-dialog').close();
      GR.toast('Usuario creado.');
      renderStats(); renderUsers();
    } catch (ex) { $('#u-err').textContent = ex.message; $('#u-err').hidden = false; }
  }

  // ── Eventos ────────────────────────────────────────────────────────────
  function renderEvents() {
    const host = $('#event-list');
    if (!host) return;
    const expanded = new Set([...host.querySelectorAll('[data-event-card][open]')].map((card) => card.dataset.eventCard));
    const active = GR.getActiveEvent();
    const connected = GR.sheetsConfigured && GR.sheetsConnected;
    $('#event-mode').value = GR.EVENT_MODE;
    $('#event-manual').innerHTML = GR.EVENT_DEFINITIONS.map((event) => {
      const enabled = GR.EVENTS.some((setting) => setting.id === event.id && setting.enabled);
      return `<option value="${event.id}" ${enabled ? '' : 'disabled'}>${GR.esc(event.name)}${enabled ? '' : ' (pausado)'}</option>`;
    }).join('');
    $('#event-manual').value = GR.MANUAL_EVENT_ID;
    host.innerHTML = GR.EVENT_DEFINITIONS.map((event) => {
      const setting = GR.EVENTS.find((item) => item.id === event.id);
      const enabled = setting ? setting.enabled : true;
      const status = !enabled ? 'Pausado' : active && active.id === event.id
        ? GR.EVENT_MODE === 'manual' ? 'Mostrándose manual' : 'Activo ahora'
        : GR.EVENT_MODE === 'manual' ? 'No seleccionado' : 'Programado';
      return `
        <details class="event-card" data-event-card="${event.id}" ${expanded.has(event.id) ? 'open' : ''}>
          <summary>
            <span class="event-icon" aria-hidden="true">${GR.esc(event.icon)}</span>
            <span class="event-copy"><b>${GR.esc(event.name)}</b><small>${GR.esc(event.schedule)}</small></span>
            <span class="event-status ${enabled ? '' : 'off'}">${status}</span>
          </summary>
          <div class="event-card-body">
            <p>${GR.esc(event.description)}</p>
            <label class="event-toggle">
              <input type="checkbox" data-event-toggle="${event.id}" ${enabled ? 'checked' : ''} ${connected && !eventSyncing ? '' : 'disabled'}>
              <span><b>Habilitar esta temporada</b><small>Disponible para la activación manual o automática.</small></span>
            </label>
          </div>
        </details>`;
    }).join('');
    updateEventsSourceNote();
  }

  async function saveEventSetting(id, enabled) {
    if (!GR.EVENT_DEFINITIONS.some((event) => event.id === id)) return;
    if (!enabled && GR.EVENT_MODE === 'manual' && GR.MANUAL_EVENT_ID === id) {
      GR.toast('Cambia a automático o selecciona otro evento antes de pausar el que se muestra.', 'error');
      renderEvents();
      return;
    }
    const nextEvents = GR.EVENTS.map((event) => event.id === id ? { ...event, enabled } : { ...event });
    await saveEventConfiguration(nextEvents, GR.EVENT_MODE, GR.MANUAL_EVENT_ID);
  }

  async function saveEventConfiguration(events, mode, manualEventId) {
    if (eventSyncing) { renderEvents(); return; }
    if (!GR.sheetsConfigured || !GR.sheetsConnected) {
      GR.toast('Conecta Google Sheets antes de modificar los eventos.', 'error');
      renderEvents();
      return;
    }
    if (mode === 'manual' && !events.some((event) => event.id === manualEventId && event.enabled)) {
      GR.toast('Habilita el evento que quieres mostrar manualmente.', 'error');
      renderEvents();
      return;
    }
    eventSyncing = true;
    updateEventsSourceNote();
    try {
      if (!sheetsWriteKey) {
        const key = window.prompt('Ingresa la clave privada de Google Sheets para guardar los eventos:');
        if (key == null || !key.trim()) throw new Error('Se canceló la sincronización.');
        sheetsWriteKey = key.trim();
      }
      await GR.saveEventsToSheets(sheetsWriteKey, { events, mode, manualEventId });
      GR.toast(mode === 'manual' ? 'El evento ya se muestra para todos los visitantes.' : 'Modo automático guardado.');
    } catch (error) {
      sheetsWriteKey = '';
      GR.toast(`No se pudieron guardar los eventos: ${error.message}`, 'error');
    } finally {
      eventSyncing = false;
      renderEvents();
    }
  }

  // Pestañas que ve el contador (lo relacionado con SUNAT).
  const CONTADOR_TABS = ['facturacion', 'notas-credito', 'notas-debito', 'sunat'];
  function showTab(tab) {
    if (GR.currentUser()?.rol === 'contador' && !CONTADOR_TABS.includes(tab)) tab = 'facturacion';
    document.querySelectorAll('[data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'); });
    document.querySelectorAll('.tab').forEach((section) => { section.hidden = section.id !== `tab-${tab}`; });
    $('#stats').hidden = tab !== 'productos';
    $('#as-title').textContent = ({ productos: 'Catálogo admin', ventas: 'Ventas', categorias: 'Categorías', eventos: 'Eventos', usuarios: 'Usuarios y roles', foros: 'Foros y tutoriales', facturacion: 'Facturación', 'boleta-simple': 'Boleta simple', cotizacion: 'Cotización', 'notas-credito': 'Notas de crédito', 'notas-debito': 'Notas de débito', sunat: 'SUNAT · Enviar comprobantes' })[tab] || 'Panel de empresa';
    if (tab === 'facturacion' && GR.currentUser()?.rol === 'contador') $('#as-title').textContent = 'Comprobantes emitidos';
    if (tab === 'ventas') {
      if (GR.sheetsConfigured) loadOrders();
      else renderSales();
    }
    if (tab === 'categorias') renderCategories();
    if (tab === 'eventos') renderEvents();
    if (tab === 'usuarios') loadUsers();
    document.dispatchEvent(new CustomEvent('grinser:tab', { detail: { tab } }));
    document.body.classList.remove('menu-open');
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    await GR.dataReady;
    if (GR.sheetError) GR.toast('No se pudo cargar Google Sheets; se muestran los datos locales.', 'error');
    catalogRefreshFailed = Boolean(GR.sheetError);
    updateCatalogSourceNote();
    guard();
    // Al iniciar sesión, el catálogo se vuelve a pedir con el token y llegan los precios por rol.
    GR.subscribeCatalogUpdates(() => {
      if (catalogSyncing || !GR.panelRole(GR.currentUser()) || GR.currentUser().rol === 'contador') return;
      products = GR.getProducts();
      renderProductCategoryOptions();
      renderAll();
    });
    window.setInterval(refreshCatalogFromSheets, 15000);
    window.addEventListener('focus', refreshCatalogFromSheets);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshCatalogFromSheets();
    });

    $('#p-q').addEventListener('input', searchProducts);
    $('#p-compat').addEventListener('input', searchProducts);
    $('#p-pager').addEventListener('click', (event) => {
      const button = event.target.closest('[data-product-page]');
      if (button) goToProductPage(productPage + Number(button.dataset.productPage));
    });
    $('#p-pager').addEventListener('change', (event) => {
      if (event.target.id === 'p-page') goToProductPage(Number(event.target.value));
    });
    $('#event-mode').addEventListener('change', () => {
      saveEventConfiguration(GR.EVENTS, $('#event-mode').value, GR.MANUAL_EVENT_ID);
    });
    $('#event-manual').addEventListener('change', () => {
      saveEventConfiguration(GR.EVENTS, 'manual', $('#event-manual').value);
    });
    $('#u-q').addEventListener('input', renderUsers);
    $('#u-roles').addEventListener('click', (e) => {
      const card = e.target.closest('[data-urole]');
      if (!card) return;
      userRoleFilter = card.dataset.urole === userRoleFilter ? '' : card.dataset.urole;
      renderUsers();
    });
    $('#u-refresh').addEventListener('click', loadUsers);
    $('#s-client').addEventListener('input', renderSales);
    $('#s-product').addEventListener('input', renderSales);
    $('#s-status').addEventListener('change', renderSales);
    $('#s-from').addEventListener('change', () => { salesPeriod = 'todo'; renderSales(); });
    $('#s-to').addEventListener('change', () => { salesPeriod = 'todo'; renderSales(); });
    document.querySelectorAll('[data-period]').forEach((button) => button.addEventListener('click', () => {
      salesPeriod = button.dataset.period;
      $('#s-from').value = ''; $('#s-to').value = '';
      renderSales();
    }));
    $('#s-clear').addEventListener('click', () => {
      $('#s-client').value = ''; $('#s-product').value = ''; $('#s-status').value = '';
      $('#s-from').value = ''; $('#s-to').value = ''; salesPeriod = 'todo'; renderSales();
    });
    $('#s-refresh').addEventListener('click', () => {
      products = GR.getProducts();
      if (GR.sheetsConfigured) loadOrders(true);
      else renderSales();
      renderStats();
      renderProducts();
    });
    $('#s-export').addEventListener('click', exportSales);
    $('#s-label').addEventListener('click', openLabelMaker);
    $('#l-form').addEventListener('input', syncLabelMaker);
    $('#l-form').addEventListener('change', syncLabelMaker);
    $('#l-form').addEventListener('submit', (e) => { e.preventDefault(); printLabelMaker(); });
    $('#p-new').addEventListener('click', () => openProduct(null));
    $('#u-new').addEventListener('click', () => { $('#u-form').reset(); $('#u-err').hidden = true; $('#u-dialog').showModal(); });
    $('#c-new').addEventListener('click', () => openCategory(null));
    $('#c-export').addEventListener('click', exportCategories);
    $('#p-reset').addEventListener('click', () => {
      if (!confirm('¿Restablecer el catálogo al de js/productos.js? Se perderán los cambios hechos en este navegador.')) return;
      GR.resetProducts(); products = GR.getProducts(); renderStats(); renderProducts(); GR.toast('Catálogo restablecido.');
    });
    $('#p-form').addEventListener('submit', (e) => { e.preventDefault(); if (!$('#p-save').disabled) saveProduct(); });
    $('#p-cat').addEventListener('change', () => {
      const category = $('#p-cat').value;
      if (category === selectedSpecCategory) return;
      const previousDefaults = new Set((CATEGORY_DEFAULT_SPECS[selectedSpecCategory] || [])
        .map((entry) => (entry.nombre || entry).toLocaleLowerCase('es')));
      specsDraft = specsDraft.filter((spec) =>
        !spec.categoryDefault && !previousDefaults.has(spec.nombre.trim().toLocaleLowerCase('es')));
      selectedSpecCategory = category;
      const garantia = $('#p-form').elements.garantia;
      if (category === 'fotocopiadoras' && !garantia.value.trim()) garantia.value = GR.GARANTIA_FOTOCOPIADORA;
      if (category === 'plotter' && (!garantia.value.trim() || /^garant[ií]a incluida$/i.test(garantia.value.trim()))) garantia.value = GR.GARANTIA_PLOTTER;
      const defaults = CATEGORY_DEFAULT_SPECS[category] || [];
      const existing = new Set(specsDraft.map((spec) => spec.nombre.trim().toLocaleLowerCase('es')));
      const additions = defaults
        .map((entry) => (typeof entry === 'string'
          ? { grupo: entry === 'Tipo de copiadora' ? 'Impresión' : 'Información del producto', nombre: entry }
          : entry))
        .filter(({ nombre }) => !existing.has(nombre.toLocaleLowerCase('es')))
        .map(({ grupo, nombre }) => ({ grupo, nombre, valor: '', categoryDefault: true }));
      specsDraft = [...specsDraft, ...additions];
      renderSpecsDraft();
    });
    $('#pf-gal-btn').addEventListener('click', addGalleryUrl);
    $('#pf-gal-url').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addGalleryUrl(); } });
    $('#pf-image-file-btn').addEventListener('click', () => $('#pf-image-file').click());
    $('#pf-image-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      withImageUpload(async () => {
        const url = await uploadProductImage(file);
        $('#p-form').elements.imagen.value = url;
        updateProductPreview();
        GR.toast('Imagen principal subida.');
      });
      e.target.value = '';
    });
    $('#pf-gal-file-btn').addEventListener('click', () => $('#pf-gal-files').click());
    $('#pf-gal-files').addEventListener('change', (e) => {
      const files = [...e.target.files];
      e.target.value = '';
      if (!files.length) return;
      withImageUpload(async () => {
        const available = 8 - galleryDraft.length;
        if (files.length > available) GR.toast(`Solo puedes agregar ${available} imagen(es) más a la galería.`, 'error');
        for (const file of files.slice(0, available)) {
          const url = await uploadProductImage(file);
          if (!galleryDraft.includes(url)) {
            galleryDraft = [...galleryDraft, url];
            renderGalleryDraft();
          }
        }
      });
    });
    $('#pf-spec-btn').addEventListener('click', () => {
      specsDraft = [...specsDraft, { grupo: specsDraft.at(-1)?.grupo || 'Información del producto', nombre: '', valor: '' }];
      renderSpecsDraft();
      $(`[data-spec-i="${specsDraft.length - 1}"][data-spec-k="nombre"]`).focus();
    });
    const updateSpecDraft = (e) => {
      const i = Number(e.target.dataset.specI);
      if (Number.isInteger(i) && specsDraft[i]) specsDraft[i][e.target.dataset.specK] = e.target.value;
    };
    $('#pf-specs').addEventListener('input', updateSpecDraft);
    $('#pf-specs').addEventListener('change', (e) => {
      updateSpecDraft(e);
      const spec = specsDraft[Number(e.target.dataset.specI)];
      if (spec && e.target.dataset.specK === 'valor' && plainText(spec.nombre) === 'modelo') autofillFromModel();
    });
    $('#pf-nombre').addEventListener('change', autofillFromModel);
    $('#p-cat').addEventListener('change', autofillFromModel);
    $('#p-dialog').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.galMove) { galleryDraft = moveItem(galleryDraft, Number(b.dataset.galMove), Number(b.dataset.d)); renderGalleryDraft(); }
      if (b.dataset.galDel) { galleryDraft = galleryDraft.filter((_, k) => k !== Number(b.dataset.galDel)); renderGalleryDraft(); }
      if (b.dataset.specMove) { specsDraft = moveItem(specsDraft, Number(b.dataset.specMove), Number(b.dataset.d)); renderSpecsDraft(); }
      if (b.dataset.specDel) { specsDraft = specsDraft.filter((_, k) => k !== Number(b.dataset.specDel)); renderSpecsDraft(); }
    });
    $('#p-dialog').addEventListener('cancel', (e) => { if (imageUploading) e.preventDefault(); });
    $('#p-form').addEventListener('input', (e) => { if (['precio', 'precio_oferta', 'imagen', 'marca'].includes(e.target.name)) updateProductPreview(); });
    $('#u-form').addEventListener('submit', (e) => { e.preventDefault(); createUser(); });
    $('#c-form').addEventListener('submit', (e) => { e.preventDefault(); saveCategory(); });
    $('#stock-form').addEventListener('submit', (e) => { e.preventDefault(); saveStockMovement(); });
    $('#stock-form').addEventListener('input', updateStockPreview);
    $('#stock-form').addEventListener('change', updateStockPreview);

    document.addEventListener('click', (e) => {
      const t = e.target.closest('button, [data-menu-close]');
      if (!t) return;
      if (t.dataset.tab) showTab(t.dataset.tab);
      if (t.dataset.stock) openStock(t.dataset.stock);
      if (t.dataset.edit) openProduct(t.dataset.edit);
      if (t.dataset.categoryEdit) openCategory(t.dataset.categoryEdit);
      if (t.dataset.categoryDelete) deleteCategory(t.dataset.categoryDelete);
      if (t.dataset.printLabel) {
        printOrderLabel(t.dataset.printLabel, t.dataset.labelBranded !== 'false', t.dataset.labelFragile === 'true');
      }
      if (t.dataset.orderToggle) {
        const detail = document.getElementById(`order-detail-${t.dataset.orderToggle}`);
        if (detail) {
          detail.hidden = !detail.hidden;
          document.querySelectorAll('#s-table [data-order-toggle]').forEach((button) => {
            if (button.dataset.orderToggle === t.dataset.orderToggle) button.setAttribute('aria-expanded', !detail.hidden);
          });
        }
      }
      if (t.dataset.del) deleteProduct(t.dataset.del);
      if (t.dataset.toggle) { const u = (GR.sheetsConfigured ? remoteUsers : GR.getUsers()).find((x) => x.id === t.dataset.toggle); if (u) updateUser(u.id, { activo: !u.activo }); }
      if (t.dataset.udel) { const u = (GR.sheetsConfigured ? remoteUsers : GR.getUsers()).find((x) => x.id === t.dataset.udel); if (u && confirm(`¿Eliminar la cuenta de ${u.nombre}?`)) updateUser(u.id, 'delete'); }
      if (t.hasAttribute('data-dlg-close')) t.closest('dialog').close();
      if (t.hasAttribute('data-menu')) document.body.classList.toggle('menu-open');
      if (t.hasAttribute('data-menu-close')) document.body.classList.remove('menu-open');
      if (t.hasAttribute('data-login')) GR.openAuth('login', { modo: 'empresa', onSuccess: guard });
      if (t.hasAttribute('data-logout')) { GR.logout(); location.href = GR.appPath('index.html'); }
    });
    document.addEventListener('change', (e) => {
      if (e.target.dataset.eventToggle) saveEventSetting(e.target.dataset.eventToggle, e.target.checked);
      if (e.target.dataset.rol) updateUser(e.target.dataset.rol, { rol: e.target.value });
      if (e.target.dataset.orderStatus) updateOrderStatus(e.target.dataset.orderStatus, e.target.value);
    });
    // Si la sesión cambia en otra pestaña, se vuelve a validar el acceso.
    window.addEventListener('storage', () => {
      const categories = GR.read('categorias', null);
      if (!GR.sheetsConnected && Array.isArray(categories)) GR.CATEGORIAS = categories;
      if (guard()) {
        renderAll();
      }
    });
  });
})();
