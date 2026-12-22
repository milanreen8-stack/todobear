// Start der App
const schnellArt = new URLSearchParams(location.search).get('schnell');
const offlineStarten = async () => {
  if (live) { live.remove(); live = null; }
  modus = 'karten';
  if (!(await zeigeKarten())) { karte = null; zeigeLeer(); }
  setInterval(pruefen, 3000); window.addEventListener('online', pruefen);
};
const mitStandStarten = async () => {
  modus = 'karten';
  if (!(await zeigeKarten())) { modus = 'live'; karte = null; return false; }
  // Erst malen lassen, dann die HA-Seite laden
  await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 300); });
  const f = zeigeLive(true); setInterval(pruefen, 3000); window.addEventListener('online', pruefen);
  // In den ersten Sekunden öfter nachsehen, ob die Live-Seite so weit ist
  const t0 = Date.now(); const iv = setInterval(() => { if (modus !== 'karten' || Date.now() - t0 > 15000) clearInterval(iv); else pruefen(); }, 200);
  erreichbarMitGeduld().then((da) => {
    if (da) { kartenMerken(); return; }
    // Home Assistant antwortet nicht: Seite verwerfen, pruefen lädt sie neu, sobald es wieder antwortet
    if (modus === 'karten' && live === f && !liveBereit) { f.remove(); live = null; }
  });
  return true;
};
(async () => {
  if (schnellArt) { zeigeSchnell(schnellArt); return; }
  // Gar kein Netz: sofort ohne Home Assistant starten
  if (navigator.onLine === false) { offlineStarten(); return; }
  // Start: gleich die Karten mit dem gemerkten Stand zeigen (wie ohne Netz), die Live-Seite lädt unsichtbar dahinter
  // und übernimmt. Android beendet die App im Hintergrund oft; ohne das bliebe der Bildschirm beim Zurückholen 1 bis
  // 2 s leer, bis die ganze HA-Oberfläche geladen ist.
  if (lies('hassTokens', null) && await mitStandStarten()) return;
  if (startDa) startWartet(); else startZeigen();
  zudecken(zeigeLive(false));
  if (await erreichbarMitGeduld()) kartenMerken(); else offlineStarten();
})();
