class FueListen extends HTMLElement {
  setConfig(config) {
    this._user = config || {};
    this._config = { einkauf: '', konfig: '', geteilt: '', ...config };
    fueM3Schrift();
    { const b = parseInt(fueMerk('fue-listen-detb') || '', 10); if (b >= 260) this.style.setProperty('--detb', b + 'px'); }
    this._sicht = fueMerk('fue-listen-sicht'); this._sel = null; this._items = []; this._gItems = []; this._board = false; this._neuMit = new Set(); this._laeuft = 0;
    try { this._board = localStorage.getItem('fue-listen-board') === '1'; } catch (e) { /* egal */ }
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>
      ${FUE_EMO_CSS}
      :host{display:block}
      ha-card{overflow:clip;background:transparent;border:none;box-shadow:none}
      .w{display:grid;grid-template-columns:200px minmax(0,1fr);min-height:calc(100vh - var(--header-height, 56px) - 56px)}
      .av{width:26px;height:26px;border-radius:50%;color:#fff;font-size:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex:none}
      .sk{display:flex;align-items:center;gap:8px;margin:4px 0 10px}.sk input{flex:1;min-width:0;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:12px;color:var(--primary-text-color);font:inherit;font-size:16px;padding:10px 12px}
      .sk button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:6px;--mdc-icon-size:22px}
      .fund{display:inline-flex;width:100%;box-sizing:border-box;align-items:center;gap:5px;margin-top:4px;font-size:13px;line-height:18px;color:var(--primary-text-color);--mdc-icon-size:15px}.fund ha-icon{flex:none;color:var(--secondary-text-color)}
      .fund .ft{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fund .ft + span{flex:none;color:var(--secondary-text-color)}
      .tt mark{background:rgba(var(--rgb-primary-color),.35);color:inherit;border-radius:3px;padding:0 1px}.sz{font-size:12px;color:var(--secondary-text-color);margin:12px 4px 4px}
      .appban{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:start;background:rgba(var(--rgb-primary-color),.12);border-radius:12px;padding:12px 14px;margin:4px 0 12px;--mdc-icon-size:24px}
      .appban>ha-icon{color:var(--primary-color);margin-top:2px}
      .appban .abt{display:flex;flex-direction:column;gap:2px;font-size:14px;color:var(--secondary-text-color)}
      .appban .abt b{font-size:16px;color:var(--primary-text-color)}
      .appban .abk{grid-column:1/-1;display:flex;justify-content:flex-end;gap:6px;margin-top:6px}
      .appban .abk button,.appban .abk a{height:34px;padding:0 14px;border-radius:17px;border:none;background:none;color:var(--primary-color);font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
      .appban .abk .abi{background:var(--primary-color);color:var(--text-primary-color,#fff)}
      .nl{max-width:560px}
      .nl .kopf{justify-content:space-between;margin-bottom:12px}
      .nl .nlzu{--mdc-icon-size:20px}
      .nl .nlf{padding:6px 12px;margin-bottom:10px}
      .nl .nlf input{height:40px;font-size:16px}
      .nlh{font-size:14px;color:var(--secondary-text-color);margin:4px 4px 16px}
      .nlk{display:flex;justify-content:flex-end;gap:8px}
      .nlb{height:36px;padding:0 16px;border-radius:18px;border:none;background:none;color:var(--primary-color);font:inherit;font-size:14px;font-weight:500;cursor:pointer}
      .nlb.an{background:var(--primary-color);color:var(--text-primary-color,#fff)}
      .nlb:disabled{opacity:.4;cursor:default}
      .nlk .sp{flex:1}
      .nlb.rot{color:var(--error-color,#db4437)}
      .nlb.rot.an{background:var(--error-color,#db4437);color:#fff}
      .grw{margin:4px 0 14px 4px;font-size:14px;gap:8px}
      .grw .pp{padding:6px 12px;font-size:14px}
      .grw .pp.gneu{border-style:dashed;color:var(--secondary-text-color)}
      .le .mit{margin-bottom:14px}
      .chips{display:none;gap:6px;overflow-x:auto;padding:12px 12px 4px;scrollbar-width:none}
      .chp{flex:none;padding:7px 12px;border-radius:6px;background:var(--secondary-background-color);font-size:13px;cursor:pointer;white-space:nowrap}
      .chp.an{outline:1px solid var(--primary-color)}
      .haupt{padding:14px 16px;min-width:0}
      .kopf{display:flex;align-items:center;gap:8px;margin-bottom:2px}
      .kopf b{font-size:22px;font-weight:500;flex:1}
      .knopf{font:inherit;font-size:12px;padding:6px 11px;border-radius:6px;border:none;cursor:pointer;background:var(--secondary-background-color);color:var(--primary-text-color)}
      .datum{font-size:12px;color:var(--secondary-text-color);margin-bottom:10px}
      .knopf.vbk{display:inline-flex;align-items:center;gap:4px;margin-left:auto;--mdc-icon-size:20px}.knopf.vbk span{font-size:12px}
      .knopf.vbk.an{color:var(--primary-color);outline:1px solid var(--primary-color)}
      .vor{background:var(--secondary-background-color);border-radius:var(--ha-card-border-radius,12px);padding:10px 12px 6px;margin:4px 0 12px}
      .vkopf{display:flex;align-items:center;gap:8px;margin-bottom:4px}
      .vkopf b{flex:1;display:flex;align-items:center;gap:8px;font-weight:500;font-size:16px;--mdc-icon-size:20px}.vkopf b ha-icon{color:var(--amber-color,#ffc107)}
      .vtext{background:none;border:none;color:var(--primary-color);font:inherit;font-size:14px;cursor:pointer;padding:6px 8px;border-radius:8px}
      .vzu{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:18px}
      .vgr{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--secondary-text-color);margin:10px 0 2px;--mdc-icon-size:15px}
      .vz{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--divider-color);transition:opacity .25s,transform .25s}
      .vz:last-child{border-bottom:none}.vz.weg{opacity:0;transform:translateX(30px)}
      .vtx{flex:1;min-width:0;display:flex;flex-direction:column}.vtx span{font-size:14px}.vtx small{font-size:12px;color:var(--secondary-text-color)}
      .vplus{flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--divider-color);background:none;color:var(--primary-color);cursor:pointer;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
      .vleer{font-size:14px;color:var(--secondary-text-color);padding:4px 0 8px}
      .haupt.voll{padding-bottom:128px}
      .wr{position:relative;margin:4px 0;border-radius:11px;overflow:hidden}
      .wr.wartet{opacity:0}
      .griff{color:var(--secondary-text-color);display:flex;align-items:center;justify-content:center;padding:4px 2px 4px 6px;cursor:grab;touch-action:none;user-select:none;align-self:center;--mdc-icon-size:22px}
      @media (pointer:coarse){.griff{padding:12px 6px 12px 12px;margin:-12px -6px -12px 0;--mdc-icon-size:24px}}
      .t{min-height:64px;box-sizing:border-box;align-items:center}
      .wr.zieht,.li.zieht,.chp.zieht{position:relative;z-index:3;box-shadow:var(--m-sch3)}
      .wr.zieht .t{background:rgba(var(--rgb-primary-color),.22);border-color:var(--primary-color)}
      .li.zieht,.chp.zieht{background:rgba(var(--rgb-primary-color),.22)}
      .sortiert{transition:transform .18s ease}
      .li.sort,.chp.sort{touch-action:pan-x pan-y}
      .wbg{position:absolute;inset:1px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 14px;font-size:13px;color:#fff;background:transparent}
      .wbg.gruen{background:var(--orange-color,#ff9800)}.wbg.rot{background:#dc2626}
      .wbg .wl{opacity:0}.wbg.gruen .wl{opacity:1}
      .wd{height:100%;width:96px;border:none;background:transparent;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;opacity:0}
      .wbg.rot .wd{opacity:1}
      .t{position:relative;display:flex;align-items:flex-start;gap:12px;background:var(--secondary-background-color);border-radius:13px;padding:12px 12px;cursor:pointer;border:1px solid transparent;touch-action:pan-y;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent}
      .t.raus{opacity:0;transform:translateX(28px)}
      .t.sel{border-color:var(--primary-color)}
      .cb{width:22px;height:22px;border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;margin-top:0;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;transition:background-color .15s,border-color .15s}
      .t > .cb::after{content:'';position:absolute;inset:-10px}
      .t.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
      @keyframes fue-sub-grau{from{color:var(--primary-text-color);text-decoration-color:transparent}}
      .t.tick .tt{animation:fue-ek-grau .2s ease-out}
      @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
      @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
      @media (prefers-reduced-motion: reduce){.t,.t.tick .cb,.t.tick .cb path,.t.tick .tt{animation:none;transition:none}.t.tick .cb path{stroke-dashoffset:0}}
      .t.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .t.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
      .t.tick{background:rgba(var(--rgb-green-color,76,175,80),.16);transition:background-color .2s}
      @keyframes fue-ek-pop{0%{transform:scale(.7)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
      .t.ok .tt{text-decoration:line-through;color:var(--secondary-text-color)}
      .tt{flex:1;min-width:0;line-height:1.3;font-size:16px}
      .mt{display:flex;flex-wrap:wrap;gap:7px;margin-top:3px;font-size:11px;color:var(--secondary-text-color);align-items:center}
      .mt .vonha{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:12px}
      .mt .lock,.mt .wart,.mt .bereit{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:13px}
      .mt .lock{color:var(--warning-color,#ffb74d)}.mt .wart{color:var(--info-color,#64b5f6)}.mt .bereit{color:var(--success-color,#66bb6a)}
      .t.gesperrt .cb{border-style:dashed;opacity:.75}
      .hin{display:none;align-items:center;gap:6px;font-size:12px;color:var(--warning-color,#ffb74d);background:rgba(255,183,77,.12);border-radius:8px;padding:6px 10px;margin:4px 0 2px;--mdc-icon-size:15px}
      .wr.hinw .hin{display:flex}.hin button{margin-left:auto;background:none;border:1px solid currentColor;color:inherit;border-radius:8px;padding:3px 8px;font:inherit;font-size:11px;cursor:pointer}
      .rot{color:var(--red-color,#f44336)}
      .tg{padding:1px 7px;border-radius:8px;font-size:11px;background:rgba(var(--rgb-primary-color),.18);color:var(--primary-text-color)}
      .st{color:var(--secondary-text-color);font-size:16px;line-height:1;cursor:pointer;padding:0 2px}.st.an{color:#ffca28}
      .sonne{color:var(--secondary-text-color);font-size:16px;line-height:1;cursor:pointer;padding:0 4px;opacity:0;transition:opacity .15s}
      .t:hover .sonne,.sonne.an{opacity:1}.sonne.an{color:var(--primary-color)}
      @media (max-width:720px){.sonne{display:none}}
      .zw{font-size:12px;color:var(--secondary-text-color);margin:12px 2px 4px;cursor:pointer}
      .tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .weg{color:var(--red-color,#f44336)}
      .kb{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:6px}
      .col{background:var(--secondary-background-color);border-radius:11px;padding:8px;min-height:300px;display:flex;flex-direction:column;gap:6px}
      .col.drop{outline:2px dashed var(--primary-color)}
      .ch{display:flex;justify-content:space-between;font-size:12px;color:var(--secondary-text-color);padding:0 2px 2px}
      .kc{background:var(--card-background-color);border-radius:9px;padding:9px;cursor:grab;font-size:14px}
      .leer{text-align:center;color:var(--secondary-text-color);padding:30px 0}
      .mit{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--secondary-text-color);margin:-2px 0 8px 4px}
      .mit .pp{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 3px;border-radius:6px;border:1px solid var(--divider-color);cursor:pointer;color:var(--primary-text-color);font-size:12px}
      .mit .pp .av{width:20px;height:20px;font-size:11px;opacity:.45}
      .mit .pp.an{border-color:var(--primary-color);background:rgba(var(--rgb-primary-color),.15)}.mit .pp.an .av{opacity:1}
      .nvor{background:var(--secondary-background-color);border:none;border-radius:var(--ha-card-border-radius,12px);padding:10px 12px;font-size:14px;min-height:7em;cursor:text;line-height:1.4;word-break:break-word}
      .nvor{position:relative;white-space:pre-wrap;outline:none;-webkit-user-select:text;user-select:text}
      .nvor.nleer::before{content:attr(data-ph);position:absolute;left:0;top:0;padding:inherit;box-sizing:border-box;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--secondary-text-color);pointer-events:none}
      .nw.ed .nvor{box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}.nw .nvor:focus-visible{outline:none}
      .nvor ul,.nvor ol{margin:2px 0;padding-left:22px}
      .nvor li.nck{list-style:none;position:relative;margin-left:-22px;padding-left:22px}
      .nvor li.nck::before{content:'';position:absolute;left:2px;top:calc(.7em - 6px);width:12px;height:12px;border:1.5px solid var(--secondary-text-color);border-radius:3px;box-sizing:border-box;cursor:pointer}
      .nvor li.nck.an::before{background:var(--green-color);border-color:var(--green-color)}
      .nvor a{color:var(--m-p,var(--primary-color));text-underline-offset:2px}
      .nleiste{display:none;gap:2px;margin-top:6px;align-items:center;flex-wrap:wrap}.nw.ed .nleiste{display:flex}
      .nleiste button{width:40px;height:40px;min-width:0;padding:0;border:none;border-radius:20px;background:transparent;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:22px;transition:border-radius .2s,background-color .2s}
      .nleiste button.an{background:var(--m-sc,rgba(var(--rgb-primary-color),.15));color:var(--m-onsc,var(--primary-color));border-radius:12px}
      .nleiste .tr{width:1px;height:24px;background:var(--m-olv,var(--divider-color));margin:0 4px}
      .nlink{display:flex;gap:6px;align-items:center;margin-top:8px}.nlink[hidden]{display:none}
      .nlink .f{flex:1;min-width:0;display:flex;align-items:center;gap:6px;height:48px;box-sizing:border-box;border-radius:24px;background:var(--m-sfh,var(--secondary-background-color));padding:0 4px 0 14px;color:var(--primary-text-color);--mdc-icon-size:20px;box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}
      .nlink .f.fehl{box-shadow:inset 0 0 0 2px #dc2626}
      .nlink .x,.nlink .auf{width:40px;height:40px;flex:none;border:none;background:none;border-radius:20px;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.nlink .auf[hidden]{display:none}
      .nlink .ok{height:48px;flex:none;padding:0 18px;border:none;border-radius:24px;background:var(--m-p,var(--primary-color));color:var(--m-onp,#fff);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
      .nleiste .nvollk{margin-left:auto}.nkopf{display:none}
      .nw.voll{position:fixed;z-index:12;display:flex;flex-direction:column;box-sizing:border-box;margin:0;background:var(--m-sfc,var(--card-background-color,#fff));padding-bottom:env(safe-area-inset-bottom,0px);animation:fue-notiz-voll .18s ease-out}
      .nw.voll.tast{padding-bottom:0}
      @keyframes fue-notiz-voll{from{opacity:0;transform:translateY(12px)}}
      .nw.voll .nkopf{display:flex;flex:none;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top,0px)) 16px 4px 6px}
      .nkopf button{width:48px;height:48px;flex:none;border:none;border-radius:24px;background:none;color:var(--primary-text-color);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;--mdc-icon-size:24px}
      .nkt{min-width:0;flex:1}.nkt div{font-size:20px;font-weight:700;line-height:26px;color:var(--primary-text-color)}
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
        ha-card{background:transparent;border:none;box-shadow:none}
        .w,.w.mitdet{grid-template-columns:minmax(0,1fr)}.chips{display:flex}
        .wr:has(.t.sel){border-radius:13px 13px 0 0}
        .t.sel{background:rgba(var(--rgb-primary-color),.18);border-color:transparent;border-radius:13px 13px 0 0}
        .knopf.bo{display:none}
        ha-card.app .chips,ha-card.nv .chips{display:none}
        ha-card.app .appbar{display:flex}
        ha-card.app .kopf{display:none}
        ha-card.app .kopf + .datum{margin-top:2px}
      }
      .appbar{display:none;align-items:center;gap:6px;padding:8px 8px 2px 4px}
      .appbar .menuk{width:44px;height:44px;border:none;background:none;color:var(--primary-text-color);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px}
      .appbar .abt{font-size:22px;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .appbar .abk{display:flex;align-items:center;gap:6px;padding-right:6px}
      .t{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
      .km-s{position:fixed;inset:0;z-index:40;background:var(--m-scrim,rgba(0,0,0,.32));opacity:0;transition:opacity .18s}
      .km-s.auf{opacity:1}
      .km-z{position:fixed;z-index:41;pointer-events:none;margin:0!important;transform-origin:50% 50%;transition:transform .2s cubic-bezier(.2,.9,.3,1.2),box-shadow .2s,top .22s cubic-bezier(.2,.9,.3,1);
        background:var(--m-sfhh,#33353a)!important;border-radius:16px!important;box-shadow:0 0 0 rgba(0,0,0,0)}
      .km-z.auf{transform:scale(1.03);box-shadow:var(--m-sch3)}
      .km::-webkit-scrollbar{display:none}.km{scrollbar-width:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;position:fixed;z-index:42;box-sizing:border-box;width:min(320px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;border-radius:20px;padding:6px 0;
        background:var(--m-sfh,#292a2f);color:var(--m-on,#e3e2e6);box-shadow:var(--m-sch2);opacity:0;transform:scale(.92);transition:opacity .16s,transform .2s cubic-bezier(.2,.9,.3,1.1)}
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
      @media (prefers-reduced-motion:reduce){.km,.km-z,.km-s{transition:none}}
      ${FUE_M3_BASIS}${FUE_EINGABE_CSS}${FUE_AG_EINGABE_CSS}${FUE_LEISTE_CSS}${FUE_M3_LISTEN}${FUE_MENUE_CSS}${FUE_AG_MENUE_CSS}${FUE_FORT_CSS}${FUE_AG_DETAIL_CSS}${FUE_STAT_CSS}${FUE_AW_CSS}
    </style><ha-card><div class="appbar"><button class="menuk" aria-label="Listen"><ha-icon icon="mdi:menu"></ha-icon></button><span class="netz" role="status" hidden></span><span class="abt"></span><span class="abk"></span></div><div class="chips"></div><div class="w"><div class="nav"></div><div class="haupt"></div></div><div class="schleier"></div>${FUE_LEISTE_HTML}</ha-card>`;
    const r = this.shadowRoot;
    this._el = { chips: r.querySelector('.chips'), w: r.querySelector('.w'), nav: r.querySelector('.nav'), haupt: r.querySelector('.haupt'), card: r.querySelector('ha-card'), abt: r.querySelector('.abt'), abk: r.querySelector('.abk') };
    this._leisteBauen(r.querySelector('.leiste'));
    this._menue = fueMenue(this._el.nav, r.querySelector('.schleier'), this._el.w, (offen) => this._leiste.weg('menue', offen, 'flott'));
    this._el.haupt.addEventListener('click', (e) => { if (e.target === this._el.haupt && this._sel && this.clientWidth <= 720) this._blattZu(this._el.haupt.querySelector(':scope > .det')); });
    if (fueAppSeite()) {
      const card = this._el.card; card.classList.add('app');
      fueFenster();
      const leiste = r.querySelector('.appbar');
      new ResizeObserver(() => {
        const h = leiste.offsetHeight;
        card.style.setProperty('--abh', h + 'px');
        if (this._io) this._io.disconnect();
        this._ioZiel = null;
        const meldung = (es) => { const e = es[es.length - 1]; if (e.target === this._ioZiel) card.classList.toggle('gerollt', !e.isIntersecting); };
        const rand = `-${h}px 0px 0px 0px`;
        try { this._io = new IntersectionObserver(meldung, { root: document, rootMargin: rand }); } catch (e) { this._io = new IntersectionObserver(meldung, { rootMargin: rand }); }
        this._rollZiel();
      }).observe(leiste);
      r.querySelector('.menuk').addEventListener('click', () => this._menue.auf());
      this._verlauf = []; this._guard = false;
      window.addEventListener('popstate', (ev) => {
        if (ev.state && ev.state.fueListen) { this._guard = true; clearTimeout(this._vorUhr); return; }
        this._guard = false;
        if (this._menue.offen) this._menue.fachZu();
        else if (this._notizVoll) { this._notizVoll(); }
        else if (this._awOffen()) { const w = this._awOffen(); if (!w._awMenueZu()) w._awEnde(); }
        else if (this._sel) { this._zurueck = true; this._blattZu(this._el.haupt.querySelector(':scope > .det')); }
        else if (this._neuOffen) { this._neuOffen = false; this._zurueck = true; this._zeichnen(); }
        else if (this._listMenue) { this._listMenue = null; this._leEl = null; this._zurueck = true; this._zeichnen(); }
        else if (this._verlauf.length) { this._sicht = this._verlauf.pop(); this._zurueck = true; this._zeichnen(); }
        else if (this._sicht && this._sicht !== 'Mein Tag') { this._sicht = 'Mein Tag'; this._zurueck = true; this._zeichnen(); }
        this._wache(true);
      });
      r.querySelector('.menuk').addEventListener('click', () => this._wache());
    }
  }
  set hass(hass) {
    fueSprache(hass); fueI18n(this.shadowRoot); fueNeueVersion.hass(hass);
    if (fueOhneApp(this, hass)) return;
    this._hass = hass;
    if (location.search.includes('statistik=')) this._statLink();
    this._appAnwenden(hass);
    fueOffline.abbild(hass);
    fueFarben(this, hass, [this, this._ek]);
    if (this._ek) this._ek.hass = hass;
    this.toggleAttribute('hell', !!(hass.themes && hass.themes.darkMode === false));
    fueFlaecheMelden(this, hass);
    const p = this._person();
    const ent = p ? fueAufgabenListe(hass, p) : null;
    const eig = ent && hass.states[ent] ? ent : null;
    if (eig !== this._ent) {
      this._ent = eig;
      if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
      if (eig && this.isConnected) this._abo();
      if (!this._sicht) this._sicht = eig ? 'Mein Tag' : 'Einkauf';
      this._zeichnen();
    }
    const g = eig && hass.states[this._config.geteilt] ? this._config.geteilt : null;
    if (g !== this._gEnt) {
      this._gEnt = g; this._gItems = [];
      if (this._gUnsub) { this._gUnsub.then((u) => u && u()).catch(() => {}); this._gUnsub = null; }
      if (g && this.isConnected) this._gAbo();
      this._zeichnen();
    }
  }
  connectedCallback() {
    // Datei neben die geöffnete Aufgabe fallen gelassen: nichts tun, sonst öffnet der Browser sie statt der App
    if (!this._ablage) { this._ablage = true; ['dragover', 'drop'].forEach((t) => this.addEventListener(t, (ev) => { if (fueHatDateien(ev) && !ev.defaultPrevented) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'none'; } })); }
    this._fbT = undefined;
    if (!this._groesse) { this._groesse = () => this._detLage(); }
    window.addEventListener('resize', this._groesse);
    if (this._hass && this._ent && !this._unsub) this._abo();
    if (this._hass && this._gEnt && !this._gUnsub) this._gAbo();
    fueZiehen(this, () => this._aktualisieren());
    this._netzZiel = (z) => { this._netz = z; this._netzMalen(); }; window.__fueNetzZiel = this._netzZiel;
    if (!this._hinwH) this._hinwH = (e) => { if (this._hinweis(e.detail.text, e.detail.ms)) e.preventDefault(); };
    window.addEventListener('fue-hinweis', this._hinwH);
    // Ohne Home Assistant bekommt die Karte hass, bevor sie im Dokument hängt: Fläche erst jetzt messbar
    this._flaecheGemeldet = undefined; if (this._hass) fueFlaecheMelden(this, this._hass);
    if (!this._rbWeg) this._rbWeg = fueRollbalken(this, this._el.card);
  }
  /** App: Diese Seite löst die Karten der Hülle ab (app/index.html), die mit dem gemerkten Stand gestartet sind. Hat der
   *  Nutzer dort inzwischen die Ansicht gewechselt, hier dieselbe zeigen. */
  uebernimm(k) {
    const a = k._ek; const b = this._ek; let neu = false;
    if (a && b && a._gross !== b._gross) { b._modus(a._gross); neu = true; }
    if (a && b && a._tab !== b._tab) { b._tab = a._tab; b._zeichnen(); }
    if (k._board !== this._board) { this._board = k._board; neu = true; }
    if (k._sicht && k._sicht !== this._sicht) { this._sicht = k._sicht; this._sel = null; this._verlauf = [...(k._verlauf || [])]; neu = true; }
    // Offene Aufgabe mitnehmen
    if ((k._sel || null) !== (this._sel || null)) { this._sel = k._sel || null; neu = true; }
    // Ohne Übergang, zu sehen ist die Ansicht ja schon
    if (neu) { this._ohneBlende = true; try { this._zeichnen(); } finally { this._ohneBlende = false; } }
    // Laufende Mehrfachauswahl mitnehmen
    [[k, this], [a, b]].forEach(([von, zu]) => { if (von && zu && von._aw && !zu._aw) zu._awStart(von._aw.ids); });
  }
  _aktualisieren() {
    if (!fueOffline.verbunden()) { try { this._hass.connection.reconnect(true); } catch (e) { /* egal */ } return fuePause(1500).then(() => fueOffline.leeren()); }
    const p = [fueEingangAbrufen(this._hass)];
    if (this._ent) p.push(fueNeuAbo(this, '_unsub', () => this._abo()));
    if (this._gEnt) p.push(fueNeuAbo(this, '_gUnsub', () => this._gAbo()));
    return Promise.all(p).then(() => fuePause(3500));
  }
  disconnectedCallback() {
    if (this._rbWeg) { this._rbWeg(); this._rbWeg = null; }
    if (window.__fueNetzZiel === this._netzZiel) window.__fueNetzZiel = null;
    window.removeEventListener('fue-hinweis', this._hinwH);
    if (this._groesse) { window.removeEventListener('resize', this._groesse);  }
    if (this._sichtbar) document.removeEventListener('visibilitychange', this._sichtbar);
    clearTimeout(this._modusUhr); fueWach(false);
    if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
    if (this._gUnsub) { this._gUnsub.then((u) => u && u()).catch(() => {}); this._gUnsub = null; }
  }
  _offAn() {
    fueOffline.anmelden(this._hass);
    fueOffline.konfig({ aufgaben: this._ent, geteilt: this._gEnt || '', ich: this._person() || '', einkauf: this._config.einkauf });
    if (!this._offH) {
      this._offH = () => { if (this._ent) this._items = fueOffline.sicht(this._ent); if (this._gEnt) this._gItems = fueOffline.sicht(this._gEnt); this._bald(); this._dateienMalen(); };
      window.addEventListener('fue-offline', this._offH);
      ['fue-netz', 'online', 'offline'].forEach((t) => window.addEventListener(t, () => this._dateienMalen()));
    }
    let neu = false;
    if (this._ent && !(this._items && this._items.length)) { const c = fueOffline.sicht(this._ent); if (c.length) { this._items = c; neu = true; } }
    if (this._gEnt && !(this._gItems && this._gItems.length)) { const c = fueOffline.sicht(this._gEnt); if (c.length) { this._gItems = c; neu = true; } }
    if (neu) this._zeichnen();
  }
  _abo() {
    this._offAn(); const ent = this._ent;
    this._unsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(ent, (m && m.items) || []); this._items = fueOffline.sicht(ent); this._nachObenPruefen(); this._bald(); },
      { type: 'todo/item/subscribe', entity_id: ent });
  }
  _gAbo() {
    this._offAn(); const ent = this._gEnt;
    this._gUnsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(ent, (m && m.items) || []); this._gItems = fueOffline.sicht(ent); this._nachObenPruefen(); this._bald(); },
      { type: 'todo/item/subscribe', entity_id: ent });
  }
  _nachObenPruefen() {
    const z = this._nachOben; if (!z || !fueOffline.verbunden()) return;
    if (Date.now() - z.t > 20000) { this._nachOben = null; return; }
    const liste = z.ent === this._gEnt ? this._gItems : this._items;
    const it = (liste || []).find((i) => i.summary === z.n && !String(i.uid).startsWith('off-') && (i.description || '').includes(z.c));
    if (!it) return;
    this._nachOben = null;
    if (liste[0] && liste[0].uid === it.uid) return;
    this._hass.callWS({ type: 'todo/item/move', entity_id: z.ent, uid: it.uid }).catch(() => {});
  }
  /** Integration eingerichtet: Listen und Personen von ihr (ausdrücklich gesetzte Kartenoptionen haben Vorrang) */
  _appAnwenden(hass) {
    if (this._appId) return;
    const app = fueApp(hass); if (!app) return;
    this._appId = app.id; const l = app.a.lists || {};
    this._config = { ...this._config, einkauf: l.shopping || '', konfig: app.id, geteilt: l.shared || '', ...this._user };
  }
  _farbe(p) {
    const fest = (this._config.farben || {})[p];
    if (fest) return fest;
    const f = ['#2e7d32', '#6a1b9a', '#bf360c', '#00695c', '#5d4037']; let h = 0;
    for (const c of p) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return f[h % f.length];
  }
  _avatar(p) {
    const st = this._hass.states[p]; const n = (st && st.attributes.friendly_name) || p.split('.')[1];
    const a = document.createElement('span'); a.className = 'av'; a.style.background = this._farbe(p); a.style.color = fueAufFarbe(a.style.background); a.textContent = n.slice(0, 1).toUpperCase(); a.title = n;
    return a;
  }
  // Kleines Menü hinter dem Avatar: Einstellungen nur für dieses Gerät (Browser), z. B. Bären-Animationen.
  _einstellungen() {
    const box = document.createElement('div'); box.className = 'einst'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Auf diesem Gerät');
    box.addEventListener('click', (ev) => ev.stopPropagation());
    const h = document.createElement('div'); h.className = 'eh'; h.textContent = 'Auf diesem Gerät';
    const z = document.createElement('label'); z.className = 'ez';
    const t = document.createElement('span'); t.textContent = 'Bären-Animationen';
    const sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('role', 'switch'); sw.checked = !fueBaerAus();
    sw.addEventListener('change', () => { fueMerk('fue-baer-aus', sw.checked ? '0' : '1'); fueHaptik('light'); });
    z.append(t, sw); box.append(h, z);
    if (!this._einstZu) {
      this._einstZu = (ev) => { if (!this._einstOffen) return; if (ev.composedPath().some((x) => x.classList && (x.classList.contains('einst') || x.classList.contains('einstk')))) return; this._einstOffen = false; this._zeichnen(); };
      window.addEventListener('click', this._einstZu, true);
    }
    return box;
  }
  _minis(ps) { const m = document.createElement('span'); m.className = 'mini'; ps.forEach((p) => m.appendChild(this._avatar(p))); return m; }
  _rollZiel() {
    if (!this._io) return;
    const z = this._sicht === 'Einkauf' ? (this._ek && this._ek.shadowRoot && this._ek.shadowRoot.querySelector('#titel')) : this._el.haupt.querySelector(':scope > .kopf b');
    if (z === this._ioZiel) return;
    if (this._ioZiel) this._io.unobserve(this._ioZiel);
    this._ioZiel = z || null;
    if (z) this._io.observe(z); else this._el.card.classList.remove('gerollt');
  }
  // Neuzeichnen aus Abo, Speichern und Netz im nächsten Bild bündeln: kommen Antwort und Abo-Update kurz nacheinander,
  // wird die Liste einmal statt zwei- bis dreimal neu gebaut (jeder Neubau kostet auf dem Handy spürbar Zeit)
  _bald() { if (!this._baldR) this._baldR = requestAnimationFrame(() => { this._baldR = 0; this._zeichnen(); }); }
  _zeichnen() {
    const vorher = this._gelesen; this._gelesen = {};
    try { this._neuZeichnen(); } finally { this._gelesen = vorher; }
  }
  _neuZeichnen() {
    if (this._baldR) { cancelAnimationFrame(this._baldR); this._baldR = 0; }
    if (!this._hass || !this._el) return;
    fueZiehen(this, () => this._aktualisieren());
    if (this._zieht) { this._nachZiehen = true; return; }
    // Auswahl endet mit der Ansicht, in der sie begonnen hat
    if (this._aw && (this._aw.sicht !== this._sicht || this._sel || this._neuOffen || this._suchAn || this._grpDlg || this._brett())) this._awWeg();
    if (this._ek && this._ek._aw && (this._sicht !== 'Einkauf' || this._neuOffen)) this._ek._awWeg();
    this._awDa = [];
    this._gleitVor = fueGleitMessen(this._el.haupt, ':scope > .wr, :scope > .zw, :scope > .leer',
      (el) => el.dataset.uid || (el.classList.contains('zw') ? 'zw' : el.classList.contains('leer') ? 'leer' : null));
    const eig = !!this._ent;
    const listen = eig ? this._listen() : [];
    const gl = eig ? this._geteilt() : [];
    if (!eig && !this._person()) this._sicht = 'Einkauf';
    else if (this._items.length && this._sicht && !['Mein Tag', 'Einkauf', 'Statistik', ...listen].includes(this._sicht) && !this._sicht.startsWith('g:')
      && !(this._halten && this._halten.s === this._sicht && this._halten.bis > Date.now())) this._sicht = 'Mein Tag';
    if (eig && this._sicht) fueMerk('fue-listen-sicht', this._sicht);
    // Andere Liste (oder „Neue Liste“) gewählt, egal wie (Leiste, Menü, Chips, Seitenleiste, Zurück, Suchtreffer):
    // Position der alten Liste merken (nur bis zum Neuladen), die neue steht dort, wo man sie verlassen hat, beim
    // ersten Besuch oben. Hier steht noch die alte Liste; gerollt wird nach dem Neuzeichnen.
    { const blatt = this._neuOffen ? '+' : this._sicht;
      if (this._blattAlt !== undefined && blatt !== this._blattAlt) {
        this._blendeEin();
        const roller = fueRoller(this); if (!this._rollPos) this._rollPos = new Map();
        this._rollPos.set(this._blattAlt, roller.map((n) => [n, n.scrollTop]));
        const pos = blatt === '+' ? null : this._rollPos.get(blatt);
        requestAnimationFrame(() => {
          if (!pos) { fueAnfangZeigen(this, roller); return; }
          pos.forEach(([n, t]) => { if (n.isConnected && n.scrollTop !== t) n.scrollTop = t; });
        });
      }
      this._blattAlt = blatt; }
    if (this._verlauf) {
      if (this._zurueck) this._zurueck = false;
      else if (this._letzteSicht && this._sicht !== this._letzteSicht) { this._verlauf.push(this._letzteSicht); if (this._verlauf.length > 30) this._verlauf.shift(); }
      this._letzteSicht = this._sicht;
      setTimeout(() => this._wache(), 0);
    }
    const gk = gl.map((l) => 'g:' + l.n);
    const p = this._person();
    const fok = this.shadowRoot.activeElement;
    const altDet = this.shadowRoot.querySelector('.det:not(.w)');
    // Offenes Detailblatt bleibt stehen, solange dieselbe Aufgabe gewählt ist – auch ohne Fokus darin.
    // Sonst baute jedes Speichern (Schritt abhaken/löschen) das Blatt neu, und es fuhr mit Animation
    // wieder hoch. Inhalte frischt _update() auf.
    this._keepDet = altDet && altDet._uid === this._sel && this._sicht !== 'Einkauf' ? altDet : null;
    this._keep = this._keepDet && fok && this._keepDet.contains(fok) ? this._keepDet : null;
    if (!this._keep && this._addBox && fok && this._addBox.contains(fok) && this._sicht !== 'Einkauf') this._keep = this._addBox;
    if (!this._keep && this._keepDet && this._keepDet.parentNode === this._el.haupt) this._keep = this._keepDet;
    this._detDa = false;
    if (this._el.abt) this._el.abt.replaceChildren(this._neuOffen ? 'Neue Liste' : fueTitelEl(this._titel(this._sicht || 'Mein Tag'), 22));
    this._menueZeichnen(eig, listen, gl);
    if (this._sicht && this._sicht.startsWith('g:') && !gk.includes(this._sicht) && this._gEnt && this._gItems.length && !(this._gNeuBis > Date.now())) { this._sicht = 'Mein Tag'; this._sel = null; }
    if (!eig) this._el.w.style.gridTemplateColumns = 'minmax(0,1fr)';
    else this._el.w.style.gridTemplateColumns = '';
    const alt = this._el.w.querySelector(':scope > .det'); if (alt && alt !== this._keepDet) alt.remove();
    this._el.w.classList.remove('mitdet');
    if (this._el.abk) this._el.abk.replaceChildren();
    this._el.card.classList.toggle('nv', eig); this._leiste.da(eig); this._menue.fach(eig);
    if (this._feld) { this._feld.hinterFab(eig); if (this._sicht === 'Einkauf') this._feld.zu(); }
    if (this._ek) { this._ek.hinterLeiste(eig); if (this._sicht !== 'Einkauf') this._ek._feld.zu(); }
    this._leisteZeigen();
    if (this._sicht === 'Einkauf') {
      if (!this._ek) { this._ek = document.createElement('todo-app-einkauf'); this._ek.setAttribute('eingebettet', ''); this._ek.toggleAttribute('seite', this.hasAttribute('seite')); fueFarbenSetzen(this._ek, this._fbVars); this._ekAnbinden(); this._ek.setConfig({ entity: this._config.einkauf, konfig: this._config.konfig, farben: this._config.farben }); this._ek.hass = this._hass; }
      // gleich beim Anlegen, sonst steht das Eingabefeld bis zum nächsten Zeichnen hinter der Leiste
      this._ek.hinterLeiste(eig);
      // Solange die Ansicht einblendet, blenden ihre Zeilen nicht noch einmal einzeln ein
      if (this._blenden) this._ek._ruheBis = Date.now() + 500;
      if (this._el.haupt.firstChild !== this._ek || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(this._ek);
      this._el.haupt.classList.remove('voll'); this._gleitAnsicht = null;
      this._ekKnoepfe();
      this._nachZeichnen();
      return;
    }
    if (this._sicht === 'Statistik' && !this._neuOffen && !this._grpDlg) {
      const det = this._el.w.querySelector(':scope > .det'); if (det) det.remove();
      this._statistik(); this._gleitAnsicht = null;
      this._nachZeichnen();
      return;
    }
    this._stBaerWahl = null;
    this._haupt(listen, gl);
    this._nachZeichnen();
    const rest = this._el.w.querySelector(':scope > .det');
    if (rest && !this._detDa) rest.remove();
  }
  // Zurück-Geste (Android): Ein Wächter-Eintrag im Browserverlauf fängt „Zurück“ ab, bis „Mein Tag“ erreicht ist.
  // Chrome überspringt beim Zurück Verlaufseinträge, die ohne Nutzeraktion angelegt wurden (History Manipulation
  // Intervention) – sonst schließt das zweite Zurück die App. Deshalb: neuen Eintrag nur mit Nutzeraktion
  // (navigator.userActivation), nach einem Zurück per history.forward() auf den vorhandenen Wächter vorspringen.
  _wache(nachZurueck) {
    if (!this._el.card.classList.contains('app')) return;
    const offen = this._menue.offen || this._sel || this._awOffen() || this._neuOffen || this._verlauf.length || (this._sicht && this._sicht !== 'Mein Tag');
    if (!offen || this._guard) return;
    if (nachZurueck) {
      this._guard = true; history.forward();
      clearTimeout(this._vorUhr); this._vorUhr = setTimeout(() => { this._guard = false; this._wacheSpaeter(); }, 400);
      return;
    }
    const ua = navigator.userActivation;
    if (ua && !ua.isActive) { this._wacheSpaeter(); return; }
    this._guard = true; history.pushState({ fueListen: 1 }, '');
  }
  _wacheSpaeter() {
    if (this._wacheL) return;
    this._wacheL = () => {
      ['pointerup', 'keydown'].forEach((t) => window.removeEventListener(t, this._wacheL, true));
      this._wacheL = null; setTimeout(() => this._wache(), 0);
    };
    ['pointerup', 'keydown'].forEach((t) => window.addEventListener(t, this._wacheL, true));
  }
  _ersetzen(box, nodes) {
    const k = this._keep;
    if (!k || !nodes.includes(k) || k.parentNode !== box) { box.replaceChildren(...nodes); return; }
    [...box.childNodes].forEach((n) => { if (n !== k) n.remove(); });
    const i = nodes.indexOf(k);
    k.before(...nodes.slice(0, i)); k.after(...nodes.slice(i + 1));
  }
  _appZiel() {
    // Die HA-App öffnet nur Links auf fremde Adressen im Browser. Läuft sie selbst über die App-Adresse,
    // bekommt der Link den Hostnamen mit Punkt am Ende; index.html leitet in Chrome auf die normale Adresse um.
    const url = this._config.app_url || (location.protocol === 'https:' ? `${location.origin}/todo_app/app/index.html` : '');
    if (!url) return '';
    try { const z = new URL(url); if (z.host === location.host) z.hostname = `${z.hostname}.`; return z.href; } catch (e) { return ''; }
  }
  _appBanner() {
    if (!/Android/.test(navigator.userAgent) || window.top !== window || matchMedia('(display-mode: standalone)').matches) return null;
    const merk = fueMerk('fue-todo-app-hinweis') || '';
    if (merk === 'fertig' || (/^\d+$/.test(merk) && Date.now() < Number(merk))) return null;
    const b = document.createElement('div'); b.className = 'appban';
    const url = this._appZiel();
    if (!url) return null;
    b.innerHTML = `<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><div class="abt"><b>To Do als eigene App</b><span>Öffnet getrennt von Home Assistant, mit eigenem Symbol.</span></div>`;
    const knoepfe = document.createElement('div'); knoepfe.className = 'abk';
    const inst = document.createElement('a'); inst.className = 'abi'; inst.textContent = 'Installieren';
    inst.href = url;
    const spaeter = document.createElement('button'); spaeter.textContent = 'Später';
    spaeter.addEventListener('click', () => { fueMerk('fue-todo-app-hinweis', String(Date.now() + 7 * 86400000)); this._zeichnen(); });
    const fertig = document.createElement('button'); fertig.textContent = 'Habe ich schon';
    fertig.addEventListener('click', () => { fueMerk('fue-todo-app-hinweis', 'fertig'); this._zeichnen(); });
    knoepfe.append(spaeter, fertig, inst); b.appendChild(knoepfe);
    return b;
  }
  _haupt(listen, gl) {
    // Gleiten nur, wenn dieselbe Ansicht neu gezeichnet wird (nicht beim Wechsel von Liste, Suche, Board, Dialog)
    const ansicht = [this._sicht, this._grpDlg ? 'g' : '', this._neuOffen ? 'n' : '', this._listMenue === this._sicht ? 'l' : '', this._suchAn ? 's' : '', this._board ? 'b' : '', this.clientWidth <= 720 ? 'h' : ''].join('|');
    const gleiten = this._gleitAnsicht === ansicht; this._gleitAnsicht = ansicht;
    if (this._grpDlg) {
      const el = this._grpDialogEl(listen);
      if (this._el.haupt.firstChild !== el || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(el);
      this._el.haupt.classList.remove('voll');
      return;
    }
    if (this._neuOffen) {
      this._ersetzen(this._el.haupt, [this._neuListe(listen, true)]);
      this._el.haupt.classList.remove('voll');
      return;
    }
    if (this._listMenue && this._listMenue === this._sicht && !['Mein Tag', 'Einkauf'].includes(this._sicht) && !this._sicht.startsWith('grp:')) {
      const el = this._listeBearbeiten(listen, gl);
      if (this._el.haupt.firstChild !== el || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(el);
      this._el.haupt.classList.remove('voll');
      return;
    }
    const h = this._heute();
    const alle = this._aufgaben();
    const sicht = this._sicht;
    const gIst = sicht.startsWith('g:');
    const gL = gIst ? gl.find((l) => 'g:' + l.n === sicht) : null;
    if (this._suchAn) { this._suchen(alle); return; }
    const grpIst = sicht.startsWith('grp:');
    const teil = alle.filter((x) => this._inSicht(x, sicht, h));
    const out = [];
    let kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.appendChild(fueTitelEl(this._titel(sicht), 22)); kopf.appendChild(b);
    if (gL) kopf.appendChild(this._minis(gL.p || []));
    const vorschlaege = sicht === 'Mein Tag' ? this._vorschlaege(alle) : null;
    if (vorschlaege) {
      const anzahl = vorschlaege.reduce((n, g) => n + g.e.length, 0);
      if (anzahl && this._vorTag !== h) { this._vorTag = h; this._vorKonto(h); }
      const vb = document.createElement('button'); vb.className = 'knopf vbk' + (this._vorOffen ? ' an' : '');
      vb.title = 'Vorschläge für heute'; vb.setAttribute('aria-label', 'Vorschläge für heute');
      vb.innerHTML = `<ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>${anzahl ? `<span>${anzahl}</span>` : ''}`;
      vb.addEventListener('click', () => { this._vorOffen = !this._vorOffen; this._zeichnen(); });
      kopf.appendChild(vb);
    }
    const su = document.createElement('button'); su.className = 'knopf'; su.title = 'Suchen'; su.setAttribute('aria-label', 'Suchen'); su.innerHTML = '<ha-icon icon="mdi:magnify"></ha-icon>';
    su.addEventListener('click', () => { this._suchAn = true; this._suche = ''; this._zeichnen(); });
    kopf.appendChild(su);
    if (teil.length && !this._brett()) {
      const wa = document.createElement('button'); wa.className = 'knopf'; wa.title = 'Auswählen'; wa.setAttribute('aria-label', 'Auswählen'); wa.appendChild(fueSym('mdi:checkbox-multiple-marked-outline'));
      wa.addEventListener('click', () => this._awStart());
      kopf.appendChild(wa);
    }
    if (sicht !== 'Mein Tag' && !grpIst) {
      // Board gibt es nur ab 721 px Kartenbreite (siehe unten), schmaler wäre der Knopf ohne Wirkung
      if (this.clientWidth > 720) {
        const bo = document.createElement('button'); bo.className = 'knopf bo'; bo.textContent = this._board ? 'Liste' : 'Board';
        bo.addEventListener('click', () => { this._board = !this._board; try { localStorage.setItem('fue-listen-board', this._board ? '1' : '0'); } catch (e) { /* egal */ } this._zeichnen(); });
        kopf.appendChild(bo);
      }
      const lo = document.createElement('button'); lo.className = 'knopf'; lo.appendChild(fueSym('mdi:pencil-outline'));
      lo.title = 'Liste bearbeiten'; lo.setAttribute('aria-label', 'Liste bearbeiten');
      lo.addEventListener('click', () => { this._listMenue = this._listMenue === sicht ? null : sicht; this._leEl = null; this._sel = null; this._zeichnen(); });
      kopf.appendChild(lo);
    }
    if (this._aw) kopf = this._aw.kopf;
    out.push(kopf);
    if (this._el.abk) this._el.abk.replaceChildren(...(!this._aw && this._el.card.classList.contains('app') && this.clientWidth <= 720 ? [...kopf.children].filter((c) => c.tagName !== 'B') : []));
    const ab = this._appBanner(); if (ab) out.push(ab);
    const dt = document.createElement('div'); dt.className = 'datum';
    dt.textContent = sicht === 'Mein Tag' ? new Date().toLocaleDateString(fueLoc(), { weekday: 'long', day: 'numeric', month: 'long' }) : `${teil.filter((x) => x.it.status === 'needs_action').length} offen`;
    dt.classList.add('vor-kopf'); out.splice(out.indexOf(kopf), 0, dt);
    if (sicht === 'Mein Tag' && teil.length) { if (!this._fo) this._fo = fueFortschritt(); out.push(this._fo.stand(teil.filter((x) => x.it.status === 'completed').length, teil.length)); }
    else if (sicht !== 'Mein Tag') { const ab = document.createElement('div'); ab.style.height = '14px'; out.push(ab); }
    if (vorschlaege && this._vorOffen && !this._aw) out.push(this._vorschlagBox(vorschlaege, h));
    if (!this._addBox) this._addBauen();
    const handy = this.clientWidth <= 720;
    const add = this._addBox;
    this._feld.unten(handy); this._feld.hinterFab(this._el.card.classList.contains('nv'));
    this._addOptZeichnen();
    this._addInp.placeholder = handy ? `Aufgabe hinzufügen${sicht === 'Mein Tag' ? '' : ' zu ' + this._titel(sicht)}` : 'Aufgabe · z. B. „Reifen wechseln morgen 9 Uhr“';
    if (!handy) out.push(add);
    const sort = (a, b2) => ((a.m.d || '9') < (b2.m.d || '9') ? -1 : (a.m.d || '9') > (b2.m.d || '9') ? 1 : 0);
    if (this._brett()) {
      const kb = document.createElement('div'); kb.className = 'kb';
      ['Offen', 'In Arbeit', 'Warten', 'Erledigt'].forEach((c) => {
        const col = document.createElement('div'); col.className = 'col';
        const z = teil.filter((x) => (x.it.status === 'completed' ? 'Erledigt' : (x.m.s && x.m.s !== 'Erledigt' ? x.m.s : 'Offen')) === c).sort(sort);
        const ch = document.createElement('div'); ch.className = 'ch'; ch.innerHTML = '<span></span><span></span>';
        ch.children[0].textContent = c; ch.children[1].textContent = z.length; col.appendChild(ch);
        z.forEach((x) => {
          const k = document.createElement('div'); k.className = 'kc'; k.draggable = true;
          k.textContent = x.it.summary; k.appendChild(this._metaZeile(x, false));
          k.addEventListener('dragstart', (e) => e.dataTransfer.setData('text', x.it.uid));
          k.addEventListener('click', () => { this._sel = x.it.uid; this._zeichnen(); });
          col.appendChild(k);
        });
        col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drop'); });
        col.addEventListener('dragleave', () => col.classList.remove('drop'));
        col.addEventListener('drop', (e) => {
          e.preventDefault(); col.classList.remove('drop');
          const x = teil.find((y) => y.it.uid === e.dataTransfer.getData('text')); if (!x) return;
          this._speichern(x.it, { ...x.m, s: c, x: c === 'Erledigt' ? fueIch(this._hass) : '', xt: c === 'Erledigt' ? new Date().toISOString() : '' }, { status: c === 'Erledigt' ? 'completed' : 'needs_action' });
        });
        kb.appendChild(col);
      });
      out.push(kb);
    } else {
      const offen = teil.filter((x) => x.it.status === 'needs_action');
      if (sicht === 'Mein Tag') {
        const mitternacht = new Date(); mitternacht.setHours(0, 0, 0, 0);
        const neu = (x) => (x.m.c && new Date(x.m.c) >= mitternacht ? x.m.c : '');
        offen.sort((a, b2) => (neu(b2) > neu(a) ? 1 : neu(b2) < neu(a) ? -1 : 0) || sort(a, b2));
        const hh = this._heute(); const pos = (x) => (x.m.mo && x.m.mo.d === hh ? x.m.mo.p : null);
        if (offen.some((x) => pos(x) !== null)) { const mit = offen.filter((x) => pos(x) !== null).sort((a, b2) => pos(a) - pos(b2)); const ohne = offen.filter((x) => pos(x) === null); offen.splice(0, offen.length, ...mit, ...ohne); }
      }
      const lr = this._lokalReihe && this._lokalReihe.bis > Date.now() ? this._lokalReihe.keys : null;
      if (lr) { const ix = (x) => { const i = lr.indexOf(x.it.uid); return i < 0 ? 1e6 : i; }; offen.sort((a, b2) => ix(a) - ix(b2)); }
      const fertig = teil.filter((x) => x.it.status === 'completed');
      const fr = this._frisch && Date.now() - this._frisch.t < 15000 ? this._frisch : null;
      const fi = fr ? offen.findIndex((x) => x.it.summary === fr.n && x.m.c === fr.c) : -1;
      if (fi > 0) offen.unshift(...offen.splice(fi, 1));
      offen.forEach((x) => out.push(...this._zeile(x, sicht === 'Mein Tag' || grpIst, !grpIst)));
      if (!offen.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = sicht === 'Mein Tag' ? 'Nichts für heute geplant' : 'Alles erledigt'; out.push(l); }
      if (fertig.length) {
        const z = document.createElement('div'); z.className = 'zw'; fueTaste(z); z.setAttribute('aria-expanded', this._fertigAuf ? 'true' : 'false');
        const za = document.createElement('span'); za.className = 'anz'; za.textContent = fertig.length;
        z.append(fueSym(this._fertigAuf ? 'mdi:chevron-down' : 'mdi:chevron-right'), document.createTextNode('Erledigt'), za);
        z.addEventListener('click', () => {
          // Zu: die erledigten Zeilen klappen erst zu; auf: sie blenden beim Neuzeichnen ein (fueGleiten). Der Pfeil dreht sich.
          const auf = !this._fertigAuf;
          const los = () => { this._fertigAuf = auf; this._zeichnen(); fuePfeilDrehen(this._el.haupt.querySelector(':scope > .zw'), auf); };
          if (auf) los(); else fueAbschnittZu(z, los);
        }); out.push(z);
        if (this._fertigAuf) fertig.forEach((x) => out.push(...this._zeile(x, false)));
      }
    }
    if (handy && !alle.some((y) => y.it.uid === this._sel)) out.push(add);
    // Blatt, das gerade herunterfährt (z. B. nach dem Löschen der Aufgabe), bleibt bis zum Ende stehen
    if (this._keep && this._keep._zu && this._keep.parentNode === this._el.haupt && !out.includes(this._keep)) out.push(this._keep);
    this._ersetzen(this._el.haupt, out);
    fueFlugPruefen(this.shadowRoot, this._el.haupt, this._flug, () => { this._flug = null; });
    if (this._vorWinken) { const vb = this._el.haupt.querySelector('.vor'); if (vb) { this._vorWinken = false; requestAnimationFrame(() => fueBaerWinken(this.shadowRoot, vb)); } }
    this._el.haupt.classList.toggle('voll', handy);
    { const blatt = handy && !!this._el.haupt.querySelector(':scope > .det'); const ob = blatt ? 'none' : ''; document.documentElement.style.overscrollBehaviorY = ob; if (document.body) document.body.style.overscrollBehaviorY = ob; }
    if (sicht !== 'Mein Tag') this._ziehbar(this._el.haupt, 'y', true, (keys, uid) => this._aufgabeVerschieben(keys, uid));
    else this._ziehbar(this._el.haupt, 'y', true, (keys) => this._meinTagReihe(keys));
    const x = alle.find((y) => y.it.uid === this._sel);
    if (x && this.clientWidth > 720) {
      this._el.w.classList.add('mitdet');
      const det = this._detail(x, listen);
      if (det.parentNode !== this._el.w) this._el.w.appendChild(det);
      this._detDa = true;
    }
    this._detLage(); this._awMalen();
    if (gleiten) fueGleitAnwenden(this._gleitVor);
    this._gleitVor = null;
  }
  // Kurze Meldung unten in der Mitte, am Handy über der Leiste. false: diese Karte ist gerade nicht zu sehen.
  _hinweis(text, ms) {
    if (!this.isConnected || !this.offsetParent && !this.getClientRects().length) return false;
    let s = this.shadowRoot.querySelector('.meld');
    if (!s) { s = document.createElement('div'); s.className = 'meld'; s.setAttribute('role', 'status'); this.shadowRoot.appendChild(s); }
    s.textContent = text; s.classList.remove('zu'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    clearTimeout(this._meldUhr); this._meldUhr = setTimeout(() => { s.classList.add('zu'); this._meldUhr = setTimeout(() => s.remove(), 250); }, ms);
    return true;
  }
  _netzMalen(neu) {
    const z = this._netz;
    // neu: gerade gebauter Teil, der noch nicht im Shadow-DOM hängt (Kopf der Navigation)
    [...this.shadowRoot.querySelectorAll('.netz'), ...(neu ? neu.querySelectorAll('.netz') : [])].forEach((n) => {
      n.hidden = !z; if (!z) return;
      n.classList.toggle('off', !z.on); n.title = z.lang || '';
      n.innerHTML = `<ha-icon icon="${z.on ? 'mdi:sync' : 'mdi:cloud-off-outline'}"></ha-icon><span></span>`; n.lastChild.textContent = (n.closest('.me') && z.knapp) || z.text;
      n.onclick = z.lang ? () => fueOffline.hinweis(z.lang, 5000) : null; n.style.cursor = z.lang ? 'pointer' : '';
    });
    const me = (neu && neu.querySelector('.met')) || this.shadowRoot.querySelector('.me .met'); if (me) me.hidden = !!z;
  }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueListen.prototype, FUE_AUSWAHL, FUE_AG_DATEN, FUE_AG_ORDNER, FUE_AG_LEISTE, FUE_AG_ZEILEN, FUE_AG_ZIEHEN, FUE_AG_AUSWAHL, FUE_AG_DETAIL, FUE_AG_DATEIEN, FUE_AG_NOTIZ, FUE_AG_EINGABE, FUE_AG_MENUE, FUE_STATISTIK);
if (!customElements.get('todo-app-listen')) customElements.define('todo-app-listen', FueListen);
