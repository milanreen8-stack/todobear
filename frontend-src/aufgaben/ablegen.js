// Aus einer anderen App geteilt (z. B. ein Scan aus Google Files): fragen, an welche Aufgabe die Dateien sollen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
// Der Service Worker der App (app/sw.js) legt die Dateien ab und öffnet die App mit ?geteilt=<Anzahl>. Die Angabe bleibt in
// der Adresse, bis gewählt oder abgebrochen ist: Lädt die App dazwischen neu, fragt sie noch einmal.
const FUE_ABL_ORT = 'todo-app-geteilt'; // wie in app/sw.js
const FUE_ABL_TAG = 5; // so viele Aufgaben aus „Mein Tag“ stehen gleich im Blatt
const FUE_AG_ABLEGEN = {
  /** Für „Zuletzt geöffnet“: wer die Aufgabe offen hatte und dann scannt, meint meistens sie */
  _ablMerken(x) { fueMerk('fue-zuletzt', JSON.stringify({ e: x.e, u: x.it.uid, t: Date.now() })); },
  _ablZuletzt() {
    try { const z = JSON.parse(fueMerk('fue-zuletzt') || 'null'); return z && Date.now() - z.t < 864e5 ? z : null; } catch (e) { return null; }
  },
  /** Fenster der App-Hülle: diese Karte läuft darin selbst oder als Live-Seite in ihrem iframe */
  _ablFenster() {
    if (window.__fueHuelle) return window;
    // Noch verdeckt hinter den Karten der Hülle: Die fragen selbst
    try { return window.parent !== window && window.parent.__fueHuelle && !window.frameElement.hasAttribute('aria-hidden') ? window.parent : null; } catch (e) { return null; }
  },
  _ablPruefen() {
    if (this._abl || !this._ent) return;
    const w = this._ablFenster(); const n = w && new URLSearchParams(w.location.search).get('geteilt'); if (!n) return;
    this._abl = true; const fertig = () => { this._abl = false; const q = new URLSearchParams(w.location.search); q.delete('geteilt'); try { w.history.replaceState(w.history.state, '', w.location.pathname + (String(q) ? `?${q}` : '')); } catch (e) { /* Adresse bleibt */ } };
    this._ablHolen().then(async (dateien) => {
      // Ohne gemerkten Stand kommen die Aufgaben erst kurz nach der Karte
      for (let i = 0; i < 30 && !(this.isConnected && this._items.length); i++) await fuePause(100);
      if (!this.isConnected) { this._abl = false; return; }
      if (!dateien.length) { fertig(); fueOffline.hinweis('Es ist keine Datei angekommen', 5000); return; }
      this._ablFragen(dateien, fertig);
    });
  },
  async _ablHolen() {
    try {
      const c = await caches.open(FUE_ABL_ORT);
      return await Promise.all((await c.keys()).map(async (k) => { const r = await c.match(k); return new File([await r.blob()], decodeURIComponent(r.headers.get('X-Name')), { type: r.headers.get('Content-Type') }); }));
    } catch (e) { return []; }
  },
  /** Die abgelegten Dateien löschen, sobald keine mehr davon hochlädt */
  _ablAufraeumen() { if (!this._abl && !(this._hoch || []).some((h) => h.datei && !h.fehler)) try { caches.delete(FUE_ABL_ORT); } catch (e) { /* ohne https gibt es keinen Speicher */ } },
  _ablFragen(dateien, fertig) {
    const namen = dateien.map((f) => f.name).join(', '); const h = this._heute();
    const titel = dateien.length === 1 ? 'Wohin mit der Datei?' : 'Wohin mit den Dateien?';
    const alle = () => this._aufgaben().filter((x) => x.it.status === 'needs_action' && !String(x.it.uid).startsWith('off-'));
    let gewaehlt = false; let laeuft = false; let jetzt;
    const b = fueStufen(this._el.haupt, titel, () => { if (!gewaehlt) { fertig(); this._ablAufraeumen(); } });
    const zeige = (seite) => { jetzt = seite; b.seite(seite); };
    // Hochladen geht nur mit Verbindung: Beim Start der App kann sie noch ein paar Sekunden fehlen
    const mit = async (tun) => {
      if (laeuft) return; laeuft = true;
      const hier = jetzt; const sagen = (t) => { if (jetzt === hier && b.da()) b.seite({ ...hier, text: t }); };
      try {
        if (!fueOffline.netz() && navigator.onLine !== false) { sagen('Verbindet …'); for (let i = 0; !fueOffline.netz() && navigator.onLine !== false && i < 50; i++) await fuePause(200); }
        if (!b.da()) return;
        if (!fueOffline.netz()) { sagen('Keine Verbindung zu Home Assistant'); fueHaptik('warning'); return; }
        const x = await tun(); if (!b.da()) return;
        gewaehlt = true; b.zu(); fertig(); fueHaptik('light');
        this._ablAn(x, dateien);
      } catch (e) { sagen('Aufgabe ließ sich nicht anlegen'); fueHaptik('warning'); } finally { laeuft = false; }
    };
    const sym = (i) => { const s = fueSym(i, 24); s.style.flex = 'none'; return s; };
    const zeile = (x) => ({ bild: sym('mdi:circle-outline'), name: x.it.summary, klein: () => fueOhneEmoji(this._zeilenName(x.k)), tun: () => mit(async () => ({ e: x.e, uid: x.it.uid })) });
    const anfang = () => {
      const l = alle(); const z = this._ablZuletzt(); const zu = z && l.find((x) => x.e === z.e && x.it.uid === z.u);
      const tag = l.filter((x) => x !== zu && this._inSicht(x, 'Mein Tag', h)).slice(0, FUE_ABL_TAG);
      zeige({ titel, text: namen, zeilen: [
        ...(zu ? ['Zuletzt geöffnet', zeile(zu)] : []),
        ...(tag.length ? ['Mein Tag', ...tag.map(zeile)] : []),
        'Oder',
        ...(l.length ? [{ bild: sym('mdi:format-list-bulleted'), name: 'Andere Aufgabe', klein: () => 'Aufgabe aus einer Liste wählen', tun: () => listen() }] : []),
        { bild: sym('mdi:plus'), name: 'Neue Aufgabe', klein: () => 'Heißt erst einmal wie die Datei', tun: () => mit(() => this._ablNeu(dateien[0].name)) },
      ] });
    };
    const listen = () => {
      const l = alle();
      const ks = [...this._listen(), ...this._geteilt().map((g) => 'g:' + g.n)].map((k) => ({ k, da: l.filter((x) => x.k === k) })).filter((x) => x.da.length);
      zeige({ titel: 'Welche Liste?', zurueck: anfang, zeilen: ks.map(({ k, da }) => ({ bild: fueListenSym(this._name(k), k.startsWith('g:') ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 24), name: fueOhneEmoji(this._zeilenName(k)), klein: () => `${da.length} offen`, tun: () => aufgaben(k) })) });
    };
    const aufgaben = (k) => zeige({ titel: 'Welche Aufgabe?', zurueck: listen, zeilen: alle().filter((x) => x.k === k).map((x) => ({ ...zeile(x), klein: null })) });
    anfang();
  },
  /** Neue Aufgabe für heute, direkt über die Verbindung: Zum Hochladen braucht es die Kennung von Home Assistant */
  async _ablNeu(datei) {
    const n = datei.replace(/\.[^.]{1,5}$/, '').replace(/[_\s]+/g, ' ').trim() || 'Datei'; const k = this._std(); const c = new Date().toISOString();
    const net = fueOffline.netz(); const e = this._ent;
    const m = { l: k, day: this._heute(), d: '', r: '', rn: 0, s: 'Offen', sub: [], no: '', c, cp: fueIch(this._hass) };
    await net.callService('todo', 'add_item', { entity_id: e, item: n, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, e)) });
    this._frisch = { n, c, t: Date.now() };
    const r = await net.callWS({ type: 'todo/item/list', entity_id: e });
    return { e, uid: r.items.find((i) => (i.description || '').includes(c)).uid };
  },
  /** Aufgabe öffnen, Dateien hochladen und den Abschnitt „Dateien“ zeigen */
  async _ablAn({ e, uid }, dateien) {
    const finde = () => this._aufgaben().find((x) => x.e === e && x.it.uid === uid);
    const da = finde(); this._hoch = this._hoch || [];
    const g = (fueKA(this._hass.states[this._config.konfig]) || {}).dateien;
    if (!g) { fueOffline.hinweis('Hochladen fehlgeschlagen', 5000); return; }
    this._hochladen(e, uid, dateien, (da && da.m.f) || [], g);
    // Eine neue Aufgabe erscheint erst mit der nächsten Meldung von Home Assistant
    for (let i = 0; !finde() && i < 50; i++) await fuePause(100);
    const x = finde(); if (!x) return;
    this._drueberZu(); this._sicht = this._inSicht(x, 'Mein Tag', this._heute()) ? 'Mein Tag' : x.k; this._sel = uid; this._zeichnen();
    await fuePause(450); const d = this.shadowRoot.querySelector('.det');
    if (d && d._uid === uid && d._anhang) d._anhang.scrollIntoView({ block: 'center', behavior: fueRuhig() ? 'auto' : 'smooth' });
  },
};
