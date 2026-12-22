// Seite „Statistik“ (Karte „Listen“): Kennzahlen, Diagramme, Listen und Haushalt. Reihe 1 der Diagrammfarben folgt der
// Primärfarbe (dunkel einen Ton kräftiger), Reihe 2 ist fest; beide Paare sind auf Farbsehschwäche geprüft.
const FUE_STAT_CSS = `
  :host{--sx-c1:color-mix(in srgb,var(--m-p) 65%,var(--m-pc));--sx-c2:#dc7a35;--sx-c1w:rgba(var(--m-rgbp),.28);--sx-gold:#574500;--sx-ongold:#ffe08b;--sx-goldk:#f0c341}
  :host([hell]){--sx-c1:var(--m-p);--sx-c2:#b25d1d;--sx-c1w:rgba(var(--m-rgbp),.22);--sx-gold:#ffe08b;--sx-ongold:#241a00;--sx-goldk:#8a6a00}
  .sx-kopf{align-items:center}
  .sx-zeit{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .sx-seg{display:inline-flex;height:40px;border:1px solid var(--m-ol);border-radius:20px;overflow:hidden;box-sizing:border-box}
  .sx-seg button{border:none;background:none;color:var(--m-on);font:inherit;font-size:14px;font-weight:500;padding:0 14px;display:flex;align-items:center;gap:6px;cursor:pointer;--mdc-icon-size:18px}
  .sx-seg button+button{border-left:1px solid var(--m-ol)}
  .sx-seg button.an{background:var(--m-sc);color:var(--m-onsc);font-weight:700}
  .sx-blaettern{display:flex;align-items:center;gap:4px}
  .sx-blaettern .knopf{width:40px;padding:0;--mdc-icon-size:22px}
  .sx-blaettern .knopf:disabled{opacity:.38;cursor:default}
  .sx-name{font-size:14px;font-weight:600;min-width:118px;text-align:center;white-space:nowrap}
  .sx-reiter{display:flex;gap:8px;margin:18px 0}
  .sx-tab{height:40px;display:flex;align-items:center;gap:8px;padding:0 18px;border:none;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:border-radius .3s var(--m-feder),background-color .2s}
  .sx-tab:active{border-radius:12px}
  .sx-tab.an{background:var(--m-p);color:var(--m-onp)}
  .sx-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:12px}
  .sx-kpi{background:var(--m-sfc);border-radius:24px;padding:16px 18px;display:flex;flex-direction:column;gap:2px;min-width:0}
  .sx-kpi.hero{background:var(--m-pc);color:var(--m-onpc)}
  .sx-kt{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--m-onv)}
  .sx-kpi.hero .sx-kt,.sx-kpi.hero .sx-ks{color:var(--m-onpc)}
  .sx-kw{font-size:34px;line-height:42px;font-weight:800;font-variation-settings:'wdth' 116;letter-spacing:-.3px;margin-top:4px;white-space:nowrap}
  .sx-kw small{font-size:18px;font-weight:700;margin-left:2px}
  .sx-ks{font-size:12px;line-height:16px;color:var(--m-onv)}
  .sx-delta{display:inline-flex;align-items:center;gap:2px;font-weight:700;color:var(--m-p);white-space:nowrap;--mdc-icon-size:14px}
  .sx-kpi.hero .sx-delta{color:inherit}
  .sx-delta.mehr{color:var(--sx-c2)}
  .sx-delta .sx-zu{font-weight:400;color:var(--m-onv);margin-left:4px}
  .sx-raster{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;align-items:stretch}
  .sx-karte{background:var(--m-sfc);border-radius:24px;padding:18px 20px;min-width:0}
  .sx-kh{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;margin-bottom:2px}
  .sx-kh ha-icon{color:var(--m-p)}
  .sx-ku{font-size:13px;line-height:18px;color:var(--m-onv);margin-bottom:14px}
  .sx-ku b{color:var(--m-on);font-weight:700}
  .sx-karte.sx-ku{margin:0}
  .sx-legende{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--m-onv);margin-top:10px}
  .sx-legende span{display:inline-flex;align-items:center;gap:6px;--mdc-icon-size:12px}
  .sx-legende i{width:10px;height:10px;border-radius:3px;display:inline-block}
  .sx-legende.sx-unten{padding:0 6px}
  .c1{background:var(--sx-c1)}.c2{background:var(--sx-c2)}.c1w{background:var(--sx-c1w)}
  .sx-hinweis{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:16px;color:var(--m-onv);margin:12px 6px 0}
  .sx-mt{display:flex;align-items:flex-end;gap:6px;height:150px}
  .sx-mt.viel{gap:2px}
  .sx-tag{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;gap:6px}
  .sx-platz{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;padding-top:18px;box-sizing:border-box}
  .sx-s{position:relative;width:100%;max-width:26px;display:flex;flex-direction:column;gap:2px}
  .sx-s .sx-rest{background:var(--sx-c1w);border-radius:4px 4px 0 0;min-height:2px}
  .sx-s .sx-ok{background:var(--sx-c1);min-height:2px}
  .sx-s .sx-ok:first-child{border-radius:4px 4px 0 0}
  .sx-mt.viel .sx-s .sx-rest,.sx-mt.viel .sx-s .sx-ok:first-child{border-radius:2px 2px 0 0}
  .sx-s ha-icon{position:absolute;top:-16px;left:50%;transform:translateX(-50%);color:var(--m-p)}
  .sx-tag.heute .sx-rest{background:none;outline:1.5px dashed var(--sx-c1);outline-offset:-1.5px}
  .sx-lbl{font-size:11px;line-height:14px;color:var(--m-onv);text-align:center;white-space:nowrap}
  .sx-tag.heute .sx-lbl{color:var(--m-p);font-weight:700}
  .sx-mzeile{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0 12px}
  .sx-mz b{display:flex;align-items:center;gap:6px;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 112}
  .sx-mz b .sx-delta{font-size:13px}
  .sx-mz > span{font-size:12px;color:var(--m-onv)}
  .sx-bild svg{font-family:inherit}
  .sx-gitter{stroke:var(--m-olv);stroke-width:1;stroke-dasharray:2 3}
  .sx-achse{stroke:var(--m-ol);stroke-width:1}
  .sx-ax{font-size:10px;fill:var(--m-onv)}
  .sx-wert{font-size:11px;font-weight:700;fill:var(--m-on)}
  .sx-hb{display:grid;grid-template-columns:104px 1fr 32px;align-items:center;gap:10px;font-size:13px;margin:7px 0}
  .sx-hb > span{color:var(--m-onv)}
  .sx-hb em,.sx-pz em{font-style:normal;font-weight:700;text-align:right;white-space:nowrap}
  .sx-spur{min-width:0}
  .sx-bar{height:14px;background:var(--sx-c1);border-radius:0 4px 4px 0;min-width:2px}
  .sx-bar.null{background:var(--m-olv)}
  .sx-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
  .sx-mini{background:var(--m-sfh);border-radius:16px;padding:12px 14px;min-width:0}
  .sx-mini b{display:block;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 112;overflow:hidden;text-overflow:ellipsis}
  .sx-mini > span{display:block;font-size:12px;line-height:16px;color:var(--m-onv)}
  .sx-dauer{margin-top:14px}
  .sx-dk{font-size:13px;font-weight:700;margin-bottom:6px}
  .sx-dz{display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;margin-bottom:2px;border:none;background:var(--m-sf);color:var(--m-on);font:inherit;font-size:14px;text-align:left;border-radius:6px;cursor:pointer;box-sizing:border-box}
  .sx-dz:first-of-type{border-top-left-radius:16px;border-top-right-radius:16px}
  .sx-dz:last-child{border-bottom-left-radius:16px;border-bottom-right-radius:16px}
  .sx-kr{width:20px;height:20px;border-radius:50%;border:2px solid var(--m-onv);flex:none;box-sizing:border-box}
  .sx-dt{flex:1;min-width:0;display:flex;flex-direction:column}
  .sx-dn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-dt small{font-size:12px;color:var(--m-onv);margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-pill{font-size:12px;font-weight:700;padding:3px 9px;border-radius:10px;background:var(--m-tc);color:var(--m-ontc);white-space:nowrap;flex:none}
  .sx-hm{display:grid;grid-template-columns:30px repeat(4,minmax(0,1fr));gap:4px;font-size:11px;color:var(--m-onv)}
  .sx-hk{text-align:center;padding-bottom:2px}
  .sx-hr{display:flex;align-items:center}
  .sx-z{height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--m-onv);background:rgba(var(--m-rgbp),var(--a))}
  .sx-z.hell{color:var(--m-onp)}
  .sx-einsicht{display:flex;gap:12px;align-items:flex-start;background:var(--m-pc);color:var(--m-onpc);border-radius:24px;padding:16px 18px;margin-bottom:12px;font-size:14px;line-height:20px}
  .sx-einsicht > div{display:flex;flex-direction:column;gap:4px}
  .sx-listen .sx-lz{background:var(--m-sfc);border-radius:6px;padding:14px 18px;margin-bottom:2px}
  .sx-listen .sx-lz:first-child{border-top-left-radius:24px;border-top-right-radius:24px}
  .sx-listen .sx-lz:last-child{border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .sx-lz.kind{padding-left:34px;background:var(--m-sfl)}
  .sx-lk{display:flex;align-items:center;gap:12px;width:100%;border:none;background:none;padding:0;color:var(--m-on);font:inherit;font-size:15px;font-weight:700;text-align:left;--mdc-icon-size:22px}
  button.sx-lk{cursor:pointer}
  .sx-lk > ha-icon{color:var(--m-onv)}
  .sx-ln{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-ln small{font-weight:500;color:var(--m-onv);font-size:12px;margin-left:8px}
  .sx-lbalken{display:flex;gap:2px;height:10px;margin:12px 0 10px;background:transparent}
  .sx-lbalken i{display:block;height:100%}
  .sx-lbalken .e{background:var(--sx-c1);border-radius:4px 0 0 4px}
  .sx-lbalken .o{background:var(--sx-c1w);border-radius:0 4px 4px 0}
  .sx-lbalken i:only-child{border-radius:4px}
  .sx-lw{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
  .sx-lw > div{font-size:12px;line-height:16px;color:var(--m-onv);min-width:0}
  .sx-lw b{display:block;font-size:16px;line-height:22px;color:var(--m-on);font-weight:700;white-space:nowrap}
  .sx-lw b.warn{color:var(--sx-c2)}
  .sx-baeren{margin-bottom:12px}
  .sx-bk{display:flex;align-items:baseline;gap:10px;margin:2px 4px 8px}
  .sx-bk b{font-size:18px;line-height:24px;font-weight:800}
  .sx-bk small{font-size:12px;font-weight:600;color:var(--m-onv)}
  .sx-bg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .sx-bt{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:end;gap:10px 14px;border-radius:24px;padding:16px 16px 16px 18px;min-width:0;background:var(--sx-gold);color:var(--sx-ongold)}
  .sx-bt > .sx-bav{grid-row:1;grid-column:1;margin-bottom:6px}
  .sx-bt > .sx-bx{grid-row:2;grid-column:1 / 3}
  .sx-bt > .sx-bbild{grid-row:1;grid-column:2;justify-self:end}
  .sx-bt.einkauf{background:var(--m-tc);color:var(--m-ontc)}
  .sx-bt.tempo{background:var(--m-pc);color:var(--m-onpc)}
  .sx-bt.frei{background:var(--m-sfc);color:var(--m-onv)}
  .sx-bav{position:relative;flex:none;display:flex}
  .sx-bav .av.sx-av{width:52px;height:52px;border-radius:17px;font-size:21px;font-weight:800;box-sizing:border-box}
  .sx-bav.mehr .av.sx-av{width:44px;height:44px;border-radius:15px;font-size:18px;outline:3px solid var(--sx-bg)}
  .sx-bav.mehr .av.sx-av + .av.sx-av{margin-left:-14px}
  .sx-bt{--sx-bg:var(--sx-gold)}
  .sx-bt.einkauf{--sx-bg:var(--m-tc)}
  .sx-bt.tempo{--sx-bg:var(--m-pc)}
  .sx-bsym{position:absolute;right:-8px;bottom:-6px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--m-sf);color:var(--m-on);box-shadow:0 1px 3px rgba(0,0,0,.25);--mdc-icon-size:16px}
  .sx-bt.fleiss .sx-bsym{color:var(--sx-goldk)}
  .sx-bfrei{width:52px;height:52px;border-radius:17px;border:2px dashed var(--m-olv);display:grid;place-items:center;box-sizing:border-box;color:var(--m-onv);opacity:.8}
  .sx-bx{flex:1;min-width:0;display:flex;flex-direction:column}
  .sx-bx small{font-size:12px;line-height:16px;font-weight:700;letter-spacing:.2px;opacity:.85}
  .sx-bx b{font-size:20px;line-height:26px;font-weight:800;font-variation-settings:'wdth' 112;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-bx span{font-size:13px;line-height:18px;opacity:.85}
  .sx-bt.frei .sx-bx b{font-size:17px;font-weight:700}
  .sx-bbild{flex:none;height:100px;width:calc(100px * var(--w));margin:-6px -4px -4px 0}
  .sx-bt.frei .sx-bbild{filter:grayscale(1);opacity:.35}
  .sx-bt:not(.frei){cursor:pointer;-webkit-tap-highlight-color:transparent}
  ${FUE_TB.css}
  .sx-baeren:not(.an) .tb *{animation-play-state:paused}
  .sx-baeren .tb .tb-blink{animation-play-state:running}
  .sx-bt.frei .tb *{animation:none!important}
  .sx-vg{margin:4px 0 16px}
  .sx-vg:last-child{margin-bottom:0}
  .sx-vt{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;margin-bottom:6px}
  .sx-vt small{font-weight:500;color:var(--m-onv);font-size:12px}
  .sx-pz{display:grid;grid-template-columns:96px 1fr 70px;align-items:center;gap:10px;font-size:13px;margin:3px 0}
  .sx-pn{display:flex;align-items:center;gap:6px;color:var(--m-onv);min-width:0}
  .sx-pn > span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-pn .av.sx-avk{width:18px;height:18px;border-radius:6px;font-size:10px;font-weight:800}
  .sx-leer{display:flex;align-items:center;gap:12px;font-size:14px;color:var(--m-onv)}
  ha-card.nv.stat .fab{display:none}
  @media (max-width:720px){
    .sx-zeit{justify-content:space-between;margin:0 0 14px;width:100%}
    .sx-bg{grid-template-columns:1fr;gap:2px}
    .sx-bt{display:flex;align-items:center;gap:14px;border-radius:6px;padding:12px 16px 12px 18px}
    .sx-bt > .sx-bav{margin-bottom:0}
    .sx-bt:first-child{border-top-left-radius:24px;border-top-right-radius:24px}
    .sx-bt:last-child{border-bottom-left-radius:24px;border-bottom-right-radius:24px}
    .sx-bbild{height:76px;width:calc(76px * var(--w));margin:-10px -6px -14px -4px}
    .sx-seg button{padding:0 12px}
    .sx-name{min-width:84px}
    .sx-reiter{margin:14px 0 10px}
    .sx-tab{flex:1;justify-content:center;padding:0 10px}
    .sx-kpis{grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
    .sx-kpi{padding:14px}
    .sx-kw{font-size:30px;line-height:36px}
    .sx-raster{grid-template-columns:minmax(0,1fr);gap:8px}
    .sx-karte{padding:16px}
    .sx-lw{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:10px}
    .sx-hb{grid-template-columns:96px 1fr 30px}
    .sx-pz{grid-template-columns:84px 1fr 64px}
  }
`;

