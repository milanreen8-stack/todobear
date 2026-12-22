// Aufgaben und Listen lesen, deuten und speichern; eigene und geteilte Listen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_DATEN = {
  _slug() { const p = this._person(); return p ? p.split('.')[1] : ''; },
  _bewohner() {
    const app = fueApp(this._hass);
    return app ? [...(app.a.persons || [])].sort() : [];
  },
  _entVon(uid) { return this._gEnt && this._gItems.some((i) => i.uid === uid) ? this._gEnt : this._ent; },
  _titel(k) { return k === 'Einkauf' ? this._ekName() : k.startsWith('g:') ? k.slice(2) : k.startsWith('grp:') ? k.slice(4) : k; },
  /** Eigene Person. Durchsucht alle Entitäten und wird beim Zeichnen je Aufgabe gebraucht, darum je Stand von hass gemerkt */
  _person() {
    if (this._personVon !== this._hass) { this._personVon = this._hass; this._personId = this._personSuchen(); }
    return this._personId;
  },
  _personSuchen() {
    const uid = this._hass.user && this._hass.user.id;
    const p = Object.values(this._hass.states).find((s) => s.entity_id.startsWith('person.') && s.attributes.user_id === uid);
    const app = fueApp(this._hass);
    return p && app && (app.a.persons || []).includes(p.entity_id) ? p.entity_id : null;
  },
  _heute() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  _meta(it, geteilt) {
    const d = it.description || '';
    let m = {};
    if (d.startsWith('⚙')) { try { m = JSON.parse(d.slice(1).trim()); } catch (e) { m = {}; } }
    m = { l: '', tg: [], day: '', d: '', r: '', rn: 0, s: '', sub: [], no: '', nach: [], ...m };
    if (geteilt) { m.day = (m.dy || {})[this._slug()] || ''; m.mo = (m.mdo || {})[this._slug()] || null; }
    return m;
  },
  _kopie(m) { return { ...m, sub: [...(m.sub || []).map((s) => [...s])], tg: [...(m.tg || [])], nach: [...(m.nach || [])], dy: { ...(m.dy || {}) }, mdo: { ...(m.mdo || {}) } }; },
  _fuerEnt(m, ent) {
    const mm = this._kopie(m);
    if (ent === this._gEnt) { const sl = this._slug(); if (m.day) mm.dy[sl] = m.day; else delete mm.dy[sl]; delete mm.day; if (m.mo) mm.mdo[sl] = m.mo; else delete mm.mdo[sl]; delete mm.mo; } else { delete mm.dy; delete mm.mdo; }
    if (!mm.mo) delete mm.mo; if (mm.mdo && !Object.keys(mm.mdo).length) delete mm.mdo; if (!mm.nach || !mm.nach.length) delete mm.nach;
    delete mm.st; // seit Format 2 entfallen (docs/data-format.md)
    return mm;
  },
  _merker() { return this._items.find((i) => i.summary === '⚙ Listen'); },
  _listen() {
    const mk = this._merker(); let l = [];
    if (mk) { try { l = JSON.parse((mk.description || '[]')); } catch (e) { l = []; } }
    const aus = this._items.filter((i) => i.summary !== '⚙ Listen').map((i) => this._meta(i).l).filter(Boolean);
    l = [...new Set([...(l.length ? l : ['Aufgaben']), ...aus])];
    return l;
  },
  _gMerker() { return this._gItems.find((i) => i.summary === '⚙ Listen'); },
  _gAlle() {
    const mk = this._gMerker(); let l = [];
    if (mk) { try { l = JSON.parse(mk.description || '[]'); } catch (e) { l = []; } }
    return Array.isArray(l) ? l.filter((x) => x && x.n) : [];
  },
  _geteilt() { const p = this._person(); return p && this._gEnt ? this._gAlle().filter((l) => (l.p || []).includes(p)) : []; },
  _gListenSpeichern(l) {
    if (!this._gEnt) return Promise.resolve();
    const mk = this._gMerker();
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._gEnt, item: mk.uid, description: JSON.stringify(l) });
    return this._svc('todo', 'add_item', { entity_id: this._gEnt, item: '⚙ Listen', description: JSON.stringify(l) })
      .then(() => setTimeout(() => { const m = this._gMerker(); if (m) this._svc('todo', 'update_item', { entity_id: this._gEnt, item: m.uid, status: 'completed' }); }, 800));
  },
  _sortSpeichern(keys) {
    const ls = this._listen();
    const eig = keys.filter((k) => !k.startsWith('g:')).flatMap((k) => (k.startsWith('grp:') ? ls.filter((x) => this._gruppe(x) === k.slice(4)) : [k]));
    const g = keys.filter((k) => k.startsWith('g:')).map((k) => k.slice(2));
    if (eig.length) this._listenSpeichern(eig);
    if (g.length) {
      const alle = this._gAlle(); const sicht = new Set(g); let i = 0;
      const neu = alle.map((l) => (sicht.has(l.n) ? alle.find((y) => y.n === g[i++]) : l));
      if (neu.some((l, j) => l !== alle[j])) this._gListenSpeichern(neu);
    }
  },
  _vorKonto(h) {
    const key = 'fue-listen-vorschlag';
    const zeigen = () => { this._vorOffen = true; this._vorWinken = true; this._zeichnen(); };
    const lokal = () => { if (fueMerk(key) !== h) { fueMerk(key, h); zeigen(); } };
    if (!fueOffline.verbunden()) { lokal(); return; }
    this._hass.callWS({ type: 'frontend/get_user_data', key }).then((r) => {
      if (r && r.value === h) return null;
      return this._hass.callWS({ type: 'frontend/set_user_data', key, value: h }).then(() => { fueMerk(key, h); zeigen(); });
    }).catch(lokal);
  },
  _vorschlaege(alle) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = this._heute(); const g = new Date(); g.setDate(g.getDate() - 1); const gestern = iso(g);
    const b = new Date(); b.setDate(b.getDate() + 2); const bald = iso(b);
    const offen = alle.filter((x) => x.it.status === 'needs_action' && x.m.day !== h && !(x.m.d && x.m.d <= h));
    const schon = new Set();
    const nimm = (f) => offen.filter((x) => !schon.has(x.it.uid) && !this._gesperrt(x) && f(x)).map((x) => { schon.add(x.it.uid); return x; });
    return [
      { t: 'Gestern nicht erledigt', i: 'mdi:history', e: nimm((x) => x.m.day && x.m.day < h && x.m.day >= gestern) },
      { t: 'Demnächst fällig', i: 'mdi:calendar-clock-outline', e: nimm((x) => x.m.d && x.m.d > h && x.m.d <= bald).sort((p, q) => (p.m.d > q.m.d ? 1 : -1)) },
      { t: 'Früher in Mein Tag', i: 'mdi:white-balance-sunny', e: nimm((x) => x.m.day && x.m.day < gestern).sort((p, q) => (p.m.day < q.m.day ? 1 : -1)).slice(0, 3) },
    ].filter((gr) => gr.e.length);
  },
  /** Alle sichtbaren Aufgaben. Während eines Zeichnens (dutzende Aufrufe, schon für die Zahlen in der Seitenleiste) nur
   *  einmal gelesen, darum die Einträge nie ändern, sondern mit _kopie arbeiten */
  _aufgaben() {
    if (!this._gelesen) return this._aufgabenLesen();
    return this._gelesen.a || (this._gelesen.a = this._aufgabenLesen());
  },
  _aufgabenLesen() {
    const l0 = this._listen()[0];
    const a = this._items.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, false); return { it, m, e: this._ent, k: m.l || l0 }; });
    const sicht = new Set(this._geteilt().map((l) => l.n));
    const g = this._gItems.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, true); return { it, m, e: this._gEnt, k: 'g:' + m.l }; })
      .filter((x) => sicht.has(x.m.l));
    return [...a, ...g];
  },
  _ref(x) { return `${x.e}|${x.it.uid}`; },
  _findRef(r) {
    const i = r.indexOf('|'); const ent = r.slice(0, i); const uid = r.slice(i + 1);
    if (ent === this._ent || ent === this._gEnt) {
      const it = (ent === this._ent ? this._items : this._gItems).find((y) => y.uid === uid);
      return it ? { it, name: it.summary, offen: it.status === 'needs_action' } : null;
    }
    this._fremd = this._fremd || {}; const c = this._fremd[ent];
    if (!c || (!c.laedt && Date.now() - c.t > 60000)) this._fremdLaden(ent);
    if (!c || !c.items) return { unbekannt: true };
    const it = c.items.find((y) => y.uid === uid);
    return it ? { it, name: null, fremd: true, offen: it.status === 'needs_action' } : null;
  },
  _fremdLaden(ent) {
    const c = this._fremd[ent];
    this._fremd[ent] = { ...(c || {}), laedt: true, t: Date.now() };
    this._hass.callWS({ type: 'todo/item/list', entity_id: ent })
      .then((r) => { this._fremd[ent] = { t: Date.now(), items: (r && r.items) || [] }; this._zeichnen(); })
      .catch(() => { this._fremd[ent] = { t: Date.now(), items: null }; });
  },
  _sperre(x) {
    const out = { offen: [], unbekannt: 0 };
    (x.m.nach || []).forEach((r) => { const f = this._findRef(r); if (!f) return; if (f.unbekannt || (f.fremd && f.offen)) out.unbekannt++; else if (f.offen) out.offen.push(f); });
    return out;
  },
  _gesperrt(x) { if (x.it.status !== 'needs_action') return false; const s = this._sperre(x); return s.offen.length + s.unbekannt > 0; },
  _warten(x) { const r = this._ref(x); return this._aufgaben().filter((y) => y.it.status === 'needs_action' && (y.m.nach || []).includes(r)); },
  _svc(d, s, data, x) { return fueOffline.svc(this._hass, d, s, data, x); },
  _speichern(it, m, extra = {}) {
    const ent = this._entVon(it.uid);
    this._laeuft++;
    return this._svc('todo', 'update_item', { entity_id: ent, item: it.uid, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)), ...extra })
      .finally(() => { this._laeuft = Math.max(0, this._laeuft - 1); if (!this._laeuft) this._bald(); });
  },
  _umziehen(x, m, ziel) {
    if (ziel === '@einkauf') {
      const t = x.it.summary.replace(/\s+(ein)?kaufen$|\s+besorgen$/i, '').trim() || x.it.summary;
      this._sel = null;
      return this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t })
        .then(() => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
    }
    const ent = ziel.startsWith('g:') ? this._gEnt : this._ent;
    const nm = this._kopie(m); nm.l = ziel.startsWith('g:') ? ziel.slice(2) : ziel;
    if (ent === x.e) return this._speichern(x.it, nm);
    nm.rn = 0; if (nm.r) nm.rp = this._person();
    this._sel = null;
    const neu = { item: x.it.summary, description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, ent)) };
    if (x.it.status === 'completed') return fueOffline.umzugErledigt(this._hass, x.e, x.it.uid, ent, neu);
    return this._svc('todo', 'add_item', { entity_id: ent, ...neu })
      .then(() => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
  },
  _listenSpeichern(l) {
    const mk = this._merker();
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._ent, item: mk.uid, description: JSON.stringify(l) });
    return this._svc('todo', 'add_item', { entity_id: this._ent, item: '⚙ Listen', description: JSON.stringify(l) })
      .then(() => setTimeout(() => { const m = this._merker(); if (m) this._svc('todo', 'update_item', { entity_id: this._ent, item: m.uid, status: 'completed' }); }, 800));
  },
  _parse(text) {
    if (!fueDe()) return this._parseEn(text);
    let t = ` ${text} `; const m = { tg: [], d: '', r: '' };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let tag = null;
    const rel = { 'heute': 0, 'morgen': 1, 'übermorgen': 2 };
    t = t.replace(/\s(heute|morgen|übermorgen)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + rel[w.toLowerCase()]); return ' '; });
    const wt = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
    t = t.replace(/\s(?:am\s+)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)(?=\s)/i, (_, w) => {
      tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
    });
    t = t.replace(/\s(?:am\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/, (_, d, mo, j) => {
      tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
    });
    let zeit = null;
    t = t.replace(/\s(?:um\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr(?=\s)/i, (_, h, mi) => { zeit = [+h, +(mi || 0)]; return ' '; });
    if (!zeit) t = t.replace(/\sum\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
    if (zeit) {
      const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
      if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
      tag = new Date(r); tag.setHours(0, 0, 0, 0);
      m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
    }
    if (tag) m.d = iso(tag);
    m.n = t.replace(/\s+/g, ' ').trim();
    return m;
  },
  /** Englisch: today/tomorrow, (on) monday, 12/24, (at) 9am / 9:30 pm / at 14:00 */
  _parseEn(text) {
    let t = ` ${text} `; const m = { tg: [], d: '', r: '' };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let tag = null;
    t = t.replace(/\s(today|tomorrow)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + (w.toLowerCase() === 'tomorrow' ? 1 : 0)); return ' '; });
    const wt = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    t = t.replace(/\s(?:on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i, (_, w) => {
      tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
    });
    t = t.replace(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (_, mo, d, j) => {
      tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
    });
    let zeit = null;
    t = t.replace(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s)/i, (_, h, mi, ap) => { zeit = [(+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0), +(mi || 0)]; return ' '; });
    if (!zeit) t = t.replace(/\sat\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
    if (zeit) {
      const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
      if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
      tag = new Date(r); tag.setHours(0, 0, 0, 0);
      m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
    }
    if (tag) m.d = iso(tag);
    m.n = t.replace(/\s+/g, ' ').trim();
    return m;
  },
  _hinzu(inp) {
    if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; }
    this._tippGeprueft = false;
    const t = inp.value.trim(); if (!t || !this._ent) return;
    if (this._addZiel() === 'Einkauf') {
      this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t });
      inp.value = ''; return;
    }
    const p = this._parse(t); if (!p.n) return;
    const k = this._addZiel() ;
    const ent = k.startsWith('g:') ? this._gEnt : this._ent;
    const m = { l: k.startsWith('g:') ? k.slice(2) : k, tg: p.tg, day: this._sicht === 'Mein Tag' ? this._heute() : '', d: p.d || this._addFaellig || '', r: p.r, rn: 0, s: 'Offen', sub: [], no: '', c: new Date().toISOString(), cp: fueIch(this._hass) };
    this._addFaellig = ''; if (this._addOptZeichnen) this._addOptZeichnen();
    if (p.r) m.rp = this._person();
    this._nachOben = { ent, n: p.n, c: m.c, t: Date.now() };
    this._frisch = { n: p.n, c: m.c, t: Date.now() };
    if (!fueRuhig()) {
      const f = fueFlugStart(inp, p.n, fueZaehl('fue-baer-hinzu') ? 1 + Math.floor(Math.random() * 21) : 0); f.n = p.n; f.c = m.c; this._flug = f;
      setTimeout(() => { if (this._flug === f && f.phase === 'warten') { this._flug = null; fueFlugVerpuffen(this.shadowRoot, f); } }, 2500);
    }
    this._svc('todo', 'add_item', { entity_id: ent, item: p.n, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)) }, { oben: true });
    inp.value = '';
  },
  _addZiel() {
    const listen = this._listen(); const g = this._geteilt().map((l) => 'g:' + l.n);
    const gs = this._sicht.startsWith('grp:') ? listen.find((l) => this._gruppe(l) === this._sicht.slice(4)) : null;
    const std = gs || (this._sicht === 'Mein Tag' || this._sicht === 'Einkauf' || this._sicht === 'Statistik' ? listen[0] : this._sicht);
    const w = this._addListe && this._addListe.sicht === this._sicht ? this._addListe.k : std;
    return [...listen, ...g, 'Einkauf'].includes(w) ? w : listen[0];
  },
  _datum(s) {
    if (!s) return '';
    const d = new Date(s.length === 10 ? s + 'T00:00:00' : s); const h = new Date(); h.setHours(0, 0, 0, 0);
    const tage = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - h) / 86400000);
    const tag = tage === 0 ? 'Heute' : tage === 1 ? 'Morgen' : tage === -1 ? 'Gestern' : d.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' });
    return s.length > 10 ? `${tag} ${d.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' })}` : tag;
  },
  _kurz(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(i + 3) : l; },
  _inSicht(x, sicht, h) {
    if (sicht === 'Mein Tag') {
      if (x.m.day === h) return true;
      if (!(x.m.d && x.m.d <= h)) return false;
      if (x.it.status === 'needs_action') return true;
      const t = new Date(x.m.xt || x.it.completed || 0);
      return !isNaN(t) && t.getTime() > 0 && `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` === h;
    }
    if (sicht.startsWith('grp:')) return !x.k.startsWith('g:') && this._gruppe(x.k) === sicht.slice(4);
    return x.k === sicht;
  },
  _zaehl(l) {
    const h = this._heute();
    return this._aufgaben().filter((x) => x.it.status === 'needs_action' && (l === 'Mein Tag' ? (x.m.day === h || (x.m.d && x.m.d <= h)) : l.startsWith('grp:') ? this._inSicht(x, l, h) : x.k === l)).length;
  },
  _aufgabeVerschieben(keys, uid) {
    const i = keys.indexOf(uid); if (i < 0) return;
    const ent = this._entVon(uid);
    let prev = i > 0 ? keys[i - 1] : null;
    if (!prev && keys.length > 1) {
      const alle = (ent === this._gEnt ? this._gItems : this._items).map((x) => x.uid).filter((u) => u !== uid);
      const j = alle.indexOf(keys[1]); prev = j > 0 ? alle[j - 1] : null;
    }
    const msg = { type: 'todo/item/move', entity_id: ent, uid };
    if (prev) msg.previous_uid = prev;
    fueOffline.ws(this._hass, msg).catch(() => this._zeichnen());
  },
};
