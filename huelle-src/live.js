// Live-Seite laden, abdecken bis sie fertig ist
const decke = document.getElementById('decke'); let deckeUhr = null;
const aufdecken = () => { clearInterval(deckeUhr); deckeUhr = null; decke.style.display = 'none'; };
const zudecken = (f, vorher) => {
  clearInterval(deckeUhr); decke.style.display = 'block'; const t0 = Date.now();
  // Spätestens nach 8 s trotzdem zeigen: dann sieht man, dass HA noch lädt, oder HAs Fehlermeldung
  deckeUhr = setInterval(() => { if (live !== f || modus !== 'live' || seiteFertig(f, vorher) || Date.now() - t0 > 8000) { aufdecken(); if (live === f && modus === 'live') startAuf(f); } }, 50);
};
// Berührungen in der HA-Seite zählen wie Berührungen hier (beruehrt). Lädt die sichtbare Seite sich selbst neu,
// wieder abdecken, bis die neue fertig ist.
const beobachten = (f) => f.addEventListener('load', () => {
  f.__modul = '';
  // HA hat die Sitzung verworfen und verlangt eine neue Anmeldung: löschen und die Anmeldung gleich zeigen
  if (anmeldung(f) && !angemeldet()) { vergessen(); if (f === live && modus === 'karten') uebernehmen(true, true); }
  try {
    const w = f.contentWindow;
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => w.addEventListener(t, () => { beruehrt = Date.now(); }, { capture: true, passive: true }));
    w.addEventListener('pagehide', () => { if (f === live && f.isConnected && modus === 'live') { zudecken(f, haDoc(f)); startZeigen(); } });
  } catch (e) {}
});
const zeigeLive = (versteckt) => {
  // Ohne gemerkten Stand hat noch niemand die Angaben aus der Adresse genommen: Neuladen soll nicht wieder dorthin springen
  if (LINK && /[?&](liste|einkauf|statistik)=/.test(location.search)) try { history.replaceState(history.state, '', location.pathname); } catch (e) {}
  const f = document.createElement('iframe'); f.id = 'live'; f.src = ZIEL + LINK; f.title = 'TodoBear'; f.allow = 'clipboard-write; screen-wake-lock';
  if (versteckt) f.setAttribute('aria-hidden', 'true');
  beobachten(f);
  document.body.insertBefore(f, document.body.firstChild); live = f; liveBereit = false; liveSeit = Date.now(); hoehe();
  return f;
};
