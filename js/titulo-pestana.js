'use strict';
// Grinser · tienda: al pasar a otra pestaña, el título cambia a «😢 ¡No te vayas!» y vuelve al regresar.
(function () {
  const GR = window.GR;
  let original = '';
  let message = '';
  let leaving = false; // al seguir un enlace no se cambia: quedaría así en el historial del navegador

  function restore() {
    // Si la página cambió su título mientras estaba oculta, se respeta el nuevo.
    if (message && document.title === message) document.title = original;
    message = '';
  }

  window.addEventListener('pagehide', () => { leaving = true; });
  window.addEventListener('pageshow', () => { leaving = false; restore(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { restore(); return; }
    if (leaving || message) return;
    original = document.title;
    message = GR?.getLanguage?.() === 'en' ? "😢 Don't go! | Grinser" : '😢 ¡No te vayas! | Grinser';
    document.title = message;
  });
})();
