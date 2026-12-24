// Tastenkürzel am PC: N neue Aufgabe oder neuer Artikel, / Suche, Strg+Z holt das Letzte zurück (solange „Rückgängig“ steht)
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_TASTEN = {
  _tastenAn() {
    if (!this._taste) this._taste = (e) => this._tasteGedrueckt(e);
    // vor Home Assistant, das eigene Kürzel auf einzelnen Buchstaben hat
    window.addEventListener('keydown', this._taste, true);
  },
  _tastenAus() { if (this._taste) window.removeEventListener('keydown', this._taste, true); },
  _tasteGedrueckt(e) {
    if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey || !this._ent || !this.getClientRects().length) return;
    const pfad = e.composedPath(); const z = pfad[0];
    if (!z || (z.matches && z.matches('input,textarea,select,[contenteditable]')) || z.isContentEditable || pfad.some((n) => /dialog/.test(n.localName || ''))) return;
    const strg = e.ctrlKey || e.metaKey; const k = (e.key || '').toLowerCase();
    let tat = null;
    if (strg) { if (k === 'z' && !e.shiftKey && fueRueck.offen()) tat = () => fueRueck.zurueck(); } else if (!this._verdeckt()) {
      if (k === 'n') tat = () => this._neuTippen(); else if (k === '/') tat = () => this._sucheAuf();
    }
    if (!tat) return;
    e.preventDefault(); e.stopImmediatePropagation(); tat();
  },
  /** Ein Blatt, Menü oder eine Auswahl steht davor: Kürzel würden dahinter etwas tun */
  _verdeckt() { return !!(this._grpDlg || this._neuOffen || this._listMenue || this._km || this._notizVoll || this._nuOffen || this._awOffen() || this.shadowRoot.querySelector('.wahl')); },
  _neuTippen() {
    if (this._suchAn || this._sicht === 'Statistik') this._zeige(this._sicht === 'Statistik' ? 'Mein Tag' : this._sicht);
    const ek = this._ekSicht(); const f = ek ? this._ek._feld : this._feld;
    if (this.clientWidth <= 720) f.auf(this._leiste.el); else (ek ? this._ek._el.inp : this._addInp).focus();
  },
  _sucheAuf() {
    if (this._ekSicht() || this._sicht === 'Statistik') this._zeige('Mein Tag');
    this._suchAn = true; this._suche = ''; this._zeichnen();
  },
};
