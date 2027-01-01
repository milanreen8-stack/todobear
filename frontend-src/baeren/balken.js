// Balken-Bären in „Mein Tag“: ein Bär schiebt, zieht oder hüpft den Fortschrittsbalken zum neuen Stand. Kommen aus dem
// Abhak-Zähler (fue-baer-ab), daher keine eigene Häufigkeit. Der Motor des Balkens hält an (fo.halt), die Szene setzt
// fo.zeige Bild für Bild und lässt die Zahl erst am Ende umspringen. Nach dem Ende oder einem Abbruch übernimmt wieder
// die Feder des Balkens und läuft von dort zum echten Stand.
const FUE_BALKEN_ARTEN = ['schieben', 'ziehen', 'huepfen'];
/** fo: Balken aus fueFortschritt (bausteine/fortschritt.js). Koordinaten: (0, 0) links oben am Balken, Mitte der Welle bei y = 10 */
const fueBaerBalken = (wurzel, fo, art, erwartet) => {
  const S = fueSzene(wurzel); const b = S.b; const r = fo.svg.getBoundingClientRect(); const W = r.width; const g = art === 'huepfen' ? 48 : 56;
  const A = fueAufbau(S, { X0: r.left - b._o.x, Y0: r.top - b._o.y, W, H: 20, g }, false); A.name = art; const { puppe, li, re, staub, impuls, feder, schnur, arme, salto } = A.o; const w = fueWeich;
  const alt = fo.zeige; fo.halt = true; const fliessen = () => fueFortFliessen(fo, 900);
  const zahl = () => { if (fo.textNach) { const f = fo.textNach; fo.textNach = null; f(); } };
  const frei = () => { if (!fo.halt) return; fo.halt = false; fo.delle = null; fueFortFliessen(fo, 1200); zahl(); fo.start(); };
  S.beiAbbruch.push(frei); fo.start();
  const zz = () => (Math.abs(fo.ziel - alt) > 1e-4 ? fo.ziel : erwartet); const spitze = (z) => Math.max(0, Math.min(1, z)) * W - 2;
  let a = alt; let zl = alt; let dauer = 0; const einmal = {}; const nur = (k, f) => { if (!einmal[k]) { einmal[k] = true; f(); } };
  /** Zeit seit t0; beim ersten Mal wird der Schub vom jetzigen zum neuen Stand festgelegt */
  const schub = (t, t0, grund, je) => { if (t < t0) return 0; nur('schub', () => { a = fo.zeige; zl = Math.max(a, zz()); dauer = zl - a > 0.004 ? grund + je * (zl - a) : 1; }); fliessen(); const u = Math.min(1, (t - t0) / dauer); fo.zeige = a + (zl - a) * w(u, 0, 1); return u; };
  const b1 = puppe('seite'); const seil = art === 'ziehen' ? schnur('#b9773f', 2.3, 'vorn') : null; const boden = 10 + g * 0.45;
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
  };
  A.takt((t, dt) => { const weiter = SZ[art](t, dt); if (weiter) return true; frei(); S.ende(260); return false; }, () => { frei(); S.ende(); });
  return S.vorbei;
};
