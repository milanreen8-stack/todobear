// Titelleiste der App am Handy: Der große Titel blendet beim Rollen aus, bevor ihn die Leiste oben abschneidet, der kleine
// in der Leiste blendet dafür ein. Beides hängt an der Rollposition (ViewTimeline), nicht an einer Uhr: Es folgt dem Finger
// und läuft auch rückwärts. Unter der Leiste liegt beim Rollen ein weicher Rand, damit die Zeilen nicht hart abreißen.
// Kennt der Browser keine ViewTimeline, blendet der kleine Titel ein, sobald der große ganz verschwunden ist.
const FUE_TITELLEISTE_CSS = `
  @media (max-width:720px){
    ha-card.app .appbar .abt{opacity:0;transition:opacity .2s}
    ha-card.app.gerollt .appbar .abt{opacity:1}
    ha-card.app .appbar::after{content:'';position:absolute;left:0;right:0;top:100%;height:16px;pointer-events:none;background:linear-gradient(var(--m-sf),transparent);opacity:0}
    ha-card.app.gerollt .appbar::after{opacity:1}
  }
`;
/** leiste: die Leiste oben, klein: ihr Titel. ziel(titel, zeile) nennt nach jedem Zeichnen den großen Titel der Ansicht
 *  (oder null) und die kleine Zeile darüber (Datum, „13 offen“). */
const fueTitelleiste = (karte, leiste, klein) => {
  const weich = typeof ViewTimeline === 'function' && typeof ScrollTimeline === 'function';
  let titel = null; let zeile = null; let hoehe = 0; let laeuft = []; let io = null;
  const an = (el, bilder, timeline, von, bis, mehr) => { laeuft.push(el.animate(bilder, { fill: 'both', timeline, rangeStart: von, rangeEnd: bis, ...mehr })); };
  const loesen = () => { laeuft.forEach((a) => a.cancel()); laeuft = []; if (io) { io.disconnect(); io = null; } };
  const binden = () => {
    loesen();
    if (!titel || !hoehe) { karte.classList.remove('gerollt'); return; }
    if (!weich) {
      const meldung = (es) => karte.classList.toggle('gerollt', !es[es.length - 1].isIntersecting);
      const rand = `-${hoehe}px 0px 0px 0px`;
      try { io = new IntersectionObserver(meldung, { root: document, rootMargin: rand }); } catch (e) { io = new IntersectionObserver(meldung, { rootMargin: rand }); }
      io.observe(titel); return;
    }
    // exit 0 %: Oberkante erreicht die Leiste, exit 100 %: ganz dahinter
    const lage = (el) => new ViewTimeline({ subject: el, inset: [CSS.px(hoehe), 'auto'] });
    const aus = [{ opacity: 1 }, { opacity: 0 }];
    const t = lage(titel);
    an(titel, aus, t, 'exit 0%', 'exit 65%');
    if (zeile) an(zeile, aus, lage(zeile), 'exit -40%', 'exit 40%');
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    an(klein, ruhig ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], t, 'exit 50%', 'exit 100%');
    if (t.source) an(leiste, [{ opacity: 0 }, { opacity: 1 }], new ScrollTimeline({ source: t.source }), '0px', '24px', { pseudoElement: '::after' });
  };
  new ResizeObserver(() => { hoehe = leiste.offsetHeight; karte.style.setProperty('--abh', hoehe + 'px'); binden(); }).observe(leiste);
  return { ziel: (t, z) => { if (t === titel && z === zeile) return; titel = t; zeile = z; binden(); } };
};
