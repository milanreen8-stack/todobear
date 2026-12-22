const fueTippNeu = (wurzel, leiste, inp, art) => {
  const S = fueSzene(wurzel, { ignorier: (ev) => ev.composedPath().includes(leiste) }); const b = S.b; fueStil(b); const HO = 110;
  const { fueAn, fuePause, fueHaptik, fueZeit, fueTakt } = S.fx; const F = fueFolger(S);
  const l = document.createElement('div'); l.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none'; b.appendChild(l);
  let r;
  const lage = () => { r = leiste.getBoundingClientRect(); l.style.left = `${r.left - b._o.x}px`; l.style.top = `${r.top - b._o.y - HO}px`; l.style.width = `${r.width}px`; l.style.height = `${HO + r.height}px`; return r; };
  lage(); const W = r.width;
  const cv = document.createElement('canvas').getContext('2d');
  const messen = () => { const cs = getComputedStyle(inp); cv.font = cs.font; const ir = inp.getBoundingClientRect(); return ir.left - r.left + (parseFloat(cs.paddingLeft) || 0) + cv.measureText(inp.value).width - inp.scrollLeft; };
  const textY = () => { const ir = inp.getBoundingClientRect(); return ir.top - r.top + HO + ir.height / 2; };
  const caret = () => Math.max(8, Math.min(W - 8, messen()));
  let fertig = false; let tippZeit = 0; let laenge = inp.value.length; let zeichen = 0; let cx = caret();
  const T = {};
  fueTakt(() => { if (T.br && art === 'notiz') T.br.classList.toggle('schreib', Date.now() - tippZeit < 450); }, 100);
  const rein = (async () => {
    if (art === 'notiz') {
      const g = 58; const bx = W - 110; const by = HO - g + 6;
      T.br = fueBaerEl(l, bx, by, g);
      T.nb = fueEl(l, bx + g * 0.8 * 0.52, by + g * 0.48, 26, 22, '<svg width="26" height="22" viewBox="0 0 26 22"><rect x="0" y="2" width="26" height="20" rx="2" fill="#fff3d6" stroke="#ffdbc9"/><rect x="0" y="0" width="26" height="4" rx="1" fill="#ff6f61"/><g class="z" stroke="#8e9099" stroke-width="1.4"></g></svg>');
      const st = fueEl(T.br, g * 0.8 * 0.66, g * 0.44, 4, 14, '<div style="width:100%;height:100%;background:linear-gradient(#f5c542 0 75%,#6e3a12 75%);border-radius:1px"></div>'); st.style.transform = 'rotate(30deg)';
      await Promise.all([T.br, T.nb].map((e) => fueAn(e, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)')));
    } else if (art === 'lupe') {
      const g = 58; T.br = fueSeitMit(l, 0, textY() - g * 0.45, g, FUE_LUPE);
      T.f = F.neu(T.br, () => cx - 4 - g * 1.08, { geh: 'geht', renn: 'renn', v: 0.2, pos: -g * 1.3 });
    } else if (art === 'pick') {
      const G = 46; T.g = fueGansEl(l, 0, textY() - 4 - G * 0.93 + 10, G); T.G = G;
      T.f = F.neu(T.g, () => cx - G * 1.04, { geh: 'watschel', v: 0.22, pos: -G * 1.2 });
    } else if (art === 'musik') {
      const g = 62; T.bx = W - 90; T.by = HO - g + 8; T.br = fueBaerMit(l, T.bx, T.by, g, 'kopfhoerer');
      await fueAn(T.br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
    } else if (art === 'gaense') {
      T.gs = []; T.G = 40;
    } else if (art === 'marsch') {
      const G = 44; T.mu = fueGansEl(l, 0, HO - G * 0.93 + 2, G); T.kk = [];
      T.f = F.neu(T.mu, () => cx - G * 0.85, { geh: 'watschel', v: 0.2, pos: -G * 1.3 });
    } else if (art === 'turm') {
      const g = 58; T.tx = W - 52; T.br = fueBaerEl(l, W - 104, HO - g + 8, g); T.st = [];
      await fueAn(T.br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      T.stein = async () => {
        if (T.st.length >= 7) return;
        const fa = ['#ff6f61', '#6aa5f0', '#7ccf8a', '#f5c542', '#a77fe6', '#ff8a65', '#4fb3a6'][T.st.length];
        const s = fueEl(l, T.tx, HO - 14 - T.st.length * 14, 30, 14, `<div style="width:100%;height:100%;border-radius:3px;background:${fa};box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)"></div>`); T.st.push(s);
        s.style.opacity = '0'; T.br.classList.add('legt'); fueHaptik('light');
        await fueAn(s, [{ transform: 'translate(-24px,-30px) rotate(-20deg)', opacity: 0 }, { transform: 'translate(0,0) rotate(0)', opacity: 1 }], 320, 'cubic-bezier(.3,1.4,.6,1)'); T.br.classList.remove('legt');
      };
      await T.stein();
    }
  })();
  const update = () => {
    if (fertig || S.ab) return; lage(); tippZeit = Date.now(); cx = caret();
    const neu = inp.value.length > laenge; const letzt = inp.value.slice(-1); laenge = inp.value.length; if (!neu) return; zeichen++;
    if (art === 'notiz' && T.nb) {
      const zl = Math.floor(zeichen / 8); const x = 2 + (zeichen % 8) * 3;
      if (zl < 4) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${x} ${8 + zl * 4}h${(2 + Math.random() * 1.5).toFixed(1)}`); T.nb.querySelector('.z').appendChild(p); }
    } else if (art === 'pick' && T.g) {
      fueZeit(() => {
        if (fertig) return; T.g.classList.add('fpk'); fueZeit(() => T.g.classList.remove('fpk'), 120);
        const cs = getComputedStyle(inp); cv.font = cs.font; const cw = cv.measureText(letzt).width; const x = messen() - cw; const lh = parseFloat(cs.fontSize) * 1.3;
        if (letzt.trim() && x > 0) {
          const bg = getComputedStyle(leiste).backgroundColor;
          const e = fueEl(l, x, textY() - lh / 2, cw + 1, lh, ''); e.textContent = letzt;
          e.style.cssText += `;font:${cs.font};color:${cs.color};background:${bg};line-height:${lh}px;white-space:pre`;
          fueAn(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], 260, 'ease-out').then(() => e.remove());
        }
      }, 80);
    } else if (art === 'musik' && T.br) {
      T.br.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(-5px) rotate(${zeichen % 2 ? 6 : -6}deg)` }, { transform: 'translateY(0) rotate(0)' }], { duration: 220, easing: 'ease-out' });
      if (zeichen % 2) { const n = fueEl(l, T.bx + 10 + Math.random() * 30, T.by, 16, 16, ''); n.className = 'fnote'; n.textContent = zeichen % 4 === 1 ? '♪' : '♫'; fueAn(n, [{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { transform: 'translate(0,-8px) rotate(4deg)', opacity: 1, offset: 0.15 }, { transform: `translate(${(Math.random() - 0.5) * 40}px,-50px) rotate(20deg)`, opacity: 0 }], 1100, 'ease-out').then(() => n.remove()); }
    } else if (art === 'gaense') {
      const G = T.G;
      if (zeichen % 5 === 2 && T.gs.length < 7) {
        const x = Math.max(6, cx - G * 0.9); const gn = fueGansEl(l, -50, HO - G * 0.93 + 2, G); gn.classList.add('watschel'); T.gs.push(gn);
        const d = (x + 50) * 6; fueAn(gn, [{ left: '-50px' }, { left: `${x}px` }], d, fueRampe(Math.min(110, d * 0.25) / d)).then(() => { gn.classList.remove('watschel'); if (Math.random() < 0.5) gn.classList.add('guck'); });
      } else if (T.gs.length && Math.random() < 0.3) { T.gs[Math.floor(Math.random() * T.gs.length)].animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 220, easing: 'ease-out' }); }
    } else if (art === 'marsch' && T.mu) {
      if (zeichen % 4 === 0 && T.kk.length < 6) {
        const k = fueEl(l, 0, HO - 22, 24, 24, FUE_KUEKEN_SVG); k.className = 'fkueken';
        const vor = T.kk.length ? T.kk[T.kk.length - 1] : T.f; T.kk.push(F.neu(k, () => vor.pos - 24 + (vor === T.f ? 4 : 0), { geh: 'lauf', v: 0.3, pos: -40 }));
      }
    } else if (art === 'turm' && T.stein && letzt === ' ') { T.stein(); }
  };
  const ende = async () => {
    if (fertig || S.ab) return; fertig = true; S.ignorier = null;
    await rein;
    if (art === 'notiz') { T.br.classList.remove('schreib'); T.br.classList.add('fnick'); await fuePause(600); await Promise.all([T.br, T.nb].map((e) => fueAn(e, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(30px)', opacity: 0 }], 350, 'ease-in'))); }
    else if (art === 'lupe') {
      await fuePause(250); F.stopp();
      const na = T.br.querySelector('.na'); const lu = T.br.querySelector('.lp'); [na, lu].forEach((e) => { e.style.transformOrigin = '58px 44px'; });
      await Promise.all([na, lu].map((e) => fueAn(e, [{ transform: 'rotate(0)' }, { transform: 'rotate(-35deg)' }, { transform: 'rotate(0)' }], 550)));
      await fueAn(T.br, [{ opacity: 1 }, { opacity: 0 }], 350);
    } else if (art === 'pick') {
      await fuePause(250); F.stopp(); T.g.classList.add('guck'); await fuePause(450); T.g.classList.remove('guck'); T.g.classList.add('flatter');
      await fueAn(T.g, [{ transform: `translateX(${T.f.pos}px)` }, { transform: `translate(${T.f.pos + 80}px,-200px)` }], 850, 'ease-in');
    } else if (art === 'musik') { T.br.classList.add('jubel'); await fuePause(600); await fueAn(T.br, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(40px)', opacity: 0 }], 350, 'ease-in'); }
    else if (art === 'gaense') {
      await fuePause(350); T.gs.forEach((gn) => gn.classList.remove('guck', 'watschel'));
      await Promise.all(T.gs.map((gn, i) => { gn.classList.add('flatter'); return fueAn(gn, [{ transform: 'translate(0,0)' }, { transform: `translate(${120 + i * 20}px,${-220 - i * 15}px)` }], 850 + i * 60, 'ease-in'); }));
    } else if (art === 'marsch') {
      await fuePause(300); const alle = [T.f, ...T.kk]; F.stopp();
      T.mu.classList.add('watschel'); T.kk.forEach((k) => k.e.classList.add('lauf'));
      const d = 1500; await Promise.all(alle.map((f) => fueAn(f.e, [{ transform: `translateX(${f.pos}px)` }, { transform: `translateX(${f.pos + W + 60}px)` }], d, fueRampe(120 / d))));
    } else if (art === 'turm') {
      await T.stein();
      await Promise.all(T.st.map((s, j) => fueAn(s, [{ transform: 'translateX(0)' }, { transform: `translateX(${(j + 1) * 1.2}px)` }, { transform: `translateX(${-(j + 1) * 1.2}px)` }, { transform: 'translateX(0)' }], 400)));
      T.br.classList.add('jubel'); await fuePause(600); await Promise.all([T.br, ...T.st].map((e) => fueAn(e, [{ opacity: 1 }, { opacity: 0 }], 350)));
    }
    S.ende();
  };
  return { update, ende };
};
