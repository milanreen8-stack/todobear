// Listen und Gruppen im Menü: anlegen, bearbeiten, sortieren
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
/** Ordner vor einer Gruppe, darauf ihr Symbol (das Emoji vorn im Namen). Beide Formen liegen im Element, .ogr.zu wählt aus.
 *  Selbst gezeichnet: Beim offenen Ordner von MDI ist vorn kein Platz für ein Symbol. */
const fueOrdnerEl = (g) => {
  const el = document.createElement('div'); el.className = 'fo';
  el.innerHTML = '<span><svg viewBox="0 0 24 24" aria-hidden="true">'
    + '<path class="fz" d="M3 18V6a1.2 1.2 0 0 1 1.2-1.2h5.4l2 2h8.2A1.2 1.2 0 0 1 21 8v10a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 18Z"/>'
    + '<path class="fa" d="M3 18V6a1.2 1.2 0 0 1 1.2-1.2h5.4l2 2h7.2A1.2 1.2 0 0 1 20 8v1.2M3.2 19.2 6 10.2a1.4 1.4 0 0 1 1.3-1h14.6a1 1 0 0 1 1 1.3l-2.3 7.7a1.4 1.4 0 0 1-1.3 1H4.2A1.2 1.2 0 0 1 3 18"/>'
    + '</svg></span>';
  const { e } = fueEmoji(g); if (e) el.firstChild.appendChild(fueEmoEl(e, 12));
  return el;
};
const FUE_AG_ORDNER = {
  _ordner(g, kinder, offen, eintrag) {
    const w = document.createElement('div'); w.className = 'ogr sort' + (offen ? '' : ' zu'); w.dataset.key = 'grp:' + g; w.dataset.g = g;
    const k = document.createElement('div'); k.className = 'li ordner';
    const s = document.createElement('span'); s.textContent = fueOhneEmoji(g);
    const z = document.createElement('i'); const n = kinder.reduce((a, x) => a + this._zaehl(x), 0); z.textContent = n || '';
    const mk = document.createElement('button'); mk.className = 'omk' + (this._oMenue === g ? ' an' : ''); mk.title = 'Gruppe bearbeiten'; mk.setAttribute('aria-label', 'Gruppe bearbeiten'); mk.innerHTML = '<ha-icon icon="mdi:dots-horizontal"></ha-icon>';
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-down');
    k.append(fueOrdnerEl(g), s, pf, mk, z);
    const kids = document.createElement('div'); kids.className = 'okids';
    kinder.forEach((x) => {
      const e = eintrag(x, 'mdi:format-list-bulleted', this._zaehl(x)); e.classList.add('sort'); e.dataset.key = x;
      const em = fueEmoji(this._kurz(x)); let i2;
      if (em.e) i2 = fueEmoEl(em.e); else { i2 = document.createElement('ha-icon'); i2.setAttribute('icon', 'mdi:format-list-bulleted'); }
      e.replaceChild(i2, e.firstChild); e.children[1].textContent = em.e ? em.rest : this._kurz(x);
      kids.appendChild(e);
    });
    if (!kinder.length) kids.appendChild(fueText('div', 'oleer', 'Listen hierher ziehen'));
    if (offen) kids.style.maxHeight = 'none';
    const menue = (ev) => { ev.preventDefault(); ev.stopPropagation(); if (this._zieht) return; this._oMenue = this._oMenue === g ? null : g; this._zeichnen(); };
    mk.addEventListener('click', menue);
    k.addEventListener('contextmenu', menue);
    k.addEventListener('click', () => {
      if (this._gezogenBis > Date.now()) return;
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const jetztZu = !w.classList.contains('zu');
      fueMerk('fue-listen-zu', JSON.stringify(jetztZu ? [...zu.filter((x) => x !== g), g] : zu.filter((x) => x !== g)));
      const hoch = kids.scrollHeight;
      if (jetztZu) { kids.style.maxHeight = hoch + 'px'; void kids.offsetHeight; w.classList.add('zu'); kids.style.maxHeight = '0px'; }
      else { kids.style.maxHeight = '0px'; void kids.offsetHeight; w.classList.remove('zu'); kids.style.maxHeight = hoch + 'px'; setTimeout(() => { if (!w.classList.contains('zu')) kids.style.maxHeight = 'none'; }, 260); }
      fueHaptik('light');
    });
    w.append(k);
    if (this._oMenue === g) w.appendChild(this._ordnerMenue(g, kinder));
    w.append(kids);
    return w;
  },
  _ordnerMenue(g, kinder) {
    const m = document.createElement('div'); m.className = 'omen';
    const knopf = (icon, text, f, rot) => { const b = document.createElement('button'); if (rot) b.className = 'rot'; b.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span></span>`; b.querySelector('span').textContent = text; b.addEventListener('click', (ev) => { ev.stopPropagation(); f(b); }); return b; };
    const listen = this._listen();
    const zu = () => { this._oMenue = null; this._zeichnen(); };
    const um = knopf('mdi:pencil-outline', 'Umbenennen', () => { this._oMenue = null; this._grpDialog({ art: 'um', g }); });
    const auf = knopf('mdi:folder-remove-outline', 'Gruppe auflösen', () => {
      const map = {}; const belegt = new Set(listen.filter((l) => !kinder.includes(l)));
      kinder.forEach((x) => { let v = this._kurz(x); if (belegt.has(v)) v = `${v} (${g})`; belegt.add(v); map[x] = v; });
      this._oMenue = null; this._listenAendern(listen.map((l) => map[l] || l), map, g);
    });
    const weg = knopf('mdi:trash-can-outline', 'Gruppe löschen', (b) => {
      const alle = this._aufgaben().filter((x) => kinder.includes(x.k));
      const offen = alle.filter((x) => x.it.status === 'needs_action').length;
      const sp = b.querySelector('span');
      if (offen) { sp.textContent = `Noch ${offen} offen, erst erledigen oder verschieben`; return; }
      if (b.dataset.sicher !== '1') {
        // wie überall: rote Rückfrage, nach 3 s wieder zu
        b.dataset.sicher = '1'; b.classList.add('sicher'); fueHaptik('warning');
        clearTimeout(b._t); b._t = setTimeout(() => { b.dataset.sicher = ''; b.classList.remove('sicher'); sp.textContent = 'Gruppe löschen'; }, 3000);
        sp.textContent = !kinder.length ? 'Sicher?' : `Sicher? Löscht ${kinder.length} Liste${kinder.length === 1 ? '' : 'n'}${alle.length ? ` und ${alle.length} erledigte Aufgabe${alle.length === 1 ? '' : 'n'}` : ''}`; return; }
      clearTimeout(b._t); this._oMenue = null;
      if (kinder.includes(this._sicht)) this._sicht = 'Mein Tag';
      this._listenSpeichern(listen.filter((l) => !kinder.includes(l)), g);
      alle.forEach((x) => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
      this._zeichnen();
    }, true);
    m.append(...(kinder.length ? [um, auf, weg] : [um, weg]));
    setTimeout(() => {
      const raus = (ev) => { if (ev.composedPath().includes(m) || ev.composedPath().some((el) => el.classList && el.classList.contains('omk'))) return; document.removeEventListener('pointerdown', raus, true); if (this._oMenue === g) zu(); };
      document.addEventListener('pointerdown', raus, true);
    }, 0);
    return m;
  },
  _ordnerUnter(pt, el) {
    const os = [...this._el.nav.querySelectorAll(':scope > .ogr')].filter((o) => o !== el && !o.contains(el));
    const eig = el.closest('.ogr');
    return [...os, ...(eig && eig !== el ? [eig] : [])].find((o) => { const r = o.querySelector(':scope > .ordner').getBoundingClientRect(); const lr = o.querySelector('.oleer'); const unten = lr && !o.classList.contains('zu') ? lr.getBoundingClientRect().bottom : r.bottom; const ty = parseFloat((/translateY\((-?[\d.]+)px/.exec(o.style.transform || '') || [])[1] || 0); return pt.clientY >= r.top - ty && pt.clientY <= unten - ty && pt.clientX >= r.left - 20 && pt.clientX <= r.right + 20; }) || null;
  },
  _listenAendern(liste, map, weg) {
    this._ordUmbenennen(map);
    this._listenSpeichern([...new Set(liste)], weg);
    this._aufgaben().filter((x) => !x.k.startsWith('g:') && map[x.k]).forEach((x) => this._speichern(x.it, { ...x.m, l: map[x.k] }));
    if (map[this._sicht]) this._sichtHalten(map[this._sicht]);
    this._zeichnen();
  },
  // Eine eben angelegte oder umbenannte Liste ist erst nach der Antwort von HA in der Listenliste; bis dahin (höchstens
  // 8 s) bleibt die Ansicht trotzdem auf ihr, statt auf „Mein Tag“ zurückzufallen.
  _sichtHalten(s) { this._sicht = s; this._halten = { s, bis: Date.now() + 8000 }; setTimeout(() => this._zeichnen(), 8100); },
  /** Mehrere Listen in eine neue Gruppe, ohne Listen bleibt sie leer */
  _gruppeAnlegen(g, ls) {
    const roh = this._listenRoh(); const map = {}; const belegt = new Set();
    ls.forEach((l) => { let n = `${g} / ${this._kurz(l)}`; if (belegt.has(n)) n = `${n} (${this._gruppe(l) || 'neu'})`; belegt.add(n); map[l] = n; });
    this._listenAendern([...roh.filter((l) => !map[l]), ...(ls.length ? ls.map((l) => map[l]) : [`${g} / `])], map);
  },
  _listeVerschieben(l, g, kurz) {
    const listen = this._listen(); if (!listen.includes(l)) return;
    const k = kurz || this._kurz(l);
    let neu = g ? `${g} / ${k}` : k;
    if (neu === l) return;
    if (listen.includes(neu)) neu = g ? `${neu} (${this._gruppe(l) || 'neu'})` : `${neu} (${this._gruppe(l)})`;
    const roh = this._listenRoh(); const alt = roh.indexOf(l); const rest = roh.filter((x) => x !== l);
    const letzte = rest.map((x) => this._gruppe(x)).lastIndexOf(g || this._gruppe(l));
    const pos = g ? (letzte < 0 ? alt : letzte + 1) : Math.max(alt, letzte + 1);
    rest.splice(pos, 0, neu);
    if (g) { let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; } if (zl.includes(g)) fueMerk('fue-listen-zu', JSON.stringify(zl.filter((x) => x !== g))); }
    this._listenAendern(rest, { [l]: neu });
  },
  _gruppeSort(g, keys) {
    const ls = this._listenRoh(); let drin = false;
    const neu = ls.flatMap((x) => { if (this._gruppe(x) !== g) return [x]; if (drin) return []; drin = true; return keys; });
    this._listenSpeichern(neu);
  },
  _neueGruppe() { this._grpDialog({ art: 'neu' }); },
  _grpDialog(d) {
    this._grpDlg = d; this._grpEl = null; this._sel = null; if (this._ekSicht()) this._sicht = 'Mein Tag'; this._neuOffen = false; this._listMenue = false;
    this._menue.fachZu();
    this._zeichnen();
  },
  _grpDialogEl(listen) {
    const d = this._grpDlg;
    if (this._grpEl && this._grpEl._d === d) return this._grpEl;
    const seite = { 'hh-': '_hhSeite', 'st-': '_stSeite', 'ei-': '_einSeite' }[d.art.slice(0, 3)];
    if (seite) { this._grpEl = this[seite](d); return this._grpEl; }
    const zu = () => { this._grpDlg = null; this._grpEl = null; this._zeichnen(); };
    const sauber = (v) => v.trim().replace(/ \/ /g, ' ');
    const gruppen = this._gruppen();
    const box = document.createElement('div'); box.className = 'nl'; box._d = d;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = d.art === 'um' ? 'Gruppe umbenennen' : 'Neue Gruppe';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.setAttribute('aria-label', 'Abbrechen'); x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x); box.appendChild(kopf);
    const feld = (ph, wert) => {
      const r = document.createElement('div'); r.className = 'add nlf';
      const i = fueGross(document.createElement('input')); i.placeholder = ph; i.value = wert || '';
      const ew = fueEmojiWahl(i, () => pruef());
      r.append(ew.knopf, i); box.append(r, ew.raster);
      i.addEventListener('input', () => pruef()); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') zu(); });
      i._wert = ew.wert; return i;
    };
    const ig = feld('Name der Gruppe', d.art === 'um' ? d.g : '');
    const mit = new Set();
    if (d.art === 'neu' && listen.length) {
      const w = document.createElement('div'); w.className = 'mit grw'; w.appendChild(fueText('span', 'lbl', 'Bestehende Listen aufnehmen'));
      listen.forEach((l) => {
        const c = document.createElement('span'); c.className = 'pp'; fueTaste(c, 'button');
        const ja = fueSym('mdi:check'); ja.classList.add('ja'); const nein = fueListenSym(this._kurz(l), 'mdi:format-list-bulleted', 18); nein.classList.add('nein');
        c.append(ja, nein, document.createTextNode([this._gruppe(l), this._kurz(l)].filter(Boolean).map(fueOhneEmoji).join(' / ')));
        c.addEventListener('mousedown', (e) => e.preventDefault());
        c.addEventListener('click', () => { if (!mit.delete(l)) mit.add(l); c.classList.toggle('an', mit.has(l)); });
        w.appendChild(c);
      });
      box.appendChild(w);
    }
    const hin = document.createElement('div'); hin.className = 'nlh';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = d.art === 'um' ? 'Speichern' : 'Anlegen';
    const grundText = d.art === 'um' ? 'Alle Listen der Gruppe ziehen mit um.' : d.art === 'liste' ? `„${fueOhneEmoji(fueListeT(this._kurz(d.l)))}“ kommt in die neue Gruppe.` : 'Du kannst die Gruppe auch leer anlegen und Listen später im Menü hineinziehen.';
    const pruef = () => {
      const g = sauber(ig._wert());
      let f = '';
      if (g && g !== d.g && gruppen.includes(g)) f = `Die Gruppe „${fueOhneEmoji(g)}“ gibt es schon.`;
      else if (g && (g === 'Mein Tag' || g === 'Einkauf' || g === 'Statistik')) f = 'Dieser Name ist reserviert.';
      hin.textContent = f || grundText; hin.style.color = f ? 'var(--error-color,#db4437)' : '';
      ok.disabled = !!f || !ig.value.trim() || (d.art === 'um' && g === d.g);
    };
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const g = sauber(ig._wert());
      this._grpDlg = null; this._grpEl = null;
      let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; }
      fueMerk('fue-listen-zu', JSON.stringify(zl.filter((y) => y !== g && y !== d.g)));
      if (d.art === 'um') {
        const map = {}; listen.filter((l) => this._gruppe(l) === d.g).forEach((l) => { map[l] = `${g} / ${this._kurz(l)}`; });
        this._listenAendern(this._listenRoh().map((l) => map[l] || (l === `${d.g} / ` ? `${g} / ` : l)), map, d.g); return;
      }
      if (d.art === 'liste') { this._listeVerschieben(d.l, g); return; }
      this._gruppeAnlegen(g, listen.filter((l) => mit.has(l)));
      if (matchMedia('(max-width:720px)').matches) this._menue.auf();
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef(); setTimeout(() => { ig.focus(); if (d.art === 'um') ig.select(); }, 0);
    this._grpEl = box;
    return box;
  },
  /** Gruppe als Chips, für „Neue Liste“ und „Liste bearbeiten“ */
  _gruppenWahl(gewaehlt, waehlen) {
    const w = document.createElement('div'); w.className = 'mit grw'; w.appendChild(fueText('span', 'lbl', 'Gruppe'));
    [null, ...this._gruppen()].forEach((g) => {
      const c = document.createElement('span'); c.className = 'pp' + (g === gewaehlt ? ' an' : ''); fueTaste(c, 'button');
      const ja = fueSym('mdi:check'); ja.classList.add('ja'); c.appendChild(ja);
      if (g) { const nein = fueListenSym(g, 'mdi:folder-outline', 18); nein.classList.add('nein'); c.appendChild(nein); }
      c.appendChild(document.createTextNode(g ? fueOhneEmoji(g) : 'Keine'));
      c.addEventListener('mousedown', (e) => e.preventDefault());
      c.addEventListener('click', () => { waehlen(g); w.querySelectorAll('.pp').forEach((y) => y.classList.toggle('an', y === c)); });
      w.appendChild(c);
    });
    return w;
  },
  _gruppe(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(0, i) : null; },
  _neuListe(listen, offen) {
    if (!offen) {
      const n = document.createElement('div'); n.className = 'li neu' + (this._neuOffen ? ' an' : '');
      const ic = document.createElement('ha-icon'); ic.setAttribute('icon', 'mdi:plus');
      const t = document.createElement('span'); t.textContent = 'Neue Liste';
      const ng = document.createElement('button'); ng.className = 'ng'; ng.title = 'Neue Gruppe'; ng.setAttribute('aria-label', 'Neue Gruppe');
      ng.innerHTML = '<ha-icon icon="mdi:folder-plus-outline"></ha-icon>';
      ng.addEventListener('click', (ev) => { ev.stopPropagation(); this._neueGruppe(); });
      n.append(ic, t, ng);
      n.addEventListener('click', () => { this._grpDlg = null; if (this._neuOffen) return; this._neuVon = this._sicht; this._neuOffen = true; this._sel = null; if (this._ekSicht()) this._sicht = 'Mein Tag'; this._zeichnen(); });
      return n;
    }
    const zu = () => { this._neuOffen = false; this._neuName = ''; this._neuGruppe = null; this._neuMit = new Set(); this._neuHh = null; if (this._neuVon) this._sicht = this._neuVon; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl';
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = 'Neue Liste';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Abbrechen'; x.setAttribute('aria-label', 'Abbrechen');
    x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x);
    const r = document.createElement('div'); r.className = 'add nlf';
    const ni = fueGross(document.createElement('input')); ni.placeholder = 'Name der Liste'; ni.value = this._neuName || '';
    const nEw = fueEmojiWahl(ni, () => { this._neuName = nEw.wert(); pruef(); });
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = 'Anlegen';
    const hin = document.createElement('div'); hin.className = 'nlh'; hin.style.color = 'var(--m-err)';
    const pruef = () => { const v = nEw.wert().trim(); const doppelt = this._neuMit.size > 0 && this._gAlle().some((l) => l.n === v);
      hin.textContent = doppelt ? `Eine geteilte Liste „${fueOhneEmoji(v)}“ gibt es schon.` : ''; ok.disabled = doppelt || !ni.value.trim() || v === 'Mein Tag' || v === 'Einkauf' || v === 'Statistik'; };
    ni.addEventListener('input', () => { this._neuName = nEw.wert(); pruef(); });
    const anlegen = () => {
      const n = nEw.wert().trim(); const mit = [...this._neuMit]; const hh = this._neuHh; const ich = this._person(); const gruppe = mit.length || hh ? null : this._neuGruppe;
      pruef(); if (ok.disabled) return;
      this._neuOffen = false; this._neuName = ''; this._neuGruppe = null; this._neuMit = new Set(); this._neuHh = null; this._sel = null;
      const gAlle = this._gAlle();
      if (mit.length && this._gEnt) {
        if (!gAlle.some((l) => l.n === n)) { this._gNeuBis = Date.now() + 4000; this._gListenSpeichern([...gAlle, { n, p: [ich, ...mit] }]); }
        this._sicht = 'g:' + n;
      } else {
        const voll = gruppe ? `${gruppe} / ${n.replace(/ \/ /g, ' ')}` : n;
        if (!listen.includes(voll)) this._listenSpeichern([...this._listenRoh(), voll]);
        this._sichtHalten(voll);
      }
      if (hh) this._grpDialog({ art: 'hh-einladen', h: hh === 'neu' ? undefined : (this._hh() || []).find((x) => x.id === hh), l: n, geteilt: !!(mit.length && this._gEnt), neu: true });
      else this._zeichnen();
    };
    ok.addEventListener('click', anlegen);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') anlegen(); if (e.key === 'Escape') zu(); });
    setTimeout(() => ni.focus(), 0);
    r.append(nEw.knopf, ni); box.append(kopf, r, nEw.raster);
    const grw = this._gruppen().length ? this._gruppenWahl(this._neuGruppe || null, (g) => { this._neuGruppe = g; }) : null;
    if (grw) box.appendChild(grw);
    const andere = this._bewohner().filter((y) => y !== this._person());
    const zeilen = this._gEnt ? [...this._teilPersonen(andere, this._neuMit), ...this._hhNeueListe()] : [];
    if (zeilen.length) {
      const namen = () => [...[...this._neuMit].map((p) => this._teilName(p)), ...(!this._neuHh ? [] : this._neuHh === 'neu' ? [this._teilEinem()] : (this._hh() || []).filter((x) => x.id === this._neuHh).map((x) => this._hhName(x)))];
      const text = () => { ok.textContent = !this._neuHh ? 'Anlegen' : this._neuHh === 'neu' ? 'Anlegen und einladen' : 'Anlegen und anbieten'; if (grw) { const aus = this._neuMit.size > 0 || !!this._neuHh; grw.classList.toggle('aus', aus); grw.inert = aus; } pruef(); };
      box.appendChild(this._teilKasten(zeilen, () => this._teilStand(namen(), false), text)); text();
    }
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef();
    return box;
  },
  // Liste bearbeiten: eigene Seite wie „Neue Liste“ – Name mit Emoji, Gruppe als Chips (eigene Listen), Teilen (geteilte
  // Listen), Löschen mit Rückfrage. Löschen nimmt alle Aufgaben der Liste mit (sonst taucht sie über erledigte wieder auf).
  _listeBearbeiten(listen, gl) {
    const sicht = this._sicht;
    if (this._leEl && this._leEl._s === sicht) return this._leEl;
    const gIst = sicht.startsWith('g:');
    const gAlle = this._gAlle();
    const gL = gIst ? gl.find((l) => 'g:' + l.n === sicht) : null;
    const roh = gIst ? this._titel(sicht) : this._kurz(sicht); const titel = fueListeT(roh);
    const sauber = (v) => v.trim().replace(/ \/ /g, ' ');
    const zu = () => { this._listMenue = null; this._leEl = null; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl le'; box._s = sicht;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = 'Liste bearbeiten';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen');
    x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x);
    const r = document.createElement('div'); r.className = 'add nlf';
    const ni = fueGross(document.createElement('input')); ni.placeholder = 'Name der Liste'; ni.value = titel;
    const ew = fueEmojiWahl(ni, () => pruef());
    r.append(ew.knopf, ni); box.append(kopf, r, ew.raster);
    let gruppe = gIst ? null : this._gruppe(sicht);
    // teilen: Personen, mit denen eine eigene Liste geteilt werden soll; gew: Personen einer geteilten Liste
    const teilen = new Set(); let gew = null; let vorher = []; let zeilen = []; let grw = null;
    if (!gIst) {
      const w = this._gruppenWahl(gruppe, (g) => { gruppe = g; pruef(); });
      const ng = document.createElement('span'); ng.className = 'pp gneu'; fueTaste(ng, 'button'); ng.append(fueSym('mdi:plus'), document.createTextNode('Neue Gruppe'));
      ng.addEventListener('click', () => { this._listMenue = null; this._leEl = null; this._grpDialog({ art: 'liste', l: sicht }); });
      w.appendChild(ng); box.appendChild(w);
      // Eigene Liste teilen: Beim Speichern zieht sie mit allen Aufgaben in die geteilte To-do-Liste um. Geteilte Listen
      // stehen in keiner Gruppe, darum ist die Zeile dann gesperrt.
      const andere = this._bewohner().filter((y) => y !== this._person());
      if (this._gEnt && fueApp(this._hass).a.share) zeilen = this._teilPersonen(andere, teilen);
      grw = w;
    }
    if (gL) {
      const ich = this._person();
      vorher = (gL.p || []).filter((y) => y !== ich); gew = new Set(vorher);
      zeilen = this._teilPersonen(this._bewohner().filter((y) => y !== ich), gew);
    }
    const hh = gIst && !gL ? null : this._hhTeilen(sicht, gL, () => !ok.disabled);
    if (hh) zeilen.push(...hh.zeilen);
    if (zeilen.length) {
      const namen = () => [...[...(gew || teilen)].map((p) => this._teilName(p)), ...(hh && hh.h && !hh.ab() ? this._hhNamen(hh.h, gL) : [])];
      const kasten = this._teilKasten(zeilen, () => this._teilStand(namen(), gIst && !(hh && hh.ab()) && gew.size === vorher.length && vorher.every((y) => gew.has(y))), () => {
        if (grw) { grw.classList.toggle('aus', teilen.size > 0); grw.inert = teilen.size > 0; }
        pruef();
      });
      box.appendChild(kasten); box._hhMalen = kasten.malen;
    }
    // Immer im neuesten Stand: Solange die Seite offen ist, können andere Aufgaben eintragen oder verschieben
    let teil; let anzahl;
    const zaehlen = () => {
      teil = this._aufgaben().filter((y) => y.k === sicht);
      const offen = teil.filter((y) => y.it.status === 'needs_action').length; const fertig = teil.length - offen;
      anzahl = [offen ? `${offen} offenen` : '', fertig ? `${fertig} erledigten` : ''].filter(Boolean).join(' und ') + (teil.length === 1 ? ' Aufgabe' : ' Aufgaben');
      return teil.map((y) => y.it.uid + y.it.status).sort().join();
    };
    zaehlen();
    const hin = document.createElement('div'); hin.className = 'nlh';
    const los = document.createElement('button'); los.className = 'nlb rot';
    const losT = document.createElement('span'); losT.textContent = 'Löschen'; los.append(fueSym('mdi:trash-can-outline'), losT);
    const sp = document.createElement('span'); sp.className = 'sp';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = 'Speichern';
    const fehler = 'var(--m-err)';
    // Geteilte Liste ohne weitere Personen: Sie wird wieder eine eigene (ab share 2, davor nur mit sich selbst geteilt)
    const hhAb = () => !!hh && hh.ab(); const hhBleibt = () => !!hh && !!hh.h && !hh.ab();
    const allein = () => !!gew && !gew.size && !hhBleibt() && (!gL.h || !!hh) && fueApp(this._hass).a.share >= 2;
    const wechsel = () => !!gew && (hhAb() || allein() || gew.size !== vorher.length || vorher.some((y) => !gew.has(y)));
    const sehen = (ps) => {
      const namen = ps.map((y) => this._hass.states[y]?.attributes.friendly_name || y);
      return namen.length > 1 ? `${namen.slice(0, -1).join(', ')} und ${namen[namen.length - 1]} sehen` : `${namen[0]} sieht`;
    };
    const zurueck = () => [hhAb() ? `Das Teilen mit ${this._hhName(hh.h, gL)} endet. Ihr behaltet beide eure Kopie.` : '', vorher.length ? `${sehen(vorher)} diese Liste nach dem Speichern nicht mehr.` : hhAb() ? '' : 'Diese Liste siehst nur du.',
      teil.length ? `Die Liste zieht mit ${anzahl} zu deinen eigenen Listen um.` : 'Die Liste kommt zu deinen eigenen Listen.'].filter(Boolean).flatMap((s) => [fueText('span', '', s), ' ']);
    const umzug = () => {
      const wer = sehen([...teilen]);
      // Je Satz ein eigener Text, so werden sie einzeln übersetzt
      return [`${wer} nach dem Speichern alles in dieser Liste${teil.length ? ', auch Notizen und Dateien' : ''}.`,
        teil.length ? `Die Liste zieht mit ${anzahl} zu den geteilten Listen um.` : '',
        gruppe ? 'Geteilte Listen stehen in keiner Gruppe.' : ''].filter(Boolean).flatMap((s) => [fueText('span', '', s), ' ']);
    };
    const pruef = () => {
      const wert = ew.wert().trim() === titel ? roh : ew.wert().trim();
      const kurz = sauber(wert);
      const neu = gIst ? wert : (gruppe ? `${gruppe} / ${kurz}` : kurz);
      const alt = gIst ? this._titel(sicht) : sicht;
      let f = '';
      if (kurz && (kurz === 'Mein Tag' || kurz === 'Einkauf' || kurz === 'Statistik')) f = 'Dieser Name ist reserviert.';
      else if (kurz && neu !== alt && (gIst ? gAlle.some((l) => l.n === neu) : listen.includes(neu))) f = `Eine Liste „${fueOhneEmoji(kurz)}“ gibt es ${gruppe ? `in „${fueOhneEmoji(gruppe)}“ ` : ''}schon.`;
      else if (teilen.size && gAlle.some((l) => l.n === kurz)) f = `Eine geteilte Liste „${fueOhneEmoji(kurz)}“ gibt es schon.`;
      else if (allein() && listen.includes(kurz)) f = `Eine Liste „${fueOhneEmoji(kurz)}“ gibt es schon.`;
      if (!los.classList.contains('an')) { hin.replaceChildren(...(f ? [f] : teilen.size ? umzug() : allein() ? zurueck() : hhAb() ? [`Das Teilen mit ${this._hhName(hh.h, gL)} endet. Ihr behaltet beide eure Kopie.`] : [])); hin.style.color = f ? fehler : ''; }
      ok.disabled = !!f || !kurz || (!ni.value.trim() && !!fueEmoji(titel).rest) || (neu === alt && !teilen.size && !wechsel());
      box._neu = neu; box._kurz = kurz;
    };
    ni.addEventListener('input', pruef);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') zu(); });
    los.addEventListener('click', () => {
      const stand = zaehlen();
      // Seit der Rückfrage etwas dazugekommen oder verschoben: mit der neuen Zahl noch einmal fragen
      if (!los.classList.contains('an') || los._stand !== stand) {
        los._stand = stand; los.classList.add('an'); losT.textContent = 'Sicher?'; fueHaptik('warning');
        hin.textContent = teil.length ? `Löscht „${fueOhneEmoji(titel)}“ mit ${anzahl}. Das lässt sich nicht rückgängig machen.` : `Löscht die leere Liste „${fueOhneEmoji(titel)}“.`;
        if (hh && hh.h) hin.replaceChildren(fueText('span', '', hin.textContent), ' ', fueText('span', '', `Bei ${this._hhName(hh.h, gL)} bleibt sie.`));
        hin.style.color = fehler;
        clearTimeout(los._t); los._t = setTimeout(() => { los.classList.remove('an'); losT.textContent = 'Löschen'; pruef(); }, 3000);
        return;
      }
      clearTimeout(los._t); fueHaptik('success');
      this._listMenue = null; this._leEl = null;
      if (gIst) this._gListenSpeichern(gAlle.filter((l) => l.n !== gL.n));
      else this._listenSpeichern(listen.filter((l) => l !== sicht));
      teil.forEach((y) => this._svc('todo', 'remove_item', { entity_id: y.e, item: y.it.uid }));
      this._ordUmbenennen({ [sicht]: null });
      this._sicht = 'Mein Tag'; this._sel = null;
      this._zeichnen();
    });
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const neu = box._neu; const alt = gIst ? gL.n : sicht; zaehlen();
      if (teilen.size) { this._listeUmziehen(box, sicht, 'g:' + box._kurz, 'share_list', { list: sicht, name: box._kurz, persons: [...teilen] }); return; }
      if (allein()) { this._listeUmziehen(box, sicht, box._kurz, 'unshare_list', { list: gL.n, name: box._kurz }); return; }
      if (hhAb() && !box._hhWeg) {
        // Erst das Teilen beenden, dann wie sonst speichern
        box.inert = true;
        this._hhRuf('leave_household_list', { list: gL.n }).then(() => { box._hhWeg = true; box.inert = false; ok.click(); }, (e) => { box.inert = false; fueOffline.hinweis(this._hhFehler(e), 6000); });
        return;
      }
      this._listMenue = null; this._leEl = null;
      if (gIst) {
        // Wer die Personen ändert, steht vorn (die Integration nennt ihn im Push an neue Personen)
        const p = wechsel() ? [this._person(), ...gew] : gL.p;
        this._gListenSpeichern(gAlle.map((l) => (l.n === gL.n ? { ...l, n: neu, p, ...(box._hhWeg ? { h: undefined } : {}) } : l)));
        if (neu !== alt) teil.forEach((y) => this._speichern(y.it, { ...y.m, l: neu }));
        this._ordUmbenennen({ [sicht]: 'g:' + neu });
        this._gNeuBis = Date.now() + 4000; this._sicht = 'g:' + neu; this._zeichnen();
      } else if ((gruppe || null) !== (this._gruppe(sicht) || null)) this._listeVerschieben(sicht, gruppe, box._kurz);
      else this._listenAendern(listen.map((l) => (l === sicht ? neu : l)), { [sicht]: neu });
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(los, sp, ab, ok);
    box.append(hin, knoepfe);
    pruef();
    this._leEl = box;
    return box;
  },
  /** Link aus dem Push „… teilt … mit dir“: ?liste=Garten öffnet die geteilte Liste. Danach verschwindet die Angabe aus der
   *  Adresse. Der gemerkte Stand kennt die Liste oft noch nicht, darum bleibt die Ansicht kurz auf ihr stehen (_gNeuBis). */
  _listenLink() {
    const q = new URLSearchParams(location.search); const n = q.get('liste'); const ek = q.has('einkauf'); q.delete('liste'); q.delete('einkauf');
    try { history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '') + location.hash); } catch (e) { /* Adresse bleibt */ }
    if (ek) { this._drueberZu(); this._sicht = 'Einkauf'; this._sel = null; this._zeichnen(); return; }
    if (!n) return;
    this._drueberZu(); this._sicht = 'g:' + n; this._sel = null; this._gNeuBis = Date.now() + 8000;
    this._zeichnen();
  },
  // Den Umzug macht die Integration am Stück (moving.py): Sie kennt die neuen Kennungen und passt „Wartet auf“ mit an.
  // Bis sie fertig ist, bleibt die Seite gesperrt stehen, auch wenn die eigene Liste schon weg ist.
  _listeUmziehen(box, sicht, ziel, dienst, daten) {
    if (fueOffline.netz() && fueOffline.wartend()) { fueOffline.hinweis('Letzte Änderungen werden noch gespeichert, gleich noch einmal versuchen', 5000); fueOffline.leeren(); return; }
    const ok = box.querySelector('.nlb.an:not(.rot)');
    box.inert = true; ok.textContent = 'Zieht um'; ok.disabled = true;
    this._halten = { s: sicht, bis: Infinity }; this._gNeuBis = Infinity;
    const fertig = () => { this._halten = null; this._gNeuBis = Date.now() + 4000; };
    this._hhRuf(dienst, daten).then(() => {
      fertig(); fueHaptik('success'); this._ordUmbenennen({ [sicht]: ziel });
      if (this._leEl === box) { this._listMenue = null; this._leEl = null; }
      if (this._sicht === sicht) { if (ziel.startsWith('g:')) this._sicht = ziel; else this._sichtHalten(ziel); }
    }, (e) => {
      fertig(); fueOffline.hinweis(this._hhFehler(e), 6000);
      box.inert = false; ok.textContent = 'Speichern'; ok.disabled = false;
    }).finally(() => { this._zeichnen(); setTimeout(() => { if (this._leEl !== box) fueOffline.wechseln(); }, 0); });
  },
};
