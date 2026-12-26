# Grini en vivo: avatar con IA para lives de TikTok

Grini es un avatar ilustrado (mujer u hombre, se elige en el panel) con el polo de Grinser. Durante el live:

- lee los comentarios del chat;
- busca en el catálogo de la tienda (la misma hoja de Google Sheets y la misma búsqueda de la web);
- responde en voz alta con Claude y muestra la tarjeta del producto con precio, stock y un **QR que lleva a su página en grinsersac.com**;
- si el chat está tranquilo, presenta una oferta por su cuenta.

Funciona solo en tu PC: no se publica en Cloudflare (no está en `scripts/build.mjs`).

## Lo que necesitas

1. **Node.js** (ya lo tienes).
2. **Una llave de Claude**: créala en console.anthropic.com → API Keys (necesita saldo en la cuenta). Copia `.env.ejemplo` como `.env` en esta carpeta y pega la llave en `ANTHROPIC_API_KEY=`. El archivo `.env` no se sube a git. Es aparte de la llave del asistente de la web, que vive en Cloudflare.
3. **TikTok LIVE Studio** en la PC (para hacer lives desde la PC, TikTok pide cumplir sus requisitos de cuenta).
4. **Microsoft Edge**, recomendado por sus voces «Natural» en español (por ejemplo «Camila Online (Natural) – Spanish (Peru)»).

## Cómo usarlo

**Lo más fácil:** doble clic en `iniciar-grini.bat`. Arranca el servidor y abre el panel y la ventana del avatar. No cierres la ventana negra mientras dure el live: si se cierra, el avatar muestra «localhost rechazó la conexión».

**Como programa (Grini.exe):** `npm run exe` arma `dist/Grini.exe`, un solo archivo con el servidor, el panel de ajustes, el avatar y el fondo; no necesita Node ni esta carpeta. Al abrirlo arranca Grini y abre el panel y el avatar en Edge. La llave de Claude no va dentro del .exe (así se puede copiar sin regalarla): se pega una vez en el panel, en «Llave de Claude», y queda guardada en esa computadora, en `%APPDATA%\Grini\.env`. En esta computadora el script ya copió ahí la de `live-tiktok/.env`. Si cambias el código, el fondo o los personajes, vuelve a correr `npm run exe`.

También desde una terminal:

```powershell
cd C:\Grinser\live-tiktok
npm install        # solo la primera vez
npm start
```

1. Abre **http://localhost:4800/panel** en Edge.
2. En el panel, haz clic en «Abrir la ventana del avatar». En esa ventana, haz clic en **Activar la voz de Grini** (el navegador solo deja hablar después de un clic).
3. En **TikTok LIVE Studio**: *Agregar fuente → Captura de ventana* y elige la ventana del avatar. La ventana se abre sola a todo el alto de la pantalla en 9:16 (con `?tam=libre` no se agranda); ajusta la captura para que llene el lienzo. En una pantalla de 1920 × 1080, configura LIVE Studio en vertical 720 × 1280 a 30 fps (3.000 kbps aprox.): se ve más nítido que 1080 × 1920 estirado. El audio sale por los parlantes de la PC: verifica en LIVE Studio que el **audio del sistema** esté activado.
4. **Inicia el live** y después, en el panel, escribe tu usuario y presiona **Conectar** (no se puede conectar antes de estar en vivo).

El fondo es la tienda (cartel con la dirección, recargas de tóner por marca, un plotter y dos copiadoras dibujadas sin marca); se genera con `node crear-fondo.mjs`. Con `?fondo=azul` vuelve el fondo liso.

Para encuadrar la captura sin estar en vivo, abre http://localhost:4800/avatar?demo=1. Para un fondo verde (croma), usa `?fondo=verde`.

## Probar sin TikTok (o en Kick)

1. `npm start`, abre el panel y la ventana del avatar, y activa la voz.
2. En **Comentario de prueba**, escribe por ejemplo «¿cuánto cuesta el tóner de la imc 2000?» y presiona Enviar. Grini lo responde como si viniera del chat.
3. Para transmitir en **Kick**: en OBS, agrega *Captura de ventana* con la ventana del avatar y activa el *audio del escritorio*. Usa la clave de transmisión de Kick (Kick → Creator Dashboard → Settings → Stream URL & Key).
4. Grini todavía no lee el chat de Kick solo. Copia los comentarios que quieras responder en **Comentario de prueba**.

## El panel

- **Responder solo a los comentarios**: Grini contesta un comentario a la vez y se salta los saludos sin contenido, el spam y lo que no tiene que ver con la tienda. Si hay mucho chat, los comentarios más antiguos se omiten.
- **Responder** al lado de un comentario: lo pone en la cola aunque las respuestas automáticas estén apagadas.
- **Mostrar / Presentar** un producto: busca en el catálogo, pon la tarjeta en pantalla o haz que Grini lo presente.
- **Decir**: Grini lee tal cual lo que escribas. **Callar** lo corta.

## Lo que hay que saber

- **TikTok y la IA**: TikTok pide etiquetar el contenido hecho con IA (la pantalla ya dice «Avatar con IA»; activa también la etiqueta de IA de TikTok si te la ofrece) y castiga los lives que considera automáticos o sin una persona presente. Quédate frente al panel durante el live, responde tú también y no dejes el live solo con el avatar.
- **La conexión con el chat usa una librería no oficial** (`tiktok-live-connector`). Si TikTok cambia algo, puede dejar de funcionar hasta que la librería se actualice (`npm update`). Si se conecta con dificultad, una llave de Euler Stream (`EULER_API_KEY`) ayuda.
- **Costo de Claude**: por defecto usa `claude-haiku-5-5` (rápido y barato, como el asistente de la web). Para respuestas más elaboradas, pon `ANTHROPIC_MODEL=claude-opus-5-5` en el archivo `.env` (unas 40 veces más caro por respuesta).
- **Precios**: Grini solo menciona precios y stock del catálogo. El catálogo se vuelve a leer cada 10 minutos.

Variables opcionales: `PORT` (4800 por defecto), `ANTHROPIC_MODEL`, `EULER_API_KEY`.
