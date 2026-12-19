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
      <div class="tc-head"><b>T.C. Dólar</b>${rate ? `<span>${rate.fecha === today() ? 'Hoy' : 'Del'} ${date}</span>` : ''}</div>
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
      document.dispatchEvent(new CustomEvent('grinser:tipo-cambio'));
    } catch (error) {
      problem = /solicitud no reconocida/i.test(error.message) ? 'Falta instalar TipoCambio.gs en el Apps Script.' : `No se pudo actualizar: ${error.message}`;
    } finally {
      loading = false;
      render();
    }
  }

  // ── Moneda y tipo de cambio en los formularios del panel ──
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const usdMoney = (amount) => GR.money(amount).replace('S/', 'US$');

  /**
   * Une el selector de moneda (PEN/USD) con el campo «Tipo de cambio», que empieza con el de venta de SUNAT y se
   * puede corregir. onChange(motivo) recibe 'moneda' o 'cambio'. No deja pasar a dólares sin tipo de cambio.
   */
  GR.campoMoneda = ({ select, input, onChange }) => {
    const hint = input.parentElement.querySelector('.bill-hint');
    let value = 0;
    let manual = false;
    let previous = select.value;
    const usd = () => select.value === 'USD';
    function renderHint() {
      hint.textContent = !value ? 'Escribe el tipo de cambio' : manual ? 'Modificado a mano' : `SUNAT venta, ${rate.fecha.split('-').reverse().join('/')}`;
      const note = select.parentElement.querySelector('.bill-hint');
      if (note) note.hidden = !usd();
    }
    function loadRate() {
      value = rate ? Number(rate.venta) : 0;
      manual = false;
      input.value = value ? value.toFixed(3) : '';
      renderHint();
    }
    select.addEventListener('change', () => {
      if (!value) {
        select.value = previous;
        GR.toast('Escribe el tipo de cambio para convertir los precios.', 'error');
        input.focus();
        return;
      }
      previous = select.value;
      renderHint();
      onChange('moneda');
    });
    input.addEventListener('input', () => {
      if (!(Number(input.value) > 0)) return;
      value = Number(input.value);
      manual = true;
      renderHint();
      onChange('cambio');
    });
    // Un campo vacío o en 0 vuelve al último valor usado.
    input.addEventListener('change', () => { if (!(Number(input.value) > 0)) input.value = value || ''; });
    // El tipo de cambio de hoy puede llegar después de abrir el formulario; no toca un documento ya en dólares.
    document.addEventListener('grinser:tipo-cambio', () => { if (!manual && !usd()) loadRate(); });
    loadRate();
    return {
      usd,
      valor: () => value,
      aDolares: (soles) => round2(soles / value),
      aSoles: (dolares) => round2(dolares * value),
      poner: (moneda) => { select.value = moneda; previous = moneda; renderHint(); },
      reset: () => { select.value = 'PEN'; previous = 'PEN'; loadRate(); },
    };
  };

  /**
   * Boleta simple, boleta y factura: los precios se pueden ver y escribir en dólares, pero line.precio queda siempre
   * en soles, que es como se emite el documento. line.usd guarda el precio en dólares escrito a mano.
   */
  GR.preciosEnDolares = ({ form, getLines, render }) => {
    const sum = (parts) => round2(parts.reduce((total, part) => total + Number(part.precio || 0), 0));
    const field = GR.campoMoneda({
      select: form.elements.precios_en,
      input: form.elements.tipo_cambio,
      onChange: () => {
        const update = (line) => {
          if (line.kit) {
            const automatic = line.usd == null && Number(line.precio) === sum(line.kit.parts);
            line.kit.parts.forEach(update);
            if (automatic) line.precio = sum(line.kit.parts);
          }
          if (line.usd == null) return;
          if (field.usd()) line.precio = field.aSoles(line.usd);
          else delete line.usd;
        };
        getLines().forEach(update);
        render();
      },
    });
    const shown = (line) => (line.precio === '' || !field.usd() ? line.precio : line.usd ?? field.aDolares(line.precio));
    const amount = (line) => round2(Number(line.cantidad || 0) * Number(shown(line) || 0));
    const money = (soles) => (field.usd() ? usdMoney(field.aDolares(soles)) : GR.money(soles));
    const total = () => usdMoney(round2(getLines().reduce((all, line) => all + amount(line), 0)));
    return {
      reset: field.reset,
      money,
      mostrar: shown,
      importe: (line) => (field.usd() ? usdMoney(amount(line)) : GR.money(amount(line))),
      escribir(line, text) {
        if (!field.usd() || text === '') { line.precio = text; delete line.usd; return; }
        line.usd = Number(text);
        line.precio = field.aSoles(line.usd);
      },
      /** Fila extra de los totales y texto para la confirmación; vacíos en soles. */
      fila: () => (field.usd() ? `<div><dt>En dólares (T.C. ${field.valor().toFixed(3)})</dt><dd>${total()}</dd></div>` : ''),
      /** Equivalente que ve el cliente en el documento, p. ej. «US$ 1,093.84 (T.C. 3.474)»; '' en soles. */
      nota: () => (field.usd() ? `${total()} (T.C. ${field.valor().toFixed(3)})` : ''),
      texto: () => (field.usd() ? `, equivalente a ${total()} con T.C. ${field.valor().toFixed(3)}` : ''),
    };
  };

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
