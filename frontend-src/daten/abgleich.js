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

// Felder des ⚙-Blocks (docs/data-format.md) mit falschem Typ, etwa von Hand bearbeitet: weglassen, sonst zeichnet die ganze App nicht
const fueMetaSauber = (() => {
  const text = (v) => (v == null || typeof v === 'string' ? v : typeof v === 'object' ? undefined : String(v));
  const objekt = (v) => (v == null || (typeof v === 'object' && !Array.isArray(v)) ? v : undefined);
  const tag = (v) => { const t = text(v); return t && Number.isNaN(Date.parse(t)) ? '' : t; };
  const reihe = (gut) => (v) => (v == null ? v : Array.isArray(v) ? (v.every(gut) ? v : v.filter(gut)) : undefined);
  const art = {
    ...Object.fromEntries(['l', 's', 'no', 'c', 'cp', 'x', 'xt', 'rp', 'n', 'q', 'a', 'p'].map((k) => [k, text])),
    ...Object.fromEntries(['d', 'dn', 'r', 'day', 'rd'].map((k) => [k, tag])),
    ...Object.fromEntries(['dy', 'mdo', 'mo', 'rr', 'ro'].map((k) => [k, objekt])),
    pr: (v) => ([1, 2, 3].includes(v) ? v : undefined),
    sub: reihe((s) => Array.isArray(s) && typeof s[0] === 'string'), nach: reihe((s) => typeof s === 'string'),
    f: reihe((s) => s && typeof s === 'object' && typeof s.i === 'string'), rz: reihe(() => true),
  };
  return (m) => {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
    for (const k of Object.keys(m)) if (art[k]) { const v = art[k](m[k]); if (v === undefined) delete m[k]; else m[k] = v; }
    return m;
  };
})();
