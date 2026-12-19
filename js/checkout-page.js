'use strict';
// Grinser · checkout (mismo diseño que el de Novatech): Datos → Pago → Confirmación.
// Métodos de pago: lista PAY_METHODS. Culqi (tarjeta de débito / crédito, con recargo) va siempre al final.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const root = $('#co-root');
  const CULQI = window.GRINSER_CULQI || {};
  const CULQI_SCRIPT = 'https://js.culqi.com/checkout-js';

  const STEPS = ['Datos', 'Pago', 'Confirmación'];
  // Recargo por pagar con tarjeta vía Culqi (comisión de la pasarela). El Apps Script aplica el mismo % al cobrar.
  const CARD_FEE = Number.isFinite(CULQI.recargo) ? CULQI.recargo : 0.05;
  const cardFee = (subtotal) => Math.round(subtotal * CARD_FEE * 100) / 100;
  const pct = `${Math.round(CARD_FEE * 1000) / 10} %`;
  const yapeEnabled = () => CULQI.paymentMethods?.yape === true;
  // Métodos de pago del paso 2, en orden. Los nuevos (billetera digital, transferencias…) van ANTES de Culqi.
  const PAGOS = window.GRINSER_PAGOS || { metodos: [] };
  const PAY_METHODS = [
    ...(PAGOS.metodos || []).map((m) => ({ ...m, title: m.titulo, sub: m.detalle })),
    { id: 'culqi', tipo: 'culqi', logo: 'img/pagos/culqi.webp', title: 'Tarjeta de débito o crédito', sub: `Pago seguro con Culqi · +${pct} de recargo` },
  ];
  const methodById = (id) => PAY_METHODS.find((m) => m.id === id) || PAY_METHODS[PAY_METHODS.length - 1];
  // Métodos disponibles para este monto (p. ej. la billetera digital se oculta si el pedido supera su montoMax).
  const methodsFor = (subtotal) => PAY_METHODS.filter((m) => !(m.montoMax > 0 && subtotal > m.montoMax));
  /** Si el método elegido ya no está disponible para este monto, queda sin método para que el cliente elija otro. */
  const syncMetodo = (subtotal) => { if (f.metodo && !methodsFor(subtotal).some((m) => m.id === f.metodo)) f.metodo = ''; };
  const feeFor = (subtotal) => (step === 2 && f.metodo === 'culqi' ? cardFee(subtotal) : 0);
  // Transferencia en dólares: el total se convierte con el tipo de cambio VENTA de SUNAT (el más conveniente para el cliente).
  // Si no se pudo obtener, o es de hace más de 4 días, el total sigue en soles y se coordina por WhatsApp.
  let rate = null;
  let rateAt = 0;
  async function loadRate() {
    if (!GR.sheetsConfigured || Date.now() - rateAt < 30 * 60 * 1000) return;
    rateAt = Date.now();
    try {
      const { data } = await GR.consultarTipoCambio();
      const age = Date.now() - Date.parse(`${data?.fecha}T00:00:00-05:00`);
      rate = Number(data?.venta) > 0 && age < 5 * 864e5 ? { valor: Number(data.venta), fecha: data.fecha.split('-').reverse().join('/') } : null;
    } catch {
      rate = null;
      rateAt = 0; // se reintenta al volver a elegir el método
    }
    if (step === 2 && !busy && paysUsd()) render();
  }
  /** Fecha y hora (de Lima) en que se consultó el tipo de cambio: «18/12/2026, 3:45 p. m.». */
  const rateTime = () => new Date(rateAt).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  const paysUsd = () => step === 2 && methodById(f.metodo).moneda === 'USD';
  const usdMoney = (amount) => GR.money(amount).replace('S/', 'US$');
  /** { monto, valor, fecha } si se paga en dólares y hay tipo de cambio; si no, null. */
  const inUsd = (total) => (paysUsd() && rate ? { monto: Math.round((total / rate.valor) * 100) / 100, ...rate } : null);
  const digits = (s, max) => String(s || '').replace(/\D/g, '').slice(0, max);
  const onlyWords = (v) => String(v || '').replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]/g, '').replace(/\s{2,}/g, ' ').slice(0, 120);
  const NAME_RE = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/;

  let user = null;
  let step = 1;
  let busy = false;
  let err = '';
  let errors = {};
  let done = null;      // pedido creado
  let editingAddr = null; // id de la dirección que se edita (null = nueva)
  // QR de muestra (no se puede escanear): reemplázalo por la imagen del QR real de Yape/Plin.
  function sampleQr() {
    const n = 25;
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const finder = (x, y) => [[0, 7, 7], [1, 5, 5]].map(([o, w], k) => `<rect x="${x + o}" y="${y + o}" width="${w}" height="${w}" fill="${k ? '#fff' : '#0f2c4c'}"/>`).join('') + `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#0f2c4c"/>`;
    const inFinder = (x, y) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
    let cells = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && rnd() > 0.52) cells += `M${x} ${y}h1v1h-1z`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" aria-hidden="true"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${cells}" fill="#0f2c4c"/>${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }
  const f = { metodo: '', addr: '', nombre: '', dni: '', telefono: '', tipo_comprobante: 'boleta', ruc: '', razon_social: '', notas: '' };

  // ── Direcciones guardadas ──────────────────────────────────────────────
  // Se guardan en la cuenta (pestaña Usuarios de Google Sheets) y se copian en este navegador
  // para mostrarlas al instante. Sin Google Sheets (modo local) quedan solo en el navegador.
  const addrKey = () => `direcciones_${user.id}`;
  const getAddrs = () => GR.read(addrKey(), []);
  const syncsWithAccount = () => Boolean(GR.sheetsConfigured && user && user.sessionToken);
  function pushAddrs(list) {
    if (!syncsWithAccount()) return Promise.resolve();
    return GR.saveAddressesToSheets(user.sessionToken, list).catch((error) => {
      GR.toast(`La dirección quedó guardada en este navegador, pero no en tu cuenta: ${error.message}`, 'error');
    });
  }
  const saveAddrs = (list) => { GR.write(addrKey(), list); return pushAddrs(list); };

  // Trae las direcciones de la cuenta. Si la cuenta aún no tiene y este navegador sí, las sube.
  let addrsLoadedFor = null;
  async function loadAccountAddrs() {
    if (!syncsWithAccount() || addrsLoadedFor === user.id) return;
    addrsLoadedFor = user.id;
    const owner = user.id;
    try {
      const result = await GR.getAddressesFromSheets(user.sessionToken);
      const remote = (result.data && Array.isArray(result.data.direcciones)) ? result.data.direcciones : null;
      if (!remote || !user || user.id !== owner) return;
      const local = getAddrs();
      if (remote.length) {
        GR.write(addrKey(), remote);
        if (!remote.some((a) => a.id === f.addr)) f.addr = (remote.find((a) => a.predeterminada) || remote[0]).id;
        if (step < 3) render();
      } else if (local.length) {
        pushAddrs(local);
      }
    } catch (error) {
      addrsLoadedFor = null; // se reintenta en el siguiente cambio de sesión; mientras, se usan las del navegador
    }
  }

  // ── Pasos y resumen ────────────────────────────────────────────────────
  function stepper() {
    return `<ol class="co-steps" aria-label="Pasos de la compra">${STEPS.map((s, k) => {
      const n = k + 1;
      const state = n < step ? 'done' : n === step ? 'on' : '';
      const canGo = n < step && step < 3;
      return `<li class="${state}" ${n === step ? 'aria-current="step"' : ''}>
        <button type="button" ${canGo ? `data-go-step="${n}"` : 'disabled'}>
          <span class="co-dot">${n < step ? GR.icon('check', 16) : n}</span><span class="co-step-label">${s}</span>
        </button></li>`;
    }).join('')}</ol>`;
  }

  function summary(items, subtotal) {
    const totals = GR.cartTotals(items);
    const igv = subtotal - subtotal / 1.18; // los precios incluyen IGV (18 %)
    const fee = feeFor(subtotal);
    const usd = inUsd(subtotal + fee);
    return `
      <aside class="ck-card co-sum" aria-labelledby="co-sum-title">
        <h2 id="co-sum-title">Resumen del pedido</h2>
        <ul class="co-items">${items.map((i) => `
          <li>
            <span class="co-thumb">${i.imagen ? `<img src="${GR.esc(GR.assetPath(i.imagen))}" alt="">` : GR.icon('box', 22)}<b>${i.cantidad}</b></span>
            <span class="co-item-name">${GR.esc(i.nombre)}${i.cantidad > 1 ? `<small>${GR.money(i.precio)} c/u</small>` : ''}</span>
            <strong>${GR.money(i.precio * i.cantidad)}</strong>
          </li>`).join('')}</ul>
        ${totals.descuento > 0 ? `<div class="co-row co-discount"><span>Descuento 4 colores de tóner</span><span>−${GR.money(totals.descuento)}</span></div>` : ''}
        <div class="co-row"><span>Subtotal (sin IGV)</span><span>${GR.money(subtotal - igv)}</span></div>
        <div class="co-row"><span>IGV (18 %)</span><span>${GR.money(igv)}</span></div>
        <div class="co-row co-discount"><span>Envío</span><span>Gratis</span></div>
        ${fee ? `<div class="co-row co-fee"><span>Recargo pago con tarjeta (${pct})</span><span>${GR.money(fee)}</span></div>` : ''}
        <div class="co-total"><span>Total</span><strong>${usd ? usdMoney(usd.monto) : GR.money(subtotal + fee)}</strong></div>
        ${usd ? `<p class="co-usd">${rateTime()}</p>` : ''}
        <ul class="co-trust">
          <li>${GR.icon('card', 16)} Paga con ${methodsFor(subtotal).some((m) => m.tipo === 'billetera') ? 'Yape, Plin, ' : ''}transferencia o tarjeta</li>
          <li>${GR.icon('truck', 16)} Envío gratis a domicilio a todo el Perú</li>
        </ul>
      </aside>`;
  }

  const field = (label, req, key, control, extra = '') => `
    <label class="co-field ${errors[key] ? 'bad' : ''} ${extra}">
      <span>${label}${req ? '<i aria-hidden="true"> *</i>' : ''}</span>
      ${control}
      ${errors[key] ? `<small role="alert">${GR.esc(errors[key])}</small>` : ''}
    </label>`;

  // ── Paso 1: datos y dirección ──────────────────────────────────────────
  function stepDatos() {
    const addrs = getAddrs();
    return `
      <form id="co-form-datos" novalidate>
        <h1 class="co-title">Datos de envío</h1>
        <fieldset class="co-sec">
          <legend>Datos del cliente</legend>
          <div class="co-grid g2">
            ${field('Correo electrónico', false, 'email', `<input class="co-input" value="${GR.esc(user.email)}" readonly title="Es el correo de tu cuenta: ahí te enviamos la confirmación.">`)}
            ${field('Nombre completo', true, 'nombre', `<input id="co-nombre" class="co-input" data-f="nombre" value="${GR.esc(f.nombre)}" placeholder="" autocomplete="name" maxlength="120">`)}
            ${field('DNI', true, 'dni', `<input id="co-dni" class="co-input" data-f="dni" data-digits="8" value="${GR.esc(f.dni)}" placeholder="" inputmode="numeric" maxlength="8">`)}
            ${field('Teléfono', true, 'telefono', `<input id="co-telefono" class="co-input" data-f="telefono" data-digits="9" value="${GR.esc(f.telefono)}" placeholder="" inputmode="numeric" autocomplete="tel" maxlength="9">`)}
          </div>
        </fieldset>

        <section class="co-ship ${errors.addr ? 'bad' : ''}" aria-labelledby="co-ship-title">
          <header class="co-ship-head">
            <span class="co-ship-tile">${GR.icon('pin', 20)}</span>
            <div><h2 id="co-ship-title">Dirección de envío</h2><p>¿A dónde enviamos tu pedido?</p></div>
            ${addrs.length ? `<button type="button" class="co-ship-new" data-addr-new>${GR.icon('plus', 16)} Nueva</button>` : ''}
          </header>
          ${addrs.length ? `
            <div class="co-ship-list" role="radiogroup" aria-label="Tus direcciones">
              ${addrs.map((a) => `
                <label class="co-ship-card ${f.addr === a.id ? 'on' : ''}">
                  <input type="radio" name="addr" class="sr-only" value="${GR.esc(a.id)}" ${f.addr === a.id ? 'checked' : ''}>
                  <span class="co-ship-check" aria-hidden="true">${GR.icon('check', 13)}</span>
                  <strong>${GR.esc(a.alias || 'Dirección')}${a.predeterminada ? '<em>Principal</em>' : ''}</strong>
                  <span>${GR.icon('user', 14)} ${GR.esc(a.destinatario)}</span>
                  <span>${GR.icon('pin', 14)} ${GR.esc(a.direccion_linea1)}</span>
                  <small>${GR.esc([a.distrito, a.provincia, a.departamento].filter(Boolean).join(', '))}</small>
                  <button type="button" class="co-ship-edit" data-addr-edit="${GR.esc(a.id)}" aria-label="Editar ${GR.esc(a.alias || 'dirección')}" title="Editar">${GR.icon('edit', 15)}</button>
                </label>`).join('')}
            </div>` : `
            <div class="co-ship-empty">
              ${GR.icon('map', 46)}
              <p>No tienes direcciones guardadas.</p>
              <button type="button" class="co-ship-add" data-addr-new>${GR.icon('plus', 16)} Agregar dirección</button>
            </div>`}
          ${errors.addr ? `<p class="err co-ship-err" role="alert">${GR.esc(errors.addr)}</p>` : ''}
        </section>

        ${err ? `<p class="err" role="alert">${GR.esc(err)}</p>` : ''}
        <div class="co-actions">
          <a href="${GR.pagePath('carrito.html')}" class="btn co-back">${GR.icon('chevron-left', 16)} Volver al carrito</a>
          <button type="submit" class="btn co-next" ${busy ? 'disabled' : ''}>${busy ? 'Guardando datos…' : `Continuar al pago ${GR.icon('chevron-right', 16)}`}</button>
        </div>
      </form>`;
  }

  // ── Paso 2: método de pago ─────────────────────────────────────────────
  function methodLogo(m) {
    if (m.logo) return `<img src="${GR.esc(GR.assetPath(m.logo))}" alt="">`;
    if (m.tipo === 'billetera') return `<span class="pay-wallets">${(m.apps || []).map((a) => `<img src="${GR.esc(GR.assetPath(a.logo))}" alt="">`).join('')}</span>`;
    return `<span class="pay-bank-logo">${GR.icon('bank', 18)}<b>${GR.esc(m.moneda || '')}</b></span>`;
  }

  // Al copiar se quitan guiones y espacios: los bancos y apps piden el número seguido.
  const onlyDigits = (s) => String(s || '').replace(/[\s-]/g, '');
  const copyBtn = (value, label) => `<button type="button" class="pay-copy" data-copy="${GR.esc(value)}" aria-label="Copiar ${GR.esc(label)}" title="Copiar">${GR.icon('copy', 15)}</button>`;

  // Recordatorio: el voucher se envía por WhatsApp (el botón aparece al confirmar, con el número de pedido).
  const voucherNote = () => `
      <div class="pay-wa-note">
        <span class="pay-wa-ic">${GR.waIcon(20)}</span>
        <span><b>Envíanos tu voucher por WhatsApp</b>Al confirmar tu pedido te aparecerá el botón de WhatsApp con tu número de pedido ya escrito: solo adjunta la captura de tu pago.</span>
      </div>`;

  function directDetail(m, subtotal) {
    const holder = `<div class="pay-holder"><small>Titular de ${(m.cuentas || []).length > 1 ? 'las cuentas' : 'la cuenta'}</small><b>${GR.esc(m.titular || '')}</b></div>`;
    const body = m.tipo === 'billetera' ? `
        <div class="pay-qr-box">
          <span class="pay-qr">${m.qr ? `<img src="${GR.esc(GR.assetPath(m.qr))}" alt="Código QR de Yape para pagar a Grinser">` : sampleQr()}</span>
          <span class="pay-apps">${(m.apps || []).map((a) => `<img src="${GR.esc(GR.assetPath(a.logo))}" alt="${GR.esc(a.nombre)}">`).join('')}</span>
        </div>
        <div class="pay-num"><b>${GR.esc(m.numero)}</b>${copyBtn(onlyDigits(m.numero), 'número')}</div>` : (m.cuentas || []).map((c) => `
        <div class="pay-bank">
          <span class="pay-bank-name">${c.logo ? `<img src="${GR.esc(GR.assetPath(c.logo))}" alt="${GR.esc(c.banco)}">` : GR.esc(c.banco)}</span>
          <dl>
            <div><dt>N° de cuenta</dt><dd>${GR.esc(c.cuenta)}</dd>${copyBtn(onlyDigits(c.cuenta), `cuenta ${c.banco}`)}</div>
            <div><dt>CCI</dt><dd>${GR.esc(c.cci)}</dd>${copyBtn(onlyDigits(c.cci), `CCI ${c.banco}`)}</div>
          </dl>
        </div>`).join('');
    return `
      <div class="pay-panel">
        <div class="pay-panel-body">
          ${body}
          ${holder}
          ${inUsd(subtotal) ? `<p class="pay-info">${GR.icon('info', 16)} <span>Transfiere <b>${usdMoney(inUsd(subtotal).monto)}</b>. Tipo de cambio: S/ ${rate.valor.toFixed(3)} por dólar (SUNAT venta, ${rate.fecha}).</span></p>`
            : m.nota ? `<p class="pay-info warn">${GR.icon('info', 16)} <span>${GR.esc(m.nota)}</span></p>` : ''}
          ${voucherNote()}
        </div>
      </div>`;
  }

  /** Lista de métodos: el panel del método elegido va justo debajo de su opción, y luego siguen los demás. */
  function payMethods(subtotal) {
    const methods = methodsFor(subtotal);
    return `
      <div class="pay-methods ${methods.length === 1 ? 'one' : 'list'}" role="radiogroup" aria-label="Método de pago">
        ${methods.map((m) => `
          <button type="button" role="radio" data-pay="${m.id}" aria-checked="${f.metodo === m.id}" class="pay-method ${f.metodo === m.id ? 'on' : ''}">
            <span class="pay-logo" aria-hidden="true">${methodLogo(m)}</span>
            <span><b>${GR.esc(m.title)}</b><small>${GR.esc(m.sub)}</small></span>
            <span class="pay-check" aria-hidden="true">${GR.icon('check', 14)}</span>
          </button>
          ${f.metodo === m.id ? `<div class="pay-detail">${m.id === 'culqi' ? culqiDetail(subtotal) : directDetail(m, subtotal)}</div>` : ''}`).join('')}
      </div>`;
  }

  /** Centra en pantalla el método elegido junto con su panel desplegado (bajo la cabecera fija).
   *  Si el bloque no cabe, lo alinea arriba para que se vea la opción y el inicio del panel. */
  function focusPayMethod() {
    requestAnimationFrame(() => {
      const btn = root.querySelector('.pay-method.on');
      if (!btn) return;
      const panel = btn.nextElementSibling?.classList.contains('pay-detail') ? btn.nextElementSibling : btn;
      const top = btn.getBoundingClientRect().top;
      const height = panel.getBoundingClientRect().bottom - top;
      const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const room = window.innerHeight - header;
      const offset = height < room ? header + (room - height) / 2 : header + 12;
      window.scrollTo({ top: Math.max(0, window.scrollY + top - offset), behavior: 'smooth' });
    });
  }

  function culqiDetail(subtotal) {
    const demo = !CULQI.publicKey;
    const yape = yapeEnabled();
    const yapeOff = yape && subtotal + cardFee(subtotal) > (CULQI.yapeMax || 2000);
    const fee = cardFee(subtotal);
    return `
      <div class="pay-panel">
        <div class="pay-panel-body">
          <div class="pay-card-box">
            <ul class="pay-accepts" aria-label="Tarjetas aceptadas">
              <li>Visa</li><li>Mastercard</li><li>American Express</li><li>Diners Club</li>${yape ? `<li class="${yapeOff ? 'off' : ''}">Yape</li>` : ''}
            </ul>
            <dl class="pay-card-sum">
              <div><dt>Productos</dt><dd>${GR.money(subtotal)}</dd></div>
              <div><dt>Recargo por tarjeta (${pct})</dt><dd>${GR.money(fee)}</dd></div>
              <div class="tot"><dt>Total a pagar</dt><dd>${GR.money(subtotal + fee)}</dd></div>
            </dl>
          </div>
          <p class="pay-info">${GR.icon('lock', 16)} <span>Al confirmar se abrirá la ventana segura de Culqi. Ahí ingresas los datos de tu tarjeta: Grinser no los ve ni los guarda.</span></p>
          ${yapeOff ? `<p class="pay-info warn">${GR.icon('info', 16)} <span>Yape acepta pagos de hasta ${GR.money(CULQI.yapeMax || 2000)}. Para este pedido usa tarjeta.</span></p>` : ''}
          ${demo ? `<p class="pay-info warn">${GR.icon('info', 16)} <span>Modo demostración: falta configurar la llave pública de Culqi. El pedido se registrará como pago de prueba, sin cobro.</span></p>` : ''}
        </div>
      </div>`;
  }

  function stepPago(subtotal) {
    const addr = getAddrs().find((a) => a.id === f.addr);
    const entrega = addr ? `${addr.direccion_linea1}${addr.distrito ? `, ${addr.distrito}` : ''}` : 'Envío a domicilio';
    const total = subtotal + feeFor(subtotal);
    return `
      <form id="co-form-pago" novalidate>
        <div class="co-review">
          ${GR.icon('truck', 18)}
          <span><b>${GR.esc(f.nombre)}</b> · ${GR.esc(f.telefono)}<small>${GR.esc(entrega)}</small></span>
          <button type="button" class="link-btn" data-go-step="1">Cambiar</button>
        </div>

        <section class="pay-card" aria-labelledby="pay-title">
          <header class="pay-head">
            <span class="pay-tile">${GR.icon('card', 20)}</span>
            <div><h2 id="pay-title">Método de pago</h2><p>Elige cómo quieres pagar tu pedido</p></div>
          </header>

          ${payMethods(subtotal)}

          <div class="pay-divider"></div>

          <span class="pay-label">Tipo de comprobante</span>
          <div class="pay-docs" role="radiogroup" aria-label="Tipo de comprobante">
            ${[['boleta', 'file', 'Boleta'], ['factura', 'bank', 'Factura']].map(([id, ic, label]) => `
              <button type="button" role="radio" data-doc="${id}" aria-checked="${f.tipo_comprobante === id}" class="${f.tipo_comprobante === id ? 'on' : ''}">${GR.icon(ic, 15)} ${label}</button>`).join('')}
          </div>
          ${f.tipo_comprobante === 'factura' ? `
            <div class="pay-fields">
              ${field('RUC', true, 'ruc', `<input id="pay-ruc" class="co-input" data-f="ruc" data-digits="11" value="${GR.esc(f.ruc)}" placeholder="20123456789" inputmode="numeric" maxlength="11">`)}
              ${field('Razón social', true, 'razon_social', `<input id="pay-razon" class="co-input" data-f="razon_social" value="${GR.esc(f.razon_social)}" maxlength="150">`)}
            </div>` : ''}

          <label class="co-field pay-notes">
            <span>Comentario de entrega (opcional)</span>
            <textarea class="co-input" rows="3" data-f="notas" maxlength="500" placeholder="Referencias, instrucciones especiales, etc.">${GR.esc(f.notas)}</textarea>
          </label>
        </section>
        <p class="co-legal">Al confirmar tu pedido aceptas los <a href="${GR.pagePath('terminos-condiciones.html')}" target="_blank">Términos y condiciones</a> y la <a href="${GR.pagePath('cambios-devoluciones.html')}" target="_blank">Política de cambios y devoluciones</a>.</p>
        ${err ? `<p class="err" role="alert">${GR.esc(err)}</p>` : ''}
        <div class="co-actions">
          <button type="button" class="btn co-back" data-go-step="1">${GR.icon('chevron-left', 16)} Volver</button>
          <button type="submit" class="btn co-next" ${busy ? 'disabled' : ''}>${busy ? `<span class="spinner" aria-hidden="true"></span> ${busy === 'cobrando' ? 'Procesando pago…' : busy === 'preparando' ? 'Preparando pago…' : busy === 'registrando' ? 'Registrando pedido…' : 'Abriendo Culqi…'}` : f.metodo === 'culqi' ? `${GR.icon('lock', 16)} Pagar con tarjeta · ${GR.money(total)}` : `${GR.icon('check', 16)} Confirmar pedido · ${inUsd(total) ? usdMoney(inUsd(total).monto) : GR.money(total)}`}</button>
        </div>
      </form>`;
  }

  // ── Paso 3: confirmación ───────────────────────────────────────────────
  function stepOk() {
    const v = done;
    const manual = v.pago.proveedor === 'directo';
    const { usd } = v.pago;
    const pagoTexto = manual ? `${v.pago.metodo} · pendiente de verificación`
      : v.pago.demo ? 'Tarjeta vía Culqi (pago de prueba)' : `${v.pago.metodo} vía Culqi${v.pago.recargo ? ` (incluye recargo de ${GR.money(v.pago.recargo)})` : ''}`;
    return `
      <section class="ok-page" aria-labelledby="ok-title">
        <span class="ok-badge" aria-hidden="true">${GR.icon('check', 30)}</span>
        <h1 id="ok-title">${manual ? '¡Pedido registrado!' : '¡Pedido confirmado!'}</h1>
        <p>Tu pedido <b>${GR.esc(v.id)}</b> fue registrado correctamente. ${manual ? 'Lo confirmaremos apenas recibamos tu voucher de pago.' : `Te escribiremos a <b>${GR.esc(v.email)}</b> o al <b>${GR.esc(v.cliente.telefono)}</b> para coordinar el despacho.`}</p>
        ${manual ? `
        <div class="ok-remind" role="note">
          ${GR.icon('info', 20)}
          <span><b>Último paso: envía tu voucher</b>Toca el botón de WhatsApp: el mensaje ya incluye tu número de pedido <b>${GR.esc(v.id)}</b>. Solo adjunta la captura o foto de tu pago.</span>
        </div>` : ''}
        <dl class="ok-info">
          <div>${GR.icon('clock', 20)}<span><dt>Fecha</dt><dd>${new Date(v.fecha).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })}</dd></span></div>
          <div>${GR.icon('card', 20)}<span><dt>Método de pago</dt><dd>${GR.esc(pagoTexto)}</dd></span></div>
          <div>${GR.icon('tag', 20)}<span><dt>Total del pedido</dt><dd class="ok-total">${usd ? `${usdMoney(usd.monto)} <small>(${GR.money(v.total)} · T.C. ${usd.valor.toFixed(3)})</small>` : GR.money(v.total)}</dd></span></div>
        </dl>
        <div class="ok-actions">
          ${manual
            ? `<a class="btn ok-primary" href="${GR.waLink(`Hola Grinser, hice el pedido ${v.id} por ${usd ? `${usdMoney(usd.monto)} (${GR.money(v.total)}, T.C. ${usd.valor.toFixed(3)})` : GR.money(v.total)} y pagué con ${v.pago.metodo}. Te adjunto mi voucher de pago.`)}" target="_blank" rel="noopener">${GR.waIcon(17)} Enviar voucher por WhatsApp</a>`
            : `<a class="btn ok-primary" href="${GR.waLink(`Hola Grinser, acabo de hacer el pedido ${v.id} por ${GR.money(v.total)}. Quisiera coordinar la entrega.`)}" target="_blank" rel="noopener">${GR.waIcon(17)} Coordinar entrega por WhatsApp</a>`}
          <a href="${GR.pagePath('productos.html')}" class="btn ok-secondary">${GR.icon('cart', 17)} Seguir comprando</a>
        </div>
      </section>`;
  }

  // ── Render ─────────────────────────────────────────────────────────────
  function render() {
    user = GR.currentUser();
    if (!user) {
      root.innerHTML = `
        <div class="ck-card cart-empty">
          <span class="cart-empty-icon">${GR.icon('lock', 38)}</span>
          <h1>Inicia sesión para continuar</h1>
          <p class="muted">Necesitas una cuenta para finalizar tu compra.</p>
          <button type="button" class="btn cart-pay" data-login>${GR.icon('user', 17)} Ingresar</button>
        </div>`;
      return;
    }
    if (step === 3 && done) { root.innerHTML = stepOk(); window.scrollTo(0, 0); return; }
    const items = GR.cartItems();
    if (!items.length) {
      root.innerHTML = `
        <div class="ck-card cart-empty">
          <span class="cart-empty-icon">${GR.icon('cart', 40)}</span>
          <h1>No hay productos para pagar</h1>
          <p class="muted">Agrega productos a tu carrito para finalizar la compra.</p>
          <a href="${GR.pagePath('productos.html')}" class="btn cart-pay">Ir a la tienda ${GR.icon('arrow-right', 16)}</a>
        </div>`;
      return;
    }
    const { subtotal } = GR.cartTotals(items);
    syncMetodo(subtotal);
    root.innerHTML = `
      <div class="co-page">
        ${stepper()}
        <div class="co-layout">
          <div class="ck-card co-main">${step === 1 ? stepDatos() : stepPago(subtotal)}</div>
          ${summary(items, subtotal)}
        </div>
      </div>`;
  }

  // Campos con error: se vacían y el primero queda seleccionado para volver a escribirlo.
  const FIELD_SEL = { nombre: '#co-nombre', dni: '#co-dni', telefono: '#co-telefono', ruc: '#pay-ruc', razon_social: '#pay-razon' };
  function fail(e) {
    errors = e;
    const keys = Object.keys(e).filter((k) => FIELD_SEL[k]);
    keys.forEach((k) => { f[k] = ''; });
    render();
    if (keys.length) $(FIELD_SEL[keys[0]])?.focus();
    else if (e.addr) root.querySelector('.co-ship')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  }

  function validateDatos() {
    const e = {};
    if (f.nombre.trim().length < 3 || !NAME_RE.test(f.nombre.trim())) e.nombre = 'Escribe tu nombre completo (solo letras).';
    if (!/^\d{8}$/.test(f.dni)) e.dni = 'El DNI debe tener 8 dígitos.';
    if (!/^\d{9}$/.test(f.telefono)) e.telefono = 'Debe tener 9 dígitos.';
    const addrs = getAddrs();
    if (!addrs.some((a) => a.id === f.addr)) e.addr = addrs.length ? 'Elige la dirección de envío.' : 'Agrega una dirección de envío para continuar.';
    else if (!String(addrs.find((a) => a.id === f.addr).departamento || '').trim()) e.addr = 'Edita la dirección y completa el departamento.';
    return Object.keys(e).length ? fail(e) : true;
  }

  async function saveProfileAndContinue() {
    if (busy) return;
    busy = 'guardando';
    err = '';
    render();
    try {
      GR.write(`checkout_${user.id}`, { nombre: f.nombre.trim(), dni: f.dni, telefono: f.telefono });
      if (GR.sheetsConfigured) {
        const result = await GR.saveCheckoutProfileToSheets(user.sessionToken, f.dni, f.telefono);
        const profile = result.data && result.data.profile;
        if (!profile) throw new Error('Google Sheets no devolvió el perfil actualizado.');
        user = { ...user, ...profile };
        GR.saveUsers(GR.getUsers().map((saved) => saved.id === user.id ? user : saved));
      }
      busy = false;
      goStep(2);
    } catch (error) {
      busy = false;
      err = `No se pudo guardar el DNI y teléfono en tu cuenta: ${error.message}`;
      render();
    }
  }

  function goStep(n) {
    step = n; err = ''; errors = {};
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Culqi ──────────────────────────────────────────────────────────────
  let culqiLoading = null;
  function loadCulqi() {
    if (window.CulqiCheckout) return Promise.resolve();
    culqiLoading ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = CULQI_SCRIPT;
      script.onload = () => (window.CulqiCheckout ? resolve() : reject(new Error('Culqi no se cargó correctamente.')));
      script.onerror = () => { culqiLoading = null; reject(new Error('No se pudo cargar Culqi. Revisa tu conexión e inténtalo de nuevo.')); };
      document.body.appendChild(script);
    });
    return culqiLoading;
  }

  /** Abre la ventana de Culqi. onToken recibe el token (tkn_… tarjeta / ype_… Yape). */
  async function openCulqi(total, culqiOrder, onPaid) {
    await loadCulqi();
    const methods = { ...(CULQI.paymentMethods || { tarjeta: true, yape: true }) };
    if (!yapeEnabled() || total > (CULQI.yapeMax || 2000) || !culqiOrder) methods.yape = false;
    const [firstName, ...rest] = f.nombre.trim().split(/\s+/);
    const settings = { title: 'Grinser', currency: 'PEN', amount: Math.round(total * 100) };
    // Sin «order», Culqi solo muestra tarjeta: la orden la crea el Apps Script con la llave secreta.
    if (culqiOrder) settings.order = culqiOrder;
    const config = {
      settings,
      client: { email: user.email, firstName, lastName: rest.join(' ') },
      options: { lang: 'auto', installments: false, modal: true, paymentMethods: methods, paymentMethodsSort: Object.keys(methods) },
      appearance: {
        theme: 'default', hiddenCulqiLogo: false, menuType: 'sidebar',
        buttonCardPayText: 'Pagar', // Culqi agrega el monto al lado
        logo: new URL(GR.assetPath('img/logo-grinser1-azul.webp'), location.href).href,
        defaultStyle: { bannerColor: '#215f9a', buttonBackground: '#0f2c4c', menuColor: '#215f9a', linksColor: '#215f9a', buttonTextColor: '#ffffff', priceColor: '#0f2c4c' },
      },
    };
    const culqi = new window.CulqiCheckout(CULQI.publicKey, config);
    culqi.culqi = () => {
      if (culqi.token) {
        const token = culqi.token.id;
        culqi.close();
        onPaid({ token });
      } else if (culqi.order) {
        culqi.close();
        onPaid({ culqiOrder: culqi.order.id || culqiOrder });
      } else if (culqi.error) {
        err = culqi.error.user_message || culqi.error.merchant_message || 'Culqi no pudo procesar el pago. Inténtalo de nuevo.';
        render();
      }
    };
    culqi.open();
  }

  /** Datos del pedido que se envían al Apps Script para cobrar (el servidor recalcula precios y stock). */
  function orderPayload(items) {
    const addr = getAddrs().find((a) => a.id === f.addr);
    return {
      items: items.map((i) => ({ id: i.id, cantidad: i.cantidad })),
      cliente: { nombre: f.nombre.trim(), dni: f.dni, telefono: f.telefono },
      direccion: addr ? { direccion_linea1: addr.direccion_linea1, distrito: addr.distrito, provincia: addr.provincia, departamento: addr.departamento, referencia: addr.referencia || '' } : null,
      comprobante: { tipo: f.tipo_comprobante, ruc: f.tipo_comprobante === 'factura' ? f.ruc : '', razon_social: f.tipo_comprobante === 'factura' ? f.razon_social.trim() : '' },
      notas: f.notas.trim(),
    };
  }

  /**
   * Registra el pedido (mismo formato que usa «Ventas» en el panel).
   * charged: respuesta del Apps Script cuando Culqi aprobó el cobro (ya descontó el stock en la hoja).
   */
  async function createOrder(pago, charged) {
    const items = GR.cartItems();
    if (!charged) {
      for (const i of items) {
        const p = GR.getProducts().find((x) => x.id === i.id);
        if (!p || p.stock < i.cantidad) { err = `${i.nombre} ya no tiene stock suficiente. Revisa tu carrito.`; render(); return; }
      }
    }
    const { subtotal } = GR.cartTotals(items);
    const addr = getAddrs().find((a) => a.id === f.addr);
    const pedido = {
      id: charged?.pedido || ('GR-' + Array.from(crypto.getRandomValues(new Uint8Array(4))).map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase().slice(0, 8)),
      usuario: user.id, nombre: f.nombre.trim(), email: user.email, fecha: new Date().toISOString(),
      total: charged ? charged.total : subtotal + (pago.recargo || 0), estado: charged ? (pago.estado || 'pagado') : 'pendiente',
      items: charged?.items || items.map((i) => ({ id: i.id, nombre: i.nombre, precio: i.precio, cantidad: i.cantidad })),
      cliente: { nombre: f.nombre.trim(), dni: f.dni, telefono: f.telefono },
      direccion: addr ? { ...addr } : null,
      envio: 'gratuito',
      comprobante: { tipo: f.tipo_comprobante, ruc: f.tipo_comprobante === 'factura' ? f.ruc : '', razon_social: f.tipo_comprobante === 'factura' ? f.razon_social.trim() : '' },
      // Primero el monto en dólares: así queda en la hoja Pedidos aunque el comentario sea largo.
      notas: [pago.usd ? `Paga ${usdMoney(pago.usd.monto)} (T.C. ${pago.usd.valor.toFixed(3)} del ${pago.usd.fecha})` : '', f.notas.trim()].filter(Boolean).join(' · '),
      pago,
    };
    if (!charged) {
      if (!GR.sheetsConfigured) {
        err = 'Google Sheets no está configurado. No se puede registrar el pedido sin almacenamiento local.';
        render();
        return;
      }
      try {
        await GR.saveOrderToSheets({ pedido });
      } catch (error) {
        err = `No se pudo registrar el pedido en Google Sheets: ${error.message}`;
        render();
        return;
      }
    }
    if (charged) {
      GR.refreshCatalog().catch(() => {}); // el stock ya se descontó en la hoja
    } else {
      const products = GR.getProducts().map((p) => { const it = items.find((i) => i.id === p.id); return it ? { ...p, stock: p.stock - it.cantidad } : p; });
      GR.saveProducts(products);
    }
    GR.write(`checkout_${user.id}`, { nombre: f.nombre.trim(), dni: f.dni, telefono: f.telefono });
    GR.clearCart();
    done = pedido;
    step = 3;
    render();
    GR.toast(charged ? (charged.prueba ? `Pago de prueba (sin cobro real). Pedido ${pedido.id} creado.` : `Pago aprobado. Pedido ${pedido.id} creado.`) : `Pedido ${pedido.id} creado.`);
  }

  /** Con el token de Culqi, el Apps Script crea el cargo; solo si el banco aprueba se confirma el pedido. */
  let preparedOrder = null; // { order, pedido, total, firma } orden de Culqi creada para este carrito

  async function chargeToken({ token = '', culqiOrder = '' }) {
    const items = GR.cartItems();
    const { subtotal } = GR.cartTotals(items);
    busy = 'cobrando'; err = ''; render();
    root.querySelector('.co-next')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try {
      const charged = await GR.chargeWithCulqi({
        token, culqiOrder, pedidoId: preparedOrder?.pedido || '', email: user.email, total: subtotal, pedido: orderPayload(items),
      });
      preparedOrder = null;
      busy = false;
      // Con llaves de prueba de Culqi el servidor registra el pedido como «prueba» (no se cobró dinero real).
      createOrder({ proveedor: 'culqi', metodo: charged.metodo, cargo: charged.cargo, recargo: charged.recargo || 0, estado: charged.prueba ? 'prueba' : 'pagado', demo: Boolean(charged.prueba) }, charged);
    } catch (ex) {
      busy = false;
      err = ex.message;
      render();
      root.querySelector('.co-actions')?.previousElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  async function confirmar() {
    err = '';
    const e = {};
    if (f.tipo_comprobante === 'factura') {
      if (!/^\d{11}$/.test(f.ruc)) e.ruc = 'El RUC debe tener 11 dígitos.';
      if (f.razon_social.trim().length < 3) e.razon_social = 'Obligatorio';
    }
    if (Object.keys(e).length) return fail(e);
    errors = {};
    const { subtotal } = GR.cartTotals();
    syncMetodo(subtotal);
    if (!f.metodo) {
      err = 'Elige un método de pago para continuar.';
      render();
      // Deja "Método de pago" arriba (bajo la cabecera fija) con el mensaje de error visible debajo.
      // En pantallas bajas, donde no cabe todo, prioriza que el mensaje se vea.
      const card = root.querySelector('.pay-card');
      const msg = root.querySelector('.co-main .err');
      if (card) {
        const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        let top = window.scrollY + card.getBoundingClientRect().top - header - 12;
        if (msg) top = Math.max(top, window.scrollY + msg.getBoundingClientRect().bottom - window.innerHeight + 16);
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
      return;
    }
    if (f.metodo !== 'culqi') {
      // Billetera digital / transferencia: el pedido queda pendiente hasta verificar el comprobante.
      const m = methodById(f.metodo);
      busy = 'registrando'; render();
      await createOrder({ proveedor: 'directo', metodo: m.titulo, estado: 'pendiente', usd: inUsd(subtotal) });
      busy = false;
      if (step !== 3) render();
      return;
    }
    const fee = cardFee(subtotal);
    if (!CULQI.publicKey) {
      createOrder({ proveedor: 'culqi', demo: true, metodo: 'Prueba', recargo: fee, estado: 'sin cobro' });
      return;
    }
    if (!GR.sheetsConfigured) {
      err = 'Para cobrar con Culqi falta conectar el Apps Script (js/sheets-config.js).';
      render();
      return;
    }
    busy = 'abriendo'; render();
    try {
      // Yape necesita una orden de Culqi. Se crea una por carrito (se reutiliza si el cliente cierra y vuelve a abrir).
      let culqiOrder = '';
      const yapeOn = yapeEnabled() && subtotal + fee <= (CULQI.yapeMax || 2000);
      if (yapeOn) {
        const items = GR.cartItems();
        const firma = JSON.stringify([items.map((i) => [i.id, i.cantidad]), subtotal]);
        if (!preparedOrder || preparedOrder.firma !== firma) {
          try {
            busy = 'preparando'; render();
            const created = await GR.createCulqiOrder({ email: user.email, total: subtotal, pedido: orderPayload(items) });
            preparedOrder = created.order ? { ...created, firma } : null;
          } catch (orderError) {
            preparedOrder = null;
            GR.toast(`Yape no está disponible ahora (${orderError.message}). Puedes pagar con tarjeta.`, 'error');
          }
          busy = 'abriendo'; render();
        }
        culqiOrder = preparedOrder?.order || '';
      }
      await openCulqi(subtotal + fee, culqiOrder, chargeToken); // el servidor cobra el mismo monto (con recargo)
    } catch (ex) {
      err = ex.message;
    } finally {
      if (busy === 'abriendo') { busy = false; if (step !== 3) render(); }
    }
  }

  // ── Modal de dirección ─────────────────────────────────────────────────
  const ADDR_FIELDS = [
    { k: 'alias', label: 'Alias', req: 2, icon: 'tag', ph: 'Ej. Casa, Trabajo', clean: onlyWords, msg: 'Ponle un nombre, por ejemplo Casa.' },
    { k: 'destinatario', label: 'Destinatario', req: 3, icon: 'user', ph: 'Nombre de quien recibe', msg: 'Indica quién recibe el pedido.', ac: 'name' },
    { k: 'direccion_linea1', label: 'Dirección detallada', req: 5, icon: 'pin', ph: 'Av. / Jr. / Calle + número, dpto.', span: true, msg: 'Escribe la dirección con número.', ac: 'street-address' },
    { k: 'distrito', label: 'Distrito', req: 2, icon: 'store', ph: 'Ej. Miraflores', clean: onlyWords, msg: 'Obligatorio' },
    { k: 'provincia', label: 'Provincia', req: 2, icon: 'grid', ph: 'Ej. Lima', clean: onlyWords, msg: 'Obligatorio' },
    { k: 'departamento', label: 'Departamento', req: 2, icon: 'map', ph: 'Ej. Lima', clean: onlyWords, msg: 'Indica el departamento.' },
    { k: 'codigo_postal', label: 'Código postal', req: 5, icon: 'mail', ph: 'Ej. 15074', digits: 5, msg: 'Debe tener 5 dígitos.', hint: '5 dígitos, p. ej. 15074' },
    { k: 'referencia', label: 'Referencias', icon: 'info', ph: 'Cerca de…, color de puerta…', span: true },
  ];

  function openAddr(id) {
    editingAddr = id || null;
    const a = getAddrs().find((x) => x.id === id) || { destinatario: f.nombre.trim() || user.nombre, predeterminada: !getAddrs().length };
    $('#addr-title').textContent = id ? 'Editar dirección' : 'Nueva dirección';
    $('#addr-fields').innerHTML = ADDR_FIELDS.map((d) => `
      <div class="adf-field ${d.span ? 'span' : ''}" data-adf="${d.k}">
        <label for="addr-${d.k}">${d.label}${d.req ? '<i aria-hidden="true"> *</i>' : '<em> (opcional)</em>'}</label>
        <div class="adf-box">${GR.icon(d.icon, 17)}<input id="addr-${d.k}" name="${d.k}" value="${GR.esc(a[d.k] || '')}" placeholder="${GR.esc(d.ph)}" maxlength="${d.digits || 220}" ${d.digits ? 'inputmode="numeric"' : ''} ${d.ac ? `autocomplete="${d.ac}"` : ''}></div>
        <small class="adf-hint">${d.hint || ''}</small>
      </div>`).join('');
    $('#addr-form').elements.predeterminada.checked = Boolean(a.predeterminada);
    $('#addr-dialog').showModal();
    $('#addr-alias').focus();
  }

  function saveAddr(e) {
    e.preventDefault();
    const form = $('#addr-form').elements;
    const data = {};
    let first = null;
    ADDR_FIELDS.forEach((d) => {
      const value = form[d.k].value.trim();
      data[d.k] = value;
      let msg = '';
      if (d.req && (d.digits ? !new RegExp(`^\\d{${d.digits}}$`).test(value) : value.length < d.req)) msg = d.msg;
      const wrap = $(`[data-adf="${d.k}"]`);
      wrap.classList.toggle('bad', Boolean(msg));
      wrap.querySelector('small').className = msg ? 'adf-err' : 'adf-hint';
      wrap.querySelector('small').textContent = msg || d.hint || '';
      if (msg && !first) first = form[d.k];
    });
    if (first) { first.focus(); return; }
    data.predeterminada = form.predeterminada.checked;
    let list = getAddrs();
    const id = editingAddr || GR.uid('dir');
    const saved = { ...(list.find((x) => x.id === id) || {}), ...data, id };
    delete saved.telefono_contacto;
    list = [saved, ...list.filter((x) => x.id !== id)];
    if (saved.predeterminada) list = list.map((x) => (x.id === id ? x : { ...x, predeterminada: false }));
    saveAddrs(list);
    f.addr = id;
    delete errors.addr;
    $('#addr-dialog').close();
    render();
    GR.toast('Dirección guardada.');
  }

  // ── Eventos ────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', async () => {
    await GR.authReady;
    const init = () => {
      user = GR.currentUser();
      if (user) {
        const saved = GR.read(`checkout_${user.id}`, {});
        f.nombre ||= saved.nombre || user.nombre || '';
        f.dni ||= saved.dni || user.dni || '';
        f.telefono ||= saved.telefono || user.telefono || '';
        const addrs = getAddrs();
        if (!addrs.some((a) => a.id === f.addr)) f.addr = (addrs.find((a) => a.predeterminada) || addrs[0])?.id || '';
      }
      render();
      if (user) loadAccountAddrs();
    };
    init();
    loadRate();
    GR.dataReady.then(() => { if (step < 3) render(); });
    window.addEventListener('gr:session', init);
    window.addEventListener('gr:cart', () => { if (step < 3) render(); });

    root.addEventListener('input', (e) => {
      const k = e.target.dataset.f;
      if (!k) return;
      if (e.target.dataset.digits) e.target.value = digits(e.target.value, Number(e.target.dataset.digits));
      f[k] = e.target.value;
      if (errors[k]) { delete errors[k]; e.target.closest('.co-field')?.classList.remove('bad'); e.target.closest('.co-field')?.querySelector('small')?.remove(); }
    });
    root.addEventListener('change', (e) => {
      if (e.target.name === 'addr') { f.addr = e.target.value; delete errors.addr; render(); }
    });
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      if (e.target.id === 'co-form-datos' && validateDatos()) saveProfileAndContinue();
      if (e.target.id === 'co-form-pago' && !busy) confirmar();
    });
    root.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.goStep) goStep(Number(t.dataset.goStep));
      if (t.dataset.doc) { f.tipo_comprobante = t.dataset.doc; render(); }
      if (t.dataset.pay && t.dataset.pay !== f.metodo) {
        f.metodo = t.dataset.pay; err = ''; render();
        if (paysUsd()) loadRate();
        focusPayMethod();
      }
      if (t.dataset.copy) {
        navigator.clipboard?.writeText(t.dataset.copy).then(() => GR.toast('Copiado al portapapeles.'), () => GR.toast('No se pudo copiar.', 'error'));
      }
      if (t.hasAttribute('data-addr-new')) openAddr(null);
      if (t.dataset.addrEdit) { e.preventDefault(); openAddr(t.dataset.addrEdit); }
      if (t.hasAttribute('data-login')) GR.openAuth('login', { onSuccess: init });
    });

    $('#addr-form').addEventListener('submit', saveAddr);
    $('#addr-form').addEventListener('input', (e) => {
      const d = ADDR_FIELDS.find((x) => x.k === e.target.name);
      if (!d) return;
      if (d.digits) e.target.value = digits(e.target.value, d.digits);
      else if (d.clean) e.target.value = d.clean(e.target.value);
    });
    document.querySelectorAll('[data-addr-close]').forEach((b) => b.addEventListener('click', () => $('#addr-dialog').close()));
    $('#addr-dialog').addEventListener('mousedown', (e) => { if (e.target === e.currentTarget) $('#addr-dialog').close(); });
  });
})();
