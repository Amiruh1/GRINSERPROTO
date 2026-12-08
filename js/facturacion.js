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
  const STATUS = { aceptada: 'Aceptada', observada: 'Observada', pendiente: 'Pendiente' };

  let type = 'boleta';
  let lines = [];
  let history = [];
  let historyLoaded = false;
  let historyLoading = false;
  let busy = false;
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

  function adminKey(purpose) {
    if (!GR.sheetsConfigured) throw new Error('Conecta Google Sheets para usar la facturación electrónica.');
    return GR.adminKey(purpose);
  }

  function handleError(error, prefix) {
    if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    GR.toast(`${prefix}: ${error.message}`, 'error');
  }

  // ── Tipo de documento ──
  function setType(next) {
    type = next;
    document.querySelectorAll('[data-bill-type]').forEach((button) => {
      const on = button.dataset.billType === next;
      button.classList.toggle('on', on);
      button.setAttribute('aria-selected', on);
    });
    const isLookup = next === 'consulta';
    $('#b-lookup-panel').hidden = !isLookup;
    form().hidden = isLookup;
    $('#b-issued').hidden = true;
    if (isLookup) { $('#b-lookup-num').focus(); return; }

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

  // ── Productos que se lleva ──
  function searchProducts(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return GR.getProducts()
      .filter((p) => `${p.nombre} ${p.sku || ''} ${p.marca || ''} ${p.id}`.toLowerCase().includes(q))
      .slice(0, 8);
  }

  function renderProductResults() {
    const results = searchProducts($('#b-prod-q').value);
    const list = $('#b-prod-results');
    list.hidden = !$('#b-prod-q').value.trim();
    list.innerHTML = results.length
      ? results.map((p) => `<li><button type="button" role="option" data-bill-add="${GR.esc(p.id)}">
          <span><b>${GR.esc(p.nombre)}</b><small>${GR.esc(p.sku || p.id)} · ${GR.esc(p.marca || 'sin marca')} · Stock: ${Number(p.stock) || 0}</small></span>
          <em>${GR.money(GR.precioFinal(p))}</em></button></li>`).join('')
      : '<li class="muted bill-prod-empty">No hay productos con ese nombre. Usa «Línea libre» para escribirlo.</li>';
  }

  function addProduct(id) {
    const p = GR.getProducts().find((item) => item.id === id);
    if (!p) return;
    const existing = lines.find((line) => line.productId === id);
    if (existing) existing.cantidad = round2(Number(existing.cantidad || 0) + 1);
    else lines.push({ key: GR.uid('ln'), productId: p.id, codigo: p.sku || p.id, descripcion: p.nombre, cantidad: 1, precio: GR.precioFinal(p), unidad: 'NIU' });
    if (Number(p.stock) <= 0) GR.toast(`«${p.nombre}» figura sin stock en el catálogo.`, 'error');
    $('#b-prod-q').value = '';
    $('#b-prod-results').hidden = true;
    renderLines();
  }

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
    const guide = type === 'guia';
    $('#b-lines').innerHTML = `
      <thead><tr><th>Producto</th><th>Unidad</th><th class="num">Cant.</th>${guide ? '' : '<th class="num">P. unit. (con IGV)</th><th class="num">Importe</th>'}<th></th></tr></thead>
      <tbody>${lines.length ? lines.map((line, i) => `
        <tr data-line="${line.key}">
          <td><input class="bill-cell bill-desc" data-line-k="descripcion" value="${GR.esc(line.descripcion)}" maxlength="250" placeholder="Descripción" aria-label="Descripción de la línea ${i + 1}">
            <input class="bill-cell bill-code" data-line-k="codigo" value="${GR.esc(line.codigo)}" maxlength="30" placeholder="Código (opcional)" aria-label="Código de la línea ${i + 1}"></td>
          <td><select class="bill-cell" data-line-k="unidad" aria-label="Unidad de la línea ${i + 1}">${UNITS.map(([value, label]) => `<option value="${value}"${line.unidad === value ? ' selected' : ''}>${label}</option>`).join('')}</select></td>
          <td class="num"><input class="bill-cell bill-num" data-line-k="cantidad" type="number" min="0.01" step="any" value="${GR.esc(line.cantidad)}" aria-label="Cantidad de la línea ${i + 1}"></td>
          ${guide ? '' : `<td class="num"><input class="bill-cell bill-num" data-line-k="precio" type="number" min="0.01" step="0.01" value="${GR.esc(line.precio)}" aria-label="Precio unitario de la línea ${i + 1}"></td>
          <td class="num" data-line-total>${GR.money(lineAmounts(line).total)}</td>`}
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

  function renderTotals() {
    if (type === 'guia') {
      const units = lines.reduce((sum, line) => sum + Number(line.cantidad || 0), 0);
      $('#b-totals').innerHTML = `<div><dt>Productos</dt><dd>${lines.length}</dd></div><div class="grand"><dt>Unidades a trasladar</dt><dd>${round2(units)}</dd></div>`;
      return;
    }
    const t = totals();
    $('#b-totals').innerHTML = `<div><dt>Op. gravada</dt><dd>${GR.money(t.gravada)}</dd></div><div><dt>IGV (18 %)</dt><dd>${GR.money(t.igv)}</dd></div><div class="grand"><dt>Total</dt><dd>${GR.money(t.total)}</dd></div>`;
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
      if (data.direccion) field('direccion').value = data.direccion;
      if (type === 'guia' && data.direccion && !field('llegada_direccion').value) {
        field('llegada_direccion').value = data.direccion;
        if (data.ubigeo && !field('llegada_ubigeo').value) field('llegada_ubigeo').value = data.ubigeo;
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

  async function runLookupPanel() {
    const box = $('#b-lookup-result');
    box.innerHTML = '<p class="muted">Consultando…</p>';
    try {
      const data = await lookup($('#b-lookup-num').value);
      const text = statusText(data);
      box.innerHTML = `
        <div class="bill-person">
          <span class="bill-person-icon">${GR.icon(data.tipo === 'RUC' ? 'briefcase' : 'user', 22)}</span>
          <div>
            <small>${GR.esc(data.tipo)} ${GR.esc(data.numero)}</small>
            <b>${GR.esc(data.nombre)}</b>
            ${data.direccion ? `<span>${GR.esc(data.direccion)}</span>` : ''}
            ${text ? `<em class="bill-badge ${isRucOk(data) ? 'ok' : 'warn'}">${GR.esc(text)}</em>` : ''}
          </div>
        </div>
        <div class="bill-person-actions">
          ${data.tipo === 'RUC' ? '<button type="button" class="btn btn-primary btn-sm" data-use-person="factura">Emitir factura</button>' : '<button type="button" class="btn btn-primary btn-sm" data-use-person="boleta">Emitir boleta</button>'}
          <button type="button" class="btn btn-sm" data-use-person="guia">Emitir guía de remisión</button>
          <button type="button" class="btn btn-sm" data-copy-person>Copiar datos</button>
        </div>`;
      box.dataset.person = JSON.stringify(data);
    } catch (error) {
      box.innerHTML = `<p class="err">${GR.esc(error.message)}</p>`;
      if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    }
  }

  function usePerson(nextType) {
    let data;
    try { data = JSON.parse($('#b-lookup-result').dataset.person || 'null'); } catch (error) { data = null; }
    if (!data) return;
    setType(nextType);
    setClient({ tipo: data.tipo, numero: data.numero, nombre: data.nombre, direccion: data.direccion || '' });
    if (nextType === 'guia' && data.direccion && !field('llegada_direccion').value) {
      field('llegada_direccion').value = data.direccion;
      if (data.ubigeo) field('llegada_ubigeo').value = data.ubigeo;
    }
    form().scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function setClient({ tipo, numero = '', nombre = '', direccion = '', email = '' }) {
    if ([...field('docTipo').options].some((option) => option.value === tipo)) field('docTipo').value = tipo;
    syncDocInput();
    if (!field('docNumero').disabled) field('docNumero').value = numero;
    field('nombre').value = nombre;
    field('direccion').value = direccion;
    field('email').value = email;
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
      setClient({ tipo: 'RUC', numero: receipt.ruc || order.ruc, nombre: receipt.razon_social || order.razon_social || '', direccion: type === 'factura' ? '' : address, email: order.email || '' });
    } else {
      const dni = order.cliente?.dni || order.dni || '';
      setClient({ tipo: dni ? 'DNI' : (type === 'guia' ? 'DNI' : 'VARIOS'), numero: dni, nombre: order.nombre || order.cliente?.nombre || '', direccion: address, email: order.email || '' });
    }
    const catalog = GR.getProducts();
    lines = (order.items || []).filter((item) => item.nombre || item.id).map((item) => {
      const product = catalog.find((p) => p.id === item.id);
      return {
        key: GR.uid('ln'),
        productId: item.id || '',
        codigo: product?.sku || item.id || '',
        descripcion: item.nombre || product?.nombre || '',
        cantidad: Number(item.cantidad) || 1,
        precio: Number(item.precio) || (product ? GR.precioFinal(product) : ''),
        unidad: 'NIU',
      };
    });
    if (type === 'guia') {
      field('llegada_direccion').value = address;
      field('llegada_ubigeo').value = '';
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
      condicion: f.condicion.value,
      observaciones: f.observaciones.value.trim(),
      cliente: {
        tipo: f.docTipo.value,
        numero: f.docNumero.value.trim(),
        nombre: f.nombre.value.trim(),
        direccion: f.direccion.value.trim(),
        email: f.email.value.trim(),
      },
      items: lines.map((line) => ({
        codigo: String(line.codigo || '').trim(),
        descripcion: String(line.descripcion || '').trim(),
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
    if (!data.items.length) return ['Agrega al menos un producto.', null];
    const bad = data.items.findIndex((item) => item.descripcion.length < 2 || !(item.cantidad > 0) || (type !== 'guia' && !(item.precio > 0)));
    if (bad >= 0) return [`Revisa la línea ${bad + 1}: descripción, cantidad${type === 'guia' ? '' : ' y precio'}.`, null];
    if (type === 'boleta' && c.tipo === 'VARIOS' && totals().total >= 700) return ['Para boletas desde S/ 700 SUNAT exige el DNI del cliente.', 'docTipo'];
    if (type === 'guia') {
      const g = data.guia;
      if (!(g.peso > 0)) return ['Indica el peso bruto total en kg.', 'peso'];
      if (!/^\d{6}$/.test(g.partida_ubigeo)) return ['El ubigeo de partida debe tener 6 dígitos.', 'partida_ubigeo'];
      if (g.llegada_direccion.length < 5) return ['Indica el punto de llegada.', 'llegada_direccion'];
      if (!/^\d{6}$/.test(g.llegada_ubigeo)) return ['El ubigeo de llegada debe tener 6 dígitos.', 'llegada_ubigeo'];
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
      if (problem[1]) field(problem[1])?.focus();
      return;
    }
    const who = data.cliente.tipo === 'VARIOS' ? 'clientes varios' : `${data.cliente.nombre} (${data.cliente.tipo} ${data.cliente.numero})`;
    const amount = type === 'guia' ? `${data.items.length} producto(s)` : GR.money(totals().total);
    if (!confirm(`¿Emitir ${TYPES[type].label.toLowerCase()} serie ${data.serie} por ${amount} a nombre de ${who}?\n\nSe enviará a SUNAT y ya no se podrá borrar; solo anular con una nota de crédito o una comunicación de baja.`)) return;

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
      GR.toast(`${TYPES[invoice.tipo].label} ${invoice.id} emitida.`);
    } catch (error) {
      err.textContent = error.message;
      err.hidden = false;
      if (/clave de administración/i.test(error.message)) GR.forgetAdminKey();
    } finally {
      setBusy(false);
    }
  }

  let lastIssued = null;
  function showIssued(invoice, data) {
    lastIssued = { invoice, data };
    const pdf = safeUrl(invoice.pdf);
    const xml = safeUrl(invoice.xml);
    const box = $('#b-issued');
    box.hidden = false;
    box.innerHTML = `
      <div class="bill-issued-head">
        <span class="bill-person-icon ok">${GR.icon('check', 22)}</span>
        <div><small>${GR.esc(TYPES[invoice.tipo].label)} emitida</small><b>${GR.esc(invoice.id)}</b>
          <span>${GR.esc(invoice.cliente.nombre)}${invoice.tipo === 'guia' ? '' : ` · ${GR.money(invoice.total)}`}</span>
          <em class="bill-badge ${GR.esc(invoice.estado)}">${GR.esc(STATUS[invoice.estado] || invoice.estado)}${invoice.descripcion ? ` · ${GR.esc(invoice.descripcion)}` : ''}</em></div>
      </div>
      <div class="bill-person-actions">
        ${pdf ? `<a class="btn btn-primary btn-sm" href="${GR.esc(pdf)}" target="_blank" rel="noopener">${GR.icon('printer', 15)} Ver / imprimir PDF</a>` : ''}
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
    setClient({ ...data.cliente, tipo: data.cliente.tipo === 'VARIOS' ? 'DNI' : data.cliente.tipo });
    field('pedido').value = data.pedido || '';
    field('observaciones').value = `Comprobante relacionado: ${invoice.id}`;
    if (data.cliente.direccion) field('llegada_direccion').value = data.cliente.direccion;
    // La guía solo traslada bienes: los servicios (unidad ZZ) no viajan.
    lines = data.items.filter((item) => item.unidad !== 'ZZ').map((item) => ({ key: GR.uid('ln'), productId: '', ...item }));
    renderLines();
    if (lines.length < data.items.length) GR.toast('Se quitaron los servicios: la guía solo lleva bienes.');
  }

  function clearForm(keepHeader = true) {
    const serie = field('serie').value;
    const fecha = field('fecha').value;
    const guide = ['partida_direccion', 'partida_ubigeo', 'transportista_ruc', 'transportista_nombre'].map((name) => [name, field(name).value]);
    form().reset();
    if (keepHeader) {
      field('serie').value = serie;
      field('fecha').value = fecha || today();
      guide.forEach(([name, value]) => { field(name).value = value; });
    }
    lines = [];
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
      const result = await GR.listarComprobantes(adminKey('consultar los comprobantes'));
      history = Array.isArray(result.data?.comprobantes) ? result.data.comprobantes : [];
      historyLoaded = true;
      renderHistory();
    } catch (error) {
      handleError(error, 'No se pudo cargar el historial');
    } finally {
      historyLoading = false;
    }
  }

  function renderHistory() {
    const q = ($('#b-h-q').value || '').trim().toLowerCase();
    const tipo = $('#b-h-tipo').value;
    const list = history.filter((item) => (!tipo || item.tipo === tipo)
      && (!q || `${item.id} ${item.cliente?.nombre} ${item.cliente?.numero} ${item.pedido}`.toLowerCase().includes(q)));
    $('#b-history').innerHTML = `
      <thead><tr><th>Comprobante</th><th>Fecha</th><th>Cliente</th><th class="num">Total</th><th>SUNAT</th><th></th></tr></thead>
      <tbody>${list.length ? list.map((item) => {
        const pdf = safeUrl(item.pdf);
        const xml = safeUrl(item.xml);
        const date = item.fecha ? new Date(item.fecha) : null;
        return `<tr>
          <td><b>${GR.esc(item.id)}</b><br><small class="muted">${GR.esc(TYPES[item.tipo]?.label || item.tipo)}${item.pedido ? ` · Pedido ${GR.esc(item.pedido)}` : ''}</small></td>
          <td>${date && !isNaN(date) ? date.toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—'}</td>
          <td><b>${GR.esc(item.cliente?.nombre || '—')}</b><br><small class="muted">${GR.esc(item.cliente?.tipo === 'VARIOS' ? 'Sin documento' : `${item.cliente?.tipo || ''} ${item.cliente?.numero || ''}`)}</small></td>
          <td class="num">${item.tipo === 'guia' ? '—' : GR.money(item.total)}</td>
          <td><span class="bill-badge ${GR.esc(item.estado)}" title="${GR.esc(item.descripcion || '')}">${GR.esc(STATUS[item.estado] || item.estado)}</span></td>
          <td class="actions">
            ${pdf ? `<a class="icon-btn" href="${GR.esc(pdf)}" target="_blank" rel="noopener" aria-label="PDF de ${GR.esc(item.id)}" title="PDF">${GR.icon('printer', 16)}</a>` : ''}
            ${xml ? `<a class="icon-btn" href="${GR.esc(xml)}" target="_blank" rel="noopener" aria-label="XML de ${GR.esc(item.id)}" title="XML">${GR.icon('download', 16)}</a>` : ''}
            ${item.estado !== 'aceptada' ? `<button type="button" class="icon-btn" data-bill-status="${GR.esc(item.id)}" aria-label="Consultar estado de ${GR.esc(item.id)} en SUNAT" title="Consultar estado en SUNAT">${GR.icon('refresh', 16)}</button>` : ''}
          </td></tr>`;
      }).join('') : `<tr><td colspan="6" class="muted center">${!GR.sheetsConfigured ? 'Conecta Google Sheets para ver los comprobantes.' : historyLoaded ? 'No hay comprobantes para estos filtros.' : 'Cargando comprobantes…'}</td></tr>`}</tbody>`;
  }

  async function refreshStatus(id, button) {
    button.disabled = true;
    try {
      const result = await GR.consultarEstadoComprobante(adminKey('consultar el estado en SUNAT'), id);
      history = history.map((item) => (item.id === id ? result.data : item));
      renderHistory();
      GR.toast(`${id}: ${STATUS[result.data.estado] || result.data.estado}.`);
    } catch (error) {
      button.disabled = false;
      handleError(error, 'No se pudo consultar el estado');
    }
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
    setType('boleta');
    syncTransport();
    renderHistory();

    document.addEventListener('grinser:tab', (event) => { if (event.detail.tab === 'facturacion') openTab(); });

    document.querySelectorAll('[data-bill-type]').forEach((button) => button.addEventListener('click', () => {
      if (button.dataset.billType !== 'consulta' && $('#b-issued').hidden === false) clearForm();
      setType(button.dataset.billType);
    }));
    field('docTipo').addEventListener('change', () => { syncDocInput(); $('#b-doc-status').hidden = true; });
    $('#b-doc-search').addEventListener('click', lookupClient);
    $('#b-carrier-search').addEventListener('click', lookupCarrier);
    field('docNumero').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lookupClient(); } });
    form().addEventListener('change', (e) => { if (e.target.name === 'transporte') syncTransport(); });
    field('pedido').addEventListener('change', () => {
      const order = findOrder(field('pedido').value.trim());
      if (order && (!lines.length || confirm('¿Reemplazar los productos y el cliente con los datos de este pedido?'))) fillFromOrder(order, type);
    });

    $('#b-prod-q').addEventListener('input', renderProductResults);
    $('#b-prod-q').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const first = searchProducts(e.target.value)[0];
        if (first) addProduct(first.id);
      }
      if (e.key === 'Escape') { e.target.value = ''; $('#b-prod-results').hidden = true; }
    });
    $('#b-line-free').addEventListener('click', addFreeLine);

    $('#b-lines').addEventListener('input', (e) => {
      const key = e.target.dataset.lineK;
      const row = e.target.closest('[data-line]');
      const line = row && lines.find((item) => item.key === row.dataset.line);
      if (!key || !line) return;
      line[key] = e.target.value;
      const cell = row.querySelector('[data-line-total]');
      if (cell) cell.textContent = GR.money(lineAmounts(line).total);
      renderTotals();
    });

    form().addEventListener('submit', (e) => { e.preventDefault(); submit(); });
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
      if (t.dataset.billAdd) addProduct(t.dataset.billAdd);
      if (t.dataset.lineRemove) { lines = lines.filter((line) => line.key !== t.dataset.lineRemove); renderLines(); }
      if (t.dataset.billStatus) refreshStatus(t.dataset.billStatus, t);
      if (t.dataset.usePerson) usePerson(t.dataset.usePerson);
      if (t.hasAttribute('data-copy-person')) {
        const box = $('#b-lookup-result');
        const text = box.querySelector('.bill-person div')?.innerText || '';
        navigator.clipboard?.writeText(text).then(() => GR.toast('Datos copiados.'), () => GR.toast('No se pudo copiar.', 'error'));
      }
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
