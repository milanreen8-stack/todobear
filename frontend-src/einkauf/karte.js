class FueEinkauf extends HTMLElement {
  setConfig(config) {
    this._user = config || {};
    this._config = { entity: '', konfig: '', historie: '', ...config };
    this._stat = false; this._statArt = 'monat'; this._statVers = 0; this._hItems = null;
    fueM3Schrift();
    this._tab = fueMerk(this._merk('tab')); this._gross = fueMerk(this._merk('gross')) === '1'; this._wagen = false; this._offen = null; this._items = []; this._abhaken = new Set();
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>
      :host{display:block}
      ${FUE_EMO_CSS}
      ${FUE_VK_CSS}
      ${FUE_EK_GRUND_CSS}${FUE_M3_BASIS}${FUE_ZEILE_CSS}${FUE_EINGABE_CSS}${FUE_WAHL_CSS}${FUE_M3_EINKAUF}${FUE_TITELTIPP_CSS}${FUE_MG_CSS}${FUE_EZ_CSS}${FUE_AW_CSS}${FUE_RUECK_CSS}${FUE_TEI_CSS}${FUE_WZ_CSS}${FUE_EK_HAUS_CSS}
    </style><ha-card><div class="hd"><b id="titel">Einkauf</b><button class="knopf sym" id="wahl" title="Auswählen" aria-label="Auswählen"><ha-icon icon="mdi:checkbox-multiple-marked-outline"></ha-icon></button><button class="knopf" id="modus" title="Einkaufsmodus" aria-label="Einkaufsmodus"><ha-icon icon="mdi:cart-check"></ha-icon><span class="kt">Einkaufsmodus</span></button></div>
      <div class="tabs"></div>
      <div class="eingabe"><div class="add"><input placeholder="Hafermilch 2× bei dm" enterkeyhint="done" autocapitalize="sentences"><button aria-label="Hinzufügen"><ha-icon icon="mdi:plus"></ha-icon></button><div class="opt"></div><div class="vk" hidden></div></div>
      <div class="hint">Laden, Menge und Person werden aus dem Text erkannt${this._config.haus ? '' : ', auch per Alexa'}</div></div>
      <div class="fil"></div><div class="liste"></div><div class="wagen"></div><div class="stk"></div><div class="st"></div></ha-card>`;
    const r = this.shadowRoot;
    this._el = { tabs: r.querySelector('.tabs'), eingabe: r.querySelector('.eingabe'), inp: r.querySelector('input'), fil: r.querySelector('.fil'), liste: r.querySelector('.liste'), wagen: r.querySelector('.wagen'), stk: r.querySelector('.stk'), st: r.querySelector('.st'), card: r.querySelector('ha-card'), modus: r.querySelector('#modus'), wahl: r.querySelector('#wahl') };
    r.querySelector('.add > button').addEventListener('mousedown', (e) => e.preventDefault());
    r.querySelector('.add > button').addEventListener('click', () => { this._hinzu(); this._el.inp.focus(); });
    this._el.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._hinzu(); });
    // Vorschläge: beim Antippen des Felds „Oft gekauft“, beim Tippen passende Artikel. Ein Tipp darauf lässt den
    // Fokus im Feld (Tastatur bleibt offen).
    this._el.vk = r.querySelector('.vk');
    this._mgBauen(r.querySelector('.add > .opt'), this._el.inp);
    const vkAuf = () => { this._vkOffen = true; this._hAbo(); this._vorschlaege(); };
    this._el.inp.addEventListener('focus', vkAuf);
    this._el.inp.addEventListener('input', () => (this._vkOffen ? this._vorschlaege() : vkAuf()));
    this._el.inp.addEventListener('blur', () => setTimeout(() => { if (this.shadowRoot.activeElement !== this._el.inp) { this._vkOffen = false; this._vorschlaege(); } }, 150));
    this._el.inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this._vkOffen = false; this._vorschlaege(); } });
    ['pointerdown', 'mousedown'].forEach((t) => this._el.vk.addEventListener(t, (e) => e.preventDefault()));
    // Eingebettet in der Aufgabenkarte steht das Feld am Handy unten, sonst an seinem Platz über der Liste
    this._feld = fueEingabefeld(this._el.eingabe, this._el.inp, (offen) => { if (!offen) this._mgWeg(); this.dispatchEvent(new CustomEvent('fue-ek-feld')); });
    const schmal = window.matchMedia('(max-width:720px)'); const platz = () => this._feld.unten(this.hasAttribute('eingebettet') && schmal.matches);
    platz(); schmal.addEventListener('change', platz);
    fueTastatur.an((m) => { this._el.liste.style.paddingBottom = m.unten > 0 && this.hasAttribute('eingebettet') && window.matchMedia('(max-width:720px)').matches ? `${m.unten + 144}px` : ''; });
    fueFeldInSicht(this);
    this._el.modus.addEventListener('click', () => this._modus(!this._gross, true));
    this._el.wahl.addEventListener('click', () => this._awStart());
    this._el.card.addEventListener('pointerdown', () => { if (this._gross) this._beruehrt(); }, { passive: true });
    this._pf = new Set(); // ausgeblendete Personen. Wer nicht (mehr) dabei ist, lässt sich nicht einblenden und zählt darum nie dazu
  }
  set hass(hass) {
    fueSprache(hass); fueI18n(this.shadowRoot); fueNeueVersion.hass(hass);
    if (fueOhneApp(this, hass)) return;
    const erst = !this._hass; const echt = hass;
    this._echt = hass; if (this._config.haus) hass = this._hausHass(hass);
    this._hass = hass;
    this._appAnwenden(hass);
    this.toggleAttribute('hell', !!(hass.themes && hass.themes.darkMode === false));
    if (!this.hasAttribute('eingebettet')) {
      // eigene Karte im Dashboard: Farben aus dem HA-Thema, Kartenfläche, Rahmen und Radius wie die anderen HA-Karten
      const cs = fueFarben(this, hass, [this]);
      if (cs) {
        const g = (k) => cs.getPropertyValue(k).trim(); const setz = (k, v) => (v ? this.style.setProperty(k, v) : this.style.removeProperty(k));
        setz('--fue-k-bg', g('--ha-card-background') || g('--card-background-color')); setz('--fue-k-r', g('--ha-card-border-radius'));
        setz('--fue-k-bc', g('--ha-card-border-color') || g('--divider-color')); setz('--fue-k-bw', g('--ha-card-border-width')); setz('--fue-k-sh', g('--ha-card-box-shadow'));
      }
    }
    if (erst && this.isConnected) this._abo();
    [this._unsub, this._hUnsub].forEach((a) => a && a.wacht(echt));
    fueOffline.abbild(echt);
    // Historie für Vorschläge, Statistik und das Einordnen ohne Netz höchstens alle 12 Stunden neu merken
    if (!this._hUnsub && !this._hPlan && this._config.historie && fueOffline.verbunden() && fueOffline.alt(this._config.historie, 12 * 3600000)) {
      this._hPlan = setTimeout(() => { this._hPlan = null; if (this.isConnected && fueOffline.verbunden()) this._hAbo(); }, 5000);
    }
    this._platzhalter();
    const k = hass.states[this._config.konfig];
    const ent = hass.states[this._config.entity];
    const key = k ? JSON.stringify([k.attributes, ent && ent.attributes.friendly_name]) : '';
    if (key !== this._kkey) { this._kkey = key; this._zeichnen(); }
  }
  /** Die Aufgabenkarte zeigt ihre untere Leiste mit FAB: Das Eingabefeld steht dahinter */
  hinterLeiste(v) { this.toggleAttribute('leiste', v); this._feld.hinterFab(v); }
  /** Integration eingerichtet: Listen und Konfiguration von ihr (ausdrücklich gesetzte Kartenoptionen haben Vorrang) */
  _appAnwenden(hass) {
    if (this._appId) return;
    const app = fueApp(hass); if (!app) return;
    this._appId = app.id; const l = app.a.lists || {};
    this._config = { ...this._config, entity: l.shopping || '', konfig: app.id, historie: l.history || '', ...this._user };
  }
  /** Merker dieses Geräts; die Listen anderer Haushalte haben eigene */
  _merk(was) { return `fue-einkauf-${was}${this._config.haus ? '-haus' : ''}`; }
  _wagenBis() { return this._config.haus ? 0 : Math.max(fueKA(this._hass.states[this._config.konfig]).wagen * 1000, fueOffline.wagen()); }
  _wagenAus() { return this._svc('todo_app', 'hide_cart', {}); }
  connectedCallback() {
    this._fbT = undefined;
    if (!this._groesse) this._groesse = () => this._fuellen();
    window.addEventListener('resize', this._groesse);
    if (this._hass && !this._unsub) this._abo();
    fueZiehen(this, () => this._aktualisieren());
    if (this._gross) {
      const z = +(fueMerk(this._merk('zuletzt')) || 0);
      if (z && Date.now() - z > 45 * 60000) this._modus(false); else { fueWach(true); this._beruehrt(); }
    }
    if (!this._sichtbar) {
      this._sichtbar = () => {
        if (document.hidden || !this._gross) return;
        const z = +(fueMerk(this._merk('zuletzt')) || 0);
        if (z && Date.now() - z > 45 * 60000) this._modus(false);
      };
    }
    document.addEventListener('visibilitychange', this._sichtbar);
  }
  _fuellen() { this._ladenRand(); }
  _modus(an, vonHand) {
    this._gross = an; fueMerk(this._merk('gross'), an ? '1' : '0'); this._offen = null;
    if (an && vonHand && this._tab === 'Alle') this._tab = this._meisterLaden() || this._tab;
    if (an && vonHand) fueMerk(this._merk('gemeldet'), '0');
    if (an) this._beruehrt(); else clearTimeout(this._modusUhr);
    fueWach(an && this.isConnected);
    if (this._hass) this._zeichnen();
  }
  /** Im Einkaufsmodus abgehakt: Beim ersten Artikel erfahren die anderen, dass hier jemand einkauft (die Integration
   *  entscheidet, ob und an wen). Einschalten allein meldet nichts. Ohne Netz meldet es der nächste Artikel. */
  _einkaufMelden(laden) {
    if (this._config.haus || !fueApp(this._hass) || fueMerk(this._merk('gemeldet')) === '1') return;
    fueMerk(this._merk('gemeldet'), '1');
    this._hass.callService('todo_app', 'shopping_started', laden ? { store: laden } : {}).catch(() => fueMerk(this._merk('gemeldet'), '0'));
  }
  _beruehrt() {
    fueMerk(this._merk('zuletzt'), String(Date.now()));
    clearTimeout(this._modusUhr);
    this._modusUhr = setTimeout(() => { if (this._gross) this._modus(false); }, 45 * 60000);
  }
  _meisterLaden() {
    const z = {};
    this._items.filter((i) => i.status === 'needs_action').forEach((i) => { const m = this._meta(i); const l = m ? this._laden(m.l) : ''; if (l) z[l] = (z[l] || 0) + 1; });
    return Object.keys(z).sort((a, b) => z[b] - z[a])[0] || '';
  }
  disconnectedCallback() {
    this._ezAbbruch();
    if (this._groesse) { window.removeEventListener('resize', this._groesse);  }
    if (this._sichtbar) document.removeEventListener('visibilitychange', this._sichtbar);
    clearTimeout(this._modusUhr); fueWach(false);
    if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
    if (this._hUnsub) { this._hUnsub.then((u) => u && u()).catch(() => {}); this._hUnsub = null; this._hItems = null; }
  }
  _aktualisieren() {
    if (!fueOffline.verbunden()) { try { this._hass.connection.reconnect(true); } catch (e) { /* egal */ } return fuePause(1500).then(() => fueOffline.leeren()); }
    return Promise.all([fueNeuAbo(this, '_unsub', () => this._abo()), fueEingangAbrufen(this._hass)]).then(() => fuePause(3500));
  }
  _abo() {
    fueOffline.anmelden(this._echt); if (!this._config.haus) fueOffline.konfig({ einkauf: this._config.entity, historie: this._config.historie || '' });
    if (!this._offH) { this._offH = () => { this._items = fueOffline.sicht(this._config.entity); this._bald(); }; window.addEventListener('fue-offline', this._offH); }
    if (!(this._items && this._items.length)) { const c = fueOffline.sicht(this._config.entity); if (c.length) { this._items = c; this._zeichnen(); } }
    this._unsub = fueListenAbo(this._echt, this._config.entity, (m) => { fueOffline.speichern(this._config.entity, (m && m.items) || []); this._items = fueOffline.sicht(this._config.entity); this._bald(); });
  }
  _hAbo() {
    if (this._hUnsub || !this._hass.states[this._config.historie]) return;
    this._hUnsub = fueListenAbo(this._echt, this._config.historie, (m) => { this._hItems = (m && m.items) || []; fueOffline.speichern(this._config.historie, this._hItems); this._statZeichnen(); if (this._vkOffen) this._vorschlaege(); });
  }
  _meta(it) {
    const d = it.description || '';
    if (d.startsWith('⚙')) { try { return fueMetaSauber(JSON.parse(d.slice(1).trim())); } catch (e) { /* roh */ } }
    return null;
  }
  _personen() {
    const k = this._hass && this._hass.states[this._config.konfig];
    return fueKA(k).personen.map((id) => {
      const s = this._hass.states[id]; const n = (s && s.attributes.friendly_name) || id.split('.')[1];
      return { id, n, k: n.slice(0, 1).toUpperCase() };
    });
  }
  /** Beispiel im Eingabefeld mit dem Namen einer anderen Person aus der Konfiguration („für <Name>“), sonst ohne */
  _platzhalter() {
    if (this._config.haus) { const d = this._hausDaten(); if (d) this._el.inp.placeholder = `Für ${d.h.name}, z. B. Milch 2×`; return; }
    const inp = this.shadowRoot && this.shadowRoot.querySelector('.eingabe input');
    if (!inp || this._platzhalterGesetzt) return;
    const ich = fueIch(this._hass);
    const andere = this._personen().find((p) => p.id !== ich);
    if (!andere) return;
    inp.placeholder = `Hafermilch 2× für ${andere.n.split(' ')[0]} bei dm`;
    this._platzhalterGesetzt = true;
  }
  _farbe(id) { return (this._config.farben || {})[id] || fuePersonFarbe(this._echt, id); }
  _av(id) {
    const p = this._personen().find((x) => x.id === id);
    const a = document.createElement('span'); a.className = 'av'; a.style.background = this._farbe(id); a.style.color = fueAufFarbe(a.style.background);
    a.textContent = p ? p.k : '?'; a.title = p ? p.n : id; return a;
  }
  _svc(d, s, data) { return fueOffline.svc(this._echt, d, s, this._config.haus && s === 'update_shopping_item' ? { ...data, list: this._config.entity } : data); }
  _lListe() {
    const k = this._hass && this._hass.states[this._config.konfig];
    const l = fueKA(k).liste;
    return Array.isArray(l) ? l : [];
  }
  _laden(name) {
    const liste = this._lListe(); if (!liste.length) return name;
    if (liste.some((l) => l.n === name)) return name;
    const k = String(name || '').toLowerCase();
    const t = k && liste.find((l) => l.n.toLowerCase() === k || (l.w || []).includes(k));
    if (t) return t.n;
    return fueKA(this._hass.states[this._config.konfig]).standard || liste[0].n;
  }
  _hinzu() {
    const roh = this._el.inp.value.trim(); if (!roh) return;
    const t = this._mgDazu(roh);
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const genannt = this._lListe().some((l) => [l.n, ...(l.w || [])].some((w) => w && new RegExp(`(^|\\s)${esc(w)}s?(\\s|$)`, 'i').test(t)));
    const text = !genannt && this._tab && this._tab !== 'Alle' ? `${t} ${fueDe() ? 'bei' : 'at'} ${this._tab}` : t;
    const f = fueFlugStart(this._el.inp, t, !fueRuhig() && fueZaehl('fue-baer-einkauf') ? 1 + Math.floor(Math.random() * 21) : 0);
    f.vorher = new Map(this._items.map((i) => [i.uid, i.description])); this._flug = this._eben = f;
    fueFlugFrist(this, f);
    this._svc('todo', 'add_item', { entity_id: this._config.entity, item: text });
    this._el.inp.value = ''; this._mgWeg();
    this._vorschlaege();
  }
  /** Steht derselbe Artikel schon offen da, erhöht die Integration dort nur die Menge und nimmt den neuen Eintrag wieder
   *  weg (shopping.py, _add_to_twin). Dann ist dieser Artikel das Ziel, auch wenn der neue schon gelandet war */
  _flugZwilling() {
    const f = this._eben; if (!f) return;
    if (Date.now() - f.t > 10000) { this._eben = null; return; }
    if (this._items.some((i) => !f.vorher.has(i.uid))) return;
    const z = this._items.find((i) => i.status === 'needs_action' && f.vorher.has(i.uid) && f.vorher.get(i.uid) !== i.description && this._flugPasst(f, i));
    if (!z) return;
    this._eben = null; f.zwilling = z.uid;
    if (f.phase === 'fertig' || !this._flug) this._flug = { ...f, phase: 'warten', still: true };
  }
  /** Gehört der Eintrag zum getippten Text? */
  _flugPasst(f, it) { const m = this._meta(it); const a = String((m && m.n) || it.summary).toLowerCase(); const b = f.text.toLowerCase(); return a.includes(b) || b.includes(a); }
  _flugMelden(f) {
    const z = f.zwilling && this._items.find((i) => i.uid === f.zwilling); const m = z && this._meta(z);
    if (m) fueOffline.hinweis(m.q ? `${m.n} steht schon drauf, jetzt ${m.q}` : `${m.n} steht schon drauf`);
  }
  // Neuzeichnen aus Abo, Speichern und Netz im nächsten Bild bündeln: kommen Antwort und Abo-Update kurz nacheinander,
  // wird die Liste einmal statt zwei- bis dreimal neu gebaut (jeder Neubau kostet auf dem Handy spürbar Zeit)
  _bald() { fueBald(this); }
  _zeichnen() {
    if (this._baldR) { cancelAnimationFrame(this._baldR); this._baldR = 0; }
    if (!this._hass || !this._el) return;
    if (this._zug) { this._nachZug = true; return; } // die Liste steht still, solange ein Artikel gezogen wird
    if (this._aw && (this._gross || this._lEdit)) this._awWeg();
    this._awDa = [];
    const gleitVor = fueGleitMessen(this._el.liste, ':scope > *', (el) => el.dataset.uid || (el.dataset.ed ? 'ed:' + el.dataset.ed : el.classList.contains('grp') ? 'grp:' + el.textContent : el.classList.contains('wkopf') ? 'wkopf' : el.classList.contains('leer') ? 'leer' : null));
    this._ezVorBau(gleitVor); this._flugZwilling();
    if (this._vkOffen) this._vorschlaege();
    fueZiehen(this, () => this._aktualisieren());
    const ent = this._hass.states[this._config.entity];
    const k = this._hass.states[this._config.konfig];
    const ka = fueKA(k); const emo = ka.emoji;
    const name = (ent && ent.attributes.friendly_name) || 'Einkauf';
    fueTitelTipp(this.shadowRoot.querySelector('#titel'), fueTitelEl(`${emo ? emo + ' ' : ''}${name}`, 22), name, 'Liste bearbeiten', this._lEdit ? null : () => this._laedenUmschalten());
    const laeden = ka.laeden;
    const std = ka.standard || Object.keys(laeden)[0];
    const pers = this._personen();
    const aus = new Set(pers.map((p) => p.id).filter((id) => pers.length > 1 && this._pf.has(id)));
    if (!this._tab || (this._tab !== 'Alle' && Object.keys(laeden).length && !(this._tab in laeden))) this._tab = std;
    const alle = this._items.map((it) => {
      const m = this._meta(it); const v = it.vorl || {};
      return { it, m: m ? { ...m, l: this._laden(m.l) } : { n: v.n || it.summary, q: '', l: (v.l && this._laden(v.l)) || std, p: '', a: v.a || fueSonst(this._hass), u: 0, roh: true } };
    });
    this._el.wahl.style.display = this._gross || this._lEdit || !alle.length ? 'none' : '';
    if (this._aw && this._aw.kopf.parentNode !== this._el.card) this._el.tabs.before(this._aw.kopf);
    if (this._lEdit && !this._gross) {
      [this._el.tabs, this._el.eingabe, this._el.fil, this._el.wagen, this._el.stk, this._el.st].forEach((x) => { x.style.display = 'none'; });
      this._el.liste.replaceChildren(this._config.haus ? this._hausEditor() : this._laedenEditor()); this._gleitAnsicht = null;
      this.dispatchEvent(new CustomEvent('fue-ek'));
      return;
    }
    [this._el.tabs, this._el.fil].forEach((x) => { x.style.display = ''; });
    this._el.card.classList.toggle('gross', this._gross);
    this._el.modus.classList.toggle('an', this._gross);
    this._el.eingabe.style.display = this._gross || (this._offen && this.clientWidth <= 720 && this.hasAttribute('eingebettet') && !this.hasAttribute('leiste')) ? 'none' : '';
    this.toggleAttribute('gross', this._gross);
    const tabs = ['Alle', ...Object.keys(laeden)];
    if (this._gross) {
      const kopf = document.createElement('div'); kopf.className = 'lkopf';
      const n = alle.filter((x) => x.it.status === 'needs_action' && (this._tab === 'Alle' || x.m.l === this._tab)).length;
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Laden wechseln');
      tabs.forEach((t) => { const o = document.createElement('option'); o.value = t; o.textContent = t; if (t === this._tab) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', () => { this._tab = sel.value; fueMerk(this._merk('tab'), sel.value); this._zeichnen(); });
      const zahl = document.createElement('span'); zahl.textContent = `${n} offen`;
      kopf.append(sel, zahl); fueWahl(sel, this.shadowRoot, true);
      this._el.tabs.replaceChildren(kopf);
    } else this._ladenReihe(tabs, (t) => alle.filter((x) => x.it.status === 'needs_action' && (t === 'Alle' || x.m.l === t)).length);
    if (this._config.haus) this._hausLeute(pers);
    else if (pers.length > 1) {
      const f = [document.createTextNode('Für:')];
      pers.forEach((p) => {
        const a = this._av(p.id); a.classList.toggle('an', !aus.has(p.id)); fueTaste(a); a.setAttribute('aria-pressed', aus.has(p.id) ? 'false' : 'true'); a.setAttribute('aria-label', p.n);
        a.addEventListener('click', () => { this._pf.has(p.id) ? this._pf.delete(p.id) : this._pf.add(p.id); this._zeichnen(); });
        f.push(a);
      });
      this._el.fil.replaceChildren(...f);
    }
    const sicht = alle.filter((x) => (this._tab === 'Alle' || x.m.l === this._tab) && (this._config.haus || !aus.has(x.m.p)));
    const offen = sicht.filter((x) => x.it.status === 'needs_action');
    this._offenSicht = offen.map((x) => x.it.uid);
    const grenze = this._wagenBis();
    const fertigAlle = sicht.filter((x) => x.it.status === 'completed').sort(fueZuletztFertig);
    const versteckt = fertigAlle.filter((x) => grenze && fueFertigZeit(x) <= grenze);
    const fertig = this._zeigAus ? fertigAlle : fertigAlle.filter((x) => !versteckt.includes(x));
    const reihe = this._tab === 'Alle' ? [...new Set(Object.values(laeden).flat())] : this._abteilungen(this._tab);
    const gruppen = [...reihe, ...new Set(offen.map((x) => x.m.a).filter((a) => !reihe.includes(a)))];
    const out = [];
    gruppen.forEach((g) => {
      const z = offen.filter((x) => (x.m.a || fueSonst(this._hass)) === g).sort((a, b) => (b.m.u || 0) - (a.m.u || 0) || a.m.n.localeCompare(b.m.n, 'de'));
      if (!z.length) return;
      const h = document.createElement('div'); h.className = 'grp'; h.dataset.a = g; h.textContent = g; out.push(h);
      // Alles darunter ist abgehakt und schon zugeklappt, nur noch nicht gespeichert: Überschrift nicht noch einmal zeigen
      if (z.every((x) => this._abZ && this._abZ.get(x.it.uid) === 'zu')) h.style.display = 'none';
      z.forEach((x) => out.push(...this._zeile(x, laeden, reihe)));
    });
    if (!out.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Nichts zu kaufen'; out.push(l); }
    if (fertigAlle.length) {
      // Kopf „Im Wagen“ wie „Erledigt“ bei den Aufgaben: Pfeil, Zähler, rechts die Knöpfe
      const wk = document.createElement('div'); wk.className = 'wkopf';
      if (fertig.length) { fueTaste(wk); wk.setAttribute('aria-expanded', this._wagen ? 'true' : 'false'); wk.appendChild(fueSym(this._wagen ? 'mdi:chevron-down' : 'mdi:chevron-right')); }
      wk.appendChild(document.createTextNode(fertig.length ? 'Im Wagen' : 'Wagen leer'));
      if (fertig.length) { const z = document.createElement('span'); z.className = 'anz'; z.textContent = fertig.length; wk.appendChild(z); }
      const sp = document.createElement('span'); sp.className = 'sp'; wk.appendChild(sp);
      if (fertig.length && !this._zeigAus && !this._config.haus) {
        const b = document.createElement('button'); b.textContent = 'Wagen ausblenden';
        b.addEventListener('click', (e) => { e.stopPropagation(); fueHaptik('light'); fueAbschnittZu(wk, () => {}); this._wagen = false; this._wagenAus(); });
        wk.appendChild(b);
      }
      if (versteckt.length) {
        const v = document.createElement('button'); v.textContent = this._zeigAus ? 'Ausgeblendete verbergen' : `Ausgeblendete anzeigen (${versteckt.length})`;
        v.addEventListener('click', (e) => { e.stopPropagation(); this._zeigAus = !this._zeigAus; this._wagen = this._zeigAus || this._wagen; this._zeichnen(); });
        wk.appendChild(v);
      }
      wk.addEventListener('click', () => {
        if (!fertig.length) return;
        const auf = !this._wagen;
        const los = () => { this._wagen = auf; this._zeichnen(); fuePfeilDrehen(this._el.liste.querySelector(':scope > .wkopf'), auf); };
        if (auf) los(); else fueAbschnittZu(wk, los);
      });
      out.push(wk);
      if (this._wagen) fertig.forEach((x) => out.push(...this._zeile(x, laeden, reihe)));
    }
    // wie bei den Aufgaben: Zeilen gleiten statt zu springen, nur innerhalb derselben Ansicht (Laden, Filter, Modus)
    const ansicht = [this._tab, [...this._pf].sort().join(','), this._gross ? 'g' : ''].join('|');
    const gleiten = this._gleitAnsicht === ansicht; this._gleitAnsicht = ansicht;
    this._el.liste.replaceChildren(...out); this._ezNachBau();
    const f = this._flug;
    fueFlugPruefen(this.shadowRoot, this._el.liste, f, () => { if (this._flug === f) this._flug = null; this._flugMelden(f); });
    this._el.wagen.style.display = 'none';
    this._statZeichnen(); this._awMalen();
    this.dispatchEvent(new CustomEvent('fue-ek'));
    this._fuellen();
    if (gleiten && !(this._ruheBis > Date.now())) fueGleitAnwenden(gleitVor);
  }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueEinkauf.prototype, FUE_AUSWAHL, FUE_EK_LAEDEN, FUE_EK_HAUS, FUE_EK_VORSCHLAEGE, FUE_EK_MENGE, FUE_EK_ZIEHEN, FUE_EK_RUECK, FUE_EK_ZEILEN);
if (!customElements.get('todo-app-einkauf')) customElements.define('todo-app-einkauf', FueEinkauf);
window.customCards.push({ type: 'todo-app-einkauf', name: fueT('TodoBear: Einkauf'), description: fueT('Einkaufsliste mit Läden, Abteilungen und Personen') });

