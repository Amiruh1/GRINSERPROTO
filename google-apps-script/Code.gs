const SHEETS = {
  products: 'Productos',
  categories: 'Categorias',
  clients: 'Clientes',
  users: 'Usuarios',
  events: 'Eventos',
  orders: 'Pedidos',
  invoices: 'Comprobantes',
  simpleSales: 'BoletasSimples',
};
// Pagos con Culqi: la LLAVE SECRETA (sk_test_… / sk_live_…) se guarda en
// Configuración del proyecto → Propiedades del script → CULQI_SECRET_KEY. Nunca en la página web.
const CULQI_SECRET_PROPERTY = 'CULQI_SECRET_KEY';
const CULQI_CHARGES_URL = 'https://api.culqi.com/v2/charges';
const ORDER_HEADERS = [
  'id', 'fecha', 'estado', 'cliente', 'dni', 'telefono', 'email', 'direccion', 'comprobante',
  'ruc', 'razon_social', 'items', 'total', 'metodo', 'culqi_cargo', 'notas',
  'direccion_linea1', 'distrito', 'provincia', 'departamento', 'referencia',
  'destinatario', 'codigo_postal', 'telefono_contacto',
];
// Boleta simple: documento interno de Grinser (no es un comprobante electrónico y no se envía a SUNAT).
const SIMPLE_SALE_HEADERS = [
  'id', 'serie', 'numero', 'fecha', 'cliente_doc_tipo', 'cliente_doc', 'cliente_nombre', 'cliente_direccion',
  'guias', 'orden_compra', 'pago', 'items', 'total', 'estado', 'creado',
];
const ADMIN_KEY_PROPERTY = 'GRINSER_ADMIN_KEY';

// Facturación electrónica (boletas, facturas y guías de remisión) mediante el PSE/OSE Nubefact.
// Propiedades del script (Configuración del proyecto → Propiedades del script):
//   NUBEFACT_URL   → la RUTA de tu cuenta Nubefact (https://api.nubefact.com/api/v1/...)
//   NUBEFACT_TOKEN → el TOKEN de esa ruta
//   CONSULTA_TOKEN → token del servicio de consulta de RUC/DNI (por defecto decolecta, antes apis.net.pe)
//   CONSULTA_RUC_URL / CONSULTA_DNI_URL (opcionales) → URL de consulta; el número se agrega al final.
//   NUMERO_INICIAL_<SERIE> (opcional) → primer correlativo si la serie ya se usó antes (ej. NUMERO_INICIAL_B001).
const NUBEFACT_URL_PROPERTY = 'NUBEFACT_URL';
const NUBEFACT_TOKEN_PROPERTY = 'NUBEFACT_TOKEN';
const CONSULTA_TOKEN_PROPERTY = 'CONSULTA_TOKEN';
const DEFAULT_CONSULTA_RUC_URL = 'https://api.decolecta.com/v1/sunat/ruc?numero=';
const DEFAULT_CONSULTA_DNI_URL = 'https://api.decolecta.com/v1/reniec/dni?numero=';
const IGV_RATE = 0.18;
// Tipos de pago del panel: texto que sale en el comprobante y parte que queda pendiente (0 = contado).
const PAYMENT_TYPES = {
  efectivo: ['EFECTIVO', 0], transferencia: ['TRANSFERENCIA', 0], deposito: ['DEPÓSITO', 0],
  credito: ['CRÉDITO', 1], cheque_diferido: ['CHEQUE DIFERIDO', 1], letra: ['LETRA', 1],
  adelanto_50: ['ADELANTO 50%', 0.5], nota_credito: ['NOTA DE CRÉDITO', 0], visa: ['VISA', 0],
  mastercard: ['MASTERCARD', 0], contado: ['CONTADO', 0], contraentrega: ['CONTRAENTREGA', 0], yape: ['YAPE', 0],
};
const INVOICE_HEADERS = [
  'id', 'fecha', 'tipo', 'serie', 'numero', 'cliente_doc_tipo', 'cliente_doc', 'cliente_nombre',
  'cliente_direccion', 'total_gravada', 'total_igv', 'total', 'estado_sunat', 'descripcion_sunat',
  'enlace', 'enlace_pdf', 'enlace_xml', 'pedido', 'items', 'datos',
  // payload: lo que se envía a Nubefact (permite reenviar); afecta: tipo del comprobante que modifica una nota o baja.
  'payload', 'afecta',
  // hash y qr: datos de SUNAT para la representación impresa (los devuelve Nubefact).
  'hash', 'qr',
];

const PRODUCT_HEADERS = [
  'id', 'nombre', 'categoria', 'marca', 'precio', 'precio_oferta',
  'stock', 'descripcion', 'imagen', 'activo',
  // Columnas añadidas para la ficha del producto (las listas se guardan como JSON).
  'sku', 'imagenes', 'especificaciones', 'garantia',
  // Precios especiales por rol (opcionales). Solo se envían al navegador de un técnico, un
  // distribuidor o un administrador con sesión válida; el catálogo público no los incluye.
  'precio_tecnico', 'precio_distribuidor',
];
// Roles de cuenta. 'tecnico' y 'distribuidor' compran en la tienda con sus propios precios.
const USER_ROLES = ['admin', 'cliente', 'tecnico', 'distribuidor'];
const ROLE_PRICE_FIELD = { tecnico: 'precio_tecnico', distribuidor: 'precio_distribuidor' };
const MAX_PRODUCTS = 2000;
const MAX_EXTRA_IMAGES = 8;
const MAX_SPECS = 40;

// ── Seguridad compartida ──────────────────────────────────────────────────
// Texto que empieza con = + - @ (o tab/retorno) Sheets lo toma como fórmula: se guarda como texto con «'».
function cell_(value) {
  return typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

// Límite de intentos con la caché del script (Apps Script no da la IP del visitante).
function throttleKey_(key) { return 'throttle:' + key; }
function throttleCount_(key) { return Number(CacheService.getScriptCache().get(throttleKey_(key)) || 0); }
function throttleHit_(key, seconds) {
  const cache = CacheService.getScriptCache();
  cache.put(throttleKey_(key), String(throttleCount_(key) + 1), seconds);
}
function throttleCheck_(key, max) {
  if (throttleCount_(key) >= max) throw new Error('Demasiados intentos. Espera unos minutos e inténtalo de nuevo.');
}
/** Cuenta una llamada y la rechaza si se superó el máximo en la ventana. */
function throttle_(key, max, seconds) {
  throttleCheck_(key, max);
  throttleHit_(key, seconds);
}
const LOGIN_MAX_FAILURES = 10;      // por correo, cada 15 minutos
const ADMIN_KEY_MAX_FAILURES = 5;   // por administrador, cada 15 minutos
const THROTTLE_WINDOW_SECONDS = 900;

// Orígenes a los que se devuelve la respuesta (postMessage). Nunca «*»: si otra web enmarca la tienda,
// el navegador no le entrega la respuesta (sesión, DNI, teléfono…).
const ALLOWED_ORIGINS = ['https://www.grinsersac.com', 'https://grinsersac.com'];
const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/([a-z0-9-]+\.)?grinser\.pages\.dev$/,   // vistas previas de Cloudflare Pages
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/,  // desarrollo local
];
let responseOrigin_ = ALLOWED_ORIGINS[0];
function setResponseOrigin_(origin) {
  const value = String(origin || '');
  responseOrigin_ = ALLOWED_ORIGINS.indexOf(value) >= 0 || ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(value))
    ? value : ALLOWED_ORIGINS[0];
}

// Acciones del panel: exigen una sesión de administrador vigente Y la clave GRINSER_ADMIN_KEY.
const AUDIT_SHEET = 'Auditoria';
const AUDIT_HEADERS = ['fecha', 'admin', 'accion', 'detalle'];
function verifyAdmin_(parameters) {
  const session = sessionRole_(parameters.adminSession);
  if (session.role !== 'admin') {
    throw new Error('Tu sesión de administrador venció o no es válida. Cierra sesión e ingresa nuevamente al panel.');
  }
  const throttleId = 'adminkey:' + session.email;
  throttleCheck_(throttleId, ADMIN_KEY_MAX_FAILURES);
  try {
    verifyAdminKey_(parameters.adminKey);
  } catch (error) {
    throttleHit_(throttleId, THROTTLE_WINDOW_SECONDS);
    throw error;
  }
  return session.email;
}

/** Registra las acciones del panel que cambian datos (quién, qué y cuándo). */
function audit_(email, action, parameters) {
  if (/^(list|listar|consultar)-/.test(action)) return;
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    ensureSheet_(spreadsheet, AUDIT_SHEET, AUDIT_HEADERS, []);
    const detail = ['id', 'orderId', 'status', 'rol', 'email', 'numero']
      .filter((key) => parameters[key]).map((key) => key + '=' + String(parameters[key]).slice(0, 80)).join(' ');
    spreadsheet.getSheetByName(AUDIT_SHEET).appendRow([new Date().toISOString(), email, action, detail].map(cell_));
  } catch (error) {
    console.error('No se pudo registrar la auditoría', error);
  }
}

// Lee una lista guardada como JSON en una celda; si la celda está vacía o dañada, devuelve [].
function parseList_(value) {
  if (Array.isArray(value)) return value;
  const text = String(value == null ? '' : value).trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function cleanImages_(list) {
  return parseList_(list).map((url) => String(url || '').trim())
    .filter((url) => url && url.length <= 2000 && !/^\s*(javascript|vbscript|data):/i.test(url))
    .slice(0, MAX_EXTRA_IMAGES);
}

function cleanSpecs_(list) {
  return parseList_(list).map((spec) => ({
    grupo: String(spec && spec.grupo || '').trim().slice(0, 60),
    nombre: String(spec && spec.nombre || '').trim().slice(0, 80),
    valor: String(spec && spec.valor || '').trim().slice(0, 300),
  })).filter((spec) => spec.nombre && spec.valor).slice(0, MAX_SPECS);
}
const CATEGORY_HEADERS = ['id', 'nombre', 'icon'];
const CLIENT_HEADERS = ['id', 'nombre', 'email', 'telefono', 'creado'];
const USER_HEADERS = ['id', 'nombre', 'email', 'telefono', 'password_salt', 'password_hash', 'rol', 'activo', 'creado', 'dni', 'direcciones'];
const EVENT_HEADERS = ['id', 'habilitado', 'modo', 'evento_manual'];
const DEFAULT_EVENT_MODE = 'automatic';
const DEFAULT_MANUAL_EVENT = 'navidad';

const DEFAULT_EVENTS = [
  ['navidad', true],
  ['ano_nuevo', true],
  ['fiestas_patrias', true],
];
const DEFAULT_EVENT_ROWS = [
  ['config', '', DEFAULT_EVENT_MODE, DEFAULT_MANUAL_EVENT],
  ...DEFAULT_EVENTS.map(([id, enabled]) => [id, enabled, '', '']),
];

const DEFAULT_CATEGORIES = [
  ['fotocopiadoras', 'Fotocopiadoras', 'copier'],
  ['toner', 'Tóner y recargas', 'drop'],
  ['repuestos', 'Repuestos', 'wrench'],
  ['plotter', 'Plotter', 'printer'],
  ['papeleria', 'Papel y accesorios', 'file'],
];

const DEFAULT_PRODUCTS = [
  ['p-005', 'Fotocopiadora bizhub C250i', 'fotocopiadoras', 'Konica Minolta', 12900, '', 2, 'Color A3, 25 ppm, panel táctil y seguridad empresarial.', '', true],
  ['p-010', 'Unidad de imagen (drum) DR-2340', 'repuestos', 'Brother', 349, 315, 7, 'Tambor original, hasta 12 000 páginas.', '', true],
  ['p-011', 'Kit de fusor para MP 2554', 'repuestos', 'Ricoh', 780, '', 4, 'Repuesto original. Incluye instalación con nuestro servicio técnico.', '', true],
  ['p-012', 'Papel bond A4 75 g (paquete x 500)', 'papeleria', 'Surco', 21.9, 19.5, 150, 'Blancura alta, ideal para impresión láser y fotocopiado.', '', true],
];

function setupGrinserSheets() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Vincula este proyecto a una hoja de cálculo antes de ejecutar la configuración.');
  ensureSheet_(spreadsheet, SHEETS.products, PRODUCT_HEADERS, DEFAULT_PRODUCTS.map((row) => row.concat(['', '[]', '[]', '', '', ''])));
  ensureSheet_(spreadsheet, SHEETS.categories, CATEGORY_HEADERS, DEFAULT_CATEGORIES);
  ensureSheet_(spreadsheet, SHEETS.clients, CLIENT_HEADERS, []);
  ensureSheet_(spreadsheet, SHEETS.users, USER_HEADERS, []);
  ensureSheet_(spreadsheet, SHEETS.events, EVENT_HEADERS, DEFAULT_EVENT_ROWS);
  ensureSheet_(spreadsheet, SHEETS.orders, ORDER_HEADERS, []);
  ensureSheet_(spreadsheet, SHEETS.invoices, INVOICE_HEADERS, []);
  ensureSheet_(spreadsheet, SHEETS.simpleSales, SIMPLE_SALE_HEADERS, []);
  spreadsheet.setSpreadsheetTimeZone('America/Lima');
  ensureDefaultAdmin_(spreadsheet);
  sealLegacyPasswords_(spreadsheet);
  console.log('Pestañas Productos, Categorias, Clientes, Usuarios, Eventos, Pedidos y Comprobantes preparadas.');
}

// ── Contraseñas ────────────────────────────────────────────────────────
// El navegador envía un verificador PBKDF2 (nunca la contraseña). En la hoja NO se guarda ese verificador
// sino un sello HMAC-SHA-256 hecho con una clave secreta (pepper) que vive en las Propiedades del script.
// Así, quien vea la pestaña Usuarios no puede iniciar sesión con lo copiado ni adivinar contraseñas
// sin esa clave. No borres ni cambies la propiedad GRINSER_PASSWORD_PEPPER: todas las cuentas dejarían de entrar.
const PASSWORD_PEPPER_PROPERTY = 'GRINSER_PASSWORD_PEPPER';
const SEALED_PREFIX = 'v2:';

function passwordPepper_() {
  const props = PropertiesService.getScriptProperties();
  let pepper = props.getProperty(PASSWORD_PEPPER_PROPERTY);
  if (pepper) return pepper;
  const lock = LockService.getDocumentLock() || LockService.getUserLock();
  lock.waitLock(10000);
  try {
    pepper = props.getProperty(PASSWORD_PEPPER_PROPERTY);
    if (!pepper) {
      pepper = [1, 2, 3].map(() => Utilities.getUuid().replace(/-/g, '')).join('');
      props.setProperty(PASSWORD_PEPPER_PROPERTY, pepper);
    }
    return pepper;
  } finally {
    lock.releaseLock();
  }
}

function sealVerifier_(passwordHash) {
  const bytes = Utilities.computeHmacSha256Signature(String(passwordHash).toLowerCase(), passwordPepper_());
  return SEALED_PREFIX + bytes.map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

/** Sella las contraseñas antiguas (verificador sin sellar) de la pestaña Usuarios. */
function protegerContrasenas() {
  sealLegacyPasswords_(SpreadsheetApp.getActiveSpreadsheet());
}

function sealLegacyPasswords_(spreadsheet) {
  const sheet = spreadsheet.getSheetByName(SHEETS.users);
  if (!sheet || sheet.getLastRow() < 2) return;
  const column = USER_HEADERS.indexOf('password_hash') + 1;
  const range = sheet.getRange(2, column, sheet.getLastRow() - 1, 1);
  let sealed = 0;
  const values = range.getValues().map((row) => {
    const value = String(row[0] || '');
    if (/^[a-f0-9]{64}$/i.test(value)) { sealed += 1; return [sealVerifier_(value)]; }
    return [value];
  });
  range.setValues(values);
  console.log(sealed ? sealed + ' contraseña(s) sellada(s).' : 'Todas las contraseñas ya estaban selladas.');
}

// Cuenta de administrador por defecto. El verificador NO está en este archivo (el código puede quedar
// en GitHub): se lee una sola vez de la propiedad del script ADMIN_INICIAL ("salt:hash"), se sella,
// se guarda en Usuarios y la propiedad se borra sola.
const DEFAULT_ADMIN = { nombre: 'Nico · Grinser SAC', email: 'nico@grinsersac.com' };
const DEFAULT_ADMIN_PROPERTY = 'ADMIN_INICIAL';

/** Ejecútala una vez desde el editor de Apps Script (también la llama setupGrinserSheets). */
function crearAdminPorDefecto() {
  ensureDefaultAdmin_(SpreadsheetApp.getActiveSpreadsheet());
}

function ensureDefaultAdmin_(spreadsheet) {
  ensureSheet_(spreadsheet, SHEETS.users, USER_HEADERS, []);
  const sheet = spreadsheet.getSheetByName(SHEETS.users);
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const lastRow = sheet.getLastRow();
    const rows = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
    const emailCol = USER_HEADERS.indexOf('email');
    const index = rows.findIndex((row) => String(row[emailCol] || '').trim().toLowerCase() === DEFAULT_ADMIN.email);
    if (index >= 0) {
      // Ya existe: se asegura que sea administrador y esté activa (no se toca su contraseña).
      sheet.getRange(index + 2, USER_HEADERS.indexOf('rol') + 1).setValue('admin');
      sheet.getRange(index + 2, USER_HEADERS.indexOf('activo') + 1).setValue(true);
      props.deleteProperty(DEFAULT_ADMIN_PROPERTY);
      console.log(DEFAULT_ADMIN.email + ' ya existía: se dejó con rol admin y activa (contraseña sin cambios).');
      return;
    }
    const initial = String(props.getProperty(DEFAULT_ADMIN_PROPERTY) || '').trim().split(':');
    if (initial.length !== 2 || !/^[a-f0-9]{32}$/i.test(initial[0]) || !/^[a-f0-9]{64}$/i.test(initial[1])) {
      console.log('Para crear ' + DEFAULT_ADMIN.email + ', agrega la propiedad del script ' + DEFAULT_ADMIN_PROPERTY + ' con el valor "salt:hash" y vuelve a ejecutar crearAdminPorDefecto.');
      return;
    }
    const user = Object.assign({
      id: Utilities.getUuid(), telefono: '', rol: 'admin', activo: true, creado: new Date().toISOString(), dni: '',
      password_salt: initial[0].toLowerCase(), password_hash: sealVerifier_(initial[1]),
    }, DEFAULT_ADMIN);
    sheet.appendRow(USER_HEADERS.map((header) => cell_(user[header])));
    props.deleteProperty(DEFAULT_ADMIN_PROPERTY);
    console.log('Administrador ' + DEFAULT_ADMIN.email + ' creado.');
  } finally {
    lock.releaseLock();
  }
}

function ensureSheet_(spreadsheet, name, headers, seedRows) {
  const sheet = spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    if (seedRows.length) sheet.getRange(2, 1, seedRows.length, headers.length).setValues(seedRows);
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  } else {
    const existingHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0];
    headers.forEach((header, index) => {
      if (!existingHeaders.includes(header)) {
        const column = index + 1;
        if (sheet.getMaxColumns() < column) sheet.insertColumnsAfter(sheet.getMaxColumns(), column - sheet.getMaxColumns());
        sheet.getRange(1, column).setValue(header);
      }
    });
    sheet.setFrozenRows(1);
  }
}

function doGet(event) {
  const callback = event && event.parameter && event.parameter.callback;
  // Con ?session=<token> de un técnico, distribuidor o administrador se agregan sus precios por rol.
  let session = { role: '', expired: false };
  try {
    session = sessionRole_(event && event.parameter && event.parameter.session);
  } catch (error) {
    console.error(error);
  }
  const catalog = readCatalog_(session.role);
  const json = JSON.stringify({
    ok: true,
    sessionRole: session.role,
    sessionExpired: session.expired,
    products: catalog.products,
    categories: catalog.categories,
    events: catalog.eventConfig.events,
    eventMode: catalog.eventConfig.mode,
    manualEventId: catalog.eventConfig.manualEventId,
  });
  if (callback) {
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback)) {
      return ContentService.createTextOutput('Invalid callback').setMimeType(ContentService.MimeType.TEXT);
    }
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/** Precio por rol guardado en la hoja: un número mayor que 0, o null si la celda está vacía. */
function rolePrice_(value) {
  if (value === '' || value == null) return null;
  const price = Number(value);
  return Number.isFinite(price) && price > 0 ? Math.round(price * 100) / 100 : null;
}

/** viewerRole: rol de la sesión que pide el catálogo ('' para visitantes). */
function readCatalog_(viewerRole) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No hay una hoja vinculada a este proyecto.');
  const showTechnician = viewerRole === 'tecnico' || viewerRole === 'admin';
  const showDistributor = viewerRole === 'distribuidor' || viewerRole === 'admin';
  return {
    products: readRows_(spreadsheet, SHEETS.products, PRODUCT_HEADERS).map((row) => Object.assign({
      id: String(row.id || ''),
      nombre: String(row.nombre || ''),
      categoria: String(row.categoria || ''),
      marca: String(row.marca || ''),
      precio: Number(row.precio) || 0,
      precio_oferta: row.precio_oferta === '' || row.precio_oferta == null ? null : Number(row.precio_oferta),
      stock: Number(row.stock) || 0,
      descripcion: String(row.descripcion || ''),
      imagen: String(row.imagen || ''),
      activo: row.activo === true || String(row.activo).toLowerCase() === 'true',
      sku: String(row.sku || ''),
      imagenes: cleanImages_(row.imagenes),
      especificaciones: cleanSpecs_(row.especificaciones),
      garantia: String(row.garantia || ''),
    },
    showTechnician ? { precio_tecnico: rolePrice_(row.precio_tecnico) } : {},
    showDistributor ? { precio_distribuidor: rolePrice_(row.precio_distribuidor) } : {}))
      .filter((product) => product.id && product.nombre),
    categories: readRows_(spreadsheet, SHEETS.categories, CATEGORY_HEADERS).map((row) => ({
      id: String(row.id || ''),
      nombre: String(row.nombre || ''),
      icon: String(row.icon || 'box'),
    })).filter((category) => category.id && category.nombre),
    eventConfig: readEvents_(spreadsheet),
  };
}

function readEvents_(spreadsheet) {
  const defaults = DEFAULT_EVENTS.map(([id, enabled]) => ({ id: id, enabled: enabled }));
  const sheet = spreadsheet.getSheetByName(SHEETS.events);
  if (!sheet || sheet.getLastRow() < 2) {
    return { events: defaults, mode: DEFAULT_EVENT_MODE, manualEventId: DEFAULT_MANUAL_EVENT };
  }
  const rows = readRows_(spreadsheet, SHEETS.events, EVENT_HEADERS);
  const saved = new Map(rows.filter((row) => row.id !== 'config').map((row) => [String(row.id || ''), row.habilitado]));
  const config = rows.find((row) => row.id === 'config');
  const knownManualEvent = DEFAULT_EVENTS.some(([id]) => id === String(config && config.evento_manual || ''));
  return {
    events: defaults.map((event) => ({
      id: event.id,
      enabled: saved.has(event.id)
        ? saved.get(event.id) === true || String(saved.get(event.id)).toLowerCase() === 'true'
        : event.enabled,
    })),
    mode: config && config.modo === 'manual' ? 'manual' : DEFAULT_EVENT_MODE,
    manualEventId: knownManualEvent ? String(config.evento_manual) : DEFAULT_MANUAL_EVENT,
  };
}

function readRows_(spreadsheet, sheetName, headers) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  // Una hoja antigua puede tener menos columnas que los encabezados actuales: las que faltan quedan vacías.
  const width = Math.min(headers.length, sheet.getMaxColumns());
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues();
  return values.map((valuesRow) => headers.reduce((row, header, index) => {
    row[header] = valuesRow[index];
    return row;
  }, {}));
}

// Acciones que solo puede hacer un administrador (sesión de admin + GRINSER_ADMIN_KEY).
const ADMIN_ACTIONS = [
  'list-users', 'admin-create-user', 'update-user', 'list-orders', 'update-order-status',
  'consultar-documento', 'emitir-comprobante', 'emitir-boleta-simple', 'listar-boletas-simples',
  'anular-boleta-simple', 'listar-comprobantes', 'emitir-nota', 'emitir-baja', 'enviar-comprobante',
  'consultar-comprobante', 'upload-image', 'save-events', 'save-catalog',
];
// Acciones públicas: [máximo de llamadas, ventana en segundos] por correo.
const PUBLIC_LIMITS = {
  'register-client': [5, 3600],
  'user-auth-challenge': [30, 900],
  'register-user': [5, 3600],
  'save-order': [10, 3600],
  'culqi-order': [15, 3600],
  'culqi-charge': [15, 3600],
};

function doPost(event) {
  const parameters = event && event.parameter ? event.parameter : {};
  const nonce = /^[A-Za-z0-9_-]{12,100}$/.test(parameters.nonce || '') ? parameters.nonce : '';
  setResponseOrigin_(parameters.origin);
  try {
    const action = String(parameters.action || '');
    const email = String(parameters.email || '').trim().toLowerCase();
    if (ADMIN_ACTIONS.indexOf(action) >= 0) audit_(verifyAdmin_(parameters), action, parameters);
    const limit = PUBLIC_LIMITS[action];
    if (limit) throttle_(action + ':' + email, limit[0], limit[1]);
    if (action === 'logout') {
      revokeUserSession_(parameters.sessionToken);
      return registrationResult_(nonce, true, 'Sesión cerrada.');
    }
    if (parameters.action === 'register-client') return registerClient_(parameters, nonce);
    if (parameters.action === 'user-auth-challenge') {
      return registrationResult_(nonce, true, 'Desafío de autenticación.', { salt: userSalt_(parameters.email) });
    }
    if (parameters.action === 'register-user') return registerUser_(parameters, nonce);
    if (parameters.action === 'login-user') return loginUser_(parameters, nonce);
    if (parameters.action === 'get-addresses') {
      return registrationResult_(nonce, true, 'Direcciones.', { direcciones: userAddresses_(parameters, null) });
    }
    if (parameters.action === 'save-addresses') {
      return registrationResult_(nonce, true, 'Direcciones guardadas.', { direcciones: userAddresses_(parameters, parameters.direcciones) });
    }
    if (parameters.action === 'save-checkout-profile') {
      return registrationResult_(nonce, true, 'Perfil guardado.', { profile: saveCheckoutProfile_(parameters) });
    }
    if (parameters.action === 'list-users') {
      return registrationResult_(nonce, true, 'Usuarios cargados.', { users: listUsers_() });
    }
    if (parameters.action === 'admin-create-user') {
      const user = createUserRecord_(parameters, String(parameters.rol || 'cliente'));
      return registrationResult_(nonce, true, 'Usuario creado.', { user: publicUser_(user) });
    }
    if (parameters.action === 'update-user') {
      const result = updateUserRecord_(parameters);
      return registrationResult_(nonce, true, 'Usuario actualizado.', result);
    }
    if (parameters.action === 'save-order') {
      const result = saveOrderRemote_(parameters);
      return registrationResult_(nonce, true, 'Pedido registrado.', result);
    }
    if (parameters.action === 'list-orders') {
      return registrationResult_(nonce, true, 'Pedidos cargados.', { orders: listOrdersRemote_() });
    }
    if (parameters.action === 'update-order-status') {
      updateOrderStatusRemote_(parameters);
      return registrationResult_(nonce, true, 'Estado actualizado.');
    }
    if (parameters.action === 'consultar-documento') {
      return registrationResult_(nonce, true, 'Consulta realizada.', consultarDocumento_(parameters));
    }
    if (parameters.action === 'emitir-comprobante') {
      const invoice = emitirComprobante_(JSON.parse(parameters.comprobante || '{}'));
      return registrationResult_(nonce, true, 'Comprobante ' + invoice.id + ' emitido.', invoice);
    }
    if (parameters.action === 'emitir-boleta-simple') {
      const sale = emitirBoletaSimple_(JSON.parse(parameters.boleta || '{}'));
      return registrationResult_(nonce, true, 'Boleta simple ' + sale.id + ' registrada.', sale);
    }
    if (parameters.action === 'listar-boletas-simples') {
      return registrationResult_(nonce, true, 'Boletas simples cargadas.', { boletas: listarBoletasSimples_() });
    }
    if (parameters.action === 'anular-boleta-simple') {
      return registrationResult_(nonce, true, 'Boleta simple anulada.', anularBoletaSimple_(parameters.id));
    }
    if (parameters.action === 'listar-comprobantes') {
      return registrationResult_(nonce, true, 'Comprobantes cargados.', { comprobantes: listarComprobantes_() });
    }
    if (parameters.action === 'emitir-nota') {
      const note = emitirNota_(JSON.parse(parameters.nota || '{}'));
      return registrationResult_(nonce, true, 'Nota ' + note.id + ' emitida.', note);
    }
    if (parameters.action === 'emitir-baja') {
      const baja = emitirBaja_(JSON.parse(parameters.baja || '{}'));
      return registrationResult_(nonce, true, 'Baja registrada.', baja);
    }
    if (parameters.action === 'enviar-comprobante') {
      return registrationResult_(nonce, true, 'Comprobante procesado.', enviarComprobante_(parameters));
    }
    if (parameters.action === 'consultar-comprobante') {
      return registrationResult_(nonce, true, 'Estado actualizado.', consultarEstadoComprobante_(parameters));
    }
    if (parameters.action === 'culqi-order') return createCulqiOrder_(parameters, nonce);
    if (parameters.action === 'culqi-charge') return chargeWithCulqi_(parameters, nonce);
    if (parameters.action === 'upload-image') {
      const image = uploadProductImage_(parameters);
      return registrationResult_(nonce, true, 'Imagen subida.', image);
    }
    if (parameters.action === 'save-events') {
      const configuration = validateEvents_(JSON.parse(parameters.events || '{}'));
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        writeEvents_(configuration);
      } finally {
        lock.releaseLock();
      }
      SpreadsheetApp.flush();
      return registrationResult_(nonce, true, 'Eventos sincronizados.');
    }
    if (parameters.action === 'save-catalog') {
      const catalog = validateCatalog_(JSON.parse(parameters.catalog || '{}'));
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        writeCatalog_(catalog);
      } finally {
        lock.releaseLock();
      }
      SpreadsheetApp.flush();
      return registrationResult_(nonce, true, 'Catálogo sincronizado.');
    }
    throw new Error('Solicitud no reconocida.');
  } catch (error) {
    console.error(error);
    return registrationResult_(nonce, false, error.message || 'No se pudo guardar el registro.');
  }
}

function registerClient_(parameters, nonce) {
  if (parameters.website) throw new Error('No se pudo procesar el registro.');
  const name = String(parameters.nombre || '').trim();
  const email = String(parameters.email || '').trim().toLowerCase();
  const phone = String(parameters.telefono || '').trim();
  if (name.length < 3 || name.length > 80) throw new Error('Escribe un nombre válido.');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Escribe un correo válido.');
  if (phone.length > 20 || (phone && !/^[0-9+()\s.-]{7,20}$/.test(phone))) throw new Error('Escribe un teléfono válido.');

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet && spreadsheet.getSheetByName(SHEETS.clients);
  if (!sheet) throw new Error('Falta la pestaña Clientes. Ejecuta setupGrinserSheets().');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const lastRow = sheet.getLastRow();
    const columnByHeader = {};
    for (let column = 1; column <= sheet.getLastColumn(); column += 1) {
      const header = String(sheet.getRange(1, column).getDisplayValue() || '').trim().toLowerCase();
      if (header) {
        if (columnByHeader[header]) throw new Error('La pestaña Clientes tiene encabezados duplicados.');
        columnByHeader[header] = column;
      }
    }
    ['nombre', 'email', 'telefono', 'creado'].forEach((header) => {
      if (!columnByHeader[header]) {
        throw new Error('La pestaña Clientes debe tener las columnas nombre, email, telefono y creado.');
      }
    });

    const rowCount = Math.max(0, lastRow - 1);
    const valuesByHeader = {};
    Object.keys(columnByHeader).forEach((header) => {
      if (['id', 'nombre', 'email', 'telefono', 'creado'].includes(header)) {
        valuesByHeader[header] = rowCount
          ? sheet.getRange(2, columnByHeader[header], rowCount, 1).getValues().map((row) => row[0])
          : [];
      }
    });
    const matchingIndex = valuesByHeader.email.findIndex((value) => String(value || '').trim().toLowerCase() === email);
    const shiftedIndex = matchingIndex < 0 && columnByHeader.id
      ? valuesByHeader.nombre.findIndex((value, index) => {
        const displacedPhone = String(valuesByHeader.email[index] || '').trim();
        const displacedDate = String(valuesByHeader.telefono[index] || '').trim();
        const createdValue = String(valuesByHeader.creado[index] || '').trim();
        return String(value || '').trim().toLowerCase() === email &&
          String(valuesByHeader.id[index] || '').trim() &&
          (!displacedPhone || /^[0-9+()\s.-]{7,20}$/.test(displacedPhone)) &&
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(displacedDate) &&
          !createdValue;
      })
      : -1;
    const rowIndex = matchingIndex >= 0 ? matchingIndex : shiftedIndex;
    const rowNumber = rowIndex >= 0 ? rowIndex + 2 : lastRow + 1;
    const wasShifted = shiftedIndex >= 0;
    const created = rowIndex >= 0
      ? (wasShifted ? valuesByHeader.telefono[rowIndex] : valuesByHeader.creado[rowIndex]) || new Date().toISOString()
      : new Date().toISOString();
    const id = columnByHeader.id
      ? (wasShifted ? Utilities.getUuid() : valuesByHeader.id[rowIndex] || Utilities.getUuid())
      : '';
    const savedPhone = wasShifted && !phone ? String(valuesByHeader.email[rowIndex] || '') : phone;
    writeClientRow_(sheet, columnByHeader, rowNumber, { id, name, email, phone: savedPhone, created });
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return registrationResult_(nonce, true, 'Registro guardado.');
}

function userSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet && spreadsheet.getSheetByName(SHEETS.users);
  if (!sheet) throw new Error('Falta la pestaña Usuarios. Ejecuta setupGrinserSheets() y vuelve a implementar la aplicación.');
  return sheet;
}

function createUserRecord_(parameters, role) {
  const name = String(parameters.nombre || '').trim();
  const email = String(parameters.email || '').trim().toLowerCase();
  const phone = String(parameters.telefono || '').trim();
  const passwordSalt = String(parameters.passwordSalt || '');
  const passwordHash = String(parameters.passwordHash || '');
  if (name.length < 3 || name.length > 80) throw new Error('Escribe un nombre válido.');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Escribe un correo válido.');
  if (phone.length > 20 || (phone && !/^[0-9+()\s.-]{7,20}$/.test(phone))) throw new Error('Escribe un teléfono válido.');
  if (!/^[a-f0-9]{32}$/i.test(passwordSalt) || !/^[a-f0-9]{64}$/i.test(passwordHash)) {
    throw new Error('No se pudieron validar las credenciales de la cuenta.');
  }
  if (USER_ROLES.indexOf(role) < 0) throw new Error('El rol del usuario no es válido.');

  const sheet = userSheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const lastRow = sheet.getLastRow();
    const users = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
    if (users.some((row) => String(row[2] || '').trim().toLowerCase() === email)) {
      throw new Error('Ese correo ya está registrado.');
    }
    const user = {
      id: Utilities.getUuid(), nombre: name, email, telefono: phone,
      password_salt: passwordSalt.toLowerCase(), password_hash: sealVerifier_(passwordHash), rol: role, activo: true,
      creado: new Date().toISOString(), dni: '',
    };
    sheet.appendRow(USER_HEADERS.map((header) => cell_(user[header])));
    return user;
  } finally {
    lock.releaseLock();
  }
}

function registerUser_(parameters, nonce) {
  const user = createUserRecord_(parameters, 'cliente');
  return registrationResult_(nonce, true, 'Cuenta creada.', {
    user: publicUser_(user),
    sessionToken: issueUserSession_(user.email, user.rol),
    profile: { dni: '', telefono: String(user.telefono || '') },
  });
}

function loginUser_(parameters, nonce) {
  const email = String(parameters.email || '').trim().toLowerCase();
  const passwordSalt = String(parameters.passwordSalt || '');
  const passwordHash = String(parameters.passwordHash || '');
  const throttleId = 'login:' + email;
  throttleCheck_(throttleId, LOGIN_MAX_FAILURES);
  const sheet = userSheet_();
  const lastRow = sheet.getLastRow();
  const users = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
  const rowIndex = users.findIndex((user) => String(user[2] || '').trim().toLowerCase() === email);
  const row = users[rowIndex];
  // Misma respuesta si la cuenta no existe o la contraseña es incorrecta: no se revela qué correos están registrados.
  const sealed = /^[a-f0-9]{64}$/i.test(passwordHash) ? sealVerifier_(passwordHash) : '';
  const stored = row ? String(row[5] || '') : '';
  const legacy = Boolean(row) && stored.indexOf(SEALED_PREFIX) !== 0; // cuenta anterior al sellado
  if (!row || !sealed
      || !constantTimeEqual_(String(row[4] || '').toLowerCase(), passwordSalt.toLowerCase())
      || !constantTimeEqual_(legacy ? stored.toLowerCase() : stored, legacy ? passwordHash.toLowerCase() : sealed)) {
    throttleHit_(throttleId, THROTTLE_WINDOW_SECONDS);
    throw new Error('Correo o contraseña incorrectos.');
  }
  // Contraseña antigua correcta: se reemplaza por su versión sellada.
  if (legacy) sheet.getRange(rowIndex + 2, USER_HEADERS.indexOf('password_hash') + 1).setValue(sealed);
  const user = userFromRow_(row);
  if (!user.activo) throw new Error('Tu cuenta está desactivada. Comunícate con Grinser.');
  return registrationResult_(nonce, true, 'Inicio de sesión correcto.', {
    found: true,
    user: publicUser_(user),
    sessionToken: issueUserSession_(user.email, user.rol),
    profile: { dni: String(user.dni || ''), telefono: String(user.telefono || '') },
  });
}

// Las cuentas normales usan la caché de Apps Script, que admite como máximo 6 horas. La del
// administrador dura 8 horas y se guarda en las Propiedades del script con su vencimiento.
const USER_SESSION_SECONDS = 21600;
const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;
const ADMIN_SESSION_PREFIX = 'admin-session:';

function issueUserSession_(email, role) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const value = String(email).trim().toLowerCase();
  if (role === 'admin') {
    purgeAdminSessions_();
    PropertiesService.getScriptProperties().setProperty(ADMIN_SESSION_PREFIX + token,
      JSON.stringify({ email: value, expires: Date.now() + ADMIN_SESSION_MS }));
  } else {
    CacheService.getScriptCache().put('user-session:' + token, value, USER_SESSION_SECONDS);
  }
  return token;
}

/** Cierra la sesión en el servidor: el token deja de servir aunque alguien lo haya copiado. */
function revokeUserSession_(token) {
  const value = String(token || '');
  if (!/^[a-f0-9]{64}$/i.test(value)) return;
  CacheService.getScriptCache().remove('user-session:' + value);
  PropertiesService.getScriptProperties().deleteProperty(ADMIN_SESSION_PREFIX + value);
}

/** Correo dueño de un token vigente, o '' si no existe o ya venció. */
function sessionOwner_(token) {
  const cached = CacheService.getScriptCache().get('user-session:' + token);
  if (cached) return cached;
  const saved = adminSession_(PropertiesService.getScriptProperties().getProperty(ADMIN_SESSION_PREFIX + token));
  return saved ? saved.email : '';
}

function adminSession_(json) {
  try {
    const session = JSON.parse(json);
    return session && session.expires > Date.now() ? session : null;
  } catch (error) {
    return null;
  }
}

/** Borra las sesiones de administrador vencidas para que no se acumulen en las Propiedades. */
function purgeAdminSessions_() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  Object.keys(all)
    .filter((key) => key.indexOf(ADMIN_SESSION_PREFIX) === 0 && !adminSession_(all[key]))
    .forEach((key) => props.deleteProperty(key));
}

function saveCheckoutProfile_(parameters) {
  const email = sessionEmail_(parameters.sessionToken);
  const dni = String(parameters.dni || '').trim();
  const phone = String(parameters.telefono || '').trim();
  if (!/^\d{8}$/.test(dni)) throw new Error('El DNI debe tener 8 dígitos.');
  if (!/^\d{9}$/.test(phone)) throw new Error('El teléfono debe tener 9 dígitos.');
  const sheet = userSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error('La cuenta ya no existe.');
  const rows = sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
  const rowIndex = rows.findIndex((values) => String(values[2] || '').trim().toLowerCase() === email);
  if (rowIndex < 0 || !(rows[rowIndex][7] === true || String(rows[rowIndex][7]).toLowerCase() === 'true')) {
    throw new Error('La sesión no es válida. Cierra sesión e inicia nuevamente.');
  }
  const sheetRow = rowIndex + 2;
  const phoneCell = sheet.getRange(sheetRow, USER_HEADERS.indexOf('telefono') + 1);
  const dniCell = sheet.getRange(sheetRow, USER_HEADERS.indexOf('dni') + 1);
  phoneCell.setNumberFormat('@').setValue(phone);
  dniCell.setNumberFormat('@').setValue(dni);
  SpreadsheetApp.flush();
  return { dni: dni, telefono: phone };
}

// ── Libreta de direcciones de cada cuenta (columna «direcciones» de Usuarios, como JSON) ──
const MAX_ADDRESSES = 10;
const ADDRESS_FIELDS = {
  alias: 60, destinatario: 120, direccion_linea1: 220, distrito: 100, provincia: 100,
  departamento: 100, codigo_postal: 20, referencia: 220,
};

function cleanAddresses_(value) {
  let hasDefault = false;
  return parseList_(value)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry) => {
      const address = { id: /^[A-Za-z0-9_-]{1,60}$/.test(String(entry.id || '')) ? String(entry.id) : 'dir-' + Utilities.getUuid().slice(0, 8) };
      Object.keys(ADDRESS_FIELDS).forEach((field) => {
        address[field] = String(entry[field] == null ? '' : entry[field]).trim().slice(0, ADDRESS_FIELDS[field]);
      });
      address.predeterminada = entry.predeterminada === true && !hasDefault;
      if (address.predeterminada) hasDefault = true;
      return address;
    })
    .filter((address) => address.direccion_linea1)
    .slice(0, MAX_ADDRESSES);
}

/** Lee (incoming = null) o reemplaza las direcciones de la cuenta con sesión activa. */
function userAddresses_(parameters, incoming) {
  const email = sessionEmail_(parameters.sessionToken);
  if (incoming != null && String(incoming).length > 20000) throw new Error('Hay demasiadas direcciones guardadas.');
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, SHEETS.users, USER_HEADERS, []); // agrega la columna «direcciones» si falta
  const sheet = userSheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const lastRow = sheet.getLastRow();
    const rows = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
    const rowIndex = rows.findIndex((values) => String(values[2] || '').trim().toLowerCase() === email);
    if (rowIndex < 0 || !(rows[rowIndex][7] === true || String(rows[rowIndex][7]).toLowerCase() === 'true')) {
      throw new Error('La sesión no es válida. Cierra sesión e inicia nuevamente.');
    }
    const column = USER_HEADERS.indexOf('direcciones');
    if (incoming == null) return cleanAddresses_(rows[rowIndex][column]);
    const list = cleanAddresses_(incoming);
    sheet.getRange(rowIndex + 2, column + 1).setNumberFormat('@').setValue(JSON.stringify(list));
    SpreadsheetApp.flush();
    return list;
  } finally {
    lock.releaseLock();
  }
}

function sessionEmail_(token) {
  const value = String(token || '');
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error('Inicia sesión nuevamente para guardar tus datos.');
  const email = sessionOwner_(value);
  if (!email) throw new Error('La sesión expiró. Cierra sesión e inicia nuevamente.');
  return email;
}

/**
 * Rol de la cuenta dueña de un token de sesión, leído de la hoja (nunca del navegador).
 * expired: true si el token venció, la cuenta ya no existe o está desactivada.
 */
function sessionRole_(token) {
  const value = String(token || '');
  if (!value) return { role: '', expired: false, email: '' };
  if (!/^[a-f0-9]{64}$/i.test(value)) return { role: '', expired: true, email: '' };
  const email = sessionOwner_(value);
  if (!email) return { role: '', expired: true, email: '' };
  const sheet = userSheet_();
  const lastRow = sheet.getLastRow();
  const rows = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
  const row = rows.find((item) => String(item[2] || '').trim().toLowerCase() === email);
  const active = row && (row[7] === true || String(row[7]).toLowerCase() === 'true');
  if (!active) return { role: '', expired: true, email: '' };
  const role = String(row[6] || 'cliente');
  return { role: USER_ROLES.indexOf(role) >= 0 ? role : 'cliente', expired: false, email: email };
}

function userSalt_(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const sheet = userSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const users = sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
    const user = users.find((row) => String(row[2] || '').trim().toLowerCase() === normalizedEmail);
    if (user && /^[a-f0-9]{32}$/i.test(String(user[4] || ''))) return String(user[4]);
  }
  // Correo sin cuenta: una sal ficticia pero siempre la misma (derivada con el pepper), para que no
  // se distinga de una cuenta real pidiendo el desafío dos veces.
  const bytes = Utilities.computeHmacSha256Signature('salt:' + normalizedEmail, passwordPepper_());
  return bytes.map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function userFromRow_(row) {
  return USER_HEADERS.reduce((user, header, index) => {
    user[header] = row[index];
    return user;
  }, {});
}

function publicUser_(user) {
  return {
    id: String(user.id), nombre: String(user.nombre), email: String(user.email),
    telefono: String(user.telefono || ''), rol: String(user.rol || 'cliente'),
    activo: user.activo === true || String(user.activo).toLowerCase() === 'true',
    creado: String(user.creado || ''),
  };
}

function listUsers_() {
  const sheet = userSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues()
    .map(userFromRow_).map(publicUser_);
}

function updateUserRecord_(parameters) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return updateUserRecordLocked_(parameters);
  } finally {
    lock.releaseLock();
  }
}

function updateUserRecordLocked_(parameters) {
  const id = String(parameters.id || '');
  const change = JSON.parse(parameters.change || '{}');
  const sheet = userSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2 || !id) throw new Error('No se encontró el usuario.');
  const rows = sheet.getRange(2, 1, lastRow - 1, USER_HEADERS.length).getValues();
  const index = rows.findIndex((row) => String(row[0]) === id);
  if (index < 0) throw new Error('No se encontró el usuario.');
  const row = rows[index];
  if (change.delete === true) {
    const activeAdmins = rows.filter((item) =>
      String(item[6]) === 'admin' && (item[7] === true || String(item[7]).toLowerCase() === 'true')).length;
    if (String(row[6]) === 'admin' && (row[7] === true || String(row[7]).toLowerCase() === 'true') && activeAdmins <= 1) {
      throw new Error('Debe quedar al menos un administrador activo.');
    }
    sheet.deleteRow(index + 2);
    return { deleted: true };
  }
  if (change.rol != null && USER_ROLES.indexOf(change.rol) < 0) {
    throw new Error('El rol del usuario no es válido.');
  }
  if (change.activo != null && typeof change.activo !== 'boolean') {
    throw new Error('El estado del usuario no es válido.');
  }
  const nextRole = change.rol == null ? String(row[6]) : change.rol;
  const nextActive = change.activo == null
    ? row[7] === true || String(row[7]).toLowerCase() === 'true'
    : change.activo;
  const removesActiveAdmin = String(row[6]) === 'admin' && (nextRole !== 'admin' || !nextActive);
  if (removesActiveAdmin) {
    const activeAdmins = rows.filter((item) =>
      String(item[6]) === 'admin' && (item[7] === true || String(item[7]).toLowerCase() === 'true')).length;
    if (activeAdmins <= 1) throw new Error('Debe quedar al menos un administrador activo.');
  }
  if (change.rol != null) sheet.getRange(index + 2, 7).setValue(change.rol);
  if (change.activo != null) sheet.getRange(index + 2, 8).setValue(change.activo);
  return { user: publicUser_(userFromRow_(sheet.getRange(index + 2, 1, 1, USER_HEADERS.length).getValues()[0])) };
}

function constantTimeEqual_(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function writeClientRow_(sheet, columnByHeader, rowNumber, client) {
  sheet.getRange(rowNumber, columnByHeader.email).setValue(cell_(client.email));
  if (columnByHeader.id) sheet.getRange(rowNumber, columnByHeader.id).setValue(client.id);
  sheet.getRange(rowNumber, columnByHeader.nombre).setValue(cell_(client.name));
  sheet.getRange(rowNumber, columnByHeader.telefono).setValue(cell_(client.phone));
  sheet.getRange(rowNumber, columnByHeader.creado).setValue(client.created);
}

function verifyAdminKey_(providedKey) {
  const expectedKey = PropertiesService.getScriptProperties().getProperty(ADMIN_KEY_PROPERTY);
  if (!expectedKey) throw new Error('Configura GRINSER_ADMIN_KEY en las propiedades del proyecto de Apps Script.');
  const provided = String(providedKey || '');
  if (provided.length !== expectedKey.length) throw new Error('Clave de administración incorrecta.');
  let mismatch = 0;
  for (let index = 0; index < expectedKey.length; index += 1) {
    mismatch |= expectedKey.charCodeAt(index) ^ provided.charCodeAt(index);
  }
  if (mismatch !== 0) throw new Error('Clave de administración incorrecta.');
}

function uploadProductImage_(parameters) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const mimeType = String(parameters.mimeType || '').toLowerCase();
  const base64 = String(parameters.base64 || '');
  if (allowedTypes.indexOf(mimeType) < 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) ||
      base64.length > 6990508) {
    throw new Error('El archivo de imagen no es válido o supera los 5 MB.');
  }
  const bytes = Utilities.base64Decode(base64);
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
    throw new Error('El archivo de imagen no es válido o supera los 5 MB.');
  }
  const filename = String(parameters.filename || 'imagen')
    .replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 100) || 'imagen';
  const file = DriveApp.createFile(Utilities.newBlob(bytes, mimeType, filename));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return {
    url: 'https://drive.google.com/uc?export=view&id=' + file.getId(),
  };
}

function validateCatalog_(catalog) {
  if (!catalog || !Array.isArray(catalog.categories) || !Array.isArray(catalog.products)) {
    throw new Error('El catálogo recibido no tiene el formato esperado.');
  }
  if (!catalog.categories.length || catalog.categories.length > 100 || catalog.products.length > MAX_PRODUCTS) {
    throw new Error('El catálogo debe tener categorías y no superar los límites permitidos.');
  }
  const categoryIds = new Set();
  const categoryNames = new Set();
  const categories = catalog.categories.map((category) => {
    const id = String(category.id || '').trim();
    const name = String(category.nombre || '').trim();
    const icon = String(category.icon || 'box').trim();
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id) || name.length < 3 || name.length > 80 || !/^[a-z0-9-]{1,40}$/i.test(icon)) {
      throw new Error('Hay una categoría con datos inválidos.');
    }
    if (categoryIds.has(id) || categoryNames.has(name.toLocaleLowerCase())) {
      throw new Error('Hay categorías duplicadas.');
    }
    categoryIds.add(id);
    categoryNames.add(name.toLocaleLowerCase());
    return { id: id, nombre: name, icon: icon };
  });
  const productIds = new Set();
  const products = catalog.products.map((product) => {
    const id = String(product.id || '').trim();
    const name = String(product.nombre || '').trim();
    const category = String(product.categoria || '').trim();
    const brand = String(product.marca || '').trim();
    const description = String(product.descripcion || '').trim();
    const image = String(product.imagen || '').trim();
    const price = Number(product.precio);
    const offer = product.precio_oferta == null || product.precio_oferta === '' ? null : Number(product.precio_oferta);
    const stock = Number(product.stock);
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(id) || name.length < 3 || name.length > 120 ||
        (!categoryIds.has(category) && category !== 'impresoras') || brand.length > 80 ||
        description.length > 1500 || image.length > 2000 || /^\s*(javascript|vbscript):/i.test(image) ||
        !(price > 0) || !Number.isFinite(price) || (offer != null && (!(offer > 0) || offer >= price || !Number.isFinite(offer))) ||
        !Number.isInteger(stock) || stock < 0 || typeof product.activo !== 'boolean') {
      throw new Error('Hay un producto con datos inválidos.');
    }
    if (productIds.has(id)) throw new Error('Hay identificadores de producto duplicados.');
    productIds.add(id);
    const sku = String(product.sku || '').trim();
    const warranty = String(product.garantia || '').trim();
    if (sku.length > 40 || warranty.length > 300) throw new Error('Hay un producto con SKU o garantía demasiado largos.');
    const clean = {
      id: id, nombre: name, categoria: category, marca: brand, precio: price,
      precio_oferta: offer, stock: stock, descripcion: description, imagen: image, activo: product.activo,
      sku: sku, imagenes: cleanImages_(product.imagenes), especificaciones: cleanSpecs_(product.especificaciones), garantia: warranty,
    };
    // Un precio por rol ausente (el panel no lo cargó) conserva el valor de la hoja; null o '' lo borra.
    ['precio_tecnico', 'precio_distribuidor'].forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(product, field)) return;
      const value = product[field];
      if (value == null || value === '') { clean[field] = null; return; }
      const number = Number(value);
      if (!(number > 0) || !Number.isFinite(number) || number > 1000000) {
        throw new Error('El producto «' + name + '» tiene un precio de técnico o distribuidor inválido.');
      }
      clean[field] = Math.round(number * 100) / 100;
    });
    return clean;
  });
  return { categories: categories, products: products };
}

function validateEvents_(configuration) {
  if (!configuration || typeof configuration !== 'object' || Array.isArray(configuration)) {
    throw new Error('La configuración de eventos no tiene el formato esperado.');
  }
  const events = configuration.events;
  if (!Array.isArray(events) || events.length !== DEFAULT_EVENTS.length) {
    throw new Error('La configuración de eventos no tiene el formato esperado.');
  }
  const enabledById = new Map();
  events.forEach((event) => {
    if (!event || typeof event !== 'object') {
      throw new Error('Hay una configuración de evento inválida.');
    }
    const id = String(event && event.id || '');
    if (!DEFAULT_EVENTS.some(([knownId]) => knownId === id) || typeof event.enabled !== 'boolean' || enabledById.has(id)) {
      throw new Error('Hay una configuración de evento inválida.');
    }
    enabledById.set(id, event.enabled);
  });
  const normalizedEvents = DEFAULT_EVENTS.map(([id]) => {
    if (!enabledById.has(id)) throw new Error('Falta la configuración de un evento.');
    return { id: id, enabled: enabledById.get(id) };
  });
  const mode = configuration.mode;
  const manualEventId = String(configuration.manualEventId || '');
  if (mode !== 'automatic' && mode !== 'manual') {
    throw new Error('El modo de activación de eventos no es válido.');
  }
  if (!DEFAULT_EVENTS.some(([id]) => id === manualEventId)) {
    throw new Error('El evento seleccionado para el modo manual no es válido.');
  }
  if (mode === 'manual' && !enabledById.get(manualEventId)) {
    throw new Error('Habilita el evento seleccionado antes de mostrarlo manualmente.');
  }
  return { events: normalizedEvents, mode: mode, manualEventId: manualEventId };
}

function writeEvents_(configuration) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No hay una hoja vinculada a este proyecto.');
  ensureSheet_(spreadsheet, SHEETS.events, EVENT_HEADERS, DEFAULT_EVENT_ROWS);
  const rows = [
    ['config', '', configuration.mode, configuration.manualEventId],
    ...configuration.events.map((event) => [event.id, event.enabled, '', '']),
  ];
  replaceSheet_(spreadsheet, SHEETS.events, EVENT_HEADERS, rows, [1, 3, 4]);
}

function writeCatalog_(catalog) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No hay una hoja vinculada a este proyecto.');
  ensureSheet_(spreadsheet, SHEETS.products, PRODUCT_HEADERS, []);
  const savedRows = new Map(readRows_(spreadsheet, SHEETS.products, PRODUCT_HEADERS)
    .map((row) => [String(row.id || ''), row]));
  const rolePriceCell = (product, field) => {
    if (Object.prototype.hasOwnProperty.call(product, field)) return product[field] == null ? '' : product[field];
    const saved = savedRows.get(product.id);
    const price = saved ? rolePrice_(saved[field]) : null;
    return price == null ? '' : price;
  };
  replaceSheet_(spreadsheet, SHEETS.categories, CATEGORY_HEADERS, catalog.categories.map((category) => [
    category.id, category.nombre, category.icon,
  ]), [1, 2, 3]);
  replaceSheet_(spreadsheet, SHEETS.products, PRODUCT_HEADERS, catalog.products.map((product) => [
    product.id, product.nombre, product.categoria, product.marca, product.precio,
    product.precio_oferta == null ? '' : product.precio_oferta, product.stock,
    product.descripcion, product.imagen, product.activo,
    product.sku || '', JSON.stringify(product.imagenes || []),
    JSON.stringify(product.especificaciones || []), product.garantia || '',
    rolePriceCell(product, 'precio_tecnico'), rolePriceCell(product, 'precio_distribuidor'),
  ]), [1, 2, 3, 4, 8, 9, 11, 12, 13, 14]);
}

function replaceSheet_(spreadsheet, name, headers, rows, textColumns) {
  const sheet = spreadsheet.getSheetByName(name);
  if (!sheet) throw new Error('Falta la pestaña ' + name + '. Ejecuta setupGrinserSheets().');
  sheet.getDataRange().clearContent();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (!rows.length) return;
  textColumns.forEach((column) => sheet.getRange(2, column, rows.length, 1).setNumberFormat('@'));
  // Las columnas de texto ya no evalúan fórmulas; en las demás se neutraliza un «=» inicial.
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows.map((row) =>
    row.map((value, index) => (textColumns.indexOf(index + 1) >= 0 ? value : cell_(value)))));
  sheet.setFrozenRows(1);
}

// ── Pagos con Culqi ──────────────────────────────────────────────────────
// 1. «culqi-order»: antes de abrir el checkout se crea una ORDEN en Culqi. Sin orden, Culqi solo
//    muestra tarjeta; con orden habilita Yape y los demás medios.
// 2. «culqi-charge»: con el token que entrega el checkout (tarjeta o Yape) se crea el CARGO.
//    Si Culqi devuelve la orden ya pagada, se verifica su estado en Culqi antes de registrar el pedido.
// El monto siempre se recalcula aquí con los precios y el stock de la hoja: no se confía en el navegador.
const CULQI_ORDERS_URL = 'https://api.culqi.com/v2/orders';
// Recargo por pagar con Culqi (tarjeta): 5 %. Debe coincidir con «recargo» de js/culqi-config.js.
const CARD_FEE_RATE = 0.05;

/** Suma el recargo de Culqi al total de productos: { ...priced, fee, total, amount } con el monto a cobrar. */
function withCardFee_(priced) {
  const fee = Math.round(priced.total * CARD_FEE_RATE * 100) / 100;
  const total = Math.round((priced.total + fee) * 100) / 100;
  return Object.assign({}, priced, { subtotal: priced.total, fee: fee, total: total, amount: Math.round(total * 100) });
}

function culqiSecret_() {
  const secretKey = String(PropertiesService.getScriptProperties().getProperty(CULQI_SECRET_PROPERTY) || '').trim();
  if (!/^sk_(test|live)_/.test(secretKey)) {
    throw new Error('Pagos no configurados: agrega CULQI_SECRET_KEY en las propiedades del proyecto de Apps Script.');
  }
  return secretKey;
}

function culqiRequest_(method, url, secretKey, body) {
  const response = UrlFetchApp.fetch(url, {
    method: method,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + secretKey },
    muteHttpExceptions: true,
    payload: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = JSON.parse(response.getContentText() || '{}'); } catch (error) { data = {}; }
  return { status: response.getResponseCode(), data: data, text: response.getContentText() };
}

/** Lee y valida los datos del pedido que envía el checkout. */
function readCheckout_(parameters) {
  const order = JSON.parse(parameters.pedido || '{}');
  const email = String(parameters.email || '').trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Correo no válido.');
  const client = order.cliente || {};
  const name = String(client.nombre || '').trim().slice(0, 120);
  const dni = String(client.dni || '').trim();
  const phone = String(client.telefono || '').trim();
  if (name.length < 3 || !/^\d{8}$/.test(dni) || !/^\d{9}$/.test(phone)) throw new Error('Revisa tus datos: nombre, DNI (8 dígitos) y teléfono (9 dígitos).');
  const receipt = order.comprobante || {};
  const receiptType = receipt.tipo === 'factura' ? 'factura' : 'boleta';
  if (receiptType === 'factura' && (!/^\d{11}$/.test(String(receipt.ruc || '')) || String(receipt.razon_social || '').trim().length < 3)) {
    throw new Error('Para factura indica un RUC de 11 dígitos y la razón social.');
  }
  const requested = Array.isArray(order.items) ? order.items : [];
  if (!requested.length || requested.length > 50) throw new Error('El carrito está vacío.');
  const address = order.direccion || {};
  if (String(address.departamento || '').trim().length < 2) throw new Error('El departamento de envío es obligatorio.');
  const addressText = [address.direccion_linea1, address.distrito, address.provincia, address.departamento]
    .map((part) => String(part || '').trim()).filter(Boolean).join(', ').slice(0, 300);
  if (addressText.length < 5) throw new Error('Falta la dirección de envío.');
  const parts = name.split(/\s+/);
  return {
    order: order, email: email, name: name, dni: dni, phone: phone, receiptType: receiptType, receipt: receipt,
    requested: requested, address: address, addressText: addressText,
    firstName: parts[0], lastName: parts.slice(1).join(' ') || parts[0],
  };
}

function orderAddressColumns_(data) {
  const address = data.address || {};
  return [
    String(address.direccion_linea1 || '').trim().slice(0, 220),
    String(address.distrito || '').trim().slice(0, 100),
    String(address.provincia || '').trim().slice(0, 100),
    String(address.departamento || '').trim().slice(0, 100),
    String(address.referencia || '').trim().slice(0, 220),
    String(address.destinatario || data.name).trim().slice(0, 120),
    String(address.codigo_postal || '').trim().slice(0, 20),
    String(data.phone || '').trim().slice(0, 20),
  ];
}

// Métodos de pago directo que puede registrar el checkout (títulos de js/pagos-config.js).
const DIRECT_PAYMENT_METHODS = [
  'Billetera digital', 'Transferencia bancaria en soles', 'Transferencia bancaria en dólares', 'Prueba', 'Por coordinar',
];

function saveOrderRemote_(parameters) {
  const data = readCheckout_(parameters);
  const order = data.order || {};
  const orderId = /^GR-[A-Z0-9]{8}$/.test(String(order.id || ''))
    ? String(order.id)
    : newOrderId_();
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, SHEETS.orders, ORDER_HEADERS, []);
  const sheet = spreadsheet.getSheetByName(SHEETS.orders);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const lastRow = sheet.getLastRow();
    const idColumn = ORDER_HEADERS.indexOf('id') + 1;
    if (lastRow > 1) {
      const ids = sheet.getRange(2, idColumn, lastRow - 1, 1).getValues();
      if (ids.some((row) => String(row[0]) === orderId)) {
        return { pedido: orderId };
      }
    }
    const buyer = checkoutRole_(parameters, data.email);
    const priced = priceLines_(readRows_(spreadsheet, SHEETS.products, PRODUCT_HEADERS), data.requested, buyer.role);
    checkExpectedTotal_(parameters, priced.total, buyer);
    const receipt = data.receipt || {};
    const payment = order.pago || {};
    // Pedido sin pasarela: SIEMPRE queda «pendiente» y sin número de cargo, diga lo que diga el navegador.
    // Solo chargeWithCulqi_ (pago verificado con Culqi) registra pedidos pagados.
    const method = DIRECT_PAYMENT_METHODS.indexOf(String(payment.metodo || '')) >= 0 ? String(payment.metodo) : 'Por coordinar';
    sheet.appendRow([
      orderId, new Date().toISOString(), 'pendiente',
      data.name, data.dni, data.phone, data.email, data.addressText, data.receiptType,
      data.receiptType === 'factura' ? String(receipt.ruc || '') : '',
      data.receiptType === 'factura' ? String(receipt.razon_social || '').trim().slice(0, 150) : '',
      priced.lines.map((line) => `${line.cantidad} x ${line.nombre} (${line.id}) @ ${line.precio.toFixed(2)}`).join(' | '),
      priced.total, method, '', orderNotes_(order.notas, priced),
      ...orderAddressColumns_(data),
    ].map(cell_));
    SpreadsheetApp.flush();
    return { pedido: orderId, total: priced.total };
  } finally {
    lock.releaseLock();
  }
}

function listOrdersRemote_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, SHEETS.orders, ORDER_HEADERS, []);
  const sheet = spreadsheet.getSheetByName(SHEETS.orders);
  if (sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  return values.map((row) => {
    const order = {};
    ORDER_HEADERS.forEach((header, index) => { order[header] = row[index]; });
    const items = String(order.items || '').split(' | ').filter(Boolean).map((text) => {
      const match = text.match(/^(\d+) x (.+) \(([A-Za-z0-9_-]+)\) @ ([0-9.]+)$/);
      return match ? { cantidad: Number(match[1]), nombre: match[2], id: match[3], precio: Number(match[4]) } : { nombre: text };
    });
    const address = {
      direccion_linea1: String(order.direccion_linea1 || ''),
      distrito: String(order.distrito || ''),
      provincia: String(order.provincia || ''),
      departamento: String(order.departamento || ''),
      referencia: String(order.referencia || ''),
      destinatario: String(order.destinatario || ''),
      codigo_postal: String(order.codigo_postal || ''),
      telefono_contacto: String(order.telefono_contacto || ''),
    };
    if (!address.direccion_linea1 || !address.provincia) {
      const legacyAddress = String(order.direccion || '').split(',').map((part) => part.trim());
      if (!address.direccion_linea1) address.direccion_linea1 = legacyAddress[0] || '';
      if (!address.provincia && legacyAddress.length >= 4) {
        address.provincia = legacyAddress[legacyAddress.length - 2];
        address.departamento = address.departamento || legacyAddress[legacyAddress.length - 1];
      }
    }
    return {
      id: String(order.id || ''),
      fecha: order.fecha,
      estado: String(order.estado || 'pendiente'),
      nombre: String(order.cliente || ''),
      cliente: { nombre: String(order.cliente || ''), dni: String(order.dni || ''), telefono: String(order.telefono || '') },
      email: String(order.email || ''),
      direccion: address,
      comprobante: { tipo: String(order.comprobante || 'boleta'), ruc: String(order.ruc || ''), razon_social: String(order.razon_social || '') },
      items,
      total: Number(order.total || 0),
      notas: String(order.notas || ''),
      pago: { metodo: String(order.metodo || '') },
    };
  }).filter((order) => order.id);
}

function updateOrderStatusRemote_(parameters) {
  const orderId = String(parameters.orderId || '').trim();
  const status = String(parameters.status || '').trim();
  if (!/^GR-[A-Z0-9]{8}$/.test(orderId) || !['pendiente', 'prueba', 'pagado', 'enviado', 'entregado', 'cancelado'].includes(status)) {
    throw new Error('Datos de estado no válidos.');
  }
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(SHEETS.orders);
  if (!sheet) throw new Error('Falta la pestaña Pedidos.');
  const idColumn = ORDER_HEADERS.indexOf('id') + 1;
  const statusColumn = ORDER_HEADERS.indexOf('estado') + 1;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error('No existe ese pedido.');
  const ids = sheet.getRange(2, idColumn, lastRow - 1, 1).getValues();
  const rowIndex = ids.findIndex((row) => String(row[0]) === orderId);
  if (rowIndex < 0) throw new Error('No existe ese pedido.');
  sheet.getRange(rowIndex + 2, statusColumn).setValue(status);
  SpreadsheetApp.flush();
}

/**
 * Rol con el que se cobra un pedido: el de la sesión, solo si pertenece al mismo correo del pedido.
 * expired indica que el navegador envió una sesión vencida.
 */
function checkoutRole_(parameters, email) {
  const session = sessionRole_(parameters.sessionToken);
  if (session.expired) return { role: 'cliente', expired: true };
  return { role: session.role && session.email === email ? session.role : 'cliente', expired: false };
}

/** Precio final y stock de cada producto pedido, según la hoja. role: rol del comprador. */
function priceLines_(rows, requested, role) {
  const roleField = ROLE_PRICE_FIELD[role];
  const lines = requested.map((item) => {
    const id = String(item && item.id || '');
    const quantity = Number(item && item.cantidad);
    const index = rows.findIndex((row) => String(row.id) === id);
    const row = rows[index];
    const active = row && (row.activo === true || String(row.activo).toLowerCase() === 'true');
    if (!row || !active) throw new Error('Un producto de tu carrito ya no está disponible.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new Error('Cantidad no válida.');
    const stock = Number(row.stock) || 0;
    if (stock < quantity) throw new Error(`${row.nombre} ya no tiene stock suficiente (quedan ${stock}).`);
    const price = Number(row.precio) || 0;
    const offer = row.precio_oferta === '' || row.precio_oferta == null ? null : Number(row.precio_oferta);
    const publicPrice = offer && offer > 0 && offer < price ? offer : price;
    // Técnicos y distribuidores pagan su precio especial, salvo que la oferta pública sea menor.
    const special = roleField ? rolePrice_(row[roleField]) : null;
    const finalPrice = special != null && special < publicPrice ? special : publicPrice;
    return { id, nombre: String(row.nombre), cantidad: quantity, precio: finalPrice, rowNumber: index + 2, stock, promo: tonerPromo_(row) };
  });
  const gross = lines.reduce((sum, line) => sum + line.precio * line.cantidad, 0);
  const discount = Math.min(tonerKitDiscount_(lines), gross);
  const total = Math.round((gross - discount) * 100) / 100;
  const amount = Math.round(total * 100); // Culqi recibe el monto en céntimos
  if (amount < 300) throw new Error('El monto mínimo para pagar con Culqi es S/ 3.00.');
  return { lines: lines, total: total, amount: amount, discount: discount };
}

// ── Promoción: 4 colores de tóner para copiadora a color = S/ 15 de descuento por cada juego completo ──
// Vale para recargas y cartuchos; cada tipo arma su propio juego (no se mezclan).
// Debe coincidir con GR.tonerPromo / GR.tonerKit de js/data.js.
const TONER_KIT_DISCOUNT = 15;
const TONER_KIT_COLORS = ['negro', 'cian', 'magenta', 'amarillo'];
const TONER_KIT_TYPES = ['recarga', 'cartucho'];
const TONER_COLOR_WORDS_ = [
  ['negro', /\b(negro|black|bk)\b/], ['cian', /\b(cian|cyan)\b/],
  ['magenta', /\bmagenta\b/], ['amarillo', /\b(amarillo|yellow)\b/],
];
const plainText_ = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** { tipo: 'recarga' | 'cartucho', color } si el tóner entra en la promo, o null. */
function tonerPromo_(row) {
  if (!row || String(row.categoria) !== 'toner') return null;
  const specs = parseList_(row.especificaciones);
  const spec = (name) => {
    const found = specs.find((s) => s && plainText_(String(s.nombre || '').replace(/\s*:+\s*$/, '').trim()) === name);
    return found ? String(found.valor || '').trim() : '';
  };
  if (!/^(a )?color$/.test(plainText_(spec('tipo de copiadora')))) return null;
  const source = plainText_(spec('color') || row.nombre);
  const hit = TONER_COLOR_WORDS_.find((entry) => entry[1].test(source));
  if (!hit) return null;
  const tipo = /recarga/.test(plainText_(row.nombre + ' ' + spec('tipo de producto'))) ? 'recarga' : 'cartucho';
  return { tipo: tipo, color: hit[0] };
}

function tonerKitDiscount_(lines) {
  return TONER_KIT_TYPES.reduce((total, tipo) => {
    const count = {};
    TONER_KIT_COLORS.forEach((color) => { count[color] = 0; });
    lines.forEach((line) => { if (line.promo && line.promo.tipo === tipo) count[line.promo.color] += line.cantidad; });
    return total + Math.min.apply(null, TONER_KIT_COLORS.map((color) => count[color])) * TONER_KIT_DISCOUNT;
  }, 0);
}

/** Notas del pedido + constancia del descuento de tóner, si se aplicó. */
function orderNotes_(notes, priced) {
  const text = String(notes || '').trim().slice(0, 500);
  return priced.discount > 0 ? [text, 'Descuento 4 colores de tóner: -S/ ' + priced.discount.toFixed(2)].filter(Boolean).join(' · ') : text;
}

function checkExpectedTotal_(parameters, total, buyer) {
  const expected = Number(parameters.total);
  if (Number.isFinite(expected) && Math.abs(expected - total) > 0.009) {
    if (buyer && buyer.expired) {
      throw new Error('Tu sesión expiró y no podemos aplicar tus precios de cuenta. Cierra sesión, vuelve a ingresar e inténtalo de nuevo.');
    }
    throw new Error(`Los precios cambiaron: el total actual es S/ ${total.toFixed(2)}. Revisa tu carrito y vuelve a intentarlo.`);
  }
}

const newOrderId_ = () => 'GR-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
const validOrderId_ = (value) => /^GR-[A-Z0-9]{8}$/.test(String(value || ''));

/** Crea la orden de Culqi (habilita Yape en el checkout). Devuelve { order, pedido, total }. */
function createCulqiOrder_(parameters, nonce) {
  const secretKey = culqiSecret_();
  const data = readCheckout_(parameters);
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No hay una hoja vinculada a este proyecto.');
  const buyer = checkoutRole_(parameters, data.email);
  const products = priceLines_(readRows_(spreadsheet, SHEETS.products, PRODUCT_HEADERS), data.requested, buyer.role);
  checkExpectedTotal_(parameters, products.total, buyer); // el navegador envía el total de productos (sin recargo)
  const priced = withCardFee_(products);
  const orderId = newOrderId_();
  const result = culqiRequest_('post', CULQI_ORDERS_URL, secretKey, {
    amount: priced.amount,
    currency_code: 'PEN',
    description: ('Pedido ' + orderId + ' - Grinser').slice(0, 80),
    order_number: orderId,
    client_details: { first_name: data.firstName, last_name: data.lastName, email: data.email, phone_number: '+51' + data.phone },
    expiration_date: Math.floor(Date.now() / 1000) + 60 * 60, // la orden vence en 1 hora
    metadata: { pedido: orderId, dni: data.dni },
  });
  if (result.status < 200 || result.status >= 300 || result.data.object !== 'order' || !result.data.id) {
    console.error('Culqi no creó la orden', result.status, result.text);
    throw new Error(result.data.user_message || result.data.merchant_message || 'No se pudo preparar el pago con Yape.');
  }
  return registrationResult_(nonce, true, 'Orden creada.', { order: result.data.id, pedido: orderId, total: priced.total });
}

function chargeWithCulqi_(parameters, nonce) {
  const secretKey = culqiSecret_();
  const mode = secretKey.split('_')[1];
  const token = String(parameters.token || '').trim();
  const culqiOrder = String(parameters.culqiOrder || '').trim();
  if (token) {
    if (!/^[a-z]{3}_(test|live)_[A-Za-z0-9]{6,}$/.test(token)) throw new Error('El pago no es válido. Vuelve a intentarlo.');
    // Una llave de prueba solo cobra tokens de prueba (y lo mismo en producción).
    if (token.split('_')[1] !== mode) throw new Error('El token de pago no corresponde al modo de la tienda (prueba / producción).');
  } else if (!/^ord_(test|live)_[A-Za-z0-9]{6,}$/.test(culqiOrder) || culqiOrder.split('_')[1] !== mode) {
    throw new Error('El pago no es válido. Vuelve a intentarlo.');
  }
  const data = readCheckout_(parameters);

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No hay una hoja vinculada a este proyecto.');
  ensureSheet_(spreadsheet, SHEETS.orders, ORDER_HEADERS, []);
  const productsSheet = spreadsheet.getSheetByName(SHEETS.products);
  const ordersSheet = spreadsheet.getSheetByName(SHEETS.orders);
  if (!productsSheet) throw new Error('Falta la pestaña Productos.');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const buyer = checkoutRole_(parameters, data.email);
    const products = priceLines_(readRows_(spreadsheet, SHEETS.products, PRODUCT_HEADERS), data.requested, buyer.role);
    checkExpectedTotal_(parameters, products.total, buyer); // el navegador envía el total de productos (sin recargo)
    const priced = withCardFee_(products);
    const orderId = validOrderId_(parameters.pedidoId) ? String(parameters.pedidoId) : newOrderId_();
    const payment = token
      ? chargeToken_(secretKey, token, priced, orderId, data)
      : verifyPaidOrder_(secretKey, culqiOrder, priced, orderId);

    // Un mismo pago no se registra dos veces.
    const paymentColumn = ORDER_HEADERS.indexOf('culqi_cargo') + 1;
    const lastRow = ordersSheet.getLastRow();
    if (lastRow > 1 && ordersSheet.getRange(2, paymentColumn, lastRow - 1, 1).getValues().some((row) => String(row[0]) === payment.id)) {
      throw new Error('Este pago ya fue registrado.');
    }

    // Con llaves de PRUEBA (cuenta Culqi sin activar) el cargo no mueve dinero real: el pedido queda como
    // «prueba», no se descuenta stock y la nota lo advierte, para que nadie lo despache como pagado.
    const isTest = mode === 'test';
    if (!isTest) {
      // Pago aprobado: se descuenta el stock y se guarda el pedido.
      const stockColumn = PRODUCT_HEADERS.indexOf('stock') + 1;
      priced.lines.forEach((line) => productsSheet.getRange(line.rowNumber, stockColumn).setValue(line.stock - line.cantidad));
    }
    const notes = orderNotes_(data.order.notas, priced);
    ordersSheet.appendRow([
      orderId, new Date().toISOString(), isTest ? 'prueba' : 'pagado', data.name, data.dni, data.phone, data.email, data.addressText, data.receiptType,
      data.receiptType === 'factura' ? String(data.receipt.ruc) : '',
      data.receiptType === 'factura' ? String(data.receipt.razon_social).trim().slice(0, 150) : '',
      priced.lines.map((line) => `${line.cantidad} x ${line.nombre} (${line.id}) @ ${line.precio.toFixed(2)}`).join(' | '),
      priced.total, `${payment.method} (recargo ${Math.round(CARD_FEE_RATE * 100)} %: S/ ${priced.fee.toFixed(2)})`,
      payment.id, isTest ? ['PAGO DE PRUEBA – NO COBRADO, NO DESPACHAR', notes].filter(Boolean).join(' · ') : notes,
      ...orderAddressColumns_(data),
    ].map(cell_));
    SpreadsheetApp.flush();
    return registrationResult_(nonce, true, isTest ? 'Pago de prueba aprobado (no se cobró dinero real).' : 'Pago aprobado.', {
      prueba: isTest,
      pedido: orderId, cargo: payment.id, total: priced.total, recargo: priced.fee, metodo: payment.method,
      items: priced.lines.map((line) => ({ id: line.id, nombre: line.nombre, cantidad: line.cantidad, precio: line.precio })),
    });
  } finally {
    lock.releaseLock();
  }
}

/** Cobra el token (tarjeta: tkn_… / Yape: ype_…). */
function chargeToken_(secretKey, token, priced, orderId, data) {
  const result = culqiRequest_('post', CULQI_CHARGES_URL, secretKey, {
    amount: priced.amount,
    currency_code: 'PEN',
    email: data.email,
    source_id: token,
    description: ('Pedido ' + orderId + ' - Grinser').slice(0, 80),
    metadata: { pedido: orderId, dni: data.dni },
    antifraud_details: {
      first_name: data.firstName, last_name: data.lastName, phone_number: data.phone,
      address: String(data.address.direccion_linea1 || '').slice(0, 100),
      address_city: String(data.address.distrito || data.address.provincia || 'Lima').slice(0, 30), country_code: 'PE',
    },
  });
  if (result.status < 200 || result.status >= 300 || result.data.object !== 'charge' || !result.data.id) {
    console.error('Culqi rechazó el cargo', result.status, result.text);
    throw new Error(result.data.user_message || result.data.merchant_message || 'Tu banco no aprobó el pago. Prueba con otra tarjeta o medio de pago.');
  }
  return { id: result.data.id, method: token.indexOf('ype_') === 0 ? 'Yape' : 'Tarjeta' };
}

/** Cuando el checkout devuelve la orden, se consulta en Culqi que esté pagada y que sea de este pedido. */
function verifyPaidOrder_(secretKey, culqiOrder, priced, orderId) {
  const result = culqiRequest_('get', CULQI_ORDERS_URL + '/' + encodeURIComponent(culqiOrder), secretKey);
  const order = result.data || {};
  if (result.status < 200 || result.status >= 300 || order.object !== 'order') {
    console.error('No se pudo consultar la orden', result.status, result.text);
    throw new Error('No pudimos verificar el pago. Si se realizó el cobro, escríbenos por WhatsApp.');
  }
  if (String(order.order_number) !== orderId || Number(order.amount) !== priced.amount) {
    throw new Error('El pago no corresponde a este pedido.');
  }
  if (String(order.state).toLowerCase() !== 'paid') {
    console.error('Orden sin pagar', JSON.stringify(order));
    throw new Error('El pago aún no figura como realizado. Si ya pagaste, escríbenos por WhatsApp para confirmarlo.');
  }
  return { id: order.id, method: 'Culqi (orden)' };
}

// ═════════════ Facturación electrónica ═════════════

function scriptProperty_(name) {
  return String(PropertiesService.getScriptProperties().getProperty(name) || '').trim();
}

function round2_(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function cleanText_(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

// Consulta de RUC (SUNAT) o DNI (RENIEC) por un servicio externo configurable.
function consultarDocumento_(parameters) {
  const numero = String(parameters.numero || '').replace(/\D/g, '');
  const isRuc = numero.length === 11;
  if (!isRuc && numero.length !== 8) throw new Error('Escribe un RUC de 11 dígitos o un DNI de 8 dígitos.');
  if (isRuc && !/^(10|15|16|17|20)\d{9}$/.test(numero)) throw new Error('El RUC no es válido.');
  const token = scriptProperty_(CONSULTA_TOKEN_PROPERTY);
  if (!token) throw new Error('Configura CONSULTA_TOKEN en las propiedades del script para consultar RUC/DNI.');
  const base = scriptProperty_(isRuc ? 'CONSULTA_RUC_URL' : 'CONSULTA_DNI_URL') || (isRuc ? DEFAULT_CONSULTA_RUC_URL : DEFAULT_CONSULTA_DNI_URL);
  const response = UrlFetchApp.fetch(base + encodeURIComponent(numero), {
    method: 'get',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
    muteHttpExceptions: true,
  });
  const code = response.getResponseCode();
  let body = {};
  try { body = JSON.parse(response.getContentText() || '{}'); } catch (error) { body = {}; }
  if (code === 404 || code === 422) throw new Error('No se encontró el ' + (isRuc ? 'RUC' : 'DNI') + ' ' + numero + '.');
  if (code === 401 || code === 403) throw new Error('El token de consulta no es válido o venció.');
  if (code >= 300) throw new Error(body.message || body.error || ('El servicio de consulta respondió ' + code + '.'));
  const data = body.data && typeof body.data === 'object' ? body.data : body;
  const pick = function () {
    for (let i = 0; i < arguments.length; i += 1) {
      const value = data[arguments[i]];
      if (value != null && String(value).trim() && String(value).trim() !== '-') return String(value).trim();
    }
    return '';
  };
  if (isRuc) {
    const nombre = pick('razonSocial', 'razon_social', 'nombre', 'nombre_o_razon_social');
    if (!nombre) throw new Error('No se encontró el RUC ' + numero + '.');
    const direccion = pick('direccion_completa', 'direccion', 'domicilio_fiscal');
    const ubicacion = [pick('distrito'), pick('provincia'), pick('departamento')].filter(Boolean).join(' - ');
    return {
      tipo: 'RUC',
      numero: numero,
      nombre: nombre,
      direccion: direccion && ubicacion && direccion.indexOf(ubicacion) < 0 ? direccion + ', ' + ubicacion : direccion,
      estado: pick('estado'),
      condicion: pick('condicion'),
      ubigeo: pick('ubigeo'),
    };
  }
  const nombres = pick('nombres', 'first_name');
  const apellidos = [pick('apellidoPaterno', 'apellido_paterno', 'first_last_name'), pick('apellidoMaterno', 'apellido_materno', 'second_last_name')].filter(Boolean).join(' ');
  const nombre = pick('nombreCompleto', 'nombre_completo', 'full_name') || [nombres, apellidos].filter(Boolean).join(' ') || pick('nombre');
  if (!nombre) throw new Error('No se encontró el DNI ' + numero + '.');
  return { tipo: 'DNI', numero: numero, nombre: nombre, direccion: pick('direccion'), estado: '', condicion: '', ubigeo: pick('ubigeo') };
}

// Formato del PDF que genera Nubefact: A4 (hoja completa), A5 o TICKET (rollo de 80 mm).
// Vacío, Nubefact usa el de la cuenta, que suele ser TICKET. Se cambia con la propiedad NUBEFACT_FORMATO_PDF.
function nubefactPdfFormat_() {
  const value = String(scriptProperty_('NUBEFACT_FORMATO_PDF') || 'A4').toUpperCase().trim();
  return ['A4', 'A5', 'TICKET'].indexOf(value) >= 0 ? value : 'A4';
}

function nubefactRequest_(payload) {
  const url = scriptProperty_(NUBEFACT_URL_PROPERTY);
  const token = scriptProperty_(NUBEFACT_TOKEN_PROPERTY);
  if (!url || !token) throw new Error('Configura NUBEFACT_URL y NUBEFACT_TOKEN en las propiedades del script.');
  let response;
  try {
    response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Token token="' + token + '"' },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });
  } catch (error) {
    // Sin conexión o tiempo agotado: se puede reintentar más tarde.
    const failure = new Error('No se pudo conectar con Nubefact: ' + error.message);
    failure.retryable = true;
    throw failure;
  }
  const code = response.getResponseCode();
  let body = {};
  try { body = JSON.parse(response.getContentText() || '{}'); } catch (error) { body = {}; }
  if (code >= 300 || body.errors) {
    const failure = new Error('Nubefact: ' + (body.errors || ('respuesta ' + code)));
    failure.retryable = code >= 500 || code === 429;
    failure.codigo = Number(body.codigo) || 0;
    throw failure;
  }
  return body;
}

function applyNubefactResult_(record, result) {
  record.estado_sunat = sunatStatus_(result);
  record.descripcion_sunat = cleanText_(result.sunat_description || result.sunat_note || '', 500);
  record.enlace = String(result.enlace || record.enlace || '');
  record.hash = String(result.codigo_hash || record.hash || '');
  record.qr = String(result.cadena_para_codigo_qr || record.qr || '');
  record.enlace_pdf = String(result.enlace_del_pdf || record.enlace_pdf || '');
  record.enlace_xml = String(result.enlace_del_xml || record.enlace_xml || '');
}

// Busca un comprobante por id y aplica cambios (o lo borra con change === null) bajo bloqueo.
function updateInvoiceRow_(id, change) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = invoiceSheet_();
    const records = readInvoiceRecords_(sheet);
    const index = records.findIndex(function (record) { return String(record.id) === String(id); });
    if (index < 0) return null;
    if (change === null) { sheet.deleteRow(index + 2); return null; }
    const record = Object.assign(records[index], change);
    sheet.getRange(index + 2, 1, 1, INVOICE_HEADERS.length).setValues([INVOICE_HEADERS.map(function (header) { return cell_(record[header] === undefined ? '' : record[header]); })]);
    SpreadsheetApp.flush();
    return record;
  } finally {
    lock.releaseLock();
  }
}

function discardNewInvoice_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = invoiceSheet_();
    const records = readInvoiceRecords_(sheet);
    const index = records.findIndex(function (record) { return String(record.id) === String(id); });
    if (index < 0) return;
    const record = records[index];
    if (record.tipo === 'boleta' || record.tipo === 'factura') {
      adjustProductStock_(parseList_(record.items), 1);
    }
    sheet.deleteRow(index + 2);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function invoiceSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet_(spreadsheet, SHEETS.invoices, INVOICE_HEADERS, []);
  return spreadsheet.getSheetByName(SHEETS.invoices);
}

// El correlativo es por tipo de documento y serie (una nota de crédito F001 no comparte números con la factura F001).
function nextInvoiceNumber_(sheet, serie, tipo) {
  let max = 0;
  if (sheet.getLastRow() >= 2) {
    const values = sheet.getRange(2, 3, sheet.getLastRow() - 1, 3).getValues(); // tipo, serie, numero
    values.forEach(function (row) {
      if (String(row[0]) === tipo && String(row[1]) === serie) max = Math.max(max, Number(row[2]) || 0);
    });
  }
  // Si la serie ya se usó fuera de este panel: NUMERO_INICIAL_<SERIE> (ej. NUMERO_INICIAL_B001 = 250);
  // para notas: NUMERO_INICIAL_NC_<SERIE> o NUMERO_INICIAL_ND_<SERIE>.
  const prefix = tipo === 'nota_credito' ? 'NC_' : tipo === 'nota_debito' ? 'ND_' : '';
  const start = Number(scriptProperty_('NUMERO_INICIAL_' + prefix + serie)) || 0;
  return Math.max(max, start - 1) + 1;
}

function readInvoiceItems_(items, forGuide) {
  if (!Array.isArray(items) || !items.length) throw new Error('Agrega al menos un producto.');
  if (items.length > 100) throw new Error('Máximo 100 productos por comprobante.');
  return items.map(function (item, index) {
    const descripcion = cleanText_(item.descripcion, 250);
    const cantidad = round2_(item.cantidad);
    const codigo = cleanText_(item.codigo, 30);
    const unidad = /^(NIU|ZZ|KGM|MTR|BX|PK)$/.test(String(item.unidad || '')) ? String(item.unidad) : 'NIU';
    const productId = cleanText_(item.productId, 80);
    if (descripcion.length < 2) throw new Error('Falta la descripción del producto ' + (index + 1) + '.');
    if (!(cantidad > 0) || cantidad > 100000) throw new Error('Cantidad no válida en «' + descripcion + '».');
    if (forGuide) return { productId: productId, unidad_de_medida: unidad, codigo: codigo, descripcion: descripcion, cantidad: cantidad };
    const precio = round2_(item.precio);
    if (!(precio > 0) || precio > 1000000) throw new Error('Precio no válido en «' + descripcion + '».');
    // El precio del panel incluye IGV, igual que en la tienda.
    const total = round2_(precio * cantidad);
    const subtotal = round2_(total / (1 + IGV_RATE));
    return {
      productId: productId,
      unidad_de_medida: unidad,
      codigo: codigo,
      descripcion: descripcion,
      cantidad: cantidad,
      valor_unitario: Math.round(precio / (1 + IGV_RATE) * 1e6) / 1e6,
      precio_unitario: precio,
      descuento: '',
      subtotal: subtotal,
      tipo_de_igv: 1,
      igv: round2_(total - subtotal),
      total: total,
      anticipo_regularizacion: false,
      anticipo_documento_serie: '',
      anticipo_documento_numero: '',
    };
  });
}

function limaDate_(value) {
  const date = value ? new Date(String(value) + 'T12:00:00-05:00') : new Date();
  if (isNaN(date.getTime())) throw new Error('Fecha no válida.');
  return Utilities.formatDate(date, 'America/Lima', 'dd-MM-yyyy');
}

// Códigos de respuesta de SUNAT: 0 aceptado; 0100–1999 excepción (SUNAT no lo recibió: p. ej. 0154,
// proveedor no autorizado); 2000–3999 rechazo; 4000 en adelante, aceptado con observaciones.
function sunatStatus_(result) {
  if (result.aceptada_por_sunat === true) return 'aceptada';
  const code = Number(result.sunat_responsecode);
  if (code > 0 && code < 4000) return 'rechazada';
  if (code >= 4000) return 'observada';
  return 'pendiente';
}

// Antes de una nota o una baja: si el comprobante aún no figura aceptado, se vuelve a consultar en SUNAT.
function refreshedRef_(ref) {
  const estado = String(ref.estado_sunat);
  if (estado === 'aceptada' || estado === 'anulada' || estado === 'por_enviar') return ref;
  try { consultarEstadoComprobante_({ id: ref.id }); } catch (error) { return ref; }
  return invoiceById_(ref.id) || ref;
}

function assertRefStatus_(ref, allowed, action) {
  const estado = String(ref.estado_sunat);
  if (allowed.indexOf(estado) >= 0) return;
  if (estado === 'rechazada') {
    throw new Error('SUNAT no aceptó ' + ref.id + (ref.descripcion_sunat ? ' (' + ref.descripcion_sunat + ')' : '')
      + '. Para SUNAT ese comprobante no existe, así que no se puede ' + action + '.');
  }
  if (estado === 'pendiente') throw new Error('SUNAT todavía no acepta ' + ref.id + '. Espera unos minutos y vuelve a intentarlo.');
  if (estado === 'anulada') throw new Error(ref.id + ' ya está anulado.');
  throw new Error('El comprobante ' + ref.id + ' no está enviado a SUNAT.');
}

function adjustProductStock_(items, direction) {
  applyProductStockChanges_(productStockChanges_(items), direction);
}

function productStockChanges_(items) {
  const changes = {};
  (Array.isArray(items) ? items : []).forEach(function (item) {
    const productId = String(item.productId || '').trim();
    const unit = String(item.unidad || item.unidad_de_medida || 'NIU');
    const quantity = Number(item.cantidad) || 0;
    if (productId && unit !== 'ZZ' && quantity > 0) changes[productId] = (changes[productId] || 0) + quantity;
  });
  return changes;
}

function applyProductStockChanges_(changes, direction) {
  const productIds = Object.keys(changes);
  if (!productIds.length) return;

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ensureSheet_(spreadsheet, SHEETS.products, PRODUCT_HEADERS, []);
  const lastRow = sheet.getLastRow();
  const rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, PRODUCT_HEADERS.length).getValues() : [];
  const idIndex = PRODUCT_HEADERS.indexOf('id');
  const stockIndex = PRODUCT_HEADERS.indexOf('stock');
  const rowById = {};
  rows.forEach(function (row, index) {
    const id = String(row[idIndex] || '');
    if (id) rowById[id] = { index: index, stock: Number(row[stockIndex]) || 0, name: String(row[PRODUCT_HEADERS.indexOf('nombre')] || id) };
  });
  productIds.forEach(function (id) {
    const product = rowById[id];
    if (!product) throw new Error('El producto seleccionado ya no existe en el catálogo.');
    if (direction < 0 && product.stock < changes[id]) {
      throw new Error('Stock insuficiente para «' + product.name + '» (quedan ' + product.stock + ').');
    }
  });
  productIds.forEach(function (id) {
    const product = rowById[id];
    const stock = product.stock + direction * changes[id];
    sheet.getRange(product.index + 2, stockIndex + 1).setValue(Math.max(0, stock));
  });
}

function emitirComprobante_(data) {
  const tipo = String(data.tipo || '');
  if (['boleta', 'factura', 'guia'].indexOf(tipo) < 0) throw new Error('Tipo de comprobante no válido.');
  const letter = { factura: 'F', boleta: 'B', guia: 'T' }[tipo];
  const serie = String(data.serie || '').toUpperCase().trim();
  if (!new RegExp('^' + letter + '[A-Z0-9]{3}$').test(serie)) {
    throw new Error('La serie debe tener 4 caracteres y empezar con ' + letter + ' (ej. ' + letter + '001).');
  }

  const cliente = data.cliente || {};
  let docTipo = String(cliente.tipo || '');
  let docNumero = String(cliente.numero || '').replace(/\D/g, '');
  let nombre = cleanText_(cliente.nombre, 200);
  const direccion = cleanText_(cliente.direccion, 250);
  const email = cleanText_(cliente.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('El correo del cliente no es válido.');

  if (tipo === 'factura' || docTipo === 'RUC') {
    if (!/^(10|15|16|17|20)\d{9}$/.test(docNumero)) throw new Error('Indica un RUC válido de 11 dígitos.');
    if (nombre.length < 3) throw new Error('Indica la razón social.');
    if (tipo === 'factura' && direccion.length < 5) throw new Error('La factura necesita la dirección fiscal del cliente.');
    docTipo = 'RUC';
  } else if (docTipo === 'DNI') {
    if (!/^\d{8}$/.test(docNumero)) throw new Error('El DNI debe tener 8 dígitos.');
    if (nombre.length < 3) throw new Error('Indica el nombre del cliente.');
  } else if (docTipo === 'CE') {
    docNumero = String(cliente.numero || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{8,12}$/.test(docNumero)) throw new Error('El carnet de extranjería no es válido.');
    if (nombre.length < 3) throw new Error('Indica el nombre del cliente.');
  } else {
    if (tipo === 'guia') throw new Error('La guía necesita el DNI o RUC del destinatario.');
    docTipo = 'VARIOS';
    docNumero = '-';
    nombre = nombre || 'CLIENTES VARIOS';
  }
  const docCode = { RUC: '6', DNI: '1', CE: '4', VARIOS: '-' }[docTipo];

  const items = readInvoiceItems_(data.items, tipo === 'guia');
  const pedido = cleanText_(data.pedido, 40);
  const observaciones = cleanText_(data.observaciones, 500);
  const fecha = limaDate_(data.fecha);
  const totals = { gravada: 0, igv: 0, total: 0 };
  let guia = null;
  let pago = null;

  if (tipo === 'guia') {
    const g = data.guia || {};
    const ubigeo = function (value, label) {
      const v = String(value || '').replace(/\D/g, '');
      if (!/^\d{6}$/.test(v)) throw new Error('El ubigeo de ' + label + ' debe tener 6 dígitos.');
      return v;
    };
    const peso = round2_(g.peso);
    if (!(peso > 0)) throw new Error('Indica el peso bruto total en kg.');
    const transporte = g.transporte === 'privado' ? '02' : '01';
    guia = {
      motivo_de_traslado: /^\d{2}$/.test(String(g.motivo || '')) ? String(g.motivo) : '01',
      peso_bruto_total: peso,
      peso_bruto_unidad_de_medida: 'KGM',
      numero_de_bultos: Math.max(1, Math.round(Number(g.bultos) || 1)),
      tipo_de_transporte: transporte,
      fecha_de_inicio_de_traslado: limaDate_(g.fecha_traslado || data.fecha),
      punto_de_partida_ubigeo: ubigeo(g.partida_ubigeo, 'partida'),
      punto_de_partida_direccion: cleanText_(g.partida_direccion, 150),
      punto_de_llegada_ubigeo: ubigeo(g.llegada_ubigeo, 'llegada'),
      punto_de_llegada_direccion: cleanText_(g.llegada_direccion, 150),
    };
    if (guia.punto_de_partida_direccion.length < 5 || guia.punto_de_llegada_direccion.length < 5) {
      throw new Error('Indica las direcciones de partida y de llegada.');
    }
    if (transporte === '01') {
      const ruc = String(g.transportista_ruc || '').replace(/\D/g, '');
      if (!/^(10|15|16|17|20)\d{9}$/.test(ruc)) throw new Error('Indica el RUC de la empresa de transporte.');
      if (cleanText_(g.transportista_nombre, 200).length < 3) throw new Error('Indica la razón social del transportista.');
      guia.transportista_documento_tipo = '6';
      guia.transportista_documento_numero = ruc;
      guia.transportista_denominacion = cleanText_(g.transportista_nombre, 200);
    } else {
      const placa = String(g.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const dni = String(g.conductor_dni || '').replace(/\D/g, '');
      if (placa.length < 5) throw new Error('Indica la placa del vehículo.');
      if (!/^\d{8}$/.test(dni)) throw new Error('El DNI del conductor debe tener 8 dígitos.');
      if (cleanText_(g.conductor_nombre, 100).length < 2 || cleanText_(g.conductor_apellidos, 100).length < 2) throw new Error('Indica nombres y apellidos del conductor.');
      if (cleanText_(g.licencia, 20).length < 5) throw new Error('Indica la licencia de conducir.');
      guia.transportista_placa_numero = placa;
      guia.conductor_documento_tipo = '1';
      guia.conductor_documento_numero = dni;
      guia.conductor_nombre = cleanText_(g.conductor_nombre, 100);
      guia.conductor_apellidos = cleanText_(g.conductor_apellidos, 100);
      guia.conductor_numero_licencia = cleanText_(g.licencia, 20).toUpperCase();
    }
  } else {
    items.forEach(function (item) {
      totals.gravada = round2_(totals.gravada + item.subtotal);
      totals.igv = round2_(totals.igv + item.igv);
      totals.total = round2_(totals.total + item.total);
    });
    // SUNAT exige identificar al cliente en boletas desde S/ 700.
    if (tipo === 'boleta' && totals.total >= 700 && docTipo === 'VARIOS') {
      throw new Error('Para boletas desde S/ 700 indica el DNI del cliente.');
    }
    const paymentType = PAYMENT_TYPES[String(data.pago || '')];
    if (!paymentType) throw new Error('Elige el tipo de pago.');
    pago = { tipo: String(data.pago), medio: paymentType[0], pendiente: round2_(totals.total * paymentType[1]), vencimiento: '' };
    if (pago.pendiente > 0) {
      const vencimiento = String(data.vencimiento || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(vencimiento) || vencimiento <= String(data.fecha || '')) {
        throw new Error('El vencimiento debe ser posterior a la fecha de emisión.');
      }
      pago.vencimiento = limaDate_(vencimiento);
    }
  }

  let record;
  let payload;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = invoiceSheet_();
    const numero = nextInvoiceNumber_(sheet, serie, tipo);
    const common = {
      serie: serie,
      numero: numero,
      cliente_tipo_de_documento: docCode,
      cliente_numero_de_documento: docNumero,
      cliente_denominacion: nombre,
      cliente_direccion: direccion,
      cliente_email: email,
      fecha_de_emision: fecha,
      observaciones: observaciones,
      enviar_automaticamente_al_cliente: !!email,
      items: items,
    };
    payload = tipo === 'guia'
      ? Object.assign({ operacion: 'generar_guia', tipo_de_comprobante: 7 }, common, guia)
      : Object.assign({
        operacion: 'generar_comprobante',
        tipo_de_comprobante: tipo === 'factura' ? 1 : 2,
        sunat_transaction: 1,
        moneda: 1,
        porcentaje_de_igv: 18.0,
        total_gravada: totals.gravada,
        total_igv: totals.igv,
        total: totals.total,
        orden_compra_servicio: pedido,
        medio_de_pago: pago.medio,
        condiciones_de_pago: pago.pendiente > 0 ? 'CRÉDITO' : 'CONTADO',
        enviar_automaticamente_a_la_sunat: true,
        formato_de_pdf: nubefactPdfFormat_(),
      }, common);
    if (payload.operacion === 'generar_comprobante' && pago.pendiente > 0) {
      payload.fecha_de_vencimiento = pago.vencimiento;
      // En facturas a crédito SUNAT exige informar las cuotas del monto pendiente.
      if (tipo === 'factura') payload.venta_al_credito = [{ cuota: 1, fecha_de_pago: pago.vencimiento, importe: pago.pendiente }];
    }

    // Primero se guarda como «por enviar»: si se corta la conexión, queda en SUNAT → Enviar comprobantes.
    record = {
      id: serie + '-' + numero,
      fecha: new Date(),
      tipo: tipo,
      serie: serie,
      numero: numero,
      cliente_doc_tipo: docTipo,
      cliente_doc: docNumero,
      cliente_nombre: nombre,
      cliente_direccion: direccion,
      total_gravada: totals.gravada,
      total_igv: totals.igv,
      total: totals.total,
      estado_sunat: 'por_enviar',
      descripcion_sunat: '',
      enlace: '',
      enlace_pdf: '',
      enlace_xml: '',
      pedido: pedido,
      items: JSON.stringify(items.map(function (item) {
        return { productId: item.productId || '', unidad: item.unidad_de_medida, codigo: item.codigo, descripcion: item.descripcion, cantidad: item.cantidad, precio: item.precio_unitario || 0 };
      })),
      datos: JSON.stringify(guia || pago || {}),
      payload: JSON.stringify(payload),
      afecta: '',
    };
    if (tipo === 'boleta' || tipo === 'factura') adjustProductStock_(items, -1);
    sheet.appendRow(INVOICE_HEADERS.map(function (header) { return cell_(record[header] === undefined ? '' : record[header]); }));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return sendInvoice_(record, payload, true);
}

// Envía a Nubefact un comprobante guardado. Si Nubefact rechaza los datos de un comprobante nuevo,
// se borra para liberar su número; si falla la conexión, queda «por enviar».
function sendInvoice_(record, payload, isNew) {
  try {
    const result = nubefactRequest_(payload);
    applyNubefactResult_(record, result);
    const saved = updateInvoiceRow_(record.id, record) || record;
    afterInvoiceStatus_(saved);
    return publicInvoice_(saved);
  } catch (error) {
    if (error.codigo === 23 || /ya existe/i.test(error.message)) {
      // Ya había llegado a Nubefact en un intento anterior: solo se consulta su estado.
      return consultarEstadoComprobante_({ id: record.id });
    }
    if (!error.retryable) {
      if (isNew) discardNewInvoice_(record.id);
      throw error;
    }
    record.descripcion_sunat = cleanText_(error.message, 500);
    return publicInvoice_(updateInvoiceRow_(record.id, record) || record);
  }
}

// Botón «Enviar» / «Consultar» de SUNAT → Enviar comprobantes.
function enviarComprobante_(parameters) {
  const id = String(parameters.id || '');
  const record = readInvoiceRecords_(invoiceSheet_()).find(function (item) { return String(item.id) === id; });
  if (!record) throw new Error('No se encontró el comprobante ' + id + '.');
  if (String(record.estado_sunat) === 'por_enviar') {
    let payload;
    try { payload = JSON.parse(record.payload || ''); } catch (error) { payload = null; }
    if (!payload) throw new Error('El comprobante ' + id + ' no tiene datos guardados para reenviar.');
    return sendInvoice_(record, payload, false);
  }
  return consultarEstadoComprobante_({ id: id });
}

function publicInvoice_(record) {
  let items = [];
  try { items = JSON.parse(record.items || '[]'); } catch (error) { items = []; }
  return {
    id: String(record.id),
    fecha: record.fecha instanceof Date ? record.fecha.toISOString() : String(record.fecha || ''),
    tipo: String(record.tipo),
    serie: String(record.serie),
    numero: Number(record.numero),
    cliente: {
      tipo: String(record.cliente_doc_tipo || ''),
      numero: String(record.cliente_doc || ''),
      nombre: String(record.cliente_nombre || ''),
      direccion: String(record.cliente_direccion || ''),
    },
    total: Number(record.total || 0),
    estado: String(record.estado_sunat || 'pendiente'),
    descripcion: String(record.descripcion_sunat || ''),
    enlace: String(record.enlace || ''),
    pdf: String(record.enlace_pdf || ''),
    xml: String(record.enlace_xml || ''),
    pedido: String(record.pedido || ''),
    afecta: String(record.afecta || ''),
    ref: String((parseJson_(record.datos, {}) || {}).ref || ''),
    hash: String(record.hash || ''),
    qr: String(record.qr || ''),
    impresion: printData_(record),
    motivo: String((parseJson_(record.datos, {}) || {}).sustento || (parseJson_(record.datos, {}) || {}).motivo || ''),
    items: items,
  };
}

// Datos para imprimir el comprobante con el diseño de Grinser (se toman de lo enviado a Nubefact).
function printData_(record) {
  if (String(record.tipo) === 'baja') return null;
  const p = parseJson_(record.payload, {}) || {};
  const datos = parseJson_(record.datos, {}) || {};
  const data = {
    emision: String(p.fecha_de_emision || ''),
    vencimiento: String(p.fecha_de_vencimiento || ''),
    condicion: String(p.condiciones_de_pago || ''),
    medio: String(p.medio_de_pago || ''),
    email: String(p.cliente_email || ''),
    observaciones: String(p.observaciones || ''),
    gravada: Number(p.total_gravada || record.total_gravada || 0),
    igv: Number(p.total_igv || record.total_igv || 0),
    pendiente: Number(datos.pendiente || 0),
    cuotas: Array.isArray(p.venta_al_credito) ? p.venta_al_credito : [],
    items: (Array.isArray(p.items) ? p.items : []).map(function (item) {
      return { codigo: String(item.codigo || ''), descripcion: String(item.descripcion || ''), unidad: String(item.unidad_de_medida || 'NIU'),
        cantidad: Number(item.cantidad || 0), precio: Number(item.precio_unitario || 0), total: Number(item.total || 0) };
    }),
    modifica: null,
    guia: null,
  };
  if (p.documento_que_se_modifica_serie) {
    data.modifica = { tipo: Number(p.documento_que_se_modifica_tipo), serie: String(p.documento_que_se_modifica_serie),
      numero: Number(p.documento_que_se_modifica_numero), motivo: String(datos.motivo || ''), codigo: Number(datos.motivo_codigo || 0) };
  }
  if (String(record.tipo) === 'guia') {
    data.guia = {};
    ['motivo_de_traslado', 'peso_bruto_total', 'numero_de_bultos', 'tipo_de_transporte', 'fecha_de_inicio_de_traslado',
      'punto_de_partida_ubigeo', 'punto_de_partida_direccion', 'punto_de_llegada_ubigeo', 'punto_de_llegada_direccion',
      'transportista_documento_numero', 'transportista_denominacion', 'transportista_placa_numero',
      'conductor_documento_numero', 'conductor_nombre', 'conductor_apellidos', 'conductor_numero_licencia'].forEach(function (key) {
      if (p[key] !== undefined && p[key] !== '') data.guia[key] = p[key];
    });
  }
  return data;
}

function readInvoiceRecords_(sheet) {
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, INVOICE_HEADERS.length).getValues().map(function (row) {
    const record = {};
    INVOICE_HEADERS.forEach(function (header, index) { record[header] = row[index]; });
    return record;
  });
}

// ── Boleta simple (documento interno) ──
function simpleSalesSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No hay una hoja vinculada a este proyecto.');
  ensureSheet_(spreadsheet, SHEETS.simpleSales, SIMPLE_SALE_HEADERS, []);
  return spreadsheet.getSheetByName(SHEETS.simpleSales);
}

/** Texto que conserva los saltos de línea (para la descripción de los productos). */
function cleanMultiline_(value, max) {
  return String(value == null ? '' : value).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

function publicSimpleSale_(row) {
  const record = {};
  SIMPLE_SALE_HEADERS.forEach(function (header, index) { record[header] = row[index]; });
  const dateValue = record.fecha instanceof Date ? Utilities.formatDate(record.fecha, 'America/Lima', 'yyyy-MM-dd') : String(record.fecha || '');
  return {
    id: String(record.id), tipo: 'boleta_simple', serie: String(record.serie), numero: Number(record.numero) || 0, fecha: dateValue,
    cliente: { tipo: String(record.cliente_doc_tipo || 'VARIOS'), numero: String(record.cliente_doc || ''), nombre: String(record.cliente_nombre || ''), direccion: String(record.cliente_direccion || '') },
    guias: String(record.guias || ''), orden_compra: String(record.orden_compra || ''), pago: String(record.pago || ''),
    items: parseList_(record.items), total: Number(record.total) || 0,
    estado: String(record.estado || 'activo'), creado: String(record.creado || ''),
  };
}

function listarBoletasSimples_() {
  const sheet = simpleSalesSheet_();
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, SIMPLE_SALE_HEADERS.length).getValues()
    .filter(function (row) { return row[0]; }).map(publicSimpleSale_).reverse();
}

function emitirBoletaSimple_(data) {
  const serie = String(data.serie || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{2,4}$/.test(serie)) throw new Error('La serie debe tener de 2 a 4 letras o números (por ejemplo BS).');
  const fecha = String(data.fecha || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Elige la fecha de la boleta.');
  const client = data.cliente || {};
  const docType = ['DNI', 'CE', 'RUC', 'VARIOS'].indexOf(String(client.tipo)) >= 0 ? String(client.tipo) : 'VARIOS';
  const docNumber = docType === 'VARIOS' ? '' : cleanText_(client.numero, 15);
  if (docType === 'DNI' && !/^\d{8}$/.test(docNumber)) throw new Error('El DNI debe tener 8 dígitos.');
  if (docType === 'RUC' && !/^\d{11}$/.test(docNumber)) throw new Error('El RUC debe tener 11 dígitos.');
  const name = cleanText_(client.nombre, 200) || 'CLIENTES VARIOS';
  const rawItems = Array.isArray(data.items) ? data.items : [];
  if (!rawItems.length || rawItems.length > 40) throw new Error('Agrega de 1 a 40 productos.');
  const items = rawItems.map(function (item, index) {
    const description = cleanMultiline_(item.descripcion, 1500);
    const quantity = Number(item.cantidad);
    const price = Number(item.precio);
    if (!description) throw new Error('Escribe la descripción del producto ' + (index + 1) + '.');
    if (!(quantity > 0) || quantity > 100000) throw new Error('La cantidad del producto ' + (index + 1) + ' no es válida.');
    if (!(price >= 0) || price > 100000000) throw new Error('El precio del producto ' + (index + 1) + ' no es válido.');
    return { productId: cleanText_(item.productId, 80), descripcion: description, unidad: cleanText_(item.unidad, 6) || 'NIU', cantidad: quantity, precio: round2_(price), total: round2_(quantity * price) };
  });
  const total = round2_(items.reduce(function (sum, item) { return sum + item.total; }, 0));
  const sheet = simpleSalesSheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    adjustProductStock_(items, -1);
    // Numeración correlativa por serie: el siguiente número después del mayor ya usado.
    let last = 0;
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 2, sheet.getLastRow() - 1, 2).getValues().forEach(function (row) {
        if (String(row[0]) === serie) last = Math.max(last, Number(row[1]) || 0);
      });
    }
    const number = last + 1;
    const id = serie + '-' + number;
    const row = [
      id, serie, number, fecha, docType, docNumber, name, cleanText_(client.direccion, 250),
      cleanText_(data.guias, 80), cleanText_(data.orden_compra, 80), cleanText_(data.pago, 100),
      JSON.stringify(items), total, 'activo', new Date().toISOString(),
    ];
    sheet.appendRow(row.map(cell_));
    sheet.getRange(sheet.getLastRow(), 6).setNumberFormat('@').setValue(docNumber);
    SpreadsheetApp.flush();
    return publicSimpleSale_(row);
  } finally {
    lock.releaseLock();
  }
}

function anularBoletaSimple_(id) {
  const sheet = simpleSalesSheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (sheet.getLastRow() < 2) throw new Error('No se encontró la boleta simple.');
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, SIMPLE_SALE_HEADERS.length).getValues();
    const index = rows.findIndex(function (row) { return String(row[0]) === String(id); });
    if (index < 0) throw new Error('No se encontró la boleta simple ' + id + '.');
    const stateColumn = SIMPLE_SALE_HEADERS.indexOf('estado');
    if (String(rows[index][stateColumn]) === 'anulado') throw new Error('Esta boleta simple ya está anulada.');
    const items = parseList_(rows[index][SIMPLE_SALE_HEADERS.indexOf('items')]);
    adjustProductStock_(items, 1);
    sheet.getRange(index + 2, SIMPLE_SALE_HEADERS.indexOf('estado') + 1).setValue('anulado');
    SpreadsheetApp.flush();
    rows[index][SIMPLE_SALE_HEADERS.indexOf('estado')] = 'anulado';
    return publicSimpleSale_(rows[index]);
  } finally {
    lock.releaseLock();
  }
}

function listarComprobantes_() {
  return readInvoiceRecords_(invoiceSheet_())
    .filter(function (record) { return record.serie; })
    .map(publicInvoice_)
    .reverse();
}

// Vuelve a preguntar a Nubefact el estado en SUNAT (útil para guías, que SUNAT responde con demora).
function consultarEstadoComprobante_(parameters) {
  const id = String(parameters.id || '');
  const sheet = invoiceSheet_();
  const records = readInvoiceRecords_(sheet);
  const index = records.findIndex(function (record) { return String(record.id) === id; });
  if (index < 0) throw new Error('No se encontró el comprobante ' + id + '.');
  const record = records[index];
  const tipo = String(record.tipo);
  const operacion = tipo === 'guia' ? 'consultar_guia' : tipo === 'baja' ? 'consultar_anulacion' : 'consultar_comprobante';
  const result = nubefactRequest_({
    operacion: operacion,
    tipo_de_comprobante: tipo === 'guia' ? 7 : NOTE_TYPE_CODES[tipo === 'baja' ? String(record.afecta) : tipo],
    serie: String(record.serie),
    numero: Number(record.numero),
  });
  record.estado_sunat = sunatStatus_(result);
  record.descripcion_sunat = cleanText_(result.sunat_description || result.sunat_note || record.descripcion_sunat, 500);
  record.enlace_pdf = String(result.enlace_del_pdf || record.enlace_pdf || '');
  record.enlace_xml = String(result.enlace_del_xml || record.enlace_xml || '');
  record.enlace = String(result.enlace || record.enlace || '');
  record.hash = String(result.codigo_hash || record.hash || '');
  record.qr = String(result.cadena_para_codigo_qr || record.qr || '');
  sheet.getRange(index + 2, 1, 1, INVOICE_HEADERS.length).setValues([INVOICE_HEADERS.map(function (header) { return cell_(record[header] === undefined ? '' : record[header]); })]);
  SpreadsheetApp.flush();
  afterInvoiceStatus_(record);
  return publicInvoice_(record);
}

// ═════════════ Notas de crédito, notas de débito y bajas ═════════════
const NOTE_TYPE_CODES = { factura: 1, boleta: 2, nota_credito: 3, nota_debito: 4 };
// Motivos admitidos. En 1, 2 y 6 la nota siempre es por el total del comprobante.
const CREDIT_NOTE_REASONS = { 1: 'ANULACIÓN DE LA OPERACIÓN', 2: 'ANULACIÓN POR ERROR EN EL RUC', 6: 'DEVOLUCIÓN TOTAL', 7: 'DEVOLUCIÓN POR ÍTEM', 9: 'DISMINUCIÓN EN EL VALOR', 10: 'OTROS CONCEPTOS' };
const DEBIT_NOTE_REASONS = { 1: 'INTERESES POR MORA', 2: 'AUMENTO EN EL VALOR', 3: 'PENALIDADES / OTROS CONCEPTOS' };
const FULL_CREDIT_REASONS = [1, 2, 6];
const BAJA_MAX_DAYS = 7;

function parseJson_(value, fallback) {
  try { return JSON.parse(value || ''); } catch (error) { return fallback; }
}

function invoiceById_(id) {
  return readInvoiceRecords_(invoiceSheet_()).find(function (record) { return String(record.id) === String(id); }) || null;
}

function emitirNota_(data) {
  const tipo = String(data.tipo || '');
  if (tipo !== 'nota_credito' && tipo !== 'nota_debito') throw new Error('Tipo de nota no válido.');
  const found = invoiceById_(data.ref);
  if (!found) throw new Error('No se encontró el comprobante ' + data.ref + '.');
  const refTipo = String(found.tipo);
  if (refTipo !== 'factura' && refTipo !== 'boleta') throw new Error('Solo se emiten notas sobre facturas o boletas.');
  // Nubefact solo emite notas sobre comprobantes que SUNAT ya aceptó.
  const ref = refreshedRef_(found);
  assertRefStatus_(ref, ['aceptada', 'observada'], 'emitir una nota sobre él');
  const letter = refTipo === 'factura' ? 'F' : 'B';
  const serie = String(data.serie || '').toUpperCase().trim();
  if (!new RegExp('^' + letter + '[A-Z0-9]{3}$').test(serie)) {
    throw new Error('La serie de una nota sobre ' + (refTipo === 'factura' ? 'factura' : 'boleta') + ' debe empezar con ' + letter + ' y tener 4 caracteres.');
  }
  const reasons = tipo === 'nota_credito' ? CREDIT_NOTE_REASONS : DEBIT_NOTE_REASONS;
  const motivoCodigo = Number(data.motivo_codigo);
  if (!reasons[motivoCodigo]) throw new Error('Elige el motivo de la nota.');
  const sustento = cleanText_(data.motivo, 250);
  if (sustento.length < 5) throw new Error('Describe el motivo de la nota (mínimo 5 caracteres).');

  const fullCredit = tipo === 'nota_credito' && FULL_CREDIT_REASONS.indexOf(motivoCodigo) >= 0;
  const sourceItems = fullCredit ? parseJson_(ref.items, []) : data.items;
  const items = readInvoiceItems_(sourceItems, false);
  const totals = { gravada: 0, igv: 0, total: 0 };
  items.forEach(function (item) {
    totals.gravada = round2_(totals.gravada + item.subtotal);
    totals.igv = round2_(totals.igv + item.igv);
    totals.total = round2_(totals.total + item.total);
  });
  if (tipo === 'nota_credito') {
    const credited = readInvoiceRecords_(invoiceSheet_())
      .filter(function (record) {
        return record.tipo === 'nota_credito' && parseJson_(record.datos, {}).ref === ref.id && record.estado_sunat !== 'anulada';
      })
      .reduce(function (sum, record) { return sum + (Number(record.total) || 0); }, 0);
    if (round2_(credited + totals.total) > round2_(Number(ref.total) || 0)) {
      throw new Error('Las notas de crédito superarían el total de ' + ref.id + ' (S/ ' + Number(ref.total).toFixed(2) + '; ya acreditado S/ ' + credited.toFixed(2) + ').');
    }
  }

  const docTipo = String(ref.cliente_doc_tipo || 'VARIOS');
  const docCode = { RUC: '6', DNI: '1', CE: '4', VARIOS: '-' }[docTipo] || '-';
  const fecha = limaDate_(data.fecha);
  let record;
  let payload;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = invoiceSheet_();
    const numero = nextInvoiceNumber_(sheet, serie, tipo);
    payload = {
      operacion: 'generar_comprobante',
      tipo_de_comprobante: NOTE_TYPE_CODES[tipo],
      serie: serie,
      numero: numero,
      sunat_transaction: 1,
      cliente_tipo_de_documento: docCode,
      cliente_numero_de_documento: String(ref.cliente_doc || '-'),
      cliente_denominacion: String(ref.cliente_nombre || 'CLIENTES VARIOS'),
      cliente_direccion: String(ref.cliente_direccion || ''),
      cliente_email: '',
      fecha_de_emision: fecha,
      moneda: 1,
      porcentaje_de_igv: 18.0,
      total_gravada: totals.gravada,
      total_igv: totals.igv,
      total: totals.total,
      observaciones: sustento,
      documento_que_se_modifica_tipo: NOTE_TYPE_CODES[refTipo],
      documento_que_se_modifica_serie: String(ref.serie),
      documento_que_se_modifica_numero: Number(ref.numero),
      enviar_automaticamente_a_la_sunat: true,
      enviar_automaticamente_al_cliente: false,
      formato_de_pdf: nubefactPdfFormat_(),
      items: items,
    };
    payload[tipo === 'nota_credito' ? 'tipo_de_nota_de_credito' : 'tipo_de_nota_de_debito'] = motivoCodigo;
    record = {
      id: (tipo === 'nota_credito' ? 'NC-' : 'ND-') + serie + '-' + numero, // prefijo: la serie puede ser la misma de la boleta o factura
      fecha: new Date(),
      tipo: tipo,
      serie: serie,
      numero: numero,
      cliente_doc_tipo: docTipo,
      cliente_doc: String(ref.cliente_doc || ''),
      cliente_nombre: String(ref.cliente_nombre || ''),
      cliente_direccion: String(ref.cliente_direccion || ''),
      total_gravada: totals.gravada,
      total_igv: totals.igv,
      total: totals.total,
      estado_sunat: 'por_enviar',
      descripcion_sunat: '',
      enlace: '', enlace_pdf: '', enlace_xml: '',
      pedido: String(ref.pedido || ''),
      items: JSON.stringify(items.map(function (item) {
        return { productId: item.productId || '', unidad: item.unidad_de_medida, codigo: item.codigo, descripcion: item.descripcion, cantidad: item.cantidad, precio: item.precio_unitario || 0 };
      })),
      datos: JSON.stringify({ ref: String(ref.id), motivo_codigo: motivoCodigo, motivo: reasons[motivoCodigo], sustento: sustento }),
      payload: JSON.stringify(payload),
      afecta: refTipo,
    };
    sheet.appendRow(INVOICE_HEADERS.map(function (header) { return cell_(record[header] === undefined ? '' : record[header]); }));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return sendInvoice_(record, payload, true);
}

// Comunicación de baja (anulación) de una factura, boleta o nota ya enviada.
function emitirBaja_(data) {
  const found = invoiceById_(data.ref);
  if (!found) throw new Error('No se encontró el comprobante ' + data.ref + '.');
  const refTipo = String(found.tipo);
  if (!NOTE_TYPE_CODES[refTipo]) throw new Error('Este tipo de documento no se anula desde aquí.');
  const ref = refreshedRef_(found);
  assertRefStatus_(ref, ['aceptada', 'pendiente', 'observada'], 'anularlo');
  const motivo = cleanText_(data.motivo, 100);
  if (motivo.length < 5) throw new Error('Escribe el motivo de la baja (mínimo 5 caracteres).');
  const emitted = ref.fecha instanceof Date ? ref.fecha : new Date(ref.fecha);
  if (!isNaN(emitted.getTime()) && (Date.now() - emitted.getTime()) > BAJA_MAX_DAYS * 86400000) {
    throw new Error('SUNAT solo acepta bajas hasta ' + BAJA_MAX_DAYS + ' días después de la emisión. Emite una nota de crédito por «Anulación de la operación».');
  }
  const id = 'BAJA-' + ref.id;
  const existing = invoiceById_(id);
  if (existing) throw new Error('Ya se registró la baja de ' + ref.id + '. Revísala en SUNAT → Enviar comprobantes.');

  const payload = {
    operacion: 'generar_anulacion',
    tipo_de_comprobante: NOTE_TYPE_CODES[refTipo],
    serie: String(ref.serie),
    numero: Number(ref.numero),
    motivo: motivo,
    codigo_unico: '',
  };
  const record = {
    id: id,
    fecha: new Date(),
    tipo: 'baja',
    serie: String(ref.serie),
    numero: Number(ref.numero),
    cliente_doc_tipo: String(ref.cliente_doc_tipo || ''),
    cliente_doc: String(ref.cliente_doc || ''),
    cliente_nombre: String(ref.cliente_nombre || ''),
    cliente_direccion: String(ref.cliente_direccion || ''),
    total_gravada: Number(ref.total_gravada) || 0,
    total_igv: Number(ref.total_igv) || 0,
    total: Number(ref.total) || 0,
    estado_sunat: 'por_enviar',
    descripcion_sunat: '',
    enlace: '', enlace_pdf: '', enlace_xml: '',
    pedido: String(ref.pedido || ''),
    items: String(ref.items || '[]'),
    datos: JSON.stringify({ ref: String(ref.id), motivo: motivo }),
    payload: JSON.stringify(payload),
    afecta: refTipo,
  };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    invoiceSheet_().appendRow(INVOICE_HEADERS.map(function (header) { return cell_(record[header] === undefined ? '' : record[header]); }));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return sendInvoice_(record, payload, true);
}

// Devuelve stock únicamente cuando SUNAT confirma la anulación o la nota de devolución.
function afterInvoiceStatus_(record) {
  if (String(record.estado_sunat) !== 'aceptada') return;
  const isBaja = String(record.tipo) === 'baja';
  const noteData = parseJson_(record.datos, {}) || {};
  const creditReason = Number(noteData.motivo_codigo);
  const isReturnCredit = String(record.tipo) === 'nota_credito' && [1, 2, 6, 7].indexOf(creditReason) >= 0;
  if (!isBaja && !isReturnCredit) return;
  const ref = String(noteData.ref || '');
  if (!ref) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = invoiceSheet_();
    const records = readInvoiceRecords_(sheet);
    const index = records.findIndex(function (item) { return String(item.id) === ref; });
    if (index < 0) return;
    const original = records[index];
    if (original.tipo !== 'boleta' && original.tipo !== 'factura') return;
    const originalData = parseJson_(original.datos, {}) || {};
    if (isBaja && String(original.estado_sunat) === 'anulada' && !originalData.stock_reintegrado) return;
    const sold = productStockChanges_(parseList_(original.items));
    const alreadyReturned = originalData.stock_reintegrado || {};
    const fullReturn = isBaja || [1, 2, 6].indexOf(creditReason) >= 0;
    const requested = fullReturn ? sold : productStockChanges_(parseList_(record.items));
    const changes = {};
    const returned = Object.assign({}, alreadyReturned);
    Object.keys(sold).forEach(function (productId) {
      const previous = Number(alreadyReturned[productId]) || 0;
      const desired = fullReturn
        ? sold[productId]
        : Math.min(sold[productId], previous + (Number(requested[productId]) || 0));
      const quantity = Math.max(0, desired - previous);
      if (quantity > 0) changes[productId] = quantity;
      returned[productId] = Math.max(previous, desired);
    });
    applyProductStockChanges_(changes, 1);
    originalData.stock_reintegrado = returned;
    original.datos = JSON.stringify(originalData);
    if (isBaja) original.estado_sunat = 'anulada';
    sheet.getRange(index + 2, 1, 1, INVOICE_HEADERS.length)
      .setValues([INVOICE_HEADERS.map(function (header) { return cell_(original[header] === undefined ? '' : original[header]); })]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}
function registrationResult_(nonce, ok, message, data) {
  // «<» escapado: ningún dato (nombre, notas…) puede cerrar el <script>.
  const payload = JSON.stringify({ source: 'grinser-sheets', nonce: nonce, ok: ok, message: message, data: data || null })
    .replace(/</g, '\\u003c');
  // La respuesta solo se entrega si la ventana principal es la tienda (nunca «*»): si otra web enmarca
  // la tienda, el navegador descarta el mensaje.
  const html = '<!doctype html><meta charset="utf-8"><script>window.top.postMessage('
    + payload + ',' + JSON.stringify(responseOrigin_) + ');</script>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
