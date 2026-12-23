'use strict';
// Grinser · utilidades comunes: almacenamiento local, formato, íconos y avisos.
// Todo se guarda en el navegador (localStorage): no hay servidor.
(function () {
  const GR = (window.GR = window.GR || {});
  const PREFIX = 'grinser_';
  const LANGUAGE_KEY = PREFIX + 'idioma';
  const translations = {
    // Pie de página y foros
    'Tienda': 'Store',
    'Contacto': 'Contact',
    'Foros y tutoriales': 'Forums and tutorials',
    'Fotocopiadoras, plotters, tóner y repuestos, con servicio técnico propio.': 'Copiers, plotters, toner and spare parts, with our own technical service.',
    'Trabaja con nosotros': 'Work with us',
    '¿Eres técnico o distribuidor? Postula y, al ser aceptado, verás precios especiales en todo el catálogo.': 'Are you a technician or distributor? Apply and, once accepted, you will see special prices across the catalog.',
    'Inicio': 'Home',
    'Ofertas': 'Offers',
    'Anterior': 'Previous',
    'Siguiente': 'Next',
    'Páginas del catálogo': 'Catalog pages',
    'Empresa': 'Company',
    'Servicio Técnico': 'Technical Service',
    'Repuestos e Insumos': 'Parts and Supplies',
    'Productos': 'Products',
    'Ver todos los productos': 'View all products',
    'Todos los productos': 'All products',
    'Todos los productos encontrados': 'All products found',
    'Categorías': 'Categories',
    'Tipo de copiadora': 'Copier type',
    'Selecciona el tipo': 'Select a type',
    'Monocromática': 'Monochrome',
    'Blanco y negro': 'Black and white',
    'Mi cuenta': 'My account',
    'Iniciar sesión': 'Sign in',
    'Cerrar sesión': 'Sign out',
    'Abrir carrito': 'Open cart',
    'Vaciar carrito': 'Empty cart',
    'Cerrar carrito': 'Close cart',
    'Contáctenos': 'Contact us',
    'Nuestras tiendas': 'Our stores',
    'Visítanos': 'Visit us',
    'Estamos cerca de ti': 'We are close to you',
    'La solución para tu negocio empieza aquí.': 'The solution for your business starts here.',
    'Visítanos y encuentra equipos, consumibles y repuestos con la asesoría cercana de nuestro equipo.': 'Visit us to find equipment, supplies, and spare parts with friendly guidance from our team.',
    'Tienda principal · Jr. Lampa': 'Main store · Jr. Lampa',
    'Equipos destacados': 'Featured equipment',
    'Filtrar por categoría': 'Filter by category',
    'Soluciones Grinser': 'Grinser solutions',
    'Todo lo que necesitas, en un solo lugar': 'Everything you need, all in one place',
    'Conócenos': 'About us',
    'Soporte especializado': 'Specialized support',
    'Catálogo': 'Catalog',
    'Explorar productos': 'Explore products',
    'Explorar repuestos e insumos': 'Explore parts and supplies',
    'Descubre quiénes somos, nuestra experiencia y dónde encontrarnos.': 'Discover who we are, our experience, and where to find us.',
    'Asesoría, diagnóstico y mantenimiento para tus equipos de impresión.': 'Consulting, diagnostics, and maintenance for your printing equipment.',
    'Explora impresoras, fotocopiadoras y soluciones para tu oficina.': 'Explore printers, copiers, and solutions for your office.',
    '¿Buscas consumibles o repuestos?': 'Looking for supplies or spare parts?',
    'Tenemos soluciones para tus equipos.': 'We have solutions for your equipment.',
    'Conocer Grinser': 'About Grinser',
    'Ver servicio técnico': 'View technical service',
    'Productos Destacados': 'Featured Products',
    'Productos destacados': 'Featured Products',
    'Buscar por producto o marca…': 'Search by product or brand…',
    'Buscar productos': 'Search products',
    'Buscar producto': 'Search product',
    'Buscar usuario': 'Search users',
    'Buscar': 'Search',
    'Cargando…': 'Loading…',
    'Cargando carrito…': 'Loading cart…',
    'Cargando producto…': 'Loading product…',
    'Cargando catálogo…': 'Loading catalog…',
    'Ir a la tienda': 'Go to store',
    'Carrito': 'Cart',
    'Tu carrito': 'Your cart',
    'Tu carrito de compras': 'Your shopping cart',
    'Tu carrito está vacío': 'Your cart is empty',
    'Tu próximo equipo empieza aquí. Revisa los productos de tu pedido.': 'Your next device starts here. Review the items in your order.',
    'Explora la tienda y agrega los productos que necesites.': 'Browse the store and add the products you need.',
    'Productos en tu carrito': 'Products in your cart',
    'Seguir comprando': 'Continue shopping',
    'Vaciar carrito': 'Empty cart',
    'Resumen del pedido': 'Order summary',
    'Ya ahorras en ofertas': 'You save with these offers',
    'Envío': 'Shipping',
    'Según tu zona': 'Depending on your location',
    'Envío gratuito': 'Free shipping',
    'Gratis': 'Free',
    'Envío gratis': 'Free shipping',
    'Envío gratis a todo el Perú': 'Free shipping throughout Peru',
    'a todo el Perú': 'throughout Peru',
    'Envío gratis a Lima y provincias. Coordinamos la entrega contigo.': 'Free shipping to Lima and other provinces. We will arrange delivery with you.',
    'Envío gratis a domicilio a todo el Perú': 'Free home delivery throughout Peru',
    'Enviamos gratis a Lima y provincias. El plazo depende de tu zona; te lo confirmamos al coordinar el pedido.': 'We ship for free to Lima and other provinces. Delivery time depends on your area; we will confirm it when arranging your order.',
    'Enviamos a Lima y provincias. Te confirmamos el costo de envío al coordinar la entrega.': 'We ship to Lima and other provinces. We will confirm the shipping cost when arranging delivery.',
    'Total sin envío': 'Total before shipping',
    'IGV incluido. El pago se realiza de forma segura con Culqi.': 'VAT included. Payment is securely processed with Culqi.',
    'Proceder al pago': 'Proceed to checkout',
    'Ingresa para comprar': 'Sign in to purchase',
    'Continuar comprando': 'Continue shopping',
    'Compra segura': 'Secure shopping',
    'Pagos protegidos con Culqi': 'Payments protected by Culqi',
    'Productos originales': 'Original products',
    'Garantía de marca': 'Brand warranty',
    'Términos y condiciones': 'Terms and conditions',
    'Cambios y devoluciones': 'Exchanges and returns',
    'Libro de Reclamaciones': 'Complaints Book',
    'Soporte experto': 'Expert support',
    'Te asesoramos siempre': 'We are always here to help',
    'Envíos a todo el Perú': 'Shipping throughout Peru',
    'Lima y provincias': 'Lima and provinces',
    'Soporte personalizado': 'Personalized support',
    '¿Necesitas ayuda?': 'Need help?',
    'Contáctanos por WhatsApp y te asesoramos.': 'Contact us on WhatsApp and we will help you.',
    'Chatear con un asesor': 'Chat with an advisor',
    'Añadir al carrito': 'Add to cart',
    'Agregar al carrito': 'Add to cart',
    'al carrito': 'to cart',
    'Agregar': 'Add',
    'Comprar ahora': 'Buy now',
    'Comprar por WhatsApp': 'Buy via WhatsApp',
    'Consultar disponibilidad': 'Check availability',
    'Sin stock': 'Out of stock',
    'Agotado': 'Out of stock',
    'Ya tienes todo el stock': 'You already have all available stock',
    'Con descuento': 'On sale',
    'Ahorra': 'Save',
    'Agregado al carrito.': 'Added to cart.',
    'Producto quitado del carrito.': 'Product removed from cart.',
    'Producto sin stock.': 'Product out of stock.',
    'Cantidad': 'Quantity',
    'Categoría': 'Category',
    'Marca': 'Brand',
    'Stock': 'Stock',
    'Referencia': 'Reference',
    'Más de 10': 'More than 10',
    'Ver más': 'See more',
    'También te puede gustar': 'You may also like',
    'Productos relacionados': 'Related products',
    'Ver direcciones': 'View addresses',
    'Recojo en tienda': 'Store pickup',
    'Envío a todo el Perú': 'Shipping throughout Peru',
    'Producto original': 'Original product',
    'Garantía': 'Warranty',
    'Descripción': 'Description',
    'Especificaciones': 'Specifications',
    'Envío y garantía': 'Shipping and warranty',
    'Detalles del producto': 'Product details',
    'Fotos': 'Photos',
    'Foto anterior': 'Previous photo',
    'Foto siguiente': 'Next photo',
    'Ampliar imagen': 'Enlarge image',
    'Haz clic para ampliar': 'Click to enlarge',
    'Haz clic para alejar': 'Click to zoom out',
    'Ver foto': 'View photo',
    'Ver todos los productos': 'View all products',
    'No encontramos este producto. Puede que ya no esté disponible.': 'We could not find this product. It may no longer be available.',
    'Producto no especificado.': 'No product specified.',
    'Este producto aún no tiene descripción.': 'This product does not have a description yet.',
    'Este producto aún no tiene especificaciones.': 'This product does not have specifications yet.',
    'No encontramos productos con esos filtros.': 'No products match these filters.',
    'Quitar filtros': 'Clear filters',
    'Filtros': 'Filters',
    'Mostrar': 'Show',
    'Ocultar': 'Hide',
    'Ver todo el catálogo': 'View the full catalog',
    'Todo el catálogo': 'Full catalog',
    'Buscar en esta sección': 'Search this section',
    'Ordenar': 'Sort',
    'Más recientes': 'Newest',
    'Menor precio': 'Lowest price',
    'Mayor precio': 'Highest price',
    'Mayor descuento': 'Biggest discount',
    'Nombre (A-Z)': 'Name (A-Z)',
    '¿Necesitas ayuda para elegir?': 'Need help choosing?',
    'Conoce nuestro servicio técnico': 'Learn about our technical service',
    'o consúltanos por WhatsApp.': 'or contact us on WhatsApp.',
    'Rango de precio': 'Price range',
    'Mín.': 'Min.',
    'Máx.': 'Max.',
    'Precios entre': 'Prices from',
    'Todas': 'All',
    'Disponibilidad': 'Availability',
    'Solo con stock': 'In stock only',
    'Solo ofertas': 'On sale only',
    'Con stock': 'In stock',
    'Limpiar todo': 'Clear all',
    'Ver menos': 'See less',
    'Quitar filtro': 'Remove filter',
    'No hay productos para pagar': 'There are no products to check out',
    'Agrega productos a tu carrito para finalizar la compra.': 'Add products to your cart to complete your purchase.',
    'Inicia sesión para continuar': 'Sign in to continue',
    'Necesitas una cuenta para finalizar tu compra.': 'You need an account to complete your purchase.',
    'Ingresar': 'Sign in',
    'Datos': 'Details',
    'Pago': 'Payment',
    'Confirmación': 'Confirmation',
    'Datos de envío': 'Shipping details',
    'Datos del cliente': 'Customer details',
    'Correo electrónico': 'Email address',
    'Nombre completo': 'Full name',
    'Teléfono': 'Phone',
    'Dirección de envío': 'Shipping address',
    '¿A dónde enviamos tu pedido?': 'Where should we ship your order?',
    'Nueva': 'New',
    'Dirección': 'Address',
    'Principal': 'Primary',
    'No tienes direcciones guardadas.': 'You have no saved addresses.',
    'Agregar dirección': 'Add address',
    'Volver al carrito': 'Back to cart',
    'Continuar al pago': 'Continue to payment',
    'Guardando datos…': 'Saving details…',
    'Cambiar': 'Change',
    'Método de pago': 'Payment method',
    'Paga de forma segura con Culqi': 'Pay securely with Culqi',
    'Tarjeta de crédito / débito': 'Credit / debit card',
    'Medios aceptados': 'Accepted payment methods',
    'Tipo de comprobante': 'Receipt type',
    'Boleta': 'Receipt',
    'Factura': 'Invoice',
    'Razón social': 'Business name',
    'Comentario de entrega (opcional)': 'Delivery note (optional)',
    'Referencias, instrucciones especiales, etc.': 'References, special instructions, etc.',
    'Volver': 'Back',
    'Procesando pago…': 'Processing payment…',
    'Preparando pago…': 'Preparing payment…',
    'Abriendo Culqi…': 'Opening Culqi…',
    'Pagar con Culqi': 'Pay with Culqi',
    '¡Pedido confirmado!': 'Order confirmed!',
    'fue registrado correctamente. Te escribiremos a': 'was successfully placed. We will contact you at',
    'para coordinar el despacho.': 'to arrange delivery.',
    'Fecha': 'Date',
    'Total del pedido': 'Order total',
    'Coordinar entrega por WhatsApp': 'Arrange delivery via WhatsApp',
    'Nueva dirección': 'New address',
    'Editar dirección': 'Edit address',
    'Datos de entrega para tus pedidos': 'Delivery details for your orders',
    'Usar como dirección principal': 'Set as primary address',
    'Se elegirá primero al finalizar una compra.': 'It will be selected first during checkout.',
    'Cancelar': 'Cancel',
    'Guardar dirección': 'Save address',
    'Cerrar': 'Close',
    'Quiénes somos': 'Who we are',
    'Impresión que impulsa tu trabajo.': 'Printing that boosts your work.',
    'En Grinser ayudamos a empresas y personas a trabajar mejor con soluciones confiables de impresión, copiado y soporte técnico.': 'At Grinser, we help businesses and individuals work better with reliable printing, copying, and technical support solutions.',
    'años de': 'years of',
    'experiencia': 'experience',
    'Nuestro compromiso': 'Our commitment',
    'Brindar atención profesional y cercana, con productos y servicios que ayuden a mantener tus equipos en buen funcionamiento.': 'We provide professional, friendly service, with products and services that help keep your equipment running smoothly.',
    'Misión': 'Mission',
    'Ofrecer soluciones tecnológicas confiables, con asesoría y soporte pensado en las necesidades de cada cliente.': 'To offer reliable technology solutions, with advice and support tailored to each customer.',
    'Visión': 'Vision',
    'Ser un aliado referente para oficinas y empresas, reconocido por la calidad de nuestros productos y la atención que brindamos.': 'To be a trusted partner for offices and businesses, recognized for the quality of our products and service.',
    'Encuentra la solución adecuada para tu operación.': 'Find the right solution for your business.',
    'Conoce nuestros productos': 'Discover our products',
    'Servicio técnico especializado': 'Specialized technical service',
    'Repuestos e insumos': 'Parts and supplies',
    'Tu equipo en buenas manos.': 'Your equipment is in good hands.',
    'Diagnóstico, reparación y mantenimiento para fotocopiadoras y equipos de impresión. Nuestro equipo te ayuda a reducir interrupciones y mantener tu negocio en marcha.': 'Diagnostics, repairs, and maintenance for copiers and printing equipment. Our team helps reduce interruptions and keep your business running.',
    'Atención para distintas marcas': 'Service for multiple brands',
    'Técnicos con experiencia': 'Experienced technicians',
    'Repuestos y mantenimiento': 'Spare parts and maintenance',
    'Soporte para empresas': 'Business support',
    'Solicitar soporte por WhatsApp': 'Request support via WhatsApp',
    'Diagnóstico claro': 'Clear diagnostics',
    'Revisamos el equipo y te orientamos sobre el siguiente paso.': 'We inspect your equipment and advise you on the next step.',
    'Mantenimiento preventivo': 'Preventive maintenance',
    'Ayudamos a cuidar el rendimiento y la vida útil de tus equipos.': 'We help maintain the performance and lifespan of your equipment.',
    'Atención personalizada': 'Personalized service',
    'Cuéntanos tu caso para coordinar la atención adecuada.': 'Tell us about your situation so we can arrange the right service.',
    '¿Buscas consumibles o repuestos?': 'Looking for supplies or spare parts?',
    'Lo que tu equipo necesita para seguir trabajando.': 'What your equipment needs to keep working.',
    'Tóner, tintas, repuestos y accesorios con orientación para encontrar la opción adecuada para tu equipo.': 'Toner, ink, spare parts, and accessories, with guidance to help you find the right option for your equipment.',
    'Explorar categorías': 'Explore categories',
    'Compatibilidad y asesoría': 'Compatibility and advice',
    'Soluciones para las marcas que conoces': 'Solutions for the brands you know',
    'Cuéntanos la marca y el modelo de tu equipo para orientarte sobre compatibilidad y disponibilidad.': 'Tell us your equipment brand and model so we can advise you on compatibility and availability.',
    'Encuentra lo que buscas': 'Find what you are looking for',
    'Repuestos e insumos para tu día a día': 'Parts and supplies for everyday use',
    'Tóner y recargas': 'Toner and refills',
    'Fotocopiadoras': 'Copiers',
    'Papel y accesorios': 'Paper and accessories',
    'Tóner': 'Toner',
    'Repuestos': 'Spare parts',
    'Consumibles para mantener la calidad y continuidad de tus impresiones.': 'Supplies to maintain the quality and continuity of your printing.',
    'Ver productos': 'View products',
    'Orientación para identificar piezas de acuerdo con la marca y el modelo.': 'Guidance to identify parts based on your equipment brand and model.',
    'Papel y accesorios': 'Paper and accessories',
    'Complementos y accesorios para tus equipos y espacio de trabajo.': 'Supplies and accessories for your equipment and workspace.',
    '¿Necesitas una revisión?': 'Need an inspection?',
    'También podemos ayudarte con el cuidado de tu equipo.': 'We can also help you take care of your equipment.',
    'Conocer Servicio Técnico': 'Learn about technical service',
    'Catálogo': 'Catalog',
    'Todos los productos': 'All products',
    'Todo el catálogo': 'Full catalog',
    'Filtros': 'Filters',
    '¿Seguro que quieres quitar todos los productos de tu carrito?': 'Are you sure you want to remove all products from your cart?',
    'Cómo llegar': 'Get directions',
    'WhatsApp': 'WhatsApp',
    'Todos los derechos reservados por Grinser S.A.C.': 'All rights reserved by Grinser S.A.C.',
    'Estamos para ayudarte': 'We are here to help',
    '¡Hola! 👋': 'Hello! 👋',
    '¿Buscas tóner, repuestos o una impresora? Escríbenos y te asesoramos.': 'Looking for toner, spare parts, or a printer? Message us and we will help.',
    'Escríbenos': 'Message us',
    'Saltar a los productos en oferta': 'Skip to featured products',
    'Enlaces del pie': 'Footer links',
    'Principal': 'Main',
    'Ruta': 'Breadcrumb',
    'Acceso': 'Sign in',
    'Cerrar mensaje': 'Close message',
    'Escríbenos por WhatsApp': 'Message us on WhatsApp',
    'Cerrar carrito': 'Close cart',
    'Añade productos y comienza a comprar.': 'Add products and start shopping.',
    'Ahorras': 'You save',
    'Total': 'Total',
    'Operación empresa': 'Business operations',
    'Ventas': 'Sales',
    'Catálogo admin': 'Admin catalog',
    'Usuarios y roles': 'Users and roles',
    'Ver tienda': 'View store',
    'Salir': 'Sign out',
    'Abrir menú': 'Open menu',
    'Panel de empresa': 'Business dashboard',
    'Inicia sesión con una cuenta de administrador.': 'Sign in with an administrator account.',
    'Volver a la tienda': 'Back to store',
    'Administrador': 'Administrator',
    'Gestión de ventas': 'Sales management',
    'Monitorea pedidos y actualiza su estado.': 'Monitor orders and update their status.',
    'Exportar CSV': 'Export CSV',
    'Actualizar': 'Refresh',
    'Pedidos registrados': 'Recorded orders',
    'Expande cada pedido para revisar sus productos.': 'Expand each order to review its products.',
    'Limpiar filtros': 'Clear filters',
    'Buscar cliente': 'Search customers',
    'Buscar producto': 'Search products',
    'Estado de pedido': 'Order status',
    'Todos los estados': 'All statuses',
    'Pendiente': 'Pending',
    'Pagado': 'Paid',
    'Enviado': 'Shipped',
    'Entregado': 'Delivered',
    'Cancelado': 'Cancelled',
    'Filtrar por fecha': 'Filter by date',
    'Hoy': 'Today',
    '7 días': '7 days',
    'Mes': 'Month',
    'Todo': 'All time',
    'Desde': 'From',
    'Hasta': 'To',
    'Elige si mostrar una temporada según el calendario; al seleccionar un evento, se activa el modo manual.': 'Choose whether to show a seasonal theme by calendar; selecting an event activates manual mode.',
    'Modo de activación': 'Activation mode',
    'Automático según calendario': 'Automatic by calendar',
    'Manual: mostrar ahora': 'Manual: show now',
    'Evento para activar manualmente': 'Event to activate manually',
    'Los eventos se sincronizan con Google Sheets para mostrarse a todos los visitantes. El calendario usa la hora de Perú y solo se muestra un tema por fecha.': 'Events sync with Google Sheets and are shown to all visitors. The calendar uses Peru time and shows one theme per date.',
    'Nueva dirección': 'New address',
    'Guardar': 'Save',
    'Guardar cambios': 'Save changes',
    'Crear': 'Create',
    'Eliminar': 'Delete',
    'Editar': 'Edit',
    'Visible': 'Visible',
    'Oculto': 'Hidden',
    'Sin productos.': 'No products.',
    'No hay pedidos para estos filtros.': 'No orders match these filters.',
    'Pedidos visibles': 'Visible orders',
    'Facturación visible': 'Visible revenue',
    'Ticket promedio': 'Average order value',
    'Pendientes': 'Pending',
    'Entregados': 'Delivered',
    'Detalle': 'Details',
    'Productos del pedido': 'Order products',
    'No hay detalle de productos disponible.': 'No product details available.',
    'Datos de envío': 'Shipping details',
    'Sin dirección': 'No address',
    'Imprimir rótulo con Grinser': 'Print label with Grinser',
    'Sin Grinser': 'Without Grinser',
    'FRÁGIL con Grinser': 'FRAGILE with Grinser',
    'FRÁGIL sin Grinser': 'FRAGILE without Grinser',
    'Crear rótulo': 'Create label',
    'Imprimir rótulo': 'Print label',
    'Selecciona una categoría': 'Select a category',
    'Agotados': 'Out of stock',
    'Todos los usuarios': 'All users',
    'Técnicos': 'Technicians',
    'Distribuidores': 'Distributors',
    'Clientes': 'Customers',
    'Administradores': 'Administrators',
    'Contadores': 'Accountants',
    'Contador': 'Accountant',
    'Comprobantes emitidos': 'Issued receipts',
    'Precio': 'Price',
    'Estado': 'Status',
    'Acciones': 'Actions',
    'sin SKU': 'no SKU',
    'sin marca': 'no brand',
    'Sheets sin conexión': 'Sheets disconnected',
    'Producto': 'Product',
    'Nombre, correo o código': 'Name, email, or code',
    'Producto o código': 'Product or code',
    'Principal': 'Primary',
    'Nueva categoría': 'New category',
    'Guardar categoría': 'Save category',
    'Nuevo usuario': 'New user',
    'Contraseña': 'Password',
    'Cliente': 'Customer',
    'Crear usuario': 'Create user',
    'Cancelar': 'Cancel',
    'Nueva categoría': 'New category',
    'Tinta': 'Ink',
    'Repuesto': 'Spare part',
    'Equipo de impresión': 'Printing equipment',
    'Caja': 'Box',
    'Copiadora': 'Copier',
    'Eventos de temporada': 'Seasonal events',
    'FELIZ AÑO NUEVO': 'HAPPY NEW YEAR',
    'Categorías': 'Categories',
    'Elige si mostrar una temporada según el calendario; al seleccionar un evento, se activa el modo manual.': 'Choose whether to show a seasonal theme by calendar; selecting an event activates manual mode.',
    'Buscar producto…': 'Search products…',
    'Buscar tóner compatible…': 'Search compatible toner…',
    'Restablecer': 'Reset',
    'Nuevo producto': 'New product',
    'Gestión de ventas': 'Sales management',
    'Exportar categorías.js': 'Export categories.js',
    'Nueva categoría': 'New category',
    'Stock actual': 'Current stock',
    'Tipo de movimiento': 'Movement type',
    'Entrada': 'Stock in',
    'Suma unidades': 'Add units',
    'Salida': 'Stock out',
    'Resta unidades': 'Remove units',
    'Ajuste': 'Adjustment',
    'Fija el stock exacto': 'Set exact stock',
    'Motivo': 'Reason',
    'Historial de movimientos': 'Movement history',
    'Aplicar movimiento': 'Apply movement',
    'Guardar dirección': 'Save address',
    'Cambiar idioma': 'Change language',
    'Productos | Grinser': 'Products | Grinser',
    'Carrito | Grinser': 'Cart | Grinser',
    'Checkout | Grinser': 'Checkout | Grinser',
    'Producto | Grinser': 'Product | Grinser',
    'Empresa | Grinser': 'Company | Grinser',
    'Servicio Técnico | Grinser': 'Technical Service | Grinser',
    'Repuestos e Insumos | Grinser': 'Parts and Supplies | Grinser',
    'Copia Express': 'Copy Express',
    'Copia Express | Grinser': 'Copy Express | Grinser',
    'Impresiones, copias y escaneos para tu día a día.': 'Printing, copying, and scanning for your everyday needs.',
    'Calidad profesional para tus documentos, en pequeñas o grandes cantidades. Delivery a todo Lima y Callao.': 'Professional quality for your documents, in small or large quantities. Delivery throughout Lima and Callao.',
    'Servicios de Copia Express': 'Copy Express services',
    'Impresiones': 'Printing',
    'Copias': 'Copies',
    'Escaneos': 'Scanning',
    'Servicio de impresión digital': 'Digital printing service',
    'Servicios de impresiones': 'Printing services',
    'ofrece el servicio de impresión digital de archivos en papel a color o en blanco y negro, en tamaños desde A5 hasta Súper A3.': 'offers digital printing of files on paper in color or black and white, in sizes from A5 up to Super A3.',
    'Tenemos sustratos de papel bond, papel couché, papel adhesivo, opalina y cartulinas finas.': 'We offer bond paper, coated paper, adhesive paper, opaline, and fine cardstock.',
    'Impresiones de alta calidad ideales para tesis, libros, obras literarias, cuadernos y publicaciones, libros contables, currículum vitae y sílabus, diplomas y certificados, manuales y separatas, tarjetas personales e invitaciones de fechas especiales, afiches, volantes, carteles, folletos, trípticos, dípticos, brochures y catálogos, así como papel para tus fotografías de alta calidad.': 'High-quality prints ideal for theses, books, literary works, notebooks and publications, accounting books, résumés and syllabi, diplomas and certificates, manuals and handouts, business cards and special-occasion invitations, posters, flyers, signs, leaflets, trifolds, bifolds, brochures, and catalogs, as well as paper for your high-quality photos.',
    'Cotizar impresiones por WhatsApp': 'Get a printing quote on WhatsApp',
    'Copiado de documentos': 'Document copying',
    'Servicios de copias': 'Copy services',
    'Obtén un servicio eficiente en el copiado de documentos, libros y planos de alta calidad.': 'Get efficient, high-quality copying of documents, books, and blueprints.',
    'Delivery a todo Lima y Callao': 'Delivery throughout Lima and Callao',
    'Escaneamos o digitalizamos todo tipo de documentos en pequeñas o grandes cantidades. La entrega de los documentos digitalizados se realizará mediante la nube de tu preferencia.': 'We scan or digitize all kinds of documents in small or large quantities. Digitized documents are delivered through the cloud service of your choice.',
    'Cotizar copias por WhatsApp': 'Get a copying quote on WhatsApp',
    'Digitalización de documentos': 'Document digitization',
    'Servicios de escaneos': 'Scanning services',
    'Oferta en escaneos de documentos, expedientes y servicio de escaneo de libros. Descuentos por volumen.': 'Deals on scanning documents, case files, and books. Volume discounts available.',
    '¿Qué nos caracteriza o cómo es nuestro servicio?': 'What sets us apart and how our service works',
    'Escaneo láser masivo.': 'High-volume laser scanning.',
    'Escáner profesional, contamos con un proceso definido.': 'Professional scanners and a well-defined process.',
    'Escaneos a PDF, JPG y TIF.': 'Scans to PDF, JPG, and TIF.',
    'Escaneos en PDF masivos, combinación de PDF y publicación.': 'Bulk PDF scanning, PDF merging, and publishing.',
    'Escaneos a color y blanco y negro.': 'Color and black-and-white scans.',
    'Escáner láser documento por documento para archivos antiguos.': 'Page-by-page laser scanning for old archives.',
    'Escaneo rápido, escaneos las 24 horas.': 'Fast scanning, around the clock.',
    'Escaneo en línea PDF, revisa tus archivos conforme vamos escaneando.': 'Online PDF scanning: review your files as we scan them.',
    '¿Qué escaneamos o digitalizamos?': 'What do we scan or digitize?',
    'Con nuestros escáneres de gran formato, planos y documentos grandes.': 'Blueprints and large documents, with our wide-format scanners.',
    'Escaneo masivo de documentos.': 'Bulk document scanning.',
    'Servicio de escaneo de libros.': 'Book scanning service.',
    'Escaneos de manuales.': 'Manual scanning.',
    'Escaneo de expedientes.': 'Case file scanning.',
    'Escaneo de fotos.': 'Photo scanning.',
    'Escaneo y digitalización de documentos.': 'Document scanning and digitization.',
    'Escaneo y': 'Scanning and',
    'modificación': 'editing',
    'de documentos.': 'of documents.',
    'Escáneres modernos y de velocidad de 30,000 escaneos por día.': 'Modern, high-speed scanners handling 30,000 scans per day.',
    'Escaneamos archivos de todo tipo.': 'We scan files of all kinds.',
    'Escaneo HP, en nuestros modernos plotters HP T3500 y HP T2500.': 'HP scanning on our modern HP T3500 and HP T2500 plotters.',
    'Escaneo horizontal y vertical, lo editamos a tu preferencia.': 'Landscape and portrait scanning, edited to your preference.',
    'Escaneos de documentos antiguos, con el cuidado respectivo.': 'Scanning of old documents, handled with due care.',
    'Escaneos a PDF para fácil consulta digital.': 'Scans to PDF for easy digital reference.',
    'Escaneos de documentos escolares y estudiantiles.': 'Scanning of school and student documents.',
    'Cotizar escaneos por WhatsApp': 'Get a scanning quote on WhatsApp',
    'Grinser · Panel de empresa': 'Grinser · Business Dashboard',
    'Productos': 'Products',
    '¡Aprovecha nuestras ofertas!': 'Take advantage of our offers!',
    'Tu pedido está vacío': 'Your order is empty',
    'Subtotal': 'Subtotal',
    'IGV (18 %) incluido': 'VAT (18%) included',
    'Método de pago': 'Payment method',
    'Pago seguro con Culqi': 'Secure payment with Culqi',
    'Paga con Yape, Plin, transferencia o tarjeta': 'Pay with Yape, Plin, bank transfer or card',
    'Envío a domicilio a todo el Perú': 'Home delivery throughout Peru',
    'Por coordinar': 'To be arranged',
    'Es el correo de tu cuenta: ahí te enviamos la confirmación.': 'This is your account email; we will send the confirmation there.',
    'Modo demostración: falta configurar la llave pública de Culqi. El pedido se registrará como pago de prueba, sin cobro.': 'Demo mode: Culqi public key is not configured. The order will be recorded as a test payment; no charge will be made.',
    'El DNI debe tener 8 dígitos.': 'The national ID must have 8 digits.',
    'Debe tener 9 dígitos.': 'It must have 9 digits.',
    'Elige la dirección de envío.': 'Choose a shipping address.',
    'Agrega una dirección de envío para continuar.': 'Add a shipping address to continue.',
    'Edita la dirección y completa el departamento.': 'Edit the address and fill in the region.',
    'El RUC debe tener 11 dígitos.': 'The tax ID must have 11 digits.',
    'Destinatario': 'Recipient',
    'Nombre de quien recibe': 'Recipient name',
    'Indica quién recibe el pedido.': 'Enter the name of the recipient.',
    'Dirección detallada': 'Detailed address',
    'Av. / Jr. / Calle + número, dpto.': 'Avenue / Street + number, apt.',
    'Escribe la dirección con número.': 'Enter the street address and number.',
    'Código postal': 'Postal code',
    '5 dígitos, p. ej. 15074': '5 digits, e.g. 15074',
    'Dirección guardada.': 'Address saved.',
    'Resumen': 'Summary',
    'Pasos de la compra': 'Checkout steps',
    'Tus direcciones': 'Your addresses',
    'Editar dirección': 'Edit address',
    'Agregar una unidad': 'Add one item',
    'Quitar una unidad': 'Remove one item',
    'Quitar': 'Remove',
    'Máximo disponible': 'Maximum available',
    'Por qué comprar en Grinser': 'Why shop at Grinser',
    'Ya ahorras en ofertas': 'You save with these offers',
    '¿Seguro que quieres quitar todos los productos de tu carrito?': 'Are you sure you want to remove all products from your cart?',
    'Conócenos': 'About us',
    'Operación empresa': 'Business operations',
    'Ventas': 'Sales',
    'Usuarios y roles': 'Users and roles',
    'Catálogo admin': 'Admin catalog',
    'Inicia sesión con una cuenta de administrador.': 'Sign in with an administrator account.',
    'No tienes permisos para ver el panel de empresa.': 'You do not have permission to view the business dashboard.',
    'Redirigiendo a la tienda…': 'Redirecting to the store…',
    'Los cambios se guardan en este navegador. Para publicarlos, conecta Google Sheets.': 'Changes are saved in this browser. To publish them, connect Google Sheets.',
    'Monitorea pedidos y actualiza su estado.': 'Monitor orders and update their status.',
    'Expande cada pedido para revisar sus productos.': 'Expand each order to review its products.',
    'Organiza cómo se muestran los productos en la tienda.': 'Organize how products are displayed in the store.',
    'Los cambios se guardan en la tienda, exporta categorías.js y reemplaza js/categorias.js.': 'Changes are saved in the store; export categorías.js and replace js/categorias.js.',
    'Los eventos se sincronizan con Google Sheets para mostrarse a todos los visitantes. El calendario usa la hora de Perú y solo se muestra un tema por fecha.': 'Events sync with Google Sheets and are shown to all visitors. The calendar uses Peru time and shows one theme per date.',
    'Las cuentas registradas en la tienda se muestran aquí.': 'Accounts registered in the store are shown here.',
    'Información': 'Information',
    'Nombre': 'Name',
    'Descripción': 'Description',
    'Precios': 'Prices',
    'Precio de venta (S/, con IGV)': 'Sale price (S/, VAT included)',
    'Lo que paga el cliente.': 'The amount paid by the customer.',
    'Precio de oferta (opcional)': 'Sale price (optional)',
    'Menor al de venta.': 'Lower than the sale price.',
    'Precio final en la tienda': 'Final store price',
    'Se calcula solo.': 'Calculated automatically.',
    'Inventario': 'Inventory',
    'Stock inicial': 'Initial stock',
    'Unidades disponibles al crear el producto.': 'Units available when the product is created.',
    'Se avisa como «poco stock» con 5 unidades o menos.': 'A low-stock notice appears at 5 units or fewer.',
    'El stock se cambia desde el botón “Movimiento de stock” de la tabla, para dejar registro del movimiento.': 'Update stock using the table’s “Stock movement” button to keep a record of the change.',
    'Imágenes': 'Images',
    'Imagen principal': 'Main image',
    'Elegir archivo': 'Choose file',
    'Elegir imagen principal desde tu computadora': 'Choose the main image from your computer',
    'Elige una imagen de tu computadora. Se subirá a Google Drive para que pueda verse en la tienda; requiere Google Sheets conectado.': 'Choose an image from your computer. It will be uploaded to Google Drive for display in the store; Google Sheets must be connected.',
    'Fotos adicionales': 'Additional photos',
    'Subir archivos': 'Upload files',
    'Elegir imágenes adicionales desde tu computadora': 'Choose additional images from your computer',
    'JPG, PNG, WebP o GIF; máximo 5 MB por imagen.': 'JPG, PNG, WebP, or GIF; maximum 5 MB per image.',
    'Se muestran en la galería del producto, después de la imagen principal.': 'They appear in the product gallery after the main image.',
    'Detalles': 'Details',
    'Especificaciones': 'Specifications',
    'Agregar especificación': 'Add specification',
    'Se agrupan por título en la pestaña “Especificaciones”. Las 5 primeras aparecen junto al precio.': 'They are grouped by title in the “Specifications” tab. The first 5 appear beside the price.',
    'Garantía (opcional)': 'Warranty (optional)',
    'Visibilidad': 'Visibility',
    'Visible en la tienda': 'Visible in the store',
    'Si lo apagas, los clientes no lo ven.': 'If disabled, customers will not see it.',
    'Movimiento de stock': 'Stock movement',
    'Quedará en': 'New stock',
    'Entrada': 'Stock in',
    'Salida': 'Stock out',
    'Ajuste': 'Adjustment',
    'Suma unidades': 'Add units',
    'Resta unidades': 'Remove units',
    'Fija el stock exacto': 'Set exact stock',
    'Aplicar movimiento': 'Apply movement',
    'No puedes cambiar tu propio rol': 'You cannot change your own role',
    'Marcas Canon, Konica Minolta y Ricoh': 'Canon, Konica Minolta, and Ricoh brands',
    'Fachada de la tienda principal de Grinser en Jr. Lampa, con fotocopiadoras y suministros': 'Front of Grinser’s main store on Jr. Lampa, with copiers and supplies',
    'Promoción Grinser de tóner Ricoh en negro, amarillo, magenta y cian, con atención por WhatsApp y envíos a nivel nacional': 'Grinser promotion for Ricoh toner in black, yellow, magenta, and cyan, with WhatsApp support and nationwide shipping',
    'Servicio técnico Grinser para equipos de impresión': 'Grinser technical service for printing equipment',
    'Facebook de Grinser': 'Grinser on Facebook',
    'TikTok de Grinser': 'Grinser on TikTok',
    'No hay conexión con Google Sheets. Recarga el panel cuando la conexión esté disponible.': 'There is no connection to Google Sheets. Reload the dashboard when the connection is available.',
    'Espera a que termine la sincronización actual.': 'Wait for the current synchronization to finish.',
    'Se canceló la sincronización.': 'Synchronization was cancelled.',
    'Se canceló la operación.': 'The operation was cancelled.',
    'No se pudo cargar Culqi. Revisa tu conexión e inténtalo de nuevo.': 'Culqi could not be loaded. Check your connection and try again.',
    'Culqi no pudo procesar el pago. Inténtalo de nuevo.': 'Culqi could not process the payment. Please try again.',
    'Google Sheets no está configurado. No se puede registrar el pedido sin almacenamiento local.': 'Google Sheets is not configured. The order cannot be recorded without local storage.',
    'El pedido debe tener al menos un producto.': 'The order must contain at least one product.',
    'Escribe tu nombre completo (solo letras).': 'Enter your full name (letters only).',
    'Dirección guardada.': 'Address saved.',
    'Ese correo ya está registrado.': 'That email is already registered.',
    'Escribe un correo válido.': 'Enter a valid email address.',
    'Escribe un teléfono válido.': 'Enter a valid phone number.',
    'La contraseña debe tener entre 8 y 64 caracteres.': 'The password must be between 8 and 64 characters.',
    'Este navegador no admite el inicio de sesión seguro. Actualiza el navegador e inténtalo nuevamente.': 'This browser does not support secure sign-in. Update your browser and try again.',
    'Producto quitado del carrito.': 'Product removed from cart.',
    'Agregado al carrito.': 'Added to cart.',
    'Producto sin stock.': 'Product out of stock.',
    'No encontramos productos con esos filtros.': 'No products match these filters.',
    'Stock:': 'In stock:',
    'Tienda principal': 'Main store',
    'Tienda Jr. Lampa': 'Jr. Lampa Store',
    'Tienda Av. Bolivia': 'Av. Bolivia Store',
    'Cercado de Lima': 'Downtown Lima',
    'Mi carrito': 'My cart',
    'Productos destacados': 'Featured products',
    'Acceso empresa': 'Business sign in',
    'Crear cuenta': 'Create account',
    'Ingresar al panel': 'Open dashboard',
    'Procesando…': 'Processing…',
    'Mostrar contraseña': 'Show password',
    'Ocultar contraseña': 'Hide password',
    'Confirmar contraseña': 'Confirm password',
    'Entre 8 y 64 caracteres.': 'Between 8 and 64 characters.',
    'Nombre completo': 'Full name',
    'Correo': 'Email',
    '¿Ya tienes cuenta?': 'Already have an account?',
    'Inicia sesión': 'Sign in',
    '¿No tienes cuenta?': 'Do not have an account?',
    'Créala gratis': 'Create one for free',
    'Tu cuenta se guarda en este navegador para facilitar tus pedidos.': 'Your account is saved in this browser to make ordering easier.',
    'Tu cuenta se guarda en este navegador. Nombre y correo se registran en la hoja; la contraseña no se comparte.': 'Your account is saved in this browser. Your name and email are added to the spreadsheet; your password is not shared.',
    'Solo para administradores: ingresa al panel de gestión de Grinser.': 'Administrators only: sign in to the Grinser management dashboard.',
    'Ingresa para finalizar tus pedidos.': 'Sign in to complete your orders.',
    '¡Hola! Soy del equipo Grinser. Te acompaño a tu cuenta.': 'Hi! I am part of the Grinser team. I will help you access your account.',
    '¡Bienvenido! Crea tu cuenta en segundos.': 'Welcome! Create your account in seconds.',
    'Acceso para el equipo de Grinser 🖨️': 'Grinser team access 🖨️',
    'No miro tu contraseña 🙈': 'I am not looking at your password 🙈',
    '¡Ups! Ahora sí la veo 👀': 'Oops! Now I can see it 👀',
    'Algo no cuadra… revisa tus datos.': 'Something does not look right… check your details.',
    'tucorreo@ejemplo.com': 'you@example.com',
    'Tienda principal · Jr. Lampa': 'Main store · Jr. Lampa',
    'Filtro aplicado': 'Applied filter',
    'Cómo llegar paso a paso': 'How to get here, step by step',
    'Sal de la Estación Colmena': 'Leave Colmena Station',
    'Baja en la Estación Colmena del Metropolitano y cruza por el paso peatonal hacia el Jurado Nacional de Elecciones.': 'Get off at the Metropolitano’s Colmena Station and take the crosswalk toward the Jurado Nacional de Elecciones.',
    'Llega a la esquina del JNE': 'Reach the JNE corner',
    'Al cruzar estarás en la esquina del Jurado Nacional de Elecciones. Sigue por la vereda de Jr. Lampa, con el edificio a tu derecha.': 'After crossing you will be at the corner of the Jurado Nacional de Elecciones. Follow the Jr. Lampa sidewalk, keeping the building on your right.',
    'Camina por Jr. Lampa': 'Walk along Jr. Lampa',
    'Avanza unos pasos por la vereda hasta encontrar el número 960 en la pared.': 'Walk a few steps until you see number 960 on the wall.',
    'Entra a la galería': 'Enter the arcade',
    'Ingresa por el arco de Jr. Lampa 960. Al fondo verás el Stand 126.': 'Go in through the arch at Jr. Lampa 960. You will see Stand 126 at the back.',
    'Ubica el Stand 126': 'Find Stand 126',
    'De frente verás el Stand 126. No es nuestra tienda: pasa por su lado derecho.': 'Stand 126 is straight ahead. It is not our store: walk past its right side.',
    'Busca nuestro letrero': 'Look for our sign',
    'Mira hacia la derecha: verás el letrero de Fotocopiadoras Grinser sobre las puertas azules.': 'Look to the right: you will see the Fotocopiadoras Grinser sign above the blue shutters.',
    '¡Llegaste a Grinser!': 'You have arrived at Grinser!',
    'Te esperamos en Jr. Lampa 960, Interior 104-105. Pregunta por equipos, repuestos, insumos y servicio técnico.': 'Find us at Jr. Lampa 960, Interior 104-105. Ask about equipment, parts, supplies and technical service.',
    '¡Hola! Te guío': 'Hi! I’ll guide you',
    'Por Jr. Lampa': 'Along Jr. Lampa',
    'Ya falta poco': 'Almost there',
    'Es aquí, pasa': 'Here, come in',
    'Por la derecha': 'To the right',
    'No es aquí': 'Not here',
    '¡Ahí está!': 'There it is!',
    '¡Bienvenido!': 'Welcome!',
    'Reproducir': 'Play',
    'Pausar': 'Pause',
    'Ver de nuevo': 'Watch again',
    // Asistente, fichas, mapa, Libro de Reclamaciones y páginas legales.
    "Ver catálogo": "View catalog",
    "Soy técnico": "I'm a technician",
    "Soy distribuidor": "I'm a distributor",
    "Asistente": "Assistant",
    "Pregúntame": "Ask me",
    "Tu carrito está vacío.": "Your cart is empty.",
    "Grini · Asistente Grinser": "Grini · Grinser Assistant",
    "Respuestas automáticas con IA": "Automatic AI answers",
    "Puede equivocarse. Para cotizar o confirmar, escríbenos por": "It can make mistakes. For quotes or confirmation, message us on",
    "Buscar producto, marca o modelo (ej. imc 2000)…": "Search product, brand or model (e.g. imc 2000)…",
    "Información legal": "Legal information",
    "Abrir el asistente virtual": "Open the virtual assistant",
    "Asistente virtual de Grinser": "Grinser virtual assistant",
    "Nueva conversación": "New conversation",
    "Cerrar el asistente": "Close the assistant",
    "Hablar": "Speak",
    "Dejar de escuchar": "Stop listening",
    "Tu mensaje": "Your message",
    "Escribe o habla tu consulta…": "Type or say your question…",
    "Te escucho…": "I'm listening…",
    "Enviar": "Send",
    "Grinser SAC · Fotocopiadoras, impresoras, tóner y servicio técnico en Lima": "Grinser SAC · Copiers, printers, toner and technical service in Lima",
    "¡Hola! Soy": "Hi! I'm",
    ", el asistente de Grinser. Pregúntame por fotocopiadoras, tóner, repuestos, servicio técnico o tu pedido. También puedes hablarme con el micrófono 🎤": ", Grinser's assistant. Ask me about copiers, toner, spare parts, technical service or your order. You can also talk to me with the microphone 🎤",
    "¿Tienen tóner para Ricoh IM C3000?": "Do you have toner for the Ricoh IM C3000?",
    "¿Hacen mantenimiento de fotocopiadoras?": "Do you service copiers?",
    "¿Cómo pago y hacen envíos?": "How do I pay, and do you ship?",
    "Permite el uso del micrófono para hablarle al asistente.": "Allow microphone access to talk to the assistant.",
    "No te escuché. Toca el micrófono e inténtalo de nuevo.": "I didn't hear you. Tap the microphone and try again.",
    "FELIZ": "HAPPY",
    "AÑO NUEVO": "NEW YEAR",
    "Código de 6 dígitos": "6-digit code",
    "¿Olvidaste tu contraseña?": "Forgot your password?",
    "tucorreo@gmail.com": "you@gmail.com",
    "Capacidad:": "Capacity:",
    "Elegir": "Choose",
    "capacidad": "capacity",
    "Producto o modelo (ej. imc 2000)": "Product or model (e.g. imc 2000)",
    "Filtros aplicados": "Applied filters",
    "Categoría:": "Category:",
    "lleva los 4 colores de recargas de tóner (negro, cian, magenta y amarillo) y te descontamos S/ 15.00 en tu carrito.": "buy all 4 toner refill colors (black, cyan, magenta and yellow) and we'll take S/ 15.00 off your cart.",
    "Cantidad:": "Quantity:",
    "Negro": "Black",
    "Cian": "Cyan",
    "Amarillo": "Yellow",
    "Tipo de copiadora:": "Copier type:",
    "Presentación:": "Packaging:",
    "Botella 500 g": "500 g bottle",
    "Tipo de producto:": "Product type:",
    "Tóner de recarga compatible": "Compatible refill toner",
    "Modelos compatibles:": "Compatible models:",
    "Estado:": "Condition:",
    "Nuevo – Compatible": "New – Compatible",
    "Nuevo": "New",
    "Formato estándar:": "Standard format:",
    "Tecnología:": "Technology:",
    "Láser": "Laser",
    "Compra con respaldo de Grinser.": "Shop with Grinser's backing.",
    "Lima y provincias · coordinamos contigo la entrega": "Lima and provinces · we arrange delivery with you",
    "Especificaciones técnicas": "Technical specifications",
    "Quitar uno": "Remove one",
    "Agregar uno": "Add one",
    "Estación": "Station",
    "Siguiente": "Next",
    "Anterior": "Previous",
    "Paso": "Step",
    "Escribir por WhatsApp al 986 385 044": "Message us on WhatsApp at 986 385 044",
    "Mapa: desde la Estación Colmena, cruza la Av. Nicolás de Piérola, pasa el Jurado Nacional de Elecciones y sigue por Jr. Lampa hasta Fotocopiadoras Grinser. La Plaza de la Democracia queda frente al Jurado.": "Map: from Colmena Station, cross Av. Nicolás de Piérola, walk past the Jurado Nacional de Elecciones and continue along Jr. Lampa to Fotocopiadoras Grinser. Plaza de la Democracia is opposite the Jurado.",
    "Mapa: Fotocopiadoras Grinser está en la Av. Bolivia, entre la Av. Garcilaso de la Vega y el Jr. Jacinto López. Enfrente están Oechsle Centro Cívico y Reniec Centro Cívico; al otro lado del Jr. Jacinto López, el C.C. Centro Lima.": "Map: Fotocopiadoras Grinser is on Av. Bolivia, between Av. Garcilaso de la Vega and Jr. Jacinto López. Oechsle Centro Cívico and Reniec Centro Cívico are opposite; across Jr. Jacinto López is C.C. Centro Lima.",
    "Empresa y tiendas": "Company and stores",
    "Servicio técnico de fotocopiadoras e impresoras en Lima": "Copier and printer technical service in Lima",
    "Repuestos e insumos para fotocopiadoras en Lima": "Copier spare parts and supplies in Lima",
    "Impresora de producción digital rodeada de impresiones a color: revistas, afiches y folletos": "Digital production printer surrounded by color prints: magazines, posters and brochures",
    "Persona sosteniendo un gran juego de documentos mientras programa copias en una fotocopiadora": "Person holding a large stack of documents while setting up copies on a copier",
    "Mano presionando el panel de un escáner de documentos": "Hand pressing the panel of a document scanner",
    "Copia Express: impresiones, copias y escaneo en Lima": "Copia Express: printing, copies and scanning in Lima",
    "Aprende a usar tu equipo": "Learn to use your equipment",
    "Videos y guías paso a paso según tu tipo de cuenta. Cada cuenta ve solo el foro que le corresponde.": "Step-by-step videos and guides for your account type. Each account sees only its own forum.",
    "Inicia sesión para ver tu foro": "Sign in to see your forum",
    "Cada cuenta ve las guías y videos de su tipo: clientes, técnicos o distribuidores.": "Each account sees the guides and videos for its type: customers, technicians or distributors.",
    "Iniciar sesión o crear cuenta": "Sign in or create an account",
    "Conforme a lo establecido en el Código de Protección y Defensa del Consumidor, este establecimiento cuenta con un Libro de Reclamaciones virtual a tu disposición.": "As required by the Consumer Protection and Defense Code, this business has a virtual Complaints Book available to you.",
    "Proveedor:": "Supplier:",
    "Dirección:": "Address:",
    "La fecha y el número de hoja se asignan al enviarla.": "The date and sheet number are assigned when you submit it.",
    "1. Consumidor que reclama": "1. Consumer filing the claim",
    "Tipo de documento": "Document type",
    "Carnet de extranjería": "Foreigner ID card",
    "Pasaporte": "Passport",
    "Número de documento": "Document number",
    "Domicilio": "Home address",
    "Soy menor de edad": "I am under 18",
    "Nombre del padre, madre o apoderado": "Name of parent or guardian",
    "Documento del padre, madre o apoderado": "ID of parent or guardian",
    "2. Bien contratado": "2. Product or service purchased",
    "Tipo de bien": "Type",
    "Servicio": "Service",
    "Monto reclamado en S/ (opcional)": "Amount claimed in S/ (optional)",
    "Número de pedido o comprobante (opcional)": "Order or receipt number (optional)",
    "Descripción del producto o servicio": "Description of the product or service",
    "3. Detalle de la reclamación": "3. Claim details",
    "Reclamo:": "Claim:",
    "disconformidad relacionada con los productos o servicios.": "dissatisfaction related to the products or services.",
    "Queja:": "Complaint:",
    "disconformidad no relacionada con los productos o servicios, o malestar o descontento respecto a la atención al público.": "dissatisfaction not related to the products or services, or discontent with customer service.",
    "Detalle del reclamo o queja": "Details of the claim or complaint",
    "Pedido: ¿qué solicitas?": "Request: what are you asking for?",
    "No llenar": "Do not fill in",
    "La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.": "Filing a claim does not prevent you from using other dispute resolution channels, nor is it a prerequisite for filing a complaint with INDECOPI.",
    "El proveedor debe dar respuesta al reclamo o queja en un plazo no mayor a quince (15) días hábiles, el cual es improrrogable.": "The supplier must respond to the claim or complaint within fifteen (15) business days, a period that cannot be extended.",
    "Declaro que los datos consignados son verdaderos y acepto que se usen para atender esta hoja de reclamación.": "I declare that the information provided is true and agree to its use to handle this claim sheet.",
    "Enviar hoja de reclamación": "Submit claim sheet",
    "Solo números y espacios": "Numbers and spaces only",
    "Última actualización: 18 de diciembre de 2026": "Last updated: December 18, 2026",
    "Última actualización: 23 de diciembre de 2026": "Last updated: December 23, 2026",
    "Estas condiciones se aplican a las compras hechas en grinsersac.com. Al confirmar un pedido, las aceptas.": "These terms apply to purchases made on grinsersac.com. By confirming an order, you accept them.",
    "1. Quiénes somos": "1. Who we are",
    "La tienda es operada por": "The store is operated by",
    "(nombre comercial: Fotocopiadoras Grinser), con RUC 20601873223 y domicilio en Jr. Lampa 960, Interior 105, Cercado de Lima, Lima, Perú. Vendemos fotocopiadoras, plotters, tóner y recargas, repuestos, papel y accesorios, y brindamos servicio técnico.": "(trade name: Fotocopiadoras Grinser), RUC 20601873223, located at Jr. Lampa 960, Interior 105, Cercado de Lima, Lima, Peru. We sell copiers, plotters, toner and refills, spare parts, paper and accessories, and provide technical service.",
    "2. Cuenta y pedidos": "2. Account and orders",
    "Para comprar en línea debes iniciar sesión y dar datos verdaderos y completos. Cuida tu contraseña y no la compartas.": "To buy online you must sign in and provide true and complete information. Keep your password safe and do not share it.",
    "Si eres menor de edad, la compra debe hacerla tu padre, madre o apoderado.": "If you are under 18, the purchase must be made by your parent or guardian.",
    "Los pedidos están sujetos a stock. Si un producto no estuviera disponible después de tu pago, te avisaremos para que elijas entre otro producto o la devolución total del dinero.": "Orders are subject to stock. If a product is unavailable after your payment, we will let you know so you can choose another product or a full refund.",
    "3. Precios": "3. Prices",
    "Los precios están en soles (S/) e incluyen IGV. El total, con descuentos y recargos, se muestra antes de confirmar el pedido. Las ofertas valen mientras se muestren en la tienda o hasta agotar stock.": "Prices are in soles (S/) and include IGV (VAT). The total, with discounts and surcharges, is shown before you confirm the order. Offers are valid while shown in the store or while stock lasts.",
    "4. Medios de pago": "4. Payment methods",
    "Tarjeta de débito o crédito:": "Debit or credit card:",
    "el pago se procesa con Culqi. Grinser no guarda los datos de tu tarjeta. Este medio tiene un recargo del 5 %, que verás detallado antes de pagar.": "payment is processed by Culqi. Grinser does not store your card details. This method has a 5% surcharge, shown in detail before you pay.",
    "Billetera digital o transferencia bancaria:": "Digital wallet or bank transfer:",
    "sin recargo. El pedido queda pendiente hasta que verifiquemos tu constancia de pago.": "no surcharge. The order stays pending until we verify your proof of payment.",
    "Emitimos boleta o factura, según lo que elijas al comprar.": "We issue a receipt (boleta) or invoice (factura), as you choose at checkout.",
    "5. Envíos y recojo": "5. Shipping and pickup",
    "El envío es gratuito a Lima y provincias. El plazo depende de tu zona y te lo confirmamos al coordinar el pedido. También puedes recoger tu compra en nuestras": "Shipping is free to Lima and the provinces. Delivery time depends on your area and we confirm it when arranging the order. You can also pick up your purchase at our",
    "tiendas de Lima": "Lima stores",
    ". Al recibir el pedido, revisa el empaque y avísanos cuanto antes si notas algún daño.": ". When you receive the order, check the packaging and let us know as soon as possible if you notice any damage.",
    "6. Garantía, cambios y devoluciones": "6. Warranty, exchanges and returns",
    "La garantía de cada producto es la que se indica en su ficha, además de la que reconoce la ley. Los cambios y reembolsos se rigen por nuestra": "Each product's warranty is the one stated on its page, in addition to the one recognized by law. Exchanges and refunds are governed by our",
    "Política de cambios y devoluciones": "Exchange and return policy",
    "7. Datos personales": "7. Personal data",
    "Usamos tu nombre, documento, teléfono, correo y dirección para gestionar tu cuenta, tus pedidos, los comprobantes, las entregas y tus reclamos. Solo los compartimos con quienes intervienen en esas tareas, como la pasarela de pago, el servicio de facturación electrónica, los proveedores que alojan la información y el transportista, o cuando la ley lo exige. Puedes pedir el acceso, la corrección o la eliminación de tus datos, u oponerte a su uso, escribiendo a": "We use your name, ID, phone, email and address to manage your account, orders, receipts, deliveries and claims. We share them only with those involved in these tasks, such as the payment gateway, the electronic invoicing service, the providers that host the information and the carrier, or when required by law. You can request access to, correction or deletion of your data, or object to its use, by writing to",
    "Asistente virtual": "Virtual assistant",
    "Los mensajes que escribes o dictas en el asistente virtual de la tienda se envían a Anthropic, el proveedor de la inteligencia artificial Claude, solo para generar la respuesta. No escribas en el asistente contraseñas, datos de tarjetas ni otra información sensible.": "The messages you type or dictate in the store's virtual assistant are sent to Anthropic, the provider of the Claude artificial intelligence, only to generate the answer. Do not type passwords, card details or other sensitive information in the assistant.",
    "El dictado por voz usa el reconocimiento de voz de tu navegador o teléfono. Grinser no recibe ni guarda el audio, solo el texto que se envía al asistente.": "Voice dictation uses your browser's or phone's speech recognition. Grinser does not receive or store the audio, only the text sent to the assistant.",
    "Eliminar tu cuenta": "Delete your account",
    "Para eliminar tu cuenta y tus datos, escríbenos desde el correo de tu cuenta a": "To delete your account and your data, write to us from your account email at",
    "con el asunto «Eliminar mi cuenta». Borraremos tu cuenta, tus direcciones y tus datos de contacto, y te avisaremos por correo cuando esté hecho. Solo conservaremos los comprobantes de pago y los registros de pedidos que la ley tributaria nos obliga a guardar.": "with the subject “Delete my account”. We will delete your account, your addresses and your contact details, and we will email you when it is done. We will only keep the payment receipts and order records that tax law requires us to keep.",
    "8. Reclamos y ley aplicable": "8. Claims and applicable law",
    "Puedes registrar un reclamo o una queja en nuestro": "You can file a claim or complaint in our",
    ". Estas condiciones se rigen por las leyes del Perú y no limitan los derechos que te reconoce el Código de Protección y Defensa del Consumidor.": ". These terms are governed by the laws of Peru and do not limit your rights under the Consumer Protection and Defense Code.",
    "9. Contacto": "9. Contact",
    "Correo:": "Email:",
    "Teléfono y WhatsApp:": "Phone and WhatsApp:",
    "Dirección: Jr. Lampa 960, Interior 105, Cercado de Lima, Lima": "Address: Jr. Lampa 960, Interior 105, Cercado de Lima, Lima",
    "1. Producto con falla, dañado o equivocado": "1. Defective, damaged or wrong product",
    "Si el producto llegó dañado, no corresponde a tu pedido o tiene una falla de fábrica, escríbenos. Según el caso, puedes solicitar la reparación, el cambio o la devolución del dinero. Grinser asume el costo de recojo y de envío.": "If the product arrived damaged, does not match your order or has a manufacturing defect, write to us. Depending on the case, you can request a repair, an exchange or a refund. Grinser covers pickup and shipping costs.",
    "Si puedes, avísanos dentro de los 7 días calendario de recibido el pedido para atenderte más rápido. Este aviso no reduce la garantía del producto ni los derechos que te da la ley.": "If possible, let us know within 7 calendar days of receiving the order so we can help you faster. This notice does not reduce the product warranty or your legal rights.",
    "2. Cambio o devolución por decisión tuya": "2. Exchange or return by your choice",
    "Tienes 7 días calendario desde que recibes el producto para pedir el cambio o la devolución, si cumple estas condiciones:": "You have 7 calendar days from receiving the product to request an exchange or return, if it meets these conditions:",
    "Está sin uso, completo, con sus accesorios y en su empaque original.": "It is unused, complete, with its accessories and in its original packaging.",
    "El tóner, las recargas y los demás consumibles conservan su sello y no se han abierto.": "Toner, refills and other consumables keep their seal and have not been opened.",
    "Los repuestos no han sido instalados.": "Spare parts have not been installed.",
    "Presentas la boleta, la factura o el número de pedido.": "You present the receipt, invoice or order number.",
    "En este caso, el costo del envío de retorno lo asumes tú. Si el producto nuevo tiene otro precio, se paga o se devuelve la diferencia.": "In this case, you cover the return shipping cost. If the new product has a different price, the difference is paid or refunded.",
    "3. Cómo solicitarlo": "3. How to request it",
    "Escríbenos por WhatsApp al": "Message us on WhatsApp at",
    "con tu número de pedido, el motivo y fotos del producto.": "with your order number, the reason and photos of the product.",
    "Te indicaremos cómo entregarlo en tienda o enviarlo.": "We will tell you how to drop it off in store or ship it.",
    "Revisaremos el producto y te confirmaremos el resultado.": "We will inspect the product and confirm the outcome.",
    "4. Devolución del dinero": "4. Refunds",
    "Una vez aprobada, gestionamos la devolución dentro de los 7 días hábiles siguientes. Si pagaste con tarjeta, se hace a la misma tarjeta a través de Culqi, y el banco puede tardar días adicionales en mostrarla. Si pagaste con billetera digital o transferencia, se hace a una cuenta a tu nombre.": "Once approved, we process the refund within the next 7 business days. If you paid by card, it goes back to the same card through Culqi, and the bank may take additional days to show it. If you paid by digital wallet or transfer, it goes to an account in your name.",
    "Si la devolución se debe a una falla o a un error nuestro, te devolvemos todo lo pagado, incluido el recargo por tarjeta.": "If the return is due to a defect or our mistake, we refund everything you paid, including the card surcharge.",
    "5. Cancelar un pedido": "5. Cancelling an order",
    "Puedes cancelar tu pedido sin costo antes de que lo despachemos. Escríbenos por WhatsApp con tu número de pedido.": "You can cancel your order free of charge before we ship it. Message us on WhatsApp with your order number.",
    "6. Si no estás conforme": "6. If you are not satisfied",
    "Puedes registrar tu caso en el": "You can file your case in the",
    ". También puedes consultar nuestros": ". You can also read our",
  };
  const reverseTranslations = Object.entries(translations).reduce((result, [spanish, english]) => {
    if (!result[english]) result[english] = spanish;
    return result;
  }, {});
  let language = 'es';
  try { language = localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'es'; } catch {}

  let translatedOnce = false; // la página se pasó a inglés al menos una vez
  function setLanguage(nextLanguage) {
    language = nextLanguage === 'en' ? 'en' : 'es';
    try { localStorage.setItem(LANGUAGE_KEY, language); } catch {}
    document.documentElement.lang = language;
    if (language === 'en' || translatedOnce) {
      applyLanguage(document.body);
      document.title = translateValue(document.title);
    }
    if (language === 'en') translatedOnce = true;
    document.querySelectorAll('.lang-menu').forEach((menu) => {
      const summary = menu.querySelector('.lang-btn');
      menu.querySelectorAll('[data-language]').forEach((button) => {
        const selected = button.dataset.language === language;
        button.classList.toggle('on', selected);
        if (selected) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      if (summary) {
        const flag = summary.querySelector('.lang-flag');
        const svg = summary.querySelector('svg');
        const flagPath = flag
          ? flag.getAttribute('src').replace(/flag-(?:es|en)\.png$/, `flag-${language}.png`)
          : '';
        summary.innerHTML = `${flag ? `<img class="lang-flag" src="${flagPath}" alt="" width="24" height="16">` : ''}
          ${language === 'en' ? 'English' : 'Español'}
          ${svg ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>` : ''}`;
        summary.setAttribute('aria-label', language === 'en' ? 'Change language' : 'Cambiar idioma');
      }
      menu.open = false;
    });
  }

  function translateValue(value) {
    const text = String(value || '');
    if (language === 'en') {
      if (translations[text]) return translations[text];
      const pageTitleMatch = text.match(/^(.*)\s+\|\s+Grinser$/);
      if (pageTitleMatch) return `${translateValue(pageTitleMatch[1])} | Grinser`;
      const pagerMatch = text.match(/^Mostrando (\d+)–(\d+) de (\d+) productos$/);
      if (pagerMatch) return `Showing ${pagerMatch[1]}–${pagerMatch[2]} of ${pagerMatch[3]} products`;
      const pageMatch = text.match(/^Página (\d+)$/);
      if (pageMatch) return `Page ${pageMatch[1]}`;
      const countMatch = text.match(/^(\d+)\s+(producto|productos)\s+encontrado(?:s)?$/i);
      if (countMatch) return `${countMatch[1]} product${countMatch[1] === '1' ? '' : 's'} found`;
      const quantityMatch = text.match(/^Subtotal\s+\((\d+)\s+(producto|productos)\)$/i);
      if (quantityMatch) return `Subtotal (${quantityMatch[1]} product${quantityMatch[1] === '1' ? '' : 's'})`;
      const stockMatch = text.match(/^Máximo disponible:\s*(\d+)$/i);
      if (stockMatch) return `Maximum available: ${stockMatch[1]}`;
      const unitMatch = text.match(/^(\d+)\s+unidad(?:es)? disponible(?:s)?$/i);
      if (unitMatch) return `${unitMatch[1]} unit${unitMatch[1] === '1' ? '' : 's'} available`;
      const photoMatch = text.match(/^(.*), foto (\d+) de (\d+)$/i);
      if (photoMatch) return `${photoMatch[1]}, photo ${photoMatch[2]} of ${photoMatch[3]}`;
      const cartMatch = text.match(/^Abrir carrito:\s*(\d+)\s+productos?,\s*(.+)$/i);
      if (cartMatch) return `Open cart: ${cartMatch[1]} product${cartMatch[1] === '1' ? '' : 's'}, ${cartMatch[2]}`;
      const stockMatchLabel = text.match(/^¡Quedan (\d+)!$/i);
      if (stockMatchLabel) return `Only ${stockMatchLabel[1]} left!`;
      const stockAvailableMatch = text.match(/^(\d+) en stock$/i);
      if (stockAvailableMatch) return `${stockAvailableMatch[1]} in stock`;
      const lastUnitsMatch = text.match(/^¡Últimas (\d+)!$/i);
      if (lastUnitsMatch) return `Only ${lastUnitsMatch[1]} left!`;
      const storefrontMatch = text.match(/^Fachada de (.+)$/i);
      if (storefrontMatch) return `Storefront of ${translations[storefrontMatch[1]] || storefrontMatch[1]}`;
      const siteTitleMatch = text.match(/^(.*)\s+\|\s+Grinser SAC$/);
      if (siteTitleMatch) return `${translateValue(siteTitleMatch[1])} | Grinser SAC`;
      const productsMatch = text.match(/^(\d+)\s+productos?$/i);
      if (productsMatch) return `${productsMatch[1]} product${productsMatch[1] === '1' ? '' : 's'}`;
      const ofMatch = text.match(/^de (\d+)$/);
      if (ofMatch) return `of ${ofMatch[1]}`;
      const moreMatch = text.match(/^Ver más en (.+)$/);
      if (moreMatch) return `See more in ${translateValue(moreMatch[1])}`;
      const photosMatch = text.match(/^Fotos de (.+)$/);
      if (photosMatch) return `Photos of ${photosMatch[1]}`;
      const zoomMatch = text.match(/^Ampliar imagen de (.+)$/);
      if (zoomMatch) return `Enlarge image of ${zoomMatch[1]}`;
      const brandMatch = text.match(/^Marca: (.+)$/);
      if (brandMatch) return `Brand: ${brandMatch[1]}`;
      // «Fotocopiadoras · Ricoh»: se traduce cada parte.
      if (text.includes(' · ')) {
        const parts = text.split(' · ');
        const done = parts.map((part) => translateValue(part));
        if (done.some((part, i) => part !== parts[i])) return done.join(' · ');
      }
      return text;
    }
    if (reverseTranslations[text]) return reverseTranslations[text];
    const pageTitleMatch = text.match(/^(.*)\s+\|\s+Grinser$/);
    if (pageTitleMatch) return `${translateValue(pageTitleMatch[1])} | Grinser`;
    const pagerMatch = text.match(/^Showing (\d+)–(\d+) of (\d+) products$/);
    if (pagerMatch) return `Mostrando ${pagerMatch[1]}–${pagerMatch[2]} de ${pagerMatch[3]} productos`;
    const pageMatch = text.match(/^Page (\d+)$/);
    if (pageMatch) return `Página ${pageMatch[1]}`;
    const countMatch = text.match(/^(\d+)\s+products?\s+found$/i);
    if (countMatch) return `${countMatch[1]} producto${countMatch[1] === '1' ? '' : 's'} encontrado${countMatch[1] === '1' ? '' : 's'}`;
    const quantityMatch = text.match(/^Subtotal\s+\((\d+)\s+products?\)$/i);
    if (quantityMatch) return `Subtotal (${quantityMatch[1]} producto${quantityMatch[1] === '1' ? '' : 's'})`;
    const stockMatch = text.match(/^Maximum available:\s*(\d+)$/i);
    if (stockMatch) return `Máximo disponible: ${stockMatch[1]}`;
    const unitMatch = text.match(/^(\d+)\s+units?\s+available$/i);
    if (unitMatch) return `${unitMatch[1]} unidad${unitMatch[1] === '1' ? '' : 'es'} disponible${unitMatch[1] === '1' ? '' : 's'}`;
    const photoMatch = text.match(/^(.*), photo (\d+) of (\d+)$/i);
    if (photoMatch) return `${photoMatch[1]}, foto ${photoMatch[2]} de ${photoMatch[3]}`;
    const cartMatch = text.match(/^Open cart:\s*(\d+)\s+products?,\s*(.+)$/i);
    if (cartMatch) return `Abrir carrito: ${cartMatch[1]} producto${cartMatch[1] === '1' ? '' : 's'}, ${cartMatch[2]}`;
    const stockMatchLabel = text.match(/^Only (\d+) left!$/i);
    if (stockMatchLabel) return `¡Quedan ${stockMatchLabel[1]}!`;
    const stockAvailableMatch = text.match(/^(\d+) in stock$/i);
    if (stockAvailableMatch) return `${stockAvailableMatch[1]} en stock`;
    const lastUnitsMatch = text.match(/^Only (\d+) left!$/i);
    if (lastUnitsMatch) return `¡Últimas ${lastUnitsMatch[1]}!`;
    const storefrontMatch = text.match(/^Storefront of (.+)$/i);
    if (storefrontMatch) return `Fachada de ${reverseTranslations[storefrontMatch[1]] || storefrontMatch[1]}`;
    const siteTitleMatch = text.match(/^(.*)\s+\|\s+Grinser SAC$/);
    if (siteTitleMatch) return `${translateValue(siteTitleMatch[1])} | Grinser SAC`;
    const productsMatch = text.match(/^(\d+)\s+products?$/i);
    if (productsMatch) return `${productsMatch[1]} producto${productsMatch[1] === '1' ? '' : 's'}`;
    const ofMatch = text.match(/^of (\d+)$/);
    if (ofMatch) return `de ${ofMatch[1]}`;
    const moreMatch = text.match(/^See more in (.+)$/);
    if (moreMatch) return `Ver más en ${translateValue(moreMatch[1])}`;
    const photosMatch = text.match(/^Photos of (.+)$/);
    if (photosMatch) return `Fotos de ${photosMatch[1]}`;
    const zoomMatch = text.match(/^Enlarge image of (.+)$/);
    if (zoomMatch) return `Ampliar imagen de ${zoomMatch[1]}`;
    const brandMatch = text.match(/^Brand: (.+)$/);
    if (brandMatch) return `Marca: ${brandMatch[1]}`;
    if (text.includes(' · ')) {
      const parts = text.split(' · ');
      const done = parts.map((part) => translateValue(part));
      if (done.some((part, i) => part !== parts[i])) return done.join(' · ');
    }
    return text;
  }

  // Traducciones ya calculadas (las mismas frases se repiten en cientos de tarjetas).
  const translationCache = { es: new Map(), en: new Map() };
  function cachedTranslation(text) {
    const cache = translationCache[language];
    let result = cache.get(text);
    if (result === undefined) {
      result = translateValue(text);
      if (cache.size > 5000) cache.clear();
      cache.set(text, result);
    }
    return result;
  }
  function translateTextNode(node) {
    const original = node.nodeValue;
    const text = original && original.trim();
    if (!text || !/[a-záéíóúñ]/i.test(text)) return;
    const translated = cachedTranslation(text);
    if (translated !== text) node.nodeValue = original.replace(text, translated);
  }
  const TRANSLATED_ATTRIBUTES = ['aria-label', 'alt', 'placeholder', 'title'];
  function translateAttribute(element, attribute) {
    const value = element.getAttribute && element.getAttribute(attribute);
    if (!value) return;
    const translated = cachedTranslation(value);
    if (translated !== value) element.setAttribute(attribute, translated);
  }
  function applyLanguage(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { translateTextNode(root); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (node.parentNode && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(node.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(translateTextNode);
    const selector = '[aria-label],[alt],[placeholder],[title]';
    const elements = root.nodeType === Node.ELEMENT_NODE ? [root, ...root.querySelectorAll(selector)] : [...root.querySelectorAll(selector)];
    elements.forEach((element) => TRANSLATED_ATTRIBUTES.forEach((attribute) => translateAttribute(element, attribute)));
  }
  GR.setLanguage = setLanguage;
  GR.getLanguage = () => language;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setLanguage(language));
  } else {
    setLanguage(language);
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-language]');
    if (button) setLanguage(button.dataset.language);
  });
  // Lo que la página agrega después (tarjetas, carrito, ventanas) se traduce al vuelo, pero solo en inglés:
  // en español el código ya escribe en español. Se traduce solo lo que cambió, no el bloque entero que lo contiene
  // (recorrer 600 tarjetas por cada cambio bloqueaba la página de Productos varios segundos).
  const languageObserver = new MutationObserver((mutations) => {
    if (language !== 'en') return;
    const elements = new Set();
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) translateTextNode(node);
          else if (node.nodeType === Node.ELEMENT_NODE) elements.add(node);
        });
      } else if (mutation.type === 'characterData') {
        translateTextNode(mutation.target);
      } else if (mutation.type === 'attributes') {
        translateAttribute(mutation.target, mutation.attributeName);
      }
    });
    // Si un elemento está dentro de otro que también se agregó, basta con el de afuera.
    elements.forEach((element) => {
      for (let parent = element.parentNode; parent; parent = parent.parentNode) {
        if (elements.has(parent)) return;
      }
      applyLanguage(element);
    });
  });
  languageObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true,
    attributeFilter: ['aria-label', 'alt', 'placeholder', 'title'],
  });
  const isHtmlPage = () => /\/paginas_html\//i.test(location.pathname);
  GR.appPath = (path) => `${isHtmlPage() ? '../' : ''}${path}`;
  GR.pagePath = (page) => `${isHtmlPage() ? '' : 'paginas_html/'}${page}`;
  // Buscadores: dirección oficial de una página que cambia según la URL (producto, categoría).
  // path es la ruta en grinsersac.com, por ejemplo '/paginas_html/producto?id=abc'.
  GR.setPageMeta = ({ path, description } = {}) => {
    const set = (selector, create, value) => {
      let tag = document.head.querySelector(selector);
      if (!tag) { tag = create(); document.head.appendChild(tag); }
      tag.setAttribute(tag.tagName === 'LINK' ? 'href' : 'content', value);
    };
    if (path) {
      const url = `https://grinsersac.com${path}`;
      set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), url);
      set('meta[property="og:url"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:url'); return m; }, url);
    }
    if (description) {
      const text = String(description).replace(/\s+/g, ' ').trim().slice(0, 160);
      set('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), text);
      set('meta[property="og:description"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:description'); return m; }, text);
    }
  };
  // ── Imágenes en WebP ─────────────────────────────────────────────────────
  // Las imágenes de img/ están en WebP (npm run imagenes). Las rutas antiguas .png/.jpg que sigan
  // guardadas en Google Sheets se cambian a .webp al mostrarlas.
  // Las imágenes de otras webs (enlaces pegados en el panel) se piden a través de Cloudflare, que las
  // entrega en WebP y del tamaño justo. Requiere activar «Transformations» en Cloudflare (Images →
  // Transformations → grinsersac.com, permitiendo cualquier origen); mientras esté en false se usan tal cual.
  GR.IMAGE_CDN = false;
  const IMAGE_CDN_HOSTS = ['grinsersac.com', 'www.grinsersac.com'];
  const KEEP_FORMAT = /(^|\/)(favicon\.png|og-grinser\.jpg)$/i;
  const useImageCdn = () => GR.IMAGE_CDN && IMAGE_CDN_HOSTS.includes(location.hostname);
  const cdnImage = (url, width) => `/cdn-cgi/image/format=webp,fit=scale-down,width=${width},quality=80/${url}`;
  GR.assetPath = (path, { width = 1200 } = {}) => {
    let source = String(path || '').trim();
    if (/^https?:\/\/drive\.google\.com\//i.test(source)) {
      const fileId = source.match(/[?&]id=([^&#]+)/i)?.[1] || source.match(/\/file\/d\/([^/?#]+)/i)?.[1];
      if (fileId) source = `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w1200`;
    }
    if (/^https?:\/\//i.test(source)) {
      const sameSite = source.startsWith(`${location.origin}/`);
      return !sameSite && useImageCdn() && !/\.svg(\?|#|$)/i.test(source) ? cdnImage(source, width) : source;
    }
    if (/^(?:[a-z][a-z\d+.-]*:|#)/i.test(source)) return source;
    if (/^\/?img\/.+\.(png|jpe?g)$/i.test(source) && !KEEP_FORMAT.test(source)) source = source.replace(/\.(png|jpe?g)$/i, '.webp');
    return (source.startsWith('/') || !isHtmlPage()) ? source : `../${source}`;
  };
  // Si Cloudflare no puede convertir una imagen externa, se muestra la original.
  document.addEventListener('error', (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const original = img.getAttribute('src')?.match(/^\/cdn-cgi\/image\/[^/]+\/(https?:\/\/.+)$/)?.[1];
    if (original) img.src = original;
  }, true);

  GR.read = (k, d) => {
    try { const v = JSON.parse(localStorage.getItem(PREFIX + k)); return v ?? d; } catch { return d; }
  };
  GR.write = (k, v) => {
    try { if (v == null) localStorage.removeItem(PREFIX + k); else localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch {}
  };
  GR.uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  GR.money = (n) => 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  GR.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PRODUCT_BRAND_LOGOS = {
    ricoh: 'img/marcas/ricoh.webp',
    'konica minolta': 'img/marcas/konica-minolta.webp',
    canon: 'img/marcas/canon.webp',
    kyocera: 'img/marcas/kyocera.webp',
    hp: 'img/marcas/hp.webp',
    'hewlett packard': 'img/marcas/hp.webp',
  };
  GR.productArtwork = (product, source, options = {}) => {
    const brand = String(product && product.marca || '').trim();
    const brandKey = brand.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const productNameKey = String(product && product.nombre || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const inferredBrandKey = !brand
      ? Object.keys(PRODUCT_BRAND_LOGOS).find((name) => ` ${productNameKey} `.includes(` ${name} `)) || ''
      : '';
    const logoKey = brandKey || inferredBrandKey;
    const brandLogo = PRODUCT_BRAND_LOGOS[logoKey] ||
      Object.entries(PRODUCT_BRAND_LOGOS).find(([name]) => logoKey.startsWith(`${name} `))?.[1] || '';
    const alt = GR.esc(options.alt || '');
    const loading = options.loading === 'eager' ? 'eager' : 'lazy';
    const zoom = options.zoom ? ` data-zoom tabindex="0" role="button" aria-label="Ampliar imagen de ${GR.esc(product && product.nombre)}"` : '';
    const image = source
      ? `<img class="product-artwork-image" src="${GR.esc(GR.assetPath(source))}" alt="${alt}" loading="${loading}"${zoom}>`
      : `<span class="product-artwork-placeholder">${options.placeholder || ''}</span>`;
    const brandMark = brandLogo
      ? `<img class="product-artwork-brand-logo" src="${GR.esc(GR.assetPath(brandLogo))}" alt="" loading="lazy">`
      : brand ? `<span class="product-artwork-brand">${GR.esc(brand)}</span>` : '';
    return `
      <span class="product-artwork">
        ${image}
        <span class="product-artwork-signature" aria-hidden="true">
          ${brandMark}
          <img class="product-artwork-logo" src="${GR.esc(GR.assetPath('img/logo-grinser1-producto.webp'))}" alt="" loading="lazy">
        </span>
      </span>`;
  };

  // ── Catálogo ───────────────────────────────────────────────────────────
  const DEFAULT_CATEGORIAS = window.GRINSER_CATEGORIAS || [
    { id: 'fotocopiadoras', nombre: 'Fotocopiadoras', icon: 'copier' },
    { id: 'toner', nombre: 'Tóner y recargas', icon: 'drop' },
    { id: 'repuestos', nombre: 'Repuestos', icon: 'wrench' },
    { id: 'plotter', nombre: 'Plotter', icon: 'printer' },
    { id: 'papeleria', nombre: 'Papel y accesorios', icon: 'file' },
  ];
  const storedCategories = GR.read('categorias', null);
  GR.CATEGORIAS = Array.isArray(storedCategories) ? storedCategories : DEFAULT_CATEGORIAS;
  GR.saveCategories = (categories) => GR.write('categorias', categories);
  const EVENT_DEFINITIONS = [
    { id: 'navidad', name: 'Navidad', schedule: 'Del 1 al 25 de diciembre', icon: '🎄', dates: Array.from({ length: 25 }, (_, index) => [12, index + 1]), description: 'Gorro navideño en el logo, guirnalda de luces y copos de nieve en la tienda.' },
    { id: 'ano_nuevo', name: 'Año Nuevo', schedule: '31 de diciembre y 1 de enero', icon: '🎆', dates: [[12, 31], [1, 1]], description: 'Cielo nocturno con fuegos artificiales dorados y el saludo «FELIZ AÑO NUEVO» con el año en la tienda.' },
    { id: 'fiestas_patrias', name: 'Fiestas Patrias', schedule: '28 y 29 de julio', icon: '🇵🇪', dates: [[7, 28], [7, 29]], description: 'Escarapela en el logo y telón rojiblanco con parejas de danzas peruanas.' },
  ];
  const DEFAULT_EVENTS = EVENT_DEFINITIONS.map(({ id }) => ({ id, enabled: true }));
  const DEFAULT_EVENT_MODE = 'automatic';
  const DEFAULT_MANUAL_EVENT = 'navidad';
  const eventUpdateHandlers = new Set();
  function notifyEventUpdates() {
    eventUpdateHandlers.forEach((handler) => {
      try {
        handler();
      } catch (error) {
        GR.toast(`No se pudo actualizar el evento de temporada: ${error.message}`, 'error');
      }
    });
  }
  GR.subscribeEventUpdates = (handler) => {
    eventUpdateHandlers.add(handler);
    return () => eventUpdateHandlers.delete(handler);
  };
  GR.EVENT_DEFINITIONS = EVENT_DEFINITIONS;
  GR.EVENTS = DEFAULT_EVENTS.map((event) => ({ ...event }));
  GR.EVENT_MODE = DEFAULT_EVENT_MODE;
  GR.MANUAL_EVENT_ID = DEFAULT_MANUAL_EVENT;
  GR.getActiveEvent = (date = new Date()) => {
    if (GR.EVENT_MODE === 'manual') {
      return EVENT_DEFINITIONS.find((event) =>
        event.id === GR.MANUAL_EVENT_ID && GR.EVENTS.some((setting) => setting.id === event.id && setting.enabled),
      ) || null;
    }
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Lima',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);
    const month = Number(parts.find((part) => part.type === 'month').value);
    const day = Number(parts.find((part) => part.type === 'day').value);
    return EVENT_DEFINITIONS.find((event) =>
      GR.EVENTS.some((setting) => setting.id === event.id && setting.enabled) &&
      event.dates.some(([eventMonth, eventDay]) => eventMonth === month && eventDay === day),
    ) || null;
  };
  const sheetsUrl = String(window.GRINSER_SHEETS_URL || '').trim();
  let sheetProducts = null;
  GR.sheetsConfigured = Boolean(sheetsUrl);
  GR.sheetsConnected = false;
  GR.sheetError = null;
  GR.dataReady = Promise.resolve(false);

  function normalizeEvents(events) {
    if (events == null) events = GR.EVENTS;
    if (!Array.isArray(events)) throw new Error('Google Sheets devolvió una configuración de eventos inválida.');
    const settings = new Map();
    events.forEach((event) => {
      if (!event || typeof event.id !== 'string' ||
          !EVENT_DEFINITIONS.some((definition) => definition.id === event.id) ||
          typeof event.enabled !== 'boolean' || settings.has(event.id)) {
        throw new Error('Google Sheets devolvió una configuración de eventos inválida.');
      }
      settings.set(event.id, event.enabled);
    });
    return EVENT_DEFINITIONS.map(({ id }) => ({
      id,
      enabled: settings.has(id) ? settings.get(id) : true,
    }));
  }

  function normalizeEventMode(mode) {
    if (mode == null) return GR.EVENT_MODE || DEFAULT_EVENT_MODE;
    if (mode !== 'automatic' && mode !== 'manual') {
      throw new Error('Google Sheets devolvió un modo de evento inválido.');
    }
    return mode;
  }

  function normalizeManualEventId(id) {
    if (id == null) id = GR.MANUAL_EVENT_ID || DEFAULT_MANUAL_EVENT;
    if (typeof id !== 'string' || !EVENT_DEFINITIONS.some((event) => event.id === id)) {
      throw new Error('Google Sheets devolvió un evento manual inválido.');
    }
    return id;
  }

  // ── Ficha del producto: fotos adicionales y especificaciones ─────────────
  // En Sheets se guardan como JSON; un producto sin estos datos devuelve listas vacías.
  const toList = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string' || !value.trim()) return [];
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  };
  // Precios especiales por rol: número mayor que 0 o null (sin precio especial).
  const ROLE_PRICE_FIELDS = ['precio_tecnico', 'precio_distribuidor'];
  const toRolePrice = (value) => {
    if (value === '' || value == null) return null;
    const price = Number(value);
    return Number.isFinite(price) && price > 0 ? Math.round(price * 100) / 100 : null;
  };
  GR.toRolePrice = toRolePrice;
  // Técnicos y distribuidores comparten precio: el panel lo maneja como un solo dato y al guardar
  // escribe el mismo valor en las dos columnas de la hoja.
  GR.precioEspecial = (product) => toRolePrice(product.precio_tecnico) ?? toRolePrice(product.precio_distribuidor);
  GR.camposPrecioEspecial = (value) => Object.fromEntries(ROLE_PRICE_FIELDS.map((field) => [field, value]));
  GR.imagesOf = (product) => toList(product && product.imagenes)
    .map((url) => String(url || '').trim()).filter(Boolean).slice(0, 8);
  GR.specsOf = (product) => toList(product && product.especificaciones)
    .map((spec) => ({
      grupo: String(spec && spec.grupo || '').trim(),
      nombre: String(spec && spec.nombre || '').trim().replace(/\s*:+\s*$/, ''),
      valor: String(spec && spec.valor || '').trim(),
    }))
    // «Monocromática» y «Blanco y negro» son lo mismo: la tienda y el panel usan un solo nombre.
    .map((spec) => (/^tipo de copiadora$/i.test(spec.nombre) && /^monocrom[aá]tic[ao]$/i.test(spec.valor)
      ? { ...spec, valor: 'Blanco y negro' } : spec))
    .filter((spec) => spec.nombre && spec.valor).slice(0, 40);

  /** Descripción del producto; si el catálogo no la tiene, se arma con su categoría, marca y especificaciones. */
  GR.descripcionDe = (product) => {
    const own = String(product.descripcion || '').trim();
    if (own) return own;
    const specs = GR.specsOf(product);
    const type = specs.find((spec) => /^tipo de producto$/i.test(spec.nombre));
    const machine = { fotocopiadoras: 'Fotocopiadora', plotter: 'Plotter' }[product.categoria];
    const supply = type?.valor || { toner: 'Tóner', repuestos: 'Repuesto' }[product.categoria];
    const brand = product.marca || '';
    const intro = machine ? `${machine} ${brand}`
      : supply ? `${supply}${brand ? ` para equipos ${brand}` : ''}`
        : `${GR.cat(product.categoria).nombre} ${brand}`;
    const details = specs.filter((spec) => spec !== type && !/^marca$/i.test(spec.nombre)).slice(0, 5)
      .map((spec) => `${spec.nombre}: ${spec.valor}.`);
    return [`${product.nombre}.`, `${intro.trim()}.`, ...details].join(' ');
  };

  // ── Promoción: 4 colores de tóner para copiadora a color = S/ 15 de descuento por juego ──
  // Vale para recargas y para cartuchos (cada tipo arma su propio juego: no se mezclan).
  // Debe coincidir con tonerKitDiscount_ de google-apps-script/Code.gs (el servidor cobra con esa regla).
  GR.TONER_KIT = {
    descuento: 15,
    colores: ['negro', 'cian', 'magenta', 'amarillo'],
    tipos: { recarga: 'recargas de tóner', cartucho: 'cartuchos de tóner' },
  };
  const plain = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const TONER_COLOR_WORDS = [
    ['negro', /\b(negro|black|bk)\b/], ['cian', /\b(cian|cyan)\b/],
    ['magenta', /\bmagenta\b/], ['amarillo', /\b(amarillo|yellow)\b/],
  ];
  /** Tóner que entra en la promo: { tipo: 'recarga' | 'cartucho', color } o null.
   *  Debe ser de la categoría tóner, para copiadora a color y de uno de los 4 colores. */
  GR.tonerPromo = (product) => {
    if (!product || product.categoria !== 'toner') return null;
    const specs = GR.specsOf(product);
    const spec = (name) => (specs.find((s) => plain(s.nombre) === name) || {}).valor || '';
    if (!/^(a )?color$/.test(plain(spec('tipo de copiadora')))) return null;
    const source = plain(spec('color') || product.nombre);
    const hit = TONER_COLOR_WORDS.find(([, re]) => re.test(source));
    if (!hit) return null;
    const tipo = /recarga/.test(plain(`${product.nombre} ${spec('tipo de producto')}`)) ? 'recarga' : 'cartucho';
    return { tipo, color: hit[0] };
  };
  /** Juegos completos de 4 colores por tipo (recarga / cartucho), el descuento y los colores que faltan. */
  GR.tonerKit = (items) => {
    const grupos = Object.keys(GR.TONER_KIT.tipos).map((tipo) => {
      const count = Object.fromEntries(GR.TONER_KIT.colores.map((c) => [c, 0]));
      items.forEach((item) => { const p = GR.tonerPromo(item); if (p && p.tipo === tipo) count[p.color] += item.cantidad; });
      const kits = Math.min(...Object.values(count));
      return {
        tipo, kits,
        any: Object.values(count).some((n) => n > 0),
        faltan: GR.TONER_KIT.colores.filter((c) => count[c] <= kits),
      };
    });
    const kits = grupos.reduce((sum, g) => sum + g.kits, 0);
    return { grupos, kits, any: grupos.some((g) => g.any), descuento: kits * GR.TONER_KIT.descuento };
  };

  function normalizeCatalog(payload) {
    if (!payload || payload.ok === false || !Array.isArray(payload.products) || !Array.isArray(payload.categories)) {
      throw new Error('Google Sheets devolvió un catálogo con formato inválido.');
    }
    const categories = payload.categories.filter((category) => category && category.id && category.nombre)
      .map((category) => ({ id: String(category.id), nombre: String(category.nombre), icon: String(category.icon || 'box') }));
    const products = payload.products.filter((product) => product && product.id && product.nombre && product.categoria)
      .map((product) => ({
        ...product,
        id: String(product.id),
        nombre: String(product.nombre),
        categoria: String(product.categoria),
        marca: String(product.marca || ''),
        precio: Number(product.precio) || 0,
        precio_oferta: product.precio_oferta == null || product.precio_oferta === '' ? null : Number(product.precio_oferta),
        stock: Number(product.stock) || 0,
        descripcion: String(product.descripcion || ''),
        imagen: String(product.imagen || ''),
        activo: product.activo === true || String(product.activo).toLowerCase() === 'true',
        sku: String(product.sku || ''),
        imagenes: GR.imagesOf(product),
        especificaciones: GR.specsOf(product),
        garantia: String(product.garantia || ''),
      }))
      .map((product) => {
        // Los precios por rol solo llegan si la sesión es de técnico, distribuidor o administrador.
        ROLE_PRICE_FIELDS.forEach((field) => {
          if (field in product) product[field] = toRolePrice(product[field]);
        });
        return product;
      });
    if (!categories.length) throw new Error('Google Sheets no contiene categorías válidas.');
    return {
      categories,
      products,
      events: normalizeEvents(payload.events),
      eventMode: normalizeEventMode(payload.eventMode),
      manualEventId: normalizeManualEventId(payload.manualEventId),
    };
  }

  function catalogSignature(catalog, includeCatalog = true, includeEvents = true) {
    const signature = [];
    if (includeCatalog) signature.push(
      catalog.categories.map((category) => [category.id, category.nombre, category.icon]),
      catalog.products.map((product) => [
        product.id, product.nombre, product.categoria, product.marca, product.precio,
        product.precio_oferta, product.stock, product.descripcion, product.imagen, product.activo,
        product.sku || '', GR.imagesOf(product), GR.specsOf(product), product.garantia || '',
        product.precio_tecnico ?? null, product.precio_distribuidor ?? null,
      ]),
    );
    if (includeEvents) signature.push(
      catalog.events.map((event) => [event.id, event.enabled]),
      catalog.eventMode,
      catalog.manualEventId,
    );
    return JSON.stringify(signature);
  }

  function applyCatalogSnapshot(payload) {
    const catalog = normalizeCatalog(payload);
    // Rol con el que Sheets entregó el catálogo (solo en respuestas de doGet, no en copias de otras pestañas).
    if (payload && 'sessionRole' in payload) {
      GR.catalogPriceRole = String(payload.sessionRole || '');
      if (payload.sessionRole || payload.sessionExpired) {
        window.dispatchEvent(new CustomEvent('gr:catalog-session', {
          detail: { role: GR.catalogPriceRole, expired: Boolean(payload.sessionExpired) },
        }));
      }
    }
    const previousEventConfig = JSON.stringify([GR.EVENTS, GR.EVENT_MODE, GR.MANUAL_EVENT_ID]);
    const previous = sheetProducts ? catalogSignature({
      categories: GR.CATEGORIAS,
      products: sheetProducts,
      events: GR.EVENTS,
      eventMode: GR.EVENT_MODE,
      manualEventId: GR.MANUAL_EVENT_ID,
    }) : null;
    GR.CATEGORIAS = catalog.categories;
    sheetProducts = catalog.products;
    GR.EVENTS = catalog.events;
    GR.EVENT_MODE = catalog.eventMode;
    GR.MANUAL_EVENT_ID = catalog.manualEventId;
    GR.sheetsConnected = true;
    GR.sheetError = null;
    if (previousEventConfig !== JSON.stringify([GR.EVENTS, GR.EVENT_MODE, GR.MANUAL_EVENT_ID])) {
      notifyEventUpdates();
    }
    return previous !== catalogSignature(catalog);
  }

  function fetchSheetCatalog() {
    return new Promise((resolve, reject) => {
      const callbackName = `__grinserSheets_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const script = document.createElement('script');
      const timeout = window.setTimeout(() => finish(new Error('Se agotó el tiempo de espera al cargar Google Sheets.')), 12000);
      const cleanup = () => {
        window.clearTimeout(timeout);
        delete window[callbackName];
        script.remove();
      };
      const finish = (error, payload) => {
        cleanup();
        if (error) return reject(error);
        try {
          const changed = applyCatalogSnapshot(payload);
          saveCatalogCache(payload, token);
          resolve(changed);
        } catch (validationError) { reject(validationError); }
      };
      window[callbackName] = (payload) => finish(null, payload);
      script.onerror = () => finish(new Error('No se pudo conectar con Google Sheets.'));
      const separator = sheetsUrl.includes('?') ? '&' : '?';
      const token = GR.sessionToken();
      script.src = `${sheetsUrl}${separator}action=catalog&callback=${callbackName}`
        + (token ? `&session=${encodeURIComponent(token)}` : '');
      document.head.appendChild(script);
    });
  }

  // Token de la sesión guardada (se lee del almacenamiento porque auth.js carga después de este archivo).
  GR.sessionToken = () => {
    const id = GR.read('sesion', null);
    const users = GR.read('usuarios', []);
    const user = id && Array.isArray(users) ? users.find((item) => item && item.id === id && item.activo) : null;
    return user && /^[a-f0-9]{64}$/i.test(String(user.sessionToken || '')) ? user.sessionToken : '';
  };

  // ── Copia del catálogo en el navegador ──────────────────────────────────
  // Google Apps Script tarda unos segundos en responder. Se guarda la última respuesta y, en la
  // siguiente visita, se muestra al instante mientras se pide la versión actual por detrás.
  // La copia va ligada a la sesión: los precios de técnico o distribuidor no se muestran a otra cuenta.
  const CATALOG_CACHE_KEY = 'catalogoCache';
  function saveCatalogCache(payload, token) {
    const { sessionRole, sessionExpired, callback, ...data } = payload || {};
    GR.write(CATALOG_CACHE_KEY, { token: token || '', savedAt: Date.now(), data });
  }
  function loadCatalogCache() {
    const cache = GR.read(CATALOG_CACHE_KEY, null);
    if (!cache || !cache.data || cache.token !== GR.sessionToken()) return;
    try {
      const catalog = normalizeCatalog(cache.data);
      GR.CATEGORIAS = catalog.categories;
      sheetProducts = catalog.products;
      GR.EVENTS = catalog.events;
      GR.EVENT_MODE = catalog.eventMode;
      GR.MANUAL_EVENT_ID = catalog.manualEventId;
      // GR.sheetsConnected sigue en false: el panel de administración solo edita con datos recién leídos.
    } catch {
      GR.write(CATALOG_CACHE_KEY, null);
    }
  }

  if (sheetsUrl) {
    loadCatalogCache();
    GR.dataReady = fetchSheetCatalog().catch((error) => {
      GR.sheetError = error;
      return false;
    });
  }
  GR.refreshCatalog = () => sheetsUrl ? fetchSheetCatalog() : Promise.resolve(false);
  GR.applyCatalogSnapshot = applyCatalogSnapshot;

  const catalogChannel = sheetsUrl && 'BroadcastChannel' in window
    ? new BroadcastChannel('grinser-catalog')
    : null;
  // Al iniciar o cerrar sesión cambian los precios visibles: se vuelve a pedir el catálogo con el nuevo token.
  const localCatalogHandlers = new Set();
  window.addEventListener('gr:session', () => {
    if (!sheetsUrl) {
      localCatalogHandlers.forEach((handler) => handler());
      return;
    }
    fetchSheetCatalog()
      .then((changed) => { if (changed) localCatalogHandlers.forEach((handler) => handler()); })
      .catch(() => {});
  });

  GR.subscribeCatalogUpdates = (handler) => {
    localCatalogHandlers.add(handler);
    if (!catalogChannel) return () => localCatalogHandlers.delete(handler);
    const listener = (event) => {
      if (!event.data || event.data.type !== 'catalog-updated') return;
      try {
        if (applyCatalogSnapshot(event.data.catalog)) handler();
      } catch (error) {
        GR.toast(`No se pudo aplicar la actualización del catálogo: ${error.message}`, 'error');
      }
    };
    catalogChannel.addEventListener('message', listener);
    return () => {
      localCatalogHandlers.delete(handler);
      catalogChannel.removeEventListener('message', listener);
    };
  };
  GR.publishCatalogUpdate = (catalog) => {
    if (catalogChannel) catalogChannel.postMessage({ type: 'catalog-updated', catalog });
  };

  function postToSheets(fields, expectedCatalog, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      if (!sheetsUrl) return reject(new Error('Falta configurar la URL de Google Sheets.'));
      const expectedState = expectedCatalog ? normalizeCatalog(expectedCatalog) : null;
      const expectedSignature = expectedState
        ? catalogSignature(expectedState, fields.action !== 'save-events', fields.action !== 'save-catalog')
        : null;
      const bytes = new Uint8Array(16);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
      else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
      const nonce = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
      const frame = document.createElement('iframe');
      const form = document.createElement('form');
      const frameName = `grinser-sheets-${nonce}`;
      frame.name = frameName;
      frame.title = 'Sincronización con Google Sheets';
      frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-10px;bottom:0;border:0;opacity:0';
      form.method = 'post';
      form.action = sheetsUrl;
      form.target = frameName;
      form.acceptCharset = 'UTF-8';
      const addField = (name, value) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.appendChild(input);
      };
      addField('nonce', nonce);
      // El Apps Script solo responde a este origen (nunca a «*»).
      addField('origin', location.origin);
      // Las acciones del panel exigen, además de la clave, la sesión del administrador.
      if (fields.adminKey != null && fields.adminSession == null) addField('adminSession', GR.sessionToken());
      Object.entries(fields).forEach(([name, value]) => addField(name, String(value ?? '')));
      let settled = false;
      let verificationTimer = null;
      let timeoutTimer = null;
      let lastVerificationError = null;
      const finish = (error, result) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutTimer);
        window.clearTimeout(verificationTimer);
        window.removeEventListener('message', onMessage);
        form.remove();
        frame.remove();
        if (error) reject(error);
        else resolve(result);
      };
      const verifyCatalog = async () => {
        if (settled || !expectedSignature) return;
        try {
          await fetchSheetCatalog();
          if (settled) return;
          if (catalogSignature({
            categories: GR.CATEGORIAS,
            products: sheetProducts,
            events: GR.EVENTS,
            eventMode: GR.EVENT_MODE,
            manualEventId: GR.MANUAL_EVENT_ID,
          }, fields.action !== 'save-events', fields.action !== 'save-catalog') === expectedSignature) {
            finish(null, { ok: true, message: 'Catálogo verificado en Google Sheets.' });
            return;
          }
        } catch (error) {
          if (settled) return;
          lastVerificationError = error;
        }
        verificationTimer = window.setTimeout(verifyCatalog, 1500);
      };
      const onMessage = (event) => {
        const result = event.data;
        let source = event.source;
        let fromResponseFrame = false;
        for (let depth = 0; source && depth < 8; depth += 1) {
          if (source === frame.contentWindow) {
            fromResponseFrame = true;
            break;
          }
          source = source.parent;
        }
        if (!fromResponseFrame || !result || result.source !== 'grinser-sheets' || result.nonce !== nonce) return;
        if (!result.ok) return finish(new Error(result.message || 'No se pudo guardar en Google Sheets.'));
        finish(null, result);
      };
      timeoutTimer = window.setTimeout(() => {
        if (expectedSignature) {
          const message = lastVerificationError
            ? `No se pudo verificar el catálogo en Google Sheets: ${lastVerificationError.message}`
            : 'Google Sheets no reflejó el catálogo guardado. Verifica la conexión y vuelve a intentarlo.';
          finish(new Error(message));
        }
        else finish(new Error(fields.action === 'culqi-charge'
          ? 'No recibimos la confirmación del pago. Antes de volver a intentar, escríbenos por WhatsApp para verificar si se realizó el cobro.'
          : fields.action === 'emitir-comprobante'
            ? 'No se recibió respuesta. Antes de volver a emitir, actualiza el historial para revisar si el comprobante ya se generó.'
          : 'No se recibió confirmación de Google Sheets. Inténtalo nuevamente.'));
      }, timeoutMs);
      window.addEventListener('message', onMessage);
      document.body.append(frame, form);
      form.submit();
      if (expectedSignature) verificationTimer = window.setTimeout(verifyCatalog, 1500);
    });
  }

  /**
   * Cobra con Culqi desde Apps Script (la llave secreta solo vive allí).
   * Devuelve { pedido, cargo, total, metodo, items } si el banco aprobó el pago.
   */
  GR.chargeWithCulqi = async ({ token = '', culqiOrder = '', pedidoId = '', email, total, pedido }) => {
    const result = await postToSheets({
      action: 'culqi-charge', token, culqiOrder, pedidoId, email, total: Number(total).toFixed(2), pedido: JSON.stringify(pedido),
      sessionToken: GR.sessionToken(),
    }, null, 45000);
    return result.data || {};
  };

  /** Crea la orden de Culqi en Apps Script (sin orden, el checkout de Culqi solo muestra tarjeta). */
  GR.createCulqiOrder = async ({ email, total, pedido }) => {
    const result = await postToSheets({
      action: 'culqi-order', email, total: Number(total).toFixed(2), pedido: JSON.stringify(pedido),
      sessionToken: GR.sessionToken(),
    }, null, 30000);
    return result.data || {};
  };

  /** Libro de Reclamaciones: «envio» identifica el formulario para no duplicar la hoja si se reintenta. */
  GR.registrarReclamo = (reclamo, envio, website = '') => postToSheets({
    action: 'registrar-reclamo', reclamo: JSON.stringify(reclamo), envio, website,
  }, null, 45000);

  /** Solicitud para ser técnico o distribuidor (google-apps-script/SolicitudesRol.gs). */
  GR.solicitarRol = (solicitud, envio, website = '') => postToSheets({
    action: 'solicitar-rol', solicitud: JSON.stringify(solicitud), envio, website,
  }, null, 45000);
  GR.listarSolicitudesRol = (adminKey) => postToSheets({ action: 'listar-solicitudes-rol', adminKey }, null, 30000);
  // Foros y tutoriales (google-apps-script/ForosGrinser.gs): la lista es pública; guardar y borrar piden la clave de administración.
  GR.listarForos = () => postToSheets({ action: 'listar-foros' }, null, 20000);
  GR.guardarTemaForo = (adminKey, tema) => postToSheets({ action: 'guardar-tema-foro', adminKey, tema: JSON.stringify(tema) }, null, 30000);
  GR.borrarTemaForo = (adminKey, id) => postToSheets({ action: 'borrar-tema-foro', adminKey, id }, null, 30000);
  GR.listarPreguntasForo = () => postToSheets({ action: 'listar-preguntas-foro' }, null, 20000);
  GR.preguntarForo = (datos, envio, website = '') => postToSheets({ action: 'preguntar-foro', ...datos, envio, website }, null, 30000);
  GR.votarGuiaForo = (tema, voto) => postToSheets({ action: 'votar-guia-foro', tema, voto }, null, 20000);
  GR.adminPreguntasForo = (adminKey) => postToSheets({ action: 'admin-preguntas-foro', adminKey }, null, 30000);
  GR.responderPreguntaForo = (adminKey, id, respuesta, publicada, avisar) => postToSheets({ action: 'responder-pregunta-foro', adminKey, id, respuesta, publicada: publicada ? 'si' : 'no', avisar: avisar ? 'si' : 'no' }, null, 30000);
  GR.borrarPreguntaForo = (adminKey, id) => postToSheets({ action: 'borrar-pregunta-foro', adminKey, id }, null, 30000);
  GR.resolverSolicitudRol = (adminKey, id, estado, nota = '') => postToSheets({
    action: 'resolver-solicitud-rol', adminKey, id, estado, nota,
  }, null, 30000);

  GR.saveClientToSheets = ({ nombre, email, telefono = '' }) => postToSheets({
    action: 'register-client', nombre, email, telefono, website: '',
  });

  GR.getUserSaltFromSheets = (email) => postToSheets({
    action: 'user-auth-challenge', email,
  });

  GR.registerUserToSheets = ({ nombre, email, telefono = '', passwordSalt, passwordHash }) => postToSheets({
    action: 'register-user', nombre, email, telefono, passwordSalt, passwordHash,
  });

  GR.loginUserFromSheets = ({ email, passwordSalt, passwordHash }) => postToSheets({
    action: 'login-user', email, passwordSalt, passwordHash,
  });

  GR.requestPasswordResetFromSheets = (email) => postToSheets({
    action: 'password-reset-request', email,
  }, null, 30000);

  GR.confirmPasswordResetInSheets = ({ email, code, passwordSalt, passwordHash }) => postToSheets({
    action: 'password-reset-confirm', email, code, passwordSalt, passwordHash,
  });

  GR.revokeSessionInSheets = (sessionToken) => postToSheets({ action: 'logout', sessionToken });

  GR.getAddressesFromSheets = (sessionToken) => postToSheets({ action: 'get-addresses', sessionToken });
  GR.saveAddressesToSheets = (sessionToken, direcciones) => postToSheets({
    action: 'save-addresses', sessionToken, direcciones: JSON.stringify(direcciones),
  });

  GR.saveCheckoutProfileToSheets = (sessionToken, dni, telefono) => postToSheets({
    action: 'save-checkout-profile', sessionToken, dni, telefono,
  });

  GR.listUsersFromSheets = (adminKey) => postToSheets({ action: 'list-users', adminKey });

  GR.saveOrderToSheets = ({ pedido }) => postToSheets({
    action: 'save-order',
    email: pedido.email,
    pedido: JSON.stringify(pedido),
    // Total de productos que vio el comprador: el servidor lo compara con sus propios precios.
    total: (Array.isArray(pedido.items) ? pedido.items : [])
      .reduce((sum, item) => sum + Number(item.precio || 0) * Number(item.cantidad || 0), 0).toFixed(2),
    sessionToken: GR.sessionToken(),
  });

  GR.listOrdersFromSheets = (adminKey) => postToSheets({ action: 'list-orders', adminKey });

  GR.updateOrderStatusInSheets = (adminKey, orderId, status) => postToSheets({
    action: 'update-order-status', adminKey, orderId, status,
  });

  GR.createUserInSheets = (adminKey, user) => postToSheets({
    action: 'admin-create-user',
    adminKey,
    nombre: user.nombre,
    email: user.email,
    telefono: user.telefono || '',
    rol: user.rol,
    passwordSalt: user.passwordSalt,
    passwordHash: user.passwordHash,
  });

  GR.updateUserInSheets = (adminKey, id, change) => postToSheets({
    action: 'update-user', adminKey, id, change: JSON.stringify(change),
  });

  GR.saveCatalogToSheets = async (adminKey, catalog) => {
    await postToSheets({ action: 'save-catalog', adminKey, catalog: JSON.stringify(catalog) }, catalog);
    sheetProducts = catalog.products.map((product) => ({ ...product }));
    GR.CATEGORIAS = catalog.categories.map((category) => ({ ...category }));
    GR.publishCatalogUpdate({
      products: sheetProducts,
      categories: GR.CATEGORIAS,
      events: GR.EVENTS,
      eventMode: GR.EVENT_MODE,
      manualEventId: GR.MANUAL_EVENT_ID,
    });
  };

  // Facturación electrónica: el Apps Script habla con Nubefact (SUNAT) y con el servicio de consulta RUC/DNI.
  GR.consultarDocumento = (adminKey, numero) => postToSheets({
    action: 'consultar-documento', adminKey, numero,
  }, null, 30000);

  /** Tipo de cambio oficial (SUNAT): { compra, venta, fecha }. Lo usan el panel y el pago en dólares del checkout. */
  GR.consultarTipoCambio = () => postToSheets({ action: 'consultar-tipo-cambio', adminSession: GR.sessionToken() }, null, 30000);

  GR.emitirComprobante = (adminKey, comprobante) => postToSheets({
    action: 'emitir-comprobante', adminKey, comprobante: JSON.stringify(comprobante),
  }, null, 60000);

  GR.listarComprobantes = (adminKey) => postToSheets({ action: 'listar-comprobantes', adminKey }, null, 30000);

  GR.emitirBoletaSimple = (adminKey, boleta) => postToSheets({
    action: 'emitir-boleta-simple', adminKey, boleta: JSON.stringify(boleta),
  }, null, 45000);

  GR.listarBoletasSimples = (adminKey) => postToSheets({ action: 'listar-boletas-simples', adminKey }, null, 30000);

  GR.anularBoletaSimple = (adminKey, id) => postToSheets({ action: 'anular-boleta-simple', adminKey, id }, null, 30000);

  /** Cotizaciones: «envio» identifica el formulario para no duplicarla si se reintenta. */
  GR.emitirCotizacion = (adminKey, cotizacion, envio) => postToSheets({
    action: 'emitir-cotizacion', adminKey, cotizacion: JSON.stringify(cotizacion), envio,
  }, null, 45000);

  GR.listarCotizaciones = (adminKey) => postToSheets({ action: 'listar-cotizaciones', adminKey }, null, 30000);

  GR.emitirNota = (adminKey, nota) => postToSheets({
    action: 'emitir-nota', adminKey, nota: JSON.stringify(nota),
  }, null, 60000);

  GR.emitirBaja = (adminKey, baja) => postToSheets({
    action: 'emitir-baja', adminKey, baja: JSON.stringify(baja),
  }, null, 60000);

  GR.enviarComprobante = (adminKey, id) => postToSheets({
    action: 'enviar-comprobante', adminKey, id,
  }, null, 60000);

  GR.consultarEstadoComprobante = (adminKey, id) => postToSheets({
    action: 'consultar-comprobante', adminKey, id,
  }, null, 45000);

  GR.uploadImageToSheets = (adminKey, { filename, mimeType, base64 }) => postToSheets({
    action: 'upload-image', adminKey, filename, mimeType, base64,
  }, null, 45000);

  GR.saveEventsToSheets = async (adminKey, configuration) => {
    const snapshot = normalizeCatalog({
      products: GR.getProducts(),
      categories: GR.CATEGORIAS,
      events: configuration.events,
      eventMode: configuration.mode,
      manualEventId: configuration.manualEventId,
    });
    await postToSheets({
      action: 'save-events',
      adminKey,
      events: JSON.stringify({
        events: snapshot.events,
        mode: snapshot.eventMode,
        manualEventId: snapshot.manualEventId,
      }),
    }, snapshot);
    GR.EVENTS = snapshot.events;
    GR.EVENT_MODE = snapshot.eventMode;
    GR.MANUAL_EVENT_ID = snapshot.manualEventId;
    GR.publishCatalogUpdate({
      products: GR.getProducts(),
      categories: GR.CATEGORIAS,
      events: GR.EVENTS,
      eventMode: GR.EVENT_MODE,
      manualEventId: GR.MANUAL_EVENT_ID,
    });
  };

  GR.cat = (id) => GR.CATEGORIAS.find((c) => c.id === id)
    || (id === 'impresoras' ? { id, nombre: 'Equipos de impresión', icon: 'printer' } : { id, nombre: id || 'Sin categoría', icon: 'box' });
  // Precio público (con oferta) y precio según el rol de la cuenta: técnicos y distribuidores pagan
  // su precio especial, salvo que la oferta pública sea menor. Debe coincidir con priceLines_ de Code.gs.
  GR.ROLE_PRICE_FIELD = { tecnico: 'precio_tecnico', distribuidor: 'precio_distribuidor' };
  GR.precioPublico = (p) => (p.precio_oferta && p.precio_oferta < p.precio ? p.precio_oferta : p.precio);
  const viewerRole = () => (typeof GR.currentUser === 'function' ? GR.currentUser()?.rol : '') || '';
  GR.precioRol = (p) => {
    const field = GR.ROLE_PRICE_FIELD[viewerRole()];
    const special = field ? toRolePrice(p[field]) : null;
    return special != null && special < GR.precioPublico(p) ? special : null;
  };
  GR.precioFinal = (p) => GR.precioRol(p) ?? GR.precioPublico(p);
  GR.enOferta = (p) => GR.precioPublico(p) < p.precio;
  /** Precio de lista para comparar: técnicos y distribuidores solo ven el precio que pagan, nunca el de cliente. */
  GR.precioLista = (p) => (GR.ROLE_PRICE_FIELD[viewerRole()] ? GR.precioFinal(p) : p.precio);
  /** ¿Se muestra el precio anterior tachado y el ahorro? */
  GR.muestraDescuento = (p) => GR.precioFinal(p) < GR.precioLista(p);

  // Con Sheets conectado el catálogo remoto prevalece; en modo local se usa el catálogo del navegador.
  /** true si aún se espera el catálogo de Google Sheets y no hay copia guardada (primera visita). */
  GR.catalogoPendiente = () => Boolean(sheetsUrl) && !sheetProducts;
  GR.getProducts = () => sheetProducts ? sheetProducts.map((p) => ({ ...p }))
    : GR.read('productos', null) || (window.GRINSER_PRODUCTOS || []).map((p) => ({ ...p }));
  GR.saveProducts = (list) => GR.write('productos', list);
  GR.resetProducts = () => GR.write('productos', null);

  // ── Íconos (trazos de 24×24) ────────────────────────────────────────────
  const P = {
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    printer: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
    copier: '<path d="M3 11h18v9H3z"/><path d="M6 11V7h9l3 4"/><path d="M7 15h5M16 15h1"/><path d="M8 7V4h6"/>',
    drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    store: '<path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M10 20v-5h4v5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-4M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bank: '<path d="M3 10h18L12 4z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    truck: '<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path d="M19 20a3 3 0 0 1-3 2h-3"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2l-3-3"/><path d="m3 11 5-5 4 2 3-1 6 5-2.5 2.5"/><path d="M3 11l2 2M8 6l-2 7 4 4"/>',
    route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H17a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8.5"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-left': '<path d="m15 6-6 6 6 6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  };
  GR.icon = (name, size = 20) =>
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || P.box}</svg>`;

  // Logo de WhatsApp (relleno).
  GR.waIcon = (size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.88 9.88 0 0 1 9.88 9.9c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.9 0-3.17-1.24-6.16-3.48-8.4Z"/></svg>`;

  // Datos de contacto de la empresa.
  GR.EMPRESA = {
    razonSocial: 'GRUPO INNOVA SERVICE S.A.C.',
    ruc: '20601873223',
    whatsapp: '51986385044',
    telefono: '(51) 986 385 044',
    correo: 'ventas@grinsersac.com',
    direccion: 'Jirón Lampa Nro. 960 Interior 105, Lima - Perú',
    mapa: 'https://maps.app.goo.gl/AG3BbGqJL12DUMWc9',
  };
  // Tiendas. Para agregar la foto de una tienda, súbela a img/ y escribe la ruta en «foto».
  GR.TIENDAS = [
    {
      nombre: 'Tienda Jr. Lampa',
      etiqueta: 'Tienda principal',
      direccion: 'Jr. Lampa 960, Interior 105',
      referencia: 'Cercado de Lima',
      foto: 'img/tienda-jr-lampa.webp',
      mapa: 'Jr. Lampa 960, Lima 15001',
      mapaPropio: 'jr-lampa', // dibujo en js/mapa-tienda.js
      telefono: '986 385 044',
    },
    {
      nombre: 'Tienda Av. Bolivia',
      direccion: 'Av. Bolivia 166',
      referencia: 'Cercado de Lima',
      foto: 'img/tienda-av-bolivia.webp',
      mapa: 'Av. Bolivia 166, Lima',
      mapaPropio: 'av-bolivia', // dibujo en js/mapa-tienda.js
      telefono: '986 385 044',
    },
  ];

  GR.waLink =(texto = 'Hola Grinser, quisiera información sobre sus productos.') => `https://wa.me/${GR.EMPRESA.whatsapp}?text=${encodeURIComponent(texto)}`;

  // Reemplaza <i data-icon="cart" data-size="18"></i> por el SVG.
  GR.paintIcons = (root = document) => {
    root.querySelectorAll('[data-icon]').forEach((el) => { el.outerHTML = GR.icon(el.dataset.icon, Number(el.dataset.size) || 20); });
  };

  // ── Avisos (toast) ─────────────────────────────────────────────────────
  let toastTimer;
  // Sonidos cortos generados en el navegador (sin archivos): 'ok' al terminar bien, 'error' si falta un dato o algo falla.
  let audioContext = null;
  GR.sound = (kind = 'ok') => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      audioContext = audioContext || new AudioCtx();
      if (audioContext.state === 'suspended') audioContext.resume();
      const notes = kind === 'error'
        ? [[392, 0, 0.14], [262, 0.15, 0.22]] // dos notas que bajan
        : [[784, 0, 0.12], [1047, 0.11, 0.12], [1319, 0.22, 0.2]]; // tres notas que suben
      const start = audioContext.currentTime + 0.01;
      notes.forEach(([frequency, offset, length]) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = kind === 'error' ? 'triangle' : 'sine';
        osc.frequency.value = frequency;
        const t = start + offset;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(kind === 'error' ? 0.22 : 0.16, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        osc.connect(gain).connect(audioContext.destination);
        osc.start(t);
        osc.stop(t + length + 0.02);
      });
    } catch (error) { /* sin audio: no pasa nada */ }
  };

  GR.toast = (message, type = 'ok') => {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.className = `toast show ${type === 'error' ? 'is-error' : ''}`;
    el.innerHTML = `${GR.icon(type === 'error' ? 'x' : 'check', 18)}<span>${GR.esc(message)}</span>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
  };

  document.addEventListener('DOMContentLoaded', () => GR.paintIcons());
})();
