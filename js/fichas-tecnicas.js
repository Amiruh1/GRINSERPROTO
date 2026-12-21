'use strict';
// Grinser · fichas técnicas del fabricante: la página de especificaciones de la hoja oficial (Ricoh, Canon, HP)
// que lleva el logo de la marca, guardada como imagen en img/fichas/<marca>/. Una sola imagen por equipo.
// Se muestra en la pestaña «Ficha del fabricante» de la tienda y como página final de la cotización.
// Para agregar otra: guarda la página en img/fichas/<marca>/ y añade el modelo (sin espacios) a FICHAS.
(function () {
  const GR = window.GR;
  const ricoh = (name) => [`img/fichas/ricoh/${name}.webp`];
  const canon = (name) => [`img/fichas/canon/${name}.webp`];
  const hp = (name) => [`img/fichas/hp/${name}.webp`];
  const FICHAS = {
    // Fotocopiadoras Ricoh
    imc2000: ricoh('im-c2000-c2500'),
    imc2500: ricoh('im-c2000-c2500'),
    imc3000: ricoh('im-c3000'),
    imc300: ricoh('im-c300'),
    mpc3504: ricoh('mp-c3504'),
    mpc4503: ricoh('mp-c4503'),
    mpc6004: ricoh('mp-c6004'),
    mp7502: ricoh('mp-7502'),
    mp7503: ricoh('mp-7503-9003'),
    mp9003: ricoh('mp-7503-9003'),
    im8000: ricoh('im-8000-9000'),
    im9000: ricoh('im-8000-9000'),
    im350: ricoh('im-350-430'),
    im430: ricoh('im-350-430'),
    // Fotocopiadoras Canon imageRUNNER ADVANCE
    // C256: Canon ya no publica su hoja (equipo descontinuado); se agrega cuando se consiga.
    c357: canon('ir-adv-dx-c357'),
    c3525: canon('ir-adv-c3525'),
    c5560: canon('ir-adv-c5560'),
    c5760: canon('ir-adv-dx-c5760'),
    // Plotters HP DesignJet
    t650: hp('designjet-t650'),
    t1700: hp('designjet-t1700'),
    t2500: hp('designjet-t2500'),
    t730: hp('designjet-t730'),
    t830: hp('designjet-t830'),
    t930: hp('designjet-t930'),
    t2530: hp('designjet-t2530'),
    t2600: hp('designjet-t2600'),
    t3500: hp('designjet-t3500'),
  };

  const plain = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s-]/g, '');
  /** «RICOH IM C300» → «imc300»; «CANON IR ADVANCE C3525» → «c3525»; '' si el nombre no tiene un modelo reconocible. */
  GR.modeloCopiadora = (nombre) => {
    const text = plain(nombre);
    if (text.includes('canon')) return (text.match(/c\d{3,4}/) || [''])[0];
    return (text.match(/(imc|mpc|im|mp)\d{3,4}/) || [''])[0];
  };
  /** «Plotter HP DesignJet T830 A0 36"» → «t830». */
  const modeloPlotter = (nombre) => { const m = plain(nombre).match(/designjett(\d{3,4})/); return m ? `t${m[1]}` : ''; };

  /** Ficha del fabricante de un producto (o de un nombre): [imagen] o [] si no hay. Fotocopiadoras y plotters. */
  GR.fichaTecnicaDe = (productOrName) => {
    const product = typeof productOrName === 'string'
      ? { nombre: productOrName, categoria: /designjet/i.test(productOrName) ? 'plotter' : 'fotocopiadoras' }
      : productOrName || {};
    if (product.categoria === 'fotocopiadoras') {
      const nombre = /canon/i.test(product.marca || '') ? `canon ${product.nombre}` : product.nombre;
      return FICHAS[GR.modeloCopiadora(nombre)] || [];
    }
    if (product.categoria === 'plotter') return FICHAS[modeloPlotter(product.nombre)] || [];
    return [];
  };
})();
