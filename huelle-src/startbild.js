// Startbild mit dem Bären
// Startbild (#start): liegt über allem und lässt Berührungen durch, bis es fertig geladen hat. Nur wenn es länger
// dauert (kein gemerkter Stand, HA-Seite lädt sich neu): der normale Start soll nicht auf eine Animation warten. Der
// Bär hakt Aufgaben ab (startWartet). Zum Schluss duckt er sich hinter den Zettel (startDucken), und der Zettel wächst zur
// App (startAuf): el ist dabei das iframe oder #karten und wird vom Umriss des Zettels aus aufgezogen.
const start = document.getElementById('start'); let startDa = !document.documentElement.classList.contains('ohne-start'); let startT = 0; let startUhr = null;
const startRuhig = () => { try { return localStorage.getItem('fue-baer-aus') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };
const startTeil = (s) => start.querySelector(s);
const startWartet = () => { if (startDa && !startRuhig()) start.classList.add('wartet'); };
const startWeg = () => { clearTimeout(startUhr); startDa = false; startT = 0; start.style.display = 'none'; start.style.zIndex = ''; start.classList.remove('wartet', 'halt'); start.getAnimations({ subtree: true }).forEach((a) => a.cancel()); };
// Lädt die sichtbare Seite sich selbst neu: erst nach 250 ms zeigen, kurzes Laden soll nicht aufblitzen
const startZeigen = () => {
  startWeg(); document.documentElement.classList.remove('ohne-start');
  startUhr = setTimeout(() => { startDa = true; start.style.display = ''; start.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); startWartet(); }, 250);
};
const startDucken = () => {
  if (!startDa || startT || startRuhig()) return;
  startT = performance.now(); start.classList.add('halt');
  const o = { duration: 210, fill: 'forwards' };
  startTeil('.bk').animate([{ transform: 'none' }, { transform: 'translateY(-2.9%)', offset: 0.26, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: 'translateY(44.2%) scale(.8)' }], o);
  startTeil('.pf').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-2.9%)', opacity: 1, offset: 0.26 }, { transform: 'translateY(-2.9%)', opacity: 0, offset: 0.27 }, { transform: 'translateY(-2.9%)', opacity: 0 }], o);
};
const startAuf = (el) => {
  if (!startDa) { startWeg(); return; }
  startDa = false;
  if (startRuhig() || !el || document.hidden) {
    start.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }); startUhr = setTimeout(startWeg, 150); return;
  }
  startDa = true; startDucken(); startDa = false;
  const warten = Math.max(0, 140 - (performance.now() - startT));
  const z = startTeil('.ze').getBoundingClientRect(); const e = el.getBoundingClientRect();
  const zu = `inset(${z.top - e.top}px ${e.right - z.right}px ${e.bottom - z.bottom}px ${z.left - e.left}px round ${z.height * 0.318}px)`;
  const o = { delay: warten, fill: 'backwards' };
  el.style.zIndex = '1'; start.style.zIndex = '0';
  el.animate([{ clipPath: zu }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { ...o, duration: 250, easing: 'cubic-bezier(.6,0,.2,1)' });
  el.animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 130 });
  startUhr = setTimeout(() => { el.style.zIndex = ''; startWeg(); }, warten + 260);
};
