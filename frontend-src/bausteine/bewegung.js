// Eine Zeile verschwindet: Höhe und Abstände klappen zu, damit die Lücke sofort zugeht und nach dem Neuzeichnen
// nichts springt. Solange ein Finger oder eine Maustaste unten ist, hält das Zuklappen an, sonst rutscht die nächste
// Zeile unter dem Finger weg und der Tipp geht ins Leere.
const fueGedrueckt = new Set(); const fueKlapp = new Set(); let fueKlappT = 0;
const fueKlappHalt = (halt) => fueKlapp.forEach((a) => { try { if (halt) { const t = a.currentTime; a.pause(); a.currentTime = t; } else if (a.playState === 'paused') a.play(); } catch (e) { /* egal */ } });
const fueKlappLos = () => { fueGedrueckt.clear(); clearTimeout(fueKlappT); fueKlappHalt(false); };
window.addEventListener('pointerdown', (ev) => { fueGedrueckt.add(ev.pointerId); fueKlappHalt(true); clearTimeout(fueKlappT); fueKlappT = setTimeout(fueKlappLos, 1200); }, { capture: true, passive: true });
['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, (ev) => { fueGedrueckt.delete(ev.pointerId); if (!fueGedrueckt.size) { clearTimeout(fueKlappT); fueKlappT = setTimeout(fueKlappLos, 40); } }, { capture: true, passive: true }));
// Neuzeichnen aus dem Hintergrund (Abo, Speichern, Netz) wartet, solange eine Zeile abhakt oder zuklappt, höchstens 700 ms.
// Sonst ersetzt der Neubau die Zeile mittendrin: Der Haken läuft noch einmal, sie verschwindet schlagartig, Köpfe blitzen auf.
let fueStillBis = 0; const fueStill = (ms) => { fueStillBis = Math.max(fueStillBis, Date.now() + ms); };
const fueBald = (karte) => {
  if (karte._baldR) return; const t0 = Date.now();
  const lauf = () => {
    if ((fueKlapp.size || Date.now() < fueStillBis) && Date.now() - t0 < 700) { karte._baldR = requestAnimationFrame(lauf); return; }
    karte._baldR = 0; karte._zeichnen();
  };
  karte._baldR = requestAnimationFrame(lauf);
};
const fueZuklappen = (wr, ms) => new Promise((fertig) => {
  if (!wr || !wr.isConnected || fueRuhig()) { fertig(); return; }
  if (wr._zu) { wr._zu.then(fertig); return; }
  const h = wr.offsetHeight; const cs = getComputedStyle(wr);
  wr.style.overflow = 'hidden'; wr.style.pointerEvents = 'none'; wr.style.boxSizing = 'border-box'; wr.style.minHeight = '0';
  const a = wr.animate([{ height: `${h}px`, marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, opacity: 1 },
    { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px', opacity: 0 }], { duration: ms || 220, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
  fueKlapp.add(a); if (fueGedrueckt.size) a.pause();
  const los = () => { fueKlapp.delete(a); fertig(); };
  wr._zu = a.finished.then(los, los); setTimeout(los, 2500);
});
/** Aufgewischte Zeile (Löschen) gleitet zurück; die Farbe dahinter geht erst danach weg */
const fueWischZu = (wr) => {
  const e = wr && wr.querySelector(':scope > :is(.t,.it)'); const bg = wr && wr.querySelector(':scope > .wbg'); if (!e) return;
  e.style.transition = 'transform .18s, opacity .2s ease, background-color .2s'; e.style.transform = '';
  setTimeout(() => { if (!e.style.transform && bg) bg.classList.remove('rot', 'gruen'); }, 200);
};
// Gegenstück: eine neue Zeile wächst auf ihre Höhe, alles darunter rückt mit (für kleine Bereiche wie die Schritte)
const fueAufklappen = (el, ms) => {
  if (!el || !el.isConnected || fueRuhig()) return;
  const h = el.offsetHeight; if (!h) return; const cs = getComputedStyle(el);
  el.style.overflow = 'hidden'; el.style.boxSizing = 'border-box';
  const a = el.animate([{ height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 },
    { height: `${h}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 }], { duration: ms || 240, easing: 'cubic-bezier(.2,0,0,1)' });
  const w = () => { el.style.overflow = ''; el.style.boxSizing = ''; }; a.finished.then(w, w);
};
// War es die letzte Zeile unter einer Überschrift (Klasse kls), klappt die Überschrift mit zu.
const fueKopfZu = (wr, kls) => {
  let k = wr && wr.previousElementSibling; while (k && !k.classList.contains(kls)) k = k.previousElementSibling;
  if (!k) return;
  for (let n = k.nextElementSibling; n && !n.classList.contains(kls); n = n.nextElementSibling) if (n !== wr && n.matches('.wr,.vz') && !n._zu && n.style.display !== 'none') return;
  fueZuklappen(k);
};
// Neubau ohne Springen (FLIP): Lage aller Zeilen mit Schlüssel vor und nach dem Neubau messen. Verschobene Zeilen
// gleiten an ihren neuen Platz (weite Wege, z. B. „Wieder öffnen“, über den anderen), neue blenden gestaffelt ein.
// Zeilen, die gerade zuklappen, zählen nicht mit. Nicht bei reduzierter Bewegung, beim ersten Zeichnen oder beim
// Wechsel der Ansicht (an = false); neue Zeilen mit eigenem Einflug (data-flug) übernimmt fueFlugPruefen.
// fueGleitMessen vor dem Neubau (möglichst bevor sich etwas im DOM ändert), fueGleitAnwenden danach.
const FUE_GLEIT = 'cubic-bezier(.2,0,0,1)';
const fueGleitLage = (box, sel, schluessel) => {
  const m = new Map(); const n = new Map();
  box.querySelectorAll(sel).forEach((el) => {
    let k = schluessel(el); if (k == null || el._zu) return;
    const z = (n.get(k) || 0) + 1; n.set(k, z); if (z > 1) k += '#' + z;
    const r = el.getBoundingClientRect(); if (r.height < 2) return;
    m.set(k, { el, top: r.top, h: r.height });
  });
  return m;
};
const fueGleitMessen = (box, sel, schluessel) => (fueRuhig() || !box || !box.isConnected ? null : { box, sel, schluessel, m: fueGleitLage(box, sel, schluessel) });
const fueGleitAnwenden = (v) => {
  if (!v || !v.m.size || v.m.size > 250 || !v.box.isConnected) return;
  const vor = v.m;
  const H = window.innerHeight; const sicht = (t, h) => t < H && t + h > 0;
  let neu = 0;
  fueGleitLage(v.box, v.sel, v.schluessel).forEach((b, k) => {
    const a = vor.get(k);
    if (a) {
      const dy = a.top - b.top;
      if (Math.abs(dy) < 1 || (!sicht(a.top, a.h) && !sicht(b.top, b.h))) return;
      const weit = Math.abs(dy) > b.h * 1.6;
      if (weit) b.el.style.zIndex = '3';
      const an2 = b.el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: weit ? 420 : 300, easing: FUE_GLEIT });
      if (weit) { const w = () => { b.el.style.zIndex = ''; }; an2.finished.then(w, w); }
    } else if (sicht(b.top, b.h) && !(b.el.dataset && b.el.dataset.flug)) {
      b.el.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 40 + Math.min(neu++ * 30, 180), easing: FUE_GLEIT, fill: 'backwards' });
    }
  });
};
// Pfeil eines Abschnittskopfs (Erledigt, Im Wagen) dreht sich beim Auf- und Zuklappen, statt umzuspringen
const fuePfeilDrehen = (kopf, auf) => { const i = kopf && kopf.querySelector('ha-icon'); if (i && !fueRuhig()) i.animate([{ transform: `rotate(${auf ? -90 : 90}deg)` }, { transform: 'none' }], { duration: 250, easing: FUE_GLEIT }); };
// Abschnitt zuklappen: alle Zeilen nach dem Kopf gleichzeitig zuklappen, dann fertig()
const fueAbschnittZu = (kopf, fertig) => {
  const zeilen = []; for (let n = kopf && kopf.nextElementSibling; n && n.classList.contains('wr'); n = n.nextElementSibling) zeilen.push(n);
  if (!zeilen.length || fueRuhig()) { fertig(); return; }
  Promise.all(zeilen.map((w) => fueZuklappen(w, 200))).then(fertig, fertig);
};
