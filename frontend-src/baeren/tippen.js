// Tipp-Bären: Figuren auf der Oberkante des Eingabefelds, die auf jedes Zeichen reagieren. Koordinaten: (0, 0) ist die linke obere
// Ecke des Felds. Jede Art liefert { d: Dauer des Abgangs, zeichen(letztes, n), bild(t, dt, te) }; te = Zeit seit dem Abschicken,
// davor -1. L.cx = Textende, L.ty = Zeilenmitte, L.aktiv = 0 bis 1, wie sehr gerade getippt wird.
const FUE_LAPTOP = '<svg viewBox="0 0 60 44" style="display:block;width:100%;height:100%;overflow:visible"><g class="de"><path d="M10 38L2 6Q1 2 5 2H8Q11 2 12 5L18 38Z" fill="#74777f"/><path d="M13 36L7 7" stroke="#a6d8ff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g><path d="M8 37H54Q58 37 58 40T54 43H12Q8 43 8 40Z" fill="#8e9099"/><path d="M20 37H50" stroke="#44474e" stroke-width="1.6"/></svg>';
const FUE_BLOCK = '<svg viewBox="0 0 34 40" style="display:block;width:100%;height:100%;overflow:visible"><rect x="1" y="2" width="30" height="36" rx="3" fill="#fff8e6" stroke="#e8c9a8"/><path d="M1 5Q1 2 4 2H28Q31 2 31 5V9H1Z" fill="#ff6f61"/><g class="z" stroke="#5d6b8a" stroke-width="1.7" stroke-linecap="round"></g></svg>';
const FUE_LUPE_SVG = '<svg viewBox="0 0 44 76" style="display:block;width:100%;height:100%;overflow:visible"><path d="M22 34V6" stroke="#7b4218" stroke-width="6" stroke-linecap="round"/><circle cx="22" cy="52" r="19" fill="none" stroke="#c4c6d0" stroke-width="4"/><path d="M10 46Q13 38 21 37" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>';
/** Läuft weich einem Ziel hinterher: höchstens v px/ms, ohne Überschwingen */
const fueNachlauf = (x, vmax) => { const f = { x, v: 0, zu: (ziel, dt) => { const vz = Math.max(-vmax, Math.min(vmax, (ziel - f.x) / 200)); f.v += (vz - f.v) * Math.min(1, dt / 70); f.x += f.v * dt; return f.x; } }; return f; };
const FUE_TIPP_SZENEN = {
  // Seitlich am Laptop: jede Taste ein Pfotenhieb, am Ende Deckel zu
  computer: ({ puppe, ding, W, w, feder }, L) => {
    const g = 60; const b = puppe('seite', g); b.r = -1; const x = W - 46; const la = ding(50, 37, FUE_LAPTOP, 30, 36); const de = la.e.querySelector('.de'); de.style.transformOrigin = '12px 38px'; const pf = [feder(420, 0.5), feder(420, 0.5)]; const nick = feder(150, 0.4); let n = 0;
    return { d: 1250, zeichen: () => { pf[n++ % 2].stoss(-130); nick.stoss(18); }, bild: (t, dt, te) => {
      const da = w(t, 0, 420) * (1 - w(te, 850, 1230)); const y = (1 - da) * (g + 6); b.x = x; b.y = 1 + y; b.boden = x; b.hub = -7; const zu = w(te, 180, 480); la.setze(x - 40, 1 + y, 0, 1); de.style.transform = `rotate(${(86 * zu).toFixed(1)}deg)`;
      const ty = y - 8; const [p, q] = pf.map((f) => f.zu(0, dt)); const hoch = 5 * (1 - L.aktiv); b.ha = [x - 27, ty - Math.max(0, -p) - hoch]; b.hb = [x - 33, ty - Math.max(0, -q) - hoch]; if (te > 0) { const d = w(te, 60, 200) * (1 - w(te, 520, 680)); const wi = (1 - zu) * 1.1; b.hb = [x - 44 + 18 * Math.cos(wi) * zu - 6 * (1 - zu), ty - 4 - 24 * Math.sin(wi)]; b.wb = Math.max(0.4, d); } b.laenge = 1.35; b.neig = 7 + 3 * L.aktiv; b.kopf = 6 + nick.zu(0, dt) - 14 * w(te, 520, 620) * (1 - w(te, 780, 900)); b.mund = w(te, 480, 600);
    } };
  },
  // Läuft auf der Kante mit dem Text mit und liest
  mitlesen: ({ puppe, li, re, W, w, g }, L) => {
    const b = puppe('seite', 60); const n = fueNachlauf(li - 10, 0.24); let ab = 0;
    return { d: 1900, zeichen: () => {}, bild: (t, dt, te) => { const ziel = Math.max(24, Math.min(W - 40, L.cx - 18)); if (te > 550 && !ab) ab = n.x < W / 2 ? -1 : 1; b.x = ab ? n.zu(ab < 0 ? li - 90 : re + 90, dt * 1.7) : n.zu(ziel, dt); b.y = 1; b.r = ab || (n.v < -0.03 ? -1 : 1); const steht = 1 - Math.min(1, Math.abs(n.v) / 0.06); b.neig = 7 * (1 - w(te, 0, 200)) * steht; b.kopf = ab ? 0 : (15 + 5 * Math.sin(t / 420)) * steht * (1 - w(te, 0, 200)); const j = w(te, 40, 180) * (1 - w(te, 480, 560)); b.wb = j; b.hb = b.ort(g * 0.3, -46); b.mund = j; b.hub = fueWurf(te, 80, 330, 9); } };
  },
  // Schreibt mit: der Stift sitzt da, wo der nächste Strich entsteht
  notiz: ({ puppe, ding, W, w, feder }, L) => {
    const g = 62; const b = puppe('vorn', g); const x = W - 64; const bl = ding(34, 40, FUE_BLOCK, 17, 20); const z = bl.e.querySelector('.z'); const st = ding(30, 7, FUE_STIFT, 0, 3.5); let n = 0; const kr = feder(500, 0.25); const sp = [feder(260, 0.7), feder(260, 0.7)]; const ort = () => { const zl = Math.floor(n / 7) % 6; return [6 + (n % 7) * 3.6, 14 + zl * 4.4]; };
    return { d: 1200, zeichen: (c) => { if (n && n % 42 === 0) z.innerHTML = ''; const [px, py] = ort(); if (c.trim()) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${px.toFixed(1)} ${py.toFixed(1)}q${1.2} ${Math.random() < 0.5 ? -2 : 1.6} ${2.6} ${(Math.random() - 0.5).toFixed(1)}`); z.appendChild(p); } n++; kr.stoss(60); }, bild: (t, dt, te) => {
      const da = w(t, 0, 420) * (1 - w(te, 820, 1180)); const y = (1 - da) * (g + 6); b.x = x; b.boden = x; b.y = 1 + y; const bx = x - 4; const by = y - 24; bl.setze(bx, by, -5, 1); const [px, py] = ort(); const fx = sp[0].zu(px, dt); const fy = sp[1].zu(py, dt); const zit = kr.zu(0, dt); const hebt = (1 - L.aktiv) * 3 + 14 * w(te, 0, 200); const s = [bx - 17 + fx + zit * 0.4 + hebt, by - 20 + fy - hebt * 0.7]; st.setze(s[0], s[1], -38, 1); b.hb = [s[0] + 13, s[1] - 9]; b.ha = [bx - 16, by + 8]; b.laenge = 1.7; b.kopf = 5 * (1 - w(te, 0, 200)) + 9 * Math.sin(Math.max(0, te - 200) / 75) * w(te, 200, 260) * (1 - w(te, 640, 760)); b.blick = -0.3 * (1 - w(te, 0, 200)); b.mund = w(te, 150, 250);
    } };
  },
  // Lupe über dem Textende, das letzte Wort darin vergrößert
  lupe: ({ puppe, ding, li, re, W, w }, L) => {
    const g = 58; const b = puppe('seite', g); const n = fueNachlauf(li, 0.26); const gl = ding(38, 38, '<div style="width:100%;height:100%;border-radius:50%;overflow:hidden;background:var(--card-background-color);color:var(--primary-text-color);display:flex;align-items:center;justify-content:flex-end;box-sizing:border-box;padding-right:9px;white-space:pre;font-weight:500"></div>', 19, 19); const tx = gl.e.firstChild; const lu = ding(44, 76, FUE_LUPE_SVG, 22, 52); let text = null;
    return { d: 1500, zeichen: () => {}, bild: (t, dt, te) => {
      const weg = te > 420; const ziel = Math.max(26, Math.min(W - 40, L.cx - 34)); b.x = weg ? n.zu(n.x < W / 2 ? li - 90 : re + 90, dt * 1.7) : n.zu(ziel, dt); if (weg) b.r = n.v < 0 ? -1 : 1; b.y = 1; const heb = w(te, 0, 320); const lx = b.x + (30 + Math.sin(t / 340) * 2) * (1 - heb) + b.r * 20 * heb; const ly = L.ty + (-36 - L.ty) * heb; if (text !== L.text) { text = L.text; tx.textContent = text.slice(-3); tx.style.fontSize = `${Math.round(L.px * 1.45)}px`; } gl.setze(lx, ly, 0, 1 - heb); lu.setze(lx, ly, 8 * (1 - heb) + 200 * heb, 1); b.hb = [lx + 5 * (1 - heb) - 16 * heb * 0, ly - 38 + 66 * heb]; b.ha = b.hb; b.wa = 0; b.laenge = 1.35; b.neig = 13 * (1 - heb); b.kopf = 17 * (1 - heb); b.mund = heb * (weg ? 0 : 1);
    } };
  },
  // Alle paar Zeichen watschelt eine Gans dazu und reiht sich ein
  gaense: ({ gans, li, W, w, feder, impuls }, L) => {
    const G = 42; const A = []; 
    return { d: 1700, zeichen: (c, n) => { if (n % 5 === 2 && A.length < 7) { const p = gans(G); A.push({ p, n: fueNachlauf(li - 20 - A.length * 4, 0.2), f: feder(260, 0.4), i: A.length, guck: Math.random() * 900 }); p.x = li - 40; } else if (A.length) { const q = A[Math.floor(Math.random() * A.length)]; if (Math.abs(q.n.v) < 0.02) q.f.stoss(-90); } }, bild: (t, dt, te) => {
      A.forEach((q) => { const { p } = q; const ziel = Math.max(20, Math.min(W - 30, L.cx) - q.i * G * 0.62); const x = q.n.zu(ziel, dt); const s = te - 150 - q.i * 85; const u = Math.max(0, s) / 1000; p.r = q.n.v < -0.03 ? -1 : 1; if (s > 0) p.r = 1; p.x = x + 150 * u + 260 * u * u; p.y = 2 + Math.min(0, q.f.zu(0, dt)) - 90 * u - 260 * u * u; p.boden = s > 0 ? p.x : 0; p.schlag = Math.max(w(s, -80, 40), Math.min(1, Math.max(0, -q.f.x) / 5)); p.rot = -12 * w(s, 0, 300); p.hals = 14 * Math.max(0, Math.sin((t + q.guck) / 700)) * (1 - w(s, -60, 0)); if (s > -10 && !q.los) { q.los = true; impuls('light'); } });
    } };
  },
  // Pickt nach jedem Buchstaben, der kurz hochhüpft
  pick: ({ gans, li, re, W, feder, w }, L) => {
    const G = 48; const p = gans(G); const n = fueNachlauf(li - 10, 0.24); const pi = feder(620, 0.55);
    return { d: 1500, zeichen: (c) => { if (Math.abs(n.v) < 0.18) { pi.stoss(1500); setTimeout(() => L.huepfen(c), 45); } }, bild: (t, dt, te) => { const u = Math.max(0, te - 450) / 1000; const ziel = Math.max(24, Math.min(W - 30, L.cx - G * 0.44)); p.x = n.zu(ziel, dt) + 220 * u + 260 * u * u; p.y = 2 - 110 * u - 240 * u * u; p.boden = u ? p.x : 0; p.r = n.v < -0.03 ? -1 : 1; const h = Math.max(0, pi.zu(0, dt)); p.hals = 30 * (1 - w(te, 0, 150)) + Math.min(68, h * 1.6); p.wipp = Math.min(10, h * 0.2); p.schlag = w(te, 380, 480); p.rot = -12 * w(u, 0, 0.3); void re; } };
  },
  // Kopfhörer auf: wippt im Takt der Tasten, Noten steigen auf
  musik: ({ puppe, w, W, feder, ding, arme }, L) => {
    const g = 64; const b = puppe('vorn', g); b.kopfteil(`<g transform="translate(-40 -94)">${FUE_KOPFHOERER}</g>`); const x = W - 58; const f = feder(200, 0.3); const s = feder(70, 0.35); let n = 0; const N = Array.from({ length: 5 }, (_, i) => ({ d: ding(18, 18, `<div style="font-size:17px;line-height:18px;color:var(--primary-color);text-align:center">${i % 2 ? '♪' : '♫'}</div>`, 9, 9), t: 9e9, x: 0 })); let uhr = 0;
    return { d: 1250, zeichen: () => { n++; f.stoss(85); s.stoss(n % 2 ? 46 : -46); if (n % 2) { const q = N[(n >> 1) % 5]; q.t = uhr; q.x = (Math.random() - 0.5) * 40; } }, bild: (t, dt, te) => {
      uhr = t; const da = w(t, 0, 420) * (1 - w(te, 860, 1220)); const y = (1 - da) * (g + 8); const h = Math.max(-3, f.zu(0, dt)); const q = s.zu(0, dt); b.x = x; b.boden = x; b.y = 1 + y; b.hub = -h * 0.8; b.stauch = 1 - Math.max(-0.04, Math.min(0.1, h / 90)); b.neig = q * 0.7; b.kopf = q * 1.5; const a = Math.max(0.25, L.aktiv); const j = w(te, 0, 140); if (j) arme(b, 1, 1, Math.sin(t / 60) * 4); else { b.ha = [x - g * 0.31 + q * 0.5, b.y - g * 0.34 - q * a]; b.hb = [x + g * 0.31 + q * 0.5, b.y - g * 0.34 + q * a]; } b.fa = [x - 5, b.y]; b.fb = [x + 5, b.y - Math.max(0, Math.sin(t / 150)) * 3 * L.aktiv]; b.mund = Math.max(j, 0.5 * L.aktiv);
      N.forEach((o) => { const u = (t - o.t) / 1200; o.d.setze(x + o.x + Math.sin(u * 7) * 6, y - g * 0.75 - u * 38, Math.sin(u * 5) * 16, u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0, 0.7 + 0.4 * Math.max(0, Math.min(1, u)), 0.7 + 0.4 * Math.max(0, Math.min(1, u))); });
    } };
  },
  // Gänsemarsch: Mutter vorneweg, für jeden Schwung Zeichen ein Küken mehr
  marsch: ({ gans, ding, li, re, W, feder }, L) => {
    const G = 46; const m = gans(G); const n = fueNachlauf(li, 0.22); const K = [];
    return { d: 1900, zeichen: (c, z) => { if (z % 4 === 0 && K.length < 6) { const d = ding(22, 22, FUE_KUEKEN_SVG, 11, 21); const bn = d.e.querySelector('.bn'); bn.style.transformOrigin = '12px 17px'; K.push({ d, bn, n: fueNachlauf(li - 20, 0.3), ph: 0, f: feder(300, 0.35) }); } else if (K.length) K[z % K.length].f.stoss(-70); }, bild: (t, dt, te) => {
      const ab = te > 250; const ziel = ab ? re + 260 : Math.max(22, Math.min(W - 30, L.cx - G * 0.3)); m.x = n.zu(ziel, ab ? dt * 1.35 : dt); m.y = 2; m.r = n.v < -0.03 ? -1 : 1; m.hals = 5 * Math.sin(t / 260); let vor = m.x - G * 0.42; K.forEach((k) => { const alt = k.n.x; const x = k.n.zu(vor - 13 * 1, ab ? dt * 1.35 : dt); k.ph += (x - alt) / 3.4; const v = Math.min(1, Math.abs(k.n.v) / 0.05); const hop = Math.abs(Math.sin(k.ph)) * 2.4 * v; k.bn.style.transform = `rotate(${(Math.sin(k.ph) * 26 * v).toFixed(1)}deg)`; k.d.setze(x, 2 - hop + Math.min(0, k.f.zu(0, dt)), Math.sin(k.ph) * 5 * v, 1, k.n.v < -0.03 ? -1 : 1, 1); vor = x - 8; });
    } };
  },
  // Für jedes Wort ein Klotz: der Bär holt ihn und setzt ihn auf den Turm. Am Ende stupst er ihn um
  turm: ({ puppe, ding, W, w, feder, staub, impuls }, L) => {
    const g = 60; const b = puppe('seite', g); const bx = W - 92; const tx = W - 46; const KH = 13; const St = []; let gebaut = 0; let start = -1; let warte = 1; const wack = feder(60, 0.12); let zeit = 0; const TB = 620;
    const neu = () => { const i = St.length; if (i >= 7) return; const farbe = ['#ff6f61', '#6aa5f0', '#7ccf8a', '#f5c542', '#a77fe6', '#ff8a65', '#4fb3a6'][i]; St.push({ d: ding(28, KH, `<div style="width:100%;height:100%;border-radius:3px;background:${farbe};box-shadow:inset 0 -3px 0 rgba(0,0,0,.2),inset 0 0 0 1px rgba(0,0,0,.08)"></div>`, 14, KH), t0: zeit, i }); start = zeit; };
    return { d: 1900, zeichen: (c) => { if (c === ' ') warte++; }, bild: (t, dt, te) => {
      zeit = t; const da = w(t, 0, 420) * (1 - w(te, 1500, 1880)); const y = (1 - da) * (g + 8); if (warte && t > 380 && (start < 0 || t - start > TB) && te < 0) { warte--; neu(); } const u = start < 0 ? 1 : Math.min(1, (t - start) / TB); if (u >= 1 && gebaut < St.length) { gebaut = St.length; wack.stoss(10); impuls('light'); } const wi = wack.zu(0, dt); b.x = bx; b.boden = bx; b.y = 1 + y; b.r = u < 0.28 && te < 0 ? -1 : 1; let hand = null; const TF = 720; const fall = Math.max(0, te - TF) / 1000;
      St.forEach((s, i) => { const oben = 1 - i * KH; let p = [tx + wi * i * 0.25, oben + y, wi * i * 0.12]; if (i === St.length - 1 && u < 1) { const A = [bx - 22, 1 + y]; const hol = [bx + 4, Math.min(-g * 0.5, oben - 14) + y]; const v = w(u, 0.18, 0.62); const v2 = w(u, 0.55, 1); p = [A[0] + (hol[0] - A[0]) * v + (tx - hol[0]) * v2, A[1] + (hol[1] - A[1]) * v + (oben + y - hol[1]) * v2, 0]; hand = [p[0], p[1] - KH / 2]; } if (fall) { const z = 0.35 + i * 0.13; const yy = Math.min(1 - KH * 0 + y, p[1] + 900 * fall * fall - 60 * i * 0.12 * fall); p = [p[0] + (34 + i * 26) * Math.min(fall, z) * 2.2, yy, 190 * Math.min(fall, z) * (i + 1) * 0.4]; } s.d.setze(p[0], p[1], p[2], w(t, s.t0, s.t0 + 90) * (1 - w(te, 1450, 1800))); });
      const stups = w(te, 420, 600) * (1 - w(te, TF - 10, TF)) ; const nach = w(te, TF - 60, TF) * (1 - w(te, TF + 120, TF + 280)); if (hand && te < 0) { b.hb = [hand[0] - 13 * b.r, hand[1]]; b.ha = [hand[0] - 9 * b.r, hand[1] + 6]; b.wa = b.wb = 1 - w(u, 0.94, 1) * 0.3; } else { b.hb = [tx - 20 - 14 * stups + 6 * nach, -g * 0.5 + y]; b.ha = b.hb; b.wa = 0; b.wb = Math.max(stups, nach, hand ? 0 : 0); } b.laenge = 1.9; const hoch = hand ? Math.max(0, (-hand[1] + y) / g - 0.75) : 0; b.hub = Math.min(12, hoch * 22) - 6 * (u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0); b.neig = u < 0.3 ? 14 * Math.sin(u / 0.3 * Math.PI) : 5 * nach - 6 * stups; b.kopf = -12 * w(hoch, 0, 0.6) + (fall ? 10 : 0); b.mund = w(te, TF, TF + 80); if (te > TF + 260 && !St.staub) { St.staub = true; staub(tx + 20, 1, 7); }
    } };
  },
};
const fueTippBaer = (wurzel, leiste, inp, art) => {
  const S = fueSzene(wurzel, { ignorier: (ev) => ev.composedPath().includes(leiste) }); const b = S.b; let r = leiste.getBoundingClientRect();
  const A = fueAufbau(S, { X0: r.left - b._o.x, Y0: r.top - b._o.y, W: r.width, H: r.height, g: 60 }, false); A.name = art; const cv = document.createElement('canvas').getContext('2d'); const L = { cx: 0, ty: 0, px: 16, aktiv: 0, text: inp.value };
  // Wer hinter dem Feld auftaucht, wird an der Oberkante abgeschnitten; Lupe und Schnabel reichen in den Text
  if (art !== 'lupe' && art !== 'pick') A.l.style.clipPath = `inset(-260px -9px ${r.height}px -9px)`; else A.l.style.clipPath = `inset(-260px -9px 0 -9px)`;
  const lage = () => {
    r = leiste.getBoundingClientRect(); A.l.style.left = `${r.left - b._o.x}px`; A.l.style.top = `${r.top - b._o.y}px`; const cs = getComputedStyle(inp); cv.font = cs.font; L.font = cs.font; L.farbe = cs.color; L.px = parseFloat(cs.fontSize); const ir = inp.getBoundingClientRect();
    L.ende = ir.left - r.left + (parseFloat(cs.paddingLeft) || 0) + cv.measureText(inp.value).width - inp.scrollLeft; L.cx = Math.max(8, Math.min(r.width - 8, L.ende)); L.ty = ir.top - r.top + ir.height / 2; L.text = inp.value;
  };
  L.huepfen = (c) => {
    if (S.ab || S.zu || !c.trim()) return; const cw = cv.measureText(c).width; const lh = L.px * 1.3; const x = L.ende - cw; if (x < 4 || L.ende > r.width - 8) return;
    const e = fueEl(A.E.hinten, x, L.ty - lh / 2, cw + 1, lh, ''); e.textContent = c; e.style.cssText += `;font:${L.font};color:${L.farbe};background:${getComputedStyle(leiste).backgroundColor};line-height:${lh}px;white-space:pre`;
    S.fx.fueAn(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], 260, 'ease-out').then(() => e.remove());
  };
  lage(); const sz = FUE_TIPP_SZENEN[art](A.o, L); let n = 0; let laenge = inp.value.length; let tippZeit = 0; let ende = -1; let zuletzt = 0; let jetzt = 0;
  A.takt((t, dt) => {
    jetzt = t; if (t - zuletzt > 250) { zuletzt = t; lage(); }
    L.aktiv += ((t - tippZeit < 420 && ende < 0 ? 1 : 0) - L.aktiv) * Math.min(1, dt / 90); const te = ende < 0 ? -1 : t - ende; sz.bild(t, dt, te); if (te > sz.d) { S.ende(); return false; } return true;
  }, () => S.ende());
  return {
    update: () => { if (ende >= 0 || S.ab) return; lage(); tippZeit = jetzt; const neu = inp.value.length > laenge; laenge = inp.value.length; if (neu) sz.zeichen(inp.value.slice(-1), n++); },
    // Erst abgehen, wenn die Figur ganz da ist
    ende: () => { if (ende >= 0 || S.ab) return; S.ignorier = null; ende = Math.max(jetzt, 450); },
  };
};
