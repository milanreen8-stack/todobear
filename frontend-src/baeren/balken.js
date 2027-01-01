// Balken-Bären in „Mein Tag“: ein Bär bringt den Fortschrittsbalken zum neuen Stand (schiebt, zieht, pumpt, malt …). Kommen aus dem
// Abhak-Zähler (fue-baer-ab), daher keine eigene Häufigkeit. Der Motor des Balkens hält an (fo.halt), die Szene setzt
// fo.zeige Bild für Bild und lässt die Zahl erst am Ende umspringen. Nach dem Ende oder einem Abbruch übernimmt wieder
// die Feder des Balkens und läuft von dort zum echten Stand.
const FUE_BALKEN_ARTEN = ['schieben', 'ziehen', 'huepfen', 'surfen', 'pumpen', 'magnet', 'gespann', 'streichen'];
const FUE_SURFBRETT = '<svg viewBox="0 0 50 10" style="display:block;width:100%;height:100%;overflow:visible"><path d="M1 3Q10 8 25 8Q42 8 49 1Q40 4 25 4Q10 4 1 3Z" fill="#ff8a65" stroke="#ff8a65" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 5.4Q25 8 43 4.6" stroke="#fff3d6" stroke-width="1.5" fill="none"/></svg>';
const FUE_PUMPE = '<svg viewBox="0 0 24 34" style="display:block;width:100%;height:100%;overflow:visible"><path d="M18 27Q28 27 25 9" stroke="#5d5f67" stroke-width="2.6" fill="none" stroke-linecap="round"/><rect x="6" y="8" width="12" height="23" rx="3" fill="#ff5449"/><rect x="8.5" y="11" width="2.5" height="15" rx="1.2" fill="#fff" opacity=".45"/><rect x="1" y="30" width="22" height="4" rx="2" fill="#5d5f67"/></svg>';
const FUE_KOLBEN = '<svg viewBox="0 0 24 30" style="display:block;width:100%;height:100%;overflow:visible"><path d="M12 3V30" stroke="#9aa0ad" stroke-width="3"/><path d="M3 3H21" stroke="#5d5f67" stroke-width="4.6" stroke-linecap="round"/></svg>';
const FUE_MAGNET = '<svg viewBox="0 0 30 26" style="display:block;width:100%;height:100%;overflow:visible"><path d="M8 4H17A9 9 0 0 1 17 22H8" stroke="#ff5449" stroke-width="7" fill="none"/><path d="M2.5 4H8.5M2.5 22H8.5" stroke="#c4c6d0" stroke-width="7"/></svg>';
const FUE_FARBROLLE = '<svg viewBox="0 0 12 24" style="display:block;width:100%;height:100%"><rect x="1" y="1" width="10" height="22" rx="4" fill="var(--m-bal,#8fb8ff)"/><rect x="3" y="3.5" width="2" height="17" rx="1" fill="#fff" opacity=".45"/></svg>';
/** fo: Balken aus fueFortschritt (bausteine/fortschritt.js). Koordinaten: (0, 0) links oben am Balken, Mitte der Welle bei y = 10 */
const fueBaerBalken = (wurzel, fo, art, erwartet) => {
  const S = fueSzene(wurzel); const b = S.b; const r = fo.svg.getBoundingClientRect(); const W = r.width; const g = art === 'huepfen' || art === 'surfen' ? 48 : 56;
  const A = fueAufbau(S, { X0: r.left - b._o.x, Y0: r.top - b._o.y, W, H: 20, g }, false); A.name = art; const { puppe, li, re, staub, impuls, feder, schnur, arme, salto, sitzt, ding, gans, kruemel, hupe } = A.o; const w = fueWeich;
  const alt = fo.zeige; fo.halt = true; const fliessen = () => fueFortFliessen(fo, 900);
  const zahl = () => { if (fo.textNach) { const f = fo.textNach; fo.textNach = null; f(); } };
  const frei = () => { if (!fo.halt) return; fo.halt = false; fo.delle = null; fueFortFliessen(fo, 1200); zahl(); fo.start(); };
  S.beiAbbruch.push(frei); fo.start();
  const zz = () => (Math.abs(fo.ziel - alt) > 1e-4 ? fo.ziel : erwartet); const spitze = (z) => Math.max(0, Math.min(1, z)) * W - 2;
  let a = alt; let zl = alt; let dauer = 0; const einmal = {}; const nur = (k, f) => { if (!einmal[k]) { einmal[k] = true; f(); } };
  /** Zeit seit t0; beim ersten Mal wird der Schub vom jetzigen zum neuen Stand festgelegt */
  const schub = (t, t0, grund, je) => { if (t < t0) return 0; nur('schub', () => { a = fo.zeige; zl = Math.max(a, zz()); dauer = zl - a > 0.004 ? grund + je * (zl - a) : 1; }); fliessen(); const u = Math.min(1, (t - t0) / dauer); fo.zeige = a + (zl - a) * w(u, 0, 1); return u; };
  /** Legt a und zl ohne eigene Bewegung fest, für Szenen, die die Spitze selbst führen */
  const ziele = () => nur('schub', () => { a = fo.zeige; zl = Math.max(a, zz()); });
  const b1 = puppe('seite', art === 'gespann' ? 42 : g); const seil = art === 'ziehen' ? schnur('#b9773f', 2.3, 'vorn') : null; const boden = 10 + g * 0.45;
  const SZ = {
    // Gegen die Spitze stemmen: erst rutschen die Füße durch, dann läuft der Balken
    schieben: (t) => {
      const weg = spitze(alt) - g * 0.3; const T0 = Math.max(700, Math.min(1500, (weg - li) * 3.4)); const T1 = T0 + 620; const u = schub(t, T1, 520, 1500); const T2 = T1 + (dauer || 1e6); const halt = w(t, T0 - 130, T0) * (1 - w(t, T2 + 30, T2 + 190)); const x = spitze(fo.zeige) - g * 0.27; const ab = T2 + 760;
      b1.y = boden; b1.x = t < T0 ? li + (x - li) * fueKurve([0, 0], [T0 * 0.75, 0.88], [T0, 1])(t) : t > ab ? x + (li - x) * w(t, ab, ab + 1100) : x; b1.r = t > ab - 60 ? -1 : 1; const st = t > T0 && t < T1; if (t > T0) fliessen(); b1.boden = t > T0 && t < ab ? -170 * w(t, T0 + 60, T1) : 0; if (t >= ab) b1.boden = 0; nur('x', () => {}); if (st && !einmal.s) nur('s', () => { impuls('medium'); staub(x - 8, boden, 5); }); b1.neig = 15 * halt; b1.hub = -4 * halt; b1.kopf = -9 * halt; const sp = [spitze(fo.zeige) + 1, 10]; b1.ha = [sp[0], sp[1] - 4]; b1.hb = [sp[0], sp[1] + 4]; b1.wa = b1.wb = halt;
      if (u >= 1) { nur('z', () => { impuls('light'); zahl(); }); if (t > T2 + 200) arme(b1, 0.9, w(t, T2 + 200, T2 + 310) * (1 - w(t, ab - 130, ab - 30)), Math.sin(t / 60) * 3); b1.hub += fueWurf(t, T2 + 260, T2 + 460, 9); b1.mund = w(t, T2 + 200, T2 + 300) * (1 - w(t, ab, ab + 200)); } if (t > ab) frei(); return t < ab + 1100;
    },
    // Seil über die Schulter, ziehen, und am Ende plumpst er auf den Hosenboden
    ziehen: (t, dt) => {
      const L = 46; const s0 = spitze(alt); const T0 = Math.max(650, Math.min(1400, (re - s0) * 3)); const T1 = T0 + 720; const u = schub(t, T1, 560, 1500); const T2 = T1 + (dauer || 1e6); const sp = spitze(fo.zeige) + 1; const steht = sp + L; const zug = w(t, T0 + 330, T1); const pl = w(t, T2 + 20, T2 + 260) * (1 - w(t, T2 + 760, T2 + 980)); const ab = T2 + 1000;
      b1.y = boden; const nah = sp + g * 0.32; b1.x = t < T0 ? re + (nah - re) * fueKurve([0, 0], [T0 * 0.75, 0.88], [T0, 1])(t) : t < ab ? nah + (steht + 4 * w(t, T2, T2 + 200) - nah) * w(t, T0 + 200, T1 - 150) : steht + 4 + (re - steht) * w(t, ab, ab + 1000); b1.r = t < T0 + 190 ? -1 : 1; if (t > T1 - 200) fliessen(); b1.boden = t > T1 - 160 && t < T1 ? -40 * w(t, T1 - 160, T1) : t >= T1 && t < ab ? -40 : 0; if (t >= ab) b1.boden = 0;
      const ziehend = zug * (1 - w(t, T2, T2 + 80)); b1.neig = 21 * ziehend - 8 * pl; b1.kopf = -10 * ziehend; b1.hub = -4 * ziehend - 15 * pl; b1.wf = pl; b1.fa = b1.ort(g * 0.28, -2); b1.fb = b1.ort(g * 0.33, -2); const gr = w(t, T0 - 150, T0); const vorn = t > T0 + 190; b1.ha = vorn ? b1.ort(g * 0.17, -g * 0.42) : [sp, 9]; b1.hb = vorn ? b1.ort(g * 0.2, -g * 0.46) : [sp + 1, 12]; b1.wa = b1.wb = gr * (1 - w(t, T2 + 10, T2 + 100)) * (vorn ? w(t, T0 + 190, T0 + 320) * 0.6 + 0.4 : 1);
      const lose = w(t, T2, T2 + 220); seil.setze([sp, 10], vorn ? b1.ort(g * 0.02, -g * 0.52) : [sp + 4, 10], 12 * (1 - zug) + 14 * lose, w(t, T0, T0 + 120) * (1 - w(t, T2 + 700, T2 + 900))); if (u >= 1) nur('z', () => { impuls('light'); zahl(); }); if (t > T2 + 200) nur('p', () => { impuls('medium'); staub(steht, boden, 7); }); b1.mund = pl; if (t > T2 + 700) frei(); void dt; return t < ab + 1000;
    },
    // Trampolin auf der Spitze: jeder Hüpfer drückt sie ein Stück weiter
    huepfen: (t, dt) => {
      const T = [560, 1130, 1700, 2270]; const hoch = [40, 46, 60]; nur('f', () => { b1.f = feder(300, 0.26); b1.st = []; }); T.forEach((x, i) => { if (t >= x) nur('t' + i, () => { fliessen(); impuls(i === 3 ? 'medium' : 'light'); b1.f.stoss(150); if (!i) { a = fo.zeige; zl = Math.max(a, zz()); } b1.st.push(x); }); });
      const de = Math.max(-2, b1.f.zu(0, dt)); let z = alt; if (t >= T[0]) z = a; for (let i = 1; i < 4; i++) z += t >= T[i] ? (zl - a) / 3 * w(t, T[i], T[i] + 240) : 0; if (t >= T[0]) { fliessen(); fo.zeige = z; } const x = spitze(fo.zeige) - 6; const Te = T[3] + 170; const n = b1.st.length; const l = n ? t - T[n - 1] : 9e9; const hock = Math.exp(-l / 85) * (n ? 1 : 0); let y; const platt = 7.5 + Math.max(0, de) * 0.55; let luft = 0; let xx = x;
      if (t < T[0]) { const u = t / T[0]; y = 7.5 - 130 * (1 - u) ** 2 * (u < 1 ? 1 : 0) - 0; luft = 1; } else if (n < 4) { const u = Math.max(0, (l - 110) / (T[n] - T[n - 1] - 110)); y = platt * (1 - u) + 7.5 * u - fueWurf(u, 0, 1, hoch[n - 1]); luft = Math.sin(u * Math.PI); xx = x; } else { y = platt; const u = Math.max(0, (t - Te - 620) / 620); if (u > 0) { xx = x + 60 * u; y = 7.5 - fueWurf(u, 0, 1.15, 46) + 100 * u * u; luft = 1; } b1.deck = 1 - w(u, 0.55, 1); }
      b1.x = xx; b1.y = y; b1.boden = xx; fo.delle = luft < 0.2 && t >= T[0] && t < Te + 600 ? { x: xx, t: Math.max(0, de) * 0.55 + 1.5 } : null; b1.hub = -15 * hock; b1.stauch = 1 - 0.13 * hock; b1.schatten = 0; if (n === 3 && luft > 0.05) { const u = Math.max(0, (l - 110) / (T[3] - T[2] - 110)); salto(b1, xx, y - g * 0.42, 360 * w(u, 0.1, 0.88), w(u, 0.05, 0.25) * (1 - w(u, 0.72, 0.95))); b1.stauch = 1; b1.hub = 0; } else { b1.rot = 0; b1.neig = 0; const j = t > Te ? 1 - w(t, Te + 500, Te + 620) : 0; arme(b1, 0.9, Math.max(luft, j), Math.sin(t / 50) * 3); b1.wf = 1; b1.fa = b1.ort(-6 - 3 * luft, -2 * luft); b1.fb = b1.ort(7 + 3 * luft, -5 * luft); } b1.mund = n ? 1 : w(t, 200, 400);
      if (t > Te) nur('z', () => { zahl(); if (zl >= 0.999) impuls('success'); }); if (t > Te + 600) { fo.delle = null; frei(); } return t < Te + 1240;
    },
    // Auf der Welle nach vorn surfen: das Brett nimmt die Spitze mit
    surfen: (t) => {
      nur('f', () => { b1.br = ding(50, 10, FUE_SURFBRETT, 25, 4, 'mitte'); b1.sp = 0; }); if (t > 420) ziele();
      const z = einmal.schub ? zl : Math.max(alt, zz()); const X1 = spitze(z) - 10; const D = 1500 + 900 * (X1 - li) / W; const Te = 120 + D; const s = w(t, 120, Te); const x = li + (X1 - li) * s; const v = Math.sin(Math.min(1, Math.max(0, (t - 120) / D)) * Math.PI);
      fliessen(); if (t > 420 && t < Te + 900) fo.zeige = Math.max(a, Math.min(zl, t >= Te ? zl : (x + 12) / W));
      const ab = Te + 560; const u = Math.max(0, (t - ab) / 680); const y = 8 + Math.sin(t / 130) * 1.6; const nick = -9 * v + Math.sin(t / 190) * 3 * v - 15 * w(t, Te - 260, Te) * (1 - w(t, Te, Te + 260)); fo.delle = u > 0 ? null : { x, t: 2 };
      b1.br.setze(x + 70 * u, y - fueWurf(u, 0, 1.2, 34) + 70 * u * u, nick + 500 * u, 1 - w(u, 0.55, 1)); b1.schatten = 0;
      if (u > 0) { const xx = x + 46 * u; const q = y - g * 0.42 - fueWurf(u, 0, 1.15, 62) + 90 * u * u; salto(b1, xx, q, 360 * w(u, 0.08, 0.8), w(u, 0.05, 0.25) * (1 - w(u, 0.65, 0.9))); b1.deck = 1 - w(u, 0.6, 1); nur('ab', () => impuls('light')); } else {
        b1.x = x - 2; b1.y = y - 1; b1.rot = nick * 0.6; b1.boden = b1.x; const k = Math.sin(t / 170) * 3; const jub = w(t, Te + 40, Te + 200); b1.hub = -7 * v - 4 * w(t, ab - 130, ab); b1.neig = 9 * v - 12 * w(t, Te - 260, Te) * (1 - jub);
        b1.wf = b1.wa = b1.wb = 1; b1.fa = b1.ort(-9, 0); b1.fb = b1.ort(9, -1); b1.ha = fueMisch(b1.ort(-g * 0.34, -g * 0.52 + k), b1.ort(-g * 0.12, -g * 0.88), jub); b1.hb = fueMisch(b1.ort(g * 0.38, -g * 0.5 - k), b1.ort(g * 0.3, -g * 0.86), jub);
      }
      b1.mund = w(t, 500, 800); if (v > 0.25 && t - b1.sp > 90) { b1.sp = t; kruemel(x - 22, 7, 'var(--m-bal,#8fb8ff)', 2, () => -10 - Math.random() * 26, () => -6 - Math.random() * 18); }
      if (t > Te) nur('z', () => { impuls('medium'); zahl(); }); if (t > ab) frei(); return t < ab + 680;
    },
    // Luftpumpe am Anfang des Balkens: mit jedem Stoß läuft eine Beule nach vorn und schiebt die Spitze weiter
    pumpen: (t) => {
      nur('f', () => { b1.pu = ding(24, 34, FUE_PUMPE, 12, 34); b1.ko = ding(24, 30, FUE_KOLBEN, 12, 3, 'mitte'); });
      const T0 = 760; const ST = [1000, 1480, 2060]; const Te = ST[2] + 480; const ab = Te + 720; const px = 9; const dx = (li - g * 0.5 - px) * (1 - w(t, 60, T0) + w(t, ab, ab + 620)); const ox = px + dx; if (t > T0) ziele();
      let tief = 0; ST.forEach((x, i) => { tief = Math.max(tief, w(t, x, x + 150) * (1 - w(t, x + 190, (ST[i + 1] || x + 560) - 90))); if (t > x + 120) nur('s' + i, () => { impuls(i === 2 ? 'medium' : 'light'); b1.beule = x + 120; if (i === 2) staub(ox - g * 0.3, boden, 5); }); });
      const hoch = Math.max(w(t, T0, ST[0]), 0.25) * (1 - w(t, Te, Te + 250) * 0.75); const gy = boden - 27 - 19 * hoch * (1 - tief); b1.ko.setze(ox, gy, 0, 1); b1.pu.setze(ox, boden, 0, 1, 1 + 0.07 * tief, 1 - 0.05 * tief);
      const sprung = fueWurf(t, ST[2] - 330, ST[2] + 70, 17); b1.x = ox - g * 0.3; b1.y = boden - sprung; b1.boden = 0; b1.r = t > ab - 60 ? -1 : 1; b1.neig = 5 + 13 * tief; b1.hub = -11 * tief; b1.kopf = -7 * tief; b1.schatten = sprung > 1 ? 0.5 : 1;
      const los = w(t, Te + 30, Te + 170) * (1 - w(t, ab - 190, ab - 50)); const gr = [[ox - 5, gy], [ox + 4, gy]]; arme(b1, 0.9, 1, Math.sin(t / 55) * 3); b1.ha = fueMisch(gr[0], b1.ha, los); b1.hb = fueMisch(gr[1], b1.hb, los); b1.y -= fueWurf(t, Te + 130, Te + 400, 9); b1.mund = Math.max(los, tief * 0.5);
      if (t > ST[0] && t < ab) { fliessen(); let z = a; ST.forEach((x, i) => { const an = x + 120 + 260; z += (zl - a) * [0.28, 0.28, 0.44][i] * w(t, an, an + 250); }); fo.zeige = z; const l = b1.beule ? (t - b1.beule) / 280 : 9; fo.delle = l < 1 ? { x: 8 + (spitze(z) - 8) * l, t: -7 * Math.sin(Math.min(1, l * 1.15) * Math.PI) } : null; }
      if (t > Te + 110) nur('z', () => { impuls('light'); zahl(); }); if (t > ab - 40) { fo.delle = null; frei(); } return t < ab + 640;
    },
    // Hufeisenmagnet: die Spitze zittert, springt ihm nach und folgt ihm, während der Bär rückwärts geht
    magnet: (t, dt) => {
      nur('f', () => { b1.ma = ding(25, 22, FUE_MAGNET, 25, 11); b1.fd = feder(210, 0.3); b1.bo = [0, 1].map(() => schnur('#f5c542', 1.8, 'vorn')); });
      const s0 = spitze(alt); const T0 = Math.max(650, Math.min(1400, (re - s0) * 3)); const T1 = T0 + 420; if (t > T0) ziele(); const z = einmal.schub ? zl : alt; const s1 = spitze(z); const D = 620 + 1500 * (z - alt); const T2 = T1 + 130 + D; const ab = T2 + 760;
      const ruck = w(t, T2 + 60, T2 + 190) * 14; const m = t < T0 ? re + (s0 + 24 - re) * fueKurve([0, 0], [T0 * 0.75, 0.88], [T0, 1])(t) : s0 + 24 + (s1 + 9 - s0 - 24) * w(t, T1 + 130, T2) + ruck; b1.x = t < ab ? m + g * 0.5 : m + g * 0.5 + (re - m) * w(t, ab, ab + 950); b1.y = boden; b1.r = t > ab - 50 ? 1 : -1; b1.boden = 0;
      const zieht = w(t, T0, T1) * (1 - w(t, T2, T2 + 120)); const zit = zieht * Math.sin(t / 17) * 1.3; const jub = w(t, T2 + 200, T2 + 340); const mp = [m + zit, 10 + zit * 0.4]; const hoch = b1.ort(g * 0.2, -g * 0.8); const p = fueMisch(mp, hoch, jub); b1.ma.setze(p[0] + 25 * (1 - jub), p[1], 90 * jub);
      const gr = fueMisch([m + 23 + zit, 10], hoch, jub); b1.ha = [gr[0], gr[1] - 2]; b1.hb = [gr[0] + 1, gr[1] + 3]; b1.wa = b1.wb = 1; b1.laenge = 1.25; b1.neig = -15 * zieht + 4; b1.hub = -3 * zieht + fueWurf(t, T2 + 330, T2 + 560, 9); b1.mund = Math.max(jub, zieht * 0.4); b1.kopf = 7 * zieht;
      const soll = t > T1 && t < T2 + 60 ? (m - 9 - s0) * w(t, T1, T1 + 60) : s1 - s0; if (t >= T0 && t < ab) { fliessen(); const q = t < T1 ? zieht * (1.5 + Math.sin(t / 21) * 1.5) : b1.fd.zu(soll, dt); if (t < T1) b1.fd.x = q; fo.zeige = Math.max(a * 0.98, Math.min(1, (s0 + 2 + q) / W)); }
      if (t > T1) nur('k', () => impuls('light')); b1.bo.forEach((o, i) => { const e = spitze(fo.zeige) + 3; o.setze([e, 10 + (i ? 3 : -3)], [m - 1, 10 + (i ? 8 : -8)], (i ? 1 : -1) * (3 + Math.sin(t / 30 + i) * 2), (zieht * (0.45 + 0.4 * Math.sin(t / 40 + i * 2))).toFixed(2)); });
      if (t > T2 + 130) nur('z', () => { impuls('medium'); zahl(); }); if (t > ab - 60) frei(); return t < ab + 950;
    },
    // Gänsegespann: der Bär reitet, die Gans zieht die Spitze am Seil hinter sich her
    gespann: (t) => {
      nur('f', () => { b1.ga = gans(60, 'mitte'); b1.se = schnur('#b9773f', 2.2, 'vorn'); b1.zu = schnur('#7b4218', 1.6, 'vorn'); }); const G = b1.ga; const L = 40; const s0 = spitze(alt); const T0 = Math.max(800, Math.min(1500, 600 + (s0 - li) * 3)); if (t > T0 - 200) ziele();
      const z = einmal.schub ? zl : alt; const s1 = spitze(z); const T1 = T0 + 420; const D = 650 + 1700 * (z - alt); const T2 = T1 + D; const ab = T2 + 760; const nah = s0 + L - 12; const x = t < T0 ? li + (nah - li) * (1 - (1 - t / T0) ** 1.8) : t < ab ? nah + 12 * w(t, T0 + 60, T1) + (s1 - s0) * w(t, T1 - 40, T2) + 7 * w(t, T2 + 20, T2 + 180) : s1 + L + 7 + (re + 30 - s1) * ((t - ab) / 900) ** 1.5;
      const last = w(t, T0 + 60, T1) * (1 - w(t, T2, T2 + 80)); G.x = x; G.y = boden; G.boden = t > T0 + 120 && t < T1 ? -0.09 * (t - T0 - 120) : t >= T1 && t < ab ? -0.09 * (T1 - T0 - 120) : G.boden; G.rot = 7 * last; G.hals = 13 * last - 7 * w(t, T2 + 150, T2 + 260) + Math.sin(t / 90) * 3; G.schlag = Math.max(last * 0.8, w(t, ab, ab + 100)); const huf = Math.abs(Math.sin(x / 9)) * 1.8;
      sitzt(b1, x - 5, boden - 24 - huf, 1); b1.fa = [x + 1, boden - 13]; b1.fb = [x + 5, boden - 12]; b1.rot = 7 * last; b1.schatten = 0; const jub = w(t, T2 + 120, T2 + 250); const hals = [x + 9, boden - 31]; b1.wa = b1.wb = 1; const vor = b1.ort(g * 0.2, -g * 0.3); const ho = b1.ort(-g * 0.16, -g * 0.6 + Math.sin(t / 55) * 3); b1.hb = vor; b1.ha = fueMisch([vor[0] - 2, vor[1] + 2], ho, Math.max(jub, last * (0.5 + 0.5 * Math.sin(t / 85)))); b1.neig = 9 * last - 5 * jub; b1.mund = Math.max(jub, last * 0.7);
      b1.zu.setze(vor, hals, 3, 1); const an = w(t, T0 - 40, T0 + 90); const los = w(t, T2 + 60, T2 + 260); const sp = spitze(fo.zeige) + 1; b1.se.setze(fueMisch([sp, 10], [x - 34, boden - 3], los), [x - 18, boden - 20], 9 * (1 - w(t, T0 + 80, T1)) + 4 * los, an * (1 - w(t, ab - 200, ab)));
      if (t > T1 - 200 && t < ab) { fliessen(); fo.zeige = a + (zl - a) * w(t, T1 - 40, T2); } if (t > T1 - 60) nur('r', () => { impuls('light'); staub(x - 10, boden, 5); }); if (t > T2 + 40) nur('z', () => { impuls('medium'); zahl(); hupe(x + 8, boden - 66); }); if (t > ab - 40) frei(); return t < ab + 900;
    },
    // Farbrolle: drei Striche vor und zurück, jeder malt den Balken ein Stück weiter
    streichen: (t) => {
      nur('f', () => { b1.ro = ding(12, 24, FUE_FARBROLLE, 6, 12); b1.st = schnur('#9aa0ad', 2.4, 'mitte'); b1.gf = schnur('#b9773f', 4.2, 'mitte'); b1.sp = 0; }); const s0 = spitze(alt); const weg = s0 - g * 0.72; const T0 = Math.max(700, Math.min(1500, (weg - li) * 3.4)); if (t > T0) ziele();
      const z = einmal.schub ? zl : alt; const s1 = spitze(z); const d = s1 - s0; const je = 400 + 350 * (z - alt); const r1 = Math.min(26, 12 + d * 0.25); const C = b1.C = b1.C && einmal.fest ? b1.C : (einmal.schub && nur('fest', () => {}), fueKurve([T0, 0], [T0 + je, d * 0.36], [T0 + je * 1.7, d * 0.36 - r1], [T0 + je * 2.8, d * 0.7], [T0 + je * 3.5, d * 0.7 - r1], [T0 + je * 4.7, d])); const T2 = T0 + je * 4.7; const ab = T2 + 860;
      const q = C(t); const jub = w(t, T2 + 90, T2 + 260); const rx = t < T0 ? li + g * 0.72 + (s0 - li - g * 0.72) * fueKurve([0, 0], [T0 * 0.75, 0.88], [T0, 1])(t) : s0 + q; b1.x = t < T0 ? rx - g * 0.72 : t < ab ? s0 - g * 0.72 + Math.max(q - 22, Math.min(q + 16, d * w(t, T0 + je * 0.3, T2))) : s1 - g * 0.72 + (li - s1) * w(t, ab, ab + 1100); b1.y = boden; b1.r = t > ab - 60 ? -1 : 1;
      const streck = Math.max(-1, Math.min(1, (rx - b1.x - g * 0.72) / 18)) * (1 - jub); b1.neig = 7 * (1 - jub) + 9 * streck; b1.hub = -3 * (1 - jub) + fueWurf(t, T2 + 260, T2 + 470, 8); b1.kopf = -6 * (1 - jub); const arb = [rx + 3, 10 + Math.sin(t / 60) * 0.8]; const oben = b1.ort(g * 0.44, -g * 1.05); const auf = Math.max(jub, 1 - w(t, T0 - 260, T0)); const ro = fueMisch(arb, oben, auf); const hand = fueMisch([b1.x + g * 0.3 + streck * 4, boden - g * 0.36], b1.ort(g * 0.27, -g * 0.5), auf);
      b1.ro.setze(ro[0], ro[1], 26 * auf); const vo = [ro[0] - (ro[0] - hand[0]) * 0.62, ro[1] + (hand[1] - ro[1]) * 0.62]; b1.st.setze(ro, vo, 0, 1); b1.gf.setze(vo, hand, 0, 1); b1.hb = hand; b1.ha = fueMisch([hand[0] - 5, hand[1] + 3], b1.ort(-g * 0.14, -g * 0.8 + Math.sin(t / 60) * 3), jub); b1.wa = b1.wb = 1; b1.laenge = 1.15; b1.mund = jub;
      if (t > T0 && t < ab) { fliessen(); fo.zeige = Math.max(fo.zeige, Math.min(zl, t >= T2 ? zl : (s0 + 2 + q) / W)); if (t < T2 && t - b1.sp > 260) { b1.sp = t; kruemel(rx, 18, 'var(--m-bal,#8fb8ff)', 2, () => (Math.random() - 0.5) * 14, () => 10 + Math.random() * 16); } } [1, 2.8].forEach((f, i) => { if (t > T0 + je * f) nur('s' + i, () => impuls('light')); });
      if (t > T2) nur('z', () => { impuls('medium'); zahl(); }); if (t > ab) frei(); return t < ab + 1100;
    },
  };
  A.takt((t, dt) => { const weiter = SZ[art](t, dt); if (weiter) return true; frei(); S.ende(260); return false; }, () => { frei(); S.ende(); });
  return S.vorbei;
};
