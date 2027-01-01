// Detailblatt einer Aufgabe
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_DETAIL = {
  _detail(x, listen) {
    if (this._keepDet && this._keepDet._uid === x.it.uid) { if (!this._laeuft) this._keepDet._update(x); return this._keepDet; }
    const d = this._blatt.neu((feld) => feld === such, (feld) => (feld.classList.contains('nvor') ? fueNotizMarke(feld) : null)); d._uid = x.it.uid; this._ablMerken(x);
    const m = this._kopie(x.m);
    const sp = (extra) => this._speichern(x.it, m, extra);
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const lbl = (t) => { const l = document.createElement('div'); l.className = 'dl'; l.textContent = t; return l; };
    const kopf = document.createElement('div'); kopf.className = 'dkopf';
    const dcb = document.createElement('div'); dcb.className = 'cb dcb';
    const dhin = document.createElement('div'); dhin.className = 'dhin';
    dcb.addEventListener('click', () => {
      const fertig = x.it.status !== 'completed';
      if (fertig && this._gesperrt(x) && !dhin.classList.contains('an')) {
        fueHaptik('warning'); dhin.textContent = 'Wartet noch auf andere Aufgaben. Nochmal tippen zum Erledigen'; dhin.classList.add('an');
        clearTimeout(dhin._t); dhin._t = setTimeout(() => dhin.classList.remove('an'), 4000); return;
      }
      dhin.classList.remove('an');
      fueHaptik(fertig ? 'success' : 'light'); if (fertig) this._rueckFertig([x]);
      Object.assign(m, { s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' });
      // Verlässt die Zeile die Liste, geht das Blatt nicht einfach aus: am Handy fährt es herunter, die Zeile klappt zu
      if (fertig && !this._fertigAuf) { fueStill(200); setTimeout(() => { fueZuklappen(this._wrVon(x.it.uid)); if (this.clientWidth <= 720 && this._sel === x.it.uid) this._blatt.schliessen(d); }, 180); }
      sp({ status: fertig ? 'completed' : 'needs_action' });
    });
    // Titel als mitwachsendes Feld (bis 3 Zeilen), damit lange Titel nicht abgeschnitten werden; Enter speichert, keine Zeilenumbrüche
    const titel = fueGross(document.createElement('textarea')); titel.className = 'titel'; titel.rows = 1; titel.value = x.it.summary;
    titel.setAttribute('enterkeyhint', 'done'); titel.setAttribute('aria-label', 'Titel');
    const tHoehe = () => { if (window.CSS && CSS.supports('field-sizing', 'content')) return; titel.style.height = 'auto'; if (titel.scrollHeight) titel.style.height = titel.scrollHeight + 'px'; };
    titel._hoehe = tHoehe; requestAnimationFrame(tHoehe);
    titel.addEventListener('input', () => { if (/[\r\n]/.test(titel.value)) titel.value = titel.value.replace(/\s*[\r\n]+\s*/g, ' '); tHoehe(); });
    titel.addEventListener('change', () => { if (titel.value.trim()) sp({ rename: titel.value.trim() }); });
    titel.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titel.blur(); } });
    kopf.append(dcb, titel); d.append(kopf, dhin); this._blatt.greifbarBis(d, kopf);
    const schritte = this._schritte(d, () => x, m, sp); d.appendChild(schritte);
    const tgl = document.createElement('div'); tgl.className = 'tgl';
    const tag = document.createElement('button'); tag.className = 'tk sonnig';
    tag.append(icon('mdi:white-balance-sunny'), document.createTextNode('Mein Tag'));
    tag.addEventListener('click', () => { fueHaptik('light'); m.day = m.day === this._heute() ? '' : this._heute(); ui(); sp(); });
    const prio = document.createElement('button');
    prio.addEventListener('click', () => fuePrioWahl(this.shadowRoot, prio, m.pr || 0, (n) => { fueHaptik('light'); if (n) m.pr = n; else delete m.pr; ui(); sp(); }));
    tgl.append(tag, prio); d.appendChild(tgl);
    const g2 = document.createElement('div'); g2.className = 'dg2';
    const sel = document.createElement('select');
    const lw = document.createElement('div'); lw.append(lbl('Liste'), sel);
    sel.addEventListener('change', () => { if (sel.value !== x.k) this._verschieben([x], sel.value); });
    const wann = document.createElement('button'); wann.type = 'button'; wann.className = 'wahlk';
    const fw = document.createElement('div'); fw.append(lbl('Wann'), wann);
    wann.addEventListener('click', () => fueWannWahl(this.shadowRoot, wann, m, {
      wdh: !!(fueApp(this._hass) || { a: {} }).a.repeat && x.it.status !== 'completed', // ab 0.28.0, sonst legt niemand die nächste an; erledigt: der Rhythmus gehört der nächsten
      ohnePush: fueOhnePush(this._hass, this._person()), person: this._person(), datum: (s) => this._datum(s) }, () => { ui(); sp(); }));
    g2.append(lw, fw); d.appendChild(g2);
    const leute = this._werKann(x.k); let wer = null;
    if (leute.length) { wer = this._werFeld(leute, () => m.p || '', (p) => { m.p = p; m.pv = fueIch(this._hass); sp(); }); d.append(lbl('Für'), wer); }
    const optionen = (s, liste, akt) => {
      s.replaceChildren(...liste.map(([v, t]) => new Option(t, v, v === akt, v === akt)));
    };
    const meinRef = this._ref(x);
    const abW = document.createElement('div'); abW.className = 'abh';
    const such = document.createElement('input'); such.className = 'abs'; such.placeholder = '+ Aufgabe suchen …';
    const tref = document.createElement('div');
    const lblW = lbl('Darauf warten'); const wW = document.createElement('div'); wW.className = 'abh';
    d.append(lbl('Wartet auf'), abW, such, tref, lblW, wW);
    const haengtAb = (r, ziel, t = 0) => { if (t > 25) return false; const y = this._aufgaben().find((z) => this._ref(z) === r); return !!y && (y.m.nach || []).some((n) => n === ziel || haengtAb(n, ziel, t + 1)); };
    // Vorschläge, sobald das Feld den Fokus hat: leer zuerst offene Aufgaben aus derselben Liste, beim Tippen gefiltert
    // über alle Listen. Ein Tipp auf einen Vorschlag hält den Fokus im Feld (pointerdown), danach schließt die Liste.
    const treffer = () => {
      const q = such.value.trim().toLowerCase(); tref.replaceChildren();
      if (d.getRootNode().activeElement !== such) return;
      const kand = this._aufgaben().filter((y) => y.it.status === 'needs_action' && this._ref(y) !== meinRef && !(m.nach || []).includes(this._ref(y)) && !haengtAb(this._ref(y), meinRef) && (!q || y.it.summary.toLowerCase().includes(q)));
      if (!q) kand.sort((a, b2) => (b2.k === x.k) - (a.k === x.k));
      kand.slice(0, 6).forEach((y) => {
        const b = document.createElement('button'); b.className = 'abv'; b.append(icon('mdi:format-list-bulleted'), document.createTextNode(y.it.summary));
        const sm = document.createElement('small'); sm.appendChild(fuePfadEl(this._titel(y.k))); b.appendChild(sm);
        b.addEventListener('pointerdown', (ev) => ev.preventDefault()); b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.addEventListener('click', () => { fueHaptik('light'); m.nach = [...(m.nach || []), this._ref(y)]; such.value = ''; tref.replaceChildren(); ui(); sp(); such.blur(); });
        tref.appendChild(b);
      });
    };
    such.addEventListener('input', treffer);
    such.addEventListener('focus', treffer);
    such.addEventListener('blur', () => tref.replaceChildren());
    such.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); such.value = ''; such.blur(); } });
    const chip = (txt, ok, weg) => { const c = document.createElement('span'); c.className = 'abc' + (ok ? ' ok' : ''); c.appendChild(document.createTextNode(txt)); const xx = document.createElement('button'); xx.setAttribute('aria-label', 'Entfernen'); xx.appendChild(icon('mdi:close')); xx.addEventListener('click', weg); c.appendChild(xx); return c; };
    d._abh = () => {
      abW.replaceChildren(...(m.nach || []).map((r) => { const f = this._findRef(r); const txt = !f ? 'gelöscht' : f.unbekannt || f.fremd ? 'Aufgabe einer anderen Person' : f.name; return chip(txt, !!f && !f.unbekannt && !f.offen, () => { m.nach = m.nach.filter((z) => z !== r); ui(); sp(); }); }));
      const wl = this._warten(x); lblW.style.display = wl.length ? '' : 'none'; wW.style.display = wl.length ? '' : 'none';
      wW.replaceChildren(...wl.map((y) => chip(y.it.summary, false, () => this._speichern(y.it, { ...y.m, nach: (y.m.nach || []).filter((z) => z !== meinRef) }))));
    };
    d.appendChild(lbl('Notiz'));
    const notiz = this._notiz(m, sp, () => x.it.summary); d.appendChild(notiz);
    const dateien = this._dateien(d, () => x, m); d.appendChild(dateien);
    const fuss = document.createElement('div'); fuss.className = 'dfuss';
    const info = this._protokollFuss(() => x, (el) => fuss.after(el));
    const del = document.createElement('button'); del.className = 'eweg'; del.setAttribute('aria-label', 'Aufgabe löschen'); del.title = 'Aufgabe löschen';
    del.appendChild(icon('mdi:trash-can-outline'));
    fueSicherKnopf(del, () => {
      // Handy: Blatt fährt herunter, die Zeile klappt dabei zu; am PC verschwindet das Detail wie bisher
      fueZuklappen(this._wrVon(x.it.uid));
      if (d.isConnected && getComputedStyle(d).position === 'fixed') this._blatt.schliessen(d); else this._sel = null;
      this._loeschen([x]);
    });
    fuss.append(info.knopf, del); d.appendChild(fuss);
    const ui = () => {
      const ok = x.it.status === 'completed';
      kopf.classList.toggle('ok', ok);
      dcb.innerHTML = ok ? '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '';
      tag.classList.toggle('an', m.day === this._heute());
      const pr = FUE_PRIO[m.pr]; kopf.classList.remove('pr1', 'pr2', 'pr3'); if (pr) kopf.classList.add('pr' + m.pr);
      prio.className = 'tk prio' + (pr ? ` an pr${m.pr}` : ''); prio.replaceChildren(icon(pr ? pr[1] : 'mdi:flag-outline'), fueText('span', '', pr ? pr[0] : 'Priorität'));
      if (pr) prio.setAttribute('aria-label', 'Priorität: ' + pr[0]); else prio.removeAttribute('aria-label');
      const ll = [...listen.map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
      optionen(sel, ll, x.k);
      // Erinnerung am Tag der Fälligkeit: nur die Uhrzeit dahinter, sonst die Glocke
      const amTag = !!m.r && (!m.d || m.r.startsWith(m.d + 'T')); const wj = fueText('span', 'wt wj', ''); const pf = icon('mdi:menu-down'); pf.className = 'wp';
      wj.appendChild(fueText('span', '', amTag ? this._datum(m.r) : m.d ? this._datum(m.d) : 'Ohne Datum'));
      const zeichen = (i, t) => { const s = icon(i); s.title = t; s.setAttribute('role', 'img'); s.setAttribute('aria-label', t); wj.appendChild(s); };
      if (m.r && !amTag) zeichen('mdi:bell-outline', this._datum(m.r)); if (m.rr && !ok) zeichen('mdi:repeat', fueWdhText(m.rr, m.d));
      wann.classList.toggle('leer', !m.d && !m.r); wann.replaceChildren(wj, pf);
      const wer = m.cp && this._hass.states[m.cp] ? this._hass.states[m.cp].attributes.friendly_name : '';
      const c = m.c ? new Date(m.c) : null;
      info.neu(c && !isNaN(c) ? `Erstellt ${c.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'short' })}${wer ? ' · ' + wer : ''}` : '');
      if (d._abh) d._abh();
    };
    ui();
    fueWahl(sel, this.shadowRoot);
    d._update = (nx) => {
      x = nx; const f = this._kopie(nx.m); const altSub = m.sub;
      Object.keys(m).forEach((k) => delete m[k]); Object.assign(m, f);
      // Schritte unverändert (meist das Echo der eigenen Änderung): Zeilen stehen lassen, sonst bricht ihre Animation ab
      if (altSub && JSON.stringify(altSub) === JSON.stringify(m.sub || [])) m.sub = altSub;
      else schritte._malen();
      if (d.getRootNode().activeElement !== titel && titel.value !== nx.it.summary) { titel.value = nx.it.summary; titel._hoehe(); }
      if (notiz._sync) notiz._sync();
      if (wer) wer._malen();
      dateien._malen();
      ui();
      d.querySelectorAll('.wahlk').forEach((b) => b._sync && b._sync());
    };
    return d;
  },
};
