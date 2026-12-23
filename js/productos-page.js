'use strict';
// Grinser · página de Productos: filtros laterales (precio, categoría, marca, especificaciones y
// disponibilidad), orden y tarjetas con el mismo diseño del catálogo de Novatech.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const MAX_SPEC_FACETS = 6;
  const SHOW_OPTIONS = 6;
  const POR_PAGINA = 22;

  const state = {
    q: '', cat: 'todas', ofertas: false, stock: false, min: '', max: '', sort: 'recientes',
    tipos: new Set(), marcas: new Set(), specs: {}, open: new Set(['tipo']), expanded: new Set(['tipo']), page: 1,
  };
  // Si cambian la búsqueda, los filtros o el orden, se vuelve a la página 1 (al llegar el catálogo, no).
  let ultimaClave = null;
  const claveFiltros = () => JSON.stringify([state.q.trim(), state.cat, state.ofertas, state.stock, state.min, state.max, state.sort,
    [...state.tipos], [...state.marcas], Object.entries(state.specs).map(([k, v]) => [k, [...v]])]);

  const norm = (text) => String(text || '').toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const visibleProducts = () => GR.getProducts().filter((product) => product.activo !== false);
  const categories = () => {
    const list = [...GR.CATEGORIAS];
    visibleProducts().forEach((product) => { if (!list.some((c) => c.id === product.categoria)) list.push(GR.cat(product.categoria)); });
    return list;
  };

  // Búsqueda flexible (js/busqueda-productos.js): «imc2000», «im c 2000» o «Ricoh IMC 2000» encuentran la copiadora,
  // sus tóners compatibles y sus repuestos, en ese orden. Se calcula una vez por texto buscado.
  let searchCache = { q: null, total: -1, rank: null };
  function searchRank() {
    const q = state.q.trim();
    const total = GR.getProducts().length; // si llega el catálogo de la hoja, se vuelve a buscar
    if (searchCache.q !== q || searchCache.total !== total) {
      const found = q ? GR.buscarProductos(q, {
        limit: Infinity,
        extra: (product) => `${product.descripcion || ''} ${GR.specsOf(product).map((s) => `${s.nombre} ${s.valor}`).join(' ')}`,
      }) : [];
      searchCache = { q, total, rank: q ? new Map(found.map((product, i) => [product.id, i])) : null };
    }
    return searchCache.rank;
  }

  // Filtra todo menos la sección indicada (así cada sección muestra cuántos productos quedarían).
  function filtered(except = '') {
    const rank = searchRank();
    const min = state.min === '' ? null : Number(state.min);
    const max = state.max === '' ? null : Number(state.max);
    return visibleProducts().filter((product) => {
      const price = GR.precioFinal(product);
      if (except !== 'cat' && state.cat !== 'todas' && product.categoria !== state.cat) return false;
      if (except !== 'tipo' && state.cat === 'repuestos' && state.tipos.size && !state.tipos.has(GR.tipoRepuesto(product))) return false;
      if (except !== 'disp' && state.ofertas && !GR.enOferta(product)) return false;
      if (except !== 'disp' && state.stock && !(product.stock > 0)) return false;
      if (except !== 'precio' && min != null && price < min) return false;
      if (except !== 'precio' && max != null && price > max) return false;
      if (except !== 'marca' && state.marcas.size && !state.marcas.has(product.marca || '')) return false;
      const specs = GR.specsOf(product);
      for (const [name, values] of Object.entries(state.specs)) {
        if (except === `spec:${name}` || !values.size) continue;
        if (!specs.some((spec) => norm(spec.nombre) === name && values.has(spec.valor))) return false;
      }
      if (rank && !rank.has(product.id)) return false;
      return true;
    });
  }

  function sorted(list) {
    const items = [...list];
    if (state.sort === 'precio-asc') items.sort((a, b) => GR.precioFinal(a) - GR.precioFinal(b));
    else if (state.sort === 'precio-desc') items.sort((a, b) => GR.precioFinal(b) - GR.precioFinal(a));
    else if (state.sort === 'nombre') items.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    else if (state.sort === 'descuento') items.sort((a, b) => (1 - GR.precioFinal(b) / b.precio) - (1 - GR.precioFinal(a) / a.precio));
    else if (searchRank()) items.sort((a, b) => searchRank().get(a.id) - searchRank().get(b.id)); // lo más parecido a lo buscado primero
    else items.reverse(); // los últimos agregados en la hoja aparecen primero
    return items.sort((a, b) => (b.stock > 0) - (a.stock > 0));
  }

  // Especificaciones que sirven como filtro: las que tienen al menos 2 productos en esta sección.
  function specFacets() {
    if (state.cat === 'todas') return [];
    const scope = visibleProducts().filter((product) => product.categoria === state.cat);
    const byName = new Map();
    scope.forEach((product) => {
      const seen = new Set();
      GR.specsOf(product).forEach((spec) => {
        const key = norm(spec.nombre);
        if (key === 'marca' || GR.esSpecTipoRepuesto(spec.nombre)) return;
        if (!byName.has(key)) byName.set(key, { key, label: spec.nombre, products: 0, values: new Map() });
        const facet = byName.get(key);
        if (!seen.has(key)) { facet.products += 1; seen.add(key); }
        facet.values.set(spec.valor, (facet.values.get(spec.valor) || 0) + 1);
      });
    });
    // Solo sirve como filtro si algún valor se repite (p. ej. «Modelo» casi nunca se repite).
    const useful = (facet) => facet.products >= 2 && [...facet.values.values()].some((n) => n >= 2);
    return [...byName.values()].filter((facet) => useful(facet) || state.specs[facet.key]?.size)
      .sort((a, b) => b.products - a.products).slice(0, MAX_SPEC_FACETS);
  }

  const countBy = (list, keyOf) => list.reduce((map, product) => {
    [].concat(keyOf(product)).filter((k) => k !== '' && k != null).forEach((k) => map.set(k, (map.get(k) || 0) + 1));
    return map;
  }, new Map());

  // ── Secciones del panel de filtros ─────────────────────────────────────
  function section(id, title, count, body) {
    const open = state.open.has(id);
    return `
      <div class="sf-sec ${open ? 'open' : ''}">
        <button type="button" class="sf-sec-btn" data-sec="${GR.esc(id)}" aria-expanded="${open}" aria-controls="sf-${GR.esc(id)}">
          <span>${GR.esc(title)}${count ? `<span class="sf-count">${count}</span>` : ''}</span>${GR.icon('chevron-down', 16)}
        </button>
        ${open ? `<div class="sf-sec-body" id="sf-${GR.esc(id)}">${body}</div>` : ''}
      </div>`;
  }

  function optionList(id, options, type, isOn) {
    const all = state.expanded.has(id);
    const shown = all ? options : options.slice(0, SHOW_OPTIONS);
    return `<ul class="sf-opts">${shown.map((o) => `
      <li><label class="${isOn(o.value) ? 'on' : ''}">
        <input type="${type}" name="sf-${GR.esc(id)}" data-opt="${GR.esc(id)}" value="${GR.esc(o.value)}" ${isOn(o.value) ? 'checked' : ''}>
        <span class="sf-opt-label">${GR.esc(o.label)}</span><span class="sf-opt-count">${o.count}</span>
      </label></li>`).join('')}</ul>
      ${options.length > SHOW_OPTIONS ? `<button type="button" class="link-btn sf-more" data-more="${GR.esc(id)}">${all ? 'Ver menos' : `Ver ${options.length - SHOW_OPTIONS} más`}</button>` : ''}`;
  }

  function renderFilters() {
    const prices = visibleProducts().map(GR.precioFinal);
    const lo = prices.length ? Math.floor(Math.min(...prices)) : 0;
    const hi = prices.length ? Math.ceil(Math.max(...prices)) : 0;
    const catCounts = countBy(filtered('cat'), (p) => p.categoria);
    const brandCounts = countBy(filtered('marca'), (p) => p.marca || '');
    const dispBase = filtered('disp');

    const html = [
      section('precio', 'Rango de precio', state.min !== '' || state.max !== '' ? 1 : 0, `
        <div class="sf-price">
          <label>Mín.<input type="number" min="0" inputmode="numeric" data-price="min" placeholder="${lo}" value="${GR.esc(state.min)}"></label>
          <span aria-hidden="true">—</span>
          <label>Máx.<input type="number" min="0" inputmode="numeric" data-price="max" placeholder="${hi}" value="${GR.esc(state.max)}"></label>
        </div>
        <p class="sf-hint">Precios entre ${GR.shortMoney(lo)} y ${GR.shortMoney(hi)}</p>`),
      section('cat', 'Categoría', state.cat !== 'todas' ? 1 : 0, optionList('cat',
        [{ value: 'todas', label: 'Todas', count: filtered('cat').length },
          ...categories().map((c) => ({ value: c.id, label: c.nombre, count: catCounts.get(c.id) || 0 })).filter((o) => o.count || o.value === state.cat)],
        'radio', (v) => v === state.cat)),
      tipoSection(),
      section('marca', 'Marca', state.marcas.size, optionList('marca',
        [...new Set([...brandCounts.keys(), ...state.marcas])].sort((a, b) => a.localeCompare(b, 'es'))
          .map((m) => ({ value: m, label: m, count: brandCounts.get(m) || 0 })),
        'checkbox', (v) => state.marcas.has(v))),
      ...specFacets().map((facet) => {
        const selected = state.specs[facet.key] || new Set();
        const counts = countBy(filtered(`spec:${facet.key}`), (p) => GR.specsOf(p).filter((s) => norm(s.nombre) === facet.key).map((s) => s.valor));
        const values = [...new Set([...counts.keys(), ...selected])].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
        return section(`spec:${facet.key}`, facet.label, selected.size, optionList(`spec:${facet.key}`,
          values.map((v) => ({ value: v, label: v, count: counts.get(v) || 0 })), 'checkbox', (v) => selected.has(v)));
      }),
      section('disp', 'Disponibilidad', Number(state.stock) + Number(state.ofertas), `
        <ul class="sf-opts">
          <li><label class="${state.stock ? 'on' : ''}"><input type="checkbox" data-flag="stock" ${state.stock ? 'checked' : ''}><span class="sf-opt-label">Solo con stock</span><span class="sf-opt-count">${dispBase.filter((p) => p.stock > 0).length}</span></label></li>
          <li><label class="${state.ofertas ? 'on' : ''}"><input type="checkbox" data-flag="ofertas" ${state.ofertas ? 'checked' : ''}><span class="sf-opt-label">Solo ofertas</span><span class="sf-opt-count">${dispBase.filter(GR.enOferta).length}</span></label></li>
        </ul>`),
    ];
    $('#sf-sections').innerHTML = html.join('');
  }

  // Solo en Repuestos: cuchillas, sellos, touch, rodillos…
  function tipoSection() {
    if (state.cat !== 'repuestos') return '';
    const counts = countBy(filtered('tipo'), GR.tipoRepuesto);
    const tipos = [...new Set([...counts.keys(), ...state.tipos])].sort((a, b) => ordenTipo(a) - ordenTipo(b));
    return section('tipo', 'Tipo de repuesto', state.tipos.size, optionList('tipo',
      tipos.map((t) => ({ value: t, label: t, count: counts.get(t) || 0 })), 'checkbox', (v) => state.tipos.has(v)));
  }

  const ordenTipo = (tipo) => (GR.TIPOS_REPUESTO.indexOf(tipo) + 1) || GR.TIPOS_REPUESTO.length;

  // ── Resultados ─────────────────────────────────────────────────────────
  function renderChips() {
    const chips = [];
    if (state.q.trim()) chips.push({ label: `«${state.q.trim()}»`, clear: () => { state.q = ''; $('#sf-q').value = ''; } });
    if (state.cat !== 'todas') chips.push({ label: GR.cat(state.cat).nombre, clear: () => { state.cat = 'todas'; state.tipos.clear(); } });
    state.tipos.forEach((t) => chips.push({ label: t, clear: () => state.tipos.delete(t) }));
    if (state.min !== '' || state.max !== '') chips.push({ label: `${state.min !== '' ? GR.shortMoney(state.min) : 'S/ 0'} – ${state.max !== '' ? GR.shortMoney(state.max) : 'más'}`, clear: () => { state.min = ''; state.max = ''; } });
    state.marcas.forEach((m) => chips.push({ label: m, clear: () => state.marcas.delete(m) }));
    Object.values(state.specs).forEach((values) => values.forEach((v) => chips.push({ label: v, clear: () => values.delete(v) })));
    if (state.stock) chips.push({ label: 'Con stock', clear: () => { state.stock = false; } });
    if (state.ofertas) chips.push({ label: 'Ofertas', clear: () => { state.ofertas = false; } });
    chipActions = chips.map((c) => c.clear);
    $('#sf-chips').hidden = !chips.length;
    $('#sf-chips').innerHTML = chips.map((c, i) => `<button type="button" class="sf-chip" data-chip="${i}" aria-label="Quitar filtro ${GR.esc(c.label)}">${GR.esc(c.label)} ${GR.icon('x', 13)}</button>`).join('')
      + (chips.length ? '<button type="button" class="link-btn" data-clear-all>Limpiar todo</button>' : '');
  }
  let chipActions = [];

  // Repuestos agrupados bajo el título de su tipo (dentro de cada grupo se respeta el orden elegido).
  // Repuestos: primero se ordenan por tipo (tóner, cilindro…) y luego se pagina, así cada página sigue agrupada.
  const ordenarPorTipo = (list) => list
    .map((product, i) => ({ product, i, orden: ordenTipo(GR.tipoRepuesto(product)) }))
    .sort((a, b) => a.orden - b.orden || a.i - b.i)
    .map((x) => x.product);
  function repuestosPorTipo(pagina, todos) {
    const totales = new Map();
    todos.forEach((product) => { const tipo = GR.tipoRepuesto(product); totales.set(tipo, (totales.get(tipo) || 0) + 1); });
    const grupos = pagina.reduce((map, product) => {
      const tipo = GR.tipoRepuesto(product);
      return map.set(tipo, [...(map.get(tipo) || []), product]);
    }, new Map());
    return [...grupos].map(([tipo, items]) =>
      `<h2 class="tipo-title">${GR.esc(tipo)} <span>${totales.get(tipo)}</span></h2>${items.map(GR.productCard).join('')}`).join('');
  }

  // «Anterior 1 … 4 5 6 … 27 Siguiente»
  function renderPager(total, paginas) {
    const pager = $('#shop-pager');
    if (!pager) return;
    if (paginas <= 1) { pager.hidden = true; pager.innerHTML = ''; return; }
    const p = state.page;
    const numeros = [...new Set([1, p - 1, p, p + 1, paginas].filter((n) => n >= 1 && n <= paginas))].sort((a, b) => a - b);
    const botones = [];
    numeros.forEach((n, i) => {
      if (i && n - numeros[i - 1] > 1) botones.push('<span class="pager-gap" aria-hidden="true">…</span>');
      botones.push(n === p
        ? `<span class="pager-num is-current" aria-current="page">${n}</span>`
        : `<button type="button" class="pager-num" data-page="${n}" aria-label="Página ${n}">${n}</button>`);
    });
    const desde = (p - 1) * POR_PAGINA + 1;
    const hasta = Math.min(p * POR_PAGINA, total);
    pager.hidden = false;
    pager.innerHTML = `
      <p class="pager-info">Mostrando ${desde}–${hasta} de ${total} productos</p>
      <div class="pager-nav">
        <button type="button" class="pager-step" data-page="${p - 1}" ${p === 1 ? 'disabled' : ''}>${GR.icon('chevron-left', 16)}<span>Anterior</span></button>
        ${botones.join('')}
        <button type="button" class="pager-step" data-page="${p + 1}" ${p === paginas ? 'disabled' : ''}><span>Siguiente</span>${GR.icon('chevron-right', 16)}</button>
      </div>`;
  }

  function renderResults() {
    const list = GR.unirVariantes(sorted(filtered())); // un equipo con varias capacidades = una sola tarjeta
    const category = state.cat !== 'todas' ? GR.cat(state.cat) : null;
    const title = category ? category.nombre : state.ofertas ? 'Ofertas' : 'Todos los productos';
    $('#shop-title').textContent = title;
    $('#sf-scope-title').textContent = category ? category.nombre : 'Todo el catálogo';
    $('#sf-back').hidden = !category;
    $('#crumb-current').textContent = category ? category.nombre : 'Productos';
    document.title = `${title} | Grinser`;
    GR.setPageMeta({ path: `/paginas_html/productos${category ? `?categoria=${encodeURIComponent(category.id)}` : ''}` });
    $('#shop-count').textContent = `${list.length} producto${list.length === 1 ? '' : 's'} encontrado${list.length === 1 ? '' : 's'}`;
    const clave = claveFiltros();
    if (ultimaClave !== null && clave !== ultimaClave) state.page = 1;
    ultimaClave = clave;
    const ordenada = state.cat === 'repuestos' ? ordenarPorTipo(list) : list;
    const paginas = Math.max(1, Math.ceil(ordenada.length / POR_PAGINA));
    state.page = Math.min(Math.max(1, state.page), paginas);
    const pagina = ordenada.slice((state.page - 1) * POR_PAGINA, state.page * POR_PAGINA);
    renderPager(ordenada.length, paginas);
    $('#shop-grid').innerHTML = list.length ? (state.cat === 'repuestos' ? repuestosPorTipo(pagina, ordenada) : pagina.map(GR.productCard).join('')) : `
      <div class="empty">${GR.icon('search', 34)}<p>No encontramos productos con esos filtros.</p>
        <button type="button" class="btn" data-clear-all>Quitar filtros</button></div>`;
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.cat !== 'todas') params.set('categoria', state.cat);
    else if (state.ofertas) params.set('categoria', 'ofertas');
    if (state.cat === 'repuestos') state.tipos.forEach((t) => params.append('tipo', t));
    if (state.q.trim()) params.set('q', state.q.trim());
    if (state.page > 1) params.set('pagina', state.page);
    const query = params.toString();
    history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}`);
  }

  function render() {
    renderFilters();
    renderChips();
    renderResults();
    syncUrl();
  }

  function clearAll() {
    Object.assign(state, { q: '', cat: 'todas', ofertas: false, stock: false, min: '', max: '' });
    state.tipos.clear();
    state.marcas.clear();
    state.specs = {};
    $('#sf-q').value = '';
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(location.search);
    const requested = params.get('categoria');
    if (requested === 'ofertas') state.ofertas = true;
    else if (requested) state.cat = requested;
    params.getAll('tipo').forEach((t) => state.tipos.add(t));
    state.q = params.get('q') || '';
    state.page = Math.max(1, parseInt(params.get('pagina'), 10) || 1);
    $('#sf-q').value = state.q;
    if (state.cat !== 'todas') state.open.add('cat');
    const headerSearch = document.querySelector('#site-header #q');
    if (headerSearch) headerSearch.value = state.q;

    let timer;
    $('#sf-q').addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { state.q = $('#sf-q').value; render(); }, 180);
    });
    $('#shop-sort').addEventListener('change', (e) => { state.sort = e.target.value; renderResults(); syncUrl(); });
    $('#shop-pager')?.addEventListener('click', (e) => {
      const boton = e.target.closest('[data-page]');
      if (!boton || boton.disabled) return;
      state.page = Number(boton.dataset.page);
      renderResults();
      syncUrl();
      // Sube al inicio de la lista para empezar a ver la página nueva desde arriba.
      const top = $('#shop-title').getBoundingClientRect().top + window.scrollY - 140;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
    $('#sf-toggle').addEventListener('click', () => {
      const open = !document.querySelector('.shop-filters').classList.contains('open');
      document.querySelector('.shop-filters').classList.toggle('open', open);
      $('#sf-toggle').setAttribute('aria-expanded', open);
      $('#sf-toggle').textContent = open ? 'Ocultar' : 'Mostrar';
    });

    $('#sf-sections').addEventListener('click', (e) => {
      const sec = e.target.closest('[data-sec]');
      if (sec) {
        const id = sec.dataset.sec;
        if (state.open.has(id)) state.open.delete(id); else state.open.add(id);
        renderFilters();
        $(`[data-sec="${CSS.escape(id)}"]`)?.focus();
      }
      const more = e.target.closest('[data-more]');
      if (more) {
        const id = more.dataset.more;
        if (state.expanded.has(id)) state.expanded.delete(id); else state.expanded.add(id);
        renderFilters();
      }
    });
    $('#sf-sections').addEventListener('change', (e) => {
      const input = e.target;
      if (input.dataset.price) {
        const value = input.value.trim();
        state[input.dataset.price] = value === '' || Number(value) < 0 ? '' : String(Number(value));
      } else if (input.dataset.flag) {
        state[input.dataset.flag] = input.checked;
      } else if (input.dataset.opt === 'cat') {
        state.cat = input.value;
        state.tipos.clear();
        state.specs = {}; // las especificaciones cambian según la categoría
      } else if (input.dataset.opt === 'tipo') {
        if (input.checked) state.tipos.add(input.value); else state.tipos.delete(input.value);
      } else if (input.dataset.opt === 'marca') {
        if (input.checked) state.marcas.add(input.value); else state.marcas.delete(input.value);
      } else if (input.dataset.opt?.startsWith('spec:')) {
        const key = input.dataset.opt.slice(5);
        state.specs[key] ||= new Set();
        if (input.checked) state.specs[key].add(input.value); else state.specs[key].delete(input.value);
      } else return;
      const focusKey = input.dataset.price ? `[data-price="${input.dataset.price}"]` : null;
      render();
      if (focusKey) $(focusKey)?.focus();
    });
    document.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-chip]');
      if (chip) { chipActions[Number(chip.dataset.chip)]?.(); render(); }
      if (e.target.closest('[data-clear-all]')) clearAll();
      const add = e.target.closest('[data-add]');
      if (add) GR.addToCart(add.dataset.add);
    });

    // Si en la misma vuelta llegan el catálogo y su aviso de actualización, se dibuja una sola vez.
    let refreshPendiente = false;
    const refresh = () => {
      if (refreshPendiente) return;
      refreshPendiente = true;
      requestAnimationFrame(() => { refreshPendiente = false; render(); });
    };
    // Primera visita sin catálogo guardado: tarjetas de espera hasta que llegue el de Google Sheets,
    // en vez de pintar el catálogo de respaldo y reemplazarlo (todo saltaba al cambiar).
    if (GR.catalogoPendiente && GR.catalogoPendiente()) {
      $('#shop-grid').innerHTML = Array.from({ length: 8 }, () => '<div class="pc pc-espera" aria-hidden="true"></div>').join('');
      $('#shop-grid').setAttribute('aria-busy', 'true');
      const listo = () => { $('#shop-grid').removeAttribute('aria-busy'); refresh(); };
      Promise.race([GR.dataReady, new Promise((ok) => setTimeout(ok, 6000))]).then(listo);
    } else {
      render();
    }
    GR.subscribeCatalogUpdates(refresh);
    GR.dataReady.then(refresh);
  });
})();
