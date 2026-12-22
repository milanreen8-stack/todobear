// Neue Aufgabe: Feld mit Liste und Fälligkeit darunter. Feld, Auf und Zu, Tastatur: bausteine/eingabefeld.js
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_EINGABE_CSS = `
  .add{flex-wrap:wrap;margin-bottom:18px}
  @media (min-width:721px){.add{margin-bottom:12px} .add > button{--mdc-icon-size:26px}}
  .add .opt{flex-basis:100%;display:flex;gap:6px;padding:4px 0 0;overflow-x:auto;scrollbar-width:none}
  .add .och{position:relative;display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:5px;border:1px solid var(--divider-color);font-size:12px;color:var(--secondary-text-color);white-space:nowrap;cursor:pointer;flex:none;user-select:none;-webkit-tap-highlight-color:transparent}
  .add .och.an{color:var(--primary-color);border-color:var(--primary-color)}
  .add .och ha-icon{--mdc-icon-size:15px}
  .add .och .ox{margin-left:2px;padding:0 2px;font-size:11px}
  .add .odat{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;bottom:0;border:0;padding:0}
  .add .omen::-webkit-scrollbar{display:none}.add .omen{scrollbar-width:none;position:absolute;bottom:calc(100% + 6px);z-index:8;min-width:190px;max-width:min(300px,calc(100% - 8px));max-height:50vh;overflow-y:auto;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;box-shadow:var(--m-sch2);padding:4px 0}
  .add .oit{display:flex;align-items:center;gap:10px;padding:8px 14px;font-size:14px;cursor:pointer;white-space:nowrap}
  .add .oit ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
  .add .oit.an{color:var(--primary-color)}.add .oit.an ha-icon{color:var(--primary-color)}
  .add .oit:active{background:rgba(var(--rgb-primary-color),.12)}
  .add .otr{height:1px;background:var(--divider-color);margin:4px 0}
  .add:not(.fe-unten) .omen{bottom:auto;top:calc(100% + 6px)}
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
    const tippen = (el, fn) => {
      el.addEventListener('mousedown', (e) => e.preventDefault());
      el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
      el.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }, { passive: false });
      el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
    };
    const chip = (icon) => {
      const c = document.createElement('span'); c.className = 'och';
      const i = document.createElement('ha-icon'); i.setAttribute('icon', icon);
      const t = document.createElement('span');
      c.append(i, t); return { c, t };
    };
    const menue = document.createElement('div'); menue.className = 'omen';
    const zu = () => { menue.replaceChildren(); menue.style.display = 'none'; };
    zu();
    const zeigen = (unter, eintraege) => {
      menue.replaceChildren(...eintraege.map((e) => {
        if (e === '-') { const h = document.createElement('div'); h.className = 'otr'; return h; }
        const z = document.createElement('div'); z.className = 'oit' + (e.an ? ' an' : '');
        const i = document.createElement('ha-icon'); i.setAttribute('icon', e.icon);
        const t = document.createElement('span'); t.textContent = e.text;
        z.append(i, t);
        tippen(z, () => { zu(); e.fn(); });
        return z;
      }));
      menue.style.display = 'block';
      menue.style.left = `${Math.max(0, unter.offsetLeft)}px`;
    };
    document.addEventListener('click', (e) => { if (!e.composedPath().includes(add)) zu(); });
    document.addEventListener('touchstart', (e) => { if (!e.composedPath().includes(add)) zu(); }, { passive: true });
    const cl = chip('mdi:format-list-bulleted');
    const cd = chip('mdi:calendar-blank-outline');
    const dat = document.createElement('input'); dat.type = 'date'; dat.className = 'odat'; dat.tabIndex = -1;
    dat.addEventListener('change', () => { this._addFaellig = dat.value; this._addOptZeichnen(); });
    const weg = document.createElement('span'); weg.className = 'ox'; weg.appendChild(fueSym('mdi:close')); weg.setAttribute('aria-label', 'Entfernen');
    tippen(weg, () => { this._addFaellig = ''; zu(); this._addOptZeichnen(); });
    cd.c.append(weg, dat);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const wt = (d) => d.toLocaleDateString(fueLoc(), { weekday: 'long' });
    tippen(cl.c, () => {
      if (menue.style.display === 'block' && menue._art === 'l') { zu(); return; }
      const ziel = this._addZiel();
      const eig = this._listen().map((l) => ({ icon: 'mdi:format-list-bulleted', text: l, an: l === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: l }; this._addOptZeichnen(); } }));
      const gl = this._geteilt().map((l) => ({ icon: 'mdi:account-multiple-outline', text: l.n, an: 'g:' + l.n === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: 'g:' + l.n }; this._addOptZeichnen(); } }));
      const ek = { icon: 'mdi:cart-outline', text: this._ekName(), an: ziel === 'Einkauf', fn: () => { this._addListe = { sicht: this._sicht, k: 'Einkauf' }; this._addOptZeichnen(); } };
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
        { icon: 'mdi:calendar-month-outline', text: 'Datum auswählen', fn: () => { try { dat.showPicker(); } catch (x) { dat.focus(); dat.click(); } } }
      ]); menue._art = 'd';
    });
    opt.append(cl.c, cd.c);
    this._addOptZeichnen = () => {
      const ziel = this._addZiel();
      cl.t.replaceChildren(fueTitelEl(this._titel(ziel), 14));
      dat.value = this._addFaellig || '';
      cd.t.textContent = this._addFaellig ? `Fällig ${this._datum(this._addFaellig)}` : 'Fällig';
      cd.c.style.display = ziel === 'Einkauf' ? 'none' : '';
      cd.c.classList.toggle('an', !!this._addFaellig); weg.style.display = this._addFaellig ? '' : 'none';
    };
    add.appendChild(menue);
    add.append(inp, ab, opt); this._addBox = add; this._addInp = inp;
    this._feld = fueEingabefeld(add, inp, () => this._feldLage());
    inp.addEventListener('input', () => {
      if (!inp.value) { if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; } return; }
      if (this._tippBaer) { this._tippBaer.update(); return; }
      if (this._tippGeprueft || fueRuhig()) return;
      this._tippGeprueft = true;
      if (fueZaehl('fue-baer-tippen')) { const arten = ['computer', 'mitlesen', 'notiz', 'lupe', 'gaense', 'pick', 'musik', 'marsch', 'turm']; const a = arten[Math.floor(Math.random() * arten.length)]; this._tippBaer = (a === 'computer' || a === 'mitlesen' ? fueTippBaer : fueTippNeu)(this.shadowRoot, add, inp, a); }
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (this._tippBaer && this.shadowRoot.activeElement !== inp) { this._tippBaer.ende(); this._tippBaer = null; } this._tippGeprueft = false; }, 300));
  },
  /** Leiste macht Platz, solange das Feld der sichtbaren Ansicht offen ist */
  _feldLage() {
    const f = this._sicht === 'Einkauf' ? this._ek && this._ek._feld : this._feld;
    this._el.card.classList.toggle('eingeben', !!f && f.offen);
  },
};
