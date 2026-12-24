// Erledigen, Löschen und Verschieben zurücknehmen (Rahmen: bausteine/rueckgaengig.js)
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_RUECK = {
  _rueck(xs, icon, was, zurueck) {
    if (!xs.length) return;
    fueRueck.zeigen(this, { icon, was, mitte: this._el.haupt, titel: xs.length === 1 ? xs[0].it.summary : `${xs.length} Aufgaben`,
      zurueck: () => { this._heim = { ids: new Set(xs.flatMap((x) => [x.it.uid, x.m.c]).filter(Boolean)), t: Date.now() }; zurueck(); } });
  },
  /** Zurückgeholtes kurz hervorheben, damit man sieht, wo es wieder steht */
  _heimMarke(x, wr) {
    const h = this._heim; const seit = h && Date.now() - h.t; if (!h || seit > 1600 || !(h.ids.has(x.it.uid) || h.ids.has(x.m.c))) return;
    wr.classList.add('heim'); wr.style.setProperty('--fue-seit', `-${seit}ms`);
  },
  /** vorher(uid): Abhaken anhalten, das noch nicht gespeichert ist (dann true) */
  _rueckFertig(xs, vorher) {
    this._rueck(xs, 'mdi:check', 'Erledigt', () => this._awNacheinander(xs, (x) => {
      if (vorher && vorher(x.it.uid)) return null;
      const y = this._aufgaben().find((z) => z.it.uid === x.it.uid); if (!y) return null;
      return this._speichern(y.it, { ...y.m, s: x.m.s && x.m.s !== 'Erledigt' ? x.m.s : 'Offen', x: '', xt: '' }, { status: 'needs_action' });
    }));
  },
  _loeschen(xs) {
    const zurueck = [...new Set(xs.map((x) => x.e))].map((e) => fueOffline.loeschen(this._hass, e, xs.filter((x) => x.e === e).map((x) => x.it.uid)));
    this._rueck(xs, 'mdi:trash-can-outline', 'Gelöscht', () => zurueck.forEach((f) => f()));
  },
  /** Verschieben mit „Rückgängig“. xs: Aufgaben, wie sie vorher waren */
  _verschieben(xs, ziel) {
    const fertig = this._awNacheinander(xs.map((x) => x.it.uid), (u) => { const y = this._aufgaben().find((z) => z.it.uid === u); return y ? this._umziehen(y, this._kopie(y.m), ziel) : null; });
    const name = ziel === '@einkauf' ? this._ekName() : this._zeilenName(ziel);
    this._rueck(xs, 'mdi:folder-move-outline', `Jetzt in „${fueOhneEmoji(name)}“`, () => fertig.then(() => this._awNacheinander(xs, (x) => this._zurueckZiehen(x, ziel))));
    return fertig;
  },
  async _zurueckZiehen(x, ziel) {
    if (ziel === '@einkauf') {
      // Im Einkauf steht der Artikel schon eingeordnet („Milch · Rewe“). War er dort schon auf der Liste, bleibt er dort.
      const ek = this._config.einkauf; const seit = Date.now() - 60000; const t = x.it.summary.toLowerCase(); let da = [];
      try { da = fueOffline.verbunden() ? (await this._hass.callWS({ type: 'todo/item/list', entity_id: ek })).items : fueOffline.sicht(ek); } catch (e) { /* dann nur zurück in die Liste */ }
      const neu = da.find((i) => { const m = this._meta(i); return i.status === 'needs_action' && (m.n ? Date.parse(m.c) > seit && t.includes(m.n.toLowerCase()) : t.startsWith(i.summary.toLowerCase())); });
      const daten = { item: x.it.summary, description: '⚙ ' + JSON.stringify(this._fuerEnt(x.m, x.e)) };
      return neu ? fueOffline.umzug(this._hass, ek, neu.uid, x.e, daten) : this._svc('todo', 'add_item', { entity_id: x.e, ...daten });
    }
    // In einer anderen Liste von Home Assistant ist es ein neuer Eintrag: warten, bis er da ist
    const finde = () => this._aufgaben().find((y) => y.k === ziel && (y.it.uid === x.it.uid || (y.it.summary === x.it.summary && y.m.c === x.m.c)));
    for (let i = 0; !finde() && i < 40; i++) await fuePause(100);
    const y = finde(); if (!y) throw new Error('fehlt');
    return this._umziehen(y, { ...this._kopie(y.m), nach: x.m.nach, p: x.m.p, pv: x.m.pv }, x.k);
  },
};
