// Notiz im Detailblatt: Anzeige, Editor, Vollbild
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_NOTIZ = {
  // Notiz als Editor wie in einer Textverarbeitung: zeigt die Formatierung an, wird beim Antippen bearbeitbar (Schreibmarke an
  // der getippten Stelle), Links und Kästchen lassen sich ohne Bearbeiten antippen. Gespeichert wird Markdown (fueNotizMd)
  // 1,5 s nach der letzten Änderung und beim Verlassen; danach wird neu aus dem Markdown gezeichnet.
  // Vollbild: dieselbe Notiz deckt den ganzen Platz über der Tastatur (am PC die Fläche der Karte), Zurück verkleinert.
  _notiz(m, sp, titel) {
    const w = document.createElement('div'); w.className = 'nw';
    const ed = document.createElement('div'); ed.className = 'nvor'; ed.tabIndex = 0;
    ed.setAttribute('role', 'textbox'); ed.setAttribute('aria-multiline', 'true'); ed.setAttribute('aria-label', 'Notiz');
    ed.dataset.ph = fueT('Notiz hinzufügen'); ed.setAttribute('autocapitalize', 'sentences'); ed.spellcheck = true;
    const leiste = document.createElement('div'); leiste.className = 'nleiste';
    const lz = document.createElement('div'); lz.className = 'nlink'; lz.hidden = true;
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const kopf = document.createElement('div'); kopf.className = 'nkopf';
    const klein = document.createElement('button'); klein.type = 'button'; klein.title = 'Verkleinern'; klein.setAttribute('aria-label', 'Verkleinern'); klein.appendChild(icon('mdi:arrow-collapse'));
    const kt = document.createElement('div'); kt.className = 'nkt'; const kn = document.createElement('div'); kn.textContent = 'Notiz'; const ks = document.createElement('small'); kt.append(kn, ks);
    kopf.append(klein, kt);
    let gezeigt = null; let geaendert = false; let uhr = 0; let tippen = 0; let zeiger = 0; let linkA = [];
    const editiert = () => w.classList.contains('ed');
    const leer = () => ed.classList.toggle('nleer', !ed.textContent.trim() && !ed.querySelector('li'));
    // Kästchen: ::before am li.nck, getroffen wird es links in den ersten 24 px der Zeile
    const kaestchen = (e) => { const li = e.target.closest && e.target.closest('li.nck'); return li && ed.contains(li) && e.clientX - li.getBoundingClientRect().left < 24 ? li : null; };
    const zeigen = () => { gezeigt = m.no || ''; ed.innerHTML = fueNotizHtml(gezeigt); leer(); };
    const merken = () => {
      clearTimeout(uhr); if (!geaendert) return; geaendert = false;
      const v = fueNotizMd(ed); if (v !== (m.no || '')) { m.no = v; gezeigt = v; sp(); }
    };
    const spaeter = () => { geaendert = true; clearTimeout(uhr); uhr = setTimeout(merken, 1500); };
    const bereich = () => fueNotizBereich(ed);
    const sel = () => document.getSelection();
    const knoepfe = [];
    const zustand = () => {
      const an = {}; const r = editiert() ? bereich() : null;
      if (r) {
        ['bold', 'italic', 'underline', 'strikeThrough'].forEach((c) => { try { an[c] = document.queryCommandState(c); } catch (e) { an[c] = false; } });
        const el = fueNotizEl(r.startContainer); const li = el.closest('li'); const drin = li && ed.contains(li);
        const ck = drin && li.classList.contains('nck');
        an.insertUnorderedList = drin && !ck && li.parentElement.tagName === 'UL'; an.insertOrderedList = drin && li.parentElement.tagName === 'OL';
        an.ck = !!ck; const a = el.closest('a'); an.link = (!!a && ed.contains(a)) || !lz.hidden;
      }
      knoepfe.forEach(([b, c]) => { b.classList.toggle('an', !!an[c]); b.setAttribute('aria-pressed', an[c] ? 'true' : 'false'); });
    };
    const aufSel = () => { if (!w.isConnected) { document.removeEventListener('selectionchange', aufSel); return; } if (editiert()) zustand(); };
    // Schreibmarke an die getippte Stelle (wie bei den Schritten), sonst ans Ende
    const marke = (ev) => {
      if (bereich()) return;
      let p = null; const wz = ed.getRootNode();
      try {
        if (ev && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(ev.clientX, ev.clientY, { shadowRoots: [wz] }); if (q && ed.contains(q.offsetNode)) p = [q.offsetNode, q.offset]; }
        if (ev && !p && document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (q && ed.contains(q.startContainer)) p = [q.startContainer, q.startOffset]; }
        if (p) sel().collapse(p[0], p[1]); else { sel().selectAllChildren(ed); sel().collapseToEnd(); }
      } catch (e) { /* egal */ }
    };
    const anfangen = () => {
      if (!ed.isContentEditable) ed.contentEditable = 'true';
      if (!editiert()) { w.classList.add('ed'); document.addEventListener('selectionchange', aufSel); }
    };
    // Vollbild: .nw wird fest über den sichtbaren Bereich gelegt (Tastatur aus fueTastatur), der Inhalt bleibt derselbe
    let voll = false; let vollAus = null;
    const markeZeigen = () => {
      const b = fueNotizMarke(ed); if (!b) return;
      const e = ed.getBoundingClientRect(); if (b.bottom > e.bottom - 24 || b.top < e.top) ed.scrollTop += b.top - e.top - e.height / 3;
    };
    let vollStand = '';
    const vollLage = (mm) => {
      if (!voll) return;
      const stand = `${mm.unten}|${mm.sicht}`; if (stand !== vollStand) { vollStand = stand; requestAnimationFrame(() => { if (voll) markeZeigen(); }); }
      if (!w.isConnected) { vollWeg(); return; }
      const st = w.style;
      if (window.innerWidth <= 720) { st.top = st.left = st.right = '0px'; st.bottom = (mm.unten || 0) + 'px'; w.classList.toggle('tast', mm.unten > 0); return; }
      const det = w.closest('.det'); const k = this.getBoundingClientRect(); const dr = det ? det.getBoundingClientRect() : k;
      const rand = Math.max(0, window.innerWidth - dr.right);
      st.top = Math.max(0, dr.top) + 'px'; st.bottom = Math.max(0, window.innerHeight - dr.bottom) + 'px';
      st.left = Math.max(0, k.left + rand) + 'px'; st.right = rand + 'px';
    };
    const vollWeg = () => {
      if (!voll) return; voll = false; if (vollAus) { vollAus(); vollAus = null; } window.removeEventListener('resize', vollGroesse);
      if (this._notizVoll === vollZu) this._notizVoll = null;
      w.classList.remove('voll', 'tast'); ['top', 'left', 'right', 'bottom'].forEach((k) => w.style.removeProperty(k));
    };
    const vollGroesse = () => vollLage(fueTastatur.messen());
    const vollZu = () => { if (!voll) return; vollWeg(); if (w.isConnected) requestAnimationFrame(() => w.scrollIntoView({ block: 'nearest' })); zustand(); };
    const vollAuf = () => {
      if (voll) return; voll = true; ks.textContent = titel ? titel() : '';
      w.classList.add('voll'); this._notizVoll = vollZu;
      vollAus = fueTastatur.an(vollLage); window.addEventListener('resize', vollGroesse);
      requestAnimationFrame(markeZeigen);
      if (typeof this._wache === 'function') this._wache();
      zustand();
    };
    klein.addEventListener('mousedown', (e) => e.preventDefault());
    klein.addEventListener('touchstart', (e) => { e.preventDefault(); vollZu(); }, { passive: false });
    klein.addEventListener('click', vollZu);
    const ende = () => {
      if (!editiert()) return;
      vollWeg(); linkZu(); merken();
      w.classList.remove('ed'); ed.removeAttribute('contenteditable'); document.removeEventListener('selectionchange', aufSel);
      zeigen(); zustand();
    };
    // Antippen: Link öffnet, Kästchen hakt ab, sonst bearbeiten
    ed.addEventListener('pointerdown', (e) => { zeiger = Date.now(); if (!editiert() && ((e.target.closest && e.target.closest('a')) || kaestchen(e))) tippen = Date.now(); });
    ed.addEventListener('mousedown', (e) => { if (kaestchen(e)) e.preventDefault(); });
    ed.addEventListener('focus', () => {
      if (Date.now() - tippen < 800) return;
      if (!lz.hidden) linkZu();
      const neu = !editiert(); anfangen();
      if (neu && Date.now() - zeiger > 800) marke();
    });
    ed.addEventListener('click', (e) => {
      const ck = kaestchen(e);
      if (ck) { ck.classList.toggle('an'); fueHaptik('light'); if (editiert()) spaeter(); else { geaendert = true; merken(); } return; }
      if (!editiert() && e.target.closest && e.target.closest('a')) return;
      anfangen(); if (ed.getRootNode().activeElement !== ed) ed.focus(); marke(e); zustand();
    });
    w.addEventListener('focusout', () => setTimeout(() => { if (!w.contains(w.getRootNode().activeElement)) ende(); }, 0));
    ed.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); tun('link'); }
      else if (e.key === 'Escape') { e.preventDefault(); if (voll) vollZu(); else ed.blur(); }
    });
    // Kürzel am Zeilenanfang: „- “ oder „* “ Aufzählung, „1. “ Nummerierung, „[] “ Checkliste
    const kuerzel = () => {
      const r = bereich(); if (!r || !r.collapsed) return false;
      const n = r.startContainer; if (n.nodeType !== 3 || fueNotizEl(n).closest('li')) return false;
      const vorher = n.previousSibling; if (vorher && !(vorher.nodeName === 'BR' || FUE_NOTIZ_BLOCK.test(vorher.nodeName))) return false;
      const t = n.data.slice(0, r.startOffset).replace(/\u00a0/g, ' ');
      const art = /^[-*•] $/.test(t) ? 'ul' : /^1[.)] $/.test(t) ? 'ol' : /^\[ ?\] $/.test(t) ? 'ck' : '';
      if (!art) return false;
      sel().setBaseAndExtent(n, 0, n, r.startOffset); fueNotizBefehl('delete');
      if (art === 'ck') checkliste(); else fueNotizBefehl(art === 'ol' ? 'insertOrderedList' : 'insertUnorderedList');
      return true;
    };
    // Adresse vor dem gerade getippten Leerzeichen wird zum Link
    const autolink = () => {
      const r = bereich(); if (!r || !r.collapsed) return;
      const n = r.startContainer; if (n.nodeType !== 3 || fueNotizEl(n).closest('a')) return;
      const mm = n.data.slice(0, r.startOffset).match(/(^|[\s\u00a0(])((?:https?:\/\/|www\.)[^\s\u00a0]+?)([.,;:!?)'"]*)[\s\u00a0]$/i);
      const h = mm && fueNotizZiel(mm[2]); if (!h) return;
      const a0 = r.startOffset - mm[0].length + mm[1].length;
      const rr = document.createRange(); rr.setStart(n, a0); rr.setEnd(n, a0 + mm[2].length);
      const a = document.createElement('a'); a.href = h; a.target = '_blank'; a.rel = 'noopener'; rr.surroundContents(a);
      if (a.nextSibling) sel().collapse(a.nextSibling, mm[3].length + 1);
    };
    ed.addEventListener('input', (e) => {
      spaeter(); leer();
      // Neue Zeile in der Checkliste: der Browser kopiert li.nck samt Haken, die neue (leere) Zeile ist aber offen
      if (e.inputType === 'insertParagraph') {
        const r = bereich(); const li = r && fueNotizEl(r.startContainer).closest('li');
        if (li && ed.contains(li)) {
          const v = li.previousElementSibling;
          if (!li.textContent.trim()) li.classList.remove('an'); else if (v && v.tagName === 'LI' && !v.textContent.trim()) v.classList.remove('an');
        }
      }
      if (e.inputType === 'insertText' && e.data === ' ' && !kuerzel()) autolink();
      zustand();
    });
    // Einfügen: Fett, Listen und Links bleiben, Farben, Schriften und Bilder fallen weg; reiner Text bleibt wörtlich
    ed.addEventListener('paste', (e) => {
      const dt = e.clipboardData; if (!dt || !editiert()) return;
      e.preventDefault();
      const html = dt.getData('text/html'); let md;
      if (html) { const t = document.createElement('template'); t.innerHTML = html; md = fueNotizMd(t.content, true); }
      else md = (dt.getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/[\\*[\]~+]/g, '\\$&');
      if (!md) return; md = fueNotizHaken(md);
      const z = md.split('\n');
      const h = z.length === 1 && !/^\s*([-*•] |\d+[.)] )/.test(z[0]) ? fueNotizInline(z[0]) : fueNotizHtml(md);
      fueNotizBefehl('insertHTML', h); spaeter(); leer(); zustand();
    });
    // Kopieren und Ausschneiden: Nummern, Punkte, Kästchen und Adressen kommen auch in reinen Text mit
    const kopieren = (e) => {
      const r = bereich(); const k = r && !r.collapsed && e.clipboardData && fueNotizKopie(ed, r); if (!k) return;
      if (e.type === 'cut' && !editiert()) return;
      e.preventDefault(); e.clipboardData.setData('text/plain', k.text); e.clipboardData.setData('text/html', k.html);
      if (e.type === 'cut') { fueNotizBefehl('delete'); spaeter(); leer(); zustand(); }
    };
    ed.addEventListener('copy', kopieren); ed.addEventListener('cut', kopieren);
    ed.addEventListener('drop', (e) => { if (editiert()) e.preventDefault(); });
    // Checkliste an/aus für die markierten Zeilen
    const lis = (r) => [...ed.querySelectorAll('li')].filter((li) => r.intersectsNode(li));
    const checkliste = () => {
      let r = bereich(); if (!r) return;
      let L = lis(r);
      if (L.length && L.every((li) => li.classList.contains('nck'))) { L.forEach((li) => li.classList.remove('nck', 'an')); fueNotizBefehl('insertUnorderedList'); return; }
      if (!L.length || L.some((li) => li.parentElement.tagName !== 'UL')) { fueNotizBefehl('insertUnorderedList'); r = bereich(); if (!r) return; L = lis(r); }
      L.forEach((li) => li.classList.add('nck'));
    };
    // Link: Feld unter der Leiste. Neuer Link: Markierung (sonst Wort am Cursor, sonst „Link“) wird sofort zum Link mit
    // vorläufigem Ziel, Übernehmen setzt die Adresse, Abbrechen nimmt ihn wieder weg. Leere Adresse entfernt den Link.
    const NEU = '#todobear-neu';
    const f = document.createElement('div'); f.className = 'f';
    const inp = document.createElement('input'); inp.type = 'url'; inp.placeholder = 'Adresse'; inp.setAttribute('inputmode', 'url');
    inp.setAttribute('autocapitalize', 'off'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'done');
    const xb = document.createElement('button'); xb.type = 'button'; xb.className = 'x'; xb.title = 'Leeren'; xb.setAttribute('aria-label', 'Leeren'); xb.appendChild(icon('mdi:close-circle'));
    f.append(icon('mdi:link-variant'), inp, xb);
    const auf = document.createElement('button'); auf.type = 'button'; auf.className = 'auf'; auf.title = 'Link öffnen'; auf.setAttribute('aria-label', 'Link öffnen'); auf.appendChild(icon('mdi:open-in-new'));
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = 'Übernehmen';
    lz.append(f, auf, ok);
    const linkZu = () => { linkA.filter((a) => a.dataset.neu).forEach(fueNotizAuspacken); linkA = []; lz.hidden = true; };
    const linkAuf = () => {
      const r = bereich(); if (!r) return;
      const el = fueNotizEl(r.startContainer); let a = el.closest('a'); if (a && !ed.contains(a)) a = null;
      if (a) { linkA = [a]; inp.value = a.getAttribute('href') || ''; auf.hidden = false; } else {
        if (r.collapsed) {
          const n = r.startContainer; let x = r.startOffset; let y = x;
          if (n.nodeType === 3) { while (x > 0 && /\S/.test(n.data[x - 1])) x--; while (y < n.data.length && /\S/.test(n.data[y])) y++; }
          if (x < y) sel().setBaseAndExtent(n, x, n, y); else {
            const t = fueT('Link'); fueNotizBefehl('insertText', t); const r2 = bereich();
            if (r2 && r2.startContainer.nodeType === 3 && r2.startOffset >= t.length) sel().setBaseAndExtent(r2.startContainer, r2.startOffset - t.length, r2.startContainer, r2.startOffset);
          }
        }
        const r3 = bereich(); const markiert = r3 ? r3.toString().trim() : '';
        fueNotizBefehl('createLink', NEU);
        linkA = [...ed.querySelectorAll('a')].filter((x) => x.getAttribute('href') === NEU);
        if (!linkA.length) return;
        linkA.forEach((x) => { x.dataset.neu = '1'; });
        inp.value = /^(https?:\/\/|www\.)\S+$/i.test(markiert) ? markiert : ''; auf.hidden = true;
      }
      f.classList.remove('fehl'); lz.hidden = false; zustand(); inp.focus();
    };
    const linkSetzen = () => {
      const roh = inp.value.trim(); const h = roh && fueNotizZiel(roh);
      if (roh && !h) { f.classList.add('fehl'); inp.focus(); return; }
      linkA.forEach((a) => {
        if (!a.isConnected) return;
        const t = a.textContent.trim(); if (h && (t === 'Link' || t === fueNotizName(a.getAttribute('href')))) a.textContent = fueNotizName(h);
        if (h) { a.setAttribute('href', h); a.removeAttribute('data-neu'); a.target = '_blank'; a.rel = 'noopener'; } else fueNotizAuspacken(a);
      });
      const letzt = h ? linkA[linkA.length - 1] : null; linkA = []; lz.hidden = true;
      tippen = Date.now(); ed.focus();
      if (letzt && letzt.isConnected) { const p = letzt.parentNode; sel().collapse(p, [...p.childNodes].indexOf(letzt) + 1); } else marke();
      spaeter(); zustand();
    };
    inp.addEventListener('input', () => f.classList.remove('fehl'));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); linkSetzen(); } else if (e.key === 'Escape') { e.preventDefault(); linkZu(); tippen = Date.now(); ed.focus(); marke(); zustand(); }
    });
    xb.addEventListener('click', () => { inp.value = ''; f.classList.remove('fehl'); inp.focus(); });
    auf.addEventListener('click', () => { const a = linkA[0]; if (a && a.href) window.open(a.href, '_blank', 'noopener'); });
    ok.addEventListener('click', linkSetzen);
    // Leiste: Knöpfe nehmen den Fokus nicht weg (Markierung bleibt), am Handy schon beim Berühren
    const tun = (cmd) => {
      if (!editiert()) return;
      if (!bereich()) { ed.focus(); marke(); }
      if (cmd === 'voll') { if (voll) vollZu(); else vollAuf(); return; }
      if (cmd === 'link') { if (lz.hidden) linkAuf(); else linkZu(); return; }
      const r = bereich(); const L = r ? lis(r) : [];
      const ckLis = L.length && L.every((li) => li.classList.contains('nck'));
      if (cmd === 'ck') checkliste();
      else if (cmd === 'insertUnorderedList' && ckLis) L.forEach((li) => li.classList.remove('nck', 'an'));
      else { if (cmd === 'insertOrderedList' && ckLis) L.forEach((li) => li.classList.remove('nck', 'an')); fueNotizBefehl(cmd); }
      spaeter(); leer(); zustand();
    };
    [['mdi:format-bold', 'Fett', 'bold'], ['mdi:format-italic', 'Kursiv', 'italic'], ['mdi:format-underline', 'Unterstrichen', 'underline'],
      ['mdi:format-strikethrough-variant', 'Durchgestrichen', 'strikeThrough'], null, ['mdi:format-list-bulleted', 'Aufzählung', 'insertUnorderedList'],
      ['mdi:format-list-numbered', 'Nummeriert', 'insertOrderedList'], ['mdi:format-list-checks', 'Checkliste', 'ck'], null, ['mdi:link-variant', 'Link', 'link'], ['mdi:arrow-expand', 'Vollbild', 'voll']]
      .forEach((k) => {
        if (!k) { const t = document.createElement('span'); t.className = 'tr'; leiste.appendChild(t); return; }
        const [ic, titelT, cmd] = k;
        const b = document.createElement('button'); b.type = 'button'; b.title = titelT; if (cmd === 'voll') b.className = 'nvollk'; b.setAttribute('aria-label', titelT); b.setAttribute('aria-pressed', 'false'); b.appendChild(icon(ic));
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('touchstart', (e) => { e.preventDefault(); tun(cmd); }, { passive: false });
        b.addEventListener('click', () => tun(cmd));
        knoepfe.push([b, cmd]); leiste.appendChild(b);
      });
    w.append(kopf, ed, leiste, lz);
    zeigen();
    w._sync = () => { if (!editiert() && (m.no || '') !== gezeigt) zeigen(); };
    return w;
  },
};
