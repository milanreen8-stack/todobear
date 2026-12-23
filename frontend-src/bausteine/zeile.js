// Wischbare Zeile, in Aufgaben und Einkauf gleich: Rahmen, Wischen, Abhaken
const FUE_ZEILE_CSS = `
  .wr{position:relative;margin:1px 0;border-radius:6px;overflow:hidden}
  .wr.wartet{opacity:0}
  /* Am PC mit Maus erscheint der Griff erst beim Drüberfahren, links neben Sonne oder Person. any-: auch im
     Desktopmodus von Android, wo der Finger als Hauptzeiger gilt. Greifen lässt er sich auch unsichtbar. */
  @media (min-width:721px) and (any-hover:hover) and (any-pointer:fine){
    .wr > :is(.t,.it) > :is(.griff,.mehr){order:1;transition:opacity .15s}
    .wr > :is(.t,.it) > :is(.sonne,.av){order:2;margin-right:0}
    .wr:not(:hover,.auf,.zieht) > :is(.t,.it) > :is(.griff,.mehr):not(:focus-visible){opacity:0}
  }
  /* Titel einer Zeile in Aufgaben und Einkauf: höchstens zwei Zeilen, ganz zu lesen beim Öffnen */
  .tz{overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}
  .wbg.rot{background:#dc2626}
  .wbg.gruen{background:var(--m-p);color:var(--m-onp)}
  .wbg .wl{display:flex;align-items:center;gap:6px;--mdc-icon-size:20px;opacity:0}
  .wbg.gruen .wl{opacity:1}
  .wd{height:100%;width:96px;border:none;background:transparent;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;opacity:0}
  .wbg.rot .wd{opacity:1}
  @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
  @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
  @keyframes fue-ek-pop{0%{transform:scale(.7)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
`;
/** Wann abgehakt (ms), 0 wenn unbekannt; x: { it, m } */
const fueFertigZeit = (x) => Date.parse(x.m.xt || x.it.completed || '') || 0;
/** Reihenfolge der Erledigten in beiden Listen: zuletzt Abgehaktes oben, ohne Zeit ganz unten */
const fueZuletztFertig = (a, b) => fueFertigZeit(b) - fueFertigZeit(a);
