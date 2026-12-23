// Nach dem Zurückholen und bei neuer Version: unsichtbar neu laden und tauschen
// Nach dem Zurückholen verbindet HA die Seite selbst wieder (die Karten holen dann den neuen Stand). Neu geladen
// wird nur, wenn es nötig ist, und nie so, dass man HAs Startbildschirm sieht:
// - Neue TodoBear-Version auf dem Server (Adresse der Karten in den Panels von HA geändert): neue Seite unsichtbar
//   hinter der sichtbaren laden und tauschen, sobald sie live ist und die sichtbare so dasteht, wie die neue sie
//   zeigen wird (nichts offen, nicht gerollt, kein Fokus, 4 s nicht berührt). Sonst nach 60 s verwerfen und später
//   wieder versuchen, spätestens beim nächsten Zurückholen.
// - Nach über 30 min im Hintergrund: neue Fassung dieser Hülle installiert, oder die Seite hängt (20 s nach dem
//   Zurückholen noch nicht wieder verbunden, obwohl HA zweimal antwortet): ganz neu laden, die Abdeckung (zudecken)
//   verbirgt den Startbildschirm.
const wieFrisch = (f) => {
  const d = haDoc(f); if (!d || Date.now() - beruehrt < 4000 || tippt(d)) return false;
  const pr = (tief(d, 'todo-app-panel') || {}).shadowRoot; if (!pr) return false;
  const inhalt = pr.querySelector('.inhalt');
  if ((inhalt && inhalt.scrollTop > 0) || (d.scrollingElement && d.scrollingElement.scrollTop > 0)) return false;
  const k = pr.querySelector('todo-app-listen');
  return !!(k && k.wieFrisch && k.wieFrisch());
};
let neu = null; let neuSeit = 0; let neuBereit = 0; let neuSicht = ''; let neuNicht = 0;
let vornSeit = 0; let haengtAb = 0; let haengtMal = 0;
const verwerfen = (pause) => { if (neu) { neu.remove(); neu = null; } neuBereit = 0; if (pause) neuNicht = Date.now() + pause; };
const auffrischen = () => {
  const f = document.createElement('iframe'); f.id = 'neu'; f.src = ZIEL; f.title = 'TodoBear'; f.allow = live.allow; f.tabIndex = -1;
  f.setAttribute('aria-hidden', 'true');
  beobachten(f); document.body.insertBefore(f, live);
  neu = f; neuSeit = Date.now(); neuBereit = 0; neuSicht = sichtSchluessel();
};
const tauschen = () => {
  const alt = live; live = neu; neu = null; neuBereit = 0;
  live.id = 'live'; live.removeAttribute('aria-hidden'); live.removeAttribute('tabindex');
  liveBereit = true; liveSeit = Date.now();
  alt.remove(); hoehe();
};
const wache = async () => {
  if (modus !== 'live' || !live || document.visibilityState === 'hidden') return;
  const m = modulUrl(live); if (m && !live.__modul) live.__modul = m;
  if (neu) {
    // Etwas wartet auf den Abgleich: verwerfen, sonst gleichen beide Seiten zugleich ab
    if (lies(QK, []).length) { verwerfen(60000); return; }
    if (Date.now() - neuSeit > 60000) { verwerfen(5 * 60000); return; }
    if (sichtSchluessel() !== neuSicht) { neuSicht = sichtSchluessel(); neuBereit = 0; neuSeit = Date.now(); neu.src = ZIEL; return; }
    if (neuBereit && Date.now() - neuBereit > 1500 && seiteFertig(neu) && wieFrisch(live)) tauschen();
    return;
  }
  if (m && live.__modul && m !== live.__modul && Date.now() > neuNicht && !lies(QK, []).length && verbundenLive(live)) { auffrischen(); return; }
  if (haengtAb && Date.now() > haengtAb) {
    if (verbundenLive(live) || anmeldung(live) || Date.now() - vornSeit > 180000) { haengtAb = 0; haengtMal = 0; return; }
    if (Date.now() - beruehrt < 4000 || tippt(haDoc(live))) return;
    haengtAb = Date.now() + 5000;
    if (!(await erreichbar(2500))) { haengtMal = 0; return; }
    if (++haengtMal >= 2 && modus === 'live' && !verbundenLive(live) && document.visibilityState === 'visible') location.reload();
  }
};
setInterval(wache, 1000);
// Wartet etwas auf den Abgleich, gleich verwerfen (nicht erst bei der nächsten Runde)
window.addEventListener('storage', (e) => { if (e.key === QK && neu && lies(QK, []).length) verwerfen(60000); });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') { window.__weg = Date.now(); verwerfen(); return; }
  vornSeit = Date.now(); neuNicht = 0;
  if (Date.now() - (window.__weg || 0) <= 30 * 60 * 1000 || schnellArt) return;
  window.__weg = Date.now();
  if (modus === 'karten') { pruefen(); return; }
  haengtAb = Date.now() + 20000; haengtMal = 0;
  if (neueHuelle && await erreichbar(2500)) location.reload();
});
