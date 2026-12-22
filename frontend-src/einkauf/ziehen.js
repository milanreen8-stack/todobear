// Artikel am Griff in eine andere Abteilung ziehen: Abteilungen in der Liste sind das Ziel, alle übrigen des Ladens stehen
// solange unten als Leiste. Zählt wie eine Änderung im aufgeklappten Artikel (TodoBear lernt sie), danach „Rückgängig“.
// Langer Druck und Wischen auf der Zeile bleiben davon unberührt.
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_EZ_CSS = `
  .liste{position:relative}
  .mehr.ezg{cursor:grab;touch-action:none}
  .wr.ezq{opacity:.35}
  .ezb{position:fixed;z-index:9;margin:0;pointer-events:none;box-shadow:var(--m-sch3)}
  .ezb,.ezb > .it{border-radius:20px}
  .ezb > .it{background:var(--m-sc)}
  .ezz{position:absolute;left:-6px;right:-6px;z-index:2;box-sizing:border-box;border:2px solid var(--m-p);border-radius:28px;background:color-mix(in srgb,var(--m-p) 9%,transparent);pointer-events:none}
  .grp.ezan{color:var(--m-p)}
  .ezl{position:fixed;z-index:8;box-sizing:border-box;padding:12px 14px 14px;border-radius:26px;background:var(--m-sfh);box-shadow:var(--m-sch3);max-height:45vh;overflow:hidden}
  .ezl p{margin:0 4px 8px;font-size:13px;line-height:18px;font-weight:500;color:var(--m-onv)}
  .ezl div{display:flex;flex-wrap:wrap;gap:8px}
  .ezl span{height:44px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;border:1.5px dashed var(--m-ol,var(--m-olv));border-radius:14px;font-size:15px;font-weight:500;color:var(--m-on)}
  .ezl span.an{border:2px solid var(--m-p);background:var(--m-p);color:var(--m-onp)}
  .ezr{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom, 0px));z-index:9;box-sizing:border-box;display:flex;align-items:center;gap:4px;min-height:48px;width:max-content;max-width:min(560px,calc(100vw - 32px));padding:4px 4px 4px 18px;border-radius:16px;background:var(--m-on);color:var(--m-sf);font-size:14px;line-height:20px;box-shadow:var(--m-sch3)}
  .ezr span{flex:1;min-width:0;padding:6px 0}
  .ezr button{flex:none;height:40px;padding:0 14px;border:none;border-radius:20px;background:none;color:color-mix(in srgb,var(--m-p) 45%,var(--m-sf));font:inherit;font-weight:700;cursor:pointer}
  @media (max-width:720px){
    :host([leiste]) .ezr{bottom:calc(100px + env(safe-area-inset-bottom, 0px))}
  }
`;
const FUE_EK_ZIEHEN = {
  /** griff: Knopf rechts in der Zeile wr; ein Tipp ohne Bewegung bleibt ein Klick */
  _ezGriff(griff, wr, it, m) {
    griff.classList.add('ezg'); griff.title = 'Ziehen = andere Abteilung · Antippen = bearbeiten';
    griff.addEventListener('contextmenu', (ev) => ev.preventDefault());
    griff.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true }); // weder Wischen noch langer Druck
    griff.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || this._zug || !ev.isPrimary) return;
      const x0 = ev.clientX; const y0 = ev.clientY; const id = ev.pointerId;
      try { griff.setPointerCapture(id); } catch (e) { /* egal */ }
      const mv = (p) => {
        if (p.pointerId !== id) return;
        if (!this._zug) { if (Math.hypot(p.clientX - x0, p.clientY - y0) < 6) return; this._ezLos(wr, it, m, y0); }
        p.preventDefault(); if (this._zug) { this._zug.x = p.clientX; this._zug.y = p.clientY; }
      };
      const ende = (p) => {
        if (p.pointerId !== id) return;
        griff.removeEventListener('pointermove', mv); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => griff.removeEventListener(t, ende));
        if (this._zug) { if (p.type === 'pointerup') { this._zug.x = p.clientX; this._zug.y = p.clientY; this._ezZiel(); } this._ezEnde(p.type === 'pointerup'); }
      };
      griff.addEventListener('pointermove', mv); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => griff.addEventListener(t, ende));
    });
  },
  _ezLos(wr, it, m, y0) {
    if (!wr.isConnected) return;
    if (this._ezRWeg) this._ezRWeg();
    const r = wr.getBoundingClientRect(); const lr = this._el.liste.getBoundingClientRect();
    const laeden = fueKA(this._hass.states[this._config.konfig]).laeden;
    const alle = laeden[m.l] || []; const da = new Set();
    const gruppen = [...this._el.liste.querySelectorAll(':scope > .grp')].map((g) => {
      let ende = g; for (let n = g.nextElementSibling; n && !n.matches('.grp, .wkopf, .leer'); n = n.nextElementSibling) ende = n;
      da.add(g.dataset.a); return { a: g.dataset.a, g, ende };
    }).filter((g) => g.a === m.a || !alle.length || alle.includes(g.a));
    const bild = wr.cloneNode(true); bild.className = 'wr ezb'; bild.removeAttribute('data-uid'); bild.setAttribute('aria-hidden', 'true');
    bild.style.left = `${r.left}px`; bild.style.width = `${r.width}px`; bild.style.top = `${r.top}px`;
    wr.classList.add('ezq'); this._el.card.appendChild(bild);
    const rahmen = document.createElement('div'); rahmen.className = 'ezz'; rahmen.hidden = true; this._el.liste.appendChild(rahmen);
    const rest = alle.filter((a) => !da.has(a)); let leiste = null;
    if (rest.length) {
      leiste = document.createElement('div'); leiste.className = 'ezl';
      const p = document.createElement('p'); p.textContent = 'Weitere Abteilungen'; const box = document.createElement('div');
      box.append(...rest.map((a) => { const s = document.createElement('span'); s.textContent = a; s.dataset.a = a; return s; }));
      leiste.append(p, box); leiste.style.cssText = `left:${lr.left}px;width:${lr.width}px;bottom:calc(16px + env(safe-area-inset-bottom, 0px))`;
      this._el.card.appendChild(leiste);
      if (!fueRuhig()) leiste.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: FUE_GLEIT });
    }
    const z = this._zug = { wr, it, m, gruppen, bild, rahmen, leiste, griffY: y0 - r.top, x: r.right, y: y0, ziel: null, polster: this._el.liste.style.paddingBottom };
    // Platz unter der Liste, damit auch das Ende über die Leiste rollen kann
    if (leiste) this._el.liste.style.paddingBottom = `${leiste.offsetHeight + 24}px`;
    z.roller = fueRoller(this).find((n) => n.scrollHeight - n.clientHeight > 1);
    z.taste = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); this._ezEnde(false); } };
    window.addEventListener('keydown', z.taste, true);
    fueHaptik('light'); this.dispatchEvent(new CustomEvent('fue-ek-zug'));
    const lauf = () => {
      if (this._zug !== z) return;
      // Über der Leiste bleibt das Bild an ihrem oberen Rand, sonst verdeckt es die Abteilungen darin
      z.bild.style.top = `${Math.min(z.y - z.griffY, z.leiste ? z.leiste.getBoundingClientRect().top - r.height - 8 : Infinity)}px`; this._ezRollen(z); this._ezZiel(); z.lauf = requestAnimationFrame(lauf);
    };
    lauf();
  },
  /** Nah am oberen oder unteren Rand rollt die Liste mit */
  _ezRollen(z) {
    if (!z.roller) return;
    const fenster = z.roller === document.scrollingElement; const r = fenster ? { top: 0, bottom: window.innerHeight } : z.roller.getBoundingClientRect();
    const oben = Math.max(0, r.top) + 64; const unten = z.leiste ? z.leiste.getBoundingClientRect().top : Math.min(window.innerHeight, r.bottom);
    if (z.y > unten) return;
    const RAND = 64; const d = z.y < oben + RAND ? z.y - oben - RAND : z.y > unten - RAND ? z.y - unten + RAND : 0;
    if (d) z.roller.scrollTop += Math.sign(d) * Math.ceil(Math.min(1, Math.abs(d) / RAND) * 11);
  },
  _ezZiel() {
    const z = this._zug; let ziel = null; let chip = null; let gr = null;
    const lb = z.leiste && z.leiste.getBoundingClientRect();
    if (lb && z.y >= lb.top) {
      chip = [...z.leiste.querySelectorAll('span')].find((s) => { const b = s.getBoundingClientRect(); return z.x >= b.left - 4 && z.x <= b.right + 4 && z.y >= b.top - 4 && z.y <= b.bottom + 4; });
      if (chip) ziel = chip.dataset.a;
    } else {
      gr = z.gruppen.find((g) => z.y >= g.g.getBoundingClientRect().top - 6 && z.y <= g.ende.getBoundingClientRect().bottom + 6);
      if (gr) ziel = gr.a;
    }
    if (ziel === z.m.a) { ziel = null; gr = null; }
    if (ziel === z.ziel) return;
    z.ziel = ziel; if (ziel) fueHaptik('light');
    z.gruppen.forEach((g) => g.g.classList.toggle('ezan', g === gr));
    if (z.leiste) z.leiste.querySelectorAll('span').forEach((s) => s.classList.toggle('an', s === chip));
    z.rahmen.hidden = !gr;
    if (gr) { const o = gr.g.offsetTop - 6; z.rahmen.style.top = `${o}px`; z.rahmen.style.height = `${gr.ende.offsetTop + gr.ende.offsetHeight + 6 - o}px`; }
  },
  _ezEnde(ablegen) {
    const z = this._zug; if (!z) return; this._zug = null; this._gezogenBis = Date.now() + 400;
    cancelAnimationFrame(z.lauf); window.removeEventListener('keydown', z.taste, true);
    z.rahmen.remove(); if (z.leiste) z.leiste.remove(); z.gruppen.forEach((g) => g.g.classList.remove('ezan')); this._el.liste.style.paddingBottom = z.polster;
    this.dispatchEvent(new CustomEvent('fue-ek-zug'));
    const nachholen = () => { if (this._nachZug) { this._nachZug = false; this._bald(); } };
    if (!ablegen || !z.ziel) {
      // Zurück an den alten Platz
      const fertig = () => { z.bild.remove(); z.wr.classList.remove('ezq'); nachholen(); };
      if (fueRuhig() || !z.wr.isConnected) { fertig(); return; }
      const dy = z.wr.getBoundingClientRect().top - z.bild.getBoundingClientRect().top;
      z.bild.animate([{ transform: 'none' }, { transform: `translateY(${dy}px)` }], { duration: 180, easing: FUE_GLEIT }).finished.then(fertig, fertig);
      return;
    }
    // Das gezogene Bild bleibt liegen, bis die Liste den Artikel in der neuen Abteilung zeichnet, und geht dort in ihn über
    const alt = z.m.a; const ziel = z.ziel;
    const ab = this._ezAb = { uid: z.it.uid, a: ziel, bild: z.bild }; ab.uhr = setTimeout(() => { if (this._ezAb === ab) { this._ezFertig(); this._bald(); } }, 1500);
    const setz = (v) => this._svc('todo_app', 'update_shopping_item', { item: z.it.uid, field: FUE_FELD.a, value: v });
    fueHaptik('success');
    Promise.resolve(setz(ziel)).then(() => this._ezRueck(`${z.m.n} jetzt bei ${ziel}`, () => setz(alt)), () => { if (this._ezAb === ab) this._ezFertig(); this._bald(); });
    nachholen();
  },
  _ezFertig() {
    const ab = this._ezAb; if (!ab) return; this._ezAb = null; clearTimeout(ab.uhr); ab.bild.remove();
    this._el.liste.querySelectorAll(':scope > .ezq').forEach((w) => w.classList.remove('ezq'));
  },
  /** Vor dem Neubau der Liste (gleitVor = gemessene Lagen): Ist der Artikel angekommen, startet er dort, wo er losgelassen wurde */
  _ezVorBau(gleitVor) {
    const ab = this._ezAb; if (!ab) return;
    const it = this._items.find((i) => i.uid === ab.uid); const m = it && this._meta(it);
    if (m && m.a !== ab.a) return;
    const l = gleitVor && gleitVor.m.get(ab.uid); if (l) l.top = ab.bild.getBoundingClientRect().top;
    this._ezFertig();
  },
  _ezNachBau() { if (this._ezAb) { const w = this._wrVon(this._ezAb.uid); if (w) w.classList.add('ezq'); } },
  _ezRueck(text, zurueck) {
    if (this._ezRWeg) this._ezRWeg(); if (!this.isConnected) return;
    const el = document.createElement('div'); el.className = 'ezr'; el.setAttribute('role', 'status');
    const s = document.createElement('span'); s.textContent = text; const b = document.createElement('button'); b.textContent = 'Rückgängig';
    const weg = () => { clearTimeout(uhr); el.remove(); if (this._ezRWeg === weg) this._ezRWeg = null; };
    const uhr = setTimeout(weg, 6000); this._ezRWeg = weg;
    b.addEventListener('click', () => { weg(); fueHaptik('light'); zurueck(); });
    el.append(s, b); this._el.card.appendChild(el);
    if (!fueRuhig()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  },
  /** Karte verschwindet oder wechselt die Ansicht: laufendes Ziehen abbrechen */
  _ezAbbruch() { if (this._zug) this._ezEnde(false); if (this._ezAb) this._ezFertig(); if (this._ezRWeg) this._ezRWeg(); },
};
