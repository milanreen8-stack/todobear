// Bühne und Uhr der Bären-Szenen. fueAufbau legt drei Ebenen über den Platz einer Zeile (hinter der Karte, Karte, davor) und
// liefert in A.o die Helfer für die Szenen; A.lauf(szene) führt sie auf: { d: Dauer in ms, weit: seitlicher Abgang,
// zu: ab wann es weitergehen darf (Lücke schließen, Zeile zeigen), bei: [[ms, Aktion]], bild(t, dt) }.
const FUE_KONFETTI = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#8d63d6', '#f08a4b'];
const FUE_BALL = '<svg viewBox="0 0 34 34" style="display:block;width:100%;height:100%;overflow:visible"><path d="M8 4L18 1.5L28 6L32.5 16L29 28L18 32.5L7 29L1.5 17Z" fill="var(--card-background-color)"/><path d="M8 4L18 1.5L28 6L32.5 16L29 28L18 32.5L7 29L1.5 17Z" fill="rgba(var(--rgb-primary-color),.2)" stroke="var(--primary-color)" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 4L14 13L28 6M14 13L9 21L1.5 17M9 21L18 32.5M14 13L23 18L29 28M23 18L32.5 16M9 21L23 18" fill="none" stroke="var(--primary-color)" stroke-width="1" opacity=".55" stroke-linejoin="round"/></svg>';
const FUE_HERZ = '<svg viewBox="0 0 24 24" style="display:block;width:100%;height:100%"><path d="M12 21s-7-4.4-9.3-9C1.2 8.6 3.4 5 7 5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.6 0 5.8 3.6 4.3 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff897d"/></svg>';
/** Folgt f bis T und rollt danach mit dem Schwung von dort aus (Reibung: tau in ms) */
const fueAuslauf = (f, T, tau) => { const v = (f(T) - f(T - 8)) / 8; return (t) => (t < T ? f(t) : f(T) + v * tau * (1 - Math.exp(-(t - T) / tau))); };
const fueMisch = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const fueAufbau = (S, { X0, Y0, W, H, g: gr }, maske = true) => {
  const { fueAn, fueHaptik, fueKruemel, fueHupe } = S.fx; const g = gr || Math.max(52, Math.min(64, H));
  // Am Handy reicht die Bühne bis zum Bildschirmrand. Neben der Leiste am PC läuft der Bär am Listenrand weich ein und aus.
  const breit = S.b.getBoundingClientRect().width; const rl = X0 < 40 ? 0 : X0 - 26; const rr = breit - X0 - W < 40 ? breit : X0 + W + 26; const li = rl - X0 - g * 0.45; const re = rr - X0 + g * 0.45;
  const aussen = document.createElement('div'); aussen.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  if (maske && (rl > 0 || rr < breit)) { const m = `linear-gradient(90deg,${rl > 0 ? `transparent ${rl}px,#000 ${rl + 24}px` : '#000 0'},${rr < breit ? `#000 ${rr - 24}px,transparent ${rr}px` : '#000 100%'})`; aussen.style.webkitMaskImage = m; aussen.style.maskImage = m; }
  const l = document.createElement('div'); l.style.cssText = `position:absolute;left:${X0}px;top:${Y0}px;width:${W}px;height:${H}px`; aussen.appendChild(l); S.b.appendChild(aussen);
  const E = {}; ['hinten', 'mitte', 'vorn'].forEach((k) => { E[k] = document.createElement('div'); E[k].style.cssText = 'position:absolute;inset:0'; l.appendChild(E[k]); });
  const puppen = []; const karten = [];
  /** Requisit mit Ankerpunkt (ox, oy): setze() legt diesen Punkt auf (x, y) und dreht darum */
  const ding = (w, h, html, ox = 0, oy = 0, ebene = 'vorn') => { const d = fueEl(E[ebene], 0, 0, w, h, html); d.style.opacity = '0'; d.style.transformOrigin = `${ox}px ${oy}px`; return { e: d, weg: () => d.remove(), setze: (x, y, rot = 0, deck = 1, sx = 1, sy = 1) => { d.style.transform = `translate(${(x - ox).toFixed(2)}px,${(y - oy).toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`; d.style.opacity = deck.toFixed(2); } }; };
  const o = {
    W, H, g, li, re, X0, Y0, ding, impuls: fueHaptik, hupe: (x, y) => fueHupe(E.vorn, x, y), kurve: fueKurve, w: fueWeich, wurf: fueWurf, feder: fueFeder,
    puppe: (a, gross, innen) => { let eb = E; if (innen) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;overflow:hidden;border-radius:inherit'; E.hinten.appendChild(d); eb = { hinten: d, vorn: d }; } const p = fuePuppe(eb, gross || g, a); puppen.push(p); return p; },
    gans: (G = 66, ebene = 'vorn') => { const p = fueGansPuppe(E[ebene], G); puppen.push(p); return p; },
/** Wie ding, aber nach der linken oberen Ecke gesetzt und um die Mitte gedreht (Stift und Stempel: um die Spitze, den Griff) */
    teil: (w, h, html, ebene) => { if (html === FUE_STIFT) return ding(w, h, html, 0, 4, ebene); const [ox, oy] = html === FUE_STEMPEL ? [15, 5] : [w / 2, h / 2]; const d = ding(w, h, html, ox, oy, ebene); return { e: d.e, weg: d.weg, setze: (x, y, rot, deck) => d.setze(x + ox, y + oy, rot, deck) }; },
    doppel: () => { const k = o.K.nochmal(); karten.push(k); return k; },
    boden: (an) => { l.style.clipPath = an ? 'inset(-3000px -3000px -1px -3000px)' : 'none'; },
    staub: (x, y, n) => fueKruemel(E.vorn, x, y - 5, 'var(--secondary-text-color)', n, () => (Math.random() - 0.5) * 60, () => -4 - Math.random() * 16),
    tropfen: (x, y) => fueKruemel(E.vorn, x, y - 4, '#64b5f6', 14, () => (Math.random() - 0.5) * 90, () => -14 - Math.random() * 52),
    kruemel: (x, y, farbe, n, dx, dy) => fueKruemel(E.vorn, x, y, farbe, n, dx, dy),
    ring: (x, y) => { const d = fueEl(E.vorn, x - 20, y - 20, 40, 40, '<div style="width:100%;height:100%;border-radius:50%;border:2.5px solid var(--primary-color);box-sizing:border-box"></div>'); fueAn(d, [{ transform: 'scale(.5)', opacity: 0.9 }, { transform: 'scale(1.5)', opacity: 0 }], 420, 'ease-out').then(() => d.remove()); },
    glanz: (x, y) => { const d = fueEl(E.vorn, x - 7, y - 7, 14, 14, '<div style="color:#ffd54f;font-size:14px;line-height:14px;text-align:center">✦</div>'); fueAn(d, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.5) rotate(90deg)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], 600).then(() => d.remove()); },
    herz: (x, y) => { const d = fueEl(E.vorn, x - 7, y - 7, 14, 14, FUE_HERZ); fueAn(d, [{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { transform: 'translate(3px,-22px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translate(-3px,-46px) scale(.8)', opacity: 0 }], 1000).then(() => d.remove()); },
    // Konfetti: hoch werfen, dann mit der Schwerkraft fallen (Weg quer und hoch getrennt, damit ein echter Bogen entsteht)
    konfetti: (x, y, n, weit = 200, hoch = 120) => { for (let i = 0; i < n; i++) { const a = fueEl(E.vorn, x, y, 7, 5, `<div style="width:100%;height:100%;background:${FUE_KONFETTI[i % 6]};border-radius:${i % 2 ? '50%' : '2px'}"></div>`); const dx = weit * (0.15 + Math.random() * 0.85); const h = hoch * (0.3 + Math.random() * 0.8); const dr = Math.random() * 900 - 450; const kf = []; for (let j = 0; j <= 8; j++) { const u = j / 8; kf.push({ transform: `translate(${(dx * (1 - (1 - u) ** 1.7)).toFixed(1)}px,${(-4 * h * u * (1 - u * 1.35)).toFixed(1)}px) rotate(${(dr * u).toFixed(0)}deg)`, opacity: j < 6 ? 1 : (8 - j) / 2 }); } fueAn(a, kf, 1100 + Math.random() * 500, 'linear').then(() => a.remove()); } },
    puff: (x, y, r = 16, farbe = '#a8abb4') => { const d = fueEl(E.vorn, x - r / 2, y - r / 2, r, r, `<div style="width:100%;height:100%;border-radius:50%;background:${farbe}"></div>`); fueAn(d, [{ opacity: 0.6, transform: 'scale(.6)' }, { opacity: 0, transform: `translate(${(Math.random() - 0.5) * 24}px,-10px) scale(2.4)` }], 900, 'ease-out').then(() => d.remove()); },
    schnur: (farbe, dicke, ebene = 'hinten') => { const d = fueEl(E[ebene], 0, 0, W, H, `<svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path fill="none" stroke="${farbe}" stroke-width="${dicke}" stroke-linecap="round"/></svg>`); const p = d.querySelector('path'); d.style.opacity = '0'; return { setze: (a, b, durch, deck) => { p.setAttribute('d', `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 + durch).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`); d.style.opacity = deck; } }; },
    // Haltungen, die viele Szenen brauchen
    /** Überschlag um die Körpermitte (cx, cy); eng = 0 gestreckt bis 1 eingerollt */
    salto: (b, cx, cy, grad, eng = 1) => { const r = grad * Math.PI / 180; const h = b.g * 0.42; b.rot = grad; b.x = cx - Math.sin(r) * h; b.y = cy + Math.cos(r) * h; b.boden = b.x; b.schatten = 0; b.neig = 18 * eng; const s = 1 - eng; b.wf = b.wa = b.wb = 1; b.fa = b.ort(9 * eng - 4, -13 * eng); b.fb = b.ort(11 * eng, -12 * eng); b.ha = b.ort(12 * eng + 4, -b.g * (0.35 + 0.55 * s)); b.hb = b.ort(14 * eng + 8, -b.g * (0.32 + 0.58 * s)); },
    /** Sitzt auf (x, y), Beine nach vorn; w = Übergang vom Stehen */
    sitzt: (b, x, y, w = 1, bein = 0) => { b.x = x; b.y = y; b.boden = x; b.hub = -15 * w; b.wf = w; b.fa = b.ort(b.g * 0.28, -2 + bein); b.fb = b.ort(b.g * 0.33, -2 - bein); },
    /** Beide Arme hoch, h = 0 (Hüfte) bis 1 (über dem Kopf) */
    arme: (b, h, w = 1, zappel = 0) => { b.wa = b.wb = w; const y = -b.g * (0.3 + 0.55 * h); const q = b.art !== 'seite' ? [-0.3, 0.3] : [-0.14, 0.32]; b.ha = b.ort(b.g * q[0], y + zappel); b.hb = b.ort(b.g * q[1], y - zappel); },
    winkt: (b, t, w = 1) => { b.wb = w; b.hb = b.ort(b.g * 0.32 + Math.sin(t / 75) * b.g * 0.09, -b.g * 0.78); b.kopf = 6 * w; b.mund = Math.max(b.mund, w * 0.9); },
    los: (b) => { b.ha = b.hb = b.fa = b.fb = null; },
  };
  const A = { E, l, o, puppen, karten, g };
  /** Uhr: ruft fn(t, dt) je Bild auf, bis die Szene endet oder fn false liefert */
  A.takt = (fn, fehler, tempo = 1) => {
    let t = 0; let vor = 0; const zeig = (dt) => { const r = fn(t, dt); karten.forEach((k) => k.bild()); puppen.forEach((p) => p.bild(dt)); return r; };
    const sicher = (dt) => { try { return zeig(dt); } catch (x) { console.warn('TodoBear: Bären-Szene', A.name, x); fehler(); return false; } };
    const bild = (jetzt) => { if (S.ab || S.zu) return; const dt = vor ? Math.min(50, jetzt - vor) : 0; vor = jetzt; t += dt * tempo; if (sicher(dt) !== false) requestAnimationFrame(bild); };
    if (sicher(0) !== false) requestAnimationFrame(bild);
  };
  /** Führt eine Szene auf; melden() genau einmal bei sz.zu, spätestens am Ende. jeBild(t) läuft vor jedem Bild */
  A.lauf = (sz, melden, jeBild) => {
    const bei = [...sz.bei, [sz.zu, melden]].sort((a, b) => a[0] - b[0]);
    // Am breiten Bildschirm sind die Wege länger: dort laufen die Szenen, in denen die Karte seitlich hinausgeht, etwas ruhiger
    A.takt((t, dt) => { if (jeBild) jeBild(t); while (bei.length && bei[0][0] <= t) bei.shift()[1](); sz.bild(t, dt); if (t < sz.d) return true; melden(); S.ende(); return false; }, () => { melden(); S.ende(); }, sz.weit ? Math.max(0.72, Math.min(1, (420 / W) ** 0.35)) : 1);
  };
  return A;
};
// Abhaken: Führt eine Karten-Szene auf. fertig() (Lücke schließen und speichern) kommt, sobald die Karte weg ist; die Bären dürfen
// danach noch abgehen. Beim Abbruch blendet die ganze Bühne samt Karte aus (fueSzene).
const fueBaerKarte = (wurzel, wr, e, tick, art, fertig) => {
  const S = fueSzene(wurzel); const r = wr.getBoundingClientRect(); const W = r.width; const H = r.height;
  let gemeldet = false; const melden = () => { if (!gemeldet) { gemeldet = true; tick(); fertig(); } };
  const A = fueAufbau(S, { X0: r.left - S.b._o.x, Y0: r.top - S.b._o.y, W, H }); const { o } = A; A.name = art;
  const c0 = e.querySelector('.cb'); const c1 = c0 ? c0.getBoundingClientRect() : { left: r.left + 18, top: r.top + H / 2 - 12, width: 24, height: 24 };
  const K = fueKarte(A.E.mitte, wr, e, W, H); A.karten.push(K); let zeile = wr; let echt = e; let zeigen = false; let da = false;
  Object.assign(o, { K, cb: [c1.left + c1.width / 2 - r.left, c1.top + c1.height / 2 - r.top], haken: () => { tick(); A.karten.forEach((k) => k.abhaken(e)); }, zeileZeigen: () => { zeigen = true; echt.style.visibility = ''; } });
  S.beiAbbruch.push(() => { tick(); setTimeout(melden, 160); });
  A.lauf(FUE_KARTEN_SZENEN[art](o), melden, (t) => {
    // Die Liste kann mitten in der Szene neu gebaut werden (Abgleich): auch die neue Zeile bleibt unsichtbar
    if (!zeile.isConnected && !gemeldet && wr.dataset.uid) { const n = wurzel.querySelector(`.wr[data-uid="${CSS.escape(wr.dataset.uid)}"]`); if (n && n !== zeile) { zeile = n; echt = n.querySelector(':scope > .t') || n; if (!zeigen) echt.style.visibility = 'hidden'; } }
    // Erst wenn die Bühne eingeblendet ist, übernimmt das Doppel; sonst flackert die Zeile
    if (!da && t > 170) { da = true; echt.style.visibility = 'hidden'; }
  });
};
