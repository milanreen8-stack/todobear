// Vergleichen und Hervorheben der Aufgabensuche, ohne Oberfläche (die steht in zeilen.js). Dieselben Regeln für Wörter und
// Umlaute gelten für den Text in PDFs: custom_components/todo_app/files.py, _wanted.
// <fueFundstelle>
/** Suchtext vergleichbar machen: NFC, weil Dateinamen vom Mac oder iPhone Umlaute zerlegt speichern (u + ¨) */
const fueSuchText = (t) => String(t || '').normalize('NFC');
/** Eingabe, wie die Suche sie benutzt; die Wörter darin stehen durch je ein Leerzeichen getrennt */
const fueSuchFrage = (t) => fueSuchText(t).replace(/\s+/g, ' ').trim().toLowerCase();
const FUE_SUCH_FORMEN = { a: 'aàáâäãå', c: 'cç', e: 'eèéêë', i: 'iìíîï', n: 'nñ', o: 'oòóôöõ', u: 'uùúûü', y: 'yýÿ' };
/** Muster für ein Wort: Umlaute und Akzente sind egal, „muell“, „mull“ und „müll“ finden alle drei Schreibweisen */
const fueSuchMuster = (wort) => {
  const klasse = (c) => { const g = c.normalize('NFD')[0]; return FUE_SUCH_FORMEN[g] ? `[${FUE_SUCH_FORMEN[g]}]` : c.replace(/[.*+?^${}()|[\]\\/]/, '\\$&'); };
  return new RegExp((wort.match(/ss|ß|ae|oe|ue|./gsu) || []).map((s) => {
    if (s === 'ss' || s === 'ß') return '(?:ss|ß)';
    const um = { ae: 'ä', oe: 'ö', ue: 'ü' }[s]; if (um) return `(?:${klasse(s[0])}${klasse('e')}|${um})`;
    return 'äöü'.includes(s) ? `(?:${klasse(s).slice(1, 2)}e|${klasse(s)})` : klasse(s);
  }).join(''), 'giu');
};
/** Alle Stellen des Musters als [von, bis] */
const fueSuchStellen = (t, muster) => [...t.matchAll(muster)].map((m) => [m.index, m.index + m[0].length]);
/** Passt wort mit höchstens max Tippfehlern zu w? Zwei vertauschte Buchstaben sind einer.
 *  art: 'ganz' das ganze Wort, 'anfang' der Anfang davon, 'innen' irgendwo darin */
const fueSuchFehler = (wort, w, max, art) => {
  if (w.length < wort.length - max || (art === 'ganz' && w.length > wort.length + max)) return false;
  const b = art === 'innen' ? w : w.slice(0, wort.length + max); let vor2 = null; let vor = Array.from({ length: b.length + 1 }, (_, j) => (art === 'innen' ? 0 : j));
  for (let i = 1; i <= wort.length; i++) {
    const z = [i];
    for (let j = 1; j <= b.length; j++) {
      z[j] = Math.min(vor[j] + 1, z[j - 1] + 1, vor[j - 1] + (wort[i - 1] === b[j - 1] ? 0 : 1));
      if (vor2 && j > 1 && wort[i - 1] === b[j - 2] && wort[i - 2] === b[j - 1]) z[j] = Math.min(z[j], vor2[j - 2] + 1);
    }
    if (Math.min(...z) > max) return false;
    vor2 = vor; vor = z;
  }
  return (art === 'ganz' ? vor[b.length] : Math.min(...vor)) <= max;
};
const fueSuchGlatt = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss');
const fueSuchLang = (s) => fueSuchGlatt(s.replace(/[äöü]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue' }[c])));
/** Prüfer für Tippfehler in einem Wort: ab 4 Buchstaben einer, ab 8 zwei, null bei kürzeren und bei Zahlen. Unter 6
 *  Buchstaben zählt das ganze Wort und der erste Buchstabe muss stimmen, sonst findet „Haus“ auch „Maus“ und „Zaun“ auch
 *  „Zahnarzt“. Ab 7 Buchstaben auch mitten im Wort (Stromrechnung), mit einem Fehler. Merkt sich Wörter, viele kommen oft vor */
const fueSuchAehnlich = (wort) => {
  if (wort.length < 4 || !/^\p{L}+$/u.test(wort)) return null;
  const max = wort.length >= 8 ? 2 : 1; const kurz = wort.length < 6; const a = fueSuchGlatt(wort); const b = fueSuchLang(wort); const schon = new Map();
  const passt = (w, x) => (!kurz || w[0] === x[0]) && (fueSuchFehler(x, w, max, kurz ? 'ganz' : 'anfang') || (wort.length > 6 && fueSuchFehler(x, w, 1, 'innen')));
  return (roh) => {
    const w = roh.toLowerCase(); let e = schon.get(w);
    if (e === undefined) schon.set(w, e = passt(fueSuchGlatt(w), a) || passt(fueSuchLang(w), b));
    return e;
  };
};
/** Eingabe für fueSuchPruefen vorbereiten: je Wort das Muster und der Prüfer für Tippfehler */
const fueSuchWorte = (frage) => frage.split(' ').map((w) => ({ muster: fueSuchMuster(w), aehnlich: fueSuchAehnlich(w) }));
/** Text in Teile zerlegen: [[Text, hervorgehoben], …]. Stellen dürfen sich überschneiden */
const fueSuchTeile = (t, stellen) => {
  const out = []; let p = 0; let offen = null;
  const zu = () => { if (offen) { if (offen[0] > p) out.push([t.slice(p, offen[0]), false]); out.push([t.slice(offen[0], offen[1]), true]); p = offen[1]; } };
  [...stellen].sort((a, b) => a[0] - b[0]).forEach(([v, b]) => { if (offen && v <= offen[1]) offen[1] = Math.max(offen[1], b); else { zu(); offen = [v, b]; } });
  zu(); if (p < t.length) out.push([t.slice(p), false]); return out;
};
/** Ausschnitt um die erste Stelle, in Teilen wie fueSuchTeile. Zeilenumbrüche im Text sind schon Leerzeichen */
const fueSuchAusschnitt = (s, stellen) => {
  const i = Math.min(...stellen.map(([v]) => v));
  let von = i > 24 ? i - 16 : 0;
  if (von) { const w = s.indexOf(' ', von - 1); if (w >= 0 && w < i - 1) von = w + 1; } // möglichst am Wortanfang
  const bis = Math.min(s.length, i + 160);
  const teile = fueSuchTeile(s.slice(von, bis), stellen.filter(([v]) => v < bis).map(([v, b]) => [v - von, Math.min(b, bis) - von]));
  if (von) { if (teile[0][1]) teile.unshift(['…', false]); else teile[0][0] = `…${teile[0][0]}`; }
  return teile;
};
/** Eine Aufgabe prüfen. worte aus fueSuchWorte; felder: [{ titel?, art, texte: [{ t, genau? }] }], genau: ohne Tippfehler
 *  (PDFs). Jedes Wort muss irgendwo in der Aufgabe stehen, die Reihenfolge ist egal.
 *  Ergebnis null oder { genau, titel: Teile oder null, funde: [{ feld, text, teile, mehr }] }; ein Fund steht da, wenn er ein
 *  Wort zeigt, das im Titel fehlt. */
const fueSuchPruefen = (worte, felder) => {
  const da = worte.map(() => false); let genau = true;
  const alle = felder.flatMap((feld) => feld.texte.map((text) => { const s = feld.titel ? fueSuchText(text.t) : fueSuchText(text.t).replace(/\s+/g, ' ').trim(); return { feld, text, s, st: worte.map((w, i) => { const x = s ? fueSuchStellen(s, w.muster) : []; if (x.length) da[i] = true; return x; }) }; }));
  for (let i = 0; i < worte.length; i++) {
    if (da[i]) continue;
    const { aehnlich } = worte[i]; if (!aehnlich) return null;
    let gibt = false; genau = false;
    alle.forEach((e) => { if (e.text.genau) return; e.st[i] = fueSuchStellen(e.s, /\p{L}+/gu).filter(([v, b]) => aehnlich(e.s.slice(v, b))); if (e.st[i].length) gibt = true; });
    if (!gibt) return null;
  }
  const ti = alle.find((e) => e.feld.titel); const fehlt = worte.map((_, i) => i).filter((i) => !ti || !ti.st[i].length);
  const funde = felder.filter((f) => !f.titel).map((feld) => {
    const n = (e) => fehlt.filter((i) => e.st[i].length).length;
    const es = alle.filter((e) => e.feld === feld && n(e)); if (!es.length) return null;
    const e = es.reduce((a, b) => (n(b) > n(a) ? b : a)); return { feld, text: e.text, teile: fueSuchAusschnitt(e.s, e.st.flat()), mehr: es.length - 1 };
  }).filter(Boolean);
  return { genau, titel: ti && ti.st.some((x) => x.length) ? fueSuchTeile(ti.s, ti.st.flat()) : null, funde };
};
// </fueFundstelle>
