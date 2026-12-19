// Grinser · Cotizaciones del panel de empresa (pestaña «Cotizaciones»). No descuentan stock ni van a SUNAT.
//
// INSTALACIÓN (se agrega al lado de Code.gs, no lo reemplaza):
// 1. En el editor de Apps Script: «+» → Secuencia de comandos → nombre Cotizaciones → pega este archivo.
// 2. En Code.gs, dentro de doPost, justo ANTES de  throw new Error('Solicitud no reconocida.');  agrega:
//        if (parameters.action === 'emitir-cotizacion' || parameters.action === 'listar-cotizaciones') return cotizaciones_(parameters, nonce);
// 3. Implementar → Administrar implementaciones → editar → Nueva versión. La URL /exec no cambia.

const COTIZACIONES_SHEET = 'Cotizaciones';
const COTIZACIONES_HEADERS = [
  'id', 'serie', 'numero', 'fecha', 'cliente_nombre', 'cliente_doc', 'cliente_direccion', 'cliente_telefono',
  'cliente_email', 'atencion', 'vendedor', 'vendedor_email', 'vendedor_telefono', 'entrega', 'lugar', 'validez',
  'pago', 'moneda', 'items', 'total', 'nota', 'creado',
];
// Numeración correlativa fija: COT-001, COT-002, COT-003…
const COTIZACIONES_SERIE = 'COT';
const COTIZACIONES_IGV = 0.18;

function cotizaciones_(parameters, nonce) {
  audit_(verifyAdmin_(parameters), parameters.action, parameters);
  if (parameters.action === 'listar-cotizaciones') {
    return registrationResult_(nonce, true, 'Cotizaciones.', { cotizaciones: listarCotizaciones_() });
  }
  return registrationResult_(nonce, true, 'Cotización guardada.', emitirCotizacion_(JSON.parse(parameters.cotizacion || '{}'), parameters.envio));
}

function cotizacionesSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, COTIZACIONES_SHEET, COTIZACIONES_HEADERS, []);
  return spreadsheet.getSheetByName(COTIZACIONES_SHEET);
}

function publicCotizacion_(row) {
  const r = {};
  // Los datos se guardan con un apóstrofo inicial (texto); si la hoja lo devuelve, aquí se quita.
  COTIZACIONES_HEADERS.forEach((header, index) => { r[header] = String(row[index] == null ? '' : row[index]).replace(/^'/, ''); });
  const total = Number(r.total) || 0;
  const subtotal = round2_(total / (1 + COTIZACIONES_IGV));
  return {
    tipo: 'cotizacion', id: r.id, serie: r.serie, numero: Number(r.numero) || 0, fecha: r.fecha,
    cliente: { nombre: r.cliente_nombre, numero: r.cliente_doc, direccion: r.cliente_direccion, telefono: r.cliente_telefono, email: r.cliente_email, atencion: r.atencion },
    vendedor: { nombre: r.vendedor, email: r.vendedor_email, telefono: r.vendedor_telefono },
    entrega: r.entrega, lugar: r.lugar, validez: r.validez, pago: r.pago, moneda: r.moneda,
    items: parseList_(r.items), subtotal: subtotal, igv: round2_(total - subtotal), total: total, nota: r.nota, creado: r.creado,
  };
}

function listarCotizaciones_() {
  const sheet = cotizacionesSheet_();
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, COTIZACIONES_HEADERS.length).getDisplayValues()
    .filter((row) => row[0]).map(publicCotizacion_).reverse();
}

function emitirCotizacion_(data, envioId) {
  const serie = COTIZACIONES_SERIE;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.fecha || ''))) throw new Error('Elige la fecha de la cotización.');
  const client = data.cliente || {};
  const seller = data.vendedor || {};
  const doc = cleanText_(client.numero, 15);
  if (doc && !/^(\d{8}|\d{11})$/.test(doc)) throw new Error('El documento debe ser un DNI de 8 dígitos o un RUC de 11 dígitos.');
  const rawItems = Array.isArray(data.items) ? data.items : [];
  if (!rawItems.length || rawItems.length > 40) throw new Error('Agrega de 1 a 40 productos.');
  const items = rawItems.map((item, index) => {
    const description = cleanMultiline_(item.descripcion, 3000);
    const quantity = Number(item.cantidad);
    // Con descuento, el precio se calcula aquí a partir del precio anterior.
    const discount = round2_(Number(item.descuento) || 0);
    const listPrice = round2_(Number(item.precio_lista) || 0);
    if (discount < 0 || discount >= 100 || (discount > 0 && !(listPrice > 0))) throw new Error('El descuento del producto ' + (index + 1) + ' no es válido.');
    const price = round2_(discount > 0 ? listPrice * (1 - discount / 100) : Number(item.precio));
    if (!description) throw new Error('Escribe la descripción del producto ' + (index + 1) + '.');
    if (!(quantity > 0) || quantity > 100000) throw new Error('La cantidad del producto ' + (index + 1) + ' no es válida.');
    if (!(price > 0) || price > 100000000) throw new Error('El precio del producto ' + (index + 1) + ' no es válido.');
    return {
      productId: cleanText_(item.productId, 80), descripcion: description, unidad: cleanText_(item.unidad, 6) || 'NIU',
      cantidad: quantity,
      precio_lista: discount > 0 ? listPrice : 0, descuento: discount, precio: price, total: round2_(quantity * price),
      imagenes: (Array.isArray(item.imagenes) ? item.imagenes : []).map((url) => cleanText_(url, 500))
        .filter((url) => /^(https:\/\/|\/?img\/)/i.test(url)).slice(0, 2),
    };
  });
  const itemsJson = JSON.stringify(items);
  if (itemsJson.length > 49000) throw new Error('Las descripciones son demasiado largas. Divide la cotización en dos.');
  const record = {
    serie: serie, fecha: String(data.fecha),
    cliente_nombre: cleanText_(client.nombre, 200) || 'CLIENTE OCASIONAL', cliente_doc: doc,
    cliente_direccion: cleanText_(client.direccion, 250), cliente_telefono: cleanText_(client.telefono, 30),
    cliente_email: cleanText_(client.email, 150), atencion: cleanText_(client.atencion, 100),
    vendedor: cleanText_(seller.nombre, 100), vendedor_email: cleanText_(seller.email, 150), vendedor_telefono: cleanText_(seller.telefono, 30),
    entrega: cleanText_(data.entrega, 80), lugar: cleanText_(data.lugar, 100), validez: cleanText_(data.validez, 50), pago: cleanText_(data.pago, 80),
    moneda: data.moneda === 'USD' ? 'USD' : 'PEN', items: itemsJson,
    total: round2_(items.reduce((sum, item) => sum + item.total, 0)), nota: cleanText_(data.nota, 500), creado: new Date().toISOString(),
  };
  const cache = CacheService.getScriptCache();
  const envio = /^[a-f0-9]{32}$/.test(envioId || '') ? 'cotizacion:' + envioId : '';
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = cotizacionesSheet_();
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, COTIZACIONES_HEADERS.length).getDisplayValues().map((row) => row.map((text) => text.replace(/^'/, ''))) : [];
    // Reintento del mismo formulario (se cortó la conexión): devuelve la cotización ya guardada.
    const previousId = envio && cache.get(envio);
    const previous = previousId && rows.find((row) => row[0] === previousId);
    if (previous) return publicCotizacion_(previous);
    const highest = rows.reduce((max, row) => (row[1] === serie ? Math.max(max, Number(row[2]) || 0) : max), 0);
    record.numero = highest + 1;
    record.id = serie + '-' + String(record.numero).padStart(3, '0');
    // El apóstrofo inicial guarda cada dato como texto (conserva ceros y anula fórmulas). No se usa setNumberFormat:
    // falla en varias columnas a la vez si la pestaña se convirtió en «Tabla» de Google Sheets.
    const row = COTIZACIONES_HEADERS.map((header) => String(record[header]) && "'" + record[header]);
    if (sheet.getMaxRows() <= last) sheet.insertRowAfter(last);
    sheet.getRange(last + 1, 1, 1, COTIZACIONES_HEADERS.length).setValues([row]);
    SpreadsheetApp.flush();
    if (envio) cache.put(envio, record.id, 21600);
    return publicCotizacion_(row);
  } finally {
    lock.releaseLock();
  }
}
