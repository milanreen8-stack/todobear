const FUE_EK_GRUND_CSS = `
  ha-card{padding:12px 12px 14px}
  :host([eingebettet]) ha-card{padding:0;background:transparent;border:none;box-shadow:none}
  .knopf{font:inherit;border:none;cursor:pointer}
  .hint{color:var(--secondary-text-color);font-size:var(--m-bs);padding:4px 8px 10px}
  .fil .av.an{opacity:1}
  .wbg{position:absolute;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 16px;color:#fff;background:transparent;inset:0;border-radius:inherit;font-size:var(--m-ll)}
  .wr > .it{position:relative;margin:0;touch-action:pan-y;border-radius:inherit}
  .it{display:flex;align-items:center;cursor:pointer;user-select:none;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent;background:var(--m-sfc);border-left:none;border-radius:inherit;margin:0;min-height:60px;box-sizing:border-box;padding:12px 12px 12px 16px;gap:14px;font-size:var(--m-bl);line-height:22px}
  .it:active{transform:scale(.985)}
  .lkopf{display:flex;align-items:center;gap:12px;padding:2px 4px 6px;width:100%}
  .lkopf select{appearance:none;-webkit-appearance:none;font:inherit;color:var(--primary-text-color);background:transparent;border:none;padding:4px 26px 4px 0;cursor:pointer;outline:none;min-width:0;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 12px) 55%,calc(100% - 6px) 55%;background-size:6px 6px;background-repeat:no-repeat}
  .lkopf select option{font-size:16px;background:var(--card-background-color)}
  .lkopf span{margin-left:auto;color:var(--secondary-text-color);white-space:nowrap}
  .it.tick{background:rgba(var(--rgb-green-color,76,175,80),.16)}
  .it.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
  .it.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
  .it.tick .nm{animation:fue-ek-grau .2s ease-out}
  .it.raus{opacity:0;transform:translateX(28px)}
  @media (prefers-reduced-motion: reduce){
    .it,.it.tick .cb,.it.tick .cb path,.it.tick .nm{animation:none;transition:none}
    .it.tick .cb path{stroke-dashoffset:0}
  }
  .it.dr{border-left-color:var(--red-color,#f44336)}
  .cb::after{content:'';position:absolute;inset:-10px}
  .it.ok .nm{text-decoration:line-through;color:var(--secondary-text-color)}
  .nm{flex:1;min-width:0;line-height:1.25}
  .av{width:24px;height:24px;border-radius:50%;font-size:11px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;color:#fff;flex:none}
  .wr.auf{border-radius:13px 13px 0 0;border-bottom-left-radius:0 !important;border-bottom-right-radius:0 !important;margin-bottom:0}
  .ed textarea.notiz{box-sizing:border-box;width:100%;background:var(--m-sfh,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-radius:14px;font:inherit;font-size:15px;line-height:20px;padding:10px 12px;outline:none;resize:vertical}
  .ed textarea.notiz:focus{outline:2px solid var(--m-p,var(--primary-color))}
  .nrow{display:grid;grid-template-columns:1fr 84px;gap:8px}
  .ed input,.ed select{box-sizing:border-box;width:100%;min-width:0;color:var(--primary-text-color);font:inherit;outline:none}
  .ed select{appearance:none;-webkit-appearance:none;cursor:pointer}
  .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
  .fd{display:block}
  .fd > span,.ft{display:block;margin:8px 0 5px}
  .fuer .ft{margin:0 4px 0 0}
  .pa.an{opacity:1;border-color:var(--primary-text-color)}
  /* „Sicher?“ klappt über „Dringend“ auf: Die Zeile bricht nicht um, darunter verrutscht nichts */
  .fende{position:relative;display:flex;margin-left:auto;padding-right:48px}
  .fende .eweg.eweg{position:absolute;right:0;top:0}
  .fende .fl{transition:opacity .15s}
  .fende:has(.eweg.sicher) .fl{opacity:0;pointer-events:none}
  .fl{display:inline-flex;align-items:center;gap:5px;font:inherit;border:1px solid var(--divider-color);background:none;cursor:pointer}
  .eweg{padding:0;border:none;background:none;color:var(--red-color,#f44336);display:flex;align-items:center;justify-content:center;cursor:pointer;font:inherit;transition:background-color .15s,color .15s,padding .22s cubic-bezier(.2,.8,.2,1)}
  .eweg .sk{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-weight:600;transition:max-width .22s cubic-bezier(.2,.8,.2,1),opacity .15s,margin .22s;font-size:var(--m-ll)}
  .eweg.sicher{background:#dc2626;color:#fff;padding:0 12px 0 9px}
  .eweg.sicher .sk{max-width:80px;opacity:1;margin-left:5px}
  .chip{font:inherit;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);cursor:pointer}
  .chip.weg{color:var(--red-color,#f44336)}
  .leer{text-align:center;padding:26px 0}
  .wagen{display:flex;justify-content:space-between;margin:12px 0 0;padding:9px 12px;border-radius:12px;background:var(--secondary-background-color);font-size:12px;color:var(--secondary-text-color);cursor:pointer}
  .wagen button{font:inherit;font-size:12px;background:none;border:none;color:var(--primary-color);cursor:pointer}
  .led .zz b{flex:1;font-weight:500}
  .led .ld{padding:0 12px 12px 30px}
  .led input{box-sizing:border-box;width:100%;color:var(--primary-text-color);font:inherit}
  .led .chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
  .led .chips input{width:120px}
  .led .ab span.t{flex:1}
  .led .ab .x,.led .chip .x{cursor:pointer;color:var(--secondary-text-color)}
  .led .zieht{opacity:.6;outline:2px dashed var(--primary-color);outline-offset:-2px}
  .led .hint{padding:2px 4px 8px}
  .led .unten{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  @media (max-width:720px){
    :host([eingebettet]) ha-card{padding-bottom:86px;background:transparent;border:none;box-shadow:none}
    :host([eingebettet]) .eingabe .hint{display:none}
  }
  .stk{display:flex;align-items:center;justify-content:center;gap:6px;margin:10px 0 0;cursor:pointer}
  .st{container-type:inline-size;margin-top:10px}
  .st .k{display:flex;align-items:center;gap:6px;margin-bottom:6px}
  .st .k b{flex:1;font-weight:500;white-space:nowrap}
  .st .k .knopf{flex:none}
  .st .nav span{min-width:140px;text-align:center;white-space:nowrap}
  .st .nav button:disabled{opacity:.25;cursor:default}
  .st .m{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:6px}
  .st .m span{display:block;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @container (min-width:520px){
    .st .m{grid-template-columns:repeat(4,minmax(0,1fr))}
  }
  .st .h{color:var(--secondary-text-color);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.04em}
  .st .bars{display:flex;align-items:flex-end;gap:4px;height:112px;padding-top:16px;box-sizing:border-box}
  .st .bars div{flex:1;min-height:2px;position:relative;cursor:pointer}
  .st .bars div i{position:absolute;top:-15px;left:0;right:0;text-align:center;font-style:normal;color:var(--secondary-text-color)}
  .st .lbl{display:flex;gap:4px;color:var(--secondary-text-color);margin-top:3px}
  .st .lbl span{flex:1;text-align:center}
  .st .hb span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word;hyphens:auto}
  .st .hb i{display:block;height:10px;border-radius:5px;min-width:3px;transition:width .4s ease}
  .st .hb em{min-width:28px;font-style:normal;color:var(--secondary-text-color);text-align:right;font-size:12px}
  .st .sp{display:grid;grid-template-columns:minmax(0,1fr);gap:0 24px}
  .st .sp > div{min-width:0}
  @container (min-width:640px){
    .st .sp{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  }
`;
const FUE_M3_EINKAUF = `
  .add{margin-bottom:4px}
  @media (max-width:720px){
    .add input{height:42px}
  }
  :host(:not([eingebettet])) ha-card{background:var(--fue-k-bg,var(--m-sfl));border-radius:var(--fue-k-r,24px);border:var(--fue-k-bw,1px) solid var(--fue-k-bc,var(--m-olv));box-shadow:var(--fue-k-sh,none);padding:16px}
  .hd{display:flex;align-items:center;padding:2px 4px 12px;gap:4px}
  @media (min-width:721px){
    :host([seite]) .hd{position:sticky;top:var(--wrand,12px);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand,12px)) 0 var(--m-sf)}
  }
  .hd b{font-size:var(--m-hl);line-height:40px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.2px;min-width:0;hyphens:auto;-webkit-hyphens:auto;display:flex;align-items:center;gap:12px;flex:1 1 auto}
  .hd b .emo{width:auto;--mdc-icon-size:30px !important;margin-right:0 !important;vertical-align:0 !important;color:var(--m-onv);flex:none;font-size:28px;line-height:1}
  .knopf{height:40px;min-width:40px;padding:0 14px;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-ll);font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;--mdc-icon-size:22px;transition:border-radius .3s var(--m-feder),background-color .2s}
  .knopf:active{border-radius:12px}
  .knopf.an{background:var(--m-p);color:var(--m-onp)}
  .hd .knopf.sym{width:40px;padding:0}
  .tabs{display:flex;align-items:center;gap:5px;padding:0 0 14px}
  .tabs.gleitet{overflow:hidden}
  .lz{flex:1;min-width:0;height:48px;display:flex;align-items:center;gap:5px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain;-webkit-mask:linear-gradient(90deg,transparent,#000 var(--rl,0px),#000 calc(100% - var(--rr,0px)),transparent);mask:linear-gradient(90deg,transparent,#000 var(--rl,0px),#000 calc(100% - var(--rr,0px)),transparent)}
  .lz::-webkit-scrollbar{display:none}
  .lz.links{--rl:22px}
  .lz.rechts{--rr:22px}
  .gleitet .lz{overflow:visible;-webkit-mask:none;mask:none}
  .tab{flex:none;cursor:pointer;-webkit-tap-highlight-color:transparent;height:40px;box-sizing:border-box;display:flex;align-items:center;gap:5px;padding:0 12px;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-ll);line-height:24px;font-weight:500;white-space:nowrap;user-select:none;-webkit-user-select:none}
  .tab.ohne{background:none;box-shadow:inset 0 0 0 1px var(--m-olv);color:var(--m-onv);font-weight:400}
  .tab.an{z-index:1;max-width:70%;height:48px;gap:7px;padding:0 16px;border-radius:24px;background:var(--m-p);color:var(--m-onp);font-size:17px;font-weight:700}
  .tab.mitx{padding-right:7px}
  .tab span{overflow:hidden;text-overflow:ellipsis}
  .gleitet .tab{overflow:hidden}
  .gleitet .tab span{overflow:visible}
  .tab i{font-style:normal;opacity:.8;font-size:var(--m-lm)}
  .tab.an i{opacity:.9;font-size:var(--m-ll)}
  .tab i:empty,.tab u{display:none}
  .tab.mitx u{flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:16px;background:color-mix(in srgb,currentColor 18%,transparent);text-decoration:none;--mdc-icon-size:18px}
  .fil{display:flex;align-items:center;gap:8px;padding:0 6px 10px;font-size:var(--m-lm);color:var(--m-onv)}
  .fil .av{cursor:pointer;width:32px;height:32px;font-size:var(--m-ll);opacity:1}
  .fil .av:not(.an),.pa:not(.an):not(.alle){background:none !important;color:var(--m-onv);box-shadow:inset 0 0 0 2px var(--m-ol)}
  .grp{display:flex;align-items:center;font-size:var(--m-tl);line-height:28px;font-weight:700;font-variation-settings:'wdth' 110;color:var(--m-on);margin:20px 4px 10px;gap:10px}
  .grp:after{content:"";flex:1;height:1px;background:var(--divider-color);display:none}
  .wr:not(.wr + .wr){border-top-left-radius:24px;border-top-right-radius:24px}
  .wr:not(:has(+ .wr)){border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .wr.auf > .it{border-radius:inherit}
  .cb{width:26px;height:26px;border:2px solid var(--secondary-text-color);flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;transition:background-color .15s,border-color .15s;position:relative;cursor:pointer;border-radius:50%;border-color:var(--m-ol)}
  .nm span,.sub{color:var(--m-onv)}
  .sub{display:block;font-size:var(--m-bs);line-height:16px;margin-top:2px}
  .nm .drf{--mdc-icon-size:18px;color:var(--m-err);margin:-2px 4px 0 0;vertical-align:middle}
  .mehr{background:none;border:none;cursor:pointer;flex:none;width:40px;height:40px;margin:-8px -6px -8px 0;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--m-onv);--mdc-icon-size:24px}
  .mehr ha-icon{transition:transform .25s var(--m-feder)}
  .wr.auf .mehr ha-icon{transform:rotate(180deg)}
  .it > .av{width:28px;height:28px;font-size:var(--m-lm)}
  .ed{background:var(--m-sfc);border:none;border-top:1px solid var(--m-olv);border-radius:0 0 24px 24px;margin:0 0 6px;padding:14px 16px 16px}
  .ed input,.ed select{background:var(--m-sfh);border:none !important;border-radius:14px;padding:10px 12px;font-size:var(--m-bl);height:44px}
  .ed input:focus,.ed select:focus{border-bottom:2px solid var(--primary-color);outline:2px solid var(--m-p)}
  .fd > span,.ft{font-size:var(--m-lm);font-weight:600;color:var(--m-onv)}
  .fuer{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px}
  .pa{cursor:pointer;box-sizing:border-box;transition:opacity .15s;width:32px;height:32px;font-size:var(--m-lm);opacity:1;border:none}
  .pa.an:not(.alle){box-shadow:0 0 0 2px var(--m-sfc),0 0 0 4px var(--m-on)}
  .pa.alle{width:auto;font:inherit;height:32px;padding:0 12px;border-radius:16px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm)}
  .pa.alle.an{background:var(--m-sc);color:var(--m-onsc)}
  .fl{height:40px;padding:0 14px;border-radius:20px;border-color:var(--m-olv);color:var(--m-onv);font-size:var(--m-ll);--mdc-icon-size:18px}
  .fl.an{background:var(--m-errc);color:var(--m-onerrc);border-color:transparent}
  .eweg{min-width:40px;height:40px;border-radius:20px;--mdc-icon-size:20px}
  .chip{border-radius:8px;border-color:var(--m-olv);height:32px;padding:0 12px;font-size:var(--m-lm);display:inline-flex;align-items:center;gap:6px;box-sizing:border-box}
  .chip.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc)}
  .wkopf{display:flex;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 4px 0 8px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .wkopf .anz{min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  .wkopf .sp{flex:1}
  .wkopf button{position:relative;height:40px;padding:0 12px;border:none;border-radius:20px;background:none;color:var(--m-p);font:inherit;font-size:var(--m-ll);font-weight:600;cursor:pointer}
  .stk{border-radius:20px;background:var(--m-sfc);border:none;padding:0 16px;min-height:48px;box-sizing:border-box;font-size:var(--m-ll);color:var(--m-onv);--mdc-icon-size:20px}
  .lkopf select{font-size:var(--m-hl);font-weight:800;font-variation-settings:'wdth' 116}
  .lkopf span{font-size:var(--m-bm)}
  .gross .it{min-height:68px;padding:16px 14px 16px 18px;font-size:var(--m-tl);line-height:28px}
  .gross .cb{width:30px;height:30px}
  .led .lz{margin:5px 0;padding:2px 0;background:var(--m-sfc);border-radius:20px}
  .led .zz{display:flex;align-items:center;gap:8px;cursor:pointer;min-height:48px;box-sizing:border-box;padding:4px 8px 4px 6px}
  .led .zz b{font-size:var(--m-bl)}
  .led .griff{cursor:grab;user-select:none;display:flex;align-items:center;letter-spacing:0;padding:4px;--mdc-icon-size:20px;color:var(--m-onv)}
  .led .stern{background:none;border:none;cursor:pointer;width:40px;height:40px;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--m-onv);--mdc-icon-size:22px}
  .led .stern.an{color:var(--m-stern)}
  .led .pf{display:flex;color:var(--m-onv);--mdc-icon-size:22px;transition:transform .25s var(--m-feder)}
  .led .lz.offen .pf{transform:rotate(180deg)}
  .led .ld label{display:block;margin:10px 0 4px;font-size:var(--m-lm);font-weight:600;color:var(--m-onv)}
  .led input{background:var(--m-sfh);border:none;border-radius:12px;font-size:var(--m-bm);padding:10px 12px}
  .led .ab{display:flex;align-items:center;gap:8px;padding:6px 8px;margin:3px 0;background:var(--m-sfh);border-radius:12px;font-size:var(--m-bm);min-height:44px;box-sizing:border-box}
  .led .x{display:inline-flex;align-items:center;--mdc-icon-size:18px}
  .led .chip .x{--mdc-icon-size:16px}
  .st .k b{font-size:var(--m-tm)}
  .st .nav{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 0 10px;font-size:var(--m-bm)}
  .st .nav button{background:none;border:none;cursor:pointer;line-height:1;width:40px;height:40px;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:24px;color:var(--m-on)}
  .st .m div{padding:8px 10px;min-width:0;background:var(--m-sfc);border-radius:16px}
  .st .m b{display:block;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--m-tl);line-height:28px}
  .st .m b.lang{font-size:var(--m-bm);line-height:28px}
  .st .m span,.st .h{font-size:var(--m-ls)}
  .st .bars div{background:rgba(var(--m-rgbp),.45);border-radius:6px 6px 2px 2px}
  .st .bars div.an{background:var(--m-p)}
  .st .bars div i,.st .lbl{font-size:var(--m-ls)}
  .st .hb{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr) auto;gap:8px;align-items:center;margin:5px 0;line-height:1.2;font-size:var(--m-bs)}
  .st .nix{color:var(--secondary-text-color);padding:6px 0;font-size:var(--m-bm)}
  .leer{color:var(--m-onv)}
  @media (min-width:721px){
    .hd{padding:2px 4px 8px}
    .knopf{height:34px;min-width:34px;padding:0 12px;--mdc-icon-size:20px}
    .hd .knopf.sym{width:34px}
    .tabs{padding-bottom:10px}
    .grp{font-size:var(--m-tm);line-height:24px;margin:16px 6px 6px}
    .wr:not(.wr + .wr){border-top-left-radius:18px;border-top-right-radius:18px}
    .wr:not(:has(+ .wr)){border-bottom-left-radius:18px;border-bottom-right-radius:18px}
    .ed{border-radius:0 0 18px 18px}
    .it{min-height:46px;padding:7px 10px 7px 14px;gap:12px;font-size:var(--m-bm);line-height:20px}
    .cb{width:22px;height:22px}
    .mehr{width:32px;height:32px;margin:-6px -4px -6px 0;--mdc-icon-size:20px}
    .it > .av{width:24px;height:24px;font-size:var(--m-ls)}
    .nm .drf{--mdc-icon-size:16px}
    .ed input,.ed select{height:40px;font-size:var(--m-bm)}
    .wkopf{min-height:40px;margin:12px 0 4px}
    .gross .it{min-height:60px;padding:14px 14px 14px 16px;font-size:var(--m-tl)}
    .gross .cb{width:28px;height:28px}
  }
  @media (max-width:720px){
    .hd{flex-wrap:nowrap}
    .hd .knopf .kt{display:none}
    .hd .knopf{width:40px;padding:0}
    :host([appleiste]) .hd .knopf{display:none}
    :host([leiste][gross]) .eingabe{display:none}
    :host([leiste]) ha-card{padding-bottom:70px}
  }
`;
// Vorschläge im Einkauf (nur Einkaufsliste): „Oft gekauft“ bei leerem Feld, passende Artikel beim Tippen.
// Grundlage ist die Historie-Liste; höchstens zwei Zeilen, deutlich vom Hintergrund abgehoben.
const FUE_VK_CSS = `
  .add.vkoffen{z-index:8}
  .vk{position:absolute;left:-2px;right:-2px;top:calc(100% + 8px);z-index:8;box-sizing:border-box;padding:12px 12px 10px;border-radius:24px;background:var(--m-sfhh,var(--card-background-color));border:1px solid var(--m-olv,var(--divider-color));box-shadow:var(--m-sch3,0 10px 32px rgba(0,0,0,.42));color:var(--m-on,var(--primary-text-color));font-size:16px;text-align:left;cursor:default}
  :host([hell]) .vk{background:#fff}
  .vk[hidden]{display:none}
  .vk .kopf{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--m-onv,var(--secondary-text-color));margin:0 4px 10px}
  .vk .kopf ha-icon{--mdc-icon-size:18px;color:var(--m-p,var(--primary-color))}
  .vk .kopf .leg{margin-left:auto;display:flex;align-items:center;gap:6px;font-weight:500;font-size:12px}
  .vk .kopf .leg i{width:10px;height:10px;border-radius:3px;background:var(--m-pc,var(--primary-color))}
  .vk .chips{display:flex;flex-wrap:wrap;gap:8px;max-height:80px;overflow:hidden}
  .vk .c{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 8px;border-radius:8px;cursor:pointer;background:rgba(var(--m-rgbon,127,127,127),.08);font-weight:500;color:var(--m-on,var(--primary-text-color));white-space:nowrap;max-width:100%;box-sizing:border-box}
  .vk .c span{overflow:hidden;text-overflow:ellipsis}
  .vk .c ha-icon{--mdc-icon-size:18px;color:var(--m-p,var(--primary-color));flex:none}
  .vk .c.f{background:var(--m-pc,var(--primary-color));color:var(--m-onpc,#fff)}
  .vk .c.f ha-icon{color:var(--m-onpc,#fff)}
  .vk .z{display:flex;align-items:center;gap:12px;padding:8px 4px;cursor:pointer}
  .vk .z + .z{border-top:1px solid var(--m-olv,var(--divider-color))}
  .vk .z .ic{width:36px;height:36px;border-radius:10px;background:rgba(var(--m-rgbon,127,127,127),.08);display:flex;align-items:center;justify-content:center;flex:none}
  .vk .z .ic ha-icon{--mdc-icon-size:20px;color:var(--m-onv,var(--secondary-text-color))}
  .vk .z.d .ic{background:var(--m-tc,var(--accent-color))}
  .vk .z.d .ic ha-icon{color:var(--m-ontc,#fff)}
  .vk .z .tx{flex:1;min-width:0}
  .vk .z b{display:block;font-size:16px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vk .z b u{text-decoration:none;font-weight:700}
  .vk .z small{display:block;font-size:12px;color:var(--m-onv,var(--secondary-text-color));margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vk .z .pl{flex:none;height:36px;min-width:36px;padding:0 10px;box-sizing:border-box;border-radius:18px;background:var(--m-p,var(--primary-color));color:var(--m-onp,#fff);display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px}
  .vk .z .pl ha-icon{--mdc-icon-size:20px}
  .vk .z.d .pl{background:var(--m-tc,var(--accent-color));color:var(--m-ontc,#fff)}
  @media (max-width:720px){
    .vk{top:auto;bottom:calc(100% + 10px)}
  }
`;
