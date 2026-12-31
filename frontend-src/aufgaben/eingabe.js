// Neue Aufgabe: Feld mit Liste und Fälligkeit darunter. Feld, Auf und Zu, Tastatur: bausteine/eingabefeld.js
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_EINGABE_CSS = `
  .add{margin-bottom:18px}
  @media (max-width:720px){
    .add .opt{flex-wrap:wrap;gap:6px 4px}
  }
  @media (min-width:721px){
    .add{margin-bottom:12px}
    .add > button{--mdc-icon-size:26px}
  }
  .add .omen{margin:0;box-sizing:border-box;overscroll-behavior:contain}
  .add .omen::-webkit-scrollbar{display:none}
  .add .oit{display:flex;align-items:center;gap:10px;padding:8px 14px;font-size:14px;cursor:pointer;white-space:nowrap;user-select:none;-webkit-tap-highlight-color:transparent}
  .add .oit > span{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .add .oit ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
  .add .oit.an{color:var(--primary-color)}
  .add .oit.an ha-icon{color:var(--primary-color)}
  .add .oit:active{background:rgba(var(--rgb-primary-color),.12)}
  .add .och.offen{border-color:var(--m-p);color:var(--m-on)}
  .add .otr{height:1px;background:var(--divider-color);margin:4px 0}
`;
const FUE_AG_EINGABE = {
  _addBauen() {
    const add = document.createElement('div'); add.className = 'add';
    const inp = fueGross(document.createElement('input')); inp.enterKeyHint = 'send';
    const ab = document.createElement('button'); ab.appendChild(fueSym('mdi:plus')); ab.setAttribute('aria-label', 'Hinzufügen');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this._hinzu(inp); } });
    ab.addEventListener('mousedown', (e) => e.preventDefault());
    ab.addEventListener('click', () => { this._hinzu(inp); inp.focus(); });
    const opt = document.createElement('div'); opt.className = 'opt';
    const menue = document.createElement('div'); menue.className = 'omen'; let gerollt = 0;
    menue.addEventListener('scroll', () => { gerollt = performance.now(); }, { passive: true });
    // Tippen, ohne dass das Feld den Fokus verliert (sonst ginge die Tastatur zu). Den Anfang der Berührung nicht aufhalten,
    // sonst lässt sich die Auswahl nicht rollen; wer wischt oder das Rollen anhält, wählt nichts
    const tippen = (el, fn) => {
      let ab = null;
      el.addEventListener('mousedown', (e) => e.preventDefault());
      el.addEventListener('touchstart', (e) => { const t = e.touches[0]; ab = e.touches.length === 1 && performance.now() - gerollt > 100 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
      el.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (ab && Math.hypot(t.clientX - ab.x, t.clientY - ab.y) > 10) ab = null; }, { passive: true });
      el.addEventListener('touchcancel', () => { ab = null; });
      el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); if (ab) { ab = null; fn(e); } }, { passive: false });
      el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
    };
    const chip = (icon) => {
      const c = document.createElement('span'); c.className = 'och';
      const i = document.createElement('ha-icon'); i.setAttribute('icon', icon);
      const t = document.createElement('span');
      c.append(i, t); return { c, t };
    };
    const zu = () => { menue.replaceChildren(); menue.style.display = 'none'; add.querySelectorAll('.och.offen').forEach((c) => c.classList.remove('offen')); };
    zu();
    const zeigen = (unter, eintraege) => {
      zu(); unter.classList.add('offen');
      menue.replaceChildren(...eintraege.map((e) => {
        if (e === '-') { const h = document.createElement('div'); h.className = 'otr'; return h; }
        const z = document.createElement('div'); z.className = 'oit' + (e.an ? ' an' : '');
        const i = e.liste ? fueListenSym(e.liste, e.icon) : fueSym(e.icon);
        const t = document.createElement('span'); t.textContent = e.liste ? fueOhneEmoji(e.liste) : e.text;
        z.append(i, t);
        tippen(z, () => { zu(); e.fn(); });
        return z;
      }));
      // Direkt am Knopf: am unteren Rand darüber, sonst darunter. Nie höher als der Platz, den die Tastatur lässt
      const unten = add.classList.contains('fe-unten'); const k = unter.getBoundingClientRect(); const a = add.getBoundingClientRect(); const st = menue.style;
      const luecke = a.bottom - k.top + 4;
      st.bottom = unten ? `${Math.round(luecke)}px` : 'auto'; st.top = unten ? 'auto' : `${Math.round(k.bottom - a.top + 4)}px`;
      st.maxHeight = unten ? `min(50vh, calc(${Math.round(a.bottom - luecke)}px - 12px - env(safe-area-inset-top, 0px)))` : '';
      menue.scrollTop = 0; menue.style.display = 'block'; menue.style.left = '0'; // links messen, sonst ist es am Rand schmaler
      menue.style.left = `${Math.max(0, Math.min(unter.offsetLeft, add.clientWidth - menue.offsetWidth - 4))}px`;
    };
    document.addEventListener('click', (e) => { if (!e.composedPath().includes(add)) zu(); });
    document.addEventListener('touchstart', (e) => { if (!e.composedPath().includes(add)) zu(); }, { passive: true });
    const cl = chip('mdi:format-list-bulleted');
    const cd = chip('mdi:calendar-blank-outline');
    const weg = document.createElement('span'); weg.className = 'ox'; weg.appendChild(fueSym('mdi:close')); weg.setAttribute('aria-label', 'Entfernen');
    // Erkanntes (Fälligkeit, Uhrzeit, Wiederholung) geht mit einem Tipp zurück in den Titel
    const zurueck = (art) => { this._addOhne = [...(this._addOhne || []), ...fueSatz(inp.value, fueDe(), this._satzWahl()).teile.filter((t) => t.art === art).map((t) => t.text.toLowerCase())]; };
    tippen(weg, () => { if (this._addFaellig) this._addFaellig = ''; else zurueck('tag'); zu(); this._addOptZeichnen(); });
    cd.c.append(weg);
    const erkannt = (icon, art) => {
      const c = chip(icon); c.c.classList.add('an'); c.c.style.display = 'none';
      const x = document.createElement('span'); x.className = 'ox'; x.appendChild(fueSym('mdi:close')); x.setAttribute('aria-label', 'Entfernen'); c.c.appendChild(x);
      tippen(c.c, () => { fueHaptik('light'); zurueck(art); zu(); this._addOptZeichnen(); }); return c;
    };
    const cz = erkannt('mdi:bell-outline', 'zeit'); const cw = erkannt('mdi:repeat', 'wdh');
    const cp = chip('mdi:account-outline');
    tippen(cp.c, () => {
      if (menue.style.display === 'block' && menue._art === 'p') { zu(); return; }
      zeigen(cp.c, ['', ...this._werKann(this._addZiel())].map((p) => ({ icon: p ? 'mdi:account-outline' : 'mdi:account-multiple-outline', text: p ? this._werName(p) : 'Alle', an: (this._addWer || '') === p, fn: () => { this._addWer = p; this._addOptZeichnen(); } }))); menue._art = 'p';
    });
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const wt = (d) => d.toLocaleDateString(fueLoc(), { weekday: 'long' });
    tippen(cl.c, () => {
      if (menue.style.display === 'block' && menue._art === 'l') { zu(); return; }
      const ziel = this._addZiel(); const std = this._std(); const ls = this._listen();
      const eig = (ls.includes(std) ? ls : [...ls, std]).map((l) => ({ icon: 'mdi:format-list-bulleted', liste: l, an: l === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: l }; this._addOptZeichnen(); } }));
      const gl = this._geteilt().map((l) => ({ icon: 'mdi:account-multiple-outline', liste: l.n, an: 'g:' + l.n === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: 'g:' + l.n }; this._addOptZeichnen(); } }));
      const ek = { icon: 'mdi:cart-outline', liste: this._ekName(), an: ziel === 'Einkauf', fn: () => { this._addListe = { sicht: this._sicht, k: 'Einkauf' }; this._addOptZeichnen(); } };
      zeigen(cl.c, [...eig, ...(gl.length ? ['-', ...gl] : []), '-', ek]); menue._art = 'l';
    });
    tippen(cd.c, () => {
      if (menue.style.display === 'block' && menue._art === 'd') { zu(); return; }
      const h = new Date(); const m = new Date(h); m.setDate(h.getDate() + 1);
      const mo = new Date(h); mo.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
      const sa = new Date(h); sa.setDate(h.getDate() + (((6 - h.getDay()) + 7) % 7 || 7));
      const setz = (d) => () => { this._addFaellig = iso(d); this._addOptZeichnen(); };
      zeigen(cd.c, [
        { icon: 'mdi:calendar-today-outline', text: `Heute (${wt(h)})`, fn: setz(h) },
        { icon: 'mdi:calendar-arrow-right', text: `Morgen (${wt(m)})`, fn: setz(m) },
        { icon: 'mdi:calendar-weekend-outline', text: `Am Wochenende (${wt(sa)})`, fn: setz(sa) },
        { icon: 'mdi:calendar-week', text: `Nächste Woche (${wt(mo)})`, fn: setz(mo) },
        { icon: 'mdi:calendar-month-outline', text: 'Datum auswählen', fn: () => { this._feld.halten(true); inp.blur(); fueKalender(this.shadowRoot, cd.c, { titel: 'Fällig', d: this._addLesen(inp.value).d, zu: () => { this._feld.halten(false); inp.focus(); } }, (d) => { this._addFaellig = d; this._addOptZeichnen(); }); } }
      ]); menue._art = 'd';
    });
    opt.append(cl.c, cd.c, cz.c, cw.c, cp.c);
    this._addOptZeichnen = () => {
      const ziel = this._addZiel();
      const titel = this._zeilenName(ziel); cl.t.textContent = fueOhneEmoji(titel);
      cl.c.firstChild.replaceWith(fueListenSym(titel, ziel === 'Einkauf' ? 'mdi:cart-outline' : ziel.startsWith('g:') ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 16));
      const p = this._addLesen(inp.value); const ek = ziel === 'Einkauf'; const teil = (art) => !ek && p.teile.some((t) => t.art === art);
      cd.t.textContent = p.d ? `Fällig ${this._datum(p.d)}` : 'Fällig';
      cd.c.style.display = ek ? 'none' : '';
      cd.c.classList.toggle('an', !!p.d); weg.style.display = this._addFaellig || teil('tag') ? '' : 'none';
      cz.c.style.display = teil('zeit') && p.r ? '' : 'none'; cz.t.textContent = p.r ? this._datum(p.r).split(' ').slice(p.r.startsWith(p.d) ? -1 : 0).join(' ') : '';
      cw.c.style.display = teil('wdh') ? '' : 'none'; cw.t.textContent = p.rr ? fueWdhText(p.rr, p.d) : '';
      const leute = ek ? [] : this._werKann(ziel); cp.c.style.display = leute.length ? '' : 'none';
      cp.c.classList.toggle('an', !!p.wer); cp.t.textContent = p.wer ? (fueDe() ? `Für ${this._werName(p.wer) === 'Mich' ? 'mich' : this._werName(p.wer)}` : `For ${this._werName(p.wer) === 'Mich' ? 'me' : this._werName(p.wer)}`) : 'Für alle';
    };
    add.appendChild(menue);
    add.append(inp, ab, opt); this._addBox = add; this._addInp = inp;
    this._feld = fueEingabefeld(add, inp, () => this._feldLage());
    inp.addEventListener('input', () => { if (!inp.value) this._addOhne = null; this._addOptZeichnen(); });
    inp.addEventListener('input', () => {
      if (!inp.value) { if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; } return; }
      if (this._tippBaer) { this._tippBaer.update(); return; }
      if (this._tippGeprueft || fueRuhig()) return;
      this._tippGeprueft = true;
      if (fueZaehl('fue-baer-tippen')) { const arten = ['computer', 'mitlesen', 'notiz', 'lupe', 'gaense', 'pick', 'musik', 'marsch', 'turm']; const a = arten[Math.floor(Math.random() * arten.length)]; this._tippBaer = (a === 'computer' || a === 'mitlesen' ? fueTippBaer : fueTippNeu)(this.shadowRoot, add, inp, a); }
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (this._tippBaer && this.shadowRoot.activeElement !== inp) { this._tippBaer.ende(); this._tippBaer = null; } this._tippGeprueft = false; }, 300));
  },
  _satzWahl() { return { ohne: this._addOhne || [], wdh: !!(fueApp(this._hass) || { a: {} }).a.repeat }; },
  /** Was aus dem Satz und den Knöpfen darunter wird. Ein von Hand gewähltes Datum geht vor */
  _addLesen(text) {
    const p = fueSatz(text, fueDe(), this._satzWahl()); const zeit = p.r.slice(10);
    if (this._addFaellig) { const m = { d: p.d, rr: p.rr, r: '' }; fueWdhFaellig(m, this._addFaellig); p.d = m.d; p.rr = m.rr || null; p.r = zeit ? p.d + zeit : ''; }
    const wer = this._addWer || ''; p.wer = this._werKann(this._addZiel()).includes(wer) ? wer : '';
    return p;
  },
  /** Nach dem Hinzufügen: Knöpfe wieder leer */
  _addWeg() { this._addFaellig = ''; this._addOhne = null; this._addWer = ''; if (this._addOptZeichnen) this._addOptZeichnen(); },
  /** Leiste macht Platz, solange das Feld der sichtbaren Ansicht offen ist */
  _feldLage() {
    const f = this._ekSicht() ? this._ek && this._ek._feld : this._feld;
    this._leiste.weg('eingabe', !!f && f.offen, 'flott');
  },
};
