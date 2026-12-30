// Warteschlange der Offline-Änderungen (fueOffline in frontend-src/daten/offline.js): Nichts geht verloren, wenn Home
// Assistant noch startet, ein Aufruf scheitert oder der Speicher des Browsers voll ist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = (f) => readFileSync(new URL(`../../frontend-src/${f}`, import.meta.url), 'utf8');
const code = lies('daten/abgleich.js') + lies('daten/offline.js');
const EK = 'todo.einkauf'; const HI = 'todo.historie';
const fehler = (code2) => Object.assign(new Error(code2), { code: code2 });

// Browser und Home Assistant im Kleinen: ha.state, ha.listen (uid, summary, description), ha.kaputt (Fehler je Dienst)
const aufbau = ({ max = Infinity, daten = {}, locks } = {}) => {
  const uhren = []; const hinweise = []; const rufe = []; let n = 0;
  const ls = { getItem: (k) => daten[k] ?? null, removeItem: (k) => { delete daten[k]; }, setItem: (k, v) => { const rest = Object.entries(daten).reduce((s, [a, b]) => s + (a === k ? 0 : b.length), 0); if (rest + v.length > ls.max) throw new Error('voll'); daten[k] = v; }, max };
  const window = { addEventListener() {}, dispatchEvent: () => true, __fueNetzZiel: (x) => { if (x) hinweise.push(x.text); } }; window.parent = window;
  const ha = { state: 'RUNNING', listen: { [EK]: [], [HI]: [] }, kaputt: {} };
  const hoerer = {}; const conn = { connected: true, addEventListener(t2, f) { hoerer[t2] = f; } };
  const hass = {
    connection: conn, states: {},
    callWS: async (m) => {
      if (m.type === 'get_config') return { state: ha.state };
      if (!ha.listen[m.entity_id]) throw fehler('not_found');
      if (m.type === 'todo/item/list') return { items: ha.listen[m.entity_id].map((i) => ({ ...i })) };
      rufe.push(m.type); return null;
    },
    callService: async (dom, s, d) => {
      rufe.push(s);
      if (ha.kaputt[s]) throw ha.kaputt[s];
      const l = ha.listen[d.entity_id]; if (!l) return; // HA meldet eine fehlende Liste nicht
      if (s === 'add_item') l.push({ uid: `u${++n}`, summary: d.item, description: d.description || '' });
      if (s === 'update_item') { const i = l.find((x) => x.uid === d.item); if (!i) throw fehler('service_validation_error'); if ('description' in d) i.description = d.description; if (d.status) i.status = d.status; }
      if (s === 'remove_item') [].concat(d.item).forEach((u) => l.splice(l.findIndex((x) => x.uid === u), 1));
      if (ha.danach) { const f = ha.danach; ha.danach = null; f(); }
    },
  };
  const off = new Function('localStorage', 'window', 'document', 'navigator', 'location', 'CustomEvent', 'setTimeout', 'clearTimeout', 'fueNetzGrund', 'fueT', 'fueAppSeite', `${code}; return fueOffline;`)(
    ls, window, { visibilityState: 'visible', addEventListener() {} }, { onLine: true, locks }, { origin: '' }, class {}, (f, ms) => uhren.push({ f, ms }), (i) => { if (i) uhren[i - 1] = null; }, async () => ({ kurz: '', lang: '' }), (x) => x, () => false,
  );
  off.konfig({ einkauf: EK, historie: HI });
  const schlange = () => JSON.parse(daten['fue-off-queue'] || '[]');
  // Wartet ein neuer Versuch (Uhr mit leeren)?
  const geplant = () => uhren.some((u) => u && u.f === off.leeren);
  return { uhren, daten, hoerer, off, ha, conn, hass, ls, schlange, hinweise, rufe, geplant, namen: (e = EK) => ha.listen[e].map((i) => i.summary) };
};
const offlineDann = async (a, ...ops) => { a.conn.connected = false; for (const [s, d] of ops) await a.off.svc(a.hass, 'todo', s, { entity_id: EK, ...d }); a.conn.connected = true; };

test('HA startet noch: Änderungen bleiben stehen und kommen später an', async () => {
  const a = aufbau(); await offlineDann(a, ['add_item', { item: 'Milch' }], ['add_item', { item: 'Brot' }]);
  a.ha.state = 'STARTING'; const l = a.ha.listen; a.ha.listen = {};
  await a.off.leeren();
  assert.equal(a.schlange().length, 2); assert.equal(a.rufe.length, 0); assert.ok(a.geplant());
  a.ha.state = 'RUNNING'; a.ha.listen = l; await a.off.leeren();
  assert.equal(a.schlange().length, 0); assert.deepEqual(a.namen(), ['Milch', 'Brot']);
});

test('Liste fehlt, obwohl HA läuft: warten statt verwerfen', async () => {
  const a = aufbau(); await offlineDann(a, ['add_item', { item: 'Milch' }]);
  a.ha.listen = {}; await a.off.leeren();
  assert.equal(a.schlange().length, 1); assert.ok(a.geplant());
});

test('nicht verfügbare Liste ist leer, ihre Einträge gelten nicht als gelöscht', async () => {
  const a = aufbau(); await offlineDann(a, ['remove_item', { item: 'x1' }]);
  a.hass.states[EK] = { state: 'unavailable' }; await a.off.leeren();
  assert.equal(a.schlange().length, 1);
});

test('Fehler beim Speichern in HA: Reihenfolge bleibt, nichts doppelt', async () => {
  const a = aufbau(); await offlineDann(a, ['add_item', { item: 'Milch' }], ['add_item', { item: 'Brot' }]);
  a.ha.kaputt.add_item = fehler('home_assistant_error'); await a.off.leeren();
  assert.equal(a.schlange().length, 2);
  a.ha.kaputt = {}; await a.off.leeren(); assert.deepEqual(a.namen(), ['Milch', 'Brot']);
});

test('Verbindung bricht nach dem Anlegen ab: kein zweiter Eintrag, spätere Änderung trifft ihn', async () => {
  const a = aufbau(); await offlineDann(a, ['add_item', { item: 'Milch' }]);
  const id = a.schlange()[0].tmp; await offlineDann(a, ['update_item', { item: id, description: 'neu' }]);
  a.ha.danach = () => { a.conn.connected = false; throw fehler('weg'); };
  await a.off.leeren(); assert.equal(a.schlange().length, 2);
  a.conn.connected = true; await a.off.leeren();
  assert.deepEqual(a.namen(), ['Milch']); assert.equal(a.ha.listen[EK][0].description, 'neu'); assert.equal(a.schlange().length, 0);
});

test('inzwischen gelöschter Eintrag: Änderung fällt weg, der Rest kommt an', async () => {
  const a = aufbau(); await offlineDann(a, ['update_item', { item: 'weg', description: 'x' }], ['add_item', { item: 'Brot' }]);
  await a.off.leeren(); assert.equal(a.schlange().length, 0); assert.deepEqual(a.namen(), ['Brot']);
});

test('von HA als ungültig abgelehnt: fällt mit Hinweis weg und hält den Rest nicht auf', async () => {
  const a = aufbau(); a.ha.listen[EK].push({ uid: 'x1', summary: 'Ei' });
  await offlineDann(a, ['update_item', { item: 'x1', due_date: 'quatsch' }], ['add_item', { item: 'Brot' }]);
  a.ha.kaputt.update_item = fehler('invalid_format'); await a.off.leeren();
  assert.equal(a.schlange().length, 0); assert.deepEqual(a.namen(), ['Ei', 'Brot']);
  assert.ok(a.hinweise.includes('Eine Änderung wurde von Home Assistant abgelehnt'));
});

test('Änderung mit Verbindung, während HA startet: wartet', async () => {
  const a = aufbau(); a.ha.state = 'STARTING'; a.ha.kaputt.add_item = fehler('not_found');
  await a.off.svc(a.hass, 'todo', 'add_item', { entity_id: EK, item: 'Milch' });
  assert.equal(a.schlange().length, 1); assert.ok(a.geplant());
  // Die Oberfläche weiß es schon: gar nicht erst senden
  const b = aufbau(); b.ha.state = 'STARTING'; b.hass.config = { state: 'STARTING' };
  await b.off.svc(b.hass, 'todo', 'add_item', { entity_id: EK, item: 'Milch' });
  assert.equal(b.schlange().length, 1); assert.equal(b.rufe.length, 0);
});

test('Fehler mit laufendem HA geht weiter an die Karte', async () => {
  const a = aufbau(); a.ha.kaputt.add_item = fehler('home_assistant_error');
  await assert.rejects(a.off.svc(a.hass, 'todo', 'add_item', { entity_id: EK, item: 'Milch' }));
  assert.equal(a.schlange().length, 0);
});

test('Speicher voll: erst weicht die Historie, dann gibt es einen Hinweis und einen Fehler', async () => {
  const a = aufbau(); a.off.speichern(HI, [{ uid: 'h', summary: 'x'.repeat(2000) }]); a.off.speichern(EK, [{ uid: 'e', summary: 'Ei' }]);
  a.ls.max = 2300; await offlineDann(a, ['add_item', { item: 'Milch '.repeat(30) }]);
  assert.equal(a.schlange().length, 1); assert.deepEqual(a.off.sicht(EK).length, 2);
  a.ls.max = 0; a.conn.connected = false;
  await assert.rejects(a.off.svc(a.hass, 'todo', 'add_item', { entity_id: EK, item: 'Brot' }));
  assert.equal(a.schlange().length, 1); assert.ok(a.hinweise.includes('Speicher voll, Änderung nicht gespeichert'));
});

test('anderer Nutzer im selben Browser: Stand und wartende Änderungen des vorigen sind weg', async () => {
  const a = aufbau(); a.hass.user = { id: 'anna' }; await offlineDann(a, ['add_item', { item: 'Geheim' }]);
  a.off.speichern(EK, [{ uid: 'e', summary: 'Ei' }]);
  const b = aufbau({ daten: a.daten }); b.hass.user = { id: 'ben' }; b.off.anmelden(b.hass); await b.off.leeren();
  assert.equal(b.schlange().length, 0); assert.equal(b.rufe.length, 0); assert.equal(b.daten['fue-off-items'], undefined);
});

test('Sitzung beendet: Stand gelöscht, wartende Änderungen kommen nach neuer Anmeldung an', async () => {
  const a = aufbau(); a.hass.user = { id: 'anna' }; await offlineDann(a, ['add_item', { item: 'Milch' }]);
  a.off.speichern(EK, [{ uid: 'e', summary: 'Ei' }]);
  a.hoerer['reconnect-error'](a.conn, 1); assert.ok(a.daten['fue-off-items']);
  a.hoerer['reconnect-error'](a.conn, 2); assert.equal(a.daten['fue-off-items'], undefined);
  const b = aufbau({ daten: a.daten }); b.hass.user = { id: 'anna' }; b.off.anmelden(b.hass); await b.off.leeren();
  assert.deepEqual(b.namen(), ['Milch']);
});

test('erledigte Aufgabe zieht in eine andere Liste um und bleibt erledigt, auch ohne Netz', async () => {
  const a = aufbau(); a.ha.listen[EK].push({ uid: 'alt', summary: 'Steuer', description: '', status: 'completed' });
  a.conn.connected = false;
  await a.off.umzug(a.hass, EK, 'alt', HI, { item: 'Steuer', description: 'x' }, true);
  assert.deepEqual(a.off.sicht(HI).map((i) => [i.summary, i.status]), [['Steuer', 'completed']]);
  a.conn.connected = true; await a.off.leeren();
  assert.deepEqual(a.namen(), []); assert.equal(a.schlange().length, 0);
  assert.deepEqual(a.ha.listen[HI].map((i) => [i.summary, i.description, i.status]), [['Steuer', 'x', 'completed']]);
});

test('lehnt HA das Anlegen beim Umzug ab, bleibt die alte Aufgabe stehen', async () => {
  const a = aufbau(); a.ha.listen[EK].push({ uid: 'alt', summary: 'Steuer', description: '', status: 'completed' });
  a.conn.connected = false; await a.off.umzug(a.hass, EK, 'alt', HI, { item: 'Steuer' }, true); a.conn.connected = true;
  a.ha.kaputt.add_item = fehler('invalid_format'); await a.off.leeren();
  assert.deepEqual(a.namen(), ['Steuer']); assert.equal(a.ha.listen[HI].length, 0); assert.equal(a.schlange().length, 0);
});

test('offene Aufgabe umziehen: Die alte bleibt, solange die neue nicht angekommen ist', async () => {
  const neu = () => { const a = aufbau(); a.ha.listen[EK].push({ uid: 'alt', summary: 'Steuer', description: '' }); a.hass.states = { [EK]: { state: '1' }, [HI]: { state: '0' } }; return a; };
  const ohneNetz = async (a) => { a.conn.connected = false; await a.off.umzug(a.hass, EK, 'alt', HI, { item: 'Steuer' }); a.conn.connected = true; };
  // Mit Netz und ohne
  let a = neu(); await a.off.umzug(a.hass, EK, 'alt', HI, { item: 'Steuer' });
  assert.deepEqual([a.namen(), a.namen(HI)], [[], ['Steuer']]);
  a = neu(); await ohneNetz(a); assert.deepEqual([a.off.sicht(HI).length, a.schlange().length], [1, 2]);
  await a.off.leeren(); assert.deepEqual([a.namen(), a.namen(HI)], [[], ['Steuer']]);
  // HA lehnt das Anlegen ab
  a = neu(); await ohneNetz(a); a.ha.kaputt.add_item = fehler('invalid_format'); await a.off.leeren();
  assert.deepEqual([a.namen(), a.schlange().length], [['Steuer'], 0]);
  a = neu(); a.ha.kaputt.add_item = fehler('home_assistant_error');
  await assert.rejects(a.off.umzug(a.hass, EK, 'alt', HI, { item: 'Steuer' })); assert.deepEqual(a.namen(), ['Steuer']);
  // Die andere Liste fehlt länger als einen Tag
  a = neu(); await ohneNetz(a); delete a.ha.listen[HI];
  a.daten['fue-off-queue'] = JSON.stringify(a.schlange().map((o) => ({ ...o, t: o.t - 9e7 })));
  for (let i = 0; i < 8; i++) await a.off.leeren();
  assert.deepEqual([a.namen(), a.schlange().length], [['Steuer'], 0]);
  // Nur gerade nicht verfügbar: HA meldet keinen Fehler und legt nichts an
  a = neu(); a.hass.states[HI].state = 'unavailable'; await a.off.umzug(a.hass, EK, 'alt', HI, { item: 'Steuer' });
  while (!a.geplant()) await a.off.leeren();
  assert.deepEqual([a.namen(), a.schlange().length], [['Steuer'], 2]);
  a.hass.states[HI].state = '0'; await a.off.leeren(); assert.deepEqual([a.namen(), a.namen(HI)], [[], ['Steuer']]);
  // Im Einkauf angekommen und dort gleich mit einem gleichen Artikel zusammengelegt
  a = neu(); a.off.konfig({ einkauf: HI }); await ohneNetz(a); a.ha.danach = () => { a.ha.listen[HI] = []; }; await a.off.leeren();
  assert.deepEqual([a.namen(), a.schlange().length], [[], 0]);
});

test('Marke „wartet“ und „Sync“ erst nach 5 s oder wenn „Offline“ steht', async () => {
  const echt = Date.now; let jetzt = echt(); Date.now = () => jetzt;
  try {
    const a = aufbau(); a.off.speichern(EK, [{ uid: 'x1', summary: 'Milch', description: '' }]);
    a.ha.state = 'STARTING'; a.conn.connected = false;
    await a.off.svc(a.hass, 'todo', 'update_item', { entity_id: EK, item: 'x1', status: 'completed' });
    const it = () => a.off.sicht(EK)[0];
    assert.equal(it().status, 'completed'); assert.equal(it().wartet, 1); assert.equal(it().haengt, undefined);
    // Wieder verbunden, aber noch nicht angekommen: erst still, nach 5 s sichtbar
    a.conn.connected = true; await a.off.leeren();
    assert.deepEqual(a.hinweise, []);
    jetzt += 5100; assert.equal(it().haengt, 1); await a.off.leeren();
    assert.ok(a.hinweise.includes('Sync · 1'));
    // Mit „Offline“ gilt es sofort, auch für eine ganz neue Änderung
    a.conn.connected = false; a.off.hinweis('x', 0); jetzt += 5100; a.off.hinweis('x', 0);
    await a.off.svc(a.hass, 'todo', 'add_item', { entity_id: EK, item: 'Brot' });
    assert.equal(a.off.sicht(EK).find((i) => i.summary === 'Brot').haengt, 1);
  } finally { Date.now = echt; }
});

test('zwei offene Fenster: Ein offline angelegter Eintrag kommt nur einmal an', async () => {
  let ende = Promise.resolve(); // Web Locks im Kleinen: einer nach dem anderen
  const locks = { request: (_name, f) => { const r = ende.then(f); ende = r.catch(() => {}); return r; } };
  const a = aufbau({ locks }); await offlineDann(a, ['add_item', { item: 'Milch' }], ['add_item', { item: 'Brot' }]);
  const b = aufbau({ locks, daten: a.daten }); b.off.anmelden(a.hass);
  await Promise.all([a.off.leeren(), b.off.leeren()]);
  assert.deepEqual(a.namen(), ['Milch', 'Brot']); assert.equal(a.schlange().length, 0);
});

test('Einkauf: Verbindung bricht ab, nachdem HA den Artikel angenommen und eingeordnet hat: nicht noch einmal senden', async () => {
  const a = aufbau(); await offlineDann(a, ['add_item', { item: '2 Butter bei Rewe' }]);
  const echt = a.hass.callService; a.hass.callService = async (...x) => { await echt(...x); a.conn.connected = false; throw new Error('weg'); };
  await a.off.leeren(); assert.equal(a.schlange().length, 1);
  Object.assign(a.ha.listen[EK][0], { summary: 'Butter · 2× · Rewe', description: '⚙ {"n":"Butter","q":"2×","l":"Rewe"}' });
  a.hass.callService = echt; a.conn.connected = true; await a.off.leeren();
  assert.deepEqual(a.namen(), ['Butter · 2× · Rewe']); assert.equal(a.schlange().length, 0);
});

// Verbindung bricht genau dann ab, wenn HA den nächsten Aufruf schon ausgeführt hat, die Antwort aber nie ankommt
const antwortWeg = (a) => { const echt = a.hass.callService; a.hass.callService = async (...x) => { a.hass.callService = echt; await echt(...x); a.conn.connected = false; throw new Error('weg'); }; };
const alle = (a) => [...a.namen(EK).map((n) => `E:${n}`), ...a.namen(HI).map((n) => `H:${n}`)];
const uid = (a, name, e = EK) => a.off.sicht(e).find((i) => i.summary === name).uid;
const sehen = (a) => [EK, HI].forEach((e) => a.off.speichern(e, a.ha.listen[e].map((i) => ({ ...i }))));

test('Antwort auf einen neuen Eintrag geht verloren: er kommt nicht doppelt, ein gleicher von jemand anderem zählt nicht', async () => {
  const c = (x) => `⚙ {"c":"${x}"}`;
  for (const angekommen of [true, false]) {
    const a = aufbau(); sehen(a);
    if (angekommen) antwortWeg(a); else { const echt = a.hass.callService; a.hass.callService = async () => { a.hass.callService = echt; a.conn.connected = false; throw new Error('weg'); }; }
    await a.off.svc(a.hass, 'todo', 'add_item', { entity_id: EK, item: 'Müll', description: c('ich') });
    a.ha.listen[EK].push({ uid: 'x1', summary: 'Müll', description: c('andere') });
    a.conn.connected = true; await a.off.leeren();
    assert.deepEqual(a.ha.listen[EK].map((i) => i.description).sort(), [c('andere'), c('ich')]); assert.equal(a.schlange().length, 0);
  }
});

test('Offline zweimal verschoben oder verschoben und gelöscht: das Original bleibt nicht liegen', async () => {
  for (const [dann, soll] of [['zurück', ['E:Müll']], ['weg', []]]) {
    const a = aufbau(); a.ha.listen[EK].push({ uid: 'x1', summary: 'Müll', description: '' }); sehen(a); a.conn.connected = false;
    await a.off.umzug(a.hass, EK, 'x1', HI, { item: 'Müll' });
    if (dann === 'weg') await a.off.svc(a.hass, 'todo', 'remove_item', { entity_id: HI, item: uid(a, 'Müll', HI) });
    else await a.off.umzug(a.hass, HI, uid(a, 'Müll', HI), EK, { item: 'Müll' });
    a.conn.connected = true; await a.off.leeren();
    assert.deepEqual(alle(a), soll); assert.equal(a.schlange().length, 0);
  }
});

test('Verschieben: Antwort geht verloren, danach weiter verschoben: genau einmal da', async () => {
  const a = aufbau(); a.ha.listen[EK].push({ uid: 'x1', summary: 'Müll', description: '' }); a.hass.states = { [EK]: { state: '1' }, [HI]: { state: '0' } }; sehen(a); antwortWeg(a);
  await a.off.umzug(a.hass, EK, 'x1', HI, { item: 'Müll' });
  await a.off.umzug(a.hass, HI, uid(a, 'Müll', HI), EK, { item: 'Müll' });
  a.conn.connected = true; await a.off.leeren();
  assert.deepEqual(alle(a), ['E:Müll']); assert.equal(a.schlange().length, 0);
});

test('Offline verschoben, inzwischen von jemand anderem gelöscht: kommt nicht zurück; fehlt die alte Liste, geht nichts verloren', async () => {
  for (const fehlt of [false, true]) {
    const a = aufbau(); a.ha.listen[EK].push({ uid: 'x1', summary: 'Müll', description: '' }); sehen(a); a.conn.connected = false;
    a.hass.states = { [EK]: { state: fehlt ? 'unavailable' : '0' }, [HI]: { state: '0' } };
    await a.off.umzug(a.hass, EK, 'x1', HI, { item: 'Müll' });
    a.ha.listen[EK] = []; a.conn.connected = true; await a.off.leeren();
    assert.deepEqual(a.namen(HI), fehlt ? ['Müll'] : []);
  }
});

test('Lange gewartete Änderung an einer Aufgabe sagt HA vorher ihren Zeitpunkt, im Einkauf und sofort gesendet nicht', async () => {
  const AK = 'todo.aufgaben'; const zeiten = [];
  const a = aufbau(); a.ha.listen[AK] = [{ uid: 'x1', summary: 'Hotel', description: '' }];
  const ws = a.hass.callWS; a.hass.callWS = async (m) => { if (m.type === 'todo_app/changed_at') zeiten.push([m.entity_id, m.item, m.at]); return ws(m); };
  a.conn.connected = false;
  await a.off.svc(a.hass, 'todo', 'update_item', { entity_id: AK, item: 'x1', status: 'completed' });
  await a.off.svc(a.hass, 'todo', 'add_item', { entity_id: AK, item: 'Koffer' });
  await a.off.svc(a.hass, 'todo', 'add_item', { entity_id: EK, item: 'Milch' });
  const alt = Date.now() - 600000; const q = a.schlange().map((o) => ({ ...o, t: alt })); a.daten['fue-off-queue'] = JSON.stringify(q);
  a.conn.connected = true; await a.off.leeren();
  const at = new Date(alt).toISOString();
  assert.deepEqual(zeiten, [[AK, 'x1', at], [AK, 'Koffer', at]]); assert.equal(a.schlange().length, 0);
  assert.deepEqual(a.rufe.slice(0, 2), ['todo_app/changed_at', 'update_item']);
  await offlineDann(a, ['add_item', { item: 'Brot', entity_id: AK }]); await a.off.leeren();
  assert.equal(zeiten.length, 2); assert.deepEqual(a.namen(AK), ['Hotel', 'Koffer', 'Brot']);
});

test('Nur Mitgeändertes (still) wird gepuffert und übertragen, trägt aber keine Marke; gezählt werden Einträge', async () => {
  const a = aufbau(); const l = ['x1', 'x2', 'x3'].map((uid) => ({ uid, summary: uid, description: '' }));
  a.ha.listen[EK] = l.map((i) => ({ ...i })); a.off.speichern(EK, l); const echt = Date.now; let jetzt = echt(); Date.now = () => jetzt;
  try {
    a.conn.connected = false; a.off.anmelden(a.hass); jetzt += 5100; a.off.hinweis('x', 0); // „Offline“ steht
    const aendern = (item, d, x) => a.off.svc(a.hass, 'todo', 'update_item', { entity_id: EK, item, description: d }, x);
    const marken = () => a.off.sicht(EK).filter((i) => i.haengt).map((i) => i.uid); const zuletzt = () => a.hinweise.at(-1);
    await aendern('x1', 'a'); await aendern('x2', 'b', { still: 1 }); await aendern('x3', 'c', { still: 1 });
    assert.deepEqual(marken(), ['x1']); assert.match(zuletzt(), / 1 wartet$/); assert.equal(a.schlange().length, 3);
    await aendern('x1', 'd'); assert.match(zuletzt(), / 1 wartet$/, 'zweite Änderung am selben Eintrag');
    await aendern('x2', 'e'); assert.deepEqual(marken(), ['x1', 'x2']); assert.match(zuletzt(), / 2 wartet$/, 'selbst geändert: mit Marke');
    assert.ok(a.off.sicht(EK).every((i) => i.wartet), 'die Upload-Sperre gilt weiter für alle');
  } finally { Date.now = echt; }
  a.conn.connected = true; await a.off.leeren();
  assert.deepEqual([a.ha.listen[EK].map((i) => i.description), a.schlange().length], [['d', 'e', 'c'], 0]);
});

test('Nur Mitgeändertes in der Schlange (Liste umbenannt): keine Marke, oben steht trotzdem, dass etwas wartet', async () => {
  const a = aufbau(); a.off.speichern(EK, [{ uid: 'x1', summary: 'x1' }, { uid: 'x2', summary: 'x2' }]); const echt = Date.now; let jetzt = echt(); Date.now = () => jetzt;
  try {
    a.conn.connected = false; a.off.anmelden(a.hass); jetzt += 5100; a.off.hinweis('x', 0); // „Offline“ steht
    for (const item of ['x1', 'x2']) await a.off.svc(a.hass, 'todo', 'update_item', { entity_id: EK, item, description: 'n' }, { still: 1 });
    assert.ok(a.off.sicht(EK).every((i) => !i.haengt)); assert.match(a.hinweise.at(-1), / 1 wartet$/);
  } finally { Date.now = echt; }
});

// Zeit vorstellen, ohne zu warten
const spaeter = async (ms, f) => { const echte = Date.now; const t = echte() + ms; Date.now = () => t; try { await f(); } finally { Date.now = echte; } };
const abgelaufen = async (a, bis) => { for (const u of a.uhren.filter((x) => x && x.ms <= bis && x.f !== a.off.leeren)) await u.f(); };

test('Offline angelegt und gelöscht, die Verbindung kommt vor Ablauf der Frist: bleibt gelöscht', async () => {
  const a = aufbau(); await offlineDann(a, ['add_item', { item: 'Milch' }]);
  a.conn.connected = false; a.off.loeschen(a.hass, EK, [a.off.sicht(EK)[0].uid]); a.conn.connected = true;
  await a.off.leeren(); a.off.speichern(EK, a.ha.listen[EK]);
  assert.equal(a.off.sicht(EK).length, 0); assert.deepEqual(a.namen(), ['Milch']); // Rückgängig geht noch
  await spaeter(5000, () => abgelaufen(a, 4500));
  assert.deepEqual(a.namen(), []);
});

test('App beim Löschen geschlossen, bevor es ankam: nach dem Öffnen neuer Versuch', async () => {
  const daten = {}; const a = aufbau({ daten }); a.ha.listen[EK].push({ uid: 'x1', summary: 'Ei', status: 'needs_action' });
  a.off.anmelden(a.hass); a.off.speichern(EK, a.ha.listen[EK]); a.off.loeschen(a.hass, EK, ['x1']);
  daten['fue-off-weg'] = JSON.stringify(JSON.parse(daten['fue-off-weg']).map((x) => ({ ...x, l: Date.now() }))); // unterwegs, kam nie an
  const b = aufbau({ daten }); b.ha.listen = a.ha.listen;
  await spaeter(5000, async () => { b.off.anmelden(b.hass); await abgelaufen(b, 1000); });
  assert.deepEqual(b.namen(), ['Ei']);
  await spaeter(21000, () => abgelaufen(b, 15000));
  assert.deepEqual(b.namen(), []);
});
