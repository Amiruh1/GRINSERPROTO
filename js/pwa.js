// Grinser · registra el service worker (necesario para instalar la tienda como app y para Google Play)
// y agrega al pie de página el botón «Descarga la app».
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

(function () {
  // Enlace de la app en Google Play. Mientras esté vacío, el botón instala la app desde la web
  // (Chrome en Android y computadora) o explica cómo agregarla en iPhone.
  // Cuando la app esté publicada, pon aquí: 'https://play.google.com/store/apps/details?id=com.grinsersac.app'
  const PLAY_URL = '';
  // Botón oculto por ahora. Para mostrarlo en el pie de página, cambia a true.
  const MOSTRAR_BOTON = false;

  // Dentro de la app (Google Play o instalada desde la web) el botón no se muestra.
  try { if (new URLSearchParams(location.search).get('utm_source') === 'app') sessionStorage.setItem('grinser_en_app', '1'); } catch (e) {}
  const enApp = () => {
    try { if (sessionStorage.getItem('grinser_en_app')) return true; } catch (e) {}
    return document.referrer.startsWith('android-app://')
      || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)
      || navigator.standalone === true;
  };
  if (!MOSTRAR_BOTON || enApp()) return;

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);

  // Chrome avisa cuando la tienda se puede instalar; se guarda el aviso para usarlo al pulsar el botón.
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installPrompt = event; });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    document.querySelectorAll('.app-dl').forEach((el) => el.remove());
    if (window.GR && GR.toast) GR.toast('¡Listo! La app de Grinser quedó instalada.');
  });

  const icon = (name, size) => (window.GR && GR.icon ? GR.icon(name, size) : '');

  function showHelp() {
    let dlg = document.querySelector('.app-dl-help');
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.className = 'app-dl-help';
      dlg.hidden = true;
      document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.hidden = true; });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') dlg.hidden = true; });
    }
    const pasos = isIOS
      ? ['Abre <b>grinsersac.com</b> en <b>Safari</b>.', 'Toca el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).', 'Elige <b>«Agregar a inicio»</b> y luego <b>Agregar</b>.']
      : isAndroid
        ? ['Abre <b>grinsersac.com</b> en <b>Chrome</b>.', 'Toca el menú <b>⋮</b> (arriba a la derecha).', 'Elige <b>«Instalar app»</b> o <b>«Agregar a la pantalla principal»</b>.']
        : ['Abre <b>grinsersac.com</b> en <b>Chrome</b> o <b>Edge</b>.', 'Haz clic en el ícono de <b>instalar</b> de la barra de direcciones (o en el menú <b>⋮</b> → «Instalar Grinser»).', 'O abre esta página en tu celular para tenerla en tu pantalla de inicio.'];
    dlg.innerHTML = `
      <div class="app-dl-card" role="dialog" aria-modal="true" aria-labelledby="app-dl-title">
        <button type="button" class="app-dl-x" data-close aria-label="Cerrar">${icon('x', 18)}</button>
        <img src="/img/app/icon-192.png" alt="" width="64" height="64">
        <h2 id="app-dl-title">Instala la app de Grinser</h2>
        <p>Compra más rápido y ten la tienda en tu pantalla de inicio. Es gratis y ocupa muy poco espacio.</p>
        <ol>${pasos.map((p) => `<li>${p}</li>`).join('')}</ol>
        <button type="button" class="btn btn-primary" data-close>Entendido</button>
      </div>`;
    dlg.hidden = false;
    dlg.querySelector('.btn').focus();
  }

  async function onClick(e) {
    if (PLAY_URL && !isIOS) return; // el enlace abre Google Play
    e.preventDefault();
    if (installPrompt) {
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch (err) {}
      installPrompt = null;
      return;
    }
    showHelp();
  }

  function addButton() {
    const brand = document.querySelector('.footer-brand');
    if (!brand || brand.querySelector('.app-dl')) return;
    const a = document.createElement('a');
    a.className = 'app-dl';
    a.href = PLAY_URL && !isIOS ? PLAY_URL : '#';
    if (PLAY_URL && !isIOS) { a.target = '_blank'; a.rel = 'noopener'; }
    a.innerHTML = `<img src="/img/app/icon-192.png" alt="" width="36" height="36"><span><small>${PLAY_URL && !isIOS ? 'Disponible en Google Play' : 'Gratis para tu celular'}</small><b>Descarga la app</b></span>${icon('download', 18)}`;
    a.addEventListener('click', onClick);
    const social = brand.querySelector('.footer-social');
    if (social) social.after(a); else brand.appendChild(a);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
})();
