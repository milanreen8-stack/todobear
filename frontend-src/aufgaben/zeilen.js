// Aufgabenzeilen, Kontextmenü, Brett und Suche
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_ZEILEN = {
  _vorschlagBox(gruppen, h) {
    const box = document.createElement('div'); box.className = 'vor';
    const kopf = document.createElement('div'); kopf.className = 'vkopf';
    const ti = document.createElement('b'); ti.innerHTML = '<ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>Vorschläge für heute';
    const alleB = document.createElement('button'); alleB.className = 'vtext'; alleB.textContent = 'Alle übernehmen';
    const zu = document.createElement('button'); zu.className = 'vzu'; zu.setAttribute('aria-label', 'Vorschläge schließen'); zu.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>';
    zu.addEventListener('click', () => this._vorAufZu());
    const nehmen = (x) => this._speichern(x.it, { ...x.m, day: h });
    alleB.addEventListener('click', () => { fueHaptik('success'); gruppen.forEach((gr) => gr.e.forEach(nehmen)); this._vorOffen = false; });
    if (!gruppen.length) { alleB.style.display = 'none'; }
    kopf.append(ti, alleB, zu); box.appendChild(kopf);
    if (!gruppen.length) { const l = document.createElement('div'); l.className = 'vleer'; l.textContent = 'Keine Vorschläge, alles Wichtige ist schon in Mein Tag.'; box.appendChild(l); }
    gruppen.forEach((gr) => {
      const gh = document.createElement('div'); gh.className = 'vgr'; gh.innerHTML = `<ha-icon icon="${gr.i}"></ha-icon>`; gh.appendChild(document.createTextNode(gr.t)); box.appendChild(gh);
      gr.e.forEach((x) => {
        const z = document.createElement('div'); z.className = 'vz';
        const tx = document.createElement('div'); tx.className = 'vtx';
        const n = document.createElement('span'); n.textContent = x.it.summary;
        const sub = document.createElement('small');
        if (x.m.d) sub.append(`fällig ${this._datum(x.m.d)}`, ' · '); sub.appendChild(fuePfadEl(this._titel(x.k)));
        tx.append(n, sub);
        const plus = document.createElement('button'); plus.className = 'vplus'; plus.setAttribute('aria-label', 'Zu Mein Tag hinzufügen'); plus.innerHTML = '<ha-icon icon="mdi:plus"></ha-icon>';
        plus.addEventListener('click', () => { fueHaptik('light'); fueKopfZu(z, 'vgr'); fueZuklappen(z).then(() => nehmen(x)); });
        z.append(tx, plus); box.appendChild(z);
      });
    });
    return box;
  },
  _vorAufZu() {
    const box = () => this._el.haupt.querySelector(':scope > .vor');
    if (this._vorOffen) { const b = box(); if (!b || !b._zu) fueZuklappen(b).then(() => { this._vorOffen = false; this._zeichnen(); }); return; }
    this._vorOffen = true; this._zeichnen(); const b = box(); if (b && !fueRuhig()) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
  },
  _lupe() {
    const su = document.createElement('button'); su.className = 'knopf suk'; this._suchText(su); su.innerHTML = '<ha-icon icon="mdi:magnify"></ha-icon>';
    su.addEventListener('click', () => { if (this._suchAn) this._sucheZu(); else this._sucheAuf(); });
    return su;
  },
  /** Text in angehängten PDFs kennt nur Home Assistant. Die Treffer kommen kurz nach den eigenen dazu; gefragt wird ab
   *  drei Zeichen und nur, wenn an einer Aufgabe ein PDF hängt. stand: '', 'sucht', 'offline' */
  _suchPdfHolen() {
    const q = fueSuchFrage(this._suche); const da = this._suchPdf;
    if (da && da.q === q && (da.stand !== 'offline' || !fueOffline.netz())) return;
    clearTimeout(this._suchUhr);
    // Beim Weitertippen bleiben die Treffer stehen, bis die neuen da sind, sonst flackert die Liste (ob sie noch passen, prüft _suchen)
    const neu = this._suchPdf = { q, hits: (q && da && da.hits) || {}, stand: '' };
    if (this._suchPdfOhne || q.length < 3 || !this._aufgaben().some((x) => (x.m.f || []).some((f) => f.t === 'application/pdf'))) return;
    const h = fueOffline.netz(); if (!h) { neu.stand = 'offline'; return; }
    neu.stand = 'sucht';
    this._suchUhr = setTimeout(() => {
      h.callWS({ type: 'todo_app/search_files', query: q }).then((r) => { neu.hits = (r && r.hits) || {}; neu.stand = ''; }, (e) => {
        // Integration noch vor dem Neustart: Sie kennt die Frage nicht
        if (e && e.code === 'unknown_command') this._suchPdfOhne = true;
        neu.stand = fueOffline.netz() ? '' : 'offline';
      }).then(() => { if (this._suchPdf === neu && this._suchAn) this._suchZeigen(); });
    }, 250);
  },
  _suchen(alle0) {
    let alle = alle0;
    if (!this._suchSk) {
      const sk0 = document.createElement('div'); sk0.className = 'sk';
      const inp0 = document.createElement('input'); inp0.type = 'search'; inp0.placeholder = 'In allen Listen suchen …';
      // Vorn am Handy der Pfeil zurück, am PC die Lupe. Das Kreuz leert erst das Feld, leer schließt es die Suche
      const vorn = document.createElement('button'); vorn.className = 'skz'; vorn.setAttribute('aria-label', 'Suche schließen'); vorn.appendChild(fueSym('mdi:arrow-left')); vorn.addEventListener('click', () => this._sucheZu());
      const lupe = fueSym('mdi:magnify'); lupe.classList.add('skl');
      const zu0 = document.createElement('button'); zu0.className = 'skx'; zu0.appendChild(fueSym('mdi:close'));
      const x0 = () => zu0.setAttribute('aria-label', inp0.value ? 'Eingabe löschen' : 'Suche schließen'); x0();
      zu0.addEventListener('click', () => { if (!inp0.value) { this._sucheZu(); return; } inp0.value = ''; this._suche = ''; x0(); this._suchPdfHolen(); this._suchZeigen(); inp0.focus(); });
      inp0.addEventListener('input', () => { this._suche = inp0.value; x0(); this._suchPdfHolen(); this._suchZeigen(); });
      inp0.addEventListener('keydown', (e) => { if (e.key === 'Escape') this._sucheZu(); });
      // In der App verdeckt das Feld den Hinweis in der Leiste oben, darum hier noch einmal (nur das Symbol)
      const nz = document.createElement('span'); nz.className = 'netz'; nz.setAttribute('role', 'status'); nz.hidden = true;
      sk0.append(vorn, lupe, inp0, nz, zu0); this._suchSk = sk0; this._suchInp = inp0; this._suchErg = document.createElement('div');
    }
    const sk = this._suchSk; const inp = this._suchInp; const erg = this._suchErg;
    if (document.activeElement !== this && inp.value !== (this._suche || '')) inp.value = this._suche || '';
    const out = [sk, erg];
    const bild = (icon, titel, text) => {
      const l = document.createElement('div'); l.className = 'sleer'; const k = document.createElement('div'); k.className = 'skeks'; k.appendChild(fueSym(icon, 36));
      l.append(k, fueText('b', '', titel), fueText('span', '', text)); return l;
    };
    const zeigen = this._suchZeigen = () => {
      alle = this._aufgaben();
      const q = fueSuchFrage(this._suche); erg.replaceChildren();
      if (!q) { erg.appendChild(bild('mdi:magnify', 'Wonach suchst du?', 'Titel, Notizen, Schritte, Dateinamen und der Text in PDFs, in allen Listen')); return; }
      const pdf = (this._suchPdf && this._suchPdf.q === q && this._suchPdf.hits) || {}; const worte = fueSuchWorte(q);
      const tr = new Map(); // Aufgabe → Treffer
      alle.forEach((x) => {
        const f = x.m.f || [];
        const e = fueSuchPruefen(worte, [
          { titel: true, texte: [{ t: x.it.summary }] },
          { icon: 'mdi:note-text-outline', art: 'Notiz', texte: x.m.no ? [{ t: fueNotizKlar(x.m.no) }] : [] },
          { icon: 'mdi:checkbox-marked-circle-outline', art: 'Schritt', texte: (x.m.sub || []).map((s2) => ({ t: s2[0] })) },
          { icon: 'mdi:paperclip', art: 'Datei', texte: f.map((d) => ({ t: d.n, icon: fueDateiSymbol(d.t) })) },
          { icon: 'mdi:paperclip', art: 'PDF', texte: f.filter((d) => pdf[d.i]).map((d) => ({ t: pdf[d.i], icon: 'mdi:file-pdf-box', name: d.n, genau: true })) },
        ]);
        if (e) tr.set(x, e);
      });
      const mitMarke = (el, teile) => el.replaceChildren(...teile.map(([t, an]) => (an ? fueText('mark', '', t) : document.createTextNode(t))));
      // Was nicht im Titel steckt, steht darunter, mit dem Ort: je Art eine Stelle und die Anzahl der weiteren
      const wo = (x, wr) => {
        const tt = wr.querySelector('.tt'); if (!tt) return;
        tr.get(x).funde.forEach((f) => {
          const z = document.createElement('div'); z.className = 'fund'; const t = document.createElement('span'); t.className = 'ft'; mitMarke(t, f.teile);
          const ic = fueSym(f.text.icon || f.feld.icon); ic.title = f.text.name || f.feld.art; ic.setAttribute('role', 'img'); ic.setAttribute('aria-label', ic.title);
          z.append(ic, t); if (f.mehr) { const n = document.createElement('span'); n.textContent = `+${f.mehr}`; z.appendChild(n); }
          tt.appendChild(z);
          // Das Symbol steht schon vor der Fundstelle
          tt.querySelectorAll('.mt > span').forEach((s2) => { const i2 = s2.querySelector('ha-icon'); if (i2 && i2.getAttribute('icon') === f.feld.icon) s2.remove(); });
          const mt = tt.querySelector('.mt'); if (mt && !mt.childElementCount) mt.remove();
        });
      };
      const genau = [...tr.keys()].filter((x) => tr.get(x).genau); const da = (x) => x.it.status === 'needs_action';
      const offen = genau.filter(da); const fertig = genau.filter((x) => !da(x)).sort(fueZuletztFertig);
      const aehnlich = [...tr.keys()].filter((x) => !tr.get(x).genau).sort((a, b2) => da(b2) - da(a)).slice(0, 20);
      const mark = (x, wr) => { const tz = wr.querySelector('.tt > .tz'); const t = tr.get(x).titel; if (tz && t) mitMarke(tz, t); };
      const hin = (x, el) => el.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('.cb')) return; this._suchAn = false; this._keep = null; this._sicht = x.k; this._sel = x.it.uid; this._zeichnen(); });
      const kopf = (t, n, sym) => { const z = document.createElement('div'); z.className = 'skh'; if (sym) z.appendChild(sym); z.append(fueText('b', '', t), fueText('span', '', String(n))); erg.appendChild(z); };
      const reihe = (x, mitListe) => this._zeile(x, mitListe, false).forEach((el) => { mark(x, el); wo(x, el); hin(x, el); el.querySelectorAll('.sonne,.griff').forEach((k) => k.remove()); erg.appendChild(el); });
      { const je = new Map(); offen.forEach((x) => je.set(x.k, [...(je.get(x.k) || []), x]));
        je.forEach((xs, k) => { kopf(this._zeilenName(k).split(' / ').map(fueOhneEmoji).join(' / '), xs.length, fueListenSym(this._kurz(this._zeilenName(k)), k.startsWith('g:') ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 18)); xs.forEach((x) => reihe(x, false)); });
      }
      if (fertig.length) { kopf('Erledigt', fertig.length); fertig.forEach((x) => reihe(x, true)); }
      if (aehnlich.length) { kopf('Ähnliche Treffer', aehnlich.length); aehnlich.forEach((x) => reihe(x, true)); }
      if (!tr.size) {
        const st = this._suchPdf && this._suchPdf.q === q ? this._suchPdf.stand : '';
        if (st === 'sucht') erg.appendChild(bild('mdi:file-pdf-box', 'Sucht in PDFs …', 'In Titeln, Notizen, Schritten und Dateinamen steht es nicht'));
        else erg.appendChild(bild('mdi:magnify-close', 'Nichts gefunden', st === 'offline' ? 'Der Inhalt von PDFs lässt sich nur mit Verbindung zu Home Assistant durchsuchen' : `Kein Treffer für „${this._suche.trim()}“`));
      }
    };
    zeigen(); this._suchPdfHolen();
    if (sk.parentNode === this._el.haupt) this._keep = sk;
    this._ersetzen(this._el.haupt, out); this._keep = null;
    this._netzMalen();
    if (!this._suchFokus) { this._suchFokus = true; setTimeout(() => { inp.focus(); this._suchFokus = false; }, 30); }
  },
  /** gezogen: die Aufgabe, die bewegt wurde. Alle anderen rücken nur mit und zeigen ohne Netz kein „wartet“ */
  _meinTagReihe(keys, gezogen) {
    const h = this._heute(); const alle = this._aufgaben();
    keys.forEach((uid, i) => {
      const x = alle.find((y) => y.it.uid === uid); if (!x) return;
      if (x.m.mo && x.m.mo.d === h && x.m.mo.p === i) return;
      this._speichern(x.it, { ...x.m, mo: { d: h, p: i } }, {}, { still: uid !== gezogen });
    });
  },
  // Zeile einer Aufgabe in der Liste (für Zuklappen vor dem Speichern)
  _wrVon(uid) { return this._el.haupt.querySelector(`:scope > .wr[data-uid="${CSS.escape(uid)}"]`); },
  // Zeile verlässt nach dem Speichern die Ansicht (aus „Mein Tag“ entfernt, Fälligkeit geändert, andere Liste):
  // gleich zuklappen, statt erst nach der Antwort von Home Assistant zu verschwinden
  /** Unter dem Titel, immer in dieser Reihenfolge: Liste, Priorität, Fälligkeit, Wiederholung, Erinnerung, Schritte, Notiz, Dateien.
   *  Bleibt eine Zeile (CSS .mt): Was nicht mehr passt, fällt von hinten weg, lange Texte (.lang) enden mit „…“.
   *  mitSonne: Die Zeile zeigt „Mein Tag“ schon mit der Sonne rechts. */
  _metaZeile(x, mitListe, mitSonne) {
    const mt = document.createElement('div'); mt.className = 'mt'; const h = this._heute();
    const add = (txt, cls, icon, titel) => { const s = document.createElement('span'); if (icon) s.appendChild(fueSym(icon)); if (txt) s.appendChild(document.createTextNode(txt)); if (cls) s.className = cls; if (titel) { s.title = titel; s.setAttribute('aria-label', titel); } mt.appendChild(s); };
    if (x.it.status === 'completed' && x.m.x) add(fueWer(this._hass, x.m));
    if (x.it.status === 'needs_action' && x.m.c && (this._ord() || [])[0] === 'c') add(fueSeit(x.m.c), '', 'mdi:clock-plus-outline', 'Hinzugefügt');
    if (mitListe) {
      const geteilt = x.k.startsWith('g:'); const name = this._zeilenName(x.k);
      const s = document.createElement('span'); s.className = 'lang'; const t = document.createElement('b'); t.textContent = name.split(' / ').map(fueOhneEmoji).join(' / ');
      s.append(fueListenSym(this._kurz(name), geteilt ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 14), t); mt.appendChild(s);
    }
    if (x.m.day === h && !mitSonne && (this._sicht !== 'Mein Tag' || this._suchAn)) add('Mein Tag', '', 'mdi:white-balance-sunny');
    if (x.m.pr) add('', 'prio pr' + x.m.pr, FUE_PRIO[x.m.pr][1], 'Priorität: ' + FUE_PRIO[x.m.pr][0]);
    if (x.m.d) add(this._datum(x.m.d), x.m.d < h && x.it.status === 'needs_action' ? 'rot' : '', 'mdi:calendar-blank-outline');
    if (x.m.rr && x.it.status === 'needs_action') add('', '', 'mdi:repeat', fueWdhText(x.m.rr, x.m.d));
    // Erinnerung am Tag der Fälligkeit: Die Uhrzeit reicht
    if (x.m.r) add(x.m.d && x.m.r.startsWith(x.m.d + 'T') ? this._datum(x.m.r).slice(this._datum(x.m.d).length + 1) : this._datum(x.m.r), '', 'mdi:bell-outline');
    if (x.m.sub.length) add(`${x.m.sub.filter((s) => s[1]).length}/${x.m.sub.length}`, '', 'mdi:checkbox-marked-circle-outline');
    if (x.m.no) add('', 'nt', 'mdi:note-text-outline', 'Notiz');
    if ((x.m.f || []).length) add(String(x.m.f.length), '', 'mdi:paperclip', 'Dateien');
    if (x.m.q === 'ha') { const s = document.createElement('span'); s.className = 'vonha'; const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:home-assistant'); s.append(i, document.createTextNode('von HA')); mt.appendChild(s); }
    if (x.it.status === 'needs_action') {
      const mk = (cls, ic, txt) => { const s = document.createElement('span'); s.className = cls; const i = document.createElement('ha-icon'); i.setAttribute('icon', ic); const t = document.createElement('b'); t.textContent = txt; s.append(i, t); mt.appendChild(s); };
      const sp = this._sperre(x);
      if (sp.offen.length || sp.unbekannt) mk('lock lang', 'mdi:lock-outline', 'wartet auf: ' + [...sp.offen.map((f) => f.name), ...(sp.unbekannt ? [`${sp.unbekannt} ${sp.unbekannt > 1 ? 'Aufgaben' : 'Aufgabe'}`] : [])].join(', '));
      else if (this._bereit && this._bereit[x.it.uid] > Date.now()) mk('bereit', 'mdi:lock-open-variant-outline', 'bereit');
      const w = this._warten(x).length; if (w) mk('wart', 'mdi:arrow-right-bold', `${w} ${w > 1 ? 'warten' : 'wartet'} darauf`);
    }
    if (x.it.haengt) mt.appendChild(fueWartet());
    return mt;
  },
  _zeile(x, mitListe, sortierbar) {
    const ziehbar = (sortierbar || !mitListe) && !this._ord() && x.it.status === 'needs_action';
    const e = document.createElement('div'); e.className = 't' + (x.it.uid === this._sel ? ' sel' : '') + (x.it.status === 'completed' ? ' ok' : '') + (x.m.pr ? ' pr' + x.m.pr : '');
    const cb = document.createElement('div'); cb.className = 'cb';
    const haken = '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (!this._abhaken) this._abhaken = new Set();
    const laeuft = this._abhaken.has(x.it.uid);
    if (x.it.status === 'completed' || laeuft) { e.classList.add('ok'); cb.innerHTML = haken; }
    if (laeuft) e.classList.add('tick');
    const gesp = this._gesperrt(x);
    this._warGesp = this._warGesp || new Set(); this._bereit = this._bereit || {};
    if (gesp) { e.classList.add('gesperrt'); this._warGesp.add(x.it.uid); }
    else if (this._warGesp.has(x.it.uid)) { this._warGesp.delete(x.it.uid); if (x.it.status === 'needs_action') { this._bereit[x.it.uid] = Date.now() + 5000; setTimeout(() => this._bald(), 5100); } }
    let hinEl = null;
    cb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (this._abhaken.has(x.it.uid)) return;
      if (x.it.status !== 'completed' && this._gesperrt(x) && this._trotz !== x.it.uid) {
        fueHaptik('warning'); e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 250 });
        if (hinEl) { hinEl.parentNode.classList.add('hinw'); clearTimeout(hinEl._t); hinEl._t = setTimeout(() => hinEl.parentNode && hinEl.parentNode.classList.remove('hinw'), 6000); }
        return;
      }
      this._trotz = null;
      const fertig = x.it.status !== 'completed';
      const daten = () => this._speichern(x.it, { ...x.m, s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' }, { status: fertig ? 'completed' : 'needs_action' });
      if (!fertig) { fueHaptik('light'); daten(); return; }
      fueHaptik('success');
      this._abhaken.add(x.it.uid);
      const uid = x.it.uid; const zst = (z) => { (this._abZ = this._abZ || new Map()).set(uid, z); };
      const akt = () => { const w = this._abW && this._abW.get(uid); return w && w.isConnected ? w : (e.parentNode || e); };
      // „Rückgängig“, solange noch nichts gespeichert ist: gar nicht erst speichern
      let stand = ''; const ab = () => stand === 'ab';
      this._rueckFertig([x], () => {
        if (stand) return false; stand = 'ab';
        this._abhaken.delete(uid); if (this._abZ) this._abZ.delete(uid); if (this._abW) this._abW.delete(uid); this._zeichnen(); return true;
      });
      const fertigMachen = () => { if (ab()) return; zst('zu'); fueZuklappen(akt()).then(() => { if (ab()) return; stand = 'gespeichert'; daten().finally(() => { this._abhaken.delete(uid); this._abZ.delete(uid); if (this._abW) this._abW.delete(uid); this._bald(); }); }); };
      if (!fueRuhig() && fueZaehl('fue-baer-ab')) {
        // In „Mein Tag“ mit sichtbarem Balken wird etwa jede zweite Abhak-Szene zum Balken-Bären; die Zeile hakt dann
        // wie ohne Bär ab und der Bär kümmert sich um den Balken.
        const fo = this._fo; const fr = this._sicht === 'Mein Tag' && fo && fo.el.isConnected ? fo.el.getBoundingClientRect() : null;
        if (fr && fr.width && fr.top >= 0 && fr.bottom <= window.innerHeight && Math.random() < 0.5) {
          fueBaerBalken(this.shadowRoot, fo, FUE_BALKEN_ARTEN[Math.floor(Math.random() * FUE_BALKEN_ARTEN.length)], fo.gesamt ? Math.min(1, (fo.fertig + 1) / fo.gesamt) : 1);
        } else {
          let getickt = false; const tick = () => { if (getickt || ab()) return; getickt = true; e.classList.add('ok', 'tick'); cb.innerHTML = haken; };
          fueBaerAbhaken(this.shadowRoot, e.parentNode || e, e, tick).then(fertigMachen, fertigMachen);
          return;
        }
      }
      e.classList.add('ok', 'tick'); cb.innerHTML = haken; fueStill(280);
      setTimeout(() => { if (ab()) return; zst('raus'); (akt().querySelector(':scope > .t') || e).classList.add('raus'); }, 200);
      setTimeout(fertigMachen, 260);
    });
    const tt = document.createElement('div'); tt.className = 'tt'; tt.append(fueText('div', 'tz', x.it.summary), this._metaZeile(x, mitListe, !mitListe && x.it.status === 'needs_action'));
    if (this._aw && !laeuft) return [this._awReihe(x.it.uid, e.className, x.it.summary, tt)];
    fueTaste(tt);
    fueTaste(cb, 'checkbox', x.it.status === 'completed'); cb.setAttribute('aria-label', x.it.summary);
    const heuteAn = x.m.day === this._heute();
    const so = document.createElement('span'); so.className = 'sonne' + (heuteAn ? ' an' : '');
    so.appendChild(fueSym('mdi:white-balance-sunny')); so.title = heuteAn ? 'Aus „Mein Tag“ entfernen' : 'Zu „Mein Tag“ hinzufügen'; so.setAttribute('aria-label', so.title); so.setAttribute('role', 'button');
    so.addEventListener('click', (ev) => { ev.stopPropagation(); fueHaptik('light'); this._speichern(x.it, { ...x.m, day: heuteAn ? '' : this._heute() }); });
    if (!mitListe && x.it.status === 'needs_action') e.append(cb, tt, so); else e.append(cb, tt);
    if (x.m.p && x.k.startsWith('g:')) tt.after(this._werAvatar(x.m.p));
    if (ziehbar) {
      const g = document.createElement('span'); g.className = 'griff'; g.innerHTML = '<ha-icon icon="mdi:drag"></ha-icon>'; g.setAttribute('aria-hidden', 'true');
      g.addEventListener('click', (ev) => ev.stopPropagation());
      e.appendChild(g);
    }
    const wr = document.createElement('div'); wr.className = 'wr'; wr.dataset.uid = x.it.uid;
    if (laeuft) { (this._abW = this._abW || new Map()).set(x.it.uid, wr); const z = this._abZ && this._abZ.get(x.it.uid); if (z) e.classList.add('raus'); if (z === 'zu') wr.style.display = 'none'; }
    this._heimMarke(x, wr);
    if (ziehbar) { wr.classList.add('sort'); wr.dataset.key = x.it.uid; }
    if (gesp) {
      const sp2 = this._sperre(x); hinEl = document.createElement('div'); hinEl.className = 'hin';
      const hi = document.createElement('ha-icon'); hi.setAttribute('icon', 'mdi:lock-outline');
      const ht = document.createElement('span'); ht.textContent = sp2.offen.length ? `Erst „${sp2.offen.map((f) => f.name).join('“, „')}“ erledigen` : 'Erst die anderen Aufgaben erledigen';
      const hb = document.createElement('button'); hb.textContent = 'Trotzdem erledigen';
      hb.addEventListener('click', (ev) => { ev.stopPropagation(); this._trotz = x.it.uid; wr.classList.remove('hinw'); cb.click(); });
      hinEl.append(hi, ht, hb);
    }
    const fl = this._flug;
    if (fl && fl.phase !== 'fertig' && x.it.status === 'needs_action' && x.it.summary === fl.n && x.m.c === fl.c) { wr.classList.add('wartet'); wr.dataset.flug = '1'; }
    const bg = document.createElement('div'); bg.className = 'wbg';
    const links = document.createElement('span'); links.className = 'wl'; links.append(fueSym('mdi:white-balance-sunny'), document.createTextNode(x.m.day === this._heute() ? 'aus Mein Tag' : 'Mein Tag'));
    const rechts = document.createElement('button'); rechts.className = 'wd'; rechts.textContent = 'Löschen';
    rechts.addEventListener('click', (ev) => { ev.stopPropagation(); this._offenWisch = null; this._sel = null; fueZuklappen(this._wrVon(x.it.uid) || wr).then(() => this._loeschen([x])); });
    bg.append(links, rechts); wr.append(bg, e);
    if (hinEl) wr.appendChild(hinEl);
    if (this._offenWisch === x.it.uid) { e.style.transform = 'translateX(-96px)'; bg.classList.add('rot'); }
    let x0 = null, y0 = 0, dx = 0, wisch = false;
    e.addEventListener('touchstart', (ev) => { if (ev.target.closest && ev.target.closest('.griff')) { x0 = null; return; } const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; wisch = false; e.style.transition = 'none'; }, { passive: true });
    e.addEventListener('touchmove', (ev) => {
      if (x0 === null) return;
      const t = ev.touches[0]; const ddx = t.clientX - x0; const ddy = t.clientY - y0;
      if (!wisch && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy) * 1.5) wisch = true;
      if (!wisch) return;
      if (this._offenWisch && this._offenWisch !== x.it.uid) { fueWischZu(this._wrVon(this._offenWisch)); this._offenWisch = null; }
      dx = ddx + (this._offenWisch === x.it.uid ? -96 : 0);
      bg.classList.toggle('rot', dx < 0); bg.classList.toggle('gruen', dx > 0);
      e.style.transform = `translateX(${Math.max(-140, Math.min(140, dx))}px)`;
    }, { passive: true });
    e.addEventListener('touchend', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = 'transform .18s, opacity .2s ease, background-color .2s';
      if (!wisch) return;
      e._wischte = true; setTimeout(() => { e._wischte = false; }, 350);
      if (dx > 80) {
        e.style.transform = '';
        this._offenWisch = null;
        const nm = { ...x.m, day: x.m.day === this._heute() ? '' : this._heute() };
        this._rausKlappen(x, nm); this._speichern(x.it, nm);
      } else if (dx < -60) {
        e.style.transform = 'translateX(-96px)'; this._offenWisch = x.it.uid;
      } else { e.style.transform = ''; if (this._offenWisch === x.it.uid) this._offenWisch = null; }
      if (!e.style.transform) setTimeout(() => { if (!e.style.transform) bg.classList.remove('rot', 'gruen'); }, 200);
    });
    e.addEventListener('touchcancel', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = 'transform .18s, opacity .2s ease, background-color .2s';
      e.style.transform = this._offenWisch === x.it.uid ? 'translateX(-96px)' : '';
      if (!e.style.transform) setTimeout(() => { if (!e.style.transform) bg.classList.remove('rot', 'gruen'); }, 200);
    });
    // langer Druck (Handy) bzw. Rechtsklick: Kontextmenü (_kontext). Bewegung > 8 px bricht ab (Wischen, Scrollen);
    // Griff und Haken behalten ihre eigene Bedienung. Android schickt nach dem langen Druck selbst ein contextmenu und
    // beim Loslassen einen Klick an das, was dann unter dem Finger liegt – deshalb bleibt das Menü gesperrt, bis der
    // Finger weg ist, und das touchend unterdrückt den Klick.
    let lp = null, lx = 0, ly = 0;
    const lpStop = () => { if (lp) { clearTimeout(lp); lp = null; } };
    const lang = () => { lpStop(); if (e._lang) return; e._lang = true; this._kontext(x, e, true); };
    const los = (ev) => {
      lpStop(); e._finger = false;
      if (!e._lang) return;
      if (ev.cancelable) ev.preventDefault();
      setTimeout(() => { e._lang = false; this._kmSperre = false; }, 80);
    };
    e.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1 || (ev.target.closest && ev.target.closest('.griff, .cb'))) return;
      lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; lpStop(); e._finger = true; e._lang = false;
      lp = setTimeout(lang, 480);
    }, { passive: true });
    e.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
    e.addEventListener('touchend', los); e.addEventListener('touchcancel', los);
    e.addEventListener('contextmenu', (ev) => {
      ev.preventDefault(); if (this._zieht) return;
      if (e._finger) { if (!(ev.target.closest && ev.target.closest('.griff, .cb'))) lang(); return; }
      this._kontext(x, e, false);
    });
    e.addEventListener('click', (ev) => {
      if (e._wischte || e._lang || this._gezogenBis > Date.now()) return;
      if (this._offenWisch) { fueWischZu(this._wrVon(this._offenWisch)); this._offenWisch = null; return; }
      if ((ev.ctrlKey || ev.metaKey || ev.shiftKey) && this._awGeht()) { this._awStart([x.it.uid]); return; }
      this._sel = this._sel === x.it.uid ? null : x.it.uid; this._zeichnen();
    });
    if (this._sel === x.it.uid && this.clientWidth <= 720) { this._detDa = true; return [wr, this._detail(x, this._listen())]; }
    return [wr];
  },
  // Kontextmenü einer Aufgabe: die Zeile hebt sich ab, der Rest wird abgedunkelt, darunter (oder darüber, wenn unten kein
  // Platz ist) ein Menü – zuerst immer Mein Tag, dann Fälligkeit als Chips, Erledigt, Verschieben (aufklappbar), Bearbeiten, Text kopieren,
  // Löschen (zweiter Tipp bestätigt). Schließen: daneben tippen oder Escape.
  // Rahmen der Kontextmenüs (Aufgabe, Schritt): die Zeile hebt sich als Kopie ab, der Rest wird abgedunkelt.
  // rand: Kopie seitlich breiter mit Innenabstand, für Zeilen ohne eigenen (Schritte im Detail).
  _kmRahmen(zeile, gesperrt, rand = 0) {
    this._kontextZu();
    this._kmSperre = !!gesperrt;
    clearTimeout(this._kmSperreT); if (gesperrt) this._kmSperreT = setTimeout(() => { this._kmSperre = false; }, 8000);
    fueHaptik('medium');
    const b0 = zeile.getBoundingClientRect();
    const rect = rand ? { left: b0.left - rand, right: b0.right + rand, top: b0.top, bottom: b0.bottom, width: b0.width + 2 * rand, height: b0.height } : b0;
    const sc = document.createElement('div'); sc.className = 'km-s';
    const kl = zeile.cloneNode(true); kl.classList.add('km-z'); kl.classList.remove('sel', 'sort');
    Object.assign(kl.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px', transform: '' });
    if (rand) Object.assign(kl.style, { paddingLeft: rand + 'px', paddingRight: rand + 'px', boxSizing: 'border-box' });
    const mn = document.createElement('div'); mn.className = 'km'; mn.setAttribute('role', 'menu');
    const zu = () => this._kontextZu();
    const frei = (ev) => { ev.stopPropagation(); if (this._kmSperre) { ev.preventDefault(); return false; } return true; };
    const knopf = (icon, text, f, cls = '') => {
      const b = document.createElement('button'); b.className = 'kmb ' + cls; b.setAttribute('role', 'menuitem');
      const s = document.createElement('span'); s.textContent = text; b.append(typeof icon === 'string' ? fueSym(icon) : icon, s);
      b.addEventListener('click', (ev) => { if (frei(ev)) f(b); }); return b;
    };
    const zeigen = () => {
      sc.addEventListener('click', (ev) => { if (frei(ev)) zu(); });
      sc.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!this._kmSperre) zu(); });
      mn.addEventListener('contextmenu', (ev) => ev.preventDefault());
      (this._el.card || this.shadowRoot).append(sc, kl, mn);
      this._km = { sc, kl, mn, esc: (ev) => { if (ev.key === 'Escape') zu(); } };
      document.addEventListener('keydown', this._km.esc); this._wache();
      const zt = this._kontextLage(rect, mn);
      requestAnimationFrame(() => { kl.style.top = zt + 'px'; sc.classList.add('auf'); kl.classList.add('auf'); mn.classList.add('auf'); });
    };
    return { rect, kl, mn, zu, frei, knopf, zeigen };
  },
  _kontext(x, zeile, gesperrt) {
    const { rect, kl, mn, zu, frei, knopf, zeigen } = this._kmRahmen(zeile, gesperrt);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = new Date(); const mo = new Date(h); mo.setDate(h.getDate() + 1);
    const nw = new Date(h); nw.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
    const m = this._kopie(x.m); const offen = x.it.status === 'needs_action';
    const tag = m.day === this._heute();
    mn.appendChild(knopf('mdi:white-balance-sunny', tag ? 'Aus „Mein Tag“ entfernen' : 'Zu „Mein Tag“ hinzufügen', () => { zu(); fueHaptik('light'); const nm = { ...m, day: tag ? '' : this._heute() }; this._rausKlappen(x, nm); this._speichern(x.it, nm); }));
    if (offen) {
      const tr0 = document.createElement('div'); tr0.className = 'kmt'; mn.appendChild(tr0);
      const lb = document.createElement('div'); lb.className = 'kml'; lb.textContent = 'Fällig';
      const ch = document.createElement('div'); ch.className = 'kmc';
      [['mdi:calendar-today', 'Heute', iso(h)], ['mdi:calendar-arrow-right', 'Morgen', iso(mo)], ['mdi:calendar-week', 'Nächste Woche', iso(nw)], ...(m.d && ![iso(h), iso(mo), iso(nw)].includes(m.d) ? [['mdi:calendar-blank-outline', this._datum(m.d), m.d]] : [])] // ein zweiter Tipp nimmt das Datum weg
        .forEach(([ic, t, v]) => {
          const b = document.createElement('button'); b.setAttribute('aria-pressed', String(m.d === v)); if (m.d === v) b.className = 'an';
          b.innerHTML = `<ha-icon icon="${ic}"></ha-icon><span></span>`; b.querySelector('span').textContent = t;
          b.addEventListener('click', (ev) => { if (!frei(ev)) return; fueHaptik('light'); zu(); const nm = { ...m }; fueWannAendern(this.shadowRoot, zeile, nm, m.d === v ? '' : v, (s) => this._datum(s), () => { this._rausKlappen(x, nm); this._speichern(x.it, nm); }); });
          ch.appendChild(b);
        });
      const tr = document.createElement('div'); tr.className = 'kmt';
      mn.append(lb, ch, tr);
    }
    mn.appendChild(knopf(offen ? 'mdi:check-circle-outline' : 'mdi:restore', offen ? 'Erledigt' : 'Wieder öffnen', () => { zu(); const cb = zeile.querySelector('.cb'); if (cb) cb.click(); }));
    const ll = [...this._listen().map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf && offen ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
    const uw = document.createElement('div'); uw.className = 'kmu'; uw.hidden = true;
    ll.forEach(([v, t]) => {
      const b = knopf(v === x.k ? 'mdi:check' : fueListenSym(t, 'mdi:format-list-bulleted'), fueOhneEmoji(t), () => { zu(); if (v !== x.k) { this._rausKlappen(x, x.m, v); this._verschieben([x], v); } }, v === x.k ? 'akt' : '');
      uw.appendChild(b);
    });
    const vb = knopf('mdi:folder-move-outline', 'Verschieben nach …', (b) => { uw.hidden = !uw.hidden; b.classList.toggle('offen', !uw.hidden); this._kontextLage(rect, mn, kl); });
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-right'); vb.appendChild(pf);
    mn.append(vb, uw);
    if (this._awGeht()) mn.appendChild(knopf('mdi:checkbox-multiple-marked-outline', 'Auswählen', () => { zu(); this._awStart([x.it.uid]); }));
    mn.appendChild(knopf('mdi:pencil-outline', 'Bearbeiten', () => { zu(); this._sel = x.it.uid; this._zeichnen(); }));
    mn.appendChild(knopf('mdi:content-copy', 'Text kopieren', () => { zu(); try { navigator.clipboard.writeText(x.it.summary); fueHaptik('light'); } catch (e2) { /* egal */ } }));
    const tr2 = document.createElement('div'); tr2.className = 'kmt'; mn.appendChild(tr2);
    mn.appendChild(knopf('mdi:trash-can-outline', 'Löschen', (b) => {
      if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.querySelector('span').textContent = 'Sicher?'; fueHaptik('warning'); return; }
      zu(); fueZuklappen(this._wrVon(x.it.uid)).then(() => this._loeschen([x]));
    }, 'rot'));
    zeigen();
  },
  _kontextLage(rect, mn, kl) {
    // unter der Zeile, sonst darüber; passt beides nicht, rückt die Zeile so weit nach oben, dass Zeile + Menü passen
    // (wie bei iOS); erst wenn auch das nicht reicht, scrollt das Menü
    const vh = window.innerHeight, vw = window.innerWidth;
    mn.style.maxHeight = '';
    const hoch = mn.offsetHeight, br = mn.offsetWidth;
    const unten = vh - rect.bottom - 12, oben = rect.top - 12;
    let zt = rect.top, top;
    if (unten >= hoch + 8) top = rect.bottom + 8;
    else if (oben >= hoch + 8) top = rect.top - 8 - hoch;
    else {
      zt = Math.max(12, vh - 12 - hoch - 8 - rect.height);
      top = zt + rect.height + 8;
      if (top + hoch > vh - 12) mn.style.maxHeight = (vh - 12 - top) + 'px';
    }
    if (kl) kl.style.top = zt + 'px';
    const left = Math.min(Math.max(12, rect.left + 8), vw - 12 - br);
    mn.style.left = left + 'px'; mn.style.top = top + 'px';
    mn.style.transformOrigin = `${Math.min(br - 20, Math.max(20, rect.left + rect.width / 2 - left))}px ${top > zt ? 0 : mn.offsetHeight}px`;
    return zt;
  },
  _kontextZu() {
    const k = this._km; if (!k) return; this._km = null;
    document.removeEventListener('keydown', k.esc);
    k.sc.classList.remove('auf'); k.kl.classList.remove('auf'); k.mn.classList.remove('auf');
    setTimeout(() => { k.sc.remove(); k.kl.remove(); k.mn.remove(); }, 200);
  },
};
