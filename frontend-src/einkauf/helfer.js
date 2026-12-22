// Menge um eins erhöhen: „“ → 2×, 3× → 4×, sonst „ + 1×“ (wie die Integration beim Zusammenführen)
const fueMehr = (q) => {
  const s = String(q || '').trim(); if (!s) return '2×';
  const m = s.match(/^(\d+)\s*[×x]$/i);
  return m ? `${Number(m[1]) + 1}×` : `${s} + 1×`;
};
