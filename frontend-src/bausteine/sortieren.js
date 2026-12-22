const fueZiehbar = (box, fertig) => {
  box.querySelectorAll(':scope > .sort').forEach((el) => {
    const g = el.querySelector(':scope > .zz .griff, :scope > .griff'); if (!g) return;
    g.style.touchAction = 'none';
    g.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      try { g.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      el.classList.add('zieht'); fueHaptik('light');
      const mv = (m) => {
        const andere = [...box.querySelectorAll(':scope > .sort')].filter((o) => o !== el);
        const ziel = andere.find((o) => { const rr = o.getBoundingClientRect(); return m.clientY < rr.top + rr.height / 2; });
        if (ziel) { if (ziel.previousElementSibling !== el) box.insertBefore(el, ziel); } else if (andere.length) { const l = andere[andere.length - 1]; if (l.nextElementSibling !== el) l.after(el); }
      };
      const up = () => {
        g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        el.classList.remove('zieht');
        fertig([...box.querySelectorAll(':scope > .sort')].map((o) => o.dataset.key));
      };
      g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    });
  });
};
