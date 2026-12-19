'use strict';
// Grinser · panel de empresa: agrega al catálogo los repuestos de la lista de precios.
// Los datos se eligen desde tu computadora (datos-privados/repuestos-2025.json): ese archivo trae los precios
// de técnico y NO debe publicarse ni subirse a GitHub. Aquí solo está el código que lo lee.
// Se puede repetir sin duplicar: cada repuesto tiene un id fijo y los que ya existen no se tocan.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const CATEGORY = 'repuestos';
  const state = { data: null, plan: null, saving: false };

  function readFile(text) {
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('El archivo no es válido. Elige repuestos-2025.json.'); }
    if (!data || data.tipo !== 'grinser-repuestos' || !Array.isArray(data.productos)) {
      throw new Error('Ese archivo no es la lista de repuestos. Elige repuestos-2025.json.');
    }
    const ids = new Set();
    data.productos.forEach((item) => {
      if (!/^rep-[a-z0-9-]+$/.test(item.id) || ids.has(item.id) || !item.nombre || !(item.precio > 0) || !(item.precio_especial > 0)) {
        throw new Error(`El repuesto «${item.nombre || item.id}» tiene datos incompletos o repetidos.`);
      }
      ids.add(item.id);
    });
    return data;
  }

  /** Qué se agrega y qué fotos se reubican, comparando con el catálogo actual. */
  function buildPlan(data, products) {
    const ids = new Set(products.map((product) => product.id));
    const moves = new Map((data.mover || []).map((move) => [move.id, move]));
    return {
      nuevos: data.productos.filter((item) => !ids.has(item.id)),
      existentes: data.productos.filter((item) => ids.has(item.id)).length,
      mover: products.filter((product) => moves.has(product.id) && product.imagen === moves.get(product.id).de)
        .map((product) => moves.get(product.id)),
    };
  }

  function applyPlan(plan, products, { stock, activo }) {
    const moves = new Map(plan.mover.map((move) => [move.id, move]));
    const ids = new Set(products.map((product) => product.id));
    return [
      ...products.map((product) => {
        const move = moves.get(product.id);
        return move && product.imagen === move.de ? { ...product, imagen: move.a } : product;
      }),
      ...plan.nuevos.filter((item) => !ids.has(item.id)).map((item) => ({
        id: item.id, nombre: item.nombre, categoria: CATEGORY, marca: item.marca,
        precio: item.precio, precio_oferta: null, stock, descripcion: '', imagen: item.imagen || '', activo,
        sku: '', imagenes: [], especificaciones: item.especificaciones || [], garantia: '',
        ...GR.camposPrecioEspecial(item.precio_especial),
      })),
    ];
  }

  /** Las fotos deben estar publicadas antes de guardar; si no, la tienda mostraría imágenes rotas. */
  async function missingImages(plan) {
    const paths = [...new Set([...plan.nuevos.map((item) => item.imagen), ...plan.mover.map((move) => move.a)].filter(Boolean))];
    const missing = [];
    let next = 0;
    const worker = async () => {
      while (next < paths.length) {
        const path = paths[next];
        next += 1;
        try {
          const response = await fetch(GR.assetPath(path), { method: 'HEAD', cache: 'no-cache' });
          if (!response.ok || !/^image\//.test(response.headers.get('content-type') || '')) missing.push(path);
        } catch { missing.push(path); }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    return missing;
  }

  function createView() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.id = 'p-repuestos';
    button.title = 'Agrega al catálogo los repuestos de la lista de precios (repuestos-2025.json)';
    button.innerHTML = `${GR.icon('wrench', 16)} Cargar repuestos`;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.id = 'p-repuestos-file';
    $('#p-import').after(button, input);

    const dialog = document.createElement('dialog');
    dialog.id = 'rep-dialog';
    dialog.className = 'dlg imp-dialog';
    dialog.setAttribute('aria-labelledby', 'rep-title');
    dialog.innerHTML = `
      <form method="dialog" id="rep-form" novalidate>
        <header class="dlg-head"><h2 id="rep-title">Cargar repuestos</h2><button type="button" class="icon-btn" data-rep-close aria-label="Cerrar">${GR.icon('x', 18)}</button></header>
        <div class="dlg-body imp-body">
          <div class="imp-summary" id="rep-summary"></div>
          <div class="imp-row"><label>Stock inicial de cada repuesto nuevo<input id="rep-stock" type="number" min="0" step="1" value="0"></label></div>
          <p class="muted imp-hint">La lista de precios no trae cantidades. Con 0 se muestran como «Agotado» y no se pueden comprar hasta que pongas el stock real.</p>
          <label class="check"><input id="rep-active" type="checkbox" checked> Mostrarlos en la tienda</label>
          <div class="table-wrap imp-table-wrap"><table class="table" id="rep-table"></table></div>
          <details class="imp-skipped" id="rep-skipped-wrap"><summary id="rep-skipped-title"></summary><ul id="rep-skipped"></ul></details>
          <p class="err" id="rep-err" role="alert" hidden></p>
        </div>
        <footer class="dlg-foot"><button type="button" class="btn" data-rep-close>Cancelar</button><button type="submit" class="btn btn-primary" id="rep-apply"></button></footer>
      </form>`;
    document.body.append(dialog);

    button.addEventListener('click', () => input.click());
    input.addEventListener('change', () => openFile(input.files[0]));
    dialog.querySelectorAll('[data-rep-close]').forEach((element) => element.addEventListener('click', () => { if (!state.saving) dialog.close(); }));
    dialog.addEventListener('cancel', (event) => { if (state.saving) event.preventDefault(); });
    $('#rep-form').addEventListener('submit', (event) => { event.preventDefault(); save(); });
  }

  function setBusy(busy, text) {
    state.saving = busy;
    const count = state.plan.nuevos.length;
    const button = $('#rep-apply');
    button.disabled = busy || !(count || state.plan.mover.length);
    button.innerHTML = busy ? `<span class="spinner" aria-hidden="true"></span> ${text}` : `${GR.icon('check', 17)} Agregar ${count} repuestos`;
    document.querySelectorAll('[data-rep-close]').forEach((element) => { element.disabled = busy; });
  }

  function render() {
    const { nuevos, existentes } = state.plan;
    const skipped = state.data.omitidos || [];
    const withoutPhoto = nuevos.filter((item) => !item.imagen).length;
    $('#rep-summary').innerHTML = `
      <div class="is-ok"><b>${nuevos.length}</b><small>repuestos nuevos</small></div>
      <div><b>${existentes}</b><small>ya cargados (no cambian)</small></div>
      <div class="${withoutPhoto ? 'is-warn' : ''}"><b>${withoutPhoto}</b><small>nuevos sin foto</small></div>
      <div><b>${skipped.length}</b><small>filas omitidas</small></div>`;
    $('#rep-table').innerHTML = `<thead><tr><th>Repuesto</th><th>Marca</th><th class="num">Precio</th><th class="num">Téc./Dist.</th></tr></thead><tbody>${nuevos.map((item) => `
      <tr><td>${GR.esc(item.nombre)}${item.imagen ? '' : ' <small class="muted">(sin foto)</small>'}</td><td>${GR.esc(item.marca)}</td><td class="num">${GR.money(item.precio)}</td><td class="num">${GR.money(item.precio_especial)}</td></tr>`).join('')}</tbody>`;
    $('#rep-skipped-wrap').hidden = !skipped.length;
    $('#rep-skipped-title').textContent = `Ver ${skipped.length} filas de la lista que no se cargan`;
    $('#rep-skipped').innerHTML = skipped.map((item) => `<li><small>${GR.esc(item.lista)} N° ${GR.esc(item.n)}</small> <b>${GR.esc(item.nombre)}</b> — ${GR.esc(item.motivo)}</li>`).join('');
    $('#rep-err').hidden = true;
    setBusy(false);
  }

  async function openFile(file) {
    if (!file) return;
    try {
      if (!GR.adminCatalog.canEdit()) throw new Error('No hay conexión con Google Sheets. Recarga el panel e inténtalo de nuevo.');
      // Sin la sesión de administrador, el panel no recibe los precios de técnico y no se deben guardar a ciegas.
      if (!GR.rolePricesEditable()) throw new Error('Cierra sesión y vuelve a ingresar al panel: hace falta para guardar los precios de técnico.');
      if (!GR.CATEGORIAS.some((category) => category.id === CATEGORY)) throw new Error('Falta la categoría «Repuestos».');
      state.data = readFile(await file.text());
      state.plan = buildPlan(state.data, GR.adminCatalog.products());
      render();
      $('#rep-dialog').showModal();
    } catch (error) {
      GR.toast(error.message, 'error');
    } finally {
      $('#p-repuestos-file').value = '';
    }
  }

  async function save() {
    if (state.saving) return;
    const fail = (message) => { $('#rep-err').textContent = message; $('#rep-err').hidden = false; setBusy(false); };
    const raw = $('#rep-stock').value.trim();
    const stock = Number(raw);
    if (raw === '' || !Number.isInteger(stock) || stock < 0) return fail('El stock debe ser un número entero de 0 o más.');
    $('#rep-err').hidden = true;
    setBusy(true, 'Revisando fotos…');
    try {
      const missing = await missingImages(state.plan);
      if (missing.length) return fail(`Faltan ${missing.length} fotos en el sitio (por ejemplo, ${missing[0]}). Publica primero la carpeta img/repuestos y vuelve a intentarlo.`);
      setBusy(true, 'Guardando…');
      // Se parte del catálogo actual del panel por si cambió mientras se revisaba la lista.
      const next = applyPlan(state.plan, GR.adminCatalog.products(), { stock, activo: $('#rep-active').checked });
      await GR.adminCatalog.save(next);
      const count = state.plan.nuevos.length;
      setBusy(false);
      $('#rep-dialog').close();
      GR.toast(`Se agregaron ${count} repuestos al catálogo.`);
    } catch (error) {
      fail(`No se guardaron los repuestos: ${error.message}`);
    }
  }

  GR.importRepuestos = { readFile, buildPlan, applyPlan };
  document.addEventListener('DOMContentLoaded', () => { if ($('#p-import')) createView(); });
})();
