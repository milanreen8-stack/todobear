// Teilen einer Liste: Zeile und Blatt in „Neue Liste“ und „Liste bearbeiten“, dazu der Knopf im Kopf einer Liste, der dorthin
// führt. Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte. Im Blatt wählt man erst die
// Leute im eigenen Haushalt oder einen anderen Haushalt, danach die Personen dort.
const FUE_AG_TEILEN = {
  /** Kann man Listen überhaupt teilen? Mit Leuten im Haushalt oder, wenn die Integration es kennt, mit einem anderen */
  _teilenGeht() { const app = fueApp(this._hass); return !!this._gEnt && !!app && ((!!app.a.share && this._bewohner().length > 1) || !!this._hh()); },
  _teilName(p) { const st = this._hass.states[p]; return (st && st.attributes.friendly_name) || p; },
  _teilHaus(icon) { const s = document.createElement('span'); s.className = 'av haus'; s.appendChild(fueSym(icon, 20)); return s; },
  // Beide Sprachen gleich hier: Der Satz entsteht aus Namen, ein Muster in i18n-en.js träfe auch Aufgaben
  _teilEinem() { return fueDe() ? `ein anderer Haushalt` : `another household`; },
  _und(l) { return l.length > 1 ? `${l.slice(0, -1).join(', ')} ${fueDe() ? 'und' : 'and'} ${l[l.length - 1]}` : l[0] || ''; },
  /** „Ines und Olaf (Lindenhof)“: Namen im eigenen Haushalt, dahinter der andere Haushalt h mit den Personen hp */
  _teilStand(namen, h, hp = []) {
    const dort = !h ? '' : hp.length && hp[0] !== h.name ? `${this._und(hp)} (${h.name})` : h.name;
    if (!namen.length && !dort) return 'Nur du siehst diese Liste';
    return dort && hp.length > 1 && namen.length ? [this._und(namen), dort] : this._und([...namen, dort].filter(Boolean));
  },
  /** Zeile „Teilen“. d: { wer: die anderen hier, gew: das Set der Gewählten, haeuser(st, eins): Zeilen der anderen Haushalte, wert(), bilder(), neu() } */
  _teilZeile(d) { return { icon: 'mdi:account-multiple-plus-outline', titel: 'Teilen', wert: d.wert, bilder: d.bilder, tun: (anker) => this._teilBlatt(anker, d) }; },
  _teilBlatt(anker, { wer, gew, haeuser, neu }) {
    const st = fueStufen(anker, 'Teilen');
    const eins = () => {
      const hh = haeuser(st, eins);
      st.seite({ titel: 'Mit wem teilen?', knopf: ['Fertig', st.zu], zeilen: [
        ...(wer.length ? ['In deinem Haushalt', ...wer.map((p) => ({ bild: this._avatar(p), name: this._teilName(p), an: () => gew.has(p), tun: () => { if (!gew.delete(p)) gew.add(p); neu(); } }))] : []),
        ...(hh.length ? ['Andere Haushalte', ...hh] : [])] });
    };
    eins();
  },
  /** Zweite Stufe: Personen im Haushalt h. Einzeln geht es erst, wenn beide Seiten das können (pick), sonst nur alle zusammen. */
  _teilPersonen(st, eins, h, gewaehlt, knopf, fertig) {
    const leute = h.people || []; const gew = new Set((gewaehlt || (h.pick && leute.length > 1 ? [] : leute)).filter((n) => leute.includes(n)));
    st.seite({ titel: h.name, zurueck: eins, text: !leute.length ? 'Alle dort bekommen die Einladung.' : h.pick ? 'Wen möchtest du einladen? Nur diese Personen bekommen die Einladung.' : 'Alle dort bekommen die Einladung. Einzelne auswählen geht, sobald beide Haushalte Version 0.31 haben.',
      zeilen: leute.map((n) => ({ bild: this._avatar(`h.${n}`), name: n, an: () => gew.has(n), tun: () => { const an = !gew.has(n); (h.pick ? [n] : leute).forEach((x) => (an ? gew.add(x) : gew.delete(x))); } })),
      knopf: [knopf, () => fertig(leute.filter((n) => gew.has(n)), !leute.length || gew.size > 0)] });
  },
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
