const FUE_TUETE_SVG = (f) => `<svg viewBox="0 0 30 36" style="display:block;width:100%;height:100%"><path d="M3 10h24l-2 24H5z" fill="${f}"/><path d="M9 10 q6-10 12 0" stroke="#a0602e" stroke-width="2" fill="none"/><rect x="16" y="0" width="5" height="16" rx="2" fill="#ffdbc9" transform="rotate(18 18 8)"/></svg>`;
const FUE_HONIG_SVG = '<svg viewBox="0 0 26 30" style="display:block;width:100%;height:100%"><rect x="3" y="6" width="20" height="22" rx="5" fill="#f0b429"/><rect x="5" y="2" width="16" height="6" rx="2" fill="#7b4218"/><rect x="6" y="14" width="14" height="7" rx="1.5" fill="#fff3d6"/></svg>';
const fueBaerWagen = (S, dauer) => {
  const box = S.b; const { fueAn, fuePause, fueHaptik } = S.fx;
  const st = document.createElement('style'); st.textContent = FUE_BAER_CSS; box.appendChild(st);
  const W = window.innerWidth; const Y = Math.round(window.innerHeight * 0.38 + 40); const tempo = fueSchritt(66);
  const v = Math.floor(Math.random() * 6);
  const wagen = (eltern, x, y) => fueEl(eltern, x, y, 80, 64, FUE_WAGEN_SVG);
  (async () => {
    if (v === 0) {
      const g = fueEl(box, 0, Y, 150, 100, ''); const br = fueBaerEl(g, 0, 0, 96); br.classList.add('lauf'); fueEl(g, 66, 36, 76, 64, FUE_WAGEN_SVG);
      const mitte = W / 2 - 75; const t = (dauer - 900) / 2;
      await fueAn(g, [{ transform: 'translateX(-160px)' }, { transform: `translateX(${mitte}px)` }], t, 'linear');
      br.classList.remove('lauf');
      for (let j = 0; j < 2; j++) {
        fueAn(br.querySelector('.al'), [{ transform: 'rotate(0)' }, { transform: 'rotate(80deg)' }, { transform: 'rotate(0)' }], 420);
        fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-80deg)' }, { transform: 'rotate(0)' }], 420);
        if (j === 0) fueHaptik('light');
        await fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }], 420, 'ease-in-out');
      }
      br.classList.add('lauf');
      await fueAn(g, [{ transform: `translateX(${mitte}px)` }, { transform: `translateX(${W + 10}px)` }], t, 'linear');
    } else if (v === 1) {
      const g = fueEl(box, 0, Y, 160, 100, ''); const br = fueSeitBaer(g, 0, 14, 72); wagen(g, 66, 34);
      br.classList.add('schiebt', 'geht', 'renn'); const a = W * 0.18;
      await fueAn(g, [{ transform: 'translateX(-170px)' }, { transform: `translateX(${a}px)` }], (a + 170) / (tempo * 2.2), 'linear');
      br.classList.remove('geht', 'renn', 'schiebt'); br.classList.add('hoch');
      await fueAn(br, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(40px,-50px) rotate(20deg)', offset: 0.5 }, { transform: 'translate(80px,-18px) rotate(0)' }], 500, 'ease-out');
      const fr = fueBaerEl(g, 86, -2, 64); fr.style.zIndex = '-1'; fr.classList.add('jubel'); fueHaptik('light');
      fueAn(fr, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], 180, 'ease-out'); fueAn(br, [{ opacity: 1 }, { opacity: 0 }], 140).then(() => br.remove());
      await fueAn(g, [{ transform: `translateX(${a}px) rotate(0)` }, { transform: `translateX(${a + 30}px) rotate(-3deg)`, offset: 0.2 }, { transform: `translateX(${W + 20}px) rotate(0)` }], dauer - 1700, 'cubic-bezier(.3,0,.8,.6)');
    } else if (v === 2) {
      const g = fueEl(box, 0, Y, 110, 90, ''); const br = fueSeitBaer(g, 18, 0, 84); br.classList.add('haengt', 'geht');
      const t1 = fueEl(g, 42, 48, 28, 34, FUE_TUETE_SVG('#a8dcb0')); const t2 = fueEl(g, 68, 50, 26, 32, FUE_TUETE_SVG('#ffdbc9')); t1.style.zIndex = '-1';
      [t1, t2].forEach((t, i) => t.animate([{ transform: 'translateY(0) rotate(-4deg)' }, { transform: 'translateY(3px) rotate(4deg)' }], { duration: 320, iterations: Infinity, direction: 'alternate', delay: i * 120 }));
      const m = W / 2 - 55; const lauf = (dauer - 1300) / 2;
      await fueAn(g, [{ transform: 'translateX(-120px)' }, { transform: `translateX(${m}px)` }], lauf, 'linear');
      br.classList.remove('geht'); fueHaptik('light');
      await fueAn(g, [{ transform: `translateX(${m}px) rotateY(0)` }, { transform: `translateX(${m}px) rotateY(180deg)` }, { transform: `translateX(${m}px) rotateY(360deg)` }], 850, 'ease-in-out');
      await fueAn(g, [{ transform: `translateX(${m}px) translateY(0)` }, { transform: `translateX(${m}px) translateY(-18px)` }, { transform: `translateX(${m}px) translateY(0)` }], 400);
      br.classList.add('geht');
      await fueAn(g, [{ transform: `translateX(${m}px)` }, { transform: `translateX(${W + 20}px)` }], lauf, 'linear');
    } else if (v === 3) {
      const wa = wagen(box, W / 2 + 10, Y + 30);
      await fueAn(wa, [{ transform: `translateX(${W / 2 + 100}px)` }, { transform: 'translateX(0)' }], 700, 'ease-out');
      const br = fueBaerEl(box, W / 2 - 70, Y, 96); br.style.clipPath = 'inset(0 0 -40px 0)';
      await fueAn(br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      const h = fueEl(box, W / 2 + 44, Y + 34, 24, 28, FUE_HONIG_SVG);
      await fueAn(h, [{ transform: 'translate(0,0) scale(.6)' }, { transform: 'translate(-40px,-30px) scale(1)', offset: 0.6 }, { transform: 'translate(-76px,-2px) scale(1)' }], 600, 'ease-out');
      await fueAn(br.querySelector('.kopf'), [{ transform: 'rotate(0)' }, { transform: 'rotate(10deg) translateY(4px)' }, { transform: 'rotate(0)' }, { transform: 'rotate(10deg) translateY(4px)' }, { transform: 'rotate(0)' }], 900);
      br.classList.add('bauch'); fueHaptik('light');
      for (let k = 0; k < 4; k++) {
        const herz = fueEl(box, W / 2 - 30 + k * 6, Y, 14, 14, '<svg viewBox="0 0 24 24" style="display:block;width:100%;height:100%"><path d="M12 21s-7-4.4-9.3-9C1.2 8.6 3.4 5 7 5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.6 0 5.8 3.6 4.3 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff897d"/></svg>');
        fueAn(herz, [{ transform: 'translate(0,0) scale(.5)', opacity: 0 }, { transform: `translate(${-10 + k * 8}px,-50px) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${-14 + k * 10}px,-80px) scale(.8)`, opacity: 0 }], 1100).then(() => herz.remove());
        await fuePause(220);
      }
      br.classList.remove('bauch');
      await Promise.all([fueAn(br, [{ opacity: 1 }, { opacity: 0 }], 300), fueAn(h, [{ opacity: 1 }, { opacity: 0 }], 300), fueAn(wa, [{ transform: 'translateX(0)' }, { transform: `translateX(${W / 2 + 100}px)` }], 600, 'ease-in')]);
    } else if (v === 4) {
      const br = fueBaerEl(box, W / 2 - 30, Y, 92);
      await fueAn(br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      const bon = fueEl(box, W / 2 + 14, Y + 60, 22, 0, '<div style="width:100%;height:100%;background:#fff;border:0.5px solid #dfe2eb;box-sizing:border-box;background-image:repeating-linear-gradient(#fff 0 6px,#c4c6d0 6px 7px)"></div>');
      bon.style.transformOrigin = '50% 100%';
      await fueAn(bon, [{ height: '0px', top: `${Y + 60}px` }, { height: '70px', top: `${Y - 10}px` }], 900, 'linear');
      br.classList.add('jubel'); fueHaptik('light');
      for (let k = 0; k < 3; k++) { await fueAn(bon, [{ transform: 'rotate(-25deg)' }, { transform: 'rotate(25deg)' }], 300, 'ease-in-out'); await fueAn(bon, [{ transform: 'rotate(25deg)' }, { transform: 'rotate(-25deg)' }], 300, 'ease-in-out'); }
      await fueAn(bon, [{ transform: 'rotate(-25deg)', opacity: 1 }, { transform: 'translate(60px,-120px) rotate(200deg)', opacity: 0 }], 700, 'ease-out');
      br.classList.remove('jubel'); await fueAn(br, [{ opacity: 1 }, { opacity: 0 }], 300);
    } else {
      const z = W - 160;
      const mk = (y, zi) => { const g = fueEl(box, 0, y, 150, 80, ''); g.style.zIndex = zi; const br = fueSeitBaer(g, 0, 4, 68); wagen(g, 58, 18); br.classList.add('schiebt', 'geht', 'renn'); return { g, br }; };
      const A = mk(Y - 20, 2); const B = mk(Y + 16, 3);
      fueAn(A.g, [{ transform: 'translateX(-150px)' }, { transform: `translateX(${z * 0.55}px)`, offset: 0.5 }, { transform: `translateX(${z}px)` }], 1800, 'linear');
      await fueAn(B.g, [{ transform: 'translateX(-150px)' }, { transform: `translateX(${z * 0.6}px)`, offset: 0.5 }, { transform: `translateX(${z - 40}px)` }], 1800, 'linear');
      [A, B].forEach((o) => o.br.classList.remove('geht', 'renn', 'schiebt'));
      const fl = fueEl(box, W - 34, Y - 50, 24, 60, '<svg viewBox="0 0 24 60" style="display:block;width:100%;height:100%"><line x1="3" y1="2" x2="3" y2="58" stroke="#5d5f67" stroke-width="2"/><rect x="3" y="2" width="18" height="12" fill="#1a1c20"/><rect x="3" y="2" width="6" height="6" fill="#fff"/><rect x="15" y="2" width="6" height="6" fill="#fff"/><rect x="9" y="8" width="6" height="6" fill="#fff"/></svg>');
      A.br.classList.add('hoch'); fueHaptik('light');
      await fueAn(A.br, [{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }], 900);
      await fueAn(B.br.querySelector('.rumpf'), [{ transform: 'rotate(0)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(0)' }], 500);
      A.br.classList.remove('hoch');
      [A, B].forEach((o) => { o.br.classList.add('schiebt', 'geht'); fueAn(o.g, [{ transform: `translateX(${z - (o === B ? 40 : 0)}px)` }, { transform: `translateX(${W + 20}px)` }], 900, 'linear'); });
      await fuePause(950); fl.remove();
    }
  })();
};
