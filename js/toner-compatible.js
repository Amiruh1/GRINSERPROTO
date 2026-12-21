'use strict';
// Grinser · panel de empresa: busca los tóners compatibles con un modelo de copiadora.
// Lee la especificación «Modelos compatibles» (y el nombre) de cada tóner. Entiende listas abreviadas como
// «IMC 2000/2500» o «IM C6000 / C4500»: cada número hereda la serie y la C de color del anterior.
(function () {
  const GR = window.GR;
  const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  // Distintas formas de escribir la misma serie. La C final (color) se separa aparte.
  const SERIES = {
    IMAGERUNNER: 'IR', ADVANCE: 'IR', ADV: 'IR', DX: 'IR', IRADV: 'IR', IR: 'IR', IRC: 'IR C', IRADVC: 'IR C',
    BIZHUB: 'BIZHUB', BH: 'BIZHUB', BHC: 'BIZHUB C', BIZHUBC: 'BIZHUB C',
    IM: 'IM', IMC: 'IM C', MP: 'MP', MPC: 'MP C',
  };
  const BRANDS = { RICOH: 'RICOH', CANON: 'CANON', KONICA: 'KONICA', KONIKA: 'KONICA', MINOLTA: 'KONICA', KYOCERA: 'KYOCERA' };
  const IGNORED = new Set(['AFICIO', 'TONER', 'TONERS', 'RECARGA', 'PARA', 'DE', 'LA', 'EL', 'Y', 'MODELO', 'COPIADORA', 'FOTOCOPIADORA', 'IMPRESORA', 'MULTIFUNCIONAL']);

  /** Modelos de un texto: { models: [{ serie, color, numero, sufijo }], brand, serie, color }. */
  function parse(text) {
    const models = [];
    let brand = '';
    let serie = '';
    let color = false;
    let fresh = false; // hay palabras nuevas desde el último número
    const tokens = plain(text).match(/\d+(?:[A-Z]+(?![A-Z]*\d)|\+)?|[A-Z]+/g) || [];
    tokens.forEach((token) => {
      if (/^\d/.test(token)) {
        const [, numero, sufijo] = token.match(/^(\d+)(.*)$/);
        models.push({ serie, color, numero, sufijo });
        fresh = false;
        return;
      }
      if (IGNORED.has(token)) return;
      if (BRANDS[token]) { brand = BRANDS[token]; return; }
      if (!fresh) { color = false; fresh = true; }
      if (token === 'C') { color = true; return; }
      const [name, c] = (SERIES[token] || token).split(' ');
      serie = name;
      color = Boolean(c);
    });
    return { models, brand, serie, color };
  }

  /** Modelos con serie que aparecen en un texto, ya completos: «CHIP IMC 2000/2500» → ['IM C2000', 'IM C2500']. */
  GR.modelosEnTexto = (text) => parse(text).models.filter((m) => m.serie).map((m) => label(m));

  const sameSerie = (wanted, model) => !wanted.serie || !model.serie || wanted.serie === model.serie;
  const label = (m) => `${m.serie ? `${m.serie === 'BIZHUB' ? 'Bizhub' : m.serie} ` : ''}${m.color ? 'C' : ''}${m.numero}${m.sufijo.replace(/I/g, 'i')}`;

  /**
   * Tóners compatibles con lo escrito: { exacto, modelos: Map(id → ['IM C2000', …]) }.
   * Si ningún tóner tiene ese modelo, exacto = false y se devuelven los que empiezan igual o solo difieren en la C de color.
   */
  GR.tonersCompatibles = (products, text) => {
    const query = parse(text);
    const toners = products.filter((p) => p.categoria === 'toner' && (!query.brand || plain(p.marca).includes(query.brand)))
      .map((p) => {
        const listed = GR.specsOf(p).filter((s) => /COMPATIBLE/.test(plain(s.nombre))).flatMap((s) => parse(s.valor).models);
        // Del nombre solo sirven los números con serie: «TONER 6210D» es un código, no una copiadora.
        return { id: p.id, models: [...listed, ...parse(p.nombre).models.filter((m) => m.serie)] };
      });
    const wanted = query.models.length ? query.models : [{ serie: query.serie, color: query.color, numero: '' }];
    const find = (test) => new Map(toners.map(({ id, models }) => [id, [...new Set(models.filter((m) => wanted.some((w) => test(w, m))).map(label))]])
      .filter(([, names]) => names.length));
    // Con serie escrita, «IM 2500» (blanco y negro) y «IM C2500» (color) son equipos distintos.
    const sameColor = (w, m) => (w.color ? m.color : !w.serie || !m.color);
    // Solo marca o serie («Ricoh», «Bizhub»): todos los suyos, sin listar cada modelo.
    if (!query.models.length) {
      const all = query.serie || query.color
        ? find((w, m) => (!w.serie || w.serie === m.serie) && (!w.color || m.color))
        : new Map(toners.map(({ id }) => [id, []]));
      return { exacto: true, modelos: new Map([...all.keys()].map((id) => [id, []])) };
    }
    const exact = find((w, m) => w.numero === m.numero && sameSerie(w, m) && sameColor(w, m));
    if (exact.size) return { exacto: true, modelos: exact };
    const starts = find((w, m) => m.numero.startsWith(w.numero) && sameSerie(w, m) && sameColor(w, m));
    return { exacto: false, modelos: starts.size ? starts : find((w, m) => w.numero === m.numero && sameSerie(w, m)) };
  };
}());
