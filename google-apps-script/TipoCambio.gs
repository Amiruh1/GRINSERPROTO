// Grinser · tipo de cambio oficial del dólar (SUNAT) para el panel de empresa y el pago en dólares de la tienda.
// Usa Decolecta con el mismo CONSULTA_TOKEN de la consulta de RUC / DNI.
//
// INSTALACIÓN (se agrega al lado de Code.gs, no lo reemplaza):
// 1. En el editor de Apps Script: «+» → Secuencia de comandos → nombre TipoCambio → pega este archivo.
// 2. En Code.gs, dentro de doPost, justo ANTES de  throw new Error('Solicitud no reconocida.');  agrega:
//        if (parameters.action === 'consultar-tipo-cambio') return tipoCambio_(parameters, nonce);
// 3. Elige  probarTipoCambio  arriba, pulsa Ejecutar y revisa que el registro muestre compra y venta.
// 4. Implementar → Administrar implementaciones → editar → Nueva versión. La URL /exec no cambia.

const TIPO_CAMBIO_URL = 'https://api.decolecta.com/v1/tipo-cambio/sunat';
const TIPO_CAMBIO_ULTIMO = 'TIPO_CAMBIO_ULTIMO'; // propiedad del script con el último valor recibido

function probarTipoCambio() {
  console.log(JSON.stringify(pedirTipoCambio_(hoyLima_())));
}

function hoyLima_() {
  return Utilities.formatDate(new Date(), 'America/Lima', 'yyyy-MM-dd');
}

function tipoCambio_(parameters, nonce) {
  // Sin sesión: es un dato público y sale de la caché, así que las visitas no gastan consultas.
  return registrationResult_(nonce, true, 'Tipo de cambio.', tipoCambioActual_());
}

/** Se consulta pocas veces al día: el resultado queda en caché para todos. */
function tipoCambioActual_() {
  const today = hoyLima_();
  const cache = CacheService.getScriptCache();
  const key = 'tipo-cambio:' + today;
  const cached = cache.get(key);
  if (cached === 'error') throw new Error('El tipo de cambio no está disponible por ahora.');
  if (cached) return JSON.parse(cached);
  const properties = PropertiesService.getScriptProperties();
  try {
    const rate = pedirTipoCambio_(today);
    properties.setProperty(TIPO_CAMBIO_ULTIMO, JSON.stringify(rate));
    // Si SUNAT aún no publicó el de hoy, se vuelve a preguntar en 2 horas (cuida el límite mensual de consultas).
    cache.put(key, JSON.stringify(rate), rate.fecha === today ? 21600 : 7200);
    return rate;
  } catch (error) {
    console.error(error);
    const last = properties.getProperty(TIPO_CAMBIO_ULTIMO);
    if (!last) {
      cache.put(key, 'error', 600); // no insistir en cada visita
      throw error;
    }
    cache.put(key, last, 1800); // el panel muestra su fecha, así se nota que no es de hoy
    return JSON.parse(last);
  }
}

function pedirTipoCambio_(today) {
  const token = scriptProperty_(CONSULTA_TOKEN_PROPERTY);
  if (!token) throw new Error('Configura CONSULTA_TOKEN en las propiedades del script.');
  const request = (url) => {
    const response = UrlFetchApp.fetch(url, {
      method: 'get', headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }, muteHttpExceptions: true,
    });
    const code = response.getResponseCode();
    if (code === 401 || code === 403) throw new Error('El token de consulta no es válido, venció o llegó a su límite.');
    if (code !== 200) return null;
    let body;
    try { body = JSON.parse(response.getContentText()); } catch (error) { return null; }
    const rate = { compra: Number(body.buy_price), venta: Number(body.sell_price), fecha: String(body.date || '').slice(0, 10) };
    return body.base_currency === 'USD' && rate.compra > 0 && rate.venta > 0 && /^\d{4}-\d{2}-\d{2}$/.test(rate.fecha) ? rate : null;
  };
  const rate = request(TIPO_CAMBIO_URL + '?date=' + today) || request(TIPO_CAMBIO_URL);
  if (!rate) throw new Error('El servicio no entregó el tipo de cambio.');
  return rate;
}
