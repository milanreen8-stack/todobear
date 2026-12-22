// Statistik (Seite „Statistik“ der Karte „Listen“): Zeiträume, Fächer und kleine Rechenhilfen. Datumsschlüssel sind
// lokale Tage als „JJJJ-MM-TT“, so lassen sie sich als Text vergleichen.
const fueIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fueAusIso = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const fueKw = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const w = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - w); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
const fueZahl = (v, stellen) => Number(v).toLocaleString(fueLoc(), { maximumFractionDigits: stellen === undefined ? 1 : stellen });
const fueMedian = (a) => { if (!a.length) return null; const s = [...a].sort((p, q) => p - q); const i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
/** Zeitraum: Woche (ab Montag), Monat oder Jahr, vers = 0 der jetzige, -1 der davor … */
const fueStatZeitraum = (art, vers, heute) => {
  let von; let bis;
  if (art === 'woche') { von = new Date(heute); von.setDate(von.getDate() - ((von.getDay() + 6) % 7) + 7 * vers); bis = new Date(von); bis.setDate(bis.getDate() + 7); }
  else if (art === 'jahr') { von = new Date(heute.getFullYear() + vers, 0, 1); bis = new Date(von.getFullYear() + 1, 0, 1); }
  else { von = new Date(heute.getFullYear(), heute.getMonth() + vers, 1); bis = new Date(von.getFullYear(), von.getMonth() + 1, 1); }
  const ende = new Date(Math.min(bis - 1, heute.getTime() + 864e5 - 1)); ende.setHours(0, 0, 0, 0);
  const tage = Math.max(1, Math.round((ende - von) / 864e5) + 1);
  return { art, von, bis, vonI: fueIso(von), bisI: fueIso(bis), ende, tage, im: (t) => !!t && t >= fueIso(von) && t < fueIso(bis) };
};
/** Fächer eines Zeitraums für Diagramme: Tage (Woche, Monat), Monate (Jahr) oder Kalenderwochen (Monat, Haushalt) */
const fueStatFaecher = (z, wochen) => {
  const out = [];
  if (z.art === 'jahr') {
    for (let m = 0; m < 12; m++) { const a = new Date(z.von.getFullYear(), m, 1); out.push({ von: fueIso(a), bis: fueIso(new Date(z.von.getFullYear(), m + 1, 1)), kurz: a.toLocaleDateString(fueLoc(), { month: 'narrow' }), lang: a.toLocaleDateString(fueLoc(), { month: 'long' }), a }); }
    return out;
  }
  for (let d = new Date(z.von); d < z.bis; d.setDate(d.getDate() + 1)) {
    const a = new Date(d); const b = new Date(d); b.setDate(b.getDate() + 1);
    if (wochen) {
      const kw = fueKw(a); const l = out[out.length - 1];
      if (l && l.kw === kw) { l.bis = fueIso(b); continue; }
      out.push({ von: fueIso(a), bis: fueIso(b), kurz: `KW ${kw}`, lang: `KW ${kw}`, kw, a });
      continue;
    }
    out.push({ von: fueIso(a), bis: fueIso(b), kurz: String(a.getDate()), lang: a.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' }), wt: a.toLocaleDateString(fueLoc(), { weekday: 'short' }).replace('.', ''), a });
  }
  return out;
};
/** Dauer in Stunden als [Zahl, Einheit] */
const fueDauer = (h) => {
  if (h < 1) return [fueZahl(Math.max(1, Math.round(h * 60)), 0), 'Min.'];
  if (h < 23.5) return [fueZahl(Math.round(h), 0), 'Std.'];
  const d = h / 24; const w = d < 10 ? Math.round(d * 10) / 10 : Math.round(d);
  return [fueZahl(w), w === 1 ? 'Tag' : 'Tage'];
};
/** Tageszeit eines Abhakens: 0 bis 12 Uhr, 1 bis 17, 2 bis 21, 3 später */
const fueSlot = (std) => (std < 12 ? 0 : std < 17 ? 1 : std < 21 ? 2 : 3);
const FUE_SLOTS = ['Morgens', 'Mittags', 'Abends', 'Spät'];
const FUE_SLOTS_KLEIN = ['morgens', 'mittags', 'abends', 'spät'];
/** Wochentag (Mo = 0) eines Datumsschlüssels */
const fueWt = (t) => (fueAusIso(t).getDay() + 6) % 7;
const fueWtName = (i, art) => new Date(2024, 0, 1 + i).toLocaleDateString(fueLoc(), { weekday: art || 'short' }).replace('.', '');
const fueStEl = (tag, cls, ...kinder) => {
  const e = document.createElement(tag); if (cls) e.className = cls;
  kinder.forEach((k) => { if (k === null || k === undefined || k === false) return; e.append(typeof k === 'object' ? k : document.createTextNode(String(k))); });
  return e;
};
