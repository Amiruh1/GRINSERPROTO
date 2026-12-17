'use strict';
// Grinser · panel de empresa: actualizar precios y stock desde un archivo Excel.
// El archivo se lee en el navegador con SheetJS (se descarga la primera vez que se usa).
// Cada fila se busca en el catálogo por id, SKU o nombre exacto; solo se cambian los productos
// encontrados y nunca se crean productos nuevos. Antes de guardar se muestra una vista previa.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const XLSX_URL = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
  // Huella del archivo: si el CDN entrega otro código, el navegador no lo ejecuta (SRI).
  const XLSX_SRI = 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT';
  const ALL_SHEETS = '*';
  const MAX_SKIPPED_SHOWN = 150;

  const FIELDS = {
    ignorar: 'No usar',
    id: 'ID del producto',
    sku: 'SKU / código',
    nombre: 'Nombre del producto',
    precio: 'Precio de venta (cliente)',
    precio_oferta: 'Precio de oferta',
    precio_especial: 'Precio técnico y distribuidor',
    stock: 'Stock (cantidad)',
  };
  const KEY_FIELDS = ['id', 'sku', 'nombre'];
  const VALUE_FIELDS = ['precio', 'precio_oferta', 'precio_especial', 'stock'];
  const FIELD_LABEL = {
    precio: 'Precio', precio_oferta: 'Oferta', precio_especial: 'Precio técnico y distribuidor', stock: 'Stock',
  };

  const state = {
    fileName: '',
    sheets: [], // [{ name, rows: [[...]] }]
    sheet: ALL_SHEETS,
    mapping: {}, // encabezado normalizado → campo
    headerText: {}, // encabezado normalizado → texto original
    result: null,
    saving: false,
  };

  // ── Utilidades ─────────────────────────────────────────────────────────
  let xlsxPromise = null;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxPromise) {
      xlsxPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = XLSX_URL;
        script.integrity = XLSX_SRI;
        script.crossOrigin = 'anonymous';
        script.async = true;
        script.onload = () => (window.XLSX ? resolve(window.XLSX) : reject(new Error('El lector de Excel no se inició.')));
        script.onerror = () => {
          xlsxPromise = null;
          script.remove();
          reject(new Error('No se pudo cargar el lector de Excel. Revisa tu conexión e inténtalo de nuevo.'));
        };
        document.head.appendChild(script);
      });
    }
    return xlsxPromise;
  }

  const plain = (value) => String(value == null ? '' : value)
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
  const normHeader = (value) => plain(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const normName = (value) => plain(value).toUpperCase().replace(/[^A-Z0-9]+/g, '');
  const normSku = (value) => plain(value).toLowerCase().replace(/\s+/g, '');
  const cellText = (value) => String(value == null ? '' : value).trim();
  const round2 = (value) => Math.round(Number(value) * 100) / 100;

  /** Campo que probablemente contiene una columna, según su encabezado y el nombre del archivo. */
  function guessField(header) {
    const h = normHeader(header);
    if (!h) return 'ignorar';
    // El nombre del archivo indica de qué lista es el precio: «…TECNICO…», «…DISTRIBUIDOR…» o de cliente.
    const file = normHeader(state.fileName);
    const technicianList = /tecnico/.test(file);
    const roleList = technicianList || /distribuidor|por mayor|mayorista/.test(file);
    if (/^(id|id producto)$/.test(h)) return 'id';
    if (/\b(sku|codigo|cod|referencia|part number)\b/.test(h)) return 'sku';
    if (/tecnico/.test(h)) return 'precio_especial';
    // En la lista de técnicos, la columna DISTRIBUIDOR no se usa por defecto: elige su uso en la vista previa.
    if (/distribuidor|por mayor|mayorista/.test(h)) return technicianList ? 'ignorar' : 'precio_especial';
    if (/oferta/.test(h)) return 'precio_oferta';
    if (/\b(precio|pvp|venta|cliente)\b/.test(h)) return roleList ? 'precio_especial' : 'precio';
    if (/\b(stock|cnt|cant|cantidad|existencia|existencias)\b/.test(h)) return 'stock';
    if (/\b(nombre|descripcion|description|producto|productos|repuesto|repuestos|articulo|detalle)\b/.test(h)) return 'nombre';
    return 'ignorar';
  }

  /** Lee un precio: 70 · "S/ 150" · "9 C/U" · "1,250.50". Los montos en dólares no se importan. */
  function parsePrice(raw) {
    if (raw === '' || raw == null) return { empty: true };
    if (typeof raw === 'number') return Number.isFinite(raw) ? { value: round2(raw) } : { error: 'no es un número' };
    const original = cellText(raw);
    if (!original) return { empty: true };
    if (/\$|usd|dolar/i.test(original) && !/s\//i.test(original)) return { error: `«${original}» está en dólares` };
    let text = original.replace(/s\/\.?/ig, '').replace(/c\/u/ig, '').replace(/\bsoles?\b/ig, '').trim();
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) text = text.replace(/,/g, '');
    else text = text.replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(text)) return { error: `«${original}» no es un precio` };
    return { value: round2(text) };
  }

  /** Lee una cantidad: 12 · "05" · "SIN STOCK" / "AGOTADO" = 0. */
  function parseStock(raw) {
    if (raw === '' || raw == null) return { empty: true };
    const original = cellText(raw);
    if (!original) return { empty: true };
    if (/^(sin stock|agotado|no queda|no hay)$/i.test(plain(original))) return { value: 0 };
    const number = typeof raw === 'number' ? raw : (/^\d+$/.test(original) ? Number(original) : NaN);
    if (!Number.isInteger(number) || number < 0) return { error: `«${original}» no es una cantidad entera` };
    return { value: number };
  }

  // ── Lectura del archivo ────────────────────────────────────────────────
  /**
   * Busca la fila de encabezados entre las primeras filas: la que reconoce más columnas de precio o stock.
   * Una celda vacía toma el texto de la fila de arriba (p. ej. «PRECIO» escrito sobre su columna).
   */
  function headerCells(rows, index) {
    const row = rows[index] || [];
    const above = rows[index - 1] || [];
    const width = Math.max(row.length, above.length);
    return Array.from({ length: width }, (_, col) => cellText(row[col]) || cellText(above[col]));
  }
  function headerScore(cells) {
    return new Set(cells.map(guessField).filter((field) => VALUE_FIELDS.includes(field))).size;
  }
  function detectHeader(rows) {
    let best = -1;
    let bestScore = 0;
    for (let index = 0; index < Math.min(rows.length, 25); index += 1) {
      const score = headerScore(headerCells(rows, index));
      if (score > bestScore) { best = index; bestScore = score; }
    }
    return best;
  }

  /** Columna → campo para una fila de encabezados. Si no hay columna de nombre, la primera con texto lo es. */
  function columnsFor(cells) {
    const keyOf = (text) => normHeader(text);
    cells.forEach((text) => {
      const key = keyOf(text);
      if (!key) return;
      if (!(key in state.headerText)) state.headerText[key] = text;
    });
    const hasKey = cells.some((text) => KEY_FIELDS.includes(state.mapping[keyOf(text)] ?? guessField(text)));
    if (!hasKey) {
      const first = cells.findIndex((text) => keyOf(text) && (state.mapping[keyOf(text)] ?? guessField(text)) === 'ignorar');
      if (first >= 0 && !(keyOf(cells[first]) in state.mapping)) state.mapping[keyOf(cells[first])] = 'nombre';
    }
    cells.forEach((text) => {
      const key = keyOf(text);
      if (key && !(key in state.mapping)) state.mapping[key] = guessField(text);
    });
    const used = new Set();
    return cells.map((text) => {
      const field = state.mapping[keyOf(text)] || 'ignorar';
      if (field === 'ignorar' || used.has(field)) return 'ignorar';
      used.add(field);
      return field;
    });
  }

  function selectedSheets() {
    return state.sheet === ALL_SHEETS ? state.sheets : state.sheets.filter((sheet) => sheet.name === state.sheet);
  }

  // ── Análisis: qué cambia en cada producto ───────────────────────────────
  function analyze() {
    const products = GR.adminCatalog.products();
    const byId = new Map(products.map((product) => [product.id, product]));
    const bySku = new Map();
    const byName = new Map();
    products.forEach((product) => {
      const sku = normSku(product.sku);
      if (sku) bySku.set(sku, bySku.has(sku) ? null : product);
      const name = normName(product.nombre);
      if (name) byName.set(name, byName.has(name) ? null : product);
    });
    const roleEditable = GR.rolePricesEditable();
    const updates = new Map(); // id → { product, values: { campo: valor } }
    const skipped = [];
    let rowsRead = 0;
    let roleIgnored = false;

    selectedSheets().forEach((sheet) => {
      const headerIndex = detectHeader(sheet.rows);
      if (headerIndex < 0) {
        if (state.sheet !== ALL_SHEETS) skipped.push({ where: sheet.name, text: '', reason: 'No se encontraron columnas de precio o stock.' });
        return;
      }
      let columns = columnsFor(headerCells(sheet.rows, headerIndex));
      for (let index = headerIndex + 1; index < sheet.rows.length; index += 1) {
        const row = sheet.rows[index] || [];
        if (!row.some((cell) => cellText(cell))) continue;
        // Una fila que repite encabezados (p. ej. «DESCRIPCION | PRECIO | STOCK») inicia una nueva tabla.
        const asText = row.map(cellText);
        if (headerScore(asText) >= 1 && !row.some((cell) => typeof cell === 'number' || /^\d/.test(cellText(cell)))) {
          columns = columnsFor(asText);
          continue;
        }
        const get = (field) => { const col = columns.indexOf(field); return col < 0 ? '' : row[col]; };
        const label = cellText(get('nombre')) || cellText(get('sku')) || cellText(get('id'));
        const where = `${sheet.name} · fila ${index + 1}`;
        const hasValues = VALUE_FIELDS.some((field) => cellText(get(field)));
        if (!label || !hasValues) continue;
        rowsRead += 1;

        let product = null;
        let ambiguous = false;
        const id = cellText(get('id'));
        const sku = normSku(get('sku'));
        const name = normName(get('nombre'));
        if (id && byId.has(id)) product = byId.get(id);
        if (!product && sku && bySku.has(sku)) { product = bySku.get(sku); ambiguous = !product; }
        if (!product && !ambiguous && name && byName.has(name)) { product = byName.get(name); ambiguous = !product; }
        if (!product) {
          skipped.push({ where, text: label, reason: ambiguous ? 'Hay varios productos con ese nombre o SKU; agrega el id.' : 'No está en el catálogo.' });
          continue;
        }

        const entry = updates.get(product.id) || { product, values: {}, notes: [] };
        VALUE_FIELDS.forEach((field) => {
          const raw = get(field);
          const parsed = field === 'stock' ? parseStock(raw) : parsePrice(raw);
          if (parsed.empty) return;
          if (parsed.error) { skipped.push({ where, text: label, reason: `${FIELD_LABEL[field]}: ${parsed.error}.` }); return; }
          if (field === 'precio_especial' && !roleEditable) { roleIgnored = true; return; }
          if (field === 'precio' && !(parsed.value > 0)) { skipped.push({ where, text: label, reason: 'El precio debe ser mayor que 0.' }); return; }
          // 0 en oferta o en un precio por rol significa «sin precio especial».
          const value = field !== 'precio' && field !== 'stock' && parsed.value === 0 ? null : parsed.value;
          if (field in entry.values && entry.values[field] !== value) {
            skipped.push({ where, text: label, reason: `Aparece más de una vez con distinto ${FIELD_LABEL[field].toLowerCase()} (${show(field, entry.values[field])} y ${show(field, value)}); se usa esta fila.` });
          }
          entry.values[field] = value;
        });
        updates.set(product.id, entry);
      }
    });

    // Diferencias con el catálogo actual y reglas de la tienda (la oferta debe ser menor al precio).
    const changes = [];
    updates.forEach((entry) => {
      const before = { ...entry.product, precio_especial: GR.precioEspecial(entry.product) };
      const after = { ...before };
      Object.entries(entry.values).forEach(([field, value]) => { after[field] = value; });
      if (after.precio_oferta != null && !(after.precio_oferta < after.precio)) {
        if ('precio_oferta' in entry.values) {
          skipped.push({ where: 'Oferta', text: before.nombre, reason: 'La oferta no es menor al precio; no se cambió.' });
          after.precio_oferta = before.precio_oferta != null && before.precio_oferta < after.precio ? before.precio_oferta : null;
        } else {
          after.precio_oferta = null;
          entry.notes.push('se quitó la oferta porque ya no es menor al precio');
        }
      }
      // El precio especial también cambia si a alguna de las dos columnas de la hoja le falta ese valor.
      const differs = (field) => (field === 'precio_especial' && field in entry.values
        ? Object.keys(GR.camposPrecioEspecial()).some((column) => (entry.product[column] ?? null) !== after[field])
        : (before[field] ?? null) !== (after[field] ?? null));
      const diffs = VALUE_FIELDS.filter(differs)
        .map((field) => ({ field, from: before[field] ?? null, to: after[field] ?? null }));
      if (diffs.length) changes.push({ id: before.id, nombre: before.nombre, diffs, notes: entry.notes, after });
    });
    state.result = { rowsRead, matched: updates.size, changes, skipped, roleIgnored };
  }

  // ── Vista ──────────────────────────────────────────────────────────────
  const show = (field, value) => (value == null ? '—' : field === 'stock' ? String(value) : GR.money(value));

  function renderSheetOptions() {
    const usable = state.sheets.filter((sheet) => detectHeader(sheet.rows) >= 0);
    $('#imp-sheet').innerHTML = state.sheets.map((sheet) => `<option value="${GR.esc(sheet.name)}">${GR.esc(sheet.name)}${detectHeader(sheet.rows) < 0 ? ' (sin columnas reconocidas)' : ''}</option>`).join('')
      + (usable.length > 1 ? `<option value="${ALL_SHEETS}">Todas las hojas (${usable.length}) — revisa los avisos de filas repetidas</option>` : '');
    // Por defecto, la primera hoja con datos: un libro puede tener hojas repetidas o cotizaciones.
    state.sheet = usable[0].name;
    $('#imp-sheet').value = state.sheet;
  }

  function renderMapping() {
    const keys = [];
    selectedSheets().forEach((sheet) => {
      const headerIndex = detectHeader(sheet.rows);
      if (headerIndex < 0) return;
      const groups = [headerCells(sheet.rows, headerIndex)];
      sheet.rows.slice(headerIndex + 1).forEach((row) => {
        const asText = (row || []).map(cellText);
        if (headerScore(asText) >= 1 && !(row || []).some((cell) => typeof cell === 'number' || /^\d/.test(cellText(cell)))) groups.push(asText);
      });
      groups.forEach((cells) => cells.forEach((text) => {
        const key = normHeader(text);
        if (key && !keys.includes(key)) keys.push(key);
      }));
    });
    $('#imp-map').innerHTML = keys.length ? keys.map((key) => `
      <label class="imp-map-item ${state.mapping[key] && state.mapping[key] !== 'ignorar' ? 'is-used' : ''}">
        <span title="${GR.esc(state.headerText[key] || key)}">${GR.esc(state.headerText[key] || key)}</span>
        <select data-map="${GR.esc(key)}">${Object.entries(FIELDS).map(([field, label]) =>
    `<option value="${field}" ${(state.mapping[key] || 'ignorar') === field ? 'selected' : ''}>${label}</option>`).join('')}</select>
      </label>`).join('') : '<p class="muted">Esta hoja no tiene columnas de precio o stock reconocibles.</p>';
  }

  function renderResult() {
    const result = state.result;
    const changed = result.changes.length;
    $('#imp-summary').innerHTML = `
      <div><b>${result.rowsRead}</b><small>filas con datos</small></div>
      <div><b>${result.matched}</b><small>productos encontrados</small></div>
      <div class="${changed ? 'is-ok' : ''}"><b>${changed}</b><small>productos cambian</small></div>
      <div class="${result.skipped.length ? 'is-warn' : ''}"><b>${result.skipped.length}</b><small>filas omitidas o con avisos</small></div>`;
    $('#imp-table').innerHTML = changed ? `
      <thead><tr><th>Producto</th><th>Cambios</th></tr></thead>
      <tbody>${result.changes.map((change) => `
        <tr>
          <td><b>${GR.esc(change.nombre)}</b></td>
          <td><ul class="imp-diffs">${change.diffs.map((diff) => `<li><span>${FIELD_LABEL[diff.field]}</span> ${show(diff.field, diff.from)} → <b>${show(diff.field, diff.to)}</b></li>`).join('')}
            ${change.notes.map((note) => `<li class="muted">${GR.esc(note.charAt(0).toUpperCase() + note.slice(1))}.</li>`).join('')}</ul></td>
        </tr>`).join('')}</tbody>`
      : `<tbody><tr><td class="muted center">${result.matched ? 'Los productos encontrados ya tienen esos precios y stock.' : 'Ninguna fila coincide con un producto del catálogo. Revisa que la columna del nombre o SKU esté bien elegida.'}</td></tr></tbody>`;
    const skipped = result.skipped;
    $('#imp-skipped-wrap').hidden = !skipped.length;
    $('#imp-skipped-title').textContent = `Ver ${skipped.length} fila${skipped.length === 1 ? '' : 's'} omitida${skipped.length === 1 ? '' : 's'} o con avisos`;
    $('#imp-skipped').innerHTML = skipped.slice(0, MAX_SKIPPED_SHOWN).map((item) =>
      `<li><small>${GR.esc(item.where)}</small> ${item.text ? `<b>${GR.esc(item.text)}</b> — ` : ''}${GR.esc(item.reason)}</li>`).join('')
      + (skipped.length > MAX_SKIPPED_SHOWN ? `<li class="muted">… y ${skipped.length - MAX_SKIPPED_SHOWN} más.</li>` : '');
    $('#imp-role-note').hidden = !result.roleIgnored;
    $('#imp-role-note').textContent = 'El precio de técnico y distribuidor del archivo no se aplicará: cierra sesión y vuelve a ingresar al panel para poder cambiarlo.';
    setApplying(false);
  }

  function refresh() {
    $('#imp-err').hidden = true;
    analyze(); // completa las columnas reconocidas antes de mostrarlas
    renderMapping();
    renderResult();
  }

  function setApplying(busy) {
    state.saving = busy;
    const button = $('#imp-apply');
    const count = state.result ? state.result.changes.length : 0;
    button.disabled = busy || !count;
    button.innerHTML = busy ? '<span class="spinner" aria-hidden="true"></span> Guardando…'
      : `${GR.icon('check', 17)} Aplicar ${count} cambio${count === 1 ? '' : 's'}`;
    document.querySelectorAll('#imp-dialog [data-dlg-close]').forEach((element) => { element.disabled = busy; });
  }

  // ── Acciones ───────────────────────────────────────────────────────────
  async function openFile(file) {
    if (!file) return;
    if (!GR.adminCatalog.canEdit()) {
      GR.toast('No hay conexión con Google Sheets. Recarga el panel cuando la conexión esté disponible.', 'error');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      GR.toast('El archivo supera los 15 MB.', 'error');
      return;
    }
    const button = $('#p-import');
    button.disabled = true;
    try {
      const XLSX = await loadXlsx();
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      state.fileName = file.name;
      state.mapping = {};
      state.headerText = {};
      state.sheet = ALL_SHEETS;
      state.sheets = workbook.SheetNames.map((name) => ({
        name,
        rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, raw: true, defval: '', blankrows: true }),
      }));
      if (!state.sheets.some((sheet) => detectHeader(sheet.rows) >= 0)) {
        throw new Error('No se encontraron columnas de precio o stock. La fila de títulos debe decir, por ejemplo, PRECIO, STOCK o CNT.');
      }
      $('#imp-file').innerHTML = `${GR.icon('file', 16)} <b>${GR.esc(file.name)}</b>`;
      renderSheetOptions();
      refresh();
      $('#imp-dialog').showModal();
    } catch (error) {
      GR.toast(`No se pudo leer el archivo: ${error.message}`, 'error');
    } finally {
      button.disabled = false;
      $('#p-import-file').value = '';
    }
  }

  async function apply() {
    const result = state.result;
    if (!result || !result.changes.length || state.saving) return;
    setApplying(true);
    const byId = new Map(result.changes.map((change) => [change.id, change]));
    const now = new Date().toISOString();
    const movements = [];
    // Se aplican sobre el catálogo actual del panel por si cambió mientras se revisaba el archivo.
    const next = GR.adminCatalog.products().map((product) => {
      const change = byId.get(product.id);
      if (!change) return product;
      const updated = { ...product };
      change.diffs.forEach((diff) => {
        Object.assign(updated, diff.field === 'precio_especial' ? GR.camposPrecioEspecial(diff.to) : { [diff.field]: diff.to });
      });
      if (updated.precio_oferta != null && !(updated.precio_oferta < updated.precio)) updated.precio_oferta = null;
      const stockDiff = change.diffs.find((diff) => diff.field === 'stock');
      if (stockDiff) {
        movements.push({
          id: GR.uid('mov'), productoId: product.id, tipo: 'ajuste', cantidad: stockDiff.to,
          antes: product.stock, despues: stockDiff.to, motivo: `Importación de Excel (${state.fileName})`.slice(0, 120), fecha: now,
        });
      }
      return updated;
    });
    try {
      await GR.adminCatalog.save(next, movements);
      $('#imp-dialog').close();
      GR.toast(`Se actualizaron ${result.changes.length} producto${result.changes.length === 1 ? '' : 's'} desde Excel.`);
    } catch (error) {
      $('#imp-err').textContent = `No se guardaron los cambios: ${error.message}`;
      $('#imp-err').hidden = false;
      setApplying(false);
    }
  }

  /** Descarga el catálogo en Excel con las columnas que se pueden volver a importar. */
  async function downloadTemplate() {
    const button = $('#p-template');
    button.disabled = true;
    try {
      const XLSX = await loadXlsx();
      const withRoles = GR.rolePricesEditable();
      const headers = ['id', 'sku', 'nombre', 'marca', 'categoria', 'precio', 'precio_oferta',
        ...(withRoles ? ['precio_tecnico_distribuidor'] : []), 'stock'];
      const rows = GR.adminCatalog.products().map((product) => [
        product.id, product.sku || '', product.nombre, product.marca || '', GR.cat(product.categoria).nombre,
        product.precio, product.precio_oferta ?? '',
        ...(withRoles ? [GR.precioEspecial(product) ?? ''] : []), product.stock,
      ]);
      const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      sheet['!cols'] = headers.map((header) => ({ wch: header === 'nombre' ? 48 : header === 'id' ? 16 : 14 }));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Productos');
      const today = new Date();
      const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      XLSX.writeFile(workbook, `catalogo-grinser-${stamp}.xlsx`);
      if (!withRoles && GR.sheetsConfigured) {
        GR.toast('El Excel no incluye el precio de técnico y distribuidor: vuelve a iniciar sesión en el panel para descargarlo.', 'error');
      }
    } catch (error) {
      GR.toast(`No se pudo generar el Excel: ${error.message}`, 'error');
    } finally {
      button.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('#p-import')) return;
    $('#p-import').addEventListener('click', () => $('#p-import-file').click());
    $('#p-import-file').addEventListener('change', (event) => openFile(event.target.files[0]));
    $('#p-template').addEventListener('click', downloadTemplate);
    $('#imp-sheet').addEventListener('change', (event) => { state.sheet = event.target.value; refresh(); });
    $('#imp-map').addEventListener('change', (event) => {
      const select = event.target.closest('[data-map]');
      if (!select) return;
      state.mapping[select.dataset.map] = select.value;
      refresh();
    });
    $('#imp-form').addEventListener('submit', (event) => { event.preventDefault(); apply(); });
    $('#imp-dialog').addEventListener('cancel', (event) => { if (state.saving) event.preventDefault(); });
  });
})();
