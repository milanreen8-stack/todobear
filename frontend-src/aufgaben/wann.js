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
/** Wo die Erinnerung läge, wenn sie um gleich viele Tage mitgeht wie die Fälligkeit */
const fueWannMit = (t, d) => {
  const tage = t.r && t.d && d ? Math.round((fueWdhDatum(d) - fueWdhDatum(t.d)) / 864e5) : 0;
  return tage ? fueWdhIso(fueWdhPlus(fueWdhDatum(t.r.slice(0, 10)), 'd', tage)) + t.r.slice(10) : t.r;
};
/** Ginge mit der neuen Fälligkeit eine Erinnerung verloren? 'vorbei': Sie läge in der Vergangenheit, 'ohne': Das Datum
 *  kommt weg, sie steht aber noch aus. Dann erst fragen (fueWannFragen), nie still weglassen */
const fueWannOffen = (t, d, jetzt = fueWannJetzt()) => {
  if (!t.r) return ''; if (!d) return t.r > jetzt ? 'ohne' : '';
  const r = fueWannMit(t, d); return r !== t.r && r <= jetzt && (t.r > jetzt || d > t.d) ? 'vorbei' : '';
};
/** Fälligkeit ändern, die Erinnerung geht mit. r: Antwort auf die Nachfrage ('': keine). War sie schon da und läge jetzt
 *  noch früher, bleibt sie stehen. Für die folgenden Aufgaben einer Reihe gilt weiter die bisherige Uhrzeit */
const fueWannTag = (t, d, jetzt = fueWannJetzt(), r) => {
  const rz = t.rz; const eigen = !!t.rd || r !== undefined; const mit = fueWannMit(t, d);
  const neu = r !== undefined ? r : !d ? '' : mit > jetzt ? mit : t.r;
  if (neu !== t.r) { t.r = neu; t.rn = 0; }
  fueWdhFaellig(t, d);
  if (t.rr && rz && eigen) t.rz = rz;
};
// </fueWannRechnen>
const FUE_WANN_FELDER = ['d', 'r', 'rn', 'rp', 'rr', 'rd', 'rz'];
const fueWannKnopf = (cls, txt, fn, icon) => { const c = document.createElement('button'); c.type = 'button'; c.className = cls; if (icon) c.appendChild(fueSym(icon)); c.appendChild(document.createTextNode(txt)); c.addEventListener('click', fn); return c; };
/** Datum und Uhrzeit vom Gerät wählen lassen. Die Felder stehen von Anfang an im Blatt w und bleiben dort, auch wenn sich
 *  der Rest nach der Wahl neu zeichnet: Das Gerät hängt am Feld, solange sein Kalender offen ist */
const fueWannAuswahl = (w) => {
  const feld = Object.fromEntries([['date', 'Fällig'], ['datetime-local', 'Erinnerung']].map(([typ, name]) => {
    const i = document.createElement('input'); i.type = typ; i.className = 'vers'; i.tabIndex = -1; i.setAttribute('aria-label', name); w.appendChild(i); return [typ, i];
  }));
  return (typ, wert, fn) => {
    const i = feld[typ]; i.value = wert; i.onchange = () => { if (i.value) fn(i.value); };
    try { i.showPicker(); } catch (e) { i.focus(); i.click(); }
  };
};
/** Fälligkeit von t auf d ändern und vorher fragen, wenn dabei eine Erinnerung verloren ginge. Abbrechen ändert nichts */
const fueWannAendern = (root, anker, t, d, datum, weiter) => {
  const jetzt = fueWannJetzt(); const was = fueWannOffen(t, d, jetzt);
  if (!was) { fueWannTag(t, d, jetzt); weiter(); return; }
  const titel = was === 'ohne' ? 'Erinnerung behalten?' : 'Wann erinnern?';
  const b = fueWahlBlatt(root, anker, 380, titel); const w = document.createElement('div'); w.className = 'wdh wann'; b.box.appendChild(w); const auswaehlen = fueWannAuswahl(w);
  const nimm = (r) => { fueHaptik('light'); b.zu(); fueWannTag(t, d, jetzt, r); weiter(); };
  const ch = (txt, fn, icon) => fueWannKnopf('ch', txt, fn, icon); const chs = document.createElement('div'); chs.className = 'chs';
  if (was === 'ohne') chs.append(ch('Behalten', () => nimm(t.r), 'mdi:bell-outline'));
  else {
    const heute = jetzt.slice(0, 10); const morgen = fueWdhIso(fueWdhPlus(fueWdhDatum(heute), 'd', 1));
    const zeiten = [`${heute}T12:00:00`, `${heute}T18:00:00`, `${morgen}T09:00:00`].filter((r) => r > jetzt);
    chs.append(...zeiten.map((r) => ch(datum(r), () => nimm(r))), ch('Andere …', () => auswaehlen('datetime-local', '', (v) => nimm(v.slice(0, 16) + ':00')), 'mdi:clock-outline'));
  }
  chs.append(ch('Keine Erinnerung', () => nimm(''), 'mdi:bell-off-outline'));
  const kn = document.createElement('div'); kn.className = 'wdk'; kn.append(fueWannKnopf('', 'Abbrechen', b.zu));
  w.append(fueText('div', 'wdt', titel), fueText('div', 'wdi', was === 'ohne' ? `Sie steht noch aus: ${datum(t.r)}` : `Schon vorbei: ${datum(fueWannMit(t, d))}`), chs, kn);
  b.auf();
};
/** m: Aufgabe, k: { wdh: Wiederholen anbieten, ohnePush, person, datum: Funktion für Datum und Uhrzeit }, fertig(): m ist geändert */
const fueWannWahl = (root, anker, m, k, fertig) => {
  const t = Object.fromEntries(FUE_WANN_FELDER.map((f) => [f, m[f]])); const vorher = { ...t };
  const h = new Date(); const heute = fueWdhIso(h); const jetzt = fueWannJetzt(h);
  const b = fueWahlBlatt(root, anker, 380, 'Wann'); const w = document.createElement('div'); w.className = 'wdh wann'; b.box.appendChild(w); const auswaehlen = fueWannAuswahl(w);
  const inhalt = document.createElement('div'); w.appendChild(inhalt);
  const setR = (r) => { t.r = r; t.rn = 0; t.rp = r ? k.person : ''; if (r && !t.d) t.d = r.slice(0, 10); fueWdhErinnerung(t); malen(); };
  const setD = (d) => fueWannAendern(root, anker, t, d, k.datum, malen);
  const uhr = (r) => k.datum(r).slice(k.datum(r.slice(0, 10)).length + 1);
  const knopf = fueWannKnopf;
  const ch = (txt, an, fn, icon) => { const c = knopf('ch' + (an ? ' an' : ''), txt, () => { fueHaptik('light'); fn(); }, icon); c.setAttribute('aria-pressed', String(!!an)); return c; };
  const chs = (...l) => { const c = document.createElement('div'); c.className = 'chs'; c.append(...l); return c; };
  const kopf = (i, txt) => { const l = document.createElement('div'); l.className = 'wdl'; l.append(fueSym(i), document.createTextNode(txt)); return l; };
  // Der Vorschlag gilt schon beim Öffnen: Wird er im Kalender nur bestätigt, meldet das Gerät keine Änderung
  const andereZeit = (am) => {
    if (!t.r) { const n = new Date(h); n.setHours(n.getHours() + 1, 0); const v = `${am}T09:00:00`; setR(v > jetzt ? v : `${fueWannJetzt(n).slice(0, 16)}:00`); }
    auswaehlen('datetime-local', t.r.slice(0, 16), (v) => setR(v.slice(0, 16) + ':00'));
  };
  const malen = () => {
    const stelle = [...w.querySelectorAll('button')].indexOf(root.activeElement);
    const tag = (n) => fueWdhIso(fueWdhPlus(h, 'd', n)); const wt = fueWdhTag(h);
    const tage = [...new Set([heute, tag(1), tag((6 - wt + 7) % 7 || 7), tag(8 - wt)])].sort(); const eigen = !!t.d && !tage.includes(t.d);
    const am = t.d || heute; const zeiten = ['09:00', '12:00', '18:00'].map((z) => `${am}T${z}:00`).filter((r) => r > jetzt); const anders = !!t.r && !zeiten.includes(t.r);
    const teile = [fueText('div', 'wdt', 'Wann'), kopf('mdi:calendar-blank-outline', 'Fällig'),
      chs(...tage.map((d) => ch(k.datum(d), t.d === d, () => setD(d))), ch(eigen ? k.datum(t.d) : 'Datum …', eigen, () => auswaehlen('date', t.d || '', setD), 'mdi:calendar-month-outline')),
      kopf('mdi:bell-outline', 'Erinnern'),
      chs(ch('Aus', !t.r, () => setR('')), ...zeiten.map((r) => ch(uhr(r), t.r === r, () => setR(r))),
        ch(anders ? (t.r.startsWith(am) ? uhr(t.r) : k.datum(t.r)) : 'Andere …', anders, () => andereZeit(am), 'mdi:clock-outline'))];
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
    if (vorher.d || vorher.r) kn.appendChild(knopf('links', 'Ohne Datum', () => fueWannAendern(root, anker, t, '', k.datum, () => { if (!t.r) t.rp = ''; ende(); })));
    kn.append(knopf('', 'Abbrechen', b.zu), knopf('an', 'Fertig', ende)); teile.push(kn);
    inhalt.replaceChildren(...teile); if (s) fueWahl(s, root);
    if (stelle >= 0) { const x = w.querySelectorAll('button')[stelle]; if (x) x.focus({ preventScroll: true }); }
  };
  malen(); b.auf();
};
