// Mehrfachauswahl (Aufgaben und Einkauf): Knopf „Auswählen“, Menü bzw. langer Druck oder Strg-/Umschalt-Klick. Die Zeilen
// bekommen eckige Kästchen (rund heißt erledigt), der Kopf zeigt die Zahl, unten steht statt der Navigation eine Leiste
// mit drei Aktionen. FUE_AUSWAHL gehört zu beiden Karten; jede liefert _awVor (aufräumen vor dem Start), _awMitte
// (Element, unter dem die Leiste am PC mittig steht), _awWahl (gewählte Einträge) und _awTaten (Beschriftung und Aktionen).
// Zustand _aw: { ids, anker, kopf, leiste }; ausgewählt ist immer nur, was gerade zu sehen ist.
const FUE_AW_CSS = `
  .wr.aw > div{cursor:pointer}
  .wr.aw > div > .cb{border-radius:8px;border-color:var(--m-ol);background:none;color:var(--m-onp);--mdc-icon-size:18px;pointer-events:none}
  .wr.aw > .war .tz{text-decoration:line-through}
  .wr.aw > .war :is(.tt,.nm){color:var(--m-onv)}
  .wr.aw > .an{background:var(--m-sc)}
  .wr.aw > div.an > .cb{background:var(--m-p);border-color:var(--m-p)}
  .wr.aw > .an :is(.tt,.nm){color:var(--m-onsc)}
  @media (min-width:721px){
    .wr.aw > div > .cb{border-radius:7px;--mdc-icon-size:16px}
  }
  .wr.aw > div:focus-visible{outline:2px solid var(--m-p);outline-offset:-2px}
  .awk{display:flex !important;align-items:center;gap:4px;min-height:48px;margin:0 0 8px;color:var(--m-on)}
  .awk b,.kopf.awk b{flex:1;min-width:0;font-size:22px;line-height:28px;font-weight:700;letter-spacing:0;font-variation-settings:'wdth' 106}
  .awk button,.awl button{position:relative;box-sizing:border-box;height:48px;border:none;border-radius:24px;background:none;color:inherit;font:inherit;font-size:14px;line-height:20px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;-webkit-tap-highlight-color:transparent}
  .awk button{min-width:48px;--mdc-icon-size:24px}
  .awk .alle{padding:0 14px;color:var(--m-p)}
  .awl{position:fixed;z-index:7;box-sizing:border-box;display:flex;align-items:center;gap:4px;height:64px;padding:0 8px;border-radius:32px;background:var(--m-sfh);color:var(--m-on);box-shadow:var(--m-schatten);animation:fue-aw .25s cubic-bezier(.2,0,0,1)}
  .awl button{padding:0 16px 0 12px;--mdc-icon-size:22px;transition:background-color .2s,color .2s}
  :is(.awl,.awk) button::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){
    :is(.awl,.awk) button:not(:disabled):hover::before{opacity:.08}
  }
  :is(.awl,.awk) button:not(:disabled):is(:focus-visible,:active)::before{opacity:.1}
  .awl button:disabled{opacity:.38;cursor:default}
  .awl .weg{color:var(--m-err)}
  .awl .weg .sk{display:none}
  .awl .weg.sicher{background:#dc2626;color:#fff}
  .awl .weg.sicher .tx{display:none}
  .awl .weg.sicher .sk{display:inline}
  .awl .ziel[aria-expanded="true"]{background:var(--m-sc);color:var(--m-onsc)}
  .awm{position:absolute;bottom:calc(100% + 8px);z-index:2;box-sizing:border-box;min-width:220px;max-width:320px;max-height:min(60vh,480px);overflow-y:auto;overscroll-behavior:contain;padding:8px;border-radius:24px;background:var(--m-sfc);box-shadow:var(--m-sch2)}
  .awl .awm button{width:100%;justify-content:flex-start;gap:14px;padding:0 14px;border-radius:14px;font-size:14px;font-weight:500}
  .awm button ha-icon{color:var(--m-onv);flex:none}
  .awm button .emo{width:24px;--mdc-icon-size:24px}
  .awm button span{overflow:hidden;text-overflow:ellipsis}
  .awm .tr{height:1px;margin:4px 14px;background:var(--m-olv)}
  .awm :is(.aut,.awg){display:none}
  .aws{display:none}
  ha-card.auswahl .add{opacity:.45;pointer-events:none}
  ha-card.auswahl .hd{display:none}
  @keyframes fue-aw{from{opacity:0}}
  @media (min-width:721px){
    :host([seite]) .awk{position:sticky;top:8px;z-index:4;background:var(--m-sf);box-shadow:0 -8px 0 var(--m-sf)}
    .awl{height:56px;bottom:20px;transform:translateX(-50%)}
    .awl button{height:44px}
    .awl.steht{position:sticky;left:auto;transform:none;width:max-content;margin:16px auto 0}
    ha-card.auswahl .haupt,:host([eingebettet]) ha-card.auswahl{padding-bottom:100px}
  }
  @media (max-width:720px){
    ha-card.app:is(.auswahl,.ekauswahl) .appbar .abt{opacity:1;visibility:visible}
    .kopf.awk{position:sticky;top:0;z-index:4;background:var(--m-sf)}
    ha-card.app .kopf.awk{top:var(--abh,60px)}
    .awl{left:16px !important;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px));gap:0}
    .awl > button{flex:1 1 auto;min-width:0;padding:0 8px;gap:6px}
    .awl:has(.awm){z-index:22}
    .aws{display:block;position:fixed;inset:0;background:var(--m-scrim);animation:fue-aw .25s ease-out}
    .awm{position:fixed;left:0 !important;right:0;bottom:0;max-width:none;max-height:75vh;padding:0 12px calc(20px + env(safe-area-inset-bottom, 0px));border-radius:28px 28px 0 0;animation:fue-aw-blatt .35s cubic-bezier(.2,.9,.25,1)}
    .awm .awg{display:block;width:36px;height:4px;border-radius:2px;background:var(--m-ol);margin:12px auto 10px}
    .awm .aut{display:block;padding:6px 14px 8px;font-size:18px;line-height:24px;font-weight:700}
    .awl .awm button{height:52px;font-size:16px}
    :host(:not([eingebettet])) ha-card.auswahl{padding-bottom:100px}
  }
  @media (max-width:359px){
    .awl > button{font-size:13px;padding:0 5px;gap:4px;--mdc-icon-size:20px}
  }
  @keyframes fue-aw-blatt{from{transform:translateY(100%)}}
  @media (prefers-reduced-motion: reduce){
    .awl,.awm,.aws{animation:none}
  }
`;
// <fueAuswahlRechnen>
/** Umschalt-Klick: alle Einträge zwischen Anker und Ziel (in Reihenfolge der Ansicht), ohne Anker nur das Ziel */
const fueAwBereich = (sicht, anker, ziel) => {
  const a = sicht.indexOf(anker); const b = sicht.indexOf(ziel);
  return a < 0 || b < 0 ? [ziel] : sicht.slice(Math.min(a, b), Math.max(a, b) + 1);
};
/** Welche Aufgaben sich zusammen erledigen lassen: sperre(x) nennt, worauf x noch wartet ({ offen: [uid], unbekannt }).
 *  Ein Vorgänger stört nicht, wenn er selbst mit erledigt wird. */
const fueAwFrei = (xs, uid, sperre) => {
  let los = xs;
  for (;;) {
    const ids = new Set(los.map(uid));
    const frei = los.filter((x) => { const s = sperre(x); return !s.unbekannt && s.offen.every((u) => ids.has(u)); });
    if (frei.length === los.length) return los;
    los = frei;
  }
};
// </fueAuswahlRechnen>
const FUE_AUSWAHL = {
  _awStart(ids = []) {
    if (this._aw || !this._hass) return;
    this._awVor();
    const kopf = document.createElement('div'); kopf.className = 'kopf awk';
    const zu = document.createElement('button'); zu.setAttribute('aria-label', 'Auswahl beenden'); zu.title = 'Auswahl beenden'; zu.appendChild(fueSym('mdi:close'));
    zu.addEventListener('click', () => this._awEnde());
    const b = document.createElement('b'); b.setAttribute('role', 'status');
    const alle = document.createElement('button'); alle.className = 'alle';
    alle.addEventListener('click', () => {
      const a = this._aw; if (!a) return; fueHaptik('light');
      a.ids = new Set(a.ids.size === this._awDa.length ? [] : this._awDa); this._awSicherZu(); this._zeichnen();
    });
    kopf.append(zu, b, alle);
    this._aw = { ids: new Set(ids), anker: [...ids].pop() || null, kopf, sicht: this._sicht };
    this._aw.taste = (e) => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (!this._awMenueZu()) this._awEnde(); };
    document.addEventListener('keydown', this._aw.taste);
    this._aw.aussen = (e) => { const l = this._aw && this._aw.leiste; if (l && !e.composedPath().includes(l)) this._awMenueZu(); };
    document.addEventListener('pointerdown', this._aw.aussen, true);
    this._aw.lage = new ResizeObserver(() => this._awLage()); this._aw.lage.observe(this._awMitte());
    fueHaptik('medium'); this._zeichnen();
    this.dispatchEvent(new CustomEvent('fue-aw'));
  },
  _awWeg() {
    const a = this._aw; if (!a) return; this._aw = null;
    document.removeEventListener('keydown', a.taste); document.removeEventListener('pointerdown', a.aussen, true); a.lage.disconnect();
    // Der Kopf der Aufgaben bleibt bis zum Neuzeichnen stehen, sonst rutscht die Liste vor dem Messen hoch und springt
    if (a.kopf.parentNode !== this._el.haupt) a.kopf.remove();
    if (a.leiste) { const l = a.leiste; l.style.pointerEvents = 'none'; if (fueRuhig()) l.remove(); else l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }).finished.then(() => l.remove(), () => l.remove()); } this._el.card.classList.remove('auswahl');
    this.dispatchEvent(new CustomEvent('fue-aw'));
  },
  _awEnde() { if (!this._aw) return; this._awWeg(); this._zeichnen(); },
  /** Nach einer Aktion: fertig, oder nur noch die Einträge ausgewählt, bei denen sie nicht ging */
  _awNach(rest) { if (rest.length) { this._aw.ids = new Set(rest); this._awMenueZu(); this._zeichnen(); } else this._awEnde(); },
  _awSicherZu() { const k = this._aw && this._aw.leiste && this._aw.leiste.querySelector('.weg.sicher'); if (k) { clearTimeout(k._t); k.classList.remove('sicher'); k.setAttribute('aria-label', 'Löschen'); } },
  _awTippen(id, ev) {
    const a = this._aw; if (!a) return; fueHaptik('light'); this._awSicherZu();
    if (ev && ev.shiftKey && a.anker) fueAwBereich(this._awDa, a.anker, id).forEach((i) => a.ids.add(i));
    else { if (a.ids.has(id)) a.ids.delete(id); else a.ids.add(id); a.anker = id; }
    this._zeichnen();
  },
  /** Zeile im Auswahlmodus: ganze Fläche schaltet um; kein Wischen, Ziehen oder Menü */
  _awReihe(id, cls, name, ...inhalt) {
    const an = this._aw.ids.has(id); this._awDa.push(id);
    const e = document.createElement('div'); e.className = cls.replace(/ ok\b/, ' war') + (an ? ' an' : '');
    const cb = document.createElement('div'); cb.className = 'cb'; if (an) cb.appendChild(fueSym('mdi:check'));
    e.append(cb, ...inhalt); fueTaste(e, 'checkbox', an); e.setAttribute('aria-label', name);
    e.addEventListener('click', (ev) => this._awTippen(id, ev));
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
    const wr = document.createElement('div'); wr.className = 'wr aw'; wr.dataset.uid = id; wr.appendChild(e);
    return wr;
  },
  /** Am Ende jedes Zeichnens: Kopf und Leiste an die Auswahl anpassen. Die Leiste bleibt stehen („Sicher?“, offenes Menü). */
  _awMalen() {
    const a = this._aw; if (!a) return;
    const da = new Set(this._awDa); a.ids = new Set([...a.ids].filter((i) => da.has(i)));
    const n = a.ids.size;
    const setz = (el, t) => { if (el._t0 !== t) { el._t0 = t; el.textContent = t; } };
    setz(a.kopf.children[1], `${n} ausgewählt`);
    a.kopf.children[2].hidden = !da.size; setz(a.kopf.children[2], n && n === da.size ? 'Keine' : 'Alle');
    if (!a.leiste) {
      const l = a.leiste = document.createElement('div'); l.className = 'awl'; l.setAttribute('role', 'toolbar'); l.setAttribute('aria-label', 'Auswahl');
      if (this._awSteht) l.classList.toggle('steht', this._awSteht());
      const k = (cls) => { const b = document.createElement('button'); b.className = cls; const t = document.createElement('span'); t.className = 'tx'; b.append(fueSym('mdi:check'), t); l.appendChild(b); return b; };
      k('fertig').addEventListener('click', () => { if (this._aw.ids.size) this._awTaten().fertig[2](); });
      const z = k('ziel'); z.setAttribute('aria-haspopup', 'menu'); z.setAttribute('aria-expanded', 'false');
      z.addEventListener('click', () => { if (!this._awMenueZu()) this._awMenue(z); });
      const w = k('weg'); w.firstChild.setAttribute('icon', 'mdi:trash-can-outline'); w.lastChild.textContent = 'Löschen'; w.setAttribute('aria-label', 'Löschen');
      fueSicherKnopf(w, () => { if (this._aw && this._aw.ids.size) this._awTaten().weg(); });
      this._el.card.appendChild(l); this._el.card.classList.add('auswahl');
    }
    const [bf, bz] = a.leiste.children; const t = this._awTaten();
    [[bf, t.fertig], [bz, t.ziel]].forEach(([b, [ic, tx]]) => { if (b.firstChild.getAttribute('icon') !== ic) b.firstChild.setAttribute('icon', ic); setz(b.children[1], tx); });
    [...a.leiste.children].slice(0, 3).forEach((b) => { b.disabled = !n; });
    if (!n) { this._awSicherZu(); this._awMenueZu(); }
    this._awLage();
  },
  _awLage() {
    const l = this._aw && this._aw.leiste; if (!l || l.classList.contains('steht')) return;
    const r = this._awMitte().getBoundingClientRect(); l.style.left = `${Math.round(r.left + r.width / 2)}px`;
  },
  _awMenue(knopf) {
    const t = this._awTaten(); const l = this._aw.leiste; this._awSicherZu();
    const s = document.createElement('div'); s.className = 'aws'; s.addEventListener('click', () => this._awMenueZu());
    const m = document.createElement('div'); m.className = 'awm'; m.setAttribute('role', 'menu');
    const g = document.createElement('div'); g.className = 'awg'; const h = document.createElement('div'); h.className = 'aut'; h.textContent = t.titel; m.append(g, h);
    t.ziele.forEach((z) => {
      if (!z) { const tr = document.createElement('div'); tr.className = 'tr'; m.appendChild(tr); return; }
      const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); const tx = document.createElement('span'); tx.textContent = fueOhneEmoji(z[1]);
      b.append(fueListenSym(z[1], z[0]), tx); b.addEventListener('click', () => { this._awMenueZu(); this._awTaten().ziehen(z[2]); }); m.appendChild(b);
    });
    m.style.left = `${knopf.offsetLeft}px`; l.append(s, m); if (getComputedStyle(m).position === 'fixed') fueWegziehen(m, s, () => this._awMenueZu()); knopf.setAttribute('aria-expanded', 'true'); fueHaptik('light');
  },
  _awMenueZu() {
    const l = this._aw && this._aw.leiste; const m = l && l.querySelector('.awm'); if (!m) return false;
    m.remove(); l.querySelector('.aws').remove(); l.querySelector('.ziel').setAttribute('aria-expanded', 'false'); return true;
  },
  /** Änderungen einzeln nacheinander; scheitert eine, laufen die übrigen weiter */
  async _awNacheinander(xs, tu) {
    let fehler = 0;
    for (const x of xs) { try { await tu(x); } catch (e) { fehler++; } }
    if (fehler) fueOffline.hinweis('Nicht alles gespeichert', 5000);
  },
  /** Abhaken wie bei einer einzelnen Zeile (Haken, hinaus, zuklappen), nur für alle zugleich; gespeichert wird danach.
   *  Zurück kommt die Funktion, die einen davon anhält, solange er noch nicht gespeichert ist (dann true) */
  _awAbhaken(uids, zeile, speichern, beimZuklappen) {
    const ab = new Set(); const los = new Set(); const fertig = (u) => { this._abhaken.delete(u); this._abZ.delete(u); this._abW.delete(u); this._bald(); };
    this._abhaken = this._abhaken || new Set(); this._abZ = this._abZ || new Map(); this._abW = this._abW || new Map();
    fueStill(280);
    const wr = (u) => { const w = this._abW.get(u); return w && w.isConnected ? w : null; };
    setTimeout(() => uids.forEach((u) => { if (ab.has(u)) return; this._abZ.set(u, 'raus'); const w = wr(u); const e = w && w.querySelector(`:scope > ${zeile}`); if (e) e.classList.add('raus'); }), 200);
    setTimeout(() => {
      const ws = uids.filter((u) => !ab.has(u)).map((u) => { this._abZ.set(u, 'zu'); return wr(u); });
      const zu = ws.map((w) => fueZuklappen(w)); if (beimZuklappen) ws.forEach((w) => w && beimZuklappen(w));
      Promise.all(zu).then(() => this._awNacheinander(uids, async (u) => {
        if (ab.has(u)) return; los.add(u);
        try { await speichern(u); } finally { fertig(u); }
      }));
    }, 260);
    return (u) => { if (los.has(u)) return false; ab.add(u); fertig(u); return true; };
  },
};
