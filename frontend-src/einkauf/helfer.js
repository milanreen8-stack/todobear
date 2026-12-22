// Menge um eins erhöhen: „“ → 2×, 3× → 4×, sonst „ + 1×“ (wie die Integration beim Zusammenführen)
const fueMehr = (q) => {
  const s = String(q || '').trim(); if (!s) return '2×';
  const m = s.match(/^(\d+)\s*[×x]$/i);
  return m ? `${Number(m[1]) + 1}×` : `${s} + 1×`;
};
const fueVor = (t) => {
  const d = Math.floor((Date.now() - t) / 864e5);
  return d <= 0 ? 'heute' : d === 1 ? 'gestern' : d < 14 ? `vor ${d} Tagen` : d < 60 ? `vor ${Math.round(d / 7)} Wochen` : `vor ${Math.round(d / 30)} Monaten`;
};
