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
  /** kinder: Namen eigener Listen und Einträge geteilter ({n, p}); die baut geteiltEl */
  _ordner(g, kinder, offen, eintrag, geteiltEl) {
    const w = document.createElement('div'); w.className = 'ogr sort' + (offen ? '' : ' zu'); w.dataset.key = 'grp:' + g; w.dataset.g = g;
    const k = document.createElement('div'); k.className = 'li ordner';
    const s = document.createElement('span'); s.textContent = fueOhneEmoji(g);
    const z = document.createElement('i'); const n = kinder.reduce((a, x) => a + this._zaehl(x.n ? 'g:' + x.n : x), 0); z.textContent = n || '';
    const mk = document.createElement('button'); mk.className = 'omk' + (this._oMenue === g ? ' an' : ''); mk.title = 'Gruppe bearbeiten'; mk.setAttribute('aria-label', 'Gruppe bearbeiten'); mk.innerHTML = '<ha-icon icon="mdi:dots-horizontal"></ha-icon>';
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-down');
    k.append(fueOrdnerEl(g), s, pf, mk, z);
    const kids = document.createElement('div'); kids.className = 'okids';
    kinder.forEach((x) => {
      if (x.n) { kids.appendChild(geteiltEl(x)); return; }
      const e = eintrag(x, 'mdi:format-list-bulleted', this._zaehl(x)); e.classList.add('sort'); e.dataset.key = x;
      const em = fueEmoji(this._kurz(x)); let i2;
      if (em.e) i2 = fueEmoEl(em.e); else { i2 = document.createElement('ha-icon'); i2.setAttribute('icon', 'mdi:format-list-bulleted'); e.classList.add('ohne'); }
      e.replaceChild(i2, e.firstChild); e.children[1].textContent = em.e ? em.rest : this._kurz(x);
      kids.appendChild(e);
    });
    if (!kinder.length) {
      // Leere Gruppe: Ablagefeld, ein Tipp darauf legt gleich eine Liste in ihr an
      const leer = fueTaste(document.createElement('div')); leer.className = 'oleer'; leer.append(fueSym('mdi:plus', 16), fueText('span', '', 'Liste anlegen oder hierher ziehen'));
      leer.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._neueListe(g); });
      kids.appendChild(leer);
    }
    if (kinder.length) {
      // Letzte Zeile einer gefüllten Gruppe: gleich eine Liste in ihr anlegen
      const neu = fueTaste(document.createElement('div')); neu.className = 'gneul'; neu.append(fueSym('mdi:plus', 20), fueText('span', '', 'Neue Liste'));
      neu.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._neueListe(g); });
      kids.appendChild(neu);
    }
    if (offen) kids.style.maxHeight = 'none';
    const menue = (ev) => { ev.preventDefault(); ev.stopPropagation(); if (this._zieht) return; this._oMenue = this._oMenue === g ? null : g; this._zeichnen(); };
    mk.addEventListener('click', menue);
    k.addEventListener('contextmenu', menue);
    k.addEventListener('click', () => {
      if (this._gezogenBis > Date.now()) return;
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const jetztZu = !w.classList.contains('zu');
      fueMerk('fue-listen-zu', JSON.stringify(jetztZu ? [...zu.filter((x) => x !== g), g] : zu.filter((x) => x !== g)));
      if (jetztZu && this._oMenue === g) { this._oMenue = null; w.querySelector('.omen')?.remove(); mk.classList.remove('an'); }
      const hoch = kids.scrollHeight;
      if (jetztZu) { kids.style.maxHeight = hoch + 'px'; void kids.offsetHeight; w.classList.add('zu'); kids.style.maxHeight = '0px'; }
      else { kids.style.maxHeight = '0px'; void kids.offsetHeight; w.classList.remove('zu'); kids.style.maxHeight = hoch + 'px'; setTimeout(() => { if (!w.classList.contains('zu')) kids.style.maxHeight = 'none'; }, 260); }
      fueHaptik('light');
    });
    w.append(k);
    if (this._oMenue === g) w.appendChild(this._ordnerMenue(g, kinder.filter((x) => !x.n), kinder.some((x) => x.n)));
    w.append(kids);
    return w;
  },
  /** kinder: die eigenen Listen darin; mitGeteilten: Es stehen auch geteilte darin, sie bleiben beim Löschen erhalten */
  _ordnerMenue(g, kinder, mitGeteilten) {
    const m = document.createElement('div'); m.className = 'omen';
    const knopf = (icon, text, f, rot) => { const b = document.createElement('button'); if (rot) b.className = 'rot'; b.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span></span>`; b.querySelector('span').textContent = text; b.addEventListener('click', (ev) => { ev.stopPropagation(); f(b); }); return b; };
    const listen = this._listen();
    const zu = () => { this._oMenue = null; this._zeichnen(); };
    const um = knopf('mdi:pencil-outline', 'Umbenennen', () => { this._oMenue = null; this._grpDialog({ art: 'um', g }); });
    const auf = knopf('mdi:folder-remove-outline', 'Gruppe auflösen', () => {
      const map = {}; const belegt = new Set(listen.filter((l) => !kinder.includes(l)));
      kinder.forEach((x) => { let v = this._kurz(x); if (belegt.has(v)) v = `${v} (${g})`; belegt.add(v); map[x] = v; });
      this._oMenue = null; this._listenAendern(this._listenRoh().filter((l) => this._gVon(l) === null || this._gruppe(l) !== g).map((l) => map[l] || l), map, g);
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
        sp.textContent = !kinder.length ? (mitGeteilten ? 'Sicher? Geteilte Listen bleiben' : 'Sicher?') : `Sicher? Löscht ${kinder.length} Liste${kinder.length === 1 ? '' : 'n'}${alle.length ? ` und ${alle.length} erledigte Aufgabe${alle.length === 1 ? '' : 'n'}` : ''}`; return; }
      clearTimeout(b._t); this._oMenue = null;
      if (kinder.includes(this._sicht)) this._sicht = 'Mein Tag';
      this._ordUmbenennen(Object.fromEntries(kinder.map((x) => [x, null])));
      this._listenSpeichern(this._listenRoh().filter((l) => this._gruppe(l) !== g), g);
      alle.forEach((x) => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
      this._zeichnen();
    }, true);
    m.append(...(kinder.length || mitGeteilten ? [um, auf, weg] : [um, weg]));
    setTimeout(() => {
      const raus = (ev) => { if (ev.composedPath().includes(m) || ev.composedPath().some((el) => el.classList && el.classList.contains('omk'))) return; document.removeEventListener('pointerdown', raus, true); if (this._oMenue === g) zu(); };
      document.addEventListener('pointerdown', raus, true);
    }, 0);
    return m;
  },
  /** Wo die Gruppen liegen, wenn eine Liste aufgenommen wird: Kopfzeile, bei einer leeren offenen samt Ablagefeld. Am Rand
   *  bleiben 10px frei, damit man eine Liste auch zwischen zwei Gruppen legen kann. Nicht für die eigene Gruppe von el. */
  _ordnerOrte(el) {
    const orte = new Map(); if (el.classList.contains('ogr')) return orte;
    this._el.nav.querySelectorAll('.ogr').forEach((o) => {
      if (o.contains(el)) return;
      const r = o.querySelector(':scope > .ordner').getBoundingClientRect(); const leer = !o.classList.contains('zu') && o.querySelector('.oleer');
      orte.set(o, { oben: r.top + 10, unten: (leer ? leer.getBoundingClientRect().bottom : r.bottom) - 10, links: r.left - 20, rechts: r.right + 20 });
    });
    return orte;
  },
  _ordnerUnter(pt, mitte, orte) {
    const e = [...orte].find(([, o]) => mitte >= o.oben && mitte <= o.unten && pt.clientX >= o.links && pt.clientX <= o.rechts);
    return e ? e[0] : null;
  },
  _listenAendern(liste, map, weg) {
    const um = this._aufgaben().filter((x) => !x.k.startsWith('g:') && map[x.k]); // vor dem Umbenennen, Aufgaben ohne Liste hängen an der Standardliste
    this._ordUmbenennen(map);
    this._listenSpeichern([...new Set(liste)], weg);
    um.forEach((x) => this._speichern(x.it, { ...x.m, l: map[x.k] }, {}, { still: 1 }));
    if (map[this._sicht]) this._sichtHalten(map[this._sicht]);
    this._zeichnen();
  },
  // Eine eben angelegte oder umbenannte Liste ist erst nach der Antwort von HA in der Listenliste; bis dahin (höchstens
  // 8 s) bleibt die Ansicht trotzdem auf ihr, statt auf „Mein Tag“ zurückzufallen.
  _sichtHalten(s) { this._sicht = s; this._halten = { s, bis: Date.now() + 8000 }; setTimeout(() => this._zeichnen(), 8100); },
  /** Namen der eigenen Listen, wenn sie zusammen in eine Gruppe kommen: Bei gleichem Namen steht hinter dem zweiten die alte Gruppe */
  _namenDrin(ls) {
    const namen = new Map(); const belegt = new Set();
    ls.filter((l) => !l.startsWith('g:')).forEach((l) => { let n = this._kurz(l); if (belegt.has(n)) n = `${n} (${this._gruppe(l) || 'neu'})`; belegt.add(n); namen.set(l, n); });
    return namen;
  },
  /** Mehrere Listen in eine neue Gruppe, ohne Listen bleibt sie leer */
  _gruppeAnlegen(g, ls) {
    const roh = this._listenRoh(); const map = {}; const namen = this._namenDrin(ls);
    ls.forEach((l) => { map[l] = l.startsWith('g:') ? this._gZeile(g, l.slice(2)) : `${g} / ${namen.get(l)}`; });
    this._listenAendern([...roh.filter((l) => !map[l] && !map['g:' + this._gVon(l)]), ...(ls.length ? ls.map((l) => map[l]) : [`${g} / `])], map);
  },
  /** Geteilte Listen in eigene Gruppen: erst, wenn die Integration sie im Merker kennt (nach dem Neustart) */
  _gInGruppen() { const app = fueApp(this._hass); return !!app && app.a.share >= 3; },
  /** Geteilte Liste „alt“ steht ab jetzt als „neu“ in der eigenen Gruppe g, ohne g in keiner */
  _gEinordnen(alt, neu, g) {
    if (!this._gInGruppen()) return;
    const roh = this._listenRoh(); const da = roh.findIndex((x) => this._gVon(x) === alt || this._gVon(x) === neu); const vorher = da < 0 ? null : this._gruppe(roh[da]);
    if ((g || null) === vorher && (!vorher || this._gVon(roh[da]) === neu)) return;
    const rest = roh.filter((x) => ![alt, neu].includes(this._gVon(x)));
    if (g) rest.splice(g === vorher ? da : (rest.map((x) => this._gruppe(x)).lastIndexOf(g) + 1 || rest.length), 0, this._gZeile(g, neu));
    this._listenSpeichern(rest);
  },
  _gruppeAufklappen(g) { let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; } if (zl.includes(g)) fueMerk('fue-listen-zu', JSON.stringify(zl.filter((x) => x !== g))); },
  _listeVerschieben(l, g, kurz) {
    if (l.startsWith('g:')) { if (g) this._gruppeAufklappen(g); this._gEinordnen(l.slice(2), l.slice(2), g); this._zeichnen(); return; }
    const listen = this._listen(); if (!listen.includes(l)) return;
    const k = kurz || this._kurz(l);
    let neu = g ? `${g} / ${k}` : k;
    if (neu === l) return;
    if (listen.includes(neu)) neu = g ? `${neu} (${this._gruppe(l) || 'neu'})` : `${neu} (${this._gruppe(l)})`;
    const roh = this._listenRoh(); const alt = roh.indexOf(l); const rest = roh.filter((x) => x !== l);
    const letzte = rest.map((x) => this._gruppe(x)).lastIndexOf(g || this._gruppe(l));
    const pos = g ? (letzte < 0 ? alt : letzte + 1) : Math.max(alt, letzte + 1);
    rest.splice(pos, 0, neu);
    if (g) this._gruppeAufklappen(g);
    this._listenAendern(rest, { [l]: neu });
  },
  _gruppeSort(g, keys) {
    const ls = this._listenRoh(); let drin = false; keys = keys.map((k) => (k.startsWith('g:') ? this._gZeile(g, k.slice(2)) : k));
    keys.push(...ls.filter((x) => this._gruppe(x) === g && !this._leereGruppe(x) && !keys.includes(x))); // was das Menü gerade nicht zeigt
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
    // „Neue Gruppe“ aus „Neue Liste“ (art 'neuliste') führt dorthin zurück
    const zu = () => { this._grpDlg = null; this._grpEl = null; if (d.art === 'neuliste') this._neuOffen = true; this._zeichnen(); };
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
    const wahl = d.art !== 'neu' ? [] : [...listen, ...(this._gInGruppen() ? this._geteilt().map((l) => 'g:' + l.n) : [])];
    const gew = () => wahl.filter((l) => mit.has(l));
    if (wahl.length) box.appendChild(this._listenZeile(wahl, mit, () => pruef()));
    const hin = document.createElement('div'); hin.className = 'nlh';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = d.art === 'um' ? 'Speichern' : 'Anlegen';
    const grundText = d.art === 'um' ? 'Alle Listen der Gruppe ziehen mit um.' : d.art === 'liste' ? `„${fueOhneEmoji(fueListeT(d.l.startsWith('g:') ? d.l.slice(2) : this._kurz(d.l)))}“ kommt in die neue Gruppe.` : d.art === 'neuliste' ? 'Deine neue Liste kommt in diese Gruppe.' : 'Du kannst die Gruppe auch leer anlegen und Listen später im Menü hineinziehen.';
    const pruef = () => {
      const g = sauber(ig._wert());
      let f = '';
      if (g && g !== d.g && gruppen.includes(g)) f = `Die Gruppe „${fueOhneEmoji(g)}“ gibt es schon.`;
      else if (g && (g === 'Mein Tag' || g === 'Einkauf' || g === 'Statistik')) f = 'Dieser Name ist reserviert.';
      hin.textContent = f || (mit.size ? this._umzugText(wahl, gew()) : grundText); hin.style.color = f ? 'var(--error-color,#db4437)' : '';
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
        this._listenAendern(this._listenRoh().map((l) => map[l] || (this._gruppe(l) !== d.g ? l : this._gVon(l) === null ? `${g} / ` : this._gZeile(g, this._gVon(l)))), map, d.g); return;
      }
      if (d.art === 'liste') { this._listeVerschieben(d.l, g); return; }
      if (d.art === 'neuliste') { this._neuGruppe = g; this._neuOffen = true; this._zeichnen(); return; }
      this._gruppeAnlegen(g, gew());
      if (matchMedia('(max-width:720px)').matches) this._menue.auf();
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef(); setTimeout(() => { ig.focus(); if (d.art === 'um') ig.select(); }, 0);
    this._grpEl = box;
    return box;
  },
  /** Name einer Liste ohne Gruppe und Emoji; geteilte stehen als „g:Name“ */
  _nurName(l) { return fueOhneEmoji(fueListeT(l.startsWith('g:') ? l.slice(2) : this._kurz(l))); },
  /** Zeile „Listen“ in „Neue Gruppe“: wahl alle Listen, mit das Set der gewählten. Eine Liste ist nur in einer Gruppe,
   *  deshalb steht an jeder gewählten, woher sie umzieht. Sätze mit Namen entstehen wie in _und gleich in beiden Sprachen. */
  _listenZeile(wahl, mit, neu) {
    const gew = () => wahl.filter((l) => mit.has(l));
    const zeilen = fueWahlZeilen([{ icon: 'mdi:format-list-checkbox', titel: 'Listen', wert: () => (mit.size ? this._und(gew().map((l) => this._nurName(l))) : 'Keine'), tun: (anker) => {
      const st = fueStufen(anker, 'Listen aufnehmen');
      const zeile = (l) => {
        const g = fueOhneEmoji(this._gruppeVon(l) || ''); const gL = l.startsWith('g:') ? this._geteilt().find((x) => x.n === l.slice(2)) : null;
        const bild = fueKreis('mdi:format-list-bulleted'); bild.replaceChildren(fueListenSym(gL ? gL.n : this._kurz(l), gL ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 20));
        const leute = gL ? this._und((gL.p || []).filter((y) => y !== this._person()).map((y) => this._teilName(y))) : '';
        const klein = () => {
          if (!mit.has(l)) return leute ? [fueDe() ? `Geteilt mit ${leute}` : `Shared with ${leute}`] : [];
          const n = this._namenDrin(gew()).get(l); const heisst = n && n !== this._kurz(l) ? fueOhneEmoji(n) : '';
          return [g ? (fueDe() ? `Zieht aus „${g}“ um` : `Moves out of "${g}"`) : leute ? (fueDe() ? `Geteilt mit ${leute}` : `Shared with ${leute}`) : '', heisst ? (fueDe() ? `heißt dann „${heisst}“` : `will be called "${heisst}"`) : ''].filter(Boolean);
        };
        return { bild, name: this._nurName(l), klein, an: () => mit.has(l), tun: () => { if (!mit.delete(l)) mit.add(l); zeilen.malen(); neu(); } };
      };
      const ohne = wahl.filter((l) => !this._gruppeVon(l)); const gs = [...new Set(wahl.map((l) => this._gruppeVon(l)).filter(Boolean))];
      st.seite({ titel: 'Listen aufnehmen', knopf: ['Fertig', st.zu], zeilen: [...(ohne.length && gs.length ? ['Ohne Gruppe'] : []), ...ohne.map(zeile),
        ...gs.flatMap((g) => [fueDe() ? `Schon in „${fueOhneEmoji(g)}“` : `Already in "${fueOhneEmoji(g)}"`, ...wahl.filter((l) => this._gruppeVon(l) === g).map(zeile)])] });
    } }]);
    return zeilen;
  },
  /** Was mit den gewählten Listen passiert, die schon in einer Gruppe sind */
  _umzugText(wahl, gew) {
    const de = fueDe();
    return [...new Set(gew.map((l) => this._gruppeVon(l)).filter(Boolean))].map((g) => {
      const ls = gew.filter((l) => this._gruppeVon(l) === g); const alle = wahl.filter((l) => this._gruppeVon(l) === g).length === ls.length;
      const namen = this._und(ls.map((l) => (de ? `„${this._nurName(l)}“` : `"${this._nurName(l)}"`))); const n = fueOhneEmoji(g); const viele = ls.length > 1;
      return de ? `${namen} ${viele ? 'ziehen' : 'zieht'} aus „${n}“ hierher um.${alle ? ` „${n}“ bleibt leer stehen.` : ''}` : `${namen} ${viele ? 'move' : 'moves'} here from "${n}".${alle ? ` "${n}" stays as an empty group.` : ''}`;
    }).join(' ');
  },
  /** Zeile „Gruppe“ in „Neue Liste“ und „Liste bearbeiten“. d: { g(): die gewählte, setzen(g), neue(): zu „Neue Gruppe“, geteilt() } */
  _gruppenZeile(d) {
    const zu = () => d.geteilt() && !this._gInGruppen();
    return { icon: 'mdi:folder-outline', titel: 'Gruppe', gesperrt: zu, wert: () => (zu() ? 'Für geteilte Listen erst nach dem Neustart von Home Assistant' : d.g() ? fueOhneEmoji(d.g()) : 'Keine'), tun: (anker) => {
      const st = fueStufen(anker, 'Gruppe'); const jetzt = d.g();
      const zeile = (g, bild) => ({ bild, name: g ? fueOhneEmoji(g) : 'Keine', einer: true, an: () => g === jetzt, tun: () => { st.zu(); d.setzen(g); } });
      st.seite({ titel: 'Gruppe', zeilen: [zeile(null, fueKreis('mdi:folder-off-outline')), ...[...new Set([...this._gruppen(), ...(jetzt ? [jetzt] : [])])].map((g) => { const k = fueKreis('mdi:folder-outline'); k.replaceChildren(fueListenSym(g, 'mdi:folder-outline', 20)); return zeile(g, k); }),
        { bild: fueKreis('mdi:folder-plus-outline'), name: 'Neue Gruppe', tun: () => { st.zu(); d.neue(); } }] });
    } };
  },
  _gruppe(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(0, i) : null; },
  /** Die zwei Knöpfe unten im Menü */
  _neuKnoepfe() {
    const w = document.createElement('div'); w.className = 'fkn';
    const knopf = (klasse, icon, text, tun) => {
      const b = document.createElement('button'); b.className = 'fk ' + klasse; b.title = text; b.setAttribute('aria-label', text);
      b.append(fueSym(icon, 20), fueText('span', '', text)); b.addEventListener('click', tun); w.appendChild(b);
    };
    knopf('nli' + (this._neuOffen ? ' an' : ''), 'mdi:plus', 'Neue Liste', () => this._neueListe());
    knopf('ng', 'mdi:folder-plus-outline', 'Neue Gruppe', () => this._neueGruppe());
    return w;
  },
  /** „Neue Liste“ öffnen, mit g gleich in dieser Gruppe */
  _neueListe(g) {
    this._menue.gleichZu(); this._grpDlg = null; if (this._neuOffen && !g) return;
    // Ein angefangener Name bleibt samt seiner Gruppe stehen, sonst beginnt die Seite ohne Gruppe
    if (g || !this._neuName) this._neuGruppe = g || null;
    if (!this._neuOffen) this._neuVon = this._sicht;
    this._neuOffen = true; this._sel = null; if (this._ekSicht()) this._sicht = 'Mein Tag'; this._zeichnen();
  },
  /** Seite „Neue Liste“ */
  _neuListe(listen) {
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
      const ohne = !this._neuMit.size && !this._neuGruppe && fueIstOhne(v);
      hin.textContent = doppelt ? `Eine geteilte Liste „${fueOhneEmoji(v)}“ gibt es schon.` : ohne ? 'Dieser Name ist reserviert.' : ''; ok.disabled = doppelt || ohne || !ni.value.trim() || v === 'Mein Tag' || v === 'Einkauf' || v === 'Statistik'; };
    ni.addEventListener('input', () => { this._neuName = nEw.wert(); pruef(); });
    const anlegen = () => {
      const n = nEw.wert().trim(); const mit = [...this._neuMit]; const hh = this._neuHh; const ich = this._person(); const gruppe = this._neuGruppe;
      pruef(); if (ok.disabled) return;
      this._neuOffen = false; this._neuName = ''; this._neuGruppe = null; this._neuMit = new Set(); this._neuHh = null; this._sel = null;
      const gAlle = this._gAlle();
      if (mit.length && this._gEnt) {
        if (!gAlle.some((l) => l.n === n)) { this._gNeuBis = Date.now() + 4000; this._gListenSpeichern([...gAlle, { n, p: [ich, ...mit] }]); }
        if (gruppe) { this._gruppeAufklappen(gruppe); this._gEinordnen(n, n, gruppe); }
        this._sicht = 'g:' + n;
      } else {
        const voll = gruppe ? `${gruppe} / ${n.replace(/ \/ /g, ' ')}` : n;
        if (!listen.includes(voll)) this._listenSpeichern([...this._listenRoh(), voll]);
        this._sichtHalten(voll);
      }
      const d = { l: mit.length && this._gEnt ? n : this._sicht, geteilt: !!(mit.length && this._gEnt), neu: true };
      if (hh === 'neu') { this._grpDialog({ ...d, art: 'hh-einladen' }); return; }
      this._zeichnen(); const h = hh && (this._hh() || []).find((x) => x.id === hh.id); if (!h) return;
      // Dem verbundenen Haushalt gleich anbieten; klappt es nicht, steht die Seite zum Wiederholen da
      const an = { ...d, h, p: hh.p };
      this._hhAnbieten(an).then(() => { fueHaptik('success'); this._hhGesagt(an); }, (e) => { fueHaptik('warning'); this._grpDialog({ ...an, art: 'hh-einladen' }); fueOffline.hinweis(this._hhFehler(e), 6000); });
    };
    ok.addEventListener('click', anlegen);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') anlegen(); if (e.key === 'Escape') zu(); });
    setTimeout(() => ni.focus(), 0);
    r.append(nEw.knopf, ni); box.append(kopf, r, nEw.raster);
    const andere = this._gEnt ? this._bewohner().filter((y) => y !== this._person()) : [];
    const hhJetzt = () => (this._neuHh && this._neuHh !== 'neu' && (this._hh() || []).find((h) => h.id === this._neuHh.id)) || null;
    const neu = () => { ok.textContent = this._neuHh ? 'Anlegen und einladen' : 'Anlegen'; zeilen.malen(); pruef(); };
    const zeilen = fueWahlZeilen([
      this._gruppenZeile({ g: () => this._neuGruppe || null, setzen: (g) => { this._neuGruppe = g; neu(); }, neue: () => this._grpDialog({ art: 'neuliste' }), geteilt: () => this._neuMit.size > 0 }),
      ...(andere.length || (this._gEnt && this._hh()) ? [this._teilZeile({ wer: andere, gew: this._neuMit, haeuser: (st, eins) => this._hhNeueListe(st, eins, neu), neu,
        wert: () => this._teilStand([...[...this._neuMit].map((p) => this._teilName(p)), ...(this._neuHh === 'neu' ? [this._teilEinem()] : [])], hhJetzt(), hhJetzt() ? this._neuHh.p : []),
        bilder: () => [...[...this._neuMit].map((p) => this._avatar(p)), ...(hhJetzt() ? this._neuHh.p.map((n) => this._avatar(`h.${n}`)) : [])] })] : []),
    ]);
    box.appendChild(zeilen); neu();
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef();
    return box;
  },
  // Liste bearbeiten: eigene Seite wie „Neue Liste“ mit Name, Gruppe und Teilen, dazu Löschen mit Rückfrage. Löschen nimmt alle Aufgaben der Liste mit (sonst taucht sie über erledigte wieder auf).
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
    const gruppeAlt = this._gruppeVon(sicht); let gruppe = gruppeAlt;
    // teilen: Personen, mit denen eine eigene Liste geteilt werden soll (beim Speichern zieht sie mit allen Aufgaben in die
    // geteilte To-do-Liste um); gew: Personen einer geteilten Liste
    const teilen = new Set(); const vorher = gL ? (gL.p || []).filter((y) => y !== this._person()) : []; const gew = gL ? new Set(vorher) : null;
    const andere = this._gEnt && (gL || (!gIst && fueApp(this._hass).a.share)) ? this._bewohner().filter((y) => y !== this._person()) : [];
    const neuGewaehlt = () => { zeilen.malen(); pruef(); };
    // std: eben eingeschaltet, gilt ab dem Speichern
    let std = false; const istStd = () => !gIst && this._std() === sicht; const stdName = () => fueOhneEmoji(fueListeT(this._zeilenName(this._std())));
    const stdDanach = 'Neue Aufgaben ohne Liste kommen danach automatisch in „Ohne Liste“.';
    const hh = gIst && !gL ? null : this._hhTeilen(sicht, gL, () => !ok.disabled, neuGewaehlt);
    const hhDort = () => (hh && hh.h && !hh.ab() ? hh.h : null);
    const zeilen = fueWahlZeilen([
      this._gruppenZeile({ g: () => gruppe, setzen: (g) => { gruppe = g; neuGewaehlt(); }, geteilt: () => gIst || teilen.size > 0,
        neue: () => { this._listMenue = null; this._leEl = null; this._grpDialog({ art: 'liste', l: sicht }); } }),
      ...(andere.length || hh ? [this._teilZeile({ wer: andere, gew: gew || teilen, haeuser: (st, eins) => (hh ? hh.zeilen(st, eins) : []), neu: neuGewaehlt,
        wert: () => { const ps = [...(gew || teilen)]; const w = this._teilStand(ps.map((p) => this._teilName(p)), hhDort(), hhDort() ? this._hhNamen(hh.h, gL) : []); return hh && hh.wartet ? [...(ps.length ? [].concat(w) : []), 'Einladung noch nicht angenommen'] : w; },
        bilder: () => [...(gew || teilen), ...(hhDort() ? this._hhNamen(hh.h, gL).map((n) => `h.${n}`) : [])].map((p) => this._avatar(p)) })] : []),
      ...(gIst ? [] : [{ icon: 'mdi:white-balance-sunny', titel: 'Standardliste', an: () => !teilen.size && (istStd() || std), gesperrt: () => istStd() || teilen.size > 0, tun: (an) => { std = an; neuGewaehlt(); },
        wert: () => (teilen.size ? 'Geht nur bei Listen, die du nicht teilst.' : istStd() ? 'Neue Aufgaben aus „Mein Tag“ landen hier. Zum Ändern den Schalter bei einer anderen Liste einschalten.' : `Neue Aufgaben aus „Mein Tag“ landen hier statt in „${stdName()}“.`) }]),
    ]);
    box.appendChild(zeilen); box._hhMalen = zeilen.malen;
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
        teil.length ? `Die Liste zieht mit ${anzahl} zu den geteilten Listen um.` : '', istStd() ? stdDanach : ''].filter(Boolean).flatMap((s) => [fueText('span', '', s), ' ']);
    };
    // Name als eigene Liste, die Gruppe bleibt
    const eigen = (n) => (gruppe ? `${gruppe} / ${n}` : n);
    const pruef = () => {
      const wert = ew.wert().trim() === titel ? roh : ew.wert().trim();
      const kurz = sauber(wert);
      const neu = gIst ? wert : eigen(kurz);
      const alt = gIst ? this._titel(sicht) : sicht;
      let f = '';
      if (kurz && (kurz === 'Mein Tag' || kurz === 'Einkauf' || kurz === 'Statistik' || (neu !== alt && !gIst && fueIstOhne(neu)))) f = 'Dieser Name ist reserviert.';
      else if (kurz && neu !== alt && (gIst ? gAlle.some((l) => l.n === neu) : listen.includes(neu))) f = `Eine Liste „${fueOhneEmoji(kurz)}“ gibt es ${gruppe && !gIst ? `in „${fueOhneEmoji(gruppe)}“ ` : ''}schon.`;
      else if (teilen.size && gAlle.some((l) => l.n === kurz)) f = `Eine geteilte Liste „${fueOhneEmoji(kurz)}“ gibt es schon.`;
      else if (allein() && listen.includes(eigen(kurz))) f = `Eine Liste „${fueOhneEmoji(kurz)}“ gibt es schon.`;
      if (!los.classList.contains('an')) { hin.replaceChildren(...(f ? [f] : teilen.size ? umzug() : allein() ? zurueck() : hhAb() ? [`Das Teilen mit ${this._hhName(hh.h, gL)} endet. Ihr behaltet beide eure Kopie.`] : [])); hin.style.color = f ? fehler : ''; }
      ok.disabled = !!f || !kurz || (!ni.value.trim() && !!fueEmoji(titel).rest) || (neu === alt && gruppe === gruppeAlt && !teilen.size && !wechsel() && !std);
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
        if (istStd()) {
          hin.prepend(fueText('b', '', 'Das ist deine Standardliste.'), ' ', fueText('span', '', sicht === FUE_OHNE_LISTE ? 'Sie entsteht von selbst wieder, sobald eine Aufgabe ohne Liste dazukommt.' : stdDanach), ' ');
        }
        hin.style.color = fehler;
        clearTimeout(los._t); los._t = setTimeout(() => { los.classList.remove('an'); losT.textContent = 'Löschen'; pruef(); }, istStd() ? 8000 : 3000); // der Hinweis zur Standardliste braucht Zeit zum Lesen
        return;
      }
      clearTimeout(los._t); fueHaptik('success');
      this._listMenue = null; this._leEl = null;
      this._ordUmbenennen({ [sicht]: null }); // vor dem Löschen, solange die Standardliste noch da ist
      if (gIst) this._gListenSpeichern(gAlle.filter((l) => l.n !== gL.n));
      else this._listenSpeichern(this._listenRoh().filter((l) => l !== sicht));
      teil.forEach((y) => this._svc('todo', 'remove_item', { entity_id: y.e, item: y.it.uid }));
      this._sicht = 'Mein Tag'; this._sel = null;
      this._zeichnen();
    });
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const neu = box._neu; const alt = gIst ? gL.n : sicht; zaehlen();
      if (teilen.size) { this._listeUmziehen(box, sicht, 'g:' + box._kurz, 'share_list', { list: sicht, name: box._kurz, persons: [...teilen], ...(this._gInGruppen() ? { group: gruppe || '' } : {}) }); return; }
      if (allein()) { this._listeUmziehen(box, sicht, eigen(box._kurz), 'unshare_list', { list: gL.n, name: eigen(box._kurz) }); return; }
      if (hhAb() && !box._hhWeg) {
        // Erst das Teilen beenden, dann wie sonst speichern
        box.inert = true;
        this._hhRuf('leave_household_list', { list: gL.n }).then(() => { box._hhWeg = true; box.inert = false; ok.click(); }, (e) => { box.inert = false; fueOffline.hinweis(this._hhFehler(e), 6000); });
        return;
      }
      this._listMenue = null; this._leEl = null;
      if (std) this._stdSetzen(sicht); // zieht beim Umbenennen gleich mit um
      if (gIst) {
        // Wer die Personen ändert, steht vorn (die Integration nennt ihn im Push an neue Personen)
        const p = wechsel() ? [this._person(), ...gew] : gL.p;
        this._gListenSpeichern(gAlle.map((l) => (l.n === gL.n ? { ...l, n: neu, p, ...(box._hhWeg ? { h: undefined } : {}) } : l)));
        if (neu !== alt) teil.forEach((y) => this._speichern(y.it, { ...y.m, l: neu }, {}, { still: 1 }));
        if (gruppe && gruppe !== gruppeAlt) this._gruppeAufklappen(gruppe);
        this._gEinordnen(gL.n, neu, gruppe); this._ordUmbenennen({ [sicht]: 'g:' + neu });
        this._gNeuBis = Date.now() + 4000; this._sicht = 'g:' + neu; this._zeichnen();
      } else if ((gruppe || null) !== (this._gruppe(sicht) || null)) this._listeVerschieben(sicht, gruppe, box._kurz);
      else if (neu === alt) this._zeichnen();
      else this._listenAendern(this._listenRoh().map((l) => (l === sicht ? neu : l)), { [sicht]: neu });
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
