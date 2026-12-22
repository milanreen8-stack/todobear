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
  .st{font-size:20px}.st.an{color:var(--m-stern)}
  .leer{color:var(--m-onv);padding:36px 0}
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
  @media (max-width:720px){ha-card.nv:not(:has(.haupt > .det))~.meld{bottom:calc(100px + env(safe-area-inset-bottom,0px))}}
  .abl{position:fixed;z-index:9;display:flex;background:color-mix(in srgb,var(--m-sfc) 95%,transparent);pointer-events:none}
  .abl > div{flex:1;margin:14px;border:2.5px dashed var(--m-p);border-radius:22px;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;color:var(--m-p)}
  .abl b{font-size:18px;color:var(--m-on)}
  .abl span{font-size:13px;color:var(--m-onv)}
  .nvor{background:var(--m-sfh);border-radius:20px;padding:14px 16px}
  .mit .pp{border-radius:8px;border-color:var(--m-olv)}
  .mit .pp.an{background:var(--m-sc);border-color:transparent}
  .col{background:var(--m-sfc);border-radius:24px}
  .kc{background:var(--m-sfh);border-radius:16px}
  .nl .nlf{border-radius:32px}
  .nlb{height:40px;border-radius:20px;font-weight:600}
  .nlb.an{background:var(--m-p);color:var(--m-onp)}
  .sk input{background:var(--m-sfh);border:none;border-radius:28px;height:56px;padding:0 20px}
  .nvor{padding:10px 12px;border-radius:14px}
  .nleiste{gap:1px}.nleiste button{width:32px;height:32px;--mdc-icon-size:20px}.nleiste .tr{margin:0 3px}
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
  .add .och .ox{display:inline-flex;align-items:center;margin-left:2px;padding:0;--mdc-icon-size:14px}
  .zw{display:flex;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 12px 0 8px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .zw .anz{min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  @media (min-width:721px){.zw{min-height:40px;margin:12px 0 4px}}
  /* Tablet: eingeklappte Navigationsschiene (M3 Expressive, statt Seitenleiste), per Knopf ausklappbar */
  @media (min-width:721px) and (max-width:1000px){
    .w,.w.mitdet{grid-template-columns:96px minmax(0,1fr)}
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
`;
