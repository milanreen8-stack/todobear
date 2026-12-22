// Untere Leiste, Übergang zwischen den Ansichten und Anbindung der Einkaufskarte
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_LEISTE = {
  _railSymbol() { const rk = this._el && this._el.nav.querySelector('.rk'); if (rk) rk.replaceChildren(fueSym(this._el.w.classList.contains('breit') ? 'mdi:menu-open' : 'mdi:menu')); },
  /** Einkauf in der Listen-Karte: Knöpfe in der App-Leiste aktuell halten, FAB-Eingabe wieder schließen */
  _ekAnbinden() {
    const ek = this._ek;
    ek.addEventListener('fue-ek', () => { if (this._sicht === 'Einkauf') this._ekKnoepfe(); });
    ek.addEventListener('fue-aw', () => { this._el.card.classList.toggle('ekauswahl', !!ek._aw); this._leiste.weg('ekauswahl', !!ek._aw); this._ekKnoepfe(); setTimeout(() => this._wache(), 0); });
    ek.addEventListener('fue-ek-feld', () => this._feldLage());
  },
  /** Am Handy in der App: „Läden bearbeiten“ und „Einkaufsmodus“ als Symbole in der App-Leiste (wie Suche bei Aufgaben) */
  _ekKnoepfe() {
    const ek = this._ek; const abk = this._el.abk; if (!ek || !abk) return;
    const app = this._el.card.classList.contains('app');
    ek.toggleAttribute('appleiste', app); ek.toggleAttribute('seite', this.hasAttribute('seite'));
    if (!app || this._sicht !== 'Einkauf' || this.clientWidth > 720) return;
    const k = (icon, titel, an, fn) => {
      const b = document.createElement('button'); b.className = 'knopf' + (an ? ' an' : ''); b.title = titel; b.setAttribute('aria-label', titel); b.setAttribute('aria-pressed', an ? 'true' : 'false');
      b.appendChild(fueSym(icon)); b.addEventListener('click', fn); return b;
    };
    if (ek._aw) { abk.replaceChildren(); return; }
    abk.replaceChildren(k('mdi:store-edit-outline', 'Läden bearbeiten', !!ek._lEdit, () => ek._laedenUmschalten()), ...(ek._gross || ek._lEdit || !ek._items.length ? [] : [k('mdi:checkbox-multiple-marked-outline', 'Auswählen', false, () => ek._awStart())]), k('mdi:cart-check', 'Einkaufsmodus', !!ek._gross, () => ek._modus(!ek._gross, true)));
  },
  _ekName() {
    const e = this._hass.states[this._config.einkauf]; const k = this._hass.states[this._config.konfig];
    const emo = fueKA(k).emoji;
    return `${emo ? emo + ' ' : ''}${(e && e.attributes.friendly_name) || 'Einkauf'}`;
  },
  // Wechsel der Ansicht am Handy weich: Die neue Ansicht blendet nach dem Zeichnen ein, von Anfang an schwach sichtbar,
  // damit nie ein leeres Bild steht. Die alte bleibt bis dahin voll stehen: Am echten Handy kommt der Klick bis zu
  // 0,3 s nach dem Aufsetzen, früheres Ausblenden flackert (0.20.4). Nur Deckkraft: Eine Verschiebung auf .haupt würde
  // die fest stehenden Teile darin (Eingabefeld, Detailblatt) versetzen, und der Mein-Tag-Balken soll stehen bleiben.
  _blendeEin() {
    (this._blenden || []).forEach((a) => a.cancel()); this._blenden = null;
    if (this._ohneBlende || fueRuhig() || !this._el.card.classList.contains('nv') || this.clientWidth > 720) return;
    const an = this._blenden = [this._el.haupt, this._el.abk].filter(Boolean).map((el) => el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,0,.4,1)' }));
    an[0].finished.then(() => { if (this._blenden === an) this._blenden = null; }, () => {});
  },
  /** Untere Leiste an die Ansicht anpassen (Baustein: bausteine/leiste.js) */
  _leisteBauen(el) {
    this._leiste = fueLeiste(el, ['Mein Tag', 'listen', 'Einkauf'], (z) => {
      if (z === 'listen') { this._el.card.classList.add('menu'); this._leiste.weg('menue', true, 'flott'); if (this._wache) this._wache(); return; }
      if (this._feld) this._feld.zu();
      if (this._ek) this._ek._feld.zu();
      if (this._sicht === z) return;
      this._sicht = z; this._sel = null; this._neuOffen = false; this._zeichnen();
    }, () => {
      const f = this._sicht === 'Einkauf' ? this._ek && this._ek._feld : this._feld;
      if (f) f.auf(this._leiste.el);
    });
    this.addEventListener('fue-aw', () => this._leiste.weg('auswahl', !!this._aw));
  },
  _leisteZeigen() {
    if (this._sicht === 'Einkauf' || !this._sel) { document.documentElement.style.overscrollBehaviorY = ''; if (document.body) document.body.style.overscrollBehaviorY = ''; }
    const s = this._sicht || 'Mein Tag'; const an = s === 'Mein Tag' || s === 'Einkauf' ? s : 'listen';
    let name = 'Listen'; try { if (an === 'listen') name = fueEmoji(this._titel(s)).rest || 'Listen'; } catch (e) { /* egal */ }
    this._leiste.zeigen(an, [['mdi:white-balance-sunny', 'Mein Tag', 'Mein Tag'], [s === 'Statistik' ? 'mdi:chart-box-outline' : 'mdi:format-list-bulleted', name, 'Listen'], ['mdi:cart-outline', 'Einkauf', 'Einkauf']],
      s === 'Statistik' ? null : s === 'Einkauf' ? 'Neuer Artikel' : 'Neue Aufgabe', this._ohneBlende);
  },
  /** nach jedem Zeichnen: Rollbereich, und das offene Detailblatt am Handy verdrängt die Leiste */
  _nachZeichnen() {
    this._rollZiel();
    const d = this._el.haupt.querySelector(':scope > .det'); if (!d || !d._zu) this._leiste.weg('detail', !!d, 'gleich');
  },
};
