// Fenster der To-Do-App am Desktop (Chrome/Edge mit --app, siehe ToDo-installieren.cmd): Größe und Position merken
// und beim Öffnen wiederherstellen; Chrome tut das für --app-Fenster nicht zuverlässig. Nur im eigenen App-Fenster
// (kein Tab, kein iframe, Maus/Trackpad), gespeichert im localStorage des App-Profils. Liegt die Position auf einem
// fehlenden Bildschirm, rückt der Browser das Fenster selbst auf einen sichtbaren.
const fueFenster = () => {
  if (window.__fueFenster) return;
  window.__fueFenster = true;
  const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  const app = mm('(display-mode: standalone)') || mm('(display-mode: minimal-ui)') || (window.toolbar && window.toolbar.visible === false);
  if (!app || !mm('(pointer: fine)') || window.top !== window) return;
  const K = 'fue-fenster';
  const ruhe = Date.now() + 2500;
  const jetzt = () => ({ w: window.outerWidth, h: window.outerHeight, x: window.screenX, y: window.screenY });
  const merken = () => {
    if (Date.now() < ruhe) return;
    const a = jetzt(); if (a.w < 300 || a.h < 300) return;
    try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) { /* egal */ }
  };
  let g = null; try { g = JSON.parse(localStorage.getItem(K)); } catch (e) { /* egal */ }
  if (g && g.w >= 300 && g.h >= 300) {
    const a = jetzt();
    try {
      if (Math.abs(a.w - g.w) > 4 || Math.abs(a.h - g.h) > 4) window.resizeTo(g.w, g.h);
      if (Math.abs(a.x - g.x) > 4 || Math.abs(a.y - g.y) > 4) window.moveTo(g.x, g.y);
    } catch (e) { /* Browser lässt es nicht zu */ }
  }
  let uhr = null; let letzte = jetzt();
  const bald = () => { clearTimeout(uhr); uhr = setTimeout(merken, 600); };
  window.addEventListener('resize', bald);
  setInterval(() => { const a = jetzt(); if (a.x !== letzte.x || a.y !== letzte.y) { letzte = a; bald(); } }, 1500);
  window.addEventListener('pagehide', merken);
};
