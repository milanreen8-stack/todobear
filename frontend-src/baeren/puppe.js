// Bewegliche Bären für die Karten-Szenen (karten.js). Anders als bei den älteren Szenen läuft alles auf EINER Uhr: Je Bild
// rechnet die Szene Karte und Bär aus derselben Zeit aus. Pfoten und Füße bekommen Zielpunkte auf der Karte (K.punkt) und
// treffen sie deshalb in jedem Bild, auch wenn die Karte kippt, federt oder wegrutscht.
// Stetige Kurve durch Stützpunkte [ms, Wert]: hält zwischen gleichen Werten still, schwingt nie über und bremst an
// Zwischenpunkten nicht auf null ab (kein Stop-and-go wie bei aneinandergehängten Animationen).
const fueKurve = (...p) => {
  const n = p.length; const d = []; const m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => {
    if (t <= p[0][0]) return p[0][1]; if (t >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (t > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0]; const u = (t - p[i][0]) / h; const w = 1 - u;
    return p[i][1] * w * w * (1 + 2 * u) + h * m[i] * u * w * w + p[i + 1][1] * u * u * (3 - 2 * u) - h * m[i + 1] * u * u * w;
  };
};
const fueWeich = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const fueWurf = (t, a, b, hoch) => { const u = (t - a) / (b - a); return u <= 0 || u >= 1 ? 0 : 4 * hoch * u * (1 - u); };
// Feder (Masse 1): k = Härte in 1/s², z = Dämpfungsgrad (1 = kein Nachschwingen). stoss() gibt einen Schubs.
const fueFeder = (k, z, x = 0) => {
  const c = 2 * z * Math.sqrt(k);
  const f = { x, v: 0, stoss: (v) => { f.v += v; }, zu: (ziel, ms) => { let r = ms / 1000; while (r > 0) { const h = Math.min(0.004, r); f.v += ((ziel - f.x) * k - f.v * c) * h; f.x += f.v * h; r -= h; } return f.x; } };
  return f;
};
const FUE_FELL = { hell: '#c98352', mittel: '#a0602e', dunkel: '#7b4218', bauch: '#ffdbc9', nase: '#331200' };
const FUE_PUPPE_KOPF = {
  seite: `<circle cx="-6" cy="-84" r="5.5" fill="${FUE_FELL.dunkel}"/><circle cx="-1" cy="-85" r="7" fill="${FUE_FELL.mittel}"/><ellipse cx="4" cy="-71" rx="16" ry="14" fill="${FUE_FELL.hell}"/><ellipse cx="18" cy="-67" rx="9" ry="6.5" fill="${FUE_FELL.bauch}"/><ellipse class="mu" cx="18" cy="-62.5" rx="3.4" ry="3" fill="#5c2a08"/><ellipse cx="26" cy="-69" rx="3.2" ry="2.5" fill="${FUE_FELL.nase}"/><ellipse class="au" cx="9" cy="-75" rx="2.3" ry="2.3" fill="${FUE_FELL.nase}"/>`,
  vorn: `<circle cx="-16" cy="-76" r="8" fill="${FUE_FELL.mittel}"/><circle cx="16" cy="-76" r="8" fill="${FUE_FELL.mittel}"/><ellipse cx="0" cy="-60" rx="22" ry="18" fill="${FUE_FELL.hell}"/><g class="ge"><ellipse cx="0" cy="-54" rx="8" ry="5" fill="${FUE_FELL.bauch}"/><ellipse class="mu" cx="0" cy="-50.5" rx="3.2" ry="3" fill="#5c2a08"/><ellipse cx="0" cy="-57" rx="3" ry="2.2" fill="${FUE_FELL.nase}"/><ellipse class="au" cx="-8" cy="-64" rx="2.2" ry="2.2" fill="${FUE_FELL.nase}"/><ellipse class="au" cx="8" cy="-64" rx="2.2" ry="2.2" fill="${FUE_FELL.nase}"/></g>`,
};
FUE_PUPPE_KOPF.ruecken = `<circle cx="-16" cy="-76" r="8" fill="${FUE_FELL.mittel}"/><circle cx="16" cy="-76" r="8" fill="${FUE_FELL.mittel}"/><ellipse cx="0" cy="-60" rx="22" ry="18" fill="${FUE_FELL.hell}"/><ellipse cx="0" cy="-64" rx="15" ry="9" fill="${FUE_FELL.mittel}" opacity=".3"/>`;
const FUE_PUPPE_RUMPF = {
  seite: `<circle cx="-21" cy="-29" r="4.5" fill="${FUE_FELL.mittel}"/><ellipse cx="-2" cy="-37" rx="20" ry="23" fill="${FUE_FELL.hell}"/><ellipse cx="6" cy="-33" rx="8" ry="14" fill="${FUE_FELL.bauch}"/>`,
  vorn: `<ellipse cx="0" cy="-28" rx="19" ry="16" fill="${FUE_FELL.hell}"/><ellipse cx="0" cy="-25" rx="10" ry="9" fill="${FUE_FELL.bauch}"/>`,
  ruecken: `<ellipse cx="0" cy="-28" rx="19" ry="16" fill="${FUE_FELL.hell}"/><circle cx="0" cy="-15" r="4.2" fill="${FUE_FELL.mittel}"/>`,
};
// Maße je Ansicht (100 Einheiten = Größe g, Nullpunkt zwischen den Füßen): a/b = hinteres/vorderes oder linkes/rechtes Glied
const FUE_PUPPE_MASS = {
  seite: { sa: [6, -47], sb: [8, -47], ha: [-1, -21], hb: [0, -21], arm: 13, bein: 9.5, hals: [1, -60], ruhA: [4, 21], ruhB: [3, 21], fa: 0, fb: 0, nab: -22 },
  vorn: { sa: [-14, -36], sb: [14, -36], ha: [-6.5, -16], hb: [6.5, -16], arm: 11, bein: 7, hals: [0, -44], ruhA: [-9, 12], ruhB: [9, 12], fa: -6.5, fb: 6.5, nab: -16 },
};
FUE_PUPPE_MASS.ruecken = FUE_PUPPE_MASS.vorn;
/**
 * Eine Puppe: Pose als Felder setzen, dann bild(dt). x/y = Standpunkt der Füße, rot = Drehung um den Standpunkt (Grad),
 * hub = Körper höher (+) oder in der Hocke (-) in Einheiten, neig = Vorlage (+ nach vorn), stauch = Höhe 0,8 bis 1,1,
 * kopf = Kopfdrehung, blick = Gesicht zur Seite (nur vorn), ha/hb und fa/fb = Zielpunkte [x, y] für Pfoten und Füße
 * (null = Pfoten schlenkern, Füße laufen von selbst passend zum Weg; wa/wb/wf = 0 bis 1, wie weit das Ziel gilt), boden = Verschiebung des Untergrunds beim Laufen.
 */
const fuePuppe = (ebenen, g, art = 'seite') => {
  const M = FUE_PUPPE_MASS[art]; const s = g / 100; const vorn = art !== 'seite';
  const huelle = () => { const e = document.createElement('div'); e.className = 'fpup'; e.style.cssText = `position:absolute;pointer-events:none;left:${-g / 2}px;top:${-g * 0.93}px;width:${g}px;height:${g}px;transform-origin:50% 93%`; return e; };
  const glied = (n, farbe, br, fuss) => `<g class="${n}"><path fill="none" stroke="${farbe}" stroke-width="${br}" stroke-linecap="round"/><${fuss ? `ellipse rx="${vorn ? 6.2 : 7.5}" ry="4.2"` : `circle r="${br / 2 + 0.9}"`} fill="${farbe}"/></g>`;
  const svg = (inhalt) => `<svg viewBox="-50 -93 100 100" style="display:block;width:100%;height:100%;overflow:visible">${inhalt}</svg>`;
  const e = huelle(); const arm = huelle(); const dA = vorn ? FUE_FELL.mittel : FUE_FELL.dunkel;
  e.innerHTML = svg(`<ellipse class="sch" cx="0" cy="0" rx="19" ry="3" fill="#000"/>${glied('ba', dA, 11, true)}${vorn ? '' : glied('aa', dA, 9.5)}<g class="ko"><g class="ru">${FUE_PUPPE_RUMPF[art]}</g></g>${glied('bb', FUE_FELL.mittel, 11, true)}<g class="kf">${FUE_PUPPE_KOPF[art]}</g>`);
  arm.innerHTML = svg((vorn ? glied('aa', dA, 9.5) : '') + glied('ab', FUE_FELL.mittel, 10));
  ebenen.vorn.append(e, arm);
  const q = (k) => e.querySelector(k) || arm.querySelector(k);
  const T = { sch: q('.sch'), ko: q('.ko'), kf: q('.kf'), ge: q('.ge'), mu: q('.mu'), au: [...e.querySelectorAll('.au')] };
  ['aa', 'ab', 'ba', 'bb'].forEach((k) => { T[k] = [q('.' + k + ' path'), q('.' + k + ' path').nextSibling]; });
  const P = { e, arm, g, art, x: 0, y: 0, r: 1, rot: 0, hub: 0, neig: 0, stauch: 1, kopf: 0, blick: 0, mund: 0, ha: null, hb: null, fa: null, fb: null, boden: 0, deck: 1, schatten: 1, laenge: 1, wa: 1, wb: 1, wf: 1 };
  let phase = 0; let gang = 0; let alt = null; let dreh = 1; let bl = 900 + Math.random() * 1500; const nick = fueFeder(170, 0.42); let vAlt = 0; const z = (n) => n.toFixed(2);
  /** Hinter der Karte ('hinten') oder davor ('vorn'); pfoten = eigene Ebene der Arme, etwa wenn der Bär über die Kante greift */
  P.ebene = (w, pfoten) => { const A = ebenen[pfoten || w]; if (e.parentNode !== ebenen[w]) { ebenen[w].appendChild(e); A.appendChild(arm); } else if (arm.parentNode !== A) A.appendChild(arm); };
  /** Blickrichtung ohne Übergang setzen (0 = genau von der Seite, schmal) */
  P.wende = (r) => { dreh = r; };
  P.weg = () => { e.remove(); arm.remove(); };
  const rad = Math.PI / 180;
  /** Punkt neben dem Bären (x nach vorn, y nach unten, ab den Füßen) auf der Bühne, dreht sich mit ihm mit */
  P.ort = (x, y) => { const c = Math.cos(P.rot * rad); const d = Math.sin(P.rot * rad); const X = x * (P.r < 0 ? -1 : 1); return [P.x + X * c - y * d, P.y + X * d + y * c]; };
  /** Zubehör am Kopf (Kopfhörer) in den Einheiten der Zeichnung */
  P.kopfteil = (t) => { T.kf.insertAdjacentHTML('beforeend', t); };
  P.bild = (dt) => {
    const lauf = P.x - P.boden; if (alt === null) alt = lauf; const dx = lauf - alt; alt = lauf; const v = dt ? dx / dt : 0;
    const tempo = Math.min(1, Math.abs(v) / 0.05); gang += (tempo - gang) * Math.min(1, dt / 70);
    dreh += Math.max(-dt / 75, Math.min(dt / 75, P.r - dreh));
    const S = Math.min(58, 26 + Math.abs(v) * 130); phase = (phase + dx * Math.sign(P.r) / s / S * 0.55 + 10) % 1;
    const renn = Math.min(1, Math.abs(v) / 0.35);
    // Körper: Stauchen um den Boden, Neigen um die Hüfte
    const st = P.stauch; const br = 1 / Math.sqrt(st); const wipp = gang * (vorn ? 1.2 : 1 + 2.2 * renn) * Math.abs(Math.sin(phase * 2 * Math.PI)); const neig = P.neig + gang * renn * 9 * (vorn ? 0 : Math.sign(v * P.r || 1));
    const co = Math.cos(neig * rad); const si = Math.sin(neig * rad); const hoch = P.hub + wipp;
    const leib = (x, y) => { const X = x * br; const Y = y * st - M.nab * st; return [X * co - Y * si, X * si + Y * co + M.nab * st - hoch]; };
    T.ko.setAttribute('transform', `translate(0 ${z(M.nab * st - hoch)}) rotate(${z(neig)}) scale(${z(br)} ${z(st)}) translate(0 ${-M.nab})`);
    const a = dt ? (v - vAlt) / dt : 0; vAlt = v; nick.stoss(Math.max(-3, Math.min(3, -a * 600 * P.r)) * (vorn ? 0 : 1)); nick.zu(0, dt);
    const [hx, hy] = leib(...M.hals); const kw = P.kopf + neig * 0.35 + Math.max(-16, Math.min(16, nick.x)) + (vorn ? gang * 2.5 * Math.sin(phase * 2 * Math.PI) : 0);
    T.kf.setAttribute('transform', `translate(${z(hx)} ${z(hy)}) rotate(${z(kw)}) translate(${-M.hals[0]} ${-M.hals[1]})`);
    if (T.ge) T.ge.setAttribute('transform', `translate(${z(P.blick * 6)} 0)`);
    bl -= dt; if (bl < -130) bl = 1400 + Math.random() * 2200; const lid = bl < 0 ? 0.12 : 1; T.au.forEach((o) => o.setAttribute('ry', z(2.3 * lid)));
    if (T.mu) { T.mu.setAttribute('ry', z(3 * P.mund)); T.mu.setAttribute('rx', P.mund > 0.02 ? '3.3' : '0'); }
    // Zielpunkt der Bühne in Einheiten der Puppe
    const cr = Math.cos(-P.rot * rad); const sr = Math.sin(-P.rot * rad); const f = Math.abs(dreh) < 0.15 ? 0.15 * (dreh < 0 ? -1 : 1) : dreh;
    const innen = (p) => { const X = p[0] - P.x; const Y = p[1] - P.y; return [(X * cr - Y * sr) / s / f, (X * sr + Y * cr) / s]; };
    const zeichne = (k, A, Z, L, knick, dehn) => {
      let X = Z[0] - A[0]; let Y = Z[1] - A[1]; let D = Math.hypot(X, Y) || 0.01; const max = 2 * L * dehn; if (D > max) { X *= max / D; Y *= max / D; D = max; }
      const b = D < 2 * L ? Math.sqrt(L * L - D * D / 4) * 1.35 * knick : 0; const mx = A[0] + X / 2 + Y / D * b; const my = A[1] + Y / 2 - X / D * b;
      T[k][0].setAttribute('d', `M${z(A[0])} ${z(A[1])}Q${z(mx)} ${z(my)} ${z(A[0] + X)} ${z(A[1] + Y)}`); T[k][1].setAttribute('cx', z(A[0] + X)); return [A[0] + X, A[1] + Y];
    };
    const schwung = Math.sin(phase * 2 * Math.PI) * gang;
    const pfote = (k, S0, ziel, ruh, dir) => {
      const A = leib(...S0); let Z; const g1 = ziel ? (k === 'aa' ? P.wa : P.wb) : 0;
      if (g1 >= 1) Z = innen(ziel); else { const w = (vorn ? 6 : 34 + 16 * renn) * schwung * dir - neig * 0.4; const c = Math.cos(w * rad); const d = Math.sin(w * rad); Z = [A[0] + ruh[0] * c + ruh[1] * d, A[1] + ruh[1] * c - ruh[0] * d]; if (g1 > 0) { const Q = innen(ziel); Z = [Z[0] + (Q[0] - Z[0]) * g1, Z[1] + (Q[1] - Z[1]) * g1]; } }
      const E = zeichne(k, A, Z, M.arm, vorn ? (k === 'aa' ? 1 : -1) : -1, 1.25 * P.laenge); T[k][1].setAttribute('cy', z(E[1]));
    };
    pfote('aa', M.sa, P.ha, M.ruhA, 1); pfote('ab', M.sb, P.hb, M.ruhB, -1);
    const fuss = (k, H0, ziel, ruh, versatz) => {
      const A = leib(...H0); let Z;
      if (ziel && P.wf >= 1) { Z = innen(ziel); Z[1] -= 6.5; } else {
        const u = (phase + versatz) % 1; const weite = vorn ? 5 : S; let fx; let fy = 0;
        if (u < 0.55) fx = weite / 2 - weite * u / 0.55; else { const w = (u - 0.55) / 0.45; const e2 = w * w * (3 - 2 * w); fx = -weite / 2 + weite * e2; fy = Math.sin(w * Math.PI) * (vorn ? 7 : 5 + 9 * renn); }
        Z = [ruh + fx * gang + (ruh || vorn ? 0 : (versatz ? 3 : -3) * (1 - gang)), -6.5 - fy * gang]; if (ziel && P.wf > 0) { const Q = innen(ziel); Z = [Z[0] + (Q[0] - Z[0]) * P.wf, Z[1] + (Q[1] - 6.5 - Z[1]) * P.wf]; }
      }
      const E = zeichne(k, A, Z, M.bein, vorn ? 0 : 1, 1.7); T[k][1].setAttribute('cy', z(E[1] + 2.4)); T[k][1].setAttribute('cx', z(E[0] + (vorn ? 0 : 2.5)));
    };
    fuss('ba', M.ha, P.fa, M.fa, 0.5); fuss('bb', M.hb, P.fb, M.fb, 0);
    T.sch.setAttribute('opacity', z(0.16 * P.schatten));
    const tr = `translate(${z(P.x)}px,${z(P.y)}px) rotate(${z(P.rot)}deg) scaleX(${z(f)})`; e.style.transform = tr; arm.style.transform = tr; e.style.opacity = arm.style.opacity = z(P.deck);
  };
  return P;
};
/**
 * Die Aufgabenkarte als Mitspieler: ein Doppel der Zeile auf der Bühne (die echte Zeile ist solange unsichtbar). So darf sie
 * sich frei bewegen, wird nicht am Zeilenrand abgeschnitten und der Bär kann hinter ihr stehen.
 * x/y = Versatz, rot = Drehung um (ox, oy), sx/sy = Breite und Höhe, luft = Schatten 0 bis 1, clip = clip-path,
 * leer = Rückseite ohne Text 0 bis 1, dreh3 = zusätzliche 3D-Drehung als Text
 */
const fueKarteAus = (ebene, kopie, W, H, rund, grund) => {
  const d = document.createElement('div');
  d.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;border-radius:${rund}`;
  d.innerHTML = '<div style="position:absolute;inset:0;border-radius:inherit;box-shadow:0 1px 3px rgba(0,0,0,.22),0 8px 18px rgba(0,0,0,.24);opacity:0"></div><div style="position:absolute;inset:0;border-radius:inherit"></div>';
  d.lastChild.style.background = grund; d.appendChild(kopie); ebene.appendChild(d);
  const rueck = document.createElement('div'); rueck.style.cssText = `position:absolute;inset:0;border-radius:inherit;opacity:0;background:${grund}`; rueck.innerHTML = '<div style="position:absolute;inset:0;border-radius:inherit;background:rgba(var(--rgb-primary-color),.16);box-shadow:inset 0 0 0 1.5px rgba(var(--rgb-primary-color),.45)"></div>'; d.appendChild(rueck);
  const sch = d.firstChild; const rad = Math.PI / 180;
  const K = { d, W, H, x: 0, y: 0, rot: 0, ox: W / 2, oy: H / 2, sx: 1, sy: 1, luft: 0, deck: 1, dreh3: '', clip: '', leer: 0, mal: 1 };
  /** Punkt (u, v) der Karte in Bühnenkoordinaten */
  K.punkt = (u, v) => { const c = Math.cos(K.rot * rad); const s = Math.sin(K.rot * rad); const X = (u - K.ox) * K.sx; const Y = (v - K.oy) * K.sy; return [K.x + K.ox + X * c - Y * s, K.y + K.oy + X * s + Y * c]; };
  K.nochmal = () => fueKarteAus(ebene, kopie.cloneNode(true), W, H, rund, grund);
  K.abhaken = (e) => { kopie.className = e.className; kopie.classList.remove('sel'); const a = kopie.querySelector('.cb'); const b = e.querySelector('.cb'); if (a && b) a.innerHTML = b.innerHTML; };
  K.bild = () => { d.style.transformOrigin = `${K.ox}px ${K.oy}px`; d.style.transform = `translate(${K.x.toFixed(2)}px,${K.y.toFixed(2)}px) ${K.dreh3} rotate(${K.rot.toFixed(3)}deg) scale(${K.sx.toFixed(4)},${K.sy.toFixed(4)})`; d.style.clipPath = K.clip || 'none'; sch.style.opacity = K.luft.toFixed(2); rueck.style.opacity = K.leer.toFixed(2); d.style.opacity = (K.deck * K.mal).toFixed(3); };
  return K;
};
const fueKarte = (ebene, wr, e, W, H) => {
  // Karten sind zum Teil durchscheinend: der Untergrund wandert mit, sonst liest man durch sie hindurch
  let grund = 'none'; for (let a = wr.parentNode; a; a = a.parentNode || a.host) { const f = a.nodeType === 1 ? getComputedStyle(a).backgroundColor : ''; if (/^rgb\(|^color\([^/]*\)$/.test(f)) { grund = f; break; } }
  const kopie = e.cloneNode(true); kopie.style.cssText += `;width:${W}px;height:${H}px;transition:none;transform:none`; kopie.classList.remove('sel');
  return fueKarteAus(ebene, kopie, W, H, getComputedStyle(wr).borderRadius, grund);
};
/** Gans als Puppe: x/y = Füße, r = Blickrichtung, hals = Halsdrehung (Grad, + nach unten), schlag = Flügelschlag 0 bis 1, sitzt = Körper tiefer 0 bis 1. Die Beine laufen passend zum Weg. */
const fueGansPuppe = (ebene, G) => {
  const e = document.createElement('div'); e.className = 'fgans fpup'; e.style.cssText = `position:absolute;pointer-events:none;left:${-G * 0.46}px;top:${-G * 0.93}px;width:${G}px;height:${G}px;transform-origin:46% 93%`;
  e.innerHTML = FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"'); ebene.appendChild(e);
  const t = {}; ['gb1', 'gb2', 'gr', 'hals', 'fl', 'sn'].forEach((k) => { t[k] = e.querySelector('.' + k); t[k].style.transition = 'none'; });
  const P = { e, G, x: 0, y: 0, r: 1, rot: 0, hals: 0, schlag: 0, sitzt: 0, deck: 1, boden: 0, wipp: 0 }; let alt = null; let ph = 0; let gang = 0; let uhr = 0; let dreh = null; const rad = Math.PI / 180;
  /** Schnabelspitze ab den Füßen */
  P.schnabel = () => { const c = Math.cos(P.hals * rad); const s = Math.sin(P.hals * rad); const X = (12 + 32 * c + 42.5 * s) * G / 100 * P.r; const Y = (-33 + 32 * s - 42.5 * c + 9 * P.sitzt) * G / 100; const a = Math.cos(P.rot * rad); const b = Math.sin(P.rot * rad); return [X * a - Y * b, X * b + Y * a]; };
  P.bild = (dt) => {
    const l = P.x - P.boden; if (alt === null) alt = l; const dx = l - alt; alt = l; uhr += dt; if (dreh === null) dreh = P.r; dreh += Math.max(-dt / 75, Math.min(dt / 75, P.r - dreh)); const f = Math.abs(dreh) < 0.15 ? 0.15 : dreh;
    gang += (Math.min(1, dt ? Math.abs(dx) / dt / 0.04 : 0) - gang) * Math.min(1, dt / 70); ph += dx * P.r / (G * 0.34) * Math.PI; const w = Math.sin(ph) * 24 * gang; const ent = P.sitzt * 9;
    t.gb1.style.transform = `translateY(${-6 * P.sitzt}px) rotate(${w.toFixed(1)}deg)`; t.gb2.style.transform = `translateY(${-6 * P.sitzt}px) rotate(${(-w).toFixed(1)}deg)`; t.gb1.style.opacity = t.gb2.style.opacity = P.sitzt > 0.7 ? 0 : 1;
    t.gr.style.transform = `translateY(${ent.toFixed(1)}px) rotate(${(Math.sin(ph) * 3 * gang + P.wipp).toFixed(1)}deg)`; t.hals.style.transform = `rotate(${P.hals.toFixed(1)}deg)`; t.fl.style.transform = `translateY(${ent.toFixed(1)}px) rotate(${((-25 + 35 * Math.sin(uhr / 38)) * P.schlag).toFixed(1)}deg)`;
    e.style.transform = `translate(${P.x.toFixed(2)}px,${P.y.toFixed(2)}px) rotate(${P.rot.toFixed(2)}deg) scaleX(${f.toFixed(3)})`; e.style.opacity = P.deck.toFixed(2);
  };
  return P;
};
