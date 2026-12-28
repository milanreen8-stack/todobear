// Läden: Umschalten, Editor und die Statistik der Einkäufe
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_EK_LAEDEN = {
  /** Wohin ein Artikel in diesem Laden kann: seine Abteilungen in Laufreihenfolge, vor „Sonstiges“ dazu die, in denen dort
   *  schon etwas steht, und in einem Lebensmittelladen alle üblichen. Selbst angelegte Läden hatten bis 0.31.8 nur sieben */
  _abteilungen(laden) {
    const eigene = fueKA(this._hass.states[this._config.konfig]).laeden[laden] || []; const sonst = fueSonst(this._hass);
    const da = this._items.map((i) => i.status === 'needs_action' && this._meta(i)).filter((m) => m && m.a && this._laden(m.l) === laden).map((m) => m.a);
    // „Kühlregal“ gab es bis 0.31: in Läden eines Haushalts mit älterer Version, und hier, bis HA nach dem Update neu gestartet ist
    const alt = eigene.includes(fueT('Kühlregal')); const neu = ['Milchprodukte', 'Frische Theke'];
    const ueblich = alt || eigene.includes(fueT('Milchprodukte')) ? FUE_LEBENSMITTEL.filter((a) => !alt || !neu.includes(a)).map(fueT) : [];
    const dazu = [...new Set([...ueblich, ...da])].filter((a) => a !== sonst && !eigene.includes(a));
    const i = eigene.indexOf(sonst); return i < 0 ? [...eigene, ...dazu, ...(ueblich.length || da.includes(sonst) ? [sonst] : [])] : [...eigene.slice(0, i), ...dazu, ...eigene.slice(i)];
  },
  /** Ladenleiste: Vorn steht groß, was man gerade sieht („Alle“ oder der gewählte Laden, ein Tipp darauf zeigt wieder alle).
   *  Daneben zum Wischen die übrigen Läden in ihrer Reihenfolge, die ohne offene Artikel am Ende. zahl(name): offene Artikel */
  _ladenReihe(namen, zahl) {
    const tabs = this._el.tabs; const wahl = namen.includes(this._tab) ? this._tab : 'Alle';
    let r = this._lr;
    if (!r || r.lz.parentNode !== tabs) {
      r = this._lr = { lz: document.createElement('div'), knoepfe: new Map(), seit: 0 }; r.lz.className = 'lz';
      r.lz.addEventListener('scroll', () => this._ladenRand(), { passive: true });
      // Mausrad ohne waagerechtes Rollen: die Leiste nimmt die Drehung, solange sie in dieser Richtung noch weitergeht
      r.lz.addEventListener('wheel', (e) => {
        if (e.deltaX || e.ctrlKey || !e.deltaY) return;
        const vor = r.lz.scrollLeft; r.lz.scrollLeft += e.deltaY; if (r.lz.scrollLeft !== vor) e.preventDefault();
      }, { passive: false });
      tabs.replaceChildren(r.lz);
    }
    const gleiten = this._ladenGleit && !fueRuhig(); this._ladenGleit = false;
    const lage = () => new Map([...r.knoepfe].filter(([, e]) => e.isConnected).map(([t, e]) => {
      const b = e.getBoundingClientRect(); const c = getComputedStyle(e);
      return [t, { x: b.left, w: b.width, stil: { height: `${b.height}px`, fontSize: c.fontSize, borderRadius: c.borderRadius, backgroundColor: c.backgroundColor, color: c.color } }];
    }));
    const vor = gleiten ? lage() : null;
    const knopf = (t) => {
      let e = r.knoepfe.get(t);
      if (!e) {
        e = document.createElement('div'); fueTaste(e); const n = document.createElement('span'); n.textContent = t;
        const x = document.createElement('u'); x.appendChild(fueSym('mdi:close')); e.append(n, document.createElement('i'), x);
        e.addEventListener('click', () => {
          const ziel = t === this._tab ? 'Alle' : t;
          if (ziel === this._tab || (ziel === 'Alle' && Date.now() - r.seit < 450)) return; // Doppeltipp wählt nicht gleich wieder ab
          r.seit = Date.now(); fueHaptik('light');
          this._tab = ziel; fueMerk(this._merk('tab'), ziel); this._offen = null; this._ladenGleit = true; this._zeichnen();
        });
        r.knoepfe.set(t, e);
      }
      const an = t === wahl; const z = zahl(t);
      e.className = 'tab' + (an ? ' an' : z ? '' : ' ohne') + (an && t !== 'Alle' ? ' mitx' : ''); e.setAttribute('aria-pressed', an ? 'true' : 'false');
      const i = e.children[1]; if (i.textContent !== String(z || '')) i.textContent = z || '';
      return { t, e, z };
    };
    [...r.knoepfe.keys()].forEach((t) => { if (!namen.includes(t)) { r.knoepfe.get(t).remove(); r.knoepfe.delete(t); } });
    const alle = namen.map(knopf); const vorn = alle.find((k) => k.t === wahl);
    const rest = alle.filter((k) => k !== vorn && k.t !== 'Alle'); const reihe = [...rest.filter((k) => k.z), ...rest.filter((k) => !k.z)].map((k) => k.e);
    // Nur bei neuer Reihenfolge umhängen, sonst verlöre der Knopf unter dem Finger seinen Tipp
    const setzen = (box, soll) => { if (soll.length !== box.children.length || soll.some((e, i) => box.children[i] !== e)) box.replaceChildren(...soll); };
    const fokus = this.shadowRoot.activeElement; const halten = fokus && tabs.contains(fokus);
    setzen(r.lz, reihe); setzen(tabs, [vorn.e, r.lz]);
    if (halten && this.shadowRoot.activeElement !== fokus) (fokus.isConnected ? fokus : vorn.e).focus({ preventScroll: true });
    if (vor) this._ladenGleiten(vor, lage);
    this._ladenRand();
  },
  /** Wechsel: der getippte Laden gleitet nach vorn und wächst, der bisherige rückt an seinen Platz, die Artikel blenden ein */
  _ladenGleiten(vor, lage) {
    const r = this._lr; const tabs = this._el.tabs; const zeit = { duration: 420, easing: FUE_GLEIT };
    r.lz.scrollLeft = 0; tabs.classList.add('gleitet');
    const nach = lage(); const l0 = tabs.getBoundingClientRect().left;
    const lauf = [...nach].map(([t, b]) => {
      const e = r.knoepfe.get(t); const a = vor.get(t) || { ...b, x: l0 - b.w };
      if (Math.abs(a.x - b.x) < 1 && Math.abs(a.w - b.w) < 1) return null;
      // Die Breite wächst mit, der Rand gleicht sie aus: die Nachbarn stehen schon an ihrem Platz
      return e.animate([{ transform: `translateX(${a.x - b.x}px)`, width: `${a.w}px`, marginRight: `${b.w - a.w}px`, ...a.stil }, { transform: 'none', width: `${b.w}px`, marginRight: '0px', ...b.stil }], zeit).finished;
    });
    const nr = r.nr = (r.nr || 0) + 1; const fertig = () => { if (r.nr === nr) { tabs.classList.remove('gleitet'); this._ladenRand(); } };
    Promise.all(lauf).then(fertig, fertig);
    this._el.liste.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: FUE_GLEIT });
  },
  /** Weicher Rand nur dort, wo noch Läden kommen */
  _ladenRand() {
    const lz = this._lr && this._lr.lz; if (!lz || !lz.isConnected) return;
    lz.classList.toggle('links', lz.scrollLeft > 2); lz.classList.toggle('rechts', lz.scrollLeft < lz.scrollWidth - lz.clientWidth - 2);
  },
  /** Liste bearbeiten (Name, Emoji, Läden) an/aus: Tipp auf den Namen der Liste */
  _laedenUmschalten() {
    if (!this._hass) return;
    if (this._lEdit && this._lCfg.name) this._lCfg.name.speichern();
    this._lEdit = !this._lEdit;
    if (this._lEdit) {
      const ka = fueKA(this._hass.states[this._config.konfig]);
      this._lCfg = { liste: JSON.parse(JSON.stringify(this._lListe())), standard: ka.standard, emoji: ka.emoji };
      this._lOffen = null;
    }
    this._zeichnen();
  },
  /** Name und Emoji der Einkaufsliste, gespeichert beim Verlassen des Feldes. Den Namen setzt die Integration ab 0.20.27 */
  _listenName(cfg) {
    const name = () => { const ent = this._hass.states[this._config.entity]; return (ent && ent.attributes.friendly_name) || 'Einkauf'; };
    const kann = fueKA(this._hass.states[this._config.konfig]).umbenennen;
    const feld = document.createElement('input'); feld.readOnly = !kann; feld.placeholder = 'Name der Liste'; feld.setAttribute('aria-label', 'Name der Liste');
    let war = name(); feld.value = `${cfg.emoji ? cfg.emoji + ' ' : ''}${war}`;
    const speichern = () => {
      const f = fueEmoji(wahl.wert()); const neu = feld.value.trim();
      const daten = { stores: cfg.liste, default: cfg.standard || '', emoji: f.e };
      if (!neu) feld.value = war; else if (kann && neu !== war) { daten.name = neu; war = neu; }
      if (!daten.name && f.e === cfg.emoji) return;
      cfg.emoji = f.e; this._svc('todo_app', 'set_stores', daten);
    };
    const wahl = fueEmojiWahl(feld, speichern);
    // Beim Umhängen meldet der Browser auch „verlassen“, dann ist der Name noch nicht fertig
    feld.addEventListener('blur', () => { if (!r.umbau) speichern(); });
    feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') feld.blur(); });
    const zeile = document.createElement('div'); zeile.className = 'add'; zeile.style.marginBottom = '10px'; zeile.append(wahl.knopf, feld);
    const r = { feld, speichern, umbau: false, teile: [fueText('div', 'lbl', kann ? 'Name der Liste' : 'Emoji der Liste'), zeile, wahl.raster] };
    return r;
  },
  _laedenEditor() {
    const cfg = this._lCfg; const L = cfg.liste;
    const div = (c, t) => { const d = document.createElement('div'); if (c) d.className = c; if (t !== undefined) d.textContent = t; return d; };
    const knopf = (t, fn, cls) => { const b = document.createElement('button'); b.className = 'knopf' + (cls ? ' ' + cls : ''); b.textContent = t; b.addEventListener('click', (e) => { e.stopPropagation(); fn(b); }); return b; };
    const speichern = () => {
      if (!L.some((l) => l.n === cfg.standard)) cfg.standard = L.length ? L[0].n : '';
      this._svc('todo_app', 'set_stores', { stores: L, default: cfg.standard || '', emoji: cfg.emoji || '' });
      this._zeichnen();
    };
    const ed = div('led');
    const kopf = div('hd'); kopf.classList.add('ledk');
    const b = document.createElement('b'); b.textContent = 'Liste bearbeiten'; kopf.appendChild(b);
    kopf.appendChild(knopf('Fertig', () => this._laedenUmschalten(), 'an'));
    ed.appendChild(kopf);
    // Nur einmal gebaut: Zeichnet die Karte neu, während jemand tippt, bleibt der Text stehen
    const na = cfg.name = cfg.name || this._listenName(cfg);
    const tippt = this.shadowRoot.activeElement === na.feld;
    na.umbau = true; ed.append(...na.teile); na.umbau = false; if (tippt) queueMicrotask(() => na.feld.focus());
    // Zeile „Einkaufsliste teilen“, wenn die Karte in der App steht (aufgaben/haushalte.js)
    const teilen = this._teilZeile && this._teilZeile(); if (teilen) ed.appendChild(teilen);
    ed.append(div('lbl', 'Läden'), div('hint', 'Ziehen = Reihenfolge · Stern = Standard-Laden · Antippen zum Bearbeiten'));
    const box = div('lliste');
    L.forEach((l, i) => {
      const z = div('lz sort' + (this._lOffen === l.n ? ' offen' : '')); z.dataset.key = l.n;
      const zz = div('zz'); fueTaste(zz); zz.setAttribute('aria-expanded', this._lOffen === l.n ? 'true' : 'false');
      const g = document.createElement('span'); g.className = 'griff'; g.appendChild(fueSym('mdi:drag')); g.setAttribute('aria-hidden', 'true');
      const n = document.createElement('b'); n.textContent = l.n;
      const std = cfg.standard === l.n;
      const st = document.createElement('button'); st.className = 'stern' + (std ? ' an' : ''); st.appendChild(fueSym(std ? 'mdi:star' : 'mdi:star-outline')); st.title = 'Standard-Laden'; st.setAttribute('aria-label', 'Standard-Laden'); st.setAttribute('aria-pressed', std ? 'true' : 'false');
      st.addEventListener('click', (e) => { e.stopPropagation(); cfg.standard = l.n; speichern(); });
      const pf = document.createElement('span'); pf.className = 'pf'; pf.appendChild(fueSym('mdi:chevron-down'));
      zz.append(g, n, st, pf);
      zz.addEventListener('click', () => { this._lOffen = this._lOffen === l.n ? null : l.n; this._zeichnen(); });
      z.appendChild(zz);
      if (this._lOffen === l.n) {
        const d = div('ld');
        const lb = (t) => { const x = document.createElement('label'); x.textContent = t; return x; };
        const ni = document.createElement('input'); ni.value = l.n;
        ni.addEventListener('change', () => {
          const neu = ni.value.trim(); if (!neu || neu === l.n || L.some((y) => y.n === neu) || neu === 'Alle') { ni.value = l.n; return; }
          const alt = l.n.toLowerCase(); l.w = [...new Set([...(l.w || []), alt])];
          if (cfg.standard === l.n) cfg.standard = neu;
          l.n = neu; this._lOffen = neu; speichern();
        });
        d.append(lb('Name'), ni);
        const ch = div('chips');
        (l.w || []).forEach((w, j) => { const c = document.createElement('span'); c.className = 'chip'; c.textContent = w; const x = document.createElement('span'); x.className = 'x'; x.appendChild(fueSym('mdi:close')); fueTaste(x); x.setAttribute('aria-label', 'Entfernen'); x.addEventListener('click', () => { l.w.splice(j, 1); speichern(); }); c.appendChild(x); ch.appendChild(c); });
        const wi = document.createElement('input'); wi.placeholder = '+ Stichwort';
        wi.addEventListener('keydown', (e) => { if (e.key === 'Enter' && wi.value.trim()) { l.w = [...new Set([...(l.w || []), wi.value.trim().toLowerCase()])]; this._lFokus = 'w'; speichern(); } });
        ch.appendChild(wi);
        d.append(lb('Stichwörter (Text oder Alexa: „… bei edeka“)'), ch);
        d.appendChild(lb('Abteilungen in Laufreihenfolge'));
        const ab = div('abt');
        (l.a || []).forEach((a, j) => {
          const r2 = div('ab sort'); r2.dataset.key = a;
          const g2 = document.createElement('span'); g2.className = 'griff'; g2.appendChild(fueSym('mdi:drag'));
          const t2 = document.createElement('span'); t2.className = 't'; t2.textContent = a;
          const x2 = document.createElement('span'); x2.className = 'x'; x2.appendChild(fueSym('mdi:close')); fueTaste(x2); x2.setAttribute('aria-label', 'Entfernen');
          x2.addEventListener('click', () => { l.a.splice(j, 1); speichern(); });
          r2.append(g2, t2, x2); ab.appendChild(r2);
        });
        d.appendChild(ab);
        fueZiehbar(ab, (keys) => { l.a = keys; speichern(); });
        const ai = document.createElement('input'); ai.placeholder = '+ Abteilung';
        ai.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ai.value.trim() && !(l.a || []).includes(ai.value.trim())) { const v = ai.value.trim(); const s2 = (l.a || []).indexOf(fueSonst(this._hass)); l.a = s2 >= 0 ? [...l.a.slice(0, s2), v, ...l.a.slice(s2)] : [...(l.a || []), v]; this._lFokus = 'a'; speichern(); } });
        d.appendChild(ai);
        const un = div('unten');
        un.appendChild(knopf('Laden löschen', (bt) => {
          if (L.length < 2) { bt.textContent = 'letzter Laden'; return; }
          if (bt.dataset.sicher !== '1') { bt.dataset.sicher = '1'; bt.textContent = 'Wirklich löschen? Offene Artikel → Standard'; return; }
          L.splice(i, 1); this._lOffen = null; speichern();
        }, 'weg'));
        d.appendChild(un);
        z.appendChild(d);
        if (this._lFokus) { const f = this._lFokus === 'w' ? wi : ai; this._lFokus = null; setTimeout(() => f.focus(), 0); }
      }
      box.appendChild(z);
    });
    ed.appendChild(box);
    fueZiehbar(box, (keys) => { cfg.liste = keys.map((k) => L.find((l) => l.n === k)).filter(Boolean); L.splice(0, L.length, ...cfg.liste); speichern(); });
    const neu = div('add'); neu.style.marginTop = '8px';
    const nin = document.createElement('input'); nin.placeholder = 'Neuer Laden, z. B. Kaufland';
    const nb = document.createElement('button'); nb.appendChild(fueSym('mdi:plus')); nb.setAttribute('aria-label', 'Hinzufügen');
    const anlegen = () => {
      const v = nin.value.trim(); if (!v || v === 'Alle' || L.some((l) => l.n === v)) return;
      nin.blur(); const st = fueStufen(neu, 'Neuer Laden');
      const rund = (icon) => { const r = document.createElement('span'); r.className = 'av'; r.style.cssText = 'background:var(--m-sc);color:var(--m-onsc)'; r.appendChild(fueSym(icon, 24)); return r; };
      st.seite({ titel: `Was für ein Laden ist ${v}?`, text: 'Danach richten sich die Abteilungen. Du kannst sie später ändern.',
        zeilen: FUE_LADENARTEN.map(([icon, name, klein, abt]) => ({ bild: rund(icon), name, klein: () => klein, tun: () => {
          st.zu(); L.push({ n: v, w: [v.toLowerCase()], a: abt.map(fueT) }); this._lOffen = v; if (abt.length < 2) this._lFokus = 'a'; speichern();
        } })) });
    };
    nb.addEventListener('click', anlegen); nin.addEventListener('keydown', (e) => { if (e.key === 'Enter') anlegen(); });
    neu.append(nin, nb); ed.appendChild(neu);
    const un = div('unten');
    un.appendChild(knopf('Auf Vorgaben zurücksetzen', (bt) => {
      if (bt.dataset.sicher !== '1') { bt.dataset.sicher = '1'; bt.textContent = 'Sicher? Eigene Änderungen gehen verloren'; return; }
      this._svc('todo_app', 'set_stores', { stores: [], default: '' });
      this._lEdit = false; this._zeichnen();
    }));
    ed.appendChild(un);
    return ed;
  },
  _statDaten() {
    const heute = new Date(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = (this._hItems || []).map((it) => this._meta(it)).filter((m) => m && m.n && m.d).map((m) => ({ ...m, l: m.l ? this._laden(m.l) : '' }));
    const jetzt = this._items.filter((it) => it.status === 'completed').map((it) => {
      const m = this._meta(it); if (!m) return null;
      const t = m.xt ? new Date(m.xt) : heute;
      return { ...m, l: this._laden(m.l), a: m.a || fueSonst(this._hass), d: iso(isNaN(t) ? heute : t) };
    }).filter(Boolean);
    return [...h, ...jetzt];
  },
  _statZeichnen() {
    const el = this._el; if (!el || !this._hass) return;
    el.stk.innerHTML = '';
    const ic = document.createElement('ha-icon'); ic.setAttribute('icon', 'mdi:chart-bar'); ic.style.setProperty('--mdc-icon-size', '18px');
    el.stk.append(ic, document.createTextNode(this._stat ? 'Statistik ausblenden' : 'Statistik'));
    el.stk.style.display = this._gross || this._config.haus ? 'none' : '';
    el.stk.onclick = () => { this._stat = !this._stat; if (this._stat) this._hAbo(); this._statZeichnen(); };
    if (!this._stat || this._gross || this._config.haus) { el.st.replaceChildren(); return; }
    if (!this._hass.states[this._config.historie]) { el.st.innerHTML = '<div class="nix">Historie-Liste fehlt.</div>'; return; }
    const daten = this._statDaten();
    const jahr = this._statArt === 'jahr';
    const ref = new Date(); ref.setDate(1);
    if (jahr) ref.setFullYear(ref.getFullYear() + this._statVers); else ref.setMonth(ref.getMonth() + this._statVers);
    const key = (d) => (jahr ? String(d.getFullYear()) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    const k = key(ref);
    const vor = new Date(ref); if (jahr) vor.setFullYear(vor.getFullYear() - 1); else vor.setMonth(vor.getMonth() - 1);
    const im = daten.filter((m) => m.d.startsWith(k));
    const imVor = daten.filter((m) => m.d.startsWith(key(vor)));
    const zaehl = (arr, f) => { const z = {}; arr.forEach((m) => { const v = f(m); if (v) z[v] = (z[v] || 0) + 1; }); return Object.entries(z).sort((a, b) => b[1] - a[1]); };
    const div = (c, t) => { const d = document.createElement('div'); if (c) d.className = c; if (t !== undefined) d.textContent = t; return d; };
    const out = [];
    const kopf = div('k'); kopf.appendChild(Object.assign(document.createElement('b'), { textContent: 'Statistik' }));
    const nav = div('nav');
    const pfeil = (t, d) => { const b = document.createElement('button'); b.appendChild(fueSym(t)); b.setAttribute('aria-label', d < 0 ? 'zurück' : 'weiter'); if (d > 0 && this._statVers >= 0) b.disabled = true; b.addEventListener('click', () => { this._statVers = Math.min(0, this._statVers + d); this._statZeichnen(); }); return b; };
    nav.append(pfeil('mdi:chevron-left', -1), Object.assign(document.createElement('span'), { textContent: jahr ? k : ref.toLocaleDateString(fueLoc(), { month: 'long', year: 'numeric' }) }), pfeil('mdi:chevron-right', 1));
    ['monat', 'jahr'].forEach((a) => {
      const b = document.createElement('button'); b.className = 'knopf' + (this._statArt === a ? ' an' : ''); b.textContent = a === 'monat' ? 'Monat' : 'Jahr';
      if (this._statArt === a) b.style.background = 'var(--primary-color)';
      b.addEventListener('click', () => { this._statArt = a; this._statVers = 0; this._statZeichnen(); });
      kopf.appendChild(b);
    });
    out.push(kopf, nav);
    const tage = new Set(im.map((m) => m.d)).size;
    const delta = imVor.length ? Math.round((im.length - imVor.length) / imVor.length * 100) : null;
    const laden1 = zaehl(im, (m) => m.l)[0];
    const mm = div('m');
    [[im.length, 'Artikel'], [tage, 'Einkäufe'], [laden1 ? laden1[0] : '–', 'häufigster Laden'], [delta === null ? '–' : `${delta > 0 ? '+' : ''}${delta} %`, jahr ? 'zum Vorjahr' : 'zum Vormonat']]
      .forEach(([w, t]) => { const c = div(); const bw = Object.assign(document.createElement('b'), { textContent: w, title: String(w) }); if (String(w).length > 8) bw.className = 'lang'; c.append(bw, Object.assign(document.createElement('span'), { textContent: t })); mm.appendChild(c); });
    out.push(mm);
    const sp = div('sp'); const links = div(); const rechts = div(); sp.append(links, rechts);
    const verlauf = [];
    if (jahr) {
      const jahre = [...new Set(daten.map((m) => m.d.slice(0, 4)))].map(Number);
      const bis = ref.getFullYear(); const von = Math.min(bis - 4, ...(jahre.length ? jahre : [bis]));
      for (let j = Math.max(von, bis - 9); j <= bis; j++) verlauf.push([String(j), String(j).slice(2), j - new Date().getFullYear()]);
    } else {
      for (let i = 11; i >= 0; i--) { const d = new Date(ref); d.setMonth(d.getMonth() - i); verlauf.push([key(d), d.toLocaleDateString(fueLoc(), { month: 'narrow' }), this._statVers - i]); }
    }
    const werte = verlauf.map(([vk]) => daten.filter((m) => m.d.startsWith(vk)).length);
    const max = Math.max(1, ...werte);
    links.appendChild(div('h', jahr ? 'Verlauf · Jahre' : 'Verlauf · 12 Monate'));
    const bars = div('bars'); const lbl = div('lbl');
    verlauf.forEach(([vk, kurz, vers], i) => {
      const b = div(vk === k ? 'an' : ''); b.style.height = `${Math.round(werte[i] / max * 100)}%`; b.title = `${vk}: ${werte[i]}`;
      if (werte[i]) { const z = document.createElement('i'); z.textContent = werte[i]; b.appendChild(z); }
      b.addEventListener('click', () => { if (vers <= 0) { this._statVers = vers; this._statZeichnen(); } });
      bars.appendChild(b); lbl.appendChild(Object.assign(document.createElement('span'), { textContent: kurz }));
    });
    links.append(bars, lbl);
    const farben = ['#4caf50', '#29b6f6', '#ffb74d', '#ba68c8', '#4db6ac', '#f06292', '#9575cd', '#aed581', '#ff8a65', '#4fc3f7'];
    const farbe = (t, i) => (t === fueSonst(this._hass) ? '#90a4ae' : farben[i % farben.length]);
    const balken = (ziel, titel, liste, f, suffix, n) => {
      ziel.appendChild(div('h', titel));
      if (!liste.length) { ziel.appendChild(div('nix', 'Noch keine Daten')); return; }
      const top = liste.slice(0, n || 8); const mx = top[0][1];
      top.forEach(([t, z], i) => {
        const r = div('hb'); const sp1 = document.createElement('span'); sp1.textContent = t; sp1.title = t;
        const bar = document.createElement('i'); bar.style.width = `${Math.round(z / mx * 100)}%`; bar.style.background = f(t, i);
        const em = document.createElement('em'); em.textContent = `${z}${suffix || ''}`;
        r.append(sp1, bar, em); ziel.appendChild(r);
      });
    };
    const personName = (id) => { const st = this._hass.states[id]; return (st && st.attributes.friendly_name) || id.split('.')[1] || id; };
    balken(rechts, 'Kategorien', zaehl(im, (m) => m.a || fueSonst(this._hass)), farbe);
    balken(rechts, 'Top 10 Artikel', zaehl(im, (m) => (m.n || '').trim().replace(/^./, (c) => c.toUpperCase())), () => 'var(--primary-color)', '×', 10);
    balken(links, 'Läden', zaehl(im, (m) => m.l || 'ohne Laden'), (t, i) => farben[(i + 5) % farben.length]);
    const wer = zaehl(im, (m) => m.x).map(([id, z]) => [personName(id), z, id]);
    balken(links, 'Abgehakt von', wer, (t) => { const e = wer.find((w) => w[0] === t); return e ? this._farbe(e[2]) : '#90a4ae'; });
    out.push(sp);
    if (!daten.length) out.push(div('nix', 'Die Statistik sammelt ab jetzt: Abgehakte Artikel landen beim Leeren des Wagens bzw. nachts in der Historie.'));
    el.st.replaceChildren(...out);
  },
};
