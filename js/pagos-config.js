// Grinser · métodos de pago directos (sin pasarela): billetera digital y transferencias bancarias.
// Cuentas de transferencia: datos reales (BBVA, Interbank y Banco de la Nación). QR de Yape real: img/pagos/yape-qr.svg.
// Para quitar un método, bórralo de esta lista. Culqi (tarjeta) se agrega siempre al final desde checkout-page.js.
// El cliente envía su voucher por WhatsApp (botón con el número de pedido en la página de confirmación).
(function () {
const TITULAR_CUENTAS = 'GRUPO INNOVA SERVICE S.A.C.'; // el mismo nombre sale en las cotizaciones
const LOGOS = { BCP: 'img/pagos/bcp.webp', BBVA: 'img/pagos/bbva.webp', Interbank: 'img/pagos/interbank.webp', Nacion: 'img/pagos/banco-nacion.webp' };

window.GRINSER_PAGOS = {
  metodos: [
    {
      id: 'billetera',
      tipo: 'billetera',
      titulo: 'Billetera digital',
      detalle: 'Yape · Plin · sin recargo',
      cabecera: 'Pago mediante billetera digital',
      nombre: 'Yape / Plin',
      numero: '986 385 044',
      titular: 'Nicohols Sal*',
      qr: 'img/pagos/yape-qr.svg', // QR real de Yape, redibujado en el azul de la página (mismo código de pago)
      montoMax: 800, // si el pedido supera este monto (S/), la billetera digital no se muestra
      apps: [{ nombre: 'Yape', logo: 'img/pagos/yape.webp' }, { nombre: 'Plin', logo: 'img/pagos/plin.webp' }],
    },
    {
      id: 'transferencia-soles',
      tipo: 'banco',
      moneda: 'S/',
      titulo: 'Transferencia bancaria en soles',
      detalle: 'BBVA · Interbank · Banco de la Nación · sin recargo',
      cabecera: 'Pago mediante transferencia bancaria',
      nombre: 'Cuentas corrientes en soles',
      titular: TITULAR_CUENTAS,
      cuentas: [
        { banco: 'BBVA', logo: LOGOS.BBVA, cuenta: '0011-0234-0200537672', cci: '011-234-000200537672-24' },
        { banco: 'Interbank', logo: LOGOS.Interbank, cuenta: '200-300-5057050', cci: '003-200-003005057050-33' },
        { banco: 'Banco de la Nación', logo: LOGOS.Nacion, cuenta: '00-028-096348', cci: '018-028-000028096348-19' },
      ],
    },
    {
      id: 'transferencia-dolares',
      tipo: 'banco',
      moneda: 'USD',
      titulo: 'Transferencia bancaria en dólares',
      detalle: 'Interbank · sin recargo',
      cabecera: 'Pago mediante transferencia bancaria',
      nombre: 'Cuenta corriente en dólares',
      titular: TITULAR_CUENTAS,
      nota: 'Si pagas en dólares, escríbenos por WhatsApp antes de transferir para confirmarte el tipo de cambio del día.',
      cuentas: [
        { banco: 'Interbank', logo: LOGOS.Interbank, cuenta: '200-3002034430', cci: '003-200-003002034430-32' },
      ],
    },
  ],
};
})();
