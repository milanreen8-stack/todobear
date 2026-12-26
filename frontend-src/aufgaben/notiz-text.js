// Listen: richtet sich nach dem angemeldeten Benutzer. Person, die TodoBear nutzt → Mein Tag,
// Einkauf (gemeinsam, eingebettete todo-app-einkauf) und eigene Listen aus der Liste der Person; alle anderen
// (Kiosk, Wall-Display) sehen nur die Einkaufsliste. Aufgaben-Meta als „⚙ {json}“ in der Beschreibung:
// l Liste, day Mein-Tag-Datum, d fällig (YYYY-MM-DD), r Erinnerung (ISO), rn erinnert, s Status (früher Spalte im Board, bleibt gespeichert),
// sub [[Text, 0/1]], st Stern, no Notiz (Markdown), rp Person der Erinnerung. Listen stehen im erledigten
// Merker-Eintrag „⚙ Listen“. Geteilte Listen liegen in der geteilten Aufgabenliste (Merker: [{n, p:[person…]}]),
// dort ist „Mein Tag“ je Person in dy {<person>: Datum} gespeichert; sichtbar nur für Mitglieder.
// Konfiguration: type: custom:todo-app-listen, keine Optionen nötig (Listen und Personen kommen von der Integration)
// Notiz der Aufgaben: gespeichert als Markdown im Feld no (**fett**, *kursiv*, ++unterstrichen++, ~~durchgestrichen~~,
// [Text](Adresse), Zeilen „- “, „1. “, „- [ ] “/„- [x] “, \ vor Zeichen, die wörtlich gemeint sind). Bearbeitet wird sie
// formatiert in einem Editor (contenteditable): fueNotizHtml macht daraus HTML, fueNotizMd liest den Editor zurück.
const fueNotizEsc = (v) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Ziel eines Links: http(s), mailto, tel; www. und alles, was nach Domain aussieht (spiegel.de/x), mit https:// */
const fueNotizZiel = (u) => {
  u = String(u || '').trim(); if (/^www\./i.test(u)) u = 'https://' + u;
  if (/^(https?:\/\/[^\s/]|mailto:\S|tel:\S)/i.test(u)) return u;
  return /^[^\s/:?#.]+(\.[^\s/:?#.]+)+(:\d+)?([/?#]|$)/.test(u) ? 'https://' + u : '';
};
/** Name eines Links ohne eigenen Text: der Kern der Domain, groß geschrieben (https://www.meinebackwelt.de/Rezepte → Meinebackwelt,
 *  bbc.co.uk → Bbc). IP-Adressen und Punycode bleiben ganz, bei mailto und tel die Adresse. */
const fueNotizName = (h) => {
  const m = String(h || '').match(/^https?:\/\/(?:[^\s/?#@]*@)?([^\s/?#:]+)/i);
  if (!m) return String(h || '').replace(/^(mailto|tel):/i, '').replace(/\?.*$/, '');
  const host = m[1].replace(/\.$/, ''); const t = host.split('.');
  if (/^[\d.]+$|^\[|(^|\.)xn--/i.test(host)) return host;
  let i = Math.max(0, t.length - 2);
  if (i > 0 && t[t.length - 1].length === 2 && /^(com?|org?|net?|ac|edu|gov|gv)$/i.test(t[i])) i--;
  return t[i].charAt(0).toUpperCase() + t[i].slice(1);
};
const FUE_NOTIZ_TAG = { '**': 'b', '*': 'i', '~~': 's', '++': 'u' };
/** Fett und Co. mit einem Stapel wie in CommonMark: Sternchen öffnen nur vor, schließen nur nach einem Zeichen, das kein
 *  Leerraum ist (5 * 3 bleibt Text); ~~ und ++ nur paarweise. Was nicht geschlossen wird, bleibt als Zeichen stehen. */
const fueNotizFormat = (s) => {
  const out = []; const stapel = []; let text = '';
  const leer = (c) => c === undefined || /\s/.test(c);
  const weg = () => { if (text) { out.push(fueNotizEsc(text)); text = ''; } };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c !== '*' && c !== '~' && c !== '+') { text += c; i++; continue; }
    let j = i; while (s[j] === c) j++;
    let n = j - i;
    if (c !== '*' && n !== 2) { text += s.slice(i, j); i = j; continue; }
    weg();
    if (!leer(s[i - 1])) {
      while (n > 0 && stapel.length) {
        const top = stapel[stapel.length - 1];
        if (top.m[0] !== c || n < top.m.length) break;
        out[top.i] = `<${FUE_NOTIZ_TAG[top.m]}>`; out.push(`</${FUE_NOTIZ_TAG[top.m]}>`); stapel.pop(); n -= top.m.length;
      }
    }
    while (n > 0 && !leer(s[j])) { const m = c === '*' ? (n >= 2 ? '**' : '*') : c + c; out.push(m); stapel.push({ m, i: out.length - 1 }); n -= m.length; }
    if (n > 0) out.push(c.repeat(n));
    i = j;
  }
  weg();
  return out.join('');
};
/** Eine Zeile Markdown → HTML. Escapes, Links und nackte Adressen (https://, www.) erst als Platzhalter, damit Sternchen
 *  in Adressen nichts formatieren; Satzzeichen und nicht geöffnete Klammern am Ende gehören nicht zur Adresse. Stehen die
 *  Zeichen der Platzhalter schon in der Notiz, fallen sie weg: Notizen kommen auch von anderen, und ein Link in der Adresse
 *  eines anderen Links bräche aus dem Attribut aus. */
const fueNotizInline = (v) => {
  const teile = [];
  const platz = (html) => { teile.push(html); return `\uE000${teile.length - 1}\uE001`; };
  const a = (h, inhalt) => platz(`<a href="${fueNotizEsc(h)}" target="_blank" rel="noopener">${inhalt}</a>`);
  const s = String(v || '').replace(/[\uE000\uE001]/g, '')
    .replace(/\\([!-/:-@[-`{-~])/g, (_, c) => platz(fueNotizEsc(c)))
    .replace(/\[([^\]]+)\]\(\s*((?:[^\s()]|\([^\s()]*\))+)\s*\)/g, (g, txt, u) => { const h = fueNotizZiel(u); return h ? a(h, txt.trim() === 'Link' ? fueNotizEsc(fueNotizName(h)) : fueNotizFormat(txt)) : g; })
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"\uE000\uE001]+/gi, (u) => {
      let rest = '';
      while (/[.,;:!?'*]$/.test(u) || (u.endsWith(')') && u.split('(').length < u.split(')').length)) { rest = u.slice(-1) + rest; u = u.slice(0, -1); }
      const h = fueNotizZiel(u);
      return (h ? a(h, fueNotizEsc(fueNotizName(h))) : u) + rest;
    });
  let html = fueNotizFormat(s);
  for (let k = 0; k < 4 && html.includes('\uE000'); k++) html = html.replace(/\uE000(\d+)\uE001/g, (_, i) => teile[+i]);
  return html;
};
/** Markdown der Notiz → HTML für Anzeige und Editor (Zeilen als div, Listen als ul/ol, Kästchen als li.nck mit ::before,
 *  damit Enter, Entf und die Schreibmarke im Editor wie in jeder Liste funktionieren) */
const fueNotizHtml = (t) => {
  let html = ''; let typ = null;
  const zu = () => { if (typ) { html += typ === 'ol' ? '</ol>' : '</ul>'; typ = null; } };
  const liste = (art) => { if (typ !== art) { zu(); html += art === 'ol' ? '<ol>' : art === 'cl' ? '<ul class="cl">' : '<ul>'; typ = art; } };
  String(t || '').split('\n').forEach((z) => {
    let mm;
    if ((mm = z.match(/^\s*[-*•] \[( |x)\] ?(.*)$/i))) {
      liste('cl'); html += `<li class="nck${mm[1].trim() ? ' an' : ''}">${fueNotizInline(mm[2]) || '<br>'}</li>`;
    } else if ((mm = z.match(/^\s*[-*•] (.*)$/))) {
      liste('ul'); html += `<li>${fueNotizInline(mm[1]) || '<br>'}</li>`;
    } else if ((mm = z.match(/^\s*\d+[.)] (.*)$/))) {
      liste('ol'); html += `<li>${fueNotizInline(mm[1]) || '<br>'}</li>`;
    } else { zu(); const x = fueNotizInline(z); html += `<div>${x.trim() ? x : '<br>'}</div>`; }
  });
  zu();
  return String(t || '').trim() ? html : '';
};
/** Formatierte Läufe einer Zeile → Markdown. Formate werden in fester Reihenfolge geöffnet (fett, kursiv, unter-, durch-
 *  gestrichen) und von innen geschlossen, Leerraum steht außerhalb der Zeichen; das liest fueNotizFormat wieder ein. */
const fueNotizLaeufe = (laeufe) => {
  const ORD = ['b', 'i', 'u', 's']; const MK = { b: '**', i: '*', u: '++', s: '~~' };
  const gleich = (p, r) => ORD.every((x) => !!p[x] === !!r[x]) && p.a === r.a;
  const L = [];
  laeufe.forEach((r) => { const p = L[L.length - 1]; if (p && gleich(p, r)) p.t += r.t; else L.push({ ...r }); });
  const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\*/g, '\\*').replace(/~~/g, '\\~\\~').replace(/\+\+/g, '\\+\\+')
    .replace(/\[(?=[^\]]*\]\()/g, '\\[');
  const fmt = (runs, modus) => {
    let out = ''; const st = []; let ws = '';
    runs.forEach((r) => {
      const m = r.t.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m[2]) { ws += r.t; return; }
      const soll = ORD.filter((x) => r[x]);
      let k = 0; while (k < st.length && st[k] === soll[k]) k++;
      while (st.length > k) out += MK[st.pop()];
      out += ws + m[1]; ws = '';
      soll.slice(k).forEach((x) => { out += MK[x]; st.push(x); });
      out += modus === 'roh' ? m[2] : modus === 'text' ? esc(m[2]).replace(/\]/g, '\\]') : esc(m[2]); ws = m[3];
    });
    while (st.length) out += MK[st.pop()];
    return out + ws;
  };
  let out = '';
  for (let i = 0; i < L.length;) {
    let j = i; while (j < L.length && L[j].a === L[i].a) j++;
    const g = L.slice(i, j);
    if (!L[i].a) out += fmt(g);
    else {
      const txt = g.map((x) => x.t).join('').trim();
      const nackt = /^(https?:\/\/|www\.)\S+$/i.test(txt) && fueNotizZiel(txt) === L[i].a && g.every((x) => ORD.every((y) => !!x[y] === !!g[0][y]));
      if (nackt) out += fmt(g, 'roh');
      else {
        const h = L[i].a.replace(/ /g, '%20');
        out += '[' + fmt(g, 'text') + '](' + (/^(?:[^\s()]|\([^\s()]*\))+$/.test(h) ? h : h.replace(/\(/g, '%28').replace(/\)/g, '%29')) + ')';
      }
    }
    i = j;
  }
  return out;
};
const FUE_NOTIZ_BLOCK = /^(DIV|P|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|MAIN|FIGURE|FIGCAPTION|TABLE|THEAD|TBODY|TFOOT|TR|TD|TH|DL|DT|DD|ADDRESS|HR)$/;
const FUE_NOTIZ_WEG = /^(STYLE|SCRIPT|HEAD|META|LINK|TITLE|TEMPLATE|NOSCRIPT|IMG|SVG|VIDEO|AUDIO|IFRAME|OBJECT|EMBED|CANVAS|BUTTON|INPUT|SELECT|TEXTAREA|HA-ICON)$/;
/** Editor (oder eingefügtes HTML mit eingefuegt = true) → Markdown. Blöcke und <br> sind Zeilen, das <br> am Ende eines
 *  Blocks nur Platzhalter. Fett/kursiv/… auch aus style (Google Docs, Word), Kästchen aus li.nck, Listen neu nummeriert. */
const fueNotizMd = (wurzel, eingefuegt = false) => {
  const zeilen = []; let laeufe = null; let pre = ''; let liPre = null;
  const zu = () => {
    if (!laeufe) return;
    let z = fueNotizLaeufe(laeufe);
    if (!pre) z = z.replace(/^(\s*)([-+] )/, '$1\\$2').replace(/^(\s*\d+)([.)] )/, '$1\\$2');
    zeilen.push(pre + z); laeufe = null; pre = '';
  };
  const auf = () => { if (!laeufe) { laeufe = []; pre = liPre || ''; liPre = null; } };
  const art = (el, f) => {
    const s = el.style || {}; const t = el.tagName; const n = { ...f };
    const fw = String(s.fontWeight || '');
    if (/^(B|STRONG|H[1-6])$/.test(t)) n.b = !/^(normal|lighter|[1-4]00)$/.test(fw); else if (/^(bold|bolder|[6-9]00)$/.test(fw)) n.b = true; else if (/^(normal|[1-4]00)$/.test(fw)) n.b = false;
    if (/^(I|EM|CITE|VAR)$/.test(t) || s.fontStyle === 'italic') n.i = true; else if (s.fontStyle === 'normal') n.i = false;
    const td = String(s.textDecorationLine || s.textDecoration || '');
    if (/^(U|INS)$/.test(t) || /underline/.test(td)) n.u = true;
    if (/^(S|STRIKE|DEL)$/.test(t) || /line-through/.test(td)) n.s = true;
    if (t === 'A') n.a = el.dataset && el.dataset.neu ? '' : fueNotizZiel(el.getAttribute('href'));
    return n;
  };
  const br = () => { if (laeufe) zu(); else { zeilen.push(liPre || ''); liPre = null; } };
  // <br> als letztes im Block ist nur Platzhalter (leere Zeile hält ihre Höhe), außer direkt nach einem anderen <br>
  const amEnde = (k) => { for (let n = k; n && n !== wurzel; n = n.parentNode) { if (n.nextSibling) return false; if (n.parentNode && n.parentNode.nodeType === 1 && FUE_NOTIZ_BLOCK.test(n.parentNode.tagName)) return true; } return false; };
  const geh = (knoten, f) => {
    for (const k of knoten.childNodes) {
      if (k.nodeType === 3) {
        let t = k.data.replace(/\u00a0/g, ' ');
        if (eingefuegt) { t = t.replace(/[\t\n\r ]+/g, ' '); if (!laeufe && !t.trim()) continue; auf(); laeufe.push({ ...f, t }); continue; }
        t.split('\n').forEach((x, i) => { if (i) br(); if (x) { auf(); laeufe.push({ ...f, t: x }); } });
        continue;
      }
      if (k.nodeType !== 1) continue;
      const tag = k.tagName;
      if (FUE_NOTIZ_WEG.test(tag)) continue;
      if (tag === 'BR') { if (amEnde(k)) { if (k.previousSibling && k.previousSibling.nodeName === 'BR') zeilen.push(''); continue; } br(); continue; }
      const nf = art(k, f);
      if (!FUE_NOTIZ_BLOCK.test(tag)) { geh(k, nf); continue; }
      zu(); const vorher = zeilen.length;
      if (tag === 'LI') {
        const ol = k.parentElement && k.parentElement.tagName === 'OL';
        const nr = ol ? [...k.parentElement.children].filter((x) => x.tagName === 'LI').indexOf(k) + (k.parentElement.start || 1) : 0;
        liPre = k.classList.contains('nck') ? (k.classList.contains('an') ? '- [x] ' : '- [ ] ') : ol ? `${nr}. ` : '- ';
      }
      geh(k, nf);
      if (laeufe) zu(); else if (zeilen.length === vorher && tag !== 'UL' && tag !== 'OL') { zeilen.push(liPre || ''); liPre = null; }
      if (tag === 'LI') liPre = null;
    }
  };
  geh(wurzel, {});
  zu();
  while (zeilen.length && !zeilen[0].trim()) zeilen.shift();
  while (zeilen.length && /^\s*([-*•] (\[[ x]\] ?)?|\d+[.)] )?\s*$/i.test(zeilen[zeilen.length - 1])) zeilen.pop();
  return zeilen.join('\n').replace(/\s+$/, '');
};
/** Markdown der Notiz → Text zum Einfügen in andere Apps: Nummern bleiben, Aufzählung •, Kästchen ☐/☑ (wie note_text in
 *  parser.py), Links mit Adresse, nach eigenem Linktext in Klammern */
const fueNotizText = (md) => {
  const d = document.createElement('div');
  return md.split('\n').map((z) => {
    const m = z.match(/^\s*(?:[-*•] \[( |x)\] ?|([-*•]) |(\d+[.)]) )?(.*)$/i);
    d.innerHTML = fueNotizInline(m[4]);
    d.querySelectorAll('a').forEach((a) => {
      const h = a.getAttribute('href'); const t = a.textContent.trim(); const kurz = h.replace(/^(mailto|tel):/i, '');
      a.textContent = t === fueNotizName(h) || t === h ? kurz : `${t} (${kurz})`;
    });
    return (m[1] ? (m[1].trim() ? '☑ ' : '☐ ') : m[2] ? '• ' : m[3] ? m[3] + ' ' : '') + d.textContent;
  }).join('\n');
};
/** Markierter Teil der Notiz für die Zwischenablage: { text, html }. Der Browser lässt Nummern, Punkte und Kästchen im
 *  reinen Text weg. Teil einer einzigen Zeile: null, das kopiert der Browser richtig (außer ganze Links). */
const fueNotizKopie = (ed, r) => {
  let inhalt = r.cloneContents(); let el = fueNotizEl(r.commonAncestorContainer);
  for (; el && el !== ed; el = el.parentElement) { const h = el.cloneNode(false); h.appendChild(inhalt); inhalt = h; }
  const w = document.createElement('div'); w.appendChild(inhalt);
  const li = fueNotizEl(r.startContainer).closest('ol > li'); const ol = w.querySelector('ol');
  if (li && ol && ed.contains(li)) ol.start = [...li.parentElement.children].indexOf(li) + 1;
  const md = fueNotizMd(w); if (!md) return null;
  if (!md.includes('\n')) {
    const as = [...w.querySelectorAll('a')];
    if (!as.some((a) => a.textContent.trim() === fueNotizName(a.getAttribute('href')))) return null;
    return { text: fueNotizText(md.replace(/^\s*([-*•] (\[[ x]\] ?)?|\d+[.)] )/i, '')), html: fueNotizInline(md.replace(/^\s*([-*•] (\[[ x]\] ?)?|\d+[.)] )/i, '')) };
  }
  const aus = document.createElement('div'); aus.innerHTML = fueNotizHtml(md);
  if (ol && ol.start > 1 && aus.querySelector('ol')) aus.querySelector('ol').start = ol.start;
  aus.querySelectorAll('li.nck').forEach((x) => { x.prepend(x.classList.contains('an') ? '☑ ' : '☐ '); x.removeAttribute('class'); x.style.listStyle = 'none'; });
  aus.querySelectorAll('ul.cl').forEach((x) => x.removeAttribute('class'));
  return { text: fueNotizText(md), html: aus.innerHTML };
};
/** Eingefügtes Markdown: Zeilen mit ☐/☑ (aus einer kopierten Notiz oder einer anderen App) werden wieder Kästchen */
const fueNotizHaken = (md) => md.replace(/^\s*(?:[-*•] )?([☐☑☒]) ?/gmu, (_, c) => (c === '☐' ? '- [ ] ' : '- [x] '));
/** Auswahl im Editor als Range (auch im Shadow DOM: getSelection der Wurzel, sonst getComposedRanges) oder null */
const fueNotizBereich = (ed) => {
  const wz = ed.getRootNode(); const sel = wz.getSelection ? wz.getSelection() : document.getSelection(); if (!sel) return null;
  let r = null;
  if (sel.rangeCount) { const x = sel.getRangeAt(0); if (ed.contains(x.startContainer)) r = x.cloneRange(); }
  if (!r && sel.getComposedRanges) {
    let c = null;
    try { c = sel.getComposedRanges({ shadowRoots: [wz] })[0]; } catch (e) { try { c = sel.getComposedRanges(wz)[0]; } catch (e2) { /* egal */ } }
    if (c && ed.contains(c.startContainer)) { r = document.createRange(); r.setStart(c.startContainer, c.startOffset); r.setEnd(c.endContainer, c.endOffset); }
  }
  return r && ed.contains(r.endContainer) ? r : null;
};
/** Notiz als Klartext (für die Suche): ohne Formatierungszeichen und Escapes, Links als ihr Text */
const fueNotizKlar = (() => {
  const zwischen = new Map(); let d = null;
  return (t) => {
    t = String(t || ''); if (!t) return '';
    let v = zwischen.get(t);
    if (v === undefined) {
      d = d || document.createElement('div'); d.innerHTML = fueNotizHtml(t);
      // Links ohne eigenen Text auch über ihre Adresse finden
      d.querySelectorAll('a').forEach((x) => { const h = x.getAttribute('href'); if (x.textContent === fueNotizName(h) && t.includes(h)) x.textContent += ` (${h})`; });
      v = d.textContent;
      if (zwischen.size > 300) zwischen.clear(); zwischen.set(t, v);
    }
    return v;
  };
})();
