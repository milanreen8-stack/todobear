// Zeilen der Einkaufsliste und ihre Mehrfachauswahl
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_EK_ZEILEN = {
  /** Artikel zum Bearbeiten auf- oder zuklappen */
  _ekAufZu(uid) {
    const neu = this._offen === uid ? null : uid; const ed = this._el.liste.querySelector(':scope > .ed'); const los = () => { this._offen = neu; this._zeichnen(); };
    if (!ed || neu) los(); else if (!ed._zu) fueZuklappen(ed, 200).then(los);
  },
  /** Wer es eingetragen hat: nur bei Artikeln, die aus einem anderen Haushalt kommen (cp, siehe household_shopping.py) */
  _vonWem(m) {
    if (!m.cp || (!this._config.haus && !m.cp.startsWith('h.'))) return '';
    const st = this._hass.states[m.cp]; const n = (st && st.attributes.friendly_name) || m.cp.split('.')[1] || ''; return n && `${fueDe() ? 'von' : 'from'} ${n.split(' ')[0]}`;
  },
  /** Letzte Zeile beim Bearbeiten: wer den Artikel wann eingetragen hat. Ältere Artikel haben nur die Zeit oder nichts davon. */
  _herkunft(m) {
    const st = this._hass.states[m.cp]; const wer = m.cp ? ((st && st.attributes.friendly_name) || m.cp.slice(m.cp.indexOf('.') + 1)).split(' ')[0] : '';
    const wie = wer ? ` von ${wer}` : m.s === 'alexa' ? ' per Alexa' : m.s === 'google' ? ' per Gemini' : '';
    const t = m.c ? new Date(m.c) : null; let z = '';
    if (t && !Number.isNaN(t.getTime())) {
      const g = new Date(); g.setDate(g.getDate() - 1); const tag = t.toDateString();
      const name = tag === new Date().toDateString() ? 'Heute' : tag === g.toDateString() ? 'Gestern' : t.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'short' });
      z = `${fueT(name)}, ${t.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' })}`;
    }
    return wie || z ? `Hinzugefügt${wie}${z ? ` · ${z}` : ''}` : '';
  },
  _zeile(x, laeden, reihe) {
    const { it, m } = x;
    const e = document.createElement('div');
    const haken = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const laeuft = this._abhaken.has(it.uid);
    e.className = 'it' + (m.u ? ' dr' : '') + (it.status === 'completed' || laeuft ? ' ok' : '') + (laeuft ? ' tick' : '');
    const cb = document.createElement('div'); cb.className = 'cb';
    if (it.status === 'completed' || laeuft) cb.innerHTML = haken;
    fueTaste(cb, 'checkbox', it.status === 'completed' || laeuft); cb.setAttribute('aria-label', m.n);
    const nm = document.createElement('div'); nm.className = 'nm'; const tz = fueText('div', 'tz', m.n); nm.appendChild(tz);
    if (m.u) { const f = fueSym('mdi:flag'); f.className = 'drf'; f.setAttribute('aria-label', 'dringend'); f.setAttribute('role', 'img'); tz.prepend(f); }
    const mengeUnten = m.q && `${m.n}${m.q}`.length > 32; // sonst fiele die Menge am Handy der Kürzung auf zwei Zeilen zum Opfer
    if (m.q && !mengeUnten) { const q = document.createElement('span'); q.textContent = ` · ${m.q}`; tz.appendChild(q); }
    const sub = [mengeUnten ? m.q : '', it.status === 'completed' ? fueWer(this._hass, m) : '', this._tab === 'Alle' ? m.l : '', this._vonWem(m), m.s === 'alexa' ? 'per Alexa' : m.s === 'google' ? 'per Gemini' : '', m.no ? String(m.no).split('\n')[0] : '', m.roh ? 'wird eingeordnet …' : ''].filter(Boolean).join(' · ');
    if (sub || it.haengt) { const s = document.createElement('span'); s.className = 'sub'; s.textContent = sub; if (it.haengt) s.appendChild(fueWartet()); nm.appendChild(s); }
    if (this._aw && !laeuft) return [this._awReihe(it.uid, e.className, m.n, nm, ...(m.p ? [this._av(m.p)] : []))];
    e.append(cb, nm);
    if (m.p) e.appendChild(this._av(m.p));
    const mehr = document.createElement('button'); mehr.className = 'mehr'; const ziehbar = it.status === 'needs_action' && !m.roh && this._offen !== it.uid && !laeuft; mehr.appendChild(fueSym(ziehbar ? 'mdi:drag' : 'mdi:chevron-down')); mehr.setAttribute('aria-label', 'Bearbeiten'); mehr.setAttribute('aria-expanded', this._offen === it.uid ? 'true' : 'false');
    if (!this._gross && !m.roh) e.appendChild(mehr);
    const umschalten = () => {
      if (this._abhaken.has(it.uid)) return;
      const roh = this._meta(it);
      const mitWer = (x, xt) => (roh ? { description: '⚙ ' + JSON.stringify({ ...roh, x, xt, xs: undefined }) } : {});
      if (it.status === 'completed') { fueHaptik('light'); this._svc('todo', 'update_item', { entity_id: this._config.entity, item: it.uid, status: 'needs_action', ...mitWer('', '') }); return; }
      fueHaptik('success');
      const rest = (this._offenSicht || []).filter((u) => u !== it.uid && !this._abhaken.has(u));
      if (it.status === 'needs_action' && rest.length === 0) { setTimeout(() => fueFeiern(this.shadowRoot, 'Alles erledigt!', 'wagen'), 450); if (this._gross) setTimeout(() => { if (this._gross) this._modus(false); }, 4000); }
      const imModus = this._gross;
      this._abhaken.add(it.uid);
      e.classList.add('ok', 'tick'); cb.innerHTML = haken; fueStill(280);
      // „Rückgängig“, solange noch nichts gespeichert ist: gar nicht erst speichern
      let stand = ''; const ab = () => stand === 'ab';
      this._ekRueckFertig([it], () => {
        if (stand) return false; stand = 'ab';
        this._abhaken.delete(it.uid); if (this._abZ) this._abZ.delete(it.uid); if (this._abW) this._abW.delete(it.uid); this._zeichnen(); return true;
      });
      const zst = (z) => { (this._abZ = this._abZ || new Map()).set(it.uid, z); };
      const akt = () => { const w = this._abW && this._abW.get(it.uid); return w && w.isConnected ? w : wr; };
      setTimeout(() => { if (ab()) return; zst('raus'); (akt().querySelector(':scope > .it') || e).classList.add('raus'); }, 200);
      setTimeout(() => {
        if (ab()) return; zst('zu'); fueKopfZu(akt(), 'grp');
        fueZuklappen(akt()).then(() => { if (ab()) return; stand = 'gespeichert'; this._svc('todo', 'update_item', { entity_id: this._config.entity, item: it.uid, status: 'completed', ...mitWer(fueIch(this._hass), new Date().toISOString()) })
          .then(() => { if (imModus) this._einkaufMelden(roh ? this._laden(roh.l) : ''); })
          .finally(() => { this._abhaken.delete(it.uid); this._abZ.delete(it.uid); if (this._abW) this._abW.delete(it.uid); this._bald(); }); });
      }, 260);
    };
    const wr = document.createElement('div'); wr.className = 'wr'; wr.dataset.uid = it.uid;
    this._heimMarke(it, wr);
    if (laeuft) { (this._abW = this._abW || new Map()).set(it.uid, wr); const z = this._abZ && this._abZ.get(it.uid); if (z) e.classList.add('raus'); if (z === 'zu') wr.style.display = 'none'; }
    const flug = this._flug;
    if (flug && flug.phase !== 'fertig' && it.status === 'needs_action') {
      if (flug.zwilling === it.uid) wr.dataset.flug = '1';
      else if (!flug.vorher.has(it.uid) && (!flug.spaet || this._flugPasst(flug, it))) { wr.classList.add('wartet'); wr.dataset.flug = '1'; }
    }
    const bg = document.createElement('div'); bg.className = 'wbg';
    const wl = document.createElement('span'); wl.className = 'wl'; wl.append(fueSym(it.status === 'completed' ? 'mdi:undo' : 'mdi:cart-check'), document.createTextNode(it.status === 'completed' ? 'zurück' : 'Im Wagen'));
    const wd = document.createElement('button'); wd.className = 'wd'; wd.textContent = 'Löschen';
    wd.addEventListener('click', (ev) => { ev.stopPropagation(); this._offenWisch = null; fueHaptik('light'); if (it.status === 'needs_action') fueKopfZu(wr, 'grp'); fueZuklappen(wr).then(() => this._ekLoeschen([it])); });
    bg.append(wl, wd); wr.append(bg, e);
    if (ziehbar && !this._gross) this._ezGriff(mehr, wr, it, m);
    if (this._offenWisch === it.uid) { e.style.transform = 'translateX(-96px)'; bg.classList.add('rot'); }
    let x0 = null, y0 = 0, dx = 0, wisch = false;
    e.addEventListener('touchstart', (ev) => { const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; wisch = false; e.style.transition = 'none'; }, { passive: true });
    e.addEventListener('touchmove', (ev) => {
      if (x0 === null) return;
      const t = ev.touches[0]; const ddx = t.clientX - x0; const ddy = t.clientY - y0;
      if (!wisch && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy) * 1.5) wisch = true;
      if (!wisch) return;
      if (this._offenWisch && this._offenWisch !== it.uid) { fueWischZu(this._wrVon(this._offenWisch)); this._offenWisch = null; }
      dx = ddx + (this._offenWisch === it.uid ? -96 : 0);
      bg.classList.toggle('rot', dx < 0); bg.classList.toggle('gruen', dx > 0);
      e.style.transform = `translateX(${Math.max(-140, Math.min(140, dx))}px)`;
    }, { passive: true });
    e.addEventListener('touchend', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = '';
      if (!wisch) return;
      e._wischte = true; setTimeout(() => { e._wischte = false; }, 350);
      if (dx > 80) { e.style.transform = ''; this._offenWisch = null; bg.classList.remove('gruen'); umschalten(); }
      else if (dx < -60) { e.style.transform = 'translateX(-96px)'; this._offenWisch = it.uid; fueHaptik('light'); }
      else { fueWischZu(wr); if (this._offenWisch === it.uid) this._offenWisch = null; }
    });
    e.addEventListener('touchcancel', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = '';
      e.style.transform = this._offenWisch === it.uid ? 'translateX(-96px)' : '';
      if (!e.style.transform) bg.classList.remove('rot', 'gruen');
    });
    cb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (e._wischte) return;
      if (this._offenWisch) { fueWischZu(this._wrVon(this._offenWisch)); this._offenWisch = null; return; }
      umschalten();
    });
    // langer Druck (Handy): Auswahl starten. Android schickt dazu selbst ein contextmenu, das Loslassen ergibt keinen Klick.
    let lp = null, lx = 0, ly = 0;
    const lpStop = () => { clearTimeout(lp); lp = null; };
    const lang = () => { lpStop(); if (e._lang || this._gross) return; e._lang = true; this._awStart([it.uid]); };
    e.addEventListener('touchstart', (ev) => {
      lpStop(); e._lang = false; if (this._gross || ev.touches.length !== 1 || (ev.target.closest && ev.target.closest('.cb, .mehr'))) return;
      lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; e._finger = true; lp = setTimeout(lang, 480);
    }, { passive: true });
    e.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
    ['touchend', 'touchcancel'].forEach((t) => e.addEventListener(t, (ev) => { lpStop(); e._finger = false; if (e._lang && ev.cancelable) ev.preventDefault(); }));
    e.addEventListener('contextmenu', (ev) => { if (!e._finger || this._gross) return; ev.preventDefault(); lang(); });
    e.addEventListener('click', (ev) => {
      if (e._wischte || e._lang || this._gezogenBis > Date.now()) return;
      if (this._offenWisch) { fueWischZu(this._wrVon(this._offenWisch)); this._offenWisch = null; return; }
      if (!this._gross && (ev.ctrlKey || ev.metaKey || ev.shiftKey)) { this._awStart([it.uid]); return; }
      if (this._gross || m.roh) { umschalten(); return; }
      this._ekAufZu(it.uid);
    });
    mehr.addEventListener('click', (ev) => { ev.stopPropagation(); if (this._gezogenBis > Date.now()) return; this._ekAufZu(it.uid); });
    if (this._offen !== it.uid) return [wr];
    const ed = document.createElement('div'); ed.className = 'ed'; ed.dataset.ed = it.uid;
    const setz = (feld, wert) => this._svc('todo_app', 'update_shopping_item', { item: it.uid, field: FUE_FELD[feld], value: String(wert) });
    wr.classList.add('auf');
    const feld = (titel, inhalt) => { const d = document.createElement('div'); d.className = 'fd'; const b = document.createElement('span'); b.textContent = titel; d.append(b, inhalt); if (inhalt.tagName === 'SELECT') fueWahl(inhalt, this.shadowRoot, true); return d; };
    const auswahl = (werte, akt, fn, text) => {
      const sel = document.createElement('select');
      const liste = akt && !werte.includes(akt) ? [akt, ...werte] : werte;
      liste.forEach((w) => { const o = document.createElement('option'); o.value = w; o.textContent = text ? text(w) : w; if (w === akt) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', () => fn(sel.value));
      return sel;
    };
    const nr = document.createElement('div'); nr.className = 'nrow';
    const ni = document.createElement('input'); ni.value = m.n || ''; ni.placeholder = 'Artikel'; ni.className = 'nin';
    const qi = document.createElement('input'); qi.value = m.q || ''; qi.placeholder = 'Menge'; qi.className = 'qin';
    ni.addEventListener('change', () => { const v = ni.value.trim(); if (v && v !== m.n) setz('n', v); });
    qi.addEventListener('change', () => { const v = qi.value.trim(); if (v !== (m.q || '')) setz('q', v); });
    [ni, qi].forEach((x) => x.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') x.blur(); }));
    nr.append(ni, qi);
    const g2 = document.createElement('div'); g2.className = 'g2';
    g2.append(
      feld('Laden', auswahl(Object.keys(laeden), m.l, (v) => setz('l', v))),
      feld('Abteilung', auswahl(laeden[m.l] ? this._abteilungen(m.l) : reihe, m.a, (v) => setz('a', v))),
    );
    const fuer = document.createElement('div'); fuer.className = 'fuer';
    const ft = document.createElement('span'); ft.className = 'ft'; ft.textContent = 'Für'; fuer.appendChild(ft);
    const alle = document.createElement('button'); alle.className = 'pa alle' + (!m.p ? ' an' : ''); alle.textContent = 'alle';
    alle.addEventListener('click', () => setz('p', '')); fuer.appendChild(alle);
    this._personen().forEach((p) => {
      const a = this._av(p.id); a.classList.add('pa'); if (m.p === p.id) a.classList.add('an');
      a.addEventListener('click', () => setz('p', m.p === p.id ? '' : p.id)); fuer.appendChild(a);
    });
    const ende = document.createElement('div'); ende.className = 'fende'; fuer.appendChild(ende);
    const fl = document.createElement('button'); fl.className = 'fl' + (m.u ? ' an' : ''); fl.innerHTML = `<ha-icon icon="${m.u ? 'mdi:flag' : 'mdi:flag-outline'}"></ha-icon>Dringend`;
    fl.addEventListener('click', () => { fueHaptik('light'); setz('u', m.u ? 0 : 1); }); ende.appendChild(fl);
    const del = document.createElement('button'); del.className = 'eweg'; del.setAttribute('aria-label', 'Löschen');
    del.innerHTML = '<ha-icon icon="mdi:trash-can-outline"></ha-icon>';
    fueSicherKnopf(del, () => { this._offen = null; if (it.status === 'needs_action') fueKopfZu(wr, 'grp'); fueZuklappen(ed); fueZuklappen(wr).then(() => this._ekLoeschen([it])); });
    ende.appendChild(del);
    ed.append(nr, g2);
    // Notiz aus einer anderen App oder einer übernommenen Liste: zeigen, ändern, leeren
    if (m.no) {
      const no = document.createElement('textarea'); no.className = 'notiz'; no.value = m.no; no.rows = Math.min(4, String(m.no).split('\n').length);
      no.addEventListener('change', () => { const v = no.value.trim(); if (v !== m.no) setz('no', v); });
      ed.append(feld('Notiz', no));
    }
    ed.append(fuer);
    const her = this._herkunft(m); if (her) ed.append(fueText('div', 'her', her));
    return [wr, ed];
  },
  // Mehrfachauswahl (FUE_AUSWAHL)
  _awVor() { this._offen = null; this._offenWisch = null; this._vkOffen = false; if (this._feld.offen) { this._el.inp.blur(); this._feld.zu(); } },
  _awMitte() { return this; },
  _awSteht() { return !this.hasAttribute('eingebettet'); },
  _awWahl() { const ids = this._aw.ids; const l = this._items.filter((i) => ids.has(i.uid)); return this._awDa.map((u) => l.find((i) => i.uid === u)).filter(Boolean); },
  _awTaten() {
    const xs = this._awWahl(); const zu = xs.length > 0 && xs.every((i) => i.status === 'completed');
    const uids = xs.map((i) => i.uid); const da = (u) => this._items.find((i) => i.uid === u);
    const haken = (u, an) => {
      const i = da(u); if (!i) return null; const m = this._meta(i);
      // xs: gesammelt abgehakt, zählt in der Integration nicht als „kauft gerade ein“
      const wer = m ? { description: '⚙ ' + JSON.stringify({ ...m, x: an ? fueIch(this._hass) : '', xt: an ? new Date().toISOString() : '', xs: an ? 1 : undefined }) } : {};
      return this._svc('todo', 'update_item', { entity_id: this._config.entity, item: u, status: an ? 'completed' : 'needs_action', ...wer });
    };
    const laeden = Object.keys(fueKA(this._hass.states[this._config.konfig]).laeden);
    return {
      fertig: zu ? ['mdi:undo', 'Zurück', () => { fueHaptik('light'); this._awEnde(); this._awNacheinander(uids, (u) => haken(u, false)); }]
        : ['mdi:cart-check', 'Im Wagen', () => {
          const los = xs.filter((i) => i.status === 'needs_action').map((i) => i.uid);
          fueHaptik('success'); los.forEach((u) => this._abhaken.add(u));
          if (!(this._offenSicht || []).some((u) => !this._abhaken.has(u))) setTimeout(() => fueFeiern(this.shadowRoot, 'Alles erledigt!', 'wagen'), 450);
          this._awEnde(); this._ekRueckFertig(xs.filter((i) => los.includes(i.uid)), this._awAbhaken(los, '.it', (u) => haken(u, true), (w) => fueKopfZu(w, 'grp')));
        }],
      ziel: ['mdi:store-outline', 'Laden'],
      titel: xs.length === 1 ? '1 Artikel in anderen Laden' : `${xs.length} Artikel in anderen Laden`,
      ziele: laeden.map((l) => ['mdi:store-outline', l, l]),
      ziehen: (l) => {
        const los = xs.filter((i) => { const m = this._meta(i); return m && this._laden(m.l) !== l; });
        fueHaptik('light'); this._awEnde();
        if (this._tab !== 'Alle' && this._tab !== l) { const ws = los.map((i) => this._wrVon(i.uid)); ws.forEach((w) => fueZuklappen(w)); ws.forEach((w) => fueKopfZu(w, 'grp')); }
        const setz = (i, v) => this._svc('todo_app', 'update_shopping_item', { item: i.uid, field: FUE_FELD.l, value: v }); const fertig = this._awNacheinander(los, (i) => setz(i, l));
        this._ekRueck(los, 'mdi:store-outline', `Jetzt bei ${l}`, () => fertig.then(() => this._awNacheinander(los, (i) => setz(i, this._meta(i).l))));
      },
      weg: () => {
        this._awEnde(); const ws = uids.map((u) => this._wrVon(u)); const offen = xs.map((i) => i.status === 'needs_action');
        const zu2 = ws.map((w) => fueZuklappen(w)); ws.forEach((w, i) => { if (offen[i]) fueKopfZu(w, 'grp'); });
        Promise.all(zu2).then(() => this._ekLoeschen(xs));
      },
    };
  },
  _wrVon(uid) { return this._el.liste.querySelector(`:scope > .wr[data-uid="${CSS.escape(uid)}"]`); },
};
