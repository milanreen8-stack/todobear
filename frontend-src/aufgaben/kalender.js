// Eigener Kalender mit Uhrzeit als Blatt. Nicht der des Geräts: Was man dort wählt, kam auf Android nicht an, und ob ein
// Vorschlag bestätigt oder abgebrochen wurde, sagt der Browser nicht.
const FUE_KAL_CSS = `
  .wahl.unten:has(> .kal){max-height:94vh}
  .kal .wdt{padding-bottom:6px}
  .kal .wdi{padding-top:0;min-height:0}
  .kal .wdk{position:sticky;bottom:env(safe-area-inset-bottom,0px);z-index:1;background:var(--m-sfc)}
  .kal .kk{display:flex;align-items:center;padding:0 0 4px 10px}
  .kal .kk b{flex:1;font-size:16px;font-weight:600}
  .kal .kk button{width:48px;height:48px;border:none;border-radius:24px;background:none;color:var(--m-onv);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:24px}
  /* fünf Wochen hoch, damit das Blatt beim Blättern kaum springt */
  .kal .kt{min-height:260px;align-content:start;display:grid;grid-template-columns:repeat(7,1fr);justify-items:center;row-gap:2px}
  .kal .kt span{font-size:12px;font-weight:600;color:var(--m-onv);line-height:28px}
  .kal .kt button{width:44px;max-width:100%;height:44px;box-sizing:border-box;padding:0;border:none;border-radius:22px;background:none;color:var(--m-on);font:inherit;font-size:16px;cursor:pointer}
  .kal .kt .alt{color:var(--m-onv);opacity:.55}
  .kal .kt .alt:disabled{opacity:.38;cursor:default}
  .kal .kt .heute{border:1px solid var(--m-p);color:var(--m-p)}
  .kal .kt .an{background:var(--m-p);border-color:transparent;color:var(--m-onp);font-weight:600;opacity:1}
  .kal .ku{position:relative;display:flex;justify-content:center;align-items:center;gap:8px;margin:12px 10px 0}
  .kal .ku::before{content:'';position:absolute;left:0;right:0;top:44px;height:44px;border-radius:14px;background:var(--m-sfh)}
  .kal .ku > b{position:relative;font-size:22px}
  .kal .rad{position:relative;width:84px;height:132px;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;touch-action:pan-y}
  .kal .rad::-webkit-scrollbar{display:none}
  .kal .rad::before,.kal .rad::after{content:'';display:block;height:44px}
  .kal .rad button{display:block;width:100%;height:44px;padding:0;border:none;background:none;color:var(--m-onv);opacity:.6;font:inherit;font-size:20px;scroll-snap-align:center;cursor:pointer}
  .kal .rad .an{color:var(--m-on);opacity:1;font-size:22px;font-weight:700}
  .kal .wdk button:disabled{opacity:.38;cursor:default}
`;
/** w: { titel, d: Tag, monat: Tag, dessen Monat ohne d zuerst da ist, zeit: Stunde und Minute (dann mit Uhrzeit und nur ab jetzt), datum: Funktion für die Anzeige, zu: beim Schließen }. fertig(Tag) oder fertig(TagTHH:MM:00) */
const fueKalender = (root, anker, w, fertig) => {
  const h = new Date(); const heute = fueWdhIso(h); const b = fueWahlBlatt(root, anker, 360, w.titel, w.zu);
  let tag = w.d || (w.zeit ? heute : ''); let [std, min] = (w.zeit || '00:00').split(':'); const erster = fueWdhDatum(tag || w.monat || heute); erster.setDate(1);
  const k = document.createElement('div'); k.className = 'wdh kal'; b.box.appendChild(k);
  const wert = () => `${tag}T${std}:${min}:00`;
  const kopf = document.createElement('div'); kopf.className = 'kk'; const name = fueText('b', '', ''); name.setAttribute('aria-live', 'polite');
  const tage = document.createElement('div'); tage.className = 'kt'; const info = fueText('div', 'wdi', ''); const ok = fueWannKnopf('an', 'Fertig', () => { b.zu(); fertig(wert()); });
  const pruefen = () => { const vorbei = wert() <= fueWannJetzt(); ok.disabled = vorbei; info.textContent = vorbei ? `Schon vorbei: ${w.datum(wert())}` : w.datum(wert()); };
  const malen = () => {
    name.textContent = erster.toLocaleDateString(fueLoc(), { month: 'long', year: 'numeric' }); const anz = new Date(erster.getFullYear(), erster.getMonth() + 1, 0).getDate();
    const zellen = [0, 1, 2, 3, 4, 5, 6].map((i) => fueText('span', '', fueWtName(i)));
    for (let n = 1; n <= anz; n++) {
      const d = new Date(erster.getFullYear(), erster.getMonth(), n); const iso = fueWdhIso(d); const z = fueWannKnopf([iso < heute ? 'alt' : '', iso === heute ? 'heute' : '', iso === tag ? 'an' : ''].join(' '), String(n), () => {
        fueHaptik('light'); if (!w.zeit) { b.zu(); fertig(iso); return; }
        tag = iso; malen(); const neu = tage.querySelector('.an'); if (neu) neu.focus({ preventScroll: true });
      });
      z.setAttribute('aria-label', d.toLocaleDateString(fueLoc(), { weekday: 'long', day: 'numeric', month: 'long' })); z.setAttribute('aria-pressed', String(iso === tag));
      if (w.zeit && iso < heute) z.disabled = true; if (n === 1) z.style.gridColumnStart = fueWdhTag(d); zellen.push(z);
    }
    tage.replaceChildren(...zellen); if (w.zeit) pruefen();
  };
  const pfeil = (icon, txt, n) => { const p = document.createElement('button'); p.type = 'button'; p.setAttribute('aria-label', txt); p.appendChild(fueSym(icon)); p.addEventListener('click', () => { erster.setMonth(erster.getMonth() + n); malen(); }); return p; };
  kopf.append(name, pfeil('mdi:chevron-left', 'Voriger Monat', -1), pfeil('mdi:chevron-right', 'Nächster Monat', 1));
  /** Spalte zum Drehen; was in der Mitte steht, gilt */
  const rad = (txt, werte, akt, setzen) => {
    const r = document.createElement('div'); r.className = 'rad'; r.setAttribute('role', 'group'); r.setAttribute('aria-label', txt);
    const kn = werte.map((v, i) => fueWannKnopf('', v, () => r.scrollTo({ top: i * 44, behavior: fueRuhig() ? 'auto' : 'smooth' }))); r.append(...kn);
    const mitte = (i) => { kn.forEach((x, n) => { x.classList.toggle('an', n === i); x.setAttribute('aria-pressed', String(n === i)); }); };
    let zuletzt = werte.indexOf(akt); mitte(zuletzt);
    r.addEventListener('scroll', () => { const i = Math.max(0, Math.min(werte.length - 1, Math.round(r.scrollTop / 44))); if (i === zuletzt) return; zuletzt = i; mitte(i); setzen(werte[i]); pruefen(); }, { passive: true });
    r._hin = () => { r.scrollTop = zuletzt * 44; }; r.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); return r; // Drehen zieht nicht das Blatt weg
  };
  const zwei = (n) => String(n).padStart(2, '0'); const minuten = [...new Set([...Array.from({ length: 12 }, (_, i) => zwei(i * 5)), min])].sort();
  const uhr = document.createElement('div'); uhr.className = 'ku';
  const raeder = w.zeit ? [rad('Stunde', Array.from({ length: 24 }, (_, i) => zwei(i)), std, (v) => { std = v; }), rad('Minute', minuten, min, (v) => { min = v; })] : [];
  if (w.zeit) uhr.append(raeder[0], fueText('b', '', ':'), raeder[1]);
  const kn = document.createElement('div'); kn.className = 'wdk'; kn.append(fueWannKnopf('', 'Abbrechen', b.zu)); if (w.zeit) kn.appendChild(ok);
  k.append(fueText('div', 'wdt', w.titel), ...(w.zeit ? [info] : []), kopf, tage, ...(w.zeit ? [uhr] : []), kn); malen(); b.auf(); raeder.forEach((r) => r._hin());
};
