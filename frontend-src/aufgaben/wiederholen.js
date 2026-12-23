// Wiederkehrende Aufgaben: Rhythmus (⚙ rr, docs/data-format.md), Auswahl im Detailblatt, „Eigener Rhythmus“.
// Die nächste Aufgabe legt nur die Integration an (recurring.py), hier steht, wann sie wäre.
const FUE_WDH_CSS = `
  .wdh{padding:0 4px 4px}
  .wdh .wdt{font-size:18px;line-height:24px;font-weight:700;padding:6px 10px 14px}
  .wdh .wdz{display:flex;align-items:center;gap:10px;padding:0 10px;min-height:44px}
  .wdh .wdz > span{font-size:16px}
  .wdh .stp{display:flex;align-items:center;background:var(--m-sfh);border-radius:22px}
  .wdh .stp button{width:44px;height:44px;border:none;background:none;color:var(--m-p);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:20px}
  .wdh .stp b{min-width:24px;text-align:center;font-size:16px}
  .wdh .chs{display:flex;flex-wrap:wrap;gap:6px;padding:12px 10px 0}
  .wdh .ch{display:flex;align-items:center;justify-content:center;min-height:0;line-height:20px;height:36px;box-sizing:border-box;padding:0 14px;border:1px solid var(--m-olv);border-radius:10px;background:none;color:var(--m-onv);font:inherit;font-size:14px;font-weight:500;cursor:pointer}
  .wdh .ch.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc);font-weight:600}
  .wdh .eh .ch{text-transform:capitalize}
  .wdh .tage{flex-wrap:nowrap;justify-content:space-between}
  .wdh .tage .ch{flex:1 1 0;min-width:0;max-width:44px;height:40px;padding:0;border-radius:20px}
  .wdh .wdl{font-size:12px;font-weight:600;color:var(--m-onv);padding:18px 10px 0}
  .wdh .wdi{font-size:13px;line-height:18px;color:var(--m-onv);padding:10px 10px 0;min-height:36px}
  .wdh .wdk{display:flex;justify-content:flex-end;gap:8px;padding:14px 6px 6px}
  .wdh .wdk button{height:44px;padding:0 20px;border:none;border-radius:22px;background:none;color:var(--m-p);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
  .wdh .wdk .an{background:var(--m-p);color:var(--m-onp)}
`;
// <fueWdhRechnen>
// Dieselben Regeln wie custom_components/todo_app/rhythm.py, beide geprüft mit tests/fixtures/rhythm.json
const fueWdhTag = (d) => d.getDay() || 7;
const fueWdhIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fueWdhDatum = (s) => new Date(`${s}T00:00:00`);
const fueWdhPlus = (d, u, n, t) => {
  if (u === 'd' || u === 'w') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n * (u === 'w' ? 7 : 1));
  const mo = d.getMonth() + (u === 'y' ? 12 : 1) * n;
  return new Date(d.getFullYear(), mo, Math.min(t || d.getDate(), new Date(d.getFullYear(), mo + 1, 0).getDate()));
};
/** Der Termin danach. plan: Termin im Rhythmus, faellig: wohin er verschoben wurde (sonst gleich), fertig: Tag der
 *  Erledigung. Verpasstes wird ausgelassen. */
const fueWdhNaechster = (rr, plan, faellig, fertig) => {
  if (rr.a) return fueWdhIso(fueWdhPlus(fueWdhDatum(fertig), rr.u, rr.n));
  const nach = [plan, faellig, fertig].sort().pop(); const p = fueWdhDatum(plan);
  for (let i = 0; i < 40000; i++) {
    const am = rr.u === 'w' ? rr.w.map((w) => new Date(p.getFullYear(), p.getMonth(), p.getDate() - fueWdhTag(p) + w + 7 * rr.n * i)) : [fueWdhPlus(p, rr.u, rr.n * (i + 1), rr.t)];
    const d = am.map(fueWdhIso).find((x) => x > nach); if (d) return d;
  }
  return nach;
};
/** Erinnerung bezogen auf den Termin im Rhythmus: [Tage, Uhrzeit], damit Verschieben sie nicht für immer ändert */
const fueWdhErinnerung = (m) => {
  if (m.rr && m.r) m.rz = [Math.round((fueWdhDatum(m.r.slice(0, 10)) - fueWdhDatum(m.rd || m.d)) / 864e5), m.r.slice(11, 16)]; else delete m.rz;
};
/** Rhythmus wählen (null: nie). Ohne Fälligkeit beginnt er heute, bei Wochentagen am nächsten passenden Tag */
const fueWdhSetzen = (m, rr, heute) => {
  delete m.rd;
  if (rr) {
    m.rr = rr;
    if (!m.d) m.d = rr.w && !rr.w.includes(fueWdhTag(fueWdhDatum(heute))) ? fueWdhNaechster(rr, heute, heute, heute) : heute;
  } else delete m.rr;
  fueWdhErinnerung(m);
};
/** Fälligkeit ändern. Ohne Datum keine Wiederholung. Die erste Aufgabe einer Reihe bestimmt den Rhythmus, er geht also mit;
 *  bei einer späteren (sie hat ⚙ rd) wird nur diese eine verschoben. */
const fueWdhFaellig = (m, d) => {
  m.d = d; if (!m.rr) return;
  if (!d) { fueWdhSetzen(m, null); return; }
  if (m.rd) return;
  const t = fueWdhDatum(d); const rr = { ...m.rr };
  if (rr.w && rr.w.length === 1) rr.w = [fueWdhTag(t)];
  if (rr.t) rr.t = t.getDate();
  m.rr = rr; fueWdhErinnerung(m);
};
// </fueWdhRechnen>
const FUE_WDH_EINHEIT = { d: ['Täglich', 'Tag', 'Tage'], w: ['Wöchentlich', 'Woche', 'Wochen'], m: ['Monatlich', 'Monat', 'Monate'], y: ['Jährlich', 'Jahr', 'Jahre'] };
/** Wie ein Rhythmus heißt; d: Fälligkeit (für den Tag im Jahr), kurz: ohne die Tage in Klammern */
const fueWdhText = (rr, d, kurz) => {
  if (!rr) return 'Nie';
  const [jede, eins, viele] = FUE_WDH_EINHEIT[rr.u];
  if (rr.a) return kurz ? `Nach ${rr.n} ${rr.n > 1 ? viele : eins}` : `${rr.n} ${rr.n > 1 ? viele : eins} nach Erledigung`;
  const werktags = rr.u === 'w' && rr.w.join('') === '12345';
  const name = rr.n > 1 ? `Alle ${rr.n} ${viele}` : werktags ? 'Werktags' : jede;
  if (kurz || rr.u === 'd') return name;
  const am = rr.u === 'w' ? (werktags ? 'Mo bis Fr' : rr.w.map((w) => fueWtName(w - 1)).join(', ')) : rr.u === 'm' ? `am ${rr.t}.` : d ? fueWdhDatum(d).toLocaleDateString(fueLoc(), { day: 'numeric', month: 'numeric' }) : '';
  return am ? `${name} (${am})` : name;
};
/** Auswahl für das Feld: [Wert, Text, kurzer Text für das schmale Feld] */
const fueWdhListe = (d, rr) => {
  const t = fueWdhDatum(d); const w = [fueWdhTag(t)]; const tag = t.getDate();
  const l = [null, { u: 'd', n: 1 }, { u: 'w', n: 1, w: [1, 2, 3, 4, 5] }, { u: 'w', n: 1, w }, { u: 'w', n: 2, w }, { u: 'm', n: 1, t: tag }, { u: 'y', n: 1, t: tag }];
  if (rr && !l.some((x) => JSON.stringify(x) === JSON.stringify(rr))) l.push(rr);
  return [...l.map((x) => [x ? JSON.stringify(x) : '', fueWdhText(x, d), fueWdhText(x, d, true)]), ['?', 'Eigener Rhythmus …']];
};
/** Blatt „Eigener Rhythmus“; root: hier hinein, anker: das Feld (am PC steht es daneben), fertig(rr) */
const fueWdhEigen = (root, anker, rr0, d, fertig) => {
  const heute = fueWdhIso(new Date()); const f = d || heute; const dt = fueWdhDatum(f);
  const r = { n: 1, w: [fueWdhTag(dt)], u: 'w', a: 0, ...(rr0 || {}) }; if (!r.w || !r.w.length) r.w = [fueWdhTag(dt)];
  const rein = () => ({ u: r.u, n: r.n, ...(r.a ? { a: 1 } : r.u === 'w' ? { w: r.w } : r.u === 'd' ? {} : { t: r.t || dt.getDate() }) });
  const handy = window.innerWidth <= 720;
  const sch = document.createElement('div'); sch.className = 'wahl-s';
  const box = document.createElement('div'); box.className = 'wahl' + (handy ? ' unten' : ''); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Eigener Rhythmus');
  const taste = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(); } };
  const zu = () => { sch.remove(); box.remove(); document.removeEventListener('keydown', taste, true); };
  document.addEventListener('keydown', taste, true); sch.addEventListener('click', zu);
  if (handy) box.appendChild(fueText('div', 'wgriff', ''));
  const w = document.createElement('div'); w.className = 'wdh'; box.appendChild(w);
  const knopf = (cls, t, fn) => { const b = fueText('button', cls, t); b.type = 'button'; if (cls.startsWith('ch')) b.setAttribute('aria-pressed', String(cls.endsWith(' an'))); b.addEventListener('click', fn); return b; };
  const malen = () => {
    const stp = document.createElement('div'); stp.className = 'stp';
    const mi = knopf('', '', () => { r.n = Math.max(1, r.n - 1); malen(); }); mi.appendChild(fueSym('mdi:minus')); mi.setAttribute('aria-label', 'Weniger');
    const pl = knopf('', '', () => { r.n = Math.min(99, r.n + 1); malen(); }); pl.appendChild(fueSym('mdi:plus')); pl.setAttribute('aria-label', 'Mehr');
    stp.append(mi, fueText('b', '', String(r.n)), pl);
    const z = document.createElement('div'); z.className = 'wdz'; z.append(fueText('span', '', fueDe() ? 'Alle' : 'Every'), stp);
    const eh = document.createElement('div'); eh.className = 'chs eh';
    Object.entries(FUE_WDH_EINHEIT).forEach(([u, [, e, m]]) => eh.appendChild(knopf('ch' + (r.u === u ? ' an' : ''), r.n > 1 ? m : e, () => { r.u = u; malen(); })));
    const tg = document.createElement('div'); tg.className = 'chs tage';
    [0, 1, 2, 3, 4, 5, 6].map((i) => fueWtName(i)).forEach((t, i) => tg.appendChild(knopf('ch' + (r.w.includes(i + 1) ? ' an' : ''), t, () => { const n = r.w.includes(i + 1) ? r.w.filter((y) => y !== i + 1) : [...r.w, i + 1].sort(); if (n.length) r.w = n; malen(); })));
    const ab = document.createElement('div'); ab.className = 'chs';
    ab.append(knopf('ch' + (r.a ? '' : ' an'), 'Fester Rhythmus', () => { r.a = 0; malen(); }), knopf('ch' + (r.a ? ' an' : ''), 'Ab Erledigung', () => { r.a = 1; malen(); }));
    const n = fueWdhDatum(fueWdhNaechster(rein(), f, f, heute)).toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' });
    const inf = fueText('div', 'wdi', r.a ? `Zählt ab dem Tag, an dem du abhakst. Heute abgehakt, wieder fällig am ${n}` : `Zählt ab der Fälligkeit, auch wenn du später abhakst. Danach wieder am ${n}`);
    const k = document.createElement('div'); k.className = 'wdk';
    k.append(knopf('', 'Abbrechen', zu), knopf('an', 'Fertig', () => { zu(); fertig(rein()); }));
    w.replaceChildren(fueText('div', 'wdt', 'Eigener Rhythmus'), z, eh, ...(r.u === 'w' && !r.a ? [fueText('div', 'wdl', 'An diesen Tagen'), tg] : []), fueText('div', 'wdl', 'Nächster Termin'), ab, inf, k);
  };
  malen(); root.append(sch, box); if (handy) fueWegziehen(box, sch, zu);
  if (!handy) {
    const b = anker.getBoundingClientRect(); const br = 380; box.style.width = br + 'px';
    box.style.left = Math.min(b.left, window.innerWidth - br - 12) + 'px';
    box.style.top = Math.max(12, Math.min(b.bottom + 6, window.innerHeight - box.offsetHeight - 12)) + 'px';
  }
};
