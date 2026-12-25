// Priorität einer Aufgabe (⚙ pr, docs/data-format.md): 1 dringend, 2 wichtig, 3 hat Zeit, ohne Feld keine.
// Jede Stufe hat eine eigene Form des Fähnchens, damit es nicht allein auf die Farbe ankommt.
const FUE_PRIO = { 1: ['Dringend', 'mdi:flag'], 2: ['Wichtig', 'mdi:flag-outline'], 3: ['Hat Zeit', 'mdi:flag-minus-outline'] };
const FUE_PRIO_CSS = `
  .pr1{--pr:var(--m-err)}
  .pr2{--pr:#b45f06;--pr:color-mix(in srgb,#dd6f00 75%,var(--m-on))}
  .pr3{--pr:var(--m-onv)}
  .mt .prio,.wo .prio,.tk.prio.an,.tk.prio.an ha-icon{color:var(--pr)}
  .tk.prio.an{font-weight:600}
  :is(.t,.dkopf):not(.ok):is(.pr1,.pr2) > .cb{border-color:var(--pr);background:color-mix(in srgb,var(--pr) 12%,transparent)}
`;
const fuePrioWahl = (root, anker, akt, fertig) => {
  const b = fueWahlBlatt(root, anker, 240, 'Priorität');
  [1, 2, 3, 0].forEach((n) => {
    const z = document.createElement('button'); z.type = 'button'; z.className = 'wo' + (akt === n ? ' an' : ''); z.setAttribute('aria-pressed', String(akt === n));
    const i = fueSym(n ? FUE_PRIO[n][1] : 'mdi:flag-off-outline'); if (n) i.className = 'prio pr' + n;
    z.append(i, fueText('span', '', n ? FUE_PRIO[n][0] : 'Keine')); if (akt === n) { const h = fueSym('mdi:check'); h.className = 'wh'; z.appendChild(h); }
    z.addEventListener('click', () => { b.zu(); if (akt !== n) fertig(n); }); b.box.appendChild(z);
  });
  b.auf();
};
