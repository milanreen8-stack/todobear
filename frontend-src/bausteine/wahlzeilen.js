// Zeilen, die zusammengehören und je ein Blatt öffnen („Gruppe“, „Teilen“): Name, darunter der gewählte Wert, rechts ein Pfeil
// oder ein Schalter („Standardliste“).
// Dazu das Blatt selbst (fueStufen): Seiten mit Auswahlzeilen, von einer Stufe geht es mit dem Pfeil zurück.
const FUE_WZ_CSS = `
  .wz{display:flex;flex-direction:column;gap:4px;margin:4px 0 20px}
  .wz > *{display:flex;align-items:center;gap:16px;min-height:72px;box-sizing:border-box;padding:8px 12px 8px 16px;border:none;background:var(--m-sfl);color:var(--m-on);font:inherit;text-align:left;cursor:pointer;border-radius:8px;width:100%;position:relative}
  .wz > :first-child{border-top-left-radius:24px;border-top-right-radius:24px}
  .wz > :last-child{border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .wz > ::before,.stu .teiz::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){
    .wz > :not(:disabled,.aus):hover::before,.stu .teiz:hover::before{opacity:.05}
  }
  .wz button:not(:disabled):is(:focus-visible,:active)::before,.stu .teiz:is(:focus-visible,:active)::before{opacity:.1}
  .wz :is(ha-icon,.avs){flex:none}
  .wz > * > ha-icon:first-child{color:var(--m-p)}
  .wz .pf{color:var(--m-onv)}
  .wz .tt{flex:1;min-width:0}
  .wz b{display:block;font-size:16px;line-height:24px;font-weight:600}
  .wz small{display:block;font-size:14px;line-height:20px;color:var(--m-onv);overflow-wrap:anywhere}
  .wz :is(button:disabled,.aus,.aus input){cursor:default}
  .wz .teiz .tt{padding:0}
  .wz .aus input{opacity:.45}
  .wz button:disabled :is(b,.pf),.wz button:disabled > ha-icon:first-child{opacity:.45}
  .wz .avs{display:flex}
  .wz .avs:empty,.stu small[hidden]{display:none}
  .wz .avs .av{width:32px;height:32px;font-size:14px;box-shadow:0 0 0 2px var(--m-sfl)}
  .wz .avs .av + .av{margin-left:-8px}
  .stu{padding:4px 12px 0;color:var(--m-on)}
  .stu .stuk{display:flex;align-items:center;gap:4px;min-height:48px}
  .stu .stuk b{font-size:22px;line-height:28px;font-weight:600;outline:none;overflow-wrap:anywhere}
  .stu .stuk button{flex:none;border:none;background:none;color:inherit;width:48px;height:48px;margin-left:-14px;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:50%}
  .stu .stuk button:is(:hover,:focus-visible){background:color-mix(in srgb,var(--m-on) 8%,transparent)}
  .stu p{margin:0 0 12px;font-size:14px;line-height:20px;color:var(--m-onv)}
  .stu .ab{font-size:14px;line-height:20px;font-weight:600;color:var(--m-p);margin:16px 0 4px}
  .stu .teiz{position:relative;min-height:64px;border-top:none;margin:0 -12px;padding:0 12px;border-radius:16px;outline:none}
  .stu .teiz .av{width:40px;height:40px;font-size:16px}
  .stu .teiz .pf{flex:none;color:var(--m-onv)}
  .stu .rk{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid var(--m-ol);box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:transparent}
  .stu .teiz[aria-checked=true] .rk{background:var(--m-p);border-color:var(--m-p);color:var(--m-onp)}
  .stu .stf{display:flex;justify-content:flex-end;padding:16px 0 8px;position:sticky;bottom:0;background:var(--m-sfc)}
  .unten .stu .stf{--u:calc(16px + env(safe-area-inset-bottom, 0px));bottom:calc(-1 * var(--u));margin-bottom:calc(-1 * var(--u));padding-bottom:calc(8px + var(--u))}
  .stu .stf .nlb{position:relative}
`;
/** Text oder mehrere Teile mit Punkt dazwischen; jeder Teil steht für sich und wird für sich übersetzt */
const fueWzText = (el, t) => el.replaceChildren(...[].concat(t).filter(Boolean).flatMap((x, i) => [...(i ? [' · '] : []), fueText('span', '', x)]));
/** zeilen: { icon, titel, wert(), bilder(), gesperrt(), tun(anker) }, mit an() ein Schalter: tun(an). el.malen() frischt die Werte auf, die Zeilen selbst bleiben. */
const fueWahlZeilen = (zeilen) => {
  const el = document.createElement('div'); el.className = 'wz';
  const teile = zeilen.map((z) => {
    if (z.an) {
      const l = document.createElement('label'); l.className = 'teiz'; const t = document.createElement('span'); t.className = 'tt'; const w = fueText('small', '', '');
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('role', 'switch'); i.addEventListener('change', () => { fueHaptik('light'); z.tun(i.checked); });
      t.append(fueText('b', '', z.titel), w); l.append(fueSym(z.icon, 24), t, i); el.appendChild(l);
      return () => { fueWzText(w, z.wert()); i.checked = z.an(); i.disabled = z.gesperrt(); l.classList.toggle('aus', i.disabled); };
    }
    const b = document.createElement('button'); b.type = 'button'; const t = document.createElement('span'); t.className = 'tt'; const w = fueText('small', '', '');
    t.append(fueText('b', '', z.titel), w); const a = document.createElement('span'); a.className = 'avs'; const p = fueSym('mdi:chevron-right', 24); p.classList.add('pf');
    b.append(fueSym(z.icon, 24), t, a, p); b.setAttribute('aria-haspopup', 'dialog'); b.addEventListener('click', () => z.tun(b)); el.appendChild(b);
    return () => { fueWzText(w, z.wert()); a.replaceChildren(...(z.bilder ? z.bilder() : [])); b.disabled = !!(z.gesperrt && z.gesperrt()); };
  });
  el.malen = () => teile.forEach((f) => f()); el.malen(); return el;
};
/** Blatt mit Stufen. seite({ titel, zurueck, text, zeilen, knopf: [Text, tun] }) zeigt eine; zeilen: Text für eine
 *  Überschrift oder { bild, name, klein(), tun() } mit an() (Haken; einer: nur eine davon) oder sonst einem Pfeil. */
const fueStufen = (anker, name, beimZu) => {
  const b = fueWahlBlatt(anker.getRootNode(), anker, 380, name, beimZu); const w = document.createElement('div'); w.className = 'stu'; b.box.appendChild(w);
  let offen = false;
  const zeile = (z) => {
    if (typeof z === 'string') return [fueText('div', 'ab', z), () => {}];
    const e = document.createElement('div'); e.className = 'teiz'; const t = document.createElement('span'); t.className = 'tt'; const k = fueText('small', '', '');
    t.append(fueText('span', '', z.name), k); e.append(z.bild, t);
    if (z.an) { const h = document.createElement('span'); h.className = 'rk'; h.append(fueSym('mdi:check', 18)); e.append(h); } else { const p = fueSym('mdi:chevron-right', 24); p.classList.add('pf'); e.append(p); }
    fueTaste(e, !z.an ? 'button' : z.einer ? 'radio' : 'checkbox');
    return [e, () => { const kl = z.klein ? z.klein() : ''; fueWzText(k, kl); k.hidden = !kl.length; if (z.an) e.setAttribute('aria-checked', z.an() ? 'true' : 'false'); }];
  };
  const seite = ({ titel, zurueck, text, zeilen, knopf }) => {
    const kopf = document.createElement('div'); kopf.className = 'stuk'; const t = fueText('b', '', titel); t.tabIndex = -1;
    if (zurueck) { const x = document.createElement('button'); x.type = 'button'; x.title = 'Zurück'; x.setAttribute('aria-label', 'Zurück'); x.append(fueSym('mdi:arrow-left', 24)); x.addEventListener('click', zurueck); kopf.append(x); }
    kopf.append(t); const teile = zeilen.map(zeile); const malen = () => teile.forEach(([, f]) => f());
    teile.forEach(([e], i) => { if (typeof zeilen[i] !== 'string') e.addEventListener('click', () => { if (zeilen[i].an) fueHaptik('light'); zeilen[i].tun(); malen(); }); });
    malen(); w.replaceChildren(kopf, ...(text ? [fueText('p', '', text)] : []), ...teile.map(([e]) => e));
    if (knopf) { const f = document.createElement('div'); f.className = 'stf'; const k = document.createElement('button'); k.type = 'button'; k.className = 'nlb an'; k.textContent = knopf[0]; k.addEventListener('click', knopf[1]); f.append(k); w.append(f); }
    if (offen) b.lage(); else { offen = true; b.auf(); }
    b.box.scrollTop = 0; t.focus({ preventScroll: true });
  };
  return { seite, zu: b.zu, da: () => b.box.isConnected };
};
