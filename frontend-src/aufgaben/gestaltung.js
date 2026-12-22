const FUE_M3_LISTEN = `
  :host{background:var(--m-sf)}
  ha-card{background:var(--m-sf) !important}
  .w{min-height:calc(100vh - var(--header-height, 56px))}
  /* App: die Leiste oben (fest, --abh) steht über dem Polster der Karte; mit ihr zusammen genau eine Bildschirmhöhe, damit
     wenig Inhalt nicht rollt */
  ha-card.app .w{min-height:calc(100vh - var(--abh, 60px))}
  .w{grid-template-columns:300px minmax(0,1fr);gap:12px;padding:12px;box-sizing:border-box}
  ha-card{--wrand:12px}
  /* Eigene Seite (Panel), breit: Titelzeile der Liste und Seitenleiste bleiben beim Scrollen stehen, nur die Liste
     rollt (Milan 21.12.2026). Der Schatten deckt den Rand über der Titelzeile ab, damit dort nichts durchscheint. */
  @media (min-width:721px){
    ha-card.app{--wrand:20px}
    :host([seite]) .haupt > .kopf{position:sticky;top:var(--wrand);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand)) 0 var(--m-sf)}
    :host([seite]) ha-card:not(.app) .nav{position:sticky;top:var(--wrand);max-height:calc(100vh - 2 * var(--wrand));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  }
  .rb{position:fixed;top:0;right:3px;width:4px;z-index:4;pointer-events:none;opacity:0;transition:opacity .3s}
  .rb.an{opacity:1;transition:opacity .12s}
  .rb i{display:block;width:4px;border-radius:2px;background:var(--m-onv);opacity:.55;will-change:transform}
  .w.mitdet{grid-template-columns:300px minmax(0,1fr)}
  .nav{background:var(--m-sfl);border-right:none;border-radius:28px;padding:16px 12px;align-self:start;gap:2px}
  .me{font-size:12px;padding:4px 8px 14px;gap:12px}
  .me .av{width:40px;height:40px;border-radius:14px;font-size:16px;font-weight:800}
  .li{min-height:44px;box-sizing:border-box;padding:8px 16px;gap:14px;border-radius:22px;font-size:14px;font-weight:500;line-height:1.25;transition:background-color .25s var(--m-feder)}
  .li>span{flex:1;min-width:0;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .li:hover{background:rgba(var(--m-rgbon),.08)}
  .li.an{background:var(--m-sc);color:var(--m-onsc);font-weight:700}
  .li.an ha-icon,.li.an i{color:var(--m-onsc)}
  .li ha-icon{--mdc-icon-size:22px;color:var(--m-onv)}
  .li i{font-size:12px;font-weight:600;color:var(--m-onv)}
  .trenn{background:var(--m-olv);margin:10px 16px}
  .gh{font-size:12px;font-weight:600;letter-spacing:.1px;text-transform:none;padding:10px 16px 4px;color:var(--m-onv)}
  .ogr{background:var(--m-sfc);border-radius:24px;padding:2px 0 4px;margin:4px 0}
  .ogr.zu{background:transparent}
  .ogr .li:not(.ordner){min-height:40px;font-size:14px}
  .neu{min-height:48px;display:flex;align-items:center;gap:10px;border-radius:24px;padding:0 16px;font-weight:700;color:var(--m-p)}
  .li.neu{background:transparent}
  .appdl{border-top:none;border-radius:20px;padding:10px 16px}
  .nav .ver{margin-top:auto;padding:20px 16px 4px;font-size:11px;line-height:16px;color:var(--m-onv);opacity:.6;user-select:text}
  .chp.appchip{gap:6px;background:var(--m-pc);color:var(--m-onpc);text-decoration:none;font-weight:600;--mdc-icon-size:18px}
  .nav .appdl.appand{display:flex;margin-top:10px;min-height:48px;box-sizing:border-box;background:var(--m-pc);color:var(--m-onpc);border-radius:24px;padding:0 16px;gap:12px;font-size:14px;font-weight:600;--mdc-icon-size:20px}
  .appban{background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:16px 18px}
  .appban .abt,.appban .abt b{color:var(--m-onpc)}
  .appban .abk .abi{background:var(--m-p);color:var(--m-onp);border-radius:20px}
  .haupt{padding:20px 20px 28px}
  .kopf{gap:6px;margin-bottom:0;flex-wrap:wrap}
  .kopf b{font-size:45px;line-height:52px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.4px;min-width:0}
  .kopf b{display:flex;align-items:center;gap:12px;flex:1 1 auto}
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
  .fort{background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:18px 20px 16px;margin:16px 0 18px;display:flex;flex-direction:column;gap:12px}
  .fort .fz{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
  .fort b{font-size:22px;line-height:28px;font-weight:700;font-variation-settings:'wdth' 112}
  .fort .fz span{font-size:12px;color:var(--m-p)}
  .fort{position:relative}
  .fort .flut{position:absolute;inset:0;border-radius:inherit;background:var(--m-p);opacity:0;pointer-events:none}
  .fort .fz,.fort .wl{position:relative}
  .fort b{display:block;min-width:0;position:relative}
  .fort .fz .alt{position:absolute;pointer-events:none}
  .fort .fz b span{display:inline-block;transform-origin:0 60%;white-space:nowrap;font-size:inherit;color:inherit}
  .fort .fz .rest{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;position:relative}
  .fort .ziel-ic{display:none;--mdc-icon-size:18px;color:var(--m-p)}
  .fort.fin .ziel-ic{display:inline-flex}
  .fort .wl{height:20px}
  .fort .wl svg{display:block;width:100%;height:20px;overflow:visible}
  .fort .wl svg .ak,.fort .wl svg .pp{stroke:var(--m-p);stroke-width:5;transition:stroke .4s ease-in-out}
  .fort .wl svg .tr{stroke:rgba(var(--m-rgbp),.28);stroke-width:5}
  .fort .funken{position:absolute;inset:0;pointer-events:none}
  .fort .funken i{position:absolute;display:block}
  .fort b,.fort .fz .rest,.fort .fz .rest span,.fort .ziel-ic{transition:color .4s ease-in-out}
  .fort.voll b,.fort.voll .fz .rest,.fort.voll .fz .rest span,.fort.voll .ziel-ic{color:var(--m-onp)}
  .fort.voll .wl svg .ak,.fort.voll .wl svg .pp{stroke:var(--m-onp)}
  .fort.voll b,.fort.voll .fz .rest,.fort.voll .fz .rest span,.fort.voll .ziel-ic,.fort.voll .wl svg .ak,.fort.voll .wl svg .pp{transition-delay:.3s}
  .vor{background:var(--m-sfc);border-radius:24px;padding:14px 16px 10px;margin:0 0 16px}
  .vz{border-bottom-color:var(--m-olv)}
  .vplus{border:none;background:var(--m-sfh);width:40px;height:40px}
  .add{background:var(--m-sfh) !important;border:none !important;border-radius:24px !important;min-height:64px;box-sizing:border-box;padding:8px 8px 8px 22px !important;box-shadow:none !important;margin-bottom:18px}
  .add:focus-within{outline:2px solid var(--m-p)}
  .add input{font-size:16px !important}
  .add > button,.add button:last-of-type{background:var(--m-tc);color:var(--m-ontc);border-radius:16px;height:48px;min-width:48px;font-weight:500}
  .add .opt{padding:6px 0 4px;gap:4px}
  .add .och{height:32px;box-sizing:border-box;border-radius:8px;border-color:var(--m-olv);font-size:14px;color:var(--m-onv)}
  .add .och.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc)}
  .add .omen{background:var(--m-sfc);border:none;border-radius:16px;padding:8px 0}
  .add.unten{box-shadow:var(--m-schatten) !important}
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
  .st{font-size:20px}.st.an{color:var(--m-stern)}
  .leer{color:var(--m-onv);padding:36px 0}
  .hin{border-radius:12px}
  .w > .det{top:calc(var(--header-height, 56px) + 12px);right:12px;bottom:12px;background:var(--m-sfc);border-left:none;border-radius:28px;box-shadow:var(--m-schatten);padding:20px 22px 24px}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 28px)}
  .w.ueber.mitdet > .haupt{padding-right:16px}
  .w.ueber > .det{left:calc(var(--detl, 220px) + 4px)}
  .me{position:relative}
  .me .av.einstk{cursor:pointer}
  .einst{position:absolute;left:0;right:0;top:52px;z-index:30;background:var(--m-sfh);color:var(--m-on);border-radius:16px;box-shadow:var(--m-schatten);padding:10px 14px 12px}
  .einst .eh{font-size:12px;font-weight:600;color:var(--m-onv);margin-bottom:6px}
  .einst .ez{display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:14px;min-height:36px;cursor:pointer}
  .einst input{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:44px;height:26px;border-radius:13px;background:var(--m-sfh);border:2px solid var(--m-ol);box-sizing:border-box;position:relative;cursor:pointer;transition:background-color .2s,border-color .2s}
  .einst input::after{content:'';position:absolute;left:4px;top:50%;width:14px;height:14px;margin-top:-7px;border-radius:50%;background:var(--m-ol);transition:left .2s var(--m-feder),width .2s,height .2s,margin .2s,background-color .2s}
  .einst input:checked{background:var(--m-p);border-color:var(--m-p)}
  .einst input:checked::after{left:20px;width:18px;height:18px;margin-top:-9px;background:var(--m-onp)}
  .einst input:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  @media (min-width:721px){
    .w,.w.mitdet{grid-template-columns:284px minmax(0,1fr)}
    .nav{padding:12px 10px}
    .me{padding:2px 6px 10px;gap:10px}
    .me .av{width:34px;height:34px;border-radius:12px;font-size:16px}
    .einst{top:44px}
    .li{min-height:38px;padding:7px 14px;gap:12px;font-size:14px;border-radius:19px}
    .li ha-icon{--mdc-icon-size:20px}
    .li i{font-size:12px}
    .trenn{margin:8px 14px}
    .neu{min-height:40px;padding:0 14px;font-size:14px}
    .haupt{padding:14px 16px 24px}
    .kopf b{font-size:32px;line-height:40px;letter-spacing:-.2px}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .datum{font-size:14px;line-height:20px;margin:0 0 10px}
    .knopf{height:34px;min-width:34px;padding:0 12px;font-size:14px;--mdc-icon-size:20px}
    .fort{border-radius:20px;padding:12px 16px 12px;margin:12px 0 12px;gap:8px}
    .fort b{font-size:16px;line-height:24px}
    .fort .fz span{font-size:12px}
    .vor{border-radius:20px;padding:10px 14px 8px;margin:0 0 12px}
    .add{min-height:50px;padding:5px 5px 5px 18px !important;border-radius:18px !important;margin-bottom:12px}
    .add > button,.add button:last-of-type{height:40px;min-width:40px;border-radius:13px;--mdc-icon-size:22px}
    .add .och{height:28px;font-size:12px}
    .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:18px;border-top-right-radius:18px}
    .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:18px;border-bottom-right-radius:18px}
    .t{padding:7px 10px 7px 14px;gap:12px;min-height:46px}
    .cb{width:22px;height:22px}
    .tt{font-size:14px;line-height:20px}
    .mt{font-size:12px;line-height:16px;margin-top:2px}
    .w > .det{padding:16px 18px 20px}
    .det .dzu{width:38px;height:38px;top:12px;right:12px}
    .dkopf{margin:2px 46px 12px 0}
    .dl{margin:14px 0 6px}
    .det input,.det textarea,.det select{font-size:14px;padding:9px 12px !important;border-radius:14px}
    .det select{height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
    .sub{padding:6px 0;font-size:14px}
    .sub .cb{width:20px;height:20px}
    .tk{height:40px}
    .dfuss{margin-top:14px}
  }
  @media (min-width:721px){
    ha-card.app .w{padding:20px;gap:16px}
    ha-card.app .nav{position:sticky;top:20px;height:calc(100vh - 40px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
    ha-card.app .w > .det{top:20px;right:20px;bottom:20px}
    ha-card.app .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 36px)}
    ha-card.app .det .dgriff{top:20px;bottom:20px;right:calc(var(--detb, 340px) + 16px)}
  }
  .dhandle{display:none}
  .det .dgriff{top:calc(var(--header-height, 56px) + 12px);bottom:12px;right:calc(var(--detb, 340px) + 8px)}
  .det .dzu{background:var(--m-sfh);width:44px;height:44px;top:16px;right:16px}
  .det input,.det textarea,.det select{background:var(--m-sfh);border:none !important;border-radius:16px;padding:12px 14px !important;font-size:14px}
  .det input:focus,.det textarea:focus,.det select:focus{outline:2px solid var(--m-p)}
  .det .dkopf .titel,.det .dkopf .titel:focus{outline:none;border-radius:0;box-shadow:none;transition:box-shadow .15s}
  .det .dkopf .titel:focus{box-shadow:inset 0 -2px 0 var(--m-p)}
  .det select{background-position:calc(100% - 18px) 21px,calc(100% - 13px) 21px;height:48px}
  .dkopf{margin:4px 54px 16px 0;gap:12px;align-items:flex-start}
  .dkopf > .cb{flex:none;margin-top:6px}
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
  @media (max-width:720px){ha-card.nv:not(:has(.haupt > .det))~.meld{bottom:calc(100px + env(safe-area-inset-bottom,0px))}}
  .abl{position:fixed;z-index:9;display:flex;background:color-mix(in srgb,var(--m-sfc) 95%,transparent);pointer-events:none}
  .abl > div{flex:1;margin:14px;border:2.5px dashed var(--m-p);border-radius:22px;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;color:var(--m-p)}
  .abl b{font-size:18px;color:var(--m-on)}
  .abl span{font-size:13px;color:var(--m-onv)}
  .det .dkopf .titel{flex:1 1 auto;min-width:0;width:auto;margin-right:0;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 106;background:transparent !important;padding:4px 2px !important;display:block;resize:none;field-sizing:content;max-height:92px;overflow-y:auto;overflow-wrap:anywhere;scrollbar-width:none}
  .dl{font-size:14px;font-weight:700;color:var(--m-on);margin:20px 0 8px}
  .sbox{background:transparent;padding:0}
  .sub{border-bottom:none;padding:8px 0;font-size:14px}
  .sub .cb{width:22px;height:22px}
  .sub.neu{color:var(--m-p);font-weight:600}
  .tgl{gap:4px;margin-top:16px}
  .tk{border:none;background:var(--m-sfh);height:48px;border-radius:8px;font-weight:500;transition:border-radius .3s var(--m-feder),background-color .2s}
  .tgl .tk:nth-child(odd){border-radius:24px 8px 8px 24px}
  .tgl .tk:nth-child(even){border-radius:8px 24px 24px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:24px}
  .tk.sonnig.an,.tk.wichtig.an{background:var(--m-p);color:var(--m-onp);border:none}
  .tk.sonnig.an ha-icon,.tk.wichtig.an ha-icon{color:var(--m-onp)}
  .tgc{border-radius:8px;background:var(--m-sc);color:var(--m-onsc)}
  .nvor{background:var(--m-sfh);border-radius:20px;padding:14px 16px}
  .dfuss{border-top:none;margin-top:20px;padding-top:0}
  .eweg{border-radius:20px}
  .mit .pp{border-radius:8px;border-color:var(--m-olv)}
  .mit .pp.an{background:var(--m-sc);border-color:transparent}
  .col{background:var(--m-sfc);border-radius:24px}
  .kc{background:var(--m-sfh);border-radius:16px}
  .nl .nlf{border-radius:32px}
  .nlb{height:40px;border-radius:20px;font-weight:600}
  .nlb.an{background:var(--m-p);color:var(--m-onp)}
  .sk input{background:var(--m-sfh);border:none;border-radius:28px;height:56px;padding:0 20px}
  .dl{font-size:12px;font-weight:600;color:var(--m-onv);margin:12px 0 5px}
  .det input,.det textarea,.det select{padding:8px 12px !important;font-size:14px;border-radius:12px}
  .det select{height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
  .tk{height:40px}
  .tgl{margin-top:10px}
  .tgl .tk:nth-child(odd){border-radius:20px 8px 8px 20px}
  .tgl .tk:nth-child(even){border-radius:8px 20px 20px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:20px}
  .sub{padding:5px 0}
  .nvor{padding:10px 12px;border-radius:14px}
  .nleiste{gap:1px}.nleiste button{width:32px;height:32px;--mdc-icon-size:20px}.nleiste .tr{margin:0 3px}
  .nlink .f,.nlink .ok{height:40px}
  .dfuss{margin-top:12px}
  .netz{display:inline-flex;align-items:center;gap:6px;height:32px;box-sizing:border-box;padding:0 12px 0 10px;border-radius:16px;background:var(--m-sc);color:var(--m-onsc);font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;--mdc-icon-size:18px}
  .netz.off{background:var(--m-tcc);color:var(--m-ontcc)}
  .netz[hidden]{display:none}
  .me .netz{margin-left:auto;max-width:190px}
  .me .knopf.stk{margin-left:auto;flex:none;width:40px;height:40px;min-width:40px;padding:0;border:0;border-radius:20px;background:var(--m-sfh);color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px}
  .me .netz:not([hidden])+.knopf.stk{margin-left:8px}
  .me .knopf.stk:active{border-radius:12px}
  .me .knopf.stk.an{background:var(--m-sc);color:var(--m-onsc)}
  .appbar .netz{margin-left:4px;max-width:calc(100vw - 190px)}
  .appbar .netz span{overflow:hidden;text-overflow:ellipsis}
  .det select.versteckt{display:none}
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
  .schleier{background:var(--m-scrim)}
  .leiste{display:none}
  @media (max-width:720px){
    ha-card.nv .leiste{display:flex;justify-content:center;position:fixed;left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px));z-index:6;gap:12px;align-items:center}
    ha-card.nv .leiste{transition:transform .38s cubic-bezier(.2,0,0,1) .1s,opacity .28s .1s}
    ha-card.nv.eingeben .leiste,ha-card.nv.menu .leiste{transform:translate3d(0,calc(100% + 48px),0);opacity:0;pointer-events:none;transition:transform .24s cubic-bezier(.3,0,.8,.15),opacity .18s}
    ha-card.nv .add.unten{transition:opacity .24s,transform .28s cubic-bezier(.2,0,0,1)}
    ha-card.nv:not(.eingeben) .add.unten{opacity:0;transform:translate3d(0,18px,0) scale(.97);pointer-events:none;transition:opacity .18s,transform .22s}
    ha-card.nv .add.unten.tw{opacity:0 !important;transform:translate3d(0,18px,0) scale(.97) !important;transition:none !important}
    .lp{flex:0 1 auto;min-width:0;height:64px;box-sizing:border-box;border-radius:32px;background:var(--m-sfh);display:flex;align-items:center;gap:4px;padding:0 8px;box-shadow:var(--m-schatten)}
    .lb{height:48px;min-width:48px;flex:none;border:none;border-radius:24px;background:none;color:var(--m-onv);display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:0 12px;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px;transition:background-color .25s,color .25s;-webkit-tap-highlight-color:transparent}
    .lb.an{background:var(--m-sc);color:var(--m-onsc);padding:0 16px 0 12px;--mdc-icon-size:22px;min-width:0}
    .lb ha-icon,.lb span{flex:none}
    .lb:not(.an,.geht) span{display:none}
    .lb span{max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .fab{flex:none;width:64px;height:64px;border:none;border-radius:20px;background:var(--m-tc);color:var(--m-ontc);display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:28px;box-shadow:var(--m-schatten);transition:border-radius .3s var(--m-feder)}
    .fab:active{border-radius:32px}
    .w,.w.mitdet{padding:0;gap:0;grid-template-columns:minmax(0,1fr)}
    .w > .det{position:static;width:auto;max-width:none;box-shadow:none;border-radius:0;background:transparent;padding:14px 16px}
    .w.mitdet > .haupt{padding-right:16px}
    .haupt{padding:8px 16px 28px}
    .kopf b{font-size:32px;line-height:40px;hyphens:auto;-webkit-hyphens:auto}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .wr:has(.t.sel){border-radius:6px}
    .t.sel{border-radius:inherit}
    .haupt > .det{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-height:calc(100% - 64px - env(safe-area-inset-top, 0px));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;z-index:21;margin:0;background:var(--m-sfc);border:none;border-radius:28px 28px 0 0;padding:10px 20px calc(24px + env(safe-area-inset-bottom, 0px));box-shadow:var(--m-sch2);animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1)}
    .haupt > .det{padding-top:0}
    .haupt > .det::-webkit-scrollbar{display:none}
    .haupt > .det .dhandle{display:flex;justify-content:center;align-items:flex-start;padding-top:12px;box-sizing:border-box;position:sticky;top:0;z-index:2;height:54px;margin:0 -20px 0;background:var(--m-sfc);touch-action:none;cursor:grab}
    .haupt > .det .dhandle::after{content:'';width:36px;height:4px;border-radius:2px;background:var(--m-ol)}
    .haupt > .det .dkopf{display:flex !important;margin:0 56px 12px 0}
    .haupt > .det .dzu{display:flex !important;position:absolute;top:56px;right:16px;z-index:3}
    .haupt:has(> .det)::after{content:'';position:fixed;inset:0;background:var(--m-scrim);opacity:calc(1 - var(--zug, 0));z-index:20;animation:fue-m3-schleier .25s ease-out;transition:opacity var(--zugms, 0ms) var(--zugkurve, linear)}
    ha-card:has(.haupt > .det:not(.zu)) .add.unten{display:none}
    ha-card.nv .leiste{transition:transform .4s cubic-bezier(.2,0,0,1),opacity .3s}
    ha-card.nv:has(.haupt > .det) .leiste{transform:translate3d(0,calc(100% + 48px),0);opacity:0;pointer-events:none;transition:none}
    ha-card.nv:has(.haupt > .det.zu) .leiste{transform:none;opacity:1;transition:transform .4s cubic-bezier(.2,0,0,1) .06s,opacity .25s .06s}
    @keyframes fue-m3-blatt{from{transform:translateY(100%)}to{transform:none}}
    @keyframes fue-m3-schleier{from{opacity:0}}
    @media (prefers-reduced-motion: reduce){.haupt > .det,.haupt:has(> .det)::after{animation:none}}
    .add.unten{left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px))}
    /* Platz unter dem letzten Eintrag: Leiste unten (84 px) plus 24 px Luft, nicht mehr, sonst rollt eine Liste, die
       ganz zu sehen ist (Milan 21.12.2026). Einkauf genauso (:host([leiste]) ha-card) */
    .haupt.voll{padding-bottom:104px}
    ha-card.app .kopf{display:flex}
    ha-card.app .appbar .abt{opacity:0;transition:opacity .2s}
    ha-card.app{display:block;padding-top:var(--abh, 60px)}
    ha-card.app .appbar{position:fixed;top:0;left:0;right:0;z-index:5;box-sizing:border-box;background:var(--m-sf);transition:background-color .2s}
    ha-card.app.gerollt .appbar .abt{opacity:1}
    ha-card.nv .nav{background:var(--m-sfl);border-radius:0 28px 28px 0;padding:calc(env(safe-area-inset-top) + 16px) 12px 20px;align-self:stretch;height:auto}
    ha-card.nv .nav .li{padding-top:8px;padding-bottom:8px}
  }
  .rk{display:none}
  .appbar .abk .knopf.an{background:var(--m-sc);color:var(--m-onsc)}
  .add > button,.add button:last-of-type{display:flex;align-items:center;justify-content:center;--mdc-icon-size:26px}
  .mt > span:not(.sync){display:inline-flex;align-items:center;gap:3px;--mdc-icon-size:14px}
  .mt > span.nt{--mdc-icon-size:15px}
  .tt[tabindex]{border-radius:8px}
  .sonne{display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin:-4px -4px -4px 0;padding:0;border-radius:16px;--mdc-icon-size:20px;font-size:0}
  .wbg .wl{display:flex;align-items:center;gap:6px;--mdc-icon-size:20px}
  .wbg.gruen{background:var(--m-p);color:var(--m-onp)}
  .wbg{font-size:var(--m-ll)}
  .add .och .ox{display:inline-flex;align-items:center;margin-left:2px;padding:0;--mdc-icon-size:14px}
  .zw{display:flex;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 12px 0 8px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .zw .anz{min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  @media (min-width:721px){.zw{min-height:40px;margin:12px 0 4px}}
  /* Tablet: eingeklappte Navigationsschiene (M3 Expressive, statt Seitenleiste), per Knopf ausklappbar */
  @media (min-width:721px) and (max-width:1000px){
    .w,.w.mitdet{grid-template-columns:96px minmax(0,1fr)}
    .rk{display:flex;align-items:center;justify-content:center;flex:none;width:56px;height:56px;margin:0 0 4px;padding:0;border:none;border-radius:16px;background:none;color:var(--m-onv);cursor:pointer;--mdc-icon-size:24px}
    .w.breit .rk{margin-left:4px}
    .w:not(.breit) .nav{padding:8px 4px;align-items:center;gap:4px;border-radius:24px}
    .w:not(.breit) .me{flex-direction:column;padding:4px 0 8px;gap:6px}
    .w:not(.breit) .me .met,.w:not(.breit) .me .netz span{display:none}
    .w:not(.breit) .me .netz{padding:0 7px;max-width:none}
    .w:not(.breit) .me .knopf.stk{margin-left:0}
    .w:not(.breit) .einst{right:auto;width:280px}
    .w:not(.breit) .li{flex-direction:column;justify-content:center;gap:4px;width:84px;min-height:56px;padding:4px 0;border-radius:16px;background:none !important;color:var(--m-onv);font-size:var(--m-lm);font-weight:500;text-align:center}
    .w:not(.breit) .li::before{display:none}
    .w:not(.breit) .li > :first-child{flex:none;box-sizing:content-box;width:24px;height:24px;padding:4px 16px;border-radius:16px;--mdc-icon-size:24px;display:flex;align-items:center;justify-content:center;font-size:20px;transition:background-color .2s}
    .w:not(.breit) .li:hover > :first-child{background:rgba(var(--m-rgbon),.08)}
    .w:not(.breit) .li.an > :first-child{background:var(--m-sc);color:var(--m-onsc)}
    .w:not(.breit) .li.an{color:var(--m-on);font-weight:700}
    .w:not(.breit) .li > span{display:block;flex:none;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;-webkit-line-clamp:none}
    .w:not(.breit) .li > i,.w:not(.breit) .li .mini,.w:not(.breit) .gh,.w:not(.breit) .appdl,.w:not(.breit) .ordner .omk,.w:not(.breit) .ordner .pf,.w:not(.breit) .li .ng{display:none}
    .w:not(.breit) .trenn{width:56px;margin:6px auto}
    .w:not(.breit) .nav .ver{width:84px;padding:16px 0 4px;text-align:center;font-size:10px;line-height:14px}
    .w:not(.breit) .ogr{background:none;padding:0;margin:0;display:flex;flex-direction:column;align-items:center}
    .w:not(.breit) .okids{display:flex;flex-direction:column;align-items:center}
    .w.breit .nav{z-index:21;width:284px;box-sizing:border-box;box-shadow:var(--m-sch3)}
    ha-card:not(.app) .w.breit .nav{position:relative}
    .w.breit ~ .schleier{opacity:1;visibility:visible;transition:opacity .3s cubic-bezier(.2,0,0,1)}
  }
  /* Neue Liste / Liste bearbeiten: Beschriftung über den Chips, M3-Filterchips, Knöpfe mit Zuständen */
  .nl .mit,.nl .grw{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 16px;font-size:var(--m-ll);color:var(--m-onv)}
  .nl .lbl{flex-basis:100%;margin:0 4px;font-size:var(--m-bs);line-height:16px;font-weight:600;color:var(--m-onv)}
  .nl .pp{position:relative;display:inline-flex;align-items:center;gap:8px;height:32px;box-sizing:border-box;padding:0 16px;border-radius:8px;border:1px solid var(--m-olv);background:none;color:var(--m-onv);font-size:var(--m-ll);line-height:20px;font-weight:500;cursor:pointer;--mdc-icon-size:18px}
  .nl .pp::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){.nl .pp:hover::before{opacity:.08}}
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
  .ogr .omen{background:var(--m-sfc);border:none;border-radius:16px;box-shadow:var(--m-sch2);padding:8px 0}
  .ogr .omen button{min-height:48px;padding:0 16px;gap:12px;color:var(--m-on);--mdc-icon-size:20px}
  @media (hover:hover){.ogr .omen button:hover{background:color-mix(in srgb,var(--m-on) 8%,transparent)}}
  .ogr .omen button.rot{color:var(--m-err)}
  :is(.ogr,.add) .omen button.rot.sicher,:is(.ogr,.add) .omen button.rot.sicher ha-icon{background:#dc2626;color:#fff}
`;
