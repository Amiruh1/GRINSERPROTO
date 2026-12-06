// Grinser · configuración de Culqi (pasarela de pago).
// 1. Entra a tu CulqiPanel → «Desarrollo» → «API Keys» y copia tu LLAVE PÚBLICA (pk_test_… o pk_live_…).
// 2. Pégala en «publicKey». La llave pública puede estar en la página; la LLAVE SECRETA (sk_…) NUNCA va aquí.
// 3. Mientras «publicKey» esté vacía, el checkout funciona en modo demostración: registra el pedido
//    como «pago de prueba» sin cobrar nada.
window.GRINSER_CULQI = {
  publicKey: 'pk_test_YhL3FgK5y6PetEHW',
  // Culqi se usa solo para TARJETA de débito / crédito. Yape/Plin van como «Billetera digital» (pago directo).
  // Para volver a mostrar Yape dentro de Culqi pon yape: true (necesita la orden que crea el Apps Script).
  paymentMethods: { tarjeta: true, yape: false, billetera: false, bancaMovil: false, agente: false, cuotealo: false },
  // Yape acepta como máximo S/ 2 000 por pago (límite de Culqi).
  yapeMax: 2000,
  // Recargo por pagar con tarjeta (0.05 = 5 %). Si lo cambias, cambia también CARD_FEE_RATE en Code.gs.
  recargo: 0.05,
};
