// Abhaken, Löschen und Umräumen von Artikeln zurücknehmen (Rahmen: bausteine/rueckgaengig.js)
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_EK_RUECK = {
  _ekRueck(its, icon, was, zurueck) {
    if (!its.length) return;
    const m = this._meta(its[0]);
    fueRueck.zeigen(this, { icon, was, mitte: this._el.liste, titel: its.length === 1 ? (m && m.n) || its[0].summary : `${its.length} Artikel`,
      zurueck: () => { this._heim = { ids: new Set(its.map((i) => i.uid)), t: Date.now() }; zurueck(); } });
  },
  /** Zurückgeholtes kurz hervorheben, damit man sieht, wo es wieder steht */
  _heimMarke(it, wr) {
    const h = this._heim; const seit = h && Date.now() - h.t; if (!h || seit > 1600 || !h.ids.has(it.uid)) return;
    wr.classList.add('heim'); wr.style.setProperty('--fue-seit', `-${seit}ms`);
  },
  /** vorher(uid): Abhaken anhalten, das noch nicht gespeichert ist (dann true) */
  _ekRueckFertig(its, vorher) {
    this._ekRueck(its, 'mdi:cart-check', 'Im Wagen', () => this._awNacheinander(its, (i) => {
      if (vorher && vorher(i.uid)) return null;
      const da = this._items.find((y) => y.uid === i.uid); if (!da) return null; const m = this._meta(da);
      return this._svc('todo', 'update_item', { entity_id: this._config.entity, item: i.uid, status: 'needs_action', ...(m ? { description: '⚙ ' + JSON.stringify({ ...m, x: '', xt: '', xs: undefined }) } : {}) });
    }));
  },
  _ekLoeschen(its) { this._ekRueck(its, 'mdi:trash-can-outline', 'Gelöscht', fueOffline.loeschen(this._hass, this._config.entity, its.map((i) => i.uid))); },
};
