const fueNeuAbo = (obj, k, abo) => { if (obj[k]) { obj[k].then((u) => u && u()).catch(() => {}); obj[k] = null; } abo(); return obj[k]; };
// Beschreibung eines Eintrags (⚙ + JSON) beim Abgleich feldgenau zusammenführen: Nur was offline geändert wurde
// (basis → mein), landet auf dem aktuellen Serverstand (jetzt); was andere inzwischen geändert haben, bleibt.
// Objekte (z. B. „Mein Tag“ je Person in geteilten Listen) werden eine Ebene tiefer zusammengeführt.
// <fueMetaMischen>
const fueMetaMischen = (basis, mein, jetzt) => {
  const lies = (s) => {
    if (typeof s !== 'string' || !s.startsWith('⚙')) return null;
    try { const v = JSON.parse(s.slice(1).trim()); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch (e) { return null; }
  };
  // Merker „⚙ Listen“ (JSON-Liste aus Namen oder { n, … }): eigene Reihenfolge und eigene Änderungen gelten, was andere
  // inzwischen angelegt, geändert oder gelöscht haben, bleibt
  const liste = (s) => { try { const v = JSON.parse(s); return Array.isArray(v) ? v : null; } catch (e) { return null; } };
  const lb = liste(basis); const lm = liste(mein); const lj = liste(jetzt);
  if (lb && lm && lj) {
    const name = (x) => (x && typeof x === 'object' ? x.n : x); const in_ = (l, x) => l.find((y) => name(y) === name(x));
    const meine = lm.flatMap((x) => { const vor = in_(lb, x); if (vor === undefined || JSON.stringify(vor) !== JSON.stringify(x)) return [x]; const da = in_(lj, x); return da === undefined ? [] : [da]; });
    return JSON.stringify([...meine, ...lj.filter((x) => in_(lb, x) === undefined && in_(meine, x) === undefined)]);
  }
  const b = lies(basis); const m = lies(mein); const j = lies(jetzt);
  if (!b || !m || !j) return mein;
  const gleich = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const mischen = (bb, mm, jj) => {
    const r = { ...jj };
    for (const k of new Set([...Object.keys(bb), ...Object.keys(mm)])) {
      if (gleich(bb[k], mm[k])) continue;
      if (obj(mm[k]) && obj(jj[k]) && (obj(bb[k]) || bb[k] === undefined)) r[k] = mischen(bb[k] || {}, mm[k], jj[k]);
      else if (mm[k] === undefined) delete r[k];
      else r[k] = mm[k];
    }
    return r;
  };
  return '⚙ ' + JSON.stringify(mischen(b, m, j));
};
// </fueMetaMischen>
