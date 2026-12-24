// Aufgabe einer geteilten Liste jemandem geben (⚙ p, pv, docs/data-format.md). Die Benachrichtigung schickt die Integration
// (assigning.py). Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_WER_CSS = `
  .wer{display:flex;flex-wrap:wrap;gap:6px}
  .wer .pp{display:inline-flex;align-items:center;gap:8px;height:40px;box-sizing:border-box;padding:0 14px 0 6px;border-radius:20px;background:var(--m-sfh);font-size:14px;cursor:pointer}
  .wer .pp.alle{padding:0 16px}
  .wer .pp .av{width:28px;height:28px;font-size:13px}
  .wer .pp.an{background:var(--m-sc);color:var(--m-onsc);font-weight:600}
  .pfi{display:flex;gap:8px;margin:0 0 12px}
  .pfi .chp{gap:6px}
  .t > .av.fuer{flex:none;width:26px;height:26px;font-size:12px}
`;
const FUE_AG_WER = {
  /** Wem sich eine Aufgabe dieser Liste geben lässt; leer, wenn es dort nur einen gibt oder die Integration es nicht kann */
  _werKann(k) {
    if (!k.startsWith('g:') || !(fueApp(this._hass) || { a: {} }).a.assign) return [];
    const l = this._geteilt().find((x) => 'g:' + x.n === k); const h = l && this._hhVon(l); const p = !l ? [] : h && !h.assign ? l.p : this._hhLeute(l); return p.length > 1 ? p : [];
  },
  _werName(p) { const st = this._hass.states[p]; return p === this._person() ? 'Mich' : ((st && st.attributes.friendly_name) || p.slice(p.indexOf('.') + 1)).split(' ')[0]; },
  /** Auswahl im Detailblatt; akt() gibt die Person, setz(p) speichert sie */
  _werFeld(leute, akt, setz) {
    const w = document.createElement('div'); w.className = 'wer';
    const malen = () => w.replaceChildren(...['', ...leute].map((p) => {
      const an = (leute.includes(akt()) ? akt() : '') === p;
      const b = document.createElement('span'); b.className = 'pp' + (p ? '' : ' alle') + (an ? ' an' : ''); fueTaste(b, 'button'); b.setAttribute('aria-pressed', String(an));
      if (p) b.appendChild(this._avatar(p)); b.appendChild(fueText('span', '', p ? this._werName(p) : 'Alle'));
      b.addEventListener('click', () => { if (an) return; fueHaptik('light'); setz(p); malen(); }); return b;
    }));
    w._malen = malen; malen(); return w;
  },
  _werAvatar(p) {
    const a = this._avatar(p); a.classList.add('fuer'); const n = this._werName(p); a.title = fueDe() ? `Für ${n === 'Mich' ? 'mich' : n}` : `For ${n === 'Mich' ? 'me' : n}`; a.setAttribute('role', 'img'); a.setAttribute('aria-label', a.title); return a;
  },
  /** „Alle“ und „Für mich“, nur wo jemandem etwas zugewiesen ist */
  _filter(sicht, offen) {
    const da = sicht.startsWith('g:') && offen.some((x) => x.m.p); if (!da) return { offen, leiste: null };
    const ich = this._person(); const meine = offen.filter((x) => x.m.p === ich); const an = !!this._nurIch;
    const leiste = document.createElement('div'); leiste.className = 'pfi';
    [['Alle', false, offen.length], ['Für mich', true, meine.length]].forEach(([t, v, n]) => {
      const b = document.createElement('div'); b.className = 'chp' + (v === an ? ' an' : ''); fueTaste(b, 'button'); b.setAttribute('aria-pressed', String(v === an));
      b.append(fueText('span', '', t), document.createTextNode(String(n))); b.addEventListener('click', () => { fueHaptik('light'); this._nurIch = v; this._zeichnen(); }); leiste.appendChild(b);
    });
    return { offen: an ? meine : offen, leiste };
  },
};
