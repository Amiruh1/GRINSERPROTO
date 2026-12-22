// Grinser · solicitudes para ser técnico o distribuidor (hoja «SolicitudesRol» + aviso por correo).
// El formulario está en el pie de página de la tienda y pide iniciar sesión. Al aceptar la solicitud en el panel
// («Usuarios y roles»), la cuenta de la persona pasa al rol pedido y ve los precios de ese rol.
//
// INSTALACIÓN (se agrega al lado de Code.gs, no lo reemplaza):
// 1. En el editor de Apps Script: «+» → Secuencia de comandos → nombre SolicitudesRol → pega este archivo.
// 2. En Code.gs, dentro de doPost, justo ANTES de  throw new Error('Solicitud no reconocida.');  agrega:
//        if (/^(solicitar|listar-solicitudes|resolver-solicitud)-rol$/.test(parameters.action)) return solicitudesRol_(parameters, nonce);
// 3. Ejecuta una vez  prepararSolicitudesRol  y acepta los permisos (hoja de cálculo y envío de correo).
// 4. Implementar → Administrar implementaciones → editar → Nueva versión. La URL /exec no cambia.
//
// Correo que recibe las solicitudes: cámbialo aquí cuando tengas el correo corporativo y publica una nueva versión.
const SOLICITUDES_ROL_CORREO = 'copierinnovaservice@gmail.com';
const SOLICITUDES_ROL_SHEET = 'SolicitudesRol';
const SOLICITUDES_ROL_HEADERS = [
  'id', 'fecha', 'rol', 'estado', 'nombre', 'documento', 'telefono', 'email', 'ciudad', 'empresa',
  'detalle', 'mensaje', 'resuelto', 'nota',
];
const SOLICITUDES_ROL_NOMBRES = { tecnico: 'Técnico', distribuidor: 'Distribuidor' };

function prepararSolicitudesRol() {
  ensureSheet_(SpreadsheetApp.getActiveSpreadsheet(), SOLICITUDES_ROL_SHEET, SOLICITUDES_ROL_HEADERS, []);
  console.log('Hoja lista. Correos disponibles hoy: ' + MailApp.getRemainingDailyQuota());
}

function solicitudesRol_(parameters, nonce) {
  if (parameters.action === 'solicitar-rol') return registrarSolicitudRol_(parameters, nonce);
  audit_(verifyAdmin_(parameters), parameters.action, parameters);
  if (parameters.action === 'listar-solicitudes-rol') {
    return registrationResult_(nonce, true, 'Solicitudes.', { solicitudes: listarSolicitudesRol_() });
  }
  return registrationResult_(nonce, true, 'Solicitud actualizada.', { solicitud: resolverSolicitudRol_(parameters) });
}

function solicitudesRolSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, SOLICITUDES_ROL_SHEET, SOLICITUDES_ROL_HEADERS, []);
  return spreadsheet.getSheetByName(SOLICITUDES_ROL_SHEET);
}

function solicitudRolTexto_(value, max) {
  return String(value == null ? '' : value).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max);
}

function publicSolicitudRol_(row) {
  const r = {};
  SOLICITUDES_ROL_HEADERS.forEach((header, index) => { r[header] = String(row[index] == null ? '' : row[index]).replace(/^'/, ''); });
  try { r.detalle = JSON.parse(r.detalle || '{}'); } catch (error) { r.detalle = {}; }
  return r;
}

function listarSolicitudesRol_() {
  const sheet = solicitudesRolSheet_();
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, SOLICITUDES_ROL_HEADERS.length).getDisplayValues()
    .filter((row) => row[0]).map(publicSolicitudRol_).reverse();
}

function leerSolicitudRol_(parameters) {
  let data;
  try {
    data = JSON.parse(parameters.solicitud || '{}') || {};
  } catch (error) {
    throw new Error('Los datos de la solicitud no son válidos.');
  }
  const line = (key, max) => cleanText_(data[key], max);
  const list = (key) => (Array.isArray(data[key]) ? data[key] : []).map((item) => cleanText_(item, 40)).filter(Boolean).slice(0, 12);
  const record = {
    rol: line('rol', 20),
    nombre: line('nombre', 150),
    documento: line('documento', 15).toUpperCase(),
    telefono: line('telefono', 20),
    email: line('email', 150).toLowerCase(),
    ciudad: line('ciudad', 100),
    empresa: line('empresa', 150),
    mensaje: solicitudRolTexto_(data.mensaje, 1000),
  };
  if (!SOLICITUDES_ROL_NOMBRES[record.rol]) throw new Error('Elige si postulas como técnico o como distribuidor.');
  if (record.nombre.length < 3) throw new Error('Escribe tu nombre completo.');
  if (!/^(\d{8}|\d{11})$/.test(record.documento)) throw new Error('Escribe tu DNI (8 dígitos) o RUC (11 dígitos).');
  if (!/^\+?[\d ]{7,19}$/.test(record.telefono)) throw new Error('El teléfono no es válido.');
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(record.email)) throw new Error('El correo no es válido.');
  if (record.ciudad.length < 2) throw new Error('Escribe tu ciudad o departamento.');
  let detalle;
  if (record.rol === 'tecnico') {
    detalle = {
      especialidad: list('especialidad'), marcas: list('marcas'),
      experiencia: line('experiencia', 30), taller: line('taller', 10),
    };
    if (!detalle.especialidad.length) throw new Error('Elige al menos una especialidad.');
    if (!detalle.experiencia) throw new Error('Indica tus años de experiencia.');
  } else {
    detalle = {
      giro: line('giro', 60), zona: line('zona', 150), compra: line('compra', 40), web: line('web', 200),
    };
    if (!/^\d{11}$/.test(record.documento)) throw new Error('Para ser distribuidor necesitamos el RUC (11 dígitos).');
    if (record.empresa.length < 3) throw new Error('Escribe la razón social.');
    if (!detalle.giro) throw new Error('Indica el giro del negocio.');
    if (detalle.zona.length < 3) throw new Error('Indica la zona donde distribuirías.');
  }
  record.detalle = JSON.stringify(detalle);
  return record;
}

function registrarSolicitudRol_(parameters, nonce) {
  if (parameters.website) throw new Error('Solicitud no válida.'); // campo trampa para robots
  const record = leerSolicitudRol_(parameters);
  const cache = CacheService.getScriptCache();
  const envio = /^[a-f0-9]{32}$/.test(parameters.envio || '') ? 'solicitud-rol:' + parameters.envio : '';
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const previous = envio && cache.get(envio);
    if (previous) return registrationResult_(nonce, true, 'Solicitud ya registrada.', JSON.parse(previous));
    throttle_('solicitud-rol:' + record.email, 3, 3600);
    throttle_('solicitud-rol:total', 40, 3600);
    const sheet = solicitudesRolSheet_();
    const last = sheet.getLastRow();
    const now = new Date();
    record.id = 'SR-' + Utilities.formatDate(now, 'America/Lima', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
    record.fecha = Utilities.formatDate(now, 'America/Lima', 'dd/MM/yyyy HH:mm');
    record.estado = 'pendiente';
    if (sheet.getMaxRows() <= last) sheet.insertRowAfter(last);
    // El apóstrofo inicial guarda cada dato como texto (conserva ceros y anula fórmulas).
    sheet.getRange(last + 1, 1, 1, SOLICITUDES_ROL_HEADERS.length).setValues([SOLICITUDES_ROL_HEADERS.map((header) => {
      const text = String(record[header] == null ? '' : record[header]);
      return text && "'" + text;
    })]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  // La solicitud ya quedó guardada: si un correo falla, no se pierde.
  const rolNombre = SOLICITUDES_ROL_NOMBRES[record.rol];
  const detalle = JSON.parse(record.detalle);
  const lines = [
    'NUEVA SOLICITUD DE ' + rolNombre.toUpperCase() + ' · ' + record.id,
    'Fecha: ' + record.fecha,
    '',
    'Nombre: ' + record.nombre,
    'DNI / RUC: ' + record.documento,
    record.empresa ? 'Empresa: ' + record.empresa : null,
    'Teléfono / WhatsApp: ' + record.telefono,
    'Correo (cuenta de la tienda): ' + record.email,
    'Ciudad: ' + record.ciudad,
  ];
  if (record.rol === 'tecnico') {
    lines.push('Especialidad: ' + detalle.especialidad.join(', '), 'Marcas que atiende: ' + (detalle.marcas.join(', ') || 'No indicó'),
      'Experiencia: ' + detalle.experiencia, 'Taller propio: ' + (detalle.taller || 'No indicó'));
  } else {
    lines.push('Giro del negocio: ' + detalle.giro, 'Zona de distribución: ' + detalle.zona,
      'Compra mensual estimada: ' + (detalle.compra || 'No indicó'), 'Web o redes: ' + (detalle.web || 'No indicó'));
  }
  if (record.mensaje) lines.push('', 'Mensaje:', record.mensaje);
  lines.push('', 'Para aceptarla o rechazarla: panel de empresa → Usuarios y roles → Solicitudes.');
  const enviado = enviarCorreoSolicitudRol_(SOLICITUDES_ROL_CORREO, record.email,
    'Solicitud de ' + rolNombre.toLowerCase() + ' · ' + record.nombre, lines.filter((line) => line !== null).join('\n'));
  enviarCorreoSolicitudRol_(record.email, SOLICITUDES_ROL_CORREO, 'Recibimos tu solicitud de ' + rolNombre.toLowerCase(), [
    'Hola ' + record.nombre + ':',
    '',
    'Recibimos tu solicitud para ser ' + rolNombre.toLowerCase() + ' de Grinser (N.° ' + record.id + ').',
    'La revisaremos y te avisaremos por este medio. Cuando sea aceptada, al iniciar sesión con ' + record.email + ' verás los precios especiales del catálogo.',
    '',
    'Fotocopiadoras Grinser · GRUPO INNOVA SERVICE S.A.C. · 986 385 044',
  ].join('\n'));
  const result = { id: record.id, fecha: record.fecha, correo: enviado };
  if (envio) cache.put(envio, JSON.stringify(result), 21600);
  return registrationResult_(nonce, true, 'Solicitud registrada.', result);
}

/** Marca la solicitud como aceptada o rechazada y avisa por correo. El rol de la cuenta lo cambia el panel con update-user. */
function resolverSolicitudRol_(parameters) {
  const id = cleanText_(parameters.id, 40);
  const estado = cleanText_(parameters.estado, 20);
  const nota = solicitudRolTexto_(parameters.nota, 500);
  if (['aceptada', 'rechazada'].indexOf(estado) < 0) throw new Error('Estado no válido.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let record;
  try {
    const sheet = solicitudesRolSheet_();
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((row) => row[0].replace(/^'/, '')) : [];
    const index = ids.indexOf(id);
    if (index < 0) throw new Error('No se encontró la solicitud.');
    const rowNumber = index + 2;
    const col = (header) => SOLICITUDES_ROL_HEADERS.indexOf(header) + 1;
    sheet.getRange(rowNumber, col('estado')).setValue("'" + estado);
    sheet.getRange(rowNumber, col('resuelto')).setValue("'" + Utilities.formatDate(new Date(), 'America/Lima', 'dd/MM/yyyy HH:mm'));
    sheet.getRange(rowNumber, col('nota')).setValue(nota ? "'" + nota : '');
    SpreadsheetApp.flush();
    record = publicSolicitudRol_(sheet.getRange(rowNumber, 1, 1, SOLICITUDES_ROL_HEADERS.length).getDisplayValues()[0]);
  } finally {
    lock.releaseLock();
  }
  const rolNombre = SOLICITUDES_ROL_NOMBRES[record.rol] || record.rol;
  const body = estado === 'aceptada'
    ? ['Hola ' + record.nombre + ':', '', '¡Tu solicitud para ser ' + rolNombre.toLowerCase() + ' de Grinser fue aceptada!',
      'Inicia sesión en la tienda con ' + record.email + ' para ver tus precios especiales. Si ya tenías la sesión abierta, ciérrala y vuelve a ingresar.']
    : ['Hola ' + record.nombre + ':', '', 'Revisamos tu solicitud para ser ' + rolNombre.toLowerCase() + ' de Grinser y por ahora no pudimos aceptarla.'];
  if (nota) body.push('', nota);
  body.push('', 'Fotocopiadoras Grinser · GRUPO INNOVA SERVICE S.A.C. · 986 385 044');
  enviarCorreoSolicitudRol_(record.email, SOLICITUDES_ROL_CORREO,
    'Tu solicitud de ' + rolNombre.toLowerCase() + ' fue ' + estado, body.join('\n'));
  return record;
}

function enviarCorreoSolicitudRol_(to, replyTo, subject, body) {
  try {
    MailApp.sendEmail({ to: to, replyTo: replyTo, name: 'Fotocopiadoras Grinser', subject: subject, body: body });
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}
