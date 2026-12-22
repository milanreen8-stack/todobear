// Schritte einer Aufgabe im Detailblatt: abhaken, bearbeiten, ziehen, zur Aufgabe machen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_SCHRITTE = {
  /** d: das Blatt, holX(): die Aufgabe im neuesten Stand, m: ihre Zusatzdaten (Kopie), sp(): speichern */
  _schritte(d, holX, m, sp) {
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const sbox = document.createElement('div'); sbox.className = 'sbox';
    const zeilen = document.createElement('div');
    let halt = 0; // Zeilen, die gerade zuklappen: so lange nicht neu aufbauen
    let spaeter = false, tick = null, gebaut = false;
    // Schritte: Text antippen = direkt bearbeiten (Enter/Wegtippen speichert, Esc verwirft, leer = löschen).
    // Handler suchen ihren Schritt per Objekt, nicht per Index, damit Löschen/Ändern einzelner Zeilen ohne
    // Neubau der Liste geht (ein Neubau während eines Tipps würde den Tipp auf Häkchen/✕ verschlucken).
    // Kommt während der Bearbeitung ein Update, wird die Liste erst danach neu aufgebaut.
    // Der Text wird erst beim Antippen bearbeitbar: so bleibt der lange Druck (Handy) bzw. Rechtsklick frei für das
    // Menü des Schritts, ohne dass Android vorher ein Wort markiert und die Tastatur öffnet. Ab zwei Schritten
    // lassen sie sich am Griff rechts in eine andere Reihenfolge ziehen.
    const bearbeitet = () => zeilen.contains(d.getRootNode().activeElement);
    // Abhaken mit derselben Haken-Animation wie bei Aufgaben (Klasse tick nur beim Neubau direkt danach)
    const sAbhaken = (s) => { const j = m.sub.indexOf(s); if (j < 0) return; s[1] = s[1] ? 0 : 1; fueHaptik(s[1] ? 'success' : 'light'); tick = s[1] ? s : null; schritte(); sp(); };
    // Entfernen: Zeile klappt zu, statt dass die Schritte darunter springen
    const sZu = (r) => { halt++; fueZuklappen(r).then(() => { r.remove(); halt--; if (!halt && spaeter && !bearbeitet()) schritte(); }); };
    const sWeg = (s, r) => { const j = m.sub.indexOf(s); if (j < 0) return; m.sub.splice(j, 1); sZu(r); sp(); };
    // Schritt wird eigene Aufgabe: gleiche Liste, „Mein Tag“ wie die Aufgabe, sonst leer; steht oben wie jede neue Aufgabe.
    // Die Zeile zeigt kurz „Als Aufgabe angelegt“ und klappt dann zu.
    const sBefoerdern = (s, r) => {
      const j = m.sub.indexOf(s); if (j < 0 || !s[0]) return;
      const c = new Date().toISOString();
      const nm = { l: m.l || '', tg: [], day: m.day === this._heute() ? m.day : '', d: '', r: '', rn: 0, s: 'Offen', sub: [], no: '', c, cp: fueIch(this._hass) };
      // erst die Zeile umstellen und die Aufgabe ohne den Schritt speichern, dann die neue Aufgabe anlegen: ein
      // Update dazwischen baut die Schritte so nicht mit dem alten Stand neu auf
      m.sub.splice(j, 1); fueHaptik('success');
      const ht = document.createElement('span'); ht.className = 'stx'; ht.textContent = 'Als Aufgabe angelegt';
      r.className = 'sub raufgabe'; r.replaceChildren(icon('mdi:arrow-up-circle-outline'), ht);
      halt++;
      setTimeout(() => fueZuklappen(r).then(() => { halt--; if (halt) return; if (bearbeitet()) spaeter = true; else schritte(); }), 900);
      sp();
      this._nachOben = { ent: holX().e, n: s[0], c, t: Date.now() };
      this._svc('todo', 'add_item', { entity_id: holX().e, item: s[0], description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, holX().e)) }, { oben: true });
    };
    const schritte = () => {
      spaeter = false;
      const mehr = m.sub.length > 1;
      const zr = m.sub.map((s, i) => {
        const r = document.createElement('div'); r.className = 'sub' + (s[1] ? ' ok' : '') + (mehr ? ' sort' : '') + (s === tick ? ' tick' : ''); r.dataset.key = String(i); r._s = s;
        const c = document.createElement('div'); c.className = 'cb';
        if (s[1]) c.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        c.addEventListener('click', () => sAbhaken(s));
        const t = document.createElement('span'); t.className = 'stx'; t.textContent = s[0]; t.tabIndex = 0;
        t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Schritt bearbeiten');
        const editierbar = () => {
          if (t.isContentEditable) return;
          try { t.contentEditable = 'plaintext-only'; } catch (e) { t.contentEditable = 'true'; }
          if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true';
          t.setAttribute('autocapitalize', 'sentences'); t.spellcheck = true; t.setAttribute('enterkeyhint', 'done');
        };
        // Schreibmarke an die getippte Stelle (sonst ans Ende), falls der Browser sie nicht schon gesetzt hat
        const marke = (ev) => {
          const wz = t.getRootNode(); const sel = wz.getSelection ? wz.getSelection() : document.getSelection();
          if (sel && sel.rangeCount && t.contains(sel.anchorNode)) return;
          let p = null;
          try {
            if (ev && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(ev.clientX, ev.clientY, { shadowRoots: [wz] }); if (q && t.contains(q.offsetNode)) p = [q.offsetNode, q.offset]; }
            if (ev && !p && document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (q && t.contains(q.startContainer)) p = [q.startContainer, q.startOffset]; }
            const ds = document.getSelection(); if (p) ds.collapse(p[0], p[1]); else { ds.selectAllChildren(t); ds.collapseToEnd(); }
          } catch (e) { /* egal */ }
        };
        const bearbeiten = (ev) => { editierbar(); if (d.getRootNode().activeElement !== t) t.focus(); marke(ev); };
        let alt = s[0], abbruch = false;
        t.addEventListener('focus', () => { editierbar(); alt = s[0]; abbruch = false; });
        t.addEventListener('click', (ev) => { if (r._lang || this._km) return; bearbeiten(ev); });
        // Rechtsklick (auch Strg+Klick am Mac) soll das Menü öffnen, nicht vorher den Text zum Bearbeiten fokussieren
        t.addEventListener('mousedown', (ev) => { if ((ev.button === 2 || ev.ctrlKey) && d.getRootNode().activeElement !== t) ev.preventDefault(); });
        t.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); abbruch = true; t.blur(); }
        });
        t.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { e.preventDefault(); t.blur(); } });
        t.addEventListener('blur', () => {
          t.removeAttribute('contenteditable');
          const v = abbruch ? alt : (t.textContent || '').replace(/\s*\n\s*/g, ' ').trim();
          let j = m.sub.indexOf(s); if (j < 0) j = m.sub.findIndex((z) => z[0] === alt);
          if (j >= 0 && !v) { m.sub.splice(j, 1); sZu(r); fueHaptik('light'); sp(); } else {
            t.textContent = v || alt;
            if (j >= 0 && v !== m.sub[j][0]) { m.sub[j][0] = v; sp(); }
          }
          if (spaeter) setTimeout(() => { if (!bearbeitet() && !halt) schritte(); }, 350);
        });
        const xx = document.createElement('button'); xx.className = 'x'; xx.setAttribute('aria-label', 'Schritt entfernen'); xx.appendChild(icon('mdi:close'));
        xx.addEventListener('click', () => sWeg(s, r));
        r.append(c, t, xx);
        if (mehr) {
          const g = document.createElement('span'); g.className = 'griff'; g.appendChild(icon('mdi:drag')); g.setAttribute('aria-label', 'Schritt verschieben');
          r.appendChild(g);
        }
        // Menü: langer Druck (Handy) bzw. Rechtsklick, wie bei Aufgaben. Beim Bearbeiten bleibt das Menü des
        // Browsers (Rechtschreibung, Einfügen). Griff, Haken und ✕ behalten ihre eigene Bedienung.
        const menue = (gesperrt) => {
          const { zu, knopf, mn, zeigen } = this._kmRahmen(r, gesperrt, 12);
          if (!s[1]) mn.appendChild(knopf('mdi:arrow-up-circle-outline', 'Zur Aufgabe machen', () => { zu(); sBefoerdern(s, r); }));
          mn.appendChild(knopf(s[1] ? 'mdi:restore' : 'mdi:check-circle-outline', s[1] ? 'Wieder öffnen' : 'Erledigt', () => { zu(); sAbhaken(s); }));
          mn.appendChild(knopf('mdi:pencil-outline', 'Bearbeiten', () => { zu(); bearbeiten(null); }));
          mn.appendChild(knopf('mdi:content-copy', 'Text kopieren', () => { zu(); try { navigator.clipboard.writeText(s[0]); fueHaptik('light'); } catch (e2) { /* egal */ } }));
          const tr = document.createElement('div'); tr.className = 'kmt'; mn.appendChild(tr);
          mn.appendChild(knopf('mdi:trash-can-outline', 'Löschen', (b) => {
            if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.querySelector('span').textContent = 'Sicher?'; fueHaptik('warning'); return; }
            zu(); sWeg(s, r);
          }, 'rot'));
          zeigen();
        };
        const frei = (ev) => !(ev.target.closest && ev.target.closest('.griff, .cb, .x'));
        let lp = null, lx = 0, ly = 0;
        const lpStop = () => { if (lp) { clearTimeout(lp); lp = null; } };
        const lang = () => { lpStop(); if (r._lang) return; r._lang = true; menue(true); };
        r.addEventListener('touchstart', (ev) => {
          if (ev.touches.length !== 1 || !frei(ev) || d.getRootNode().activeElement === t) return;
          lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; lpStop(); r._finger = true; r._lang = false;
          lp = setTimeout(lang, 480);
        }, { passive: true });
        r.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
        const los = (ev) => {
          lpStop(); r._finger = false;
          if (!r._lang) return;
          if (ev.cancelable) ev.preventDefault();
          setTimeout(() => { r._lang = false; this._kmSperre = false; }, 80);
        };
        r.addEventListener('touchend', los); r.addEventListener('touchcancel', los);
        r.addEventListener('contextmenu', (ev) => {
          if (d.getRootNode().activeElement === t) return;
          ev.preventDefault(); if (this._zieht) return;
          if (r._finger) { if (frei(ev)) lang(); return; }
          menue(false);
        });
        return r;
      });
      // neuer Schritt (auch von anderen): wächst auf, das Feld „Schritt hinzufügen“ und der Rest des Blatts rücken mit
      const alt = gebaut ? new Set([...zeilen.children].map((r) => r._s && r._s[0])) : null;
      zeilen.replaceChildren(...zr);
      if (alt) zr.forEach((r) => { if (!alt.has(r._s[0])) fueAufklappen(r); });
      gebaut = true; tick = null;
      if (mehr) {
        // neue Reihenfolge aus den Zeilen selbst (je Zeile ihr Schritt-Objekt), nicht aus Indizes
        this._ziehbar(zeilen, 'y', true, () => {
          const neu = [...zeilen.querySelectorAll(':scope > .sort')].map((o) => o._s).filter((z) => m.sub.includes(z));
          m.sub.splice(0, m.sub.length, ...neu, ...m.sub.filter((z) => !neu.includes(z)));
          schritte(); sp();
        }, null, false);
      }
    };
    schritte();
    const nsr = document.createElement('div'); nsr.className = 'sub neu';
    const ns = fueGross(document.createElement('input')); ns.placeholder = 'Schritt hinzufügen'; ns.enterKeyHint = 'next';
    nsr.append(icon('mdi:plus'), ns);
    if (this._entwurf && this._entwurf.uid === holX().it.uid) ns.value = this._entwurf.t;
    ns.addEventListener('input', () => { this._entwurf = { uid: holX().it.uid, t: ns.value }; });
    ns.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = ns.value.trim(); if (!v) { ns.blur(); return; }
        m.sub.push([v, 0]); ns.value = ''; this._entwurf = null; schritte(); sp();
      } else if (e.key === 'Escape') { ns.value = ''; this._entwurf = null; ns.blur(); }
    });
    sbox.append(zeilen, nsr);
    // neuer Stand von außen: nicht mitten in eine Bearbeitung oder Bewegung hinein aufbauen
    sbox._malen = () => { if (bearbeitet() || halt) spaeter = true; else schritte(); };
    return sbox;
  },
};
