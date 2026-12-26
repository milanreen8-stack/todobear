// Gemerkter Stand und Warteschlange, gemeinsam mit den Karten (daten/offline.js)
const QK = 'fue-off-queue', IK = 'fue-off-items', CK = 'fue-off-cfg', HK = 'fue-off-hass';
const lies = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
// Nicht (mehr) angemeldet: den gemerkten Stand der Listen löschen (Schlüssel wie PERSOENLICH in todo-app.js). Wartende
// Änderungen bleiben in der Warteschlange, bis sich derselbe Nutzer wieder anmeldet; bei einem anderen löschen sie die Karten.
const angemeldet = () => !!(lies('hassTokens', null) || {}).refresh_token;
const vergessen = () => { try { [IK, CK, HK, 'fue-off-uids', 'fue-listen-sicht', 'fue-listen-zu', 'fue-einkauf-tab', 'fue-einkauf-tab-haus', 'fue-statistik'].forEach((k) => localStorage.removeItem(k)); } catch (e) {} };
if (!angemeldet()) vergessen();
const heute = () => { const j = new Date(); return j.getFullYear() + '-' + String(j.getMonth() + 1).padStart(2, '0') + '-' + String(j.getDate()).padStart(2, '0'); };
// Standardliste (wie _std in aufgaben/sortieren.js, aus dem letzten Stand), für Schnell-Hinzufügen. „Haus / “ ist eine leere Gruppe, keine Liste
const ersteListe = (ent) => {
  const mk = (((lies(IK, {})[ent]) || {}).items || []).find((i) => i.summary === '⚙ Listen');
  try {
    const l = JSON.parse((mk && mk.description) || '[]').filter((x) => typeof x === 'string' && !x.endsWith(' / ')); const w = (lies('fue-listen-sortierung', {}) || {})[''];
    if (l.length) return l.includes(w) ? w : l.includes('Aufgaben') ? 'Aufgaben' : l[0];
  } catch (e) {}
  return 'Aufgaben';
};
// Gleiche Warteschlange wie die Karten (fueOffline): neue Einträge, die beim Wiederverbinden gesendet werden
const einreihen = (d) => {
  const q = lies(QK, []); const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  q.push({ id, s: 'add_item', d, t: Date.now(), tmp: 'off-' + id }); return schreib(QK, q);
};
