// Eingabefeld unten am Handy, dasselbe für Aufgaben und Einkauf: Aussehen, Platz, Auf und Zu hinter dem Plus-Knopf (FAB)
// und Folgen der Tastatur. Der Zustand (offen) gehört dem Baustein; die Karten benutzen nur, was fueEingabefeld
// zurückgibt, und erfahren über melden(offen), wann die untere Leiste Platz machen soll. Klassen am äußeren Element:
// fe (immer), fe-unten (fest am unteren Rand), fe-fab (steht hinter Leiste und FAB), fe-auf (offen), tw (wartet auf die
// Tastatur, fueFeldMitTastatur). Das Feld selbst ist .add, darin .opt die Zeile mit Knöpfen (.och) unter dem Text.
const FUE_EINGABE_CSS = `
  .add{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:6px;box-sizing:border-box;min-height:64px;padding:8px 8px 8px 22px;border:none;border-radius:24px;background:var(--m-sfh);box-shadow:none;transition:border-color .15s,box-shadow .15s}
  .add:focus-within{outline:2px solid var(--m-p)}
  .add input{flex:1;min-width:0;height:38px;background:transparent;border:none;outline:none;color:var(--m-on);font:inherit;font-size:16px}
  .add input::placeholder{color:var(--m-onv);opacity:1}
  .add > button{width:40px;min-width:48px;height:48px;border:none;border-radius:16px;background:var(--m-tc);color:var(--m-ontc);font-size:20px;display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:26px}
  .add .opt{flex-basis:100%;display:flex;overflow-x:auto;scrollbar-width:none;padding:6px 0 4px;gap:4px}
  .add .och{position:relative;display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border:1px solid var(--divider-color);white-space:nowrap;cursor:pointer;flex:none;user-select:none;-webkit-tap-highlight-color:transparent;height:32px;box-sizing:border-box;border-radius:8px;border-color:var(--m-olv);font-size:14px;color:var(--m-onv)}
  .add .och.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc)}
  .add .och ha-icon{--mdc-icon-size:15px}
  .add .och .ox{font-size:11px;display:inline-flex;align-items:center;margin-left:2px;padding:0;--mdc-icon-size:14px}
  .fe-unten{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:6;margin:0;transition:transform .12s ease-out}
  .fe-unten.add,.fe-unten .add{margin:0;box-shadow:var(--m-schatten)}
  .fe-unten.add input,.fe-unten .add input{height:42px}
  @media (min-width:721px){
    .add{min-height:50px;padding:5px 5px 5px 18px;border-radius:18px}
    .add > button{height:40px;min-width:40px;border-radius:13px;--mdc-icon-size:22px}
    .add .och{height:28px;font-size:12px}
    /* Am PC eine Zeile: Text, Liste und Fälligkeit bzw. Menge, Plus */
    .add{flex-wrap:nowrap}
    .add input{order:1;text-overflow:ellipsis}
    .add .opt{order:2;flex:0 1 auto;min-width:0;max-width:60%;padding:0}
    .add > button{order:3;flex:none}
    .add .och > span:not(.ox){max-width:150px;overflow:hidden;text-overflow:ellipsis}
    /* Eigene Seite: Das Feld bleibt beim Rollen unter der stehenden Titelzeile (--kopfh: ihre Höhe, titelleiste.js), so lässt
       sich gleich das Nächste eintragen, auch wenn die Liste zum neuen Eintrag rollt. Der Schatten deckt die Ecken ab.
       Beim Auswählen steht dort die Auswahlzeile, das Feld rollt dann mit. */
    :host([seite]) ha-card:not(.auswahl) .fe:not(.fe-unten){position:sticky;top:calc(16px + var(--kopfh, 52px));z-index:4;box-shadow:0 0 0 8px var(--m-sf)}
    :host([seite]) ha-card:not(.auswahl) .eingabe.fe:not(.fe-unten){top:calc(8px + var(--kopfh, 52px));background:var(--m-sf);border-radius:18px}
  }
  @media (max-width:720px){
    .fe-unten{left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px))}
    .fe-fab.fe-unten{opacity:0;transform:translate3d(0,18px,0) scale(.97);pointer-events:none;transition:opacity .18s,transform .22s}
    .fe-fab.fe-unten.fe-auf{opacity:1;transform:none;pointer-events:auto;transition:opacity .24s,transform .28s cubic-bezier(.2,0,0,1)}
    .fe-fab.fe-unten.tw{opacity:0 !important;transform:translate3d(0,18px,0) scale(.97) !important;transition:none !important}
  }
`;
/** feld: äußeres Element, inp: Textfeld darin, melden(offen): Feld geht auf oder zu */
const fueEingabefeld = (feld, inp, melden) => {
  let offen = false; let fab = false; let halt = false;
  const setzen = (v) => { if (v === offen) return; offen = v; feld.classList.toggle('fe-auf', v); melden(v); };
  const unten = () => feld.classList.contains('fe-unten');
  feld.classList.add('fe');
  // Fokus auf dem versteckten Feld (z. B. Tastatur nach dem Zurückkehren in die App): Feld zeigen statt ins Leere tippen
  inp.addEventListener('focus', () => { if (fab && unten()) setzen(true); });
  // Verlässt der Fokus das leere Feld samt seinen Knöpfen, geht es wieder zu
  feld.addEventListener('focusout', () => setTimeout(() => { if (offen && !halt && !inp.value && !feld.contains(feld.getRootNode().activeElement)) setzen(false); }, 120));
  fueTastaturLeiste(feld, inp, unten, (schliessen) => { const geht = fab && !halt; if (geht && schliessen) setzen(false); return geht; });
  return {
    get offen() { return offen; },
    /** fest am unteren Rand (Handy) oder an seinem Platz in der Seite */
    unten(v) { feld.classList.toggle('fe-unten', v); },
    /** steht hinter Leiste und FAB (nur dort gibt es Auf und Zu) */
    hinterFab(v) { fab = v; feld.classList.toggle('fe-fab', v); if (!v) setzen(false); },
    /** per FAB öffnen; leiste verschwindet, sobald die Tastatur Platz gemacht hat */
    auf(leiste) { fueFeldMitTastatur(feld, leiste); setzen(true); inp.focus(); },
    zu() { setzen(false); },
    /** Solange ein Blatt darüber liegt (Kalender), schließt sich das leere Feld nicht, wenn die Tastatur geht */
    halten(v) { halt = v; },
  };
};
