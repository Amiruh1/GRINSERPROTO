'use strict';
// Grinser · panel de empresa: facturación electrónica (boletas, facturas, guías de remisión)
// y consulta de RUC/DNI. Todo pasa por el Apps Script, que guarda los tokens de Nubefact y de la consulta.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const IGV = 0.18;
  const TYPES = {
    boleta: { label: 'Boleta', serie: 'B001', docs: [['DNI', 'DNI'], ['CE', 'Carnet de extranjería'], ['VARIOS', 'Sin documento (clientes varios)']] },
    factura: { label: 'Factura', serie: 'F001', docs: [['RUC', 'RUC']] },
    guia: { label: 'Guía de remisión', serie: 'T001', docs: [['RUC', 'RUC'], ['DNI', 'DNI'], ['CE', 'Carnet de extranjería']] },
  };
  const UNITS = [['NIU', 'Unidad'], ['ZZ', 'Servicio'], ['KGM', 'Kg'], ['PK', 'Paquete'], ['BX', 'Caja']];
  const STATUS = { aceptada: 'Aceptada', observada: 'Observada', pendiente: 'Pendiente', por_enviar: 'Por enviar', rechazada: 'Rechazada por SUNAT', anulada: 'Anulada', anulando: 'Baja en proceso' };
  const DOC_LABELS = { boleta: 'Boleta', factura: 'Factura', guia: 'Guía de remisión', nota_credito: 'Nota de crédito', nota_debito: 'Nota de débito', baja: 'Comunicación de baja' };
  const docLabel = (tipo) => DOC_LABELS[tipo] || tipo;
  // Tipos de pago: [clave, texto, parte que queda pendiente (0 = contado, 1 = todo a plazo)].
  const PAYMENTS = [
    ['efectivo', 'Efectivo', 0], ['transferencia', 'Transferencia', 0], ['deposito', 'Depósito', 0],
    ['credito', 'Crédito', 1], ['cheque_diferido', 'Cheque diferido', 1], ['letra', 'Letra', 1],
    ['adelanto_50', 'Adelanto 50%', 0.5], ['nota_credito', 'Nota de crédito', 0], ['visa', 'Visa', 0],
    ['mastercard', 'Mastercard', 0], ['contado', 'Contado', 0], ['contraentrega', 'Contraentrega', 0], ['yape', 'YAPE', 0],
  ];
  const payment = (key) => PAYMENTS.find(([id]) => id === key);

  let type = 'boleta';
  let priceRole = 'cliente'; // lista de precios: cliente, tecnico o distribuidor. Solo se usa en el panel, no se envía ni se imprime.
  let lines = [];
  let history = [];
  let historyLoaded = false;
  let clientPhone = ''; // teléfono del pedido de la tienda, para «Enviar por WhatsApp»
  let docFilter = ''; // RUC o DNI buscado en «Buscar comprobantes» ('' = todos)
  let historyLoading = false;
  let busy = false;
  let arrival = null; // punto de llegada de la guía: dirección, departamento, provincia, distrito y ubigeo
  let prefs = GR.read('facturacion_prefs', {}) || {};

  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  const safeUrl = (url) => (/^https:\/\//i.test(String(url || '')) ? String(url) : '');
  const form = () => $('#b-form');
  const field = (name) => form().elements[name];

  function savePrefs(change) {
    prefs = { ...prefs, ...change };
    GR.write('facturacion_prefs', prefs);
  }

  // El contador solo ve y descarga: lee la lista con su sesión (sin clave) y no puede emitir ni enviar nada.
  const isContador = () => GR.currentUser()?.rol === 'contador';
  const LIST_PURPOSE = 'consultar los comprobantes';

  function adminKey(purpose) {
    if (!GR.sheetsConfigured) throw new Error('Conecta Google Sheets para usar la facturación electrónica.');
    if (isContador()) {
      if (purpose === LIST_PURPOSE) return '';
      throw new Error('Tu cuenta de contador solo puede ver y descargar comprobantes.');
    }
    return GR.adminKey(purpose);
  }

  function handleError(error, prefix) {
    if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    GR.toast(`${prefix}: ${error.message}`, 'error');
  }

  // ── Tipo de documento ──
  function setType(next) {
    if (isContador()) next = 'consulta';
    type = next;
    document.querySelectorAll('[data-bill-type]').forEach((button) => {
      const on = button.dataset.billType === next;
      button.classList.toggle('on', on);
      button.setAttribute('aria-selected', on);
    });
    const isLookup = next === 'consulta';
    // La tabla «Comprobantes emitidos» solo se muestra en «Buscar comprobantes».
    $('#b-lookup-panel').hidden = !isLookup;
    $('#b-history-panel').hidden = !isLookup;
    form().hidden = isLookup;
    $('#b-issued').hidden = true;
    if (isLookup) {
      if (!historyLoaded && GR.sheetsConfigured) loadHistory();
      $('#b-lookup-num').focus();
      return;
    }

    const config = TYPES[next];
    field('serie').value = (prefs.series && prefs.series[next]) || config.serie;
    const current = field('docTipo').value;
    field('docTipo').innerHTML = config.docs.map(([value, label]) => `<option value="${value}">${GR.esc(label)}</option>`).join('');
    if (config.docs.some(([value]) => value === current)) field('docTipo').value = current;
    $('#b-client-title').textContent = next === 'guia' ? 'Destinatario' : 'Cliente';
    $('#b-name-label').firstChild.textContent = next === 'factura' ? 'Razón social' : 'Nombre o razón social';
    form().querySelectorAll('[data-b-sale]').forEach((el) => { el.hidden = next === 'guia'; });
    $('#b-guide').hidden = next !== 'guia';
    if (next === 'guia') {
      if (!field('partida_direccion').value) field('partida_direccion').value = prefs.partida_direccion || GR.EMPRESA.direccion || '';
      if (!field('partida_ubigeo').value) field('partida_ubigeo').value = prefs.partida_ubigeo || '150101';
      if (!field('fecha_traslado').value) field('fecha_traslado').value = today();
      if (!field('transportista_ruc').value && prefs.transportista_ruc) {
        field('transportista_ruc').value = prefs.transportista_ruc;
        field('transportista_nombre').value = prefs.transportista_nombre || '';
      }
    }
    $('#b-submit span').textContent = `Emitir ${config.label.toLowerCase()}`;
    $('#b-err').hidden = true;
    syncDocInput();
    renderLines();
    syncPago();
  }

  function syncDocInput() {
    const doc = field('docTipo').value;
    const input = field('docNumero');
    const none = doc === 'VARIOS';
    input.disabled = none;
    $('#b-doc-search').disabled = none || doc === 'CE';
    input.maxLength = doc === 'RUC' ? 11 : doc === 'DNI' ? 8 : 12;
    input.inputMode = doc === 'CE' ? 'text' : 'numeric';
    input.placeholder = doc === 'RUC' ? '11 dígitos' : doc === 'DNI' ? '8 dígitos' : doc === 'CE' ? 'Número del carnet' : '';
    if (none) input.value = '';
  }

  // ── Precios en dólares (el documento se emite en soles) ──
  let usd; // se crea al cargar la página

  // ── Precio según el rol (C, T, D) ──
  // Misma regla que la tienda: se cobra el precio especial solo si es menor que el precio público.
  function priceFor(product, role = priceRole) {
    const special = GR.toRolePrice(product[GR.ROLE_PRICE_FIELD[role]]);
    const base = GR.precioPublico(product);
    return special != null && special < base ? special : base;
  }

  // ── Kit de tóner (4 colores del mismo modelo) ──
  const kit = GR.crearKitToner({ box: '#b-kit', getLines: () => lines, enabled: () => type !== 'guia', onChange: () => renderLines() });

  function syncPriceRole() {
    document.querySelectorAll('[data-price-role]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.priceRole === priceRole));
    });
  }

  function setPriceRole(next) {
    if (next === priceRole) return;
    if (next !== 'cliente' && !GR.rolePricesEditable()) {
      GR.toast('No se pudieron cargar los precios de técnico y distribuidor: cierra sesión y vuelve a ingresar al panel.', 'error');
      return;
    }
    const catalog = GR.getProducts();
    let kept = 0;
    // Devuelve false si se mantuvo el precio: un precio escrito a mano (o acordado en el pedido) no se reemplaza.
    const change = (line) => {
      const product = line.productId && catalog.find((p) => p.id === line.productId);
      if (!product) return true;
      if (line.precio !== '' && Number(line.precio) !== Number(priceFor(product))) return false;
      line.precio = priceFor(product, next);
      delete line.usd;
      return true;
    };
    lines.forEach((line) => { if (!kit.reprice(line, change)) kept += 1; });
    priceRole = next;
    syncPriceRole();
    renderLines();
    if ($('#b-prod-q').value.trim()) renderProductResults();
    if (kept) GR.toast(`Se mantuvo el precio modificado de ${kept} producto${kept === 1 ? '' : 's'}.`);
  }

  // ── Productos que se lleva ──
  // Búsqueda flexible: «im c6000», «c6000» o «ricoh imc 6000» encuentran «RICOH IM C6000».
  const searchProducts = (query) => GR.buscarProductos(query, { limit: 15, soloActivos: false });
  // Productos marcados con la casilla (se mantienen aunque cambies la búsqueda, hasta «Agregar»).
  let picked = [];

  function renderProductResults() {
    const query = $('#b-prod-q').value;
    const results = searchProducts(query);
    const list = $('#b-prod-results');
    list.hidden = !query.trim() && !picked.length;
    const count = picked.length;
    list.innerHTML = (results.length
      ? results.map((p) => `<li><label class="bill-prod-opt${picked.includes(p.id) ? ' on' : ''}">
          <input type="checkbox" data-bill-pick="${GR.esc(p.id)}"${picked.includes(p.id) ? ' checked' : ''} aria-label="Seleccionar ${GR.esc(p.nombre)}">
          <span><b>${GR.esc(p.nombre)}</b><small>${GR.esc(p.sku || p.id)} · ${GR.esc(p.marca || 'sin marca')} · Stock: ${Number(p.stock) || 0}</small></span>
          <em>${usd.money(priceFor(p))}</em></label></li>`).join('')
      : query.trim() ? '<li class="muted bill-prod-empty">No hay productos parecidos. Usa «Línea libre» para escribirlo.</li>' : '')
      + `<li class="bill-prod-foot">
          <span>${count ? `${count} seleccionado${count === 1 ? '' : 's'}` : 'Marca los productos que se lleva'}</span>
          ${count ? '<button type="button" class="btn btn-sm" data-bill-pick-clear>Quitar selección</button>' : ''}
          <button type="button" class="btn btn-sm btn-primary" data-bill-add-picked${count ? '' : ' disabled'}>Agregar${count ? ` ${count}` : ''}</button>
        </li>`;
  }

  function togglePick(id, on) {
    picked = on ? [...new Set([...picked, id])] : picked.filter((item) => item !== id);
    renderProductResults();
  }

  function addProducts(ids) {
    const catalog = GR.getProducts();
    const noStock = [];
    ids.forEach((id) => {
      const p = catalog.find((item) => item.id === id);
      if (!p) return;
      const existing = lines.find((line) => line.productId === id);
      if (existing) existing.cantidad = round2(Number(existing.cantidad || 0) + 1);
      else lines.push({ key: GR.uid('ln'), productId: p.id, codigo: p.sku || p.id, descripcion: p.nombre, garantia: GR.garantiaDe(p), cantidad: 1, precio: priceFor(p), unidad: 'NIU' });
      if (Number(p.stock) <= 0) noStock.push(p.nombre);
    });
    if (noStock.length) GR.toast(noStock.length === 1 ? `«${noStock[0]}» figura sin stock en el catálogo.` : `${noStock.length} productos figuran sin stock en el catálogo.`, 'error');
    picked = [];
    $('#b-prod-q').value = '';
    $('#b-prod-results').hidden = true;
    renderLines();
  }
  const addProduct = (id) => addProducts([id]);

  function addFreeLine() {
    lines.push({ key: GR.uid('ln'), productId: '', codigo: '', descripcion: '', cantidad: 1, precio: '', unidad: type === 'boleta' || type === 'factura' ? 'ZZ' : 'NIU' });
    renderLines();
    const inputs = document.querySelectorAll('#b-lines [data-line-k="descripcion"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }

  function lineAmounts(line) {
    const total = round2(Number(line.precio || 0) * Number(line.cantidad || 0));
    const subtotal = round2(total / (1 + IGV));
    return { total, subtotal, igv: round2(total - subtotal) };
  }

  function renderLines() {
    kit.sync();
    const guide = type === 'guia';
    $('#b-lines').innerHTML = `
      <thead><tr><th>Producto</th><th>Unidad</th><th class="num">Cant.</th>${guide ? '' : '<th class="num">P. unit. (con IGV)</th><th class="num">Importe</th>'}<th></th></tr></thead>
      <tbody>${lines.length ? lines.map((line, i) => `
        <tr data-line="${line.key}">
          <td><input class="bill-cell bill-desc" data-line-k="descripcion" value="${GR.esc(line.descripcion)}" maxlength="250" placeholder="Descripción" aria-label="Descripción de la línea ${i + 1}">
            <input class="bill-cell bill-code" data-line-k="codigo" value="${GR.esc(line.codigo)}" maxlength="30" placeholder="Código (opcional)" aria-label="Código de la línea ${i + 1}">
            ${!guide && GR.lineaConExtras(line) ? GR.camposExtraLinea(line, i) : ''}</td>
          <td><select class="bill-cell" data-line-k="unidad" aria-label="Unidad de la línea ${i + 1}">${UNITS.map(([value, label]) => `<option value="${value}"${line.unidad === value ? ' selected' : ''}>${label}</option>`).join('')}</select></td>
          <td class="num"><input class="bill-cell bill-num" data-line-k="cantidad" type="number" min="0.01" step="any" value="${GR.esc(line.cantidad)}" aria-label="Cantidad de la línea ${i + 1}"></td>
          ${guide ? '' : `<td class="num"><input class="bill-cell bill-num" data-line-k="precio" type="number" min="0.01" step="0.01" value="${GR.esc(usd.mostrar(line))}" aria-label="Precio unitario de la línea ${i + 1}"></td>
          <td class="num" data-line-total>${usd.importe(line)}</td>`}
          <td class="actions"><button type="button" class="icon-btn danger" data-line-remove="${line.key}" aria-label="Quitar línea ${i + 1}">${GR.icon('trash', 16)}</button></td>
        </tr>`).join('') : `<tr><td colspan="${guide ? 4 : 6}" class="muted center">Busca un producto del catálogo o agrega una línea libre.</td></tr>`}</tbody>`;
    renderTotals();
  }

  function totals() {
    return lines.reduce((sum, line) => {
      const a = lineAmounts(line);
      return { gravada: round2(sum.gravada + a.subtotal), igv: round2(sum.igv + a.igv), total: round2(sum.total + a.total) };
    }, { gravada: 0, igv: 0, total: 0 });
  }

  // ── Tipo de pago, días y vencimiento ──
  const pendingRate = () => (type === 'guia' ? 0 : (payment(field('pago').value) || [0, 0, 0])[2]);
  const addDays = (iso, days) => {
    const date = new Date(`${iso}T12:00:00`);
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString('en-CA');
  };
  const daysBetween = (from, to) => Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000);

  function syncDueDate() {
    const days = Math.max(1, Math.round(Number(field('dias').value) || 0));
    if (field('fecha').value && days) field('vencimiento').value = addDays(field('fecha').value, days);
  }

  function syncPago() {
    const credit = pendingRate() > 0;
    form().querySelectorAll('[data-b-credit]').forEach((el) => { el.hidden = !credit; });
    if (credit && !field('vencimiento').value) syncDueDate();
    renderPending();
  }

  function renderPending() {
    const rate = pendingRate();
    if (!rate) return;
    const total = totals().total;
    const pending = round2(total * rate);
    $('#b-pending').textContent = GR.money(pending);
    const due = field('vencimiento').value ? new Date(`${field('vencimiento').value}T12:00:00`).toLocaleDateString('es-PE') : '—';
    $('#b-pending-note').textContent = rate < 1
      ? `Paga ${GR.money(round2(total - pending))} ahora; el resto vence el ${due}.`
      : `Todo el importe vence el ${due}.`;
  }

  function renderTotals() {
    renderPending();
    if (type === 'guia') {
      const units = lines.reduce((sum, line) => sum + Number(line.cantidad || 0), 0);
      $('#b-totals').innerHTML = `<div><dt>Productos</dt><dd>${lines.length}</dd></div><div class="grand"><dt>Unidades a trasladar</dt><dd>${round2(units)}</dd></div>`;
      return;
    }
    const t = totals();
    $('#b-totals').innerHTML = `${usd.fila()}<div><dt>Op. gravada</dt><dd>${GR.money(t.gravada)}</dd></div><div><dt>IGV (18 %)</dt><dd>${GR.money(t.igv)}</dd></div><div class="grand"><dt>Total</dt><dd>${GR.money(t.total)}</dd></div>`;
  }

  // ── Consulta de RUC / DNI ──
  async function lookup(numero) {
    const clean = String(numero || '').replace(/\D/g, '');
    if (clean.length !== 8 && clean.length !== 11) throw new Error('Escribe un RUC de 11 dígitos o un DNI de 8 dígitos.');
    const result = await GR.consultarDocumento(adminKey('consultar RUC/DNI'), clean);
    if (!result.data || !result.data.nombre) throw new Error('No se encontraron datos.');
    return result.data;
  }

  function statusText(data) {
    if (data.tipo !== 'RUC') return '';
    return [data.estado, data.condicion].filter(Boolean).join(' · ');
  }

  function isRucOk(data) {
    return data.tipo !== 'RUC' || ((!data.estado || /^activo$/i.test(data.estado)) && (!data.condicion || /^habido$/i.test(data.condicion)));
  }

  async function lookupClient() {
    const button = $('#b-doc-search');
    const status = $('#b-doc-status');
    button.disabled = true;
    try {
      const data = await lookup(field('docNumero').value);
      field('nombre').value = data.nombre;
      if (data.direccion) { field('direccion').value = data.direccion; field('direccion').dataset.auto = '1'; }
      if (type === 'guia' && data.direccion && !field('llegada_direccion').value) {
        arrival.llenar(data.direccion, data.ubigeo);
      }
      const text = statusText(data);
      status.hidden = !text;
      status.className = `bill-doc-status ${isRucOk(data) ? 'ok' : 'warn'}`;
      status.textContent = text ? `SUNAT: ${text}${isRucOk(data) ? '' : ' — revisa antes de emitir una factura.'}` : '';
    } catch (error) {
      handleError(error, 'No se pudo consultar');
    } finally {
      button.disabled = false;
    }
  }

  async function lookupCarrier() {
    const button = $('#b-carrier-search');
    button.disabled = true;
    try {
      const data = await lookup(field('transportista_ruc').value);
      if (data.tipo !== 'RUC') throw new Error('El transportista debe identificarse con RUC.');
      field('transportista_nombre').value = data.nombre;
    } catch (error) {
      handleError(error, 'No se pudo consultar');
    } finally {
      button.disabled = false;
    }
  }

  // ── Buscar comprobantes por RUC / DNI del cliente (filtra la tabla «Comprobantes emitidos») ──

  function renderDocFilterSummary() {
    const box = $('#b-lookup-result');
    if (!docFilter) { box.innerHTML = ''; return; }
    const found = history.filter((item) => String(item.cliente?.numero || '') === docFilter);
    const label = docFilter.length === 11 ? 'RUC' : 'DNI';
    const name = found.find((item) => item.cliente?.nombre)?.cliente.nombre || '';
    box.innerHTML = `
      <div class="bill-person">
        <span class="bill-person-icon">${GR.icon(docFilter.length === 11 ? 'briefcase' : 'user', 22)}</span>
        <div>
          <small>${label} ${GR.esc(docFilter)}</small>
          <b>${name ? GR.esc(name) : 'Sin comprobantes emitidos'}</b>
          <span>${!historyLoaded ? 'Cargando comprobantes…' : found.length ? `${found.length} comprobante${found.length === 1 ? '' : 's'} emitido${found.length === 1 ? '' : 's'} a este cliente.` : `No hay comprobantes emitidos a este ${label}.`}</span>
        </div>
      </div>
      <div class="bill-person-actions"><button type="button" class="btn btn-sm" data-clear-doc-filter>Ver todos los comprobantes</button></div>`;
  }

  function runLookupPanel() {
    const clean = String($('#b-lookup-num').value || '').replace(/\D/g, '');
    $('#b-lookup-num').value = clean;
    if (clean && clean.length !== 8 && clean.length !== 11) {
      $('#b-lookup-result').innerHTML = '<p class="err">Escribe un RUC de 11 dígitos o un DNI de 8 dígitos.</p>';
      return;
    }
    docFilter = clean;
    if (!historyLoaded && GR.sheetsConfigured) loadHistory();
    renderHistory();
  }

  function clearDocFilter() {
    docFilter = '';
    $('#b-lookup-num').value = '';
    renderHistory();
    $('#b-lookup-num').focus();
  }

  // ── Clientes con historial: al escribir el nombre se sugieren los que ya tienen comprobantes ──
  const plainName = (text) => String(text == null ? '' : text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  /** Un cliente por documento (con los datos de su comprobante más reciente), solo de los tipos que admite el documento actual. */
  function knownClients() {
    const allowed = (TYPES[type]?.docs || []).map(([value]) => value);
    const map = new Map();
    history.forEach((item) => {
      const c = item.cliente;
      const numero = String(c?.numero || '').trim();
      if (!numero || !String(c.nombre || '').trim()) return;
      const tipo = c.tipo || (numero.length === 11 ? 'RUC' : 'DNI');
      if (tipo === 'VARIOS' || !allowed.includes(tipo)) return;
      const key = `${tipo}:${numero}`;
      const fecha = String(item.fecha || '');
      const prev = map.get(key);
      if (!prev) { map.set(key, { key, tipo, numero, nombre: c.nombre.trim(), direccion: c.direccion || '', email: c.email || '', fecha, count: 1 }); return; }
      prev.count += 1;
      const newer = fecha >= prev.fecha;
      if (newer) { prev.fecha = fecha; prev.nombre = c.nombre.trim(); }
      // La dirección y el correo se toman del más reciente que los tenga.
      if (c.direccion && (newer || !prev.direccion)) prev.direccion = c.direccion;
      if (c.email && (newer || !prev.email)) prev.email = c.email;
    });
    return [...map.values()];
  }

  function searchClients(query) {
    const q = plainName(query).trim();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/);
    return knownClients()
      .map((client) => ({ client, text: plainName(`${client.nombre} ${client.numero}`) }))
      .filter(({ text }) => tokens.every((token) => text.includes(token)))
      .sort((a, b) => Number(b.text.startsWith(q)) - Number(a.text.startsWith(q)) || b.client.count - a.client.count || b.client.fecha.localeCompare(a.client.fecha))
      .slice(0, 8)
      .map(({ client }) => client);
  }

  function renderClientResults() {
    const list = $('#b-client-results');
    const query = field('nombre').value;
    const results = searchClients(query);
    if (!results.length) {
      // Mientras carga el historial se avisa; si no hay coincidencias, no se muestra nada (es un cliente nuevo).
      list.hidden = !(query.trim().length >= 2 && !historyLoaded && GR.sheetsConfigured);
      list.innerHTML = list.hidden ? '' : '<li class="muted bill-prod-empty">Cargando clientes con historial…</li>';
      return;
    }
    list.hidden = false;
    list.innerHTML = results.map((c) => `<li><button type="button" role="option" data-client-pick="${GR.esc(c.key)}">
        <span><b>${GR.esc(c.nombre)}</b><small>${GR.esc(c.tipo)} ${GR.esc(c.numero)}${c.direccion ? ` · ${GR.esc(c.direccion)}` : ''}</small></span>
        <em class="bill-client-count">${c.count} comprobante${c.count === 1 ? '' : 's'}</em></button></li>`).join('');
  }

  function pickClient(key) {
    const client = knownClients().find((c) => c.key === key);
    $('#b-client-results').hidden = true;
    if (!client) return;
    setClient({ ...client, whatsapp: clientPhone });
    if (type === 'guia' && client.direccion && !field('llegada_direccion').value) arrival.llenar(client.direccion);
    field('direccion').focus();
  }

  function setClient({ tipo, numero = '', nombre = '', direccion = '', email = '', whatsapp = '' }) {
    if ([...field('docTipo').options].some((option) => option.value === tipo)) field('docTipo').value = tipo;
    syncDocInput();
    if (!field('docNumero').disabled) field('docNumero').value = numero;
    field('nombre').value = nombre;
    field('direccion').value = direccion;
    field('email').value = email;
    clientPhone = whatsapp; // se ofrece en «Enviar por WhatsApp» al emitir
    $('#b-doc-status').hidden = true;
  }

  // ── Desde un pedido de la tienda ──
  function findOrder(id) {
    return (GR.adminOrders() || []).find((order) => String(order.id) === String(id));
  }

  function orderAddress(order) {
    const d = order.direccion || {};
    if (typeof d === 'string') return d;
    return [d.direccion_linea1, d.distrito, d.provincia, d.departamento].filter(Boolean).join(', ');
  }

  function fillFromOrder(order, nextType) {
    const receipt = order.comprobante || {};
    const isInvoice = (receipt.tipo || order.tipo_comprobante) === 'factura' && (receipt.ruc || order.ruc);
    setType(nextType || (isInvoice ? 'factura' : 'boleta'));
    field('pedido').value = order.id;
    const address = orderAddress(order);
    if (isInvoice) {
      setClient({ tipo: 'RUC', numero: receipt.ruc || order.ruc, nombre: receipt.razon_social || order.razon_social || '', direccion: type === 'factura' ? '' : address, email: order.email || '', whatsapp: orderPhone(order) });
    } else {
      const dni = order.cliente?.dni || order.dni || '';
      setClient({ tipo: dni ? 'DNI' : (type === 'guia' ? 'DNI' : 'VARIOS'), numero: dni, nombre: order.nombre || order.cliente?.nombre || '', direccion: address, email: order.email || '', whatsapp: orderPhone(order) });
    }
    const catalog = GR.getProducts();
    kit.reset();
    lines = (order.items || []).filter((item) => item.nombre || item.id).map((item) => {
      const product = catalog.find((p) => p.id === item.id);
      return {
        key: GR.uid('ln'),
        productId: item.id || '',
        codigo: product?.sku || item.id || '',
        descripcion: item.nombre || product?.nombre || '',
        garantia: GR.garantiaDe(product),
        cantidad: Number(item.cantidad) || 1,
        precio: Number(item.precio) || (product ? priceFor(product) : ''),
        unidad: 'NIU',
      };
    });
    if (/yape/i.test(order.pago?.metodo || '')) field('pago').value = 'yape';
    syncPago();
    if (type === 'guia') {
      arrival.llenar(address);
    }
    renderLines();
    if (isInvoice && type === 'factura') GR.toast('Busca el RUC para completar la dirección fiscal.');
  }

  // ── Emitir ──
  function collect() {
    const f = form().elements;
    const data = {
      tipo: type,
      serie: f.serie.value.trim().toUpperCase(),
      fecha: f.fecha.value,
      pedido: f.pedido.value.trim(),
      pago: f.pago.value,
      dias: Number(f.dias.value) || 0,
      vencimiento: f.vencimiento.value,
      // El equivalente en dólares va primero para que no se corte; el comprobante sigue en soles.
      observaciones: [type !== 'guia' && usd.nota() ? `Equivale a ${usd.nota()}` : '', f.observaciones.value.trim()].filter(Boolean).join(' · ').slice(0, 500),
      cliente: {
        tipo: f.docTipo.value,
        numero: f.docNumero.value.trim(),
        nombre: f.nombre.value.trim(),
        direccion: f.direccion.value.trim(),
        email: f.email.value.trim(), // solo se imprime en el comprobante; Nubefact no le escribe al cliente
      },
      items: lines.map((line) => ({
        productId: String(line.productId || '').trim(),
        codigo: String(line.codigo || '').trim(),
        // Factura y boleta: la serie, el contador y la garantía van al final de la descripción.
        descripcion: type === 'guia' ? String(line.descripcion || '').trim() : GR.descripcionConExtras(line, ' - '),
        cantidad: Number(line.cantidad),
        precio: Number(line.precio),
        unidad: line.unidad,
      })),
    };
    if (type === 'guia') {
      data.guia = {
        motivo: f.motivo.value,
        fecha_traslado: f.fecha_traslado.value,
        peso: Number(f.peso.value),
        bultos: Number(f.bultos.value),
        partida_direccion: f.partida_direccion.value.trim(),
        partida_ubigeo: f.partida_ubigeo.value.trim(),
        llegada_direccion: f.llegada_direccion.value.trim(),
        llegada_ubigeo: f.llegada_ubigeo.value.trim(),
        transporte: f.transporte.value,
        transportista_ruc: f.transportista_ruc.value.trim(),
        transportista_nombre: f.transportista_nombre.value.trim(),
        placa: f.placa.value.trim(),
        conductor_dni: f.conductor_dni.value.trim(),
        conductor_nombre: f.conductor_nombre.value.trim(),
        conductor_apellidos: f.conductor_apellidos.value.trim(),
        licencia: f.licencia.value.trim(),
      };
    }
    return data;
  }

  function validate(data) {
    const letter = { boleta: 'B', factura: 'F', guia: 'T' }[type];
    if (!new RegExp(`^${letter}[A-Z0-9]{3}$`).test(data.serie)) return [`La serie debe empezar con ${letter} y tener 4 caracteres (ej. ${letter}001).`, 'serie'];
    const c = data.cliente;
    if (c.tipo === 'RUC' && !/^(10|15|16|17|20)\d{9}$/.test(c.numero)) return ['Escribe un RUC válido de 11 dígitos.', 'docNumero'];
    if (c.tipo === 'DNI' && !/^\d{8}$/.test(c.numero)) return ['El DNI debe tener 8 dígitos.', 'docNumero'];
    if (c.tipo !== 'VARIOS' && c.nombre.length < 3) return ['Escribe el nombre o la razón social (puedes usar «Buscar»).', 'nombre'];
    if (type === 'factura' && c.direccion.length < 5) return ['La factura necesita la dirección fiscal del cliente.', 'direccion'];
    if (type !== 'guia' && !payment(data.pago)) return ['Elige el tipo de pago.', 'pago'];
    if (pendingRate() > 0 && !(data.vencimiento > data.fecha)) return ['El vencimiento debe ser posterior a la fecha de emisión.', 'vencimiento'];
    if (!data.items.length) return ['Agrega al menos un producto.', null];
    const bad = data.items.findIndex((item) => item.descripcion.length < 2 || !(item.cantidad > 0) || (type !== 'guia' && !(item.precio > 0)));
    if (bad >= 0) return [`Revisa la línea ${bad + 1}: descripción, cantidad${type === 'guia' ? '' : ' y precio'}.`, null];
    const long = data.items.findIndex((item) => item.descripcion.length > 250);
    if (long >= 0) return [`La descripción de la línea ${long + 1} con la serie, el contador y la garantía pasa de 250 caracteres (tiene ${data.items[long].descripcion.length}). Acórtala.`, null];
    if (type === 'boleta' && c.tipo === 'VARIOS' && totals().total >= 700) return ['Para boletas desde S/ 700 SUNAT exige el DNI del cliente.', 'docTipo'];
    if (type === 'guia') {
      const g = data.guia;
      if (!(g.peso > 0)) return ['Indica el peso bruto total en kg.', 'peso'];
      if (!/^\d{6}$/.test(g.partida_ubigeo)) return ['El ubigeo de partida debe tener 6 dígitos.', 'partida_ubigeo'];
      if (g.llegada_direccion.length < 5) return ['Indica el punto de llegada.', 'llegada_direccion'];
      if (!/^\d{6}$/.test(g.llegada_ubigeo)) return ['Elige el departamento, la provincia y el distrito de llegada.', 'llegada_departamento'];
      if (g.transporte === 'publico' && !/^(10|15|16|17|20)\d{9}$/.test(g.transportista_ruc)) return ['Indica el RUC del transportista.', 'transportista_ruc'];
      if (g.transporte === 'publico' && g.transportista_nombre.length < 3) return ['Indica la razón social del transportista.', 'transportista_nombre'];
      if (g.transporte === 'privado' && g.placa.replace(/[^A-Za-z0-9]/g, '').length < 5) return ['Indica la placa del vehículo.', 'placa'];
      if (g.transporte === 'privado' && !/^\d{8}$/.test(g.conductor_dni)) return ['El DNI del conductor debe tener 8 dígitos.', 'conductor_dni'];
      if (g.transporte === 'privado' && (g.conductor_nombre.length < 2 || g.conductor_apellidos.length < 2)) return ['Indica nombres y apellidos del conductor.', 'conductor_nombre'];
      if (g.transporte === 'privado' && g.licencia.length < 5) return ['Indica la licencia de conducir.', 'licencia'];
    }
    return null;
  }

  function setBusy(next) {
    busy = next;
    const button = $('#b-submit');
    button.disabled = next;
    button.querySelector('span').textContent = next ? 'Enviando a SUNAT…' : `Emitir ${TYPES[type].label.toLowerCase()}`;
  }

  async function submit() {
    if (busy) return;
    const err = $('#b-err');
    err.hidden = true;
    const data = collect();
    const problem = validate(data);
    if (problem) {
      err.textContent = problem[0];
      err.hidden = false;
      GR.sound('error');
      if (problem[1]) field(problem[1])?.focus();
      return;
    }
    const who = data.cliente.tipo === 'VARIOS' ? 'clientes varios' : `${data.cliente.nombre} (${data.cliente.tipo} ${data.cliente.numero})`;
    const amount = type === 'guia' ? `${data.items.length} producto(s)` : `${GR.money(totals().total)}${usd.texto()} (${payment(data.pago)[1]})`;
    if (!confirm(`¿Emitir ${TYPES[type].label.toLowerCase()} serie ${data.serie} por ${amount} a nombre de ${who}?${type === 'guia' && data.guia.transporte === 'm1l' ? '\n\nTransporte: se declara a SUNAT que la mercadería va en auto o moto.' : ''}\n\nSe enviará a SUNAT y ya no se podrá borrar; solo anular con una nota de crédito o una comunicación de baja.`)) return;

    let key;
    try { key = adminKey('emitir comprobantes'); } catch (error) { return GR.toast(error.message, 'error'); }
    setBusy(true);
    try {
      const result = await GR.emitirComprobante(key, data);
      const invoice = result.data;
      savePrefs({
        series: { ...(prefs.series || {}), [type]: data.serie },
        ...(type === 'guia' ? {
          partida_direccion: data.guia.partida_direccion,
          partida_ubigeo: data.guia.partida_ubigeo,
          ...(data.guia.transporte === 'publico' ? { transportista_ruc: data.guia.transportista_ruc, transportista_nombre: data.guia.transportista_nombre } : {}),
        } : {}),
      });
      history = [invoice, ...history.filter((item) => item.id !== invoice.id)];
      renderHistory();
      showIssued(invoice, data);
      if (type === 'boleta' || type === 'factura') GR.refreshCatalog().catch(() => {});
      if (invoice.estado === 'por_enviar') {
        GR.sound('error');
        GR.toast(`${invoice.id} se guardó, pero no llegó a Nubefact. Reenvíalo desde SUNAT → Enviar comprobantes.`, 'error');
      } else if (invoice.estado === 'rechazada') {
        GR.sound('error');
        GR.toast(`SUNAT rechazó ${invoice.id}. Revisa el detalle.`, 'error');
      } else {
        GR.sound('ok');
        GR.toast(`${TYPES[invoice.tipo].label} ${invoice.id} emitida.`);
      }
    } catch (error) {
      GR.sound('error');
      err.textContent = kit.explain(error.message);
      err.hidden = false;
      if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    } finally {
      setBusy(false);
    }
  }

  // ── Enviar el comprobante por WhatsApp ──
  // WhatsApp no deja adjuntar archivos desde un enlace: se descarga el PDF de Grinser para adjuntarlo en el chat.
  const orderPhone = (order) => String(order.cliente?.telefono || order.telefono || order.direccion?.telefono_contacto || '');
  /** Número para wa.me (51 + 9 dígitos) o '' si no es un celular peruano válido. */
  function waNumber(value) {
    const digits = String(value || '').replace(/\D/g, '');
    if (/^9\d{8}$/.test(digits)) return `51${digits}`;
    if (/^519\d{8}$/.test(digits)) return digits;
    return '';
  }
  function waMessage(invoice) {
    const label = TYPES[invoice.tipo]?.label || docLabel(invoice.tipo);
    return [
      `Hola${invoice.cliente?.nombre ? ` ${invoice.cliente.nombre}` : ''}, te saludamos de Grinser.`,
      `Te enviamos tu ${label.toLowerCase()} ${invoice.id}${invoice.tipo === 'guia' ? '' : ` por ${GR.money(invoice.total)}`}.`,
      `Te adjunto tu ${label.toLowerCase()} en PDF.`,
      '¡Gracias por tu compra!',
    ].join('\n\n');
  }
  /** Abre WhatsApp con el mensaje. Sin número, WhatsApp deja elegir el contacto. */
  function sendWhatsApp(invoice, phone) {
    const number = phone == null ? '' : waNumber(phone);
    if (phone && !number) { GR.toast('Escribe un celular de 9 dígitos que empiece con 9.', 'error'); return false; }
    const waUrl = `https://wa.me/${number}?text=${encodeURIComponent(waMessage(invoice))}`;
    // La pestaña de WhatsApp se abre ya (si se abriera después de generar el PDF, el navegador la bloquearía) y se dirige al chat al terminar.
    const tab = window.open('', '_blank');
    downloadPdf(invoice).finally(() => {
      if (tab && !tab.closed) tab.location.href = waUrl;
      else window.open(waUrl, '_blank', 'noopener');
    });
    return true;
  }

  /** Descarga el comprobante en PDF con el diseño de Grinser (p. ej. F0012232_MARS.A.C.pdf). */
  let pdfBusy = false;
  async function downloadPdf(invoice) {
    if (pdfBusy) return null;
    pdfBusy = true;
    GR.toast('Generando el PDF del comprobante…');
    try {
      const filename = await GR.descargarComprobantePdf(invoice);
      GR.toast(`PDF descargado: ${filename}. Adjúntalo en el chat de WhatsApp.`);
      return filename;
    } catch (error) {
      GR.toast(`No se pudo generar el PDF: ${error.message}`, 'error');
      return null;
    } finally {
      pdfBusy = false;
    }
  }

  let lastIssued = null;
  function showIssued(invoice, data) {
    lastIssued = { invoice, data, whatsapp: clientPhone };
    const xml = safeUrl(invoice.xml);
    const box = $('#b-issued');
    box.hidden = false;
    const rejected = invoice.estado === 'rechazada';
    const queued = invoice.estado === 'por_enviar';
    box.innerHTML = `
      <div class="bill-issued-head">
        <span class="bill-person-icon ${rejected ? 'bad' : queued ? 'warn' : 'ok'}">${GR.icon(rejected ? 'x' : queued ? 'clock' : 'check', 22)}</span>
        <div><small>${GR.esc(TYPES[invoice.tipo].label)} ${rejected ? 'rechazada por SUNAT' : queued ? 'guardada · pendiente de enviar' : 'emitida'}</small><b>${GR.esc(invoice.id)}</b>
          <span>${GR.esc(invoice.cliente.nombre)}${invoice.tipo === 'guia' ? '' : ` · ${GR.money(invoice.total)}`}</span>
          <em class="bill-badge ${GR.esc(invoice.estado)}">${GR.esc(STATUS[invoice.estado] || invoice.estado)}${invoice.descripcion ? ` · ${GR.esc(invoice.descripcion)}` : ''}</em></div>
      </div>
      ${invoice.tipo !== 'baja' ? `<form class="bill-wa" id="b-wa-form" novalidate>
        <label>Número de WhatsApp del cliente<input id="b-wa-num" type="tel" inputmode="numeric" maxlength="15" placeholder="Ej. 987 654 321" value="${GR.esc(lastIssued.whatsapp)}" autocomplete="off"></label>
        <button type="submit" class="btn btn-wa btn-sm">${GR.waIcon(16)} Enviar por WhatsApp</button>
        <small class="muted">Se abre WhatsApp con el mensaje y se descarga ${GR.esc(GR.nombreArchivoComprobante(invoice))} para que lo adjuntes en el chat.</small>
      </form>` : ''}
      <div class="bill-person-actions">
        <button type="button" class="btn btn-primary btn-sm" data-print-issued>${GR.icon('printer', 15)} Imprimir comprobante</button>
        ${invoice.tipo !== 'baja' ? `<button type="button" class="btn btn-sm" data-pdf-issued>${GR.icon('download', 15)} Descargar PDF</button>` : ''}
        ${xml ? `<a class="btn btn-sm" href="${GR.esc(xml)}" target="_blank" rel="noopener">${GR.icon('download', 15)} XML</a>` : ''}
        ${invoice.tipo !== 'guia' ? `<button type="button" class="btn btn-sm" data-issued-guide>${GR.icon('truck', 15)} Emitir guía para esta venta</button>` : ''}
        <button type="button" class="btn btn-sm" data-issued-new>${GR.icon('plus', 15)} Nuevo comprobante</button>
      </div>`;
    form().hidden = true;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function guideFromIssued() {
    if (!lastIssued) return;
    const { data, invoice } = lastIssued;
    setType('guia');
    setClient({ ...data.cliente, tipo: data.cliente.tipo === 'VARIOS' ? 'DNI' : data.cliente.tipo, whatsapp: lastIssued.whatsapp });
    field('pedido').value = data.pedido || '';
    field('observaciones').value = `Comprobante relacionado: ${invoice.id}`;
    if (data.cliente.direccion) arrival.llenar(data.cliente.direccion);
    // La guía solo traslada bienes: los servicios (unidad ZZ) no viajan.
    lines = data.items.filter((item) => item.unidad !== 'ZZ').map((item) => ({ key: GR.uid('ln'), productId: '', ...item }));
    renderLines();
    if (lines.length < data.items.length) GR.toast('Se quitaron los servicios: la guía solo lleva bienes.');
  }

  /** Vacía los datos del cliente (número, nombre, dirección y correo). */
  function clearClient() {
    ['docNumero', 'nombre', 'direccion', 'email'].forEach((name) => { field(name).value = ''; });
    clientPhone = '';
    delete field('direccion').dataset.auto;
    $('#b-doc-status').hidden = true;
  }

  function clearForm(keepHeader = true) {
    const serie = field('serie').value;
    const fecha = field('fecha').value;
    const guide = ['partida_direccion', 'partida_ubigeo', 'transportista_ruc', 'transportista_nombre'].map((name) => [name, field(name).value]);
    form().reset();
    arrival.set('');
    clientPhone = '';
    delete field('direccion').dataset.auto;
    if (keepHeader) {
      field('serie').value = serie;
      field('fecha').value = fecha || today();
      guide.forEach(([name, value]) => { field(name).value = value; });
    }
    lines = [];
    picked = [];
    kit.reset();
    priceRole = 'cliente';
    syncPriceRole();
    usd.reset();
    $('#b-doc-status').hidden = true;
    $('#b-err').hidden = true;
    form().hidden = false;
    $('#b-issued').hidden = true;
    setType(type);
    syncTransport();
  }

  function syncTransport() {
    const mode = form().elements.transporte.value;
    form().querySelectorAll('[data-b-transport]').forEach((el) => { el.hidden = el.dataset.bTransport !== mode; });
  }

  // ── Historial ──
  async function loadHistory(force = false) {
    if (!GR.sheetsConfigured || historyLoading || (historyLoaded && !force)) return;
    historyLoading = true;
    try {
      const result = await GR.listarComprobantes(adminKey(LIST_PURPOSE));
      history = Array.isArray(result.data?.comprobantes) ? result.data.comprobantes : [];
      historyLoaded = true;
      renderHistory();
      if (document.activeElement === field('nombre')) renderClientResults();
    } catch (error) {
      handleError(error, 'No se pudo cargar el historial');
    } finally {
      historyLoading = false;
    }
  }

  // Un comprobante con baja registrada se muestra anulado aunque su fila en la hoja aún no lo diga:
  // «anulada» si SUNAT ya aceptó la baja, «anulando» si la baja sigue en proceso.
  const isVoid = (item) => item.estado === 'anulada' || item.estado === 'anulando';
  function markVoided() {
    const bajas = new Map(history.filter((item) => item.tipo === 'baja').map((item) => [item.ref, item.estado]));
    history.forEach((item) => {
      if (item.tipo === 'baja') return;
      const real = item.estadoReal || item.estado;
      const baja = bajas.get(item.id);
      item.estadoReal = real;
      if (real === 'anulada' || baja === 'aceptada' || baja === 'observada') item.estado = 'anulada';
      else item.estado = baja === 'pendiente' ? 'anulando' : real;
    });
  }

  function renderHistory() {
    markVoided();
    const q = ($('#b-h-q').value || '').trim().toLowerCase();
    const tipo = $('#b-h-tipo').value;
    const list = history.filter((item) => (!tipo || item.tipo === tipo)
      && (!docFilter || String(item.cliente?.numero || '') === docFilter)
      && (!q || `${item.id} ${item.cliente?.nombre} ${item.cliente?.numero} ${item.pedido}`.toLowerCase().includes(q)));
    renderDocFilterSummary();
    $('#b-history').innerHTML = `
      <thead><tr><th>Comprobante</th><th>Fecha</th><th>Cliente</th><th class="num">Total</th><th>SUNAT</th><th></th></tr></thead>
      <tbody>${list.length ? list.map((item) => {
        const xml = safeUrl(item.xml);
        const date = item.fecha ? new Date(item.fecha) : null;
        return `<tr class="${isVoid(item) ? 'bill-void' : ''}">
          <td><b>${GR.esc(item.id)}</b><br><small class="muted">${GR.esc(docLabel(item.tipo))}${item.ref ? ` · modifica ${GR.esc(item.ref)}` : ''}${item.pedido ? ` · Pedido ${GR.esc(item.pedido)}` : ''}</small></td>
          <td>${date && !isNaN(date) ? date.toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td>
          <td><b>${GR.esc(item.cliente?.nombre || '—')}</b><br><small class="muted">${GR.esc(item.cliente?.tipo === 'VARIOS' ? 'Sin documento' : `${item.cliente?.tipo || ''} ${item.cliente?.numero || ''}`)}</small></td>
          <td class="num">${item.tipo === 'guia' ? '—' : GR.money(item.total)}</td>
          <td><span class="bill-badge ${GR.esc(item.estado)}" title="${GR.esc(item.descripcion || '')}">${GR.esc(STATUS[item.estado] || item.estado)}</span></td>
          <td class="actions">${isVoid(item) ? '' : `
            ${item.tipo !== 'baja' ? `<button type="button" class="icon-btn" data-print="${GR.esc(item.id)}" aria-label="Imprimir ${GR.esc(item.id)}" title="Imprimir con el diseño de Grinser">${GR.icon('printer', 16)}</button>` : ''}
            ${item.tipo !== 'baja' ? `<button type="button" class="icon-btn" data-pdf-download="${GR.esc(item.id)}" aria-label="Descargar ${GR.esc(item.id)} en PDF" title="Descargar PDF (diseño Grinser)">${GR.icon('file', 16)}</button>` : ''}
            ${item.tipo !== 'baja' ? `<button type="button" class="icon-btn" data-wa-send="${GR.esc(item.id)}" aria-label="Enviar ${GR.esc(item.id)} por WhatsApp" title="Enviar por WhatsApp (descarga el PDF para adjuntarlo)">${GR.waIcon(16)}</button>` : ''}
            ${xml ? `<a class="icon-btn" href="${GR.esc(xml)}" target="_blank" rel="noopener" aria-label="XML de ${GR.esc(item.id)}" title="XML">${GR.icon('download', 16)}</a>` : ''}
            ${item.estado !== 'aceptada' ? `<button type="button" class="icon-btn" data-bill-status="${GR.esc(item.id)}" aria-label="Consultar estado de ${GR.esc(item.id)} en SUNAT" title="Consultar estado en SUNAT">${GR.icon('refresh', 16)}</button>` : ''}
            ${historyActions(item)}`}
          </td></tr>`;
      }).join('') : `<tr><td colspan="6" class="muted center">${!GR.sheetsConfigured ? 'Conecta Google Sheets para ver los comprobantes.' : historyLoaded ? 'No hay comprobantes para estos filtros.' : 'Cargando comprobantes…'}</td></tr>`}</tbody>`;
    renderSunat();
    renderAllNotes();
  }

  // Envía (si quedó «por enviar») o consulta en SUNAT un comprobante. Devuelve el comprobante actualizado.
  async function sendOrQuery(id) {
    const result = await GR.enviarComprobante(adminKey('enviar comprobantes a SUNAT'), id);
    history = history.map((item) => (item.id === id ? result.data : item));
    return result.data;
  }

  async function refreshStatus(id, button) {
    button.disabled = true;
    try {
      const invoice = await sendOrQuery(id);
      renderHistory();
      const fine = invoice.estado === 'aceptada' || invoice.estado === 'anulada';
      GR.sound(fine ? 'ok' : 'error');
      GR.toast(`${id}: ${STATUS[invoice.estado] || invoice.estado}${invoice.estado === 'rechazada' && invoice.descripcion ? ` · ${invoice.descripcion}` : ''}.`, fine ? 'ok' : 'error');
    } catch (error) {
      GR.sound('error');
      button.disabled = false;
      handleError(error, `No se pudo procesar ${id}`);
    }
  }

  // ── Notas de crédito, notas de débito y bajas ──
  const CREDIT_REASONS = [[1, 'Anulación de la operación'], [2, 'Anulación por error en el RUC'], [6, 'Devolución total'], [7, 'Devolución por ítem'], [9, 'Disminución en el valor'], [10, 'Otros conceptos']];
  const DEBIT_REASONS = [[1, 'Intereses por mora'], [2, 'Aumento en el valor'], [3, 'Penalidades / otros conceptos']];
  const FULL_CREDIT = [1, 2, 6];
  const BAJA_DAYS = 7;
  // Notas: solo sobre comprobantes que SUNAT ya aceptó (Nubefact rechaza las demás). Baja: también si sigue en proceso.
  const NOTE_OK = ['aceptada', 'observada'];
  const SENT = ['aceptada', 'pendiente', 'observada'];
  let noteMode = null; // { kind: 'nota_credito' | 'nota_debito' | 'baja', ref }
  let noteLines = [];
  const noteField = (name) => $('#n-form').elements[name];
  const daysSince = (iso) => (Date.now() - new Date(iso).getTime()) / 86400000;
  const noteFull = () => noteMode?.kind === 'nota_credito' && FULL_CREDIT.includes(Number(noteField('motivo_codigo').value));
  const credited = (ref) => history.filter((item) => item.tipo === 'nota_credito' && item.ref === ref.id && item.estado !== 'anulada')
    .reduce((sum, item) => sum + Number(item.total || 0), 0);

  function historyActions(item) {
    if (!SENT.includes(item.estado)) return '';
    const id = GR.esc(item.id);
    if (item.tipo === 'factura' || item.tipo === 'boleta') {
      return `${NOTE_OK.includes(item.estado) ? `<button type="button" class="btn btn-sm" data-note="nota_credito" data-note-ref="${id}" title="Emitir nota de crédito">N. crédito</button>
        <button type="button" class="btn btn-sm" data-note="nota_debito" data-note-ref="${id}" title="Emitir nota de débito">N. débito</button>` : ''}
        <button type="button" class="btn btn-sm danger-text" data-note="baja" data-note-ref="${id}" title="Anular ante SUNAT (comunicación de baja)">Anular</button>`;
    }
    if (item.tipo === 'nota_credito' || item.tipo === 'nota_debito') {
      return `<button type="button" class="btn btn-sm danger-text" data-note="baja" data-note-ref="${id}" title="Anular ante SUNAT (comunicación de baja)">Anular</button>`;
    }
    return '';
  }

  function openNote(kind, refId) {
    const ref = history.find((item) => item.id === refId);
    if (!ref) return GR.toast('No se encontró el comprobante. Actualiza el historial.', 'error');
    noteMode = { kind, ref };
    const isBaja = kind === 'baja';
    $('#n-title').textContent = isBaja ? `Anular ${ref.id}` : `${docLabel(kind)} sobre ${ref.id}`;
    $('#n-ref').innerHTML = `<b>${GR.esc(docLabel(ref.tipo))} ${GR.esc(ref.id)}</b><span>${GR.esc(ref.cliente?.nombre || '—')} · ${GR.money(ref.total)}</span>`
      + (kind === 'nota_credito' && credited(ref) ? `<small>Ya acreditado con notas de crédito: ${GR.money(credited(ref))}</small>` : '');
    $('#n-form').reset();
    $('#n-err').hidden = true;
    $('#n-dialog').querySelectorAll('[data-n-note]').forEach((el) => { el.hidden = isBaja; });
    $('#n-reason-label').textContent = isBaja ? 'Motivo de la baja' : 'Sustento (se imprime en la nota)';
    noteField('motivo').placeholder = isBaja ? 'Ej. Error en los datos del comprobante' : 'Ej. El cliente devolvió el producto';
    const late = isBaja && daysSince(ref.fecha) > BAJA_DAYS;
    $('#n-hint').innerHTML = isBaja
      ? (late
        ? `Han pasado más de ${BAJA_DAYS} días desde la emisión: SUNAT ya no acepta la baja. Emite una <b>nota de crédito</b> por «Anulación de la operación».`
        : `La baja anula ${GR.esc(ref.id)} ante SUNAT y no se puede revertir. SUNAT la acepta hasta ${BAJA_DAYS} días después de la emisión.`)
      : `La nota se emite a nombre de ${GR.esc(ref.cliente?.nombre || 'el cliente')} y modifica ${GR.esc(ref.id)}.`;
    $('#n-hint').classList.toggle('warn', late);
    $('#n-submit').disabled = late;
    $('#n-submit').textContent = isBaja ? 'Anular comprobante' : `Emitir ${docLabel(kind).toLowerCase()}`;
    if (!isBaja) {
      const reasons = kind === 'nota_credito' ? CREDIT_REASONS : DEBIT_REASONS;
      noteField('motivo_codigo').innerHTML = reasons.map(([code, label]) => `<option value="${code}">${GR.esc(label)}</option>`).join('');
      noteField('serie').value = (prefs.series && prefs.series[`${kind}_${ref.tipo}`]) || ref.serie;
      noteField('fecha').value = today();
      noteLines = kind === 'nota_credito'
        ? refLines(ref)
        : [{ key: GR.uid('ln'), codigo: '', descripcion: 'Intereses por mora', cantidad: 1, precio: '', unidad: 'ZZ' }];
      renderNoteLines();
    }
    $('#n-dialog').showModal();
    noteField('motivo').focus();
  }

  const refLines = (ref) => (ref.items || []).map((item) => ({ key: GR.uid('ln'), productId: item.productId || '', codigo: item.codigo || '', descripcion: item.descripcion, cantidad: item.cantidad, precio: item.precio, unidad: item.unidad || 'NIU' }));

  function renderNoteLines() {
    const locked = noteFull();
    $('#n-lines').innerHTML = `
      <thead><tr><th>Descripción</th><th class="num">Cant.</th><th class="num">P. unit. (con IGV)</th><th class="num">Importe</th><th></th></tr></thead>
      <tbody>${noteLines.length ? noteLines.map((line, i) => `
        <tr data-nline="${line.key}">
          <td><input class="bill-cell" data-nline-k="descripcion" value="${GR.esc(line.descripcion)}" maxlength="250" ${locked ? 'readonly' : ''} aria-label="Descripción ${i + 1}"></td>
          <td class="num"><input class="bill-cell bill-num" data-nline-k="cantidad" type="number" min="0.01" step="any" value="${GR.esc(line.cantidad)}" ${locked ? 'readonly' : ''} aria-label="Cantidad ${i + 1}"></td>
          <td class="num"><input class="bill-cell bill-num" data-nline-k="precio" type="number" min="0.01" step="0.01" value="${GR.esc(line.precio)}" ${locked ? 'readonly' : ''} aria-label="Precio ${i + 1}"></td>
          <td class="num" data-nline-total>${GR.money(lineAmounts(line).total)}</td>
          <td class="actions">${locked ? '' : `<button type="button" class="icon-btn danger" data-nline-remove="${line.key}" aria-label="Quitar línea ${i + 1}">${GR.icon('trash', 16)}</button>`}</td>
        </tr>`).join('') : '<tr><td colspan="5" class="muted center">Agrega una línea.</td></tr>'}</tbody>`;
    $('#n-line-add').hidden = locked;
    renderNoteTotals();
  }

  function noteTotals() {
    return noteLines.reduce((sum, line) => {
      const a = lineAmounts(line);
      return { gravada: round2(sum.gravada + a.subtotal), igv: round2(sum.igv + a.igv), total: round2(sum.total + a.total) };
    }, { gravada: 0, igv: 0, total: 0 });
  }

  function renderNoteTotals() {
    const t = noteTotals();
    $('#n-totals').innerHTML = `<div><dt>Op. gravada</dt><dd>${GR.money(t.gravada)}</dd></div><div><dt>IGV (18 %)</dt><dd>${GR.money(t.igv)}</dd></div><div class="grand"><dt>Total</dt><dd>${GR.money(t.total)}</dd></div>`;
  }

  async function submitNote() {
    if (!noteMode || busy) return;
    const { kind, ref } = noteMode;
    const err = $('#n-err');
    const fail = (message, name) => { err.textContent = message; err.hidden = false; GR.sound('error'); if (name) noteField(name)?.focus(); };
    err.hidden = true;
    const motivo = noteField('motivo').value.trim();
    if (motivo.length < 5) return fail('Describe el motivo (mínimo 5 caracteres).', 'motivo');
    let data;
    if (kind === 'baja') {
      data = { ref: ref.id, motivo };
      if (!confirm(`¿Anular ${ref.id} (${GR.money(ref.total)}) ante SUNAT?\n\nMotivo: ${motivo}\n\nNo se puede revertir.`)) return;
    } else {
      const letter = ref.tipo === 'factura' ? 'F' : 'B';
      const serie = noteField('serie').value.trim().toUpperCase();
      if (!new RegExp(`^${letter}[A-Z0-9]{3}$`).test(serie)) return fail(`La serie debe empezar con ${letter} y tener 4 caracteres.`, 'serie');
      const items = noteLines.map((line) => ({ productId: String(line.productId || ''), codigo: String(line.codigo || ''), descripcion: String(line.descripcion || '').trim(), cantidad: Number(line.cantidad), precio: Number(line.precio), unidad: line.unidad || 'NIU' }));
      if (!items.length) return fail('Agrega al menos una línea.');
      const bad = items.findIndex((item) => item.descripcion.length < 2 || !(item.cantidad > 0) || !(item.precio > 0));
      if (bad >= 0) return fail(`Revisa la línea ${bad + 1}: descripción, cantidad y precio.`);
      const total = noteTotals().total;
      if (kind === 'nota_credito' && round2(credited(ref) + total) > round2(ref.total)) {
        return fail(`La nota supera lo que queda por acreditar de ${ref.id} (${GR.money(round2(ref.total - credited(ref)))}).`);
      }
      data = { tipo: kind, ref: ref.id, serie, fecha: noteField('fecha').value, motivo_codigo: Number(noteField('motivo_codigo').value), motivo, items };
      const reason = noteField('motivo_codigo').selectedOptions[0]?.textContent || '';
      if (!confirm(`¿Emitir ${docLabel(kind).toLowerCase()} serie ${serie} por ${GR.money(total)} sobre ${ref.id}?\n\nMotivo: ${reason}\n\nSe enviará a SUNAT.`)) return;
    }
    let key;
    try { key = adminKey(kind === 'baja' ? 'anular comprobantes' : 'emitir notas'); } catch (error) { return GR.toast(error.message, 'error'); }
    busy = true;
    const button = $('#n-submit');
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Enviando a SUNAT…';
    try {
      const result = kind === 'baja' ? await GR.emitirBaja(key, data) : await GR.emitirNota(key, data);
      const doc = result.data;
      if (kind !== 'baja') savePrefs({ series: { ...(prefs.series || {}), [`${kind}_${ref.tipo}`]: data.serie } });
      $('#n-dialog').close();
      history = [doc, ...history.filter((item) => item.id !== doc.id)];
      renderHistory();
      if (doc.estado === 'aceptada' && (kind === 'baja' || (kind === 'nota_credito' && [1, 2, 6, 7].includes(Number(data.motivo_codigo))))) {
        GR.refreshCatalog().catch(() => {});
      }
      GR.sound(doc.estado === 'por_enviar' || doc.estado === 'rechazada' ? 'error' : 'ok');
      if (doc.estado === 'por_enviar') GR.toast(`${doc.id} se guardó, pero no llegó a Nubefact. Reenvíalo desde SUNAT → Enviar comprobantes.`, 'error');
      else if (doc.estado === 'rechazada') GR.toast(`SUNAT rechazó ${doc.id}: ${doc.descripcion || 'revisa el detalle'}.`, 'error');
      else GR.toast(kind === 'baja' ? `Baja de ${ref.id} enviada (${STATUS[doc.estado] || doc.estado}).` : `${docLabel(kind)} ${doc.id} emitida.`);
      loadHistory(true);
    } catch (error) {
      if (kind === 'baja' && /ya (fue|est[aá]) anulad/i.test(error.message)) {
        // Nubefact (o la hoja) confirma que ya estaba anulado: se marca en la lista.
        const voided = history.find((item) => item.id === ref.id);
        if (voided) { voided.estado = 'anulada'; voided.estadoReal = 'anulada'; }
        $('#n-dialog').close();
        renderHistory();
        GR.toast(`${ref.id} ya estaba anulado.`);
        return;
      }
      fail(error.message);
      if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = label;
    }
  }

  // ── Módulos «Notas de Crédito» y «Notas de Débito» (listado + Nueva nota) ──
  // Crédito: anula o corrige una factura/boleta ya emitida. Débito: aumenta su valor.
  const NOTE_TABS = { 'notas-credito': 'nota_credito', 'notas-debito': 'nota_debito' };
  const REF_DOC_NAMES = { 1: 'Factura', 2: 'Boleta' };
  const SUNAT_COLUMN = { aceptada: 'Procesado', anulada: 'Anulada', anulando: 'Baja en proceso', pendiente: 'En proceso', observada: 'Observada', rechazada: 'Rechazada', por_enviar: 'Por enviar' };
  const plain = (text) => String(text == null ? '' : text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const padNumber = (n) => String(n || '').padStart(6, '0');
  const noteDocNumber = (item) => (item.serie && item.numero ? `${item.serie}-${padNumber(item.numero)}` : item.id);
  const noteReason = (item) => item.impresion?.modifica?.motivo || '—';
  function noteRef(item) {
    const m = item.impresion?.modifica;
    if (m && m.serie) return { tipo: REF_DOC_NAMES[m.tipo] || 'Comprobante', numero: `${m.serie}-${padNumber(m.numero)}` };
    return { tipo: item.afecta === 'boleta' ? 'Boleta' : 'Factura', numero: item.ref || '—' };
  }

  function renderNotes(kind) {
    const box = $(`[data-notes="${kind}"]`);
    if (!box) return;
    const q = plain(box.querySelector('[data-note-q]').value).trim();
    const estado = box.querySelector('[data-note-estado]').value;
    const list = history.filter((item) => item.tipo === kind)
      .filter((item) => !estado
        || (estado === 'activo' ? !isVoid(item) : estado === 'anulado' ? isVoid(item) : item.estado === estado))
      .filter((item) => !q || plain(`${item.id} ${noteDocNumber(item)} ${item.cliente?.nombre} ${item.cliente?.numero} ${noteRef(item).numero}`).includes(q));
    const emptyText = !GR.sheetsConfigured ? 'Conecta Google Sheets para ver las notas.'
      : !historyLoaded ? 'Cargando notas…'
      : `No hay notas de ${kind === 'nota_credito' ? 'crédito' : 'débito'} para estos filtros.`;
    box.querySelector('[data-note-table]').innerHTML = `
      <thead><tr><th>Detalle</th><th>Impr.</th><th># Documento</th><th>Motivo</th><th>Cliente</th><th class="num">Total</th><th>Doc. referencia</th><th>Fecha</th><th>Est. Doc</th><th>Est. SUNAT</th><th class="actions">Acciones</th></tr></thead>
      <tbody>${list.length ? list.map((item) => {
        const ref = noteRef(item);
        const id = GR.esc(item.id);
        const void_ = isVoid(item);
        const date = item.fecha ? new Date(item.fecha) : null;
        const xml = safeUrl(item.xml);
        const detail = (item.items || []).length
          ? `<ul>${item.items.map((line) => `<li><span>${GR.esc(line.descripcion)} <small>× ${Number(line.cantidad) || 0}</small></span><b>${GR.money(Number(line.precio || 0) * Number(line.cantidad || 0))}</b></li>`).join('')}</ul>`
          : '<p class="muted">Sin detalle de líneas.</p>';
        return `<tr class="${void_ ? 'bill-void' : ''}">
          <td><button type="button" class="icon-btn order-expand" data-note-toggle="${id}" aria-expanded="false" aria-label="Ver detalle de ${id}">${GR.icon('chevron-down', 16)}</button></td>
          <td>${void_ ? '' : `<button type="button" class="icon-btn" data-print="${id}" aria-label="Imprimir ${id}" title="Imprimir con el diseño de Grinser">${GR.icon('printer', 16)}</button>`}</td>
          <td><b class="${void_ ? 'doc-void' : ''}">${GR.esc(noteDocNumber(item))}</b></td>
          <td>${GR.esc(noteReason(item))}</td>
          <td><b>${GR.esc(item.cliente?.nombre || '—')}</b><br><small class="muted">${GR.esc(item.cliente?.tipo === 'VARIOS' ? 'Sin documento' : `${item.cliente?.tipo || ''} ${item.cliente?.numero || ''}`)}</small></td>
          <td class="num"><b>${GR.money(item.total)}</b></td>
          <td>${GR.esc(ref.tipo)}<br><b>${GR.esc(ref.numero)}</b></td>
          <td>${date && !isNaN(date) ? date.toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td>
          <td><span class="bill-badge ${void_ ? 'anulada' : 'aceptada'}">${void_ ? 'Anulado' : 'Activo'}</span></td>
          <td><span class="bill-badge ${GR.esc(item.estado)}" title="${GR.esc(item.descripcion || '')}">${GR.esc(SUNAT_COLUMN[item.estado] || item.estado)}</span></td>
          <td class="actions">${void_ ? '' : `
            <button type="button" class="icon-btn" data-pdf-download="${id}" aria-label="Descargar ${id} en PDF" title="Descargar PDF (diseño Grinser)">${GR.icon('download', 16)}</button>
            ${item.estado !== 'aceptada' ? `<button type="button" class="icon-btn" data-bill-status="${id}" aria-label="Consultar estado de ${id} en SUNAT" title="Consultar estado en SUNAT">${GR.icon('refresh', 16)}</button>` : ''}
            ${historyActions(item)}`}
          </td></tr>
          <tr class="order-detail-row" id="note-detail-${id}" hidden><td colspan="11"><div class="order-detail">
            <b>Detalle de la nota</b>${detail}
            ${item.motivo ? `<p class="muted"><b>Sustento:</b> ${GR.esc(item.motivo)}</p>` : ''}
            <div class="label-actions">
              ${xml && !void_ ? `<a class="btn btn-sm" href="${GR.esc(xml)}" target="_blank" rel="noopener">${GR.icon('download', 15)} XML</a>` : ''}
            </div>
          </div></td></tr>`;
      }).join('') : `<tr><td colspan="11" class="muted center">${emptyText}</td></tr>`}</tbody>`;
  }
  const renderAllNotes = () => { renderNotes('nota_credito'); renderNotes('nota_debito'); };

  // «Nueva nota»: se elige primero la factura o boleta y luego se abre el formulario de la nota.
  let pickerKind = null;
  function renderNotePicker() {
    if (!pickerKind) return;
    const q = plain($('#np-q').value).trim();
    const eligible = history.filter((item) => (item.tipo === 'factura' || item.tipo === 'boleta') && SENT.includes(item.estado))
      .filter((item) => pickerKind !== 'nota_credito' || round2(credited(item)) < round2(item.total))
      .filter((item) => !q || plain(`${item.id} ${item.cliente?.nombre} ${item.cliente?.numero} ${item.pedido}`).includes(q));
    const shown = eligible.slice(0, 30);
    $('#np-list').innerHTML = `
      <thead><tr><th>Comprobante</th><th>Fecha</th><th>Cliente</th><th class="num">Total</th><th class="actions"></th></tr></thead>
      <tbody>${shown.length ? shown.map((item) => {
        const date = item.fecha ? new Date(item.fecha) : null;
        return `<tr>
          <td><b>${GR.esc(item.id)}</b><br><small class="muted">${GR.esc(docLabel(item.tipo))}</small></td>
          <td>${date && !isNaN(date) ? date.toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td>
          <td><b>${GR.esc(item.cliente?.nombre || '—')}</b><br><small class="muted">${GR.esc(item.cliente?.tipo === 'VARIOS' ? 'Sin documento' : `${item.cliente?.tipo || ''} ${item.cliente?.numero || ''}`)}</small></td>
          <td class="num">${GR.money(item.total)}</td>
          <td class="actions"><button type="button" class="btn btn-sm btn-primary" data-np-pick="${GR.esc(item.id)}">Elegir</button></td>
        </tr>`;
      }).join('') : `<tr><td colspan="5" class="muted center">${!historyLoaded && GR.sheetsConfigured ? 'Cargando comprobantes…' : 'No hay facturas o boletas disponibles para estos filtros.'}</td></tr>`}</tbody>`;
    $('#np-hint').textContent = eligible.length > shown.length
      ? `Se muestran 30 de ${eligible.length}. Escribe el número o el cliente para acotar la búsqueda.`
      : 'Solo aparecen facturas y boletas enviadas a SUNAT (no anuladas).';
  }
  function openNotePicker(kind) {
    pickerKind = kind;
    $('#np-title').textContent = kind === 'nota_credito' ? 'Nueva nota de crédito' : 'Nueva nota de débito';
    $('#np-q').value = '';
    renderNotePicker();
    $('#np-dialog').showModal();
    $('#np-q').focus();
    if (!historyLoaded && GR.sheetsConfigured) loadHistory();
  }

  // ── SUNAT → Enviar comprobantes ──
  const SUNAT_EMPTY = {
    facturas: 'No hay facturas pendientes a enviar.',
    bajas: 'No hay bajas pendientes a enviar.',
    nc: 'No hay notas de crédito pendientes a enviar.',
    nd: 'No hay notas de débito pendientes a enviar.',
    boletas: 'No hay boletas pendientes a enviar.',
    nc_boletas: 'No hay notas de crédito de boletas pendientes a enviar.',
    guias: 'No hay guías pendientes a enviar.',
    consultar: 'No hay comprobantes pendientes a consultar.',
  };

  function sunatGroup(item) {
    if (item.estado === 'por_enviar') {
      if (item.tipo === 'nota_credito') return item.afecta === 'boleta' ? 'nc_boletas' : 'nc';
      return { factura: 'facturas', boleta: 'boletas', guia: 'guias', baja: 'bajas', nota_debito: 'nd' }[item.tipo] || null;
    }
    return item.estado === 'pendiente' || item.estado === 'observada' ? 'consultar' : null;
  }

  function sunatPending() {
    return history.filter((item) => sunatGroup(item));
  }

  function renderSunat() {
    if (!$('#tab-sunat')) return;
    const groups = Object.fromEntries(Object.keys(SUNAT_EMPTY).map((key) => [key, []]));
    sunatPending().forEach((item) => groups[sunatGroup(item)].push(item));
    Object.entries(groups).forEach(([key, list]) => {
      const count = document.querySelector(`[data-sunat-count="${key}"]`);
      count.textContent = list.length;
      count.classList.toggle('has', list.length > 0);
      const action = key === 'consultar' ? 'Consultar' : 'Enviar';
      document.querySelector(`[data-sunat-table="${key}"]`).innerHTML = `
        <thead><tr><th>Comprobante</th><th>Fecha</th><th>Cliente</th><th class="num">Total</th><th>Detalle</th><th></th></tr></thead>
        <tbody>${list.length ? list.map((item) => {
          const date = item.fecha ? new Date(item.fecha) : null;
          return `<tr>
            <td><b>${GR.esc(item.id)}</b><br><small class="muted">${GR.esc(docLabel(item.tipo))}</small></td>
            <td>${date && !isNaN(date) ? date.toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td>
            <td><b>${GR.esc(item.cliente?.nombre || '—')}</b><br><small class="muted">${GR.esc(item.cliente?.tipo === 'VARIOS' ? 'Sin documento' : `${item.cliente?.tipo || ''} ${item.cliente?.numero || ''}`)}</small></td>
            <td class="num">${item.tipo === 'guia' ? '—' : GR.money(item.total)}</td>
            <td><span class="bill-badge ${GR.esc(item.estado)}">${GR.esc(STATUS[item.estado] || item.estado)}</span>${item.descripcion ? `<br><small class="muted">${GR.esc(item.descripcion)}</small>` : ''}</td>
            <td class="actions">
              ${item.tipo !== 'baja' ? `<button type="button" class="icon-btn" data-print="${GR.esc(item.id)}" aria-label="Imprimir ${GR.esc(item.id)}" title="Imprimir con el diseño de Grinser">${GR.icon('printer', 16)}</button>` : ''}
              <button type="button" class="btn btn-sm" data-sunat-send="${GR.esc(item.id)}">${action}</button>
            </td></tr>`;
        }).join('') : `<tr><td colspan="6" class="muted center">${!GR.sheetsConfigured ? 'Conecta Google Sheets para ver los comprobantes.' : historyLoaded ? SUNAT_EMPTY[key] : 'Cargando…'}</td></tr>`}</tbody>`;
    });
  }

  async function sendAll() {
    const pending = sunatPending();
    if (!pending.length) return GR.toast('No hay comprobantes pendientes.');
    const button = $('#sunat-send-all');
    button.disabled = true;
    let ok = 0;
    let failed = 0;
    for (const [index, item] of pending.entries()) {
      button.querySelector('span').textContent = `Procesando ${index + 1} de ${pending.length}…`;
      try {
        const invoice = await sendOrQuery(item.id);
        if (invoice.estado === 'aceptada') ok += 1;
      } catch (error) {
        failed += 1;
        if (/clave de administración|se canceló/i.test(error.message)) { handleError(error, 'Envío detenido'); break; }
      }
    }
    renderHistory();
    button.disabled = false;
    button.querySelector('span').textContent = 'Enviar y consultar todo';
    const left = sunatPending().length;
    GR.sound(failed ? 'error' : 'ok');
    GR.toast(`Listo: ${ok} aceptado(s) por SUNAT${failed ? `, ${failed} con error` : ''}${left ? `, ${left} siguen pendientes` : ''}.`, failed ? 'error' : 'ok');
  }

  function renderOrderOptions() {
    $('#b-orders').innerHTML = (GR.adminOrders() || []).slice(-200).reverse()
      .map((order) => `<option value="${GR.esc(order.id)}">${GR.esc(order.nombre || order.cliente?.nombre || '')} · ${GR.money(order.total)}</option>`).join('');
  }

  function openTab() {
    renderOrderOptions();
    loadHistory();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    await GR.dataReady;
    if (!$('#b-form')) return;
    $('#b-config-note').hidden = GR.sheetsConfigured;
    field('fecha').value = today();
    field('pago').innerHTML = '<option value="">Seleccione pago</option>'
      + PAYMENTS.map(([id, label]) => `<option value="${id}">${GR.esc(label)}</option>`).join('');
    usd = GR.preciosEnDolares({ form: form(), getLines: () => lines, render: renderLines });
    setType('boleta');
    syncTransport();
    renderHistory();

    document.addEventListener('grinser:tab', (event) => {
      if (event.detail.tab === 'facturacion') openTab();
      if (event.detail.tab === 'sunat') { renderSunat(); loadHistory(historyLoaded); }
      if (NOTE_TABS[event.detail.tab]) { renderAllNotes(); loadHistory(historyLoaded); }
    });
    document.querySelectorAll('[data-notes]').forEach((box) => {
      const kind = box.dataset.notes;
      box.querySelector('[data-note-q]').addEventListener('input', () => renderNotes(kind));
      box.querySelector('[data-note-estado]').addEventListener('change', () => renderNotes(kind));
    });
    $('#np-q').addEventListener('input', renderNotePicker);
    $('#sunat-refresh').addEventListener('click', () => loadHistory(true));
    $('#sunat-send-all').addEventListener('click', sendAll);
    $('#n-form').addEventListener('submit', (e) => { e.preventDefault(); submitNote(); });
    noteField('motivo_codigo').addEventListener('change', () => {
      if (noteMode?.kind === 'nota_credito') noteLines = refLines(noteMode.ref);
      renderNoteLines();
    });
    $('#n-line-add').addEventListener('click', () => {
      noteLines.push({ key: GR.uid('ln'), codigo: '', descripcion: '', cantidad: 1, precio: '', unidad: 'ZZ' });
      renderNoteLines();
    });
    $('#n-lines').addEventListener('input', (e) => {
      const key = e.target.dataset.nlineK;
      const row = e.target.closest('[data-nline]');
      const line = row && noteLines.find((item) => item.key === row.dataset.nline);
      if (!key || !line) return;
      line[key] = e.target.value;
      row.querySelector('[data-nline-total]').textContent = GR.money(lineAmounts(line).total);
      renderNoteTotals();
    });

    document.querySelectorAll('[data-bill-type]').forEach((button) => button.addEventListener('click', () => {
      const next = button.dataset.billType;
      if (next !== 'consulta' && $('#b-issued').hidden === false) clearForm();
      // Al pasar a otro tipo de documento (Boleta, Factura, Guía) se limpian los datos del cliente.
      if (next !== 'consulta' && next !== type) clearClient();
      setType(next);
    }));
    // Si se borra el número de documento, se borra también el nombre (y la dirección que trajo la búsqueda).
    field('docNumero').addEventListener('input', () => {
      const numero = field('docNumero').value.trim();
      // Si el número ya tiene comprobantes, se completan el nombre, la dirección y el correo sin consultar SUNAT.
      const known = numero.length >= 8 && knownClients().find((c) => c.numero === numero && c.tipo === field('docTipo').value);
      if (known && !field('nombre').value.trim()) {
        field('nombre').value = known.nombre;
        if (!field('direccion').value.trim() && known.direccion) { field('direccion').value = known.direccion; field('direccion').dataset.auto = '1'; }
        if (!field('email').value.trim() && known.email) field('email').value = known.email;
      }
      if (numero) return;
      field('nombre').value = '';
      if (field('direccion').dataset.auto) { field('direccion').value = ''; delete field('direccion').dataset.auto; }
      $('#b-doc-status').hidden = true;
    });
    field('direccion').addEventListener('input', () => { delete field('direccion').dataset.auto; });
    // Nombre o razón social: sugiere los clientes que ya tienen boletas, facturas o guías emitidas.
    field('nombre').addEventListener('input', renderClientResults);
    field('nombre').addEventListener('focus', () => {
      if (!historyLoaded && GR.sheetsConfigured && !isContador()) loadHistory();
      if (field('nombre').value.trim()) renderClientResults();
    });
    field('nombre').addEventListener('keydown', (e) => {
      const list = $('#b-client-results');
      if (e.key === 'Escape') list.hidden = true;
      if (e.key === 'Enter' && !list.hidden) {
        const first = list.querySelector('[data-client-pick]');
        if (first) { e.preventDefault(); pickClient(first.dataset.clientPick); }
      }
      if (e.key === 'ArrowDown' && !list.hidden) {
        const first = list.querySelector('[data-client-pick]');
        if (first) { e.preventDefault(); first.focus(); }
      }
    });
    $('#b-client-results').addEventListener('keydown', (e) => {
      const items = [...$('#b-client-results').querySelectorAll('[data-client-pick]')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i >= 0 && items[i + 1]) { e.preventDefault(); items[i + 1].focus(); }
      if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (items[i - 1] || field('nombre')).focus(); }
      if (e.key === 'Escape') { $('#b-client-results').hidden = true; field('nombre').focus(); }
    });
    // Se cierra al salir del campo (el clic en una sugerencia no le quita el foco al campo).
    $('#b-client-results').addEventListener('mousedown', (e) => e.preventDefault());
    $('.bill-autocomplete').addEventListener('focusout', (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) $('#b-client-results').hidden = true;
    });
    field('docTipo').addEventListener('change', () => { syncDocInput(); $('#b-doc-status').hidden = true; });
    field('pago').addEventListener('change', syncPago);
    field('dias').addEventListener('input', () => { syncDueDate(); renderPending(); });
    field('fecha').addEventListener('change', () => { if (pendingRate() > 0) { syncDueDate(); renderPending(); } });
    field('vencimiento').addEventListener('change', () => {
      if (field('fecha').value && field('vencimiento').value) field('dias').value = Math.max(0, daysBetween(field('fecha').value, field('vencimiento').value));
      renderPending();
    });
    $('#b-doc-search').addEventListener('click', lookupClient);
    $('#b-carrier-search').addEventListener('click', lookupCarrier);
    arrival = GR.ubigeos.enlazar({
      direccion: field('llegada_direccion'), departamento: field('llegada_departamento'), provincia: field('llegada_provincia'),
      distrito: field('llegada_distrito'), ubigeo: field('llegada_ubigeo'),
    });
    field('docNumero').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lookupClient(); } });
    form().addEventListener('change', (e) => { if (e.target.name === 'transporte') syncTransport(); });
    field('pedido').addEventListener('change', () => {
      const order = findOrder(field('pedido').value.trim());
      if (order && (!lines.length || confirm('¿Reemplazar los productos y el cliente con los datos de este pedido?'))) fillFromOrder(order, type);
    });

    $('#b-prod-q').addEventListener('input', renderProductResults);
    $('#b-prod-q').addEventListener('focus', () => { if (picked.length || $('#b-prod-q').value.trim()) renderProductResults(); });
    $('#b-prod-q').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Con productos marcados, Enter los agrega todos; sin marcar, agrega el primero de la lista.
        if (picked.length) addProducts(picked);
        else {
          const first = searchProducts(e.target.value)[0];
          if (first) addProduct(first.id);
        }
      }
      if (e.key === 'Escape') { e.target.value = ''; $('#b-prod-results').hidden = true; }
    });
    $('#b-prod-results').addEventListener('change', (e) => {
      if (e.target.dataset.billPick) togglePick(e.target.dataset.billPick, e.target.checked);
    });
    $('#b-line-free').addEventListener('click', addFreeLine);

    $('#b-lines').addEventListener('input', (e) => {
      const key = e.target.dataset.lineK;
      const row = e.target.closest('[data-line]');
      const line = row && lines.find((item) => item.key === row.dataset.line);
      if (!key || !line) return;
      if (key === 'precio') usd.escribir(line, e.target.value);
      else line[key] = e.target.value;
      const cell = row.querySelector('[data-line-total]');
      if (cell) cell.textContent = usd.importe(line);
      kit.render();
      renderTotals();
    });

    form().addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    // «Enviar por WhatsApp» del comprobante recién emitido.
    document.addEventListener('submit', (e) => {
      if (e.target.id !== 'b-wa-form') return;
      e.preventDefault();
      if (!lastIssued) return;
      const phone = $('#b-wa-num').value.trim();
      if (!phone) { GR.toast('Escribe el número de WhatsApp del cliente.', 'error'); $('#b-wa-num').focus(); return; }
      if (sendWhatsApp(lastIssued.invoice, phone)) lastIssued.whatsapp = phone;
    });
    $('#b-clear').addEventListener('click', () => { if (!lines.length || confirm('¿Limpiar el formulario?')) clearForm(); });
    $('#b-lookup-form').addEventListener('submit', (e) => { e.preventDefault(); runLookupPanel(); });
    $('#b-history-refresh').addEventListener('click', () => loadHistory(true));
    $('#b-h-q').addEventListener('input', renderHistory);
    $('#b-h-tipo').addEventListener('change', renderHistory);

    document.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) {
        if (!e.target.closest('.bill-product-search')) $('#b-prod-results').hidden = true;
        return;
      }
      if (t.dataset.priceRole) setPriceRole(t.dataset.priceRole);
      if (t.hasAttribute('data-bill-add-picked') && picked.length) addProducts(picked);
      if (t.dataset.clientPick) pickClient(t.dataset.clientPick);
      if (t.hasAttribute('data-bill-pick-clear')) { picked = []; renderProductResults(); $('#b-prod-q').focus(); }
      if (t.dataset.lineRemove) { lines = lines.filter((line) => line.key !== t.dataset.lineRemove); renderLines(); }
      if (t.dataset.billStatus) refreshStatus(t.dataset.billStatus, t);
      if (t.dataset.sunatSend) refreshStatus(t.dataset.sunatSend, t);
      if (t.dataset.note) openNote(t.dataset.note, t.dataset.noteRef);
      if (t.dataset.noteNew) openNotePicker(t.dataset.noteNew);
      if (t.hasAttribute('data-note-refresh')) loadHistory(true);
      if (t.dataset.npPick) { const kind = pickerKind; $('#np-dialog').close(); openNote(kind, t.dataset.npPick); }
      if (t.dataset.noteToggle) {
        const row = document.getElementById(`note-detail-${t.dataset.noteToggle}`);
        if (row) { row.hidden = !row.hidden; t.setAttribute('aria-expanded', String(!row.hidden)); }
      }
      if (t.dataset.waSend) {
        const doc = history.find((item) => item.id === t.dataset.waSend);
        const phone = doc && window.prompt(`Número de WhatsApp del cliente para enviarle ${doc.id}:`, '');
        if (doc && phone != null) sendWhatsApp(doc, phone.trim() || null);
      }
      if (t.dataset.pdfDownload) { const doc = history.find((item) => item.id === t.dataset.pdfDownload); if (doc) downloadPdf(doc); }
      if (t.hasAttribute('data-pdf-issued') && lastIssued) downloadPdf(lastIssued.invoice);
      if (t.dataset.print) { const doc = history.find((item) => item.id === t.dataset.print); if (doc) GR.imprimirComprobante(doc); }
      if (t.hasAttribute('data-print-issued') && lastIssued) GR.imprimirComprobante(lastIssued.invoice);
      if (t.dataset.nlineRemove) { noteLines = noteLines.filter((line) => line.key !== t.dataset.nlineRemove); renderNoteLines(); }
      if (t.hasAttribute('data-clear-doc-filter')) clearDocFilter();
      if (t.hasAttribute('data-issued-guide')) guideFromIssued();
      if (t.hasAttribute('data-issued-new')) clearForm();
      if (t.dataset.billOrder || t.dataset.guideOrder) {
        const order = findOrder(t.dataset.billOrder || t.dataset.guideOrder);
        if (!order) return GR.toast('No se encontró el pedido.', 'error');
        document.querySelector('[data-tab="facturacion"]').click();
        clearForm();
        fillFromOrder(order, t.dataset.guideOrder ? 'guia' : null);
      }
    });
  });
})();
