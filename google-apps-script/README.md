# Configuración de Google Sheets

Este Apps Script publica productos y categorías, recibe perfiles de clientes y centraliza las cuentas de la tienda. Las credenciales se guardan únicamente en la pestaña privada **Usuarios** como un verificador PBKDF2-SHA-256 con salt; nunca se guarda la contraseña en texto plano ni se devuelven hashes al navegador.

## Preparar la hoja

1. Crea una hoja de cálculo nueva en Google Sheets.
2. Abre **Extensiones → Apps Script**, reemplaza el contenido de `Code.gs` por el archivo de este directorio y guarda. Si el proyecto ya está desplegado, usa la versión nueva de este archivo.
3. En el editor, ejecuta `setupGrinserSheets` y acepta los permisos. Se crearán las pestañas **Productos**, **Categorias**, **Clientes**, **Usuarios**, **Eventos** y **Pedidos** con sus encabezados y datos iniciales. La pestaña **Usuarios** debe permanecer privada.
   `setupGrinserSheets` también crea el administrador por defecto **nico@grinsersac.com** si existe la propiedad del script `ADMIN_INICIAL` (`salt:hash`); la propiedad se borra sola al crear la cuenta. Si la hoja ya estaba preparada, ejecuta solo `crearAdminPorDefecto`.

### Direcciones de envío

Las direcciones que cada cliente guarda en el checkout se almacenan en la columna `direcciones` de **Usuarios** (lista JSON, máximo 10 por cuenta), así el cliente las ve en cualquier dispositivo donde inicie sesión. La columna se agrega sola la primera vez que alguien guarda una dirección (o al ejecutar `setupGrinserSheets`). Las direcciones que ya estaban solo en el navegador de un cliente se suben a su cuenta la próxima vez que abra el checkout.

### Protección de contraseñas

La pestaña **Usuarios** no guarda la contraseña ni el verificador que envía el navegador, sino un sello HMAC-SHA-256 (`v2:…`) hecho con una clave secreta que se crea sola en **Configuración del proyecto → Propiedades del script** como `GRINSER_PASSWORD_PEPPER`. Sin esa clave, lo que hay en la hoja no sirve para iniciar sesión ni para adivinar contraseñas.

- **No borres ni cambies** `GRINSER_PASSWORD_PEPPER`: todas las cuentas dejarían de poder entrar.
- Tras actualizar `Code.gs`, ejecuta `protegerContrasenas` una vez para sellar las cuentas antiguas (también se sellan solas en su siguiente inicio de sesión).
4. Revisa los datos iniciales. Para imágenes usa URL HTTPS; para `activo` usa `TRUE` o `FALSE`. Mantén los nombres y el orden de las columnas.
5. Ve a **Implementar → Nueva implementación → Aplicación web**. Elige ejecutar como tu cuenta y permitir acceso a **Cualquier persona**. Copia la URL terminada en `/exec`.
6. Pega esa URL en `window.GRINSER_SHEETS_URL` dentro de `js/sheets-config.js`.
7. Publica el sitio. La tienda cargará productos y categorías desde la hoja; configura también la clave siguiente para poder editarlos desde el panel.

## Sincronizar cambios desde el panel de empresa

1. En Apps Script, abre **Configuración del proyecto** y agrega una propiedad de secuencia de comandos llamada `GRINSER_ADMIN_KEY`. Pon como valor una clave larga y privada; no la escribas en `Code.gs` ni en `js/sheets-config.js`.
2. Copia el `Code.gs` actualizado de este directorio al proyecto de Apps Script y guarda.
3. En **Implementar → Gestionar implementaciones**, edita la implementación web, selecciona **Nueva versión** y pulsa **Implementar**. Guardar `Code.gs` por sí solo no actualiza la URL `/exec`; es necesario publicar la nueva versión para activar registro e inicio de sesión centralizados.
4. Recarga el panel. Al guardar por primera vez un producto, stock, categoría o configuración de eventos, aparecerá un diálogo para ingresar esa clave. Se conserva solo en memoria hasta cerrar o recargar el panel.

El panel sincroniza productos al crear, editar, eliminar o registrar movimientos de stock, sincroniza categorías al crear, editar o eliminar, y guarda la configuración de **Eventos** en la pestaña correspondiente. Si la clave o la conexión fallan, el cambio no se confirma en el panel. Las modificaciones manuales en Sheets se reflejan en la tienda y el panel en el siguiente sondeo, como máximo en 15 segundos mientras estén visibles.

## Cuentas de tienda

- Los registros nuevos se guardan en **Usuarios** y pueden iniciar sesión desde distintos dispositivos. Todos los registros públicos reciben el rol **cliente**; no obtienen acceso al panel de empresa.
- En **Usuarios y roles**, el administrador debe ingresar `GRINSER_ADMIN_KEY` para consultar o cambiar roles/estados, crear cuentas y eliminar usuarios. Esta clave no se guarda en el navegador después de cerrar o recargar el panel.
- El navegador deriva el verificador con PBKDF2-SHA-256 y 120 000 iteraciones. Apps Script guarda el salt y el verificador en la hoja privada, sin exponerlos en las respuestas.
- DNI y teléfono de checkout se guardan en la pestaña privada **Usuarios** al continuar desde los datos de envío y se recuperan al iniciar sesión. La escritura requiere una sesión temporal de Apps Script (válida hasta 6 horas; 1 día para el administrador); si la sesión venció, vuelve a iniciar sesión.
- Las cuentas locales antiguas de clientes pueden migrarse al iniciar sesión desde el navegador que conserva la cuenta y su contraseña. No se puede recuperar una contraseña olvidada ni migrar credenciales locales desde otro dispositivo.
- Si ya había una pestaña **Usuarios** creada manualmente, verifica que sus columnas correspondan a `id`, `nombre`, `email`, `telefono`, `password_salt`, `password_hash`, `rol`, `activo`, `creado` y `dni`. Ejecuta `setupGrinserSheets` después de actualizar el script para añadir la columna nueva. No compartas la hoja ni concedas acceso a esta pestaña.
- La autenticación es un prototipo basado en Apps Script y una clave administrativa compartida; usa HTTPS, protege la hoja y la clave, y no reutilices contraseñas sensibles.

### Medidas de seguridad del Apps Script

- **Acciones del panel**: exigen una sesión de administrador vigente (iniciada en el panel, dura 8 horas) **y** `GRINSER_ADMIN_KEY`. Cada cambio queda registrado en la pestaña **Auditoria** (fecha, administrador, acción). Tras 5 claves incorrectas, ese administrador espera 15 minutos.
- **Inicio de sesión**: la respuesta es la misma si la cuenta no existe o la contraseña falla. Tras 10 intentos fallidos con un mismo correo, se espera 15 minutos. Cerrar sesión invalida el token en el servidor.
- **Pedidos sin pasarela** (`save-order`): siempre quedan «pendiente» y sin número de cargo; solo un cobro verificado en Culqi crea pedidos «pagado».
- **Culqi en modo prueba** (llave `sk_test_…`): el cobro se registra con estado «prueba», nota «PAGO DE PRUEBA – NO COBRADO» y sin descontar stock. Al activar la cuenta, cambia a la vez `CULQI_SECRET_KEY` (`sk_live_…`) y `publicKey` en `js/culqi-config.js` (`pk_live_…`).
- **Respuestas**: solo se entregan a `grinsersac.com`, `www.grinsersac.com`, las vistas previas `*.grinser.pages.dev` y `localhost` (`ALLOWED_ORIGINS` en `Code.gs`). Si cambias de dominio, agrégalo ahí.
- **Hoja**: los textos que envían los clientes y empiezan con `=`, `+`, `-` o `@` se guardan como texto, nunca como fórmula.

## Roles técnico y distribuidor (precios por rol)

Además de **Cliente** y **Administrador** hay dos roles que compran en la tienda con precios propios: **Técnico** y **Distribuidor**. El registro público siempre crea clientes; el administrador asigna el rol en **Usuarios y roles** (o al crear la cuenta).

1. Copia el `Code.gs` actualizado, ejecuta `setupGrinserSheets` (agrega las columnas `precio_tecnico` y `precio_distribuidor` al final de **Productos**) y publica una **nueva versión** de la implementación web.
2. En el editor de productos del panel completa **Precio técnico y distribuidor**: es un solo campo y se guarda igual en las dos columnas. Si queda vacío, esas cuentas pagan el precio normal de la tienda. Si hay una oferta pública menor, se cobra la oferta.
3. Un técnico o distribuidor ve únicamente el precio que paga (sin etiqueta, sin el precio de cliente ni el ahorro) después de iniciar sesión. Apps Script vuelve a calcular el total con el rol guardado en **Usuarios**, así que no se puede cambiar el precio desde el navegador.

Los precios por rol no aparecen en el catálogo público: Apps Script solo los envía cuando la consulta lleva una sesión válida de técnico, distribuidor o administrador. La sesión dura 6 horas (1 día la del administrador); cuando vence, a un técnico o distribuidor se le pide volver a ingresar. Si la sesión del administrador vence, los campos de precio por rol se bloquean en el panel (al guardar se conservan los valores de la hoja); vuelve a iniciar sesión para editarlos.

## Importar precios y stock desde Excel

En **Productos**, el botón **Descargar Excel** genera el catálogo actual con las columnas `id`, `sku`, `nombre`, `marca`, `categoria`, `precio`, `precio_oferta`, `precio_tecnico_distribuidor` y `stock`. Edita precios y cantidades en ese archivo y súbelo con **Importar Excel**: es la forma más segura, porque cada fila se identifica por su `id`.

También puedes importar tus listas habituales (`.xlsx`, `.xls` o `.csv`). El panel busca la fila de títulos y reconoce columnas como PRECIO, PRECIO/CLIENTE, DISTRIBUIDOR, TÉCNICO, STOCK o CNT; si el nombre del archivo incluye «técnico» o «distribuidor», su columna de precio se asigna al precio de técnico y distribuidor. Antes de guardar muestra cómo se interpretó cada columna (puedes corregirla), qué cambia en cada producto y las filas omitidas:

- Los productos se buscan por `id`, SKU o nombre exacto (sin distinguir mayúsculas ni tildes). Las filas que no coinciden se listan y no crean productos nuevos.
- Las celdas vacías no cambian nada. «SIN STOCK» o «AGOTADO» cuentan como 0; los montos en dólares o textos como «44 EL PAR» se omiten con un aviso.
- Si un precio nuevo deja la oferta igual o mayor que el precio, la oferta se quita.
- Cada cambio de stock queda en el historial de movimientos con el motivo «Importación de Excel».

El lector de Excel (SheetJS) se descarga desde `cdn.sheetjs.com` la primera vez que se usa.

En el editor de productos también puedes elegir imágenes desde el dispositivo. Antes de subirlas, el panel quita el fondo en el navegador y convierte la imagen a PNG transparente (la primera vez descarga el modelo de IA desde jsDelivr). Se suben a Google Drive con acceso de lectura mediante enlace y se guarda su URL en el catálogo. Se admiten JPG, PNG, WebP y GIF de hasta 5 MB cada uno; esta función requiere desplegar la versión actualizada de `Code.gs` y autorizar el acceso a Drive con la cuenta propietaria del script. Cualquier persona con el enlace podrá ver esas imágenes. En la tienda, cada imagen muestra una franja pequeña con la marca del campo **Marca** y el logo transparente de Grinser, tanto si se sube el archivo como si se pega un enlace. Es una superposición visual y no modifica la imagen original; no añade el modelo del producto.

## Cambiar la cuenta de Google Drive para las imagenes

Las imagenes nuevas se crean en **Mi unidad de la cuenta que ejecuta la implementacion web**: el codigo usa `DriveApp.createFile()` y la implementacion recomendada se ejecuta como quien la publica. Para usar otra cuenta:

1. Comparte la hoja de calculo con esa cuenta y dale permiso de Editor.
2. Inicia sesion en Google con la cuenta de destino, abre la hoja y entra a **Extensiones -> Apps Script**.
3. Autoriza el acceso a Drive cuando Google lo solicite.
4. En Apps Script, crea una implementacion web nueva y elige ejecutar como tu cuenta y permitir acceso a Cualquier persona. Vuelve a configurar `GRINSER_ADMIN_KEY` en las propiedades del proyecto si corresponde.
5. Si la nueva implementacion genera otra URL `/exec`, actualizala en `js/sheets-config.js` y publica el sitio.
6. Prueba subir una imagen desde el panel y verifica que aparezca en el Drive de la cuenta nueva.

Las imagenes que ya se subieron no se mueven: permanecen en la cuenta anterior y sus enlaces guardados siguen funcionando mientras mantengan el acceso mediante enlace. Este cambio solo afecta las subidas nuevas.

## Eventos de temporada

En **Panel de empresa → Eventos**, habilita las temporadas que quieras ofrecer y elige el modo:

- **Automático según calendario**: muestra un evento habilitado solo en sus fechas, usando la hora de Perú.
- **Manual: mostrar ahora**: primero elige una temporada habilitada en el selector y luego cambia el modo para mostrarla a todos los visitantes de inmediato, aunque no sea su fecha. Vuelve a Automático para restaurar el calendario.

La configuración se guarda en la pestaña **Eventos** y se comparte con todos los visitantes. Las fechas automáticas son:

- Navidad: del 1 al 25 de diciembre.
- Año Nuevo: 31 de diciembre y 1 de enero.
- Fiestas Patrias: 28 y 29 de julio.

Navidad muestra el gorro integrado en el logo, una guirnalda de luces y nieve; Año Nuevo muestra un cielo nocturno con fuegos artificiales dorados y el saludo «FELIZ AÑO NUEVO» con el año, que se actualiza solo; Fiestas Patrias integra la escarapela en el logo y muestra un telón rojiblanco con parejas de danzas peruanas. Las animaciones se desactivan si el visitante ha indicado que prefiere movimiento reducido. El panel requiere que Google Sheets esté conectado para cambiar estas opciones. Al guardar por primera vez con la versión nueva, la pestaña **Eventos** se actualiza al formato con columnas `id`, `habilitado`, `modo` y `evento_manual`; las hojas existentes de dos columnas siguen leyéndose como Automático hasta entonces.

La tienda abierta en la misma sesión del navegador recibe los cambios del panel inmediatamente. En otros dispositivos, consulta Sheets cada 15 segundos mientras la pestaña está visible y al volver a ella. Para muchos visitantes, ese sondeo frecuente puede alcanzar las cuotas de Apps Script; un sitio de alto tráfico necesita un backend con actualizaciones en tiempo real.

Al publicar cambios de código, sube también los archivos HTML y JavaScript actualizados, las imágenes `img/logo-grinser-navidad.png` e `img/logo-grinser-fiestas-patrias.png` y los logotipos de marca en `img/marcas/`. Después de la primera publicación, recarga una vez las pestañas abiertas para que carguen la nueva versión; las siguientes actualizaciones del catálogo ya se aplican sin recargar.

Si la tienda muestra un error `401`, revisa en **Gestionar implementaciones** que la aplicación web permita acceso a **Cualquier persona**. Si `GRINSER_ADMIN_KEY` todavía no está configurada, Apps Script también rechazará las escrituras hasta agregarla en las propiedades del proyecto.

## Qué guarda y qué no

- **Productos**, **Categorias** y el estado habilitado de **Eventos**: son datos públicos porque afectan lo que aparece en la tienda.
- **Clientes**: nombre, correo, teléfono opcional y fecha de registro, en las columnas `id`, `nombre`, `email`, `telefono` y `creado`. La pestaña permanece privada; el endpoint solo permite registrar perfiles y no expone la lista.
- **Usuarios**: credenciales con salt y verificador, rol, estado y datos básicos de cuenta. La pestaña permanece privada; el endpoint público permite crear cuentas cliente e iniciar sesión, pero solo la clave administrativa autoriza consultar o modificar la lista.
- El stock actualizado desde el panel se refleja en Productos y los pedidos aprobados o pendientes se guardan en la pestaña privada **Pedidos**. Desde el panel de Ventas pueden consultarse, cambiarse de estado e imprimirse como rótulo.

La URL de la aplicación web es pública y cualquiera puede intentar registrar o iniciar sesión. El script valida los campos y evita duplicar correos. La clave de administración no está en los archivos del sitio, pero se transmite desde el navegador para operaciones protegidas; no la compartas. Es una protección básica para este prototipo, no sustituye autenticación robusta con backend. No publiques ni compartas la hoja de cálculo.

## Facturación electrónica (boletas, facturas y guías de remisión)

La sección **Facturación** del panel de empresa emite comprobantes electrónicos por medio de **Nubefact** (PSE/OSE autorizado por SUNAT) y consulta RUC/DNI con un servicio externo. El navegador nunca ve los tokens: todo pasa por este Apps Script y requiere `GRINSER_ADMIN_KEY`.

### Antes de empezar

1. Tu RUC debe estar afiliado como **emisor electrónico** en SUNAT (Clave SOL → Empresas → Comprobantes de pago → SEE - Del contribuyente) y tener a Nubefact autorizado como PSE/OSE. Nubefact te guía en ese trámite.
2. En Nubefact, entra a **API (Integración)** y copia la **RUTA** y el **TOKEN**. Para practicar, usa primero una cuenta o ruta **DEMO**: así no se envía nada a SUNAT.
3. Para las guías de remisión, activa en Nubefact la **GRE (guía de remisión electrónica remitente)**. SUNAT ya no acepta guías en papel para la mayoría de traslados.
4. Para buscar RUC/DNI, crea un token en [decolecta](https://decolecta.com) (antes apis.net.pe) u otro servicio parecido.

### Propiedades del script

En **Configuración del proyecto → Propiedades del script**, agrega:

| Propiedad | Valor |
|---|---|
| `NUBEFACT_URL` | La RUTA de Nubefact, por ejemplo `https://api.nubefact.com/api/v1/xxxxxxxx-...` |
| `NUBEFACT_TOKEN` | El TOKEN de esa ruta |
| `NUBEFACT_FORMATO_PDF` *(opcional)* | Formato del PDF de Nubefact: `A4` (por defecto), `A5` o `TICKET` |
| `CONSULTA_TOKEN` | El token del servicio de consulta de RUC/DNI |
| `CONSULTA_RUC_URL` *(opcional)* | Otra URL de consulta de RUC; el número se agrega al final. Por defecto `https://api.decolecta.com/v1/sunat/ruc?numero=` |
| `CONSULTA_DNI_URL` *(opcional)* | Igual, para DNI. Por defecto `https://api.decolecta.com/v1/reniec/dni?numero=` |
| `NUMERO_INICIAL_B001` *(opcional)* | Si la serie ya se usó fuera de este panel, el siguiente número que toca (uno por serie: `NUMERO_INICIAL_F001`, `NUMERO_INICIAL_T001`, etc.) |

Después copia el `Code.gs` actualizado, ejecuta `setupGrinserSheets` (crea la pestaña **Comprobantes**) y publica una **nueva versión** de la implementación web.

### Cómo funciona

- **Boleta / Factura**: eliges los productos del catálogo (o escribes líneas libres, como un servicio técnico). Los precios llevan IGV incluido, igual que en la tienda; el Apps Script calcula la operación gravada y el IGV (18 %). La factura exige un RUC y su dirección fiscal. La boleta desde S/ 700 exige el DNI.
- **Guía de remisión**: destinatario, productos, peso, bultos, puntos de partida y llegada con su **ubigeo** de 6 dígitos (INEI), y el transporte: público (RUC del transportista) o privado (placa, conductor y licencia).
- **Buscar RUC / DNI**: muestra la razón social o el nombre, la dirección, el estado y la condición (ACTIVO/HABIDO). Desde ahí puedes pasar directo a emitir.
- **Desde un pedido**: en **Ventas**, abre un pedido y pulsa **Emitir comprobante** o **Guía de remisión** para completar el formulario con sus datos.
- El correlativo de cada serie se calcula a partir de la pestaña **Comprobantes**. No borres sus filas. Un comprobante emitido no se elimina: se anula con una nota de crédito o una comunicación de baja desde Nubefact.
- Si SUNAT todavía no responde (es frecuente en las guías), el comprobante queda **Pendiente**; usa el botón de actualizar en el historial para volver a consultar.
