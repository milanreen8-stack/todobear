// Blatt: am PC eine Spalte rechts mit ziehbarer Breite, am Handy ein Blatt von unten, das sich herunterziehen lässt.
// Breite, Schließen, Griffe und Tastatur gehören dem Baustein. Was darin steht, baut die Karte.
const FUE_BLATT_CSS = `
  .det .dzu{position:absolute;border:none;color:var(--secondary-text-color);cursor:pointer;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px;background:var(--m-sfh);width:44px;height:44px;top:16px;right:16px}
  .det .dzu:hover{background:rgba(var(--rgb-primary-text-color,255,255,255),.08)}
  .det .dgriff::after{content:'';position:absolute;left:3px;top:50%;width:2px;height:40px;margin-top:-20px;border-radius:2px;background:var(--divider-color)}
  .det .dgriff:hover::after,.det .dgriff.zieht::after{background:var(--primary-color)}
  .w.ueber .det .dgriff{display:none}
  ha-card.app .w.ueber > .det{top:20px}
  .det{background:transparent;padding:14px 12px;border-left:1px solid var(--divider-color)}
  @media (max-width:720px){
    .det .dgriff,.det .dzu{display:none}
  }
  /* Flach wie das Menü links, die Spalte liegt neben der Liste und nicht darüber (Milan 27.12.2026) */
  .w > .det{position:fixed;width:var(--detb, 340px);max-width:calc(100vw - 120px);z-index:6;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;top:calc(var(--header-height, 56px) + 12px);right:12px;bottom:12px;background:var(--m-sfc);border-left:none;border-radius:28px;scrollbar-width:none;padding:20px 22px 24px}
  .w > .det::-webkit-scrollbar{display:none}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 28px)}
  .w.ueber.mitdet > .haupt{visibility:hidden;padding-right:16px}
  .w.ueber > .det{width:auto;max-width:none;left:calc(var(--detl, 220px) + 4px)}
  @media (min-width:721px){
    .w > .det{padding:16px 18px 20px}
  }
  @media (min-width:721px){
    ha-card.app .w > .det{top:20px;right:20px;bottom:20px}
    ha-card.app .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 36px)}
    ha-card.app .det .dgriff{top:20px;bottom:20px;right:calc(var(--detb, 340px) + 16px)}
  }
  @media (min-width:1400px){
    :host{--detb:400px}
  }
  .dhandle{display:none}
  .det .dgriff{position:fixed;width:8px;cursor:col-resize;z-index:7;touch-action:none;top:calc(var(--header-height, 56px) + 12px);bottom:12px;right:calc(var(--detb, 340px) + 8px)}
  @media (max-width:720px){
    .w > .det{overflow:visible;border-top:1px solid var(--divider-color);position:static;width:auto;max-width:none;box-shadow:none;border-radius:0;background:transparent;padding:14px 16px}
    .w.mitdet > .haupt{padding-right:16px}
    .haupt > .det{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-height:calc(100% - 64px - env(safe-area-inset-top, 0px));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;z-index:21;margin:0;background:var(--m-sfc);border:none;border-radius:28px 28px 0 0;padding:10px 20px calc(24px + env(safe-area-inset-bottom, 0px));box-shadow:var(--m-sch2);animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1);padding-top:0}
    .haupt > .det::-webkit-scrollbar{display:none}
    /* Rollt ein Feld über die Tastatur, bleibt es unter dem Griffstreifen (54 px) */
    .haupt > .det :is(input,textarea,[contenteditable]){scroll-margin-top:62px}
    .haupt > .det .dhandle{display:flex;justify-content:center;align-items:flex-start;padding-top:12px;box-sizing:border-box;position:sticky;top:0;z-index:2;height:54px;margin:0 -20px 0;background:var(--m-sfc);touch-action:none;cursor:grab}
    .haupt > .det .dhandle::after{content:'';width:36px;height:4px;border-radius:2px;background:var(--m-ol)}
    .haupt > .det .dzu{display:flex !important;position:absolute;top:56px;right:16px;z-index:3}
    .haupt:has(> .det)::after{content:'';position:fixed;inset:0;background:var(--m-scrim);opacity:calc(1 - var(--zug, 0));z-index:20;animation:fue-m3-schleier .25s ease-out;transition:opacity var(--zugms, 0ms) var(--zugkurve, linear)}
    @media (prefers-reduced-motion: reduce){
      .haupt > .det,.haupt:has(> .det)::after{animation:none}
    }
  }
`;
/**
 * karte: trägt die Breite als --detb; rahmen: Raster (.w); inhalt: Spalte der Aufgaben (.haupt)
 * faehrtAb(): das Blatt beginnt zu schließen; zu(): es ist geschlossen
 */
const fueBlatt = (karte, rahmen, inhalt, { faehrtAb, zu }) => {
  const MERK = 'fue-listen-detb';
  let breite = parseInt(fueMerk(MERK) || '', 10); if (!(breite >= 260)) breite = 0;
  const gehen = new Set(); // Blätter, die gerade herunterfahren
  const wunsch = () => breite || (matchMedia('(min-width:1400px)').matches ? 400 : 340);
  const breiteSetzen = (hoechstens = Infinity) => {
    if (breite || wunsch() > hoechstens) karte.style.setProperty('--detb', `${Math.max(300, Math.min(wunsch(), hoechstens))}px`);
    else karte.style.removeProperty('--detb');
  };
  const handy = () => karte.clientWidth <= 720;
  const offen = () => inhalt.querySelector(':scope > .det');
  // Rechts neben den Aufgaben. Neben dem ausgeklappten Menü bleiben der Liste immer 340 px, dafür wird die Aufgabe schmaler.
  // Neben der Schiene liegt sie über der ganzen Aufgabenspalte, wenn der Liste weniger als 420 px bleiben.
  const lage = () => {
    if (!rahmen.classList.contains('mitdet') || handy()) { rahmen.classList.remove('ueber'); return; }
    const r = inhalt.getBoundingClientRect(); const schiene = rahmen.classList.contains('schiene');
    breiteSetzen(schiene ? Infinity : r.width - 52 - 340);
    const ueber = schiene && r.width - wunsch() - 44 < 420;
    rahmen.classList.toggle('ueber', ueber);
    if (ueber) karte.style.setProperty('--detl', `${Math.max(0, Math.round(r.left))}px`);
  };
  /** v: Tempo des Fingers in px/ms, dy: wie weit das Blatt schon gezogen ist */
  const schliessen = (d = offen(), v = 0, dy = 0) => {
    if (!d || !d.isConnected || getComputedStyle(d).position !== 'fixed' || matchMedia('(prefers-reduced-motion: reduce)').matches) { zu(); return; }
    if (gehen.has(d)) return; gehen.add(d);
    const rest = Math.max(1, d.offsetHeight - dy);
    const { ms, kurve } = fueAbfahrt(rest, v);
    d.style.willChange = 'transform'; d.style.transition = `transform ${ms}ms ${kurve}`; d.classList.add('zu'); faehrtAb();
    inhalt.style.setProperty('--zugms', ms + 'ms'); inhalt.style.setProperty('--zugkurve', kurve);
    requestAnimationFrame(() => { d.style.transform = 'translate3d(0,100%,0)'; inhalt.style.setProperty('--zug', '1'); });
    setTimeout(() => {
      zu();
      d.style.transform = ''; d.style.transition = ''; d.style.willChange = ''; d.classList.remove('zu'); gehen.delete(d);
      ['--zug', '--zugms', '--zugkurve'].forEach((k) => inhalt.style.removeProperty(k));
    }, ms + 20);
  };
  /** Griff an der linken Kante: Breite ziehen */
  const kante = () => {
    const k = document.createElement('div'); k.className = 'dgriff'; k.title = 'Breite ziehen';
    k.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { k.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      k.classList.add('zieht');
      const mv = (m) => { breite = Math.max(260, Math.min(Math.round(window.innerWidth * 0.7), Math.round(window.innerWidth - m.clientX))); breiteSetzen(); lage(); };
      const up = () => { k.classList.remove('zieht'); k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', up); k.removeEventListener('pointercancel', up); if (breite) fueMerk(MERK, String(breite)); };
      k.addEventListener('pointermove', mv); k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
    });
    return k;
  };
  const zugVon = (d) => fueZug(d, {
    malen: (teil) => inhalt.style.setProperty('--zug', String(teil)),
    zurueck: () => inhalt.style.removeProperty('--zug'),
    zu: (v, dy) => schliessen(d, v, dy),
  });
  /** Am Handy auch unter dem Streifen greifbar, bis zur Unterkante von kopf. Wer gerade darin tippt, zieht nicht. */
  const greifbarBis = (d, kopf) => fueGreifen(d, zugVon(d), (e, y) => handy() && d.parentNode === inhalt && !gehen.has(d)
    && !e.target.closest('.dhandle') && y <= kopf.getBoundingClientRect().bottom && !kopf.contains(d.getRootNode().activeElement));
  /** Griff oben am Handy: nach unten ziehen schließt */
  const griffOben = (d) => {
    const griff = document.createElement('div'); griff.className = 'dhandle'; griff.setAttribute('aria-hidden', 'true');
    const zug = zugVon(d);
    griff.addEventListener('pointerdown', (e) => { zug.an(e.clientY); try { griff.setPointerCapture(e.pointerId); } catch (er) { /* egal */ } });
    griff.addEventListener('pointermove', (e) => zug.zieht(e.clientY));
    griff.addEventListener('pointerup', zug.los); griff.addEventListener('pointercancel', zug.los);
    return griff;
  };
  /** Blatt über die Tastatur heben und das Feld in Sicht rollen; obenan(feld): dieses Feld an den oberen Rand;
   *  marke(feld): Lage der Schreibmarke in einem Feld, das höher sein kann als das Blatt (Notiz), sonst null */
  const mitTastatur = (d, obenan, marke) => {
    const felder = 'input:not(.vers),textarea,[contenteditable]';
    const aktiv = () => d.getRootNode().activeElement;
    const block = (t) => (obenan(t) ? 'start' : 'center');
    const rollen = (t, behavior) => {
      const m = marke(t); if (!m) { t.scrollIntoView({ block: block(t), behavior }); return; }
      const b = d.getBoundingClientRect(); // 62 px oben: Griffstreifen
      if (m.top < b.top + 62 || m.bottom > b.bottom - 24) d.scrollBy({ top: (m.top + m.bottom) / 2 - (b.top + 62 + b.bottom) / 2, behavior });
    };
    let aus = null, warDa = false, alt = '';
    aus = fueTastatur.an((mm) => {
      if (!d.isConnected) { if (warDa && aus) { aus(); aus = null; } return; }
      warDa = true;
      const u = handy() && d.parentNode === inhalt ? (mm.unten || 0) : 0;
      d.style.bottom = u ? u + 'px' : ''; d.style.maxHeight = u ? Math.max(180, mm.sicht - 56) + 'px' : '';
      d.style.borderBottomLeftRadius = d.style.borderBottomRightRadius = u ? '28px' : '';
      // Die App meldet jede Sekunde: nur rollen, wenn sich etwas geändert hat, sonst springt das Blatt beim Tippen und Rollen zurück
      const stand = `${u}|${mm.sicht}`; const neu = stand !== alt; alt = stand;
      const ak = aktiv();
      if (neu && u && ak && d.contains(ak) && ak.matches(felder)) requestAnimationFrame(() => rollen(ak, 'auto'));
    });
    d.addEventListener('focusin', (e) => {
      if (!handy() || !e.target.matches(felder)) return;
      const t = e.target;
      [320, 700].forEach((ms) => setTimeout(() => { if (aktiv() === t) rollen(t, 'smooth'); }, ms));
    });
  };
  /** neues, leeres Blatt mit Griffen und Schließen-Knopf */
  const neu = (obenan, marke) => {
    const d = document.createElement('div'); d.className = 'det';
    const x = document.createElement('button'); x.className = 'dzu'; x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.setAttribute('aria-label', 'Schließen');
    x.addEventListener('click', () => schliessen(d));
    d.append(griffOben(d), x, kante()); mitTastatur(d, obenan, marke);
    return d;
  };
  /** Solange das Blatt am Handy offen ist, zieht Rollen darin nicht die Seite mit */
  const sperren = (an) => { [document.documentElement, document.body].forEach((e) => { if (e) e.style.overscrollBehaviorY = an ? 'none' : ''; }); };
  breiteSetzen();
  return { neu, offen, lage, greifbarBis, schliessen, sperren, faehrt: (d) => gehen.has(d) };
};
