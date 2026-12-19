'use strict';
// Grinser · panel de empresa: cambiar el stock de muchos productos a la vez y guardar una sola vez.
// Se filtra la lista, se escribe el stock de cada fila (o el mismo para todas las mostradas) y se guarda.
// Solo se modifica el stock de las filas cambiadas; el resto del catálogo queda igual.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const MAX_STOCK = 100000;
  const drafts = new Map(); // id → texto escrito
  let products = [];
  let saving = false;

  const plain = (value) => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const parse = (text) => (/^\d+$/.test(text) && Number(text) <= MAX_STOCK ? Number(text) : null);

  function visible() {
    const words = plain($('#sl-q').value).split(/\s+/).filter(Boolean);
    const category = $('#sl-cat').value;
    const brand = $('#sl-brand').value;
    const onlyZero = $('#sl-zero').checked;
    return products.filter((product) => (!category || product.categoria === category) && (!brand || product.marca === brand)
      && (!onlyZero || !(product.stock > 0))
      && words.every((word) => plain(`${product.nombre} ${product.sku || ''} ${product.marca}`).includes(word)));
  }

  /** Filas con un stock distinto al actual. `invalid` son las que no tienen un número entero válido. */
  function changes() {
    const valid = [];
    const invalid = [];
    products.forEach((product) => {
      if (!drafts.has(product.id)) return;
      const text = drafts.get(product.id).trim();
      const stock = parse(text);
      if (stock === null) invalid.push(product);
      else if (stock !== product.stock) valid.push({ id: product.id, stock });
    });
    return { valid, invalid };
  }

  function renderFoot() {
    const { valid, invalid } = changes();
    const button = $('#sl-save');
    button.disabled = saving || !valid.length || invalid.length > 0;
    button.innerHTML = saving ? '<span class="spinner" aria-hidden="true"></span> Guardando…'
      : `${GR.icon('check', 17)} Guardar ${valid.length} cambio${valid.length === 1 ? '' : 's'}`;
    $('#sl-err').hidden = !invalid.length;
    if (invalid.length) $('#sl-err').textContent = `Escribe un número entero de 0 o más en: ${invalid.slice(0, 3).map((product) => product.nombre).join(', ')}${invalid.length > 3 ? ` y ${invalid.length - 3} más` : ''}.`;
    document.querySelectorAll('#sl-dialog [data-sl-close], #sl-dialog input, #sl-dialog select, #sl-fill').forEach((element) => { element.disabled = saving; });
  }

  function renderTable() {
    const list = visible();
    $('#sl-count').textContent = `${list.length} producto${list.length === 1 ? '' : 's'} en la lista`;
    $('#sl-fill').textContent = `Poner a los ${list.length} de la lista`;
    $('#sl-table').innerHTML = `<thead><tr><th>Producto</th><th class="num">Actual</th><th class="num">Stock nuevo</th></tr></thead><tbody>${list.map((product) => `
      <tr><td><b>${GR.esc(product.nombre)}</b><br><small class="muted">${GR.esc(product.sku || 'sin SKU')} · ${GR.esc(product.marca)}</small></td>
        <td class="num">${GR.esc(product.stock)}</td>
        <td class="num"><input class="sl-input" type="number" min="0" step="1" inputmode="numeric" data-stock="${GR.esc(product.id)}" value="${GR.esc(drafts.get(product.id) ?? product.stock)}" aria-label="Stock nuevo de ${GR.esc(product.nombre)}"></td></tr>`).join('')
      || '<tr><td colspan="3" class="muted center">Ningún producto coincide con el filtro.</td></tr>'}</tbody>`;
    renderFoot();
  }

  function open() {
    if (!GR.adminCatalog.canEdit()) return GR.toast('No hay conexión con Google Sheets. Recarga el panel e inténtalo de nuevo.', 'error');
    products = GR.adminCatalog.products();
    drafts.clear();
    const options = (items, all) => `<option value="">${all}</option>${items.map(([id, name]) => `<option value="${GR.esc(id)}">${GR.esc(name)}</option>`).join('')}`;
    $('#sl-cat').innerHTML = options(GR.CATEGORIAS.map((category) => [category.id, category.nombre]), 'Todas');
    $('#sl-cat').value = GR.CATEGORIAS.some((category) => category.id === 'repuestos') ? 'repuestos' : '';
    $('#sl-brand').innerHTML = options([...new Set(products.map((product) => product.marca).filter(Boolean))].sort().map((brand) => [brand, brand]), 'Todas');
    $('#sl-q').value = '';
    $('#sl-all').value = '';
    $('#sl-zero').checked = true;
    renderTable();
    $('#sl-dialog').showModal();
  }

  function close() {
    if (saving) return;
    if (changes().valid.length && !window.confirm('Hay cambios de stock sin guardar. ¿Cerrar de todos modos?')) return;
    $('#sl-dialog').close();
  }

  async function save() {
    const { valid, invalid } = changes();
    if (saving || !valid.length || invalid.length) return;
    saving = true;
    renderFoot();
    const byId = new Map(valid.map((change) => [change.id, change.stock]));
    const fecha = new Date().toISOString();
    const movements = [];
    // Se parte del catálogo actual del panel por si cambió mientras se escribía.
    const next = GR.adminCatalog.products().map((product) => {
      if (!byId.has(product.id)) return product;
      const stock = byId.get(product.id);
      movements.push({
        id: GR.uid('mov'), productoId: product.id, tipo: 'ajuste', cantidad: stock,
        antes: product.stock, despues: stock, motivo: 'Cambio de stock en lote', fecha,
      });
      return { ...product, stock };
    });
    let failure = '';
    try {
      await GR.adminCatalog.save(next, movements);
    } catch (error) {
      failure = `No se guardó el stock: ${error.message}`;
    }
    saving = false;
    renderFoot();
    if (failure) {
      $('#sl-err').textContent = failure;
      $('#sl-err').hidden = false;
      return;
    }
    drafts.clear();
    $('#sl-dialog').close();
    GR.toast(`Se actualizó el stock de ${movements.length} producto${movements.length === 1 ? '' : 's'}.`);
  }

  function createView() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.id = 'p-stock-lote';
    button.title = 'Cambia el stock de muchos productos a la vez';
    button.innerHTML = `${GR.icon('edit', 16)} Stock en lote`;
    $('#p-import').before(button);

    const dialog = document.createElement('dialog');
    dialog.id = 'sl-dialog';
    dialog.className = 'dlg imp-dialog';
    dialog.setAttribute('aria-labelledby', 'sl-title');
    dialog.innerHTML = `
      <form method="dialog" id="sl-form" novalidate>
        <header class="dlg-head"><h2 id="sl-title">Stock en lote</h2><button type="button" class="icon-btn" data-sl-close aria-label="Cerrar">${GR.icon('x', 18)}</button></header>
        <div class="dlg-body imp-body">
          <div class="sl-filters">
            <label>Buscar<input id="sl-q" type="search" placeholder="Ej. cuchilla 2554" autocomplete="off"></label>
            <label>Categoría<select id="sl-cat"></select></label>
            <label>Marca<select id="sl-brand"></select></label>
          </div>
          <label class="sl-check"><input id="sl-zero" type="checkbox"> Solo los que tienen stock 0</label>
          <div class="sl-fill">
            <label for="sl-all">Mismo stock para toda la lista</label>
            <input id="sl-all" type="number" min="0" step="1" inputmode="numeric" placeholder="Ej. 5">
            <button type="button" class="btn btn-sm" id="sl-fill"></button>
            <span class="muted" id="sl-count" role="status"></span>
          </div>
          <div class="table-wrap imp-table-wrap"><table class="table" id="sl-table"></table></div>
          <p class="err" id="sl-err" role="alert" hidden></p>
        </div>
        <footer class="dlg-foot"><button type="button" class="btn" data-sl-close>Cancelar</button><button type="submit" class="btn btn-primary" id="sl-save"></button></footer>
      </form>`;
    document.body.append(dialog);

    button.addEventListener('click', open);
    dialog.querySelectorAll('[data-sl-close]').forEach((element) => element.addEventListener('click', close));
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
    $('#sl-q').addEventListener('input', renderTable);
    ['#sl-cat', '#sl-brand', '#sl-zero'].forEach((selector) => $(selector).addEventListener('change', renderTable));
    $('#sl-table').addEventListener('input', (event) => {
      const id = event.target.dataset.stock;
      if (!id) return;
      drafts.set(id, event.target.value);
      renderFoot();
    });
    const fill = () => {
      const stock = parse($('#sl-all').value.trim());
      if (stock === null) { GR.toast('Escribe un número entero de 0 o más.', 'error'); $('#sl-all').focus(); return; }
      visible().forEach((product) => drafts.set(product.id, String(stock)));
      renderTable();
    };
    $('#sl-fill').addEventListener('click', fill);
    // Enter no guarda: evita guardar por accidente mientras se escriben cantidades. En la tabla pasa a la fila siguiente.
    $('#sl-form').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.target.tagName !== 'INPUT') return;
      event.preventDefault();
      if (event.target.id === 'sl-all') fill();
      if (!event.target.dataset.stock) return;
      const inputs = [...document.querySelectorAll('#sl-table [data-stock]')];
      const following = inputs[inputs.indexOf(event.target) + 1];
      if (following) { following.focus(); following.select(); }
    });
    $('#sl-form').addEventListener('submit', (event) => { event.preventDefault(); save(); });
  }

  document.addEventListener('DOMContentLoaded', () => { if ($('#p-import')) createView(); });
})();
