const FUE_BAER_NEU = [
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const g = 58; const b = fueBaerEl(l, W / 2 - 24, RT - g + 14, g);
    await fueAn(b, [{ transform: 'translateY(-90px)' }, { transform: 'translateY(0)' }], 420, 'cubic-bezier(.5,0,1,.6)');
    tick(); fueHaptik('medium');
    fueAn(e, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.72)', offset: 0.3 }, { transform: 'scaleY(1)' }], 380);
    await fueAn(b, [{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(10px) scaleY(.8)', offset: 0.3 }, { transform: 'translateY(0) scaleY(1)' }], 380);
    fueAn(b, [{ transform: 'translate(0,0)' }, { transform: 'translate(20px,-50px)', offset: 0.5 }, { transform: `translate(${W / 2}px,-140px)` }], 700, 'ease-out');
    await fuePause(200);
    await fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.2)', opacity: 0 }], 450, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, 0, y, g);
    const bs = fueEl(l, 0, y + 10, 40, 52, '<svg viewBox="0 0 40 52" style="display:block;width:100%;height:100%"><line x1="4" y1="2" x2="26" y2="40" stroke="#a0602e" stroke-width="3" stroke-linecap="round"/><path d="M18 38l20-4 2 16-22 2z" fill="#e8b43a"/></svg>');
    tick();
    const f = 2.2; let bsx = -30; let bsr = 0;
    const zg = (v, bis) => { const z = fueWegZeit(bis - v, fueSchritt(g) * f); const a = `translateX(${bsx}px) rotate(${bsr}deg)`; bsx = bis + 40; bsr = 0; return Promise.all([fueLauf(b, v, bis, g, f), fueAn(bs, [{ transform: a }, { transform: `translateX(${bsx}px) rotate(0)` }], z.d, z.ease)]); };
    await zg(-70, -20); let pos = 0; const schlag = 44;
    for (let k = 0; k < 2; k++) {
      b.classList.remove('geht', 'renn');
      const a = `translateX(${bsx}px) rotate(0)`; bsx += 30; bsr = -25;
      await fueAn(bs, [{ transform: a }, { transform: `translateX(${bsx}px) rotate(-25deg)` }], 200, 'ease-out');
      pos += schlag; fueHaptik('light');
      fueAn(e, [{ transform: `translateX(${pos - schlag}px)` }, { transform: `translateX(${pos}px)` }], 200, 'ease-out');
      fueKruemel(l, pos + 30, RT + H - 10, 'var(--secondary-text-color)', 5, () => 10 + Math.random() * 30, () => -10 - Math.random() * 25);
      if (k === 0) await zg(-20, -20 + schlag);
    }
    fueAn(e, [{ transform: `translateX(${pos}px)`, opacity: 1 }, { transform: `translateX(${W}px)`, opacity: 0 }], 420, 'ease-in');
    await fueAn(bs, [{ transform: `translateX(${bsx}px) rotate(-25deg)` }, { transform: `translateX(${bsx + 10}px) rotate(-38deg)` }], 220);
    await fuePause(120); b.classList.add('links');
    await Promise.all([fueLauf(b, -20 + schlag, -90, g, 3.2), fueAn(bs, [{ opacity: 1 }, { opacity: 0 }], 260)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    const b = fueBaerEl(l, 10, RT + H - 58, 58);
    fueAn(b, [{ transform: 'translateY(60px)' }, { transform: 'translateY(0)' }], 380, 'cubic-bezier(.3,1.4,.6,1)');
    const bl = fueEl(l, 40, RT - 20, 30, 60, '<svg viewBox="0 0 30 60" style="display:block;width:100%;height:100%"><ellipse cx="15" cy="13" rx="12" ry="14" fill="#ff5449"/><path d="M15 27 q-5 15 0 32" stroke="var(--secondary-text-color)" stroke-width="1.2" fill="none"/></svg>');
    await fueAn(bl, [{ transform: 'translateY(30px) scale(.2)' }, { transform: 'translateY(0) scale(1)' }], 450, 'cubic-bezier(.3,1.5,.5,1)');
    await fueAn(bl, [{ transform: 'translate(0,0)' }, { transform: `translate(${W / 2 - 60}px,-30px)` }], 600, 'ease-in-out');
    tick(); b.classList.add('wink');
    const of = wr.style.overflow; const zi = wr.style.zIndex; wr.style.overflow = 'visible'; wr.style.zIndex = '5';
    fueAn(bl, [{ transform: `translate(${W / 2 - 60}px,-30px)` }, { transform: `translate(${W / 2 - 40}px,-${RT + 120}px)` }], 1400, 'ease-in');
    await fueAn(e, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(-30px) rotate(-3deg)', opacity: 1, offset: 0.3 }, { transform: `translateY(-${RT + 100}px) rotate(4deg)`, opacity: 0 }], 1400, 'ease-in');
    wr.style.overflow = of; wr.style.zIndex = zi; await fuePause(300);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, W - g - 6, y, g, true);
    const NS = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(NS, 'svg');
    sv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${RT + H}px;pointer-events:none;overflow:visible`;
    const ox = W - g * 0.6; const oy = y + g * 0.4; const sx = W - 110; const sy = RT - 50;
    sv.innerHTML = `<line x1="${ox}" y1="${oy}" x2="${sx}" y2="${sy}" stroke="#7b4218" stroke-width="3" stroke-linecap="round"/><path stroke="var(--secondary-text-color)" stroke-width="1" fill="none"/>`;
    l.appendChild(sv); const sn = sv.querySelector('path'); const ziel = 40;
    await fueRaf(380, (u) => { const t = 1 - (1 - u) * (1 - u); const xx = sx - (sx - ziel) * t; sn.setAttribute('d', `M${sx} ${sy} Q ${(sx + xx) / 2} ${sy + 40 * t} ${xx} ${sy + (RT + H / 2 - sy) * t}`); });
    tick(); await fuePause(200);
    const zieh = W - 200; let s = 0;
    for (let k = 0; k < 4; k++) {
      fueAn(b.querySelector('.na'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-30deg)' }, { transform: 'rotate(0)' }], 260); fueHaptik('light');
      await fueAn(e, [{ transform: `translateX(${s}px)` }, { transform: `translateX(${s + zieh / 4}px)` }], 260, 'ease-out'); s += zieh / 4;
      sn.setAttribute('d', `M${sx} ${sy} Q ${(sx + ziel + s) / 2} ${sy + 40} ${ziel + s} ${RT + H / 2}`);
    }
    await fueAn(e, [{ transform: `translateX(${s}px) scale(1)`, opacity: 1 }, { transform: `translateX(${W - 60}px) scale(.2)`, opacity: 0 }], 350, 'ease-in');
    sv.remove();
    await fueAn(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-18px)' }, { transform: 'translateY(0)' }], 400);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, 0, y, g);
    const rolle = fueEl(l, 0, RT + H - 44, 40, 40, '<svg viewBox="0 0 40 40" style="display:block;width:100%;height:100%"><circle cx="20" cy="20" r="18" fill="var(--card-background-color)" stroke="var(--divider-color)" stroke-width="1.5"/><path d="M20 20 m0 -12 a12 12 0 1 1 -12 12 a8 8 0 1 1 8 -8 a4 4 0 1 1 -4 4" stroke="var(--divider-color)" stroke-width="1.5" fill="none"/></svg>');
    await fueLauf(b, -70, -30, g, 2); b.classList.add('schiebt');
    const d = Math.min(2000, Math.max(1300, (W - 40) * 5.2));
    fueAn(rolle, [{ transform: 'translateX(0) rotate(0) scale(.4)' }, { transform: `translateX(${W - 40}px) rotate(${W * 2}deg) scale(1)` }], d, 'linear');
    fueAn(e, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], d, 'linear');
    await fueAn(b, [{ transform: 'translateX(-30px)' }, { transform: `translateX(${W - 110}px)` }], d, 'linear');
    b.classList.remove('schiebt', 'geht', 'renn'); fueHaptik('medium');
    fueAn(b, [{ transform: `translateX(${W - 110}px)` }, { transform: `translate(${W - 110}px,-14px)` }, { transform: `translateX(${W - 110}px)` }], 320, 'ease-out');
    await fueAn(rolle, [{ transform: `translateX(${W - 40}px) rotate(${W * 2}deg)` }, { transform: `translateX(${W + 40}px) rotate(${W * 2 + 300}deg)` }], 420, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const b = fueBaerEl(l, 4, RT + H - 60, 60); tick();
    await fueAn(b, [{ transform: 'translateY(62px)' }, { transform: 'translateY(0)' }], 360, 'cubic-bezier(.3,1.4,.6,1)');
    const kopf = b.querySelector('.kopf');
    await fueAn(kopf, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }], 400);
    [0, 1, 2].forEach((k) => { const li = fueEl(l, 52, RT + 18 + k * 12, 30, 4, '<div style="height:2px;border-radius:2px;background:var(--secondary-text-color)"></div>'); fueAn(li, [{ transform: 'translateX(0) scaleX(.3)', opacity: 0 }, { transform: `translateX(${W * 0.4}px) scaleX(1.4)`, opacity: 1, offset: 0.5 }, { transform: `translateX(${W}px) scaleX(.6)`, opacity: 0 }], 700 + k * 80, 'ease-out'); });
    fueAn(kopf, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 400); fueHaptik('light');
    await fueAn(e, [{ transform: 'translateX(0) skewX(0)', opacity: 1 }, { transform: 'translateX(30px) skewX(-12deg)', offset: 0.3 }, { transform: `translateX(${W}px) skewX(-25deg)`, opacity: 0 }], 800, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, 0, y, g);
    const ball = fueEl(l, 90, RT + H / 2 - 20, 40, 40, '<div style="width:100%;height:100%;border-radius:50%;background:var(--card-background-color);border:2px solid var(--primary-color);box-sizing:border-box"></div>');
    fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.15)', opacity: 0 }], 420, 'ease-in-out');
    await Promise.all([fueAn(ball, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 420, 'cubic-bezier(.3,1.5,.5,1)'), fueLauf(b, -70, 30, g, 2.5)]); b.classList.remove('geht', 'renn');
    fueAn(b.querySelector('.nb'), [{ transform: 'rotate(28deg)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 280);
    await fuePause(100); fueHaptik('medium');
    fueAn(ball, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${W * 0.5}px,-${RT}px) rotate(400deg)`, offset: 0.6 }, { transform: `translate(${W}px,-${RT * 0.6}px) rotate(720deg)` }], 750, 'ease-out');
    await fuePause(250);
    await fueAn(b, [{ transform: 'translate(30px,0)' }, { transform: 'translate(30px,-16px)' }, { transform: 'translate(30px,0)' }], 300, 'ease-out');
    b.classList.add('links'); await fueLauf(b, 30, -80, g, 2.6);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const b = fueBaerEl(l, 0, RT - 40, 54);
    await fueAn(b, [{ transform: 'translate(-10px,-60px)', opacity: 0 }, { transform: 'translate(-10px,8px)', opacity: 1 }], 320, 'cubic-bezier(.3,1.4,.6,1)');
    const gu = fueEl(l, 0, RT + H / 2 - 10, 34, 20, '<div style="width:100%;height:100%;background:#ff9fbf;border-radius:4px;border-bottom:5px solid #7b7fd1;box-sizing:border-box"></div>');
    let bis = 0;
    for (let k = 0; k < 6; k++) {
      const z = Math.min(W - 30, (k + 1) * W / 6);
      fueAn(gu, [{ transform: `translateX(${bis}px) rotate(-6deg)` }, { transform: `translateX(${z}px) rotate(6deg)` }], 240, 'ease-in-out');
      fueAn(b, [{ transform: `translate(${bis - 10}px,8px)` }, { transform: `translate(${z - 10}px,8px)` }], 240, 'ease-in-out');
      fueAn(e, [{ clipPath: `inset(0 0 0 ${bis / W * 100}%)` }, { clipPath: `inset(0 0 0 ${z / W * 100}%)` }], 240, 'linear');
      fueKruemel(l, z, RT + H / 2 + 8, '#ff9fbf', 3, () => -10 + Math.random() * 20, () => 18 + Math.random() * 8);
      if (k % 2 === 0) fueHaptik('light');
      await fuePause(240); bis = z;
    }
    e.style.opacity = '0'; b.classList.add('wink');
    await fueAn(gu, [{ opacity: 1 }, { opacity: 0 }], 350); await fuePause(300);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = Math.min(64, H);
    const gr = fueEl(l, 0, RT + H - g, 130, g, ''); const b = fueBaerSeite(gr, g);
    const kar = fueEl(gr, g * 0.8, g * 0.4, 64, 38, '<svg viewBox="0 0 64 38" style="display:block;width:100%;height:100%;transform:scaleX(-1)"><path d="M2 8h44l-6 18H8z" fill="#8e9099"/><line x1="44" y1="8" x2="62" y2="2" stroke="#7b4218" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="31" r="6" fill="#44474e"/></svg>');
    b.classList.add('schiebt', 'geht');
    b.classList.add('renn'); const zin = { d: 1000, ease: fueRampe(0.15) };
    await fueAn(gr, [{ transform: 'translateX(-130px)' }, { transform: 'translateX(10px)' }], zin.d, zin.ease); b.classList.remove('geht', 'renn');
    const kx = 10 + g * 0.8 + 20 - W / 2; fueHaptik('medium');
    await fueAn(e, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${kx / 2}px,-14px) scale(.5) rotate(-10deg)`, offset: 0.5 }, { transform: `translate(${kx}px,-4px) scale(.18) rotate(5deg)` }], 560, 'ease-in-out');
    e.style.opacity = '0';
    const pa = fueEl(gr, g * 0.8 + 14, g * 0.4 - 6, 30, 12, '<div style="width:100%;height:100%;border-radius:3px;background:var(--card-background-color);border:1px solid var(--primary-color);box-sizing:border-box"></div>');
    fueAn(pa, [{ transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], 200); b.classList.add('geht', 'renn');
    await fueAn(gr, [{ transform: 'translateX(10px)' }, { transform: `translateX(${W + 20}px)` }], 1350, 'cubic-bezier(.45,0,.85,.7)');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const b = fueBaerEl(l, 2, RT + H - 56, 56);
    fueAn(b, [{ transform: 'translateY(58px)' }, { transform: 'translateY(0)' }], 360, 'cubic-bezier(.3,1.4,.6,1)');
    const ka = fueEl(l, 44, RT + H - 34, 46, 30, '<svg viewBox="0 0 46 30" style="display:block;width:100%;height:100%"><rect x="6" y="4" width="36" height="16" rx="4" fill="#5d5f67" transform="rotate(-18 24 12)"/><circle cx="14" cy="24" r="6" fill="#44474e"/></svg>');
    fueAn(ka, [{ transform: 'translateY(34px)' }, { transform: 'translateY(0)' }], 360, 'cubic-bezier(.3,1.4,.6,1)'); await fuePause(380);
    await fueAn(ka, [{ transform: 'scale(1)' }, { transform: 'scale(.9,1.1)' }, { transform: 'scale(1)' }], 320);
    tick(); fueHaptik('medium');
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#8d63d6', '#f08a4b'];
    for (let k = 0; k < 26; k++) {
      const c = fueEl(l, 84, RT + H - 40, 7, 4, `<div style="width:100%;height:100%;background:${farben[k % 6]};border-radius:${k % 2 ? '999px' : '35%'}"></div>`);
      const dx = 60 + Math.random() * (W - 80); const dy = -30 - Math.random() * (RT + 10);
      fueAn(c, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 0.6}px,${dy}px) rotate(${Math.random() * 720}deg)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy + 90}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }], 1200 + Math.random() * 400, 'ease-out');
    }
    fueAn(ka, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(0)' }], 300);
    b.classList.add('klatsch');
    await fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.2 }, { transform: 'scale(.6)', opacity: 0 }], 700, 'ease-in');
    await fuePause(500); b.classList.remove('klatsch');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = 64; const b = fueBaerEl(l, W - 58, RT + H - g, g);
    await fueAn(b, [{ transform: 'translateX(80px)' }, { transform: 'translateX(0)' }], 400, 'ease-out'); await fuePause(150);
    const k1 = e.cloneNode(true); const k2 = e.cloneNode(true);
    [k1, k2].forEach((k) => { k.style.cssText += `;position:absolute;left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${e.offsetWidth}px;height:${e.offsetHeight}px;margin:0;box-sizing:border-box;transform-origin:50% 50%;z-index:2`; wr.appendChild(k); });
    k1.style.clipPath = 'inset(0 50% 0 0)'; k2.style.clipPath = 'inset(0 0 0 50%)'; e.style.opacity = '0';
    fueAn(b.querySelector('.al'), [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }, { transform: 'rotate(0)' }], 500);
    await fueAn(k1, [{ transform: 'perspective(600px) rotateY(0)' }, { transform: 'perspective(600px) rotateY(180deg)', filter: 'brightness(.85)' }], 500, 'ease-in-out');
    k1.style.clipPath = 'inset(0 0 50% 50%)'; k1.getAnimations().forEach((a) => a.cancel()); k2.style.clipPath = 'inset(50% 0 0 50%)';
    fueAn(b.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 450); fueHaptik('light');
    await fueAn(k1, [{ transform: 'perspective(600px) rotateX(0)' }, { transform: 'perspective(600px) rotateX(-180deg)', filter: 'brightness(.85)' }], 450, 'ease-in-out');
    k1.remove(); k2.remove();
    const pk = fueEl(l, W / 2, RT + H / 2, W / 2, H / 2, '<div style="width:100%;height:100%;background:var(--card-background-color);border:1px solid var(--divider-color);box-sizing:border-box;border-radius:3px"></div>');
    await fueAn(pk, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${W / 4 - 30}px,-6px) scale(.25)` }], 400, 'ease-in-out');
    await fueAn(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], 250);
    fueAn(pk, [{ transform: `translate(${W / 4 - 30}px,-6px) scale(.25)` }, { transform: `translate(${W / 2 + 40}px,0) scale(.2)` }], 500, 'ease-in');
    await fueAn(b, [{ transform: 'translateX(0)' }, { transform: 'translateX(90px)' }], 500, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = 60; const y = RT + H - g;
    const b1 = fueBaerEl(l, 4, y, g); const b2 = fueBaerEl(l, W - 52, y, g);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(-70px)' }, { transform: 'translateX(0)' }], 350, 'ease-out'), fueAn(b2, [{ transform: 'translateX(70px)' }, { transform: 'translateX(0)' }], 350, 'ease-out')]);
    const ball = fueEl(l, W / 2 - 18, RT + H / 2 - 18, 36, 36, '<div style="width:100%;height:100%;border-radius:50%;background:var(--card-background-color);border:2px solid var(--primary-color);box-sizing:border-box"></div>');
    fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.1)', opacity: 0 }], 350, 'ease-in');
    await fueAn(ball, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 350, 'cubic-bezier(.3,1.5,.5,1)');
    const xl = -(W / 2 - 60); const xr = W / 2 - 60; let pos = 0;
    const wurf = async (zu, bz) => { bz.classList.add('fang'); const mx = (pos + zu) / 2; await fueAn(ball, [{ transform: `translate(${pos}px,0) rotate(0)`, easing: 'cubic-bezier(.3,.6,.6,1)' }, { transform: `translate(${mx}px,-${RT * 0.65}px) rotate(180deg)`, easing: 'cubic-bezier(.4,0,.7,.4)' }, { transform: `translate(${zu}px,-6px) rotate(360deg)` }], 520, 'linear'); pos = zu; fueHaptik('light'); await fuePause(90); bz.classList.remove('fang'); };
    await wurf(xl, b1); await wurf(xr, b2);
    fueAn(b2.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }, { transform: 'rotate(-120deg)' }], 300);
    fueAn(ball, [{ transform: `translate(${pos}px,-6px) rotate(0)` }, { transform: `translate(${pos + 60}px,-${RT + 60}px) rotate(540deg) scale(.6)` }], 600, 'ease-out');
    await fuePause(250); b1.classList.add('wink'); b2.classList.add('wink'); await fuePause(550);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(0)' }, { transform: 'translateX(-70px)' }], 350, 'ease-in'), fueAn(b2, [{ transform: 'translateX(0)' }, { transform: 'translateX(70px)' }], 350, 'ease-in')]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = Math.min(62, H); const y = RT + H - g;
    const b1 = fueSeitBaer(l, 0, y, g); const b2 = fueSeitBaer(l, 0, y, g, true);
    await Promise.all([fueLauf(b1, -70, 24, g, 2.2), fueLauf(b2, W + 10, W - g - 30, g, 2.2)]);
    b1.classList.remove('geht', 'renn'); b2.classList.remove('geht', 'renn'); b2.classList.remove('links');
    b1.classList.add('trag'); b2.classList.add('trag');
    const of = wr.style.overflow; const zi = wr.style.zIndex; wr.style.overflow = 'visible'; wr.style.zIndex = '5';
    await fueAn(e, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-40px) scale(.92)' }], 350, 'cubic-bezier(.3,1.4,.6,1)');
    fueHaptik('medium'); const d = 1500; const ea = 'cubic-bezier(.45,0,.8,.6)';
    fueAn(e, [{ transform: 'translateY(-40px) scale(.92)', opacity: 1 }, { transform: `translate(${W + 60}px,-40px) scale(.92)`, opacity: 1 }], d, ea);
    b1.classList.add('geht', 'renn'); b2.classList.add('geht', 'renn');
    await Promise.all([fueAn(b1, [{ transform: 'translateX(24px)' }, { transform: `translateX(${W + 84}px)` }], d, ea), fueAn(b2, [{ transform: `translateX(${W - g - 30}px)` }, { transform: `translateX(${2 * W - g + 30}px)` }], d, ea)]);
    e.style.opacity = '0'; wr.style.overflow = of; wr.style.zIndex = zi;
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = 64; const y = RT + H - g;
    const b1 = fueBaerEl(l, -4, y, g); const b2 = fueBaerEl(l, W - 48, y, g);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(-60px)' }, { transform: 'translateX(0)' }], 350), fueAn(b2, [{ transform: 'translateX(60px)' }, { transform: 'translateX(0)' }], 350)]);
    b1.classList.add('zieh'); b2.classList.add('zieh');
    for (let k = 0; k < 3; k++) {
      fueHaptik('light');
      await Promise.all([fueAn(e, [{ transform: `scaleX(${1 + k * 0.02})` }, { transform: `scaleX(${1.03 + k * 0.02})` }, { transform: `scaleX(${1 + k * 0.02})` }], 300), fueAn(b1, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px) rotate(-6deg)' }, { transform: 'translateX(0)' }], 300), fueAn(b2, [{ transform: 'translateX(0)' }, { transform: 'translateX(6px) rotate(6deg)' }, { transform: 'translateX(0)' }], 300)]);
    }
    const li = e.cloneNode(true); const re = e.cloneNode(true);
    [li, re].forEach((k) => { k.style.cssText += `;position:absolute;left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${e.offsetWidth}px;height:${e.offsetHeight}px;margin:0;box-sizing:border-box;z-index:2`; wr.appendChild(k); });
    li.style.clipPath = 'polygon(0 0,52% 0,47% 30%,53% 55%,46% 80%,50% 100%,0 100%)'; re.style.clipPath = 'polygon(52% 0,100% 0,100% 100%,50% 100%,46% 80%,53% 55%,47% 30%)';
    e.style.opacity = '0'; fueHaptik('medium');
    fueAn(li, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${-W * 0.6}px,20px) rotate(-12deg)`, opacity: 0 }], 700, 'ease-out');
    fueAn(re, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${W * 0.6}px,20px) rotate(12deg)`, opacity: 0 }], 700, 'ease-out');
    b1.classList.remove('zieh'); b2.classList.remove('zieh');
    await Promise.all([fueAn(b1, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(-20px,16px) rotate(-70deg)' }], 350, 'ease-in'), fueAn(b2, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(20px,16px) rotate(70deg)' }], 350, 'ease-in')]);
    await fuePause(600); li.remove(); re.remove();
    await Promise.all([fueAn(b1, [{ opacity: 1 }, { opacity: 0 }], 300), fueAn(b2, [{ opacity: 1 }, { opacity: 0 }], 300)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = 62; const y = RT - g + 20; const m = W / 2;
    const b1 = fueSeitBaer(l, 0, y, g); const b2 = fueSeitBaer(l, 0, y, g, true);
    await Promise.all([fueLauf(b1, -70, m - 58, g, 3.6), fueLauf(b2, W + 10, m - 4, g, 3.6)]);
    b1.classList.remove('geht', 'renn'); b2.classList.remove('geht', 'renn');
    b1.classList.add('hoch'); b2.classList.add('hoch'); await fuePause(140); fueHaptik('medium');
    const farben = ['#f5c542', '#4f8fe0', '#ff5449', '#4f9a5b'];
    for (let k = 0; k < 14; k++) { const s = fueEl(l, m - 3, y + 14, 6, 6, `<div style="width:100%;height:100%;border-radius:50%;background:${farben[k % 4]}"></div>`); const a = k / 14 * Math.PI * 2; fueAn(s, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 60}px,${Math.sin(a) * 40}px) scale(.3)`, opacity: 0 }], 600, 'ease-out'); }
    fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.25 }, { transform: 'scale(.7)', opacity: 0 }], 600, 'ease-in');
    await Promise.all([fueAn(b1, [{ transform: `translateX(${m - 58}px)` }, { transform: `translate(${m - 64}px,-8px)` }, { transform: `translateX(${m - 58}px)` }], 300), fueAn(b2, [{ transform: `translateX(${m - 4}px)` }, { transform: `translate(${m + 2}px,-8px)` }, { transform: `translateX(${m - 4}px)` }], 300)]);
    await fuePause(180); b1.classList.remove('hoch'); b2.classList.remove('hoch');
    b1.classList.add('links'); b2.classList.remove('links');
    await Promise.all([fueLauf(b1, m - 58, -80, g, 3.6), fueLauf(b2, m - 4, W + 20, g, 3.6)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = 62; const y = RT + H - g + 6;
    const b1 = fueBaerEl(l, -6, y, g); const b2 = fueBaerEl(l, W - 44, y, g);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(-60px)' }, { transform: 'translateX(0)' }], 350), fueAn(b2, [{ transform: 'translateX(60px)' }, { transform: 'translateX(0)' }], 350)]);
    b1.classList.add('halt'); b2.classList.add('halt');
    const of = wr.style.overflow; const zi = wr.style.zIndex; wr.style.overflow = 'visible'; wr.style.zIndex = '5';
    for (let k = 0; k < 2; k++) { fueHaptik('light'); await fueAn(e, [{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(12px) scaleY(.85)' }, { transform: 'translateY(-18px) scaleY(1)' }, { transform: 'translateY(0)' }], 520, 'ease-in-out'); }
    b1.classList.add('jubel'); b2.classList.add('jubel'); fueHaptik('medium');
    await fueAn(e, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(12px)', opacity: 1, offset: 0.15 }, { transform: `translateY(-${RT + 80}px) rotate(-8deg) scale(.8)`, opacity: 0 }], 800, 'ease-out');
    wr.style.overflow = of; wr.style.zIndex = zi;
    await fuePause(250); b1.classList.remove('halt', 'jubel'); b2.classList.remove('halt', 'jubel');
    await Promise.all([fueAn(b1, [{ transform: 'translateX(0)' }, { transform: 'translateX(-70px)' }], 350), fueAn(b2, [{ transform: 'translateX(0)' }, { transform: 'translateX(70px)' }], 350)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const G = Math.min(100, H + 36); const gy = RT + H - G * 0.95;
    const grp = fueEl(l, 0, 0, G, RT + H, '');
    const ga = fueEl(grp, 0, gy, G, G, FUE_GANS_SVG); ga.classList.add('fgans');
    const bg = Math.round(G * 0.56); const br = fueBaerSeite(grp, bg); br.style.left = `${G * 0.40 - bg * 0.44}px`; br.style.top = `${gy + G * 0.47 - bg * 0.80}px`; br.classList.add('sitzt');
    const fl = fueEl(grp, 0, gy, G, G, FUE_GANS_FLUEGEL_SVG); fl.classList.add('fgans');
    ga.classList.add('watschel');
    const bob = grp.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }], { duration: 220, iterations: Infinity, direction: 'alternate', composite: 'add' });
    await fueAn(grp, [{ transform: 'translateX(-110px)' }, { transform: 'translateX(0)' }], 800, fueRampe(0.18));
    ga.classList.remove('watschel'); bob.pause(); fueHupe(l, G * 0.84, gy - 18);
    await fuePicken(ga);
    tick(); fueHaptik('medium');
    br.classList.add('hoch'); ga.classList.add('watschel'); fl.classList.add('flatter'); bob.play(); fueHupe(l, G * 0.9, gy - 28);
    fueAn(e, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${W * 0.3}px)`, opacity: 1, offset: 0.35 }, { transform: `translateX(${W}px)`, opacity: 0 }], 1150, 'ease-in');
    await fueAn(grp, [{ transform: 'translate(0,0)' }, { transform: `translate(${W * 0.35}px,0)`, offset: 0.45 }, { transform: `translate(${W + 40}px,-${RT}px) rotate(-12deg)` }], 1150, 'ease-in');
    bob.cancel();
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const G = Math.min(92, H + 28); const gy = RT + H - G * 0.95; const bg = Math.round(G * 0.9);
    const ga = fueEl(l, 0, gy, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"'));
    ga.classList.add('fgans', 'links', 'watschel'); tick();
    const br = fueBaerSeite(l, bg); br.style.top = `${RT + H - bg + 2}px`; br.classList.add('geht');
    const gx = W / 2 + 10; const bx = W / 2 - bg * 0.78;
    await Promise.all([fueAn(ga, [{ transform: `translateX(${W + 20}px)` }, { transform: `translateX(${gx}px)` }], 850, fueRampe(0.18)), fueAn(br, [{ transform: 'translateX(-90px)' }, { transform: `translateX(${bx}px)` }], 850, fueRampe(0.18))]);
    ga.classList.remove('watschel'); br.classList.remove('geht'); br.classList.add('streich');
    fueAn(ga.querySelector('.hals'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], 800, 'ease-in-out');
    for (let k = 0; k < 2; k++) {
      const h = fueEl(l, W / 2 + 30 + k * 8, gy - 10, 14, 14, '<svg viewBox="0 0 24 24" style="display:block;width:100%;height:100%"><path d="M12 21s-7-4.4-9.3-9C1.2 8.6 3.4 5 7 5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.6 0 5.8 3.6 4.3 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff897d"/></svg>');
      fueAn(h, [{ transform: 'translateY(0) scale(.5)', opacity: 0 }, { transform: 'translateY(-24px) scale(1)', opacity: 1, offset: 0.5 }, { transform: 'translateY(-40px) scale(.8)', opacity: 0 }], 800).then(() => h.remove());
      if (k === 0) fueHaptik('light');
      await fuePause(170);
    }
    await fuePause(120); br.classList.remove('streich'); fueHupe(l, gx + 10, gy - 20);
    await fuePicken(ga);
    fueHaptik('medium'); ga.classList.add('watschel'); ga.classList.remove('links'); br.classList.add('wink');
    const by = RT + H - G * 0.78 - (RT + H / 2);
    fueAn(e, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${gx + G * 0.2 - W / 2}px,${by}px) scale(.22)`, opacity: 1, offset: 0.25 }, { transform: `translate(${W / 2 + 60}px,${by}px) scale(.22)`, opacity: 0.6 }], 1000, 'ease-in');
    await fueAn(ga, [{ transform: `translateX(${gx}px)` }, { transform: `translateX(${W + 20}px)` }], 1000, 'ease-in');
  },
];
const FUE_LAPTOP_SVG = '<svg viewBox="0 0 70 50" style="display:block;width:100%;height:100%"><rect x="6" y="2" width="58" height="36" rx="4" fill="#8e9099" stroke="#74777f"/><circle cx="35" cy="20" r="5" fill="#c4c6d0"/><circle cx="31" cy="15" r="2" fill="#c4c6d0"/><circle cx="39" cy="15" r="2" fill="#c4c6d0"/><path d="M0 38h70l-3 8H3z" fill="#74777f"/></svg>';
// Folger: eine Figur läuft dem Textende hinterher, pro Bild gerechnet. Geschwindigkeit begrenzt, kritisch gedämpft
// (sanft anfahren und abbremsen, kein Überschwingen); Lauf-, Renn- und Blickrichtung folgen der Bewegung.
const fueFolger = (S) => {
  const L = []; let letzt = 0; let aktiv = false;
  const bild = (jetzt) => {
    if (S.ab || S.zu || !L.length) { aktiv = false; return; }
    const dt = Math.min(50, letzt ? jetzt - letzt : 16); letzt = jetzt;
    L.forEach((f) => {
      const soll = f.ziel(); if (f.pos === null) f.pos = soll;
      const vz = Math.max(-f.vmax, Math.min(f.vmax, (soll - f.pos) / 220));
      f.v += (vz - f.v) * Math.min(1, dt / 55); f.pos += f.v * dt;
      const sp = Math.abs(f.v);
      if (f.geh) { if (sp > 0.02) f.laeuft = true; else if (sp < 0.008) f.laeuft = false; f.e.classList.toggle(f.geh, f.laeuft); }
      if (f.renn) f.e.classList.toggle(f.renn, sp > f.vmax * 0.6);
      if (f.dreh && sp > 0.04) f.e.classList.toggle('links', f.v < 0);
      f.e.style.transform = `translateX(${f.pos.toFixed(1)}px)`;
    });
    requestAnimationFrame(bild);
  };
  return {
    neu(e, ziel, o = {}) {
      const f = { e, ziel, geh: o.geh, renn: o.renn, dreh: o.dreh, vmax: o.v || 0.2, pos: o.pos === undefined ? null : o.pos, v: 0, laeuft: false };
      if (f.pos !== null) e.style.transform = `translateX(${f.pos}px)`;
      L.push(f); if (!aktiv) { aktiv = true; letzt = 0; requestAnimationFrame(bild); }
      return f;
    },
    stopp() { L.forEach((f) => { if (f.geh) f.e.classList.remove(f.geh); if (f.renn) f.e.classList.remove(f.renn); }); L.length = 0; },
  };
};
const fueTippBaer = (wurzel, leiste, inp, art) => {
  const S = fueSzene(wurzel, { ignorier: (ev) => ev.composedPath().includes(leiste) }); const b = S.b; const HO = 96;
  const { fueAn, fuePause, fueTakt, fueLauf } = S.fx; const F = fueFolger(S);
  const l = document.createElement('div'); l.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none'; b.appendChild(l);
  const lage = () => { const r = leiste.getBoundingClientRect(); l.style.left = `${r.left - b._o.x}px`; l.style.top = `${r.top - b._o.y - HO + 6}px`; l.style.width = `${r.width}px`; l.style.height = `${HO}px`; return r; };
  let r = lage(); let fertig = false; let tippZeit = 0;
  const g = 62; let br; let lap; let schimmer; let fo = null; let zx = 0;
  const messen = (() => { const c = document.createElement('canvas').getContext('2d'); return () => { const cs = getComputedStyle(inp); c.font = cs.font; const ir = inp.getBoundingClientRect(); return ir.left - r.left + (parseFloat(cs.paddingLeft) || 0) + c.measureText(inp.value).width - inp.scrollLeft; }; })();
  const zielX = () => Math.max(10, Math.min(r.width - 80, messen() - 40));
  const rein = (async () => {
    if (art === 'computer') {
      br = fueBaerEl(l, r.width - 112, HO - 70, 56); lap = fueEl(l, r.width - 126, HO - 50, 76, 50, FUE_LAPTOP_SVG);
      schimmer = fueEl(l, r.width - 118, HO - 56, 60, 10, '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(closest-side,rgba(129,212,250,.35),rgba(129,212,250,0))"></div>'); schimmer.style.opacity = '0';
      await Promise.all([fueAn(br, [{ transform: 'translateY(80px)' }, { transform: 'translateY(0)' }], 350, 'cubic-bezier(.3,1.4,.6,1)'), fueAn(lap, [{ transform: 'translateY(80px)' }, { transform: 'translateY(0)' }], 350, 'cubic-bezier(.3,1.4,.6,1)')]);
      schimmer.style.transition = 'opacity .3s'; schimmer.style.opacity = '1';
    } else {
      br = fueSeitBaer(l, 0, HO - g - 2, g); br.classList.add('haengt'); zx = zielX();
      fo = F.neu(br, () => zx, { geh: 'geht', renn: 'renn', dreh: true, v: 0.2, pos: -70 });
    }
  })();
  fueTakt(() => { if (br && art === 'computer') br.classList.toggle('tipp', Date.now() - tippZeit < 450); }, 120);
  const update = () => { if (fertig || S.ab) return; r = lage(); tippZeit = Date.now(); if (fo) zx = zielX(); };
  const ende = async () => {
    if (fertig || S.ab) return; fertig = true; S.ignorier = null;
    await rein;
    if (art === 'computer') {
      br.classList.remove('tipp'); schimmer.style.opacity = '0';
      await fueAn(br.querySelector('.kopf'), [{ transform: 'translateY(0)' }, { transform: 'translateY(3px)' }, { transform: 'translateY(0)' }], 400);
      await Promise.all([fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(80px)' }], 300, 'ease-in'), fueAn(lap, [{ transform: 'translateY(0)' }, { transform: 'translateY(80px)' }], 300, 'ease-in')]);
    } else {
      F.stopp(); br.classList.add('nick'); await fuePause(500); br.classList.remove('nick');
      const x = fo.pos; const links = x < r.width / 2; br.classList.toggle('links', links);
      await fueLauf(br, x, links ? -g - 10 : r.width + 20, g, 2.6);
    }
    S.ende();
  };
  return { update, ende };
};
// Abhak-Bär: löst auf, sobald die Zeile weg ist (Szene zu Ende) oder der Nutzer weitermacht. Beim Abbruch wird sofort
// abgehakt, die Zeile blendet in 0,16 s aus und die Bühne in 0,2 s; danach klappt die Karte die Zeile zu und speichert.
const fueBaerAbhaken = (wurzel, wr, e, tick) => new Promise((fertig) => {
  const S = fueSzene(wurzel); const b = S.b; const { fueAn, fuePause, fueHaptik, fueZeit, fueLauf } = S.fx;
  const r = wr.getBoundingClientRect();
  const W = r.width; const H = r.height;
  S.beiAbbruch.push(() => {
    tick();
    [...wr.children].filter((c) => !c.classList.contains('wbg')).forEach((c) => {
      let op = 1; try { op = parseFloat(getComputedStyle(c).opacity); } catch (x) { /* egal */ }
      c.animate([{ opacity: op }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
    });
    setTimeout(fertig, 160);
  });
  const v = Math.floor(Math.random() * (4 + FUE_BAER_NEU.length));
  (async () => {
  if (v >= 4) {
    const RT = 90; const l2 = fueSpur(b, { left: r.left, top: r.top - RT, width: W, height: H + RT }, 13);
    await FUE_BAER_NEU[v - 4]({ ...S.fx, S, l: l2, e, wr, W, H, RT, tick });
    return;
  }
  const l = fueSpur(b, r, 13);
  {
    if (v === 0) {
      const g = Math.min(64, H); const br = fueBaerSeite(l, g); br.style.top = `${H - g}px`;
      const st = -g * 0.72; const weg = W * 0.28; const d = 900;
      tick();
      await fueLauf(br, -g - 6, st, g, 1.6); br.classList.remove('renn'); br.classList.add('schiebt'); fueHaptik('medium');
      fueAn(e, [{ transform: 'translateX(0)' }, { transform: `translateX(${weg}px)` }], d, 'cubic-bezier(.45,0,.55,1)');
      await fueAn(br, [{ transform: `translateX(${st}px)` }, { transform: `translateX(${st + weg}px)` }], d, 'cubic-bezier(.45,0,.55,1)');
      br.classList.remove('geht');
      fueAn(br.querySelector('.kp'), [{ transform: 'rotate(10deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(10deg)' }], 240); fueHaptik('medium');
      await fueAn(e, [{ transform: `translateX(${weg}px)`, opacity: 1 }, { transform: `translateX(${W + 20}px)`, opacity: 0 }], 460, 'cubic-bezier(.2,.6,.3,1)');
      br.classList.remove('schiebt'); br.classList.add('links');
      await fueLauf(br, st + weg, -g - 10, g, 3.4);
    } else if (v === 1) {
      const g = Math.min(60, H - 4); const br = fueBaerEl(l, 6, H - g * 0.75, g);
      await fueAn(br, [{ transform: `translateY(${H}px)` }, { transform: 'translateY(0)' }], 380, 'cubic-bezier(.3,1.4,.6,1)');
      await fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 240);
      tick(); await fuePause(180); fueHaptik('medium');
      fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${H}px)` }], 500, 'ease-in');
      await fueAn(e, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${W * 0.35}px,-${H * 0.55}px) rotate(8deg)`, opacity: 0.8, offset: 0.4 }, { transform: `translate(${W}px,${H * 0.5}px) rotate(25deg)`, opacity: 0 }], 750, 'ease-in');
    } else if (v === 2) {
      const g = Math.min(50, H - 8); const br = fueBaerEl(l, 0, (H - g) / 2, g); const d = 1300;
      const rollen = fueAn(br, [{ transform: 'translateX(-60px) rotate(0)' }, { transform: `translateX(${W + 20}px) rotate(${(W + 80) * 1.4}deg)` }], d, 'cubic-bezier(.4,0,.7,1)');
      fueZeit(tick, d * 0.15);
      fueZeit(() => { fueHaptik('medium'); fueAn(e, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${W}px)`, opacity: 0 }], d * 0.6, 'cubic-bezier(.4,0,.7,1)'); }, d * 0.32);
      await rollen;
    } else {
      const g = Math.min(64, H); const br = fueBaerSeite(l, g); br.style.top = `${H - g}px`; br.classList.add('links'); const tempo = Math.max(0.15, fueSchritt(g) * 2.4);
      await fueLauf(br, W + 10, W - g - 6, g, 2.6); br.classList.remove('geht', 'renn'); tick(); await fuePause(150);
      const st = W - g * 0.82; br.classList.remove('links');
      await fueAn(br, [{ transform: `translateX(${W - g - 6}px)` }, { transform: `translateX(${st}px)` }], 200, 'ease-in-out');
      br.classList.add('zieht', 'geht', 'renn'); fueHaptik('medium');
      const weg = W * 0.45;
      fueAn(e, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${weg}px)`, opacity: 0.15 }], weg / tempo, 'cubic-bezier(.4,0,.8,.8)');
      await fueAn(br, [{ transform: `translateX(${st}px)` }, { transform: `translateX(${st + weg + g}px)` }], (weg + g) / tempo, 'cubic-bezier(.4,0,.8,.8)');
      e.style.opacity = '0';
    }
  }
  })().catch((x) => { console.warn('TodoBear: Bären-Szene', v, x); }).then(() => { if (S.ab) return; tick(); S.ende(); fertig(); });
});
