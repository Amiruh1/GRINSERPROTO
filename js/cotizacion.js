'use strict';
// Grinser · panel de empresa: «Cotización».
// Propuesta de precios con numeración propia: no descuenta stock ni va a SUNAT. Se guarda en la pestaña
// «Cotizaciones» de Google Sheets (google-apps-script/Cotizaciones.gs). El diseño impreso está en comprobante-print.js.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const UNITS = [['NIU', 'Unidad'], ['ZZ', 'Servicio'], ['KGM', 'Kg'], ['PK', 'Paquete'], ['BX', 'Caja']];
  const MAX_PHOTOS = 2;
  const IGV = 0.18;

  let lines = [];
  let history = [];
  let historyLoaded = false;
  let historyLoading = false;
  let busy = false;
  let pdfBusy = false;
  let envio = ''; // identifica el formulario: un reintento no crea otra cotización

  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const plain = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const form = () => $('#ct-form');
  const field = (name) => form().elements[name];
  const value = (name) => field(name).value.trim();
  const isUsd = () => field('moneda').value === 'USD';
  const money = (amount, usd = isUsd()) => (usd ? GR.money(amount).replace('S/', 'US$') : GR.money(amount));
  // soles: en una cotización en dólares, precio en soles (sin descuento) del que sale el de la línea; null si se escribió en dólares.
  const newLine = () => ({ key: GR.uid('ln'), productId: '', descripcion: '', unidad: 'NIU', cantidad: 1, precio: '', precio_lista: 0, descuento: 0, soles: null, imagenes: [] });
  const lineTotal = (line) => round2(Number(line.cantidad || 0) * Number(line.precio || 0));
  const hasDiscount = (line) => Number(line.descuento) > 0;
  const beforeText = (line) => (hasDiscount(line) ? `Antes ${money(line.precio_lista)}` : '');
  /** Aplica el % sobre el precio anterior al descuento; con 0 vuelve a ese precio. */
  function setDiscount(line, percent) {
    if (!hasDiscount(line)) line.precio_lista = Number(line.precio) || 0;
    line.descuento = Math.min(99.99, Math.max(0, round2(percent || 0)));
    line.precio = hasDiscount(line) ? round2(line.precio_lista * (1 - line.descuento / 100)) : line.precio_lista;
  }
  // ── Moneda: al cambiarla, o al corregir el tipo de cambio, los precios se convierten y conservan su descuento. ──
  let cambio; // se crea al cargar la página
  const basePrice = (line) => (hasDiscount(line) ? line.precio_lista : line.precio);
  function setBasePrice(line, price) {
    line.precio = hasDiscount(line) ? round2(price * (1 - line.descuento / 100)) : price;
    if (hasDiscount(line)) line.precio_lista = price;
  }
  function convertPrices(reason) {
    lines.forEach((line) => {
      if (line.precio === '') return;
      if (!isUsd()) {
        if (reason === 'moneda') setBasePrice(line, line.soles ?? cambio.aSoles(basePrice(line)));
        line.soles = null;
        return;
      }
      if (reason === 'moneda') line.soles = Number(basePrice(line));
      if (line.soles != null) setBasePrice(line, cambio.aDolares(line.soles)); // lo escrito en dólares no cambia
    });
    renderLines();
    picker?.refresh();
  }
  const newEnvio = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

  function adminKey(purpose) {
    if (!GR.sheetsConfigured) throw new Error('Conecta Google Sheets para usar las cotizaciones.');
    return GR.adminKey(purpose);
  }
  /** Mientras el Apps Script publicado no tenga Cotizaciones.gs, explica qué falta. */
  function explain(error) {
    if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    return /solicitud no reconocida/i.test(error.message)
      ? 'Falta instalar Cotizaciones.gs en el Apps Script y publicar una nueva versión.' : error.message;
  }

  // ── Productos ──
  function renderLines() {
    $('#ct-lines').innerHTML = `
      <thead><tr><th>Descripción</th><th>Fotos</th><th>Unidad</th><th class="num">Cant.</th><th class="num">Precio con IGV</th><th class="num">Importe</th><th></th></tr></thead>
      <tbody>${lines.map((line, i) => `
        <tr data-ct-line="${line.key}">
          <td><textarea class="bill-cell bill-desc" data-ct-k="descripcion" rows="7" maxlength="3000" placeholder="La primera línea sale en negrita. Debajo escribe las características, una por línea." aria-label="Descripción del producto ${i + 1}">${GR.esc(line.descripcion)}</textarea></td>
          <td><div class="ct-photos">
            ${line.imagenes.map((src, n) => `<span><img src="${GR.esc(GR.assetPath(src))}" alt="Foto ${n + 1} del producto ${i + 1}"><button type="button" data-ct-photo-remove="${n}" aria-label="Quitar foto ${n + 1} del producto ${i + 1}">${GR.icon('x', 12)}</button></span>`).join('')}
            ${line.imagenes.length < MAX_PHOTOS ? `<label class="btn btn-sm${line.uploading ? ' is-busy' : ''}">${line.uploading ? 'Subiendo…' : 'Agregar foto'}<input class="sr-only" type="file" accept="image/*" data-ct-photo ${line.uploading ? 'disabled' : ''} aria-label="Agregar foto al producto ${i + 1}"></label>` : ''}
          </div></td>
          <td><select class="bill-cell" data-ct-k="unidad" aria-label="Unidad del producto ${i + 1}">${UNITS.map(([id, label]) => `<option value="${id}"${line.unidad === id ? ' selected' : ''}>${label}</option>`).join('')}</select></td>
          <td class="num"><input class="bill-cell bill-num" data-ct-k="cantidad" type="number" min="0.01" step="any" value="${GR.esc(line.cantidad)}" aria-label="Cantidad del producto ${i + 1}"></td>
          <td class="num"><input class="bill-cell bill-num" data-ct-k="precio" type="number" min="0.01" step="0.01" value="${GR.esc(line.precio)}" aria-label="Precio del producto ${i + 1}">
            ${line.discountOpen || hasDiscount(line) ? `<label class="ct-discount">Dscto. %<input class="bill-cell" data-ct-discount type="number" min="0" max="99.99" step="any" value="${hasDiscount(line) ? GR.esc(line.descuento) : ''}" aria-label="Porcentaje de descuento del producto ${i + 1}"></label>
              <small class="ct-before" data-ct-before>${beforeText(line)}</small><button type="button" class="link-btn" data-ct-discount-remove>Quitar descuento</button>`
              : '<button type="button" class="btn btn-sm ct-discount-btn" data-ct-discount-open>% Descuento</button>'}</td>
          <td class="num" data-line-total>${money(lineTotal(line))}</td>
          <td class="actions"><button type="button" class="icon-btn danger" data-ct-remove aria-label="Quitar producto ${i + 1}" ${lines.length === 1 ? 'disabled' : ''}>${GR.icon('trash', 16)}</button></td>
        </tr>`).join('')}</tbody>`;
    renderTotal();
  }
  function renderTotal() {
    const total = round2(lines.reduce((sum, line) => sum + lineTotal(line), 0));
    const subtotal = round2(total / (1 + IGV));
    $('#ct-total').innerHTML = `<div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div><div><dt>IGV 18 %</dt><dd>${money(round2(total - subtotal))}</dd></div><div class="grand"><dt>Total</dt><dd>${money(total)}</dd></div>`;
  }

  // Búsqueda flexible con casillas (GR.selectorProductos en js/admin.js): se marcan varios y se agregan juntos.
  let picker;
  const listPrice = (p) => (isUsd() && cambio.valor() ? money(cambio.aDolares(GR.precioPublico(p))) : GR.money(GR.precioPublico(p)));
  function lineFor(product) {
    // Ficha técnica: solo las especificaciones generales, en una sola lista (sin la marca, que ya va en el nombre).
    // La garantía no va en la cotización: solo en facturas, boletas y boletas simples.
    const specs = GR.specsOf(product).filter((spec) => !/^marca$/i.test(spec.nombre)).map((spec) => `- ${spec.nombre}: ${spec.valor}`);
    const soles = GR.precioPublico(product); // el catálogo está en soles
    const converts = isUsd() && cambio.valor() > 0;
    const line = {
      ...newLine(),
      productId: product.id,
      descripcion: [product.nombre, ...(specs.length ? ['Especificaciones generales:', ...specs] : [String(product.descripcion || '').trim()])].filter(Boolean).join('\n').slice(0, 3000),
      precio: converts ? cambio.aDolares(soles) : isUsd() ? '' : soles,
      soles: converts ? soles : null,
      imagenes: product.imagen ? [product.imagen] : [],
    };
    return line;
  }
  function addProducts(products) {
    const only = lines[0];
    const replaceBlank = lines.length === 1 && !only.descripcion.trim() && only.precio === '' && !only.imagenes.length && !only.uploading;
    const added = products.map(lineFor);
    lines = replaceBlank ? added : [...lines, ...added];
    renderLines();
    if (isUsd() && !(cambio.valor() > 0)) GR.toast('Falta el tipo de cambio: escribe el precio en dólares.');
  }

  // ── Fotos ──
  async function addPhoto(line, file) {
    if (!file || line.uploading || line.imagenes.length >= MAX_PHOTOS) return;
    try {
      if (!file.type.startsWith('image/')) throw new Error('Elige un archivo de imagen.');
      const key = adminKey('subir la foto');
      line.uploading = true;
      renderLines();
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const [head, base64] = canvas.toDataURL('image/webp', 0.85).split(',');
      const mimeType = head.slice(5, head.indexOf(';')); // Safari antiguo entrega PNG
      const result = await GR.uploadImageToSheets(key, { filename: `cotizacion-${Date.now()}.${mimeType.split('/')[1]}`, mimeType, base64 });
      const url = result.data?.url || result.url;
      if (!url) throw new Error('No se recibió la dirección de la foto.');
      line.imagenes.push(url);
    } catch (error) {
      GR.toast(`No se pudo subir la foto: ${explain(error)}`, 'error');
    } finally {
      line.uploading = false;
      renderLines();
    }
  }

  // ── Cliente ──
  async function searchClient() {
    const button = $('#ct-doc-search');
    const number = value('docNumero');
    if (!/^(\d{8}|\d{11})$/.test(number)) return GR.toast('Escribe un RUC de 11 dígitos o un DNI de 8 dígitos.', 'error');
    button.disabled = true;
    try {
      const { data } = await GR.consultarDocumento(adminKey('consultar RUC/DNI'), number);
      if (!data?.nombre) throw new Error('No se encontraron datos.');
      if (value('docNumero') !== number) return;
      field('nombre').value = data.nombre;
      field('direccion').value = data.direccion || '';
    } catch (error) {
      GR.toast(`No se pudo consultar: ${explain(error)}`, 'error');
    } finally {
      button.disabled = false;
    }
  }

  // Clientes con historial (GR.autocompletarCliente en js/admin.js): al escribir el nombre se sugieren los de
  // cotizaciones, facturas, boletas y boletas simples, y se completan sus datos de contacto.
  let clientSuggest;
  const CLIENT_FIELDS = ['direccion', 'telefono', 'email', 'atencion'];
  function pickClient(client) {
    field('docNumero').value = client.numero || '';
    field('nombre').value = client.nombre;
    // Solo se reemplazan los datos que el cliente tiene guardados; lo demás queda como está.
    CLIENT_FIELDS.forEach((k) => { if (client[k]) field(k).value = client[k]; });
    field('direccion').focus();
  }

  // ── Formulario ──
  function clearForm() {
    form().reset();
    const user = GR.currentUser() || {};
    const seller = GR.read('cotizacionVendedor', null) || { nombre: user.nombre, email: '', telefono: user.telefono };
    // Por defecto sale el correo de la empresa; solo se respeta otro si lo escribiste a mano (no el de tu cuenta).
    if (!seller.email || seller.email === user.email) seller.email = GR.CORREO_EMPRESA;
    field('vendedor').value = seller.nombre || '';
    field('vendedorEmail').value = seller.email || '';
    field('vendedorTelefono').value = seller.telefono || '';
    field('fecha').value = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
    cambio.reset();
    lines = [newLine()];
    picker?.reset();
    envio = newEnvio();
    $('#ct-err').hidden = true;
    $('#ct-issued').hidden = true;
    form().hidden = false;
    renderLines();
  }

  /** Abre una cotización nueva con los datos de otra (número y fecha nuevos). */
  function copyFrom(quote) {
    if (!form().hidden && lines.some((line) => line.descripcion.trim()) && !confirm('¿Reemplazar lo que estás escribiendo?')) return;
    clearForm();
    const { cliente, vendedor } = quote;
    Object.entries({
      docNumero: cliente.numero, nombre: cliente.nombre, direccion: cliente.direccion, telefono: cliente.telefono,
      email: cliente.email, atencion: cliente.atencion, vendedor: vendedor.nombre, vendedorEmail: vendedor.email, vendedorTelefono: vendedor.telefono,
      entrega: quote.entrega, lugar: quote.lugar, validez: quote.validez, pago: quote.pago, moneda: quote.moneda, nota: quote.nota,
    }).forEach(([name, text]) => { field(name).value = text || ''; });
    cambio.poner(quote.moneda);
    lines = quote.items.map((item) => ({ ...newLine(), ...item, imagenes: [...(item.imagenes || [])] }));
    renderLines();
    form().scrollIntoView({ behavior: 'smooth' });
  }

  async function submit() {
    if (busy) return;
    const err = $('#ct-err');
    const fail = (message, el) => { err.textContent = message; err.hidden = false; GR.sound('error'); el?.focus(); };
    err.hidden = true;
    if (!value('fecha')) return fail('Elige la fecha.', field('fecha'));
    if (value('docNumero') && !/^(\d{8}|\d{11})$/.test(value('docNumero'))) return fail('El RUC debe tener 11 dígitos, o el DNI 8.', field('docNumero'));
    if (lines.some((line) => line.uploading)) return fail('Espera a que termine de subir la foto.');
    for (const [i, line] of lines.entries()) {
      const input = (name) => document.querySelectorAll(`#ct-lines [data-ct-k="${name}"]`)[i];
      if (!line.descripcion.trim()) return fail(`Escribe la descripción del producto ${i + 1}.`, input('descripcion'));
      if (!(Number(line.cantidad) > 0)) return fail(`La cantidad del producto ${i + 1} debe ser mayor que 0.`, input('cantidad'));
      if (!(Number(line.precio) > 0)) return fail(`Escribe el precio del producto ${i + 1}.`, input('precio'));
    }
    let key;
    try { key = adminKey('guardar cotizaciones'); } catch (error) { return fail(error.message); }
    const seller = { nombre: value('vendedor'), email: value('vendedorEmail'), telefono: value('vendedorTelefono') };
    const payload = {
      fecha: value('fecha'), moneda: value('moneda'), vendedor: seller,
      cliente: { numero: value('docNumero'), nombre: value('nombre'), direccion: value('direccion'), telefono: value('telefono'), email: value('email'), atencion: value('atencion') },
      entrega: value('entrega'), lugar: value('lugar'), validez: value('validez'), pago: value('pago'), nota: value('nota'),
      items: lines.map((line) => ({
        productId: line.productId, descripcion: line.descripcion, unidad: line.unidad, cantidad: Number(line.cantidad), precio: Number(line.precio),
        precio_lista: hasDiscount(line) ? Number(line.precio_lista) : 0, descuento: Number(line.descuento) || 0, imagenes: line.imagenes,
      })),
    };
    const button = $('#ct-submit');
    const label = button.querySelector('span');
    busy = true;
    button.disabled = true;
    label.textContent = 'Guardando…';
    try {
      const { data: quote } = await GR.emitirCotizacion(key, payload, envio);
      GR.write('cotizacionVendedor', seller);
      history = [quote, ...history.filter((item) => item.id !== quote.id)];
      renderHistory();
      showIssued(quote);
      GR.sound('ok');
      GR.toast(`Cotización ${quote.id} guardada.`);
    } catch (error) {
      fail(explain(error));
    } finally {
      busy = false;
      button.disabled = false;
      label.textContent = 'Guardar cotización';
    }
  }

  function showIssued(quote) {
    const box = $('#ct-issued');
    const id = GR.esc(quote.id);
    box.innerHTML = `
      <div class="bill-issued-head">
        <span class="bill-person-icon ok">${GR.icon('check', 22)}</span>
        <div><small>Cotización guardada</small><b>${id}</b><span>${GR.esc(quote.cliente.nombre)} · ${money(quote.total, quote.moneda === 'USD')}</span></div>
      </div>
      <div class="bill-person-actions">
        <button type="button" class="btn btn-primary btn-sm" data-ct-pdf="${id}">${GR.icon('download', 15)} Descargar PDF</button>
        <button type="button" class="btn btn-sm" data-ct-print="${id}">${GR.icon('printer', 15)} Imprimir</button>
        <button type="button" class="btn btn-sm" data-ct-new>${GR.icon('plus', 15)} Nueva cotización</button>
      </div>`;
    box.hidden = false;
    form().hidden = true;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ── Historial ──
  async function loadHistory(force = false, quiet = false) {
    if (!GR.sheetsConfigured || historyLoading || (historyLoaded && !force)) return;
    historyLoading = true;
    try {
      const result = await GR.listarCotizaciones(adminKey('consultar las cotizaciones'));
      history = Array.isArray(result.data?.cotizaciones) ? result.data.cotizaciones : [];
      historyLoaded = true;
      renderHistory();
    } catch (error) {
      if (!quiet) GR.toast(`No se pudo cargar el historial: ${explain(error)}`, 'error');
    } finally {
      historyLoading = false;
      clientSuggest?.refresh();
    }
  }
  function renderHistory() {
    GR.registrarClientes('cotizaciones', history);
    clientSuggest?.refresh();
    const q = plain($('#ct-q').value).trim();
    const list = history.filter((item) => !q || plain(`${item.id} ${item.cliente.nombre} ${item.cliente.numero} ${item.vendedor.nombre}`).includes(q));
    $('#ct-history').innerHTML = `
      <thead><tr><th>Número</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th class="num">Total</th><th class="actions">Acciones</th></tr></thead>
      <tbody>${list.length ? list.map((item) => {
        const id = GR.esc(item.id);
        return `<tr>
          <td><b>${id}</b></td>
          <td>${GR.esc(item.fecha.split('-').reverse().join('/'))}</td>
          <td><b>${GR.esc(item.cliente.nombre)}</b><br><small class="muted">${GR.esc(item.cliente.numero || 'Sin documento')}</small></td>
          <td>${GR.esc(item.vendedor.nombre || '—')}</td>
          <td class="num"><b>${money(item.total, item.moneda === 'USD')}</b></td>
          <td class="actions">
            <button type="button" class="icon-btn" data-ct-print="${id}" aria-label="Imprimir ${id}" title="Imprimir">${GR.icon('printer', 16)}</button>
            <button type="button" class="icon-btn" data-ct-pdf="${id}" aria-label="Descargar ${id} en PDF" title="Descargar PDF">${GR.icon('download', 16)}</button>
            <button type="button" class="btn btn-sm" data-ct-copy="${id}" title="Crear otra cotización con estos datos">Duplicar</button>
          </td></tr>`;
      }).join('') : `<tr><td colspan="6" class="muted center">${!GR.sheetsConfigured ? 'Conecta Google Sheets para ver las cotizaciones.' : q ? 'No hay cotizaciones para esta búsqueda.' : historyLoaded ? 'Aún no hay cotizaciones.' : 'Pulsa «Actualizar historial» para ver las cotizaciones.'}</td></tr>`}</tbody>`;
  }

  async function downloadPdf(quote) {
    if (pdfBusy) return;
    pdfBusy = true;
    GR.toast('Generando el PDF…');
    try {
      GR.toast(`PDF descargado: ${await GR.descargarComprobantePdf(quote)}`);
    } catch (error) {
      GR.toast(`No se pudo generar el PDF: ${error.message}`, 'error');
    } finally {
      pdfBusy = false;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    await GR.dataReady;
    if (!form()) return;
    cambio = GR.campoMoneda({ select: field('moneda'), input: field('tipo_cambio'), onChange: convertPrices });
    clearForm();
    renderHistory();

    const lineOf = (el) => lines.find((line) => line.key === el.closest('[data-ct-line]')?.dataset.ctLine);
    document.addEventListener('grinser:tab', (event) => { if (event.detail.tab === 'cotizacion') loadHistory(); });
    form().addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    field('docNumero').addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '');
      // Si el número ya tiene historial, se completan los datos del cliente sin consultar SUNAT.
      const known = e.target.value.length >= 8 && GR.clientePorNumero(e.target.value);
      if (known && !field('nombre').value.trim()) {
        field('nombre').value = known.nombre;
        CLIENT_FIELDS.forEach((k) => { if (known[k] && !field(k).value.trim()) field(k).value = known[k]; });
      }
    });
    clientSuggest = GR.autocompletarCliente({
      input: field('nombre'), list: $('#ct-client-results'), onPick: pickClient, fuente: 'cotizaciones',
    });
    GR.registrarCargaClientes('cotizaciones',
      (quiet) => { if (!historyLoaded && GR.sheetsConfigured && GR.currentUser()?.rol !== 'contador') loadHistory(false, quiet); },
      () => historyLoading);
    field('docNumero').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); searchClient(); } });
    $('#ct-doc-search').addEventListener('click', searchClient);
    $('#ct-line-add').addEventListener('click', () => {
      lines.push(newLine());
      renderLines();
      [...document.querySelectorAll('#ct-lines .bill-desc')].pop().focus();
    });
    picker = GR.selectorProductos({
      input: $('#ct-prod-q'), list: $('#ct-prod-results'), add: addProducts, price: listPrice,
      search: (query) => GR.buscarProductos(query, { limit: 15 }),
      empty: 'No se encontraron productos. Usa «Agregar línea» para escribirlo a mano.',
    });
    $('#ct-clear').addEventListener('click', () => { if (confirm('¿Limpiar el formulario?')) clearForm(); });
    $('#ct-refresh').addEventListener('click', () => loadHistory(true));
    $('#ct-q').addEventListener('input', renderHistory);

    $('#ct-lines').addEventListener('input', (e) => {
      const line = lineOf(e.target);
      const row = e.target.closest('tr');
      if (!line) return;
      if (e.target.matches('[data-ct-discount]')) {
        setDiscount(line, Number(e.target.value));
        row.querySelector('[data-ct-k="precio"]').value = line.precio;
      } else if (e.target.dataset.ctK) {
        line[e.target.dataset.ctK] = e.target.value;
        // Un precio escrito a mano es el precio final: se quita el descuento.
        if (e.target.dataset.ctK === 'precio') {
          Object.assign(line, { precio_lista: 0, descuento: 0, soles: null });
          const percent = row.querySelector('[data-ct-discount]');
          if (percent) percent.value = '';
        }
      } else return;
      const before = row.querySelector('[data-ct-before]');
      if (before) before.textContent = beforeText(line);
      row.querySelector('[data-line-total]').textContent = money(lineTotal(line));
      renderTotal();
    });
    $('#ct-lines').addEventListener('change', (e) => { if (e.target.matches('[data-ct-photo]')) addPhoto(lineOf(e.target), e.target.files[0]); });

    document.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const data = button.dataset;
      const quote = (id) => history.find((item) => item.id === id);
      if (data.ctPhotoRemove) { lineOf(button).imagenes.splice(Number(data.ctPhotoRemove), 1); renderLines(); }
      if ('ctRemove' in data && lines.length > 1) { lines.splice(lines.indexOf(lineOf(button)), 1); renderLines(); }
      if ('ctDiscountOpen' in data) {
        const line = lineOf(button);
        if (!(Number(line.precio) > 0)) return GR.toast('Escribe primero el precio del producto.', 'error');
        line.discountOpen = true;
        renderLines();
        $(`[data-ct-line="${line.key}"] [data-ct-discount]`).focus();
      }
      if ('ctDiscountRemove' in data) {
        const line = lineOf(button);
        if (hasDiscount(line)) setDiscount(line, 0);
        line.discountOpen = false;
        renderLines();
      }
      if (data.ctPrint) GR.imprimirComprobante(quote(data.ctPrint));
      if (data.ctPdf) downloadPdf(quote(data.ctPdf));
      if (data.ctCopy) copyFrom(quote(data.ctCopy));
      if ('ctNew' in data) clearForm();
    });
  });
})();
