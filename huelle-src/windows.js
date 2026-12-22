// Windows-App aus dem früheren Installer: Fenstergröße und -position merken (Chrome tut das für --app-Fenster nicht zuverlässig)
if (WIN && window.top === window) {
  const K = 'fue-fenster'; const ruhe = Date.now() + 2500;
  const jetzt = () => ({ w: window.outerWidth, h: window.outerHeight, x: window.screenX, y: window.screenY });
  const merken = () => { if (Date.now() < ruhe) return; const a = jetzt(); if (a.w < 300 || a.h < 300) return; schreib(K, a); };
  const g = lies(K, null);
  if (g && g.w >= 300 && g.h >= 300) {
    const a = jetzt();
    try {
      if (Math.abs(a.w - g.w) > 4 || Math.abs(a.h - g.h) > 4) window.resizeTo(g.w, g.h);
      if (Math.abs(a.x - g.x) > 4 || Math.abs(a.y - g.y) > 4) window.moveTo(g.x, g.y);
    } catch (e) {}
  }
  let uhr = null; let letzte = jetzt();
  const bald = () => { clearTimeout(uhr); uhr = setTimeout(merken, 600); };
  window.addEventListener('resize', bald);
  setInterval(() => { const a = jetzt(); if (a.x !== letzte.x || a.y !== letzte.y) { letzte = a; bald(); } }, 1500);
  window.addEventListener('pagehide', merken);
}
