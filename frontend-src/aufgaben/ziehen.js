// Aufgaben und Listen mit Finger oder Maus ziehen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_ZIEHEN = {
  // reihe = false: keine Aufgabenreihenfolge merken (_lokalReihe), z. B. für Schritte im Detail
  // ab: Ziele außerhalb der Reihe (Gruppen im Menü). orte(el) misst sie beim Aufnehmen, finden(p, el, mitte, orte) nennt das
  // Ziel darunter, raus ist das Ziel für alles neben der eigenen Gruppe (gilt ohne Innehalten), ablegen(el, t) legt ab.
  // rollen() nennt den rollenden Rahmen und den sichtbaren Bereich darin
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
        // Eigene Größe samt Lücke: So viel machen die anderen Platz, auch neben einer hohen, offenen Gruppe
        const schritt = i0 < items.length - 1 ? anf(r[i0 + 1]) - anf(r[i0]) : end(r[i0]) - (i0 > 0 ? end(r[i0 - 1]) : anf(r[i0]));
        Object.assign(st, { aktiv: true, items, r, i0, ziel: i0, p0: pos(p), d: 0, anf, end, schritt, orte: ab ? ab.orte(el) : new Map(), gruppe: !!ab && el.classList.contains('ogr') });
        if (ab) { const w = ab.rollen(); st.roll = { ...w, von: w.el.scrollTop, max: w.el.scrollHeight - w.el.clientHeight }; }
        this._zieht = true; el.classList.add('zieht');
        items.forEach((o) => { if (o !== el) o.classList.add('sortiert'); });
        el.style.transition = 'box-shadow .12s ease';
        el.style.transform = 'scale(1.02)';
        fueHaptik('light');
      };
      // Bietet sich eine Gruppe an, wird die Zeile kleiner: Drumherum ist dann deren Rahmen zu sehen
      const malen = () => { el.style.transform = `${X ? 'translateX' : 'translateY'}(${st.d}px) scale(${st.drop && st.drop !== ab.raus ? 0.9 : 1.02})`; };
      const zielSetzen = (t) => {
        if (t === (st.drop || null)) return;
        const kl = (x) => (x.classList.contains('okids') ? 'raus' : 'drop');
        if (st.drop) st.drop.classList.remove(kl(st.drop));
        st.drop = t; if (t) { t.classList.add(kl(t)); fueHaptik('light'); }
        malen();
      };
      /** Nah am Rand rollt das Menü weiter, je näher, desto schneller */
      const mitrollen = (p) => {
        const w = st.roll; w.p = p; if (w.bild) return;
        const { oben, unten } = w; const nah = p.clientY < oben + 36 ? p.clientY - oben - 36 : p.clientY > unten - 36 ? p.clientY - unten + 36 : 0;
        const ziel = Math.max(0, Math.min(w.max, w.el.scrollTop + Math.sign(nah) * Math.min(10, Math.ceil(Math.abs(nah) / 5))));
        if (!nah || Math.abs(ziel - w.el.scrollTop) < 1) return;
        const s = st;
        w.bild = requestAnimationFrame(() => { w.bild = 0; if (st !== s) return; w.el.scrollTop = ziel; bewegen(w.p); });
      };
      const bewegen = (p) => {
        if (!st || !st.aktiv) return;
        const { items, r, i0, anf, end, schritt } = st;
        const lo = anf(r[0]) - anf(r[i0]); const hi = end(r[r.length - 1]) - end(r[i0]);
        // Alles rechnet in den Plätzen vom Aufnehmen, was seitdem gerollt ist, kommt dazu
        st.d = ab ? pos(p) - st.p0 + st.roll.el.scrollTop - st.roll.von : Math.max(lo - 12, Math.min(hi + 12, pos(p) - st.p0));
        malen();
        if (ab) mitrollen(p);
        const mitte = (anf(r[i0]) + end(r[i0])) / 2 + st.d;
        if (ab) {
          const t = ab.finden(p, el, mitte, st.orte);
          if (t && t !== st.drop && t !== ab.raus) {
            // Eine Gruppe nimmt die Liste erst, wenn man über ihr innehält. Wer nur vorbeizieht, sortiert
            if (!st.halt || st.halt.t !== t || Math.abs(mitte - st.halt.mitte) > 8) {
              clearTimeout(st.halt?.uhr); const s = st;
              st.halt = { t, mitte, uhr: setTimeout(() => { if (st === s) zielSetzen(t); }, 300) };
            }
            zielSetzen(ab.raus || null);
          } else { clearTimeout(st.halt?.uhr); st.halt = null; zielSetzen(t); }
          // Aus der eigenen Gruppe heraus: Darin rückt alles wieder an seinen Platz
          if (t && ab.raus) { if (st.ziel !== i0) { st.ziel = i0; items.forEach((o) => { if (o !== el) o.style.transform = ''; }); } return; }
        }
        // An einer Gruppe geht es vorbei, sobald ihr Ablagefeld verlassen ist. Alles rechnet mit den Plätzen vom Aufnehmen,
        // nicht mit denen auf dem Bildschirm: Die bewegen sich gerade, und dann springt es hin und her.
        // Eine Gruppe selbst zählt mit ihrer vorderen Kante, sonst müsste eine hohe erst halb über die Liste hinweg
        const vorn = st.gruppe ? end(r[i0]) + st.d : mitte; const oben = st.gruppe ? anf(r[i0]) + st.d : mitte;
        let z = i0;
        for (let i = 0; i < items.length; i++) {
          if (i === i0) continue;
          const m = (anf(r[i]) + end(r[i])) / 2; const o = st.orte.get(items[i]);
          if (i > i0 && vorn > (o ? o.unten : m)) z = Math.max(z, i);
          if (i < i0 && oben < (o ? o.oben : m)) z = Math.min(z, i);
        }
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
        clearTimeout(s.halt?.uhr); cancelAnimationFrame(s.roll?.bild);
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
      // Bricht das System ab (Anruf, Geste), bleibt im Menü alles, wie es war
      quelle.addEventListener('touchcancel', () => { if (st && st.aktiv && ab) { zielSetzen(null); st.ziel = st.i0; } ende(); });
      quelle.addEventListener('contextmenu', (ev) => { if (st && st.aktiv) ev.preventDefault(); });
    });
  },
};
