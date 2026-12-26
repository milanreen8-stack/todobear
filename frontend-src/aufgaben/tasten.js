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
  /** knopf: die Lupe in der App-Leiste. Ihr Abstand vom rechten Rand bleibt, damit ein zweiter Tipp sie wieder trifft */
  _sucheAuf(knopf) {
    if (this._suchAn) { this._suchInp.focus(); return; }
    const leiste = knopf && knopf.closest('.appbar .abk');
    const rechts = leiste ? leiste.lastElementChild.getBoundingClientRect().right - knopf.getBoundingClientRect().right : 0;
    const von = { sicht: this._sicht || 'Mein Tag', sel: this.clientWidth > 720 ? this._sel : null, rechts };
    this._drueberZu(); this._sel = null; this._suchVon = von;
    this._sicht = this._ekSicht() || von.sicht === 'Statistik' ? 'Mein Tag' : von.sicht;
    this._suchAn = true; this._zeichnen();
  },
  /** Suche schließen, egal womit (Suchknopf, Kreuz, Esc, Zurück): Man steht wieder dort, wo man sie geöffnet hat */
  _sucheZu() {
    const von = this._suchVon; this._drueberZu(); this._keep = null;
    if (von) {
      if (von.sicht !== this._sicht && this._verlauf && this._verlauf[this._verlauf.length - 1] === von.sicht) this._verlauf.pop();
      this._sicht = von.sicht; this._sel = von.sel; this._zurueck = true;
    }
    this._zeichnen();
  },
  /** Beschriftung der Suchknöpfe: Offen schließen sie die Suche */
  _suchText(b) {
    const t = this._suchAn ? 'Suche schließen' : 'Suchen';
    b.title = !this._suchAn && matchMedia('(hover:hover)').matches ? 'Suchen (/)' : t; b.setAttribute('aria-label', t);
  },
};
