// Blatt: am PC eine Spalte rechts mit ziehbarer Breite, am Handy ein Blatt von unten, das sich herunterziehen lässt.
// Breite, Schließen, Griffe und Tastatur gehören dem Baustein. Was darin steht, baut die Karte.
const FUE_BLATT_CSS = `
  .w > .det{position:fixed;top:var(--header-height, 56px);right:0;bottom:0;width:var(--detb, 340px);max-width:calc(100vw - 120px);z-index:6;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;background:var(--primary-background-color);border-left:1px solid var(--divider-color);box-shadow:var(--m-sch3);padding:14px 16px 24px}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 16px)}
  .det .dzu{position:absolute;top:10px;right:10px;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
  .det .dzu:hover{background:rgba(var(--rgb-primary-text-color,255,255,255),.08)}
  .det .dgriff{position:fixed;top:var(--header-height, 56px);bottom:0;right:calc(var(--detb, 340px) - 4px);width:8px;cursor:col-resize;z-index:7;touch-action:none}
  .det .dgriff::after{content:'';position:absolute;left:3px;top:50%;width:2px;height:40px;margin-top:-20px;border-radius:2px;background:var(--divider-color)}
  .det .dgriff:hover::after,.det .dgriff.zieht::after{background:var(--primary-color)}
  .w.ueber > .det{left:var(--detl, 220px);width:auto;max-width:none}
  .w.ueber.mitdet > .haupt{padding-right:16px;visibility:hidden}
  .w.ueber .det .dgriff{display:none}
  ha-card.app .w.ueber > .det{top:20px}
  .det{background:transparent;padding:14px 12px;border-left:1px solid var(--divider-color)}
  @media (max-width:720px){
    .w > .det{position:static;width:auto;max-width:none;box-shadow:none;background:transparent;overflow:visible;padding:14px 12px}
    .w.mitdet > .haupt{padding-right:16px}
    .det .dgriff,.det .dzu{display:none}
    .w > .det{border-left:none;border-top:1px solid var(--divider-color)}
    .haupt > .det{background:rgba(var(--rgb-primary-color),.10);border:none;border-radius:0 0 13px 13px;margin:-4px 0 10px;padding:12px 12px 14px}
  }
  .w > .det{top:calc(var(--header-height, 56px) + 12px);right:12px;bottom:12px;background:var(--m-sfc);border-left:none;border-radius:28px;box-shadow:var(--m-schatten);padding:20px 22px 24px}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 28px)}
  .w.ueber.mitdet > .haupt{padding-right:16px}
  .w.ueber > .det{left:calc(var(--detl, 220px) + 4px)}
  @media (min-width:721px){
    .w > .det{padding:16px 18px 20px}
    .det .dzu{width:38px;height:38px;top:12px;right:12px}
  }
  @media (min-width:721px){
    ha-card.app .w > .det{top:20px;right:20px;bottom:20px}
    ha-card.app .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 36px)}
    ha-card.app .det .dgriff{top:20px;bottom:20px;right:calc(var(--detb, 340px) + 16px)}
  }
  .dhandle{display:none}
  .det .dgriff{top:calc(var(--header-height, 56px) + 12px);bottom:12px;right:calc(var(--detb, 340px) + 8px)}
  .det .dzu{background:var(--m-sfh);width:44px;height:44px;top:16px;right:16px}
  @media (max-width:720px){
    .w > .det{position:static;width:auto;max-width:none;box-shadow:none;border-radius:0;background:transparent;padding:14px 16px}
    .w.mitdet > .haupt{padding-right:16px}
    .haupt > .det{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-height:calc(100% - 64px - env(safe-area-inset-top, 0px));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;z-index:21;margin:0;background:var(--m-sfc);border:none;border-radius:28px 28px 0 0;padding:10px 20px calc(24px + env(safe-area-inset-bottom, 0px));box-shadow:var(--m-sch2);animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1)}
    .haupt > .det{padding-top:0}
    .haupt > .det::-webkit-scrollbar{display:none}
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
  const breiteSetzen = () => { if (breite) karte.style.setProperty('--detb', breite + 'px'); };
  const handy = () => karte.clientWidth <= 720;
  const offen = () => inhalt.querySelector(':scope > .det');
  // Rechts neben den Aufgaben. Bleiben daneben weniger als 420 px für die Aufgaben (schmales Fenster),
  // liegt es stattdessen über der ganzen Aufgabenspalte.
  const lage = () => {
    if (!rahmen.classList.contains('mitdet') || handy()) { rahmen.classList.remove('ueber'); return; }
    const r = inhalt.getBoundingClientRect();
    const ueber = r.width - (breite || 340) - 44 < 420;
    rahmen.classList.toggle('ueber', ueber);
    if (ueber) karte.style.setProperty('--detl', `${Math.max(0, Math.round(r.left))}px`);
  };
  /** v: Tempo des Fingers in px/ms, dy: wie weit das Blatt schon gezogen ist */
  const schliessen = (d = offen(), v = 0, dy = 0) => {
    if (!d || !d.isConnected || getComputedStyle(d).position !== 'fixed' || matchMedia('(prefers-reduced-motion: reduce)').matches) { zu(); return; }
    if (gehen.has(d)) return; gehen.add(d);
    const rest = Math.max(1, d.offsetHeight - dy);
    let ms = 320, kurve = 'cubic-bezier(.3,0,.2,1)';
    if (v > 0.15) { ms = Math.round(Math.max(220, Math.min(380, (rest / v) * 1.8))); const y1 = Math.min(1, (0.25 * v * ms) / rest); kurve = `cubic-bezier(.25,${y1.toFixed(3)},.4,1)`; }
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
  /** Griff oben am Handy: nach unten ziehen schließt */
  const griffOben = (d) => {
    const griff = document.createElement('div'); griff.className = 'dhandle'; griff.setAttribute('aria-hidden', 'true');
    let y0 = null, dy = 0, vy = 0, yl = 0, tl = 0, raf = 0;
    const malen = () => { raf = 0; d.style.transform = dy ? `translate3d(0,${dy}px,0)` : ''; inhalt.style.setProperty('--zug', String(Math.min(1, dy / Math.max(1, d.offsetHeight)))); };
    griff.addEventListener('pointerdown', (e) => { y0 = e.clientY; yl = e.clientY; tl = performance.now(); dy = 0; vy = 0; d.style.transition = 'none'; d.style.willChange = 'transform'; try { griff.setPointerCapture(e.pointerId); } catch (er) { /* egal */ } });
    griff.addEventListener('pointermove', (e) => {
      if (y0 === null) return;
      const t = performance.now(); if (t > tl) vy = 0.7 * vy + 0.3 * ((e.clientY - yl) / (t - tl)); yl = e.clientY; tl = t;
      const roh = e.clientY - y0; dy = roh > 0 ? roh : -Math.min(24, Math.sqrt(-roh) * 3);
      if (!raf) raf = requestAnimationFrame(malen);
    });
    const los = () => {
      if (y0 === null) return; y0 = null; cancelAnimationFrame(raf); raf = 0;
      if (dy > 110 || (vy > 0.45 && dy > 20)) schliessen(d, Math.max(0, vy), dy);
      else { d.style.transition = 'transform .32s cubic-bezier(.34,1.56,.64,1)'; d.style.transform = ''; d.style.willChange = ''; dy = 0; inhalt.style.removeProperty('--zug'); }
    };
    griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
    return griff;
  };
  /** Blatt über die Tastatur heben und das Feld in Sicht rollen; obenan(feld): dieses Feld an den oberen Rand */
  const mitTastatur = (d, obenan) => {
    const felder = 'input:not(.vers),textarea,[contenteditable]';
    const aktiv = () => d.getRootNode().activeElement;
    const block = (t) => (obenan(t) ? 'start' : 'center');
    let aus = null, warDa = false;
    aus = fueTastatur.an((mm) => {
      if (!d.isConnected) { if (warDa && aus) { aus(); aus = null; } return; }
      warDa = true;
      const u = handy() && d.parentNode === inhalt ? (mm.unten || 0) : 0;
      d.style.bottom = u ? u + 'px' : ''; d.style.maxHeight = u ? Math.max(180, mm.sicht - 56) + 'px' : '';
      d.style.borderBottomLeftRadius = d.style.borderBottomRightRadius = u ? '28px' : '';
      const ak = aktiv();
      if (u && ak && d.contains(ak) && ak.matches(felder)) requestAnimationFrame(() => ak.scrollIntoView({ block: block(ak) }));
    });
    d.addEventListener('focusin', (e) => {
      if (!handy() || !e.target.matches(felder)) return;
      const t = e.target;
      [320, 700].forEach((ms) => setTimeout(() => { if (aktiv() === t) t.scrollIntoView({ block: block(t), behavior: 'smooth' }); }, ms));
    });
  };
  /** neues, leeres Blatt mit Griffen und Schließen-Knopf */
  const neu = (obenan) => {
    const d = document.createElement('div'); d.className = 'det';
    const x = document.createElement('button'); x.className = 'dzu'; x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.setAttribute('aria-label', 'Schließen');
    x.addEventListener('click', () => schliessen(d));
    d.append(griffOben(d), x, kante()); mitTastatur(d, obenan);
    return d;
  };
  /** Solange das Blatt am Handy offen ist, zieht Rollen darin nicht die Seite mit */
  const sperren = (an) => { [document.documentElement, document.body].forEach((e) => { if (e) e.style.overscrollBehaviorY = an ? 'none' : ''; }); };
  breiteSetzen();
  return { neu, offen, lage, schliessen, sperren, faehrt: (d) => gehen.has(d) };
};
