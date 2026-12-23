# Grinser · Tienda (HTML, CSS y JavaScript)

Sitio estático de **Grinser SAC – Grupo Innova Service**. Tiene catálogo, carrito, inicio de sesión y roles (cliente y administrador). No usa servidor: funciona directo en GitHub Pages.

## Estructura

```
index.html        Página principal (se mantiene en la raíz para GitHub Pages)
paginas_html/     Páginas de empresa, servicio técnico, productos, carrito, checkout y administración
css/styles.css    Estilos
js/productos.js   Catálogo inicial (se usa si no hay Google Sheets)
js/categorias.js  Categorías iniciales (edítalo o reemplázalo con el que exporta el panel)
js/sheets-config.js URL pública de la aplicación web de Google Apps Script
google-apps-script/Code.gs  API de lectura del catálogo y registro de clientes
js/data.js        Utilidades, íconos y datos de contacto (WhatsApp, teléfono, correo, dirección)
js/auth.js        Cuentas, roles, ventana de login y la persona animada
js/store.js       Ofertas de inicio, carrito, sesión y WhatsApp
js/productos-page.js  Catálogo y filtros de la página Productos
js/site-shell.js  Cabecera y pie compartidos por Empresa, Servicio Técnico y Productos
js/whatsapp-widget.js  Botón flotante de WhatsApp compartido por todas las páginas
js/admin.js       Panel de empresa
img/              Logo (con fondo azul y versión transparente para el pie de página)
manifest.webmanifest, sw.js, offline.html, .well-known/  App instalable (PWA) y enlace con la app de Android
android/          App de Google Play (Trusted Web Activity); ver android/LEEME.md
```

Para cambiar el número de WhatsApp, el teléfono, el correo o la dirección, edita `GR.EMPRESA` en `js/data.js`.

## Conectar Google Sheets

El proyecto incluye un Apps Script en [`google-apps-script/Code.gs`](./google-apps-script/Code.gs) y las instrucciones de configuración en [`google-apps-script/README.md`](./google-apps-script/README.md). Después de desplegarlo, pega la URL `/exec` en `js/sheets-config.js` y publica el sitio. La hoja será la fuente de productos y categorías; el panel puede sincronizar cambios tras configurar la clave `GRINSER_ADMIN_KEY` en Apps Script. La tienda abierta en la misma sesión recibe cambios inmediatamente; otras pestañas consultan Sheets cada 15 segundos mientras están visibles. Los registros envían nombre, correo y teléfono opcional a una pestaña privada en segundo plano: si Sheets no confirma el envío, la cuenta local se crea igualmente, aparece un aviso y el perfil vuelve a intentar sincronizarse al iniciar sesión. Las contraseñas no se envían a Sheets y el inicio de sesión continúa siendo local a cada navegador.

## Pagos con Culqi

Culqi es el método «Tarjeta de débito o crédito» (va al final de la lista de métodos de pago) y lleva un **recargo del 5 %**: `recargo` en `js/culqi-config.js` (lo que se muestra) y `CARD_FEE_RATE` en `Code.gs` (lo que se cobra) deben coincidir. Yape dentro de Culqi está apagado (`paymentMethods.yape: false`); si lo activas, el Apps Script crea antes una **orden** en Culqi, porque sin orden Culqi solo muestra tarjeta. Culqi entrega un token y el Apps Script crea el cobro con la llave secreta: recalcula el total con los precios de la hoja, revisa el stock, cobra, descuenta el stock y guarda el pedido en la pestaña **Pedidos**.

1. Llave pública (`pk_test_…` o `pk_live_…`): en `js/culqi-config.js`.
2. Llave secreta (`sk_test_…` o `sk_live_…`): en Apps Script → **Configuración del proyecto → Propiedades del script** → propiedad `CULQI_SECRET_KEY`. Nunca la pongas en la página ni en el repositorio.
3. Copia `google-apps-script/Code.gs` en el editor, ejecuta una vez `setupGrinserSheets` (crea la pestaña Pedidos) y publica una **nueva versión** de la implementación. La primera vez Google pedirá permiso para «conectarse a un servicio externo»: es la llamada a Culqi.
4. Prueba con las tarjetas de prueba de Culqi, por ejemplo Visa `4111 1111 1111 1111`, vencimiento `09/30`, CVV `123`, o Yape con el celular `900 000 001` y cualquier código de 6 dígitos.

Las llaves de prueba y producción no se mezclan: con `sk_test_` solo se cobran tokens de prueba. Para cobrar de verdad, cambia ambas llaves a `pk_live_` y `sk_live_`.

## Asistente virtual (Claude, de Anthropic)

El botón «Pregúntame», debajo del de WhatsApp, abre un chat con IA (`js/asistente.js`). La página no habla con Anthropic directamente: envía la pregunta a `/api/asistente` (`functions/api/asistente.js`, una función de Cloudflare Pages que usa el SDK oficial `@anthropic-ai/sdk`), que guarda la llave y llama a Claude. Así la llave nunca queda en la página ni en el repositorio público.

1. Crea una llave en https://platform.claude.com (Settings → API keys) y, en **Limits**, pon un tope de gasto mensual.
2. Guárdala en Cloudflare (una sola vez): `npx wrangler pages secret put ANTHROPIC_API_KEY --project-name grinserproto`.
3. Modelo: por defecto `claude-haiku-5-5` (rápido y barato: unos 0.50 USD cada 1 000 mensajes). Si hace falta más precisión, `npx wrangler pages secret put ANTHROPIC_MODEL --project-name grinserproto` con `claude-sonnet-5-5`.
4. Publica: el proyecto de Cloudflare (`grinserproto`) está conectado a GitHub y se despliega solo con cada push a `main`; la carpeta `functions/` se sube junto con el sitio. El secreto se aplica desde el siguiente despliegue.

- Lo que sabe de Grinser (servicios, tiendas, pagos, reglas) está en `INSTRUCCIONES`, dentro de `functions/api/asistente.js`.
- Precios y stock: en las páginas que cargan `js/busqueda-productos.js` (inicio y Productos), el navegador busca en el catálogo los productos que coinciden con la pregunta y los envía con su precio y stock reales. En las demás páginas, el asistente invita a ver el catálogo o a escribir por WhatsApp.
- Voz: el micrófono usa el reconocimiento de voz del navegador (Chrome, Edge, Safari y la app de Android) y escribe lo dicho en la caja de texto. Firefox no lo tiene: ahí el botón no aparece. `_headers` permite el micrófono solo para el propio sitio (`microphone=(self)`).
- Límites contra abuso: solo responde a grinsersac.com, unos 12 mensajes por minuto por persona, mensajes de hasta 1000 caracteres y respuestas cortas.

## Cuentas

La página ya no crea cuentas de prueba. Las cuentas viven en la pestaña **Usuarios** de Google Sheets: el administrador por defecto se crea con `crearAdminPorDefecto` (ver `google-apps-script/README.md`) y los demás desde el panel de empresa. Los clientes se registran solos desde «Iniciar sesión».

## Roles

- **Cliente**: compra en la tienda. Se registra desde «Crear cuenta».
- **Administrador**: entra por «Empresa» y llega a `paginas_html/admin.html`. Ahí gestiona productos (crear, editar, ocultar, eliminar, stock y ofertas) y usuarios (crear, cambiar rol, activar o desactivar, eliminar). Siempre debe quedar al menos un administrador activo.

Un cliente que abre `paginas_html/admin.html` vuelve a la tienda. Un administrador no puede entrar por «Cliente».

## Importante: los datos se guardan en el navegador

Sin conectar Google Sheets, las cuentas, el carrito, los pedidos y los cambios del catálogo se guardan en el `localStorage` de **cada navegador**:

- Si no conectaste Google Sheets y el administrador edita productos, esos cambios solo los ve él. Para publicarlos: conecta Google Sheets, o edita `js/productos.js` en el repositorio y sube el cambio.
- Si no conectaste Google Sheets y administras categorías, pulsa **Exportar categorías.js**, reemplaza `js/categorias.js` y sube el cambio para publicarlas en la tienda.
- Las cuentas y contraseñas no están protegidas como en un sistema real. Sirve como demo o prototipo. No guardes datos sensibles.

## Publicar en GitHub Pages

1. Crea un repositorio y sube el contenido de esta carpeta (con `index.html` en la raíz).
2. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En unos minutos la página queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

Para probarla en tu PC, basta con abrir `index.html` en el navegador.

## Despliegue en Cloudflare Pages

Solo se publica la carpeta `dist/`, generada por `scripts/build.mjs` (copia `index.html`, `css/`, `js/`, `img/`, `paginas_html/` y `_redirects`; deja fuera `google-apps-script/` y este README).

**Con Git (automático en cada push a `main`):** Workers & Pages → Create → Pages → Connect to Git, con:

- Framework preset: `None`
- Build command: `node scripts/build.mjs`
- Build output directory: `dist`

**Manual desde la terminal:**

```bash
node scripts/build.mjs
npx wrangler pages deploy
```

**Dominio:** agregar `grinsersac.com` a Cloudflare (cambiando los nameservers en el registrador) y luego, en el proyecto de Pages → Custom domains, agregar `grinsersac.com` y `www.grinsersac.com`.

Atajos: `/productos`, `/empresa`, `/servicio-tecnico`, `/repuestos-insumos`, `/copia-express`, `/carrito`, `/checkout` y `/admin` redirigen a su página en `/paginas_html/` (ver `_redirects`).

## Imágenes (WebP)

- Todas las imágenes de `img/` están en WebP. Para agregar una nueva, cópiala a `img/` (PNG o JPG) y ejecuta `npm install` (una vez) y `npm run imagenes`: la convierte a WebP, la ajusta a 1200 px como máximo y borra el original. Si se te olvida, el despliegue en Cloudflare crea igual la versión WebP.
- En el código y en Google Sheets puedes seguir escribiendo rutas `.png`/`.jpg`: `GR.assetPath` (en `js/data.js`) las muestra como `.webp`.
- Las fotos que se suben desde el panel de empresa se convierten a WebP en el navegador antes de guardarse en Google Drive.
- Las imágenes enlazadas desde otras webs se entregan en WebP a través de Cloudflare cuando `GR.IMAGE_CDN` es `true` (requiere activar Images → Transformations para `grinsersac.com`, permitiendo cualquier origen).
- Las fotos de productos van en carpetas por categoría, marca y modelo: `img/toner/<marca>/<modelo>/<modelo>-<color>.webp` (por ejemplo `img/toner/ricoh/mpc2503/mpc2503-cyan.webp`) y `img/<categoría>/<marca>/<modelo>.webp` para el resto (`img/fotocopiadoras/ricoh/imc-2000.webp`). En el panel, escribe esa ruta en «Imagen principal».
- Se quedan sin convertir `img/favicon.png` y `img/og-grinser.jpg` (la imagen que se ve al compartir el enlace en redes).
