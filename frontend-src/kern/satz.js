// Fälligkeit, Erinnerung und Wiederholung aus dem Satz lesen. Auch die App-Hülle benutzt diesen Teil (Schnell-Hinzufügen,
// huelle-src/schnell.js), er darf darum nichts anderes aus den Karten brauchen.
// Ergebnis: n Titel, d fällig (JJJJ-MM-TT), r Erinnerung, rr Rhythmus (docs/data-format.md) oder null, teile: was erkannt
// wurde, [{ art: 'tag' | 'zeit' | 'wdh', text }]. Was nicht sicher zu deuten ist, bleibt im Titel stehen.
const fueSatz = (() => {
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const plusMonate = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()));
  const zwei = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
  // Stelle, an der etwas herausgenommen wurde: Daran hängen Zusätze wie „früh“ in „morgen früh“
  const M = '\u0001';

  const DE = {
    tage: ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag|sonnabend'], kurz: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
    monate: ['jan(?:uar)?', 'feb(?:ruar)?', 'märz?', 'apr(?:il)?', 'mai', 'juni?', 'juli?', 'aug(?:ust)?', 'sept?(?:ember)?', 'okt(?:ober)?', 'nov(?:ember)?', 'dez(?:ember)?'],
    zahlen: { ein: 1, eine: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, zwölf: 12 },
    vorTag: '(?:(?:bis|ab)\\s+(?:zum\\s+|spätestens\\s+)?|spätestens\\s+|am\\s+)?(?:am\\s+)?(?:den\\s+)?', naechst: '(?:(?:nächste[nr]?|kommende[nr]?|diese[nr]?)\\s+)?',
    und: '\\s*(?:,|und|&|\\+)\\s*(?:jede[nrs]?\\s+)?',
    // Gehört der Tag zum Titel („Karten für Samstag“, „Guten Morgen“), bleibt er stehen
    davor: /(?:^|\s)(für|vom|von|zum|zur|der|die|das|dem|des|seit|vor|nach|und|oder|im|in|zu|guten|letzte[nrs]?|vorige[nrs]?|jede[nrsm]?|alle|ersten|zweiten|dritten|vierten|mein|meine[nrms]?)$/i,
    danach: /^\s*(?:und|oder|bis|&|\+|\/)\s+(?:sonn|mon|diens|mitt|donners|frei|sams|morgen)/i,
    abschnitt: [['früh|morgens?|vormittags?', { früh: 8, morgen: 8, vormittag: 10 }], ['mittags?', { mittag: 12 }], ['nachmittags?', { nachmittag: 15 }], ['abends?', { abend: 19 }], ['nachts?', { nacht: 22 }]],
    einheit: 'euro|€|%|prozent|grad|stück|kg|kilo|g|gramm|l|liter|ml|cm|m|km|personen|leute|kinder|tage?n?|wochen?|monate?n?|jahre?n?|stunden?|minuten?|min',
  };
  const EN = {
    tage: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], kurz: ['Sun', 'Mon', 'Tue|Tues', 'Wed', 'Thu|Thurs', 'Fri', 'Sat'],
    monate: ['jan(?:uary)?', 'feb(?:ruary)?', 'mar(?:ch)?', 'apr(?:il)?', 'may', 'june?', 'july?', 'aug(?:ust)?', 'sept?(?:ember)?', 'oct(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?'],
    zahlen: { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, ten: 10, twelve: 12 },
    vorTag: '(?:(?:by|until|on|from|starting)\\s+)?(?:the\\s+)?', naechst: '(?:(?:next|this|coming)\\s+)?',
    und: '\\s*(?:,|and|&|\\+)\\s*(?:every\\s+)?',
    davor: /(?:^|\s)(for|the|from|of|since|before|after|and|or|in|to|good|last|every|each|first|second|third|my|your|black)$/i,
    danach: /^\s*(?:and|or|to|&|\+|\/)\s+(?:sun|mon|tue|wed|thu|fri|sat|tomorrow)/i,
    abschnitt: [['mornings?', { morning: 8 }], ['noon', { noon: 12 }], ['afternoons?', { afternoon: 15 }], ['evenings?', { evening: 19 }], ['nights?', { night: 20 }]],
    einheit: 'dollars?|euros?|pounds?|%|percent|degrees?|pcs|kg|g|lbs?|oz|cups?|people|kids|days?|weeks?|months?|years?|hours?|minutes?|min',
  };

  /** ohne: Texte (klein), die nicht gelten sollen; wdh: Wiederholungen erkennen */
  return (text, de, { ohne = [], wdh = true } = {}) => {
    const S = de ? DE : EN; const jetzt = new Date(); const heute = plus(jetzt, 0);
    let t = ` ${text.replace(/\s+/g, ' ')} `; const teile = [];
    let tag = null; let zeit = null; let rr = null; let genau = null; let ungefaehr = false; let jeden = false;
    const ABSCHNITT = S.abschnitt.map(([a]) => a).join('|');
    const TAGE = S.tage.map((x) => x.split('|')).flat().join('|');
    const wtag = (w) => { const k = w.toLowerCase().replace(/\.$/, ''); const i = S.tage.findIndex((x) => x.split('|').includes(k)); return i >= 0 ? i : S.kurz.findIndex((x) => x.toLowerCase().split('|').includes(k)); };
    const zahl = (w) => (/^\d+$/.test(w) ? +w : S.zahlen[w.toLowerCase()] || 0);
    const ZAHL = `(\\d{1,3}|${Object.keys(S.zahlen).join('|')})`;
    const naechster = (i, auchHeute) => { const n = (i - heute.getDay() + 7) % 7; return plus(heute, n || (auchHeute ? 0 : 7)); };
    const datum = (y, mo, d) => {
      const x = new Date(y || heute.getFullYear(), mo, d); if (x.getMonth() !== mo || x.getDate() !== d) return null;
      if (!y && x < heute) x.setFullYear(x.getFullYear() + 1); return x;
    };
    const jahr = (j) => (j ? (j.length === 2 ? 2000 + +j : +j) : 0);
    /** Erste Stelle, die passt und gilt, aus dem Satz nehmen. fn darf ablehnen (false), dann geht die Suche weiter.
     *  frei: auch nach Wörtern, vor denen ein Tag sonst zum Titel gehört */
    const nimm = (art, muster, fn, { frei = false, gross = false } = {}) => {
      const re = new RegExp(`\\s${muster}(?=[\\s,;!?]|\\.\\s)`, gross ? 'g' : 'gi');
      for (let x = re.exec(t); x; x = re.exec(t)) {
        const roh = x[0].split(M).join('').replace(/\s+/g, ' ').trim(); const vor = t.slice(0, x.index); const nach = t.slice(x.index + x[0].length);
        if (!ohne.includes(roh.toLowerCase()) && (frei || (!S.davor.test(vor) && !S.danach.test(nach))) && fn(x, vor, nach) !== false) {
          t = `${vor} ${M} ${nach.replace(/^\./, '')} `;
          teile.push({ art, text: roh }); return true;
        }
        re.lastIndex = x.index + 1;
      }
      return false;
    };

    // Wiederholung
    if (wdh) {
      const jede = de ? '(?:immer\\s+)?jede[nrs]?' : '(?:every|each)'; const VIEL = de ? 'alle' : 'every';
      const EINHEIT = de ? { d: 'tage?', w: 'wochen?', m: 'monate?', y: 'jahre?' } : { d: 'days?', w: 'weeks?', m: 'months?', y: 'years?' };
      const setz = (u, n = 1, w) => { if (n < 1 || n > 99) return false; rr = { u, n }; if (w) rr.w = w; return true; };
      const nummern = (s) => [...new Set((s.match(new RegExp(TAGE, 'gi')) || []).map((x) => wtag(x) || 7))].sort();
      const NTE = de ? '(?:(zweiten?|zweites|2\\.|anderen?|anderes)|(dritten?|drittes|3\\.)|(vierten?|viertes|4\\.))' : '(?:(other|second|2nd)|(third|3rd)|(fourth|4th))';
      const nte = (x, i) => (x[i] ? 2 : x[i + 1] ? 3 : x[i + 2] ? 4 : 1);
      const frei = { frei: true };
      const regeln = [
        // jeden Montag und Donnerstag, jeden zweiten Freitag, every other friday
        () => nimm('wdh', `${jede}\\s+(?:${NTE}\\s+)?((?:${TAGE})(?:${S.und}(?:${TAGE}))*)`, (x, vor, nach) => (de && /^\s+(?:im|des)\s+monat/i.test(nach)) || (!de && /^\s+of\s+/i.test(nach)) ? false : setz('w', nte(x, 1), nummern(x[4])), frei),
        ...(de ? [() => nimm('wdh', `(?:immer\\s+)?((?:${TAGE})s(?:${S.und}(?:${TAGE})s)*)`, (x) => setz('w', 1, nummern(x[1])), frei),
          () => nimm('wdh', '(?:werktags|an\\s+werktagen|jeden\\s+werktag)', () => setz('w', 1, [1, 2, 3, 4, 5]), frei),
          () => nimm('wdh', 'jedes\\s+wochenende', () => setz('w', 1, [6]), frei),
          // jeden 15., am 1. jeden Monats
          () => nimm('wdh', '(?:(?:immer\\s+)?am\\s+(\\d{1,2})\\.\\s+(?:jeden|jedes)\\s+monats|jeden\\s+(\\d{1,2})\\.(?:\\s+(?:im|des)\\s+monats?)?)', (x, vor, nach) => { const d = +(x[1] || x[2]); if (d < 1 || d > 31 || new RegExp(`^\\s+(?:${TAGE}|tag|monat)`, 'i').test(nach)) return false; genau = d; return setz('m'); }, frei)]
          : [() => nimm('wdh', '(?:(?:every\\s+weekday)|(?:on\\s+)?weekdays)', () => setz('w', 1, [1, 2, 3, 4, 5]), frei),
            () => nimm('wdh', 'every\\s+weekend', () => setz('w', 1, [6]), frei),
            () => nimm('wdh', 'every\\s+(\\d{1,2})(?:st|nd|rd|th)(?:\\s+of\\s+the\\s+month)?', (x, vor, nach) => { const d = +x[1]; if (d < 1 || d > 31 || /^\s+(?:day|week|month|year)/i.test(nach)) return false; genau = d; return setz('m'); }, frei)]),
        // alle 3 Tage, jede zweite Woche, jeden Tag
        ...Object.entries(EINHEIT).flatMap(([u, e]) => [
          () => nimm('wdh', `${VIEL}\\s+${ZAHL}\\s+${e}`, (x) => zahl(x[1]) > 0 && setz(u, zahl(x[1])), frei),
          () => nimm('wdh', `${jede}\\s+(?:${NTE}\\s+)?${e}`, (x) => setz(u, nte(x, 1)), frei)]),
        // jeden Morgen, every evening: Der Tagesabschnitt bleibt für die Uhrzeit stehen
        () => nimm('wdh', `${jede}(?=\\s+(?:${ABSCHNITT})[\\s,])`, () => { jeden = true; return setz('d'); }, frei),
        // Als Eigenschaftswort („weekly report“) bleibt es stehen
        ...Object.entries(de ? { d: 'täglich', w: 'wöchentlich', m: 'monatlich', y: 'jährlich' } : { d: 'daily', w: 'weekly', m: 'monthly', y: '(?:yearly|annually)' })
          .map(([u, e]) => () => nimm('wdh', e, (x, vor, nach) => (de || !nach.trim() || /^\s*(?:at|on|\d)/i.test(nach)) && setz(u), frei)),
      ];
      regeln.some((f) => f());
    }

    // Tag
    const TAG = S.vorTag; const MONAT = S.monate.map((m) => `(${m})`).join('|');
    const monat = (x, ab) => S.monate.findIndex((_, i) => x[ab + i]);
    const WT = `(?:(?:${TAGE}|${S.kurz.join('|')})\\.?,?\\s+(?:${de ? 'den' : 'the'}\\s+)?)?`;
    const setzTag = (d) => { if (!d) return false; tag = d; return true; };
    const ZEITLICH = new RegExp(`^\\s*(?:$|${M}|,|(?:um|gegen|at)\\s|\\d{1,2}(?::\\d\\d|\\s*(?:uhr|am|pm)))`, 'i');
    const einheiten = de ? [['tag(?:en)?', (n) => plus(heute, n)], ['wochen?', (n) => plus(heute, 7 * n)], ['monat(?:en)?', (n) => plusMonate(heute, n)], ['jahr(?:en)?', (n) => plusMonate(heute, 12 * n)]]
      : [['days?', (n) => plus(heute, n)], ['weeks?', (n) => plus(heute, 7 * n)], ['months?', (n) => plusMonate(heute, n)], ['years?', (n) => plusMonate(heute, 12 * n)]];
    const montag = naechster(1); const samstag = [0, 6].includes(heute.getDay()) ? heute : naechster(6);
    const frei = { frei: true };
    const tage = [
      ...(de ? [
        () => nimm('tag', `${TAG}${WT}(\\d{1,2})\\.\\s?(?:${MONAT})\\.?(?:\\s+(\\d{4}))?`, (x) => setzTag(datum(jahr(x[14]), monat(x, 2), +x[1]))),
        () => nimm('tag', `${TAG}${WT}(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4}|\\d{2})?`, (x) => setzTag(datum(jahr(x[3]), +x[2] - 1, +x[1]))),
        // „15.1“ ohne Punkt am Ende kann auch eine Version oder Menge sein: nur mit „am“ oder „bis“
        () => nimm('tag', `(?:am|bis|bis\\s+zum|ab|den)\\s+${WT}(\\d{1,2})\\.(\\d{1,2})`, (x) => setzTag(datum(0, +x[2] - 1, +x[1]))),
        () => nimm('tag', '(?:am|bis\\s+zum|zum)\\s+(\\d{1,2})\\.', (x, vor, nach) => { if (!ZEITLICH.test(nach) || +x[1] < 1 || +x[1] > 31) return false; for (let i = 0; i < 3; i++) { const d = new Date(heute.getFullYear(), heute.getMonth() + i, +x[1]); if (d >= heute && d.getDate() === +x[1]) return setzTag(d); } return false; }),
        () => nimm('tag', '(?:(?:bis\\s+)?(?:am|zum)\\s+monatsende|(?:bis\\s+)?ende\\s+des\\s+monats|bis\\s+monatsende)', () => setzTag(new Date(heute.getFullYear(), heute.getMonth() + 1, 0))),
      ] : [
        () => nimm('tag', `${TAG}${WT}(?:${MONAT})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?`, (x) => setzTag(datum(jahr(x[14]), monat(x, 1), +x[13]))),
        () => nimm('tag', `${TAG}${WT}(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONAT})\\.?(?:,?\\s+(\\d{4}))?`, (x) => setzTag(datum(jahr(x[14]), monat(x, 2), +x[1]))),
        () => nimm('tag', `${TAG}(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{4}|\\d{2}))?`, (x, vor, nach) => (new RegExp(`^\\s+(?:${S.einheit})[\\s,]`, 'i').test(nach) ? false : setzTag(datum(jahr(x[3]), +x[1] - 1, +x[2])))),
        () => nimm('tag', '(?:by\\s+|at\\s+)?(?:the\\s+)?end\\s+of\\s+(?:the\\s+)?month', () => setzTag(new Date(heute.getFullYear(), heute.getMonth() + 1, 0))),
      ]),
      () => nimm('tag', `${TAG}${de ? '(heute|morgen|übermorgen)' : '(today|tomorrow|tmrw|tmr|tonight)'}`, (x, vor) => {
        const w = x[1].toLowerCase(); if (w === 'morgen' && jeden && vor.trimEnd().endsWith(M)) return false; // „jeden Morgen“: gleich als Uhrzeit
        if (w === 'tonight') { zeit = [S.abschnitt[4][1].night, 0]; ungefaehr = true; }
        return setzTag(plus(heute, de ? { heute: 0, morgen: 1, übermorgen: 2 }[w] : ['today', 'tonight'].includes(w) ? 0 : 1));
      }),
      ...einheiten.map(([e, f]) => () => nimm('tag', `in\\s+${ZAHL}\\s+${e}`, (x) => zahl(x[1]) > 0 && setzTag(f(zahl(x[1]))), frei)),
      () => nimm('tag', de ? `nächste\\s+woche(?:\\s+(?:am\\s+)?(${TAGE}))?` : `next\\s+week(?:\\s+(?:on\\s+)?(${TAGE}))?`, (x) => setzTag(x[1] ? plus(montag, (wtag(x[1]) + 6) % 7) : montag), frei),
      () => nimm('tag', de ? '(?:am\\s+|dieses\\s+)wochenende' : '(?:this|on\\s+the)\\s+weekend', () => setzTag(samstag), frei),
      () => nimm('tag', de ? '(?:am\\s+)?nächste[ns]\\s+wochenende' : 'next\\s+weekend', () => setzTag(plus(montag, 5)), frei),
      () => nimm('tag', de ? '(?:im\\s+)?nächsten\\s+monat' : 'next\\s+month', () => setzTag(new Date(heute.getFullYear(), heute.getMonth() + 1, 1)), frei),
      // Montag, am nächsten Dienstag, Freitagabend. Am selben Wochentag ist der in einer Woche gemeint
      () => nimm('tag', `${TAG}${S.naechst}(${TAGE})`, (x) => setzTag(naechster(wtag(x[1])))),
      // Abkürzungen nur, wo sie nichts anderes heißen können
      () => nimm('tag', `(?:(${de ? 'am|bis|ab' : 'on|by|until'})\\s+)?(${S.kurz.join('|')})\\.?`, (x, vor, nach) => ((x[1] || (x[2] !== 'So' && ZEITLICH.test(nach))) ? setzTag(naechster(wtag(x[2]))) : false), { gross: true }),
    ];
    // „Freitagabend“ in zwei Wörter teilen, damit Tag und Abschnitt einzeln erkannt werden
    if (de) t = t.replace(new RegExp(`(\\s(?:${TAGE}))(${ABSCHNITT})(?=[\\s,])`, 'gi'), (_, a, b) => (/^s$/i.test(b) ? _ : `${a} ${b}`));
    tage.some((f) => f());

    // Uhrzeit
    const setzZeit = (h, mi = 0) => { if (h > 23 || mi > 59) return false; zeit = [h, mi]; return true; };
    const spanne = de ? /\svon\s+\d\S*(?:\s+uhr)?\s+bis\s/i.test(t) : /\sfrom\s+\d\S*(?:\s*[ap]m)?\s+(?:to|until)\s/i.test(t);
    const passt = (vor, nach) => (new RegExp(`^\\s+(?:${S.einheit})[\\s,.]`, 'i').test(nach) ? false : !nach.split(M).join('').trim() || !!teile.length);
    if (!spanne && !zeit) {
      const nachher = (n, min) => { const z = new Date(jetzt.getTime() + n * min * 60000); tag = plus(z, 0); zeit = [z.getHours(), z.getMinutes()]; return true; };
      const uhr = [
        ...(tag || rr ? [] : (de ? [() => nimm('zeit', 'in\\s+einer\\s+halben\\s+stunde', () => nachher(1, 30), frei), () => nimm('zeit', `in\\s+${ZAHL}\\s+(stunden?|minuten?|min)`, (x) => zahl(x[1]) > 0 && nachher(zahl(x[1]), /^s/i.test(x[2]) ? 60 : 1), frei)]
          : [() => nimm('zeit', 'in\\s+half\\s+an\\s+hour', () => nachher(1, 30), frei), () => nimm('zeit', `in\\s+${ZAHL}\\s+(hours?|minutes?|min)`, (x) => zahl(x[1]) > 0 && nachher(zahl(x[1]), /^h/i.test(x[2]) ? 60 : 1), frei)])),
        ...(de ? [
          () => nimm('zeit', '(?:(?:um|gegen|ab|bis)\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*uhr', (x) => setzZeit(+x[1], +(x[2] || 0)), frei),
          () => nimm('zeit', '(?:um|gegen)\\s+(halb|viertel\\s+nach|viertel\\s+vor)\\s+(\\d{1,2})', (x) => { const h = +x[2]; const w = x[1].toLowerCase(); return w.endsWith('nach') ? setzZeit(h, 15) : setzZeit((h + 23) % 24, w === 'halb' ? 30 : 45); }, frei),
        ] : [
          () => nimm('zeit', '(?:(?:at|by|around)\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)', (x) => (+x[1] < 1 || +x[1] > 12 ? false : setzZeit((+x[1] % 12) + (x[3].toLowerCase() === 'pm' ? 12 : 0), +(x[2] || 0))), frei),
          () => nimm('zeit', 'at\\s+noon', () => setzZeit(12), frei),
        ]),
        () => nimm('zeit', `(?:(?:${de ? 'um|gegen|ab|bis' : 'at|by|around'})\\s+)?(\\d{1,2}):(\\d{2})`, (x) => setzZeit(+x[1], +x[2])),
        // „um 9“ nur am Ende oder neben einem erkannten Tag, sonst kann es eine Menge sein („um 5 Euro“). Bis 5 ist der Nachmittag gemeint
        () => nimm('zeit', `(?:${de ? 'um|gegen' : 'at'})\\s+(\\d{1,2})`, (x, vor, nach) => (passt(vor, nach) ? setzZeit(+x[1] + (+x[1] > 0 && +x[1] < 6 ? 12 : 0)) : false)),
        // Tagesabschnitt gleich hinter dem Tag: morgen früh, Freitag Abend, every evening
        ...S.abschnitt.map(([a, w]) => () => nimm('zeit', `${M}\\s*(?:${de ? 'am\\s+' : 'in\\s+the\\s+'})?(${a})`, (x) => { const k = x[1].toLowerCase(); ungefaehr = true; return setzZeit(w[k] || w[k.replace(/s$/, '')]); }, frei)),
      ];
      uhr.some((f) => f());
      // „morgen Abend um 8 Uhr“: Der Abschnitt zwischen Tag und Uhrzeit gehört nicht in den Titel, abends sind 8 Uhr 20 Uhr
      if (zeit && !ungefaehr) t = t.replace(new RegExp(`(${M}\\s*)(?:${de ? 'am\\s+' : 'in\\s+the\\s+'})?(${ABSCHNITT})(?=\\s+${M})`, 'i'), (_, m, w) => { if (/^(?:nachmittag|abend|afternoon|evening)/i.test(w) && zeit[0] > 0 && zeit[0] < 12) zeit[0] += 12; return m; });
    }
    if (!teile.length) return { n: text.replace(/\s+/g, ' ').trim(), d: '', r: '', rr: null, teile };

    // Zusammensetzen. Ein Rhythmus ohne Tag beginnt heute oder am nächsten passenden Tag
    const vorbei = () => zeit && new Date(heute.getFullYear(), heute.getMonth(), heute.getDate(), zeit[0], zeit[1]) < jetzt;
    if (rr) {
      if (!tag && rr.u === 'w' && rr.w) { tag = heute; while (!rr.w.includes(tag.getDay() || 7) || (tag === heute && vorbei())) tag = plus(tag, 1); }
      if (!tag && genau) { for (let i = 0; !tag; i++) { const m = new Date(heute.getFullYear(), heute.getMonth() + i + 1, 0); const d = new Date(m.getFullYear(), m.getMonth(), Math.min(genau, m.getDate())); if (d > heute || (iso(d) === iso(heute) && !vorbei())) tag = d; } }
      if (!tag) tag = vorbei() && rr.u === 'd' ? plus(heute, 1) : heute;
      if (rr.u === 'w' && !rr.w) rr.w = [tag.getDay() || 7];
      if (rr.u === 'm' || rr.u === 'y') rr.t = genau || tag.getDate();
    }
    // „heute Abend“ um 22 Uhr: Die Erinnerung käme sofort
    if (ungefaehr && !rr && iso(tag) === iso(heute) && vorbei()) zeit = null;
    if (zeit && !tag) tag = vorbei() ? plus(heute, 1) : heute;
    const n = t.split(M).join(' ').replace(/\s+/g, ' ').replace(/\s+([,;.!?])/g, '$1').replace(/^[\s,;]+|[\s,;]+$/g, '');
    // Nur „Montag“ oder „morgen 9 Uhr“: Dann ist das der Titel
    if (!n) return { n: text.trim(), d: '', r: '', rr: null, teile: [] };
    return { n, d: iso(tag), r: zeit ? `${iso(tag)}T${zwei(zeit[0])}:${zwei(zeit[1])}:00` : '', rr, teile };
  };
})();
