// Einkaufsliste eines anderen Haushalts: dieselbe Karte mit { haus: Kennung }. Läden, Abteilungen und Personen sind die von
// dort. Läden bearbeiten, Statistik, „kauft gerade ein“ und den Wagen ausblenden gibt es nur beim Besitzer.
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_EK_HAUS_CSS = `
  .fil .av.haus-av{cursor:default}
  .hinfo{margin:8px 4px 16px;font-size:var(--m-bm);line-height:20px;color:var(--m-onv)}
  .hinfo b{display:block;margin-bottom:4px;font-size:16px;line-height:24px;font-weight:600;color:var(--m-on)}
`;
const FUE_EK_HAUS = {
  _hausDaten(hass = this._echt) { return this._config.haus ? fueEkHaeuser(hass).find((x) => x.id === this._config.haus) || null : null; },
  /** hass, in dem die Läden des anderen Haushalts als die eigenen stehen. Nur für die Anzeige: Wer etwas schickt oder
   *  merkt, braucht this._echt. */
  _hausHass(hass) {
    const d = this._hausDaten(hass); const app = fueApp(hass); if (!d || !app) return hass;
    const a = { ...app.a, stores: d.stores, shops: Object.fromEntries(d.stores.map((s) => [s.n, s.a || []])), default: d.default, emoji: d.emoji,
      persons: (d.who || []).map((n) => `h.${n}`), cart_hidden_until: 0, other: d.other || app.a.other, rename: false, lists: { ...app.a.lists, shopping: d.list, history: '' } };
    return { ...hass, states: { ...hass.states, [app.id]: { ...hass.states[app.id], attributes: a } } };
  },
  /** Statt „Für:“: wem die Liste gehört */
  _hausLeute(pers) {
    this._el.fil.replaceChildren(document.createTextNode('Geteilt mit'), ...pers.map((p) => { const a = this._av(p.id); a.classList.add('an', 'haus-av'); return a; }));
  },
  /** „Liste bearbeiten“ beim Gast */
  _hausEditor() {
    const d = this._hausDaten(); const ed = fueText('div', 'led', '');
    const kopf = fueText('div', 'hd ledk', ''); const zu = fueText('button', 'knopf an', 'Fertig'); zu.addEventListener('click', () => this._laedenUmschalten());
    kopf.append(fueText('b', '', 'Liste bearbeiten'), zu); ed.appendChild(kopf);
    const info = fueText('div', 'hinfo', ''); info.append(fueText('b', '', `Einkaufsliste von „${d ? d.h.name : ''}“`), fueText('span', '', 'Läden und Abteilungen werden dort bearbeitet. Alles andere könnt ihr beide ändern.'));
    ed.appendChild(info);
    if (this._hausStand) ed.appendChild(fueText('div', 'hinfo', this._hausStand()));
    if (this._hausEnde) {
      const un = fueText('div', 'unten', ''); const b = fueText('button', 'knopf weg', 'Nicht mehr anzeigen');
      b.addEventListener('click', () => {
        if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.textContent = 'Sicher?'; b.style.cssText = 'background:#dc2626;color:#fff'; setTimeout(() => { delete b.dataset.sicher; b.textContent = 'Nicht mehr anzeigen'; b.style.cssText = ''; }, 3000); return; }
        ed.inert = true; this._hausEnde().catch(() => { ed.inert = false; });
      });
      un.appendChild(b); ed.appendChild(un);
    }
    return ed;
  },
};
