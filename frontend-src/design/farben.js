// Farbe aus dem HA-Thema (Design-Prüfung 13): M3-Tonpalette „Tonal Spot“ aus --primary-color.
// Kompakte HCT-Rechnung (CAM16 mit den Standard-Sehbedingungen von Material, Ton = L*), ohne Bibliothek.
const fueHct = (() => {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const gam = (c) => { const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, v)) * 255); };
  const yAusL = (l) => 100 * (l > 8 ? ((l + 16) / 116) ** 3 : l / 903.2962963);
  // Sehbedingungen wie ViewingConditions.DEFAULT (D65, Umfeld L* 50, Umgebung „durchschnittlich“)
  const W = [95.047, 100, 108.883];
  const rW = W[0] * 0.401288 + W[1] * 0.650173 + W[2] * -0.051461, gW = W[0] * -0.250268 + W[1] * 1.204414 + W[2] * 0.045854, bW = W[0] * -0.002079 + W[1] * 0.048952 + W[2] * 0.953127;
  const la = (200 / Math.PI) * yAusL(50) / 100, f = 1, c = 0.69;
  const d = Math.max(0, Math.min(1, f * (1 - (1 / 3.6) * Math.exp((-la - 42) / 92))));
  const rgbD = [d * (100 / rW) + 1 - d, d * (100 / gW) + 1 - d, d * (100 / bW) + 1 - d];
  const k = 1 / (5 * la + 1), k4 = k ** 4, fl = k4 * la + 0.1 * (1 - k4) ** 2 * Math.cbrt(5 * la);
  const n = yAusL(50) / 100, z = 1.48 + Math.sqrt(n), nbb = 0.725 / n ** 0.2;
  const anp = (x) => { const p = (fl * Math.abs(x) / 100) ** 0.42; return Math.sign(x) * 400 * p / (p + 27.13); };
  const [rWa, gWa, bWa] = [rW, gW, bW].map((x, i) => anp(rgbD[i] * x));
  const aw = (2 * rWa + gWa + 0.05 * bWa) * nbb;
  const fak = (1.64 - 0.29 ** n) ** 0.73;
  /** sRGB-Hex → { h, c, t } */
  const aus = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
    const x = (0.41233895 * r + 0.35762064 * g + 0.18051042 * b) * 100, y = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 100, zz = (0.01932141 * r + 0.11916382 * g + 0.95034478 * b) * 100;
    const rA = anp(rgbD[0] * (0.401288 * x + 0.650173 * y - 0.051461 * zz)), gA = anp(rgbD[1] * (-0.250268 * x + 1.204414 * y + 0.045854 * zz)), bA = anp(rgbD[2] * (-0.002079 * x + 0.048952 * y + 0.953127 * zz));
    const a = (11 * rA - 12 * gA + bA) / 11, bb = (rA + gA - 2 * bA) / 9, u = (20 * rA + 20 * gA + 21 * bA) / 20, p2 = (40 * rA + 20 * gA + bA) / 20;
    const h = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
    const j = 100 * ((p2 * nbb) / aw) ** (c * z);
    const eH = 0.25 * (Math.cos(((h < 20.14 ? h + 360 : h) * Math.PI) / 180 + 2) + 3.8);
    const t = ((50000 / 13) * eH * f * nbb * Math.hypot(a, bb)) / (u + 0.305);
    const l = y / 100 > 216 / 24389 ? 116 * Math.cbrt(y / 100) - 16 : (24389 / 27) * (y / 100);
    return { h, c: t ** 0.9 * fak * Math.sqrt(j / 100), t: l };
  };
  /** CAM16 (J, C, h) → lineares sRGB */
  const rgb = (j, ch, h) => {
    const t = (j && ch ? ch / Math.sqrt(j / 100) / fak : 0) ** (1 / 0.9);
    const hr = (h * Math.PI) / 180, eH = 0.25 * (Math.cos(hr + 2) + 3.8);
    const p2 = (aw * (j / 100) ** (1 / c / z)) / nbb, p1 = eH * (50000 / 13) * f * nbb;
    const s = Math.sin(hr), co = Math.cos(hr);
    const ga = (23 * (p2 + 0.305) * t) / (23 * p1 + 11 * t * co + 108 * t * s);
    const a = ga * co, b = ga * s;
    const inv = (v, i) => { const q = Math.max(0, (27.13 * Math.abs(v)) / (400 - Math.abs(v))); return (Math.sign(v) * (100 / fl) * q ** (1 / 0.42)) / rgbD[i]; };
    const rF = inv((460 * p2 + 451 * a + 288 * b) / 1403, 0), gF = inv((460 * p2 - 891 * a - 261 * b) / 1403, 1), bF = inv((460 * p2 - 220 * a - 6300 * b) / 1403, 2);
    const x = 1.86206786 * rF - 1.01125463 * gF + 0.14918677 * bF, y = 0.38752654 * rF + 0.62144744 * gF - 0.00897398 * bF, zz = -0.0158415 * rF - 0.03412294 * gF + 1.04996444 * bF;
    return [3.2413774792388685 * x - 1.5376652402851851 * y - 0.49885366846268053 * zz, -0.9691452513005321 * x + 1.8758853451067872 * y + 0.04156585616912061 * zz, 0.05562093689691305 * x - 0.20395524564742123 * y + 1.0571799111220335 * zz].map((v) => v / 100);
  };
  /** Ton t mit Farbton h und höchstens Buntheit ch (so bunt wie in sRGB möglich) → Hex */
  const ton = (h, ch, t) => {
    if (t <= 0) return '#000000'; if (t >= 100) return '#ffffff';
    const yZiel = yAusL(t) / 100;
    const trifft = (cc) => { // J so suchen, dass die Helligkeit Y stimmt
      let lo = 0, hi = 100, r = null;
      for (let i = 0; i < 26; i++) { const j = (lo + hi) / 2; r = rgb(j, cc, h); const y = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; if (y < yZiel) lo = j; else hi = j; }
      return r;
    };
    const drin = (r) => r.every((v) => v >= -1e-4 && v <= 1.0001);
    let r = trifft(ch);
    if (!drin(r)) { let lo = 0, hi = ch; r = trifft(0); for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; const x = trifft(m); if (drin(x)) { lo = m; r = x; } else hi = m; } }
    return '#' + r.map((v) => gam(v).toString(16).padStart(2, '0')).join('');
  };
  return { aus, ton };
})();
// Rollen wie M3 „Tonal Spot“: Primär C36, Sekundär C16, Neutral C6, Neutral-Variante C8 (Peach und Fehlerfarbe bleiben fest)
const fuePalette = (seed, dunkel) => {
  const { h } = fueHct.aus(seed);
  const P = (t) => fueHct.ton(h, 36, t), S = (t) => fueHct.ton(h, 16, t), N = (t) => fueHct.ton(h, 6, t), V = (t) => fueHct.ton(h, 8, t);
  const v = dunkel
    ? { sf: N(6), sfl: N(10), sfc: N(12), sfh: N(17), sfhh: N(22), on: N(90), onv: V(80), ol: V(60), olv: V(30), p: P(80), onp: P(20), pc: P(30), onpc: P(90), sc: S(30), onsc: S(90) }
    : { sf: N(98), sfl: N(96), sfc: N(94), sfh: N(92), sfhh: N(90), on: N(10), onv: V(30), ol: V(50), olv: V(80), p: P(40), onp: P(100), pc: P(90), onpc: P(30), sc: S(90), onsc: S(30) };
  const o = {}; Object.entries(v).forEach(([k, x]) => { o['--m-' + k] = x; });
  // Balken in „Mein Tag“: Welle und Flut, im hellen Modus hellblau statt Primärfarbe
  o['--m-bal'] = dunkel ? v.p : fueHct.ton(h, 48, 70); o['--m-balf'] = dunkel ? v.p : fueHct.ton(h, 48, 80);
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)).join(',');
  o['--m-rgbp'] = rgb(v.p); o['--m-rgbon'] = rgb(v.on);
  return o;
};
const FUE_PAL_ROLLEN = ['--m-sf', '--m-sfl', '--m-sfc', '--m-sfh', '--m-sfhh', '--m-on', '--m-onv', '--m-ol', '--m-olv', '--m-p', '--m-onp', '--m-pc', '--m-onpc', '--m-sc', '--m-onsc', '--m-bal', '--m-balf', '--m-rgbp', '--m-rgbon'];
/** beliebige CSS-Farbe → #rrggbb, sonst '' */
const fueFarbeLesen = (v) => {
  v = String(v || '').trim(); if (!v) return '';
  try {
    const c = fueFarbeLesen.c || (fueFarbeLesen.c = document.createElement('canvas').getContext('2d'));
    c.fillStyle = '#010203'; c.fillStyle = v; const f = String(c.fillStyle).toLowerCase();
    return /^#[0-9a-f]{6}$/.test(f) && (f !== '#010203' || v.toLowerCase() === '#010203') ? f : '';
  } catch (e) { return ''; }
};
// Schrift auf einer Personenfarbe: Weiß, außer der Kontrast bleibt unter 4,5:1
const fueAufFarbe = (bg) => {
  const h = fueFarbeLesen(bg); if (!h) return '#fff';
  const l = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] + 0.05) >= 4.5 ? '#fff' : '#1f1f1f';
};
const fueFarbenSetzen = (z, v) => { if (z) FUE_PAL_ROLLEN.forEach((k) => (v ? z.style.setProperty(k, v[k]) : z.style.removeProperty(k))); };
/** Palette aus der Akzentfarbe des HA-Themas (--primary-color außerhalb der Karte) auf el und ziele legen. Ohne HA (App
 *  offline) gilt die zuletzt gesehene Akzentfarbe, ganz ohne bleibt die eingebaute Palette. Gibt die Stile von außen
 *  zurück, wenn neu gelesen wurde. */
const fueFarben = (el, hass, ziele) => {
  const t = hass && hass.themes; const sel = hass && hass.selectedTheme;
  if (el._fbKey !== undefined && el._fbT === t && el._fbS === sel) return null;
  el._fbT = t; el._fbS = sel;
  const r = el.getRootNode && el.getRootNode();
  const draussen = el.parentElement || (r && r.host) || document.documentElement;
  let cs = null; try { cs = getComputedStyle(draussen); } catch (e) { /* egal */ }
  let seed = cs ? fueFarbeLesen(cs.getPropertyValue('--primary-color')) : '';
  if (seed) fueMerk('fue-farbe', seed); else seed = fueFarbeLesen(fueMerk('fue-farbe'));
  const dunkel = !(t && t.darkMode === false);
  const key = `${seed}|${dunkel}`;
  if (key !== el._fbKey) {
    el._fbKey = key;
    try { el._fbVars = seed ? fuePalette(seed, dunkel) : null; } catch (e) { el._fbVars = null; }
    ziele.forEach((z) => fueFarbenSetzen(z, el._fbVars));
  }
  return cs;
};
/** Die acht Profilfarben zur Wahl: Schlüssel (COLORS in const.py), Name, Farbton */
const FUE_PROFILFARBEN = [['red', 'Rot', 22], ['orange', 'Orange', 55], ['yellow', 'Gelb', 92], ['green', 'Grün', 145], ['teal', 'Türkis', 195], ['blue', 'Blau', 262], ['purple', 'Violett', 305], ['pink', 'Pink', 345]];
// Wer keine Farbe hat (Integration vor dem Neustart, Haushalt mit älterer Version), bekommt eine in dieser Reihenfolge
const FUE_PROFIL_FOLGE = ['pink', 'green', 'orange', 'blue', 'teal', 'purple', 'yellow', 'red'];
const fueProfilFarben = new Map();
const fueProfilFarbe = (hass, schluessel) => {
  const dunkel = !(hass && hass.themes && hass.themes.darkMode === false); const key = `${schluessel}|${dunkel}`;
  if (!fueProfilFarben.has(key)) fueProfilFarben.set(key, fueHct.ton(FUE_PROFILFARBEN.find((x) => x[0] === schluessel)[2], 40, dunkel ? 80 : 40));
  return fueProfilFarben.get(key);
};
/** Farbe einer Person (Profilbild, Balken in der Statistik), überall dieselbe: die gewählte oder von der Integration
 *  vergebene, bei Leuten eines anderen Haushalts (h.Name) die von dort gemeldete */
const fuePersonFarbe = (hass, id) => {
  const app = fueApp(hass); const a = (app && app.a) || {}; const eigene = a.colors || {}; const haeuser = a.households || [];
  const dort = id.startsWith('h.') && haeuser.map((h) => (h.colors || {})[id.slice(2)]).find(Boolean);
  let f = dort || eigene[id];
  if (!FUE_PROFIL_FOLGE.includes(f)) {
    const vergeben = [...Object.values(eigene), ...haeuser.flatMap((h) => Object.values(h.colors || {}))]; const frei = FUE_PROFIL_FOLGE.filter((x) => !vergeben.includes(x));
    const ohne = [...(a.persons || [])].filter((p) => !eigene[p]).sort().concat(haeuser.flatMap((h) => [...(h.people || []), ...Object.values(h.who || {}).flat(), h.name].filter((n) => !(h.colors || {})[n]).map((n) => `h.${n}`)));
    const folge = frei.length ? frei : FUE_PROFIL_FOLGE; f = folge[Math.max(0, [...new Set(ohne)].indexOf(id)) % folge.length];
  }
  return fueProfilFarbe(hass, f);
};
/** Fläche im dunklen Modus auch an die Integration melden: Android färbt die Gestenleiste unten der installierten App
 *  aus dem Manifest (theme_color), nicht aus der Seite. Die Integration merkt sich die Farbe und schreibt sie dort
 *  hinein. Einmal je Farbe; schlägt es fehl (z. B. Integration vor dem Neustart noch ohne den Befehl), frühestens nach
 *  5 Minuten wieder. Offline nicht. */
let fueAppFarbe = { f: '', bis: 0 };
const fueAppFarbeMelden = (hass, f) => {
  if (!hass || !hass.connection || !hass.connection.connected || typeof hass.callWS !== 'function') return;
  if (fueAppFarbe.f === f || Date.now() < fueAppFarbe.bis) return;
  fueAppFarbe = { f: '', bis: Date.now() + 300000 };
  hass.callWS({ type: 'todo_app/app_color', color: f }).then(() => { fueAppFarbe = { f, bis: 0 }; }).catch(() => {});
};
/** In der Handy- und Windows-App (Hülle app/index.html): Farbe der Fläche (--m-sf) an die Hülle melden. Die färbt
 *  damit Statusleiste (theme-color), Ränder und Hintergrund, sonst bleibt oben und unten eine Kante. Ohne Home
 *  Assistant laufen die Karten in der Hülle selbst, dann geht die Meldung an dasselbe Fenster. */
const fueFlaecheMelden = (el, hass) => {
  if (!fueAppSeite()) return;
  let f = ''; try { f = fueFarbeLesen(getComputedStyle(el).getPropertyValue('--m-sf')); } catch (e) { /* egal */ }
  const dunkel = !(hass && hass.themes && hass.themes.darkMode === false);
  if (f && dunkel) fueAppFarbeMelden(hass, f);
  const k = `${f}|${dunkel}`;
  if (!f || el._flaecheGemeldet === k) return;
  el._flaecheGemeldet = k;
  try { window.parent.postMessage({ fueFlaeche: f, dunkel }, location.origin); } catch (e) { /* egal */ }
};
