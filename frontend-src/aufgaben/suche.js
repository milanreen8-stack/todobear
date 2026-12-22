// <fueFundstelle>
/** Suchtext vergleichbar machen: NFC, weil Dateinamen vom Mac oder iPhone Umlaute zerlegt speichern (u + ¨) */
const fueSuchText = (t) => String(t || '').normalize('NFC');
/** Ausschnitt um den Treffer als [davor, Treffer, danach], null ohne Treffer. q ist klein geschrieben. */
const fueFundstelle = (t, q) => {
  const s = fueSuchText(t).replace(/\s+/g, ' ').trim(); const i = s.toLowerCase().indexOf(q); if (i < 0) return null;
  let von = i > 24 ? i - 16 : 0;
  if (von) { const w = s.indexOf(' ', von - 1); if (w >= 0 && w < i - 1) von = w + 1; } // möglichst am Wortanfang
  return [(von ? '…' : '') + s.slice(von, i), s.slice(i, i + q.length), s.slice(i + q.length, i + q.length + 120)];
};
// </fueFundstelle>
