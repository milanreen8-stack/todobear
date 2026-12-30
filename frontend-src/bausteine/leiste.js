// Untere Leiste am Handy: Knöpfe für die Bereiche und der FAB. Welcher Knopf gewählt ist, die Bewegung der Markierung und
// ob die Leiste gerade Platz macht, gehört dem Baustein. Die Karte benutzt nur, was fueLeiste zurückgibt. Klassen am
// äußeren Element: lt-da (es gibt eine Leiste), lt-weg (macht Platz), lt-flott, lt-gleich und lt-sacht (Tempo dabei).
const FUE_LEISTE_CSS = `
  .leiste{display:none}
  @media (max-width:720px){
    .leiste.lt-da{display:flex;justify-content:center;position:fixed;left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px));z-index:6;gap:12px;align-items:center;transition:transform .4s cubic-bezier(.2,0,0,1),opacity .3s}
    .leiste.lt-da.lt-sacht{transition:transform .4s cubic-bezier(.2,0,0,1) .06s,opacity .25s .06s}
    .leiste.lt-da.lt-weg{transform:translate3d(0,calc(100% + 48px),0);opacity:0;pointer-events:none}
    .leiste.lt-da.lt-weg.lt-flott{transition:transform .24s cubic-bezier(.3,0,.8,.15),opacity .18s}
    .leiste.lt-da.lt-weg.lt-gleich{transition:none}
    .lp{flex:0 1 auto;min-width:0;height:64px;box-sizing:border-box;border-radius:32px;background:var(--m-sfh);display:flex;align-items:center;gap:4px;padding:0 8px;box-shadow:var(--m-schatten)}
    .lb{height:48px;min-width:48px;flex:none;border:none;border-radius:24px;background:none;color:var(--m-onv);display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:0 12px;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px;transition:background-color .25s,color .25s;-webkit-tap-highlight-color:transparent}
    .lb.an{background:var(--m-sc);color:var(--m-onsc);padding:0 16px 0 12px;--mdc-icon-size:22px;min-width:0}
    .lb ha-icon,.lb span{flex:none}
    .lb:not(.an,.geht) span{display:none}
    .lb span{max-width:clamp(92px,100vw - 288px,140px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .fab{flex:none;width:64px;height:64px;border:none;border-radius:20px;background:var(--m-tc);color:var(--m-ontc);display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:28px;box-shadow:var(--m-schatten);transition:border-radius .3s var(--m-feder)}
    .fab:active{border-radius:32px}
    .fab.lt-aus{display:none}
  }
  @media (max-width:379px){
    .leiste.lt-da{gap:10px}
    .lp{padding:0 6px;gap:0}
    .lb{min-width:44px;padding:0 10px}
    .lb.an{padding:0 12px 0 10px}
    .lb span{max-width:calc(100vw - 258px)}
  }
`;
const FUE_LEISTE_HTML = '<nav class="leiste" aria-label="Bereiche"><div class="lp"></div><button class="fab" aria-label="Neue Aufgabe"><ha-icon icon="mdi:plus"></ha-icon></button></nav>';
/** el: Element aus FUE_LEISTE_HTML; ziele: Kennungen der Knöpfe; waehlen(ziel) und neu() beim Tippen */
const fueLeiste = (el, ziele, waehlen, neu) => {
  const fab = el.querySelector('.fab'); fab.addEventListener('click', () => neu());
  const gruende = new Map(); let stand = ''; let breiten = null; let da = false;
  // Die Knöpfe bleiben über alle Neuzeichnungen stehen; beim Wechsel wächst die Markierung am neuen Knopf auf, am alten
  // schrumpft sie.
  const lbs = ziele.map((z) => {
    const b = document.createElement('button'); b.className = 'lb'; b.append(document.createElement('ha-icon'), document.createElement('span'));
    b.addEventListener('click', () => waehlen(z)); return b;
  });
  el.querySelector('.lp').replaceChildren(...lbs);
  return {
    el,
    /** es gibt eine Leiste (gebunden an die Breite per CSS) */
    da(v) { da = v; el.classList.toggle('lt-da', v); },
    /** Platz machen und zurückkommen. Mehrere Gründe zugleich sind möglich; art: '', 'flott' oder 'gleich' (ohne
     *  Bewegung); sacht: kommt mit kleiner Verzögerung zurück */
    weg(grund, v, art = '', sacht = false) {
      if (v) gruende.set(grund, art); else if (!gruende.delete(grund) && !sacht) { el.classList.remove('lt-sacht'); return; }
      const arten = [...gruende.values()];
      el.classList.toggle('lt-weg', gruende.size > 0); el.classList.toggle('lt-flott', arten.includes('flott')); el.classList.toggle('lt-gleich', arten.includes('gleich')); el.classList.toggle('lt-sacht', sacht);
    },
    /** gewaehlt: Kennung; texte: je Knopf [Symbol, Text, Bezeichnung]; fabText null: ohne FAB; sofort: ohne Bewegung */
    zeigen(gewaehlt, texte, fabText, sofort) {
      if (!da) return;
      fab.classList.toggle('lt-aus', !fabText); if (fabText) fab.setAttribute('aria-label', fabText);
      const neuerStand = JSON.stringify([gewaehlt, texte]); if (neuerStand === stand) return;
      // Die neue Breite wird erst nach dem ganzen Neubau gemessen, sonst rechnet der Browser das Layout doppelt; die alte
      // ist gemerkt, nur mitten in einer Bewegung wird sie gelesen
      const vor = sofort ? [] : lbs.map((b, i) => (b._an || (breiten && !breiten[i]) ? b.getBoundingClientRect().width : (breiten || [])[i]));
      stand = neuerStand;
      lbs.forEach((b, i) => {
        const [symbol, text, bez] = texte[i];
        if (b._an) { b._an.cancel(); b._an = null; }
        b.lastChild.getAnimations().forEach((a) => a.cancel());
        b.classList.remove('geht'); b.classList.toggle('an', ziele[i] === gewaehlt); b.setAttribute('aria-label', bez);
        if (b.firstChild.getAttribute('icon') !== symbol) b.firstChild.setAttribute('icon', symbol);
        b.lastChild.textContent = text;
      });
      queueMicrotask(() => {
        const breit = breiten = lbs.map((b) => b.getBoundingClientRect().width);
        if (fueRuhig()) return;
        lbs.forEach((b, i) => {
          if (!vor[i] || !breit[i] || Math.abs(vor[i] - breit[i]) < 1) return;
          const a = b._an = b.animate([{ width: `${vor[i]}px`, overflow: 'hidden' }, { width: `${breit[i]}px`, overflow: 'hidden' }], { duration: 300, easing: FUE_GLEIT });
          a.finished.then(() => { if (b._an === a) { b._an = null; b.classList.remove('geht'); } }, () => {});
          if (b.classList.contains('an')) b.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 60, easing: 'ease-out', fill: 'backwards' });
          else { b.classList.add('geht'); b.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }); }
        });
      });
    },
  };
};
