const FUE_TASSE = '<g class="tasse"><path d="M62 50H76V60Q76 65 69 65Q62 65 62 60Z" fill="#f1f0f4" stroke="#c4c6d0" stroke-width=".8"/><rect x="63" y="50" width="12" height="2.5" fill="#7b4218"/><path d="M62 53Q56 53 56.5 57.5Q57 61 62 60" stroke="#f1f0f4" stroke-width="2.2" fill="none"/></g>';
const FUE_KOPFHOERER = '<g class="kh"><path d="M17 32Q17 8 40 8Q63 8 63 32" stroke="#44474e" stroke-width="4" fill="none"/><rect x="12" y="27" width="9" height="14" rx="4" fill="#7a4fc4"/><rect x="59" y="27" width="9" height="14" rx="4" fill="#7a4fc4"/></g>';
const FUE_FERNGLAS = '<g class="fg"><rect x="60" y="12" width="20" height="13" rx="3" fill="#44474e"/><rect x="78" y="10.5" width="8" height="16" rx="2.5" fill="#2e3036"/><ellipse cx="86" cy="18.5" rx="1.6" ry="5.5" fill="#a6c8ff"/><rect x="63" y="14" width="10" height="2" rx="1" fill="#5d5f67"/></g>';
const FUE_LUPE = '<g class="lp"><rect x="80" y="43" width="16" height="4" rx="2" fill="#a0602e"/><circle cx="108" cy="45" r="12" fill="rgba(144,202,249,.16)" stroke="#c4c6d0" stroke-width="3"/><path d="M101 39Q104 35 109 35" stroke="rgba(255,255,255,.6)" stroke-width="2" fill="none"/></g>';
const FUE_KUEKEN_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" style="display:block;overflow:visible"><g class="bn"><line x1="10" y1="17" x2="10" y2="23" stroke="#f08a4b" stroke-width="1.6"/><line x1="14" y1="17" x2="14" y2="23" stroke="#f08a4b" stroke-width="1.6"/></g><ellipse cx="11" cy="14" rx="8" ry="6" fill="#ffe08a"/><circle cx="17" cy="8" r="4.5" fill="#ffe08a"/><circle cx="18.5" cy="7" r="1" fill="#1a1c20"/><path d="M21 8l3 1-3 1z" fill="#f08a4b"/></svg>';
const fueBaerSvg = (mit) => {
  let s = FUE_BAER_SVG.replace('<ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/>', '<ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/><ellipse class="gm" cx="40" cy="43.5" rx="3.2" ry="3" fill="#5c2a08"/>');
  if (mit === 'tasse') s = s.replace('<g class="ar"><ellipse cx="58"', `<g class="ar">${FUE_TASSE}<ellipse cx="58"`);
  if (mit === 'kopfhoerer') s = s.replace('<circle cx="48" cy="30" r="2.2" fill="#331200"/></g></g></svg>', `<circle cx="48" cy="30" r="2.2" fill="#331200"/>${FUE_KOPFHOERER}</g></g></svg>`);
  return s;
};
const fueBaerMit = (l, x, y, g, mit) => { const e = fueBaerEl(l, x, y, g); e.innerHTML = fueBaerSvg(mit); return e; };
const fueSeitMit = (l, x, y, g, teil) => { const e = fueSeitBaer(l, x, y, g); e.innerHTML = FUE_BAER_SEITE_SVG.replace('<g class="na">', `${teil}<g class="na">`); return e; };
const fueGansEl = (l, x, y, G, links) => { const e = fueEl(l, x, y, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')); e.classList.add('fgans'); if (links) e.classList.add('links'); return e; };
const FUE_EXTRA_CSS = '.fbaer .al,.fbaer .ar,.fbaer .kopf{transition:transform .25s}.fbaer .gm{transform-box:fill-box;transform-origin:50% 50%;transform:scale(0);transition:transform .35s}.fbaer.gaehn .gm{transform:scale(1)}.fbaer.gaehn .kopf{transform:rotate(-8deg) translateY(-2px)}.fbaer.streck .al{transform:rotate(150deg)}.fbaer.streck .ar{transform:rotate(-150deg)}.fbaer.schreib .ar{animation:fsc4 .14s ease-in-out infinite alternate}@keyframes fsc4{from{transform:rotate(-10deg) translateX(-3px)}to{transform:rotate(-20deg) translateX(3px)}}.fbaer.fnick .kopf{animation:fnk4 .35s ease-in-out 2 alternate}@keyframes fnk4{from{transform:rotate(0)}to{transform:rotate(10deg) translateY(2px)}}.fbaer.legt .ar{transform:rotate(-60deg)}.fsb.fglas .na{transform:rotate(-50deg)}.fsb.fglas .fa{transform:rotate(-46deg)}.fsb .na,.fsb .fa{transition:transform .25s}.fsb .fg{transition:opacity .2s}.fsb:not(.fglas) .fg{opacity:0}.fgans.guck .hals{transform:rotate(18deg)}.fkueken{position:absolute;pointer-events:none}.fkueken .bn{transform-origin:12px 20px}.fkueken.lauf .bn{animation:fgw .18s ease-in-out infinite alternate}.fdampf{position:absolute;width:6px;height:14px;border-radius:3px;border-left:2px solid rgba(255,255,255,.6);pointer-events:none}.fnote{position:absolute;color:#d5b8ff;font-size:16px;line-height:16px;pointer-events:none}';
const fueStil = (b) => { const s = document.createElement('style'); s.textContent = FUE_HINZU_CSS + FUE_EXTRA_CSS; b.appendChild(s); };
const fueBaerWinken = (wurzel, ziel) => {
  if (fueRuhig() || fueBaerAus() || !ziel.isConnected) return Promise.resolve();
  const S = fueSzene(wurzel); const b = S.b; fueStil(b); const r = ziel.getBoundingClientRect();
  return Promise.race([S.vorbei, (async () => {
  const { fueAn, fuePause, fueHaptik, fueTakt, fueHerz } = S.fx;
  const l = fueSpur(b, r, 12); const W = r.width; const H = r.height;
  const zeilen = [...ziel.querySelectorAll('.vz')].slice(0, 3);
  const markier = (z, an) => { if (!z) return; z.style.transition = 'background .3s,box-shadow .3s'; z.style.background = an ? 'rgba(var(--rgb-primary-color,3,169,244),.2)' : ''; z.style.boxShadow = an ? 'inset 0 0 0 1.5px var(--primary-color)' : ''; z.style.borderRadius = an ? '10px' : ''; };
  S.beiAbbruch.push(() => zeilen.forEach((z) => markier(z, false)));
  const v = Math.floor(Math.random() * 5);
  try {
    if (v === 0) {
      const g = 70; const br = fueBaerEl(l, W - g * 0.8 - 14, H, g);
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-g * 0.72}px)` }], 450, 'cubic-bezier(.3,1.4,.6,1)');
      br.classList.add('wink'); fueHaptik('light'); await fuePause(1100); br.classList.remove('wink');
      await fueAn(br, [{ transform: `translateY(${-g * 0.72}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in');
    } else if (v === 1) {
      const g = 84; const sb = fueSeitMit(l, 20, H, g, FUE_FERNGLAS); sb.classList.add('fglas'); const h = -g * 0.5; const x2 = Math.max(60, Math.min(W - g - 10, W * 0.45)); const x3 = Math.max(40, x2 * 0.5);
      const t = (a, c) => ({ transform: `translate(${a}px,${c}px)` });
      await fueAn(sb, [t(0, 0), t(0, h)], 500, 'cubic-bezier(.3,1.4,.6,1)');
      await fueAn(sb, [t(0, h), t(x2, h)], 1050, 'ease-in-out');
      sb.classList.add('links'); await fuePause(220);
      await fueAn(sb, [t(x2, h), t(x3, h)], 650, 'ease-in-out');
      sb.classList.remove('links'); await fuePause(250); markier(zeilen[0], true); fueHaptik('light');
      await fueAn(sb, [t(x3, h), t(x3, h - 6), t(x3, h)], 300);
      sb.classList.remove('fglas'); await fuePause(200); sb.classList.add('wink'); await fuePause(1000); sb.classList.remove('wink'); markier(zeilen[0], false);
      await fueAn(sb, [t(x3, h), t(x3, 0)], 400, 'ease-in');
    } else if (v === 2) {
      const g = 78; const bw = g * 0.8; const s = bw / 80; const bx = W - bw - 12; const hoch = g * 0.6;
      const br = fueBaerEl(l, bx, H, g); const pX = 59 * s; const pY = 0.62 * g;
      const z0 = zeilen[0] && zeilen[0].getBoundingClientRect(); const SL = z0 ? Math.max(90, Math.min(W * 0.7, Math.hypot(z0.left - r.left + z0.width * 0.55 - (bx + pX), z0.top - r.top + z0.height / 2 - (H - hoch + pY)) - 12)) : 120;
      const stock = fueEl(br, pX - SL, pY - 2, SL, 4, '<div style="width:100%;height:100%;background:linear-gradient(90deg,#f1f0f4 0 6px,#a0602e 6px);border-radius:2px"></div>');
      stock.style.transformOrigin = '100% 50%'; stock.style.transform = 'rotate(-70deg)';
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-hoch}px)` }], 500, 'cubic-bezier(.3,1.4,.6,1)');
      const px0 = bx + pX; const py0 = H - hoch + pY; let alt = -70;
      for (const z of zeilen) {
        const zr = z.getBoundingClientRect(); const tx = zr.left - r.left + zr.width * 0.55; const ty = zr.top - r.top + zr.height / 2;
        const ang = Math.atan2(ty - py0, tx - px0) * 180 / Math.PI - 180;
        await fueAn(stock, [{ transform: `rotate(${alt}deg)` }, { transform: `rotate(${ang}deg)` }], 380); alt = ang; markier(z, true); fueHaptik('light');
        await fueAn(stock, [{ transform: `rotate(${ang}deg) translateX(0)` }, { transform: `rotate(${ang}deg) translateX(-6px)` }, { transform: `rotate(${ang}deg) translateX(0)` }], 260);
        await fuePause(320); markier(z, false);
      }
      await fueAn(stock, [{ transform: `rotate(${alt}deg)` }, { transform: 'rotate(-70deg)' }], 300);
      br.classList.add('fnick'); await fuePause(500);
      await fueAn(br, [{ transform: `translateY(${-hoch}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in');
    } else if (v === 3) {
      const g = 80; const bw = g * 0.8; const s = bw / 80; const bx = W - bw - 24; const br = fueBaerMit(l, bx, H, g, 'tasse');
      const ar = br.querySelector('.ar'); let hub = 0;
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-g * 0.62}px)` }], 500, 'cubic-bezier(.3,1.4,.6,1)');
      const dampf = () => { const d = fueEl(l, bx + (66 + Math.random() * 6) * s, H - g * 0.62 + (46 + hub) * g / 100 - 14, 6, 14, ''); d.className = 'fdampf'; fueAn(d, [{ transform: 'translateY(0) scaleX(1)', opacity: 0.8 }, { transform: 'translateY(-20px) scaleX(-1)', opacity: 0 }], 900).then(() => d.remove()); };
      const iv = fueTakt(dampf, 230);
      try {
        await fuePause(400);
        const heb = (a, c, d) => { hub = c; return fueAn(ar, [{ transform: `translate(0px,${a}px)` }, { transform: `translate(${c ? 2 : 0}px,${c}px)` }], d); };
        await heb(0, -14, 300); fueHaptik('light');
        for (let i = 0; i < 2; i++) { await heb(-14, -19, 170); await heb(-19, -14, 170); }
        for (let i = 0; i < 3; i++) { fueHerz(l, bx + bw * 0.15 + i * 12, H - g * 0.62 - 8); await fuePause(200); }
        await fuePause(400); await heb(-14, 0, 300);
      } finally { clearInterval(iv); }
      await fueAn(br, [{ transform: `translateY(${-g * 0.62}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in');
    } else {
      const g = 78; const bw = g * 0.8;
      const so = fueEl(l, W - 130, H + 30, 70, 70, '<svg width="70" height="70" viewBox="0 0 70 70"><path d="M64.2 35.0L62.5 37.4L59.0 39.2L57.0 40.9L57.9 43.3L60.0 46.7L60.3 49.6L57.6 50.8L53.7 50.7L51.1 51.1L50.7 53.7L50.8 57.6L49.6 60.3L46.7 60.0L43.3 57.9L40.9 57.0L39.2 59.0L37.4 62.5L35.0 64.2L32.6 62.5L30.8 59.0L29.1 57.0L26.7 57.9L23.3 60.0L20.4 60.3L19.2 57.6L19.3 53.7L18.9 51.1L16.3 50.7L12.4 50.8L9.7 49.6L10.0 46.7L12.1 43.3L13.0 40.9L11.0 39.2L7.5 37.4L5.8 35.0L7.5 32.6L11.0 30.8L13.0 29.1L12.1 26.7L10.0 23.3L9.7 20.4L12.4 19.2L16.3 19.3L18.9 18.9L19.3 16.3L19.2 12.4L20.4 9.7L23.3 10.0L26.7 12.1L29.1 13.0L30.8 11.0L32.6 7.5L35.0 5.8L37.4 7.5L39.2 11.0L40.9 13.0L43.3 12.1L46.7 10.0L49.6 9.7L50.8 12.4L50.7 16.3L51.1 18.9L53.7 19.3L57.6 19.2L60.3 20.4L60.0 23.3L57.9 26.7L57.0 29.1L59.0 30.8L62.5 32.6Z" fill="#f5c542"/><circle cx="35" cy="35" r="15" fill="#ffe08a"/></svg>');
      const tn = fueEl(l, 0, 0, W, H, '<div style="width:100%;height:100%;background:rgba(255,183,77,.1)"></div>'); tn.style.opacity = '0';
      const br = fueBaerMit(l, W - bw - 30, H, g, '');
      await Promise.all([fueAn(so, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-110px) rotate(90deg)' }], 1000, 'ease-out'), fueAn(tn, [{ opacity: 0 }, { opacity: 1 }], 1000)]);
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-g * 0.62}px)` }], 600, 'ease-out');
      br.classList.add('streck', 'gaehn'); await fuePause(900); br.classList.remove('streck', 'gaehn'); await fuePause(150);
      br.classList.add('wink'); fueHaptik('light'); await fuePause(900); br.classList.remove('wink');
      await Promise.all([fueAn(br, [{ transform: `translateY(${-g * 0.62}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in'), fueAn(so, [{ transform: 'translateY(-110px) rotate(90deg)' }, { transform: 'translateY(0) rotate(180deg)' }], 700, 'ease-in'), fueAn(tn, [{ opacity: 1 }, { opacity: 0 }], 600)]);
    }
  } finally { zeilen.forEach((z) => markier(z, false)); S.ende(); }
  })()]);
};
