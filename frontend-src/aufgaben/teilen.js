// Kasten „Liste teilen“ in „Neue Liste“ und „Liste bearbeiten“, dazu der Knopf im Kopf einer Liste, der dorthin führt
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte. Je Zeile eine Person oder ein
// Haushalt: { bild, name, klein, an, tipp, knopf }. Mit an() bekommt sie einen Schalter, sonst den Knopf mit diesem Text.
const FUE_AG_TEILEN = {
  /** Kann man Listen überhaupt teilen? Mit Leuten im Haushalt oder, wenn die Integration es kennt, mit einem anderen */
  _teilenGeht() { const app = fueApp(this._hass); return !!this._gEnt && !!app && ((!!app.a.share && this._bewohner().length > 1) || !!this._hh()); },
  _teilName(p) { const st = this._hass.states[p]; return (st && st.attributes.friendly_name) || p; },
  /** Zeilen für die anderen im Haushalt; gewaehlt ist das Set, das die Schalter ändern */
  _teilPersonen(andere, gewaehlt) {
    return andere.map((p) => ({ bild: this._avatar(p), name: this._teilName(p), klein: () => 'In deinem Haushalt', an: () => gewaehlt.has(p), tipp: () => { if (gewaehlt.has(p)) gewaehlt.delete(p); else gewaehlt.add(p); } }));
  },
  _teilHaus(icon) { const s = document.createElement('span'); s.className = 'av haus'; s.appendChild(fueSym(icon, 20)); return s; },
  /** neu() läuft nach jedem Schalter, stand() liefert die Zeile unter der Überschrift. el.malen() frischt beides auf. */
  _teilKasten(zeilen, stand, neu) {
    const el = document.createElement('div'); el.className = 'tei'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Liste teilen');
    const kopf = document.createElement('div'); kopf.className = 'teik'; const kl = fueText('span', '', '');
    const t = document.createElement('div'); t.append(fueText('b', '', 'Liste teilen'), kl);
    kopf.append(fueSym('mdi:account-multiple-plus-outline', 24), t); el.appendChild(kopf);
    const teile = zeilen.map((z) => {
      const r = document.createElement(z.an ? 'label' : 'div'); r.className = 'teiz';
      const tt = document.createElement('span'); tt.className = 'tt'; const k = fueText('small', '', ''); tt.append(fueText('span', '', z.name), k);
      r.append(z.bild, tt);
      let sw = null;
      if (z.an) {
        sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('role', 'switch');
        sw.addEventListener('change', () => { z.tipp(); fueHaptik('light'); el.malen(); neu(); }); r.appendChild(sw);
      } else {
        const b = document.createElement('button'); b.className = 'nlb'; b.textContent = z.knopf; r.appendChild(b);
        r.addEventListener('click', z.tipp);
      }
      el.appendChild(r);
      return () => { k.textContent = z.klein(); if (sw) sw.checked = z.an(); };
    });
    el.malen = () => { kl.textContent = stand(); teile.forEach((f) => f()); };
    el.malen();
    return el;
  },
  /** „Geteilt mit Ben und Peter“; solange es nicht gespeichert ist, nur „Mit …“ */
  _teilStand(namen, gespeichert) {
    if (!namen.length) return 'Noch siehst nur du diese Liste.';
    const de = fueDe(); const n = namen.length > 1 ? `${namen.slice(0, -1).join(', ')} ${de ? 'und' : 'and'} ${namen[namen.length - 1]}` : namen[0];
    if (gespeichert) return de ? `Geteilt mit ${n}` : `Shared with ${n}`;
    return de ? `Mit ${n}` : `With ${n}`;
  },
  // Beide Sprachen gleich hier: Der Satz entsteht aus Namen, ein Muster in i18n-en.js träfe auch Aufgaben wie „Mit Ben reden“
  _teilEinem() { return fueDe() ? `einem anderen Haushalt` : `another household`; },
  /** Kopf einer Liste: Knopf, bei geteilten Listen die Profilbilder. Beides öffnet „Liste bearbeiten“. */
  _teilKnopf(sicht, gL) {
    const auf = this._bearbeitbar(sicht);
    if (gL) {
      const m = this._minis(this._hhLeute(gL)); if (!auf) return m;
      m.title = 'Teilen'; m.setAttribute('aria-label', 'Teilen'); fueTaste(m); m.classList.add('tipp'); m.addEventListener('click', auf); return m;
    }
    if (!auf || !this._teilenGeht()) return null;
    const b = document.createElement('button'); b.className = 'knopf'; b.title = 'Teilen'; b.setAttribute('aria-label', 'Teilen'); b.appendChild(fueSym('mdi:account-plus-outline'));
    b.addEventListener('click', auf); return b;
  },
};
