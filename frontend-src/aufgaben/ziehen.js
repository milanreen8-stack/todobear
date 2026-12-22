// Aufgaben und Listen mit Finger oder Maus ziehen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_ZIEHEN = {
  // reihe = false: keine Aufgabenreihenfolge merken (_lokalReihe), z. B. für Schritte im Detail
  _ziehbar(box, achse, griff, fertig, ab, reihe = true) {
    const X = achse === 'x';
    box.querySelectorAll(':scope > .sort').forEach((el) => {
      const quelle = griff ? el.querySelector('.griff') : el;
      if (!quelle) return;
      let st = null;
      const pos = (p) => (X ? p.clientX : p.clientY);
      const beginnen = (p) => {
        const items = [...box.querySelectorAll(':scope > .sort')];
        const r = items.map((o) => o.getBoundingClientRect());
        const i0 = items.indexOf(el);
        const anf = (q) => (X ? q.left : q.top); const end = (q) => (X ? q.right : q.bottom);
        const schritt = i0 < items.length - 1 ? anf(r[i0 + 1]) - anf(r[i0]) : i0 > 0 ? anf(r[i0]) - anf(r[i0 - 1]) : (X ? r[i0].width : r[i0].height);
        Object.assign(st, { aktiv: true, items, r, i0, ziel: i0, p0: pos(p), d: 0, anf, end, schritt });
        this._zieht = true; el.classList.add('zieht');
        items.forEach((o) => { if (o !== el) o.classList.add('sortiert'); });
        el.style.transition = 'box-shadow .12s ease';
        el.style.transform = 'scale(1.02)';
        fueHaptik('light');
      };
      const bewegen = (p) => {
        if (!st || !st.aktiv) return;
        const { items, r, i0, anf, end, schritt } = st;
        const lo = anf(r[0]) - anf(r[i0]); const hi = end(r[r.length - 1]) - end(r[i0]);
        st.d = ab ? pos(p) - st.p0 : Math.max(lo - 12, Math.min(hi + 12, pos(p) - st.p0));
        el.style.transform = `${X ? 'translateX' : 'translateY'}(${st.d}px) scale(1.02)`;
        if (ab) {
          const t = ab.finden(p, el);
          if (t !== st.drop) { if (st.drop) st.drop.classList.remove(st.drop.classList.contains('okids') ? 'raus' : 'drop'); st.drop = t; if (t) { t.classList.add(t.classList.contains('okids') ? 'raus' : 'drop'); fueHaptik('light'); } }
          if (t) { if (st.ziel !== i0) { st.ziel = i0; items.forEach((o) => { if (o !== el) o.style.transform = ''; }); } return; }
        }
        const mitte = (anf(r[i0]) + end(r[i0])) / 2 + st.d;
        let z = i0;
        for (let i = 0; i < items.length; i++) { if (i === i0) continue; const m = (anf(r[i]) + end(r[i])) / 2; if (i > i0 && mitte > m) z = Math.max(z, i); if (i < i0 && mitte < m) z = Math.min(z, i); }
        if (z === st.ziel) return;
        st.ziel = z; fueHaptik('light');
        items.forEach((o, i) => {
          if (o === el) return;
          const v = i0 < z && i > i0 && i <= z ? -schritt : i0 > z && i >= z && i < i0 ? schritt : 0;
          o.style.transform = v ? `${X ? 'translateX' : 'translateY'}(${v}px)` : '';
        });
      };
      const ende = () => {
        if (!st) return;
        clearTimeout(st.t);
        const s = st; st = null;
        if (!s.aktiv) return;
        const { items, r, i0, ziel, anf, end } = s;
        if (s.drop) {
          const t = s.drop; t.classList.remove('drop', 'raus');
          el.style.transition = 'transform .16s ease, opacity .16s ease'; el.style.transform = 'scale(.9)'; el.style.opacity = '.3';
          setTimeout(() => {
            items.forEach((o) => { o.classList.remove('sortiert'); o.style.transform = ''; o.style.transition = ''; });
            el.classList.remove('zieht'); el.style.transition = ''; el.style.transform = ''; el.style.opacity = '';
            this._zieht = false; this._gezogenBis = Date.now() + 400;
            ab.ablegen(el, t);
            if (this._nachZiehen) { this._nachZiehen = false; setTimeout(() => this._zeichnen(), 50); }
          }, 170);
          return;
        }
        const soll = ziel === i0 ? 0 : ziel > i0 ? end(r[ziel]) - end(r[i0]) : anf(r[ziel]) - anf(r[i0]);
        el.style.transition = 'transform .16s ease, box-shadow .16s ease';
        el.style.transform = `${X ? 'translateX' : 'translateY'}(${soll}px)`;
        setTimeout(() => {
          items.forEach((o) => { o.classList.remove('sortiert'); o.style.transform = ''; o.style.transition = ''; });
          el.classList.remove('zieht'); el.style.transition = ''; el.style.transform = '';
          if (ziel !== i0) { const rest = items.filter((o) => o !== el); const vor = rest[ziel]; if (vor) box.insertBefore(el, vor); else if (rest.length) rest[rest.length - 1].after(el); }
          this._zieht = false; this._gezogenBis = Date.now() + 400;
          if (ziel !== i0) {
            const keys = [...box.querySelectorAll(':scope > .sort')].map((o) => o.dataset.key);
            if (reihe) this._lokalReihe = { keys, bis: Date.now() + 8000 };
            fertig(keys, el.dataset.key);
          }
          if (this._nachZiehen) { this._nachZiehen = false; setTimeout(() => this._zeichnen(), 50); }
        }, 170);
      };
      if (griff) {
        quelle.addEventListener('pointerdown', (ev) => {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          ev.stopPropagation(); ev.preventDefault();
          try { quelle.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
          st = { aktiv: false }; beginnen(ev);
          const mv = (m) => { if (st && st.aktiv) { m.preventDefault(); bewegen(m); } };
          const up = () => { quelle.removeEventListener('pointermove', mv); quelle.removeEventListener('pointerup', up); quelle.removeEventListener('pointercancel', up); ende(); };
          quelle.addEventListener('pointermove', mv); quelle.addEventListener('pointerup', up); quelle.addEventListener('pointercancel', up);
        });
        quelle.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
        return;
      }
      quelle.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        if (ab) ev.stopPropagation();
        st = { x: ev.clientX, y: ev.clientY, aktiv: false };
        const mv = (m) => {
          if (!st) return;
          if (!st.aktiv && Math.hypot(m.clientX - st.x, m.clientY - st.y) > 6) beginnen(m);
          if (st.aktiv) { m.preventDefault(); bewegen(m); }
        };
        const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); ende(); };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
      });
      quelle.addEventListener('touchstart', (ev) => {
        if (ab) ev.stopPropagation();
        const t = ev.touches[0];
        st = { x: t.clientX, y: t.clientY, aktiv: false, t: null };
        st.t = setTimeout(() => { if (st) beginnen({ clientX: st.x, clientY: st.y }); }, 380);
      }, { passive: true });
      quelle.addEventListener('touchmove', (ev) => {
        if (!st) return;
        const t = ev.touches[0];
        if (!st.aktiv) { if (Math.hypot(t.clientX - st.x, t.clientY - st.y) > 8) { clearTimeout(st.t); st = null; } return; }
        ev.preventDefault(); bewegen(t);
      }, { passive: false });
      quelle.addEventListener('touchend', ende);
      quelle.addEventListener('touchcancel', ende);
      quelle.addEventListener('contextmenu', (ev) => { if (st && st.aktiv) ev.preventDefault(); });
    });
  },
};
