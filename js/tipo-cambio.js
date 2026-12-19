'use strict';
// Grinser · panel de empresa: tipo de cambio oficial del dólar (SUNAT) en el menú lateral.
// Lo entrega google-apps-script/TipoCambio.gs. Se actualiza solo al cambiar el día, aunque el panel quede abierto.
(function () {
  const GR = window.GR;
  const box = document.querySelector('#tipo-cambio');
  const RETRY_MS = 30 * 60 * 1000;
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  const price = (value) => `S/ ${Number(value).toFixed(3)}`;
  const valid = (rate) => Number(rate?.compra) > 0 && Number(rate?.venta) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(rate?.fecha);

  let rate = GR.read('tipoCambio', null);
  if (!valid(rate)) rate = null;
  let loading = false;
  let lastTry = 0;
  let problem = '';

  function render() {
    const date = rate && rate.fecha.split('-').reverse().join('/');
    box.innerHTML = `
      <div class="tc-head"><b>Dólar SUNAT</b>${rate ? `<span>${rate.fecha === today() ? 'Hoy' : 'Del'} ${date}</span>` : ''}</div>
      ${rate ? `<dl><div><dt>Compra</dt><dd>${price(rate.compra)}</dd></div><div><dt>Venta</dt><dd>${price(rate.venta)}</dd></div></dl>` : ''}
      ${problem ? `<p>${GR.esc(problem)}</p><button type="button" data-tc-retry>Reintentar</button>` : rate ? '' : '<p>Cargando…</p>'}`;
  }

  async function refresh(force = false) {
    if (loading || (!force && (rate?.fecha === today() || Date.now() - lastTry < RETRY_MS))) return;
    loading = true;
    lastTry = Date.now();
    try {
      const { data } = await GR.consultarTipoCambio();
      if (!valid(data)) throw new Error('No se recibió el tipo de cambio.');
      rate = data;
      problem = '';
      GR.write('tipoCambio', rate);
    } catch (error) {
      problem = /solicitud no reconocida/i.test(error.message) ? 'Falta instalar TipoCambio.gs en el Apps Script.' : `No se pudo actualizar: ${error.message}`;
    } finally {
      loading = false;
      render();
    }
  }

  box.addEventListener('click', (event) => {
    if (!event.target.closest('[data-tc-retry]')) return;
    problem = '';
    render();
    refresh(true);
  });
  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    if (!GR.sheetsConfigured || GR.currentUser()?.rol !== 'admin') return;
    box.hidden = false;
    render();
    refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); refresh(); } });
  });
})();
