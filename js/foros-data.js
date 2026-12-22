'use strict';
// Grinser · contenido de fábrica de los Foros y tutoriales (lo usan paginas_html/foros.html y el panel).
// El administrador puede editar, ocultar o agregar temas desde el panel («Foros y tutoriales»): esos cambios se
// guardan en Google Sheets (google-apps-script/ForosGrinser.gs) y, si tienen el mismo id, reemplazan a estos.
//
// Cada tema: id, rol (cliente | tecnico | distribuidor), icono, titulo, resumen,
// videos [{ url, titulo, autor }] (el primero se muestra grande), pasos [texto], consejo,
// enlace { texto, pagina } (opcional: página de la tienda dentro de paginas_html).
// Los videos son de YouTube, de sus autores (fabricantes, distribuidores y técnicos); se revisó que existan y
// que permitan mostrarse dentro de otra página.
(function () {
  const GR = window.GR;
  const yt = (id, titulo, autor) => ({ url: `https://www.youtube.com/watch?v=${id}`, titulo, autor });

  GR.FOROS_INFO = {
    cliente: { titulo: 'Foro de clientes', intro: 'Guías y videos para usar tu fotocopiadora, impresora o plotter en el día a día.' },
    tecnico: { titulo: 'Foro de técnicos', intro: 'Procedimientos, códigos de error y repuestos para técnicos aceptados por Grinser.' },
    distribuidor: { titulo: 'Foro de distribuidores', intro: 'Cómo comprar, argumentos de venta y material para presentar los equipos a tus clientes.' },
  };

  GR.FOROS_ICONOS = ['drop', 'info', 'copier', 'printer', 'file', 'eye', 'mail', 'wrench', 'shield', 'tag', 'cart', 'briefcase', 'handshake', 'target', 'truck', 'headset', 'check', 'clock'];

  GR.FOROS_TEMAS_BASE = [
    // ── Clientes ─────────────────────────────────────────────────────────────
    {
      id: 'cambiar-toner', rol: 'cliente', icono: 'drop',
      titulo: 'Cómo cambiar el tóner',
      resumen: 'Reemplaza el cartucho o la botella de tóner cuando el equipo te avise que se agotó.',
      videos: [
        yt('lGrfiT5lcwA', '¿Cómo cambiar tóner para fotocopiadora Ricoh?', 'Cosolem Soluciones Empresariales'),
        yt('Y2OUkRFQKaU', 'Cambio de tóner Ricoh IM C2000 a IM C6000 (incluye IM C3000)', 'GB Copiers'),
        yt('IaDomCXu2po', 'Cambio de tóner Canon imageRUNNER ADVANCE C5560i / C5550i / C5540i / C5535i', 'Techno Graph'),
      ],
      pasos: [
        'Cuando el equipo muestre «Tóner agotado» o «Reemplace el tóner», ten a mano el tóner de tu modelo. El código está en el tóner usado o en el manual; si tienes dudas, escríbenos.',
        'Abre la puerta frontal del equipo.',
        'Retira el tóner usado: según el modelo, gira la palanca o el propio tóner y jálalo hacia ti con cuidado.',
        'Agita el tóner nuevo de lado a lado 5 o 6 veces para soltar el polvo.',
        'Quita la cinta o la tapa de protección, si tiene.',
        'Inserta el tóner nuevo hasta el fondo y gíralo o baja la palanca hasta que quede fijo.',
        'Cierra la puerta y espera a que el equipo termine de prepararse.',
      ],
      consejo: 'No toques la boca del tóner ni los rodillos. Guarda el tóner usado en la bolsa del nuevo para no ensuciar.',
      enlace: { texto: 'Ver tóner en el catálogo', pagina: 'repuestos-insumos.html' },
    },
    {
      id: 'toner-residual', rol: 'cliente', icono: 'drop',
      titulo: 'Cómo cambiar la botella de tóner residual',
      resumen: 'Cuando el equipo dice «Recipiente de tóner residual lleno», hay que cambiar esa botella (no es el tóner nuevo).',
      videos: [yt('IbEC4qOgc0c', 'Cambio de la botella de tóner residual en equipos Ricoh / Savin MP e IM', 'Advance Business Systems')],
      pasos: [
        'Confirma el mensaje: «tóner residual» o «waste toner» se refiere a la botella donde se junta el tóner usado.',
        'Abre la puerta frontal y ubica la botella de tóner residual (suele estar a un lado o debajo de los tóneres).',
        'Retírala despacio y sin inclinarla, para que no se derrame el polvo.',
        'Tapa sus orificios con las tapas que trae la propia botella y guárdala en una bolsa.',
        'Coloca la botella nueva hasta que encaje y cierra la puerta.',
      ],
      consejo: 'No vacíes ni reutilices la botella usada. Si el tóner mancha tu ropa, sacúdelo en seco y lava con agua fría: el agua caliente lo fija.',
    },
    {
      id: 'ver-contador', rol: 'cliente', icono: 'info',
      titulo: 'Cómo ver el contador de copias',
      resumen: 'Consulta cuántas copias e impresiones lleva tu equipo, en blanco y negro y a color.',
      videos: [
        yt('H0yVdaLtZ8I', '¿Cuántas copias tiene tu Ricoh? Cómo sacar los contadores', 'KovalTek'),
        yt('QfYDnwjggTA', 'Cómo ver e imprimir los contadores de Ricoh (color y blanco y negro)', 'TECNIRICOH'),
      ],
      pasos: [
        'Busca en el panel la tecla o el menú del contador. Suele estar en: Ricoh → «Herramientas de usuario / Contador»; Canon → tecla «Contador / Información del dispositivo»; Konica Minolta → «Utilidad» → «Contador»; Kyocera → «Menú Sistema / Contador».',
        'Elige «Contador» en la pantalla.',
        'Anota el total. En equipos a color aparecen por separado el contador de blanco y negro y el de color.',
        'Si el equipo lo permite, pulsa «Imprimir lista del contador» para tenerlo en papel.',
      ],
      consejo: 'Si te pedimos el contador para un servicio, envíanos una foto de la pantalla por WhatsApp.',
    },
    {
      id: 'atasco-papel', rol: 'cliente', icono: 'copier',
      titulo: 'Cómo retirar un atasco de papel',
      resumen: 'Saca el papel atascado sin dañar el equipo.',
      videos: [
        yt('W_KJ_Qp9NKE', '¿Cómo solucionar los atascos de papel en tu impresora multifuncional?', 'Ricoh España'),
        yt('n3VOW11dUZI', 'Atasco de papel Ricoh: cómo solucionarlo paso a paso', 'KovalTek'),
      ],
      pasos: [
        'Mira la pantalla: el equipo indica dónde está el atasco (bandeja, puerta lateral, alimentador o salida).',
        'Abre solo la puerta o bandeja que indica la pantalla.',
        'Jala el papel despacio, con las dos manos y en la dirección en que avanza, para que no se rompa.',
        'Si se rompió, revisa que no queden pedazos dentro.',
        'Cierra todas las puertas. El aviso debe desaparecer solo.',
      ],
      consejo: 'Cuidado: la zona del fusor (cerca de la salida del papel) puede estar muy caliente. Si el atasco se repite, escríbenos.',
    },
    {
      id: 'cargar-papel', rol: 'cliente', icono: 'file',
      titulo: 'Cómo cargar papel en las bandejas',
      resumen: 'Coloca el papel correctamente para evitar atascos y hojas torcidas.',
      videos: [],
      pasos: [
        'Jala la bandeja hasta el tope.',
        'Airea las hojas abanicándolas para que no se peguen entre sí.',
        'Coloca el papel y ajusta las guías laterales y del fondo al tamaño de la hoja.',
        'No pases la marca de llenado máximo que tiene la bandeja.',
        'Cierra la bandeja y, si la pantalla lo pide, confirma el tamaño y tipo de papel.',
      ],
      consejo: 'Usa papel seco y sin arrugas. El papel húmedo es una de las causas más comunes de atascos.',
    },
    {
      id: 'limpiar-vidrio', rol: 'cliente', icono: 'eye',
      titulo: 'Cómo limpiar el vidrio y quitar líneas en las copias',
      resumen: 'Elimina las manchas y las líneas que salen en las copias o escaneos.',
      videos: [
        yt('Pqs1IVT82KE', 'Corregir líneas en copias y escáner (Ricoh y otras marcas)', 'Mundo Ricoh Medellín'),
        yt('qQEoETYMhx4', 'Cómo limpiar el vidrio de rendija de una copiadora', 'Cyan Sky Copier Technologies'),
      ],
      pasos: [
        'Levanta la tapa o el alimentador de originales.',
        'Humedece ligeramente con agua un paño suave que no suelte pelusa. No rocíes líquido directamente sobre el vidrio.',
        'Limpia el vidrio grande y también la franja angosta de vidrio que está a su lado: esa franja es la que lee las hojas del alimentador.',
        'Seca con un paño seco y cierra la tapa.',
      ],
      consejo: 'Si la línea sale solo cuando usas el alimentador, casi siempre es suciedad en la franja angosta. Si sale también al imprimir desde la PC, escríbenos: es otra pieza.',
    },
    {
      id: 'escanear-correo', rol: 'cliente', icono: 'mail',
      titulo: 'Cómo escanear y enviar a un correo',
      resumen: 'Digitaliza documentos y recíbelos en PDF en tu correo.',
      videos: [yt('xcgZK9-akeM', 'Cómo escanear a correo en una fotocopiadora Ricoh', 'Novedades y trucos')],
      pasos: [
        'Coloca el documento en el vidrio (boca abajo) o en el alimentador (boca arriba).',
        'En la pantalla, entra a «Escáner».',
        'Elige el destinatario de la libreta de direcciones o escribe el correo.',
        'Revisa el formato (PDF), la resolución (200 o 300 ppp alcanza para documentos) y si es a una o dos caras.',
        'Pulsa «Inicio» y espera el mensaje de envío completado.',
      ],
      consejo: 'Para enviar correos, el equipo debe estar configurado con un servidor de correo. Si no aparece la opción o da error, pídenos la configuración.',
    },
    {
      id: 'plotter-cargar-rollo', rol: 'cliente', icono: 'printer',
      titulo: 'Plotter HP DesignJet: cómo cargar un rollo de papel',
      resumen: 'Coloca un rollo nuevo en los plotters HP DesignJet T630, T650 y similares.',
      videos: [
        yt('eAZHMl7AQaY', 'HP DesignJet T630: carga de rollo de papel (A0/A1)', 'IT Resolve'),
        yt('klc34W_-qAI', 'Carga de rollo A0 - A1 en plotter HP DesignJet T730', 'ADEMSIS S.A.C'),
      ],
      pasos: [
        'En la pantalla del plotter, toca el ícono de papel y elige cargar rollo: el plotter te guía paso a paso.',
        'Abre la cubierta del rollo y retira el rollo anterior, si lo hay.',
        'Coloca el rollo nuevo en su lugar respetando la orientación que muestra la pantalla.',
        'Corta el borde del papel recto y guíalo por la ranura hasta que el plotter lo tome solo.',
        'Indica en la pantalla el tipo de papel que cargaste (bond, fotográfico, etc.).',
        'Cierra la cubierta.',
      ],
      consejo: 'Elegir el tipo de papel correcto en la pantalla mejora la calidad y evita que la tinta se corra.',
    },
    {
      id: 'plotter-cartuchos', rol: 'cliente', icono: 'drop',
      titulo: 'Plotter HP DesignJet: cómo cambiar un cartucho de tinta',
      resumen: 'Reemplaza el cartucho de tinta en los plotters HP DesignJet T630 y T650 (cartuchos HP 712).',
      videos: [yt('QsZFCJ90Fn4', 'HP DesignJet T630: cambio de cartucho de tinta', 'IT Resolve')],
      pasos: [
        'Revisa en la pantalla qué color está agotado o por agotarse.',
        'Abre la tapa de los cartuchos.',
        'Retira el cartucho del color indicado.',
        'Inserta el cartucho nuevo en la ranura de su color hasta que encaje.',
        'Cierra la tapa y espera a que el plotter reconozca el cartucho.',
      ],
      consejo: 'No es necesario cambiar el cartucho apenas aparece el aviso de tinta baja: puedes seguir imprimiendo hasta que el plotter pida el cambio.',
      enlace: { texto: 'Ver cartuchos en el catálogo', pagina: 'repuestos-insumos.html' },
    },
    {
      id: 'antes-de-llamar', rol: 'cliente', icono: 'headset',
      titulo: 'Antes de pedir servicio técnico',
      resumen: 'Cuatro cosas que puedes revisar tú mismo y que nos ayudan a atenderte más rápido.',
      videos: [],
      pasos: [
        'Apaga el equipo con su botón, espera un minuto y vuelve a encenderlo. Muchas fallas pasajeras se resuelven así.',
        'Lee el mensaje de la pantalla y anota el código de error, si aparece (por ejemplo «SC 542» o «E000»).',
        'Toma una foto de la pantalla y, si la falla sale en las copias, de una hoja impresa.',
        'Ten a mano el modelo del equipo y el contador.',
        'Escríbenos por WhatsApp con esos datos.',
      ],
      consejo: 'No desarmes piezas ni uses objetos metálicos para sacar papel: puedes dañar el equipo y perder la garantía.',
    },

    // ── Técnicos ─────────────────────────────────────────────────────────────
    {
      id: 'modo-servicio-ricoh', rol: 'tecnico', icono: 'wrench',
      titulo: 'Ricoh: cómo entrar al modo SP (servicio)',
      resumen: 'Acceso al modo de servicio en equipos Ricoh para revisar contadores, ajustes y registros de error.',
      videos: [
        yt('5FML02ISeAw', 'Cómo entrar a modo servicio Ricoh (2851, 3351, 4000, 4001, 5000, 5001 y otras)', 'Tutoriales Builes'),
        yt('1wOT_fVFhZI', 'Modo SP en Ricoh MP C3503', 'Print Copy Fix'),
        yt('626mgUiKvD0', 'Cómo entrar al modo de servicio (SP) en Ricoh', 'Printer Panic Patrol'),
      ],
      pasos: [
        'En la mayoría de equipos con teclado físico: pulsa «Borrar/Parar» (Clear/Stop), marca 1 0 7 y mantén pulsado «Borrar/Parar» unos 3 segundos.',
        'En equipos con Smart Operation Panel la secuencia cambia según el modelo y el firmware: revisa el manual de servicio del equipo.',
        'Al salir, usa siempre la opción «Salir» del modo SP para que el equipo guarde y vuelva al modo normal.',
      ],
      consejo: 'Antes de cambiar un valor SP, anota el valor original. Un ajuste incorrecto puede afectar la calidad de imagen o bloquear el equipo.',
    },
    {
      id: 'modo-servicio-canon', rol: 'tecnico', icono: 'wrench',
      titulo: 'Canon imageRUNNER ADVANCE: cómo entrar al modo de servicio',
      resumen: 'Acceso al modo de servicio en la serie imageRUNNER ADVANCE.',
      videos: [
        yt('8ThUpG79xw4', 'Acceso al modo de servicio en la serie imageRUNNER ADVANCE', 'Copy-Pro'),
        yt('hB9iv8ZjQqU', 'Modo de servicio en Canon imageRUNNER ADVANCE (C3320, C3330, 4500+)', 'Electronics&Computers'),
      ],
      pasos: [
        'En la mayoría de modelos: pulsa la tecla «Configuración/Registro», luego pulsa a la vez las teclas 2 y 8, y otra vez «Configuración/Registro».',
        'En los modelos con panel táctil sin teclado físico, abre el teclado numérico en pantalla y repite la secuencia.',
        'El nivel 2 del modo de servicio guarda los ajustes avanzados: úsalo solo si sabes lo que vas a cambiar.',
      ],
      consejo: 'La secuencia puede variar según el modelo y el firmware. Confírmala en el manual de servicio del equipo.',
    },
    {
      id: 'codigos-sc-ricoh', rol: 'tecnico', icono: 'info',
      titulo: 'Ricoh: cómo leer los códigos SC',
      resumen: 'El primer dígito del código SC indica en qué sistema del equipo está la falla.',
      videos: [
        yt('ZXdAjEhz_hc', 'Códigos SC de Ricoh', 'COPY-EXPERT by Tomasz Jemiołek'),
        yt('Emz7GiOgh4U', 'Cómo resetear códigos de error y atascos en Ricoh MP y MP C', 'TECNIRICOH'),
      ],
      pasos: [
        'SC1xx: escaneo · SC2xx: escritura láser · SC3xx: carga, revelado e imagen · SC4xx: transferencia y separación.',
        'SC5xx: alimentación de papel y fusión · SC6xx: comunicación · SC7xx: periféricos (finalizador, alimentador) · SC8xx: sistema general (controlador, disco) · SC9xx: varios.',
        'Anota el código completo con su subcódigo (por ejemplo SC542-02): el subcódigo indica la causa exacta en el manual de servicio.',
        'Algunos códigos, sobre todo los de fusión, quedan bloqueados y solo se liberan desde el modo SP después de corregir la falla.',
      ],
      consejo: 'Resetear un SC sin corregir la causa solo hace que vuelva a aparecer, y en fusión puede dañar piezas. Busca siempre la causa en el manual de servicio.',
    },
    {
      id: 'cambio-fusor', rol: 'tecnico', icono: 'wrench',
      titulo: 'Cambio de unidad de fusión',
      resumen: 'Retiro e instalación de la unidad de fusión (fusor) en equipos Ricoh IM y similares.',
      videos: [
        yt('vlw7fy9ztwQ', 'Ricoh IM C2000 a C6000: cambio de la unidad de manga de fusión', 'RICOH Support'),
        yt('4u1Jxz5LhHQ', 'Ricoh IM C3000: retiro y reinstalación de la unidad de fusión', 'Techno Graph'),
        yt('PscSrbcG6QU', 'Cómo cambiar la unidad fusora en Ricoh IM 550', 'Jorge David Robles Arias'),
        yt('dcVoPJdFFKk', 'Ricoh IM C3000 / IM C3500: unidad de transferencia y fusión', 'COPY-EXPERT by Tomasz Jemiołek'),
      ],
      pasos: [
        'Apaga el equipo, desconéctalo y espera al menos 30 minutos: el fusor trabaja a más de 150 °C.',
        'Abre la puerta lateral o frontal según el modelo y retira los tornillos o seguros del fusor.',
        'Saca el fusor sujetándolo de las asas, sin tocar el rodillo ni la banda.',
        'Instala el fusor nuevo hasta que los conectores encajen y vuelve a colocar los seguros.',
        'Enciende el equipo y, si el modelo lo requiere, reinicia el contador de la unidad desde el modo SP.',
        'Haz copias de prueba en papel normal y grueso para revisar el fijado del tóner.',
      ],
      consejo: 'Usa guantes y no toques la banda o el rodillo con los dedos: la grasa de la piel deja marcas en las copias.',
      enlace: { texto: 'Ver repuestos en el catálogo', pagina: 'repuestos-insumos.html' },
    },
    {
      id: 'diagnostico-lineas', rol: 'tecnico', icono: 'eye',
      titulo: 'Diagnóstico: líneas y manchas en las copias',
      resumen: 'Cómo saber si la falla está en el escáner o en el sistema de impresión.',
      videos: [yt('Pqs1IVT82KE', 'Corregir líneas en copias y escáner (Ricoh y otras marcas)', 'Mundo Ricoh Medellín')],
      pasos: [
        'Imprime una página desde la PC o una página de prueba del equipo.',
        'Si la falla NO sale en la impresión pero sí en la copia: está en el escáner (vidrio, franja del alimentador, espejos o lámpara).',
        'Si sale en ambas: está en el sistema de impresión (tambor, revelador, transferencia o fusión).',
        'Líneas que se repiten a una distancia fija suelen venir de un rodillo: mide la distancia y compárala con el diámetro de los rodillos para ubicar la pieza.',
        'Antes de cambiar piezas, limpia la franja del alimentador y revisa la vida útil de las unidades en el modo SP o de servicio.',
      ],
      consejo: 'Una página de prueba de medios tonos ayuda a ver mejor las fallas de tambor y de transferencia.',
    },
    {
      id: 'plotter-cabezal', rol: 'tecnico', icono: 'printer',
      titulo: 'HP DesignJet: error «Reemplazo del cabezal incompleto»',
      resumen: 'Qué revisar cuando el plotter no termina de reconocer el cabezal de impresión.',
      videos: [yt('bsZ1Dqye_Lo', 'Cómo solucionar «Printhead replacement incomplete» en HP DesignJet serie T y Z', 'LPS Computer')],
      pasos: [
        'Apaga el plotter, espera un minuto y vuelve a encenderlo.',
        'Retira el cabezal y revisa que los contactos estén limpios y sin tinta seca.',
        'Limpia los contactos con un paño que no suelte pelusa, sin usar líquidos sobre la parte electrónica.',
        'Vuelve a colocar el cabezal hasta que encaje y cierra bien el seguro del carro.',
        'Si el error sigue, prueba con otro cabezal para descartar una falla del propio cabezal o del carro.',
      ],
      consejo: 'Actualizar el firmware del plotter corrige varios errores de reconocimiento de cartuchos y cabezales.',
    },
    {
      id: 'mantenimiento-preventivo', rol: 'tecnico', icono: 'check',
      titulo: 'Lista de mantenimiento preventivo',
      resumen: 'Puntos a revisar en cada visita para evitar fallas y llamadas repetidas.',
      videos: [],
      pasos: [
        'Revisa el registro de errores (SC o códigos de servicio) y los atascos recientes.',
        'Revisa la vida útil de las unidades (tambor, revelador, fusor, transferencia) y anota las que están por terminar.',
        'Limpia el vidrio, la franja del alimentador y los rodillos de alimentación de bandejas y del alimentador de originales.',
        'Limpia el polvo y el tóner suelto del interior con una aspiradora para tóner (nunca con aire comprimido).',
        'Revisa la botella de tóner residual.',
        'Haz copias de prueba y deja anotado el contador del día.',
      ],
      consejo: 'Llevar un registro del contador en cada visita te permite anticipar el cambio de piezas y cotizarlas a tiempo.',
    },
    {
      id: 'pedir-repuestos', rol: 'tecnico', icono: 'cart',
      titulo: 'Cómo pedir repuestos a Grinser',
      resumen: 'Pide el repuesto correcto a la primera.',
      videos: [],
      pasos: [
        'Identifica el número de parte: está en la etiqueta de la pieza o en el catálogo de partes del equipo.',
        'Busca el número de parte o el modelo del equipo en el catálogo de la tienda: con tu cuenta de técnico ves tus precios.',
        'Si no lo encuentras, escríbenos por WhatsApp con el número de parte, el modelo y una foto de la pieza.',
      ],
      consejo: 'Envíanos también el número de serie del equipo: algunas piezas cambian entre versiones del mismo modelo.',
      enlace: { texto: 'Ir a repuestos e insumos', pagina: 'repuestos-insumos.html' },
    },

    // ── Distribuidores ───────────────────────────────────────────────────────
    {
      id: 'como-comprar', rol: 'distribuidor', icono: 'cart',
      titulo: 'Cómo comprar con tu cuenta de distribuidor',
      resumen: 'Tus precios de distribuidor ya aparecen en todo el catálogo.',
      videos: [],
      pasos: [
        'Inicia sesión con tu cuenta de distribuidor: los precios del catálogo cambian a tus precios.',
        'Agrega los productos al carrito y finaliza la compra como siempre.',
        'Para volúmenes grandes, equipos con instalación o fechas de entrega especiales, pídenos una cotización por WhatsApp.',
      ],
      consejo: 'Si ves precios normales, cierra sesión y vuelve a entrar: el rol de distribuidor se carga al iniciar sesión.',
      enlace: { texto: 'Ir al catálogo', pagina: 'productos.html' },
    },
    {
      id: 'costo-por-copia', rol: 'distribuidor', icono: 'target',
      titulo: 'Cómo calcular el costo por copia',
      resumen: 'El argumento que más vende: cuánto le cuesta a tu cliente cada hoja.',
      videos: [yt('AboHeeEq0CQ', 'Cómo sacar el costo de tus copias o impresiones', 'Mamá soltera y emprendedora')],
      pasos: [
        'Busca el rendimiento del tóner en su ficha: la cantidad de páginas que rinde (normalmente al 5 % de cobertura).',
        'Divide el precio del tóner entre su rendimiento. Ejemplo: un tóner de S/ 250 que rinde 30 000 páginas cuesta S/ 0.0083 por página.',
        'Suma las otras piezas de consumo de la misma forma (tambor, revelador), dividiendo su precio entre su vida útil.',
        'Suma el costo del papel por hoja.',
        'El total es el costo por copia. Compáralo con lo que tu cliente paga hoy para mostrarle cuánto ahorra al mes.',
      ],
      consejo: 'Calcula con el volumen real de tu cliente: multiplica el costo por copia por sus copias al mes y preséntalo como ahorro mensual y anual.',
    },
    {
      id: 'original-vs-compatible', rol: 'distribuidor', icono: 'shield',
      titulo: 'Tóner original o compatible: cómo explicarlo',
      resumen: 'Ventajas de cada opción para recomendar bien a tu cliente.',
      videos: [
        yt('XOCRccAUFrc', '¿Tóner original o genérico? Lo que nadie te dice', 'Dicopi Copiadoras e Impresoras'),
        yt('9l4qPyNsb50', 'Tóner compatible vs original: desmontando el mito', 'Rec-Line'),
      ],
      pasos: [
        'Original: lo fabrica la marca del equipo; calidad y rendimiento constantes. Recomiéndalo en equipos en garantía o con alto volumen.',
        'Compatible: lo fabrica otra empresa; cuesta bastante menos. La calidad depende del fabricante, por eso conviene uno de confianza.',
        'Compara siempre el costo por copia, no solo el precio: un tóner más barato que rinde menos puede salir más caro.',
        'Explica las condiciones de garantía de cada opción antes de la venta.',
      ],
      consejo: 'Ofrece las dos opciones con su costo por copia: el cliente elige y confía más en tu recomendación.',
    },
    {
      id: 'elegir-equipo', rol: 'distribuidor', icono: 'briefcase',
      titulo: 'Cómo recomendar el equipo correcto',
      resumen: 'Cinco preguntas para elegir el equipo según lo que tu cliente necesita.',
      videos: [],
      pasos: [
        '¿Cuántas copias hace al mes? Define la velocidad y la categoría del equipo.',
        '¿Necesita color o solo blanco y negro?',
        '¿Usa tamaño A3 o solo A4? ¿Imprime planos o pósters? (en ese caso, un plotter).',
        '¿Necesita escanear a correo o carpeta, imprimir en red o desde el celular?',
        '¿Cuánto espacio tiene y cuántas personas lo usarán?',
      ],
      consejo: 'Un equipo por debajo del volumen real se malogra antes y deja mal al vendedor. Ante la duda, elige el siguiente nivel.',
      enlace: { texto: 'Ver equipos en el catálogo', pagina: 'productos.html' },
    },
    {
      id: 'presentar-equipos', rol: 'distribuidor', icono: 'handshake',
      titulo: 'Videos para presentar los equipos',
      resumen: 'Videos de presentación de los equipos que vendemos, para compartir con tus clientes.',
      videos: [
        yt('inM0R5EGi3k', 'Ricoh IM 7000 / IM 8000 / IM 9000', 'M2 Office'),
        yt('o93yUm9ScS8', 'La nueva serie de multifuncionales Ricoh IM C', 'Ricoh Philippines'),
        yt('VndEl13r9ko', 'Canon imageRUNNER ADVANCE serie C5500 (incluye C5560i)', 'Copy-Pro'),
        yt('VGmNB-ZlRXg', 'HP DesignJet T650: plotter A0 compacto', 'Graficomp'),
        yt('MvnbdeikAr8', 'HP DesignJet series T200 y T600: plotters para CAD', 'HP'),
      ],
      pasos: [
        'Elige el video del equipo que vas a ofrecer y compártelo con tu cliente antes de la visita.',
        'Acompáñalo con la ficha técnica del producto (está en la página de cada producto) y tu cotización.',
      ],
      consejo: 'Varios videos están en inglés: úsalos para mostrar el equipo funcionando y explica tú los beneficios en español.',
    },
    {
      id: 'fichas-tecnicas', rol: 'distribuidor', icono: 'file',
      titulo: 'Fichas técnicas para tus cotizaciones',
      resumen: 'Dónde encontrar las especificaciones oficiales de cada equipo.',
      videos: [],
      pasos: [
        'Entra al producto en el catálogo.',
        'Abre «Ficha técnica» en la página del producto (en los equipos que la tienen): es la hoja oficial del fabricante, en alta resolución.',
        'Úsala en tus propuestas para mostrar velocidad, capacidad de papel, funciones y consumibles.',
      ],
      consejo: 'Si necesitas la ficha de un equipo que no está en el catálogo, escríbenos y te la enviamos.',
      enlace: { texto: 'Ir al catálogo', pagina: 'productos.html' },
    },
    {
      id: 'garantia-distribuidor', rol: 'distribuidor', icono: 'shield',
      titulo: 'Garantías y cambios de tus clientes',
      resumen: 'Qué hacer cuando un cliente tuyo reporta una falla.',
      videos: [],
      pasos: [
        'Pide a tu cliente el modelo, el número de serie, el contador y una foto de la falla o del código de error.',
        'Revisa con la guía «Antes de pedir servicio técnico» si es una falla simple que se resuelve en el momento.',
        'Escríbenos con esos datos y el número de tu pedido o comprobante.',
        'Te indicaremos si corresponde cambio, reparación o visita técnica.',
      ],
      consejo: 'Revisa nuestra política de cambios y devoluciones para explicar bien los plazos a tus clientes.',
      enlace: { texto: 'Ver política de cambios y devoluciones', pagina: 'cambios-devoluciones.html' },
    },
  ];

  /**
   * Diagnóstico guiado del foro de clientes: «¿Qué le pasa a tu equipo?».
   * Cada paso tiene una pregunta y opciones. Una opción lleva a otro paso (ir), a una o más guías (guias)
   * o a WhatsApp con el problema ya escrito (whatsapp). En el último paso siempre se ofrece WhatsApp.
   */
  GR.FOROS_DIAGNOSTICO = {
    inicio: {
      pregunta: '¿Qué le pasa a tu equipo?',
      opciones: [
        { texto: 'Muestra un aviso de tóner', icono: 'drop', ir: 'toner' },
        { texto: 'Se atasca el papel', icono: 'copier', ir: 'atasco' },
        { texto: 'Las copias salen con líneas, manchas o claras', icono: 'eye', ir: 'calidad' },
        { texto: 'Muestra un código de error', icono: 'info', ir: 'codigo' },
        { texto: 'No enciende o no responde', icono: 'clock', ir: 'enciende' },
        { texto: 'Es un plotter HP DesignJet', icono: 'printer', ir: 'plotter' },
        { texto: 'Quiero aprender a usar una función', icono: 'headset', ir: 'funcion' },
        { texto: 'Otro problema', icono: 'headset', whatsapp: 'Tengo otro problema con mi equipo.' },
      ],
    },
    toner: {
      pregunta: '¿Qué dice el aviso?',
      opciones: [
        { texto: '«Tóner agotado» o «Reemplace el tóner»', guias: ['cambiar-toner'] },
        { texto: '«Tóner bajo» o «Prepare tóner nuevo»', guias: ['cambiar-toner'], nota: 'Todavía puedes seguir imprimiendo. Ten el tóner nuevo a mano para cuando el equipo pida el cambio.' },
        { texto: '«Recipiente de tóner residual lleno» o «casi lleno»', guias: ['toner-residual'] },
        { texto: 'Cambié el tóner y el aviso sigue', whatsapp: 'Cambié el tóner y el aviso de tóner sigue apareciendo.' },
      ],
    },
    atasco: {
      pregunta: '¿Cómo pasa el atasco?',
      opciones: [
        { texto: 'Pasó una vez, quiero sacar el papel', guias: ['atasco-papel'] },
        { texto: 'Se atasca seguido', guias: ['cargar-papel', 'atasco-papel'], nota: 'Revisa que el papel esté seco y bien cargado. Si sigue pasando, es probable que haya que cambiar rodillos: escríbenos.' },
        { texto: 'Se atasca en el alimentador de originales (arriba)', guias: ['atasco-papel', 'limpiar-vidrio'] },
        { texto: 'Dice atasco pero no hay papel dentro', whatsapp: 'El equipo indica atasco de papel, pero no hay papel atascado.' },
      ],
    },
    calidad: {
      pregunta: '¿Cuándo sale el problema?',
      opciones: [
        { texto: 'Solo al copiar o escanear', guias: ['limpiar-vidrio'] },
        { texto: 'También al imprimir desde la computadora', whatsapp: 'Mis impresiones y copias salen con líneas o manchas, también al imprimir desde la computadora.' },
        { texto: 'Salen muy claras o falta un color', guias: ['cambiar-toner'], nota: 'Revisa si el equipo marca tóner bajo de ese color. Si el tóner está bien, escríbenos.' },
        { texto: 'El tóner se borra o mancha al tocar la hoja', whatsapp: 'El tóner se borra o mancha al tocar la hoja recién impresa.' },
      ],
    },
    codigo: {
      pregunta: '¿El equipo te deja seguir usándolo?',
      opciones: [
        { texto: 'Sí, el aviso se quita al reiniciar', guias: ['antes-de-llamar'], nota: 'Anota el código y avísanos si vuelve a aparecer.' },
        { texto: 'No, el equipo queda bloqueado', guias: ['antes-de-llamar'], whatsapp: 'Mi equipo muestra un código de error y queda bloqueado.', pedirCodigo: true },
      ],
    },
    enciende: {
      pregunta: 'Revisa esto primero',
      opciones: [
        { texto: 'Revisé el enchufe, el estabilizador y el botón de encendido, y sigue igual', whatsapp: 'Mi equipo no enciende o no responde. Ya revisé el enchufe, el estabilizador y el botón de encendido.' },
        { texto: 'Enciende pero no imprime desde la computadora', whatsapp: 'Mi equipo enciende pero no imprime desde la computadora.' },
        { texto: 'Enciende pero la pantalla se queda congelada', guias: ['antes-de-llamar'] },
      ],
    },
    plotter: {
      pregunta: '¿Qué necesitas hacer en el plotter?',
      opciones: [
        { texto: 'Cargar o cambiar el rollo de papel', guias: ['plotter-cargar-rollo'] },
        { texto: 'Cambiar un cartucho de tinta', guias: ['plotter-cartuchos'] },
        { texto: 'Las impresiones salen con rayas o colores raros', whatsapp: 'Mi plotter HP DesignJet imprime con rayas o colores incorrectos.' },
        { texto: 'Muestra un error del cabezal', whatsapp: 'Mi plotter HP DesignJet muestra un error del cabezal de impresión.' },
      ],
    },
    funcion: {
      pregunta: '¿Qué quieres aprender?',
      opciones: [
        { texto: 'Escanear y enviar a un correo', guias: ['escanear-correo'] },
        { texto: 'Ver el contador de copias', guias: ['ver-contador'] },
        { texto: 'Cargar papel en las bandejas', guias: ['cargar-papel'] },
        { texto: 'Otra función', whatsapp: 'Quisiera aprender a usar una función de mi equipo.' },
      ],
    },
  };

  /**
   * Junta los temas de fábrica con los guardados por el administrador. Un tema guardado con el mismo id
   * reemplaza al de fábrica; si está inactivo, lo oculta. Devuelve todos (también los inactivos, marcados).
   */
  GR.forosTemas = (guardados = []) => {
    const porId = new Map();
    GR.FOROS_TEMAS_BASE.forEach((tema, index) => porId.set(tema.id, { ...tema, orden: (index + 1) * 10, activo: true, deFabrica: true }));
    guardados.forEach((tema) => {
      if (!tema || !tema.id) return;
      const base = porId.get(tema.id);
      porId.set(tema.id, { ...(base || {}), ...tema, deFabrica: Boolean(base), editado: true });
    });
    return [...porId.values()].sort((a, b) => (a.orden || 0) - (b.orden || 0));
  };

  /** Temas guardados por el administrador (Google Sheets o, sin Sheets, este navegador). Último resultado en caché. */
  GR.cargarTemasForo = async () => {
    if (!GR.sheetsConfigured) return GR.read('foros_temas', []);
    try {
      const result = await GR.listarForos();
      const temas = (result.data && Array.isArray(result.data.temas)) ? result.data.temas : [];
      GR.write('foros_temas_cache', temas);
      return temas;
    } catch (error) {
      // Sin ForosGrinser.gs instalado o sin conexión: se usan los de fábrica y el último resultado guardado.
      return GR.read('foros_temas_cache', []);
    }
  };

  GR.youtubeId = (url) => {
    const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : '';
  };
})();
