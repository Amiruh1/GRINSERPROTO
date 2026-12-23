'use strict';
// Grinser · carga de equipos de las listas de la empresa: fotocopiadoras Ricoh («Full color A3» y «Blanco y negro
// de alta producción»), fotocopiadoras Canon («Full color») y los plotters HP DesignJet T730 y T3500.
// En el panel aparece el botón «Cargar fotocopiadoras y plotters» mientras falte algún equipo o alguno no tenga la
// ficha completa. Crea los que faltan y, en los que ya están, solo actualiza las especificaciones: no cambia su
// nombre, precio, stock ni fotos. Toda fotocopiadora sin garantía recibe la de GR.GARANTIA_FOTOCOPIADORA
// (12 meses o 10,000 copias). Los plotters no están en las listas: su precio y stock se piden al crearlos.
// Datos técnicos: fichas oficiales de Ricoh, Canon y HP. Precio (con IGV) y stock: listas de la empresa.
(function () {
  const GR = window.GR;
  const CATEGORIA = 'fotocopiadoras';
  const MARK = 'velocidad de escaneo'; // especificación que solo tienen los productos con la ficha completa
  const plain = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  // Especificaciones en el orden en que salen en la tienda y en la cotización.
  const FIELDS = [
    ['Información del producto', 'Formato estándar'], ['Información del producto', 'Color/B&N'],
    ['Información del producto', 'Tecnología'], ['Información del producto', 'Velocidad de numeración A4'],
    ['Información del producto', 'Gramaje mínimo de papel'], ['Información del producto', 'Gramaje máximo de papel'],
    ['Copiado', 'Resolución de copiado'], ['Copiado', 'Zoom'],
    ['Impresión', 'Resolución de impresión'], ['Impresión', 'Memoria'], ['Impresión', 'Disco duro'],
    ['Escaneo', 'Velocidad de escaneo'], ['Conectividad', 'Conectividad'],
    ['Papel', 'Alimentador de originales'], ['Papel', 'Capacidad de papel'],
    ['Consumibles', 'Rendimiento del tóner'], ['Consumibles', 'Rendimiento mensual recomendado'],
    ['Características físicas', 'Dimensiones (an x f x al)'], ['Características físicas', 'Peso'],
  ];

  const color = (ppm, extra) => ({
    'Formato estándar': 'A3 / A4 / SRA3', 'Color/B&N': 'Color', 'Tecnología': 'Láser', 'Velocidad de numeración A4': `${ppm} ppm`,
    'Gramaje mínimo de papel': '52 g/m²', 'Gramaje máximo de papel': '300 g/m²',
    'Resolución de copiado': '600 x 600 dpi', 'Zoom': '25 % a 400 %', 'Conectividad': 'LAN, USB y Wi-Fi', ...extra,
  });
  const bn = (ppm, extra) => ({
    'Formato estándar': 'A3 / A4', 'Color/B&N': 'Blanco y negro', 'Tecnología': 'Láser', 'Velocidad de numeración A4': `${ppm} ppm`,
    'Gramaje mínimo de papel': '52 g/m²', 'Gramaje máximo de papel': '300 g/m²',
    'Resolución de copiado': '600 x 600 dpi', 'Zoom': '25 % a 400 %', 'Resolución de impresión': 'Hasta 1200 x 1200 dpi',
    'Conectividad': 'LAN, USB y Wi-Fi', 'Rendimiento del tóner': 'Negro: 37,000 páginas', ...extra,
  });
  const tonerColor = (negro, cmy) => `Negro: ${negro} · Cian, magenta y amarillo: ${cmy} c/u`;

  // key: modelo sin espacios. Los modelos sin «precio» solo se actualizan (ya los ingresaste tú).
  const MODELOS = [
    // Canon imageRUNNER ADVANCE (lista «Full color» del 18/08/2026; fichas oficiales de Canon).
    { key: 'c256', marca: 'Canon', nombre: 'CANON IMAGERUNNER ADVANCE C256', precio: 2300, stock: 1, imagen: 'canon/ir-adv-c256', specs: color(25, {
      'Formato estándar': 'A4 / Oficio', 'Gramaje mínimo de papel': '60 g/m²', 'Gramaje máximo de papel': '220 g/m²',
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '4 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 60 imágenes por minuto, a color', 'Capacidad de papel': '650 hojas (máx. 2,300)',
      'Rendimiento del tóner': tonerColor('21,000', '19,000') }) },
    { key: 'c357', marca: 'Canon', nombre: 'CANON IMAGERUNNER ADVANCE DX C357', precio: 2600, stock: 1, imagen: 'canon/ir-adv-dx-c357', specs: color(35, {
      'Formato estándar': 'A4 / Oficio', 'Gramaje mínimo de papel': '60 g/m²', 'Gramaje máximo de papel': '220 g/m²',
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '3 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 200 imágenes por minuto a doble cara', 'Alimentador de originales': '100 hojas, una sola pasada',
      'Capacidad de papel': '650 hojas (máx. 2,300)', 'Rendimiento del tóner': tonerColor('21,000', '19,000'),
      'Dimensiones (an x f x al)': '519 x 658 x 638 mm' }) },
    { key: 'c3525', marca: 'Canon', nombre: 'CANON IMAGERUNNER ADVANCE C3525', precio: 3800, stock: 1, imagen: 'canon/ir-adv-c3525', specs: color(25, {
      'Gramaje máximo de papel': '300 g/m²', 'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '3 GB', 'Disco duro': '250 GB',
      'Velocidad de escaneo': 'Hasta 160 imágenes por minuto a doble cara', 'Alimentador de originales': '100 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 2,300)', 'Rendimiento del tóner': tonerColor('36,000', '19,000') }) },
    { key: 'c5560', marca: 'Canon', nombre: 'CANON IMAGERUNNER ADVANCE C5560', precio: 5800, stock: 4, imagen: 'canon/ir-adv-c5560', specs: color(60, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '4 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 160 imágenes por minuto a doble cara', 'Alimentador de originales': '150 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 6,350)', 'Rendimiento del tóner': tonerColor('69,000', '38,000') }) },
    { key: 'c5760', marca: 'Canon', nombre: 'CANON IMAGERUNNER ADVANCE DX C5760', precio: 6800, stock: 2, imagen: 'canon/ir-adv-dx-c5760', specs: color(60, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '4 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 270 imágenes por minuto a doble cara', 'Alimentador de originales': '200 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 6,350)', 'Rendimiento del tóner': tonerColor('69,000', '38,000') }) },
    // Ricoh
    { key: 'imc2000', nombre: 'RICOH IM C2000', precio: 3500, stock: 6, imagen: 'imc-2000', specs: color(20, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB (máx. 4 GB)', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 80 imágenes por minuto, a color', 'Alimentador de originales': '100 hojas',
      'Capacidad de papel': '1,200 hojas (máx. 2,300)', 'Rendimiento del tóner': tonerColor('16,500', '10,500'),
      'Dimensiones (an x f x al)': '587 x 685 x 913 mm', 'Peso': '91 kg' }) },
    { key: 'imc2500', nombre: 'RICOH IM C2500', precio: 3800, stock: 6, imagen: 'im-c2500', specs: color(25, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB (máx. 4 GB)', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 80 imágenes por minuto, a color', 'Alimentador de originales': '100 hojas',
      'Capacidad de papel': '1,200 hojas (máx. 2,300)', 'Rendimiento del tóner': tonerColor('16,500', '10,500'),
      'Dimensiones (an x f x al)': '587 x 685 x 913 mm', 'Peso': '91 kg' }) },
    { key: 'imc3000', nombre: 'RICOH IM C3000', precio: 4200, stock: 6, imagen: 'im-c3000', specs: color(30, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB (máx. 4 GB)', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 80 imágenes por minuto, a color', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 4,700)', 'Rendimiento del tóner': tonerColor('31,000', '19,000'),
      'Dimensiones (an x f x al)': '587 x 685 x 963 mm', 'Peso': '99 kg' }) },
    { key: 'mpc3504', nombre: 'RICOH MP C3504', precio: 4200, stock: 2, imagen: 'mp-c3504', specs: color(35, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB (máx. 4 GB)', 'Disco duro': '250 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 180 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 4,700)', 'Rendimiento del tóner': tonerColor('29,000', '18,000'),
      'Dimensiones (an x f x al)': '668 x 738 x 1205 mm (con bandejas)', 'Peso': '101 kg' }) },
    { key: 'mpc4503', nombre: 'RICOH MP C4503', precio: 3800, stock: 2, imagen: 'mp-c4503', specs: color(45, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '1.5 GB (máx. 2 GB)', 'Disco duro': '250 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 180 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 4,700)', 'Conectividad': 'LAN y USB', 'Rendimiento del tóner': tonerColor('29,000', '18,000'),
      'Dimensiones (an x f x al)': '587 x 685 x 963 mm', 'Peso': '100 kg' }) },
    { key: 'mpc6004', nombre: 'RICOH MP C6004', precio: 5200, stock: 1, imagen: 'mp-c6004', specs: color(60, {
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB (máx. 4 GB)', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 180 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '1,200 hojas (máx. 4,700)', 'Rendimiento del tóner': tonerColor('34,000', '26,000'),
      'Dimensiones (an x f x al)': '668 x 738 x 1205 mm (con bandejas)', 'Peso': '103 kg' }) },
    { key: 'mp7502', nombre: 'RICOH MP 7502', precio: 9850, stock: 1, imagen: 'mp-7502', specs: bn(75, {
      'Gramaje máximo de papel': '216 g/m²', 'Memoria': '1.5 GB', 'Disco duro': '250 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 176 imágenes por minuto a doble cara', 'Alimentador de originales': 'Automático, dúplex en una pasada',
      'Capacidad de papel': '4,300 hojas (máx. 8,300)', 'Conectividad': 'LAN y USB', 'Rendimiento mensual recomendado': '100,000 impresiones',
      'Dimensiones (an x f x al)': '690 x 799 x 1171 mm', 'Peso': '214 kg' }) },
    { key: 'mp7503', nombre: 'RICOH MP 7503', precio: 11800, stock: 1, imagen: 'mp-7503', specs: bn(75, {
      'Memoria': '2 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 220 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '4,300 hojas (máx. 8,300)', 'Rendimiento mensual recomendado': '250,000 impresiones',
      'Dimensiones (an x f x al)': '690 x 803 x 1161 mm', 'Peso': '200 kg' }) },
    { key: 'mp9003', nombre: 'RICOH MP 9003', precio: 12800, stock: 1, imagen: 'mp-9003', specs: bn(90, {
      'Memoria': '2 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 220 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '4,300 hojas (máx. 8,300)', 'Rendimiento mensual recomendado': '250,000 impresiones',
      'Dimensiones (an x f x al)': '690 x 803 x 1161 mm', 'Peso': '200 kg' }) },
    { key: 'im8000', nombre: 'RICOH IM 8000', precio: 13800, stock: 1, imagen: 'im-8000', specs: bn(80, {
      'Memoria': '2 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 240 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '4,300 hojas (máx. 8,700)', 'Rendimiento mensual recomendado': '250,000 impresiones',
      'Dimensiones (an x f x al)': '690 x 883 x 1161 mm', 'Peso': '200 kg' }) },
    { key: 'im9000', nombre: 'RICOH IM 9000', precio: 15800, stock: 1, imagen: 'im-9000', specs: bn(90, {
      'Memoria': '2 GB', 'Disco duro': '320 GB (opcional)',
      'Velocidad de escaneo': 'Hasta 240 imágenes por minuto a doble cara', 'Alimentador de originales': '220 hojas, una sola pasada',
      'Capacidad de papel': '4,300 hojas (máx. 8,700)', 'Rendimiento mensual recomendado': '250,000 impresiones',
      'Dimensiones (an x f x al)': '690 x 883 x 1161 mm', 'Peso': '200 kg' }) },
    // Ya estaban en el catálogo.
    { key: 'imc300', specs: {
      'Formato estándar': 'A4', 'Color/B&N': 'Color', 'Tecnología': 'Láser', 'Velocidad de numeración A4': '30 ppm',
      'Gramaje mínimo de papel': '60 g/m²', 'Gramaje máximo de papel': '220 g/m²', 'Resolución de impresión': 'Hasta 1200 x 1200 dpi',
      'Memoria': '2 GB', 'Disco duro': '320 GB', 'Velocidad de escaneo': '40 ppm (una cara) / 80 ppm (doble cara)',
      'Conectividad': 'LAN y USB (Wi-Fi opcional)', 'Alimentador de originales': '50 hojas', 'Capacidad de papel': '350 hojas (máx. 2,000)',
      'Dimensiones (an x f x al)': '498 x 561 x 510 mm', 'Peso': '47 kg' } },
    { key: 'im350', specs: {
      'Formato estándar': 'A4', 'Color/B&N': 'Blanco y negro', 'Tecnología': 'Láser', 'Velocidad de numeración A4': '35 ppm',
      'Gramaje mínimo de papel': '52 g/m²', 'Gramaje máximo de papel': '256 g/m²', 'Zoom': '25 % a 400 %',
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB', 'Disco duro': '320 GB',
      'Velocidad de escaneo': 'Hasta 45 imágenes por minuto', 'Conectividad': 'LAN y USB (Wi-Fi opcional)',
      'Alimentador de originales': '50 hojas', 'Capacidad de papel': '500 hojas (máx. 2,100)', 'Rendimiento del tóner': 'Negro: 14,000 páginas',
      'Dimensiones (an x f x al)': '476 x 442 x 510 mm', 'Peso': '30.5 kg' } },
    { key: 'im430', specs: {
      'Formato estándar': 'A4', 'Color/B&N': 'Blanco y negro', 'Tecnología': 'Láser', 'Velocidad de numeración A4': '43 ppm',
      'Gramaje mínimo de papel': '52 g/m²', 'Gramaje máximo de papel': '256 g/m²', 'Zoom': '25 % a 400 %',
      'Resolución de impresión': 'Hasta 1200 x 1200 dpi', 'Memoria': '2 GB', 'Disco duro': '320 GB',
      'Velocidad de escaneo': 'Hasta 45 imágenes por minuto', 'Conectividad': 'LAN y USB (Wi-Fi opcional)',
      'Alimentador de originales': '50 hojas', 'Capacidad de papel': '500 hojas (máx. 2,100)',
      'Dimensiones (an x f x al)': '476 x 442 x 510 mm', 'Peso': '30.5 kg' } },
  ];

  // Plotters HP DesignJet (fichas oficiales de HP). Mismo orden de especificaciones que los otros plotters.
  const spec = (rows) => rows.map(([grupo, nombre, valor]) => ({ grupo, nombre, valor }));
  const PLOTTERS = [{
    modelo: 'T730',
    nombre: 'Plotter HP DesignJet T730 A0 36" (importado)',
    descripcion: 'Plotter de 36" para planos, renders y presentaciones hasta A0. Imprime un A1 en 25 segundos, con Wi-Fi, Wi-Fi Direct y Gigabit Ethernet, y se puede imprimir desde el celular. Precio incluye IGV. Entrega en un máximo de 48 horas, previa conformidad del depósito.',
    imagen: 'img/plotter/hp/designjet-t730.webp',
    especificaciones: [
      ['Información del producto', 'Modelo', 'HP DesignJet T730 (F9A29)'],
      ['Información del producto', 'Tecnología', 'Inyección de tinta térmica HP'],
      ['Información del producto', 'Color/B&N', 'Color'],
      ['Información del producto', 'Formato estándar', 'A0'],
      ['Información del producto', 'Ancho máximo de impresión', '36" (91,4 cm)'],
      ['Información del producto', 'Funciones', 'Impresión'],
      ['Información del producto', 'Procedencia', 'Importado'],
      ['Impresión', 'Velocidad de impresión', '25 s por página A1'],
      ['Impresión', 'Impresiones A1 por hora', '82 aprox.'],
      ['Impresión', 'Resolución de impresión', 'Hasta 2400 x 1200 ppp optimizados'],
      ['Impresión', 'Memoria', '1 GB'],
      ['Conectividad', 'Conectividad', 'Gigabit Ethernet, Wi-Fi, Wi-Fi Direct y USB 2.0; impresión desde el celular con HP Smart y Apple AirPrint'],
      ['Papel', 'Alimentación por rollo', 'Rollos de 279 a 914 mm, con cortador automático'],
      ['Papel', 'Alimentador automático de hojas', 'Bandeja de entrada para hojas A4 y A3'],
      ['Papel', 'Grosor del papel', 'Hasta 0,3 mm'],
      ['Consumibles', 'Tintas', 'HP 728: negro mate 69 o 300 ml; cian, magenta y amarillo 40, 130 o 300 ml'],
      ['Consumibles', 'Cabezal de impresión', 'HP 729 (F9J81A)'],
      ['Características físicas', 'Dimensiones (an x f x al)', '1403 x 583 x 1155 mm'],
      ['Características físicas', 'Peso', '48 kg'],
      ['Información del producto', 'Marca', 'HP'],
    ].map(([grupo, nombre, valor]) => ({ grupo, nombre, valor })),
  }, {
    modelo: 'T3500',
    nombre: 'Plotter HP DesignJet T3500 A0 36" multifunción de producción (importado)',
    descripcion: 'Plotter multifunción de producción de 36": imprime, escanea y copia planos hasta A0. Un A1 en 21 segundos (120 A1 por hora), dos rollos con cambio automático y apilador integrado para 100 planos A1. Precio incluye IGV. Entrega en un máximo de 48 horas, previa conformidad del depósito.',
    imagen: 'img/plotter/hp/designjet-t3500.webp',
    especificaciones: spec([
      ['Información del producto', 'Modelo', 'HP DesignJet T3500 Production eMFP (B9E24A)'],
      ['Información del producto', 'Tecnología', 'Inyección de tinta térmica HP'],
      ['Información del producto', 'Color/B&N', 'Color'],
      ['Información del producto', 'Formato estándar', 'A0'],
      ['Información del producto', 'Ancho máximo de impresión', '36" (91,4 cm)'],
      ['Información del producto', 'Funciones', 'Impresión, escaneo y copia'],
      ['Información del producto', 'Procedencia', 'Importado'],
      ['Impresión', 'Velocidad de impresión', '21 s por página A1'],
      ['Impresión', 'Impresiones A1 por hora', '120 aprox.'],
      ['Impresión', 'Resolución de impresión', 'Hasta 2400 x 1200 ppp optimizados'],
      ['Impresión', 'Memoria', '128 GB (virtual), disco duro de 500 GB cifrado'],
      ['Escaneo', 'Resolución de escaneo y copia', 'Hasta 600 ppp'],
      ['Escaneo', 'Velocidad de escaneo', 'Color: 6,35 cm/s · Escala de grises: 19,05 cm/s'],
      ['Conectividad', 'Conectividad', 'Gigabit Ethernet y USB 2.0; impresión por correo y desde memoria USB'],
      ['Papel', 'Alimentación por rollo', 'Dos rollos de 279 a 914 mm con cambio automático, cortador automático'],
      ['Papel', 'Salida', 'Apilador integrado para hasta 100 planos A1'],
      ['Papel', 'Grosor del papel', 'Hasta 0,5 mm'],
      ['Consumibles', 'Tintas', 'HP 764 de 300 ml: cian, magenta, amarillo, gris, negro foto y negro mate'],
      ['Consumibles', 'Cabezal de impresión', 'HP 727 (B3P06A)'],
      ['Características físicas', 'Dimensiones (an x f x al)', '1400 x 784 x 1109 mm'],
      ['Características físicas', 'Peso', '114 kg'],
      ['Información del producto', 'Marca', 'HP'],
    ]),
  }];
  const hasPlotter = (products, plotter) => products.some((p) => p.categoria === 'plotter'
    && new RegExp(`designjet\\s*${plotter.modelo}\\b`, 'i').test(p.nombre));

  const specsOf = (modelo) => FIELDS.filter(([, nombre]) => modelo.specs[nombre])
    .map(([grupo, nombre]) => ({ grupo, nombre, valor: modelo.specs[nombre] }));
  /** «RICOH IM C300» → «imc300»; Canon: «c3525» (js/fichas-tecnicas.js). */
  const keyOf = (product) => GR.modeloCopiadora(/canon/i.test(product.marca || '') ? `canon ${product.nombre}` : product.nombre);

  const matches = (products, modelo) => products.filter((p) => p.categoria === CATEGORIA && keyOf(p) === modelo.key);
  const incomplete = (product) => !GR.specsOf(product).some((spec) => plain(spec.nombre) === MARK);

  function plan(products) {
    const nuevos = MODELOS.filter((m) => m.precio && !matches(products, m).length);
    const actualizar = MODELOS.flatMap((m) => matches(products, m).filter(incomplete).map((p) => ({ id: p.id, modelo: m })));
    const garantia = products.filter((p) => p.categoria === CATEGORIA && !String(p.garantia || '').trim()).map((p) => p.id);
    const plotters = PLOTTERS.filter((pl) => !hasPlotter(products, pl));
    // Plotters sin garantía propia (vacía o la genérica «Garantía incluida»): pasan a la de plotters.
    const garantiaPlotter = products.filter((p) => p.categoria === 'plotter' && (!String(p.garantia || '').trim() || /^garant[ií]a incluida$/i.test(String(p.garantia).trim()))).map((p) => p.id);
    return { nuevos, actualizar, garantia, plotters, garantiaPlotter };
  }

  /** Ficha nueva; las características que el administrador agregó por su cuenta se conservan. */
  function withSpecs(product, modelo) {
    const next = specsOf(modelo);
    const names = new Set(next.map((spec) => plain(spec.nombre)));
    const own = GR.specsOf(product).filter((spec) => !names.has(plain(spec.nombre)) && plain(spec.nombre) !== 'marca');
    return [...next, ...own, { grupo: 'Información del producto', nombre: 'Marca', valor: product.marca || modelo.marca || 'Ricoh' }];
  }

  /** precios: Map(modelo del plotter → { precio, stock }) que escribió el administrador; los que falten no se crean. */
  function build(products, precios = new Map()) {
    const { nuevos, actualizar, garantia, plotters, garantiaPlotter } = plan(products);
    const sinGarantia = new Set(garantia);
    const plotterNuevaGarantia = new Set(garantiaPlotter);
    const byId = new Map(actualizar.map((item) => [item.id, item.modelo]));
    const lastSku = (prefix) => Math.max(0, ...products.map((p) => Number((String(p.sku || '').match(new RegExp(`^${prefix}-(\\d+)$`, 'i')) || [])[1]) || 0));
    const sku = { RIC: lastSku('RIC'), CAN: lastSku('CAN') };
    return [
      ...products.map((p) => (byId.has(p.id) || sinGarantia.has(p.id) ? {
        ...p,
        especificaciones: byId.has(p.id) ? withSpecs(p, byId.get(p.id)) : p.especificaciones,
        garantia: sinGarantia.has(p.id) ? GR.GARANTIA_FOTOCOPIADORA : p.garantia,
      } : plotterNuevaGarantia.has(p.id) ? { ...p, garantia: GR.GARANTIA_PLOTTER } : p)),
      ...nuevos.map((m) => {
        const marca = m.marca || 'Ricoh';
        const prefix = marca === 'Canon' ? 'CAN' : 'RIC';
        return {
          id: GR.uid('p'), nombre: m.nombre, categoria: CATEGORIA, marca, precio: m.precio, precio_oferta: null, stock: m.stock,
          descripcion: '', imagen: `img/fotocopiadoras/${m.imagen.includes('/') ? m.imagen : `ricoh/${m.imagen}`}.webp`, activo: true,
          sku: `${prefix}-${String(++sku[prefix]).padStart(3, '0')}`,
          imagenes: [], especificaciones: withSpecs({ marca }, m), garantia: GR.GARANTIA_FOTOCOPIADORA,
        };
      }),
      ...plotters.filter((pl) => precios.has(pl.modelo)).map((pl) => ({
        id: GR.uid('p'), nombre: pl.nombre, categoria: 'plotter', marca: 'HP', precio: precios.get(pl.modelo).precio, precio_oferta: null,
        stock: precios.get(pl.modelo).stock, descripcion: pl.descripcion, imagen: pl.imagen, activo: true, sku: '', imagenes: [],
        especificaciones: pl.especificaciones, garantia: GR.GARANTIA_PLOTTER,
      })),
    ];
  }

  function renderButton() {
    const actions = document.querySelector('#tab-productos .toolbar-actions');
    if (!actions || !GR.adminCatalog) return;
    const { nuevos, actualizar, garantia, plotters, garantiaPlotter } = plan(GR.adminCatalog.products());
    let button = document.getElementById('p-ricoh-copiers');
    if (!nuevos.length && !actualizar.length && !garantia.length && !plotters.length && !garantiaPlotter.length) { button?.remove(); return; }
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn';
      button.id = 'p-ricoh-copiers';
      button.title = 'Crea las fotocopiadoras Ricoh y Canon de las listas y los plotters HP T730 y T3500, y completa la ficha técnica de las que ya están';
      button.addEventListener('click', load);
      actions.prepend(button);
    }
    button.innerHTML = `${GR.icon('copier', 16)} Cargar fotocopiadoras y plotters`;
  }

  async function load() {
    const button = document.getElementById('p-ricoh-copiers');
    if (!GR.adminCatalog.canEdit()) return GR.toast('No hay conexión con Google Sheets. Recarga el panel e inténtalo de nuevo.', 'error');
    const products = GR.adminCatalog.products();
    const { nuevos, actualizar, garantia, plotters, garantiaPlotter } = plan(products);
    // Los plotters no están en las listas de precios: se piden aquí. Vacío o «Cancelar» = no crearlo esta vez.
    const precios = new Map();
    for (const pl of plotters) {
      const precio = Number(String(window.prompt(`Precio de venta del plotter HP DesignJet ${pl.modelo} (S/, con IGV). Déjalo vacío si aún no quieres crearlo:`, '') || '').replace(/[^\d.]/g, ''));
      if (precio > 0) {
        const stock = Math.max(0, Math.round(Number(window.prompt(`Stock del plotter HP DesignJet ${pl.modelo}:`, '1')) || 0));
        precios.set(pl.modelo, { precio, stock });
      }
    }
    const creaPlotter = precios.size;
    const nombresPlotter = [...precios.keys()].map((m) => `HP DesignJet ${m}`).join(' y ');
    if (!nuevos.length && !actualizar.length && !garantia.length && !creaPlotter && !garantiaPlotter.length) return;
    if (!window.confirm(`Se crearán ${nuevos.length} fotocopiadoras${creaPlotter ? ` y ${creaPlotter === 1 ? 'el plotter' : 'los plotters'} ${nombresPlotter}` : ''}, se actualizará la ficha técnica de ${actualizar.length} y se pondrá la garantía «${GR.GARANTIA_FOTOCOPIADORA}» a ${garantia.length} fotocopiadoras que no la tienen${garantiaPlotter.length ? ` y «${GR.GARANTIA_PLOTTER}» a ${garantiaPlotter.length} plotter${garantiaPlotter.length === 1 ? '' : 's'} del catálogo` : ''}. No cambia precios ni stock de las que ya están. ¿Continuar?`)) return;
    button.disabled = true;
    try {
      await GR.adminCatalog.save(build(products, precios));
      GR.toast(`Listo: ${nuevos.length} fotocopiadoras${creaPlotter ? ` y ${creaPlotter} plotter${creaPlotter === 1 ? '' : 's'}` : ''} creados, ${actualizar.length} fichas actualizadas ${garantia.length} garantías agregadas y ${garantiaPlotter.length} plotters con garantía nueva.`);
    } catch (error) {
      GR.toast(`No se pudieron guardar los cambios: ${error.message}`, 'error');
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
