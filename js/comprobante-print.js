/* ═══════════════════════════════════════════════════════════════════════
   Grinser · representación impresa de boletas, facturas, notas y guías
   GR.imprimirComprobante(doc) abre el comprobante con el diseño de Grinser
   en una ventana nueva y lanza la impresión (desde ahí se guarda como PDF).
   Datos de la empresa: EMISOR (abajo). La cotización usa las cuentas de js/pagos-config.js.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const EMISOR = {
    ruc: '20601873223',
    razonSocial: 'GRUPO INNOVA SERVICE S.A.C.',
    nombreComercial: 'Fotocopiadoras Grinser',
    direccion: 'Jr. Lampa 960 Int. 105, Cercado de Lima – Lima',
    web: 'www.grinsersac.com',
    correo: 'copierinnovaservice@gmail.com', // el que sale impreso en boletas, facturas, boletas simples y cotizaciones
    logo: 'img/logo-grinser1-letras-azules.webp',
    lema: 'Venta, alquiler y servicio técnico de fotocopiadoras',
    marcas: ['img/marcas/ricoh.webp', 'img/marcas/canon.webp', 'img/marcas/konica-minolta.webp', 'img/marcas/hp.webp'],
    // Cuentas corrientes que salen al pie del comprobante (logo opcional: si no hay, se escribe el nombre del banco).
    cuentas: [
      { banco: 'Interbank', logo: 'img/pagos/interbank.webp', lineas: [
        { moneda: 'SOLES', cuenta: '2003005057050', cci: '003-200-003005057050-33' },
        { moneda: 'DÓLARES', cuenta: '2003002034430', cci: '003-200-003002034430-32' },
      ] },
      { banco: 'Banco de la Nación', logo: 'img/pagos/banco-nacion.webp', lineas: [
        { moneda: 'S/', cuenta: '00-028-096348', cci: '01802800002809634819' },
      ] },
    ],
  };

  GR.CORREO_EMPRESA = EMISOR.correo; // también es el «Email vendedor» por defecto en las cotizaciones

  const TITLES = {
    factura: 'FACTURA ELECTRÓNICA',
    boleta: 'BOLETA DE VENTA ELECTRÓNICA',
    nota_credito: 'NOTA DE CRÉDITO ELECTRÓNICA',
    nota_debito: 'NOTA DE DÉBITO ELECTRÓNICA',
    guia: 'GUÍA DE REMISIÓN ELECTRÓNICA REMITENTE',
  };
  const SUNAT_CODES = { factura: '01', boleta: '03', nota_credito: '07', nota_debito: '08', guia: '09' };
  const REF_TYPES = { 1: 'Factura', 2: 'Boleta' };
  const UNITS = { NIU: 'UN', ZZ: 'SERV', KGM: 'KG', MTR: 'M', BX: 'CAJA', PK: 'PQT' };
  const TRASLADO = { '01': 'Venta', '02': 'Compra', '04': 'Traslado entre establecimientos', '13': 'Otros', '14': 'Venta sujeta a confirmación' };

  const esc = (value) => GR.esc(value == null ? '' : value);
  const abs = (path) => new URL(GR.assetPath(path), location.href).href;
  const num = (value) => Number(value || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dmy = (value) => String(value || '').replace(/-/g, '/');
  const pad = (value) => String(value || '').padStart(8, '0');

  // ── Importe en letras: «TREINTA Y NUEVE CON 00/100 SOLES» ──
  const UNI = ['', 'UNO', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE',
    'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIUNO', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO',
    'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  const DEC = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const CEN = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  function under1000(n) {
    if (n === 100) return 'CIEN';
    const c = Math.floor(n / 100);
    const r = n % 100;
    const tail = r < 30 ? UNI[r] : DEC[Math.floor(r / 10)] + (r % 10 ? ' Y ' + UNI[r % 10] : '');
    return [CEN[c], tail].filter(Boolean).join(' ');
  }
  function words(n) {
    if (n === 0) return 'CERO';
    const parts = [];
    const millions = Math.floor(n / 1e6);
    const thousands = Math.floor((n % 1e6) / 1000);
    const rest = n % 1000;
    if (millions) parts.push(millions === 1 ? 'UN MILLÓN' : words(millions).replace(/UNO$/, 'UN') + ' MILLONES');
    if (thousands) parts.push(thousands === 1 ? 'MIL' : under1000(thousands).replace(/VEINTIUNO$/, 'VEINTIÚN').replace(/UNO$/, 'UN') + ' MIL');
    if (rest) parts.push(under1000(rest));
    return parts.join(' ');
  }
  GR.importeEnLetras = (amount) => {
    const cents = Math.round(Number(amount || 0) * 100);
    return `${words(Math.floor(cents / 100))} CON ${String(cents % 100).padStart(2, '0')}/100 SOLES`;
  };

  // QR de SUNAT con la misma cadena que usa Nubefact (cadena_para_codigo_qr). Va como imagen y no como SVG:
  // html2canvas (descarga en PDF) recortaba el SVG sin tamaño fijo y solo se veía una esquina ampliada.
  function qrImage(text) {
    if (!text || typeof window.qrcode !== 'function') return '';
    try {
      const qr = window.qrcode(0, 'Q');
      qr.addData(text, 'Byte');
      qr.make();
      const src = qr.createDataURL(6, 8); // 6 px por módulo y margen blanco para que se lea bien
      return `<img src="${src}" alt="Código QR del comprobante">`;
    } catch (error) {
      return '';
    }
  }

  function productFor(item) {
    const list = typeof GR.getProducts === 'function' ? GR.getProducts() : [];
    return list.find((p) => p.id === item.codigo) || list.find((p) => p.nombre === item.descripcion) || null;
  }

  function bankRows() {
    if (!EMISOR.cuentas.length) return '';
    return `<div class="banks">${EMISOR.cuentas.map((b) => `
      <div class="bank">
        <div class="bank-logo">${b.logo ? `<img src="${esc(abs(b.logo))}" alt="${esc(b.banco)}">` : `<span>${esc(b.banco)}</span>`}</div>
        <div class="bank-lines">${b.lineas.map((l) => `<div><em>${esc(l.moneda)}</em><span>Cta. Cte.: <b>${esc(l.cuenta)}</b></span><span>CCI: <b>${esc(l.cci)}</b></span></div>`).join('')}</div>
      </div>`).join('')}</div>`;
  }


  // ── Boleta simple: documento interno (no es comprobante electrónico, no va a SUNAT) ──
  function buildSimple(doc, opts = {}) {
    const cliente = doc.cliente || {};
    const docName = cliente.tipo === 'VARIOS' || !cliente.tipo ? 'DOC.' : cliente.tipo;
    const numero = `${doc.serie}-${doc.numero}`;
    const items = doc.items || [];
    const total = Number(doc.total || 0);
    // «CONTADO | Efectivo | US$ 1,093.84 (T.C. 3.474)»: lo último es el equivalente en dólares, si se pidió.
    const [, pago, usd] = String(doc.pago || '').match(/^(.*?)(?: \| (US\$ [\d,.]+ \(T\.C\. [\d.]+\)))?$/) || [, doc.pago, ''];
    const rows = items.map((item, index) => `<tr>
        <td class="c">${String(index + 1).padStart(2, '0')}</td>
        <td class="desc">${esc(item.descripcion)}</td>
        <td class="c">${esc(UNITS[item.unidad] || item.unidad || 'UN')}</td>
        <td class="r">${num(item.cantidad)}</td>
        <td class="r">${num(item.precio)}</td>
        <td class="r">${num(item.total != null ? item.total : Number(item.cantidad) * Number(item.precio))}</td>
      </tr>`).join('');
    return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${esc(EMISOR.ruc)}-BS-${esc(numero)}</title>
<style>
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #e9edf3; font: 11px/1.35 Arial, Helvetica, sans-serif; color: #1d2433; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .bar { position: sticky; top: 0; display: flex; gap: 8px; justify-content: center; padding: 10px; background: #13355f; }
  .bar button { border: 0; border-radius: 8px; padding: 8px 16px; font: 600 13px Arial; cursor: pointer; background: #fff; color: #13355f; }
  .page { position: relative; width: 194mm; min-height: 281mm; margin: 12px auto; padding: 0; background: #fff; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,.12); }
  @media print { body { background: #fff; } .bar { display: none; } .page { margin: 0; box-shadow: none; min-height: 276mm; } }
  .items tr, .bottom, .legal { break-inside: avoid; }
  .top { display: grid; grid-template-columns: 1.15fr 1.25fr 1fr; gap: 10px; align-items: center; padding: 4px 0 6px; }
  .brand img { width: 100%; max-width: 230px; display: block; }
  .tag { border: 1.5px solid #2a62a0; border-radius: 12px; padding: 7px 10px; text-align: center; font-style: italic; color: #24364f; }
  .tag p { margin: 0 0 6px; font-size: 10.5px; }
  .tag .brands { display: flex; gap: 12px; justify-content: center; align-items: center; } .tag .brands img { height: 20px; max-width: 70px; object-fit: contain; }
  .rucbox { border: 1.5px solid #8a94a6; padding: 10px 6px; text-align: center; }
  .rucbox div { font-size: 15px; }
  .rucbox b { display: block; margin: 7px 0; font-size: 15px; letter-spacing: .3px; }
  .rucbox .n { font-size: 16px; font-weight: 700; color: #13355f; }
  .line { display: grid; grid-template-columns: 1fr auto auto; border: 1px solid #b9c1ce; border-bottom: 0; }
  .line > div { padding: 5px 8px; }
  .line .who { font-style: italic; color: #24364f; }
  .line .k { border-left: 1px solid #b9c1ce; font-weight: 700; background: #f4f6fa; }
  .line .v { border-left: 1px solid #b9c1ce; min-width: 80px; text-align: center; }
  table { width: 100%; border-collapse: collapse; }
  .client th, .client td { border: 1px solid #b9c1ce; padding: 5px 8px; text-align: left; vertical-align: top; }
  .client th { width: 105px; background: #f4f6fa; white-space: nowrap; }
  .band { margin-top: 8px; }
  .band th { background: #2a62a0; color: #fff; padding: 6px; font-size: 10.5px; border: 1px solid #fff; }
  .band td { border: 1px solid #b9c1ce; padding: 6px; text-align: center; }
  .items { flex: 1; display: flex; flex-direction: column; margin-top: 8px; border: 1px solid #b9c1ce; }
  .items table { flex: 0 0 auto; }
  .items th { background: #2a62a0; color: #fff; padding: 6px 5px; font-size: 10px; text-align: center; }
  .items th:nth-child(2) { text-align: left; }
  .items td { padding: 5px 5px; border-bottom: 1px solid #c9d0db; vertical-align: top; }
  .items .desc { white-space: pre-line; }
  .items .c { text-align: center; } .items .r { text-align: right; white-space: nowrap; }
  .items .fill { flex: 1; }
  .son th, .son td { border: 1px solid #b9c1ce; border-top: 0; padding: 5px 8px; text-align: left; }
  .son th { width: 60px; background: #f4f6fa; }
  .bottom { display: grid; grid-template-columns: 1fr 200px; gap: 8px; margin-top: 8px; align-items: start; }
  .banks { display: grid; gap: 3px; }
  .bank { display: flex; align-items: center; gap: 12px; border: 2px solid #2a62a0; padding: 4px 10px; color: #13355f; font-size: 12px; }
  .bank-logo { flex: 0 0 96px; text-align: center; }
  .bank-logo img { height: 22px; max-width: 96px; object-fit: contain; }
  .bank-logo span { display: inline-block; font: italic 700 12px/1.1 Georgia, serif; color: #b91c1c; }
  .bank-lines { display: grid; gap: 2px; flex: 1; }
  .bank-lines div { display: grid; grid-template-columns: 58px 1fr 1.25fr; gap: 8px; }
  .bank-lines em { font-style: normal; font-weight: 700; }
  .totalbox { border: 1.5px solid #8a94a6; padding: 8px 10px; }
  .totalbox h4 { margin: 0 0 8px; text-align: center; font-size: 13px; color: #13355f; letter-spacing: .3px; }
  .totalbox div { display: flex; justify-content: space-between; align-items: baseline; font-size: 18px; font-weight: 700; color: #13355f; }
  .totalbox p { margin: 6px 0 0; text-align: right; font-size: 10.5px; color: #24364f; }
  .internal { margin: 4px 0 0; text-align: center; color: #5b6576; font-size: 9px; }
  .void { position: absolute; top: 40%; left: 0; right: 0; text-align: center; font: 700 90px Arial; color: rgba(200,30,30,.16); transform: rotate(-24deg); pointer-events: none; }
</style></head><body>
${opts.pdf ? '<style>body { background: #fff; } .page { margin: 0; box-shadow: none; min-height: 278mm; }</style>' : '<div class="bar"><button type="button" onclick="print()">Imprimir / Guardar PDF</button><button type="button" onclick="close()">Cerrar</button></div>'}
<div class="page">
  ${doc.estado === 'anulado' ? '<div class="void">ANULADO</div>' : ''}
  <div class="top">
    <div class="brand"><img src="${esc(abs(EMISOR.logo))}" alt="${esc(EMISOR.nombreComercial)}"></div>
    <div class="tag"><p>${esc(EMISOR.lema)}</p><div class="brands">${EMISOR.marcas.map((m) => `<img src="${esc(abs(m))}" alt="">`).join('')}</div></div>
    <div class="rucbox"><div>RUC: ${esc(EMISOR.ruc)}</div><b>BOLETA SIMPLE</b><div class="n">${esc(numero)}</div></div>
  </div>
  <div class="line">
    <div class="who">${esc(EMISOR.razonSocial)} · ${esc(EMISOR.direccion)} · ${esc(GR.EMPRESA.telefono)} · ${esc(EMISOR.correo)} · ${esc(EMISOR.web)}</div>
    <div class="k">Fecha</div><div class="v">${esc(dmy(doc.fecha))}</div>
  </div>
  <table class="client">
    <tr><th>Señor(es)</th><td>${esc(cliente.nombre || 'CLIENTES VARIOS')}</td><th>${esc(docName)}</th><td>${esc(cliente.tipo === 'VARIOS' ? '—' : cliente.numero || '—')}</td></tr>
    <tr><th>Dirección</th><td colspan="3">${esc(cliente.direccion || '—')}</td></tr>
  </table>
  <table class="band"><tr><th>Moneda</th><th>F. pago</th><th>Guía(s)</th><th>O/C</th></tr>
    <tr><td>Soles</td><td>${esc(pago || '—')}</td><td>${esc(doc.guias || '—')}</td><td>${esc(doc.orden_compra || '—')}</td></tr></table>
  <div class="items">
    <table>
      <thead><tr><th style="width:34px">ITEM</th><th>DESCRIPCIÓN</th><th style="width:40px">UM</th><th style="width:56px">CANT.</th><th style="width:70px">P/U</th><th style="width:80px">IMPORTE</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="fill"></div>
  </div>
  <table class="son"><tr><th>Son</th><td>${esc(GR.importeEnLetras(total))}</td></tr></table>
  <div class="bottom">${bankRows() || '<div></div>'}<div class="totalbox"><h4>TOTAL A PAGAR:</h4><div><span>S/</span><span>${num(total)}</span></div>${usd ? `<p>Equivale a ${esc(usd)}</p>` : ''}</div></div>
  <p class="internal">Documento interno de ${esc(EMISOR.nombreComercial)}. No es un comprobante de pago electrónico.</p>
</div>
${opts.pdf ? '' : `<script>
  window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 250); });
</script>`}
</body></html>`;
  }

  /** Cuentas de la cotización: las mismas del checkout (js/pagos-config.js), agrupadas por banco y con su titular. */
  function quoteBankRows() {
    const methods = ((window.GRINSER_PAGOS || {}).metodos || []).filter((m) => m.tipo === 'banco');
    const banks = new Map();
    methods.forEach((m) => (m.cuentas || []).forEach((c) => {
      if (!banks.has(c.banco)) banks.set(c.banco, { logo: c.logo, lineas: [] });
      banks.get(c.banco).lineas.push({ moneda: m.moneda === 'USD' ? 'DÓLARES' : 'SOLES', cuenta: c.cuenta, cci: c.cci });
    }));
    if (!banks.size) return bankRows();
    const holders = [...new Set(methods.map((m) => m.titular).filter(Boolean))].join(' / ');
    return `<div class="banks">${holders ? `<div class="holder">Titular: <b>${esc(holders)}</b></div>` : ''}${[...banks].map(([banco, b]) => `
      <div class="bank">
        <div class="bank-logo">${b.logo ? `<img src="${esc(abs(b.logo))}" alt="${esc(banco)}">` : `<span>${esc(banco)}</span>`}</div>
        <div class="bank-lines">${b.lineas.map((l) => `<div><em>${l.moneda}</em><span>Cta. Cte.: <b>${esc(l.cuenta)}</b></span><span>CCI: <b>${esc(l.cci)}</b></span></div>`).join('')}</div>
      </div>`).join('')}</div>`;
  }

  /** Descripción de una línea: 1.ª línea = título; «- Nombre: valor» = especificación; el resto, texto. */
  function quoteText(descripcion) {
    const [title, ...rest] = String(descripcion || '').split('\n');
    const specs = [];
    const notes = [];
    let heading = '';
    rest.forEach((line) => {
      const text = line.trim();
      if (!text) return;
      const spec = text.match(/^[-•*]\s*([^:]{1,60}):\s*(.+)$/);
      if (spec) { if (!/^garant[ií]a$/i.test(spec[1].trim())) specs.push([spec[1].trim(), spec[2].trim()]); } // la garantía no se imprime en la cotización
      else if (/:$/.test(text) && !specs.length) heading = text.slice(0, -1);
      else notes.push(text.replace(/^[-•*]\s*/, ''));
    });
    return { title: title.trim(), heading: heading || 'Especificaciones generales', specs, notes };
  }

  // ── Cotización: propuesta comercial (no es comprobante, no va a SUNAT) ──
  // Formato de propuesta de equipos: encabezado de la empresa, cliente y asesor, cada equipo con su foto y
  // su ficha, resumen de importes, condiciones comerciales, cuentas para el depósito y aceptación del cliente.
  function buildQuote(doc, opts = {}) {
    const cliente = doc.cliente || {};
    const vendedor = doc.vendedor || {};
    const usd = doc.moneda === 'USD';
    const symbol = usd ? 'US$' : 'S/';
    const money = (value) => `${symbol} ${num(value)}`;
    const docLabel = String(cliente.numero || '').length === 8 ? 'DNI' : 'RUC';
    const row = (label, value) => (value ? `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>` : '');
    const products = typeof GR.getProducts === 'function' ? GR.getProducts() : [];
    const renderItems = () => (doc.items || []).map((item, index) => {
      const { title, heading, specs, notes } = quoteText(item.descripcion);
      const [photo, ...more] = item.imagenes || [];
      const discount = Number(item.descuento) > 0;
      const toners = tonersFor(products.find((p) => p.id === item.productId));
      return `<section class="qitem${specs.length >= 10 ? ' long' : ''}">
        <header>
          <span class="n">${String(index + 1).padStart(2, '0')}</span>
          <h3>${esc(title)}</h3>
          <div class="price">
            <small>${num(item.cantidad)} ${esc(UNITS[item.unidad] || item.unidad || 'UN')} × ${discount ? `<s>${money(item.precio_lista)}</s> ` : ''}${money(item.precio)}${discount ? ` <em>-${Number(item.descuento)} %</em>` : ''}</small>
            <b>${money(item.total)}</b>
          </div>
        </header>
        <div class="body">
          <div class="info">
            ${notes.length ? `<p>${esc(notes.join('\n'))}</p>` : ''}
            ${specs.length ? `<h4>${esc(heading)}</h4><div class="specs">${specs.map(([name, value]) => `<div class="sr"><span>${esc(name)}</span><b>${esc(value)}</b></div>`).join('')}</div>` : ''}
          </div>
          ${photo || toners.length ? `<div class="visual">
            ${photo ? `<div class="photo"><img src="${esc(abs(photo))}" alt="" crossorigin="anonymous">${more.map((src) => `<img class="more" src="${esc(abs(src))}" alt="" crossorigin="anonymous">`).join('')}</div>` : ''}
            ${toners.length ? `<div class="toners">${tonerImages(toners).map((src) => `<img src="${esc(abs(src))}" alt="Tóner" crossorigin="anonymous">`).join('')}</div>` : ''}
          </div>` : ''}
        </div>
      </section>`;
    }).join('');
    // Tóner en cartucho del catálogo compatible con la copiadora (js/toner-compatible.js), en orden de color.
    const COLOR_ORDER = ['negro', 'cyan', 'cian', 'magenta', 'amarillo'];
    const colorRank = (p) => { const i = COLOR_ORDER.findIndex((c) => new RegExp(c, 'i').test(p.nombre)); return i < 0 ? 0 : i; };
    const tonersFor = (product) => {
      if (!product || product.categoria !== 'fotocopiadoras' || typeof GR.tonersCompatibles !== 'function') return [];
      const found = GR.tonersCompatibles(products, product.nombre);
      if (!found.exacto) return [];
      return products.filter((p) => found.modelos.has(p.id) && p.activo !== false && p.imagen
        && GR.specsOf(p).some((spec) => /^tipo de producto$/i.test(spec.nombre) && /cartucho/i.test(spec.valor)))
        .sort((a, b) => colorRank(a) - colorRank(b)).slice(0, 4);
    };
    // Cartuchos acostados, uno debajo de otro (como en las listas de precios). Juego de 4 colores: una sola foto.
    const TONER_HORIZONTAL = { 'img/toner/ricoh/6210d/6210d.webp': 'img/toner/ricoh/6210d/6210d-horizontal.webp' };
    // Juegos de 4 colores de Canon, por carpeta del tóner (fotos de las listas de precios de la empresa).
    const TONER_JUEGO = {
      'img/toner/canon/gpr58/': 'img/toner/canon/gpr58/gpr58-juego.webp',
      'img/toner/canon/gpr55/': 'img/toner/canon/gpr55/gpr55-juego.webp',
      'img/toner/canon/gpr53/': 'img/toner/canon/gpr55/gpr55-juego.webp',
    };
    const tonerImages = (toners) => {
      if (toners.length === 4 && /ricoh/i.test(toners[0].marca || '')) return ['img/toner/ricoh/juego-color-horizontal.webp'];
      const juego = toners.length === 4 && TONER_JUEGO[String(toners[0].imagen).replace(/[^/]+$/, '')];
      return juego ? [juego] : [...new Set(toners.map((t) => TONER_HORIZONTAL[t.imagen] || t.imagen))];
    };
    // Ficha técnica del fabricante (js/fichas-tecnicas.js): una página por hoja, después de la propuesta.
    const seen = new Set();
    const sheets = typeof GR.fichaTecnicaDe !== 'function' ? '' : (doc.items || []).map((item) => {
      const title = quoteText(item.descripcion).title;
      const product = products.find((p) => p.id === item.productId);
      const pages = product ? GR.fichaTecnicaDe(product) : GR.fichaTecnicaDe(title);
      if (!pages.length || seen.has(pages[0])) return '';
      seen.add(pages[0]);
      return pages.map((src, i) => `<section class="sheet">
        <div class="sheet-head"><span><b>Ficha técnica del fabricante</b> · ${esc(product ? product.nombre : title)}${pages.length > 1 ? ` (${i + 1}/${pages.length})` : ''}</span><span>${esc(doc.id)}</span></div>
        <img src="${esc(abs(src))}" alt="Ficha técnica de ${esc(title)}, página ${i + 1}" crossorigin="anonymous">
      </section>`).join('');
    }).join('');
    const terms = [['Tiempo de entrega', doc.entrega], ['Lugar de entrega', doc.lugar], ['Forma de pago', doc.pago],
      ['Validez de la oferta', doc.validez], ['Moneda', usd ? 'Dólares americanos (US$)' : 'Soles (S/)']];
    return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${esc(GR.nombreArchivoComprobante(doc).replace(/\.pdf$/, ''))}</title>
<style>
  /* Azul de la tienda (css/styles.css: --blue y --navy). Los tamaños van en em: el script del final
     achica la letra y pasa las fichas largas a dos columnas hasta que la propuesta entre en una hoja A4. */
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #e8eef5; font: 9.5px/1.35 Arial, Helvetica, sans-serif; color: #1f2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .bar { position: sticky; top: 0; z-index: 1; display: flex; gap: 8px; justify-content: center; padding: 10px; background: #0f2c4c; }
  .bar button { border: 0; border-radius: 8px; padding: 8px 16px; font: 600 13px Arial; cursor: pointer; background: #fff; color: #215f9a; }
  .page { width: 210mm; margin: 12px auto; padding: 8mm; background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,.12); font-size: 9.5px; }
  @media print { body { background: #fff; } .bar { display: none; } .page { width: auto; margin: 0; padding: 0; box-shadow: none; } }
  h2, h3, h4, p { margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  .head { display: flex; justify-content: space-between; align-items: stretch; gap: 1.4em; padding-bottom: .8em; border-bottom: 2px solid #215f9a; }
  .brand { display: flex; align-items: center; gap: 1.2em; min-width: 0; }
  .brand img { display: block; width: 15.5em; flex: none; }
  .brand p { color: #4b5563; font-size: .9em; line-height: 1.45; }
  .brand b { color: #0f2c4c; font-size: 1.1em; }
  .title { flex: none; min-width: 52mm; border-radius: 6px; overflow: hidden; border: 1px solid #215f9a; }
  .title h2 { padding: .3em .6em; background: #215f9a; color: #fff; font-size: 1.6em; letter-spacing: 2px; text-align: center; }
  .title table { font-size: .95em; }
  .title th { padding: .15em 1em; color: #6b7280; font-weight: 400; text-align: left; }
  .title td { padding: .15em 1em; font-weight: 700; color: #0f2c4c; text-align: right; }
  .title tr:first-child td { color: #215f9a; font-size: 1.15em; }
  .parties { display: grid; grid-template-columns: 1.4fr 1fr; gap: .8em; margin-top: .8em; }
  .card { border: 1px solid #d5e0ec; border-radius: 6px; padding: .55em .9em; }
  .card h4 { margin-bottom: .2em; color: #215f9a; font-size: .85em; letter-spacing: 1px; text-transform: uppercase; }
  .card .name { font-size: 1.1em; font-weight: 700; color: #0f2c4c; }
  .card th { width: 1%; padding: 0 .8em 0 0; color: #6b7280; font-weight: 400; text-align: left; white-space: nowrap; vertical-align: top; }
  .card td { padding: 0; overflow-wrap: anywhere; }
  .intro { margin: .6em 0 .4em; color: #4b5563; }
  .qitem { margin-top: .6em; border: 1px solid #d5e0ec; border-radius: 6px; overflow: hidden; break-inside: avoid; }
  .qitem header { display: flex; align-items: center; gap: .8em; padding: .45em .9em; background: #eaf2fa; border-bottom: 1px solid #d5e0ec; }
  .qitem .n { flex: 0 0 auto; padding: .1em .6em; border-radius: 4px; background: #215f9a; color: #fff; font-weight: 700; }
  .qitem h3 { flex: 1; font-size: 1.15em; color: #0f2c4c; }
  .qitem .price { text-align: right; white-space: nowrap; }
  .qitem .price small { display: block; color: #4b5563; font-size: .9em; }
  .qitem .price s { color: #9ca3af; } .qitem .price em { color: #b3261e; font-style: normal; font-weight: 700; }
  .qitem .price b { font-size: 1.25em; color: #215f9a; }
  .qitem .body { display: flex; gap: 1em; padding: .6em .9em; }
  .qitem .visual { flex: 0 0 44mm; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .6em; }
  .qitem .photo { width: 100%; }
  .qitem .photo img { display: block; max-width: 100%; max-height: 20em; margin: 0 auto; }
  .qitem .photo .more { max-height: 8em; margin-top: .4em; }
  .qitem .toners img { display: block; max-width: 34mm; max-height: 8em; margin: 0 auto .3em; }
  .qitem .info { flex: 1; min-width: 0; }
  .qitem .info p { margin-bottom: .4em; white-space: pre-line; overflow-wrap: anywhere; }
  .qitem h4 { margin-bottom: .3em; color: #215f9a; font-size: .85em; letter-spacing: 1px; text-transform: uppercase; }
  .specs { font-size: .95em; column-gap: 1.2em; }
  .sr { display: grid; grid-template-columns: 40% 1fr; gap: .7em; padding: .12em .7em; break-inside: avoid; }
  .sr:nth-child(odd) { background: #f3f7fb; }
  .sr span { color: #4b5563; }
  .sr b { color: #111827; overflow-wrap: anywhere; }
  .cols2 .qitem.long .specs { column-count: 2; }
  .cols2 .qitem.long .sr { grid-template-columns: 42% 1fr; gap: .5em; padding: .1em .5em; }
  .cols2 .qitem.long .visual { flex-basis: 34mm; }
  .cols2 .qitem.long .toners img { max-width: 28mm; max-height: 6em; }
  .cols2 .qitem.long .photo img { max-height: 15em; }
  .closing { break-inside: avoid; page-break-inside: avoid; }
  .sum { display: flex; justify-content: space-between; align-items: flex-end; gap: 1.4em; margin-top: .7em; }
  .sum p { flex: 1; color: #4b5563; font-size: .9em; }
  .sum p b { color: #0f2c4c; }
  .sum table { width: 62mm; flex: none; }
  .sum th, .sum td { padding: .15em .9em; text-align: right; } .sum th { text-align: left; font-weight: 400; color: #4b5563; }
  .sum .grand th, .sum .grand td { padding: .35em .9em; background: #215f9a; color: #fff; font-size: 1.2em; font-weight: 700; }
  .qbox { display: grid; grid-template-columns: 1fr 1.35fr; gap: .8em; margin-top: 1em; }
  .terms th { width: 1%; padding: .05em .8em .05em 0; color: #6b7280; font-weight: 400; text-align: left; white-space: nowrap; vertical-align: top; }
  .terms td { padding: .05em 0; font-weight: 700; }
  .terms .note { padding-top: .3em; font-weight: 400; white-space: pre-line; }
  .banks { display: grid; gap: .3em; }
  .holder { color: #4b5563; }
  .bank { display: flex; align-items: center; gap: .8em; }
  .bank-logo { flex: 0 0 6em; text-align: center; } .bank-logo img { max-height: 1.6em; max-width: 6em; }
  .bank-lines { display: grid; gap: 0; flex: 1; font-size: .9em; }
  .bank-lines div { display: grid; grid-template-columns: 5em 1fr 1.3fr; gap: .5em; white-space: nowrap; } .bank-lines em { font-style: normal; font-weight: 700; color: #215f9a; }
  .accept { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 5em; text-align: center; color: #4b5563; font-size: .9em; }
  .accept div { padding-top: .3em; border-top: 1px solid #9ca3af; }
  .foot { margin-top: 1.2em; padding: .5em .9em; border-radius: 6px; background: #0f2c4c; color: #fff; text-align: center; font-size: .9em; }
  .sheet { break-before: page; page-break-before: always; font-size: 9.5px; }
  .sheet-head { display: flex; justify-content: space-between; margin-bottom: 6px; padding: 5px 9px; border-radius: 6px; background: #eaf2fa; color: #215f9a; font-size: 9px; }
  .sheet img { display: block; max-width: 100%; max-height: 268mm; margin: 0 auto; }
  @media screen { .sheet { margin-top: 18px; padding-top: 14px; border-top: 2px dashed #c3d3e4; } }
</style></head><body>
${opts.pdf ? '<style>/* PDF descargado (html2pdf usa los estilos de pantalla): sin barra de desplazamiento, que corría la hoja a la derecha y la cortaba, y sin la separación punteada de las fichas, que las pasaba a una hoja más. */ html { overflow: hidden; } body { background: #fff; } .page { width: 194mm; margin: 0; padding: 0; box-shadow: none; } .sheet { margin-top: 0 !important; padding-top: 0 !important; border-top: 0 !important; }</style>' : '<div class="bar"><button type="button" onclick="print()">Imprimir / Guardar PDF</button><button type="button" onclick="close()">Cerrar</button></div>'}
<div class="page">
 <div class="proposal">
  <div class="head">
    <div class="brand"><img src="${esc(abs(EMISOR.logo))}" alt="${esc(EMISOR.nombreComercial)}">
      <p><b>${esc(EMISOR.razonSocial)}</b> · RUC ${esc(EMISOR.ruc)}<br>${esc(EMISOR.direccion)}<br>${esc(GR.EMPRESA.telefono || '986 385 044')} · ${esc(EMISOR.correo)} · ${esc(EMISOR.web)}</p></div>
    <div class="title"><h2>COTIZACIÓN</h2>
      <table><tr><th>N.°</th><td>${esc(doc.id)}</td></tr><tr><th>Fecha</th><td>${esc(String(doc.fecha || '').split('-').reverse().join('/'))}</td></tr>${doc.validez ? `<tr><th>Validez</th><td>${esc(doc.validez)}</td></tr>` : ''}</table></div>
  </div>
  <div class="parties">
    <div class="card"><h4>Cliente</h4><div class="name">${esc(cliente.nombre || 'Cliente')}</div>
      <table>${row(docLabel, cliente.numero)}${row('Dirección', cliente.direccion)}${row('Atención', cliente.atencion)}${row('Teléfono', cliente.telefono)}${row('Correo', cliente.email)}</table></div>
    <div class="card"><h4>Atendido por</h4><div class="name">${esc(vendedor.nombre || EMISOR.nombreComercial)}</div>
      <table>${row('Correo', vendedor.email)}${row('Teléfono', vendedor.telefono)}</table></div>
  </div>
  <p class="intro">${cliente.atencion ? `Estimado(a) ${esc(cliente.atencion)}:` : 'Estimados señores:'} le presentamos nuestra propuesta comercial.</p>
  ${renderItems()}
  <div class="closing">
  <div class="sum">
    <p>Son: <b>${esc(GR.importeEnLetras(doc.total).replace(/SOLES$/, usd ? 'DÓLARES AMERICANOS' : 'SOLES'))}</b><br>Los precios incluyen IGV.</p>
    <table><tr><th>Subtotal</th><td>${money(doc.subtotal)}</td></tr><tr><th>IGV (18 %)</th><td>${money(doc.igv)}</td></tr><tr class="grand"><th>TOTAL</th><td>${money(doc.total)}</td></tr></table>
  </div>
  <div class="qbox">
    <div class="card"><h4>Condiciones comerciales</h4>
      <table class="terms">${terms.filter(([, value]) => value).map(([label, value]) => `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`).join('')}${doc.nota ? `<tr><td colspan="2" class="note">${esc(doc.nota)}</td></tr>` : ''}</table></div>
    <div class="card"><h4>Cuentas para depósito o transferencia</h4>${quoteBankRows()}</div>
  </div>
  <div class="accept"><div>Aceptación del cliente (firma y sello)</div><div>Fecha</div></div>
  <div class="foot">Gracias por su preferencia · ${esc(EMISOR.lema)} · ${esc(EMISOR.web)}</div>
  </div>
 </div>
  ${sheets}
</div>
<script>
  // Ajuste a una hoja: prueba letra normal, más chica y fichas largas en dos columnas hasta que la
  // propuesta (sin las fichas técnicas) entre en el alto útil de una A4 (297 mm − 2 × 8 mm de margen).
  // Si ni así entra (muchos equipos), usa un tamaño legible y deja que siga en la hoja siguiente.
  function grFit() {
    var page = document.querySelector('.page'), proposal = document.querySelector('.proposal');
    var limit = 281 * 96 / 25.4 - 6;
    var steps = [[9.5, false], [9, false], [9, true], [8.5, true], [8, true]];
    for (var i = 0; i < steps.length; i++) {
      page.style.fontSize = steps[i][0] + 'px';
      page.classList.toggle('cols2', steps[i][1]);
      if (proposal.getBoundingClientRect().height <= limit) return;
    }
    page.style.fontSize = '9px';
    page.classList.add('cols2');
  }
  window.addEventListener('load', function () {
    try { grFit(); } finally { window.grFitted = true; }
    ${opts.pdf ? '' : 'setTimeout(function () { window.print(); }, 250);'}
  });
</script>
</body></html>`;
  }

  // opts.pdf: versión para generar el PDF (sin barra de botones ni diálogo de impresión).
  function build(doc, opts = {}) {
    if (doc.tipo === 'boleta_simple') return buildSimple(doc, opts);
    if (doc.tipo === 'cotizacion') return buildQuote(doc, opts);
    const p = doc.impresion || {};
    const tipo = doc.tipo;
    const isGuide = tipo === 'guia';
    const cliente = doc.cliente || {};
    const docName = cliente.tipo === 'VARIOS' || !cliente.tipo ? 'DOC.' : cliente.tipo;
    const items = (p.items && p.items.length ? p.items : (doc.items || []).map((i) => ({ ...i, unidad: 'NIU', total: Number(i.precio || 0) * Number(i.cantidad || 0) })));
    const numero = `${doc.serie}-${pad(doc.numero)}`;
    const emision = dmy(p.emision) || (doc.fecha ? new Date(doc.fecha).toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '');
    const g = p.guia || {};

    let band;
    if (isGuide) {
      band = [
        ['Fecha de traslado', dmy(g.fecha_de_inicio_de_traslado) || emision],
        ['Motivo de traslado', TRASLADO[g.motivo_de_traslado] || g.motivo_de_traslado || '—'],
        ['Modalidad', g.tipo_de_transporte === '02' ? 'Transporte privado' : 'Transporte público'],
        ['Peso bruto', g.peso_bruto_total ? `${num(g.peso_bruto_total)} kg` : '—'],
        ['N.º de bultos', g.numero_de_bultos || '—'],
      ];
    } else if (p.modifica) {
      band = [
        ['Documento que modifica', `${REF_TYPES[p.modifica.tipo] || 'Comprobante'} ${p.modifica.serie}-${pad(p.modifica.numero)}`],
        ['Motivo', p.modifica.motivo || '—'],
        ['Moneda', 'Soles'],
      ];
    } else {
      band = [
        ['Condición de pago', p.condicion || 'CONTADO'],
        ['Medio de pago', p.medio || '—'],
        ['Fecha de vencimiento', dmy(p.vencimiento) || '—'],
        ['Pedido / O.C.', doc.pedido || '—'],
        ['Moneda', 'Soles'],
      ];
    }

    const itemRows = items.map((item, index) => {
      const product = productFor(item);
      const image = product && product.imagen ? `<img src="${esc(abs(product.imagen))}" alt="">` : '';
      return `<tr>
        <td class="c">${index + 1}</td>
        <td><b>${esc(item.descripcion)}</b></td>
        <td class="img">${image}</td>
        <td class="c">${esc((product && product.marca) || '')}</td>
        <td class="c">${esc(UNITS[item.unidad] || item.unidad || 'UN')}</td>
        <td class="r">${num(item.cantidad)}</td>
        ${isGuide ? '' : `<td class="r">${num(item.precio)}</td><td class="r">${num(item.total)}</td>`}
      </tr>`;
    }).join('');

    const guideBlock = isGuide ? `
      <div class="pts">
        <div><h4>Punto de partida</h4><p>${esc(g.punto_de_partida_direccion || '—')}</p><small>Ubigeo ${esc(g.punto_de_partida_ubigeo || '—')}</small></div>
        <div><h4>Punto de llegada</h4><p>${esc(g.punto_de_llegada_direccion || '—')}</p><small>Ubigeo ${esc(g.punto_de_llegada_ubigeo || '—')}</small></div>
        <div><h4>Transporte</h4>${g.tipo_de_transporte === '02' && !g.transportista_placa_numero
          ? '<p>Vehículo menor (auto o moto)</p><small>Categoría M1 o L</small>'
          : g.tipo_de_transporte === '02'
          ? `<p>Vehículo: <b>${esc(g.transportista_placa_numero || '—')}</b></p><small>Conductor: ${esc([g.conductor_nombre, g.conductor_apellidos].filter(Boolean).join(' ') || '—')} · DNI ${esc(g.conductor_documento_numero || '—')} · Lic. ${esc(g.conductor_numero_licencia || '—')}</small>`
          : `<p>${esc(g.transportista_denominacion || '—')}</p><small>RUC ${esc(g.transportista_documento_numero || '—')}</small>`}</div>
      </div>` : '';

    const pendiente = Number(p.pendiente || 0);
    const totals = isGuide ? '' : `
      <table class="totals">
        <tr><th>OP. GRAVADA</th><td>S/</td><td>${num(p.gravada != null ? p.gravada : doc.total / 1.18)}</td></tr>
        <tr><th>IGV 18 %</th><td>S/</td><td>${num(p.igv != null ? p.igv : doc.total - doc.total / 1.18)}</td></tr>
        <tr class="grand"><th>TOTAL</th><td>S/</td><td>${num(doc.total)}</td></tr>
        ${pendiente > 0 ? `<tr class="due"><th>NETO PENDIENTE</th><td>S/</td><td>${num(pendiente)}</td></tr>` : ''}
      </table>`;

    const cuotas = (p.cuotas || []).length ? `<tr><th>Cuotas</th><td colspan="3">${p.cuotas.map((c) => `Cuota ${esc(c.cuota)}: S/ ${num(c.importe)} — vence ${esc(dmy(c.fecha_de_pago))}`).join(' · ')}</td></tr>` : '';
    const qr = qrImage(doc.qr);

    return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${esc(EMISOR.ruc)}-${SUNAT_CODES[tipo] || ''}-${esc(numero)}</title>
<style>
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #e9edf3; font: 11px/1.35 Arial, Helvetica, sans-serif; color: #1d2433; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .bar { position: sticky; top: 0; display: flex; gap: 8px; justify-content: center; padding: 10px; background: #13355f; }
  .bar button { border: 0; border-radius: 8px; padding: 8px 16px; font: 600 13px Arial; cursor: pointer; background: #fff; color: #13355f; }
  .page { width: 194mm; min-height: 281mm; margin: 12px auto; padding: 0; background: #fff; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,.12); }
  @media print { body { background: #fff; } .bar { display: none; } .page { margin: 0; box-shadow: none; min-height: 276mm; } }
  .items tr, .notes, .bottom, .legal, .pts { break-inside: avoid; }
  .top { display: grid; grid-template-columns: 1.15fr 1.25fr 1fr; gap: 10px; align-items: center; padding: 4px 0 6px; }
  .brand img { width: 100%; max-width: 230px; display: block; }
  .tag { border: 1.5px solid #2a62a0; border-radius: 12px; padding: 7px 10px; text-align: center; font-style: italic; color: #24364f; }
  .tag p { margin: 0 0 6px; font-size: 10.5px; }
  .tag .brands { display: flex; gap: 8px; justify-content: center; align-items: center; }
  .tag .brands { gap: 12px; } .tag .brands img { height: 20px; max-width: 70px; object-fit: contain; }
  .rucbox { border: 1.5px solid #8a94a6; padding: 10px 6px; text-align: center; }
  .rucbox div { font-size: 15px; }
  .rucbox b { display: block; margin: 7px 0; font-size: 13.5px; letter-spacing: .2px; }
  .rucbox .n { font-size: 16px; font-weight: 700; color: #13355f; }
  .line { display: grid; grid-template-columns: 1fr auto auto; border: 1px solid #b9c1ce; border-bottom: 0; }
  .line > div { padding: 5px 8px; }
  .line .who { font-style: italic; color: #24364f; }
  .line .k { border-left: 1px solid #b9c1ce; font-weight: 700; background: #f4f6fa; }
  .line .v { border-left: 1px solid #b9c1ce; min-width: 80px; text-align: center; }
  table { width: 100%; border-collapse: collapse; }
  .client th, .client td { border: 1px solid #b9c1ce; padding: 5px 8px; text-align: left; vertical-align: top; }
  .client th { width: 105px; background: #f4f6fa; white-space: nowrap; }
  .band { margin-top: 8px; }
  .band th { background: #2a62a0; color: #fff; padding: 6px; font-size: 10.5px; border: 1px solid #fff; }
  .band td { border: 1px solid #b9c1ce; padding: 6px; text-align: center; }
  .pts { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 8px; }
  .pts div { border: 1px solid #b9c1ce; padding: 6px 8px; }
  .pts h4 { margin: 0 0 3px; font-size: 10px; text-transform: uppercase; color: #2a62a0; }
  .pts p { margin: 0 0 2px; } .pts small { color: #5b6576; }
  .items { flex: 1; display: flex; flex-direction: column; margin-top: 8px; border: 1px solid #b9c1ce; }
  .items table { flex: 0 0 auto; }
  .items th { background: #2a62a0; color: #fff; padding: 6px 5px; font-size: 10px; text-align: center; }
  .items th:nth-child(2) { text-align: left; }
  .items td { padding: 5px 5px; border-bottom: 1px solid #c9d0db; vertical-align: top; }
  .items .c { text-align: center; } .items .r { text-align: right; white-space: nowrap; }
  .items .img { width: 64px; text-align: center; } .items .img img { max-width: 50px; max-height: 34px; object-fit: contain; display: block; margin: 0 auto; }
  .items .fill { flex: 1; }
  .notes th, .notes td { border: 1px solid #b9c1ce; border-top: 0; padding: 5px 8px; text-align: left; }
  .notes th { width: 60px; background: #f4f6fa; }
  .bottom { display: grid; grid-template-columns: 1fr 200px; gap: 8px; margin-top: 8px; align-items: start; }
  .banks { display: grid; gap: 3px; }
  .bank { display: flex; align-items: center; gap: 12px; border: 2px solid #2a62a0; padding: 4px 10px; color: #13355f; font-size: 12px; }
  .bank-logo { flex: 0 0 96px; text-align: center; }
  .bank-logo img { height: 22px; max-width: 96px; object-fit: contain; }
  .bank-logo span { display: inline-block; font: italic 700 12px/1.1 Georgia, serif; color: #b91c1c; }
  .bank-lines { display: grid; gap: 2px; flex: 1; }
  .bank-lines div { display: grid; grid-template-columns: 58px 1fr 1.25fr; gap: 8px; }
  .bank-lines em { font-style: normal; font-weight: 700; }
  .totals th, .totals td { border: 1px solid #b9c1ce; padding: 5px 7px; }
  .totals th { text-align: left; background: #f4f6fa; font-size: 10.5px; }
  .totals td:last-child { text-align: right; font-weight: 700; min-width: 80px; }
  .totals .grand th, .totals .grand td { background: #13355f; color: #fff; font-size: 12.5px; }
  .totals .due td:last-child { color: #b45309; }
  .legal { display: flex; gap: 12px; align-items: center; margin-top: 8px; padding-top: 8px; border-top: 1px solid #b9c1ce; color: #3b4556; font-size: 9.5px; }
  .legal .qr { width: 52mm; flex: 0 0 auto; text-align: center; } .legal .qr img { display: block; width: 26mm; height: 26mm; margin: 0 auto; image-rendering: pixelated; }
  .legal .qr small { display: block; margin-top: 2px; font-size: 7px; overflow-wrap: anywhere; }
  .legal-text { flex: 1; text-align: center; }
  .legal p { margin: 0 0 2px; } .legal b { color: #1d2433; }
  .void { position: fixed; top: 40%; left: 0; right: 0; text-align: center; font: 700 90px Arial; color: rgba(200,30,30,.16); transform: rotate(-24deg); pointer-events: none; }
</style></head><body>
${opts.pdf ? '<style>body { background: #fff; } .page { margin: 0; box-shadow: none; min-height: 278mm; }</style>' : '<div class="bar"><button type="button" onclick="print()">Imprimir / Guardar PDF</button><button type="button" onclick="close()">Cerrar</button></div>'}
<div class="page">
  ${doc.estado === 'anulada' ? '<div class="void">ANULADO</div>' : ''}
  <div class="top">
    <div class="brand"><img src="${esc(abs(EMISOR.logo))}" alt="${esc(EMISOR.nombreComercial)}"></div>
    <div class="tag"><p>${esc(EMISOR.lema)}</p><div class="brands">${EMISOR.marcas.map((m) => `<img src="${esc(abs(m))}" alt="">`).join('')}</div></div>
    <div class="rucbox"><div>RUC: ${esc(EMISOR.ruc)}</div><b>${esc(TITLES[tipo] || 'COMPROBANTE')}</b><div class="n">${esc(numero)}</div></div>
  </div>
  <div class="line">
    <div class="who">${esc(EMISOR.razonSocial)} · ${esc(EMISOR.direccion)} · ${esc(GR.EMPRESA.telefono)} · ${esc(EMISOR.correo)} · ${esc(EMISOR.web)}</div>
    <div class="k">Fecha de emisión</div><div class="v">${esc(emision)}</div>
  </div>
  <table class="client">
    <tr><th>${isGuide ? 'Destinatario' : 'Señor(es)'}</th><td>${esc(cliente.nombre || 'CLIENTES VARIOS')}</td><th>${esc(docName)}</th><td>${esc(cliente.tipo === 'VARIOS' ? '—' : cliente.numero || '—')}</td></tr>
    <tr><th>Dirección</th><td colspan="3">${esc(cliente.direccion || '—')}</td></tr>
    ${p.email ? `<tr><th>Correo cliente</th><td colspan="3">${esc(p.email)}</td></tr>` : ''}
  </table>
  <table class="band"><tr>${band.map(([k]) => `<th>${esc(k)}</th>`).join('')}</tr><tr>${band.map(([, v]) => `<td>${esc(v)}</td>`).join('')}</tr></table>
  ${guideBlock}
  <div class="items">
    <table>
      <thead><tr><th style="width:34px">ITEM</th><th>${isGuide ? 'DESCRIPCIÓN' : 'PRODUCTO'}</th><th>IMAGEN</th><th style="width:70px">MARCA</th><th style="width:40px">UM</th><th style="width:56px">CANT.</th>${isGuide ? '' : '<th style="width:64px">PRECIO</th><th style="width:72px">TOTAL</th>'}</tr></thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div class="fill"></div>
  </div>
  <table class="notes">
    ${p.observaciones ? `<tr><th>Nota</th><td colspan="3">${esc(p.observaciones)}</td></tr>` : ''}
    ${isGuide ? '' : `<tr><th>Son</th><td colspan="3">${esc(GR.importeEnLetras(doc.total))}</td></tr>`}
    ${cuotas}
  </table>
  ${isGuide ? '' : `<div class="bottom">${bankRows() || '<div></div>'}${totals}</div>`}
  <div class="legal">
    ${qr || doc.hash ? `<div class="qr">${qr}${doc.hash ? `<small>${esc(doc.hash)}</small>` : ''}</div>` : ''}
    <div class="legal-text">
      <p><b>Representación impresa de la ${esc((TITLES[tipo] || 'COMPROBANTE ELECTRÓNICO').toLowerCase())}</b>. ${esc(EMISOR.razonSocial)} — RUC ${esc(EMISOR.ruc)}.</p>
    </div>
  </div>
</div>
${opts.pdf ? '' : `<script>
  // Espera a que carguen las imágenes y abre el diálogo de impresión.
  window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 250); });
</script>`}
</body></html>`;
  }

  GR.comprobanteHtml = build;

  // ── Descargar el comprobante en PDF (mismo diseño, sin abrir la ventana de impresión) ──
  // html2pdf.js (html2canvas + jsPDF) se carga dentro de un iframe oculto solo cuando se usa.
  const HTML2PDF_URL = 'https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.2/dist/html2pdf.bundle.min.js';
  // Huella del archivo (SRI): si el CDN entrega otro código, el navegador no lo ejecuta.
  const HTML2PDF_SRI = 'sha384-aBc0BOllaGWrQx51DYt978St/L7B+21jzNGc4N/jnGD0NxGwj8S/ftRgW0AkXIak';

  /**
   * Nombre del archivo PDF:
   *  · Cliente con DNI → «B00145_77231344.pdf» (número del comprobante sin guion + DNI).
   *  · Cliente con RUC → «F0012232_MARS.A.C.pdf» (número + razón social sin espacios ni tildes).
   *  · Clientes varios (sin documento) → «BoletadeVenta_GRINSER.pdf», «FACTURA_GRINSER.pdf», «GUIA_GRINSER.pdf»…
   */
  const GENERIC_PDF_NAMES = {
    boleta: 'BoletadeVenta_GRINSER', factura: 'FACTURA_GRINSER', guia: 'GUIA_GRINSER',
    nota_credito: 'NotadeCredito_GRINSER', nota_debito: 'NotadeDebito_GRINSER', boleta_simple: 'BoletaSimple_GRINSER',
  };
  GR.nombreArchivoComprobante = (doc) => {
    // «COT-001-CLIENTE OCASIONAL.pdf»
    if (doc.tipo === 'cotizacion') return `${`${doc.id}-${doc.cliente.nombre}`.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().replace(/\.+$/, '').slice(0, 100)}.pdf`;
    const id = String(doc.id || `${doc.serie}-${doc.numero}`).replace(/[^A-Za-z0-9]/g, '');
    const cliente = doc.cliente || {};
    const numero = String(cliente.numero || '').replace(/\D/g, '');
    const generic = `${GENERIC_PDF_NAMES[doc.tipo] || 'COMPROBANTE_GRINSER'}.pdf`;
    if (cliente.tipo === 'VARIOS' || !numero) return generic;
    if (cliente.tipo === 'RUC' || numero.length === 11) {
      const razon = String(cliente.nombre || '')
        .normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
        .replace(/[\\/:*?"<>|\s]+/g, '').replace(/^\.+|\.+$/g, '').slice(0, 80);
      return `${id}_${razon || numero}.pdf`;
    }
    return `${id}_${numero}.pdf`;
  };

  function renderPdfFrame(doc) {
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden;';
      document.body.appendChild(frame);
      const fdoc = frame.contentDocument;
      fdoc.open();
      fdoc.write(build(doc, { pdf: true }).replace('</body>', `<script src="${HTML2PDF_URL}" integrity="${HTML2PDF_SRI}" crossorigin="anonymous"><\/script></body>`));
      fdoc.close();
      const started = Date.now();
      (function wait() {
        const win = frame.contentWindow;
        const images = [...fdoc.images];
        if (win && win.html2pdf && fdoc.readyState === 'complete' && images.every((img) => img.complete) && (doc.tipo !== 'cotizacion' || win.grFitted)) return resolve(frame);
        if (Date.now() - started > 25000) {
          frame.remove();
          return reject(new Error(win && win.html2pdf ? 'Las imágenes del comprobante tardaron demasiado.' : 'No se pudo cargar el generador de PDF. Revisa tu conexión.'));
        }
        setTimeout(wait, 150);
      })();
    });
  }

  /** Genera el PDF y lo descarga. Devuelve el nombre del archivo. */
  GR.descargarComprobantePdf = async (doc) => {
    warnUnsent(doc);
    const frame = await renderPdfFrame(doc);
    try {
      const win = frame.contentWindow;
      const blob = await win.html2pdf().set({
        margin: 8,
        // La cotización lleva las fichas técnicas (letra muy pequeña): se renderiza con más resolución.
        image: { type: 'jpeg', quality: doc.tipo === 'cotizacion' ? 0.97 : 0.95 },
        html2canvas: { scale: doc.tipo === 'cotizacion' ? 3 : 2, useCORS: true, backgroundColor: '#ffffff', logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.items tr', '.notes', '.bottom', '.legal', '.pts', '.qitem', '.sum', '.qbox', '.accept', '.closing'] },
      }).from(win.document.querySelector('.page')).outputPdf('blob');
      const filename = GR.nombreArchivoComprobante(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return filename;
    } finally {
      frame.remove();
    }
  };
  // La hoja no lleva avisos: si aún no se envió a SUNAT, se avisa solo en el panel.
  function warnUnsent(doc) {
    if (doc.estado === 'por_enviar') GR.toast(`${doc.id} aún no se envió a SUNAT: no tiene validez hasta que se envíe.`, 'error');
  }
  GR.imprimirComprobante = (doc) => {
    warnUnsent(doc);
    const win = window.open('', '_blank');
    if (!win) { GR.toast('Permite las ventanas emergentes para imprimir el comprobante.', 'error'); return; }
    win.document.open();
    win.document.write(build(doc));
    win.document.close();
  };
})();
