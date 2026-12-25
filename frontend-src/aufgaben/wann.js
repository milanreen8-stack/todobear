// Blatt „Wann“: Fälligkeit, Erinnerung und Wiederholung einer Aufgabe zusammen. Gilt erst mit „Fertig“.
const FUE_WANN_CSS = `
  .wahlk .wj{display:flex;align-items:center;gap:6px;--mdc-icon-size:16px}
  .wahlk .wj ha-icon{flex:none;color:var(--m-onv)}
  .wahlk.leer .wt{color:var(--secondary-text-color)}
  .wann .chs{padding-top:8px}
  .wann .ch{height:40px;border-radius:12px;gap:6px;--mdc-icon-size:18px}
  .wann .wdl{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--m-on);padding-top:16px;--mdc-icon-size:20px}
  .wann .wdl ha-icon{color:var(--m-onv)}
  .wann .wdt{padding-bottom:0}
  .wann .wrep{padding:8px 10px 0}
  .wann .wrep select{display:none}
  .wann .ohnep{padding:0 10px}
  /* kleine Handys: mehr Höhe, und „Fertig“ bleibt beim Rollen stehen */
  .wahl.unten:has(> .wann){max-height:90vh}
  .wann .wdk{padding-top:18px;position:sticky;bottom:env(safe-area-inset-bottom,0px);background:var(--m-sfc)}
  .wann .wdk .links{margin-right:auto;color:var(--m-onv)}
  .wann .vers{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
`;
// <fueWannRechnen>
const fueWannJetzt = (h = new Date()) => `${fueWdhIso(h)}T${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}:59`;
/** Fälligkeit ändern, die Erinnerung geht um gleich viele Tage mit. Wäre sie dann schon vorbei, fällt sie weg (sonst käme
 *  sie sofort). Für die folgenden Aufgaben einer Reihe bleibt sie, wie sie war */
const fueWannTag = (t, d, jetzt = fueWannJetzt()) => {
  const rz = t.rz; const spaeter = !!t.rd;
  if (t.r && d) {
    const tage = t.d ? Math.round((fueWdhDatum(d) - fueWdhDatum(t.d)) / 864e5) : 0;
    if (tage) { const r = fueWdhIso(fueWdhPlus(fueWdhDatum(t.r.slice(0, 10)), 'd', tage)) + t.r.slice(10); t.r = r > jetzt ? r : ''; t.rn = 0; }
  }
  if (!d) { t.r = ''; t.rn = 0; }
  fueWdhFaellig(t, d);
  if (t.rr && rz && (spaeter || !t.r)) t.rz = rz;
};
// </fueWannRechnen>
const FUE_WANN_FELDER = ['d', 'r', 'rn', 'rp', 'rr', 'rd', 'rz'];
/** m: Aufgabe, k: { wdh: Wiederholen anbieten, ohnePush, person, datum: Funktion für Datum und Uhrzeit }, fertig(): m ist geändert */
const fueWannWahl = (root, anker, m, k, fertig) => {
  const t = Object.fromEntries(FUE_WANN_FELDER.map((f) => [f, m[f]])); const vorher = { ...t };
  const h = new Date(); const heute = fueWdhIso(h); const jetzt = fueWannJetzt(h);
  const b = fueWahlBlatt(root, anker, 380, 'Wann'); const w = document.createElement('div'); w.className = 'wdh wann'; b.box.appendChild(w);
  const setR = (r) => { t.r = r; t.rn = 0; t.rp = r ? k.person : ''; if (r && !t.d) t.d = r.slice(0, 10); fueWdhErinnerung(t); malen(); };
  const setD = (d) => { fueWannTag(t, d, jetzt); malen(); };
  const uhr = (r) => k.datum(r).slice(k.datum(r.slice(0, 10)).length + 1);
  const knopf = (cls, txt, fn, icon) => { const c = document.createElement('button'); c.type = 'button'; c.className = cls; if (icon) c.appendChild(fueSym(icon)); c.appendChild(document.createTextNode(txt)); c.addEventListener('click', fn); return c; };
  const ch = (txt, an, fn, icon) => { const c = knopf('ch' + (an ? ' an' : ''), txt, () => { fueHaptik('light'); fn(); }, icon); c.setAttribute('aria-pressed', String(!!an)); return c; };
  const chs = (...l) => { const c = document.createElement('div'); c.className = 'chs'; c.append(...l); return c; };
  const kopf = (i, txt) => { const l = document.createElement('div'); l.className = 'wdl'; l.append(fueSym(i), document.createTextNode(txt)); return l; };
  const auswaehlen = (typ, name, wert, fn) => {
    w.querySelectorAll('.vers').forEach((x) => x.remove());
    const i = document.createElement('input'); i.type = typ; i.className = 'vers'; i.value = wert; i.tabIndex = -1; i.setAttribute('aria-label', name);
    i.addEventListener('change', () => { if (i.value) fn(i.value); }); w.appendChild(i);
    try { i.showPicker(); } catch (e) { i.focus(); i.click(); }
  };
  const malen = () => {
    const stelle = [...w.querySelectorAll('button')].indexOf(root.activeElement);
    const tag = (n) => fueWdhIso(fueWdhPlus(h, 'd', n)); const wt = fueWdhTag(h);
    const tage = [...new Set([heute, tag(1), tag((6 - wt + 7) % 7 || 7), tag(8 - wt)])].sort(); const eigen = !!t.d && !tage.includes(t.d);
    const am = t.d || heute; const zeiten = ['09:00', '12:00', '18:00'].map((z) => `${am}T${z}:00`).filter((r) => r > jetzt); const anders = !!t.r && !zeiten.includes(t.r);
    const teile = [fueText('div', 'wdt', 'Wann'), kopf('mdi:calendar-blank-outline', 'Fällig'),
      chs(...tage.map((d) => ch(k.datum(d), t.d === d, () => setD(d))), ch(eigen ? k.datum(t.d) : 'Datum …', eigen, () => auswaehlen('date', 'Fällig', t.d || '', setD), 'mdi:calendar-month-outline')),
      kopf('mdi:bell-outline', 'Erinnern'),
      chs(ch('Aus', !t.r, () => setR('')), ...zeiten.map((r) => ch(uhr(r), t.r === r, () => setR(r))),
        ch(anders ? (t.r.startsWith(am) ? uhr(t.r) : k.datum(t.r)) : 'Andere …', anders, () => auswaehlen('datetime-local', 'Erinnerung', t.r ? t.r.slice(0, 16) : `${am}T09:00`, (v) => setR(v.slice(0, 16) + ':00')), 'mdi:clock-outline'))];
    if (k.ohnePush) {
      const oh = document.createElement('div'); oh.className = 'ohnep';
      oh.append(fueSym('mdi:cellphone-off', 18), fueText('span', '', 'Kein Handy verbunden: Die Erinnerung steht dann nur unter „Benachrichtigungen“ in Home Assistant. Für Push die Home-Assistant-App installieren und das Handy deiner Person zuordnen.'));
      teile.push(oh);
    }
    let s = null;
    if (k.wdh) {
      s = document.createElement('select'); const rep = document.createElement('div'); rep.className = 'wrep'; rep.appendChild(s); const akt = t.rr ? JSON.stringify(t.rr) : '';
      s.append(...fueWdhListe(t.d || heute, t.rr).map(([v, x]) => new Option(x, v, v === akt, v === akt)));
      const setW = (rr) => { fueWdhSetzen(t, rr, heute); malen(); };
      s.addEventListener('change', () => { if (s.value !== '?') { setW(s.value ? JSON.parse(s.value) : null); return; } const anker2 = s._wahl; s.value = akt; fueWdhEigen(root, anker2, t.rr, t.d, setW); });
      teile.push(kopf('mdi:repeat', 'Aufgabe wiederholen'), rep);
    }
    const ende = () => {
      const neu = FUE_WANN_FELDER.filter((f) => JSON.stringify(t[f]) !== JSON.stringify(vorher[f])); b.zu(); if (!neu.length) return;
      neu.forEach((f) => { if (t[f] === undefined) delete m[f]; else m[f] = t[f]; }); fueHaptik('light'); fertig();
    };
    const kn = document.createElement('div'); kn.className = 'wdk';
    if (vorher.d || vorher.r) kn.appendChild(knopf('links', 'Ohne Datum', () => { fueWannTag(t, '', jetzt); t.rp = ''; ende(); }));
    kn.append(knopf('', 'Abbrechen', b.zu), knopf('an', 'Fertig', ende)); teile.push(kn);
    w.replaceChildren(...teile); if (s) fueWahl(s, root);
    if (stelle >= 0) { const x = w.querySelectorAll('button')[stelle]; if (x) x.focus({ preventScroll: true }); }
  };
  malen(); b.auf();
};
