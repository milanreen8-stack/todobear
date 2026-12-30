const FUE_AG_GRUND_CSS = `
  :host{display:block;--sx-c1:color-mix(in srgb,var(--m-p) 65%,var(--m-pc));--sx-c2:#dc7a35;--sx-c1w:rgba(var(--m-rgbp),.28);--sx-gold:#574500;--sx-ongold:#ffe08b;--sx-goldk:#f0c341}
  .av{width:26px;height:26px;border-radius:50%;color:#fff;font-size:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex:none}
  .sk{display:flex;align-items:center;box-sizing:border-box;height:56px;margin:0 0 12px;padding:0 4px;border-radius:28px;background:var(--m-sfh);transition:background-color .2s}
  .sk:focus-within{background:var(--m-sfhh)}
  .sk input{flex:1;min-width:0;height:100%;box-sizing:border-box;padding:0 4px;background:none;border:none;outline:none;color:var(--m-on);caret-color:var(--m-p);font:inherit;font-size:16px}
  .sk input::placeholder{color:var(--m-onv);opacity:1}
  .sk button{flex:none;width:48px;height:48px;border:none;border-radius:24px;background:none;color:var(--m-onv);cursor:pointer;display:flex;align-items:center;justify-content:center;--mdc-icon-size:24px}
  .sk .skl{flex:none;width:44px;color:var(--m-onv);--mdc-icon-size:22px}
  .sk .skz,.sk .netz{display:none}
  .sk .netz{flex:none;padding:0 7px}
  .sk .netz span{display:none}
  .fund{display:flex;box-sizing:border-box;align-items:center;gap:5px;margin-top:3px;font-size:14px;line-height:20px;color:var(--m-onv);--mdc-icon-size:16px}
  .fund ha-icon{flex:none}
  .fund .ft{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fund .ft + span{flex:none}
  .tt mark{background:none;color:var(--m-p);font-weight:700}
  .t.ok .tt mark{color:inherit}
  .skh{display:flex;align-items:center;gap:8px;margin:20px 4px 8px;font-size:14px;line-height:20px;color:var(--m-onv)}
  .sk + div > .skh:first-child{margin-top:4px}
  .skh b{font-weight:600}
  .sleer{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:56px 24px;font-size:14px;line-height:20px;color:var(--m-onv);text-wrap:balance}
  .sleer b{font-size:22px;line-height:28px;font-weight:600;color:var(--m-on)}
  .sleer .skeks{display:flex;align-items:center;justify-content:center;width:88px;height:88px;margin-bottom:16px;background:var(--m-pc);color:var(--m-onpc);-webkit-mask:${FUE_M3_KEKS} center/100% 100% no-repeat;mask:${FUE_M3_KEKS} center/100% 100% no-repeat}
  .appban>ha-icon{color:var(--primary-color);margin-top:2px}
  .appban .abt{display:flex;flex-direction:column;gap:2px;font-size:14px}
  .appban .abt b{font-size:16px}
  .appban .abk{grid-column:1/-1;display:flex;justify-content:flex-end;gap:6px;margin-top:6px}
  .appban .abk button,.appban .abk a{height:34px;padding:0 14px;border-radius:17px;border:none;background:none;color:var(--primary-color);font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
  .chips{display:none;overflow-x:auto;scrollbar-width:none;gap:4px;padding:12px 16px 4px}
  .knopf{font:inherit;border:none;cursor:pointer}
  .knopf.vbk{display:inline-flex;align-items:center;gap:4px;margin-left:auto;--mdc-icon-size:20px}
  .knopf.vbk span{font-size:12px}
  .haupt.voll{padding-bottom:128px}
  .griff{color:var(--secondary-text-color);display:flex;align-items:center;justify-content:center;padding:4px 2px 4px 6px;cursor:grab;touch-action:none;user-select:none;align-self:center;--mdc-icon-size:22px}
  @media (pointer:coarse){
    .griff{padding:12px 6px 12px 12px;margin:-12px -6px -12px 0;--mdc-icon-size:24px}
  }
  .wr.zieht,.li.zieht,.chp.zieht{position:relative;z-index:3;box-shadow:var(--m-sch3)}
  .wr.zieht .t{background:rgba(var(--rgb-primary-color),.22);border-color:var(--primary-color)}
  .li.zieht,.chp.zieht{background:rgba(var(--rgb-primary-color),.22)}
  .sortiert{transition:transform .18s ease}
  .li.sort,.chp.sort{touch-action:pan-x pan-y}
  .wbg{position:absolute;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 14px;color:#fff;background:transparent;inset:0;border-radius:inherit;font-size:var(--m-ll)}
  .t{box-sizing:border-box;position:relative;display:flex;cursor:pointer;touch-action:pan-y;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
  .t.raus{opacity:0;transform:translateX(28px)}
  .t.sel{border-color:var(--primary-color)}
  .cb{border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;margin-top:0;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;transition:background-color .15s,border-color .15s;width:26px;height:26px;border-color:var(--m-ol)}
  .t > .cb::after{content:'';position:absolute;inset:-10px}
  .t.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
  @keyframes fue-sub-grau{from{color:var(--primary-text-color);text-decoration-color:transparent}}
  .t.tick .tt{animation:fue-ek-grau .2s ease-out}
  @media (prefers-reduced-motion: reduce){
    .t,.t.tick .cb,.t.tick .cb path,.t.tick .tt{animation:none;transition:none}
    .t.tick .cb path{stroke-dashoffset:0}
  }
  .t.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
  .t.tick{background:rgba(var(--rgb-green-color,76,175,80),.16);transition:background-color .2s}
  .t.ok .tz{text-decoration:line-through}
  .t.ok .tt{color:var(--secondary-text-color)}
  .mt .vonha{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:12px}
  .mt .lock,.mt .wart,.mt .bereit{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:13px}
  .mt .lock{color:var(--warning-color,#ffb74d)}
  .mt .wart{color:var(--info-color,#64b5f6)}
  .mt .bereit{color:var(--success-color,#66bb6a)}
  .t.gesperrt .cb{border-style:dashed;opacity:.75}
  .hin{display:none;align-items:center;gap:6px;font-size:12px;color:var(--warning-color,#ffb74d);background:rgba(255,183,77,.12);padding:6px 10px;margin:4px 0 2px;--mdc-icon-size:15px;border-radius:12px}
  .wr.hinw .hin{display:flex}
  .hin button{margin-left:auto;background:none;border:1px solid currentColor;color:inherit;border-radius:8px;padding:3px 8px;font:inherit;font-size:11px;cursor:pointer}
  .rot{color:var(--red-color,#f44336)}
  .st{color:var(--secondary-text-color);line-height:1;cursor:pointer;padding:0 2px;font-size:20px}
  .sonne{color:var(--secondary-text-color);line-height:1;cursor:pointer;opacity:0;transition:opacity .15s;display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin:-4px -4px -4px 0;padding:0;border-radius:16px;--mdc-icon-size:20px;font-size:0}
  .t:hover .sonne,.sonne.an{opacity:1}
  /* Mit dem Finger geht das durch Wischen, der leere Platz gehört dem Titel */
  @media (pointer:coarse){
    .sonne:not(.an){display:none}
  }
  .sk input::-webkit-search-cancel-button{display:none}
  .sonne.an{color:var(--primary-color)}
  .weg{color:var(--red-color,#f44336)}
  @media (max-width:720px){
    .chips{display:flex}
    ha-card.app .chips,ha-card.nv .chips{display:none}
    ha-card.app .appbar{display:flex}
    ha-card.app .kopf + .datum{margin-top:2px}
  }
  .appbar .abt{font-size:22px;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .appbar .abk{display:flex;align-items:center;gap:6px;padding-right:6px}
`;
const FUE_M3_LISTEN = `
  :host{background:var(--m-sf)}
  /* App: die Leiste oben (fest, --abh) steht über dem Polster der Karte; mit ihr zusammen genau eine Bildschirmhöhe, damit
     wenig Inhalt nicht rollt */
  ha-card.app .w{min-height:calc(100vh - var(--abh, 60px))}
  .w{display:grid;min-height:var(--todo-seite-hoehe, calc(100vh - var(--header-height, 56px)));grid-template-columns:300px minmax(0,1fr);gap:12px;padding:12px;box-sizing:border-box}
  ha-card{overflow:clip;border:none;box-shadow:none;background:var(--m-sf) !important;--wrand:12px}
  /* Eigene Seite (Panel), breit: Titelzeile der Liste und Seitenleiste bleiben beim Scrollen stehen, nur die Liste
     rollt (Milan 21.12.2026). Der Schatten deckt den Rand über der Titelzeile ab, damit dort nichts durchscheint. */
  @media (min-width:721px){
    ha-card.app{--wrand:20px}
    :host([seite]) .haupt > .kopf{position:sticky;top:8px;z-index:4;background:var(--m-sf);box-shadow:0 -8px 0 var(--m-sf)}
    /* über dem Schatten der stehenden Titelzeile; nur hier, am Handy läge die Zeile sonst über der Leiste oben */
    .datum.vor-kopf{position:relative;z-index:5}
  }
  .rb{position:fixed;top:0;right:3px;width:4px;z-index:4;pointer-events:none;opacity:0;transition:opacity .3s}
  .rb.an{opacity:1;transition:opacity .12s}
  .rb i{display:block;width:4px;border-radius:2px;background:var(--m-onv);opacity:.55;will-change:transform}
  .w.mitdet{grid-template-columns:300px minmax(0,1fr)}
  .chp.appchip{gap:6px;background:var(--m-pc);color:var(--m-onpc);text-decoration:none;font-weight:600;--mdc-icon-size:18px}
  .appban{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:start;margin:4px 0 12px;--mdc-icon-size:24px;background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:16px 18px}
  .appban .abt,.appban .abt b{color:var(--m-onpc)}
  .appban .abk .abi{background:var(--m-p);color:var(--m-onp);border-radius:20px}
  .haupt{min-width:0;padding:20px 20px 28px}
  .kopf{display:flex;align-items:center;gap:6px;margin-bottom:0;flex-wrap:wrap}
  .kopf b{font-size:45px;line-height:52px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.4px;min-width:0;display:flex;align-items:center;gap:12px;flex:1 1 auto}
  .kopf b .emo{width:auto;--mdc-icon-size:40px !important;margin-right:0 !important;vertical-align:0 !important;color:var(--m-onv);flex:none;font-size:36px;line-height:1}
  .datum{font-size:14px;line-height:20px;color:var(--m-onv);margin:0 0 14px}
  .datum.vor-kopf{margin:0 0 2px}
  .datum:has(> .dgr){display:flex;white-space:nowrap}
  .datum .dgr{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .datum .dgr + span{flex:none}
  .datum .dgr + span::before{content:'\\00b7';margin:0 6px}
  .knopf{height:40px;min-width:40px;padding:0 14px;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font-size:14px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;--mdc-icon-size:20px;transition:border-radius .3s var(--m-feder),background-color .2s}
  .knopf:active{border-radius:12px}
  .knopf.vbk.an{outline:none;background:var(--m-p);color:var(--m-onp)}
  .chp{flex:none;cursor:pointer;white-space:nowrap;height:36px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;border-radius:8px;background:var(--m-sfh);font-size:14px;font-weight:500}
  .chp.an{outline:none;background:var(--m-p);color:var(--m-onp);border-radius:18px;font-weight:700}
  .add .omen{scrollbar-width:none;position:absolute;bottom:calc(100% + 6px);z-index:8;min-width:190px;max-width:min(300px,calc(100% - 8px));max-height:50vh;overflow-y:auto;box-shadow:var(--m-sch2);background:var(--m-sfc);border:none;border-radius:16px;padding:8px 0}
  .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:24px;border-top-right-radius:24px}
  .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .t{background:var(--m-sfc);border:none;border-radius:inherit;padding:12px 12px 12px 16px;gap:14px;min-height:60px;align-items:center;margin:0}
  .t.sel{background:var(--m-sc)}
  .t.sel .tt{color:var(--m-onsc);font-weight:600}
  .tt{flex:1;min-width:0;font-size:16px;line-height:22px}
  /* Eine Zeile: Was nicht passt, bricht um und ist damit unsichtbar. Reihenfolge = Wichtigkeit, siehe _metaZeile */
  .mt{display:flex;flex-wrap:wrap;align-items:center;font-size:12px;line-height:16px;gap:4px 8px;margin-top:3px;color:var(--m-onv);max-height:16px;overflow:hidden}
  .mt > *{height:16px;white-space:nowrap}
  .mt b{font-weight:inherit;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .mt .lang{max-width:60%;min-width:0}
  .mt .lock,.mt .sync{order:-1}
  .mt .sync{line-height:16px}
  .st.an{color:var(--m-stern)}
  .leer{text-align:center;color:var(--m-onv);padding:36px 0}
  @media (min-width:721px){
    .w,.w.mitdet{grid-template-columns:312px minmax(0,1fr)}
    .w.knapp{grid-template-columns:272px minmax(0,1fr)}
    .haupt{padding:14px 16px 24px}
    .kopf b{font-size:32px;line-height:40px;letter-spacing:-.2px}
    .haupt > .kopf:not(.eng):has(> b.tipp){flex-wrap:nowrap}
    .haupt > .kopf:not(.eng):has(> b.tipp) > .knopf{flex:none}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .datum{font-size:14px;line-height:20px;margin:0 0 10px}
    .knopf{height:34px;min-width:34px;padding:0 12px;font-size:14px;--mdc-icon-size:20px}
    .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:18px;border-top-right-radius:18px}
    .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:18px;border-bottom-right-radius:18px}
    .t{padding:7px 10px 7px 14px;gap:12px;min-height:46px}
    .cb{width:22px;height:22px}
    .tt{font-size:14px;line-height:20px}
    .mt{font-size:12px;line-height:16px;margin-top:2px}
  }
  @media (min-width:721px){
    ha-card.app .w{padding:20px;gap:16px}
    /* Großes Fenster: Zeilen nicht über die ganze Breite, sonst liegen Titel und Sonne weit auseinander */
    .haupt:not(:has(> .sx-kopf)) > *{max-width:900px;box-sizing:border-box}
  }
  .meld{position:fixed;z-index:30;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:min(560px,calc(100vw - 32px));padding:14px 20px;border-radius:16px;background:var(--m-on);color:var(--m-sf);font-size:14px;line-height:20px;font-weight:500;box-shadow:var(--m-schatten);pointer-events:none;animation:fue-meld .25s cubic-bezier(.2,0,0,1);transition:opacity .2s}
  .meld.zu{opacity:0}
  @keyframes fue-meld{from{opacity:0;transform:translate(-50%,16px)}}
  @media (max-width:720px){
    ha-card.nv:not(:has(.haupt > .det))~.meld{bottom:calc(100px + env(safe-area-inset-bottom,0px))}
  }
  .netz{display:inline-flex;align-items:center;gap:6px;height:32px;box-sizing:border-box;padding:0 12px 0 10px;border-radius:16px;background:var(--m-sc);color:var(--m-onsc);font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;--mdc-icon-size:18px}
  .netz.off{background:var(--m-tcc);color:var(--m-ontcc)}
  .netz[hidden]{display:none}
  .appbar .netz{margin-left:4px;max-width:calc(100vw - 190px)}
  .appbar .netz span{overflow:hidden;text-overflow:ellipsis}
  .appbar .netz{flex:none}
  .appbar .netz i{display:none;font-style:normal}
  .appbar.titelda .netz.kurz{padding:0 9px}
  .appbar.titelda .netz.kurz span{display:none}
  .appbar.titelda .netz.kurz i{display:inline}
  .appbar{display:none;align-items:center;gap:6px;padding:12px 12px 0 8px}
  .appbar .menuk{border:none;background:none;color:var(--primary-text-color);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px;width:48px;height:48px}
  .appbar .abk .knopf{background:transparent}
  @media (max-width:720px){
    .w,.w.mitdet{padding:0;gap:0;grid-template-columns:minmax(0,1fr)}
    .haupt{padding:8px 16px 28px}
    .kopf b{font-size:32px;line-height:40px}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .wr:has(.t.sel){border-radius:6px}
    .t.sel{border-color:transparent;border-radius:inherit}
    /* Platz unter dem letzten Eintrag: Leiste unten (84 px) plus 24 px Luft, nicht mehr, sonst rollt eine Liste, die
       ganz zu sehen ist (Milan 21.12.2026). Einkauf genauso (:host([leiste]) ha-card) */
    .haupt.voll{padding-bottom:104px}
    ha-card.app .kopf{display:flex}
    ha-card.app{display:block;padding-top:var(--abh, 60px)}
    ha-card.app .appbar{position:fixed;top:0;left:0;right:0;z-index:5;box-sizing:border-box;background:var(--m-sf);transition:background-color .2s}
  }
  @media (max-width:720px){
    .sk .skz{display:flex}
    .sk .skl{display:none}
    /* In der App steht das Suchfeld in der Leiste oben, an Stelle von Menü und Titel */
    ha-card.app.sucht .appbar > *{visibility:hidden !important}
    ha-card.app .sk{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:12px;right:12px;margin:0;z-index:5}
    ha-card.app .sk .netz:not([hidden]){display:inline-flex}
    ha-card.app .sk + div{padding-top:12px}
  }
  .appbar .abk .knopf.an{background:var(--m-sc);color:var(--m-onsc)}
  .mt > span:not(.sync){display:inline-flex;align-items:center;gap:3px;--mdc-icon-size:14px}
  .mt > span.nt{--mdc-icon-size:15px}
  .tt[tabindex]{border-radius:8px}
  .zw{display:flex;align-items:center;gap:16px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 12px 0 18px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .zw .anz{margin-left:-8px;min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  @media (min-width:721px){
    .zw{min-height:40px;margin:12px 0 4px;padding-left:14px;gap:12px}
    .zw .anz{margin-left:-4px}
  }
  /* Tablet: eingeklappte Navigationsschiene (M3 Expressive, statt Seitenleiste), per Knopf ausklappbar */
  ${fueSchieneCss((w) => `
    ${w}{grid-template-columns:96px minmax(0,1fr)}
  `)}
  /* Menü, Liste und Aufgabe nebeneinander in einem kleineren Fenster: Titel und Knöpfe in eine Zeile, im Eingabefeld nur Symbole */
  @media (min-width:721px){
    .w.knapp.mitdet:not(.schiene) .kopf{gap:4px}
    .w.knapp.mitdet:not(.schiene) .kopf b{font-size:24px;gap:8px}
    .w.knapp.mitdet:not(.schiene) .kopf b .emo{--mdc-icon-size:24px !important;font-size:22px}
    .w.knapp.mitdet:not(.schiene) .kopf .knopf{min-width:32px;padding:0 7px}
    .w.knapp.mitdet:not(.schiene) .add .och:not(.an) > span:not(.ox){display:none}
  }
  /* Neue Liste / Liste bearbeiten: Beschriftung über den Chips, M3-Filterchips, Knöpfe mit Zuständen */
`;
