// Grinser · Foros y tutoriales.
// - Hoja «Foros»: temas que el administrador crea o edita en el panel. Los de fábrica están en js/foros-data.js:
//   un registro aquí con el mismo id los reemplaza (o los oculta con activo = no).
// - Hoja «PreguntasForo»: preguntas de la comunidad. Cada cuenta pregunta en su foro; el administrador responde en
//   el panel, la respuesta se publica en el foro y la persona recibe un correo.
// - Hoja «VotosForo»: «¿Te sirvió esta guía?» (sí / no) por tema.
//
// INSTALACIÓN (se agrega al lado de Code.gs, no lo reemplaza):
// 1. En el editor de Apps Script: «+» → Secuencia de comandos → nombre ForosGrinser → pega este archivo.
// 2. En Code.gs, dentro de doPost, justo ANTES de  throw new Error('Solicitud no reconocida.');  agrega:
//        if (/^listar-foros$|-foro$/.test(parameters.action)) return forosGrinser_(parameters, nonce);
//    (Si ya tenías la línea anterior con «listar-foros|guardar-tema-foro|borrar-tema-foro», reemplázala por esta.)
// 3. Ejecuta una vez  prepararForos  (crea las hojas).
// 4. Implementar → Administrar implementaciones → editar → Nueva versión. La URL /exec no cambia.
const FOROS_SHEET = 'Foros';
const FOROS_HEADERS = ['id', 'rol', 'orden', 'icono', 'titulo', 'resumen', 'videos', 'pasos', 'consejo', 'activo', 'actualizado'];
const FOROS_ROLES = ['cliente', 'tecnico', 'distribuidor'];
const FOROS_CACHE = 'foros:lista';
const PREGUNTAS_SHEET = 'PreguntasForo';
const PREGUNTAS_HEADERS = ['id', 'fecha', 'rol', 'tema', 'nombre', 'email', 'pregunta', 'respuesta', 'estado', 'publicada', 'respondida'];
const PREGUNTAS_CACHE = 'foros:preguntas';
const VOTOS_SHEET = 'VotosForo';
const VOTOS_HEADERS = ['tema', 'si', 'no', 'actualizado'];

function prepararForos() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, FOROS_SHEET, FOROS_HEADERS, []);
  ensureSheet_(spreadsheet, PREGUNTAS_SHEET, PREGUNTAS_HEADERS, []);
  ensureSheet_(spreadsheet, VOTOS_SHEET, VOTOS_HEADERS, []);
  console.log('Hojas «' + FOROS_SHEET + '», «' + PREGUNTAS_SHEET + '» y «' + VOTOS_SHEET + '» listas.');
}

function forosGrinser_(parameters, nonce) {
  const action = parameters.action;
  // Públicas: leer los foros, preguntar y votar.
  if (action === 'listar-foros') return registrationResult_(nonce, true, 'Foros.', { temas: listarTemasForo_() });
  if (action === 'listar-preguntas-foro') return registrationResult_(nonce, true, 'Preguntas.', { preguntas: preguntasPublicadas_() });
  if (action === 'preguntar-foro') return registrationResult_(nonce, true, 'Pregunta recibida.', registrarPreguntaForo_(parameters));
  if (action === 'votar-guia-foro') return registrationResult_(nonce, true, 'Voto registrado.', votarGuiaForo_(parameters));
  // Solo administración.
  audit_(verifyAdmin_(parameters), action, parameters);
  if (action === 'guardar-tema-foro') return registrationResult_(nonce, true, 'Tema guardado.', { tema: guardarTemaForo_(parameters) });
  if (action === 'borrar-tema-foro') {
    borrarTemaForo_(cleanText_(parameters.id, 60));
    return registrationResult_(nonce, true, 'Tema eliminado.', { id: parameters.id });
  }
  if (action === 'admin-preguntas-foro') return registrationResult_(nonce, true, 'Preguntas.', { preguntas: todasLasPreguntas_(), votos: listarVotosForo_() });
  if (action === 'responder-pregunta-foro') return registrationResult_(nonce, true, 'Respuesta guardada.', { pregunta: responderPreguntaForo_(parameters) });
  if (action === 'borrar-pregunta-foro') {
    borrarFilaPorId_(PREGUNTAS_SHEET, PREGUNTAS_HEADERS, cleanText_(parameters.id, 40));
    CacheService.getScriptCache().remove(PREGUNTAS_CACHE);
    return registrationResult_(nonce, true, 'Pregunta eliminada.', { id: parameters.id });
  }
  throw new Error('Solicitud no reconocida.');
}

function forosSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, FOROS_SHEET, FOROS_HEADERS, []);
  return spreadsheet.getSheetByName(FOROS_SHEET);
}

function foroTexto_(value, max) {
  return String(value == null ? '' : value).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max);
}

function filaATemaForo_(row) {
  const t = {};
  FOROS_HEADERS.forEach((header, index) => { t[header] = String(row[index] == null ? '' : row[index]).replace(/^'/, ''); });
  ['videos', 'pasos'].forEach((key) => { try { t[key] = JSON.parse(t[key] || '[]'); } catch (error) { t[key] = []; } });
  t.orden = Number(t.orden) || 0;
  t.activo = t.activo !== 'no';
  return t;
}

/** Lista pública (los temas no tienen datos privados). Se guarda 10 minutos en caché para no leer la hoja en cada visita. */
function listarTemasForo_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(FOROS_CACHE);
  if (cached) return JSON.parse(cached);
  const sheet = forosSheet_();
  const temas = sheet.getLastRow() < 2 ? [] : sheet.getRange(2, 1, sheet.getLastRow() - 1, FOROS_HEADERS.length)
    .getDisplayValues().filter((row) => row[0]).map(filaATemaForo_);
  const json = JSON.stringify(temas);
  if (json.length < 90000) cache.put(FOROS_CACHE, json, 600);
  return temas;
}

function guardarTemaForo_(parameters) {
  let data;
  try {
    data = JSON.parse(parameters.tema || '{}') || {};
  } catch (error) {
    throw new Error('Los datos del tema no son válidos.');
  }
  const tema = {
    id: cleanText_(data.id, 60),
    rol: cleanText_(data.rol, 20),
    orden: Math.max(0, Math.min(9999, Math.round(Number(data.orden) || 0))),
    icono: cleanText_(data.icono, 30),
    titulo: cleanText_(data.titulo, 120),
    resumen: foroTexto_(data.resumen, 400),
    videos: (Array.isArray(data.videos) ? data.videos : []).slice(0, 8).map((video) => ({
      url: cleanText_(video && video.url, 300),
      titulo: cleanText_(video && video.titulo, 150),
      autor: cleanText_(video && video.autor, 100),
    })).filter((video) => /^https:\/\//.test(video.url)),
    pasos: (Array.isArray(data.pasos) ? data.pasos : []).slice(0, 30).map((paso) => foroTexto_(paso, 600)).filter(Boolean),
    consejo: foroTexto_(data.consejo, 600),
    activo: data.activo === false ? 'no' : 'si',
  };
  if (!/^[a-z0-9-]{3,60}$/.test(tema.id)) throw new Error('El identificador del tema no es válido.');
  if (FOROS_ROLES.indexOf(tema.rol) < 0) throw new Error('Elige el foro del tema.');
  if (tema.titulo.length < 3) throw new Error('Escribe el título del tema.');
  const row = FOROS_HEADERS.map((header) => {
    if (header === 'actualizado') return "'" + Utilities.formatDate(new Date(), 'America/Lima', 'dd/MM/yyyy HH:mm');
    const value = header === 'videos' || header === 'pasos' ? JSON.stringify(tema[header]) : String(tema[header]);
    return value === '' ? '' : "'" + value; // el apóstrofo guarda todo como texto (anula fórmulas)
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = forosSheet_();
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((r) => r[0].replace(/^'/, '')) : [];
    const index = ids.indexOf(tema.id);
    if (index >= 0) {
      sheet.getRange(index + 2, 1, 1, FOROS_HEADERS.length).setValues([row]);
    } else {
      if (ids.length >= 500) throw new Error('Se alcanzó el máximo de 500 temas.');
      sheet.getRange(last + 1, 1, 1, FOROS_HEADERS.length).setValues([row]);
    }
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove(FOROS_CACHE);
  return filaATemaForo_(row);
}

function borrarTemaForo_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = forosSheet_();
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((r) => r[0].replace(/^'/, '')) : [];
    const index = ids.indexOf(id);
    if (index < 0) throw new Error('No se encontró el tema.');
    sheet.deleteRow(index + 2);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove(FOROS_CACHE);
}

// ── Preguntas de la comunidad ────────────────────────────────────────────────
function hojaForo_(name, headers) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, name, headers, []);
  return spreadsheet.getSheetByName(name);
}

function filasForo_(name, headers) {
  const sheet = hojaForo_(name, headers);
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getDisplayValues().filter((row) => row[0]).map((row) => {
    const r = {};
    headers.forEach((header, index) => { r[header] = String(row[index] == null ? '' : row[index]).replace(/^'/, ''); });
    return r;
  });
}

function borrarFilaPorId_(name, headers, id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = hojaForo_(name, headers);
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((r) => r[0].replace(/^'/, '')) : [];
    const index = ids.indexOf(id);
    if (index < 0) throw new Error('No se encontró el registro.');
    sheet.deleteRow(index + 2);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

/** Lo que ve la tienda: solo preguntas respondidas y publicadas, sin correo y con el nombre de pila. */
function preguntasPublicadas_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(PREGUNTAS_CACHE);
  if (cached) return JSON.parse(cached);
  const lista = filasForo_(PREGUNTAS_SHEET, PREGUNTAS_HEADERS)
    .filter((p) => p.estado === 'respondida' && p.publicada === 'si')
    .map((p) => ({ id: p.id, fecha: p.fecha, rol: p.rol, tema: p.tema, nombre: p.nombre.split(' ')[0], pregunta: p.pregunta, respuesta: p.respuesta, respondida: p.respondida }))
    .reverse();
  const json = JSON.stringify(lista);
  if (json.length < 90000) cache.put(PREGUNTAS_CACHE, json, 600);
  return lista;
}

function todasLasPreguntas_() {
  return filasForo_(PREGUNTAS_SHEET, PREGUNTAS_HEADERS).reverse();
}

function registrarPreguntaForo_(parameters) {
  if (parameters.website) throw new Error('Solicitud no válida.'); // campo trampa para robots
  const pregunta = {
    rol: cleanText_(parameters.rol, 20),
    tema: cleanText_(parameters.tema, 60),
    nombre: cleanText_(parameters.nombre, 120),
    email: cleanText_(parameters.email, 150).toLowerCase(),
    pregunta: foroTexto_(parameters.pregunta, 1200),
  };
  if (FOROS_ROLES.indexOf(pregunta.rol) < 0) throw new Error('Foro no válido.');
  if (pregunta.tema && !/^[a-z0-9-]{3,60}$/.test(pregunta.tema)) pregunta.tema = '';
  if (pregunta.nombre.length < 2) throw new Error('Inicia sesión para preguntar.');
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(pregunta.email)) throw new Error('Inicia sesión para preguntar.');
  if (pregunta.pregunta.length < 10) throw new Error('Escribe tu pregunta con un poco más de detalle.');
  const cache = CacheService.getScriptCache();
  const envio = /^[a-f0-9]{32}$/.test(parameters.envio || '') ? 'pregunta-foro:' + parameters.envio : '';
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const previous = envio && cache.get(envio);
    if (previous) return JSON.parse(previous);
    throttle_('pregunta-foro:' + pregunta.email, 5, 3600);
    throttle_('pregunta-foro:total', 60, 3600);
    const now = new Date();
    pregunta.id = 'PF-' + Utilities.formatDate(now, 'America/Lima', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
    pregunta.fecha = Utilities.formatDate(now, 'America/Lima', 'dd/MM/yyyy HH:mm');
    pregunta.estado = 'pendiente';
    pregunta.publicada = 'no';
    const sheet = hojaForo_(PREGUNTAS_SHEET, PREGUNTAS_HEADERS);
    const last = sheet.getLastRow();
    sheet.getRange(last + 1, 1, 1, PREGUNTAS_HEADERS.length).setValues([PREGUNTAS_HEADERS.map((header) => {
      const text = String(pregunta[header] == null ? '' : pregunta[header]);
      return text && "'" + text;
    })]);
    SpreadsheetApp.flush();
    const result = { id: pregunta.id, fecha: pregunta.fecha };
    if (envio) cache.put(envio, JSON.stringify(result), 21600);
    return result;
  } finally {
    lock.releaseLock();
  }
}

function responderPreguntaForo_(parameters) {
  const id = cleanText_(parameters.id, 40);
  const respuesta = foroTexto_(parameters.respuesta, 3000);
  const publicada = String(parameters.publicada) === 'no' ? 'no' : 'si';
  const avisar = String(parameters.avisar) !== 'no';
  if (respuesta.length < 2) throw new Error('Escribe la respuesta.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let record;
  try {
    const sheet = hojaForo_(PREGUNTAS_SHEET, PREGUNTAS_HEADERS);
    const last = sheet.getLastRow();
    const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((r) => r[0].replace(/^'/, '')) : [];
    const index = ids.indexOf(id);
    if (index < 0) throw new Error('No se encontró la pregunta.');
    const rowNumber = index + 2;
    const col = (header) => PREGUNTAS_HEADERS.indexOf(header) + 1;
    sheet.getRange(rowNumber, col('respuesta')).setValue("'" + respuesta);
    sheet.getRange(rowNumber, col('estado')).setValue("'respondida");
    sheet.getRange(rowNumber, col('publicada')).setValue("'" + publicada);
    sheet.getRange(rowNumber, col('respondida')).setValue("'" + Utilities.formatDate(new Date(), 'America/Lima', 'dd/MM/yyyy HH:mm'));
    SpreadsheetApp.flush();
    const row = sheet.getRange(rowNumber, 1, 1, PREGUNTAS_HEADERS.length).getDisplayValues()[0];
    record = {};
    PREGUNTAS_HEADERS.forEach((header, i) => { record[header] = String(row[i]).replace(/^'/, ''); });
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove(PREGUNTAS_CACHE);
  if (avisar) {
    try {
      MailApp.sendEmail({
        to: record.email,
        name: 'Fotocopiadoras Grinser',
        subject: 'Respondimos tu pregunta en el foro de Grinser',
        body: ['Hola ' + record.nombre.split(' ')[0] + ':', '', 'Tu pregunta:', record.pregunta, '', 'Nuestra respuesta:', respuesta, '',
          publicada === 'si' ? 'También la puedes ver en Foros y tutoriales: https://grinsersac.com/foros' : '',
          '', 'Fotocopiadoras Grinser · GRUPO INNOVA SERVICE S.A.C. · 986 385 044'].join('\n'),
      });
    } catch (error) {
      console.error(error);
    }
  }
  return record;
}

// ── «¿Te sirvió esta guía?» ──────────────────────────────────────────────────
function votarGuiaForo_(parameters) {
  const tema = cleanText_(parameters.tema, 60);
  const voto = String(parameters.voto) === 'no' ? 'no' : 'si';
  if (!/^[a-z0-9-]{3,60}$/.test(tema)) throw new Error('Tema no válido.');
  throttle_('voto-foro:total', 400, 3600);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = hojaForo_(VOTOS_SHEET, VOTOS_HEADERS);
    const last = sheet.getLastRow();
    const temas = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getDisplayValues().map((r) => r[0].replace(/^'/, '')) : [];
    let index = temas.indexOf(tema);
    if (index < 0) {
      if (temas.length >= 1000) throw new Error('Demasiados temas.');
      sheet.getRange(last + 1, 1, 1, VOTOS_HEADERS.length).setValues([["'" + tema, 0, 0, '']]);
      index = temas.length;
    }
    const rowNumber = index + 2;
    const col = VOTOS_HEADERS.indexOf(voto) + 1;
    const cell = sheet.getRange(rowNumber, col);
    cell.setValue((Number(cell.getValue()) || 0) + 1);
    sheet.getRange(rowNumber, VOTOS_HEADERS.indexOf('actualizado') + 1).setValue("'" + Utilities.formatDate(new Date(), 'America/Lima', 'dd/MM/yyyy HH:mm'));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return { tema: tema, voto: voto };
}

function listarVotosForo_() {
  const votos = {};
  filasForo_(VOTOS_SHEET, VOTOS_HEADERS).forEach((v) => { votos[v.tema] = { si: Number(v.si) || 0, no: Number(v.no) || 0 }; });
  return votos;
}
