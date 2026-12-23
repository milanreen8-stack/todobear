// Kasten zum Teilen einer Liste: Überschrift mit Stand, darunter je Zeile eine Person oder ein Haushalt
// { bild, name, klein(), an(), tipp(), knopf }. Mit an() bekommt sie einen Schalter, sonst den Knopf mit diesem Text
// (.nlb, der Textknopf der Blätter; das Blatt der Aufgaben hat diese Gestaltung von hier).
const FUE_TEI_CSS = `
  .nlb{border:none;background:none;font:inherit;font-size:14px;cursor:pointer;height:40px;border-radius:20px;font-weight:600;display:inline-flex;align-items:center;gap:8px;padding:0 16px;color:var(--m-p);--mdc-icon-size:18px}
  .nlb.an{background:var(--m-p);color:var(--m-onp);padding:0 24px}
  .nlb::after{content:'';position:absolute;left:0;right:0;top:50%;height:48px;transform:translateY(-50%)}
  .nlb:disabled{cursor:default;opacity:1;color:color-mix(in srgb,var(--m-on) 38%,transparent)}
  .nlb.an:disabled{background:color-mix(in srgb,var(--m-on) 12%,transparent)}
  .nlb.rot{color:var(--m-err);padding:0 16px 0 12px}
  .nlb.rot.an{background:#dc2626;color:#fff}
  .tei{background:var(--m-sfl);border-radius:24px;padding:16px 16px 4px;margin:4px 0 16px;color:var(--m-on)}
  .teik{display:flex;gap:12px;align-items:center;margin-bottom:8px}
  .teik ha-icon{flex:none;width:32px;display:flex;justify-content:center;color:var(--m-p)}
  .teik b{display:block;font-size:16px;line-height:24px;font-weight:600}
  .teik span{display:block;font-size:var(--m-bm);line-height:20px;color:var(--m-onv)}
  .teiz{display:flex;gap:12px;align-items:center;min-height:56px;border-top:1px solid var(--m-olv);cursor:pointer}
  .teiz .av{flex:none;width:32px;height:32px;font-size:14px}
  .teiz .av.haus{background:var(--m-sc);color:var(--m-onsc)}
  .teiz .tt{flex:1;min-width:0;padding:6px 0;font-size:16px;line-height:22px;overflow-wrap:anywhere}
  .teiz small{display:block;font-size:13px;line-height:18px;color:var(--m-onv)}
  .teiz .nlb{position:relative;flex:none;padding:0 4px}
  :is(.einst,.teiz) input{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:44px;height:26px;border-radius:13px;background:var(--m-sfh);border:2px solid var(--m-ol);box-sizing:border-box;position:relative;cursor:pointer;transition:background-color .2s,border-color .2s}
  :is(.einst,.teiz) input::after{content:'';position:absolute;left:4px;top:50%;width:14px;height:14px;margin-top:-7px;border-radius:50%;background:var(--m-ol);transition:left .2s var(--m-feder),width .2s,height .2s,margin .2s,background-color .2s}
  :is(.einst,.teiz) input:checked{background:var(--m-p);border-color:var(--m-p)}
  :is(.einst,.teiz) input:checked::after{left:20px;width:18px;height:18px;margin-top:-9px;background:var(--m-onp)}
  :is(.einst,.teiz) input:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
`;
/** neu() läuft nach jedem Schalter, stand() liefert die Zeile unter der Überschrift. el.malen() frischt beides auf. */
const fueTeilKasten = (titel, zeilen, stand, neu) => {
  const el = document.createElement('div'); el.className = 'tei'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', titel);
  const kopf = document.createElement('div'); kopf.className = 'teik'; const kl = fueText('span', '', '');
  const t = document.createElement('div'); t.append(fueText('b', '', titel), kl);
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
};
