// Bären-Animationen pro Gerät aus (Schalter in den Einstellungen, localStorage fue-baer-aus).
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
const FUE_GANS_CSS = '.fgans .gb1,.fgans .gb2{transform-origin:48px 74px}.fgans .hals{transform-origin:58px 60px}.fgans .gr{transform-origin:40px 80px}.fgans .fl{transform-origin:52px 56px}.fgans .sn{transform-origin:79px 17px}';
const FUE_BAER_SVG = '<svg viewBox="0 0 80 100"><g class="l1"><rect x="28" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="l2"><rect x="41" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="kp"><ellipse cx="40" cy="66" rx="19" ry="16" fill="#c98352"/><ellipse cx="40" cy="69" rx="10" ry="9" fill="#ffdbc9"/><g class="al"><ellipse cx="22" cy="62" rx="7" ry="5" fill="#a0602e"/></g><g class="ar"><ellipse cx="58" cy="62" rx="7" ry="5" fill="#a0602e"/></g><circle cx="24" cy="18" r="8" fill="#a0602e"/><circle cx="56" cy="18" r="8" fill="#a0602e"/><g class="kopf"><ellipse cx="40" cy="34" rx="22" ry="18" fill="#c98352"/><ellipse cx="40" cy="40" rx="8" ry="5" fill="#ffdbc9"/><ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/><circle cx="32" cy="30" r="2.2" fill="#331200"/><circle cx="48" cy="30" r="2.2" fill="#331200"/></g></g></svg>';
const FUE_WAGEN_SVG = '<svg viewBox="0 0 70 60" style="display:block;width:100%;height:100%"><circle cx="28" cy="30" r="5" fill="#f08a4b"/><path d="M38 33Q44 24 51 28" stroke="#f5c542" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#8d63d6"><circle cx="57" cy="27" r="2.4"/><circle cx="60" cy="31" r="2.4"/><circle cx="55" cy="31" r="2.4"/><circle cx="58" cy="35" r="2.4"/></g><rect x="27" y="0" width="7" height="20" rx="3.5" fill="#e0a15a" transform="rotate(32 30 10)"/><path d="M27 6l3 2M26 10l3 2M25 14l3 2" stroke="#b9773f" stroke-width="1.2" stroke-linecap="round" transform="rotate(32 30 10)"/><circle cx="21" cy="11" r="6" fill="#4f9a5b"/><circle cx="24" cy="8" r="4.5" fill="#7ccf8a"/><path d="M38 5l4-4 4 4v12h-8z" fill="#f1f0f4"/><rect x="38" y="9" width="8" height="4" fill="#4f8fe0"/><rect x="49" y="5" width="6" height="12" rx="2" fill="#4f9a5b"/><rect x="50.5" y="1" width="3" height="5" rx="1" fill="#4f9a5b"/><circle cx="60" cy="12" r="4.6" fill="#ff5449"/><path d="M60 7.5q1-2 3-2" stroke="#4f9a5b" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M17 24H63M19 32H60" stroke="#8e9099" stroke-width="1.5" opacity=".55"/><path d="M2 6h10l8 34h38l8-24H16" stroke="#8e9099" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="26" cy="52" r="5" fill="#5d5f67"/><circle cx="54" cy="52" r="5" fill="#5d5f67"/></svg>';
const fueBuehne = (wurzel) => {
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden';
  b.innerHTML = `<style>${FUE_GANS_CSS}</style>`;
  wurzel.appendChild(b);
  const o = b.getBoundingClientRect(); b._o = { x: o.left, y: o.top };
  return b;
};
// Szenen-Werkzeuge. Jede Bären-Szene bekommt eigene Kopien (fueWerkzeug(S)): nach einem Abbruch (S.ab) starten keine
// neuen Bewegungen, Pausen enden nie und Vibrationen bleiben aus. Die Szene steht damit still, ohne dass jede Szene
// selbst darauf achten muss; aufgeräumt wird über S.beiAbbruch.
const FUE_NIE = new Promise(() => {});
const fueEl = (l, x, y, wd, ht, html) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;pointer-events:none;left:${x}px;top:${y}px;width:${wd}px;height:${ht}px`; d.innerHTML = html; l.appendChild(d); return d; };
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
  const fueVibra = (art) => { if (!S.ab) fueHaptik(art); };
  const fueKruemel = (l, x, y, farbe, n, dx, dy) => { for (let k = 0; k < n; k++) { const d = fueEl(l, x, y, 5, 5, `<div style="width:100%;height:100%;border-radius:50%;background:${farbe}"></div>`); fueAn(d, [{ transform: 'translate(0,0) scale(1)', opacity: 0.7 }, { transform: `translate(${dx()}px,${dy()}px) scale(.3)`, opacity: 0 }], 500).then(() => d.remove()); } };
  const fueHupe = (l, x, y) => { const t = fueEl(l, x, y, 44, 16, '<div style="font-size:12px;font-weight:600;color:var(--secondary-text-color)">Hupp!</div>'); fueAn(t, [{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-10px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-18px)', opacity: 0 }], 700).then(() => t.remove()); };
  return { fueAn, fuePause, fueZeit, fueHaptik: fueVibra, fueKruemel, fueHupe };
};
const { fueAn } = fueWerkzeug({ ab: false, zeiten: new Set() });
// Rahmen einer Bären-Szene: eigene Bühne (oder o.box), Werkzeuge in S.fx, sanftes Ein- und Ausblenden.
// Macht der Nutzer weiter (Tippen, Klicken, Scrollen, Taste), blendet die Bühne in 0,2 s aus und S.beiAbbruch räumt auf.
// o.ignorier(ev) nimmt Eingaben aus (Tipp-Bären: Tippen ins Eingabefeld), o.baer: false für Szenen ohne Bär.
const fueSzene = (wurzel, o = {}) => {
  const b = o.box || fueBuehne(wurzel);
  const S = { b, ab: false, zu: false, zeiten: new Set(), beiAbbruch: [], ignorier: o.ignorier || null };
  S.vorbei = new Promise((r) => { S.vorbeiR = r; }); S.fx = fueWerkzeug(S);
  if (!o.box) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
  const EV = ['pointerdown', 'keydown', 'wheel', 'touchstart']; const opt = { capture: true, passive: true };
  const hoer = (ev) => { if (S.ab || S.zu || (S.ignorier && S.ignorier(ev))) return; S.abbrechen(); };
  const an = setTimeout(() => EV.forEach((t) => window.addEventListener(t, hoer, opt)), o.schonzeit || 220);
  const ruhe = () => {
    clearTimeout(an); EV.forEach((t) => window.removeEventListener(t, hoer, opt));
    S.zeiten.forEach((t) => clearTimeout(t)); S.zeiten.clear();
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
