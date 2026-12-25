// Grinser · al abrir la app (Google Play o PWA instalada) sin sesión, se muestra primero la pantalla
// de entrada con el logo, inicio de sesión y registro (app.html). La app abre "/?utm_source=app"
// (startUrl de android/twa-manifest.json y start_url de manifest.webmanifest); la web normal no cambia.
// Se muestra una vez por sesión: «Explorar la tienda sin cuenta» deja seguir a la tienda.
// Oculta por ahora: para volver a mostrar la pantalla de entrada, cambia ACTIVA a true y quita las
// líneas de /app en _redirects.
const ACTIVA = false;
(function () {
  if (!ACTIVA) return;
  try {
    if (new URLSearchParams(location.search).get('utm_source') !== 'app') return;
    if (sessionStorage.getItem('grinser_app_entrada')) return;
    if (localStorage.getItem('grinser_sesion')) return;
    location.replace('/app');
  } catch (e) { /* sin almacenamiento: se queda en la tienda */ }
})();
