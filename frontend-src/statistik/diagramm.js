/** Rechteck mit runden Ecken am freien Ende (nach oben oder unten wachsend) als SVG-Pfad */
const fueSaeule = (x, y0, w, h, oben, farbe) => {
  if (!(h > 0.4)) return '';
  const r = Math.min(4, w / 2, h);
  return oben ? `<path d="M${x.toFixed(1)},${y0}v${-(h - r).toFixed(1)}q0,${-r} ${r},${-r}h${(w - 2 * r).toFixed(1)}q${r},0 ${r},${r}v${(h - r).toFixed(1)}z" fill="${farbe}"/>`
    : `<path d="M${x.toFixed(1)},${y0}v${(h - r).toFixed(1)}q0,${r} ${r},${r}h${(w - 2 * r).toFixed(1)}q${r},0 ${r},${-r}v${-(h - r).toFixed(1)}z" fill="${farbe}"/>`;
};
const fueRund = (v) => { if (v <= 4) return 4; const p = 10 ** Math.floor(Math.log10(v)); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

