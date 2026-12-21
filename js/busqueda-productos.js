'use strict';
// Grinser · búsqueda flexible de productos, compartida por la tienda y el panel de empresa.
// Usa GR.specsOf y GR.cat (js/data.js, js/categorias.js) y, si está cargado, js/toner-compatible.js
// para entender listas de modelos («IMC 2000/2500») y encontrar los tóners por «Modelos compatibles».
(function () {
  const GR = window.GR;

  // ── Búsqueda flexible de productos (tienda, catálogo del panel, facturación, boleta simple, cotización) ──
  // Encuentra «RICOH IM C6000» escribiendo «im c6000», «c6000», «imc 6000» o «ricoh imc6000»:
  // se ignoran espacios, guiones, tildes y mayúsculas, y «IM C2000/6000» también cuenta como «C6000».
  // Si lo escrito es un modelo («imc2000», «ricoh im c2000»), salen primero la copiadora y sus tóners
  // compatibles (también los que lo tienen solo en «Modelos compatibles»), y después los repuestos.
  const STOP_WORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'y', 'con', 'en']);
  // Palabras que no cambian que la búsqueda sea «un modelo»: marcas, series y la palabra tóner/copiadora.
  const MODEL_WORDS = new Set(['ricoh', 'canon', 'konica', 'minolta', 'kyocera', 'hp', 'toner', 'toners', 'copiadora', 'fotocopiadora',
    'impresora', 'multifuncional', 'im', 'imc', 'mp', 'mpc', 'ir', 'irc', 'adv', 'advance', 'dx', 'imagerunner', 'bizhub', 'bh', 'bhc', 'c', 'aficio']);
  const CATEGORY_RANK = { fotocopiadoras: 30, toner: 20 };
  const plainSearch = (text) => String(text == null ? '' : text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const compact = (text) => text.replace(/[^a-z0-9]/g, '');
  /** Modelos escritos en el texto, completos: «IMC 2000/2500» → «imc2000 imc2500»; «IM C2000/6000» → «imc2000 imc6000». */
  function expandModels(text) {
    if (GR.modelosEnTexto) return plainSearch(GR.modelosEnTexto(text).join(' '));
    const extra = [];
    text.replace(/([a-z]+)\s?(\d{3,})((?:\s?\/\s?[a-z]?\d{3,})+)/g, (_, prefix, first, rest) => {
      extra.push(prefix + first);
      rest.split('/').map((part) => part.trim()).filter(Boolean)
        .forEach((part) => extra.push(/^\d/.test(part) ? prefix + part : part));
      return '';
    });
    return extra.join(' ');
  }
  // Índice por id: GR.getProducts() devuelve copias nuevas cada vez, así que no sirve guardar por objeto.
  const searchIndex = new Map();
  function indexOf(product, extra) {
    let entry = searchIndex.get(product.id);
    const compatibles = (GR.specsOf ? GR.specsOf(product) : []).filter((s) => /compatib|modelo/i.test(s.nombre)).map((s) => s.valor);
    const category = GR.cat && product.categoria ? GR.cat(product.categoria).nombre : '';
    const main = [product.nombre, product.sku, product.marca, product.id, category, ...compatibles].filter((value) => value != null && value !== '').join(' ');
    const more = extra ? String(extra(product) || '') : '';
    const source = `${main}\n${more}`;
    if (!entry || entry.source !== source) {
      const text = plainSearch(main);
      const name = plainSearch(product.nombre);
      // core: nombre, SKU, marca y modelos compatibles. El texto extra (descripción, especificaciones) solo suma palabras:
      // ahí «2,000 hojas» se vuelve «2000» y no debe hacer pasar un equipo por el modelo IM C2000.
      const core = compact(`${text} ${expandModels(text)}`);
      entry = { source, words: `${text} ${plainSearch(more)}`, core, all: core + compact(plainSearch(more)), name: compact(`${name} ${expandModels(name)}`) };
      searchIndex.set(product.id, entry);
    }
    return entry;
  }
  /**
   * Productos que coinciden con lo escrito, los mejores primero. Cada palabra buscada debe aparecer
   * (sin importar espacios); si ninguno las tiene todas, se muestran los que tienen la mayoría.
   * Opciones: limit (Infinity = todos), soloActivos, productos (lista donde buscar; por defecto el catálogo),
   * extra(product) → texto adicional donde buscar (p. ej. la descripción en la tienda).
   */
  GR.buscarProductos = (query, { limit = 8, soloActivos = true, productos = null, extra = null } = {}) => {
    const q = plainSearch(query).trim();
    if (!q) return [];
    let tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
    const meaningful = tokens.filter((token) => !STOP_WORDS.has(token));
    if (meaningful.length) tokens = meaningful;
    if (!tokens.length) return [];
    const catalog = productos || GR.getProducts();
    const whole = compact(q);
    // ¿Es un modelo de equipo? (solo marca, serie y números: «imc2000», «ricoh im c 2000», «tóner mp c3503»)
    const isModel = tokens.some((token) => /\d{3,}/.test(token))
      && tokens.every((token) => MODEL_WORDS.has(token) || /^[a-z]{0,4}\d{3,}[a-z]?$/.test(token));
    const compat = isModel && GR.tonersCompatibles ? GR.tonersCompatibles(catalog, query) : null;
    const compatible = compat && compat.exacto ? compat.modelos : new Map();
    // El modelo completo («im c 2000» → «imc2000») tiene que estar en el nombre, el SKU o los modelos compatibles.
    const modelKeys = isModel && GR.modelosEnTexto ? GR.modelosEnTexto(query).map((m) => compact(plainSearch(m))) : [];
    const numbers = tokens.filter((token) => /\d{3,}/.test(token));
    const scored = [];
    catalog.forEach((product) => {
      if (soloActivos && product.activo === false) return;
      const entry = indexOf(product, extra);
      let hits = tokens.filter((token) => entry.all.includes(token)).length;
      const fits = compatible.has(product.id);
      if (isModel && !fits && !(modelKeys.length ? modelKeys.some((key) => entry.core.includes(key)) : numbers.every((n) => entry.core.includes(n)))) return;
      if (fits || (isModel && entry.core.includes(whole))) hits = tokens.length; // el modelo junto cuenta como todas las palabras
      if (!hits) return;
      // Los números de modelo (6000, c3000…) son lo que más distingue: deben estar sí o sí.
      const missingNumber = !fits && tokens.some((token) => /\d/.test(token) && !entry.all.includes(token));
      if (missingNumber && tokens.length > 1 && !(isModel && entry.core.includes(whole))) return;
      let score = hits * 10;
      if (entry.name.includes(whole)) score += 25;
      else if (entry.core.includes(whole) || fits) score += 15;
      if (entry.name.startsWith(whole)) score += 10;
      if (isModel) score += CATEGORY_RANK[product.categoria] || 0;
      tokens.forEach((token) => { if (new RegExp(`(^|[^a-z0-9])${token}`).test(entry.words)) score += 2; });
      scored.push({ product, hits, score, length: entry.name.length });
    });
    const complete = scored.filter((item) => item.hits === tokens.length);
    // Si nada tiene todas las palabras, se aceptan los que tienen al menos la mitad (p. ej. una palabra mal escrita).
    const pool = complete.length ? complete : scored.filter((item) => item.hits >= Math.ceil(tokens.length / 2));
    return pool.sort((a, b) => b.score - a.score || a.length - b.length).slice(0, limit).map((item) => item.product);
  };
}());
