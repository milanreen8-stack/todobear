// Detailblatt einer Aufgabe
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_DETAIL = {
  // Detail rechts neben den Aufgaben – bleiben daneben weniger als 420 px für die Aufgaben (schmales Fenster),
  // liegt es stattdessen über der ganzen Aufgabenspalte.
  _detLage() {
    const w = this._el && this._el.w; if (!w) return;
    if (!w.classList.contains('mitdet') || this.clientWidth <= 720) { w.classList.remove('ueber'); return; }
    const detb = this._detB || parseInt(getComputedStyle(this).getPropertyValue('--detb'), 10) || 340;
    const r = this._el.haupt.getBoundingClientRect();
    const ueber = r.width - detb - 44 < 420;
    w.classList.toggle('ueber', ueber);
    if (ueber) this.style.setProperty('--detl', `${Math.max(0, Math.round(r.left))}px`);
  },
  _blattZu(d, v = 0, dy = 0) {
    const fertig = () => { this._sel = null; this._zeichnen(); };
    if (!d || !d.isConnected || getComputedStyle(d).position !== 'fixed' || matchMedia('(prefers-reduced-motion: reduce)').matches) { fertig(); return; }
    if (d._zu) return; d._zu = true;
    const h = this._el.haupt; const rest = Math.max(1, d.offsetHeight - dy);
    let ms = 320, kurve = 'cubic-bezier(.3,0,.2,1)';
    if (v > 0.15) { ms = Math.round(Math.max(220, Math.min(380, (rest / v) * 1.8))); const y1 = Math.min(1, (0.25 * v * ms) / rest); kurve = `cubic-bezier(.25,${y1.toFixed(3)},.4,1)`; }
    d.style.willChange = 'transform'; d.style.transition = `transform ${ms}ms ${kurve}`; d.classList.add('zu'); this._leiste.weg('detail', false, '', true);
    if (h) { h.style.setProperty('--zugms', ms + 'ms'); h.style.setProperty('--zugkurve', kurve); }
    requestAnimationFrame(() => { d.style.transform = 'translate3d(0,100%,0)'; if (h) h.style.setProperty('--zug', '1'); });
    setTimeout(() => {
      fertig();
      d.style.transform = ''; d.style.transition = ''; d.style.willChange = ''; d.classList.remove('zu'); d._zu = false;
      if (h) { h.style.removeProperty('--zug'); h.style.removeProperty('--zugms'); h.style.removeProperty('--zugkurve'); }
    }, ms + 20);
  },
  _detail(x, listen) {
    if (this._keepDet && this._keepDet._uid === x.it.uid) { if (!this._laeuft) this._keepDet._update(x); return this._keepDet; }
    const d = document.createElement('div'); d.className = 'det'; d._uid = x.it.uid;
    const zu = document.createElement('button'); zu.className = 'dzu'; zu.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; zu.setAttribute('aria-label', 'Schließen');
    zu.addEventListener('click', () => this._blattZu(d));
    const dg = document.createElement('div'); dg.className = 'dgriff'; dg.title = 'Breite ziehen';
    dg.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { dg.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      dg.classList.add('zieht');
      const mv = (m) => { const b = Math.max(260, Math.min(Math.round(window.innerWidth * 0.7), Math.round(window.innerWidth - m.clientX))); this._detB = b; this.style.setProperty('--detb', b + 'px'); this._detLage(); };
      const up = () => { dg.classList.remove('zieht'); dg.removeEventListener('pointermove', mv); dg.removeEventListener('pointerup', up); dg.removeEventListener('pointercancel', up); if (this._detB) fueMerk('fue-listen-detb', String(this._detB)); };
      dg.addEventListener('pointermove', mv); dg.addEventListener('pointerup', up); dg.addEventListener('pointercancel', up);
    });
    d.append(zu, dg);
    const griff = document.createElement('div'); griff.className = 'dhandle'; griff.setAttribute('aria-hidden', 'true');
    let y0 = null, dy = 0, vy = 0, yl = 0, tl = 0, raf = 0;
    const malen = () => { raf = 0; d.style.transform = dy ? `translate3d(0,${dy}px,0)` : ''; const h = this._el.haupt; if (h) h.style.setProperty('--zug', String(Math.min(1, dy / Math.max(1, d.offsetHeight)))); };
    griff.addEventListener('pointerdown', (e) => { y0 = e.clientY; yl = e.clientY; tl = performance.now(); dy = 0; vy = 0; d.style.transition = 'none'; d.style.willChange = 'transform'; try { griff.setPointerCapture(e.pointerId); } catch (er) { /* egal */ } });
    griff.addEventListener('pointermove', (e) => {
      if (y0 === null) return;
      const t = performance.now(); if (t > tl) vy = 0.7 * vy + 0.3 * ((e.clientY - yl) / (t - tl)); yl = e.clientY; tl = t;
      const roh = e.clientY - y0; dy = roh > 0 ? roh : -Math.min(24, Math.sqrt(-roh) * 3);
      if (!raf) raf = requestAnimationFrame(malen);
    });
    const los = () => {
      if (y0 === null) return; y0 = null; cancelAnimationFrame(raf); raf = 0;
      const h = this._el.haupt;
      if (dy > 110 || (vy > 0.45 && dy > 20)) {
        this._blattZu(d, Math.max(0, vy), dy);
      } else { d.style.transition = 'transform .32s cubic-bezier(.34,1.56,.64,1)'; d.style.transform = ''; d.style.willChange = ''; dy = 0; if (h) h.style.removeProperty('--zug'); }
    };
    griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
    d.prepend(griff);
    const m = this._kopie(x.m);
    const sp = (extra) => this._speichern(x.it, m, extra);
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const lbl = (t) => { const l = document.createElement('div'); l.className = 'dl'; l.textContent = t; return l; };
    const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const kopf = document.createElement('div'); kopf.className = 'dkopf';
    const dcb = document.createElement('div'); dcb.className = 'cb dcb';
    const dhin = document.createElement('div'); dhin.className = 'dhin';
    dcb.addEventListener('click', () => {
      const fertig = x.it.status !== 'completed';
      if (fertig && this._gesperrt(x) && !dhin.classList.contains('an')) {
        fueHaptik('warning'); dhin.textContent = 'Wartet noch auf andere Aufgaben. Nochmal tippen zum Erledigen'; dhin.classList.add('an');
        clearTimeout(dhin._t); dhin._t = setTimeout(() => dhin.classList.remove('an'), 4000); return;
      }
      dhin.classList.remove('an');
      fueHaptik(fertig ? 'success' : 'light');
      Object.assign(m, { s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' });
      sp({ status: fertig ? 'completed' : 'needs_action' });
    });
    // Titel als mitwachsendes Feld (bis 3 Zeilen), damit lange Titel nicht abgeschnitten werden; Enter speichert, keine Zeilenumbrüche
    const titel = fueGross(document.createElement('textarea')); titel.className = 'titel'; titel.rows = 1; titel.value = x.it.summary;
    titel.setAttribute('enterkeyhint', 'done'); titel.setAttribute('aria-label', 'Titel');
    const tHoehe = () => { if (window.CSS && CSS.supports('field-sizing', 'content')) return; titel.style.height = 'auto'; if (titel.scrollHeight) titel.style.height = titel.scrollHeight + 'px'; };
    titel._hoehe = tHoehe; requestAnimationFrame(tHoehe);
    titel.addEventListener('input', () => { if (/[\r\n]/.test(titel.value)) titel.value = titel.value.replace(/\s*[\r\n]+\s*/g, ' '); tHoehe(); });
    titel.addEventListener('change', () => { if (titel.value.trim()) sp({ rename: titel.value.trim() }); });
    titel.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titel.blur(); } });
    kopf.append(dcb, titel); d.append(kopf, dhin);
    const sbox = document.createElement('div'); sbox.className = 'sbox';
    const zeilen = document.createElement('div');
    // Schritte: Text antippen = direkt bearbeiten (Enter/Wegtippen speichert, Esc verwirft, leer = löschen).
    // Handler suchen ihren Schritt per Objekt, nicht per Index, damit Löschen/Ändern einzelner Zeilen ohne
    // Neubau der Liste geht (ein Neubau während eines Tipps würde den Tipp auf Häkchen/✕ verschlucken).
    // Kommt während der Bearbeitung ein Update, wird die Liste erst danach neu aufgebaut.
    // Der Text wird erst beim Antippen bearbeitbar: so bleibt der lange Druck (Handy) bzw. Rechtsklick frei für das
    // Menü des Schritts, ohne dass Android vorher ein Wort markiert und die Tastatur öffnet. Ab zwei Schritten
    // lassen sie sich am Griff rechts in eine andere Reihenfolge ziehen.
    const bearbeitet = () => zeilen.contains(d.getRootNode().activeElement);
    // Abhaken mit derselben Haken-Animation wie bei Aufgaben (Klasse tick nur beim Neubau direkt danach)
    const sAbhaken = (s) => { const j = m.sub.indexOf(s); if (j < 0) return; s[1] = s[1] ? 0 : 1; fueHaptik(s[1] ? 'success' : 'light'); zeilen._tick = s[1] ? s : null; schritte(); sp(); };
    // Entfernen: Zeile klappt zu, statt dass die Schritte darunter springen
    const sZu = (r) => { zeilen._halt = (zeilen._halt || 0) + 1; fueZuklappen(r).then(() => { r.remove(); zeilen._halt--; if (!zeilen._halt && zeilen._spaeter && !bearbeitet()) schritte(); }); };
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
      zeilen._halt = (zeilen._halt || 0) + 1;
      setTimeout(() => fueZuklappen(r).then(() => { zeilen._halt--; if (zeilen._halt) return; if (bearbeitet()) zeilen._spaeter = true; else schritte(); }), 900);
      sp();
      this._nachOben = { ent: x.e, n: s[0], c, t: Date.now() };
      this._svc('todo', 'add_item', { entity_id: x.e, item: s[0], description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, x.e)) }, { oben: true });
    };
    const schritte = () => {
      zeilen._spaeter = false;
      const mehr = m.sub.length > 1;
      const zr = m.sub.map((s, i) => {
        const r = document.createElement('div'); r.className = 'sub' + (s[1] ? ' ok' : '') + (mehr ? ' sort' : '') + (s === zeilen._tick ? ' tick' : ''); r.dataset.key = String(i); r._s = s;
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
          if (zeilen._spaeter) setTimeout(() => { if (!bearbeitet() && !zeilen._halt) schritte(); }, 350);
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
      const alt = zeilen._gebaut ? new Set([...zeilen.children].map((r) => r._s && r._s[0])) : null;
      zeilen.replaceChildren(...zr);
      if (alt) zr.forEach((r) => { if (!alt.has(r._s[0])) fueAufklappen(r); });
      zeilen._gebaut = true; zeilen._tick = null;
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
    if (this._entwurf && this._entwurf.uid === x.it.uid) ns.value = this._entwurf.t;
    ns.addEventListener('input', () => { this._entwurf = { uid: x.it.uid, t: ns.value }; });
    ns.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = ns.value.trim(); if (!v) { ns.blur(); return; }
        m.sub.push([v, 0]); ns.value = ''; this._entwurf = null; schritte(); sp();
      } else if (e.key === 'Escape') { ns.value = ''; this._entwurf = null; ns.blur(); }
    });
    sbox.append(zeilen, nsr); d.appendChild(sbox);
    const tgl = document.createElement('div'); tgl.className = 'tgl';
    const tag = document.createElement('button'); tag.className = 'tk sonnig';
    tag.append(icon('mdi:white-balance-sunny'), document.createTextNode('Mein Tag'));
    tag.addEventListener('click', () => { fueHaptik('light'); m.day = m.day === this._heute() ? '' : this._heute(); ui(); sp(); });
    tgl.append(tag); d.appendChild(tgl);
    const g2 = document.createElement('div'); g2.className = 'dg2';
    const sel = document.createElement('select');
    const lw = document.createElement('div'); lw.append(lbl('Liste'), sel);
    sel.addEventListener('change', () => this._umziehen(x, m, sel.value));
    const fsel = document.createElement('select');
    const fdat = document.createElement('input'); fdat.type = 'date'; fdat.className = 'vers'; fdat.tabIndex = -1;
    fdat.addEventListener('change', () => { m.d = fdat.value; ui(); sp(); });
    const fw = document.createElement('div'); fw.className = 'mitvers'; fw.append(lbl('Fällig'), fsel, fdat);
    g2.append(lw, fw); d.appendChild(g2);
    const rsel = document.createElement('select');
    const rdat = document.createElement('input'); rdat.type = 'datetime-local'; rdat.className = 'vers'; rdat.tabIndex = -1;
    const rSetz = (v) => { m.r = v; m.rn = 0; m.rp = v ? this._person() : ''; if (v && !m.d) m.d = v.slice(0, 10); ui(); sp(); };
    rdat.addEventListener('change', () => rSetz(rdat.value ? rdat.value.slice(0, 16) + ':00' : ''));
    const rw = document.createElement('div'); rw.className = 'mitvers'; const ohnePush = fueOhnePush(this._hass, this._person());
    rw.append(lbl(ohnePush ? 'Erinnerung' : 'Erinnerung (Push an dein Handy)'), rsel, rdat);
    if (ohnePush) {
      const oh = document.createElement('div'); oh.className = 'ohnep';
      oh.append(fueSym('mdi:cellphone-off', 18), fueText('span', '', 'Kein Handy verbunden: Die Erinnerung steht dann nur unter „Benachrichtigungen“ in Home Assistant. Für Push die Home-Assistant-App installieren und das Handy deiner Person zuordnen.'));
      rw.appendChild(oh);
    }
    d.appendChild(rw);
    const picker = (inp) => { try { inp.showPicker(); } catch (e) { inp.focus(); inp.click(); } };
    const optionen = (s, liste, akt) => {
      s.replaceChildren(...liste.map(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === akt) o.selected = true; return o; }));
    };
    fsel.addEventListener('change', () => {
      const v = fsel.value;
      if (v === '?') { optionen(fsel, fsel._liste, m.d || ''); fdat.value = m.d || ''; picker(fdat); return; }
      m.d = v; ui(); sp();
    });
    rsel.addEventListener('change', () => {
      const v = rsel.value;
      if (v === '?') { optionen(rsel, rsel._liste, m.r || ''); rdat.value = m.r ? m.r.slice(0, 16) : ''; picker(rdat); return; }
      rSetz(v);
    });
    const meinRef = this._ref(x);
    const abW = document.createElement('div'); abW.className = 'abh';
    const such = document.createElement('input'); such.className = 'abs'; such.placeholder = '+ Aufgabe suchen …';
    const tref = document.createElement('div');
    const lblW = lbl('Darauf warten'); const wW = document.createElement('div'); wW.className = 'abh';
    d.append(lbl('Wartet auf'), abW, such, tref, lblW, wW);
    const haengtAb = (r, ziel, t = 0) => { if (t > 25) return false; const y = this._aufgaben().find((z) => this._ref(z) === r); return !!y && (y.m.nach || []).some((n) => n === ziel || haengtAb(n, ziel, t + 1)); };
    // Vorschläge, sobald das Feld den Fokus hat: leer zuerst offene Aufgaben aus derselben Liste, beim Tippen gefiltert
    // über alle Listen. Ein Tipp auf einen Vorschlag hält den Fokus im Feld (pointerdown), danach schließt die Liste.
    const treffer = () => {
      const q = such.value.trim().toLowerCase(); tref.replaceChildren();
      if (d.getRootNode().activeElement !== such) return;
      const kand = this._aufgaben().filter((y) => y.it.status === 'needs_action' && this._ref(y) !== meinRef && !(m.nach || []).includes(this._ref(y)) && !haengtAb(this._ref(y), meinRef) && (!q || y.it.summary.toLowerCase().includes(q)));
      if (!q) kand.sort((a, b2) => (b2.k === x.k) - (a.k === x.k));
      kand.slice(0, 6).forEach((y) => {
        const b = document.createElement('button'); b.className = 'abv'; b.append(icon('mdi:format-list-bulleted'), document.createTextNode(y.it.summary));
        const sm = document.createElement('small'); sm.textContent = this._titel(y.k); b.appendChild(sm);
        b.addEventListener('pointerdown', (ev) => ev.preventDefault()); b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.addEventListener('click', () => { fueHaptik('light'); m.nach = [...(m.nach || []), this._ref(y)]; such.value = ''; tref.replaceChildren(); ui(); sp(); such.blur(); });
        tref.appendChild(b);
      });
    };
    such.addEventListener('input', treffer);
    such.addEventListener('focus', treffer);
    such.addEventListener('blur', () => tref.replaceChildren());
    such.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); such.value = ''; such.blur(); } });
    const chip = (txt, ok, weg) => { const c = document.createElement('span'); c.className = 'abc' + (ok ? ' ok' : ''); c.appendChild(document.createTextNode(txt)); const xx = document.createElement('button'); xx.setAttribute('aria-label', 'Entfernen'); xx.appendChild(icon('mdi:close')); xx.addEventListener('click', weg); c.appendChild(xx); return c; };
    d._abh = () => {
      abW.replaceChildren(...(m.nach || []).map((r) => { const f = this._findRef(r); const txt = !f ? 'gelöscht' : f.unbekannt || f.fremd ? 'Aufgabe einer anderen Person' : f.name; return chip(txt, !!f && !f.unbekannt && !f.offen, () => { m.nach = m.nach.filter((z) => z !== r); ui(); sp(); }); }));
      const wl = this._warten(x); lblW.style.display = wl.length ? '' : 'none'; wW.style.display = wl.length ? '' : 'none';
      wW.replaceChildren(...wl.map((y) => chip(y.it.summary, false, () => this._speichern(y.it, { ...y.m, nach: (y.m.nach || []).filter((z) => z !== meinRef) }))));
    };
    d.appendChild(lbl('Notiz'));
    const notiz = this._notiz(m, sp, () => x.it.summary); d.appendChild(notiz);
    const dateien = this._dateien(d, () => x, m); d.appendChild(dateien);
    const fuss = document.createElement('div'); fuss.className = 'dfuss';
    const info = document.createElement('span');
    const del = document.createElement('button'); del.className = 'eweg'; del.setAttribute('aria-label', 'Aufgabe löschen'); del.title = 'Aufgabe löschen';
    del.appendChild(icon('mdi:trash-can-outline'));
    fueSicherKnopf(del, () => {
      // Handy: Blatt fährt herunter, die Zeile klappt dabei zu; am PC verschwindet das Detail wie bisher
      fueZuklappen(this._wrVon(x.it.uid));
      if (d.isConnected && getComputedStyle(d).position === 'fixed') this._blattZu(d); else this._sel = null;
      this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid });
    });
    fuss.append(info, del); d.appendChild(fuss);
    const ui = () => {
      const h = new Date(); const mo = new Date(h); mo.setDate(h.getDate() + 1);
      const nw = new Date(h); nw.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
      const sa = new Date(h); sa.setDate(h.getDate() + (((6 - h.getDay()) + 7) % 7 || 7));
      const wt = (dt) => dt.toLocaleDateString(fueLoc(), { weekday: 'short' });
      const ok = x.it.status === 'completed';
      kopf.classList.toggle('ok', ok);
      dcb.innerHTML = ok ? '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '';
      tag.classList.toggle('an', m.day === this._heute());
      const ll = [...listen.map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
      optionen(sel, ll, x.k);
      const fl = [['', 'Kein Datum'], [iso(h), `Heute (${wt(h)})`], [iso(mo), `Morgen (${wt(mo)})`], [iso(sa), `Am Wochenende (${wt(sa)})`], [iso(nw), `Nächste Woche (${wt(nw)})`]];
      if (m.d && !fl.some(([v]) => v === m.d)) fl.push([m.d, this._datum(m.d)]);
      fl.push(['?', 'Datum auswählen …']);
      fsel._liste = fl; optionen(fsel, fl, m.d || ''); fsel.classList.toggle('leer', !m.d);
      const t9 = (dt) => `${iso(dt)}T09:00:00`;
      const spaeter = new Date(h.getTime() + 3 * 3600000); spaeter.setMinutes(0, 0, 0);
      const rl = [['', 'Keine Erinnerung']];
      if (spaeter.getDate() === h.getDate() && spaeter.getHours() <= 21) rl.push([`${iso(spaeter)}T${String(spaeter.getHours()).padStart(2, '0')}:00:00`, `Heute später (${String(spaeter.getHours()).padStart(2, '0')}:00)`]);
      rl.push([t9(mo), `Morgen (${wt(mo)} 09:00)`], [t9(nw), `Nächste Woche (${wt(nw)} 09:00)`]);
      if (m.r && !rl.some(([v]) => v === m.r)) rl.push([m.r, this._datum(m.r)]);
      rl.push(['?', 'Datum und Uhrzeit …']);
      rsel._liste = rl; optionen(rsel, rl, m.r || ''); rsel.classList.toggle('leer', !m.r);
      const wer = m.cp && this._hass.states[m.cp] ? this._hass.states[m.cp].attributes.friendly_name : '';
      const c = m.c ? new Date(m.c) : null;
      info.textContent = c && !isNaN(c) ? `Erstellt ${c.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'short' })}${wer ? ' · ' + wer : ''}` : '';
      if (d._abh) d._abh();
    };
    ui();
    [sel, fsel, rsel].forEach((w) => fueWahl(w, this.shadowRoot));
    let tAus = null;
    const tast = (mm) => {
      if (!d.isConnected) { if (d._warDa && tAus) { tAus(); tAus = null; } return; }
      d._warDa = true;
      const blatt = this.clientWidth <= 720 && d.parentNode && d.parentNode.classList.contains('haupt');
      const u = blatt ? (mm.unten || 0) : 0;
      d.style.bottom = u ? u + 'px' : ''; d.style.maxHeight = u ? Math.max(180, mm.sicht - 56) + 'px' : '';
      d.style.borderBottomLeftRadius = d.style.borderBottomRightRadius = u ? '28px' : '';
      const ak = d.getRootNode().activeElement;
      if (u && ak && d.contains(ak) && ak.matches('input:not(.vers),textarea,[contenteditable]')) requestAnimationFrame(() => ak.scrollIntoView({ block: ak === such ? 'start' : 'center' }));
    };
    tAus = fueTastatur.an(tast);
    d.addEventListener('focusin', (e) => {
      if (this.clientWidth > 720 || !e.target.matches('input:not(.vers),textarea,[contenteditable]')) return;
      const t = e.target; const wo = t === such ? 'start' : 'center';
      [320, 700].forEach((ms) => setTimeout(() => { if (d.getRootNode().activeElement === t) t.scrollIntoView({ block: wo, behavior: 'smooth' }); }, ms));
    });
    d._update = (nx) => {
      x = nx; const f = this._kopie(nx.m); const altSub = m.sub;
      Object.keys(m).forEach((k) => delete m[k]); Object.assign(m, f);
      // Schritte unverändert (meist das Echo der eigenen Änderung): Zeilen stehen lassen, sonst bricht ihre Animation ab
      if (altSub && JSON.stringify(altSub) === JSON.stringify(m.sub || [])) m.sub = altSub;
      else if (bearbeitet() || zeilen._halt) zeilen._spaeter = true; else schritte();
      if (d.getRootNode().activeElement !== titel && titel.value !== nx.it.summary) { titel.value = nx.it.summary; titel._hoehe(); }
      if (notiz._sync) notiz._sync();
      dateien._malen();
      ui();
      d.querySelectorAll('.wahlk').forEach((b) => b._sync && b._sync());
    };
    return d;
  },
};
