// Mehrfachauswahl der Aufgaben (Rahmen: bausteine/auswahl.js)
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_AUSWAHL = {
  _mitWahl(andere, gewaehlt, neu, text) {
    const w = document.createElement('div'); w.className = 'mit'; w.appendChild(fueText('span', 'lbl', text));
    andere.forEach((x) => {
      const st = this._hass.states[x];
      const b = document.createElement('span'); b.className = 'pp' + (gewaehlt.has(x) ? ' an' : ''); fueTaste(b, 'button');
      b.append(this._avatar(x), document.createTextNode((st && st.attributes.friendly_name) || x));
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { if (gewaehlt.has(x)) gewaehlt.delete(x); else gewaehlt.add(x); neu(); });
      w.appendChild(b);
    });
    return w;
  },
  // Mehrfachauswahl (FUE_AUSWAHL)
  /** nur in den Listen: in „Mein Tag“ will Milan sie nicht (22.12.2026), bei der Suche passt sie nicht */
  _awGeht() { return !this._suchAn && !!this._sicht && this._sicht !== 'Mein Tag'; },
  _awOffen() { return this._aw ? this : this._ek && this._ek._aw ? this._ek : null; },
  _awVor() { this._sel = null; this._offenWisch = null; this._kontextZu(); if (this._feld) this._feld.zu(); if (this._addInp) this._addInp.blur(); },
  _awMitte() { return this._el.haupt; },
  _awWahl() { const ids = this._aw.ids; const l = this._aufgaben().filter((x) => ids.has(x.it.uid)); return this._awDa.map((u) => l.find((x) => x.it.uid === u)).filter(Boolean); },
  _awTaten() {
    const xs = this._awWahl(); const uid = (x) => x.it.uid; const istOffen = (x) => x.it.status === 'needs_action';
    const zu = xs.length > 0 && !xs.some(istOffen);
    const da = (u) => this._aufgaben().find((y) => y.it.uid === u);
    const status = (u, an) => { const y = da(u); return y ? this._speichern(y.it, { ...y.m, s: an ? 'Erledigt' : 'Offen', x: an ? fueIch(this._hass) : '', xt: an ? new Date().toISOString() : '' }, { status: an ? 'completed' : 'needs_action' }) : null; };
    const n = xs.length;
    return {
      fertig: zu ? ['mdi:restore', 'Wieder öffnen', () => { fueHaptik('light'); this._awEnde(); this._awNacheinander(xs.map(uid), (u) => status(u, false)); }]
        : ['mdi:check-circle-outline', 'Erledigt', () => {
          const offen = xs.filter(istOffen);
          const los = fueAwFrei(offen, uid, (x) => { const s = this._sperre(x); return { offen: s.offen.map((f) => f.it.uid), unbekannt: s.unbekannt }; }).map(uid);
          const rest = offen.map(uid).filter((u) => !los.includes(u));
          if (rest.length) fueOffline.hinweis(rest.length === 1 ? '1 Aufgabe wartet noch auf eine andere' : `${rest.length} Aufgaben warten noch auf andere`, 5000);
          fueHaptik(los.length ? 'success' : 'warning');
          this._abhaken = this._abhaken || new Set(); los.forEach((u) => this._abhaken.add(u));
          this._awNach(rest); if (!los.length) return;
          // Höchstens eine Bärenszene je Aktion, und nur am Balken von „Mein Tag“
          const fo = this._fo; const fr = this._sicht === 'Mein Tag' && fo && fo.el.isConnected ? fo.el.getBoundingClientRect() : null;
          if (fr && fr.width && fr.top >= 0 && fr.bottom <= window.innerHeight && !fueRuhig() && fueZaehl('fue-baer-ab')) {
            fueBaerBalken(this.shadowRoot, fo, FUE_BALKEN_ARTEN[Math.floor(Math.random() * FUE_BALKEN_ARTEN.length)], fo.gesamt ? Math.min(1, (fo.fertig + los.length) / fo.gesamt) : 1);
          }
          this._awAbhaken(los, '.t', (u) => status(u, true));
        }],
      ziel: ['mdi:folder-move-outline', 'Verschieben'],
      titel: n === 1 ? '1 Aufgabe verschieben nach' : `${n} Aufgaben verschieben nach`,
      ziele: [...this._listen().map((l) => ['mdi:format-list-bulleted', l, l]),
        ...(this._geteilt().length ? [null, ...this._geteilt().map((l) => ['mdi:account-multiple-outline', l.n, 'g:' + l.n])] : []),
        ...(this._config.einkauf && !zu ? [null, ['mdi:cart-outline', 'Einkaufsliste', '@einkauf']] : [])],
      ziehen: (ziel) => {
        // Auf die Einkaufsliste nur Offenes, wie im Menü einer einzelnen Aufgabe
        const wahl = xs.filter((x) => x.k !== ziel); const los = wahl.filter((x) => istOffen(x) || ziel !== '@einkauf');
        const rest = wahl.filter((x) => !los.includes(x)).map(uid);
        if (rest.length) fueOffline.hinweis(rest.length === 1 ? '1 erledigte Aufgabe bleibt in ihrer Liste' : `${rest.length} erledigte Aufgaben bleiben in ihrer Liste`, 5000);
        fueHaptik('light'); this._awNach(rest);
        los.forEach((x) => (ziel === '@einkauf' ? fueZuklappen(this._wrVon(uid(x))) : this._rausKlappen(x, x.m, ziel)));
        this._awNacheinander(los.map(uid), (u) => { const y = da(u); return y ? this._umziehen(y, this._kopie(y.m), ziel) : null; });
      },
      weg: () => {
        this._awEnde(); xs.forEach((x) => fueZuklappen(this._wrVon(uid(x))));
        [...new Set(xs.map((x) => x.e))].forEach((ent) => this._awLoeschen(ent, xs.filter((x) => x.e === ent).map(uid)));
      },
    };
  },
  _rausKlappen(x, nm, k) {
    if (!this._sicht || this._inSicht({ ...x, m: nm, k: k === undefined ? x.k : k }, this._sicht, this._heute())) return;
    fueZuklappen(this._wrVon(x.it.uid));
  },
};
