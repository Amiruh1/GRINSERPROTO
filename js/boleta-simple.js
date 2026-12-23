'use strict';
// Grinser · panel de empresa: «Boleta simple».
// Documento interno de venta con numeración propia (serie + correlativo). NO es un comprobante electrónico
// y no se envía a SUNAT. Se guarda en la pestaña «BoletasSimples» de Google Sheets (vía Apps Script).
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const UNITS = [['NIU', 'Unidad'], ['ZZ', 'Servicio'], ['KGM', 'Kg'], ['PK', 'Paquete'], ['BX', 'Caja']];

  let priceRole = 'cliente'; // lista de precios: cliente, tecnico o distribuidor. Solo se usa en el panel, no se envía ni se imprime.
  let lines = [];
  let history = [];
  let historyLoaded = false;
  let historyLoading = false;
  let busy = false;
  let lastIssued = null;

  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  const form = () => $('#bs-form');
  const field = (name) => form().elements[name];
  const plain = (text) => String(text == null ? '' : text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const newLine = () => ({ key: GR.uid('ln'), productId: '', descripcion: '', unidad: 'NIU', cantidad: 1, precio: '' });
  const lineTotal = (line) => round2(Number(line.cantidad || 0) * Number(line.precio || 0));
  const grandTotal = () => round2(lines.reduce((sum, line) => sum + lineTotal(line), 0));

  function adminKey(purpose) {
    if (!GR.sheetsConfigured) throw new Error('Conecta Google Sheets para usar la boleta simple.');
    return GR.adminKey(purpose);
  }
  function handleError(error, prefix) {
    if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    GR.toast(`${prefix}: ${error.message}`, 'error');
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
  const kit = GR.crearKitToner({ box: '#bs-kit', getLines: () => lines, onChange: () => renderLines() });

  function syncPriceRole() {
    document.querySelectorAll('[data-bs-price-role]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.bsPriceRole === priceRole));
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
    // Devuelve false si se mantuvo el precio: un precio escrito a mano no se reemplaza.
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
    picker?.refresh();
    if (kept) GR.toast(`Se mantuvo el precio modificado de ${kept} producto${kept === 1 ? '' : 's'}.`);
  }

  // ── Productos ──
  function renderLines() {
    kit.sync();
    $('#bs-lines').innerHTML = `
      <thead><tr><th>Descripción</th><th>Unidad</th><th class="num">Cant.</th><th class="num">P. unit.</th><th class="num">Importe</th><th></th></tr></thead>
      <tbody>${lines.map((line, i) => `
        <tr data-line="${line.key}">
          <td><textarea class="bill-cell bill-desc" data-line-k="descripcion" rows="4" maxlength="1500" placeholder="Producto, marca, modelo… (puedes escribir varias líneas)" aria-label="Descripción del producto ${i + 1}">${GR.esc(line.descripcion)}</textarea>
            ${GR.lineaConExtras(line) ? GR.camposExtraLinea(line, i) : ''}</td>
          <td><select class="bill-cell" data-line-k="unidad" aria-label="Unidad del producto ${i + 1}">${UNITS.map(([value, label]) => `<option value="${value}"${line.unidad === value ? ' selected' : ''}>${label}</option>`).join('')}</select></td>
          <td class="num"><input class="bill-cell bill-num" data-line-k="cantidad" type="number" min="0.01" step="any" value="${GR.esc(line.cantidad)}" aria-label="Cantidad del producto ${i + 1}"></td>
          <td class="num"><input class="bill-cell bill-num" data-line-k="precio" type="number" min="0" step="0.01" value="${GR.esc(usd.mostrar(line))}" aria-label="Precio unitario del producto ${i + 1}"></td>
          <td class="num" data-line-total>${usd.importe(line)}</td>
          <td class="actions"><button type="button" class="icon-btn danger" data-line-remove="${line.key}" aria-label="Quitar producto ${i + 1}" ${lines.length === 1 ? 'disabled' : ''}>${GR.icon('trash', 16)}</button></td>
        </tr>`).join('')}</tbody>`;
    renderTotal();
  }
  function renderTotal() {
    $('#bs-total').innerHTML = `${usd.fila()}<div class="grand"><dt>Total a pagar</dt><dd>${GR.money(grandTotal())}</dd></div>`;
  }

  // Búsqueda flexible con casillas (GR.selectorProductos en js/admin.js): se marcan varios y se agregan juntos.
  let picker;

  function addProducts(products) {
    const noStock = [];
    let inactive = 0;
    products.forEach((product) => {
      if (product.activo === false) { inactive += 1; return; }
      const existing = lines.find((line) => line.productId === product.id);
      if (existing) existing.cantidad = round2(Number(existing.cantidad || 0) + 1);
      else {
        const line = {
          key: GR.uid('ln'),
          productId: product.id,
          descripcion: product.nombre,
          garantia: GR.garantiaDe(product),
          especificaciones: GR.especificacionesSugeridas({ productId: product.id, descripcion: product.nombre }),
          unidad: 'NIU',
          cantidad: 1,
          precio: priceFor(product),
        };
        // La primera línea vacía del formulario se reemplaza en vez de quedar en blanco.
        const blank = lines.findIndex((item) => !item.productId && !String(item.descripcion || '').trim() && (item.precio === '' || item.precio == null));
        if (blank >= 0) lines.splice(blank, 1, line);
        else lines.push(line);
      }
      if (Number(product.stock) <= 0) noStock.push(product.nombre);
    });
    if (inactive) GR.toast(inactive === 1 ? 'Un producto no está activo en el catálogo y no se agregó.' : `${inactive} productos no están activos en el catálogo y no se agregaron.`, 'error');
    else if (noStock.length) GR.toast(noStock.length === 1 ? `«${noStock[0]}» figura sin stock en el catálogo.` : `${noStock.length} productos figuran sin stock en el catálogo.`, 'error');
    renderLines();
  }

  function addFreeLine() {
    lines.push({ key: GR.uid('ln'), productId: '', descripcion: '', unidad: 'NIU', cantidad: 1, precio: '' });
    renderLines();
    const inputs = document.querySelectorAll('#bs-lines [data-line-k="descripcion"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }

  // ── Cliente ──
  async function searchClient() {
    const button = $('#bs-doc-search');
    const number = String(field('docNumero').value || '').replace(/\D/g, '');
    if (number.length !== 8 && number.length !== 11) return GR.toast('Escribe un RUC de 11 dígitos o un DNI de 8 dígitos.', 'error');
    button.disabled = true;
    try {
      const result = await GR.consultarDocumento(adminKey('consultar RUC/DNI'), number);
      if (!result.data || !result.data.nombre) throw new Error('No se encontraron datos.');
      field('docTipo').value = number.length === 11 ? 'RUC' : 'DNI';
      field('nombre').value = result.data.nombre;
      if (result.data.direccion) field('direccion').value = result.data.direccion;
    } catch (error) {
      handleError(error, 'No se pudo consultar');
    } finally {
      button.disabled = false;
    }
  }
  // Clientes con historial (GR.autocompletarCliente en js/admin.js): al escribir el nombre se sugieren los de
  // boletas simples, facturas, boletas y cotizaciones, y se completan su documento y dirección.
  let clientSuggest;
  function pickClient(client) {
    if (client.tipo && [...field('docTipo').options].some((option) => option.value === client.tipo)) field('docTipo').value = client.tipo;
    syncDocInput();
    if (!field('docNumero').disabled) field('docNumero').value = client.numero || '';
    field('nombre').value = client.nombre;
    field('direccion').value = client.direccion || '';
    field('direccion').focus();
  }

  function syncDocInput() {
    const varios = field('docTipo').value === 'VARIOS';
    field('docNumero').disabled = varios;
    $('#bs-doc-search').disabled = varios;
    if (varios) { field('docNumero').value = ''; if (!field('nombre').value.trim()) field('nombre').placeholder = 'CLIENTES VARIOS'; }
    else field('nombre').placeholder = '';
  }

  // ── Emitir ──
  function clearForm() {
    const serie = field('serie').value;
    form().reset();
    field('serie').value = serie || 'BS';
    field('fecha').value = today();
    lines = [newLine()];
    picker?.reset();
    kit.reset();
    priceRole = 'cliente';
    syncPriceRole();
    usd.reset();
    $('#bs-err').hidden = true;
    $('#bs-issued').hidden = true;
    form().hidden = false;
    syncDocInput();
    renderLines();
  }

  async function submit() {
    if (busy) return;
    const err = $('#bs-err');
    const fail = (message, el) => { err.textContent = message; err.hidden = false; GR.sound('error'); el?.focus(); };
    err.hidden = true;
    const docTipo = field('docTipo').value;
    const docNumero = field('docNumero').value.trim();
    if (docTipo === 'DNI' && !/^\d{8}$/.test(docNumero)) return fail('El DNI debe tener 8 dígitos.', field('docNumero'));
    if (docTipo === 'RUC' && !/^\d{11}$/.test(docNumero)) return fail('El RUC debe tener 11 dígitos.', field('docNumero'));
    if (docTipo !== 'VARIOS' && !field('nombre').value.trim()) return fail('Escribe el nombre o razón social del cliente.', field('nombre'));
    for (const [i, line] of lines.entries()) {
      if (!line.descripcion.trim()) return fail(`Escribe la descripción del producto ${i + 1}.`);
      if (!(Number(line.cantidad) > 0)) return fail(`La cantidad del producto ${i + 1} debe ser mayor que 0.`);
      if (line.precio === '' || !(Number(line.precio) >= 0)) return fail(`Escribe el precio del producto ${i + 1}.`);
      if (line.productId && line.unidad !== 'ZZ') {
        for (const id of GR.productosDeLinea(line)) {
          const product = GR.getProducts().find((item) => item.id === id);
          if (!product) return fail(`El producto de la línea ${i + 1} ya no existe en el catálogo.`);
          if (Number(line.cantidad) > (Number(product.stock) || 0)) return fail(`Stock insuficiente para «${product.nombre}»: quedan ${Number(product.stock) || 0}.`, null);
        }
      }
    }
    GR.recordarEspecificaciones(lines);
    let key;
    try { key = adminKey('emitir boletas simples'); } catch (error) { return fail(error.message); }
    const payload = {
      serie: field('serie').value.trim().toUpperCase(),
      fecha: field('fecha').value,
      cliente: { tipo: docTipo, numero: docNumero, nombre: field('nombre').value.trim(), direccion: field('direccion').value.trim() },
      guias: field('guias').value.trim(),
      orden_compra: field('oc').value.trim(),
      // El equivalente en dólares se guarda junto al pago; comprobante-print.js lo muestra debajo del total.
      pago: [field('condicion').value, field('medio').value, usd.nota()].filter(Boolean).join(' | '),
      // La serie, el contador y la garantía van debajo de la descripción, cada uno en su línea.
      items: lines.map((line) => ({ productId: line.productId || '', descripcion: GR.descripcionConExtras(line, '\n').slice(0, 1500), unidad: line.unidad, cantidad: Number(line.cantidad), precio: Number(line.precio) })),
    };
    busy = true;
    const button = $('#bs-submit');
    button.disabled = true;
    button.querySelector('span').textContent = 'Guardando…';
    try {
      const result = await GR.emitirBoletaSimple(key, payload);
      const sale = result.data;
      history = [sale, ...history.filter((item) => item.id !== sale.id)];
      renderHistory();
      showIssued(sale);
      if (GR.sheetsConfigured) GR.refreshCatalog().catch(() => {});
      GR.sound('ok');
      GR.toast(`Boleta simple ${sale.id} registrada.`);
    } catch (error) {
      fail(kit.explain(error.message));
      if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    } finally {
      busy = false;
      button.disabled = false;
      button.querySelector('span').textContent = 'Emitir boleta simple';
    }
  }

  function showIssued(sale) {
    lastIssued = sale;
    const box = $('#bs-issued');
    box.hidden = false;
    box.innerHTML = `
      <div class="bill-issued-head">
        <span class="bill-person-icon ok">${GR.icon('check', 22)}</span>
        <div><small>Boleta simple registrada</small><b>${GR.esc(sale.id)}</b>
          <span>${GR.esc(sale.cliente.nombre)} · ${GR.money(sale.total)}</span></div>
      </div>
      <div class="bill-person-actions">
        <button type="button" class="btn btn-primary btn-sm" data-bs-print="${GR.esc(sale.id)}">${GR.icon('printer', 15)} Imprimir</button>
        <button type="button" class="btn btn-sm" data-bs-pdf="${GR.esc(sale.id)}">${GR.icon('download', 15)} Descargar PDF</button>
        <button type="button" class="btn btn-sm" data-bs-new>${GR.icon('plus', 15)} Nueva boleta simple</button>
      </div>`;
    form().hidden = true;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ── Historial ──
  async function loadHistory(force = false, quiet = false) {
    if (!GR.sheetsConfigured || historyLoading || (historyLoaded && !force)) return;
    historyLoading = true;
    try {
      const result = await GR.listarBoletasSimples(adminKey('consultar las boletas simples'));
      history = Array.isArray(result.data?.boletas) ? result.data.boletas : [];
      historyLoaded = true;
      renderHistory();
    } catch (error) {
      if (!quiet) handleError(error, 'No se pudo cargar el historial');
    } finally {
      historyLoading = false;
      clientSuggest?.refresh();
    }
  }

  function renderHistory() {
    GR.registrarClientes('boletas-simples', history);
    clientSuggest?.refresh();
    const q = plain($('#bs-q').value).trim();
    const list = history.filter((item) => !q || plain(`${item.id} ${item.cliente?.nombre} ${item.cliente?.numero}`).includes(q));
    $('#bs-history').innerHTML = `
      <thead><tr><th># Documento</th><th>Fecha</th><th>Cliente</th><th class="num">Total</th><th>Estado</th><th class="actions">Acciones</th></tr></thead>
      <tbody>${list.length ? list.map((item) => {
        const id = GR.esc(item.id);
        const void_ = item.estado === 'anulado';
        const date = item.fecha ? new Date(`${item.fecha}T12:00:00`) : null;
        return `<tr>
          <td><b class="${void_ ? 'doc-void' : ''}">${id}</b></td>
          <td>${date && !isNaN(date) ? date.toLocaleDateString('es-PE') : '—'}</td>
          <td><b>${GR.esc(item.cliente?.nombre || '—')}</b><br><small class="muted">${GR.esc(item.cliente?.tipo === 'VARIOS' ? 'Sin documento' : `${item.cliente?.tipo || ''} ${item.cliente?.numero || ''}`)}</small></td>
          <td class="num"><b>${GR.money(item.total)}</b></td>
          <td><span class="bill-badge ${void_ ? 'anulada' : 'aceptada'}">${void_ ? 'Anulada' : 'Activa'}</span></td>
          <td class="actions">
            <button type="button" class="icon-btn" data-bs-print="${id}" aria-label="Imprimir ${id}" title="Imprimir">${GR.icon('printer', 16)}</button>
            <button type="button" class="icon-btn" data-bs-pdf="${id}" aria-label="Descargar ${id} en PDF" title="Descargar PDF">${GR.icon('download', 16)}</button>
            ${void_ ? '' : `<button type="button" class="btn btn-sm danger-text" data-bs-void="${id}" title="Anular esta boleta simple">Anular</button>`}
          </td></tr>`;
      }).join('') : `<tr><td colspan="6" class="muted center">${!GR.sheetsConfigured ? 'Conecta Google Sheets para ver las boletas simples.' : historyLoaded ? 'No hay boletas simples para estos filtros.' : 'Cargando boletas simples…'}</td></tr>`}</tbody>`;
  }

  let pdfBusy = false;
  async function downloadPdf(sale) {
    if (pdfBusy) return;
    pdfBusy = true;
    GR.toast('Generando el PDF…');
    try {
      const filename = await GR.descargarComprobantePdf(sale);
      GR.toast(`PDF descargado: ${filename}`);
    } catch (error) {
      GR.toast(`No se pudo generar el PDF: ${error.message}`, 'error');
    } finally {
      pdfBusy = false;
    }
  }

  async function voidSale(id) {
    if (!confirm(`¿Anular la boleta simple ${id}? Quedará marcada como anulada y su número no se reutiliza.`)) return;
    try {
      const result = await GR.anularBoletaSimple(adminKey('anular boletas simples'), id);
      history = history.map((item) => (item.id === id ? result.data : item));
      renderHistory();
      if (GR.sheetsConfigured) GR.refreshCatalog().catch(() => {});
      GR.toast(`Boleta simple ${id} anulada.`);
    } catch (error) {
      handleError(error, 'No se pudo anular');
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    await GR.dataReady;
    if (!$('#bs-form')) return;
    usd = GR.preciosEnDolares({ form: form(), getLines: () => lines, render: renderLines });
    clearForm();
    renderHistory();

    document.addEventListener('grinser:tab', (event) => {
      if (event.detail.tab === 'boleta-simple') loadHistory(historyLoaded);
    });
    form().addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    field('docTipo').addEventListener('change', syncDocInput);
    clientSuggest = GR.autocompletarCliente({
      input: field('nombre'), list: $('#bs-client-results'), onPick: pickClient, fuente: 'boletas-simples',
    });
    GR.registrarCargaClientes('boletas-simples',
      (quiet) => { if (!historyLoaded && GR.sheetsConfigured && GR.currentUser()?.rol !== 'contador') loadHistory(false, quiet); },
      () => historyLoading);
    field('docNumero').addEventListener('input', () => {
      field('docNumero').value = field('docNumero').value.replace(/\D/g, '');
      if (!field('docNumero').value) { field('nombre').value = ''; field('direccion').value = ''; }
      // Si el número ya tiene historial, se completan el nombre y la dirección sin consultar SUNAT.
      const known = field('docNumero').value.length >= 8 && GR.clientePorNumero(field('docNumero').value);
      if (known && !field('nombre').value.trim()) {
        if (known.tipo && [...field('docTipo').options].some((option) => option.value === known.tipo)) field('docTipo').value = known.tipo;
        field('nombre').value = known.nombre;
        if (!field('direccion').value.trim()) field('direccion').value = known.direccion || '';
      }
    });
    field('docNumero').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); searchClient(); } });
    $('#bs-doc-search').addEventListener('click', searchClient);
    $('#bs-line-add').addEventListener('click', () => { lines.push(newLine()); renderLines(); });
    $('#bs-line-free').addEventListener('click', addFreeLine);
    picker = GR.selectorProductos({
      input: $('#bs-prod-q'), list: $('#bs-prod-results'), add: addProducts,
      search: (query) => GR.buscarProductos(query, { limit: 15 }),
      price: (p) => usd.money(priceFor(p)),
      empty: 'No se encontraron productos. Usa «Línea libre / servicio» para escribir una descripción.',
    });
    $('#bs-clear').addEventListener('click', () => { if (confirm('¿Limpiar el formulario?')) clearForm(); });
    $('#bs-refresh').addEventListener('click', () => loadHistory(true));
    $('#bs-q').addEventListener('input', renderHistory);

    $('#bs-lines').addEventListener('change', (e) => {
      const row = e.target.closest('[data-line]');
      GR.autocompletarEspecificaciones(e, row && lines.find((item) => item.key === row.dataset.line), row);
    });
    $('#bs-lines').addEventListener('input', (e) => {
      const row = e.target.closest('[data-line]');
      const line = row && lines.find((item) => item.key === row.dataset.line);
      if (!line || !e.target.dataset.lineK) return;
      if (e.target.dataset.lineK === 'precio') usd.escribir(line, e.target.value);
      else line[e.target.dataset.lineK] = e.target.value;
      const cell = row.querySelector('[data-line-total]');
      if (cell) cell.textContent = usd.importe(line);
      kit.render();
      renderTotal();
    });

    document.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.bsPriceRole) setPriceRole(t.dataset.bsPriceRole);
      if (t.dataset.lineRemove && t.closest('#bs-lines')) {
        if (lines.length > 1) { lines = lines.filter((line) => line.key !== t.dataset.lineRemove); renderLines(); }
      }
      if (t.dataset.bsPrint) { const sale = history.find((item) => item.id === t.dataset.bsPrint) || (lastIssued?.id === t.dataset.bsPrint ? lastIssued : null); if (sale) GR.imprimirComprobante(sale); }
      if (t.dataset.bsPdf) { const sale = history.find((item) => item.id === t.dataset.bsPdf) || (lastIssued?.id === t.dataset.bsPdf ? lastIssued : null); if (sale) downloadPdf(sale); }
      if (t.dataset.bsVoid) voidSale(t.dataset.bsVoid);
      if (t.hasAttribute('data-bs-new')) clearForm();
    });
  });
})();
