// Balken-Bären in „Mein Tag“: ein Bär schiebt, zieht oder hüpft den Fortschrittsbalken zum neuen Stand. Kommen aus dem
// Abhak-Zähler (fue-baer-ab), daher keine eigene Häufigkeit. Der Motor des Balkens hält an (fo.halt), die Szene setzt
// fo.zeige Bild für Bild und lässt die Zahl erst am Ende umspringen. Nach dem Ende oder einem Abbruch übernimmt wieder
// die Feder des Balkens und läuft von dort zum echten Stand.
const FUE_BALKEN_ARTEN = ['schieben', 'ziehen', 'huepfen'];
// Welle des Mein-Tag-Balkens fließen lassen: läuft weich an (fliessAb) und weich aus (fliessBis).
// Wabbelt sie gerade nach dem Öffnen, geht das Tempo stetig in das normale Fließen über.
const fueFortFliessen = (fo, ms) => {
  const j = performance.now();
  if (fo.wab) { fo.wab = null; fo.fliessBis = 0; }
  if (j >= fo.fliessBis) { const f = Math.max(0, Math.min(1, fo.vIst / 22)); fo.fliessAb = j - 500 * (0.5 - Math.sin(Math.asin(1 - 2 * f) / 3)); }
  fo.fliessBis = Math.max(fo.fliessBis, j + ms);
};
// Mein Tag erscheint: Die Welle wabbelt kurz und wird weich still. Nur beim ersten Mal nach dem Öffnen der App fährt
// der Balken dabei von links ein, beim Zurückwechseln von einer anderen Liste steht er gleich da (Milan 22.12.2026).
// Beim Start der App zeichnet erst der gemerkte Stand, kurz danach löst ihn die Live-Seite mit einer neuen Karte ab.
// Beide teilen sich darum eine Uhr (fueFortUhr, im obersten Fenster): Die neue Karte macht mitten in der Bewegung weiter.
const FUE_WAB = { V: 14, an: 0.9, aus: 1.6, D: 2.8 };
const fueWabS = (x) => x * x * x - (x * x * x * x) / 2; // Fläche unter der smoothstep-Kurve von 0 bis x
const fueWabWeg = (t) => {
  const { V, an, aus, D } = FUE_WAB; const m = D - aus;
  if (t <= 0) return 0;
  if (t < an) return V * an * fueWabS(t / an);
  if (t < m) return V * (an / 2 + t - an);
  return V * (an / 2 + m - an + aus * (0.5 - fueWabS(Math.max(0, D - t) / aus)));
};
const fueWabTempo = (t) => { const g = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }; return FUE_WAB.V * g(t / FUE_WAB.an) * g((FUE_WAB.D - t) / FUE_WAB.aus); };
// Weiche Feder (k 160, Dämpfung 0,45), schwingt am Ende leicht über (etwa 7 %); x = Stand, v = Tempo
const fueFortFeder = (x, v, ziel, dt) => {
  const k = 160; const c = 2 * 0.45 * Math.sqrt(k); let r = dt;
  while (r > 0) { const h = Math.min(0.004, r); r -= h; v += (-k * (x - ziel) - c * v) * h; x += v * h; }
  return [x, v];
};
const fueFortGleiten = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - ((-2 * p + 2) ** 3) / 2);
const fueFortDa = (g) => { try { return !!(g.el && g.el.isConnected && g.el.ownerDocument.defaultView); } catch (e) { return false; } };
// tau: Sekunden seit dem Erscheinen, z/v: Stand und Tempo des Balkens, a: sein Ziel, el: Balken der Karte, die zuletzt erschien
const fueFortUhr = () => {
  let w = window; try { if (window.top.document) w = window.top; } catch (e) { /* fremdes Fenster außen herum */ }
  if (w.__fueFortUhr) return w.__fueFortUhr;
  const g = { lief: false, ein: false, tau: 99, jetzt: 0, p0: 0, z: 0, v: 0, zj: 0, a: 0, el: null }; w.__fueFortUhr = g;
  // Zurückgeholt und die Karte ist weg (Home Assistant baut sie neu): zählt wieder als Öffnen. Steht der Balken noch da, bleibt er.
  w.document.addEventListener('visibilitychange', () => { if (!w.document.hidden && !fueFortDa(g)) g.lief = false; });
  return g;
};
const fueFortTick = (g) => {
  // stockt die Seite beim Laden, wartet die Bewegung, statt zu springen
  const j = Date.now(); const dt = Math.min(0.064, Math.max(0, (j - g.jetzt) / 1000)); g.jetzt = j; g.tau += dt;
  if (g.ein) { g.zj = g.a * fueFortGleiten(Math.min(1, g.tau / (0.6 + 0.6 * g.a))); [g.z, g.v] = fueFortFeder(g.z, g.v, g.zj, dt); }
};
const fueFortErscheinen = (fo, anteil) => {
  const g = fueFortUhr();
  if (g.el === fo.el || !fueFortDa(g)) {
    // bei 100 % steht der Balken gleich voll da; dieselbe Karte fährt nie ein zweites Mal ein
    g.ein = !g.lief && !fo.uhr && anteil < 0.999; g.tau = 0; g.jetzt = Date.now(); g.p0 = fo.phase % 18; g.a = anteil; g.z = g.ein ? 0 : anteil; g.v = 0; g.zj = g.z;
  }
  g.lief = true; g.el = fo.el; fo.uhr = g; fo.fliessBis = 0;
  const gleich = Math.abs(g.a - anteil) < 1e-6; const t = Math.min(g.tau, FUE_WAB.D);
  fo.wab = g.tau < FUE_WAB.D ? g : null; fo.vIst = fueWabTempo(t); fo.phase = g.p0 + fueWabWeg(t);
  // zeigt die abgelöste Karte einen anderen Stand, gleitet der Balken von dort weiter
  if (anteil < 0.999) { fo.zeige = g.z; fo.tempo = g.v; fo.zj = gleich ? anteil : g.z; if (!gleich) fueFortFliessen(fo, 3200); }
};
const fueBaerBalken = (wurzel, karte, art, erwartet) => {
  const fo = karte._fo; const S = fueSzene(wurzel); const b = S.b; const { fueAn, fuePause, fueHaptik, fueRaf, fueLauf } = S.fx;
  const r = fo.svg.getBoundingClientRect(); const W = r.width; const ox = r.left - b._o.x; const oy = r.top - b._o.y;
  const l = document.createElement('div'); l.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;width:${W}px;height:20px`; b.appendChild(l);
  const alt = fo.zeige; fo.halt = true;
  const fliessen = () => fueFortFliessen(fo, 900);
  const zahl = () => { if (fo.textNach) { const f = fo.textNach; fo.textNach = null; f(); } };
  const frei = () => { if (!fo.halt) return; fo.halt = false; fo.delle = null; fueFortFliessen(fo, 1200); zahl(); karte._fortStart(); };
  S.beiAbbruch.push(frei);
  const zz = () => (Math.abs(fo.ziel - alt) > 1e-4 ? fo.ziel : erwartet);
  const spitze = (z) => Math.max(0, Math.min(1, z)) * W - 2;
  // WAAPI-Bewegungen mit fill: forwards gehen vor; vor der Steuerung Bild für Bild deshalb abräumen
  const fest = (el, x) => { el.getAnimations().forEach((a) => a.cancel()); el.style.transform = `translateX(${x}px)`; };
  const weich = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
  const links0 = -ox - 70; const rechts0 = window.innerWidth - ox + 10;
  karte._fortStart();
  (async () => {
    if (art === 'schieben') {
      // Seitenbär läuft von links an die Spitze, stemmt sich dagegen und schiebt sie zum neuen Stand
      const g = 56; const hx = 0.82 * g; const br = fueSeitBaer(l, 0, 10 - 0.44 * g, g, false);
      const xs = () => spitze(fo.zeige) - hx;
      fliessen(); await fueLauf(br, links0, xs(), g, 1.8); fest(br, xs()); br.classList.remove('renn');
      br.classList.add('schiebt'); fueHaptik('medium');
      await fueRaf(360, (t) => { fliessen(); br.style.transform = `translateX(${xs() - Math.sin(t * Math.PI) * 3 + Math.sin(t * 46) * 0.9}px)`; });
      const a = fo.zeige; const zl = zz();
      if (zl - a > 0.004) await fueRaf(520 + 1500 * (zl - a), (t) => { fliessen(); fo.zeige = a + (zl - a) * weich(t); br.style.transform = `translateX(${xs()}px)`; });
      br.classList.remove('geht', 'schiebt'); fueHaptik('light'); zahl();
      br.classList.add('nick'); await fuePause(560); br.classList.remove('nick');
      frei(); br.classList.add('links'); await fueLauf(br, xs(), links0, g, 3);
    } else if (art === 'ziehen') {
      // Seitenbär kommt von rechts, legt sich ein Seil über die Schulter und zieht die Spitze zu sich; am Ende plumpst er hin
      const g = 56; const hx = 0.37 * g; const seilL = 30;
      const br = fueSeitBaer(l, 0, 10 - 0.5 * g, g, true);
      const xb = () => spitze(fo.zeige) + seilL - hx;
      await fueLauf(br, rechts0, xb() + 8, g, 4); fest(br, xb() + 8); br.classList.remove('geht', 'renn');
      await fuePause(140); br.classList.remove('links'); await fuePause(200);
      const ns = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(ns, 'svg'); sv.setAttribute('width', W); sv.setAttribute('height', 20);
      sv.style.cssText = 'position:absolute;left:0;top:0;overflow:visible'; const pf = document.createElementNS(ns, 'path');
      pf.setAttribute('fill', 'none'); pf.setAttribute('stroke', '#b9773f'); pf.setAttribute('stroke-width', '2.2'); pf.setAttribute('stroke-linecap', 'round'); sv.appendChild(pf); l.insertBefore(sv, br);
      let durch = 0; let haengt = 0; let bx = xb() + 8;
      const seil = () => { const x0 = spitze(fo.zeige) + 1; const x1 = bx + hx; const xm = x0 + (x1 - x0) * durch; pf.setAttribute('d', `M${x0.toFixed(1)} 10Q${((x0 + xm) / 2).toFixed(1)} ${(10 + haengt).toFixed(1)} ${xm.toFixed(1)} ${(10 + haengt * 0.15).toFixed(1)}`); };
      await fueRaf(220, (t) => { durch = t; haengt = 5 * (1 - t); seil(); });
      br.classList.add('zieht', 'geht'); fueHaptik('medium');
      await fueRaf(320, (t) => { fliessen(); bx = xb() + 8 * (1 - t); br.style.transform = `translateX(${bx}px)`; seil(); });
      const a = fo.zeige; const zl = zz();
      if (zl - a > 0.004) await fueRaf(560 + 1500 * (zl - a), (t) => { fliessen(); fo.zeige = a + (zl - a) * weich(t); bx = xb(); br.style.transform = `translateX(${bx}px)`; seil(); });
      br.classList.remove('geht', 'zieht'); br.classList.add('sitzt'); fueHaptik('medium'); zahl();
      fueRaf(380, (t) => { haengt = 7 * Math.sin(t * Math.PI / 2); seil(); });
      await fueAn(br, [{ translate: '0 0' }, { translate: `0 ${0.17 * g}px`, offset: 0.55 }, { translate: `0 ${0.13 * g}px`, offset: 0.8 }, { translate: `0 ${0.17 * g}px` }], 380, 'ease-in');
      frei(); await fuePause(480);
      fueAn(sv, [{ opacity: 1 }, { opacity: 0 }], 220);
      await fueAn(br, [{ translate: `0 ${0.17 * g}px` }, { translate: '0 0' }], 200, 'ease-out'); br.classList.remove('sitzt');
      await fueLauf(br, bx, rechts0, g, 3.4);
    } else {
      // Bär springt von unten auf die Spitze und hüpft sie wie auf einem Trampolin in drei Sprüngen weiter
      const g = 46; const w = 0.8 * g; const fuss = 0.94 * g; const br = fueBaerEl(l, 0, 0, g); const svg = br.querySelector('svg');
      svg.style.transformOrigin = '50% 100%';
      const pos = (x, y) => { br.style.transform = `translate(${x - w / 2}px,${y - fuss}px)`; };
      const oben = 7.5; let bx = spitze(fo.zeige) - 34; let by = 64;
      const sprung = (xe, ye, d, h) => { const xs = bx; const ys = by; return fueRaf(d, (t) => { bx = xs + (xe - xs) * t; by = ys + (ye - ys) * t - h * 4 * t * (1 - t); pos(bx, by); }); };
      const landen = async (stufe, schritt) => {
        fueHaptik('light'); fliessen();
        fueAn(svg, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.14,.8)', offset: 0.35 }, { transform: 'scale(.97,1.05)', offset: 0.7 }, { transform: 'scale(1,1)' }], 300);
        const a = fo.zeige; const x = bx;
        await fueRaf(340, (t) => { fliessen(); const tiefe = 7 * Math.exp(-t * 4) * Math.cos(t * 9); fo.delle = { x, t: tiefe }; by = oben + Math.max(0, tiefe); pos(bx, by); if (schritt) fo.zeige = a + (stufe - a) * Math.min(1, t * 1.6); });
        fo.delle = null;
      };
      pos(bx, by); br.classList.add('halt'); fueAn(br, [{ opacity: 0 }, { opacity: 1 }], 360, 'ease-out');
      const a0 = fo.zeige; const zl = Math.max(a0, zz()); const n = 3;
      await sprung(spitze(a0) - 6, oben, 460, 46); br.classList.remove('halt'); await landen(a0, false);
      for (let i = 1; i <= n; i++) {
        br.classList.add('halt'); await sprung(spitze(fo.zeige) - 6, oben - 1, 300, 26); br.classList.remove('halt');
        await landen(a0 + (zl - a0) * i / n, true);
      }
      fo.zeige = zl; zahl();
      if (zl >= 0.999) { br.classList.add('jubel'); fueHaptik('success'); await fuePause(700); br.classList.remove('jubel'); } else { br.classList.add('klatsch'); await fuePause(440); br.classList.remove('klatsch'); }
      frei(); br.classList.add('halt');
      await sprung(bx + 46, 110, 520, 40);
    }
  })().catch((x) => { console.warn('TodoBear: Balken-Bär', art, x); }).then(() => { frei(); if (!S.ab) S.ende(420); });
  return S.vorbei;
};
