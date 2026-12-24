// Schnell-Hinzufügen über das Kurzbefehl-Menü des App-Symbols
const zugang = async () => {
  let t = lies('hassTokens', null); if (!t || !t.access_token) return null;
  if (!t.expires || Date.now() > t.expires - 60000) {
    try {
      const r = await fetch('/auth/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh_token, client_id: t.clientId }) });
      if (!r.ok) return null;
      const j = await r.json(); t = { ...t, access_token: j.access_token, expires: Date.now() + j.expires_in * 1000 }; schreib('hassTokens', t);
    } catch (e) { return null; }
  }
  return t.access_token;
};
// Schnell-Hinzufügen schickt neue Einträge selbst (REST). Alles andere in der Warteschlange (Änderungen,
// Verschieben, Felder) gleichen die Karten ab, weil nur sie es feldgenau zusammenführen können.
// Startet HA noch, ist die Liste nicht geladen, und HA verwirft den Eintrag, ohne es zu melden: dann erst einmal warten
const nimmtAn = async (tok, ent) => {
  const hole = async (p) => { const r = await fetch('/api/' + p, { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' }); return r.ok ? r.json() : null; };
  try { const [c, s] = await Promise.all([hole('config'), hole('states/' + ent)]); return !!(c && s && (!c.state || c.state === 'RUNNING') && s.state !== 'unavailable'); } catch (e) { return false; }
};
// Was schon in der Liste steht (uids), für op.v: Geht die Antwort auf das Senden verloren, erkennen die Karten daran, ob
// der Eintrag schon angekommen ist (siehe angekommen in daten/offline.js)
const davor = async (tok, ent) => {
  const r = await fetch('/api/services/todo/get_items?return_response', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ entity_id: ent }) });
  return (await r.json()).service_response[ent].items.map((i) => i.uid);
};
let sendet = false;
const senden = async () => {
  if (sendet) return lies(QK, []).length === 0; sendet = true;
  // Nie zugleich mit einem anderen offenen Fenster (wie allein in daten/offline.js)
  try { return await (navigator.locks ? navigator.locks.request(QK, schicken) : schicken()); } finally { sendet = false; }
};
const schicken = async () => {
  const tok = await zugang(); if (!tok) return false;
  for (let q = lies(QK, []); q.length; q = lies(QK, [])) {
    const op = q[0];
    // op.v: schon einmal gesendet, ob er ankam, klären die Karten
    if (op.dom || op.ws || op.s !== 'add_item' || op.v) return false;
    if (!(await nimmtAn(tok, op.d.entity_id))) return false;
    try { const v = await davor(tok, op.d.entity_id); schreib(QK, lies(QK, []).map((o) => (o.id === op.id ? { ...o, v } : o))); } catch (e) { return false; }
    let r; try { r = await fetch('/api/services/todo/add_item', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(op.d) }); } catch (e) { return false; }
    if (!r.ok) return false; // die Karten versuchen es weiter und melden, was HA ablehnt
    schreib(QK, lies(QK, []).filter((o) => !(o.id ? o.id === op.id : (o.t === op.t && o.s === op.s && o.d.item === op.d.item))));
  }
  return true;
};
const ueberApp = () => new Promise((fertig) => {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-10px;top:-10px';
  f.src = ZIEL; document.body.appendChild(f);
  const t0 = Date.now(); const iv = setInterval(() => { if (!lies(QK, []).length || Date.now() - t0 > 25000) { clearInterval(iv); f.remove(); fertig(!lies(QK, []).length); } }, 700);
});
const zeigeSchnell = (art) => {
  const cfg = lies(CK, {}); const s = document.getElementById('schnell'); s.style.display = 'flex';
  const ek = art === 'einkauf';
  document.getElementById('stitel').textContent = ek ? 'Einkauf hinzufügen' : 'Aufgabe hinzufügen';
  document.getElementById('sicon').src = ek ? 'kurz-einkauf.png?v=5' : 'kurz-aufgabe.png?v=5';
  const inp = document.getElementById('sin'); inp.placeholder = ek ? 'z. B. 2 Liter Milch' : 'z. B. Paket abholen morgen';
  const hin = document.getElementById('shin'); const liste = document.getElementById('sliste');
  const ent = ek ? cfg.einkauf : cfg.aufgaben;
  if (!ent) { hin.textContent = 'TodoBear bitte einmal normal öffnen, dann klappt das Schnell-Hinzufügen.'; inp.disabled = true; return; }
  hin.textContent = ek ? 'Landet in der Einkaufsliste und wird automatisch einsortiert.' : 'Landet in Mein Tag.';
  const zeile = (text) => { const d = document.createElement('div'); const n = document.createElement('b'); n.style.fontWeight = '400'; n.textContent = text; const st = document.createElement('span'); st.textContent = 'wird gesendet …'; d.append(n, st); liste.prepend(d); return st; };
  // Datum, Uhrzeit und Wiederholung im Satz erkennen wie das Eingabefeld der App
  const lesen = (t) => fueSatz(t, DE, { wdh: !!cfg.wdh });
  const hinweis = () => {
    if (ek) return;
    const teile = lesen(inp.value).teile.map((x) => x.text); hin.textContent = teile.length ? `Erkannt: ${teile.join(', ')}` : 'Landet in Mein Tag.';
  };
  inp.addEventListener('input', hinweis);
  const los = async () => {
    const t = inp.value.trim(); if (!t) return; inp.value = ''; inp.focus(); hinweis();
    const p = ek ? null : lesen(t);
    const da = ek ? einreihen({ entity_id: ent, item: t })
      : einreihen({ entity_id: ent, item: p.n || t, description: '⚙ ' + JSON.stringify({ l: ersteListe(ent), day: heute(), d: p.d, r: p.r, rn: 0, ...(p.rr ? { rr: p.rr } : {}), ...(p.r ? { rp: cfg.ich || '' } : {}), s: 'Offen', sub: [], no: '', c: new Date().toISOString(), cp: cfg.ich || '' }) });
    const st = zeile(t);
    if (!da) { st.textContent = 'Speicher voll, nicht gespeichert'; inp.value = t; hinweis(); return; }
    let ok = await senden();
    if (!ok && navigator.onLine !== false && await erreichbar(2500)) ok = await ueberApp();
    st.textContent = ok ? 'gespeichert ✓' : 'wartet, wird gesendet, sobald Netz da ist'; st.className = ok ? 'ok' : '';
  };
  document.getElementById('sadd').onclick = los;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') los(); });
  setTimeout(() => inp.focus(), 150);
  window.addEventListener('online', () => senden());
};
