class FueListen extends HTMLElement {
  setConfig(config) {
    this._user = config || {};
    this._config = { einkauf: '', konfig: '', geteilt: '', ...config };
    fueM3Schrift();
    this._sicht = fueMerk('fue-listen-sicht'); this._sel = null; this._items = []; this._gItems = []; this._board = false; this._neuMit = new Set(); this._laeuft = 0;
    try { this._board = localStorage.getItem('fue-listen-board') === '1'; } catch (e) { /* egal */ }
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>
      ${FUE_EMO_CSS}${FUE_AG_GRUND_CSS}${FUE_AG_KURZ_CSS}${FUE_M3_BASIS}${FUE_ZEILE_CSS}${FUE_EINGABE_CSS}${FUE_AG_EINGABE_CSS}${FUE_LEISTE_CSS}${FUE_M3_LISTEN}${FUE_AG_NOTIZ_CSS}${FUE_AG_ORDNER_CSS}${FUE_TEI_CSS}${FUE_SEITE_CSS}${FUE_AG_VOR_CSS}${FUE_AG_DATEIEN_CSS}${FUE_WAHL_CSS}${FUE_WDH_CSS}${FUE_AG_SORT_CSS}${FUE_NEU_CSS}${FUE_MENUE_CSS}${FUE_AG_MENUE_CSS}${FUE_FORT_CSS}${FUE_BLATT_CSS}${FUE_AG_DETAIL_CSS}${FUE_STAT_CSS}${FUE_TITELLEISTE_CSS}${FUE_TITELTIPP_CSS}${FUE_AW_CSS}
    </style><ha-card><div class="appbar"><button class="menuk" aria-label="Listen"><ha-icon icon="mdi:menu"></ha-icon></button><span class="netz" role="status" hidden></span><span class="abt"></span><span class="abk"></span></div><div class="chips"></div><div class="w"><div class="nav"></div><div class="haupt"></div></div><div class="schleier"></div>${FUE_LEISTE_HTML}</ha-card>`;
    const r = this.shadowRoot;
    this._el = { chips: r.querySelector('.chips'), w: r.querySelector('.w'), nav: r.querySelector('.nav'), haupt: r.querySelector('.haupt'), card: r.querySelector('ha-card'), abt: r.querySelector('.abt'), abk: r.querySelector('.abk') };
    this._leisteBauen(r.querySelector('.leiste'));
    this._blatt = fueBlatt(this, this._el.w, this._el.haupt, {
      faehrtAb: () => this._leiste.weg('detail', false, '', true),
      zu: () => { this._sel = null; this._zeichnen(); },
    });
    this._menue = fueMenue(this._el.nav, r.querySelector('.schleier'), this._el.w, (offen) => this._leiste.weg('menue', offen, 'flott'));
    this._el.haupt.addEventListener('click', (e) => { if (e.target === this._el.haupt && this._sel && this.clientWidth <= 720) this._blatt.schliessen(); });
    this._titelleiste = fueTitelleiste(this._el.card, r.querySelector('.appbar'), this._el.abt);
    if (fueAppSeite()) {
      this._el.card.classList.add('app');
      fueFenster();
      r.querySelector('.menuk').addEventListener('click', () => this._menue.auf());
      this._verlauf = []; this._guard = false;
      window.addEventListener('popstate', (ev) => {
        if (ev.state && ev.state.fueListen) { this._guard = true; clearTimeout(this._vorUhr); return; }
        this._guard = false;
        if (this._nuOffen) this._nuZurueck();
        else if (this._ordOffen) this._ordZu();
        else if (this._menue.offen) this._menue.fachZu();
        else if (this._notizVoll) { this._notizVoll(); }
        else if (this._awOffen()) { const w = this._awOffen(); if (!w._awMenueZu()) w._awEnde(); }
        else if (this._sel) { this._zurueck = true; this._blatt.schliessen(); }
        else if (this._drueber()) { this._drueberZu(); this._zurueck = true; this._zeichnen(); }
        else if (this._verlauf.length) { this._sicht = this._verlauf.pop(); this._zurueck = true; this._zeichnen(); }
        else if (this._sicht && this._sicht !== 'Mein Tag') { this._sicht = 'Mein Tag'; this._zurueck = true; this._zeichnen(); }
        this._wache(true);
      });
      r.querySelector('.menuk').addEventListener('click', () => this._wache());
    }
  }
  set hass(hass) {
    fueSprache(hass); fueI18n(this.shadowRoot); fueNeueVersion.hass(hass);
    if (fueOhneApp(this, hass)) return;
    this._hass = hass;
    if (location.search.includes('statistik=')) this._statLink();
    if (/[?&](liste|einkauf)=/.test(location.search)) this._listenLink();
    this._appAnwenden(hass);
    fueOffline.abbild(hass); this._ordLaden();
    const eks = [...(this._eks || new Map()).values()];
    fueFarben(this, hass, [this, ...eks]);
    eks.forEach((e) => { e.hass = hass; }); this._ekHolen();
    this.toggleAttribute('hell', !!(hass.themes && hass.themes.darkMode === false));
    fueFlaecheMelden(this, hass);
    const p = this._person();
    const ent = p ? fueAufgabenListe(hass, p) : null;
    const eig = ent && hass.states[ent] ? ent : null;
    if (eig !== this._ent) {
      this._ent = eig;
      if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
      if (eig && this.isConnected) this._abo();
      if (!this._sicht) this._sicht = eig ? 'Mein Tag' : 'Einkauf';
      this._zeichnen();
    }
    const g = eig && hass.states[this._config.geteilt] ? this._config.geteilt : null;
    if (g !== this._gEnt) {
      this._gEnt = g; this._gItems = [];
      if (this._gUnsub) { this._gUnsub.then((u) => u && u()).catch(() => {}); this._gUnsub = null; }
      if (g && this.isConnected) this._gAbo();
      this._zeichnen();
    }
    // Einkaufsliste umbenannt: Navigation und Leiste oben zeigen den neuen Namen
    const ekn = this._ekName();
    if (ekn !== this._ekn) { const erst = this._ekn === undefined; this._ekn = ekn; if (!erst) this._bald(); }
    this._hhNeu();
    if (/[?&]einladung=/.test(location.search)) this._hhVonAussen();
    this._startPruefen();
  }
  connectedCallback() {
    // Datei neben die geöffnete Aufgabe fallen gelassen: nichts tun, sonst öffnet der Browser sie statt der App
    if (!this._ablage) { this._ablage = true; ['dragover', 'drop'].forEach((t) => this.addEventListener(t, (ev) => { if (fueHatDateien(ev) && !ev.defaultPrevented) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'none'; } })); }
    this._fbT = undefined;
    if (!this._groesse) { this._groesse = () => { if (this._blatt) this._blatt.lage(); }; }
    window.addEventListener('resize', this._groesse);
    if (this._hass && this._ent && !this._unsub) this._abo();
    if (this._hass && this._gEnt && !this._gUnsub) this._gAbo();
    fueZiehen(this, () => this._aktualisieren(), () => !this._sel && !this._menue.offen);
    this._netzZiel = (z) => { this._netz = z; this._netzMalen(); }; window.__fueNetzZiel = this._netzZiel;
    if (!this._hinwH) this._hinwH = (e) => { if (this._hinweis(e.detail.text, e.detail.ms)) e.preventDefault(); };
    window.addEventListener('fue-hinweis', this._hinwH);
    // Ohne Home Assistant bekommt die Karte hass, bevor sie im Dokument hängt: Fläche erst jetzt messbar
    this._flaecheGemeldet = undefined; if (this._hass) fueFlaecheMelden(this, this._hass);
    if (!this._rbWeg) this._rbWeg = fueRollbalken(this, this._el.card);
  }
  _aktualisieren() {
    if (!fueOffline.verbunden()) { try { this._hass.connection.reconnect(true); } catch (e) { /* egal */ } return fuePause(1500).then(() => fueOffline.leeren()); }
    const p = [fueEingangAbrufen(this._hass)];
    if (this._ent) p.push(fueNeuAbo(this, '_unsub', () => this._abo()));
    if (this._gEnt) p.push(fueNeuAbo(this, '_gUnsub', () => this._gAbo()));
    return Promise.all(p).then(() => fuePause(3500));
  }
  disconnectedCallback() {
    if (this._rbWeg) { this._rbWeg(); this._rbWeg = null; }
    if (window.__fueNetzZiel === this._netzZiel) window.__fueNetzZiel = null;
    window.removeEventListener('fue-hinweis', this._hinwH);
    if (this._groesse) { window.removeEventListener('resize', this._groesse);  }
    if (this._sichtbar) document.removeEventListener('visibilitychange', this._sichtbar);
    clearTimeout(this._modusUhr); fueWach(false);
    if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
    if (this._gUnsub) { this._gUnsub.then((u) => u && u()).catch(() => {}); this._gUnsub = null; }
  }
  _offAn() {
    fueOffline.anmelden(this._hass);
    fueOffline.konfig({ aufgaben: this._ent, geteilt: this._gEnt || '', ich: this._person() || '', einkauf: this._config.einkauf, haeuser: fueEkHaeuser(this._hass).map((x) => x.list) });
    if (!this._offH) {
      this._offH = () => { if (this._ent) this._items = fueOffline.sicht(this._ent); if (this._gEnt) this._gItems = fueOffline.sicht(this._gEnt); this._bald(); this._dateienMalen(); };
      window.addEventListener('fue-offline', this._offH);
      ['fue-netz', 'online', 'offline'].forEach((t) => window.addEventListener(t, () => { this._dateienMalen(); this._nuPruefen(); }));
    }
    let neu = false;
    if (this._ent && !(this._items && this._items.length)) { const c = fueOffline.sicht(this._ent); if (c.length) { this._items = c; neu = true; } }
    if (this._gEnt && !(this._gItems && this._gItems.length)) { const c = fueOffline.sicht(this._gEnt); if (c.length) { this._gItems = c; neu = true; } }
    if (neu) this._zeichnen();
  }
  _abo() {
    this._offAn(); const ent = this._ent;
    this._unsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(ent, (m && m.items) || []); this._items = fueOffline.sicht(ent); this._nachObenPruefen(); this._bald(); this._nuPruefen(); },
      { type: 'todo/item/subscribe', entity_id: ent });
  }
  _gAbo() {
    this._offAn(); const ent = this._gEnt;
    this._gUnsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(ent, (m && m.items) || []); this._gItems = fueOffline.sicht(ent); this._nachObenPruefen(); this._bald(); this._nuPruefen(); },
      { type: 'todo/item/subscribe', entity_id: ent });
  }
  _nachObenPruefen() {
    const z = this._nachOben; if (!z || !fueOffline.verbunden()) return;
    if (Date.now() - z.t > 20000) { this._nachOben = null; return; }
    const liste = z.ent === this._gEnt ? this._gItems : this._items;
    const it = (liste || []).find((i) => i.summary === z.n && !String(i.uid).startsWith('off-') && (i.description || '').includes(z.c));
    if (!it) return;
    this._nachOben = null;
    if (liste[0] && liste[0].uid === it.uid) return;
    this._hass.callWS({ type: 'todo/item/move', entity_id: z.ent, uid: it.uid }).catch(() => {});
  }
  /** Integration eingerichtet: Listen und Personen von ihr (ausdrücklich gesetzte Kartenoptionen haben Vorrang) */
  _appAnwenden(hass) {
    if (this._appId) return;
    const app = fueApp(hass); if (!app) return;
    this._appId = app.id; const l = app.a.lists || {};
    this._config = { ...this._config, einkauf: l.shopping || '', konfig: app.id, geteilt: l.shared || '', ...this._user };
  }
  _farbe(p) { return (this._config.farben || {})[p] || fuePersonFarbe(this._hass, p); }
  _avatar(p) {
    const st = this._hass.states[p]; const n = (st && st.attributes.friendly_name) || p.split('.')[1];
    const a = document.createElement('span'); a.className = 'av'; a.style.background = this._farbe(p); a.style.color = fueAufFarbe(a.style.background); a.textContent = n.slice(0, 1).toUpperCase(); a.title = n;
    return a;
  }
  // Kleines Menü hinter dem Avatar: Einstellungen nur für dieses Gerät (Browser), z. B. Bären-Animationen, und die Neuerungen.
  _einstellungen() {
    const box = document.createElement('div'); box.className = 'einst'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Auf diesem Gerät');
    box.addEventListener('click', (ev) => ev.stopPropagation());
    const h = document.createElement('div'); h.className = 'eh'; h.textContent = 'Auf diesem Gerät';
    const z = document.createElement('label'); z.className = 'ez';
    const t = document.createElement('span'); t.textContent = 'Bären-Animationen';
    const sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('role', 'switch'); sw.checked = !fueBaerAus();
    sw.addEventListener('change', () => { fueMerk('fue-baer-aus', sw.checked ? '0' : '1'); fueHaptik('light'); });
    z.append(t, sw); box.append(...[h, z, this._einZeile(), this._hhZeileAn(), this._nuZeile()].filter(Boolean));
    if (!this._einstZu) {
      this._einstZu = (ev) => { if (!this._einstOffen) return; if (ev.composedPath().some((x) => x.classList && (x.classList.contains('einst') || x.classList.contains('einstk')))) return; this._einstOffen = false; this._zeichnen(); };
      window.addEventListener('click', this._einstZu, true);
    }
    return box;
  }
  _minis(ps) { const m = document.createElement('span'); m.className = 'mini'; ps.forEach((p) => m.appendChild(this._avatar(p))); return m; }
  /** Was ein Tipp auf den Namen der Ansicht öffnet: Liste bearbeiten; null, wo es nichts zu bearbeiten gibt */
  _bearbeitbar(sicht) {
    if (this._listMenue === sicht || this._grpDlg || ['Mein Tag', 'Statistik'].includes(sicht) || sicht.startsWith('grp:') || (this._ekSicht(sicht) && this._ek && this._ek._lEdit)) return null;
    return () => {
      if (this._awOffen()) return;
      // auch aus einer gerollten Liste heraus beginnt das Bearbeiten oben
      requestAnimationFrame(() => fueAnfangZeigen(this, fueRoller(this)));
      if (this._ekSicht(sicht)) { this._ek._laedenUmschalten(); return; }
      this._listMenue = sicht; this._leEl = null; this._sel = null; this._zeichnen();
    };
  }
  _abtZeichnen() { const s = this._sicht || 'Mein Tag'; const n = this._titel(s); fueTitelTipp(this._el.abt, fueTitelEl(n, 22), n, 'Liste bearbeiten', this._bearbeitbar(s)); }
  _rollZiel() {
    if (!this._titelleiste) return;
    if (this._ekSicht()) this._titelleiste.ziel((this._ek && this._ek.shadowRoot && this._ek.shadowRoot.querySelector('#titel')) || null, null);
    else this._titelleiste.ziel(this._el.haupt.querySelector(':scope > .kopf:not(.awk) b'), this._el.haupt.querySelector(':scope > .datum'));
  }
  /** Verdeckt etwas die Ansicht? Suche, neue Liste, Ordner, Liste bearbeiten */
  _drueber() { return !!(this._suchAn || this._neuOffen || this._grpDlg || this._listMenue || (this._ekSicht() && this._ek && this._ek._lEdit)); }
  /** Das alles schließen */
  _drueberZu() {
    this._ordZu();
    this._suchAn = false; this._suche = ''; this._neuOffen = false; this._grpDlg = null; this._grpEl = null; this._listMenue = null; this._leEl = null;
    if (this._ek && this._ek._lEdit) this._ek._laedenUmschalten();
  }
  /** Der Nutzer wählt eine Ansicht (Leiste, Menü, Schiene, Chips): Er sieht immer sie selbst, auch wenn er schon dort ist */
  _zeige(sicht) { this._drueberZu(); this._sicht = sicht; this._sel = null; this._zeichnen(); }
  // Neuzeichnen aus Abo, Speichern und Netz im nächsten Bild bündeln: kommen Antwort und Abo-Update kurz nacheinander,
  // wird die Liste einmal statt zwei- bis dreimal neu gebaut (jeder Neubau kostet auf dem Handy spürbar Zeit)
  _bald() { if (!this._baldR) this._baldR = requestAnimationFrame(() => { this._baldR = 0; this._zeichnen(); }); }
  _zeichnen() {
    const vorher = this._gelesen; this._gelesen = {};
    try { this._neuZeichnen(); } finally { this._gelesen = vorher; }
  }
  _neuZeichnen() {
    if (this._baldR) { cancelAnimationFrame(this._baldR); this._baldR = 0; }
    if (!this._hass || !this._el) return;
    fueZiehen(this, () => this._aktualisieren(), () => !this._sel && !this._menue.offen);
    if (this._zieht) { this._nachZiehen = true; return; }
    // Auswahl endet mit der Ansicht, in der sie begonnen hat
    if (this._aw && (this._aw.sicht !== this._sicht || this._sel || this._neuOffen || this._suchAn || this._grpDlg || this._brett())) this._awWeg();
    if (this._ek && this._ek._aw && (this._ek._sicht !== this._sicht || this._neuOffen)) this._ek._awWeg();
    this._awDa = [];
    this._gleitVor = fueGleitMessen(this._el.haupt, ':scope > .wr, :scope > .zw, :scope > .leer',
      (el) => el.dataset.uid || (el.classList.contains('zw') ? 'zw' : el.classList.contains('leer') ? 'leer' : null));
    const eig = !!this._ent;
    const listen = eig ? this._listen() : [];
    const gl = eig ? this._geteilt() : [];
    if (!eig && !this._person()) this._sicht = 'Einkauf';
    else if (this._items.length && this._sicht && !['Mein Tag', 'Einkauf', 'Statistik', ...listen].includes(this._sicht) && !this._sicht.startsWith('g:') && !this._ekHaus()
      && !(this._halten && this._halten.s === this._sicht && this._halten.bis > Date.now())) this._sicht = 'Mein Tag';
    if (eig && this._sicht) fueMerk('fue-listen-sicht', this._sicht);
    // Andere Liste (oder „Neue Liste“) gewählt, egal wie (Leiste, Menü, Chips, Seitenleiste, Zurück, Suchtreffer):
    // Position der alten Liste merken (nur bis zum Neuladen), die neue steht dort, wo man sie verlassen hat, beim
    // ersten Besuch oben. Hier steht noch die alte Liste; gerollt wird nach dem Neuzeichnen.
    { const blatt = this._neuOffen ? '+' : this._sicht;
      if (this._blattAlt !== undefined && blatt !== this._blattAlt) {
        this._blendeEin();
        const roller = fueRoller(this); if (!this._rollPos) this._rollPos = new Map();
        this._rollPos.set(this._blattAlt, roller.map((n) => [n, n.scrollTop]));
        const pos = blatt === '+' ? null : this._rollPos.get(blatt);
        requestAnimationFrame(() => {
          if (!pos) { fueAnfangZeigen(this, roller); return; }
          pos.forEach(([n, t]) => { if (n.isConnected && n.scrollTop !== t) n.scrollTop = t; });
        });
      }
      this._blattAlt = blatt; }
    if (this._verlauf) {
      if (this._zurueck) this._zurueck = false;
      else if (this._letzteSicht && this._sicht !== this._letzteSicht) { this._verlauf.push(this._letzteSicht); if (this._verlauf.length > 30) this._verlauf.shift(); }
      this._letzteSicht = this._sicht;
      setTimeout(() => this._wache(), 0);
    }
    const gk = gl.map((l) => 'g:' + l.n);
    const p = this._person();
    const fok = this.shadowRoot.activeElement;
    const altDet = this.shadowRoot.querySelector('.det:not(.w)');
    // Offenes Detailblatt bleibt stehen, solange dieselbe Aufgabe gewählt ist – auch ohne Fokus darin.
    // Sonst baute jedes Speichern (Schritt abhaken/löschen) das Blatt neu, und es fuhr mit Animation
    // wieder hoch. Inhalte frischt _update() auf.
    this._keepDet = altDet && altDet._uid === this._sel && !this._ekSicht() ? altDet : null;
    this._keep = this._keepDet && fok && this._keepDet.contains(fok) ? this._keepDet : null;
    if (!this._keep && this._addBox && fok && this._addBox.contains(fok) && !this._ekSicht()) this._keep = this._addBox;
    if (!this._keep && this._keepDet && this._keepDet.parentNode === this._el.haupt) this._keep = this._keepDet;
    this._detDa = false;
    if (this._neuOffen) fueTitelTipp(this._el.abt, 'Neue Liste', '', '', null);
    else this._abtZeichnen();
    this._menueZeichnen(eig, listen, gl);
    if (this._sicht && this._sicht.startsWith('g:') && !gk.includes(this._sicht) && this._gEnt && this._gItems.length && !(this._gNeuBis > Date.now())) { this._sicht = 'Mein Tag'; this._sel = null; }
    if (!eig) this._el.w.style.gridTemplateColumns = 'minmax(0,1fr)';
    else this._el.w.style.gridTemplateColumns = '';
    const alt = this._el.w.querySelector(':scope > .det'); if (alt && alt !== this._keepDet) alt.remove();
    this._el.w.classList.remove('mitdet');
    if (this._el.abk) this._el.abk.replaceChildren();
    this._el.card.classList.toggle('nv', eig); this._leiste.da(eig); this._menue.fach(eig);
    if (this._feld) { this._feld.hinterFab(eig); if (this._ekSicht()) this._feld.zu(); }
    if (this._ek && this._ek._sicht !== this._sicht) this._ek._feld.zu();
    if (this._ekSicht()) this._ekWaehlen();
    if (this._ek) this._ek.hinterLeiste(eig);
    this._leisteZeigen();
    // Ganze Seite (Einstellungen, Einrichten, Einladung): am Handy ohne Leisten, vorn auch am PC ohne Menü
    const ganz = this._grpDlg && this._grpDlg.ganz ? this._grpDlg : null;
    this._el.card.classList.toggle('ganz', !!ganz); this._el.card.classList.toggle('vorn', !!(ganz && ganz.vorn));
    if (!!ganz !== !!this._ganzWar) { this._ganzWar = !!ganz; this.dispatchEvent(new CustomEvent('fue-ganz', { detail: !!ganz })); }
    if (this._ekSicht() && !ganz) {
      // gleich beim Anlegen, sonst steht das Eingabefeld bis zum nächsten Zeichnen hinter der Leiste
      this._ek.hinterLeiste(eig);
      // Solange die Ansicht einblendet, blenden ihre Zeilen nicht noch einmal einzeln ein
      if (this._blenden) this._ek._ruheBis = Date.now() + 500;
      const oben = this._startZeile(); const da = [oben, this._ek].filter(Boolean);
      if (this._el.haupt.childNodes.length !== da.length || da.some((x, i) => this._el.haupt.childNodes[i] !== x)) this._el.haupt.replaceChildren(...da);
      this._el.haupt.classList.remove('voll'); this._gleitAnsicht = null;
      this._ekKnoepfe();
      this._nachZeichnen();
      return;
    }
    if (this._sicht === 'Statistik' && !this._neuOffen && !this._grpDlg) {
      const det = this._el.w.querySelector(':scope > .det'); if (det) det.remove();
      this._statistik(); this._gleitAnsicht = null;
      this._nachZeichnen();
      return;
    }
    this._stBaerWahl = null;
    this._haupt(listen, gl);
    this._nachZeichnen();
    const rest = this._el.w.querySelector(':scope > .det');
    if (rest && !this._detDa) rest.remove();
  }
  // Zurück-Geste (Android): Ein Wächter-Eintrag im Browserverlauf fängt „Zurück“ ab, bis „Mein Tag“ erreicht ist.
  // Chrome überspringt beim Zurück Verlaufseinträge, die ohne Nutzeraktion angelegt wurden (History Manipulation
  // Intervention) – sonst schließt das zweite Zurück die App. Deshalb: neuen Eintrag nur mit Nutzeraktion
  // (navigator.userActivation), nach einem Zurück per history.forward() auf den vorhandenen Wächter vorspringen.
  _wache(nachZurueck) {
    if (!this._el.card.classList.contains('app')) return;
    const offen = this._nuOffen || this._ordOffen || this._menue.offen || this._sel || this._awOffen() || this._suchAn || this._neuOffen || this._grpDlg || this._verlauf.length || (this._sicht && this._sicht !== 'Mein Tag');
    if (!offen || this._guard) return;
    if (nachZurueck) {
      this._guard = true; history.forward();
      clearTimeout(this._vorUhr); this._vorUhr = setTimeout(() => { this._guard = false; this._wacheSpaeter(); }, 400);
      return;
    }
    const ua = navigator.userActivation;
    if (ua && !ua.isActive) { this._wacheSpaeter(); return; }
    this._guard = true; history.pushState({ fueListen: 1 }, '');
  }
  _wacheSpaeter() {
    if (this._wacheL) return;
    this._wacheL = () => {
      ['pointerup', 'keydown'].forEach((t) => window.removeEventListener(t, this._wacheL, true));
      this._wacheL = null; setTimeout(() => this._wache(), 0);
    };
    ['pointerup', 'keydown'].forEach((t) => window.addEventListener(t, this._wacheL, true));
  }
  _ersetzen(box, nodes) {
    const k = this._keep;
    if (!k || !nodes.includes(k) || k.parentNode !== box) { box.replaceChildren(...nodes); return; }
    [...box.childNodes].forEach((n) => { if (n !== k) n.remove(); });
    const i = nodes.indexOf(k);
    k.before(...nodes.slice(0, i)); k.after(...nodes.slice(i + 1));
  }
  _appZiel() {
    // Die HA-App öffnet nur Links auf fremde Adressen im Browser. Läuft sie selbst über die App-Adresse,
    // bekommt der Link den Hostnamen mit Punkt am Ende; index.html leitet in Chrome auf die normale Adresse um.
    const url = this._config.app_url || (location.protocol === 'https:' ? `${location.origin}/todo_app/app/index.html` : '');
    if (!url) return '';
    try { const z = new URL(url); if (z.host === location.host) z.hostname = `${z.hostname}.`; return z.href; } catch (e) { return ''; }
  }
  _windowsZiel() {
    // Installieren geht nur über https: eigene Adresse, sonst die externe aus den Einstellungen von Home Assistant
    const extern = this._hass?.config?.external_url || '';
    const url = this._config.app_url || `${location.protocol === 'https:' ? location.origin : extern.replace(/\/$/, '')}/todo_app/app/index.html`;
    if (!url.startsWith('https:')) return '';
    try { const z = new URL(url); z.searchParams.set('installieren', ''); return z.href; } catch (e) { return ''; }
  }
  _appBanner() {
    if (!/Android/.test(navigator.userAgent) || window.top !== window || matchMedia('(display-mode: standalone)').matches) return null;
    const merk = fueMerk('fue-todo-app-hinweis') || '';
    if (merk === 'fertig' || (/^\d+$/.test(merk) && Date.now() < Number(merk))) return null;
    const b = document.createElement('div'); b.className = 'appban';
    const url = this._appZiel();
    if (!url) return null;
    b.innerHTML = `<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><div class="abt"><b>TodoBear als eigene App</b><span>Öffnet getrennt von Home Assistant, mit eigenem Symbol.</span></div>`;
    const knoepfe = document.createElement('div'); knoepfe.className = 'abk';
    const inst = document.createElement('a'); inst.className = 'abi'; inst.textContent = 'Installieren';
    inst.href = url;
    const spaeter = document.createElement('button'); spaeter.textContent = 'Später';
    spaeter.addEventListener('click', () => { fueMerk('fue-todo-app-hinweis', String(Date.now() + 7 * 86400000)); this._zeichnen(); });
    const fertig = document.createElement('button'); fertig.textContent = 'Habe ich schon';
    fertig.addEventListener('click', () => { fueMerk('fue-todo-app-hinweis', 'fertig'); this._zeichnen(); });
    knoepfe.append(spaeter, fertig, inst); b.appendChild(knoepfe);
    return b;
  }
  _haupt(listen, gl) {
    // Gleiten nur, wenn dieselbe Ansicht neu gezeichnet wird (nicht beim Wechsel von Liste, Suche, Board, Dialog)
    const ansicht = [this._sicht, this._grpDlg ? 'g' : '', this._neuOffen ? 'n' : '', this._listMenue === this._sicht ? 'l' : '', this._suchAn ? 's' : '', this._board ? 'b' : '', this.clientWidth <= 720 ? 'h' : ''].join('|');
    const gleiten = this._gleitAnsicht === ansicht; this._gleitAnsicht = ansicht;
    if (this._grpDlg) {
      const el = this._grpDialogEl(listen);
      if (this._el.haupt.firstChild !== el || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(el);
      this._el.haupt.classList.remove('voll');
      return;
    }
    if (this._neuOffen) {
      this._ersetzen(this._el.haupt, [this._neuListe(listen, true)]);
      this._el.haupt.classList.remove('voll');
      return;
    }
    if (this._listMenue && this._listMenue === this._sicht && !['Mein Tag', 'Einkauf'].includes(this._sicht) && !this._sicht.startsWith('grp:')) {
      const el = this._listeBearbeiten(listen, gl);
      if (this._el.haupt.firstChild !== el || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(el);
      this._el.haupt.classList.remove('voll');
      return;
    }
    const h = this._heute();
    const alle = this._aufgaben();
    const sicht = this._sicht;
    const gIst = sicht.startsWith('g:');
    const gL = gIst ? gl.find((l) => 'g:' + l.n === sicht) : null;
    if (this._suchAn) { this._suchen(alle); return; }
    const grpIst = sicht.startsWith('grp:');
    const teil = alle.filter((x) => this._inSicht(x, sicht, h));
    const out = [];
    let kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); fueTitelTipp(b, fueTitelEl(this._titel(sicht), 22), this._titel(sicht), 'Liste bearbeiten', this._bearbeitbar(sicht)); kopf.appendChild(b);
    const tk = this._teilKnopf(sicht, gL); if (tk) kopf.appendChild(tk);
    const vorschlaege = sicht === 'Mein Tag' ? this._vorschlaege(alle) : null;
    if (vorschlaege) {
      const anzahl = vorschlaege.reduce((n, g) => n + g.e.length, 0);
      if (anzahl && this._vorTag !== h) { this._vorTag = h; this._vorKonto(h); }
      const vb = document.createElement('button'); vb.className = 'knopf vbk' + (this._vorOffen ? ' an' : '');
      vb.title = 'Vorschläge für heute'; vb.setAttribute('aria-label', 'Vorschläge für heute');
      vb.innerHTML = `<ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>${anzahl ? `<span>${anzahl}</span>` : ''}`;
      vb.addEventListener('click', () => { this._vorOffen = !this._vorOffen; this._zeichnen(); });
      kopf.appendChild(vb);
    }
    const su = document.createElement('button'); su.className = 'knopf'; su.title = 'Suchen'; su.setAttribute('aria-label', 'Suchen'); su.innerHTML = '<ha-icon icon="mdi:magnify"></ha-icon>';
    su.addEventListener('click', () => { this._suchAn = true; this._suche = ''; this._zeichnen(); });
    kopf.appendChild(su);
    const ord = this._brett() ? null : this._ord();
    if (!this._brett() && sicht !== 'Mein Tag' && (ord || teil.some((x) => x.it.status === 'needs_action'))) kopf.appendChild(this._ordKnopf());
    if (teil.length && this._awGeht() && !this._brett()) {
      const wa = document.createElement('button'); wa.className = 'knopf'; wa.title = 'Auswählen'; wa.setAttribute('aria-label', 'Auswählen'); wa.appendChild(fueSym('mdi:checkbox-multiple-marked-outline'));
      wa.addEventListener('click', () => this._awStart());
      kopf.appendChild(wa);
    }
    if (sicht !== 'Mein Tag' && !grpIst) {
      // Board gibt es nur ab 721 px Kartenbreite (siehe unten), schmaler wäre der Knopf ohne Wirkung
      if (this.clientWidth > 720) {
        const bo = document.createElement('button'); bo.className = 'knopf bo'; bo.textContent = this._board ? 'Liste' : 'Board';
        bo.addEventListener('click', () => { this._board = !this._board; try { localStorage.setItem('fue-listen-board', this._board ? '1' : '0'); } catch (e) { /* egal */ } this._zeichnen(); });
        kopf.appendChild(bo);
      }
    }
    if (this._aw) kopf = this._aw.kopf;
    out.push(kopf);
    if (this._el.abk) this._el.abk.replaceChildren(...(!this._aw && this._el.card.classList.contains('app') && this.clientWidth <= 720 ? [...kopf.children].filter((c) => c.tagName !== 'B') : []));
    const ab = this._appBanner(); if (ab) out.push(ab);
    const dt = document.createElement('div'); dt.className = 'datum';
    dt.textContent = sicht === 'Mein Tag' ? new Date().toLocaleDateString(fueLoc(), { weekday: 'long', day: 'numeric', month: 'long' }) : `${teil.filter((x) => x.it.status === 'needs_action').length} offen`;
    dt.classList.add('vor-kopf'); out.splice(out.indexOf(kopf), 0, dt);
    if (sicht === 'Mein Tag' && teil.length) { if (!this._fo) this._fo = fueFortschritt(); out.push(this._fo.stand(teil.filter((x) => x.it.status === 'completed').length, teil.length)); }
    else if (sicht !== 'Mein Tag') { const ab = document.createElement('div'); ab.style.height = '14px'; out.push(ab); }
    if (vorschlaege && this._vorOffen && !this._aw) out.push(this._vorschlagBox(vorschlaege, h));
    if (!this._addBox) this._addBauen();
    const handy = this.clientWidth <= 720;
    const add = this._addBox;
    this._feld.unten(handy); this._feld.hinterFab(this._el.card.classList.contains('nv'));
    this._addOptZeichnen();
    this._addInp.placeholder = handy ? `Aufgabe hinzufügen${sicht === 'Mein Tag' ? '' : ' zu ' + fueOhneEmoji(this._titel(sicht))}` : 'Aufgabe · z. B. „Reifen wechseln morgen 9 Uhr“';
    if (!handy) out.push(add);
    const sort = (a, b2) => ((a.m.d || '9') < (b2.m.d || '9') ? -1 : (a.m.d || '9') > (b2.m.d || '9') ? 1 : 0);
    if (this._brett()) {
      const kb = document.createElement('div'); kb.className = 'kb';
      ['Offen', 'In Arbeit', 'Warten', 'Erledigt'].forEach((c) => {
        const col = document.createElement('div'); col.className = 'col';
        const z = teil.filter((x) => (x.it.status === 'completed' ? 'Erledigt' : (x.m.s && x.m.s !== 'Erledigt' ? x.m.s : 'Offen')) === c).sort(c === 'Erledigt' ? fueZuletztFertig : sort);
        const ch = document.createElement('div'); ch.className = 'ch'; ch.innerHTML = '<span></span><span></span>';
        ch.children[0].textContent = c; ch.children[1].textContent = z.length; col.appendChild(ch);
        z.forEach((x) => {
          const k = document.createElement('div'); k.className = 'kc'; k.draggable = true;
          k.textContent = x.it.summary; k.appendChild(this._metaZeile(x, false));
          k.addEventListener('dragstart', (e) => e.dataTransfer.setData('text', x.it.uid));
          k.addEventListener('click', () => { this._sel = x.it.uid; this._zeichnen(); });
          col.appendChild(k);
        });
        col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drop'); });
        col.addEventListener('dragleave', () => col.classList.remove('drop'));
        col.addEventListener('drop', (e) => {
          e.preventDefault(); col.classList.remove('drop');
          const x = teil.find((y) => y.it.uid === e.dataTransfer.getData('text')); if (!x) return;
          this._speichern(x.it, { ...x.m, s: c, x: c === 'Erledigt' ? fueIch(this._hass) : '', xt: c === 'Erledigt' ? new Date().toISOString() : '' }, { status: c === 'Erledigt' ? 'completed' : 'needs_action' });
        });
        kb.appendChild(col);
      });
      out.push(kb);
    } else {
      let offen = teil.filter((x) => x.it.status === 'needs_action');
      if (sicht === 'Mein Tag') {
        const mitternacht = new Date(); mitternacht.setHours(0, 0, 0, 0);
        const neu = (x) => (x.m.c && new Date(x.m.c) >= mitternacht ? x.m.c : '');
        offen.sort((a, b2) => (neu(b2) > neu(a) ? 1 : neu(b2) < neu(a) ? -1 : 0) || sort(a, b2));
        const hh = this._heute(); const pos = (x) => (x.m.mo && x.m.mo.d === hh ? x.m.mo.p : null);
        if (offen.some((x) => pos(x) !== null)) { const mit = offen.filter((x) => pos(x) !== null).sort((a, b2) => pos(a) - pos(b2)); const ohne = offen.filter((x) => pos(x) === null); offen.splice(0, offen.length, ...mit, ...ohne); }
      }
      const lr = this._lokalReihe && this._lokalReihe.bis > Date.now() ? this._lokalReihe.keys : null;
      if (lr) { const ix = (x) => { const i = lr.indexOf(x.it.uid); return i < 0 ? 1e6 : i; }; offen.sort((a, b2) => ix(a) - ix(b2)); }
      const fertig = teil.filter((x) => x.it.status === 'completed').sort(fueZuletztFertig);
      const fr = this._frisch && Date.now() - this._frisch.t < 15000 ? this._frisch : null;
      const fi = fr ? offen.findIndex((x) => x.it.summary === fr.n && x.m.c === fr.c) : -1;
      if (ord) offen = fueSortieren(offen, ...ord); // auch eine neue Aufgabe steht gleich an ihrem Platz
      else if (fi > 0) offen.unshift(...offen.splice(fi, 1));
      if (ord && offen.length) out.push(this._ordMarke());
      offen.forEach((x) => out.push(...this._zeile(x, sicht === 'Mein Tag' || grpIst, !grpIst)));
      if (!offen.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = sicht === 'Mein Tag' ? 'Nichts für heute geplant' : 'Alles erledigt'; out.push(l); }
      if (fertig.length) {
        const z = document.createElement('div'); z.className = 'zw'; fueTaste(z); z.setAttribute('aria-expanded', this._fertigAuf ? 'true' : 'false');
        const za = document.createElement('span'); za.className = 'anz'; za.textContent = fertig.length;
        z.append(fueSym(this._fertigAuf ? 'mdi:chevron-down' : 'mdi:chevron-right'), document.createTextNode('Erledigt'), za);
        z.addEventListener('click', () => {
          // Zu: die erledigten Zeilen klappen erst zu; auf: sie blenden beim Neuzeichnen ein (fueGleitAnwenden). Der Pfeil dreht sich.
          const auf = !this._fertigAuf;
          const los = () => { this._fertigAuf = auf; this._zeichnen(); fuePfeilDrehen(this._el.haupt.querySelector(':scope > .zw'), auf); };
          if (auf) los(); else fueAbschnittZu(z, los);
        }); out.push(z);
        if (this._fertigAuf) fertig.forEach((x) => out.push(...this._zeile(x, false)));
      }
    }
    if (sicht === 'Mein Tag' && !this._aw) { const mg = this._magst(); if (mg) out.push(mg); }
    if (handy && !alle.some((y) => y.it.uid === this._sel)) out.push(add);
    // Blatt, das gerade herunterfährt (z. B. nach dem Löschen der Aufgabe), bleibt bis zum Ende stehen
    if (this._keep && this._blatt.faehrt(this._keep) && this._keep.parentNode === this._el.haupt && !out.includes(this._keep)) out.push(this._keep);
    this._ersetzen(this._el.haupt, out);
    fueFlugPruefen(this.shadowRoot, this._el.haupt, this._flug, () => { this._flug = null; });
    if (this._vorWinken) { const vb = this._el.haupt.querySelector('.vor'); if (vb) { this._vorWinken = false; requestAnimationFrame(() => fueBaerWinken(this.shadowRoot, vb)); } }
    this._el.haupt.classList.toggle('voll', handy);
    this._blatt.sperren(handy && !!this._blatt.offen());
    if (sicht !== 'Mein Tag') this._ziehbar(this._el.haupt, 'y', true, (keys, uid) => this._aufgabeVerschieben(keys, uid));
    else this._ziehbar(this._el.haupt, 'y', true, (keys) => this._meinTagReihe(keys));
    const x = alle.find((y) => y.it.uid === this._sel);
    if (x && this.clientWidth > 720) {
      this._el.w.classList.add('mitdet');
      const det = this._detail(x, listen);
      if (det.parentNode !== this._el.w) this._el.w.appendChild(det);
      this._detDa = true;
    }
    this._blatt.lage(); this._awMalen();
    if (gleiten) fueGleitAnwenden(this._gleitVor);
    this._gleitVor = null;
  }
  // Kurze Meldung unten in der Mitte, am Handy über der Leiste. false: diese Karte ist gerade nicht zu sehen.
  _hinweis(text, ms) {
    if (!this.isConnected || !this.offsetParent && !this.getClientRects().length) return false;
    let s = this.shadowRoot.querySelector('.meld');
    if (!s) { s = document.createElement('div'); s.className = 'meld'; s.setAttribute('role', 'status'); this.shadowRoot.appendChild(s); }
    s.textContent = text; s.classList.remove('zu'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    clearTimeout(this._meldUhr); this._meldUhr = setTimeout(() => { s.classList.add('zu'); this._meldUhr = setTimeout(() => s.remove(), 250); }, ms);
    return true;
  }
  _netzMalen(neu) {
    const z = this._netz;
    // neu: gerade gebauter Teil, der noch nicht im Shadow-DOM hängt (Kopf der Navigation)
    [...this.shadowRoot.querySelectorAll('.netz'), ...(neu ? neu.querySelectorAll('.netz') : [])].forEach((n) => {
      n.hidden = !z; if (!z) return;
      n.classList.toggle('off', !z.on); n.title = z.lang || '';
      n.innerHTML = `<ha-icon icon="${z.on ? 'mdi:sync' : 'mdi:cloud-off-outline'}"></ha-icon><span></span>`; n.lastChild.textContent = (n.closest('.me') && z.knapp) || z.text;
      n.onclick = z.lang ? () => fueOffline.hinweis(z.lang, 5000) : null; n.style.cursor = z.lang ? 'pointer' : '';
    });
    const me = (neu && neu.querySelector('.met')) || this.shadowRoot.querySelector('.me .met'); if (me) me.hidden = !!z;
  }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueListen.prototype, FUE_AUSWAHL, FUE_AG_DATEN, FUE_AG_ORDNER, FUE_AG_HAUSHALTE, FUE_AG_TEILEN, FUE_AG_START, FUE_AG_EINST, FUE_AG_LEISTE, FUE_AG_ZEILEN, FUE_AG_ZIEHEN, FUE_AG_SORT, FUE_AG_AUSWAHL, FUE_AG_DETAIL, FUE_AG_SCHRITTE, FUE_AG_HUELLE, FUE_AG_NEUERUNGEN, FUE_AG_DATEIEN, FUE_AG_NOTIZ, FUE_AG_EINGABE, FUE_AG_MENUE, FUE_STATISTIK);
if (!customElements.get('todo-app-listen')) customElements.define('todo-app-listen', FueListen);
