// Menü links: am Handy ein Fach, das über die Ansicht fährt, am Tablet eine schmale Schiene, die sich ausklappen lässt.
// Offen und ausgeklappt gehören dem Baustein, ebenso Schleier und Wischen. Was im Menü steht, baut die Karte.
// Klassen: mn-fach (Menü ist am Handy ein Fach), mn-auf (offen); breit am Rahmen (Schiene ausgeklappt).
// schiene am Rahmen: Menü ist schmal, weil es sonst eng wird; knapp: ausgeklappt, aber etwas schmaler als sonst.
/** Ab dieser Breite der Karte (nicht des Fensters: auf der HA-Seite nimmt deren Seitenleiste Platz weg) bleibt das Menü
 *  ausgeklappt: ohne offene Aufgabe, daneben mit offener Aufgabe, und in voller Breite */
const FUE_MENUE_AB = { ohne: 800, mit: 1024, voll: 1180 };
/** Regeln für die schmale Schiene, w = Rahmen */
const fueSchieneCss = (regeln) => `
  @media (min-width:721px){${regeln('.w.schiene')}}`;
const FUE_MENUE_CSS = `
  @media (max-width:720px){
    .nav.mn-fach{display:flex;position:fixed;left:0;top:0;bottom:0;width:min(82vw,310px);z-index:20;overflow-y:auto;border-right:none;transform:translateX(-105%);transition:transform .22s cubic-bezier(.3,0,.8,.15),box-shadow 0s .22s;box-shadow:none;background:var(--mn-grund,var(--m-sfl));border-radius:0 28px 28px 0;padding:calc(env(safe-area-inset-top) + 16px) 12px 20px;align-self:stretch;height:auto}
    .nav.mn-fach.mn-auf{transform:none;box-shadow:var(--m-sch3);transition:transform .3s cubic-bezier(.2,0,0,1)}
    .schleier.mn-auf{opacity:1;visibility:visible;transition:opacity .3s cubic-bezier(.2,0,0,1)}
  }
  /* blendet zusammen mit dem Menü ein und aus, statt in einem Bild zu erscheinen */
  .schleier{position:fixed;inset:0;z-index:19;opacity:0;visibility:hidden;touch-action:manipulation;transition:opacity .22s,visibility 0s .22s;background:var(--m-scrim)}
  .rk{display:none}
  ${fueSchieneCss((w) => `
    ${w} .rk{display:flex;align-items:center;justify-content:center;flex:none;width:56px;height:56px;margin:0 0 4px;padding:0;border:none;border-radius:16px;background:none;color:var(--m-onv);cursor:pointer;--mdc-icon-size:24px}
    ${w}.breit .rk{margin-left:4px}
    ${w}.breit ~ .schleier{opacity:1;visibility:visible;transition:opacity .3s cubic-bezier(.2,0,0,1)}
  `)}
`;
/** rahmen: Raster aus Menü und Inhalt; melden(offen): das Fach geht auf oder zu */
const fueMenue = (nav, schleier, rahmen, melden) => {
  let offen = false; let breit = false; let knopf = null; let x0 = null;
  const setzen = (v) => { if (v === offen) return; offen = v; [nav, schleier].forEach((e) => e.classList.toggle('mn-auf', v)); melden(v); };
  const schiene = (v) => { breit = v; rahmen.classList.toggle('breit', v); if (knopf) knopf.replaceChildren(fueSym(v ? 'mdi:menu-open' : 'mdi:menu')); };
  const zu = () => { setzen(false); schiene(false); };
  const gleichZu = () => setTimeout(zu, 120);
  schleier.addEventListener('click', zu);
  nav.addEventListener('click', (e) => { if (e.target.closest('.li') && !e.target.closest('.ordner')) gleichZu(); });
  nav.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  nav.addEventListener('touchend', (e) => { if (x0 !== null && e.changedTouches[0].clientX - x0 < -60) zu(); x0 = null; }, { passive: true });
  return {
    get offen() { return offen; },
    /** am Handy als Fach (nur mit mehreren Listen) */
    fach(v) { nav.classList.toggle('mn-fach', v); },
    auf() { setzen(true); },
    zu, gleichZu,
    /** Schiene oder ausgeklappt, nach dem Platz; aufrufen, wenn sich die Breite ändert oder eine Aufgabe auf- oder zugeht */
    platz() {
      const b = rahmen.clientWidth; if (!b) return;
      rahmen.classList.toggle('schiene', b < (rahmen.classList.contains('mitdet') ? FUE_MENUE_AB.mit : FUE_MENUE_AB.ohne));
      rahmen.classList.toggle('knapp', b < FUE_MENUE_AB.voll);
    },
    /** nur das Fach schließen, die ausgeklappte Schiene bleibt */
    fachZu() { setzen(false); },
    /** Knopf für die Schiene, bei jedem Zeichnen neu */
    schienenKnopf() {
      knopf = document.createElement('button'); knopf.className = 'rk'; knopf.title = 'Navigation'; knopf.setAttribute('aria-label', 'Navigation');
      knopf.addEventListener('click', (ev) => { ev.stopPropagation(); schiene(!breit); });
      schiene(breit); return knopf;
    },
  };
};
