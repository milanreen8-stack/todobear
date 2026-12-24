// Ganze Seiten an der Stelle der Listen: Einstellungen, Einrichten, Einladung. Kopf mit Bild oder Zurück-Pfeil, Kästen mit
// Zeilen, unten die Knöpfe. Am Handy ohne Leisten (Klasse „ganz“ an der Karte), am PC neben dem Menü.
const FUE_SEITE_CSS = `
  .gz{max-width:560px;box-sizing:border-box;color:var(--m-on)}
  .gz .gzt{display:flex;align-items:center;gap:4px;margin:0 0 4px}
  .gz h1{font-size:28px;line-height:36px;font-weight:600;margin:0;overflow-wrap:anywhere}
  .gz .gzz{flex:none;width:48px;height:48px;margin-left:-12px;border:none;border-radius:24px;background:none;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:24px}
  .gz p{font-size:16px;line-height:24px;color:var(--m-onv);margin:0 0 20px}
  .gz p.kl{font-size:var(--m-bm);line-height:20px;margin:8px 4px 16px}
  .gz .ab{font-size:14px;line-height:20px;font-weight:600;color:var(--m-p);margin:20px 4px 8px}
  .gz .tei{padding:4px 16px;margin:0}
  .profil .teiz .av{width:44px;height:44px;border-radius:14px;font-size:18px;font-weight:800}
  .profil .teiz{min-height:68px}
  .pft{font-size:13px;line-height:18px;color:var(--m-onv);border-top:1px solid var(--m-olv);padding-top:12px}
  .pfw{display:grid;grid-template-columns:repeat(8,40px);justify-content:space-between;gap:12px 0;padding:10px 0 14px}
  .pfk{width:40px;height:40px;border:none;border-radius:20px;padding:0;font:inherit;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:border-radius .25s}
  .pfk.an{border-radius:13px;outline:2px solid var(--m-on);outline-offset:3px}
  @media (max-width:440px){.pfw{grid-template-columns:repeat(4,48px);justify-content:space-around}.pfk{width:48px;height:48px;border-radius:24px;font-size:16px}.pfk.an{border-radius:16px}}
  .gz .teiz:first-child{border-top:none}
  .gz .teiz.fest{cursor:default}
  .gz .teiz .pf{flex:none;color:var(--m-onv);--mdc-icon-size:24px}
  .gz .teiz.rot .tt span{color:var(--m-err)}
  .gz .teiz a.nlb{text-decoration:none}
  .gz .teiz input[type=radio]{width:22px;height:22px;border-radius:50%;background:none}
  .gz .teiz input[type=radio]::after{left:50%;width:0;height:0;margin:0;transform:translate(-50%,-50%);background:var(--m-p)}
  .gz .teiz input[type=radio]:checked{background:none;border-color:var(--m-p)}
  .gz .teiz input[type=radio]:checked::after{left:50%;width:10px;height:10px;margin:0}
  .gz .gzh{font-size:14px;line-height:20px;color:var(--m-onv);margin:12px 4px 0;min-height:20px}
  .gz .gzh.f{color:var(--m-err)}
  .gz .gzh.f div{color:var(--m-onv);margin-top:8px}
  .gz .gzu{display:flex;flex-direction:column;gap:8px;margin-top:20px}
  .gz .gzu .nlb{position:relative;justify-content:center;height:56px;border-radius:28px;font-size:16px;text-decoration:none}
  .gz .gzu .nlb.rand{border:1px solid var(--m-ol)}
  .gz .gzu .nlb.warn{color:var(--m-err)}
  .gz .gzu .nlb.rot{color:#fff;background:#dc2626}
  .gz .add.nlf{height:56px;box-sizing:border-box;margin:0;padding:0 20px;border-radius:28px;background:var(--m-sfh);display:flex;align-items:center}
  .gz .add.nlf[hidden]{display:none}
  .gz .add.nlf input{flex:1;min-width:0;border:none;background:none;outline:none;color:inherit;font:inherit;font-size:16px;padding:0}
  .gz .fw{display:block;margin:0 0 16px}
  .gz .fl{display:block;font-size:14px;line-height:20px;font-weight:600;margin:0 4px 6px}
  .gz .fw .nlf:focus-within{outline:2px solid var(--m-p)}
  .gz .fw input:read-only{color:var(--m-onv)}
  .gz .auge{flex:none;width:48px;height:48px;margin-right:-14px;border:none;border-radius:24px;background:none;color:var(--m-onv);display:flex;align-items:center;justify-content:center;cursor:pointer}
  .gz .vor{display:flex;gap:12px;background:var(--m-sfl);border-radius:24px;padding:14px 16px;margin:0 0 20px;font-size:14px;line-height:20px;color:var(--m-onv)}
  .gz .vor[hidden]{display:none}
  .gz .vor p{font:inherit;color:inherit;margin:0}
  .gz .vor p+p{margin-top:8px}
  .gz .vor ha-icon{flex:none;color:var(--m-p)}
  .gz .vor b{display:block;font-weight:600;color:var(--m-on)}
  .gz .gzu .nlb[hidden]{display:none}
  .gz .wart{text-align:center;padding-top:72px}
  .gz .wart h2{font-size:24px;line-height:32px;font-weight:600;margin:0 0 8px}
  .gz .acode{font-size:36px;line-height:48px;font-weight:600;letter-spacing:6px;user-select:all;-webkit-user-select:all}
  .gz .rad{width:56px;height:56px;border-radius:50%;border:5px solid var(--m-sc);border-top-color:var(--m-p);box-sizing:border-box;margin:0 auto 28px;animation:gzrad 1.1s linear infinite}
  @keyframes gzrad{to{transform:rotate(1turn)}}
  @media (prefers-reduced-motion:reduce){.gz .rad{animation-duration:4s}}
  .gz ol{list-style:none;margin:0 0 16px;padding:0;counter-reset:s}
  .gz li{counter-increment:s;position:relative;padding:4px 0 12px 44px;font-size:16px;line-height:24px}
  .gz li::before{content:counter(s);position:absolute;left:0;top:2px;width:28px;height:28px;border-radius:50%;background:var(--m-sc);color:var(--m-onsc);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600}
  .gz li a{color:var(--m-p)}
  .gz.mitte{display:flex;flex-direction:column;max-width:480px;margin:0 auto}
  .gz.mitte > :is(h1,p){text-align:center}
  .gz.mitte > h1{margin-bottom:8px}
  .gz .gzb{align-self:center;display:flex;align-items:center;justify-content:center;width:88px;height:88px;margin:12px 0 18px;--mdc-icon-size:48px}
  .gz .gzb.haken{border-radius:50%;background:var(--m-sc);color:var(--m-onsc)}
  .gz .gzb img{width:100%;height:100%;border-radius:26px}
  .gz .gzb .av{width:72px;height:72px;font-size:32px}
  .gzr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 4px 4px 16px;margin:0 0 12px;border-radius:24px;background:var(--m-sfl);font-size:var(--m-bm);line-height:20px;color:var(--m-onv)}
  .gzr .nlb{position:relative;flex:none}
  .magst{position:relative}
  .magst .teik{justify-content:space-between}
  .magst .teik button{flex:none;width:40px;height:40px;margin-right:-8px;border:none;border-radius:20px;background:none;color:var(--m-onv);display:flex;align-items:center;justify-content:center;cursor:pointer}
  ha-card.ganz.vorn .nav,ha-card.ganz .chips{display:none !important}
  ha-card.ganz.vorn .w{grid-template-columns:minmax(0,1fr) !important}
  @media (max-width:720px){
    ha-card.ganz .appbar,ha-card.ganz .leiste{display:none !important}
    ha-card.app.ganz{padding-top:0}
    ha-card.ganz .w{min-height:var(--todo-seite-hoehe, 100vh)}
    ha-card.ganz .haupt{padding:12px 16px calc(20px + env(safe-area-inset-bottom, 0px))}
    .gz h1{font-size:24px;line-height:32px}
    .gz.mitte h1{font-size:28px;line-height:36px}
    .gz.mitte{min-height:100%}
    .gz.mitte .gzu{margin-top:auto;padding-top:20px}
  }
`;
/** Kreis mit Symbol vor einer Zeile */
const fueKreis = (icon) => { const s = document.createElement('span'); s.className = 'av haus'; s.appendChild(fueSym(icon, 20)); return s; };
/** Kasten mit Zeilen: { bild, name, klein, rot, tun } und rechts eins davon: an (Schalter, tun(an, eingabefeld)),
 *  wahl (Auswahlpunkt, Name der Gruppe), knopf (Text), ziel (Adresse, mit knopf), sonst mit tun ein Pfeil. */
const fueKasten = (zeilen) => {
  const el = document.createElement('div'); el.className = 'tei';
  zeilen.filter(Boolean).forEach((z) => {
    const eingabe = 'an' in z;
    const r = document.createElement(eingabe ? 'label' : 'div'); r.className = 'teiz' + (z.rot ? ' rot' : '') + (z.tun || z.ziel ? '' : ' fest');
    const tt = document.createElement('span'); tt.className = 'tt'; tt.append(fueText('span', '', z.name)); if (z.klein) tt.append(fueText('small', '', z.klein));
    r.append(...[z.bild, tt].filter(Boolean));
    if (eingabe) {
      const i = document.createElement('input'); i.checked = !!z.an;
      if (z.wahl) { i.type = 'radio'; i.name = z.wahl; } else { i.type = 'checkbox'; i.setAttribute('role', 'switch'); }
      i.addEventListener('change', () => { fueHaptik('light'); z.tun(i.checked, i); }); r.append(i);
    } else if (z.ziel) {
      const a = document.createElement('a'); a.className = 'nlb'; a.href = z.ziel; a.textContent = z.knopf; if (z.neu) { a.target = '_blank'; a.rel = 'noopener'; } r.append(a);
    } else if (z.knopf) {
      const b = document.createElement('button'); b.className = 'nlb'; b.textContent = z.knopf; r.append(b); r.addEventListener('click', z.tun);
    } else if (z.tun) {
      const p = fueSym('mdi:chevron-right', 24); p.classList.add('pf'); r.append(p); fueTaste(r); r.addEventListener('click', z.tun);
    }
    el.appendChild(r);
  });
  return el;
};
/** Grundgerüst: { titel, zurueck, bild, mitte }. Liefert { el, sagen, knopf, unten }. sagen(text, fehler) ist die Zeile über den Knöpfen */
const fueSeite = ({ titel, zurueck, bild, mitte }) => {
  const el = document.createElement('div'); el.className = 'gz' + (mitte ? ' mitte' : '');
  const h = fueText('h1', '', titel);
  if (mitte) { if (bild) { const b = document.createElement('div'); b.className = 'gzb'; b.append(bild); if (bild.tagName === 'HA-ICON') b.classList.add('haken'); el.append(b); } el.append(h); } else {
    const k = document.createElement('div'); k.className = 'gzt';
    if (zurueck) { const z = document.createElement('button'); z.className = 'gzz'; z.title = 'Eine Seite zurück'; z.setAttribute('aria-label', 'Eine Seite zurück'); z.append(fueSym('mdi:arrow-left', 24)); z.addEventListener('click', zurueck); k.append(z); }
    k.append(h); el.append(k);
  }
  const hin = document.createElement('div'); hin.className = 'gzh'; hin.setAttribute('role', 'status'); hin.hidden = true;
  const sagen = (t, fehler) => { hin.textContent = t; hin.hidden = !t; hin.classList.toggle('f', !!fehler); };
  const knopf = (t, tun, art = '') => { const b = document.createElement('button'); b.className = 'nlb' + (art ? ` ${art}` : ''); b.textContent = t; b.addEventListener('click', () => tun(b)); return b; };
  const unten = (...k) => { const u = document.createElement('div'); u.className = 'gzu'; u.append(...k); el.append(hin, u); return u; };
  return { el, sagen, hin, knopf, unten };
};
const fueBaerBild = () => { const i = document.createElement('img'); i.src = '/todo_app/app/icon-192-baer.png'; i.alt = ''; return i; };
