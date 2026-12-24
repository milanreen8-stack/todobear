// Hinweis „TodoBear installieren“ im Browser
(() => {
  const app = WIN || new URLSearchParams(location.search).has('installieren') || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (app) return;
  const box = document.getElementById('inst'), ja = document.getElementById('ja'), txt = document.getElementById('txt');
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); // das iPad meldet sich als Mac
  let angebot = null;
  document.getElementById('nein').onclick = () => { box.style.display = 'none'; };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); angebot = e; box.style.display = 'flex'; });
  window.addEventListener('appinstalled', () => { box.style.display = 'none'; });
  ja.onclick = async () => {
    if (angebot) { angebot.prompt(); await angebot.userChoice; angebot = null; box.style.display = 'none'; return; }
    txt.textContent = ios ? 'Teilen-Symbol antippen, dann Zum Home-Bildschirm.' : 'Menü (drei Punkte oben rechts), dann Zum Startbildschirm hinzufügen, dann Installieren.';
    ja.style.display = 'none';
  };
  setTimeout(() => { if (!angebot && (ios || /Android/.test(navigator.userAgent))) box.style.display = 'flex'; }, 4000);
})();
