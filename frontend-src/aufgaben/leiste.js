// Untere Leiste, Übergang zwischen den Ansichten und Anbindung der Einkaufskarte
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_LEISTE = {
  _railSymbol() { const rk = this._el && this._el.nav.querySelector('.rk'); if (rk) rk.replaceChildren(fueSym(this._el.w.classList.contains('breit') ? 'mdi:menu-open' : 'mdi:menu')); },
  /** Einkauf in der Listen-Karte: Knöpfe in der App-Leiste aktuell halten, FAB-Eingabe wieder schließen */
  _ekAnbinden() {
    const ek = this._ek;
    ek.addEventListener('fue-ek', () => { if (this._sicht === 'Einkauf') this._ekKnoepfe(); });
    ek.addEventListener('fue-aw', () => { this._el.card.classList.toggle('ekauswahl', !!ek._aw); this._ekKnoepfe(); setTimeout(() => this._wache(), 0); });
    ek.addEventListener('fue-ek-zu', () => { ek.removeAttribute('eingeben'); this._el.card.classList.remove('eingeben'); });
    ek.addEventListener('fue-ek-auf', () => { if (this._sicht !== 'Einkauf' || !this._el.card.classList.contains('nv')) return; ek.setAttribute('eingeben', ''); this._el.card.classList.add('eingeben'); });
    ek.addEventListener('focusout', () => setTimeout(() => {
      if (!ek.hasAttribute('eingeben')) return;
      const a = ek.shadowRoot && ek.shadowRoot.activeElement; const box = ek._el && ek._el.eingabe;
      if ((box && a && box.contains(a)) || (ek._el && ek._el.inp && ek._el.inp.value)) return;
      ek.removeAttribute('eingeben'); this._el.card.classList.remove('eingeben');
    }, 120));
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
  _leiste() {
    if (this._sicht === 'Einkauf' || !this._sel) { document.documentElement.style.overscrollBehaviorY = ''; if (document.body) document.body.style.overscrollBehaviorY = ''; }
    const card = this._el.card; const l = this._el.leiste; if (!l || !card.classList.contains('nv')) return;
    const s = this._sicht || 'Mein Tag';
    card.classList.toggle('ek', s === 'Einkauf');
    card.classList.toggle('stat', s === 'Statistik');
    l.querySelector('.fab').setAttribute('aria-label', s === 'Einkauf' ? 'Neuer Artikel' : 'Neue Aufgabe');
    const an = s === 'Mein Tag' ? 'Mein Tag' : s === 'Einkauf' ? 'Einkauf' : 'listen';
    let name = 'Listen'; try { if (an === 'listen') name = fueEmoji(this._titel(s)).rest || 'Listen'; } catch (e) { /* egal */ }
    const knoepfe = [['Mein Tag', 'mdi:white-balance-sunny', 'Mein Tag'], ['listen', s === 'Statistik' ? 'mdi:chart-box-outline' : 'mdi:format-list-bulleted', name], ['Einkauf', 'mdi:cart-outline', 'Einkauf']];
    // Die drei Knöpfe bleiben über alle Neuzeichnungen stehen; beim Wechsel wächst die Markierung am neuen Knopf auf,
    // am alten schrumpft sie. Die neue Breite wird erst nach dem ganzen Neubau gemessen, sonst rechnet der Browser das
    // Layout doppelt; die alte ist gemerkt, nur mitten in einer Bewegung wird sie gelesen
    if (!this._lbs) {
      this._lbs = knoepfe.map(([z]) => {
        const b = document.createElement('button'); b.className = 'lb'; b.append(document.createElement('ha-icon'), document.createElement('span'));
        b.addEventListener('click', () => {
          if (z === 'listen') { card.classList.add('menu'); if (this._wache) this._wache(); return; }
          card.classList.remove('eingeben'); if (this._sicht === z) return;
          this._sicht = z; this._sel = null; this._neuOffen = false; this._zeichnen();
        });
        return b;
      });
      l.firstChild.replaceChildren(...this._lbs);
    }
    const stand = `${an}|${name}`;
    if (this._lbStand !== stand) {
      const vor = this._ohneBlende ? [] : this._lbs.map((b, i) => (b._an || (this._lbBreit && !this._lbBreit[i]) ? b.getBoundingClientRect().width : (this._lbBreit || [])[i]));
      this._lbStand = stand;
      this._lbs.forEach((b, i) => {
        const [z, ic, t] = knoepfe[i];
        if (b._an) { b._an.cancel(); b._an = null; }
        b.lastChild.getAnimations().forEach((a) => a.cancel());
        b.classList.remove('geht'); b.classList.toggle('an', z === an); b.setAttribute('aria-label', z === 'listen' ? 'Listen' : t);
        if (b.firstChild.getAttribute('icon') !== ic) b.firstChild.setAttribute('icon', ic);
        b.lastChild.textContent = t;
      });
      queueMicrotask(() => {
        const breit = this._lbBreit = this._lbs.map((b) => b.getBoundingClientRect().width);
        if (fueRuhig()) return;
        this._lbs.forEach((b, i) => {
          if (!vor[i] || !breit[i] || Math.abs(vor[i] - breit[i]) < 1) return;
          const a = b._an = b.animate([{ width: `${vor[i]}px`, overflow: 'hidden' }, { width: `${breit[i]}px`, overflow: 'hidden' }], { duration: 300, easing: FUE_GLEIT });
          a.finished.then(() => { if (b._an === a) { b._an = null; b.classList.remove('geht'); } }, () => {});
          if (b.classList.contains('an')) b.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 60, easing: 'ease-out', fill: 'backwards' });
          else { b.classList.add('geht'); b.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }); }
        });
      });
    }
    const add = this._addBox;
    if (add && !add._leiste) {
      add._leiste = true;
      add.addEventListener('focusout', () => setTimeout(() => { if (!add.contains(this.shadowRoot.activeElement) && !(this._addInp && this._addInp.value)) card.classList.remove('eingeben'); }, 300));
    }
  },
};
