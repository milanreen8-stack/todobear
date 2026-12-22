const fueRuhig = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// Bären-Animationen pro Gerät aus (Schalter hinter dem Avatar in der To-Do-App, localStorage fue-baer-aus).
const fueBaerAus = () => fueMerk('fue-baer-aus') === '1';
const fueZaehl = (k) => {
  if (k.startsWith('fue-baer') && fueBaerAus()) return false;
  const neuZiel = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); return Math.max(2, Math.min(5, Math.round(3 + z * 1))); };
  let s = {}; try { s = JSON.parse(fueMerk(k) || '{}') || {}; } catch (e) { s = {}; }
  if (!s.z) s.z = neuZiel();
  s.n = (s.n || 0) + 1;
  const pause = Date.now() - (window.__fueBaerZuletzt || 0) < 10000;
  const los = s.n >= s.z && !pause; if (los) { s.n = 0; s.z = neuZiel(); window.__fueBaerZuletzt = Date.now() + 60000; }
  fueMerk(k, JSON.stringify(s)); return los;
};
const FUE_BAER_CSS = '.fbaer{position:absolute;pointer-events:none}.fbaer svg{display:block;width:100%;height:100%;overflow:visible}.fbaer .l1{transform-origin:33.5px 80px}.fbaer .l2{transform-origin:46.5px 80px}.fbaer .ar{transform-origin:54px 60px}.fbaer .al{transform-origin:26px 60px}.fbaer.lauf .l1{animation:fbs .28s ease-in-out infinite alternate}.fbaer.lauf .l2{animation:fbs .28s ease-in-out infinite alternate-reverse}.fbaer.lauf .kp{animation:fbob .28s ease-in-out infinite alternate}.fbaer.wink .ar{animation:fwk .3s ease-in-out infinite alternate}@keyframes fbs{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}@keyframes fbob{from{transform:translateY(0)}to{transform:translateY(-2px)}}@keyframes fwk{from{transform:rotate(-10deg)}to{transform:rotate(-70deg)}}.fsb{position:absolute;pointer-events:none}.fsb .dreh{width:100%;height:100%;transition:transform .14s ease-in-out}.fgans .dreh{transition:transform .14s ease-in-out}.fsb.links .dreh{transform:scaleX(-1)}.fsb svg{display:block;width:100%;height:100%;overflow:visible}.fsb .nb,.fsb .fb{transform-origin:47px 72px}.fsb .na{transform-origin:58px 44px}.fsb .fa{transform-origin:56px 44px}.fsb.geht .nb{animation:fbs2 .32s ease-in-out infinite alternate}.fsb.geht .fb{animation:fbs2 .32s ease-in-out infinite alternate-reverse}.fsb.geht .kp{animation:fbob .16s ease-in-out infinite alternate}.fsb.geht:not(.schiebt):not(.zieht) .na{animation:farm .32s ease-in-out infinite alternate-reverse}.fsb.geht:not(.schiebt):not(.zieht) .fa{animation:farm .32s ease-in-out infinite alternate}.fsb.schiebt .na,.fsb.schiebt .fa{transform:rotate(-8deg)}.fsb.schiebt .kp{transform:rotate(4deg)}.fsb .rumpf{transform-origin:45px 76px;transition:transform .2s}.fsb.geht .rumpf,.fsb.schiebt .rumpf,.fsb.zieht .rumpf{transform:rotate(12deg)}.fsb.renn .nb{animation-duration:.17s}.fsb.renn .fb{animation-duration:.17s}.fbaer .kopf{transform-origin:40px 34px}.fbaer.klatsch .al{animation:fkl .22s ease-in-out infinite alternate}.fbaer.klatsch .ar{animation:fkr .22s ease-in-out infinite alternate}@keyframes fkl{from{transform:rotate(0)}to{transform:rotate(-45deg)}}@keyframes fkr{from{transform:rotate(0)}to{transform:rotate(45deg)}}.fgans .gb1,.fgans .gb2{transform-origin:48px 74px}.fgans .hals{transform-origin:58px 60px}.fgans .gr{transform-origin:40px 80px}.fgans .fl{transform-origin:52px 56px}.fgans .sn{transform-origin:79px 17px}.fgans.links .dreh{transform:scaleX(-1)}.fgans.watschel .gb1{animation:fgw .22s ease-in-out infinite alternate}.fgans.watschel .gb2{animation:fgw .22s ease-in-out infinite alternate-reverse}.fgans.flatter .fl{animation:ffl .12s ease-in-out infinite alternate}@keyframes fgw{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}@keyframes ffl{from{transform:rotate(10deg)}to{transform:rotate(-60deg)}}.fsb.sitzt .nb,.fsb.sitzt .fb{transform:rotate(-80deg)}.fsb.sitzt .na,.fsb.sitzt .fa{transform:rotate(18deg)}.fsb.hoch.sitzt .na{transform:rotate(-110deg)}.fsb.streich .na{animation:fstr .35s ease-in-out infinite alternate}@keyframes fstr{from{transform:rotate(-10deg)}to{transform:rotate(15deg)}}.fsb.wink .na{animation:fwk2 .3s ease-in-out infinite alternate}@keyframes fwk2{from{transform:rotate(-80deg)}to{transform:rotate(-130deg)}}.fsb .kopf2{transform-origin:46px 30px}.fsb.nick .kopf2{animation:fni .25s ease-in-out 2 alternate}@keyframes fni{from{transform:rotate(0)}to{transform:rotate(12deg)}}.fsb .na,.fsb .fa{transition:transform .15s}.fsb.haengt .na,.fsb.haengt .fa{transform:rotate(75deg)}.fsb.haengt.geht .na{animation:fhg .32s ease-in-out infinite alternate}.fsb.haengt.geht .fa{animation:fhg .32s ease-in-out infinite alternate-reverse}@keyframes fhg{from{transform:rotate(60deg)}to{transform:rotate(90deg)}}.fsb.trag .na,.fsb.trag .fa{transform:rotate(-70deg)}.fsb.hoch .na{transform:rotate(-100deg)}.fbaer .al,.fbaer .ar{transition:transform .15s}.fbaer.fang .al{transform:rotate(70deg)}.fbaer.fang .ar{transform:rotate(-70deg)}.fbaer.zieh .al{transform:rotate(80deg)}.fbaer.zieh .ar{transform:rotate(-80deg)}.fbaer.halt .al{transform:rotate(40deg)}.fbaer.halt .ar{transform:rotate(-40deg)}.fbaer.jubel .al{transform:rotate(100deg)}.fbaer.jubel .ar{transform:rotate(-100deg)}.fbaer.tipp .al{animation:fta .16s ease-in-out infinite alternate}.fbaer.tipp .ar{animation:fta .16s ease-in-out infinite alternate-reverse}.fbaer.bauch .al{animation:fba .3s ease-in-out infinite alternate}@keyframes fba{from{transform:rotate(40deg) translateY(0)}to{transform:rotate(55deg) translateY(3px)}}@keyframes fta{from{transform:translateY(0)}to{transform:translateY(-4px)}}.fsb.zieht .na,.fsb.zieht .fa{transform:rotate(160deg)}.fsb.zieht .kp{transform:rotate(8deg)}.fsb.tippt .na{animation:ftipp .35s ease-in-out 1}@keyframes fbs2{from{transform:rotate(-28deg)}to{transform:rotate(28deg)}}@keyframes farm{from{transform:rotate(-30deg)}to{transform:rotate(20deg)}}@keyframes ftipp{0%,100%{transform:rotate(0)}50%{transform:rotate(55deg)}}';
const FUE_BAER_SVG = '<svg viewBox="0 0 80 100"><g class="l1"><rect x="28" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="l2"><rect x="41" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="kp"><ellipse cx="40" cy="66" rx="19" ry="16" fill="#c98352"/><ellipse cx="40" cy="69" rx="10" ry="9" fill="#ffdbc9"/><g class="al"><ellipse cx="22" cy="62" rx="7" ry="5" fill="#a0602e"/></g><g class="ar"><ellipse cx="58" cy="62" rx="7" ry="5" fill="#a0602e"/></g><circle cx="24" cy="18" r="8" fill="#a0602e"/><circle cx="56" cy="18" r="8" fill="#a0602e"/><g class="kopf"><ellipse cx="40" cy="34" rx="22" ry="18" fill="#c98352"/><ellipse cx="40" cy="40" rx="8" ry="5" fill="#ffdbc9"/><ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/><circle cx="32" cy="30" r="2.2" fill="#331200"/><circle cx="48" cy="30" r="2.2" fill="#331200"/></g></g></svg>';
const FUE_WAGEN_SVG = '<svg viewBox="0 0 70 60" style="display:block;width:100%;height:100%"><circle cx="28" cy="30" r="5" fill="#f08a4b"/><path d="M38 33Q44 24 51 28" stroke="#f5c542" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#8d63d6"><circle cx="57" cy="27" r="2.4"/><circle cx="60" cy="31" r="2.4"/><circle cx="55" cy="31" r="2.4"/><circle cx="58" cy="35" r="2.4"/></g><rect x="27" y="0" width="7" height="20" rx="3.5" fill="#e0a15a" transform="rotate(32 30 10)"/><path d="M27 6l3 2M26 10l3 2M25 14l3 2" stroke="#b9773f" stroke-width="1.2" stroke-linecap="round" transform="rotate(32 30 10)"/><circle cx="21" cy="11" r="6" fill="#4f9a5b"/><circle cx="24" cy="8" r="4.5" fill="#7ccf8a"/><path d="M38 5l4-4 4 4v12h-8z" fill="#f1f0f4"/><rect x="38" y="9" width="8" height="4" fill="#4f8fe0"/><rect x="49" y="5" width="6" height="12" rx="2" fill="#4f9a5b"/><rect x="50.5" y="1" width="3" height="5" rx="1" fill="#4f9a5b"/><circle cx="60" cy="12" r="4.6" fill="#ff5449"/><path d="M60 7.5q1-2 3-2" stroke="#4f9a5b" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M17 24H63M19 32H60" stroke="#8e9099" stroke-width="1.5" opacity=".55"/><path d="M2 6h10l8 34h38l8-24H16" stroke="#8e9099" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="26" cy="52" r="5" fill="#5d5f67"/><circle cx="54" cy="52" r="5" fill="#5d5f67"/></svg>';
const fueBuehne = (wurzel) => {
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden';
  b.innerHTML = `<style>${FUE_BAER_CSS}</style>`;
  wurzel.appendChild(b);
  const o = b.getBoundingClientRect(); b._o = { x: o.left, y: o.top };
  return b;
};
const FUE_BAER_SEITE_SVG = '<div class="dreh"><svg viewBox="0 0 100 100"><g class="fb"><rect x="40" y="70" width="10" height="20" rx="5" fill="#7b4218"/><ellipse cx="48" cy="89" rx="7" ry="4" fill="#7b4218"/></g><g class="fa"><rect x="54" y="40" width="24" height="9" rx="4.5" fill="#7b4218"/></g><g class="kp"><circle cx="25" cy="64" r="4.5" fill="#a0602e"/><g class="rumpf"><ellipse cx="44" cy="56" rx="20" ry="23" fill="#c98352"/><ellipse cx="52" cy="60" rx="8" ry="14" fill="#ffdbc9"/></g><g class="kopf2"><circle cx="40" cy="9" r="5.5" fill="#7b4218"/><circle cx="45" cy="8" r="7" fill="#a0602e"/><ellipse cx="50" cy="22" rx="16" ry="14" fill="#c98352"/><ellipse cx="64" cy="26" rx="9" ry="6.5" fill="#ffdbc9"/><ellipse cx="72" cy="24" rx="3.2" ry="2.5" fill="#331200"/><circle cx="55" cy="18" r="2.3" fill="#331200"/></g></g><g class="nb"><rect x="41" y="70" width="11" height="20" rx="5.5" fill="#a0602e"/><ellipse cx="50" cy="89" rx="7.5" ry="4.2" fill="#a0602e"/></g><g class="na"><rect x="55" y="40" width="25" height="10" rx="5" fill="#a0602e"/><circle cx="79" cy="45" r="5.5" fill="#a0602e"/></g></svg></div>';
const fueBaerSeite = (eltern, g) => {
  const e = document.createElement('div'); e.className = 'fsb';
  e.style.cssText = `left:0;top:0;width:${g}px;height:${g}px`;
  e.innerHTML = FUE_BAER_SEITE_SVG; eltern.appendChild(e); return e;
};
const fueSchritt = (g) => 2 * 28 * Math.sin(28 * Math.PI / 180) * (g / 100) / 320;
// Szenen-Werkzeuge. Jede Bären-Szene bekommt eigene Kopien (fueWerkzeug(S)): nach einem Abbruch (S.ab) starten keine
// neuen Bewegungen, Pausen enden nie und Vibrationen bleiben aus. Die Szene steht damit still, ohne dass jede Szene
// selbst darauf achten muss; aufgeräumt wird über S.beiAbbruch. Gehen fährt kurz an und bremst ab (linear()-Kurve),
// in der Mitte bleibt es bei Schrittgeschwindigkeit, damit die Füße nicht rutschen.
const FUE_NIE = new Promise(() => {});
const FUE_LIN = (() => { try { return !!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (e) { return false; } })();
const fueRampe = (a) => {
  if (!FUE_LIN || !(a > 0.01)) return 'linear';
  a = Math.min(0.45, a); const k = 1 / (1 - a); const p = [];
  for (let i = 0; i <= 5; i++) { const t = a * i / 5; p.push([k * t * t / (2 * a), t]); }
  for (let i = 5; i >= 0; i--) { const t = 1 - a * i / 5; const u = 1 - t; p.push([1 - k * u * u / (2 * a), t]); }
  return `linear(${p.map(([y, t]) => `${y.toFixed(4)} ${(t * 100).toFixed(2)}%`).join(',')})`;
};
const fueBaerEl = (eltern, x, y, g) => {
  const e = document.createElement('div'); e.className = 'fbaer';
  e.style.cssText = `left:${x}px;top:${y}px;width:${g * 0.8}px;height:${g}px`;
  e.innerHTML = FUE_BAER_SVG; eltern.appendChild(e); return e;
};
const fueSpur = (b, r, rund) => {
  const l = document.createElement('div');
  l.style.cssText = `position:absolute;left:${r.left - b._o.x}px;top:${r.top - b._o.y}px;width:${r.width}px;height:${r.height}px;overflow:hidden;border-radius:${rund}px`;
  b.appendChild(l); return l;
};
const fueEl = (l, x, y, wd, ht, html) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;pointer-events:none;left:${x}px;top:${y}px;width:${wd}px;height:${ht}px`; d.innerHTML = html; l.appendChild(d); return d; };
const fueSeitBaer = (l, x, y, g, links) => { const b = fueBaerSeite(l, g); b.style.left = `${x}px`; b.style.top = `${y}px`; if (links) b.classList.add('links'); return b; };
const FUE_GANS_SVG = '<div class="dreh" style="position:absolute;inset:0"><svg viewBox="0 0 100 100" style="display:block;width:100%;height:100%;overflow:visible"><g class="gb2"><path d="M48 74V91" stroke="#d9743a" stroke-width="4" stroke-linecap="round"/><rect x="45" y="89" width="13" height="5" rx="2.5" fill="#d9743a"/></g><g class="gr"><path d="M20 56Q10 50 5 52Q8 62 18 66Z" fill="#dfe1e8" stroke="#dfe1e8" stroke-width="3" stroke-linejoin="round"/><g class="hals"><path d="M60 58C70 46 63 32 70 20" stroke="#dfe1e8" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="72" cy="18" r="9" fill="#dfe1e8"/><circle cx="75" cy="15.5" r="2" fill="#1a1c20"/><path class="sn" d="M79 14.5Q86 14 90 17.5Q86 20 79 20Z" fill="#f08a4b"/><path d="M79 19.5Q85 20.5 87 21.5Q84 23.5 79 23Z" fill="#d9743a"/></g><rect x="16" y="47" width="58" height="34" rx="17" fill="#dfe1e8"/><ellipse cx="46" cy="72" rx="20" ry="7" fill="#f4f4f8"/></g><g class="gb1"><path d="M44 74V91" stroke="#f08a4b" stroke-width="4" stroke-linecap="round"/><rect x="41" y="89" width="13" height="5" rx="2.5" fill="#f08a4b"/></g></svg></div>';
const FUE_GANS_FLUEGEL_SVG = '<div class="dreh" style="position:absolute;inset:0"><svg viewBox="0 0 100 100" style="display:block;width:100%;height:100%;overflow:visible"><g class="fl"><path d="M24 60Q34 48 56 55Q46 70 24 60Z" fill="#c4c6d0"/></g></svg></div>';
const fueWerkzeug = (S) => {
  const fueAn = (el, k, d, ease) => {
    if (S.ab) return FUE_NIE;
    const a = el.animate(k, { duration: d, easing: ease || 'ease', fill: 'forwards' });
    const w = () => (S.ab ? FUE_NIE : undefined);
    return a.finished.then(w, w);
  };
  const fuePause = (ms) => (S.ab ? FUE_NIE : new Promise((r) => { const t = setTimeout(() => { S.zeiten.delete(t); if (!S.ab) r(); }, ms); S.zeiten.add(t); }));
  const fueZeit = (fn, ms) => { const t = setTimeout(() => { S.zeiten.delete(t); if (!S.ab) fn(); }, ms); S.zeiten.add(t); return t; };
  const fueTakt = (fn, ms) => { const t = setInterval(() => { if (!S.ab) fn(); }, ms); S.takte.add(t); return t; };
  const fueRaf = (dauer, fn) => (S.ab ? FUE_NIE : new Promise((r) => {
    const t0 = performance.now();
    const bild = (jetzt) => { if (S.ab) return; const t = Math.min(1, (jetzt - t0) / dauer); fn(t); if (t < 1) requestAnimationFrame(bild); else r(); };
    requestAnimationFrame(bild);
  }));
  const fueVibra = (art) => { if (!S.ab) fueHaptik(art); };
  const fueWegZeit = (dist, v) => { const D = Math.abs(dist) / v; const r = FUE_LIN ? Math.min(110, D * 0.25) : 0; const d = Math.max(1, D + r); return { d, ease: fueRampe(r / d) }; };
  const fueWeg = (el, von, bis, v) => { const z = fueWegZeit(bis - von, v); return fueAn(el, [{ transform: `translateX(${von}px)` }, { transform: `translateX(${bis}px)` }], z.d, z.ease); };
  const fueGehen = (br, von, bis, g) => { br.classList.add('geht'); return fueWeg(br, von, bis, fueSchritt(g)); };
  const fueLauf = (b, von, bis, g, f) => { b.classList.add('geht'); if (f) b.classList.add('renn'); return fueWeg(b, von, bis, fueSchritt(g) * (f || 1)); };
  const fueKruemel = (l, x, y, farbe, n, dx, dy) => { for (let k = 0; k < n; k++) { const d = fueEl(l, x, y, 5, 5, `<div style="width:100%;height:100%;border-radius:50%;background:${farbe}"></div>`); fueAn(d, [{ transform: 'translate(0,0) scale(1)', opacity: 0.7 }, { transform: `translate(${dx()}px,${dy()}px) scale(.3)`, opacity: 0 }], 500).then(() => d.remove()); } };
  const fuePicken = async (ga) => {
    const sn = ga.querySelector('.sn'); const hals = ga.querySelector('.hals'); const gr = ga.querySelector('.gr');
    await fueAn(sn, [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(0)' }], 260);
    fueAn(gr, [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(8deg)', offset: 0.75 }, { transform: 'rotate(0)' }], 620, 'ease-in-out');
    await fueAn(hals, [{ transform: 'rotate(0)' }, { transform: 'rotate(78deg)', offset: 0.35 }, { transform: 'rotate(70deg)', offset: 0.5 }, { transform: 'rotate(78deg)', offset: 0.62 }, { transform: 'rotate(0)' }], 620, 'ease-in-out');
  };
  const fueHupe = (l, x, y) => { const t = fueEl(l, x, y, 44, 16, '<div style="font-size:12px;font-weight:600;color:var(--secondary-text-color)">Hupp!</div>'); fueAn(t, [{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-10px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-18px)', opacity: 0 }], 700).then(() => t.remove()); };
  const fueHerz = (l, x, y) => { const h = fueEl(l, x, y, 10, 10, '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 9L1 5A2.2 2.2 0 1 1 5 2A2.2 2.2 0 1 1 9 5Z" fill="#ff6f61"/></svg>'); fueAn(h, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-24px)', opacity: 0 }], 900).then(() => h.remove()); };
  return { fueAn, fuePause, fueZeit, fueTakt, fueRaf, fueHaptik: fueVibra, fueWeg, fueWegZeit, fueGehen, fueLauf, fueKruemel, fuePicken, fueHupe, fueHerz };
};
const { fueAn, fuePause } = fueWerkzeug({ ab: false, zeiten: new Set(), takte: new Set() });
// Rahmen einer Bären-Szene: eigene Bühne (oder o.box), Werkzeuge in S.fx, sanftes Ein- und Ausblenden.
// Macht der Nutzer weiter (Tippen, Klicken, Scrollen, Taste), blendet die Bühne in 0,2 s aus und S.beiAbbruch räumt auf.
// o.ignorier(ev) nimmt Eingaben aus (Tipp-Bären: Tippen ins Eingabefeld), o.baer: false für Szenen ohne Bär.
const fueSzene = (wurzel, o = {}) => {
  const b = o.box || fueBuehne(wurzel);
  const S = { b, ab: false, zu: false, zeiten: new Set(), takte: new Set(), beiAbbruch: [], ignorier: o.ignorier || null };
  S.vorbei = new Promise((r) => { S.vorbeiR = r; }); S.fx = fueWerkzeug(S);
  if (!o.box) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
  const EV = ['pointerdown', 'keydown', 'wheel', 'touchstart']; const opt = { capture: true, passive: true };
  const hoer = (ev) => { if (S.ab || S.zu || (S.ignorier && S.ignorier(ev))) return; S.abbrechen(); };
  const an = setTimeout(() => EV.forEach((t) => window.addEventListener(t, hoer, opt)), o.schonzeit || 220);
  const ruhe = () => {
    clearTimeout(an); EV.forEach((t) => window.removeEventListener(t, hoer, opt));
    S.zeiten.forEach((t) => clearTimeout(t)); S.zeiten.clear(); S.takte.forEach((t) => clearInterval(t)); S.takte.clear();
    if (o.baer !== false) window.__fueBaerZuletzt = Date.now();
  };
  const ausblenden = (ms) => {
    const weg = () => b.remove(); let op = 1; try { op = parseFloat(getComputedStyle(b).opacity); } catch (e) { /* egal */ }
    b.animate([{ opacity: op }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }).finished.then(weg, weg);
    setTimeout(weg, ms + 500);
  };
  S.abbrechen = () => {
    if (S.ab || S.zu) return; S.ab = true; ruhe();
    S.beiAbbruch.forEach((f) => { try { f(); } catch (e) { /* egal */ } });
    ausblenden(200); S.vorbeiR();
  };
  S.ende = (ms) => { if (S.ab || S.zu) return; S.zu = true; ruhe(); ausblenden(ms || 180); S.vorbeiR(); };
  return S;
};
