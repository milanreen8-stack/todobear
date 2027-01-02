const fueTastatur = (() => {
  let huelle = 0;
  const abos = new Set();
  let diag = null;
  const messen = () => {
    const ih = window.innerHeight; const vv = window.visualViewport;
    const vvUnten = vv ? vv.height + vv.offsetTop : ih;
    const hu = huelle > 0 && huelle < ih ? huelle : ih;
    const kleinste = Math.round(Math.min(ih, vvUnten, hu));
    // Bis 2 px sind Rundung (Maßstab der App-Hülle ungleich 1), keine Tastatur
    const sicht = ih - kleinste > 2 ? kleinste : ih;
    return { ih, vvh: vv ? Math.round(vv.height) : null, vvo: vv ? Math.round(vv.offsetTop) : null, huelle, sicht, unten: ih - sicht };
  };
  const diagAn = () => { try { return /[?&]diag(=1)?(&|$)/.test(location.search) || localStorage.getItem('fue-diag') === '1'; } catch (e) { return false; } };
  const diagZeigen = (m) => {
    if (!diagAn()) { if (diag) { diag.remove(); diag = null; } return; }
    if (!diag) {
      diag = document.createElement('div');
      diag.style.cssText = 'position:fixed;top:4px;right:4px;z-index:99999;background:rgba(0,0,0,.78);color:#fff;font:11px/1.35 monospace;padding:4px 7px;border-radius:6px;pointer-events:none;white-space:pre';
      document.body.appendChild(diag);
    }
    let aussen = '';
    try {
      const t = window.top; const v = t.visualViewport; const k = t.navigator.virtualKeyboard; const q = k && k.boundingRect; const f = t.document.querySelector('iframe#live');
      const z = (n) => Math.round(n * 10) / 10;
      aussen = `\naußen ${t.innerWidth}x${t.innerHeight}  vv ${z(v.height)}+${z(v.offsetTop)} x${z(v.scale)}\nVK ${q ? `${z(q.top)}+${z(q.height)}` : '–'}  Schirm ${t.screen.height}  Fenster ${t.outerWidth}x${t.outerHeight}`
        + `\nRand ${f ? z(parseFloat(t.getComputedStyle(f).paddingTop)) : '–'}  Rahmen ${f ? z(f.getBoundingClientRect().height) : '–'}  Chrome ${(navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] || '–'}`;
    } catch (e) { /* egal */ }
    diag.textContent = `innen ${m.ih}  vv ${m.vvh}+${m.vvo}\nhuelle ${m.huelle || '–'}  sicht ${m.sicht}\nTastatur ${m.unten}${aussen}`;
  };
  const melden = () => { const m = messen(); abos.forEach((f) => { try { f(m); } catch (e) { /* egal */ } }); diagZeigen(m); };
  const nachher = () => { melden(); setTimeout(melden, 120); setTimeout(melden, 350); };
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', nachher); window.visualViewport.addEventListener('scroll', melden); }
  window.addEventListener('resize', nachher);
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.fueSicht) { huelle = e.data.fueSicht; melden(); } });
  document.addEventListener('focusin', nachher, true);
  document.addEventListener('focusout', () => setTimeout(melden, 300), true);
  // Messwerte oben rechts ein- und ausblenden (fünfmal auf die Versionsnummer im Menü tippen, oder ?diag=1)
  const diagWechseln = () => { try { if (localStorage.getItem('fue-diag') === '1') localStorage.removeItem('fue-diag'); else localStorage.setItem('fue-diag', '1'); } catch (e) { /* egal */ } melden(); };
  return { messen, nachher, diagWechseln, an: (f) => { abos.add(f); f(messen()); return () => abos.delete(f); } };
})();
// zu(schliessen): nur bei Feldern, die hinter der Leiste mit FAB versteckt sind. Gibt zurück, ob das so ist, und
// schließt das Feld bei schliessen = true. Geht die Tastatur zu, wird ein leeres Feld dann an Ort und Stelle
// ausgeblendet, statt erst nach unten zu rutschen und dort noch kurz stehen zu bleiben.
// Das Feld folgt dem sichtbaren unteren Rand (sicht). Android verkleinert je nach Umgebung das ganze Fenster (App,
// HA-App) oder nur den sichtbaren Bereich, und Fenstergröße und Meldung der Hülle kommen in beliebiger Reihenfolge.
// Ändert sich die Fensterhöhe, setzt die Verschiebung deshalb dort an, wo das Feld gerade zu sehen ist: kein Sprung.
// Die HA-App (gesehen am 2.1.2027) macht beim Aufgehen beides nacheinander: Der sichtbare Bereich schwankt, obwohl die
// Tastatur gerade erst kommt. Zu ist sie deshalb nur, wenn die Höhe ohne Tastatur fast wieder da ist, und solange das
// Feld den Fokus hat und gerade erst aufgegangen ist, erst wenn das auch so bleibt.
const fueTastaturLeiste = (leiste, inp, aktiv, zu) => {
  if (inp._fueTl) return;
  inp._fueTl = true;
  let vorher = null; let halt = 0;
  let ohne = 0; let breite = 0; let seit = 0; let pruef = 0; // Höhe ohne Tastatur, zuletzt Fokus bekommen
  const zuIst = (m) => m.sicht > ohne - 80;
  inp.addEventListener('touchend', (e) => {
    if (!aktiv() || inp.getRootNode().activeElement === inp) return;
    e.preventDefault();
    try { inp.focus({ preventScroll: true }); } catch (x) { inp.focus(); }
  }, { passive: false });
  // ziel: Verschiebung nach oben (px), null = an Ort und Stelle bleiben. dIh: Änderung der Fensterhöhe seit der
  // letzten Meldung. Die Verschiebung liegt auf translate (eigene Animation), transform bleibt dem Ein- und Ausblenden.
  let anim = null; let zielAlt = 0;
  const lage = (ziel, dIh) => {
    if (!dIh && ziel !== null && (ziel > 0 ? -ziel : 0) === zielAlt) return; // läuft schon dorthin
    const cs = getComputedStyle(leiste);
    const tr = (cs.translate || 'none').split(' '); const jetzt = tr.length > 1 ? parseFloat(tr[1]) || 0 : 0;
    const start = jetzt - (dIh || 0);
    const z = ziel === null ? start : (ziel > 0 ? -ziel : 0);
    if (anim) { anim.cancel(); anim = null; }
    zielAlt = z; leiste.style.translate = Math.abs(z) > 0.5 ? `0 ${z}px` : '';
    if (Math.abs(start - z) > 0.5 && +cs.opacity > 0 && !fueRuhig()) anim = leiste.animate([{ translate: `0 ${start}px` }, { translate: `0 ${z}px` }], { duration: 280, easing: 'cubic-bezier(.2,0,0,1)' });
  };
  const weg = () => { if (anim) { anim.cancel(); anim = null; } zielAlt = 0; leiste.style.translate = ''; };
  let schliesst = false; // leeres Feld blendet gerade an Ort und Stelle aus: weitere Meldungen bewegen es nicht mehr
  let warAuf = false; // die Tastatur war offen, seit das Feld offen ist
  const schliessen = (dIh, akt) => {
    warAuf = false; schliesst = true;
    if (akt) { zu(true); akt.blur(); }
    lage(null, dIh);
    clearTimeout(halt); halt = setTimeout(() => { schliesst = false; weg(); }, 280);
  };
  fueTastatur.an((m) => {
    const alt = vorher; vorher = m;
    if (breite !== window.innerWidth) { breite = window.innerWidth; ohne = 0; }
    ohne = Math.max(ohne, m.ih);
    if (!aktiv()) { weg(); return; }
    const dIh = alt ? m.ih - alt.ih : 0;
    if (schliesst) { if (dIh) lage(null, dIh); return; }
    clearTimeout(pruef);
    const akt = inp.getRootNode().activeElement;
    const fokus = akt === inp || (!!akt && akt.tagName === 'INPUT' && leiste.contains(akt)); // auch das Zahlenfeld daneben (Menge)
    if (!zuIst(m)) warAuf = true;
    else if (warAuf && zu && !(fokus && inp.value) && zu(false)) {
      const rest = fokus ? seit + 1000 - performance.now() : 0;
      if (rest <= 0) { schliessen(dIh, fokus ? akt : null); return; }
      // Gerade erst aufgegangen: stehen bleiben und abwarten, ob die Tastatur wirklich weg ist
      lage(null, dIh); pruef = setTimeout(fueTastatur.nachher, Math.min(rest + 20, 1020));
      return;
    }
    lage(m.unten, dIh);
  });
  inp.addEventListener('focus', (e) => {
    if (schliesst) { schliesst = false; clearTimeout(halt); }
    if (!e.relatedTarget || !leiste.contains(e.relatedTarget)) { seit = performance.now(); warAuf = false; ohne = window.innerHeight; }
    fueTastatur.nachher();
  });
  inp.addEventListener('blur', () => setTimeout(fueTastatur.nachher, 300));
};
// Per FAB geöffnetes Feld erst zeigen, wenn die Tastatur Platz gemacht hat. Android verkleinert das Fenster sofort und
// lässt die Tastatur erst danach in die Lücke fahren; sonst taucht das Feld unten auf und springt dann hoch. Die Leiste
// verschwindet in dem Moment ganz, statt mit dem Fensterrand hochzuspringen. Ohne Tastatur (Maus) gleich zeigen.
const fueFeldMitTastatur = (feld, leiste) => {
  if (!feld || !window.matchMedia('(pointer: coarse)').matches) return;
  const m0 = fueTastatur.messen(); let aus = null; let fertig = false; let uhr = 0;
  const los = () => {
    if (fertig) return; fertig = true; clearTimeout(uhr); if (aus) aus();
    if (leiste) leiste.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* egal */ } });
    requestAnimationFrame(() => feld.classList.remove('tw'));
  };
  feld.classList.add('tw');
  uhr = setTimeout(los, 450);
  aus = fueTastatur.an((m) => { if (Math.abs(m.sicht - m0.sicht) > 80) los(); });
};
