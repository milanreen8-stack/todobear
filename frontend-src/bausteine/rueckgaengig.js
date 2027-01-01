// „Rückgängig“ nach Abhaken, Löschen und Verschieben, dasselbe für Aufgaben und Einkauf: schwebt kurz über der unteren
// Leiste, der Ring um das Symbol zeigt, wie lange noch. Mehrere Aktionen kurz nacheinander stapeln sich: Nach dem
// Zurückholen der letzten steht die davor wieder da, wenn ihre Zeit noch läuft, und zwar mindestens FUE_RUECK_REST lang.
const FUE_RUECK_ZEIT = 2000; const FUE_RUECK_REST = 1500; // zusammen kürzer als WEG_FRIST (daten/offline.js)
const FUE_RUECK_CSS = `
  .rueck{transition:bottom .25s cubic-bezier(.2,0,0,1);position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom, 0px));z-index:30;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:max-content;min-width:min(300px,calc(100vw - 32px));max-width:min(480px,calc(100vw - 32px));height:64px;padding:0 10px 0 12px;border-radius:32px;transform:translateX(-50%);background:var(--m-sfh);color:var(--m-on);box-shadow:var(--m-sch3);touch-action:pan-y;user-select:none;-webkit-user-select:none}
  .rueck .rs{position:relative;flex:none;width:40px;height:40px;border-radius:20px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--m-p) 14%,transparent);color:var(--m-p);--mdc-icon-size:20px}
  .rueck .rs svg{position:absolute;inset:0;transform:rotate(-90deg)}
  .rueck .rs circle{fill:none;stroke:var(--m-p);stroke-width:2.5;stroke-linecap:round;stroke-dasharray:116;stroke-dashoffset:0}
  .rueck .rx{flex:1;min-width:0;display:flex;flex-direction:column}
  .rueck .rx b{font-size:15px;line-height:20px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rueck .rx span{font-size:12px;line-height:16px;color:var(--m-onv);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .rueck button{flex:none;height:44px;padding:0 18px 0 14px;border:none;border-radius:22px;display:flex;align-items:center;gap:6px;background:var(--m-p);color:var(--m-onp);font:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;--mdc-icon-size:20px}
  .rueck button:active{border-radius:14px}
  .rueck button:focus-visible{outline:2px solid var(--m-on);outline-offset:2px}
  @media (max-width:720px){
    ha-card.nv > .rueck{bottom:calc(100px + env(safe-area-inset-bottom, 0px))}
    /* Eingabefeld oder Auswahl statt der Leiste */
    ha-card.nv:has(> .leiste.lt-weg) > .rueck{bottom:calc(148px + env(safe-area-inset-bottom, 0px))}
    ha-card.nv:has(.haupt > .det) > .rueck{bottom:calc(24px + env(safe-area-inset-bottom, 0px))}
  }
  @media (max-width:380px){
    .rueck{gap:10px}
    .rueck button{padding:0 14px}
    .rueck button ha-icon{display:none}
  }
  .wr.heim > :is(.t,.it){animation:fue-heim 1.6s ease-out var(--fue-seit,0ms)}
  @keyframes fue-heim{0%,35%{box-shadow:inset 0 0 0 2px var(--m-p)}100%{box-shadow:inset 0 0 0 2px transparent}}
`;
const fueRueck = (() => {
  let stapel = []; let el = null; let uhr = 0;
  const weg = (sacht = true) => {
    clearTimeout(uhr); const alt = el; el = null; if (!alt) return;
    if (!sacht || fueRuhig() || !alt.isConnected) { alt.remove(); return; }
    alt.style.pointerEvents = 'none';
    alt.animate([{ opacity: 1, transform: 'translateX(-50%)' }, { opacity: 0, transform: 'translate(-50%,14px) scale(.97)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(() => alt.remove(), () => alt.remove());
  };
  const alles = () => { stapel = []; weg(); };
  const zeigen = (neu) => {
    const x = stapel[stapel.length - 1]; const war = !!el; weg(false); if (!x || !x.ort.isConnected) { stapel = []; return; }
    const d = document.createElement('div'); d.className = 'rueck'; d.setAttribute('role', 'status');
    const s = document.createElement('span'); s.className = 'rs';
    s.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5"></circle></svg>'; s.appendChild(fueSym(x.icon));
    const t = document.createElement('span'); t.className = 'rx'; t.append(fueText('b', '', x.titel), fueText('span', '', x.was));
    const b = document.createElement('button'); b.append(fueSym('mdi:undo-variant'), fueText('span', '', 'Rückgängig'));
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { e.stopPropagation(); zurueck(); });
    d.append(s, t, b);
    // Zur Seite oder nach unten wischen: weg damit
    let p0 = null;
    d.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) p0 = [e.clientX, e.clientY]; });
    d.addEventListener('pointermove', (e) => { if (!p0) return; const dx = e.clientX - p0[0]; const dy = Math.max(0, e.clientY - p0[1]); d.style.transform = `translate(calc(-50% + ${dx}px),${dy}px)`; d.style.opacity = String(1 - Math.min(0.7, (Math.abs(dx) + dy) / 200)); });
    const los = (e) => { if (!p0) return; const fort = Math.abs(e.clientX - p0[0]) > 70 || e.clientY - p0[1] > 30; p0 = null; if (fort) { stapel = []; weg(false); } else { d.style.transform = ''; d.style.opacity = ''; } };
    d.addEventListener('pointerup', los); d.addEventListener('pointercancel', los); d.addEventListener('click', (e) => e.stopPropagation());
    x.ort.appendChild(d); el = d;
    // Am PC mittig über der Liste, nicht über dem ganzen Fenster
    if (window.innerWidth > 720 && x.mitte) { const r = x.mitte.getBoundingClientRect(); if (r.width) d.style.left = `${Math.round(r.left + r.width / 2)}px`; }
    const rest = Math.max(FUE_RUECK_REST, x.bis - Date.now()); uhr = setTimeout(alles, rest);
    if (!fueRuhig()) {
      const anteil = 1 - rest / FUE_RUECK_ZEIT;
      s.querySelector('circle').animate([{ strokeDashoffset: 116 * anteil }, { strokeDashoffset: 116 }], { duration: rest, fill: 'forwards' });
      if (neu && !war) d.animate([{ opacity: 0, transform: 'translate(-50%,24px) scale(.94)' }, { opacity: 1, transform: 'translate(-50%,-3px) scale(1.01)', offset: 0.7 }, { opacity: 1, transform: 'translateX(-50%)' }], { duration: 320, easing: 'cubic-bezier(.2,0,0,1)' });
      else t.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
    }
  };
  /** Das Letzte zurückholen; false, wenn es nichts gibt */
  const zurueck = () => {
    const x = el && stapel.pop(); if (!x) return false;
    fueHaptik('light'); x.zurueck();
    stapel = stapel.filter((y) => y.bis > Date.now()); if (stapel.length) zeigen(false); else weg();
    return true;
  };
  /** karte: Aufgaben oder Einkauf; mitte: Element, über dem es am PC steht; titel und was: die zwei Zeilen */
  return {
    zeigen(karte, { icon, titel, was, mitte, zurueck: f }) {
      const aussen = karte.hasAttribute('eingebettet') && karte.getRootNode().host; const ort = ((aussen && aussen._el) || karte._el).card;
      if (!ort || !ort.isConnected) return;
      const jetzt = Date.now(); stapel = [...stapel.filter((x) => x.ort === ort && x.bis > jetzt), { ort, icon, titel, was, mitte, zurueck: f, bis: jetzt + FUE_RUECK_ZEIT }].slice(-20);
      zeigen(true);
    },
    zurueck, weg: alles, offen: () => !!el,
  };
})();
