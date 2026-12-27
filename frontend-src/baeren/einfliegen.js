const FUE_BAER_RUECKEN_SVG = '<svg viewBox="0 0 80 100"><g class="l1"><rect x="28" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="l2"><rect x="41" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><ellipse cx="40" cy="66" rx="19" ry="16" fill="#c98352"/><g class="rs"><rect x="27" y="54" width="26" height="16" rx="3" fill="var(--secondary-background-color,#262626)" stroke="var(--primary-color,#4a4a4a)"/><rect x="31" y="59" width="18" height="2" fill="#8e9099"/><rect x="31" y="63" width="11" height="2" fill="#8e9099"/></g><circle cx="40" cy="81" r="4" fill="#a0602e"/><g class="al"><ellipse cx="22" cy="62" rx="7" ry="5" fill="#a0602e"/></g><g class="ar"><ellipse cx="58" cy="62" rx="7" ry="5" fill="#a0602e"/></g><circle cx="24" cy="18" r="8" fill="#a0602e"/><circle cx="56" cy="18" r="8" fill="#a0602e"/><ellipse cx="40" cy="34" rx="22" ry="18" fill="#c98352"/><ellipse cx="40" cy="30" rx="15" ry="9" fill="#a0602e" opacity=".35"/></svg>';
const FUE_HINZU_CSS = '.fbaer.ffern .ar{transform:rotate(-35deg)}.fbaer.fputz .ar{animation:fpu2 .36s ease-in-out infinite alternate}.fbaer.fstreu .al{animation:fst3 .25s ease-in-out infinite alternate}.fbaer.fpuste .kopf{animation:fps2 .5s ease-in-out infinite alternate}.fbaer.fdruck .al{transform:rotate(30deg)}.fbaer.fdruck .ar{transform:rotate(-30deg)}@keyframes fpu2{from{transform:translateX(0) rotate(-5deg)}to{transform:translateX(26px) rotate(5deg)}}@keyframes fst3{from{transform:rotate(20deg)}to{transform:rotate(80deg)}}@keyframes fps2{from{transform:scale(1)}to{transform:scale(1.05,.97)}}.frue{position:absolute;pointer-events:none}.frue svg{display:block;width:100%;height:100%;overflow:visible}.frue .l1{transform-origin:32px 74px}.frue .l2{transform-origin:48px 74px}.frue .al{transform-origin:26px 60px;transform:rotate(140deg)}.frue .ar{transform-origin:54px 60px;transform:rotate(-140deg)}.frue.kl .al{animation:fkla .5s ease-in-out infinite alternate}.frue.kl .ar{animation:fklr .5s ease-in-out infinite alternate}.frue.kl .l1{animation:fklb .5s ease-in-out infinite alternate}.frue.kl .l2{animation:fklb .5s ease-in-out infinite alternate-reverse}.frue.leer .rs{display:none}@keyframes fkla{from{transform:rotate(120deg)}to{transform:rotate(155deg) translateY(-3px)}}@keyframes fklr{from{transform:rotate(-155deg) translateY(-3px)}to{transform:rotate(-120deg)}}@keyframes fklb{from{transform:translateY(0)}to{transform:translateY(-8px)}}.fgans .hals{transition:transform .12s}.fgans.fpk .hals{transform:rotate(95deg)}.fgans.flatter .gb1,.fgans.flatter .gb2{transform:rotate(40deg)}.fsb.vor .na,.fsb.vor .fa{transform:rotate(-15deg)}.fgans.fsitzt .gb1,.fgans.fsitzt .gb2{opacity:0}.fgans.fsitzt .gr{animation:fsz .45s ease-in-out infinite alternate;transform-origin:44px 80px}.fgans.fstolz .hals{transform:rotate(-12deg)}@keyframes fsz{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}.fblase{width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.55),rgba(173,216,255,.12) 45%,rgba(200,170,255,.18) 70%,rgba(255,255,255,.35));border:1px solid rgba(255,255,255,.35);box-sizing:border-box}';
const fueEinfliegenNeu = async (S, k, v, z, fertig) => {
  const b = S.b; const { fueAn, fuePause, fueHaptik, fueTakt, fueLauf, fueKruemel } = S.fx;
  const { L, T0, T1, Wd, H } = z; const W = window.innerWidth; const VH = window.innerHeight;
  const st = document.createElement('style'); st.textContent = FUE_HINZU_CSS; b.appendChild(st);
  k.style.overflow = 'hidden'; k.style.zIndex = 'auto';
  const px = (n) => `${Math.round(n)}px`;
  const fr = (s) => ({ left: px(s.x), top: px(s.y), width: px(s.w), transform: `rotate(${s.r || 0}deg)` });
  let ks = { x: L, y: T0, w: Wd, r: 0 };
  const kz = (n, d, e) => { const a = ks; ks = Object.assign({}, ks, n); return fueAn(k, [fr(a), fr(ks)], d, e || 'ease-in-out'); };
  const P = (e, x, y) => { e._x = x; e._y = y; e.style.left = px(x); e.style.top = px(y); return e; };
  const zu = (e, x, y, d, ea) => { const a = { left: px(e._x), top: px(e._y) }; e._x = x; e._y = y; return fueAn(e, [a, { left: px(x), top: px(y) }], d, ea || 'ease-in-out'); };
  const ein = (e, d) => fueAn(e, [{ opacity: 0 }, { opacity: 1 }], d || 300);
  const aus = (...e) => Promise.all(e.map((x) => fueAn(x, [{ opacity: 1 }, { opacity: 0 }], 320)));
  const baer = (x, y, g, cls) => { const e = P(fueBaerEl(b, 0, 0, g), x, y); if (cls) e.classList.add(...cls.split(' ')); return e; };
  const glanz = (x, y) => { const e = fueEl(b, x, y, 14, 14, '<div style="color:#fff3d6;font-size:14px;line-height:14px">✦</div>'); fueAn(e, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.6) rotate(90deg)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], 600).then(() => e.remove()); };
  const ziel = (d) => kz({ x: L, y: T1, w: Wd, r: 0 }, d || 450);
  const dy = T0 - T1;
  if (v === 4) {
    const jy = Math.max(8, T1 - 46); const tx = W - 26; const hx = L + Wd / 2;
    let g = ''; for (let y = jy + 12; y < VH; y += 30) g += `M${tx - 7} ${y}l14 15l-14 15`;
    let j = ''; for (let x = hx - 50; x < tx; x += 26) j += `M${x} ${jy}l13 12`;
    const kran = fueEl(b, 0, 0, W, VH, `<svg width="${W}" height="${VH}" style="display:block"><g stroke="#e0a42a" stroke-width="3" fill="none"><path d="M${tx - 7} ${VH}V${jy}M${tx + 7} ${VH}V${jy}${g}"/><path d="M${hx - 60} ${jy}H${W}M${hx - 60} ${jy + 12}H${tx}${j}"/><path d="M${tx} ${jy}V${jy - 22}L${hx} ${jy}"/></g><rect x="${tx + 9}" y="${jy}" width="14" height="22" fill="#74777f"/></svg>`);
    const gb = 40; const bw = gb * 0.8; const bx = L + Wd * 0.2; const by = T0 - gb + 4;
    const br = baer(-50, by, gb, 'lauf'); await Promise.all([ein(kran, 300), zu(br, bx, by, 620, fueRampe(0.2))]); br.classList.replace('lauf', 'ffern');
    const fb = P(fueEl(b, 0, 0, 12, 20, '<svg width="12" height="20" viewBox="0 0 12 20"><line x1="9" y1="0" x2="9" y2="8" stroke="#bbb" stroke-width="1.5"/><circle cx="9" cy="1" r="1.6" fill="#ff5449" class="led"/><rect x="1" y="7" width="10" height="13" rx="2" fill="#44474e"/><circle cx="6" cy="12" r="1.5" fill="#8e9099"/><circle cx="6" cy="16.5" r="1.5" fill="#8e9099"/></svg>'), bx + bw * 0.78, by + gb * 0.4);
    fb.querySelector('.led').animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: 300, iterations: Infinity, direction: 'alternate' });
    const seil = fueEl(b, hx - 1, jy + 12, 2, 10, '<div style="width:100%;height:100%;background:#bbb"></div>');
    const hak = P(fueEl(b, 0, 0, 16, 18, '<svg width="16" height="18" viewBox="0 0 16 18"><path d="M8 0v8a5 5 0 1 1-5 5" stroke="#bbb" stroke-width="2.5" fill="none"/></svg>'), hx - 8, jy + 18);
    await Promise.all([fueAn(seil, [{ height: '10px' }, { height: px(T0 - jy - 16) }], 700), zu(hak, hx - 8, T0 - 6, 700)]);
    await fuePause(100); fueHaptik('light');
    const t = Math.min(1600, Math.max(900, dy * 2.2));
    await Promise.all([fueAn(seil, [{ height: px(T0 - jy - 16) }, { height: px(Math.max(4, T1 - jy - 16)) }], t), zu(hak, hx - 8, T1 - 6, t), kz({ y: T1 }, t), zu(br, bx, by - dy, t), zu(fb, fb._x, fb._y - dy, t)]);
    await kz({ r: 2 }, 130); await kz({ r: -2 }, 130); await kz({ r: 0 }, 130);
    fertig(); br.classList.replace('ffern', 'jubel'); aus(seil, hak, fb); await fuePause(350); await aus(kran, br);
  } else if (v === 5) {
    const cw = Math.min(200, Wd * 0.6); const cx = L + 70; const cy = T0 - 70;
    const g = 64; const bw = g * 0.8; const bx = cx - 29; const by = cy + H / 2 - g * 0.62;
    const br = baer(-60, by, g, 'lauf'); await Promise.all([kz({ x: cx, y: cy, w: cw }, 420), zu(br, bx, by, 600, fueRampe(0.2))]); br.classList.replace('lauf', 'fputz');
    const tuch = fueEl(b, cx + 2, cy + H / 2 - 7, 22, 14, '<div style="width:100%;height:100%;border-radius:4px;background:#6fd0ea"></div>');
    tuch.animate([{ transform: 'translateX(0) rotate(-6deg)' }, { transform: `translateX(${26 * bw / 80}px) rotate(6deg)` }], { duration: 360, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    for (let i = 0; i < 5; i++) { glanz(cx + 10 + Math.random() * (cw - 20), cy - 8 + Math.random() * (H + 6)); await fuePause(180); }
    k.animate([{ boxShadow: '0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 18px rgba(255,248,196,.8)' }, { boxShadow: '0 0 0 rgba(255,255,255,0)' }], { duration: 600 });
    fueAn(tuch, [{ opacity: 1 }, { opacity: 0 }], 150).then(() => tuch.remove()); br.classList.replace('fputz', 'halt'); await fuePause(150); br.classList.replace('halt', 'jubel'); fueHaptik('light');
    const a = ks; ks = { x: L, y: T1, w: Wd, r: 0 };
    await fueAn(k, [fr(a), fr({ x: L + Wd * 0.15, y: T1 - 70, w: cw + 20, r: -200 }), fr({ x: L, y: T1, w: Wd, r: -360 })], 950, 'cubic-bezier(.3,.6,.4,1)');
    fertig(); await fuePause(250); await aus(br);
  } else if (v === 6) {
    const g1 = 64; const lw = g1 * 0.8; const lx = L + 16; const ly = T0 - g1 + 6;
    const g2 = 48; const uw = g2 * 0.8; const ux = L + Wd - uw - 30; const uy = T1 - g2 * 0.75;
    const ob = baer(ux, uy, g2, 'fang'); fueAn(ob, [{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 450, 'cubic-bezier(.3,1.4,.6,1)');
    const ub = baer(-70, ly, g1, 'lauf'); await zu(ub, lx, ly, 600, fueRampe(0.2)); ub.classList.replace('lauf', 'jubel');
    const p1 = { x: lx + lw / 2, y: ly + g1 * 0.12 }; const p2 = { x: ux + uw / 2, y: uy + g2 * 0.92 };
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y); const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    k.style.transformOrigin = '12px 50%';
    await kz({ x: p1.x - 12, y: p1.y - H / 2, w: 140, r: 0 }, 400);
    await kz({ w: dist + 24, r: ang }, 750, 'cubic-bezier(.4,1.3,.5,1)');
    fueHaptik('light'); await fuePause(150); ub.classList.replace('jubel', 'fang');
    await Promise.all([ziel(650), fueAn(ob, [{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }], 750)]);
    fertig(); ob.classList.replace('fang', 'jubel'); ub.classList.replace('fang', 'jubel'); await fuePause(350); await aus(ob, ub);
  } else if (v === 7) {
    const sx = W - 76; const sy = T1 - 54;
    const sch = fueEl(b, sx, sy, 64, T0 + H - sy, '<div style="width:100%;height:100%;border:2px dashed rgba(127,127,127,.5);border-radius:6px;box-sizing:border-box"></div>');
    const c0 = T0 + H - 86; const c1 = T1 + H / 2 - 42;
    const c = P(fueEl(b, 0, 0, 60, 84, ''), sx + 2, c0); c.style.cssText += ';background:#3a3a3a;border-radius:4px;overflow:hidden';
    const cb = P(fueBaerEl(c, 0, 0, 44), 8, 14);
    const tl = fueEl(c, 0, 0, 30, 84, '<div style="width:100%;height:100%;background:#8e9099;border-right:1px solid #666"></div>');
    const tr = fueEl(c, 30, 0, 30, 84, '<div style="width:100%;height:100%;background:#8e9099"></div>');
    const auf = () => Promise.all([fueAn(tl, [{ transform: 'translateX(0)' }, { transform: 'translateX(-30px)' }], 300), fueAn(tr, [{ transform: 'translateX(0)' }, { transform: 'translateX(30px)' }], 300)]);
    const zuT = () => Promise.all([fueAn(tl, [{ transform: 'translateX(-30px)' }, { transform: 'translateX(0)' }], 300), fueAn(tr, [{ transform: 'translateX(30px)' }, { transform: 'translateX(0)' }], 300)]);
    await Promise.all([ein(sch), ein(c)]); await auf(); cb.classList.add('fang');
    await kz({ x: sx + 6, y: c0 + 36, w: 52 }, 500);
    await Promise.all([zuT(), fueAn(k, [{ opacity: 1 }, { opacity: 0 }], 300)]);
    await zu(c, sx + 2, c1, Math.min(1400, Math.max(800, dy * 2)));
    await auf(); cb.classList.replace('fang', 'jubel');
    ks = { x: sx + 6, y: c1 + 36, w: 52, r: 0 };
    await Promise.all([fueAn(k, [{ opacity: 0 }, { opacity: 1 }], 200), ziel(520)]);
    fertig(); fueHaptik('light'); await fuePause(250); await aus(sch, c);
  } else if (v === 8) {
    const g = 60; const bw = g * 0.8; const bx = W / 2 - bw / 2; const by = T0 - g + 4;
    const br = baer(bx, by, g, 'fpuste');
    const cy0 = by - 52;
    await Promise.all([fueAn(br, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 350, 'cubic-bezier(.3,1.4,.6,1)'), kz({ x: W / 2 - 50, y: cy0, w: 100 }, 420)]);
    const m = cy0 + H / 2;
    const bl = P(fueEl(b, 0, 0, 0, 0, '<div class="fblase"></div>'), W / 2, m);
    await fueAn(bl, [{ left: px(W / 2), top: px(m), width: '0px', height: '0px' }, { left: px(W / 2 - 60), top: px(m - 60), width: '120px', height: '120px' }], 800, 'cubic-bezier(.3,1.2,.6,1)');
    br.classList.replace('fpuste', 'jubel');
    const yE = T1 - 10; const d = cy0 - yE; const ox = [0, -30, 20, -20, 0];
    const kb = ox.map((o, i) => fr({ x: W / 2 - 50 + o, y: cy0 - d * i / 4, w: 100, r: 0 }));
    const bb = ox.map((o, i) => ({ left: px(W / 2 - 60 + o), top: px(m - 60 - d * i / 4), width: '120px', height: '120px' }));
    const t = Math.min(1800, Math.max(1000, d * 2.6));
    await Promise.all([fueAn(k, kb, t, 'ease-in-out'), fueAn(bl, bb, t, 'ease-in-out')]);
    ks = { x: W / 2 - 50, y: yE, w: 100, r: 0 };
    await fueAn(bl, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], 180);
    for (let i = 0; i < 6; i++) { const e = fueEl(b, W / 2 + Math.cos(i) * 50, yE + H / 2 + Math.sin(i) * 50, 6, 6, '<div style="width:100%;height:100%;border-radius:50%;background:rgba(200,230,255,.8)"></div>'); fueAn(e, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(20px)' }], 500).then(() => e.remove()); }
    await ziel(380); fertig(); fueHaptik('light'); await fuePause(200); await aus(br);
  } else if (v === 9) {
    const rx = W / 2 - 22; const ry = T0 + H / 2 - 96;
    const r = P(fueEl(b, 0, 0, 44, 96, '<svg width="44" height="96" viewBox="0 0 44 96"><path d="M22 2C34 14 36 34 34 70H10C8 34 10 14 22 2Z" fill="#f0f0f7" stroke="#c4c6d0"/><path d="M22 2C28 8 31 14 32 20H12C13 14 16 8 22 2Z" fill="#ff5449"/><circle cx="22" cy="38" r="7" fill="#6aa5f0" stroke="#a8abb4" stroke-width="2"/><path d="M10 54L0 74L10 70Z M34 54L44 74L34 70Z" fill="#ff5449"/><rect x="15" y="70" width="14" height="6" fill="#8e9099"/></svg>'), rx, VH + 10);
    const cy = ry - H + 4; await Promise.all([zu(r, rx, ry, 600, 'cubic-bezier(.2,.8,.3,1)'), kz({ x: W / 2 - 50, y: cy, w: 100 }, 520)]);
    const zx = L + 12; const zy = T0 - 22;
    const kiste = fueEl(b, zx, zy, 30, 22, '<div style="width:100%;height:100%;background:#c4252a;border-radius:3px"></div>');
    const griff = fueEl(b, zx + 4, zy - 26, 22, 26, '<svg width="22" height="26" viewBox="0 0 22 26"><rect x="0" y="0" width="22" height="6" rx="3" fill="#8e9099"/><rect x="8" y="4" width="6" height="22" fill="#8e9099"/></svg>');
    const g = 56; const br = baer(-60, T0 - g + 4, g, 'lauf'); await zu(br, zx + 22, T0 - g + 4, 520, fueRampe(0.2)); br.classList.replace('lauf', 'fdruck');
    for (const n of ['3', '2', '1']) {
      const e = fueEl(b, W / 2 + 40, ry + 10, 50, 50, `<div style="font-size:40px;font-weight:700;color:var(--primary-text-color,#fff);text-shadow:0 2px 6px rgba(0,0,0,.5)">${n}</div>`);
      await fueAn(e, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(.8)', opacity: 0 }], 350); e.remove();
    }
    await Promise.all([fueAn(griff, [{ transform: 'translateY(0)' }, { transform: 'translateY(14px)' }], 150), fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(8px)' }], 150)]);
    fueHaptik('medium');
    const fl = P(fueEl(b, 0, 0, 24, 34, '<svg width="24" height="34" viewBox="0 0 24 34"><path d="M2 0Q12 40 22 0Z" fill="#f08a4b"/><path d="M7 0Q12 24 17 0Z" fill="#f5c542"/></svg>'), rx + 10, ry + 76);
    fl.firstChild.animate([{ transform: 'scaleY(.7)' }, { transform: 'scaleY(1.25)' }], { duration: 80, iterations: Infinity, direction: 'alternate' });
    const puff = () => { const e = fueEl(b, rx + 10 + Math.random() * 12, fl._y + 24, 18, 18, '<div style="width:100%;height:100%;border-radius:50%;background:#8e9099"></div>'); fueAn(e, [{ opacity: 0.7, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(2.6)' }], 1000).then(() => e.remove()); };
    for (let i = 0; i < 3; i++) { puff(); r.animate([{ transform: 'translateX(-1.5px)' }, { transform: 'translateX(1.5px)' }], { duration: 60, iterations: 2 }); await fuePause(110); }
    br.classList.replace('fdruck', 'jubel');
    const iv = fueTakt(() => { fl._y = parseFloat(getComputedStyle(fl).top); puff(); }, 70);
    const d = cy - T1;
    try {
      await Promise.all([zu(r, rx, ry - d, 650, 'cubic-bezier(.6,0,.9,.6)'), zu(fl, rx + 10, ry + 76 - d, 650, 'cubic-bezier(.6,0,.9,.6)'), kz({ y: T1 }, 650, 'cubic-bezier(.6,0,.9,.6)')]);
      await Promise.all([ziel(450), zu(r, rx + 40, -220, 550, 'ease-in'), zu(fl, rx + 50, -144, 550, 'ease-in')]);
    } finally { clearInterval(iv); }
    fertig(); for (let i = 0; i < 4; i++) glanz(L + Wd * (0.15 + i * 0.22), T1 - 6);
    await fuePause(300); await aus(br, kiste, griff);
  } else if (v === 10) {
    const lx = W - 74; const ly = T1 - 24; const lh = T0 + H - ly;
    let s = ''; for (let y = 14; y < lh; y += 30) s += `<path d="M6 ${y}H50"/>`;
    const lei = fueEl(b, lx, ly, 56, lh, `<svg width="56" height="${lh}" style="display:block"><g stroke="#a0602e" stroke-width="5"><path d="M6 0V${lh}M50 0V${lh}"/>${s}</g></svg>`);
    await ein(lei);
    const g = 64; const bw = g * 0.8; const bx = lx + 28 - bw / 2; const y0 = T0 + H - g; const y1 = T1 - g * 0.4;
    const br = P(fueEl(b, 0, 0, bw, g, FUE_BAER_RUECKEN_SVG), bx, y0); br.className = 'frue';
    const rx = bx + bw * 0.34; const rw = bw * 0.33;
    await Promise.all([ein(br), kz({ x: rx, y: y0 + g * 0.54, w: rw }, 500)]);
    await fueAn(k, [{ opacity: 1 }, { opacity: 0 }], 150);
    br.classList.add('kl');
    await zu(br, bx, y1, Math.min(1700, Math.max(900, (y0 - y1) * 2.8)), fueRampe(0.12));
    br.classList.remove('kl'); br.classList.add('leer');
    ks = { x: rx, y: y1 + g * 0.54, w: rw, r: 0 };
    await Promise.all([fueAn(k, [{ opacity: 0 }, { opacity: 1 }], 150), ziel(480)]);
    fertig(); fueHaptik('light'); await fuePause(250); await aus(br, lei);
  } else if (v === 11) {
    const tx = W / 2 - 70; const ty = T0 - 30;
    const tr = fueEl(b, tx, ty, 140, 40, '<svg width="140" height="40" viewBox="0 0 140 40"><path d="M14 18L4 40M126 18L136 40M40 22L36 40M100 22L104 40" stroke="#74777f" stroke-width="4"/><ellipse cx="70" cy="16" rx="66" ry="10" fill="#3a6fb8"/><ellipse cx="70" cy="14" rx="56" ry="6" fill="#2d5da1"/></svg>');
    tr.style.transformOrigin = '50% 40%';
    const g = 60; const bw = g * 0.8; const bx = W / 2 - bw / 2; const by = ty - g + 18;
    const br = baer(bx, by, g, 'jubel'); await Promise.all([ein(tr), fueAn(br, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 380, 'cubic-bezier(.3,1.4,.6,1)')]);
    const c0 = by - H + 6; await kz({ x: W / 2 - 50, y: c0, w: 100 }, 400);
    const hF = c0 - T1;
    for (const h of [90, hF]) {
      const t1 = 300 + Math.min(h, 400) * 1.4;
      await Promise.all([fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-h}px)` }], t1, 'cubic-bezier(.2,.7,.4,1)'), kz({ y: c0 - h }, t1, 'cubic-bezier(.2,.7,.4,1)')]);
      if (h !== hF) {
        const t2 = 300 + h * 1.2;
        await Promise.all([fueAn(br, [{ transform: `translateY(${-h}px)` }, { transform: 'translateY(0)' }], t2, 'cubic-bezier(.6,0,.8,.3)'), kz({ y: c0 }, t2, 'cubic-bezier(.6,0,.8,.3)')]);
        tr.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.6)' }, { transform: 'scaleY(1)' }], { duration: 200 });
      }
    }
    await Promise.all([ziel(400), fueAn(br, [{ transform: `translateY(${-hF}px)` }, { transform: 'translateY(0)' }], 300 + Math.min(hF, 500) * 1.2, 'cubic-bezier(.6,0,.8,.3)')]);
    fertig(); fueHaptik('light');
    tr.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.5)' }, { transform: 'scaleY(1)' }], { duration: 250 });
    await fuePause(250); await aus(br, tr);
  } else if (v === 12) {
    const g = 56; const bw = g * 0.8; const bx = L + Wd - bw - 6; const by = T0 - g + 4;
    const br = baer(W + 10, by, g, 'lauf'); await zu(br, bx, by, 600, fueRampe(0.2)); br.classList.replace('lauf', 'fstreu');
    const kk = [];
    for (let i = 0; i < 6; i++) {
      const x = L + 24 + i * (Wd - 90) / 5 + Math.random() * 8; const y = T0 + H * 0.45 + Math.random() * H * 0.3;
      const e = P(fueEl(b, 0, 0, 5, 4, '<div style="width:100%;height:100%;border-radius:50%;background:#e0a15a"></div>'), x, y);
      fueAn(e, [{ left: px(bx + bw * 0.25), top: px(by + g * 0.6) }, { left: px((bx + x) / 2), top: px(T0 - 30), offset: 0.5 }, { left: px(x), top: px(y) }], 500, 'ease-out');
      kk.push(e); await fuePause(85);
    }
    br.classList.replace('fstreu', 'jubel'); await fuePause(150);
    const G = 58; const gy = T0 + H - G * 0.93;
    const gans = (x, y, links) => { const e = P(fueEl(b, 0, 0, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')), x, y); e.classList.add('fgans', 'flatter'); if (links) e.classList.add('links'); return e; };
    const g1 = gans(-70, gy - 140, false); const g2 = gans(W + 10, gy - 140, true);
    await Promise.all([zu(g1, L + 6, gy, 750, 'ease-out'), zu(g2, L + Wd - G - 6, gy, 750, 'ease-out')]); fueHaptik('light');
    aus(br);
    const t = Math.min(1600, Math.max(900, dy * 2.2));
    await Promise.all([zu(g1, g1._x, g1._y - dy, t), zu(g2, g2._x, g2._y - dy, t), kz({ y: T1 }, t), ...kk.map((e) => zu(e, e._x, e._y - dy, t))]);
    fertig();
    g1.classList.remove('flatter'); g2.classList.remove('flatter');
    const so = kk.slice().sort((a, c) => a._x - c._x); const a = so[0]; const c = so[so.length - 1];
    await Promise.all([zu(g1, a._x - G * 1.06, g1._y, 220), zu(g2, c._x + G * 0.06, g2._y, 220)]);
    g1.classList.add('fpk'); g2.classList.add('fpk'); await fuePause(130);
    a.remove(); c.remove(); g1.classList.remove('fpk'); g2.classList.remove('fpk'); aus(...so.slice(1, -1)); await fuePause(80);
    g1.classList.add('flatter'); g2.classList.add('flatter');
    await Promise.all([zu(g1, -90, g1._y - 100, 650, 'ease-in'), zu(g2, W + 30, g2._y - 100, 650, 'ease-in')]);
  } else if (v >= 13) {
    ks = { x: L, y: T1, w: Wd, r: 0 }; k.style.left = px(L); k.style.top = px(T1); k.style.opacity = '0';
    const g = Math.max(48, Math.min(64, H * 1.25)); const bw = g * 0.8;
    const leuchten = () => k.animate([{ boxShadow: '0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 16px rgba(255,248,196,.7)' }, { boxShadow: '0 0 0 rgba(255,255,255,0)' }], { duration: 500 });
    const wachsen = (ox) => { k.style.transformOrigin = `${ox} 100%`; return fueAn(k, [{ opacity: 0, transform: 'scale(.06,.15)' }, { opacity: 1, transform: 'scale(1.03)', offset: 0.75 }, { opacity: 1, transform: 'scale(1)' }], 650, 'ease-out'); };
    if (v === 13) {
      k.style.opacity = '1'; k.style.clipPath = `inset(0 ${px(Wd)} 0 0)`;
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); sb.classList.add('trag');
      const ro = fueEl(b, 0, T1 + 2, 12, H - 4, '<div style="width:100%;height:100%;border-radius:4px;background:var(--primary-color,#4f8fe0);box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)"></div>');
      const x0 = L - g; const x1 = L + Wd - g * 0.3; const vor = g * 0.85;
      const t = Math.min(2000, Math.max(1200, (x1 - x0) * 5));
      const t1 = Math.min(1, Math.max(0, (L + Wd - (x0 + vor)) / (x1 - x0)));
      fueAn(ro, [{ transform: `translateX(${x0 + vor}px)` }, { transform: `translateX(${x1 + vor}px)` }], t, 'linear');
      fueAn(k, [{ clipPath: `inset(0 ${px(Wd)} 0 0)` }, { clipPath: 'inset(0 0px 0 0)', offset: t1 }, { clipPath: 'inset(0 0px 0 0)' }], t, 'linear');
      sb.classList.add('geht', 'renn');
      await fueAn(sb, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], t, 'linear');
      sb.classList.remove('geht', 'renn'); leuchten(); fertig(); fueHaptik('light'); await aus(sb, ro);
    } else if (v === 14) {
      k.style.opacity = '1';
      const y0 = -H - 90; const n = 6; const t = Math.min(2800, Math.max(1400, (T1 - y0) * 3));
      const sch = fueEl(b, 0, 0, 140, 72, '<svg width="140" height="72" viewBox="0 0 140 72"><path d="M4 30Q70 -20 136 30Q120 22 104 30Q87 22 70 30Q53 22 36 30Q20 22 4 30Z" fill="#ff6f61"/><path d="M36 30Q53 22 70 30Q70 -10 36 30Z M104 30Q87 22 70 30Q70 -10 104 30Z" fill="#f1f0f4" opacity=".85"/><path d="M6 30L40 72M36 30L58 72M104 30L82 72M134 30L100 72" stroke="#c4c6d0" stroke-width="1"/></svg>');
      sch.style.transformOrigin = '50% 100%';
      const kf = []; const sf = [];
      for (let i = 0; i <= n; i++) {
        const y = y0 + (T1 - y0) * i / n; const dx = i === n ? 0 : Math.sin(i * 1.3) * 16; const r = i === n ? 0 : Math.sin(i * 1.3) * 4;
        kf.push(fr({ x: L + dx, y, w: Wd, r })); sf.push({ left: px(L + dx + Wd / 2 - 70), top: px(y - 70), transform: `rotate(${r}deg)` });
      }
      await Promise.all([fueAn(k, kf, t, 'ease-out'), fueAn(sch, sf, t, 'ease-out')]);
      fueAn(sch, [{ transform: 'scaleY(1)', opacity: 1 }, { transform: 'scaleY(.2) translateY(40px)', opacity: 0 }], 400);
      fertig(); fueHaptik('light');
      const br = baer(L + Wd - bw - 14, T1 - g * 0.55, g, 'jubel');
      await fueAn(br, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 300, 'cubic-bezier(.3,1.4,.6,1)');
      await fuePause(500); await aus(br, sch);
    } else if (v === 15) {
      const bx = L + Wd / 2 - 28; const by = T1 + H - 50;
      const box = fueEl(b, bx, by + 10, 56, 40, '<svg width="56" height="40" viewBox="0 0 56 40"><rect x="2" y="0" width="52" height="40" rx="3" fill="#ff5449"/><rect x="24" y="0" width="8" height="40" fill="#f5c542"/></svg>');
      const lid = fueEl(b, bx - 3, by - 20, 62, 34, '<svg width="62" height="34" viewBox="0 0 62 34"><path d="M31 22C21 6 13 14 25 22M31 22C41 6 49 14 37 22" stroke="#f5c542" stroke-width="3.5" fill="none"/><rect x="0" y="20" width="62" height="14" rx="3" fill="#d0342c"/><rect x="27" y="20" width="8" height="14" fill="#f5c542"/></svg>');
      await Promise.all([box, lid].map((e) => fueAn(e, [{ transform: 'translateY(-100px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-8px)', offset: 0.85 }, { transform: 'translateY(0)', opacity: 1 }], 600, 'ease-in')));
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); await fueLauf(sb, Math.min(L - g, -g - 4), bx - g * 0.68, g, 4); sb.classList.remove('geht', 'renn');
      sb.style.transform = `translateX(${bx - g * 0.68}px)`; sb.classList.add('vor'); await fuePause(150);
      sb.classList.replace('vor', 'zieht');
      const band = fueEl(b, bx + 20, by - 6, 40, 4, '<div style="width:100%;height:100%;background:#f5c542;border-radius:2px"></div>');
      await Promise.all([fueAn(sb, [{ transform: `translateX(${bx - g * 0.68}px)` }, { transform: `translateX(${bx - g * 1.05}px)` }], 300), fueAn(band, [{ transform: 'translateX(0)' }, { transform: `translateX(${-20 - g * 0.25}px)` }], 300)]);
      band.remove(); fueHaptik('light');
      fueAn(lid, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(50px,-80px) rotate(60deg)', opacity: 0 }], 600, 'ease-out'); await fuePause(220);
      for (const c of ['#f5c542', '#6aa5f0', '#7ccf8a', '#ff6f61']) fueKruemel(b, bx + 28, by + 10, c, 6, () => (Math.random() - 0.5) * 120, () => -30 - Math.random() * 60);
      k.style.transformOrigin = '50% 50%';
      await Promise.all([fueAn(k, [{ opacity: 0, transform: 'scale(.12,.5) translateY(-10px)' }, { opacity: 1, transform: 'scale(1.03)', offset: 0.75 }, { opacity: 1, transform: 'scale(1)' }], 550, 'ease-out'), fueAn(box, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.4)', opacity: 0 }], 350)]);
      fertig(); sb.classList.replace('zieht', 'hoch'); await fuePause(400); await aus(sb);
    } else if (v === 16) {
      k.style.transformOrigin = '100% 50%';
      ks = { x: L, y: T1 - 8, w: Wd, r: -7 }; k.style.top = px(T1 - 8); k.style.transform = 'rotate(-7deg)';
      await fueAn(k, [{ opacity: 0 }, { opacity: 1 }], 200);
      const br = baer(L - 4, T1 + H - g, g, '');
      const ha = fueEl(br, bw * 0.62, -g * 0.12, 22, g * 0.55, '<svg width="22" height="100%" viewBox="0 0 22 34" preserveAspectRatio="xMidYMax meet"><rect x="9" y="8" width="4" height="26" rx="2" fill="#a0602e"/><rect x="0" y="0" width="22" height="10" rx="2" fill="#8e9099"/></svg>');
      ha.style.transformOrigin = '50% 100%';
      await fueAn(br, [{ transform: 'translateX(-40px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], 350);
      for (const s of [{ y: T1 - 3, r: -3 }, { y: T1, r: 0 }]) {
        await fueAn(ha, [{ transform: 'rotate(0)' }, { transform: 'rotate(-70deg)' }], 220);
        await fueAn(ha, [{ transform: 'rotate(-70deg)' }, { transform: 'rotate(35deg)' }], 110, 'ease-in');
        fueHaptik('medium'); glanz(L + 4, T1 - 4); glanz(L + 18, T1 + H - 10);
        await kz(s, 140, 'ease-out');
        await fueAn(ha, [{ transform: 'rotate(35deg)' }, { transform: 'rotate(0)' }], 150);
      }
      fueEl(b, L + 6, T1 + H / 2 - 3, 6, 6, '<div style="width:100%;height:100%;border-radius:50%;background:#8e9099"></div>');
      fertig(); await fuePause(350); await aus(br);
    } else if (v === 17) {
      k.style.opacity = '1';
      const stoff = 'background:repeating-linear-gradient(90deg,#93000a 0 10px,#c4252a 10px 20px)';
      const v1 = fueEl(b, L - 4, T1 - 8, Wd / 2 + 6, H + 16, `<div style="width:100%;height:100%;${stoff};border-radius:6px 0 0 6px"></div>`);
      const v2 = fueEl(b, L + Wd / 2 - 2, T1 - 8, Wd / 2 + 6, H + 16, `<div style="width:100%;height:100%;${stoff};border-radius:0 6px 6px 0"></div>`);
      const st2 = fueEl(b, L - 8, T1 - 14, Wd + 16, 8, '<div style="width:100%;height:100%;background:#f0b429;border-radius:4px"></div>');
      v1.style.transformOrigin = '0 50%'; v2.style.transformOrigin = '100% 50%';
      await Promise.all([v1, v2, st2].map((e) => ein(e)));
      const sb = fueSeitBaer(b, 0, T1 + H - g, g, true); await fueLauf(sb, L + Wd + 10, L + Wd - g * 0.55, g); sb.classList.remove('geht');
      sb.style.transform = `translateX(${L + Wd - g * 0.55}px)`; sb.classList.add('hoch');
      const sch = fueEl(b, L + Wd - g * 0.35, T1 - 12, 3, 40, '<div style="width:100%;height:100%;background:#f0b429"></div>');
      await fuePause(180);
      await Promise.all([fueAn(sch, [{ transform: 'translateY(0)' }, { transform: 'translateY(14px)' }], 250), fueAn(sb, [{ transform: `translateX(${L + Wd - g * 0.55}px) translateY(0)` }, { transform: `translateX(${L + Wd - g * 0.55}px) translateY(6px)` }], 250)]);
      fueHaptik('light');
      await Promise.all([v1, v2].map((e) => fueAn(e, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.08)' }], 900, 'cubic-bezier(.5,0,.3,1)')));
      for (let i = 0; i < 5; i++) glanz(L + Wd * (0.12 + i * 0.18), T1 - 10 + Math.random() * (H + 10));
      fertig(); await fuePause(250); await aus(v1, v2, st2, sch, sb);
    } else if (v === 18) {
      const ys = T1 + H; const bx = L + Wd / 2 - g * 1.25; const pawX = bx + g * 0.79; const pawY = T1 + H - g + g * 0.45;
      const kx = pawX - 3; const ky = pawY - 12;
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); await fueLauf(sb, Math.min(L - g, -g - 4), bx, g, 4); sb.classList.remove('geht', 'renn');
      sb.style.transform = `translateX(${bx}px)`; sb.classList.add('vor');
      const kan = fueEl(b, kx, ky, 36, 26, '<svg width="36" height="26" viewBox="0 0 36 26" style="overflow:visible"><path d="M0 12Q-4 18 2 20" stroke="#4f8fe0" stroke-width="2.5" fill="none"/><rect x="2" y="8" width="20" height="16" rx="3" fill="#6aa5f0"/><path d="M22 14L34 4" stroke="#6aa5f0" stroke-width="4"/><rect x="31" y="1" width="6" height="5" rx="1" fill="#4f8fe0" transform="rotate(-40 34 4)"/></svg>');
      kan.style.transformOrigin = '10% 70%'; await ein(kan, 150);
      const ox = kx + 3.6; const oy = ky + 18.2; const tx = 34 - 3.6; const ty = 4 - 18.2; const a = 35 * Math.PI / 180;
      const sx = ox + tx * Math.cos(a) - ty * Math.sin(a); const sy = oy + tx * Math.sin(a) + ty * Math.cos(a);
      const sp = fueEl(b, sx - 6, ys - 4, 14, 4, '<div style="width:100%;height:100%;background:#7b4218;border-radius:6px"></div>'); ein(sp, 200);
      await fueAn(kan, [{ transform: 'rotate(0)' }, { transform: 'rotate(35deg)' }], 300);
      for (let i = 0; i < 6; i++) { const d = fueEl(b, sx - 1, sy, 3, 6, '<div style="width:100%;height:100%;background:#a6c8ff;border-radius:2px"></div>'); fueAn(d, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 6}px,${ys - sy - 4}px)`, opacity: 0.2 }], 420, 'ease-in').then(() => d.remove()); await fuePause(70); }
      fueAn(kan, [{ transform: 'rotate(35deg)' }, { transform: 'rotate(0)' }], 300);
      const stg = fueEl(b, sx - 1, ys - 2, 4, 0, '<div style="width:100%;height:100%;background:#7ccf8a;border-radius:2px"></div>');
      await fueAn(stg, [{ height: '0px', top: px(ys - 2) }, { height: '30px', top: px(ys - 32) }], 400, 'ease-out');
      const bl = fueEl(b, sx - 13, ys - 40, 28, 14, '<svg width="28" height="14" viewBox="0 0 28 14"><path d="M14 12Q4 14 0 2Q10 0 14 12Z M14 12Q24 14 28 2Q18 0 14 12Z" fill="#7ccf8a"/></svg>');
      bl.style.transformOrigin = '50% 100%';
      await fueAn(bl, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 300, 'cubic-bezier(.3,1.6,.5,1)');
      await fuePause(120);
      await Promise.all([wachsen(`${((sx + 1 - L) / Wd * 100).toFixed(1)}%`), aus(stg, bl, sp, kan)]);
      fertig(); fueHaptik('light'); sb.classList.replace('vor', 'trag'); await fuePause(300); await aus(sb);
    } else if (v === 19) {
      const ex = L + Wd / 2 - 20; const ey = T1 + H - 46; const G = Math.max(60, Math.min(72, H * 1.5));
      const ei = fueEl(b, ex, ey, 40, 46, '<svg width="40" height="46" viewBox="0 0 40 46" style="overflow:visible"><path d="M2 26Q2 46 20 46Q38 46 38 26L32 22L26 28L20 22L14 28L8 22Z" fill="#fff3d6" stroke="#ffdbc9"/><g class="o"><path d="M2 26Q4 0 20 0Q36 0 38 26L32 22L26 28L20 22L14 28L8 22Z" fill="#fff8e6" stroke="#ffdbc9"/><circle cx="14" cy="12" r="2.5" fill="#ffdbc9"/><circle cx="26" cy="16" r="2" fill="#ffdbc9"/></g></svg>');
      ei.style.transformOrigin = '50% 100%';
      await fueAn(ei, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 450, 'cubic-bezier(.3,1.4,.6,1)');
      const gx = ex + 20 - G * 0.44; const gy = ey + 46 - G * 0.78;
      const gn = P(fueEl(b, 0, 0, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')), -90, gy - 80); gn.classList.add('fgans', 'flatter');
      await zu(gn, gx, gy - 12, 700, 'ease-out');
      gn.classList.remove('flatter'); gn.classList.add('fsitzt'); await zu(gn, gx, gy, 200);
      for (let i = 0; i < 1; i++) { const h = fueEl(b, gx + G * 0.7, gy + 4, 10, 10, '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 9L1 5A2.2 2.2 0 1 1 5 2A2.2 2.2 0 1 1 9 5Z" fill="#ff6f61"/></svg>'); fueAn(h, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translate(6px,-26px)', opacity: 0 }], 900).then(() => h.remove()); await fuePause(300); }
      gn.classList.remove('fsitzt');
      await fueAn(gn, [{ left: px(gx), top: px(gy) }, { left: px(gx - 70), top: px(gy - 16), offset: 0.5 }, { left: px(gx - 110), top: px(gy + 8) }], 450, 'ease-out');
      gn._x = gx - 110; gn._y = gy + 8; gn.classList.add('fstolz');
      await fueAn(ei, [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], 360);
      const o = ei.querySelector('.o'); o.style.transformBox = 'fill-box'; o.style.transformOrigin = '50% 100%'; fueHaptik('light');
      fueAn(o, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(14px,-44px) rotate(70deg)', opacity: 0 }], 500, 'ease-out'); await fuePause(180);
      await Promise.all([wachsen('50%'), fueAn(ei, [{ opacity: 1 }, { opacity: 0 }], 400)]);
      fertig(); gn.classList.remove('fstolz'); gn.classList.add('flatter'); await zu(gn, -110, gy - 90, 650, 'ease-in');
    } else if (v === 20) {
      const pw = 84; const ph = H + 34; const dx = L - 4; const dy2 = T1 + H / 2 - ph / 2 - 6;
      const dr = fueEl(b, dx, dy2, pw, ph, `<svg width="${pw}" height="${ph}" viewBox="0 0 84 ${ph}"><rect x="12" y="0" width="52" height="14" rx="2" fill="#f0f0f7" transform="rotate(-12 38 14)"/><rect x="0" y="12" width="84" height="${ph - 24}" rx="8" fill="#dfe2eb"/><rect x="0" y="12" width="84" height="12" rx="6" fill="#c4c6d0"/><rect x="70" y="${ph / 2 + 6 - H / 2 - 4}" width="10" height="${H + 8}" rx="2" fill="#44474e"/><circle cx="14" cy="30" r="3.5" fill="#7ccf8a" class="led"/><rect x="10" y="40" width="26" height="8" rx="2" fill="#a8abb4"/><rect x="4" y="${ph - 12}" width="76" height="8" rx="3" fill="#a8abb4"/></svg>`);
      await fueAn(dr, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      const br = baer(dx + 8, dy2 - g * 0.8 + 18, g * 0.8, 'tipp');
      await fueAn(br, [{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 300);
      dr.animate([{ transform: 'translateX(-1px)' }, { transform: 'translateX(1px)' }], { duration: 60, iterations: 18 });
      dr.querySelector('.led').animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: 150, iterations: 10, direction: 'alternate' });
      const sx = dx + pw - 10;
      k.style.opacity = '1';
      await fueAn(k, [{ transform: `translateX(${sx - L - Wd}px)`, clipPath: `inset(0 0 0 ${px(Wd)})` }, { transform: 'translateX(0)', clipPath: `inset(0 0 0 ${px(sx - L)})` }], 1200, 'linear');
      br.classList.replace('tipp', 'jubel'); fueHaptik('light');
      await fueAn(dr, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], 400, 'ease-in');
      await fueAn(k, [{ transform: 'translateX(0)', clipPath: `inset(0 0 0 ${px(sx - L)})` }, { transform: 'translateX(0)', clipPath: 'inset(0 0 0 0px)' }], 250);
      leuchten(); fertig(); await fuePause(250); await aus(br);
    } else {
      const teile = [[0, 0.34], [0.34, 0.67], [0.67, 1]]; const sp = [[-120, -60, -25], [0, -110, 15], [120, -70, 30]];
      const pz = teile.map(([a, e]) => {
        const t = fueEl(b, L, T1, Wd, H, ''); const c = k.cloneNode(true);
        c.style.left = '0px'; c.style.top = '0px'; c.style.opacity = '1'; c.style.transform = 'none'; c.style.clipPath = 'none'; t.appendChild(c);
        t.style.clipPath = `inset(0 ${px((1 - e) * Wd)} 0 ${px(a * Wd)})`; return t;
      });
      await Promise.all(pz.map((t, i) => fueAn(t, [{ transform: `translate(${sp[i][0]}px,${sp[i][1]}px) rotate(${sp[i][2]}deg)`, opacity: 0 }, { transform: `translate(${sp[i][0]}px,${sp[i][1]}px) rotate(${sp[i][2]}deg)`, opacity: 1 }], 300)));
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); await fueLauf(sb, Math.min(L - g, -g - 4), L - g * 0.3, g, 2); sb.classList.remove('geht', 'renn');
      sb.style.transform = `translateX(${L - g * 0.3}px)`; sb.classList.add('schiebt');
      for (let i = 0; i < 3; i++) {
        await fueAn(pz[i], [{ transform: `translate(${sp[i][0]}px,${sp[i][1]}px) rotate(${sp[i][2]}deg)`, opacity: 1 }, { transform: 'translate(0,0) rotate(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.3,.5,1)');
        fueHaptik('light'); glanz(L + Wd * teile[i][1] - 8, T1 + H / 2 - 7); await fuePause(80);
      }
      k.style.opacity = '1'; pz.forEach((t) => t.remove()); leuchten();
      fertig(); sb.classList.replace('schiebt', 'hoch'); await fuePause(300); await aus(sb);
    }
  }
};
const fueFlugStart = (quelle, text, v) => { const r = quelle.getBoundingClientRect(); return { r, text, v, phase: 'warten', t: Date.now() }; };
const fueEinfliegen = (wurzel, f, z, landen) => {
  const S = fueSzene(wurzel, { baer: !!f.v }); const b = S.b; const s = f.r; const { fueAn, fuePause } = S.fx;
  return Promise.race([S.vorbei, (async () => {
  const L = z.left - b._o.x; const T0 = s.top + s.height / 2 - z.height / 2 - b._o.y; const T1 = z.top - b._o.y; const dy = T1 - T0;
  const k = document.createElement('div');
  k.style.cssText = `position:absolute;left:${L}px;top:${T0}px;width:${z.width}px;height:${z.height}px;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:0 12px;border-radius:13px;border:1px solid var(--primary-color);background:var(--secondary-background-color,var(--card-background-color));color:var(--primary-text-color);font-size:15px;box-shadow:0 6px 18px rgba(0,0,0,.3);z-index:2`;
  k.innerHTML = '<span style="width:22px;height:22px;border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;box-sizing:border-box"></span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>';
  k.lastChild.textContent = f.text;
  let gelandet = false;
  const fertig = () => { if (gelandet) return; gelandet = true; landen(); k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); };
  if (f.v >= 4 && fueRuhig()) f.v = 1 + (f.v % 3);
  else if (f.v >= 4 && f.v <= 12 && dy > -140) f.v = 13 + Math.floor(Math.random() * 9);
  const notbremse = setTimeout(() => { fertig(); S.ende(); }, f.v >= 4 ? 16000 : 6000);
  S.beiAbbruch.push(() => { clearTimeout(notbremse); fertig(); });
  const hoch = dy < 0 ? -1 : 1;
  try {
    if (f.v >= 4) {
      b.appendChild(k);
      await fueEinfliegenNeu(S, k, f.v, { L, T0, T1, Wd: z.width, H: z.height }, fertig);
    } else if (!f.v) {
      b.appendChild(k);
      await fueAn(k, [{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${dy * 0.55}px) scale(1.04)`, offset: 0.6 }, { transform: `translateY(${dy}px) scale(1)` }], 480, 'cubic-bezier(.2,.8,.2,1)');
      fertig(); await fuePause(200);
    } else if (f.v === 1) {
      const g = 60; b.appendChild(k);
      const by = hoch < 0 ? T0 + z.height - g * 0.35 : T0 - g * 0.65;
      const br = fueBaerEl(b, L + 24, by, g); br.classList.add('lauf');
      await fueAn(br, [{ transform: `translateY(${-hoch * 90}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 300, 'ease-out');
      fueAn(k, [{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }], 900, 'ease-in-out');
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }], 900, 'ease-in-out');
      br.classList.remove('lauf'); fertig();
      await fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 300);
      await fueAn(br, [{ transform: `translateY(${dy}px)`, opacity: 1 }, { transform: `translateY(${dy - hoch * 60}px)`, opacity: 0 }], 450, 'ease-in');
    } else if (f.v === 2) {
      const g = 62; b.appendChild(k);
      const br = fueBaerEl(b, L + z.width - g * 0.8 - 8, T1 + z.height / 2 - g * 0.8, g);
      await fueAn(br, [{ transform: 'translateY(-80px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 350, 'cubic-bezier(.3,1.4,.6,1)');
      fueAn(br.querySelector('.al'), [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }], 300);
      fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }], 300);
      await fueAn(k, [{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(${dy + hoch * 50}px) rotate(-6deg)`, offset: 0.7 }, { transform: `translateY(${dy}px) rotate(0)` }], 700, 'cubic-bezier(.3,.6,.4,1)');
      fertig();
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], 220);
      await fuePause(400);
      await fueAn(br, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-70px)', opacity: 0 }], 400, 'ease-in');
    } else {
      const g = 62; const bx = Math.max(4, L + 4);
      const br = fueBaerEl(b, bx, T0 + z.height / 2 - g * 0.75, g); b.appendChild(k); br.classList.add('lauf');
      await fueAn(br, [{ transform: `translateX(${-(bx + g)}px)` }, { transform: 'translateX(0)' }], 600, fueRampe(0.15));
      br.classList.remove('lauf');
      await fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(40deg)' }, { transform: 'rotate(-90deg)' }], 350);
      await fueAn(k, [{ transform: 'translateY(0) rotate(0) scale(1)' }, { transform: `translateY(${dy - hoch * 60}px) rotate(200deg) scale(.8)`, offset: 0.55 }, { transform: `translateY(${dy}px) rotate(360deg) scale(1)`, offset: 0.88 }, { transform: `translateY(${dy - hoch * 8}px) rotate(360deg) scale(1)`, offset: 0.94 }, { transform: `translateY(${dy}px) rotate(360deg) scale(1)` }], 900, 'ease-out');
      fertig(); br.classList.add('wink'); await fuePause(600); br.classList.remove('wink'); br.classList.add('lauf');
      await fueAn(br, [{ transform: 'translateX(0)' }, { transform: `translateX(${-(bx + g)}px)` }], 650, fueRampe(0.15));
    }
  } finally { clearTimeout(notbremse); fertig(); S.ende(); }
  })()]);
};
/** Rollt zum neuen Eintrag (.wr[data-flug]), lässt ihn dorthin fliegen und hebt ihn hervor. f.still: ohne Flug */
const fueFlugPruefen = (wurzel, box, f, fertig) => {
  const zeile = () => box.querySelector('.wr[data-flug]');
  if (!f || f.phase !== 'warten' || !zeile()) return;
  f.phase = 'fliegt'; const ruhig = fueRuhig();
  // Am Handy steht das Feld unten und begrenzt den Platz; über der Liste (PC) zählt der ganze Schirm, sonst rollt jeder Eintrag
  const m = fueTastatur.messen(); const unten = Math.min(m.sicht, f.r.top > m.sicht / 2 ? f.r.top : m.sicht) - 12;
  // Unter der Titelzeile und am PC auch unter dem Eingabefeld, das dort stehen bleibt
  const feld = wurzel.querySelector('.fe'); const fs = feld && getComputedStyle(feld); const klebt = !!fs && fs.position === 'sticky';
  const oben = klebt ? parseFloat(fs.top) + feld.offsetHeight + 20 : 72;
  /** true: Die Zeile war nicht zu sehen, die Liste rollt jetzt hin */
  const hinrollen = (wr) => {
    const r = wr.getBoundingClientRect(); const h = wr.offsetHeight; if (r.top + h <= unten && r.top >= oben) return false;
    wr.style.scrollMarginBottom = `${Math.max(16, window.innerHeight - unten + 16) + h}px`; wr.style.scrollMarginTop = `${oben}px`;
    try { wr.scrollIntoView({ block: 'nearest', behavior: ruhig ? 'auto' : 'smooth' }); } catch (e) { /* egal */ }
    setTimeout(() => { wr.style.scrollMarginBottom = ''; wr.style.scrollMarginTop = ''; }, ruhig ? 30 : 420);
    return true;
  };
  const landen = () => {
    f.phase = 'fertig';
    box.querySelectorAll('.wr[data-flug]').forEach((w) => {
      if (f.zwilling) hinrollen(w); // erst unterwegs mit einem anderen Eintrag zusammengelegt, der woanders steht
      w.classList.remove('wartet'); delete w.dataset.flug;
      const t = w.lastElementChild;
      if (t) t.animate([{ boxShadow: 'inset 0 0 0 2px var(--primary-color)', backgroundColor: 'rgba(var(--rgb-primary-color),.28)' }, { boxShadow: 'inset 0 0 0 2px transparent' }], { duration: f.still || ruhig ? 1600 : 800, easing: 'ease-out' });
    });
    fueHaptik('light'); fertig();
  };
  // Die Liste kann inzwischen neu gebaut sein: die Zeile immer frisch holen
  const los = () => {
    const wr = zeile(); if (!wr || f.still || ruhig) { landen(); return; }
    const r = wr.getBoundingClientRect(); fueEinfliegen(wurzel, f, { left: r.left, top: r.top, width: r.width, height: wr.offsetHeight }, landen);
  };
  setTimeout(los, hinrollen(zeile()) ? (ruhig ? 30 : 420) : 0);
};
/** Kommt der Eintrag nicht gleich zurück: „Hinzugefügt“ zeigen. Erscheint er kurz danach doch, wird er noch gezeigt */
const fueFlugFrist = (karte, f) => {
  setTimeout(() => { if (karte._flug === f && f.phase === 'warten') { f.still = f.spaet = true; fueFlugVerpuffen(karte.shadowRoot, f); } }, 2500);
  setTimeout(() => { if (karte._flug === f && f.phase === 'warten') karte._flug = null; }, 9000);
};
const fueFlugVerpuffen = (wurzel, f) => {
  const b = fueBuehne(wurzel); const s = f.r;
  const k = document.createElement('div');
  k.style.cssText = `position:absolute;left:${s.left - b._o.x}px;top:${s.top - b._o.y}px;width:${s.width}px;height:${s.height}px;display:flex;align-items:center;justify-content:center;border-radius:13px;background:var(--primary-color);color:var(--text-primary-color,#fff);font-size:14px;font-weight:500`;
  k.textContent = 'Hinzugefügt'; b.appendChild(k);
  const auf = (y) => (fueRuhig() ? 'none' : `translateY(${y}px)`);
  fueAn(k, [{ transform: auf(0), opacity: 1 }, { transform: auf(-10), opacity: 1, offset: 0.5 }, { transform: auf(-40), opacity: 0 }], 900, 'ease-out').then(() => b.remove());
};
