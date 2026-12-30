// Untere Leiste, Übergang zwischen den Ansichten und Anbindung der Einkaufskarte
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_LEISTE = {
  /** Karte der gewählten Einkaufsliste: die eigene oder die eines anderen Haushalts, jede wird einmal gebaut */
  _ekWaehlen() {
    if (this._sicht !== 'Einkauf' && !this._ekHaus()) this._sicht = 'Einkauf'; // gibt es nicht mehr
    const s = this._sicht; const haus = s === 'Einkauf' ? null : this._ekHaus(); this._eks = this._eks || new Map();
    let ek = this._eks.get(s);
    // Die Liste heißt in Home Assistant inzwischen anders
    if (ek && haus && ek._config.entity !== haus.list) ek = null;
    if (!ek) {
      ek = document.createElement('todo-app-einkauf'); ek._sicht = s; this._eks.set(s, ek);
      ek.setAttribute('eingebettet', ''); ek.toggleAttribute('seite', this.hasAttribute('seite')); fueFarbenSetzen(ek, this._fbVars); this._ek = ek; this._ekAnbinden();
      ek.setConfig({ ...(haus ? { haus: haus.id, entity: haus.list, historie: '' } : { entity: this._config.einkauf }), konfig: this._config.konfig, farben: this._config.farben });
      if (haus) { ek._hausStand = () => { const h = this._ekHaus(s); return h ? this._hhStand(h.h) : ''; }; ek._hausEnde = () => this._ekEnde(haus.id); } else ek._teilZeile = () => this._hhEinkauf();
      ek.hass = this._hass;
    }
    this._ek = ek;
  },
  /** Einkaufslisten anderer Haushalte für den Fall ohne Netz merken, auch wenn sie noch niemand geöffnet hat */
  _ekHolen() {
    if (!fueOffline.verbunden()) return; this._ekGeholt = this._ekGeholt || new Set();
    fueEkHaeuser(this._hass).forEach(({ list }) => {
      if (this._ekGeholt.has(list) || !fueOffline.alt(list, 12 * 3600000)) return; this._ekGeholt.add(list);
      this._hass.callWS({ type: 'todo/item/list', entity_id: list }).then((r) => fueOffline.speichern(list, (r && r.items) || []), () => this._ekGeholt.delete(list));
    });
  },
  /** Einkauf in der Listen-Karte: Knöpfe in der App-Leiste aktuell halten, FAB-Eingabe wieder schließen */
  _ekAnbinden() {
    const ek = this._ek;
    ek.addEventListener('fue-ek', () => { if (ek === this._ek && this._ekSicht()) { this._ekKnoepfe(); this._abtZeichnen(); } });
    ek.addEventListener('fue-aw', () => { this._el.card.classList.toggle('ekauswahl', !!ek._aw); this._leiste.weg('ekauswahl', !!ek._aw); this._ekKnoepfe(); setTimeout(() => this._wache(), 0); });
    ek.addEventListener('fue-ek-feld', () => this._feldLage());
    ek.addEventListener('fue-ek-zug', () => this._leiste.weg('ekzug', !!ek._zug, 'flott'));
  },
  /** Am Handy in der App: „Auswählen“ und „Einkaufsmodus“ als Symbole in der App-Leiste (wie Suche bei Aufgaben) */
  _ekKnoepfe() {
    const ek = this._ek; const abk = this._el.abk; if (!ek || !abk) return;
    const app = this._el.card.classList.contains('app');
    ek.toggleAttribute('appleiste', app); ek.toggleAttribute('seite', this.hasAttribute('seite'));
    if (!app || !this._ekSicht() || this.clientWidth > 720) return;
    const k = (icon, titel, an, fn) => {
      const b = document.createElement('button'); b.className = 'knopf' + (an ? ' an' : ''); b.title = titel; b.setAttribute('aria-label', titel); b.setAttribute('aria-pressed', an ? 'true' : 'false');
      b.appendChild(fueSym(icon)); b.addEventListener('click', fn); return b;
    };
    if (ek._aw) { abk.replaceChildren(); return; }
    abk.replaceChildren(...(ek._gross || ek._lEdit || !ek._items.length ? [] : [k('mdi:checkbox-multiple-marked-outline', 'Auswählen', false, () => ek._awStart())]), k('mdi:cart-check', 'Einkaufsmodus', !!ek._gross, () => ek._modus(!ek._gross, true)));
  },
  _ekName(k0 = 'Einkauf') {
    if (k0 !== 'Einkauf') {
      const d = this._ekHaus(k0); if (!d) return 'Einkauf'; const st = this._hass.states[d.list];
      return `${d.emoji ? d.emoji + ' ' : ''}${(st && st.attributes.friendly_name) || d.name}`;
    }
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
      if (z === 'listen') { this._menue.auf(); if (this._wache) this._wache(); return; }
      if (this._feld) this._feld.zu();
      if (this._ek) this._ek._feld.zu();
      if (this._sicht !== z || this._drueber()) this._zeige(z);
    }, () => {
      const f = this._ekSicht() ? this._ek && this._ek._feld : this._feld;
      if (f) f.auf(this._leiste.el);
    });
    this.addEventListener('fue-aw', () => this._leiste.weg('auswahl', !!this._aw));
  },
  _leisteZeigen() {
    if (this._ekSicht() || !this._sel) this._blatt.sperren(false);
    const s = this._sicht || 'Mein Tag'; const ek = this._ekSicht(s); const an = ek ? 'Einkauf' : s === 'Mein Tag' ? s : 'listen'; const haus = ek && this._ekHaus(s);
    let name = 'Listen'; try { if (an === 'listen') name = fueListenTeile(this._name(s)).rest || 'Listen'; } catch (e) { /* egal */ }
    this._leiste.zeigen(this._suchAn ? '' : an, [['mdi:white-balance-sunny', 'Mein Tag', 'Mein Tag'], [s === 'Statistik' ? 'mdi:chart-box-outline' : 'mdi:format-list-bulleted', name, 'Listen'], ['mdi:cart-outline', haus ? haus.h.name : 'Einkauf', 'Einkauf']],
      s === 'Statistik' ? null : ek ? 'Neuer Artikel' : 'Neue Aufgabe', this._ohneBlende);
  },
  /** nach jedem Zeichnen: Rollbereich, und das offene Detailblatt am Handy verdrängt die Leiste */
  _nachZeichnen() {
    this._rollZiel();
    const d = this._blatt.offen(); if (!d || !this._blatt.faehrt(d)) this._leiste.weg('detail', !!d, 'gleich');
  },
};
