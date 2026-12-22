const FUE_M3_EINKAUF = `
  :host(:not([eingebettet])) ha-card{background:var(--fue-k-bg,var(--m-sfl));border-radius:var(--fue-k-r,24px);border:var(--fue-k-bw,1px) solid var(--fue-k-bc,var(--m-olv));box-shadow:var(--fue-k-sh,none);padding:16px}
  .hd{padding:2px 4px 12px;gap:4px}
  @media (min-width:721px){:host([seite]) .hd{position:sticky;top:var(--wrand,12px);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand,12px)) 0 var(--m-sf)}}
  .hd b{font-size:var(--m-hl);line-height:40px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.2px;min-width:0;hyphens:auto;-webkit-hyphens:auto}
  .hd b{display:flex;align-items:center;gap:12px;flex:1 1 auto}
  .hd b .emo{width:auto;--mdc-icon-size:30px !important;margin-right:0 !important;vertical-align:0 !important;color:var(--m-onv);flex:none;font-size:28px;line-height:1}
  .knopf{height:40px;min-width:40px;padding:0 14px;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-ll);font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;--mdc-icon-size:22px;transition:border-radius .3s var(--m-feder),background-color .2s}
  .knopf:active{border-radius:12px}
  .knopf.an{background:var(--m-p);color:var(--m-onp)}
  .hd .knopf.sym{width:40px;padding:0}
  .tabs{gap:4px;padding:0 0 14px}
  .tab{height:36px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;border:none;border-radius:8px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-ll);font-weight:500;transition:border-radius .3s var(--m-feder)}
  .tab.an{background:var(--m-p);color:var(--m-onp);border-radius:18px;font-weight:700}
  .tab i{opacity:.8;font-size:var(--m-lm)}
  .add{background:var(--m-sfh) !important;border:none !important;border-radius:24px !important;min-height:64px;box-sizing:border-box;padding:8px 8px 8px 22px !important;box-shadow:none !important}
  .add:focus-within{outline:2px solid var(--m-p)}
  .add input{font-size:var(--m-bl) !important}
  .add button{background:var(--m-tc);color:var(--m-ontc);border-radius:16px;height:48px;min-width:48px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:26px}
  .hint{font-size:var(--m-bs);padding:4px 8px 10px}
  .fil{gap:8px;padding:0 6px 10px;font-size:var(--m-lm);color:var(--m-onv)}
  .fil .av{width:32px;height:32px;font-size:var(--m-ll);opacity:1}
  .fil .av:not(.an),.pa:not(.an):not(.alle){background:none !important;color:var(--m-onv);box-shadow:inset 0 0 0 2px var(--m-ol)}
  .grp{font-size:var(--m-tl);line-height:28px;font-weight:700;font-variation-settings:'wdth' 110;color:var(--m-on);margin:20px 4px 10px;gap:10px}
  .grp:after{display:none}
  .wr{margin:1px 0;border-radius:6px}
  .wr:not(.wr + .wr){border-top-left-radius:24px;border-top-right-radius:24px}
  .wr:not(:has(+ .wr)){border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .wr.auf{border-bottom-left-radius:0 !important;border-bottom-right-radius:0 !important;margin-bottom:0}
  .wr.auf > .it{border-radius:inherit}
  .wbg{inset:0;border-radius:inherit;font-size:var(--m-ll)}
  .wbg .wl{display:flex;align-items:center;gap:6px;--mdc-icon-size:20px}
  .wbg.gruen{background:var(--m-p);color:var(--m-onp)}
  .it{background:var(--m-sfc);border-left:none;border-radius:inherit;margin:0;min-height:60px;box-sizing:border-box;padding:12px 12px 12px 16px;gap:14px;font-size:var(--m-bl);line-height:22px}
  .wr > .it{border-radius:inherit}
  .cb{border-radius:50%;border-color:var(--m-ol)}
  .nm span,.sub{color:var(--m-onv)}
  .sub{font-size:var(--m-bs);line-height:16px;margin-top:2px}
  .nm .drf{--mdc-icon-size:18px;color:var(--m-err);margin:-2px 4px 0 0;vertical-align:middle}
  .mehr{flex:none;width:40px;height:40px;margin:-8px -6px -8px 0;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--m-onv);--mdc-icon-size:24px}
  .mehr ha-icon{transition:transform .25s var(--m-feder)}
  .wr.auf .mehr ha-icon{transform:rotate(180deg)}
  .it > .av{width:28px;height:28px;font-size:var(--m-lm)}
  .ed{background:var(--m-sfc);border:none;border-top:1px solid var(--m-olv);border-radius:0 0 24px 24px;margin:0 0 6px;padding:14px 16px 16px}
  .ed input,.ed select{background:var(--m-sfh);border:none !important;border-radius:14px;padding:10px 12px;font-size:var(--m-bl);height:44px}
  .ed input:focus,.ed select:focus{outline:2px solid var(--m-p)}
  .fd > span,.ft{font-size:var(--m-lm);font-weight:600;color:var(--m-onv)}
  .fuer{gap:8px;margin-top:10px}
  .pa{width:32px;height:32px;font-size:var(--m-lm);opacity:1;border:none}
  .pa.an:not(.alle){box-shadow:0 0 0 2px var(--m-sfc),0 0 0 4px var(--m-on)}
  .pa.alle{height:32px;padding:0 12px;border-radius:16px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm)}
  .pa.alle.an{background:var(--m-sc);color:var(--m-onsc)}
  .fl{height:40px;padding:0 14px;border-radius:20px;border-color:var(--m-olv);color:var(--m-onv);font-size:var(--m-ll);--mdc-icon-size:18px}
  .fl.an{background:var(--m-errc);color:var(--m-onerrc);border-color:transparent}
  .eweg{min-width:40px;height:40px;border-radius:20px;--mdc-icon-size:20px}
  .eweg .sk{font-size:var(--m-ll)}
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
  .led .lz{background:var(--m-sfc);border-radius:20px}
  .led .zz{min-height:48px;box-sizing:border-box;padding:4px 8px 4px 6px}
  .led .zz b{font-size:var(--m-bl)}
  .led .griff{display:flex;align-items:center;letter-spacing:0;padding:4px;--mdc-icon-size:20px;color:var(--m-onv)}
  .led .stern{width:40px;height:40px;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--m-onv);--mdc-icon-size:22px}
  .led .stern.an{color:var(--m-stern)}
  .led .pf{display:flex;color:var(--m-onv);--mdc-icon-size:22px;transition:transform .25s var(--m-feder)}
  .led .lz.offen .pf{transform:rotate(180deg)}
  .led .ld label{font-size:var(--m-lm);font-weight:600;color:var(--m-onv)}
  .led input{background:var(--m-sfh);border:none;border-radius:12px;font-size:var(--m-bm);padding:10px 12px}
  .led .ab{background:var(--m-sfh);border-radius:12px;font-size:var(--m-bm);min-height:44px;box-sizing:border-box}
  .led .x{display:inline-flex;align-items:center;--mdc-icon-size:18px}
  .led .chip .x{--mdc-icon-size:16px}
  .st .k b{font-size:var(--m-tm)}
  .st .nav{font-size:var(--m-bm)}
  .st .nav button{width:40px;height:40px;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:24px;color:var(--m-on)}
  .st .m div{background:var(--m-sfc);border-radius:16px}
  .st .m b{font-size:var(--m-tl);line-height:28px}
  .st .m b.lang{font-size:var(--m-bm);line-height:28px}
  .st .m span,.st .h{font-size:var(--m-ls)}
  .st .bars div{background:rgba(var(--m-rgbp),.45);border-radius:6px 6px 2px 2px}
  .st .bars div.an{background:var(--m-p)}
  .st .bars div i,.st .lbl{font-size:var(--m-ls)}
  .st .hb{font-size:var(--m-bs)}
  .st .nix{font-size:var(--m-bm)}
  .leer{color:var(--m-onv)}
  @media (min-width:721px){
    .hd{padding:2px 4px 8px}
    .knopf{height:34px;min-width:34px;padding:0 12px;--mdc-icon-size:20px}
    .hd .knopf.sym{width:34px}
    .tab{height:32px;padding:0 12px}
    .tabs{padding-bottom:10px}
    .add{min-height:50px;padding:5px 5px 5px 18px !important;border-radius:18px !important}
    .add input{height:38px}
    .add button{height:40px;min-width:40px;border-radius:13px;--mdc-icon-size:22px}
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
    :host([eingebettet]) .eingabe{left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px))}
    .eingabe .add{box-shadow:var(--m-schatten) !important}
    :host(:not([eingebettet])) .eingabe .add{box-shadow:none !important}
    .hd{flex-wrap:nowrap}
    .hd .knopf .kt{display:none}
    .hd .knopf{width:40px;padding:0}
    :host([appleiste]) .hd .knopf{display:none}
    :host([leiste]) .eingabe{opacity:0;transform:translate3d(0,18px,0) scale(.97);pointer-events:none;transition:opacity .18s,transform .22s}
    :host([leiste][eingeben]) .eingabe{opacity:1;transform:none;pointer-events:auto;transition:opacity .24s,transform .28s cubic-bezier(.2,0,0,1)}
    :host([leiste]) .eingabe.tw{opacity:0 !important;transform:translate3d(0,18px,0) scale(.97) !important;transition:none !important}
    :host([leiste][gross]) .eingabe{display:none}
    :host([leiste]) ha-card{padding-bottom:70px}
  }
`;
// Vorschläge im Einkauf (nur Einkaufsliste): „Oft gekauft“ bei leerem Feld, passende Artikel beim Tippen.
// Grundlage ist die Historie-Liste; höchstens zwei Zeilen, deutlich vom Hintergrund abgehoben.
const FUE_VK_CSS = `
  .add{position:relative}
  .add.vkoffen{z-index:8}
  .vk{position:absolute;left:-2px;right:-2px;top:calc(100% + 8px);z-index:8;box-sizing:border-box;padding:12px 12px 10px;border-radius:24px;
    background:var(--m-sfhh,var(--card-background-color));border:1px solid var(--m-olv,var(--divider-color));box-shadow:var(--m-sch3,0 10px 32px rgba(0,0,0,.42));
    color:var(--m-on,var(--primary-text-color));font-size:16px;text-align:left;cursor:default}
  :host([hell]) .vk{background:#fff}
  .vk[hidden]{display:none}
  .vk .kopf{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--m-onv,var(--secondary-text-color));margin:0 4px 10px}
  .vk .kopf ha-icon{--mdc-icon-size:18px;color:var(--m-p,var(--primary-color))}
  .vk .kopf .leg{margin-left:auto;display:flex;align-items:center;gap:6px;font-weight:500;font-size:12px}
  .vk .kopf .leg i{width:10px;height:10px;border-radius:3px;background:var(--m-pc,var(--primary-color))}
  .vk .chips{display:flex;flex-wrap:wrap;gap:8px;max-height:80px;overflow:hidden}
  .vk .c{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 8px;border-radius:8px;cursor:pointer;
    background:rgba(var(--m-rgbon,127,127,127),.08);font-weight:500;color:var(--m-on,var(--primary-text-color));white-space:nowrap;max-width:100%;box-sizing:border-box}
  .vk .c span{overflow:hidden;text-overflow:ellipsis}
  .vk .c ha-icon{--mdc-icon-size:18px;color:var(--m-p,var(--primary-color));flex:none}
  .vk .c.f{background:var(--m-pc,var(--primary-color));color:var(--m-onpc,#fff)}
  .vk .c.f ha-icon{color:var(--m-onpc,#fff)}
  .vk .z{display:flex;align-items:center;gap:12px;padding:8px 4px;cursor:pointer}
  .vk .z + .z{border-top:1px solid var(--m-olv,var(--divider-color))}
  .vk .z .ic{width:36px;height:36px;border-radius:10px;background:rgba(var(--m-rgbon,127,127,127),.08);display:flex;align-items:center;justify-content:center;flex:none}
  .vk .z .ic ha-icon{--mdc-icon-size:20px;color:var(--m-onv,var(--secondary-text-color))}
  .vk .z.d .ic{background:var(--m-tc,var(--accent-color))} .vk .z.d .ic ha-icon{color:var(--m-ontc,#fff)}
  .vk .z .tx{flex:1;min-width:0}
  .vk .z b{display:block;font-size:16px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vk .z b u{text-decoration:none;font-weight:700}
  .vk .z small{display:block;font-size:12px;color:var(--m-onv,var(--secondary-text-color));margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vk .z .pl{flex:none;height:36px;min-width:36px;padding:0 10px;box-sizing:border-box;border-radius:18px;background:var(--m-p,var(--primary-color));color:var(--m-onp,#fff);
    display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px}
  .vk .z .pl ha-icon{--mdc-icon-size:20px}
  .vk .z.d .pl{background:var(--m-tc,var(--accent-color));color:var(--m-ontc,#fff)}
  @media (max-width:720px){.vk{top:auto;bottom:calc(100% + 10px)}}
`;
