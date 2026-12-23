# Grinser · app de Android (Google Play)

La app es una **Trusted Web Activity (TWA)**: abre https://grinsersac.com a pantalla completa, sin barra de Chrome, con ícono propio, pantalla de inicio y atajos (Productos, Carrito, Servicio técnico). Todo lo que se publica en la web aparece en la app al instante: **no hay que subir una versión nueva a Play por cada cambio del sitio**. Solo hace falta otra versión si cambian el nombre, el ícono, los colores o los atajos.

- Paquete: `com.grinsersac.app` (no se puede cambiar después de la primera subida a Play).
- Proyecto generado con Bubblewrap a partir de `twa-manifest.json`.
- Íconos: `node scripts/iconos-app.mjs` (crea `img/app/` y `android/ficha-play/`).

## Llave de firma

La llave de subida está en `datos-privados/android/` (fuera de git):

- `grinser-upload.jks`: la llave.
- `keystore.properties`: contraseña y alias; Gradle lo lee para firmar.

**Guarda una copia de los dos archivos fuera de esta PC.** Si se pierden, Google puede restablecer la llave de subida, pero tarda unos días.

Huella SHA-256 de la llave de subida:
`2A:85:E6:E5:22:31:96:40:DD:31:A2:EA:DB:15:55:E3:51:3E:11:A2:4B:60:88:A9:C1:40:FB:A5:9A:8A:E2:BD`

## Compilar

Con Android Studio: **File → Open → carpeta `android/`**, luego **Build → Generate App Bundles or APKs → Generate Bundles**.

Por consola (usa el JDK 21 que trae Gradle):

```
cd android
set JAVA_HOME=C:\Users\Amer\.gradle\jdks\eclipse_adoptium-21-amd64-windows.2
gradlew.bat bundleRelease assembleRelease
```

- `app/build/outputs/bundle/release/app-release.aab`: lo que se sube a Google Play.
- `app/build/outputs/apk/release/app-release.apk`: para instalar directo en un teléfono y probar.

Para cada versión nueva en Play, sube `versionCode` (1, 2, 3…) y `versionName` en `app/build.gradle` (y en `twa-manifest.json`).

## Publicar en Google Play (pasos)

1. **Publicar el sitio** con los archivos de la app (`manifest.webmanifest`, `sw.js`, `offline.html`, `.well-known/assetlinks.json`): push a `main` en GitHub (Cloudflare lo despliega solo). Comprueba que abre https://grinsersac.com/.well-known/assetlinks.json.
2. Crear la cuenta de desarrollador en https://play.google.com/console (pago único de 25 USD). Si es cuenta de **organización** (Grinser SAC) pide el número D-U-N-S; una cuenta **personal** nueva debe hacer una prueba cerrada con al menos 12 testers durante 14 días antes de poder publicar en producción.
3. **Crear app** → nombre «Grinser», idioma español (Latinoamérica), app gratis.
4. **Firma de apps de Google Play** (se activa sola al subir el primer .aab). Luego ve a **Configuración → Integridad de la app → Firma de apps** y copia la huella **SHA-256 de la llave de firma de apps**. Agrégala a `.well-known/assetlinks.json` (junto a la de subida, separadas por coma) y vuelve a publicar el sitio. **Sin este paso, la app descargada desde Play muestra la barra de dirección de Chrome.**
5. Ficha de Play Store:
   - Ícono 512×512: `android/ficha-play/icono-512.png`
   - Gráfico destacado 1024×500: `android/ficha-play/grafico-destacado-1024x500.png`
   - Al menos 2 capturas de pantalla del teléfono (tómalas desde la app instalada).
   - Descripción corta (80 caracteres) y completa.
6. Contenido de la app:
   - **Política de privacidad**: https://grinsersac.com/paginas_html/terminos-condiciones (sección 7, Datos personales).
   - **Eliminación de cuenta**: como la app permite crear cuentas, Play pide un enlace web donde se explique cómo pedir que se borre la cuenta; hoy es el correo ventas@grinsersac.com de la sección 7.
   - **Seguridad de los datos**: se recogen nombre, correo, teléfono, documento y dirección (para cuentas, pedidos y comprobantes); los pagos con tarjeta los procesa Culqi; los mensajes del asistente virtual se envían a Anthropic (Claude) para responder; los datos viajan cifrados (HTTPS).
   - Clasificación de contenido (cuestionario), público objetivo (mayores de 18), sin anuncios.
7. **Pruebas → Prueba interna** (o cerrada): sube `app-release.aab`, agrega los correos de los testers, revisa y publica. Después, **Producción**.

Los cobros con Culqi están permitidos: Play solo exige su sistema de facturación para bienes digitales, no para productos físicos ni servicios presenciales.
