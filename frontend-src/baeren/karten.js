// 15 Abhak-Szenen, in denen Bär und Aufgabenkarte sich wirklich anfassen (Technik: puppe.js). Koordinaten: (0, 0) ist die
// linke obere Ecke der Zeile, (W, H) die rechte untere; H ist zugleich die Oberkante der nächsten Karte, dort laufen die Bären.
// Jede Szene bekommt o = { K, puppe, W, H, g, li, re, teil, tropfen, boden, ... } und liefert { d: Dauer in ms, weit: seitlicher Abgang, zu: ab wann die Lücke
// zugehen darf (die Bären laufen dann schon weg), bei: [[ms, Aktion]], bild(t, dt) }. Abgehakt wird beim ersten Kontakt.
const FUE_STIFT = '<svg viewBox="0 0 34 8" style="display:block;width:100%;height:100%;overflow:visible"><path d="M0 4L8 .6V7.4Z" fill="#ffdbc9"/><path d="M0 4L3 2.7V5.3Z" fill="#331200"/><rect x="8" y=".6" width="21" height="6.8" fill="#e5484d"/><rect x="8" y="3" width="21" height="2" fill="#ff8a80"/><rect x="29" y=".6" width="5" height="6.8" rx="2" fill="#ffb3c1"/></svg>';
const FUE_STEMPEL = '<svg viewBox="0 0 30 34" style="display:block;width:100%;height:100%;overflow:visible"><circle cx="15" cy="6" r="6" fill="#a0602e"/><path d="M12.5 10H17.5L19 24H11Z" fill="#7b4218"/><rect x="3" y="23" width="24" height="7" rx="2.5" fill="#a0602e"/><rect x="4.5" y="30" width="21" height="4" rx="1" fill="var(--primary-color)"/></svg>';
const FUE_KARTEN_SZENEN = {
  // Kopf und Pfoten tauchen hinter der Karte auf, der Bär hakt mit einem Stift ab und zieht die Karte mit nach unten
  stift: ({ K, puppe, W, H, g, cb, teil, boden, haken, impuls }) => {
    const b = puppe('vorn'); b.ebene('hinten'); const bx = cb[0] + g * 0.72; boden(true);
    const auf = fueKurve([0, H + 8], [420, 30], [760, 32], [1050, 13], [1900, 13], [2060, 5], [2520, H + g * 1.1]);
    const kY = fueKurve([1960, 0], [2100, -6], [2480, H + 10]); const st = teil(34, 8, FUE_STIFT); const zug = fueKurve([700, 0], [980, 1], [1580, 1], [1800, 0]);
    const strich = (t) => (t < 1080 ? [6, -10] : [fueKurve([1080, -5], [1170, -1], [1330, 8])(t), fueKurve([1080, -1], [1170, 5], [1330, -6])(t)]);
    const druck = fueFeder(320, 0.35);
    return { d: 2640, zu: 2470, bei: [[1170, () => { haken(); impuls('light'); druck.stoss(70); }], [1330, () => druck.stoss(40)], [2100, () => impuls('medium')]], bild: (t, dt) => {
      K.y = kY(t) + druck.zu(0, dt); b.ebene('hinten', t > 400 ? 'vorn' : 'hinten'); b.x = bx; b.y = auf(t); b.schatten = 0; b.blick = fueKurve([420, 0], [560, 0.9], [700, -0.9], [1500, -1], [1750, 0])(t); b.neig = -10 * zug(t); b.mund = fueWeich(t, 1450, 1600) * (1 - fueWeich(t, 1950, 2050));
      const griff = (u) => { const p = K.punkt(bx + u, 2); return [p[0], Math.max(p[1], b.y - g * 0.62)]; }; const z = zug(t);
      const [sx, sy] = strich(t); const sp = [cb[0] + sx, cb[1] + sy + K.y]; const w = -34 - sx; const r = w * Math.PI / 180; const hand = [sp[0] + Math.cos(r) * 27, sp[1] + Math.sin(r) * 27]; const li = griff(-g * 0.24);
      b.laenge = 1.7; b.ha = [li[0] + (hand[0] - li[0]) * z, li[1] + (hand[1] - li[1]) * z]; b.hb = griff(g * 0.24);
      const wi = w * z + -80 * (1 - z); const c = Math.cos(wi * Math.PI / 180); const s = Math.sin(wi * Math.PI / 180); st.setze(b.ha[0] - c * 27, b.ha[1] - s * 27, wi, z);
    } };
  },
  // Anlauf auf der Kante, Sprung, und die Karte trägt den Bären wie ein Surfbrett davon
  surfen: ({ K, puppe, W, H, li, re, haken, impuls, staub }) => {
    const b = puppe('seite'); const sitz = W * 0.4; const bx = fueKurve([0, li], [620, sitz - 46], [900, sitz]); const f = fueFeder(210, 0.28); const kipp = fueFeder(120, 0.3); const lehn = fueFeder(90, 0.5);
    const weg = fueKurve([900, 0], [1080, -7], [1500, W * 0.12], [2700, re - li + W * 0.62]); let vor = 0;
    return { weit: true, d: 2700, zu: 2050, bei: [[905, () => { haken(); impuls('medium'); f.stoss(210); kipp.stoss(-26); staub(sitz, 0, 7); }], [1090, () => impuls('light')]], bild: (t, dt) => {
      K.x = weg(t); const v = dt ? (K.x - vor) / dt : 0; vor = K.x; const an = fueWeich(t, 1050, 1500); K.luft = an; K.y = f.zu(0, dt) - an * 9 + an * 4 * Math.sin(t / 150); K.rot = kipp.zu(-2.4 * an, dt) + an * 1.6 * Math.sin(t / 150 + 1);
      const [px, py] = K.punkt(t < 900 ? bx(t) : sitz, 0); b.x = px; b.y = Math.min(0, py) + (t < 900 ? 0 : Math.max(0, py)); b.boden = t < 900 ? 0 : px; b.rot = t < 900 ? 0 : K.rot; const h = fueWurf(t, 600, 905, 30);
      b.y -= h; b.schatten = 1 - h / 30; const steht = fueWeich(t, 860, 960); b.hub = -11 * steht + (t > 905 ? -f.x * 0.35 : 0); b.neig = lehn.zu(steht * (6 - v * 26), dt); b.mund = steht;
      if (t > 560) { const s2 = steht; b.fa = K.punkt(px - K.x - 13 * s2 - 4, -h - (1 - s2) * 2); b.fb = K.punkt(px - K.x + 13 * s2 + 3, -h); const w = Math.sin(t / 150) * 7; b.ha = [px - 23, b.y - 34 + w - h * 0.4]; b.hb = [px + 25, b.y - 36 - w - h * 0.4]; } else { b.fa = b.fb = b.ha = b.hb = null; }
    } };
  },
  // Bär setzt sich auf die Kante, die Karte kippt unter seinem Gewicht, er rutscht hinunter und sie hinterher
  rutsche: ({ K, puppe, W, H, li, re, haken, impuls, staub }) => {
    const b = puppe('seite'); const s0 = W * 0.2; K.ox = 0; K.oy = H; const bx = fueKurve([0, li], [700, s0]); const kipp = fueFeder(95, 0.5); const f = fueFeder(260, 0.3);
    const rutsch = fueKurve([1150, s0], [1450, s0 + 12], [2250, W + 26], [2700, W * 1.4 + 60]); const nach = fueKurve([1750, 0], [2150, W * 0.16], [2950, W + re - W + 50]);
    return { weit: true, d: 2950, zu: 2560, bei: [[860, () => { haken(); impuls('medium'); f.stoss(130); staub(s0, 0, 5); }], [1150, () => impuls('light')]], bild: (t, dt) => {
      const wi = Math.min(11, 62 / W * 57); K.rot = kipp.zu(t < 1000 ? (t > 860 ? 1.2 : 0) : wi, dt); const r = K.rot * Math.PI / 180; const n = nach(t); K.x = n * Math.cos(r); K.y = n * Math.sin(r) + f.zu(0, dt); K.luft = fueWeich(t, 1000, 1300);
      const setz = fueWeich(t, 700, 880); const u = t < 1150 ? bx(t) : rutsch(t); const N = K.x; const ex = K.x; K.x = 0; const ey = K.y; K.y = f.x; const [px, py] = K.punkt(u, 0); K.x = ex; K.y = ey; void N;
      b.x = px; b.y = py - fueWurf(t, 640, 870, 16); b.rot = K.rot * setz; b.boden = setz > 0.5 ? px : 0; b.hub = -15 * setz; b.neig = -14 * setz - 10 * fueWeich(t, 1200, 1500); b.mund = fueWeich(t, 1250, 1450);
      if (setz > 0) { const c = Math.cos(r); const s = Math.sin(r); const P0 = (x, y) => [b.x + x * c - y * s, b.y + x * s + y * c]; const l = Math.sin(t / 60) * 2 * fueWeich(t, 1200, 1400); b.fa = P0(17 * setz, -2 + l); b.fb = P0(20 * setz, -2 - l); const j = fueWeich(t, 1200, 1500); b.ha = P0(-8 + 4 * j, -4 - 56 * j + l * 2); b.hb = P0(-4 + 16 * j, -4 - 54 * j - l * 2); }
    } };
  },
  // Man sieht nur die Ohren hinter der Karte entlangwandern, dann hebt der Bär sie wie ein Tablett hoch und trägt sie hinaus
  tablett: ({ K, puppe, W, H, g, li, re, haken, impuls }) => {
    const b = puppe('seite'); b.ebene('hinten'); const m = W * 0.42; const oben = H - g * 0.93 - H; b.laenge = 1.8;
    const bx = fueKurve([0, li], [900, m], [1500, m], [1720, m + 13], [1960, m - 9], [2200, m], [3500, m + W * 0.62 + re - W]); const kY = fueKurve([900, 0], [1060, 3], [1500, oben - 5], [1640, oben]); const kipp = fueFeder(60, 0.22); let vor = 0; let va = 0;
    return { weit: true, d: 3500, zu: 2900, bei: [[960, () => { haken(); impuls('light'); }], [1080, () => impuls('medium')], [1620, () => kipp.stoss(16)]], bild: (t, dt) => {
      b.x = bx(t); const v = dt ? (b.x - vor) / dt : 0; vor = b.x; const a = dt ? Math.max(-0.01, Math.min(0.01, (v - va) / dt)) : 0; va = v; const hebt = fueWeich(t, 1000, 1500);
      b.y = H - 11 * (1 - fueWeich(t, 820, 1000)); b.hub = fueKurve([820, 0], [1060, -13], [1450, 1], [1600, 0])(t); K.luft = hebt; kipp.stoss(-a * 900 * hebt); K.ox = m; K.oy = H; K.x = b.x < m && t < 1500 ? 0 : b.x - m; K.y = kY(t) - Math.abs(Math.sin(t / 95)) * 1.6 * fueWeich(t, 2250, 2500); K.rot = Math.max(-7, Math.min(7, kipp.zu(0, dt))) * hebt;
      const h = fueWeich(t, 860, 1020); if (h > 0) { b.ha = K.punkt(m - 15, H + 2); b.hb = K.punkt(m + 17, H + 2); } else b.ha = b.hb = null; b.kopf = -12 * fueWeich(t, 1000, 1200) * (1 - 0.6 * fueWeich(t, 2200, 2500)); b.deck = 1;
    } };
  },
  // Bär klettert hinter der Karte hoch, setzt sich auf die Kante, lässt die Beine baumeln und fährt mit ihr abwärts
  aufzug: ({ K, puppe, W, H, g, haken, impuls, boden }) => {
    const b = puppe('vorn'); b.ebene('hinten'); boden(true); const x = W * 0.68; const f = fueFeder(230, 0.3); const auf = fueKurve([0, H + 8], [430, 24], [560, 22], [860, -12], [1010, 9]); const ab = fueKurve([1650, 0], [1950, 5], [3000, H + g + 6]);
    return { d: 2950, zu: 2680, bei: [[1005, () => { haken(); impuls('medium'); f.stoss(150); }], [1660, () => impuls('light')]], bild: (t, dt) => {
      const u = ab(t); K.y = u + f.zu(0, dt); b.x = x; b.y = auf(t) + (t > 1005 ? K.y : 0); b.schatten = 0; if (t > 850) b.ebene('vorn'); else b.ebene('hinten', t > 400 ? 'vorn' : 'hinten');
      const sitz = fueWeich(t, 860, 1000); const p = (a, y) => K.punkt(x + a, y); const bm = Math.sin(t / 190) * 5 * sitz;
      if (sitz > 0) { b.fa = [x - 8, b.y - 1 + (K.y + 17 - b.y) * sitz + Math.max(0, bm)]; b.fb = [x + 8, b.y - 1 + (K.y + 17 - b.y) * sitz + Math.max(0, -bm)]; }
      const w = fueWeich(t, 1350, 1500); b.ha = p(-g * 0.27, 2); const r = p(g * 0.27, 2); const wi = Math.sin(t / 85) * 7; b.laenge = 1.4; b.hb = [r[0] + (x + g * 0.42 + wi - r[0]) * w, r[1] + (b.y - g * 0.7 - r[1]) * w];
      b.kopf = 7 * w + Math.sin(t / 380) * 3; b.mund = w; b.stauch = 1 - Math.max(-0.1, Math.min(0.14, f.x / 45)); b.blick = 0.8 * fueKurve([430, 0], [520, -1], [640, 0])(t);
    } };
  },
  // Die Karte steigt als Drachen auf; der Bär hält die Schnur, läuft mit und verliert den Boden unter den Füßen
  drachen: ({ K, puppe, W, H, g, li, re, haken, impuls, schnur }) => {
    const b = puppe('seite'); const s = schnur('#8e9099', 1.6); const a0 = W * 0.36; K.ox = a0; K.oy = H; const x0 = W * 0.3; const L = g * 0.62; const pend = fueFeder(26, 0.25);
    const kx = fueKurve([1250, 0], [1700, W * 0.1], [2300, W * 0.4], [3500, W + re - W + 60]); const ky = fueKurve([820, 0], [1150, -16], [1700, -64], [2300, -118], [3500, -230]); const bx = fueKurve([0, li], [800, x0], [1250, x0]); const flug = fueFeder(70, 0.8); let hx = x0; let vor = 0;
    return { weit: true, d: 3500, zu: 2500, bei: [[840, () => { haken(); impuls('light'); }], [1750, () => impuls('medium')]], bild: (t, dt) => {
      const l = fueWeich(t, 850, 1500); K.x = kx(t); K.y = ky(t); K.luft = l; K.rot = l * (-6 + 2.2 * Math.sin(t / 210) + 1.2 * Math.sin(t / 97)); const A = K.punkt(a0, H - 3); const v = dt ? (K.x - vor) / dt : 0; vor = K.x;
      const los = fueWeich(t, 1250, 1750); const w = pend.zu(-Math.min(0.5, v * 1.3), dt); const hang = [A[0] + Math.sin(w) * L, A[1] + Math.cos(w) * L]; const bod = bx(t) + K.x; hx = bod + 14 + (hang[0] - bod - 14) * los;
      const by = Math.min(H, hang[1] + g * 0.62); const luft = flug.zu(t > 1700 ? 1 : 0, dt); b.x = hx - 14 - 2 * luft + 8 * luft; b.y = H + (by - H) * Math.max(0, Math.min(1.05, luft)); b.schatten = 1 - Math.min(1, (H - b.y) / 20); b.rot = -w * 40 * luft; b.neig = 8 * los * (1 - luft);
      const fasst = fueWeich(t, 640, 860); const hand = [hx + 1, luft > 0.02 ? b.y - g * 0.62 : H - g * 0.5 - 8 * los]; const nah = [A[0], Math.min(A[1], H - g * 0.42)]; const h = [nah[0] + (hand[0] - nah[0]) * fueWeich(t, 860, 1250), nah[1] + (hand[1] - nah[1]) * fueWeich(t, 860, 1250)];
      b.hb = fasst > 0 ? [b.x + 5 + (h[0] - b.x - 5) * fasst, H - g * 0.3 + (h[1] - H + g * 0.3) * fasst] : null; b.ha = luft > 0.1 ? [h[0] - 1, h[1] + 5] : null; b.mund = luft; b.kopf = -10 * los; b.laenge = 1.35;
      if (luft > 0.05) { const z = Math.sin(t / 80) * 9 * luft; b.fa = [b.x - 5 + z, b.y - 1]; b.fb = [b.x + 4 - z, b.y - 1]; b.boden = b.x; } else { b.fa = b.fb = null; }
      s.setze(A, t > 860 ? h : A, (1 - los) * 10 + 2, fueWeich(t, 860, 960));
    } };
  },
  // Die Karte ist eine Tür: Bär zieht sie am Rand auf, schlüpft hinein, winkt und macht hinter sich zu
  tuer: ({ K, puppe, W, H, g, re, haken, impuls, teil, zeileZeigen }) => {
    const p = 1300; K.ox = 0; K.oy = H / 2; const raum = teil(W, H, `<div style="position:absolute;inset:0;border-radius:${getComputedStyle(K.d).borderRadius};background:linear-gradient(90deg,rgba(0,0,0,.42),rgba(0,0,0,.2))"></div>`, 'hinten');
    const b = puppe('seite', Math.min(g, H * 0.98)); const i = puppe('vorn', Math.min(g, H) * 0.96, 'innen'); b.r = -1; i.wende(0); i.r = 0;
    const max = Math.acos(Math.min(0.8, Math.max(0.25, 1 - 150 / W))) * 180 / Math.PI; const wi = fueKurve([760, 0], [880, 2], [1500, max], [2350, max], [2760, 0]); const f = fueFeder(420, 0.25); let zu = false; const DR = 1740;
    const rand = (w) => { const r = w * Math.PI / 180; const k = p / (p - W * Math.sin(r)); return W * Math.cos(r) * k; }; const offen = rand(max) + (W - rand(max)) * 0.5; const nach = g * 0.3;
    return { d: 3150, zu: 2900, bei: [[800, () => { haken(); impuls('light'); }], [2745, () => { impuls('medium'); f.stoss(90); }], [2900, () => { zu = true; zeileZeigen(); raum.weg(); }]], bild: (t, dt) => {
      const w = wi(t); const rx = rand(w); K.dreh3 = `perspective(${p}px) rotateY(${(-w).toFixed(2)}deg)`; K.y = f.zu(0, dt) * 0.4; K.deck = zu ? 0 : 1; raum.setze(0, 0, 0, zu ? 0 : 1);
      // Der Bär steht immer rechts vom Rand der Tür, schiebt sie vor sich her und ist dann schon in der Öffnung
      b.y = H; b.x = t < 760 ? fueKurve([0, re + 6], [700, W + nach], [760, W + nach])(t) : rx + nach + (offen - rx - nach) * fueWeich(t, 1480, DR); b.neig = 12 * fueWeich(t, 760, 900) * (1 - fueWeich(t, 1400, 1520));
      const f1 = fueWeich(t, 560, 760) * (1 - fueWeich(t, 1480, 1600)); b.hb = f1 ? [b.x - 5 + (rx - 3 - b.x + 5) * f1, b.y - g * 0.28 - g * 0.16 * f1] : null; b.ha = f1 ? [b.hb[0], b.hb[1] + 8] : null;
      // Umdrehen zum Betrachter: Seitenansicht wird schmal, Vorderansicht geht auf
      b.r = t > DR - 80 ? 0 : -1; b.deck = t < DR ? 1 : 0; i.deck = t >= DR && t < 2760 ? 1 : 0; i.r = t >= DR ? 1 : 0;
      i.y = H; i.x = t < 2350 ? offen : Math.max(offen, W - (W - rx) * 0.5); i.schatten = 0.6; i.boden = i.x; const wk = fueWeich(t, 1840, 1950) * (1 - fueWeich(t, 2200, 2320)); i.hb = wk ? [i.x + g * 0.24 + Math.sin(t / 75) * 6 * wk, i.y - g * (0.24 + 0.36 * wk)] : null; i.mund = wk; i.kopf = 7 * wk;
      const zieh = fueWeich(t, 2230, 2350); i.ha = zieh ? [i.x - g * 0.2 + (rx + 3 - i.x + g * 0.2) * zieh, i.y - g * 0.4] : null; i.laenge = 1.5 + zieh * 2;
    } };
  },
  // Die Karte wird zum Sprungbrett: zweimal wippen, Salto, eintauchen; das Brett schwingt nach
  sprungbrett: ({ K, puppe, W, H, g, li, haken, impuls, tropfen, boden }) => {
    const b = puppe('seite'); K.ox = 0; K.oy = 0; const u0 = W * 0.86; const dauer = Math.min(1300, 760 + W * 0.6); const bx = fueKurve([0, li], [dauer, u0]); const T = [dauer + 60, dauer + 400, dauer + 860, dauer + 1720]; const grad = 57 / u0; const brett = fueFeder(330, 0.12); const kY = fueKurve([T[3] + 60, 0], [T[3] + 190, -4], [T[3] + 560, H + 10]);
    return { d: T[3] + 640, zu: T[3] + 540, bei: [[T[0], () => boden(false)], [T[1], () => { impuls('light'); brett.stoss(330 * grad); }], [T[2], () => { haken(); impuls('medium'); brett.stoss(-560 * grad); }], [T[2] + 500, () => { b.ebene('hinten'); boden(true); }], [T[3] - 40, () => { impuls('medium'); tropfen(u0 - 6, 0); }]], bild: (t, dt) => {
      const auf = t < T[0] || (t > T[1] && t < T[2]); const last = t < T[0] ? 13 * fueWeich(bx(t), 0, u0) : t > T[1] && t < T[2] ? 24 * Math.sin(Math.min(1, (t - T[1]) / (T[2] - T[1])) * Math.PI) + 8 : 0; K.rot = brett.zu((auf ? last : 0) * grad, dt); K.y = kY(t); K.luft = 0.6 * fueWeich(bx(t), 0, u0) * (1 - fueWeich(t, T[3], T[3] + 200));
      const h = fueWurf(t, T[0], T[1], 34); b.x = bx(t); const pt = K.punkt(b.x, 0); b.schatten = 1;
      if (t < T[2]) { b.y = Math.min(pt[1], 200) - h; if (h) b.y = -h + 12 * (1 - h / 34); const hock = t > T[1] ? Math.sin((t - T[1]) / (T[2] - T[1]) * Math.PI) : fueWeich(t, dauer - 120, T[0] - 10) * (t < T[0] ? 1 : 0); b.hub = -11 * hock; b.neig = 9 * hock; if (t > dauer - 60) { const a = h ? 1 : 1 - hock * 1.5; b.ha = [b.x + 2, b.y - g * 0.45 - 24 * a]; b.hb = [b.x + 10, b.y - g * 0.45 - 24 * a]; b.fa = [b.x - 4, b.y]; b.fb = [b.x + 5, b.y]; b.boden = b.x; } b.schatten = 1 - h / 34; }
      else { const u = (t - T[2]) / (T[3] - T[2]); const dreh = fueKurve([0, 0], [0.18, 12], [0.62, 372], [1, 520])(u); const ho = -((g * 1.2 + 70) * 4 * u * (1 - u)) + u * u * (H * 0.3); const sx = b.x + 8 * Math.sin(u * 3); const mitte = [sx, ho - g * 0.42 - 4 + u * g * 0.6]; const r = dreh * Math.PI / 180; b.rot = dreh; b.x = mitte[0] - Math.sin(r) * g * 0.42; b.y = mitte[1] + Math.cos(r) * g * 0.42 + (u >= 1 ? 200 : 0); b.boden = b.x; b.schatten = 0;
        const eng = fueWeich(u, 0.12, 0.3) * (1 - fueWeich(u, 0.58, 0.75)); const c = Math.cos(r); const s = Math.sin(r); const P0 = (x, y) => [b.x + x * c - y * s, b.y + x * s + y * c]; b.hub = 0; b.neig = 18 * eng; b.fa = P0(9 * eng - 3, -13 * eng); b.fb = P0(11 * eng, -12 * eng); const st = 1 - eng; b.ha = P0(4 + 8 * eng, -g * (0.35 + 0.58 * st)); b.hb = P0(8 + 6 * eng, -g * (0.32 + 0.6 * st)); }
    } };
  },
  // Zwei Hüftschwünge und ein großer: jeder Stoß schiebt die Karte ein Stück weiter, Reibung bremst sie
  huefte: ({ K, puppe, W, H, g, li, re, haken, impuls, staub }) => {
    const b = puppe('seite'); const T = [760, 1330, 2000]; const hint = g * 0.215; const weg = (t) => { let x = 0; if (t > T[0]) x += 46 * (1 - Math.exp(-(t - T[0]) / 130)); if (t > T[1]) x += 66 * (1 - Math.exp(-(t - T[1]) / 140)); if (t > T[2]) { const u = t - T[2]; x += (re + 40) * (1 - Math.exp(-u / 420)) * 1.12; } return x; };
    const c = T.map((t) => weg(t) - hint); const bx = fueKurve([0, li], [430, c[0] - 26], [610, c[0] - 30], [T[0], c[0]], [T[0] + 110, c[0] + 12], [T[1] - 260, c[1] - 20], [T[1] - 130, c[1] - 22], [T[1], c[1]], [T[1] + 110, c[1] + 14], [T[2] - 320, c[2] - 34], [T[2] - 150, c[2] - 38], [T[2], c[2]], [T[2] + 160, c[2] + 24], [2700, c[2] + 20], [3700, li]); const w = fueFeder(300, 0.2);
    return { weit: true, d: 3700, zu: 2780, bei: [[T[0], () => { haken(); impuls('light'); w.stoss(26); staub(4, H, 4); }], [T[1], () => { impuls('light'); w.stoss(36); staub(50, H, 4); }], [T[2], () => { impuls('medium'); w.stoss(60); staub(116, H, 9); }]], bild: (t, dt) => {
      K.x = weg(t); K.ox = 0; K.oy = H; K.rot = w.zu(0, dt) * 0.32; K.luft = 0.35 * fueWeich(t, T[0], T[0] + 100); b.x = bx(t); b.y = H; b.r = t < 380 ? 1 : -1;
      const nah = Math.max(...T.map((x) => Math.exp(-(((t - x + 15) / 75) ** 2)))); const aus = Math.max(...T.map((x) => Math.exp(-(((t - x + 170) / 85) ** 2)))); b.neig = 17 * nah + 9 * aus; b.hub = -7 * aus; b.kopf = -12 * aus; const arme = fueWeich(t, 430, 560) * (1 - fueWeich(t, 2700, 2850)); b.mund = fueWeich(t, 2050, 2200) * (1 - fueWeich(t, 2900, 3000));
      if (arme > 0) { const klopf = fueWeich(t, 2180, 2280) * (1 - fueWeich(t, 2620, 2720)); const k = Math.sin(t / 55) * 5 * klopf; const y = H - g * 0.42; const vx = b.x + b.r * (g * (0.16 + 0.12 * nah + 0.06 * klopf)); b.ha = [vx, y - 14 * nah - 4 * klopf + k]; b.hb = [vx - 2 * b.r, y + 3 - 14 * nah - 4 * klopf - k]; } else b.ha = b.hb = null;
    } };
  },
  // Tauziehen: links beißt die Gans in die Karte, rechts hält der Bär dagegen, bis sie loslässt
  tauziehen: ({ K, puppe, W, H, X0, g, li, re, haken, impuls, teil, hupe, staub }) => {
    const b = puppe('seite'); b.r = -1; const G = 74; const ga = teil(G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')); ga.e.classList.add('fgans'); const hals = ga.e.querySelector('.hals'); const L = 2500;
    const zug = fueKurve([800, 0], [1010, 12], [1260, -13], [1560, 20], [1850, -20], [2200, 16], [L, -9], [L + 130, 16], [L + 900, re + 90]); const gx0 = X0 < 40 ? 34 : 64; const bh = W - 28; let vor = 0; const lehn = fueFeder(120, 0.5); const wipp = fueFeder(260, 0.25);
    return { d: 3500, zu: 3200, bei: [[800, () => { haken(); impuls('light'); wipp.stoss(12); }], [1260, () => impuls('light')], [1560, () => impuls('light')], [1850, () => impuls('light')], [L, () => { hupe(gx0 + 34, H - G - 6); impuls('medium'); wipp.stoss(-30); }], [L + 330, () => staub(W - 10, H, 8)]], bild: (t, dt) => {
      K.x = zug(t); const v = dt ? (K.x - vor) / dt : 0; vor = K.x; K.ox = W / 2; K.rot = wipp.zu(0, dt) * 0.12 + (t < L && t > 800 ? Math.sin(t / 45) * 0.12 : 0); K.luft = fueWeich(t, 820, 1000);
      const an = fueWeich(t, 0, 800); const hand = K.punkt(bh, H * 0.42); const los = Math.max(0, t - L - 130); const xb = hand[0] + g * 0.2; b.x = fueKurve([0, re], [760, bh + g * 0.2])(t) * (t < 800 ? 1 : 0) + (t >= 800 ? xb : 0); b.y = H; const greift = fueWeich(t, 620, 790); b.neig = lehn.zu(greift * (t < L ? -14 - v * 70 : -30), dt); b.kopf = 8 * greift;
      b.hb = greift ? [b.x - 6 + (hand[0] - b.x + 6) * greift, H - g * 0.28 + (hand[1] - H + g * 0.28) * greift] : null; b.ha = greift ? [b.hb[0] - 1, b.hb[1] + 9] : null; if (los > 0) { const u = Math.min(1, los / 620); b.rot = 150 * u * u + 30 * u; b.y = H - fueWurf(los, 0, 620, 22) - g * 0.32 * Math.sin(Math.min(180, b.rot) * Math.PI / 180); b.mund = 1; b.hb = b.ha = null; }
      // Gans: Schnabelspitze (90 %, 18 %) am linken Rand der Karte
      const biss = K.punkt(gx0 + 6, H * 0.36); const beisst = t < L; const gx = beisst ? li - 26 + (biss[0] - G * 0.8 - li + 26) * an : fueKurve([L, zug(L) + gx0 + 6 - G * 0.8], [L + 160, -G * 0.62], [L + 420, -G * 0.6], [L + 1000, li - G])(t); ga.setze(gx, H - G * 0.93, beisst ? -v * 12 : 0, 1); const watschelt = t < 780 || t > L + 430 || Math.abs(v) > 0.03; ga.e.classList.toggle('watschel', watschelt); ga.e.classList.toggle('links', t > L + 430); ga.e.classList.toggle('flatter', t > 1500 && t < L + 300);
      hals.style.transform = `rotate(${(beisst ? 22 * fueWeich(t, 600, 800) - v * 40 : 22 * (1 - fueWeich(t, L, L + 140)) - 10 * fueWeich(t, L, L + 140)).toFixed(1)}deg)`;
    } };
  },
  // Zwei Seile kommen herunter, die Karte wird zur Schaukel und verschwindet nach oben
  schaukel: ({ K, puppe, W, H, g, Y0, haken, impuls, schnur }) => {
    const b = puppe('vorn'); const m = W / 2; const n = g * 0.52; const s1 = schnur('#a0602e', 3); const s2 = schnur('#a0602e', 3); const L = Math.max(240, Y0 + 40); K.ox = m; K.oy = -L; const f = fueFeder(200, 0.35); const ende = Y0 + H + g + 60;
    const seil = fueKurve([0, -L], [420, 0]); const bY = fueKurve([260, -Y0 - 60], [900, 3]); const hoch = fueKurve([1150, 0], [1330, -10], [2500, -26], [2750, -22], [3500, -ende]); const amp = fueKurve([1100, 0], [1700, 3.6], [2300, 5.4], [2900, 3], [3400, 0]); const bein = fueFeder(60, 0.25);
    return { d: 3500, zu: 3080, bei: [[895, () => { haken(); impuls('medium'); f.stoss(150); }], [1160, () => impuls('light')], [2760, () => impuls('light')]], bild: (t, dt) => {
      const w = amp(t) * 240 / L * Math.sin((t - 1100) / 205); K.rot = w; K.y = hoch(t) + f.zu(0, dt); K.luft = fueWeich(t, 1150, 1400); const y = Math.min(0, seil(t)); const ob = (u) => K.punkt(m + u, -L); const un = (u) => { const p = K.punkt(m + u, y); return p; }; s1.setze(ob(-n), un(-n), 0, 1); s2.setze(ob(n), un(n), 0, 1);
      const da = bY(t); const p = K.punkt(m, da); b.x = p[0]; b.y = p[1]; b.rot = w; b.boden = b.x; b.schatten = 0; const sitz = fueWeich(t, 820, 930); const sw = bein.zu(-w * 1.6 * L / 240, dt);
      b.ha = K.punkt(m - n, da - g * 0.42); b.hb = K.punkt(m + n, da - g * 0.42); b.laenge = 1.3; b.fa = K.punkt(m - 8 + sw * sitz, da + 1 + 12 * sitz); b.fb = K.punkt(m + 8 + sw * sitz, da + 1 + 12 * sitz); b.kopf = -w * 0.9 * L / 240; b.mund = fueWeich(t, 1300, 1500); b.stauch = 1 - Math.max(-0.08, Math.min(0.13, f.x / 50));
    } };
  },
  // Wippe: der zweite Bär landet auf dem hohen Ende, der erste fliegt im Salto zu ihm, dann rutscht alles ab
  wippe: ({ K, puppe, W, H, g, li, re, Y0, haken, impuls, teil, staub }) => {
    const a = puppe('seite'); const b = puppe('seite'); b.r = -1; const ho = 15; const keil = teil(44, ho + 3, '<svg viewBox="0 0 44 18" style="display:block;width:100%;height:100%"><path d="M22 0L44 18H0Z" fill="#a0602e"/><path d="M22 0L44 18H34Z" fill="#7b4218"/></svg>', 'hinten'); const q = Math.min(W * 0.4, 230); const m = W / 2; K.ox = m; K.oy = H; const ua = m - q; const ub = m + q; const grad = Math.asin(Math.min(0.2, ho / q)) * 180 / Math.PI;
    const ax = fueKurve([0, li], [Math.min(900, 420 + W * 0.3), ua]); const TB = 1500; const TA = 2380; const w = fueFeder(110, 0.42); const kip = fueFeder(30, 0.9); const ab = fueKurve([TA + 40, 0], [TA + 260, 14], [TA + 960, W + re - W + 60]); let flug = null;
    return { d: TA + 1000, zu: TA + 800, bei: [[620, () => { haken(); impuls('light'); }], [TB, () => { impuls('medium'); w.stoss(95); staub(ub, 0, 5); }], [TA, () => { impuls('medium'); w.stoss(30); staub(ub - 22, 4, 7); }]], bild: (t, dt) => {
      const hb = fueWeich(t, 300, 640) ; K.y = -ho * hb * (1 - fueWeich(t, TA + 100, TA + 500)); keil.setze(m - 22, H - (ho + 2) * hb + (ho + 6) * fueWeich(t, TA + 150, TA + 400), 0, hb * (1 - fueWeich(t, TA + 200, TA + 380))); const ziel = t < TB ? -grad * fueWeich(t, 420, 900) : grad; K.rot = w.zu(ziel, dt) + kip.zu(t > TA ? 5 : 0, dt); K.luft = hb; const s = ab(t); const r = K.rot * Math.PI / 180; K.x = s * Math.cos(r); K.y += s * Math.sin(r) * 0.6;
      if (t < TB + 40) { const p = K.punkt(ax(t), 0); a.x = p[0]; a.y = p[1]; a.rot = K.rot * fueWeich(t, 700, 900); const guck = fueWeich(t, 950, 1150); a.kopf = -22 * guck; a.hub = -5 * fueWeich(t, 1350, TB); flug = [a.x, a.y]; }
      else { const u = Math.min(1, (t - TB - 40) / (TA - TB - 40)); const z = K.punkt(ub - g * 0.5, 0); const px = flug[0] + (z[0] - flug[0]) * u; const py = flug[1] + (z[1] - flug[1]) * u - 4 * Math.min(120, Y0 * 0.6 + 40) * u * (1 - u); const d = u < 1 ? 360 * fueWeich(u, 0.08, 0.92) : 0; const c = d * Math.PI / 180; a.x = px - Math.sin(c) * g * 0.4; a.y = py - g * 0.4 + Math.cos(c) * g * 0.4; a.rot = d + (u >= 1 ? K.rot : 0); a.kopf = 0; a.mund = 1; a.schatten = u >= 1 ? 1 : 0; a.boden = a.x; const L = u < 1; const P0 = (x, y) => { const e = a.rot * Math.PI / 180; return [a.x + x * Math.cos(e) - y * Math.sin(e), a.y + x * Math.sin(e) + y * Math.cos(e)]; }; const st = Math.sin(Math.min(1, u) * Math.PI); a.fa = P0(-6 + 2 * st, -9 * st); a.fb = P0(7, -11 * st); a.ha = P0(-10, -g * (0.5 + 0.2 * st)); a.hb = P0(18, -g * (0.5 + 0.2 * st)); a.hub = L ? 0 : -9 * Math.exp(-(t - TA) / 160) - 6; }
      const fall = Math.max(0, 1 - (t - 1050) / (TB - 1050)); const p = K.punkt(ub, 0); b.x = p[0]; b.y = t < TB ? -ho * 2 - (Y0 + g) * (1 - (1 - fall) ** 2) * (t < 1050 ? 3 : 1) : p[1]; b.boden = b.x; b.schatten = t < TB ? 0 : 1; b.rot = t < TB ? 0 : K.rot; const la = t < TB ? 0 : Math.exp(-(t - TB) / 170); b.hub = -14 * la - (t > TA ? 6 : 0); b.stauch = 1 - 0.12 * la; const arm = t < TB ? 1 : la; b.ha = arm > 0.05 || t > TA ? [b.x + 14, b.y - g * (0.42 + 0.25 * arm)] : null; b.hb = arm > 0.05 || t > TA ? [b.x - 16, b.y - g * (0.42 + 0.25 * arm)] : null; b.mund = t > TB + 250 ? 1 : 0; b.kopf = t > TB + 100 && t < TA ? -14 : 0;
    } };
  },
  // Stempel aufs Kästchen, dann stampft der Bär die Karte Hüpfer für Hüpfer in die Liste
  stempel: ({ K, puppe, W, H, g, li, cb, haken, impuls, teil, staub, boden, ring }) => {
    const b = puppe('seite'); const st = teil(30, 34, FUE_STEMPEL); const x = cb[0] + g * 0.62; boden(true); const sq = fueFeder(420, 0.28); const T = [900, 1700, 2140, 2560]; const kY = fueKurve([T[1], 0], [T[1] + 90, H * 0.3], [T[2], H * 0.3], [T[2] + 90, H * 0.64], [T[3], H * 0.64], [T[3] + 100, H + 3]);
    const mx = x + 12; const bx = fueKurve([0, li], [560, x], [1330, x], [T[1], mx], [2860, mx], [3700, mx + Math.min(W * 0.7, 280)]);
    return { d: 3650, zu: 2900, bei: [[T[0], () => { haken(); impuls('medium'); sq.stoss(120); ring(cb[0], cb[1]); }], ...T.slice(1).map((z, i) => [z, () => { impuls(i === 2 ? 'medium' : 'light'); staub(mx, [0, H * 0.3, H * 0.64][i], 5); }]), [T[3] + 120, () => { boden(false); }]], bild: (t, dt) => {
      K.y = kY(t) + sq.zu(0, dt) * 0.35; K.deck = t > T[3] + 100 ? 0 : 1; b.x = bx(t); b.r = t > 480 && t < 1380 ? -1 : 1; const hop = fueWurf(t, 1360, T[1], 34) + fueWurf(t, T[1] + 110, T[2], 30) + fueWurf(t, T[2] + 110, T[3], 34); const fl = hop > 0.5;
      b.y = t < 1360 ? H : t < T[1] ? H * (1 - fueWeich(t, 1360, T[1])) - hop : Math.min(H, K.y) - hop; if (t > T[1] && t < T[3]) b.y = kY(t) - hop; b.schatten = fl ? 0.3 : 1; b.boden = t > 1330 && t < 2860 ? b.x : 0;
      const land = Math.max(...T.slice(1).map((z) => (t > z ? Math.exp(-(t - z) / 70) : 0))); const hol = fueWeich(t, 1230, 1350) * (1 - fueWeich(t, 1350, 1400)); b.hub = -15 * land - 10 * hol; b.stauch = 1 - 0.1 * land; b.neig = 0;
      const hebt = fueKurve([430, 0], [700, 1], [800, 1.06], [T[0], -0.05], [1080, 0], [1200, 0.25])(t); const da = 1 - fueWeich(t, 1200, 1330); if (da > 0) { const hx = cb[0] + (1 - Math.min(1, fueWeich(t, 400, 700))) * (b.x + 14 - cb[0]) + hebt * 9; const hy = cb[1] - 26 - hebt * 34; b.laenge = 2; b.hb = [hx, hy]; b.ha = [hx + 2, hy + 4]; b.neig = 12 * (1 - Math.min(1, Math.abs(hebt))) * fueWeich(t, 800, T[0]) * da - 8 * hebt * fueWeich(t, 480, 700); st.setze(hx - 15, hy - 5, hebt * 14, da); } else { b.laenge = 1.2; st.setze(0, 0, 0, 0); const h = hop / 34; if (t < 2760) { b.ha = [b.x - 13, b.y - g * (0.36 + 0.3 * h)]; b.hb = [b.x + 18, b.y - g * (0.36 + 0.3 * h)]; } else b.ha = b.hb = null; }
      if (fl) { b.fa = [b.x - 5, b.y - 3]; b.fb = [b.x + 6, b.y - 3]; } else b.fa = b.fb = null; b.mund = fueWeich(t, 2620, 2750) * (1 - fueWeich(t, 3300, 3500));
    } };
  },
  // Garagentor: der Bär stemmt die Karte von hinten auf, klopft sich die Pfoten ab und geht
  garage: ({ K, puppe, W, H, g, li, re, haken, impuls }) => {
    const b = puppe('vorn', Math.min(g, H)); b.ebene('hinten'); const x = W * 0.55; const p = 520; K.oy = 0; const wi = fueKurve([600, 0], [800, 9], [980, 6], [1240, 26], [1420, 22], [1900, 90]); const f = fueFeder(200, 0.3); const aus = fueKurve([2650, x], [3700, x + Math.min(re - x, 260)]);
    return { d: 3650, zu: 2500, bei: [[640, () => { haken(); impuls('light'); }], [980, () => impuls('light')], [1430, () => impuls('medium')], [1880, () => { impuls('light'); f.stoss(30); }]], bild: (t, dt) => {
      const w = wi(t); const r = w * Math.PI / 180; const k = p / (p - H * Math.sin(r)); const uy = H * Math.cos(r) * k; K.ox = x; K.dreh3 = `perspective(${p}px) rotateX(${w.toFixed(2)}deg)`; K.deck = 1 - fueWeich(w, 84, 90); K.y = f.zu(0, dt) * 0.2; K.luft = fueWeich(t, 700, 1000) * 0.6;
      const kraft = fueKurve([500, 0], [800, 1], [980, 0.5], [1240, 1], [1420, 0.7], [1900, 0])(t); b.x = aus(t); b.y = H; b.hub = -9 * kraft; b.kopf = Math.sin(t / 40) * 1.6 * kraft; b.stauch = 1 - 0.05 * kraft; b.schatten = fueWeich(t, 1400, 1800);
      const hoch = 1 - fueWeich(t, 1960, 2160); const kl = fueWeich(t, 2100, 2200) * (1 - fueWeich(t, 2560, 2650)); const s = Math.sin(t / 55) * 5; b.laenge = 1.5; const hy = Math.max(uy, H - g * 0.86) * hoch + (H - g * 0.3) * (1 - hoch); const hw = g * (0.27 * hoch + 0.1 * (1 - hoch));
      if (t < 2600) { b.ha = [b.x - hw, hy + 2 * hoch + s * kl]; b.hb = [b.x + hw, hy + 2 * hoch - s * kl]; } else b.ha = b.hb = null; b.mund = fueWeich(t, 1950, 2100) * (1 - fueWeich(t, 3000, 3200));
      if (t > 1750) b.ebene('vorn');
    } };
  },
  // Laufband: der Bär will über die Karte laufen, doch sie läuft unter ihm weg, bis sie zu Ende ist
  laufband: ({ K, puppe, W, H, g, li, re, haken, impuls, staub }) => {
    const b = puppe('seite'); const x = W * 0.56; const v0 = 760; const ende = 2650; const bx = fueKurve([0, li], [v0, x - 14], [1300, x + 6], [1900, x - 5], [2350, x + 9], [ende, x + 13], [3150, x + 16], [3950, Math.min(re, x + 230)]); const kx = fueKurve([v0 - 60, 0], [1300, -W * 0.12], [2300, -W * 0.44], [ende, -W + x + 4], [3200, -W + li * 1.2]); const f = fueFeder(230, 0.3); const kip = fueFeder(130, 0.35); const land = ende + 210;
    return { weit: true, d: 3900, zu: 3000, bei: [[v0, () => { haken(); impuls('light'); f.stoss(60); }], [ende, () => { impuls('light'); kip.stoss(-60); }], [land, () => { impuls('medium'); staub(x + 13, H, 6); }]], bild: (t, dt) => {
      K.x = kx(t); const tr = Math.sin(t / 62) * 0.8 * fueWeich(t, v0, 1100) * (t < ende ? 1 : 0); K.y = f.zu(t > v0 && t < ende ? 2 : 0, dt) + tr; K.ox = 0; K.rot = kip.zu(0, dt) * 0.12; K.luft = fueWeich(t, v0, 1000) * 0.7; b.x = bx(t); b.boden = t < ende ? K.x : kx(ende);
      const fl = Math.min(1, Math.max(0, (t - ende) / (land - ende))); b.y = t < ende ? Math.max(0, K.y) : fl * fl * H; const la = t > land ? Math.exp(-(t - land) / 110) : 0; b.hub = -16 * la; b.stauch = 1 - 0.13 * la; const eil = fueWeich(t, 1800, 2300) * (1 - fueWeich(t, ende, land)); b.neig = 5 * eil; b.kopf = 20 * fueWeich(t, 1750, 2000) * (1 - fueWeich(t, ende - 60, ende + 60)) - 14 * Math.exp(-(((t - 3000) / 120) ** 2)); b.mund = fueWeich(t, 2350, 2500) * (1 - fueWeich(t, 3000, 3200));
      if (fl > 0 && fl < 1) { const z = Math.sin(t / 28) * 9; b.ha = [b.x - 12, b.y - g * 0.72 + z]; b.hb = [b.x + 16, b.y - g * 0.72 - z]; b.fa = [b.x - 8, b.y - 4]; b.fb = [b.x + 8, b.y - 7]; } else b.ha = b.hb = b.fa = b.fb = null;
    } };
  },
};
