'use strict';
// Grinser · carga en el catálogo los plotters de la «Lista de plotter importados» (PDF de Grinser).
// En el panel aparece el botón «Cargar N plotters importados» mientras falte alguno; al pulsarlo se
// agregan (o se completan, si el modelo ya estaba en el catálogo) y se guarda en Google Sheets.
// Cuando el botón ya no aparezca, este archivo se puede borrar.
(function () {
  const GR = window.GR;

  const ENTREGA = 'Precio incluye IGV. Entrega en un máximo de 48 horas, previa conformidad del depósito.';
  const PAPEL = [
    ['Papel', 'Alimentador automático de hojas', 'A4, A3'],
    ['Papel', 'Alimentación manual', 'A4, A3, A2, A1, A0'],
  ];
  const RED = ['Conectividad', 'Conectividad', 'Gigabit Ethernet (1000Base-T), USB 2.0 de alta velocidad'];
  const RESOLUCION = ['Impresión', 'Resolución de impresión', 'Hasta 2400 x 1200 ppp optimizados'];
  const AREA_3MM = ['Impresión', 'Área no imprimible (hoja cortada)', '3 x 3 x 3 x 3 mm (alimentación manual); 3 x 3 x 3 x 3 mm (bandeja de entrada)'];
  const AREA_T1700 = ['Impresión', 'Área no imprimible (hoja cortada)', '3 x 17 x 3 x 3 mm (alimentación manual); 3 x 3 x 3 x 3 mm (bandeja de entrada)'];
  const TINTA_727 = ['Consumibles', 'Tintas', 'HP 727'];
  const TINTA_300 = ['Consumibles', 'Tintas', 'Negro 300 ml; cian, magenta y amarillo 300 ml'];
  const CABEZAL_830 = ['Consumibles', 'Cabezal de impresión', 'F9J81A'];
  const ESCANEO_600 = [
    ['Escaneo', 'Resolución de escaneo', 'Hasta 600 ppp'],
    ['Escaneo', 'Formatos de escaneo', 'JPEG, PDF, TIFF'],
  ];

  /** Especificaciones comunes de «Información del producto» + las propias del modelo. */
  const specs = (modelo, formato, ancho, funciones, rest) => [
    ['Información del producto', 'Modelo', modelo],
    ['Información del producto', 'Tecnología', 'Inyección de tinta térmica'],
    ['Información del producto', 'Color/B&N', 'Color'],
    ['Información del producto', 'Formato estándar', formato],
    ['Información del producto', 'Ancho máximo de impresión', ancho],
    ['Información del producto', 'Funciones', funciones],
    ['Información del producto', 'Procedencia', 'Importado'],
    ...rest,
    ['Información del producto', 'Marca', 'HP'],
  ].map(([grupo, nombre, valor]) => ({ grupo, nombre, valor }));

  // claves: palabras que deben estar en el nombre de un plotter ya cargado para considerarlo el mismo modelo.
  const PLOTTERS = [
    {
      id: 'p-plt-hp-t650-a0', claves: ['T650'], precio: 5688, stock: 1,
      nombre: 'Plotter HP DesignJet T650 A0 36" (importado)',
      descripcion: 'Plotter de 36" para planos y pósteres hasta A0. Imprime un A1 en 25 segundos, con Wi-Fi, Wi-Fi Direct y Gigabit Ethernet.',
      especificaciones: specs('HP DesignJet T650', 'A0', '36" (914 mm)', 'Impresión', [
        ['Impresión', 'Velocidad de impresión', '25 s por página A1'],
        ['Impresión', 'Impresiones A1 por hora', '82'],
        RESOLUCION,
        ['Impresión', 'Área no imprimible (hoja cortada)', '5 x 5 x 5 x 17 mm (alimentación manual); 5 x 5 x 5 x 5 mm (bandeja de entrada)'],
        ['Impresión', 'Memoria', '1 GB'],
        ['Conectividad', 'Conectividad', 'Gigabit Ethernet (1000Base-T), USB 2.0 de alta velocidad, Wi-Fi 802.11a/b/g/n, Wi-Fi Direct'],
        ...PAPEL,
        ['Consumibles', 'Tintas', 'HP 712 (negro, cian, magenta y amarillo)'],
        ['Características físicas', 'Peso', '35,4 kg'],
        ['Características físicas', 'Peso del embalaje', '56 kg'],
      ]),
    },
    {
      id: 'p-plt-hp-t1700-160gb', claves: ['T1700', '160'], precio: 7500, stock: 2,
      nombre: 'Plotter HP DesignJet T1700 A0 42" 160 GB (importado)',
      descripcion: 'Plotter de gran formato hasta A0: 28 segundos por página A0 y 103 impresiones A1 por hora. Memoria de 128 GB y disco de 160 GB.',
      especificaciones: specs('HP DesignJet T1700', 'A0', '42"', 'Impresión', [
        ['Impresión', 'Velocidad de impresión', '28 s por página A0'],
        ['Impresión', 'Impresiones A1 por hora', '103'],
        RESOLUCION, AREA_T1700,
        ['Impresión', 'Memoria', '128 GB'],
        ['Impresión', 'Disco duro', '160 GB'],
        RED, ...PAPEL, TINTA_727,
        ['Características físicas', 'Dimensiones (an x f x al)', '1802 x 695 x 998 mm'],
        ['Características físicas', 'Peso', '81,6 kg'],
        ['Características físicas', 'Peso del embalaje', '103 kg'],
      ]),
    },
    {
      id: 'p-plt-hp-t1700-500gb', claves: ['T1700', '500'], precio: 8610, stock: 1,
      nombre: 'Plotter HP DesignJet T1700 A0 42" 500 GB (importado)',
      descripcion: 'Plotter de gran formato hasta A0: 26 segundos por página A0 y 116 impresiones A1 por hora. Memoria de 128 GB y disco de 500 GB.',
      especificaciones: specs('HP DesignJet T1700', 'A0', '42"', 'Impresión', [
        ['Impresión', 'Velocidad de impresión', '26 s por página A0'],
        ['Impresión', 'Impresiones A1 por hora', '116'],
        RESOLUCION, AREA_T1700,
        ['Impresión', 'Memoria', '128 GB'],
        ['Impresión', 'Disco duro', '500 GB'],
        RED, ...PAPEL, TINTA_727,
        ['Características físicas', 'Dimensiones (an x f x al)', '1802 x 695 x 998 mm'],
        ['Características físicas', 'Peso', '72 kg'],
        ['Características físicas', 'Peso del embalaje', '113 kg'],
      ]),
    },
    {
      id: 'p-plt-hp-t830-a1', claves: ['T830', '24'], precio: 10810, stock: 1,
      nombre: 'Plotter HP DesignJet T830 A1 24" multifunción (importado)',
      descripcion: 'Plotter multifunción de 24": imprime, escanea y copia. Pantalla táctil, Wi-Fi y aplicación HP Smart.',
      especificaciones: specs('HP DesignJet T830', 'A1', '24"', 'Impresión, escaneo y copia', [
        ['Impresión', 'Velocidad de impresión', 'Hasta 0,27 min por página (modo rápido)'],
        RESOLUCION,
        ['Impresión', 'Memoria', '1024 MB'],
        ['Impresión', 'Lenguajes / software de impresión', 'HP Click, HP DesignJet Utility para Windows, aplicación HP Smart, aplicación HP Poster Web'],
        ['Escaneo', 'Resolución de escaneo', '600 ppp'],
        ['Escaneo', 'Velocidad de escaneo', 'Color: hasta 3,81 cm/s; escala de grises: hasta 11,43 cm/s'],
        ['Escaneo', 'Tamaño máximo de escaneo', '914 mm x 2,77 m'],
        ['Escaneo', 'Grosor máximo de escaneo', '0,8 mm'],
        ['Conectividad', 'Conectividad', 'USB, red y Wi-Fi'],
        ['Papel', 'Alimentación por rollo', 'Bobina de 914 mm x 45,7 m, con cortador'],
        TINTA_300, CABEZAL_830,
      ]),
    },
    {
      id: 'p-plt-hp-t830-a0', claves: ['T830', '36'], precio: 11810, stock: 1,
      nombre: 'Plotter HP DesignJet T830 A0 36" multifunción (importado)',
      descripcion: 'Plotter multifunción 3 en 1: imprime, escanea y copia planos hasta A0 (36"). Un A1 en 25 segundos, rollo con cortador automático y bandeja para A4 y A3.',
      especificaciones: specs('HP DesignJet T830', 'A0', '36" (91,4 cm)', 'Impresión, escaneo y copia', [
        ['Impresión', 'Velocidad de impresión', '25 s por página A1'],
        ['Impresión', 'Impresiones A1 por hora', '82 aprox.'],
        RESOLUCION,
        ['Conectividad', 'Conectividad', 'Wi-Fi Direct, Wi-Fi, Gigabit Ethernet; aplicación HP Smart para imprimir o escanear desde el teléfono o la tableta'],
        ['Papel', 'Alimentación por rollo', 'Hasta 50 m, con cortador automático'],
        ['Papel', 'Alimentador automático de hojas', 'Bandeja integrada A4 y A3 (hasta 50 hojas)'],
        TINTA_300, CABEZAL_830,
      ]),
    },
    {
      id: 'p-plt-hp-t2500-a0', claves: ['T2500'], precio: 12810, stock: 1,
      nombre: 'Plotter HP DesignJet T2500 A0 36" multifunción (importado)',
      descripcion: 'Plotter multifunción de 36" con escáner integrado: 21 segundos por página A0 y 180 impresiones A1 por hora. Memoria de 128 GB y disco de 500 GB.',
      especificaciones: specs('HP DesignJet T2500', 'A0', '36" (914 mm)', 'Impresión, escaneo y copia', [
        ['Impresión', 'Velocidad de impresión', '21 s por página A0'],
        ['Impresión', 'Impresiones A1 por hora', '180'],
        RESOLUCION, AREA_3MM,
        ['Impresión', 'Memoria', '128 GB'],
        ['Impresión', 'Disco duro', '500 GB'],
        ...ESCANEO_600, RED, ...PAPEL, TINTA_727,
        ['Características físicas', 'Peso', '82 kg'],
        ['Características físicas', 'Peso del embalaje', '113 kg'],
      ]),
    },
    {
      id: 'p-plt-hp-t2530-a0', claves: ['T2530'], precio: 13510, stock: 1,
      nombre: 'Plotter HP DesignJet T2530 A0 36" multifunción (importado)',
      imagen: 'img/plotter/hp/designjet-t2530.webp',
      descripcion: 'Plotter multifunción de 36" con escáner integrado: 21 segundos por página A0 y 180 impresiones A1 por hora. Memoria de 128 GB y disco de 500 GB.',
      especificaciones: specs('HP DesignJet T2530', 'A0', '36" (914 mm)', 'Impresión, escaneo y copia', [
        ['Impresión', 'Velocidad de impresión', '21 s por página A0'],
        ['Impresión', 'Impresiones A1 por hora', '180'],
        RESOLUCION, AREA_3MM,
        ['Impresión', 'Memoria', '128 GB'],
        ['Impresión', 'Disco duro', '500 GB'],
        ...ESCANEO_600, RED, ...PAPEL, TINTA_727,
        ['Características físicas', 'Peso', '82 kg'],
        ['Características físicas', 'Peso del embalaje', '113 kg'],
      ]),
    },
    {
      id: 'p-plt-hp-t930-a0', claves: ['T930'], precio: 14880, stock: 0,
      nombre: 'Plotter HP DesignJet T930 A0 36" multifunción (importado)',
      descripcion: 'Plotter de 36" que imprime, escanea y copia: 21 segundos por página A1 y 120 A1 por hora. Escaneo hasta 914 x 8000 mm y copias del 25 al 400 %.',
      especificaciones: specs('HP DesignJet T930', 'A0', '36" (914 mm)', 'Impresión, escaneo y copia', [
        ['Impresión', 'Velocidad de impresión', '21 s por página A1/D'],
        ['Impresión', 'Impresiones A1 por hora', '120'],
        RESOLUCION, AREA_3MM,
        ['Impresión', 'Memoria', '64 GB (procesamiento de archivos)'],
        ['Impresión', 'Disco duro', '320 GB'],
        ['Escaneo', 'Resolución de escaneo', 'Hasta 600 ppp'],
        ['Escaneo', 'Velocidad de escaneo', 'Color: hasta 6,35 cm/s (2,5"/s)'],
        ['Escaneo', 'Tamaño máximo de escaneo', '914 x 8000 mm'],
        ['Copiado', 'Reducción/ampliación', 'De 25 a 400 %'],
        ['Copiado', 'Máximo de copias', 'Hasta 99 copias'],
        RED, ...PAPEL, TINTA_727,
        ['Características físicas', 'Peso', '87 kg'],
        ['Características físicas', 'Peso del embalaje', '113 kg'],
      ]),
    },
    {
      id: 'p-plt-hp-t2600-a0', claves: ['T2600'], precio: 15810, stock: 1,
      nombre: 'Plotter HP DesignJet T2600 A0 36" multifunción (importado)',
      descripcion: 'Plotter multifunción de 36" con escáner integrado: 19 segundos por página A0 y 180 impresiones A1 por hora. Memoria de 128 GB y disco de 500 GB.',
      especificaciones: specs('HP DesignJet T2600', 'A0', '36" (914 mm)', 'Impresión, escaneo y copia', [
        ['Impresión', 'Velocidad de impresión', '19 s por página A0'],
        ['Impresión', 'Impresiones A1 por hora', '180'],
        RESOLUCION, AREA_3MM,
        ['Impresión', 'Memoria', '128 GB'],
        ['Impresión', 'Disco duro', '500 GB'],
        ...ESCANEO_600, RED, ...PAPEL, TINTA_727,
        ['Características físicas', 'Peso', '106 kg'],
        ['Características físicas', 'Peso del embalaje', '137 kg'],
      ]),
    },
  ];

  const plain = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const words = (text) => plain(text).split(/[^A-Z0-9]+/).filter(Boolean);

  /** Producto del catálogo que corresponde a un plotter de la lista (por id o por modelo), o null. */
  function match(item, products) {
    const byId = products.find((p) => p.id === item.id);
    if (byId) return byId;
    const found = products.filter((p) => {
      const name = words(p.nombre);
      return (p.categoria === 'plotter' || name.includes('PLOTTER') || name.includes('DESIGNJET'))
        && item.claves.every((clave) => name.some((w) => w === clave || w.endsWith(clave) || w === `${clave}GB`));
    });
    return found.length === 1 ? found[0] : null;
  }

  // Ya cargado: existe con su id, o el producto equivalente ya tiene las especificaciones de la lista.
  const loaded = (item, product) => product
    && (product.id === item.id || GR.specsOf(product).some((s) => s.nombre === 'Disco duro' || s.nombre === 'Procedencia'));

  function plan(products) {
    return PLOTTERS.map((item) => ({ item, product: match(item, products) }))
      .filter(({ item, product }) => !loaded(item, product));
  }

  function renderButton() {
    const actions = document.querySelector('#tab-productos .toolbar-actions');
    if (!actions || !GR.adminCatalog) return;
    const count = plan(GR.adminCatalog.products()).length;
    let button = document.getElementById('p-load-plotters');
    if (!count) { button?.remove(); return; }
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.id = 'p-load-plotters';
      button.title = 'Agrega al catálogo los plotters de la «Lista de plotter importados», con precio, stock y especificaciones';
      button.addEventListener('click', load);
      actions.prepend(button);
    }
    button.innerHTML = `${GR.icon('printer', 16)} Cargar ${count} plotters importados`;
  }

  async function load() {
    const button = document.getElementById('p-load-plotters');
    if (!GR.adminCatalog.canEdit()) return GR.toast('No hay conexión con Google Sheets. Recarga el panel e inténtalo de nuevo.', 'error');
    const products = GR.adminCatalog.products();
    const steps = plan(products);
    if (!steps.length) return renderButton();
    const updates = steps.filter((s) => s.product);
    const message = [
      `Se cargarán ${steps.length} plotters de la lista de importados:`,
      ...steps.map(({ item, product }) => `• ${item.nombre} — S/ ${item.precio.toFixed(2)}, stock ${item.stock}${product ? `\n   (completa el producto existente «${product.nombre}»)` : ''}`),
      updates.length ? '\nEn los productos existentes se reemplazan precio, stock, descripción y especificaciones; se conservan su nombre, foto y SKU.' : '',
      '\n¿Continuar?',
    ].filter(Boolean).join('\n');
    if (!window.confirm(message)) return;
    button.disabled = true;
    try {
      const fields = (item) => ({
        categoria: 'plotter', marca: 'HP', precio: item.precio, precio_oferta: null, stock: item.stock,
        descripcion: `${item.descripcion} ${ENTREGA}`, especificaciones: item.especificaciones.map((s) => ({ ...s })),
        garantia: 'Garantía incluida',
      });
      const next = products.map((p) => {
        const step = updates.find((s) => s.product.id === p.id);
        return step ? { ...p, ...fields(step.item), imagen: p.imagen || step.item.imagen || '' } : p;
      });
      steps.filter((s) => !s.product).forEach(({ item }) => {
        next.push({
          id: item.id, nombre: item.nombre, imagen: item.imagen || '', activo: true, sku: '', imagenes: [],
          ...fields(item),
        });
      });
      await GR.adminCatalog.save(next);
      GR.toast(`Listo: ${steps.length} plotters cargados en el catálogo.`);
    } catch (error) {
      GR.toast(`No se pudieron guardar los plotters: ${error.message}`, 'error');
    } finally {
      button.disabled = false;
      renderButton();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    GR.dataReady.then(() => {
      renderButton();
      // El panel termina de cargar el catálogo de Sheets un momento después.
      let tries = 0;
      const timer = setInterval(() => { renderButton(); if (++tries >= 10) clearInterval(timer); }, 1000);
    });
  });
})();
