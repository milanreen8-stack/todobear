// Service Worker anmelden, neue Fassung der Hülle erkennen
let neueHuelle = false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js', { scope: './' }).then((r) => r.update()).catch(() => {});
  let gewechselt = false; const hatteSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Neue Fassung dieser Hülle installiert (nicht die erste Installation): gilt ab dem nächsten Neuladen
    if (hatteSW) neueHuelle = true;
    if (gewechselt || document.getElementById('leer').style.display !== 'flex') return; gewechselt = true; location.reload();
  });
}
