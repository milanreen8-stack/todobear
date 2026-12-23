// Blätter am Handy mit dem Finger nach unten wegziehen: gemeinsam für das Aufgabenblatt und alle Auswahlblätter
/** Folgt einem Finger. malen(dy) zeichnet, zu(v, dy) schließt (v: Tempo in px/ms, dy: schon gezogen), zurueck() nach dem Loslassen auf halbem Weg */
const fueZug = (d, { malen, zu, zurueck }) => {
  let y0 = null, dy = 0, vy = 0, yl = 0, tl = 0, raf = 0;
  const bild = () => { raf = 0; d.style.transform = dy ? `translate3d(0,${dy}px,0)` : ''; malen(Math.min(1, Math.max(0, dy) / Math.max(1, d.offsetHeight))); };
  return {
    an: (y) => { y0 = y; yl = y; tl = performance.now(); dy = 0; vy = 0; d.style.transition = 'none'; d.style.willChange = 'transform'; },
    zieht: (y) => {
      if (y0 === null) return;
      const t = performance.now(); if (t > tl) vy = 0.7 * vy + 0.3 * ((y - yl) / (t - tl)); yl = y; tl = t;
      const roh = y - y0; dy = roh > 0 ? roh : -Math.min(24, Math.sqrt(-roh) * 3);
      if (!raf) raf = requestAnimationFrame(bild);
    },
    los: () => {
      if (y0 === null) return; y0 = null; cancelAnimationFrame(raf); raf = 0;
      if (dy > 110 || (vy > 0.45 && dy > 20)) { zu(Math.max(0, vy), dy); return; }
      d.style.transition = 'transform .32s cubic-bezier(.34,1.56,.64,1)'; d.style.transform = ''; d.style.willChange = ''; dy = 0; zurueck();
    },
  };
};
/** Dauer und Kurve, mit der ein Blatt den Rest des Wegs im Tempo des Fingers hinunterfährt */
const fueAbfahrt = (rest, v) => {
  if (!(v > 0.15)) return { ms: 320, kurve: 'cubic-bezier(.3,0,.2,1)' };
  const ms = Math.round(Math.max(220, Math.min(380, (rest / v) * 1.8))); const y1 = Math.min(1, (0.25 * v * ms) / rest);
  return { ms, kurve: `cubic-bezier(.25,${y1.toFixed(3)},.4,1)` };
};
/** Finger irgendwo auf d: nach unten zieht das Blatt, alles andere (Rollen, Tippen, quer) bleibt beim Browser. darf(e, y): greifbar, wenn der Finger bei y aufsetzt? */
const fueGreifen = (d, zug, darf) => {
  let s = null, zieht = false;
  d.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { if (zieht) zug.los(); s = null; zieht = false; return; }
    const t = e.touches[0]; s = darf(e, t.clientY) ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  d.addEventListener('touchmove', (e) => {
    if (!s) return;
    const t = e.touches[0];
    if (!zieht) {
      const dx = t.clientX - s.x; const dy = t.clientY - s.y; if (!dx && !dy) return;
      if (dy <= Math.abs(dx) || d.scrollTop > 0 || !e.cancelable || !darf(e, s.y)) { s = null; return; }
      zieht = true; zug.an(t.clientY);
    }
    if (e.cancelable) e.preventDefault();
    zug.zieht(t.clientY);
  }, { passive: false });
  const ende = () => { s = null; if (zieht) { zieht = false; zug.los(); } };
  d.addEventListener('touchend', ende); d.addEventListener('touchcancel', ende);
};
/** Auswahlblatt: überall greifbar, solange es ganz oben steht. zu() entfernt Blatt und Schleier */
const fueWegziehen = (d, schleier, zu) => {
  let faehrt = false;
  const zug = fueZug(d, {
    malen: (teil) => { schleier.style.opacity = String(1 - teil); },
    zurueck: () => { schleier.style.transition = 'opacity .2s'; schleier.style.opacity = ''; },
    zu: (v, dy) => {
      if (fueRuhig()) { zu(); return; }
      faehrt = true; d.style.pointerEvents = 'none';
      const { ms, kurve } = fueAbfahrt(Math.max(1, d.offsetHeight - dy), v);
      d.style.transition = `transform ${ms}ms ${kurve}`; schleier.style.transition = `opacity ${ms}ms ${kurve}`;
      requestAnimationFrame(() => { d.style.transform = 'translate3d(0,100%,0)'; schleier.style.opacity = '0'; });
      setTimeout(() => { if (d.isConnected) zu(); }, ms + 20);
    },
  });
  const an = zug.an;
  zug.an = (y) => { d.style.animation = schleier.style.animation = 'none'; schleier.style.transition = 'none'; an(y); };
  fueGreifen(d, zug, () => !faehrt);
};
