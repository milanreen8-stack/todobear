// TodoBear: Karten „Listen“ (todo-app-listen) und „Einkauf“ (todo-app-einkauf) für Home Assistant.
// Gebaut mit scripts/build.py nach custom_components/todo_app/frontend/todo-app.js; die Integration lädt die Datei
// auf jeder Seite des Frontends. Ohne eingerichtete Integration zeigen die Karten nur einen Hinweis.

window.customCards = window.customCards || [];
// Version der Karten: scripts/build.py setzt sie aus manifest.json ein (unten links im Menü zu sehen)
const FUE_VERSION = '__TODOBEAR_VERSION__';

// Sprache: Deutsch wie bisher; jede andere HA-Sprache bekommt Englisch (i18n-en.js). Übersetzt wird in der fertigen
// Karte (Text, placeholder, title, aria-label), Daten bleiben unberührt. Bei Deutsch ist die Schicht gar nicht aktiv.
let FUE_LANG = (() => { try { return String(JSON.parse(localStorage.getItem('selectedLanguage') || 'null') || navigator.language || 'de'); } catch (e) { return navigator.language || 'de'; } })().toLowerCase();
const fueDe = () => FUE_LANG.startsWith('de');
const fueLoc = () => (fueDe() ? 'de-DE' : FUE_LANG);
const fueSprache = (hass) => { const l = hass && ((hass.locale && hass.locale.language) || hass.language); if (l) FUE_LANG = String(l).toLowerCase(); };
const FUE_EN_MAP = new Map(Object.entries(FUE_EN));
const fueT = (s) => {
  if (fueDe() || typeof s !== 'string') return s;
  const t = s.trim(); if (!t) return s;
  let r = FUE_EN_MAP.get(t);
  if (r === undefined) {
    for (const [rx, en] of FUE_EN_RX) {
      const m = t.match(rx);
      if (m) { r = typeof en === 'function' ? en(fueT, ...m.slice(1)) : t.replace(rx, en); break; }
    }
  }
  if (r === undefined && t.includes(' · ')) { const x = t.split(' · ').map(fueT).join(' · '); if (x !== t) r = x; }
  if (r === undefined) { const v = t.match(/^([^\p{L}\p{N}\s„"(]{1,2}\s+)(.+)$/u); if (v) { const x = fueT(v[2]); if (x !== v[2]) r = v[1] + x; } }
  return r === undefined ? s : s.replace(t, () => r);
};
/** Ersatz für die Standardliste, wenn es keine gibt (_std in aufgaben/sortieren.js) */
const FUE_OHNE_LISTE = 'Ohne Liste';
/** Name einer Liste zum Zeigen und Weitergeben: Die erste heißt in den Daten immer „Aufgaben“, der Ersatz immer „Ohne Liste“ */
const fueListeT = (n) => (n === 'Aufgaben' || n === FUE_OHNE_LISTE ? fueT(n) : n);
/** Von Hand angelegt hieße eine Liste wie der Ersatz und wäre leer gleich wieder weg */
const fueIstOhne = (n) => n === FUE_OHNE_LISTE || n === fueT(FUE_OHNE_LISTE);
const FUE_I18N_ATTR = ['placeholder', 'title', 'aria-label'];
const fueI18nAttr = (el, a) => { const v = el.getAttribute(a); if (v) { const w = fueT(v); if (w !== v) el.setAttribute(a, w); } };
const fueI18nText = (n) => {
  const p = n.parentNode;
  if (!p || p.isContentEditable || p.nodeName === 'STYLE' || p.nodeName === 'SCRIPT' || p.nodeName === 'TEXTAREA') return;
  const v = fueT(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v;
};
const fueI18nBaum = (n) => {
  if (n.nodeType === 3) { fueI18nText(n); return; }
  if (n.nodeType !== 1 && n.nodeType !== 11) return;
  if (n.nodeType === 1) { if (n.nodeName === 'STYLE' || n.isContentEditable) return; FUE_I18N_ATTR.forEach((a) => fueI18nAttr(n, a)); }
  n.querySelectorAll('[placeholder],[title],[aria-label]').forEach((el) => FUE_I18N_ATTR.forEach((a) => fueI18nAttr(el, a)));
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) fueI18nText(t);
};
const fueI18nRoots = new WeakSet();
const fueI18n = (root) => {
  if (!root || fueDe() || fueI18nRoots.has(root)) return;
  fueI18nRoots.add(root);
  fueI18nBaum(root);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(fueI18nBaum);
      else if (m.type === 'characterData') fueI18nText(m.target);
      else if (m.type === 'attributes') fueI18nAttr(m.target, m.attributeName);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: FUE_I18N_ATTR });
};

