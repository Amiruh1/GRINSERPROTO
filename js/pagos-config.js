// Grinser · métodos de pago directos (sin pasarela): billetera digital y transferencias bancarias.
// ⚠️ Los números de cuenta y CCI de las transferencias y el QR todavía son DE EJEMPLO:
//    reemplázalos por los reales antes de publicar la tienda.
// Para quitar un método, bórralo de esta lista. Culqi (tarjeta) se agrega siempre al final desde checkout-page.js.
// El cliente envía su voucher por WhatsApp (botón con el número de pedido en la página de confirmación).
(function () {
const TITULAR_CUENTAS = 'Nicohols Saldana Canchari';
const LOGOS = { BCP: 'img/pagos/bcp.png', BBVA: 'img/pagos/bbva.png', Interbank: 'img/pagos/interbank.png' };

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
      apps: [{ nombre: 'Yape', logo: 'img/pagos/yape.png' }, { nombre: 'Plin', logo: 'img/pagos/plin.png' }],
    },
    {
      id: 'transferencia-soles',
      tipo: 'banco',
      moneda: 'S/',
      titulo: 'Transferencia bancaria en soles',
      detalle: 'BCP · BBVA · Interbank · sin recargo',
      cabecera: 'Pago mediante transferencia bancaria',
      nombre: 'Cuentas corrientes en soles',
      titular: TITULAR_CUENTAS,
      cuentas: [
        { banco: 'BCP', logo: LOGOS.BCP, cuenta: '191-1234567-0-89', cci: '002-191-001234567089-54' },
        { banco: 'BBVA', logo: LOGOS.BBVA, cuenta: '0011-0123-0100045678', cci: '011-123-000100045678-21' },
        { banco: 'Interbank', logo: LOGOS.Interbank, cuenta: '200-3001234567', cci: '003-200-003001234567-36' },
      ],
    },
    {
      id: 'transferencia-dolares',
      tipo: 'banco',
      moneda: 'USD',
      titulo: 'Transferencia bancaria en dólares',
      detalle: 'BCP · BBVA · Interbank · sin recargo',
      cabecera: 'Pago mediante transferencia bancaria',
      nombre: 'Cuentas corrientes en dólares',
      titular: TITULAR_CUENTAS,
      nota: 'Si pagas en dólares, escríbenos por WhatsApp antes de transferir para confirmarte el tipo de cambio del día.',
      cuentas: [
        { banco: 'BCP', logo: LOGOS.BCP, cuenta: '191-7654321-1-02', cci: '002-191-007654321102-58' },
        { banco: 'BBVA', logo: LOGOS.BBVA, cuenta: '0011-0123-0200087654', cci: '011-123-000200087654-27' },
        { banco: 'Interbank', logo: LOGOS.Interbank, cuenta: '200-3007654321', cci: '003-200-003007654321-41' },
      ],
    },
  ],
};
})();
