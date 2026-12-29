// Aufgaben einer Ansicht sortieren: Knopf „Sortieren“, Auswahl (Handy: Blatt von unten, PC: Feld am Knopf), Marke über
// der Liste. Die eigene Reihenfolge (Ziehen am Griff) bleibt dabei unverändert liegen. Die Wahl gilt je Ansicht und nur für
// die eigene Person: Sie steht in den Nutzerdaten von Home Assistant und als Abbild im Browser (Start, offline).
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_SORT_CSS = `
  .ordz{display:flex;margin:0 0 12px}
  .ordz button{border:none;background:var(--m-sc);color:var(--m-onsc);height:40px;cursor:pointer;display:flex;align-items:center;--mdc-icon-size:18px}
  .ordz .oa{min-width:0;gap:8px;padding:0 4px 0 14px;border-radius:14px 0 0 14px;font:inherit;font-size:14px;font-weight:600}
  .ordz .oa span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ordz .ow{flex:none;width:40px;padding:0;justify-content:center;border-radius:0 14px 14px 0}
  .ordz button:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  .knopf.ordan{color:var(--m-p)}
  .wahl .ot{font-size:20px;font-weight:700;padding:6px 14px 8px;color:var(--m-on)}
  .wahl .oi{min-height:52px}
  .wahl .oi small{display:block;font-size:13px;font-weight:400;color:var(--m-onv);margin-top:1px}
  .wahl .oi.an small{color:inherit}
  .wahl .od{flex:none;display:flex;gap:2px;padding:4px 14px 10px 46px}
  .wahl .od button{flex:1;min-height:40px;padding:0 6px;border:none;border-radius:8px;background:var(--m-sfhh,var(--m-sfh));color:var(--m-on);font:inherit;font-size:14px;font-weight:500;cursor:pointer}
  .wahl .od button:first-child{border-radius:20px 8px 8px 20px}
  .wahl .od button:last-child{border-radius:8px 20px 20px 8px}
  .wahl .od button.an{border-radius:20px;background:var(--m-p);color:var(--m-onp);font-weight:700}
  .wahl :is(.oi,.od button):focus-visible{outline:2px solid var(--m-p);outline-offset:-2px}
`;
// <fueSortieren>
/** Aufgaben (Einträge aus _aufgaben) sortieren. art: d = Fälligkeit, c = hinzugefügt, sub = offene Unteraufgaben, pr = Priorität; dreh = 1
 *  kehrt um. Was den Wert nicht hat, steht in beiden Richtungen am Ende; Gleiche behalten ihre Reihenfolge. */
const fueSortieren = (liste, art, dreh) => {
  const wert = (m) => {
    if (art === 'd') return m.d || null;
    if (art === 'pr') return m.pr ? -m.pr : null; // 1 ist am dringendsten
    if (art === 'c') return Date.parse(m.c) || null; // die Karte schreibt UTC, die Integration Ortszeit
    return m.sub.length ? m.sub.filter((s) => !s[1]).length : null;
  };
  const v = (art === 'd' ? 1 : -1) * (dreh ? -1 : 1);
  return liste.map((x) => [wert(x.m), x])
    .sort(([a], [b]) => (a === null || b === null ? (a === null) - (b === null) : a < b ? -v : a > b ? v : 0))
    .map(([, x]) => x);
};
/** Wie lange eine Aufgabe schon da ist, in Kalendertagen */
const fueSeit = (c, jetzt = new Date()) => {
  const d = new Date(c); if (isNaN(d)) return '';
  const tag = (t) => Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  const n = Math.round((tag(jetzt) - tag(d)) / 86400000);
  return n <= 0 ? 'heute neu' : n === 1 ? 'seit gestern' : `seit ${n} Tagen`;
};
// </fueSortieren>
const FUE_ORD_MERK = 'fue-listen-sortierung';
const FUE_ORD_ARTEN = {
  eigen: { t: 'Eigene Reihenfolge', i: 'mdi:drag' },
  d: { t: 'Fälligkeit', i: 'mdi:calendar-blank-outline', r: ['Früheste zuerst', 'Späteste zuerst'] },
  pr: { t: 'Priorität', i: 'mdi:flag-outline', r: ['Dringendste zuerst', 'Dringendste zuletzt'] },
  c: { t: 'Hinzugefügt', i: 'mdi:clock-plus-outline', r: ['Neueste zuerst', 'Älteste zuerst'] },
  sub: { t: 'Unteraufgaben', i: 'mdi:checkbox-marked-circle-outline', r: ['Meiste offen', 'Wenigste offen'] },
};
const FUE_AG_SORT = {
  _ordAlle() {
    if (!this._ordW) { try { this._ordW = JSON.parse(fueMerk(FUE_ORD_MERK) || '{}') || {}; } catch (e) { this._ordW = {}; } }
    return this._ordW;
  },
  /** Sortierung einer Ansicht als [art, dreh], null bei eigener Reihenfolge. Mein Tag hat immer die eigene (in 0.22.0 ließ
   *  er sich sortieren, ein Eintrag von damals gilt nicht mehr) */
  _ord(sicht = this._sicht) {
    if (sicht === 'Mein Tag') return null;
    const o = this._ordAlle()[sicht];
    return Array.isArray(o) && FUE_ORD_ARTEN[o[0]] && FUE_ORD_ARTEN[o[0]].r ? [o[0], o[1] ? 1 : 0] : null;
  },
  /** Einmal je Verbindung aus Home Assistant holen; was offline geändert wurde, geht vor und wird nachgereicht */
  _ordLaden() {
    if (this._ordDa || !fueOffline.verbunden()) return;
    this._ordDa = true;
    if (fueMerk(FUE_ORD_MERK + '-neu') === '1') { this._ordSenden(); return; }
    this._hass.callWS({ type: 'frontend/get_user_data', key: FUE_ORD_MERK }).then((r) => {
      if (fueMerk(FUE_ORD_MERK + '-neu') === '1') return; // inzwischen hier geändert
      const neu = JSON.stringify((r && r.value) || {});
      if (neu === JSON.stringify(this._ordAlle())) return;
      fueMerk(FUE_ORD_MERK, neu); this._ordW = null; this._bald();
    }).catch(() => { this._ordDa = false; });
  },
  /** Hat eine andere Karte auf dieser Seite (die der App-Hülle) die Sortierung geändert und noch nicht gespeichert? */
  _ordNeu() {
    if (fueMerk(FUE_ORD_MERK + '-neu') !== '1') return false;
    this._ordW = null; this._ordDa = false; this._ordLaden();
    return true;
  },
  _ordSenden() {
    if (!fueOffline.verbunden()) { this._ordDa = false; return; }
    const value = this._ordAlle(); const stand = JSON.stringify(value);
    this._hass.callWS({ type: 'frontend/set_user_data', key: FUE_ORD_MERK, value })
      .then(() => { if (JSON.stringify(this._ordAlle()) === stand) fueMerk(FUE_ORD_MERK + '-neu', '0'); })
      .catch(() => { this._ordDa = false; });
  },
  _ordSpeichern(alle) {
    this._ordW = alle; fueMerk(FUE_ORD_MERK, JSON.stringify(alle)); fueMerk(FUE_ORD_MERK + '-neu', '1');
    this._ordSenden();
  },
  _ordSetzen(sicht, art, dreh) {
    const alle = { ...this._ordAlle() };
    if (art === 'eigen') delete alle[sicht]; else alle[sicht] = [art, dreh];
    this._lokalReihe = null;
    this._ordSpeichern(alle); fueHaptik('light'); this._zeichnen();
  },
  /** Listen heißen jetzt anders: { alt: neu }, neu = null: gelöscht; ihre Sortierung zieht mit um */
  _ordUmbenennen(map) {
    const alle = { ...this._ordAlle() }; const um = Object.keys(map).filter((k) => alle[k] && map[k] !== k);
    const std = alle[''] in map ? alle[''] : this._std(); const stdNeu = std in map && map[std] !== std;
    if (!um.length && !stdNeu) return;
    const werte = um.map((k) => alle[k]); um.forEach((k) => delete alle[k]); um.forEach((k, i) => { if (map[k]) alle[map[k]] = werte[i]; });
    if (stdNeu) alle[''] = map[std] && !map[std].startsWith('g:') ? map[std] : FUE_OHNE_LISTE; // gelöscht oder jetzt geteilt
    this._ordSpeichern(alle);
  },
  /** Standardliste: Ziel neuer Aufgaben aus „Mein Tag“ und Platz für Aufgaben ohne Liste. Sie steht ohne Namen ('') bei der
   *  Sortierung, denn so gilt auch sie je Person und offline. Ohne Wahl ist es „Aufgaben“, auch mit einem Symbol davor. Gibt es sie nicht mehr, ist es
   *  „Ohne Liste“, die von selbst da ist, sobald etwas darin liegt (_listenRoh). Genauso: ersteListe in huelle-src/speicher.js */
  _std() { return this._stdAus(this._listen()); },
  _stdAus(l) { const w = this._ordAlle()['']; return w === FUE_OHNE_LISTE || l.includes(w) ? w : l.includes('Aufgaben') ? 'Aufgaben' : l.find((x) => fueOhneEmoji(x) === 'Aufgaben') || FUE_OHNE_LISTE; },
  /** Aufgaben ohne Liste fest in die Standardliste schreiben: bevor sie wechselt (sonst wandern alle mit) und bevor die
   *  Integration eine Liste teilt (sie kennt die Wahl nicht und nähme Aufgaben ohne Liste zur obersten) */
  _stdEinordnen() {
    return Promise.all(this._aufgaben().filter((x) => x.e === this._ent && x.m.l !== x.k).map((x) => this._speichern(x.it, { ...x.m, l: x.k }, {}, { still: 1 })));
  },
  _stdSetzen(l) { this._stdEinordnen(); this._addListe = null; this._ordSpeichern({ ...this._ordAlle(), '': l }); },
  _ordKnopf() {
    const b = document.createElement('button'); b.className = 'knopf ordk' + (this._ord() ? ' ordan' : ''); b.title = 'Sortieren';
    b.setAttribute('aria-label', 'Sortieren'); b.setAttribute('aria-haspopup', 'dialog'); b.appendChild(fueSym('mdi:sort'));
    b.addEventListener('click', () => this._ordAuf(b));
    return b;
  },
  /** Marke über der Liste: wonach sortiert ist, ✕ kehrt zur eigenen Reihenfolge zurück */
  _ordMarke() {
    const [art, dreh] = this._ord(); const sicht = this._sicht; const o = FUE_ORD_ARTEN[art];
    const z = document.createElement('div'); z.className = 'ordz';
    const a = document.createElement('button'); a.className = 'oa'; a.setAttribute('aria-haspopup', 'dialog');
    const t = document.createElement('span'); t.append(document.createTextNode(o.t), document.createTextNode(': '), document.createTextNode(o.r[dreh].toLowerCase()));
    a.append(fueSym('mdi:sort'), t); a.addEventListener('click', () => this._ordAuf(a));
    const w = document.createElement('button'); w.className = 'ow'; w.title = 'Sortierung aufheben'; w.setAttribute('aria-label', 'Sortierung aufheben');
    w.appendChild(fueSym('mdi:close')); w.addEventListener('click', () => this._ordSetzen(sicht, 'eigen'));
    z.append(a, w); return z;
  },
  _ordAuf(knopf) {
    this._ordZu();
    const sicht = this._sicht; const handy = this.clientWidth <= 720;
    const sch = document.createElement('div'); sch.className = 'wahl-s';
    const box = document.createElement('div'); box.className = 'wahl' + (handy ? ' unten' : ''); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Sortieren');
    if (!handy) {
      sch.style.background = 'none';
      const r = knopf.getBoundingClientRect(); const b = Math.min(340, window.innerWidth - 24); const oben = Math.min(r.bottom + 6, window.innerHeight - 200);
      Object.assign(box.style, { width: b + 'px', left: Math.max(12, Math.min(r.right - b, window.innerWidth - b - 12)) + 'px', top: oben + 'px', maxHeight: window.innerHeight - oben - 12 + 'px' });
    }
    const malen = () => {
      const [art, dreh] = this._ord(sicht) || ['eigen', 0]; const out = [];
      if (handy) { const g = document.createElement('div'); g.className = 'wgriff'; out.push(g); }
      out.push(fueText('div', 'ot', 'Sortieren'));
      Object.entries(FUE_ORD_ARTEN).forEach(([k, o]) => {
        const an = k === art;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'wo oi' + (an ? ' an' : ''); b.setAttribute('aria-pressed', String(an));
        const t = fueText('span', '', o.t); if (k === 'eigen') t.appendChild(fueText('small', '', 'Am Griff ziehen'));
        b.append(fueSym(o.i), t); if (an) { const h = fueSym('mdi:check'); h.className = 'wh'; b.appendChild(h); }
        b.addEventListener('click', () => {
          if (!an) this._ordSetzen(sicht, k, 0);
          if (o.r) malen(); else this._ordZu();
        });
        out.push(b);
        if (!an || !o.r) return;
        const z = document.createElement('div'); z.className = 'od';
        o.r.forEach((rt, i) => {
          const c = document.createElement('button'); c.type = 'button'; c.textContent = rt; c.className = i === dreh ? 'an' : ''; c.setAttribute('aria-pressed', String(i === dreh));
          c.addEventListener('click', () => { if (i !== dreh) this._ordSetzen(sicht, k, i); this._ordZu(); });
          z.appendChild(c);
        });
        out.push(z);
      });
      box.replaceChildren(...out);
      box.querySelector('.oi.an').focus({ preventScroll: true });
    };
    const esc = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); this._ordZu(); } };
    this._ordOffen = () => { document.removeEventListener('keydown', esc, true); sch.remove(); box.remove(); };
    sch.addEventListener('click', () => this._ordZu()); document.addEventListener('keydown', esc, true);
    this.shadowRoot.append(sch, box); malen(); if (handy) fueWegziehen(box, sch, () => this._ordZu());
    this._wache();
  },
  _ordZu() {
    if (!this._ordOffen) return;
    this._ordOffen(); this._ordOffen = null;
    const k = this.shadowRoot.querySelector('.knopf.ordk'); if (k) k.focus({ preventScroll: true });
  },
};
