// Grinser · Libro de Reclamaciones virtual (hoja «Reclamaciones» + copia por correo).
//
// INSTALACIÓN (no reemplaza a Code.gs, se agrega al lado):
// 1. En el editor de Apps Script: «+» → Secuencia de comandos → nombre LibroReclamaciones → pega este archivo.
// 2. En Code.gs, dentro de doPost, justo ANTES de  throw new Error('Solicitud no reconocida.');  agrega:
//        if (parameters.action === 'registrar-reclamo') return registrarReclamo_(parameters, nonce);
// 3. Ejecuta una vez  prepararLibroReclamaciones  y acepta los permisos (hoja de cálculo y envío de correo).
// 4. Implementar → Administrar implementaciones → editar → Nueva versión. La URL /exec no cambia.
//
// Para responder: escribe la respuesta al correo del consumidor y completa «estado», «respuesta» y
// «fecha_respuesta» en la hoja. Plazo legal: 15 días hábiles, sin prórroga. No borres filas.

const RECLAMOS_SHEET = 'Reclamaciones';
const RECLAMOS_CORREO = 'ventas@grinsersac.com';
const RECLAMOS_PROVEEDOR = 'GRUPO INNOVA SERVICE S.A.C. · RUC 20601873223 · Jr. Lampa 960 Int. 105, Cercado de Lima – Lima';
const RECLAMOS_HEADERS = [
  'numero', 'fecha', 'tipo', 'nombre', 'documento_tipo', 'documento_numero', 'domicilio', 'telefono', 'email',
  'menor_edad', 'apoderado', 'apoderado_documento', 'bien_tipo', 'monto', 'pedido', 'bien_descripcion',
  'detalle', 'solicitud', 'estado', 'respuesta', 'fecha_respuesta',
];

function prepararLibroReclamaciones() {
  ensureSheet_(SpreadsheetApp.getActiveSpreadsheet(), RECLAMOS_SHEET, RECLAMOS_HEADERS, []);
  console.log('Hoja lista. Correos disponibles hoy: ' + MailApp.getRemainingDailyQuota());
}

/** Texto de varias líneas, sin caracteres de control y con un largo máximo. */
function reclamoTexto_(value, max) {
  return String(value == null ? '' : value).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max);
}

function leerReclamo_(parameters) {
  let data;
  try {
    data = JSON.parse(parameters.reclamo || '{}') || {};
  } catch (error) {
    throw new Error('Los datos del reclamo no son válidos.');
  }
  const line = (key, max) => cleanText_(data[key], max);
  const minor = data.menor_edad === true;
  const record = {
    tipo: line('tipo', 10),
    nombre: line('nombre', 150),
    documento_tipo: line('documento_tipo', 10),
    documento_numero: line('documento_numero', 15).toUpperCase(),
    domicilio: line('domicilio', 250),
    telefono: line('telefono', 20),
    email: line('email', 150).toLowerCase(),
    menor_edad: minor ? 'Sí' : 'No',
    apoderado: minor ? line('apoderado', 150) : '',
    apoderado_documento: minor ? line('apoderado_documento', 15).toUpperCase() : '',
    bien_tipo: line('bien_tipo', 10),
    monto: '',
    pedido: line('pedido', 40),
    bien_descripcion: reclamoTexto_(data.bien_descripcion, 500),
    detalle: reclamoTexto_(data.detalle, 2000),
    solicitud: reclamoTexto_(data.solicitud, 1000),
  };
  if (['Reclamo', 'Queja'].indexOf(record.tipo) < 0) throw new Error('Indica si es un reclamo o una queja.');
  if (record.nombre.length < 3) throw new Error('Escribe tu nombre completo.');
  const docs = { DNI: /^\d{8}$/, CE: /^[A-Z0-9]{8,12}$/, Pasaporte: /^[A-Z0-9]{6,12}$/, RUC: /^\d{11}$/ };
  if (!docs[record.documento_tipo] || !docs[record.documento_tipo].test(record.documento_numero)) {
    throw new Error('El número de documento no es válido.');
  }
  if (record.domicilio.length < 5) throw new Error('Escribe tu domicilio.');
  if (!/^\+?[\d ]{6,19}$/.test(record.telefono)) throw new Error('El teléfono no es válido.');
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(record.email)) throw new Error('El correo no es válido.');
  if (minor && (record.apoderado.length < 3 || record.apoderado_documento.length < 6)) {
    throw new Error('Completa los datos del padre, madre o apoderado.');
  }
  if (['Producto', 'Servicio'].indexOf(record.bien_tipo) < 0) throw new Error('Indica si es un producto o un servicio.');
  if (data.monto !== '' && data.monto != null) {
    const amount = Number(data.monto);
    if (!isFinite(amount) || amount < 0 || amount > 10000000) throw new Error('El monto reclamado no es válido.');
    record.monto = round2_(amount);
  }
  if (record.bien_descripcion.length < 3) throw new Error('Describe el producto o servicio.');
  if (record.detalle.length < 10) throw new Error('Cuéntanos el detalle del reclamo o queja.');
  if (record.solicitud.length < 3) throw new Error('Escribe qué solicitas.');
  return record;
}

function registrarReclamo_(parameters, nonce) {
  if (parameters.website) throw new Error('Solicitud no válida.'); // campo trampa para robots
  const record = leerReclamo_(parameters);
  const cache = CacheService.getScriptCache();
  const envio = /^[a-f0-9]{32}$/.test(parameters.envio || '') ? 'reclamo:' + parameters.envio : '';
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    // Reintento del mismo formulario (p. ej. se cortó la conexión): devuelve la hoja ya registrada.
    const previous = envio && cache.get(envio);
    if (previous) return registrationResult_(nonce, true, 'Hoja ya registrada.', JSON.parse(previous));
    throttle_('reclamo:' + record.email, 5, 3600);
    throttle_('reclamo:total', 60, 3600);

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    ensureSheet_(spreadsheet, RECLAMOS_SHEET, RECLAMOS_HEADERS, []);
    const sheet = spreadsheet.getSheetByName(RECLAMOS_SHEET);
    const now = new Date();
    const prefix = 'LR-' + Utilities.formatDate(now, 'America/Lima', 'yyyy') + '-';
    const last = sheet.getLastRow();
    const numbers = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((row) => [row[0].replace(/^'/, '')]) : [];
    const highest = numbers.reduce((max, row) => (
      row[0].indexOf(prefix) === 0 ? Math.max(max, Number(row[0].slice(prefix.length)) || 0) : max
    ), 0);
    record.numero = prefix + String(highest + 1).padStart(5, '0');
    record.fecha = Utilities.formatDate(now, 'America/Lima', 'dd/MM/yyyy HH:mm');
    record.estado = 'pendiente';
    if (sheet.getMaxRows() <= last) sheet.insertRowAfter(last);
    // El apóstrofo inicial guarda cada dato como texto (conserva ceros y anula fórmulas). No se usa setNumberFormat:
    // falla en varias columnas a la vez si la pestaña se convirtió en «Tabla» de Google Sheets.
    sheet.getRange(last + 1, 1, 1, RECLAMOS_HEADERS.length).setValues([RECLAMOS_HEADERS.map((header) => {
      const text = String(record[header] == null ? '' : record[header]);
      return text && "'" + text;
    })]);
    SpreadsheetApp.flush();
    if (envio) cache.put(envio, JSON.stringify({ numero: record.numero, fecha: record.fecha, correo: false }), 21600);
  } finally {
    lock.releaseLock();
  }
  // El reclamo ya quedó guardado: si un correo falla, no se pierde.
  const correo = enviarHojaReclamo_(record, record.email, RECLAMOS_CORREO);
  enviarHojaReclamo_(record, RECLAMOS_CORREO, record.email);
  const result = { numero: record.numero, fecha: record.fecha, correo: correo };
  if (envio) cache.put(envio, JSON.stringify(result), 21600);
  return registrationResult_(nonce, true, 'Hoja de reclamación registrada.', result);
}

function enviarHojaReclamo_(record, to, replyTo) {
  const lines = [
    'HOJA DE RECLAMACIÓN ' + record.numero,
    'Fecha: ' + record.fecha,
    RECLAMOS_PROVEEDOR,
    'Contacto de la empresa: ' + RECLAMOS_CORREO + ' · 986 385 044',
    '',
    '1. CONSUMIDOR',
    'Nombre: ' + record.nombre,
    'Documento: ' + record.documento_tipo + ' ' + record.documento_numero,
    'Domicilio: ' + record.domicilio,
    'Teléfono: ' + record.telefono,
    'Correo: ' + record.email,
  ];
  if (record.apoderado) lines.push('Padre, madre o apoderado: ' + record.apoderado + ' (' + record.apoderado_documento + ')');
  lines.push(
    '',
    '2. BIEN CONTRATADO',
    'Tipo: ' + record.bien_tipo,
    'Monto reclamado: ' + (record.monto === '' ? 'No indicado' : 'S/ ' + record.monto.toFixed(2)),
    'Pedido o comprobante: ' + (record.pedido || 'No indicado'),
    'Descripción: ' + record.bien_descripcion,
    '',
    '3. DETALLE (' + record.tipo.toUpperCase() + ')',
    record.detalle,
    '',
    'Pedido del consumidor:',
    record.solicitud,
    '',
    'El proveedor debe responder en un plazo no mayor a quince (15) días hábiles.',
    'La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.'
  );
  try {
    MailApp.sendEmail({
      to: to,
      replyTo: replyTo,
      name: 'Grinser · Libro de Reclamaciones',
      subject: record.tipo + ' ' + record.numero + ' · Libro de Reclamaciones',
      body: lines.join('\n'),
    });
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}
