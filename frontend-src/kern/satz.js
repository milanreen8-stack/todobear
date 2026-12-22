// Fälligkeit und Erinnerung aus dem Satz lesen: n Titel, d fällig (JJJJ-MM-TT), r Erinnerung. Auch die App-Hülle benutzt
// diesen Teil (Schnell-Hinzufügen, huelle-src/seite.html), er darf darum nichts anderes aus den Karten brauchen.
// Deutsch: heute/morgen/übermorgen, (am) Montag, 24.12., (um) 9 Uhr, um 14:00
const fueSatzDe = (text) => {
  let t = ` ${text} `; const m = { d: '', r: '' };
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let tag = null;
  const rel = { 'heute': 0, 'morgen': 1, 'übermorgen': 2 };
  t = t.replace(/\s(heute|morgen|übermorgen)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + rel[w.toLowerCase()]); return ' '; });
  const wt = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
  t = t.replace(/\s(?:am\s+)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)(?=\s)/i, (_, w) => {
    tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
  });
  t = t.replace(/\s(?:am\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/, (_, d, mo, j) => {
    tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
  });
  let zeit = null;
  t = t.replace(/\s(?:um\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr(?=\s)/i, (_, h, mi) => { zeit = [+h, +(mi || 0)]; return ' '; });
  if (!zeit) t = t.replace(/\sum\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
  if (zeit) {
    const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
    if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
    tag = new Date(r); tag.setHours(0, 0, 0, 0);
    m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
  }
  if (tag) m.d = iso(tag);
  m.n = t.replace(/\s+/g, ' ').trim();
  return m;
};
// Englisch: today/tomorrow, (on) monday, 12/24, (at) 9am / 9:30 pm / at 14:00
const fueSatzEn = (text) => {
  let t = ` ${text} `; const m = { d: '', r: '' };
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let tag = null;
  t = t.replace(/\s(today|tomorrow)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + (w.toLowerCase() === 'tomorrow' ? 1 : 0)); return ' '; });
  const wt = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  t = t.replace(/\s(?:on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i, (_, w) => {
    tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
  });
  t = t.replace(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (_, mo, d, j) => {
    tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
  });
  let zeit = null;
  t = t.replace(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s)/i, (_, h, mi, ap) => { zeit = [(+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0), +(mi || 0)]; return ' '; });
  if (!zeit) t = t.replace(/\sat\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
  if (zeit) {
    const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
    if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
    tag = new Date(r); tag.setHours(0, 0, 0, 0);
    m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
  }
  if (tag) m.d = iso(tag);
  m.n = t.replace(/\s+/g, ' ').trim();
  return m;
};
const fueSatz = (text, de) => (de ? fueSatzDe : fueSatzEn)(text);
