// Was die App-Hülle (huelle-src/) von den Karten wissen und wollen darf. Sie ruft nur diese Methoden auf und sieht nicht
// selbst in die Karte hinein. Hülle und Karten können kurz aus verschiedenen Versionen stammen: Namen hier nicht ändern.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_HUELLE = {
  /** Mitten in etwas, das ein Seitenwechsel abbräche: Menü, Auswahlfeld, Kurzmenü, Notiz im Vollbild, Hochladen, Artikel offen oder in Bewegung */
  belegt() {
    // Einstellungen, Seite zum Teilen mit einem anderen Haushalt: Sie gehen beim Wechsel nicht mit
    if (this._hhLaeuft || (this._grpDlg && (this._grpDlg.ganz || String(this._grpDlg.art).startsWith('hh-')))) return true;
    // „Neue Gruppe“, „Neue Liste“ und „Liste bearbeiten“: Die Auswahl darin ist noch nicht gespeichert
    if ((this._grpDlg && this._grpDlg.art === 'neu') || this._neuOffen || (this._listMenue && this._listMenue === this._sicht)) return true;
    if (this._menue.offen || (this._hoch || []).some((h) => !h.fehler) || String(this._sel || '').startsWith('off-')) return true;
    if (this.shadowRoot.querySelector('.wahl-s, .km-s, .nw.voll')) return true;
    const ek = this._ekSicht() && this._ek;
    return !!(ek && (ek._zug || ek.shadowRoot.querySelector('.ed, .wahl-s')));
  },
  /** Steht so da wie frisch geladen: nichts offen, auch keine Aufgabe */
  wieFrisch() { return !this.belegt() && !this._sel; },
  offeneAufgabe() { return this._sel || null; },
  /** Diese Seite löst die Karten der Hülle ab (app/index.html), die mit dem gemerkten Stand gestartet sind. Hat der
   *  Nutzer dort inzwischen die Ansicht gewechselt, hier dieselbe zeigen. */
  uebernimm(k) {
    let a = k._ek; let b = this._ek; let neu = false;
    // Beide müssen dieselbe Einkaufsliste zeigen
    if (a && b && a._sicht !== b._sicht) { a = null; b = null; }
    if (a && b && a._gross !== b._gross) { b._modus(a._gross); neu = true; }
    if (a && b && a._tab !== b._tab) { b._tab = a._tab; b._zeichnen(); }
    if (k._sicht && k._sicht !== this._sicht) { this._sicht = k._sicht; this._sel = null; this._verlauf = [...(k._verlauf || [])]; this._gNeuBis = Math.max(this._gNeuBis || 0, k._gNeuBis || 0); neu = true; }
    if (k._sicht === 'Statistik') ['_stTab', '_stArt', '_stVers'].forEach((x) => { if (k[x] !== this[x]) { this[x] = k[x]; neu = true; } });
    // Offene Aufgabe mitnehmen
    if ((k._sel || null) !== (this._sel || null)) { this._sel = k._sel || null; neu = true; }
    // Dort eben anders sortiert: übernehmen und an Home Assistant schicken
    if (this._ordNeu()) neu = true;
    // Ohne Übergang, zu sehen ist die Ansicht ja schon
    if (neu) { this._ohneBlende = true; try { this._zeichnen(); } finally { this._ohneBlende = false; } }
    // Laufende Mehrfachauswahl mitnehmen
    [[k, this], [a, b]].forEach(([von, zu]) => { if (von && zu && von._aw && !zu._aw) zu._awStart(von._aw.ids); });
  },
  /** Offene Aufgabe an derselben Stelle zeigen wie in der abgelösten Karte k */
  blattRollen(k) {
    const [von, nach] = [k, this].map((x) => x.shadowRoot.querySelector('.det'));
    if (von && nach) nach.scrollTop = von.scrollTop;
  },
};
