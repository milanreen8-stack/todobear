// Aufgaben und Listen lesen, deuten und speichern; eigene und geteilte Listen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_DATEN = {
  /** Eine Einkaufsliste? Die eigene heißt 'Einkauf', die eines anderen Haushalts 'ek:<Kennung>' */
  _ekSicht(k = this._sicht) { return k === 'Einkauf' || String(k || '').startsWith('ek:'); },
  _ekHaus(k = this._sicht) { return fueEkHaeuser(this._hass).find((x) => `ek:${x.id}` === k) || null; },
  _slug() { const p = this._person(); return p ? p.split('.')[1] : ''; },
  _bewohner() {
    const app = fueApp(this._hass);
    return app ? [...(app.a.persons || [])].sort() : [];
  },
  _entVon(uid) { return this._gEnt && this._gItems.some((i) => i.uid === uid) ? this._gEnt : this._ent; },
  _titel(k) { return this._ekSicht(k) ? this._ekName(k) : k.startsWith('g:') ? k.slice(2) : k.startsWith('grp:') ? k.slice(4) : k; },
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
    if (d.startsWith('⚙')) { try { m = fueMetaSauber(JSON.parse(d.slice(1).trim())); } catch (e) { m = {}; } }
    m = { l: '', day: '', d: '', r: '', rn: 0, s: '', sub: [], no: '', nach: [], ...m };
    if (geteilt) { m.day = (m.dy || {})[this._slug()] || ''; m.mo = (m.mdo || {})[this._slug()] || null; }
    return m;
  },
  _kopie(m) { return { ...m, sub: [...(m.sub || []).map((s) => [...s])], nach: [...(m.nach || [])], dy: { ...(m.dy || {}) }, mdo: { ...(m.mdo || {}) } }; },
  _fuerEnt(m, ent) {
    const mm = this._kopie(m);
    if (ent === this._gEnt) { const sl = this._slug(); if (m.day) mm.dy[sl] = m.day; else delete mm.dy[sl]; delete mm.day; if (m.mo) mm.mdo[sl] = m.mo; else delete mm.mdo[sl]; delete mm.mo; } else { delete mm.dy; delete mm.mdo; }
    if (!mm.p || ent !== this._gEnt) { delete mm.p; delete mm.pv; }
    if (!mm.mo) delete mm.mo; if (mm.mdo && !Object.keys(mm.mdo).length) delete mm.mdo; if (!mm.nach || !mm.nach.length) delete mm.nach;
    delete mm.st; // seit Format 2 entfallen (docs/data-format.md)
    return mm;
  },
  _merker() { return this._items.find((i) => i.summary === '⚙ Listen'); },
  /** Eine leere Gruppe steht als „Haus / “ (ohne Namen dahinter) zwischen den Listen */
  _leereGruppe(l) { return l.endsWith(' / ') ? l.slice(0, -3) : null; },
  // Eine geteilte Liste in einer eigenen Gruppe steht im Merker als {s: Name, g: Gruppe}, hier als „Haus / \u0002Name“
  _gZeile(g, n) { return `${g} / \u0002${n}`; },
  /** Name der geteilten Liste einer solchen Zeile, sonst null */
  _gVon(l) { const i = l.indexOf(' / \u0002'); return i > 0 ? l.slice(i + 4) : null; },
  /** Gruppe einer Ansicht, bei einer geteilten Liste die eigene Gruppe, in der sie steht */
  _gruppeVon(k) {
    if (!k.startsWith('g:')) return this._gruppe(k);
    const z = this._listenRoh().find((x) => this._gVon(x) === k.slice(2)); return z ? this._gruppe(z) : null;
  },
  /** Listen, geteilte Listen in Gruppen und leere Gruppen in ihrer Reihenfolge (für das Menü) */
  _listenRoh() {
    const mk = this._merker(); let l = [];
    if (mk) { try { l = JSON.parse((mk.description || '[]')); } catch (e) { l = []; } l = Array.isArray(l) ? l.map((x) => (x && typeof x.s === 'string' && x.s && typeof x.g === 'string' && x.g ? this._gZeile(x.g, x.s) : x)).filter((x) => typeof x === 'string') : []; }
    const alle = this._items.filter((i) => i.summary !== '⚙ Listen').map((i) => this._meta(i).l || ''); const aus = alle.filter((x) => x && !this._leereGruppe(x));
    const fest = l.includes(FUE_OHNE_LISTE);
    l = [...new Set([...(mk ? [] : ['Aufgaben']), ...l, ...aus])]; // noch nie etwas angelegt: „Aufgaben“
    // „Ohne Liste“ steht nicht im Merker: Es gibt sie, solange Aufgaben darin sind, immer ganz unten
    if (!fest) { const da = l.includes(FUE_OHNE_LISTE) || (alle.length > aus.length && this._stdAus(l) === FUE_OHNE_LISTE); l = l.filter((x) => x !== FUE_OHNE_LISTE); if (da) l.push(FUE_OHNE_LISTE); }
    const voll = new Set(l.filter((x) => !this._leereGruppe(x)).map((x) => this._gruppe(x)).filter(Boolean));
    return l.filter((x) => !voll.has(this._leereGruppe(x)));
  },
  _listen() { return this._listenRoh().filter((x) => !this._leereGruppe(x) && this._gVon(x) === null); },
  _gruppen() { return [...new Set(this._listenRoh().map((x) => this._gruppe(x)).filter(Boolean))]; },
  _gMerker() { return this._gItems.find((i) => i.summary === '⚙ Listen'); },
  _gAlle() {
    const mk = this._gMerker(); let l = [];
    if (mk) { try { l = JSON.parse(mk.description || '[]'); } catch (e) { l = []; } }
    return Array.isArray(l) ? l.filter((x) => x && typeof x.n === 'string' && x.n).map((x) => (x.p == null || Array.isArray(x.p) ? x : { ...x, p: [] })) : [];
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
    const eig = keys.filter((k) => !k.startsWith('g:')).flatMap((k) => (k.startsWith('grp:') ? this._listenRoh().filter((x) => this._gruppe(x) === k.slice(4)) : [k]));
    const g = keys.filter((k) => k.startsWith('g:')).map((k) => k.slice(2));
    if (eig.length) this._listenSpeichern(eig);
    if (g.length) {
      // Nur Plätze tauschen: Jede Liste aus dem Merker bleibt genau einmal darin, auch wenn das Menü eine nicht (mehr) zeigt
      const alle = this._gAlle(); const rang = new Map(g.map((n, i) => [n, i]));
      const gezeigt = alle.filter((l) => rang.has(l.n)).sort((x, y) => rang.get(x.n) - rang.get(y.n));
      const neu = alle.map((l) => (rang.has(l.n) ? gezeigt.shift() : l));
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
    const l0 = this._std(); // ohne Liste kommt, was Alexa, Google oder eine Automation einträgt
    const a = this._items.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, false); return { it, m, e: this._ent, k: m.l && !this._leereGruppe(m.l) ? m.l : l0 }; }); // „Haus / “ kam bis 0.28.1 vom Schnell-Hinzufügen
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
      return fueOffline.umzug(this._hass, x.e, x.it.uid, this._config.einkauf, { item: t });
    }
    const ent = ziel.startsWith('g:') ? this._gEnt : this._ent;
    const nm = this._kopie(m); nm.l = ziel.startsWith('g:') ? ziel.slice(2) : ziel;
    if (nm.p && !this._werKann(ziel).includes(nm.p)) nm.p = '';
    if (ent === x.e) return this._speichern(x.it, nm);
    nm.rn = 0; if (nm.r) nm.rp = this._person();
    this._sel = null;
    const neu = { item: x.it.summary, description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, ent)) };
    return fueOffline.umzug(this._hass, x.e, x.it.uid, ent, neu, x.it.status === 'completed');
  },
  /** weg: Gruppe, die verschwinden soll. Jede andere bleibt stehen, auch wenn ihre letzte Liste geht. */
  _listenSpeichern(l, weg) {
    const roh = this._listenRoh(); if (!(this._merker() || { description: '' }).description.includes(`"${FUE_OHNE_LISTE}"`)) l = l.filter((x) => x !== FUE_OHNE_LISTE);
    l = l.filter((x) => { const g = this._leereGruppe(x); return !g || !l.some((y) => y !== x && this._gruppe(y) === g); });
    this._gruppen().filter((g) => g !== weg && !l.some((x) => this._gruppe(x) === g)).forEach((g) => {
      const vor = roh.slice(0, roh.findIndex((x) => this._gruppe(x) === g)).reverse().find((x) => l.includes(x));
      l.splice(vor === undefined ? 0 : l.indexOf(vor) + 1, 0, `${g} / `);
    });
    const mk = this._merker(); const text = JSON.stringify(l.map((x) => { const s = this._gVon(x); return s === null ? x : { s, g: this._gruppe(x) }; }));
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._ent, item: mk.uid, description: text });
    return this._svc('todo', 'add_item', { entity_id: this._ent, item: '⚙ Listen', description: text })
      .then(() => setTimeout(() => { const m = this._merker(); if (m) this._svc('todo', 'update_item', { entity_id: this._ent, item: m.uid, status: 'completed' }); }, 800));
  },
  _hinzu(inp) {
    if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; }
    this._tippGeprueft = false;
    const t = inp.value.trim(); if (!t || !this._ent) return;
    if (this._addZiel() === 'Einkauf') {
      this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t });
      inp.value = ''; return;
    }
    const p = this._addLesen(t); const k = this._addZiel();
    const ent = k.startsWith('g:') ? this._gEnt : this._ent;
    const m = { l: k.startsWith('g:') ? k.slice(2) : k, day: this._sicht === 'Mein Tag' ? this._heute() : '', d: p.d, r: p.r, rn: 0, s: 'Offen', sub: [], no: '', c: new Date().toISOString(), cp: fueIch(this._hass) };
    if (p.rr) { m.rr = p.rr; fueWdhErinnerung(m); }
    if (p.r) m.rp = this._person();
    if (p.wer) { m.p = p.wer; m.pv = m.cp; }
    this._nachOben = { ent, n: p.n, c: m.c, t: Date.now() };
    this._frisch = { n: p.n, c: m.c, t: Date.now() };
    if (!fueRuhig()) {
      const f = fueFlugStart(inp, p.n, fueZaehl('fue-baer-hinzu') ? 1 + Math.floor(Math.random() * 21) : 0); f.n = p.n; f.c = m.c; this._flug = f;
      setTimeout(() => { if (this._flug === f && f.phase === 'warten') { this._flug = null; fueFlugVerpuffen(this.shadowRoot, f); } }, 2500);
    }
    this._svc('todo', 'add_item', { entity_id: ent, item: p.n, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)) }, { oben: true });
    inp.value = ''; this._addWeg();
  },
  _addZiel() {
    const listen = this._listen(); const g = this._geteilt().map((l) => 'g:' + l.n);
    const gs = this._sicht.startsWith('grp:') ? listen.find((l) => this._gruppe(l) === this._sicht.slice(4)) : null;
    const std = gs || (['Mein Tag', 'Statistik'].includes(this._sicht) || this._ekSicht() ? this._std() : this._sicht);
    const w = this._addListe && this._addListe.sicht === this._sicht ? this._addListe.k : std;
    return [...listen, ...g, 'Einkauf', FUE_OHNE_LISTE].includes(w) ? w : this._std();
  },
  _datum(s) {
    if (!s) return '';
    const d = new Date(s.length === 10 ? s + 'T00:00:00' : s); const h = new Date(); h.setHours(0, 0, 0, 0);
    const tage = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - h) / 86400000);
    const tag = tage === 0 ? 'Heute' : tage === 1 ? 'Morgen' : tage === -1 ? 'Gestern' : d.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' });
    return s.length > 10 ? `${tag} ${d.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' })}` : tag;
  },
  _kurz(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(i + 3) : l; },
  /** Name einer Ansicht ohne die Gruppe davor. Bei geteilten Listen steht die Gruppe nicht im Namen, er bleibt ganz */
  _name(k) { return this._ekSicht(k) || /^(g|grp):/.test(k) ? this._titel(k) : this._kurz(k); },
  /** Für kleine Zeilen: nur die Liste, die Gruppe davor nur, wenn eine zweite Liste genauso heißt */
  _zeilenName(k) { const n = this._name(k); return this._listen().filter((l) => this._kurz(l) === n).length > 1 ? this._titel(k) : n; },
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
