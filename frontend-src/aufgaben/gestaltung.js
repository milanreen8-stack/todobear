const FUE_AG_GRUND_CSS = `
  :host{display:block;--sx-c1:color-mix(in srgb,var(--m-p) 65%,var(--m-pc));--sx-c2:#dc7a35;--sx-c1w:rgba(var(--m-rgbp),.28);--sx-gold:#574500;--sx-ongold:#ffe08b;--sx-goldk:#f0c341}
  .w{display:grid}
  .av{width:26px;height:26px;border-radius:50%;color:#fff;font-size:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex:none}
  .sk{display:flex;align-items:center;gap:8px;margin:4px 0 10px}
  .sk input{flex:1;min-width:0;box-sizing:border-box;color:var(--primary-text-color);font:inherit;font-size:16px}
  .sk button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:6px;--mdc-icon-size:22px}
  .fund{display:inline-flex;width:100%;box-sizing:border-box;align-items:center;gap:5px;margin-top:4px;font-size:13px;line-height:18px;color:var(--primary-text-color);--mdc-icon-size:15px}
  .fund ha-icon{flex:none;color:var(--secondary-text-color)}
  .fund .ft{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .fund .ft + span{flex:none;color:var(--secondary-text-color)}
  .tt mark{background:rgba(var(--rgb-primary-color),.35);color:inherit;border-radius:3px;padding:0 1px}
  .sz{font-size:12px;color:var(--secondary-text-color);margin:12px 4px 4px}
  .appban{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:start;margin:4px 0 12px;--mdc-icon-size:24px}
  .appban>ha-icon{color:var(--primary-color);margin-top:2px}
  .appban .abt{display:flex;flex-direction:column;gap:2px;font-size:14px}
  .appban .abt b{font-size:16px}
  .appban .abk{grid-column:1/-1;display:flex;justify-content:flex-end;gap:6px;margin-top:6px}
  .appban .abk button,.appban .abk a{height:34px;padding:0 14px;border-radius:17px;border:none;background:none;color:var(--primary-color);font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
  .nl{max-width:560px}
  .nl .kopf{justify-content:space-between;margin-bottom:12px}
  .nl .nlzu{--mdc-icon-size:20px}
  .nl .nlf{padding:6px 12px;margin-bottom:10px}
  .nl .nlf input{height:40px;font-size:16px}
  .nlh{font-size:14px;color:var(--secondary-text-color);margin:4px 4px 16px}
  .nlk{display:flex;justify-content:flex-end;gap:8px}
  .nlb{border:none;background:none;font:inherit;font-size:14px;cursor:pointer}
  .nlb:disabled{cursor:default}
  .nlk .sp{flex:1}
  .grw{margin:4px 0 14px 4px;font-size:14px;gap:8px}
  .grw .pp{padding:6px 12px;font-size:14px}
  .grw .pp.gneu{border-style:dashed;color:var(--secondary-text-color)}
  .le .mit{margin-bottom:14px}
  .chips{display:none;overflow-x:auto;scrollbar-width:none}
  .chp{flex:none;cursor:pointer;white-space:nowrap}
  .haupt{min-width:0}
  .kopf{display:flex;align-items:center}
  .knopf{font:inherit;border:none;cursor:pointer}
  .knopf.vbk{display:inline-flex;align-items:center;gap:4px;margin-left:auto;--mdc-icon-size:20px}
  .knopf.vbk span{font-size:12px}
  .vkopf{display:flex;align-items:center;gap:8px;margin-bottom:4px}
  .vkopf b{flex:1;display:flex;align-items:center;gap:8px;font-weight:500;font-size:16px;--mdc-icon-size:20px}
  .vkopf b ha-icon{color:var(--amber-color,#ffc107)}
  .vtext{background:none;border:none;color:var(--primary-color);font:inherit;font-size:14px;cursor:pointer;padding:6px 8px;border-radius:8px}
  .vzu{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:18px}
  .vgr{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--secondary-text-color);margin:10px 0 2px;--mdc-icon-size:15px}
  .vz{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--divider-color);transition:opacity .25s,transform .25s}
  .vz:last-child{border-bottom:none}
  .vz.weg{opacity:0;transform:translateX(30px)}
  .vtx{flex:1;min-width:0;display:flex;flex-direction:column}
  .vtx span{font-size:14px}
  .vtx small{font-size:12px;color:var(--secondary-text-color)}
  .vplus{flex:none;border-radius:50%;color:var(--primary-color);cursor:pointer;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
  .vleer{font-size:14px;color:var(--secondary-text-color);padding:4px 0 8px}
  .haupt.voll{padding-bottom:128px}
  .wr{position:relative;overflow:hidden}
  .wr.wartet{opacity:0}
  .griff{color:var(--secondary-text-color);display:flex;align-items:center;justify-content:center;padding:4px 2px 4px 6px;cursor:grab;touch-action:none;user-select:none;align-self:center;--mdc-icon-size:22px}
  @media (pointer:coarse){
    .griff{padding:12px 6px 12px 12px;margin:-12px -6px -12px 0;--mdc-icon-size:24px}
  }
  .wr.zieht,.li.zieht,.chp.zieht{position:relative;z-index:3;box-shadow:var(--m-sch3)}
  .wr.zieht .t{background:rgba(var(--rgb-primary-color),.22);border-color:var(--primary-color)}
  .li.zieht,.chp.zieht{background:rgba(var(--rgb-primary-color),.22)}
  .sortiert{transition:transform .18s ease}
  .li.sort,.chp.sort{touch-action:pan-x pan-y}
  .wbg{position:absolute;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 14px;color:#fff;background:transparent}
  .wbg.rot{background:#dc2626}
  .wbg .wl{opacity:0}
  .wbg.gruen .wl{opacity:1}
  .wd{height:100%;width:96px;border:none;background:transparent;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;opacity:0}
  .wbg.rot .wd{opacity:1}
  .t{box-sizing:border-box;position:relative;display:flex;cursor:pointer;touch-action:pan-y;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent}
  .t.raus{opacity:0;transform:translateX(28px)}
  .t.sel{border-color:var(--primary-color)}
  .cb{border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;margin-top:0;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;transition:background-color .15s,border-color .15s}
  .t > .cb::after{content:'';position:absolute;inset:-10px}
  .t.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
  @keyframes fue-sub-grau{from{color:var(--primary-text-color);text-decoration-color:transparent}}
  .t.tick .tt{animation:fue-ek-grau .2s ease-out}
  @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
  @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
  @media (prefers-reduced-motion: reduce){
    .t,.t.tick .cb,.t.tick .cb path,.t.tick .tt{animation:none;transition:none}
    .t.tick .cb path{stroke-dashoffset:0}
  }
  .t.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
  .t.tick{background:rgba(var(--rgb-green-color,76,175,80),.16);transition:background-color .2s}
  @keyframes fue-ek-pop{0%{transform:scale(.7)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
  .t.ok .tt{text-decoration:line-through;color:var(--secondary-text-color)}
  .tt{flex:1;min-width:0}
  .mt{display:flex;flex-wrap:wrap;align-items:center}
  .mt .vonha{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:12px}
  .mt .lock,.mt .wart,.mt .bereit{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:13px}
  .mt .lock{color:var(--warning-color,#ffb74d)}
  .mt .wart{color:var(--info-color,#64b5f6)}
  .mt .bereit{color:var(--success-color,#66bb6a)}
  .t.gesperrt .cb{border-style:dashed;opacity:.75}
  .hin{display:none;align-items:center;gap:6px;font-size:12px;color:var(--warning-color,#ffb74d);background:rgba(255,183,77,.12);padding:6px 10px;margin:4px 0 2px;--mdc-icon-size:15px}
  .wr.hinw .hin{display:flex}
  .hin button{margin-left:auto;background:none;border:1px solid currentColor;color:inherit;border-radius:8px;padding:3px 8px;font:inherit;font-size:11px;cursor:pointer}
  .rot{color:var(--red-color,#f44336)}
  .st{color:var(--secondary-text-color);line-height:1;cursor:pointer;padding:0 2px}
  .sonne{color:var(--secondary-text-color);line-height:1;cursor:pointer;opacity:0;transition:opacity .15s}
  .t:hover .sonne,.sonne.an{opacity:1}
  .sonne.an{color:var(--primary-color)}
  .weg{color:var(--red-color,#f44336)}
  .kb{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:6px}
  .col{padding:8px;min-height:300px;display:flex;flex-direction:column;gap:6px}
  .col.drop{outline:2px dashed var(--primary-color)}
  .ch{display:flex;justify-content:space-between;font-size:12px;color:var(--secondary-text-color);padding:0 2px 2px}
  .kc{padding:9px;cursor:grab;font-size:14px}
  .mit{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--secondary-text-color);margin:-2px 0 8px 4px}
  .mit .pp{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 3px;border:1px solid var(--divider-color);cursor:pointer;color:var(--primary-text-color);font-size:12px}
  .mit .pp .av{width:20px;height:20px;font-size:11px;opacity:.45}
  .mit .pp.an .av{opacity:1}
  .nvor{border:none;font-size:14px;min-height:7em;cursor:text;line-height:1.4;word-break:break-word;position:relative;white-space:pre-wrap;outline:none;-webkit-user-select:text;user-select:text}
  .nvor.nleer::before{content:attr(data-ph);position:absolute;left:0;top:0;padding:inherit;box-sizing:border-box;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--secondary-text-color);pointer-events:none}
  .nw.ed .nvor{box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}
  .nw .nvor:focus-visible{outline:none}
  .nvor ul,.nvor ol{margin:2px 0;padding-left:22px}
  .nvor li.nck{list-style:none;position:relative;margin-left:-22px;padding-left:22px}
  .nvor li.nck::before{content:'';position:absolute;left:2px;top:calc(.7em - 6px);width:12px;height:12px;border:1.5px solid var(--secondary-text-color);border-radius:3px;box-sizing:border-box;cursor:pointer}
  .nvor li.nck.an::before{background:var(--green-color);border-color:var(--green-color)}
  .nvor a{color:var(--m-p,var(--primary-color));text-underline-offset:2px}
  .nleiste{display:none;margin-top:6px;align-items:center;flex-wrap:wrap}
  .nw.ed .nleiste{display:flex}
  .nleiste button{min-width:0;padding:0;border:none;border-radius:20px;background:transparent;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-radius .2s,background-color .2s}
  .nleiste button.an{background:var(--m-sc,rgba(var(--rgb-primary-color),.15));color:var(--m-onsc,var(--primary-color));border-radius:12px}
  .nleiste .tr{width:1px;height:24px;background:var(--m-olv,var(--divider-color))}
  .nlink{display:flex;gap:6px;align-items:center;margin-top:8px}
  .nlink[hidden]{display:none}
  .nlink .f{flex:1;min-width:0;display:flex;align-items:center;gap:6px;box-sizing:border-box;border-radius:24px;background:var(--m-sfh,var(--secondary-background-color));padding:0 4px 0 14px;color:var(--primary-text-color);--mdc-icon-size:20px;box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}
  .nlink .f.fehl{box-shadow:inset 0 0 0 2px #dc2626}
  .nlink .x,.nlink .auf{width:40px;height:40px;flex:none;border:none;background:none;border-radius:20px;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
  .nlink .auf[hidden]{display:none}
  .nlink .ok{flex:none;padding:0 18px;border:none;border-radius:24px;background:var(--m-p,var(--primary-color));color:var(--m-onp,#fff);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
  .nleiste .nvollk{margin-left:auto}
  .nkopf{display:none}
  .nw.voll{position:fixed;z-index:12;display:flex;flex-direction:column;box-sizing:border-box;margin:0;background:var(--m-sfc,var(--card-background-color,#fff));padding-bottom:env(safe-area-inset-bottom,0px);animation:fue-notiz-voll .18s ease-out}
  .nw.voll.tast{padding-bottom:0}
  @keyframes fue-notiz-voll{from{opacity:0;transform:translateY(12px)}}
  .nw.voll .nkopf{display:flex;flex:none;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top,0px)) 16px 4px 6px}
  .nkopf button{width:48px;height:48px;flex:none;border:none;border-radius:24px;background:none;color:var(--primary-text-color);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;--mdc-icon-size:24px}
  .nkt{min-width:0;flex:1}
  .nkt div{font-size:20px;font-weight:700;line-height:26px;color:var(--primary-text-color)}
  .nkt small{display:block;font-size:13px;line-height:18px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nw.voll .nvor{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;background:transparent;border-radius:0;box-shadow:none;padding:8px 20px 24px;font-size:16px;line-height:1.5}
  .nw.voll .nlink{order:2;margin:0 12px 6px}
  .nw.voll .nleiste{order:3;flex:none;margin:0;padding:6px 8px;gap:2px;flex-wrap:nowrap;overflow-x:auto;justify-content:safe center;border-top:1px solid var(--m-olv,var(--divider-color));scrollbar-width:none}
  .nw.voll .nleiste button{width:40px;height:40px;flex:none;--mdc-icon-size:22px}
  .nw.voll .nleiste .nvollk{display:none}
  @media (min-width:721px){
    .nw.voll{border-radius:28px;box-shadow:var(--m-schatten,0 8px 28px rgba(0,0,0,.22)),0 0 0 100vmax var(--m-scrim,rgba(0,0,0,.32));overflow:hidden;padding-bottom:0}
    .nw.voll .nvor{order:1}
    .nw.voll .nkopf{padding:12px 20px 4px 10px}
    .nw.voll .nleiste{order:0;border-top:none;border-bottom:1px solid var(--m-olv,var(--divider-color));padding:4px 12px 8px}
    .nw.voll .nlink{order:0;margin:8px auto 0;width:min(720px,calc(100% - 40px))}
    .nw.voll .nvor{padding:20px max(24px,calc((100% - 720px) / 2)) 32px}
  }
  @media (max-width:720px){
    ha-card{border:none;box-shadow:none}
    .chips{display:flex}
    .t.sel{border-color:transparent}
    .knopf.bo{display:none}
    ha-card.app .chips,ha-card.nv .chips{display:none}
    ha-card.app .appbar{display:flex}
    ha-card.app .kopf + .datum{margin-top:2px}
  }
  .appbar{display:none;align-items:center;gap:6px}
  .appbar .menuk{border:none;background:none;color:var(--primary-text-color);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px}
  .appbar .abt{font-size:22px;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .appbar .abk{display:flex;align-items:center;gap:6px;padding-right:6px}
  .t{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
  .km-s{position:fixed;inset:0;z-index:40;background:var(--m-scrim,rgba(0,0,0,.32));opacity:0;transition:opacity .18s}
  .km-s.auf{opacity:1}
  .km-z{position:fixed;z-index:41;pointer-events:none;margin:0 !important;transform-origin:50% 50%;transition:transform .2s cubic-bezier(.2,.9,.3,1.2),box-shadow .2s,top .22s cubic-bezier(.2,.9,.3,1);background:var(--m-sfhh,#33353a) !important;border-radius:16px !important;box-shadow:0 0 0 rgba(0,0,0,0)}
  .km-z.auf{transform:scale(1.03);box-shadow:var(--m-sch3)}
  .km::-webkit-scrollbar{display:none}
  .km{scrollbar-width:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;position:fixed;z-index:42;box-sizing:border-box;width:min(320px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;border-radius:20px;padding:6px 0;background:var(--m-sfh,#292a2f);color:var(--m-on,#e3e2e6);box-shadow:var(--m-sch2);opacity:0;transform:scale(.92);transition:opacity .16s,transform .2s cubic-bezier(.2,.9,.3,1.1)}
  .km.auf{opacity:1;transform:none}
  .km .kmc{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px 10px}
  .km .kmc button{flex:none;height:34px;padding:0 10px;border-radius:10px;border:1px solid var(--m-olv,#44474e);background:none;color:var(--m-on,#e3e2e6);font:inherit;font-size:14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .km .kmc button.an{background:var(--m-sc,#3d4758);border-color:transparent;color:var(--m-onsc,#d8e3f8)}
  .km .kmc ha-icon{--mdc-icon-size:16px}
  .km .kml{font-size:12px;font-weight:600;letter-spacing:.3px;color:var(--m-onv,#c4c6d0);padding:6px 16px 0}
  .km .kmt{height:1px;background:var(--m-olv,#44474e);opacity:.6;margin:4px 0}
  .km .kmb{display:flex;align-items:center;gap:14px;width:100%;min-height:48px;padding:0 16px;border:none;background:none;color:inherit;font:inherit;font-size:16px;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .km .kmb:active{background:rgba(255,255,255,.06)}
  .km .kmb ha-icon{--mdc-icon-size:21px;color:var(--m-onv,#c4c6d0);flex:none}
  .km .kmb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .km .kmb .pf{--mdc-icon-size:18px;transition:transform .2s}
  .km .kmb.offen .pf{transform:rotate(90deg)}
  .km .kmb.rot,.km .kmb.rot ha-icon{color:var(--m-err,#ffb4ab)}
  .km .kmu{padding:0 0 4px}
  .km .kmu .kmb{min-height:42px;padding-left:51px;font-size:14px}
  .km .kmu .kmb.akt{color:var(--m-p,#a6c8ff)}
  @media (prefers-reduced-motion:reduce){
    .km,.km-z,.km-s{transition:none}
  }
`;
const FUE_M3_LISTEN = `
  :host{background:var(--m-sf)}
  /* App: die Leiste oben (fest, --abh) steht über dem Polster der Karte; mit ihr zusammen genau eine Bildschirmhöhe, damit
     wenig Inhalt nicht rollt */
  ha-card.app .w{min-height:calc(100vh - var(--abh, 60px))}
  .w{min-height:calc(100vh - var(--header-height, 56px));grid-template-columns:300px minmax(0,1fr);gap:12px;padding:12px;box-sizing:border-box}
  ha-card{overflow:clip;border:none;box-shadow:none;background:var(--m-sf) !important;--wrand:12px}
  /* Eigene Seite (Panel), breit: Titelzeile der Liste und Seitenleiste bleiben beim Scrollen stehen, nur die Liste
     rollt (Milan 21.12.2026). Der Schatten deckt den Rand über der Titelzeile ab, damit dort nichts durchscheint. */
  @media (min-width:721px){
    ha-card.app{--wrand:20px}
    :host([seite]) .haupt > .kopf{position:sticky;top:var(--wrand);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand)) 0 var(--m-sf)}
  }
  .rb{position:fixed;top:0;right:3px;width:4px;z-index:4;pointer-events:none;opacity:0;transition:opacity .3s}
  .rb.an{opacity:1;transition:opacity .12s}
  .rb i{display:block;width:4px;border-radius:2px;background:var(--m-onv);opacity:.55;will-change:transform}
  .w.mitdet{grid-template-columns:300px minmax(0,1fr)}
  .chp.appchip{gap:6px;background:var(--m-pc);color:var(--m-onpc);text-decoration:none;font-weight:600;--mdc-icon-size:18px}
  .appban{background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:16px 18px}
  .appban .abt,.appban .abt b{color:var(--m-onpc)}
  .appban .abk .abi{background:var(--m-p);color:var(--m-onp);border-radius:20px}
  .haupt{padding:20px 20px 28px}
  .kopf{gap:6px;margin-bottom:0;flex-wrap:wrap}
  .kopf b{font-size:45px;line-height:52px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.4px;min-width:0;display:flex;align-items:center;gap:12px;flex:1 1 auto}
  .kopf b .emo{width:auto;--mdc-icon-size:40px !important;margin-right:0 !important;vertical-align:0 !important;color:var(--m-onv);flex:none;font-size:36px;line-height:1}
  .datum{font-size:14px;line-height:20px;color:var(--m-onv);margin:0 0 14px}
  /* über dem Schatten der stehenden Titelzeile (:host([seite]) .haupt > .kopf), der sonst die Zeile verdeckt */
  .datum.vor-kopf{margin:0 0 2px;position:relative;z-index:5}
  .knopf{height:40px;min-width:40px;padding:0 14px;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font-size:14px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;--mdc-icon-size:20px;transition:border-radius .3s var(--m-feder),background-color .2s}
  .knopf:active{border-radius:12px}
  .knopf.vbk.an{outline:none;background:var(--m-p);color:var(--m-onp)}
  .chips{gap:4px;padding:12px 16px 4px}
  .chp{height:36px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;border-radius:8px;background:var(--m-sfh);font-size:14px;font-weight:500}
  .chp.an{outline:none;background:var(--m-p);color:var(--m-onp);border-radius:18px;font-weight:700}
  .vor{background:var(--m-sfc);border-radius:24px;padding:14px 16px 10px;margin:0 0 16px}
  .vz{border-bottom-color:var(--m-olv)}
  .vplus{border:none;background:var(--m-sfh);width:40px;height:40px}
  .add .opt{padding:6px 0 4px;gap:4px}
  .add .och{height:32px;box-sizing:border-box;border-radius:8px;border-color:var(--m-olv);font-size:14px;color:var(--m-onv)}
  .add .och.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc)}
  .add .omen{background:var(--m-sfc);border:none;border-radius:16px;padding:8px 0}
  .wr{margin:1px 0;border-radius:6px}
  .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:24px;border-top-right-radius:24px}
  .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .wbg{inset:0;border-radius:inherit}
  .t{background:var(--m-sfc);border:none;border-radius:inherit;padding:12px 12px 12px 16px;gap:14px;min-height:60px;align-items:center;margin:0}
  .t.sel{background:var(--m-sc)}
  .t.sel .tt{color:var(--m-onsc);font-weight:600}
  .cb{width:26px;height:26px;border-color:var(--m-ol)}
  .tt{font-size:16px;line-height:22px}
  .mt{font-size:12px;line-height:16px;gap:2px 8px;margin-top:3px;color:var(--m-onv)}
  .tg{border-radius:8px;padding:1px 8px;background:var(--m-sc);color:var(--m-onsc);font-size:11px}
  .st{font-size:20px}
  .st.an{color:var(--m-stern)}
  .leer{text-align:center;color:var(--m-onv);padding:36px 0}
  .hin{border-radius:12px}
  @media (min-width:721px){
    .w,.w.mitdet{grid-template-columns:284px minmax(0,1fr)}
    .haupt{padding:14px 16px 24px}
    .kopf b{font-size:32px;line-height:40px;letter-spacing:-.2px}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .datum{font-size:14px;line-height:20px;margin:0 0 10px}
    .knopf{height:34px;min-width:34px;padding:0 12px;font-size:14px;--mdc-icon-size:20px}
    .vor{border-radius:20px;padding:10px 14px 8px;margin:0 0 12px}
    .add .och{height:28px;font-size:12px}
    .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:18px;border-top-right-radius:18px}
    .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:18px;border-bottom-right-radius:18px}
    .t{padding:7px 10px 7px 14px;gap:12px;min-height:46px}
    .cb{width:22px;height:22px}
    .tt{font-size:14px;line-height:20px}
    .mt{font-size:12px;line-height:16px;margin-top:2px}
  }
  @media (min-width:721px){
    ha-card.app .w{padding:20px;gap:16px}
  }
  .az{display:flex;align-items:center;gap:12px;min-height:56px;box-sizing:border-box;padding:6px 4px 6px 8px;background:var(--m-sfh);border-radius:6px;margin-bottom:2px;position:relative;overflow:hidden;cursor:pointer;transition:opacity .2s}
  .az:first-child{border-top-left-radius:18px;border-top-right-radius:18px}
  .az:last-child{border-bottom-left-radius:18px;border-bottom-right-radius:18px;margin-bottom:0}
  .az:focus-visible{outline:2px solid var(--m-p);outline-offset:-2px}
  .az.weg{opacity:.35;pointer-events:none}
  .anhb{position:relative}
  .az .ab{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--m-sc);color:var(--m-onsc);overflow:hidden}
  .az .ab img{width:100%;height:100%;object-fit:cover}
  .az .at{flex:1;min-width:0}
  .az .at b{display:block;font-weight:500;font-size:14px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .az .at span{display:block;font-weight:400;font-size:12px;line-height:16px;color:var(--m-onv)}
  .az .at span.f{color:var(--error-color,#dc2626)}
  .az .ak{flex:none;width:44px;height:44px;border:none;border-radius:50%;background:none;padding:0;display:flex;align-items:center;justify-content:center;color:var(--m-onv);cursor:pointer}
  .az .bal{position:absolute;left:0;bottom:0;height:3px;border-radius:2px;background:var(--m-p);transition:width .2s linear}
  .az.plus .ab{background:none;color:var(--m-p)}
  .az.plus .at b{color:var(--m-p)}
  .az.plus.aus{opacity:.6}
  .meld{position:fixed;z-index:30;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:min(560px,calc(100vw - 32px));padding:14px 20px;border-radius:16px;background:var(--m-on);color:var(--m-sf);font-size:14px;line-height:20px;font-weight:500;box-shadow:var(--m-schatten);pointer-events:none;animation:fue-meld .25s cubic-bezier(.2,0,0,1);transition:opacity .2s}
  .meld.zu{opacity:0}
  @keyframes fue-meld{from{opacity:0;transform:translate(-50%,16px)}}
  @media (max-width:720px){
    ha-card.nv:not(:has(.haupt > .det))~.meld{bottom:calc(100px + env(safe-area-inset-bottom,0px))}
  }
  .abl{position:fixed;z-index:9;display:flex;background:color-mix(in srgb,var(--m-sfc) 95%,transparent);pointer-events:none}
  .abl > div{flex:1;margin:14px;border:2.5px dashed var(--m-p);border-radius:22px;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;color:var(--m-p)}
  .abl b{font-size:18px;color:var(--m-on)}
  .abl span{font-size:13px;color:var(--m-onv)}
  .nvor{background:var(--m-sfh)}
  .mit .pp{border-radius:8px;border-color:var(--m-olv)}
  .mit .pp.an{background:var(--m-sc);border-color:transparent}
  .col{background:var(--m-sfc);border-radius:24px}
  .kc{background:var(--m-sfh);border-radius:16px}
  .nl .nlf{border-radius:32px}
  .nlb{height:40px;border-radius:20px;font-weight:600}
  .nlb.an{background:var(--m-p);color:var(--m-onp)}
  .sk input{background:var(--m-sfh);border:none;border-radius:28px;height:56px;padding:0 20px}
  .nvor{padding:10px 12px;border-radius:14px}
  .nleiste{gap:1px}
  .nleiste button{width:32px;height:32px;--mdc-icon-size:20px}
  .nleiste .tr{margin:0 3px}
  .nlink .f,.nlink .ok{height:40px}
  .netz{display:inline-flex;align-items:center;gap:6px;height:32px;box-sizing:border-box;padding:0 12px 0 10px;border-radius:16px;background:var(--m-sc);color:var(--m-onsc);font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;--mdc-icon-size:18px}
  .netz.off{background:var(--m-tcc);color:var(--m-ontcc)}
  .netz[hidden]{display:none}
  .appbar .netz{margin-left:4px;max-width:calc(100vw - 190px)}
  .appbar .netz span{overflow:hidden;text-overflow:ellipsis}
  .wahlk{width:100%;height:40px;box-sizing:border-box;border:none;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:14px;display:flex;align-items:center;gap:8px;padding:0 8px 0 12px;text-align:left;cursor:pointer;--mdc-icon-size:18px}
  .wahlk .wt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wahlk .emo{width:auto;color:var(--m-onv)}
  .wahlk .wp{color:var(--m-onv);--mdc-icon-size:22px}
  .wahl-s{position:fixed;inset:0;z-index:30;background:var(--m-scrim);animation:fue-m3-schleier .2s ease-out}
  .wahl::-webkit-scrollbar{display:none}
  .wahl{position:fixed;z-index:31;box-sizing:border-box;scrollbar-width:none;background:var(--m-sfc);border-radius:20px;box-shadow:var(--m-schatten);padding:8px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;animation:fue-m3-auf .22s cubic-bezier(.2,.9,.25,1)}
  .wahl.unten{left:0;right:0;bottom:0;max-height:72vh;border-radius:28px 28px 0 0;padding:0 12px calc(16px + env(safe-area-inset-bottom, 0px));animation:fue-m3-blatt .32s cubic-bezier(.2,.9,.25,1)}
  .wgriff{flex:none;width:36px;height:4px;border-radius:2px;background:var(--m-ol);margin:12px auto 10px}
  .wg{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:var(--m-onv);padding:12px 14px 4px;--mdc-icon-size:16px}
  .wg .emo{width:auto;color:var(--m-onv)}
  .wo{flex:none;display:flex;align-items:center;gap:12px;min-height:48px;box-sizing:border-box;padding:0 14px;border:none;border-radius:24px;background:none;color:var(--m-on);font-size:16px;text-align:left;cursor:pointer;--mdc-icon-size:20px}
  .wo:hover{background:rgba(var(--m-rgbon),.08)}
  .wo span{flex:1;min-width:0}
  .wo .emo{width:auto;color:var(--m-onv)}
  .wo.kind{padding-left:30px;min-height:44px;font-size:14px}
  .wo.an{background:var(--m-sc);color:var(--m-onsc);font-weight:600}
  .wo.an .emo,.wo .wh{color:var(--m-onsc)}
  @keyframes fue-m3-auf{from{opacity:0;transform:scale(.96)}}
  .appbar{padding:12px 12px 0 8px}
  .appbar .menuk{width:48px;height:48px}
  .appbar .abk .knopf{background:transparent}
  @media (max-width:720px){
    .w,.w.mitdet{padding:0;gap:0;grid-template-columns:minmax(0,1fr)}
    .haupt{padding:8px 16px 28px}
    .kopf b{font-size:32px;line-height:40px;hyphens:auto;-webkit-hyphens:auto}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .wr:has(.t.sel){border-radius:6px}
    .t.sel{border-radius:inherit}
    @keyframes fue-m3-blatt{from{transform:translateY(100%)}to{transform:none}}
    @keyframes fue-m3-schleier{from{opacity:0}}
    /* Platz unter dem letzten Eintrag: Leiste unten (84 px) plus 24 px Luft, nicht mehr, sonst rollt eine Liste, die
       ganz zu sehen ist (Milan 21.12.2026). Einkauf genauso (:host([leiste]) ha-card) */
    .haupt.voll{padding-bottom:104px}
    ha-card.app .kopf{display:flex}
    ha-card.app .appbar .abt{opacity:0;transition:opacity .2s}
    ha-card.app{display:block;padding-top:var(--abh, 60px)}
    ha-card.app .appbar{position:fixed;top:0;left:0;right:0;z-index:5;box-sizing:border-box;background:var(--m-sf);transition:background-color .2s}
    ha-card.app.gerollt .appbar .abt{opacity:1}
  }
  .appbar .abk .knopf.an{background:var(--m-sc);color:var(--m-onsc)}
  .mt > span:not(.sync){display:inline-flex;align-items:center;gap:3px;--mdc-icon-size:14px}
  .mt > span.nt{--mdc-icon-size:15px}
  .tt[tabindex]{border-radius:8px}
  .sonne{display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin:-4px -4px -4px 0;padding:0;border-radius:16px;--mdc-icon-size:20px;font-size:0}
  .wbg .wl{display:flex;align-items:center;gap:6px;--mdc-icon-size:20px}
  .wbg.gruen{background:var(--m-p);color:var(--m-onp)}
  .wbg{font-size:var(--m-ll)}
  .add .och .ox{font-size:11px;display:inline-flex;align-items:center;margin-left:2px;padding:0;--mdc-icon-size:14px}
  .zw{display:flex;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 12px 0 8px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .zw .anz{min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  @media (min-width:721px){
    .zw{min-height:40px;margin:12px 0 4px}
  }
  /* Tablet: eingeklappte Navigationsschiene (M3 Expressive, statt Seitenleiste), per Knopf ausklappbar */
  @media (min-width:721px) and (max-width:1000px){
    .w,.w.mitdet{grid-template-columns:96px minmax(0,1fr)}
  }
  /* Neue Liste / Liste bearbeiten: Beschriftung über den Chips, M3-Filterchips, Knöpfe mit Zuständen */
  .nl .mit,.nl .grw{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 16px;font-size:var(--m-ll);color:var(--m-onv)}
  .nl .lbl{flex-basis:100%;margin:0 4px;font-size:var(--m-bs);line-height:16px;font-weight:600;color:var(--m-onv)}
  .nl .pp{position:relative;display:inline-flex;align-items:center;gap:8px;height:32px;box-sizing:border-box;padding:0 16px;border-radius:8px;border:1px solid var(--m-olv);background:none;color:var(--m-onv);font-size:var(--m-ll);line-height:20px;font-weight:500;cursor:pointer;--mdc-icon-size:18px}
  .nl .pp::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){
    .nl .pp:hover::before{opacity:.08}
  }
  .nl .pp:is(:focus-visible,:active)::before{opacity:.1}
  .nl .pp::after{content:'';position:absolute;left:0;right:0;top:50%;height:40px;transform:translateY(-50%)}
  .nl .pp > ha-icon{margin-left:-8px}
  .nl .pp .ja,.nl .pp.an .nein{display:none}
  .nl .pp.an .ja{display:inline-flex}
  .nl .pp.an{background:var(--m-sc);color:var(--m-onsc);border-color:transparent}
  .nl .pp.gneu{border-style:solid;color:var(--m-p)}
  .nl .mit:not(.grw) .pp{padding:0 16px 0 4px}
  .nl .mit .pp .av{width:24px;height:24px;font-size:var(--m-lm);opacity:1}
  .nl .nlh{margin:0 4px 16px;font-size:var(--m-bm);line-height:20px;color:var(--m-onv)}
  .nlb{display:inline-flex;align-items:center;gap:8px;padding:0 16px;color:var(--m-p);--mdc-icon-size:18px}
  .nlb.an{padding:0 24px}
  .nlb::after{content:'';position:absolute;left:0;right:0;top:50%;height:48px;transform:translateY(-50%)}
  .nlb:disabled{opacity:1;color:color-mix(in srgb,var(--m-on) 38%,transparent)}
  .nlb.an:disabled{background:color-mix(in srgb,var(--m-on) 12%,transparent)}
  .nlb.rot{color:var(--m-err);padding:0 16px 0 12px}
  .nlb.rot.an{background:#dc2626;color:#fff}
`;
