// Fortschrittsbalken „Federsprung“: Element, Motor und Aussehen. Der Zustand (fo) gehört dem Baustein: stand() meldet einen
// neuen Stand, start() weckt den Motor. Balken-Bären (baeren/balken.js) setzen fo.halt und bewegen fo.zeige selbst.
const FUE_FORT_CSS = `
  .fort .fz{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0 12px}
  .fort .fz span{font-size:12px;color:var(--m-p)}
  .fort{background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:18px 20px 16px;margin:16px 0 18px;display:flex;flex-direction:column;gap:12px;position:relative}
  .fort .flut{position:absolute;inset:0;border-radius:inherit;background:var(--m-balf);opacity:0;pointer-events:none}
  .fort .fz,.fort .wl{position:relative}
  .fort b{font-size:22px;line-height:28px;font-weight:700;font-variation-settings:'wdth' 112;display:block;min-width:0;position:relative}
  .fort .fz .alt{position:absolute;pointer-events:none}
  .fort .fz b span{display:inline-block;transform-origin:0 60%;white-space:nowrap;font-size:inherit;color:inherit}
  .fort .fz .rest{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;position:relative}
  .fort .ziel-ic{display:none;--mdc-icon-size:18px;color:var(--m-p)}
  .fort.fin .ziel-ic{display:inline-flex}
  .fort .wl{height:20px}
  .fort .wl svg{display:block;width:100%;height:20px;overflow:visible}
  .fort .wl svg .ak,.fort .wl svg .pp{stroke:var(--m-bal);stroke-width:5;transition:stroke .4s ease-in-out}
  .fort .wl svg .tr{stroke:rgba(var(--m-rgbp),.28);stroke-width:5}
  .fort .funken{position:absolute;inset:0;pointer-events:none}
  .fort .funken i{position:absolute;display:block}
  .fort b,.fort .fz .rest,.fort .fz .rest span,.fort .ziel-ic{transition:color .4s ease-in-out}
  .fort.voll b,.fort.voll .fz .rest,.fort.voll .fz .rest span,.fort.voll .ziel-ic{color:var(--m-onp)}
  .fort.voll .wl svg .ak,.fort.voll .wl svg .pp{stroke:var(--m-onp)}
  /* Hell: Welle und Flut sind hellblau, der Rest der Linie weiß, die Schrift auf der Flut dunkel */
  :host([hell]) .fort .wl svg .tr{stroke:rgba(255,255,255,.75)}
  :host([hell]) .fort.voll :is(b,.rest,.rest span,.ziel-ic){color:var(--m-onpc)}
  :host([hell]) .fort.voll .wl svg :is(.ak,.pp){stroke:var(--m-p)}
  .fort.voll b,.fort.voll .fz .rest,.fort.voll .fz .rest span,.fort.voll .ziel-ic,.fort.voll .wl svg .ak,.fort.voll .wl svg .pp{transition-delay:.3s}
  @media (min-width:721px){
    .fort{border-radius:20px;padding:12px 16px 12px;margin:12px 0 12px;gap:8px}
    .fort b{font-size:16px;line-height:24px}
    .fort .fz span{font-size:12px}
  }
`;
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
// Fortschritt in „Mein Tag“ (Federsprung): das Element bleibt über alle Neuzeichnungen bestehen, ein eigener Motor
// (requestAnimationFrame) führt den angezeigten Anteil mit einer weichen Feder zum Ziel. Sie schwingt über, dabei
// sprühen Funken an der Spitze und die Karte federt; bei 100 % flutet --m-balf die Karte. Beim Öffnen läuft
// der Balken einmal hoch, die Welle fließt nur kurz nach einer Änderung. Balken-Bären halten den Motor an (fo.halt),
// bewegen den Balken selbst und lassen die Zahl erst am Ende umspringen. Reduzierte Bewegung: alles ohne Animation.
const fueFortschritt = () => {
  const el = document.createElement('div'); el.className = 'fort';
  el.innerHTML = '<div class="flut"></div><div class="fz"><b><span></span></b><span class="rest"><ha-icon class="ziel-ic" icon="mdi:party-popper"></ha-icon><span></span></span></div><div class="wl"><svg aria-hidden="true"><path class="tr" fill="none" stroke-linecap="round"/><path class="ak" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="pp" fill="none" stroke-linecap="round"/></svg><div class="funken"></div></div>';
  el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-label', 'Fortschritt');
  const fo = { el, svg: el.querySelector('svg'), ak: el.querySelector('.ak'), tr: el.querySelector('.tr'), pp: el.querySelector('.pp'), b: el.querySelector('b'), rest: el.querySelector('.rest > span'), ic: el.querySelector('.ziel-ic'), flut: el.querySelector('.flut'), funken: el.querySelector('.funken'),
    zeige: 0, ziel: 0, tempo: 0, amp: 0, ampZ: 0, phase: 0, fliessBis: 0, knall: 0, fin: false, halt: false, delle: null, raf: 0, W: 0, funkeBei: null, textNach: null, leise: false, fliessAb: 0, vIst: 0, wab: null, uhr: null, knallT: 0, tw: null, zj: undefined };
  const schreiben = (txt, rest, blenden) => {
    // Alter Text blendet nach oben aus, der neue kommt kurz danach von unten (kein harter Wechsel)
    const ueber = (sp, neu, dy) => {
      if (sp.textContent === neu) return;
      if (!blenden || !sp.textContent) { sp.textContent = neu; return; }
      const alt = sp.cloneNode(true); alt.className = 'alt'; alt.style.left = `${sp.offsetLeft}px`; alt.style.top = `${sp.offsetTop}px`;
      sp.parentNode.appendChild(alt); const weg = () => alt.remove();
      alt.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${-dy}px)` }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.then(weg, weg);
      setTimeout(weg, 800);
      sp.textContent = neu;
      sp.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: 150, easing: 'ease-out', fill: 'backwards' });
    };
    ueber(fo.b.firstChild, txt, 5); ueber(fo.rest, rest, 3);
  };
  const malen = () => {
    let W = fo.W; if (!W && fo.el.isConnected) W = fo.W = fo.svg.getBoundingClientRect().width;
    if (!W) return;
    const z = Math.max(0, Math.min(1, fo.zeige)); const Y = 10; const A = fo.amp; const R = 2.5; const G = 4;
    const yAn = (x) => { let y = Y - A * Math.sin(2 * Math.PI * (x - 3 - fo.phase) / 18); if (fo.delle) y += fo.delle.t * Math.exp(-(((x - fo.delle.x) / 16) ** 2)); return y; };
    const welle = (x0, x1) => { let d = ''; for (let x = x0; ; x += 1.5) { const xx = Math.min(x, x1); d += (d ? 'L' : 'M') + xx.toFixed(1) + ' ' + yAn(xx).toFixed(2); if (xx >= x1) break; } return d; };
    const xa = z * W; const ende = Math.max(R, z < 0.999 ? xa - G / 2 - R : W - R);
    fo.ak.setAttribute('d', z > 0.002 ? welle(R, ende) : '');
    const t0 = Math.max(R, xa + G / 2 + R);
    fo.tr.setAttribute('d', z < 0.999 && t0 <= W - R ? `M${t0.toFixed(1)} ${Y}L${(W - R).toFixed(1)} ${Y}` : '');
    // Spitze: ein Punkt, der beim Aufprall kurz anschwillt
    fo.pp.setAttribute('d', fo.knall > 0.02 && z > 0.002 ? `M${ende.toFixed(1)} ${yAn(ende).toFixed(2)}l0.01 0` : '');
    fo.pp.style.strokeWidth = 5 + 6 * fo.knall;
  };
  const funken = (x, y, n, gross) => {
    if (fueRuhig()) return;
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#ff6e9c', '#f08a4b'];
    const formen = ['<circle cx="5" cy="5" r="4.2"/>', '<path d="M5 0Q5.9 4.1 10 5Q5.9 5.9 5 10Q4.1 5.9 0 5Q4.1 4.1 5 0Z"/>', '<rect x="0" y="3" width="10" height="4" rx="2"/>'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'); const gr = (gross ? 10 : 8) + Math.random() * 5;
      s.style.cssText = `left:${x - gr / 2}px;top:${y - gr / 2}px;width:${gr}px;height:${gr}px`;
      s.innerHTML = `<svg viewBox="0 0 10 10" style="display:block;width:100%;height:100%;overflow:visible;fill:${farben[i % farben.length]}">${formen[i % 3]}</svg>`;
      fo.funken.appendChild(s);
      const w = (i / n) * Math.PI * 2 + Math.random() * 0.6 - Math.PI / 2; const dist = (gross ? 40 : 24) + Math.random() * (gross ? 50 : 20);
      const dx = Math.cos(w) * dist; const dy = Math.sin(w) * dist * 0.8; const weg = () => s.remove();
      s.animate([{ transform: 'translate(0,0) scale(.3) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${(Math.random() * 300) | 0}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx * 1.18}px,${dy * 1.18 + 6}px) scale(.2) rotate(${(Math.random() * 400) | 0}deg)`, opacity: 0 }], { duration: (gross ? 900 : 700) + Math.random() * 220, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).finished.then(weg, weg);
      setTimeout(weg, 1500);
    }
  };
  // 100 %: --m-balf flutet von der Spitze aus die Karte, Konfetti, Partyhupe neben „alles geschafft“
  const finale = (an, leise) => {
    const still = fueRuhig() || leise;
    fo.fin = an; fo.el.classList.toggle('fin', an); fo.el.classList.toggle('voll', an);
    fo.flut.getAnimations().forEach((a) => a.cancel()); fo.ic.getAnimations().forEach((a) => a.cancel());
    if (!an) {
      if (!still) fo.flut.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in-out' });
      fo.flut.style.opacity = '0'; return;
    }
    fo.flut.style.opacity = '1';
    if (still) return;
    const r = fo.el.getBoundingClientRect(); const sr = fo.svg.getBoundingClientRect();
    const x = sr.right - r.left - 2; const y = sr.top - r.top + 10; const R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 4;
    fo.flut.animate([{ clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' });
    funken(sr.width - 2, 10, 16, true);
    fo.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.015,.975)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-in-out' });
    fo.ic.animate([{ transform: 'scale(.4) rotate(-60deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(6deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 680, delay: 350, easing: 'ease-in-out', fill: 'both' });
  };
  const start = () => {
    if (fo.raf) return;
    let last = performance.now();
    const bild = (jetzt) => {
      fo.raf = 0;
      if (!fo.el.isConnected) return;
      const dt = Math.min(0.064, Math.max(0, (jetzt - last) / 1000)); last = jetzt;
      const ruhig = fueRuhig();
      if (fo.wab) fueFortTick(fo.wab);
      if (!fo.halt) {
        if (ruhig) { fo.zeige = fo.ziel; fo.tempo = 0; fo.tw = null; fo.zj = fo.ziel; } else if (fo.wab && fo.wab.ein) {
          fo.zeige = fo.wab.z; fo.tempo = fo.wab.v; fo.zj = fo.wab.zj;
        } else {
          // Das Ziel gleitet mit ease-in-out (fo.tw), die Feder folgt ihm: läuft sanft an und pendelt sich in gut 1 s ein
          let zj = fo.ziel;
          if (fo.tw) { const p = Math.min(1, (jetzt - fo.tw.t0) / fo.tw.d); zj = fo.tw.von + (fo.tw.nach - fo.tw.von) * fueFortGleiten(p); if (p >= 1) fo.tw = null; }
          fo.zj = zj; [fo.zeige, fo.tempo] = fueFortFeder(fo.zeige, fo.tempo, zj, dt);
        }
      } else { fo.tw = null; fo.zj = fo.zeige; }
      const z = Math.max(0, Math.min(1, fo.zeige));
      fo.ampZ = z >= 0.999 ? 0 : 2.2;
      fo.amp = ruhig ? fo.ampZ : fo.amp + (fo.ampZ - fo.amp) * (1 - Math.exp(-dt / 0.16));
      if (fo.wab) {
        // nach dem Erscheinen: Weg der Welle aus der gemeinsamen Uhr (fueFortErscheinen)
        const t = fo.wab.tau;
        fo.phase = fo.wab.p0 + fueWabWeg(t); fo.vIst = ruhig ? 0 : fueWabTempo(t);
        if (ruhig || t >= FUE_WAB.D) { fo.wab = null; fo.vIst = 0; }
      } else {
        // Welle: läuft in 0,5 s weich an und in der letzten Sekunde weich aus, das Tempo folgt geglättet
        const glatt = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
        const vZ = ruhig ? 0 : 22 * glatt((jetzt - fo.fliessAb) / 500) * glatt((fo.fliessBis - jetzt) / 1000);
        fo.vIst = ruhig ? 0 : fo.vIst + (vZ - fo.vIst) * (1 - Math.exp(-dt / 0.12));
        fo.phase += dt * fo.vIst;
      }
      // Spitze schwillt in 0,14 s an und klingt weich ab
      if (fo.knallT) { const t = (jetzt - fo.knallT) / 1000; fo.knall = t < 0.14 ? Math.sin(t / 0.14 * Math.PI / 2) : Math.exp(-(t - 0.14) / 0.22); if (t > 0.14 && fo.knall < 0.01) { fo.knall = 0; fo.knallT = 0; } }
      if (fo.funkeBei !== null && fo.zeige >= fo.funkeBei - 0.003) {
        fo.funkeBei = null;
        if (!ruhig && fo.ziel < 0.999) {
          fo.knallT = jetzt; funken(z * fo.W - 2, 10, 7, false);
          fo.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.008,.982)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-in-out' });
        }
      }
      const fin = fo.ziel >= 0.999 && fo.zeige >= 0.995;
      if (fin && !fo.fin) finale(true, fo.leise);
      else if (!fin && fo.fin && fo.ziel < 0.999) finale(false);
      malen();
      // Stand merken, falls gleich eine neue Karte übernimmt
      if (fo.uhr && fo.uhr.el === fo.el && !(fo.wab && fo.wab.ein)) { fo.uhr.z = fo.zeige; fo.uhr.v = fo.tempo; fo.uhr.a = fo.ziel; fo.uhr.ein = false; if (!fo.wab) { fo.uhr.tau = 99; fo.uhr.p0 = (fo.phase - fueWabWeg(FUE_WAB.D)) % 18; } }
      const ruht = !fo.halt && Math.abs(fo.zeige - fo.ziel) < 0.0005 && Math.abs(fo.tempo) < 0.003 && jetzt > fo.fliessBis && fo.knall < 0.01 && !fo.knallT && !fo.tw && !fo.wab && fo.vIst < 0.05 && Math.abs(fo.amp - fo.ampZ) < 0.02;
      if (ruht) { fo.zeige = fo.ziel; fo.tempo = 0; fo.knall = 0; fo.amp = fo.ampZ; fo.vIst = 0; fo.leise = false; malen(); return; }
      fo.raf = requestAnimationFrame(bild);
    };
    fo.raf = requestAnimationFrame(bild);
  };
  /** neuer Stand: gleitet dorthin, beim Erscheinen siehe fueFortErscheinen. Gibt das Element zurück */
  fo.stand = (fertig, gesamt) => {
    const ruhig = fueRuhig();
    const war = fo.el.isConnected;
    const anteil = gesamt ? Math.max(0, Math.min(1, fertig / gesamt)) : 0;
    const geaendert = fo.fertig !== fertig || fo.gesamt !== gesamt;
    if (!war) {
      // Bei 100 % gleich voll, die Flut ohne Animation; sonst siehe fueFortErscheinen
      fo.zeige = anteil; fo.tempo = 0; fo.knall = 0; fo.knallT = 0; fo.funkeBei = null; fo.leise = true; fo.tw = null; fo.zj = anteil; fo.amp = anteil >= 0.999 ? 0 : 2.2;
      if (fo.fin) finale(false, true);
      if (ruhig) fo.wab = null; else fueFortErscheinen(fo, anteil);
    }
    const vorher = fo.tw ? fo.tw.nach : war ? fo.ziel : fo.zj;
    const altF = fo.fertig || 0; fo.fertig = fertig; fo.gesamt = gesamt; fo.ziel = anteil;
    if (war && fertig > altF) fo.funkeBei = anteil;
    // Neuer Stand: das Ziel gleitet weich (langsam an, langsam aus) dorthin, die Feder folgt
    if (!ruhig && Math.abs(anteil - vorher) > 1e-6) { const von = fo.zj === undefined ? fo.zeige : fo.zj; fo.tw = { von, nach: anteil, t0: performance.now(), d: 600 + 600 * Math.abs(anteil - von) }; }
    fo.el.setAttribute('aria-valuemax', String(gesamt)); fo.el.setAttribute('aria-valuenow', String(fertig)); fo.el.setAttribute('aria-valuetext', fueT(`${fertig} von ${gesamt} erledigt`));
    const offen = gesamt - fertig;
    const text = () => schreiben(`${fertig} von ${gesamt} erledigt`, offen ? `noch ${offen} offen` : 'alles geschafft', war && !ruhig);
    if (fo.halt && war) { if (geaendert) fo.textNach = text; } else { fo.textNach = null; text(); }
    if (!ruhig && war && geaendert) fueFortFliessen(fo, 3200);
    if (ruhig && !fo.halt) fo.zeige = anteil;
    start();
    return fo.el;
  };
  fo.start = start;
  if (window.ResizeObserver) new ResizeObserver((e) => { const w = e[0].contentRect.width; if (w && w !== fo.W) { fo.W = w; malen(); } }).observe(fo.svg);
  return fo;
};
