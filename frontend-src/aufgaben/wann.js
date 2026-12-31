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
  /* Handy: kompakt, damit es unter das Feld passt. Der Titel steht schon am Feld, eigenes Datum und eigene Zeit sind Symbole */
  @media (max-width:720px){
    .wann.feld > .wdt{display:none}
    .wann.feld .wdl{padding-top:12px}
    .wann.feld .wdt + .wdl{padding-top:6px}
    .wann.feld .wdl{padding-left:4px}
    .wann.feld .wrep{padding-left:4px;padding-right:4px}
    .wann.feld .ch{padding:0 8px}
    .wann.feld .chs{gap:6px 5px;padding-left:4px;padding-right:4px}
    .wann.feld .ch.frei:not(.an){font-size:0;gap:0;padding:0 9px;--mdc-icon-size:20px}
    .wann.feld .wdk{padding-top:12px}
  }
  .wann .wdk{padding-top:18px;position:sticky;bottom:env(safe-area-inset-bottom,0px);background:var(--m-sfc)}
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
/** Erinnerungen zum Antippen am Tag d: 9, 12 und 18 Uhr. Davon heute schon etwas vorbei: auch die nächsten vollen Stunden.
 *  Alles vorbei: zuerst „In 1 Stunde“ (stunde) */
const fueWannZeiten = (d, jetzt = fueWannJetzt()) => {
  const l = ['09', '12', '18'].map((x) => `${d}T${x}:00:00`).filter((r) => r > jetzt); let stunde = '';
  if (!l.length) { const n = new Date(jetzt); n.setHours(n.getHours() + 1); stunde = `${fueWannJetzt(n).slice(0, 16)}:00`; }
  if (d === jetzt.slice(0, 10)) for (let i = +jetzt.slice(11, 13) + 1; i < 24 && l.length < (stunde ? 2 : 3); i++) { const r = `${d}T${String(i).padStart(2, '0')}:00:00`; if (!l.includes(r) && r !== stunde) l.push(r); }
  return { stunde, zeiten: l.sort() };
};
// </fueWannRechnen>
const FUE_WANN_FELDER = ['d', 'r', 'rn', 'rp', 'rr', 'rd', 'rz'];
const fueWannKnopf = (cls, txt, fn, icon) => { const c = document.createElement('button'); c.type = 'button'; c.className = cls; if (icon) c.appendChild(fueSym(icon)); c.appendChild(document.createTextNode(txt)); c.addEventListener('click', fn); return c; };
/** Fälligkeit von t auf d ändern und vorher fragen, wenn dabei eine Erinnerung verloren ginge. Abbrechen ändert nichts */
const fueWannAendern = (root, anker, t, d, datum, weiter) => {
  const jetzt = fueWannJetzt(); const was = fueWannOffen(t, d, jetzt);
  if (!was) { fueWannTag(t, d, jetzt); weiter(); return; }
  const titel = was === 'ohne' ? 'Erinnerung behalten?' : 'Wann erinnern?';
  const b = fueWahlBlatt(root, anker, 380, titel); const w = document.createElement('div'); w.className = 'wdh wann'; b.box.appendChild(w);
  const nimm = (r) => { fueHaptik('light'); b.zu(); fueWannTag(t, d, jetzt, r); weiter(); };
  const ch = (txt, fn, icon) => fueWannKnopf('ch', txt, fn, icon); const chs = document.createElement('div'); chs.className = 'chs';
  if (was === 'ohne') chs.append(ch('Behalten', () => nimm(t.r), 'mdi:bell-outline'));
  else {
    const heute = jetzt.slice(0, 10); const morgen = fueWdhIso(fueWdhPlus(fueWdhDatum(heute), 'd', 1));
    const f = fueWannZeiten(heute, jetzt); const zeiten = [...(f.stunde ? [f.stunde] : f.zeiten.slice(-2)), `${morgen}T09:00:00`];
    chs.append(...zeiten.map((r) => ch(r === f.stunde ? 'In 1 Stunde' : datum(r), () => nimm(r))), ch('Andere …', () => fueKalender(root, anker, { titel: 'Wann erinnern?', d: zeiten[0].slice(0, 10), zeit: zeiten[0].slice(11, 16), datum }, nimm), 'mdi:clock-outline'));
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
  const b = fueWahlBlatt(root, anker, 380, 'Wann'); const w = document.createElement('div'); w.className = 'wdh wann feld'; b.box.appendChild(w);
  const setR = (r) => { t.r = r; t.rn = 0; t.rp = r ? k.person : ''; if (r && !t.d) t.d = r.slice(0, 10); fueWdhErinnerung(t); malen(); };
  // Was an ist, nimmt ein zweiter Tipp wieder weg. Ohne Fälligkeit bleibt die Erinnerung stehen, man sieht sie ja darunter
  let zuletzt = t.d || '';
  const setD = (d) => { if (d) zuletzt = d; if (d === t.d) { fueWannTag(t, '', jetzt, t.r || ''); malen(); } else fueWannAendern(root, anker, t, d, k.datum, malen); };
  const uhr = (r) => k.datum(r).slice(k.datum(r.slice(0, 10)).length + 1);
  const knopf = fueWannKnopf;
  const ch = (txt, an, fn, icon) => { const c = knopf('ch' + (an ? ' an' : ''), txt, () => { fueHaptik('light'); fn(); }, icon); c.setAttribute('aria-pressed', String(!!an)); if (icon) c.classList.add('frei'); return c; };
  const chs = (...l) => { const c = document.createElement('div'); c.className = 'chs'; c.append(...l); return c; };
  const kopf = (i, txt) => { const l = document.createElement('div'); l.className = 'wdl'; l.append(fueSym(i), document.createTextNode(txt)); return l; };
  const andereZeit = (am) => {
    const n = new Date(h); n.setHours(n.getHours() + 1, 0); const v = `${am}T09:00:00`; const r = t.r > jetzt ? t.r : v > jetzt ? v : `${fueWannJetzt(n).slice(0, 16)}:00`;
    fueKalender(root, anker, { titel: 'Erinnern', d: r.slice(0, 10), zeit: r.slice(11, 16), datum: k.datum }, setR);
  };
  const malen = () => {
    const stelle = [...w.querySelectorAll('button')].indexOf(root.activeElement);
    const tag = (n) => fueWdhIso(fueWdhPlus(h, 'd', n)); const wt = fueWdhTag(h);
    const tage = [...new Set([heute, tag(1), tag((6 - wt + 7) % 7 || 7), tag(8 - wt)])].sort(); const eigen = !!t.d && !tage.includes(t.d);
    const am = t.d || heute; const { stunde, zeiten } = fueWannZeiten(am, jetzt); const anders = !!t.r && t.r !== stunde && !zeiten.includes(t.r);
    const teile = [fueText('div', 'wdt', 'Wann'), kopf('mdi:calendar-blank-outline', 'Fällig'),
      chs(...tage.map((d) => ch(k.datum(d), t.d === d, () => setD(d))), ch(eigen ? k.datum(t.d) : 'Datum …', eigen, () => { if (eigen) setD(t.d); else fueKalender(root, anker, { titel: 'Fällig', d: t.d, monat: zuletzt }, (d) => { if (d !== t.d) setD(d); }); }, 'mdi:calendar-month-outline')),
      kopf('mdi:bell-outline', 'Erinnern'),
      chs(...(stunde ? [ch('In 1 Stunde', t.r === stunde, () => setR(t.r === stunde ? '' : stunde))] : []), ...zeiten.map((r) => ch(uhr(r), t.r === r, () => setR(t.r === r ? '' : r))),
        ch(anders ? (t.r.startsWith(am) ? uhr(t.r) : k.datum(t.r)) : 'Andere …', anders, () => { if (anders) setR(''); else andereZeit(am); }, 'mdi:clock-outline'))];
    if (k.ohnePush) {
      const oh = document.createElement('div'); oh.className = 'ohnep';
      oh.append(fueSym('mdi:cellphone-off', 18), fueText('span', '', 'Kein Handy verbunden: Die Erinnerung steht dann nur unter „Benachrichtigungen“ in Home Assistant. Für Push die Home-Assistant-App installieren und das Handy deiner Person zuordnen.'));
      teile.push(oh);
    }
    let s = null;
    if (k.wdh) {
      s = document.createElement('select'); s._nochmal = true; const rep = document.createElement('div'); rep.className = 'wrep'; rep.appendChild(s); const akt = t.rr ? JSON.stringify(t.rr) : '';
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
    kn.append(knopf('', 'Abbrechen', b.zu), knopf('an', 'Fertig', ende)); teile.push(kn);
    w.replaceChildren(...teile); if (s) fueWahl(s, root);
    if (stelle >= 0) { const x = w.querySelectorAll('button')[stelle]; if (x) x.focus({ preventScroll: true }); }
  };
  malen(); b.auf();
};
