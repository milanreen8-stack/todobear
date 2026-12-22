// Hängengebliebenen Zoom von Chrome ausgleichen; läuft vor allem anderen
// Chrome auf Android vergrößert Seiten auf einem externen Monitor unsichtbar auf 120 % und nimmt das auf dem Handy
// nicht zurück, bis Chrome beendet wird (issues.chromium.org/issues/592297837). Dann ist das Fenster in
// CSS-Pixeln um den Faktor 1,2 schmaler als outerWidth, und der Maßstab der Seite gleicht es hier aus. Nur auf
// kleinen Bildschirmen: auf dem Monitor sind die 120 % gewollt.
(() => {
  const HAENGT = 1.2; const meta = document.querySelector('meta[name="viewport"]'); const normal = meta.content;
  let skala = 1; let uhr = 0;
  const pruefen = () => {
    const handy = navigator.maxTouchPoints > 0 && !/iPhone|iPad|Macintosh/.test(navigator.userAgent) && Math.min(screen.width, screen.height) < 600;
    const zoom = window.outerWidth / (window.innerWidth * skala);
    // Beim Drehen und beim Wechsel des Bildschirms passen die Werte kurz nicht zusammen: dann nichts ändern
    const neu = !handy || Math.abs(zoom - 1) < 0.03 ? 1 : Math.abs(zoom - HAENGT) < 0.03 ? 1 / HAENGT : skala;
    if (neu === skala) return;
    skala = neu;
    meta.content = neu === 1 ? normal : normal.replace(/-scale=1\b/g, `-scale=${neu}`);
  };
  const bald = () => { pruefen(); clearTimeout(uhr); uhr = setTimeout(pruefen, 300); };
  window.addEventListener('resize', bald);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) bald(); });
  bald();
})();
