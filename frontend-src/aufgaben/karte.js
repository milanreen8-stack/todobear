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
      .w.mitdet{grid-template-columns:200px minmax(0,1fr)}
      .w > .det{position:fixed;top:var(--header-height, 56px);right:0;bottom:0;width:var(--detb, 340px);max-width:calc(100vw - 120px);z-index:6;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;background:var(--primary-background-color);border-left:1px solid var(--divider-color);box-shadow:var(--m-sch3);padding:14px 16px 24px}
      .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 16px)}
      .det .dzu{position:absolute;top:10px;right:10px;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}.det .dzu:hover{background:rgba(var(--rgb-primary-text-color,255,255,255),.08)}
      .det .dgriff{position:fixed;top:var(--header-height, 56px);bottom:0;right:calc(var(--detb, 340px) - 4px);width:8px;cursor:col-resize;z-index:7;touch-action:none}
      .det .dgriff::after{content:'';position:absolute;left:3px;top:50%;width:2px;height:40px;margin-top:-20px;border-radius:2px;background:var(--divider-color)}
      .det .dgriff:hover::after,.det .dgriff.zieht::after{background:var(--primary-color)}
      .w.ueber > .det{left:var(--detl, 220px);width:auto;max-width:none}
      .w.ueber.mitdet > .haupt{padding-right:16px;visibility:hidden}
      .w.ueber .det .dgriff{display:none}
      ha-card.app .w.ueber > .det{top:20px}
      .det .titel{margin-right:34px}
      .nav{background:transparent;border-right:1px solid var(--divider-color);padding:12px 10px 12px 4px;display:flex;flex-direction:column;gap:2px}
      .me{display:flex;align-items:center;gap:8px;padding:2px 6px 12px;font-size:12px;color:var(--secondary-text-color)}
      .av{width:26px;height:26px;border-radius:50%;color:#fff;font-size:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex:none}
      .li{display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:9px;cursor:pointer;font-size:14px}
      .li.an{background:rgba(var(--rgb-primary-color),.18)}
      .li ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
      .li i{font-style:normal;margin-left:auto;font-size:12px;color:var(--secondary-text-color)}
      .trenn{height:1px;background:var(--divider-color);margin:6px 4px}
      .neu{color:var(--primary-color);cursor:pointer;padding:8px 9px;font-size:14px}
      .li.neu{--mdc-icon-size:20px}
      .ogr{border-radius:9px}.ogr .ordner .pf{--mdc-icon-size:18px;margin-left:2px;color:var(--secondary-text-color);transition:transform .2s ease}.ogr.zu .ordner .pf{transform:rotate(-90deg)}.ogr .ordner i{margin-left:auto}.ogr .ordner .omk{background:none;border:none;padding:0 2px;margin:0;color:var(--secondary-text-color);cursor:pointer;display:flex;opacity:0;--mdc-icon-size:18px}.ogr .ordner:hover .omk,.ogr .ordner .omk.an{opacity:1}@media (pointer:coarse){.ogr .ordner .omk{opacity:1}}@media (pointer:fine){.ogr .ordner .omk{display:none}.ogr .ordner:hover .omk,.ogr .ordner .omk.an{display:flex}.ogr .ordner:hover>i,.ogr .ordner:has(.omk.an)>i{display:none}}.okids{overflow:hidden;transition:max-height .25s ease;margin-left:17px;padding-left:3px;border-left:1px solid var(--divider-color)}.ogr.zu .okids{max-height:0}.okids:has(.zieht){overflow:visible}.ogr:has(.okids .zieht){z-index:3;position:relative}.ogr.drop>.ordner{background:rgba(var(--rgb-primary-color),.22);outline:1px dashed var(--primary-color);outline-offset:-1px}.okids.raus{border-left-color:var(--primary-color)}.ogr.zieht{position:relative;z-index:3;box-shadow:var(--m-sch2);background:var(--card-background-color)}.ogr.sort{touch-action:pan-x pan-y}.omen{display:flex;flex-direction:column;margin:2px 6px 6px 26px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:10px;overflow:hidden}.omen button{background:none;border:none;text-align:left;padding:9px 12px;font:inherit;font-size:14px;color:var(--primary-text-color);cursor:pointer;display:flex;gap:8px;align-items:center;--mdc-icon-size:18px}.omen button:hover{background:var(--secondary-background-color)}.omen button.rot{color:var(--error-color,#db4437)}.li.neu .ng{margin-left:auto;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:0;--mdc-icon-size:20px}.li.neu .ng:hover{color:var(--primary-color)}
      .sk{display:flex;align-items:center;gap:8px;margin:4px 0 10px}.sk input{flex:1;min-width:0;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:12px;color:var(--primary-text-color);font:inherit;font-size:16px;padding:10px 12px}
      .sk button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:6px;--mdc-icon-size:22px}
      .fund{display:inline-flex;width:100%;box-sizing:border-box;align-items:center;gap:5px;margin-top:4px;font-size:13px;line-height:18px;color:var(--primary-text-color);--mdc-icon-size:15px}.fund ha-icon{flex:none;color:var(--secondary-text-color)}
      .fund .ft{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fund .ft + span{flex:none;color:var(--secondary-text-color)}
      .tt mark{background:rgba(var(--rgb-primary-color),.35);color:inherit;border-radius:3px;padding:0 1px}.sz{font-size:12px;color:var(--secondary-text-color);margin:12px 4px 4px}
      .appdl{display:flex;align-items:center;gap:10px;margin-top:12px;padding:8px 9px;border-top:1px solid var(--divider-color);font-size:13px;color:var(--secondary-text-color);text-decoration:none;--mdc-icon-size:18px;border-radius:0 0 8px 8px}
      .appdl:hover{color:var(--primary-color)}
      @media (max-width:720px),(pointer:coarse){.appdl{display:none}}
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
      .add{display:flex;gap:6px;background:var(--secondary-background-color);border-radius:12px;padding:6px 6px 6px 12px;margin-bottom:8px;align-items:center}
      .add input{flex:1;min-width:0;background:transparent;border:none;color:var(--primary-text-color);font:inherit;font-size:15px;outline:none;height:32px}
      .add{padding:8px 8px 8px 14px} .add input{font-size:16px;height:38px}
      .add{background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);box-shadow:0 2px 10px rgba(0,0,0,.25);transition:border-color .15s,box-shadow .15s}
      .add:focus-within{border-color:rgba(var(--rgb-primary-text-color,255,255,255),.38)}
      .add input::placeholder{color:var(--secondary-text-color);opacity:1}
      .add button{background:var(--primary-color);color:var(--text-primary-color,#fff);border:none;border-radius:10px;height:34px;width:40px;font-size:20px;cursor:pointer}
      .add{flex-wrap:wrap}
      .add{position:relative}
      .add .opt{flex-basis:100%;display:flex;gap:6px;padding:4px 0 0;overflow-x:auto;scrollbar-width:none}
      .add .och{position:relative;display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:5px;border:1px solid var(--divider-color);font-size:12px;color:var(--secondary-text-color);white-space:nowrap;cursor:pointer;flex:none;user-select:none;-webkit-tap-highlight-color:transparent}
      .add .och.an{color:var(--primary-color);border-color:var(--primary-color)}
      .add .och ha-icon{--mdc-icon-size:15px}
      .add .och .ox{margin-left:2px;padding:0 2px;font-size:11px}
      .add .odat{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;bottom:0;border:0;padding:0}
      .add .omen::-webkit-scrollbar{display:none}.add .omen{scrollbar-width:none;position:absolute;bottom:calc(100% + 6px);z-index:8;min-width:190px;max-width:min(300px,calc(100% - 8px));max-height:50vh;overflow-y:auto;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;box-shadow:var(--m-sch2);padding:4px 0}
      .add .oit{display:flex;align-items:center;gap:10px;padding:8px 14px;font-size:14px;cursor:pointer;white-space:nowrap}
      .add .oit ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
      .add .oit.an{color:var(--primary-color)}.add .oit.an ha-icon{color:var(--primary-color)}
      .add .oit:active{background:rgba(var(--rgb-primary-color),.12)}
      .add .otr{height:1px;background:var(--divider-color);margin:4px 0}
      .add:not(.unten) .omen{bottom:auto;top:calc(100% + 6px)}
      .haupt.voll{padding-bottom:128px}
      .add.unten{transition:transform .12s ease-out;position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:6;margin:0;background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);box-shadow:0 -4px 18px rgba(0,0,0,.35);padding:10px 10px 10px 16px}
      .add.unten input{font-size:16px;height:42px}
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
      .sub.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s .06s ease-out forwards}
      .sub.tick .stx{animation:fue-sub-grau .25s ease-out}
      @keyframes fue-sub-grau{from{color:var(--primary-text-color);text-decoration-color:transparent}}
      .t.tick .tt{animation:fue-ek-grau .2s ease-out}
      @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
      @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
      @media (prefers-reduced-motion: reduce){.t,.t.tick .cb,.t.tick .cb path,.t.tick .tt,.sub.tick .cb,.sub.tick .cb path,.sub.tick .stx{animation:none;transition:none}.t.tick .cb path,.sub.tick .cb path{stroke-dashoffset:0}}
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
      .abh{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
      .abc{display:inline-flex;align-items:center;gap:4px;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:16px;padding:3px 4px 3px 10px;font-size:13px;--mdc-icon-size:14px}
      .abc.ok{opacity:.55;text-decoration:line-through}.abc button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:2px}
      .abs{width:100%;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:10px;color:var(--primary-text-color);padding:8px 10px;font:inherit;font-size:13px;margin-bottom:4px}
      .abv{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;border-bottom:1px solid var(--divider-color);color:var(--primary-text-color);font:inherit;font-size:13px;padding:7px 4px;cursor:pointer;text-align:left;--mdc-icon-size:15px}
      .abv small{margin-left:auto;color:var(--secondary-text-color);font-size:11px}
      .dhin{font-size:12px;color:var(--warning-color,#ffb74d);margin:-4px 0 8px;display:none}.dhin.an{display:block}
      .rot{color:var(--red-color,#f44336)}
      .tg{padding:1px 7px;border-radius:8px;font-size:11px;background:rgba(var(--rgb-primary-color),.18);color:var(--primary-text-color)}
      .st{color:var(--secondary-text-color);font-size:16px;line-height:1;cursor:pointer;padding:0 2px}.st.an{color:#ffca28}
      .sonne{color:var(--secondary-text-color);font-size:16px;line-height:1;cursor:pointer;padding:0 4px;opacity:0;transition:opacity .15s}
      .t:hover .sonne,.sonne.an{opacity:1}.sonne.an{color:var(--primary-color)}
      @media (max-width:720px){.sonne{display:none}}
      .zw{font-size:12px;color:var(--secondary-text-color);margin:12px 2px 4px;cursor:pointer}
      .det{background:transparent;padding:14px 12px;border-left:1px solid var(--divider-color)}
      .det input,.det textarea,.det select{width:100%;box-sizing:border-box;background:var(--input-fill-color,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-bottom:1px solid var(--input-idle-line-color,var(--divider-color));border-radius:4px 4px 0 0;font:inherit;font-size:14px;padding:9px 10px;outline:none;transition:border-color .15s}
      .det input:focus,.det textarea:focus,.det select:focus{border-bottom:2px solid var(--primary-color);padding-bottom:8px}
      .det select{appearance:none;-webkit-appearance:none;padding-right:30px;cursor:pointer;height:40px;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 16px) 18px,calc(100% - 11px) 18px;background-size:5px 5px;background-repeat:no-repeat}
      .det select.leer{color:var(--secondary-text-color)}
      .dkopf{display:flex;align-items:center;gap:10px;margin:2px 34px 14px 0}
      .dkopf .cb{width:24px;height:24px}.dkopf.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .det .dkopf .titel{font-size:22px;font-weight:500;background:transparent;padding:6px 2px;border-radius:0}
      .dkopf.ok .titel{text-decoration:line-through;color:var(--secondary-text-color)}
      .dl{font-size:12px;color:var(--secondary-text-color);margin:14px 0 6px}
      .sbox{background:var(--secondary-background-color);border-radius:var(--ha-card-border-radius,12px);padding:2px 12px}
      .sub{display:flex;align-items:center;gap:10px;padding:9px 0;font-size:14px;border-bottom:1px solid var(--divider-color)}
      .sub:last-child{border-bottom:none}
      .sub .cb{width:18px;height:18px;border-width:2px}
      .sub.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .sub .stx{flex:1;min-width:0;word-break:break-word}
      .sub.ok .stx{text-decoration:line-through;color:var(--secondary-text-color)}
      .sub .stx[contenteditable]{outline:none;cursor:text;border-radius:3px;padding:2px 3px;margin:-2px -3px;-webkit-user-select:text;user-select:text}
      .sub .stx[contenteditable]:focus{box-shadow:inset 0 -2px 0 var(--m-p, var(--primary-color));text-decoration:none;color:var(--primary-text-color)}
      .sub .x{background:none;border:none;padding:0;color:var(--secondary-text-color);cursor:pointer;--mdc-icon-size:18px;display:flex;opacity:.7}
      .sub .griff{--mdc-icon-size:18px;padding:2px 0 2px 8px;opacity:.7}
      @media (pointer:coarse){.sub .griff{padding:8px 4px 8px 12px;margin:-8px -4px -8px 0;--mdc-icon-size:20px}}
      .sub.zieht{position:relative;z-index:3;margin:0 -12px;padding-left:12px;padding-right:12px;border-radius:14px;background:var(--m-sfhh,var(--secondary-background-color));box-shadow:var(--m-sch3,0 4px 14px rgba(0,0,0,.3))}
      .sub.raufgabe{color:var(--m-p,var(--primary-color));font-weight:600;--mdc-icon-size:22px}
      .sub .stx:not([contenteditable]){cursor:text;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
      .sub.neu{color:var(--primary-color);--mdc-icon-size:20px}
      .det .sub.neu input{background:transparent;border:none;padding:0;height:auto;font-size:14px}
      .det .sub.neu input:focus{border:none;padding:0}
      .tgl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
      .tk{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border-radius:10px;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer;--mdc-icon-size:19px;transition:background-color .15s,border-color .15s,color .15s}
      .tk ha-icon{color:var(--secondary-text-color)}
      .tk.sonnig.an{border-color:var(--primary-color);background:rgba(var(--rgb-primary-color),.14);color:var(--primary-color)}.tk.sonnig.an ha-icon{color:var(--primary-color)}
      .tk.wichtig.an{border-color:var(--amber-color,#ffc107);background:rgba(255,193,7,.12)}.tk.wichtig.an ha-icon{color:var(--amber-color,#ffc107)}
      .dg2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
      .mitvers{position:relative}
      .ohnep{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:12px;line-height:16px;color:var(--m-onv,var(--secondary-text-color))}.ohnep ha-icon{flex:none}
      .det input.vers{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;padding:0;border:none}
      .tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .tgc{display:inline-flex;align-items:center;gap:3px;padding:4px 4px 4px 9px;border-radius:6px;background:rgba(var(--rgb-primary-color),.15);font-size:12px}
      .tgc button{background:none;border:none;padding:0;color:var(--secondary-text-color);cursor:pointer;--mdc-icon-size:15px;display:flex}
      .det input.tgn{width:90px;height:30px;padding:4px 9px;font-size:12px;border-radius:6px;border:1px dashed var(--divider-color);background:transparent}
      .det input.tgn:focus{border:1px solid var(--primary-color);padding:4px 9px}
      .dfuss{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:18px;padding-top:12px;border-top:1px solid var(--divider-color);font-size:12px;color:var(--secondary-text-color)}
      .eweg{min-width:36px;height:36px;padding:0;border-radius:10px;border:none;background:none;color:var(--red-color,#f44336);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:21px;margin-left:auto;font:inherit;transition:background-color .15s,color .15s,padding .22s cubic-bezier(.2,.8,.2,1)}
      .eweg:hover{background:rgba(244,67,54,.1)}
      .eweg .sk{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-size:14px;font-weight:600;transition:max-width .22s cubic-bezier(.2,.8,.2,1),opacity .15s,margin .22s}
      .eweg.sicher{background:#dc2626;color:#fff;padding:0 13px 0 9px}
      .eweg.sicher .sk{max-width:80px;opacity:1;margin-left:6px}
      .weg{color:var(--red-color,#f44336)}
      .kb{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:6px}
      .col{background:var(--secondary-background-color);border-radius:11px;padding:8px;min-height:300px;display:flex;flex-direction:column;gap:6px}
      .col.drop{outline:2px dashed var(--primary-color)}
      .ch{display:flex;justify-content:space-between;font-size:12px;color:var(--secondary-text-color);padding:0 2px 2px}
      .kc{background:var(--card-background-color);border-radius:9px;padding:9px;cursor:grab;font-size:14px}
      .leer{text-align:center;color:var(--secondary-text-color);padding:30px 0}
      .gh{font-size:11px;color:var(--secondary-text-color);padding:6px 9px 2px;text-transform:uppercase;letter-spacing:.04em}
      .mini{display:inline-flex;margin-left:auto}.mini .av{width:20px;height:20px;font-size:11px;margin-left:-5px;border:2px solid var(--secondary-background-color)}
      .li .mini + i{margin-left:6px}
      .kopf .mini .av{width:24px;height:24px;font-size:11px;border-color:var(--card-background-color)}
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
      .det .nlink input{flex:1;min-width:0;width:auto;height:auto;border:none !important;background:none !important;outline:none !important;box-shadow:none;padding:0 !important;font:inherit;font-size:14px;color:inherit;border-radius:0}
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
        .w,.w.mitdet{grid-template-columns:minmax(0,1fr)}
        .w > .det{position:static;width:auto;max-width:none;box-shadow:none;background:transparent;overflow:visible;padding:14px 12px}
        .w.mitdet > .haupt{padding-right:16px}
        .det .dgriff,.det .dzu{display:none}
        .nav{display:none}.chips{display:flex}
        .w > .det{border-left:none;border-top:1px solid var(--divider-color)}
        .haupt > .det{background:rgba(var(--rgb-primary-color),.10);border:none;border-radius:0 0 13px 13px;margin:-4px 0 10px;padding:12px 12px 14px}
        .wr:has(.t.sel){border-radius:13px 13px 0 0}
        .t.sel{background:rgba(var(--rgb-primary-color),.18);border-color:transparent;border-radius:13px 13px 0 0}
        .knopf.bo{display:none}
        ha-card.app .chips,ha-card.nv .chips{display:none}
        ha-card.app .appbar{display:flex}
        ha-card.app .kopf{display:none}
        .haupt > .det .dkopf{display:none}
        ha-card.app .kopf + .datum{margin-top:2px}
        ha-card.nv .nav{display:flex;position:fixed;left:0;top:0;bottom:0;width:min(82vw,310px);z-index:20;overflow-y:auto;background:var(--card-background-color,#1c1c1c);border-right:none;padding:calc(env(safe-area-inset-top) + 14px) 10px 20px;transform:translateX(-105%);transition:transform .22s cubic-bezier(.3,0,.8,.15),box-shadow 0s .22s;box-shadow:none}
        ha-card.nv.menu .nav{transform:none;box-shadow:var(--m-sch3);transition:transform .3s cubic-bezier(.2,0,0,1)}
        ha-card.nv .nav .li{padding-top:13px;padding-bottom:13px}
        ha-card.nv.menu .schleier{opacity:1;visibility:visible;transition:opacity .3s cubic-bezier(.2,0,0,1)}
      }
      .appbar{display:none;align-items:center;gap:6px;padding:8px 8px 2px 4px}
      .appbar .menuk{width:44px;height:44px;border:none;background:none;color:var(--primary-text-color);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px}
      .appbar .abt{font-size:22px;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .appbar .abk{display:flex;align-items:center;gap:6px;padding-right:6px}
      /* blendet zusammen mit dem Menü ein und aus, statt in einem Bild zu erscheinen */
      .schleier{position:fixed;inset:0;z-index:19;background:var(--m-scrim);opacity:0;visibility:hidden;touch-action:manipulation;transition:opacity .22s,visibility 0s .22s}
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
      ${FUE_M3_BASIS}${FUE_M3_LISTEN}${FUE_STAT_CSS}${FUE_AW_CSS}
    </style><ha-card><div class="appbar"><button class="menuk" aria-label="Listen"><ha-icon icon="mdi:menu"></ha-icon></button><span class="netz" role="status" hidden></span><span class="abt"></span><span class="abk"></span></div><div class="chips"></div><div class="w"><div class="nav"></div><div class="haupt"></div></div><div class="schleier"></div><nav class="leiste" aria-label="Bereiche"><div class="lp"></div><button class="fab" aria-label="Neue Aufgabe"><ha-icon icon="mdi:plus"></ha-icon></button></nav></ha-card>`;
    const r = this.shadowRoot;
    this._el = { leiste: r.querySelector('.leiste'), chips: r.querySelector('.chips'), w: r.querySelector('.w'), nav: r.querySelector('.nav'), haupt: r.querySelector('.haupt'), card: r.querySelector('ha-card'), abt: r.querySelector('.abt'), abk: r.querySelector('.abk') };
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
      const zu = () => card.classList.remove('menu');
      r.querySelector('.menuk').addEventListener('click', () => card.classList.add('menu'));
      this._verlauf = []; this._guard = false;
      window.addEventListener('popstate', (ev) => {
        if (ev.state && ev.state.fueListen) { this._guard = true; clearTimeout(this._vorUhr); return; }
        this._guard = false;
        if (card.classList.contains('menu')) zu();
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
    // Handy (App und HA-Seite): Navigationsmenü von links; Tablet: ausgeklappte Schiene. Schleier, Auswahl oder Wischen nach links schließen.
    {
      const card = this._el.card;
      const zu = () => { card.classList.remove('menu'); this._el.w.classList.remove('breit'); this._railSymbol(); };
      this._menuZu = () => setTimeout(zu, 120);
      r.querySelector('.schleier').addEventListener('click', zu);
      this._el.nav.addEventListener('click', (e) => { if (e.target.closest('.li') && !e.target.closest('.ordner')) setTimeout(zu, 120); });
      let x0 = null;
      this._el.nav.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      this._el.nav.addEventListener('touchend', (e) => { if (x0 !== null && e.changedTouches[0].clientX - x0 < -60) zu(); x0 = null; }, { passive: true });
      // FAB: Eingabefeld der aktuellen Ansicht öffnen (Aufgaben oder Einkauf)
      r.querySelector('.fab').addEventListener('click', () => {
        const ek = this._sicht === 'Einkauf' && this._ek;
        fueFeldMitTastatur(ek ? this._ek._el && this._ek._el.eingabe : this._addBox, r.querySelector('.leiste'));
        card.classList.add('eingeben');
        if (ek) { this._ek.setAttribute('eingeben', ''); const i = this._ek._el && this._ek._el.inp; if (i) i.focus(); return; }
        if (this._addInp) this._addInp.focus();
      });
    }
  }
  _railSymbol() { const rk = this._el && this._el.nav.querySelector('.rk'); if (rk) rk.replaceChildren(fueSym(this._el.w.classList.contains('breit') ? 'mdi:menu-open' : 'mdi:menu')); }
  /** Einkauf in der Listen-Karte: Knöpfe in der App-Leiste aktuell halten, FAB-Eingabe wieder schließen */
  _ekAnbinden() {
    const ek = this._ek;
    ek.addEventListener('fue-ek', () => { if (this._sicht === 'Einkauf') this._ekKnoepfe(); });
    ek.addEventListener('fue-aw', () => { this._el.card.classList.toggle('ekauswahl', !!ek._aw); this._ekKnoepfe(); setTimeout(() => this._wache(), 0); });
    ek.addEventListener('fue-ek-zu', () => { ek.removeAttribute('eingeben'); this._el.card.classList.remove('eingeben'); });
    ek.addEventListener('fue-ek-auf', () => { if (this._sicht !== 'Einkauf' || !this._el.card.classList.contains('nv')) return; ek.setAttribute('eingeben', ''); this._el.card.classList.add('eingeben'); });
    ek.addEventListener('focusout', () => setTimeout(() => {
      if (!ek.hasAttribute('eingeben')) return;
      const a = ek.shadowRoot && ek.shadowRoot.activeElement; const box = ek._el && ek._el.eingabe;
      if ((box && a && box.contains(a)) || (ek._el && ek._el.inp && ek._el.inp.value)) return;
      ek.removeAttribute('eingeben'); this._el.card.classList.remove('eingeben');
    }, 120));
  }
  /** Am Handy in der App: „Läden bearbeiten“ und „Einkaufsmodus“ als Symbole in der App-Leiste (wie Suche bei Aufgaben) */
  _ekKnoepfe() {
    const ek = this._ek; const abk = this._el.abk; if (!ek || !abk) return;
    const app = this._el.card.classList.contains('app');
    ek.toggleAttribute('appleiste', app); ek.toggleAttribute('seite', this.hasAttribute('seite'));
    if (!app || this._sicht !== 'Einkauf' || this.clientWidth > 720) return;
    const k = (icon, titel, an, fn) => {
      const b = document.createElement('button'); b.className = 'knopf' + (an ? ' an' : ''); b.title = titel; b.setAttribute('aria-label', titel); b.setAttribute('aria-pressed', an ? 'true' : 'false');
      b.appendChild(fueSym(icon)); b.addEventListener('click', fn); return b;
    };
    if (ek._aw) { abk.replaceChildren(); return; }
    abk.replaceChildren(k('mdi:store-edit-outline', 'Läden bearbeiten', !!ek._lEdit, () => ek._laedenUmschalten()), ...(ek._gross || ek._lEdit || !ek._items.length ? [] : [k('mdi:checkbox-multiple-marked-outline', 'Auswählen', false, () => ek._awStart())]), k('mdi:cart-check', 'Einkaufsmodus', !!ek._gross, () => ek._modus(!ek._gross, true)));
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
  _slug() { const p = this._person(); return p ? p.split('.')[1] : ''; }
  _bewohner() {
    const app = fueApp(this._hass);
    return app ? [...(app.a.persons || [])].sort() : [];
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
  _entVon(uid) { return this._gEnt && this._gItems.some((i) => i.uid === uid) ? this._gEnt : this._ent; }
  _titel(k) { return k === 'Einkauf' ? this._ekName() : k.startsWith('g:') ? k.slice(2) : k.startsWith('grp:') ? k.slice(4) : k; }
  /** Eigene Person. Durchsucht alle Entitäten und wird beim Zeichnen je Aufgabe gebraucht, darum je Stand von hass gemerkt */
  _person() {
    if (this._personVon !== this._hass) { this._personVon = this._hass; this._personId = this._personSuchen(); }
    return this._personId;
  }
  _personSuchen() {
    const uid = this._hass.user && this._hass.user.id;
    const p = Object.values(this._hass.states).find((s) => s.entity_id.startsWith('person.') && s.attributes.user_id === uid);
    const app = fueApp(this._hass);
    return p && app && (app.a.persons || []).includes(p.entity_id) ? p.entity_id : null;
  }
  _rollZiel() {
    if (!this._io) return;
    const z = this._sicht === 'Einkauf' ? (this._ek && this._ek.shadowRoot && this._ek.shadowRoot.querySelector('#titel')) : this._el.haupt.querySelector(':scope > .kopf b');
    if (z === this._ioZiel) return;
    if (this._ioZiel) this._io.unobserve(this._ioZiel);
    this._ioZiel = z || null;
    if (z) this._io.observe(z); else this._el.card.classList.remove('gerollt');
  }
  _heute() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  _meta(it, geteilt) {
    const d = it.description || '';
    let m = {};
    if (d.startsWith('⚙')) { try { m = JSON.parse(d.slice(1).trim()); } catch (e) { m = {}; } }
    m = { l: '', tg: [], day: '', d: '', r: '', rn: 0, s: '', sub: [], no: '', nach: [], ...m };
    if (geteilt) { m.day = (m.dy || {})[this._slug()] || ''; m.mo = (m.mdo || {})[this._slug()] || null; }
    return m;
  }
  _kopie(m) { return { ...m, sub: [...(m.sub || []).map((s) => [...s])], tg: [...(m.tg || [])], nach: [...(m.nach || [])], dy: { ...(m.dy || {}) }, mdo: { ...(m.mdo || {}) } }; }
  _fuerEnt(m, ent) {
    const mm = this._kopie(m);
    if (ent === this._gEnt) { const sl = this._slug(); if (m.day) mm.dy[sl] = m.day; else delete mm.dy[sl]; delete mm.day; if (m.mo) mm.mdo[sl] = m.mo; else delete mm.mdo[sl]; delete mm.mo; } else { delete mm.dy; delete mm.mdo; }
    if (!mm.mo) delete mm.mo; if (mm.mdo && !Object.keys(mm.mdo).length) delete mm.mdo; if (!mm.nach || !mm.nach.length) delete mm.nach;
    delete mm.st; // seit Format 2 entfallen (docs/data-format.md)
    return mm;
  }
  _ekName() {
    const e = this._hass.states[this._config.einkauf]; const k = this._hass.states[this._config.konfig];
    const emo = fueKA(k).emoji;
    return `${emo ? emo + ' ' : ''}${(e && e.attributes.friendly_name) || 'Einkauf'}`;
  }
  _merker() { return this._items.find((i) => i.summary === '⚙ Listen'); }
  _listen() {
    const mk = this._merker(); let l = [];
    if (mk) { try { l = JSON.parse((mk.description || '[]')); } catch (e) { l = []; } }
    const aus = this._items.filter((i) => i.summary !== '⚙ Listen').map((i) => this._meta(i).l).filter(Boolean);
    l = [...new Set([...(l.length ? l : ['Aufgaben']), ...aus])];
    return l;
  }
  _gMerker() { return this._gItems.find((i) => i.summary === '⚙ Listen'); }
  _gAlle() {
    const mk = this._gMerker(); let l = [];
    if (mk) { try { l = JSON.parse(mk.description || '[]'); } catch (e) { l = []; } }
    return Array.isArray(l) ? l.filter((x) => x && x.n) : [];
  }
  _geteilt() { const p = this._person(); return p && this._gEnt ? this._gAlle().filter((l) => (l.p || []).includes(p)) : []; }
  _gListenSpeichern(l) {
    if (!this._gEnt) return Promise.resolve();
    const mk = this._gMerker();
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._gEnt, item: mk.uid, description: JSON.stringify(l) });
    return this._svc('todo', 'add_item', { entity_id: this._gEnt, item: '⚙ Listen', description: JSON.stringify(l) })
      .then(() => setTimeout(() => { const m = this._gMerker(); if (m) this._svc('todo', 'update_item', { entity_id: this._gEnt, item: m.uid, status: 'completed' }); }, 800));
  }
  _sortSpeichern(keys) {
    const ls = this._listen();
    const eig = keys.filter((k) => !k.startsWith('g:')).flatMap((k) => (k.startsWith('grp:') ? ls.filter((x) => this._gruppe(x) === k.slice(4)) : [k]));
    const g = keys.filter((k) => k.startsWith('g:')).map((k) => k.slice(2));
    if (eig.length) this._listenSpeichern(eig);
    if (g.length) {
      const alle = this._gAlle(); const sicht = new Set(g); let i = 0;
      const neu = alle.map((l) => (sicht.has(l.n) ? alle.find((y) => y.n === g[i++]) : l));
      if (neu.some((l, j) => l !== alle[j])) this._gListenSpeichern(neu);
    }
  }
  _vorKonto(h) {
    const key = 'fue-listen-vorschlag';
    const zeigen = () => { this._vorOffen = true; this._vorWinken = true; this._zeichnen(); };
    const lokal = () => { if (fueMerk(key) !== h) { fueMerk(key, h); zeigen(); } };
    if (!fueOffline.verbunden()) { lokal(); return; }
    this._hass.callWS({ type: 'frontend/get_user_data', key }).then((r) => {
      if (r && r.value === h) return null;
      return this._hass.callWS({ type: 'frontend/set_user_data', key, value: h }).then(() => { fueMerk(key, h); zeigen(); });
    }).catch(lokal);
  }
  _vorschlaege(alle) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = this._heute(); const g = new Date(); g.setDate(g.getDate() - 1); const gestern = iso(g);
    const b = new Date(); b.setDate(b.getDate() + 2); const bald = iso(b);
    const offen = alle.filter((x) => x.it.status === 'needs_action' && x.m.day !== h && !(x.m.d && x.m.d <= h));
    const schon = new Set();
    const nimm = (f) => offen.filter((x) => !schon.has(x.it.uid) && !this._gesperrt(x) && f(x)).map((x) => { schon.add(x.it.uid); return x; });
    return [
      { t: 'Gestern nicht erledigt', i: 'mdi:history', e: nimm((x) => x.m.day && x.m.day < h && x.m.day >= gestern) },
      { t: 'Demnächst fällig', i: 'mdi:calendar-clock-outline', e: nimm((x) => x.m.d && x.m.d > h && x.m.d <= bald).sort((p, q) => (p.m.d > q.m.d ? 1 : -1)) },
      { t: 'Früher in Mein Tag', i: 'mdi:white-balance-sunny', e: nimm((x) => x.m.day && x.m.day < gestern).sort((p, q) => (p.m.day < q.m.day ? 1 : -1)).slice(0, 3) },
    ].filter((gr) => gr.e.length);
  }
  _vorschlagBox(gruppen, h) {
    const box = document.createElement('div'); box.className = 'vor';
    const kopf = document.createElement('div'); kopf.className = 'vkopf';
    const ti = document.createElement('b'); ti.innerHTML = '<ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>Vorschläge für heute';
    const alleB = document.createElement('button'); alleB.className = 'vtext'; alleB.textContent = 'Alle übernehmen';
    const zu = document.createElement('button'); zu.className = 'vzu'; zu.setAttribute('aria-label', 'Vorschläge schließen'); zu.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>';
    zu.addEventListener('click', () => { this._vorOffen = false; this._zeichnen(); });
    const nehmen = (x) => this._speichern(x.it, { ...x.m, day: h });
    alleB.addEventListener('click', () => { fueHaptik('success'); gruppen.forEach((gr) => gr.e.forEach(nehmen)); this._vorOffen = false; });
    if (!gruppen.length) { alleB.style.display = 'none'; }
    kopf.append(ti, alleB, zu); box.appendChild(kopf);
    if (!gruppen.length) { const l = document.createElement('div'); l.className = 'vleer'; l.textContent = 'Keine Vorschläge, alles Wichtige ist schon in Mein Tag.'; box.appendChild(l); }
    gruppen.forEach((gr) => {
      const gh = document.createElement('div'); gh.className = 'vgr'; gh.innerHTML = `<ha-icon icon="${gr.i}"></ha-icon>`; gh.appendChild(document.createTextNode(gr.t)); box.appendChild(gh);
      gr.e.forEach((x) => {
        const z = document.createElement('div'); z.className = 'vz';
        const tx = document.createElement('div'); tx.className = 'vtx';
        const n = document.createElement('span'); n.textContent = x.it.summary;
        const sub = document.createElement('small');
        sub.textContent = [x.m.d ? `fällig ${this._datum(x.m.d)}` : '', this._titel(x.k)].filter(Boolean).join(' · ');
        tx.append(n, sub);
        const plus = document.createElement('button'); plus.className = 'vplus'; plus.setAttribute('aria-label', 'Zu Mein Tag hinzufügen'); plus.innerHTML = '<ha-icon icon="mdi:plus"></ha-icon>';
        plus.addEventListener('click', () => { fueHaptik('light'); z.classList.add('weg'); nehmen(x); });
        z.append(tx, plus); box.appendChild(z);
      });
    });
    return box;
  }
  /** Alle sichtbaren Aufgaben. Während eines Zeichnens (dutzende Aufrufe, schon für die Zahlen in der Seitenleiste) nur
   *  einmal gelesen, darum die Einträge nie ändern, sondern mit _kopie arbeiten */
  _aufgaben() {
    if (!this._gelesen) return this._aufgabenLesen();
    return this._gelesen.a || (this._gelesen.a = this._aufgabenLesen());
  }
  _aufgabenLesen() {
    const l0 = this._listen()[0];
    const a = this._items.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, false); return { it, m, e: this._ent, k: m.l || l0 }; });
    const sicht = new Set(this._geteilt().map((l) => l.n));
    const g = this._gItems.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, true); return { it, m, e: this._gEnt, k: 'g:' + m.l }; })
      .filter((x) => sicht.has(x.m.l));
    return [...a, ...g];
  }
  _ref(x) { return `${x.e}|${x.it.uid}`; }
  _findRef(r) {
    const i = r.indexOf('|'); const ent = r.slice(0, i); const uid = r.slice(i + 1);
    if (ent === this._ent || ent === this._gEnt) {
      const it = (ent === this._ent ? this._items : this._gItems).find((y) => y.uid === uid);
      return it ? { it, name: it.summary, offen: it.status === 'needs_action' } : null;
    }
    this._fremd = this._fremd || {}; const c = this._fremd[ent];
    if (!c || (!c.laedt && Date.now() - c.t > 60000)) this._fremdLaden(ent);
    if (!c || !c.items) return { unbekannt: true };
    const it = c.items.find((y) => y.uid === uid);
    return it ? { it, name: null, fremd: true, offen: it.status === 'needs_action' } : null;
  }
  _fremdLaden(ent) {
    const c = this._fremd[ent];
    this._fremd[ent] = { ...(c || {}), laedt: true, t: Date.now() };
    this._hass.callWS({ type: 'todo/item/list', entity_id: ent })
      .then((r) => { this._fremd[ent] = { t: Date.now(), items: (r && r.items) || [] }; this._zeichnen(); })
      .catch(() => { this._fremd[ent] = { t: Date.now(), items: null }; });
  }
  _sperre(x) {
    const out = { offen: [], unbekannt: 0 };
    (x.m.nach || []).forEach((r) => { const f = this._findRef(r); if (!f) return; if (f.unbekannt || (f.fremd && f.offen)) out.unbekannt++; else if (f.offen) out.offen.push(f); });
    return out;
  }
  _gesperrt(x) { if (x.it.status !== 'needs_action') return false; const s = this._sperre(x); return s.offen.length + s.unbekannt > 0; }
  _warten(x) { const r = this._ref(x); return this._aufgaben().filter((y) => y.it.status === 'needs_action' && (y.m.nach || []).includes(r)); }
  _svc(d, s, data, x) { return fueOffline.svc(this._hass, d, s, data, x); }
  _speichern(it, m, extra = {}) {
    const ent = this._entVon(it.uid);
    this._laeuft++;
    return this._svc('todo', 'update_item', { entity_id: ent, item: it.uid, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)), ...extra })
      .finally(() => { this._laeuft = Math.max(0, this._laeuft - 1); if (!this._laeuft) this._bald(); });
  }
  _umziehen(x, m, ziel) {
    if (ziel === '@einkauf') {
      const t = x.it.summary.replace(/\s+(ein)?kaufen$|\s+besorgen$/i, '').trim() || x.it.summary;
      this._sel = null;
      return this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t })
        .then(() => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
    }
    const ent = ziel.startsWith('g:') ? this._gEnt : this._ent;
    const nm = this._kopie(m); nm.l = ziel.startsWith('g:') ? ziel.slice(2) : ziel;
    if (ent === x.e) return this._speichern(x.it, nm);
    nm.rn = 0; if (nm.r) nm.rp = this._person();
    this._sel = null;
    const neu = { item: x.it.summary, description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, ent)) };
    if (x.it.status === 'completed') return fueOffline.umzugErledigt(this._hass, x.e, x.it.uid, ent, neu);
    return this._svc('todo', 'add_item', { entity_id: ent, ...neu })
      .then(() => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
  }
  _listenSpeichern(l) {
    const mk = this._merker();
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._ent, item: mk.uid, description: JSON.stringify(l) });
    return this._svc('todo', 'add_item', { entity_id: this._ent, item: '⚙ Listen', description: JSON.stringify(l) })
      .then(() => setTimeout(() => { const m = this._merker(); if (m) this._svc('todo', 'update_item', { entity_id: this._ent, item: m.uid, status: 'completed' }); }, 800));
  }
  _parse(text) {
    if (!fueDe()) return this._parseEn(text);
    let t = ` ${text} `; const m = { tg: [], d: '', r: '' };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let tag = null;
    const rel = { 'heute': 0, 'morgen': 1, 'übermorgen': 2 };
    t = t.replace(/\s(heute|morgen|übermorgen)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + rel[w.toLowerCase()]); return ' '; });
    const wt = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
    t = t.replace(/\s(?:am\s+)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)(?=\s)/i, (_, w) => {
      tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
    });
    t = t.replace(/\s(?:am\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/, (_, d, mo, j) => {
      tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
    });
    let zeit = null;
    t = t.replace(/\s(?:um\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr(?=\s)/i, (_, h, mi) => { zeit = [+h, +(mi || 0)]; return ' '; });
    if (!zeit) t = t.replace(/\sum\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
    if (zeit) {
      const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
      if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
      tag = new Date(r); tag.setHours(0, 0, 0, 0);
      m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
    }
    if (tag) m.d = iso(tag);
    m.n = t.replace(/\s+/g, ' ').trim();
    return m;
  }
  /** Englisch: today/tomorrow, (on) monday, 12/24, (at) 9am / 9:30 pm / at 14:00 */
  _parseEn(text) {
    let t = ` ${text} `; const m = { tg: [], d: '', r: '' };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let tag = null;
    t = t.replace(/\s(today|tomorrow)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + (w.toLowerCase() === 'tomorrow' ? 1 : 0)); return ' '; });
    const wt = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    t = t.replace(/\s(?:on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i, (_, w) => {
      tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
    });
    t = t.replace(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (_, mo, d, j) => {
      tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
    });
    let zeit = null;
    t = t.replace(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s)/i, (_, h, mi, ap) => { zeit = [(+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0), +(mi || 0)]; return ' '; });
    if (!zeit) t = t.replace(/\sat\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
    if (zeit) {
      const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
      if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
      tag = new Date(r); tag.setHours(0, 0, 0, 0);
      m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
    }
    if (tag) m.d = iso(tag);
    m.n = t.replace(/\s+/g, ' ').trim();
    return m;
  }
  _hinzu(inp) {
    if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; }
    this._tippGeprueft = false;
    const t = inp.value.trim(); if (!t || !this._ent) return;
    if (this._addZiel() === 'Einkauf') {
      this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t });
      inp.value = ''; return;
    }
    const p = this._parse(t); if (!p.n) return;
    const k = this._addZiel() ;
    const ent = k.startsWith('g:') ? this._gEnt : this._ent;
    const m = { l: k.startsWith('g:') ? k.slice(2) : k, tg: p.tg, day: this._sicht === 'Mein Tag' ? this._heute() : '', d: p.d || this._addFaellig || '', r: p.r, rn: 0, s: 'Offen', sub: [], no: '', c: new Date().toISOString(), cp: fueIch(this._hass) };
    this._addFaellig = ''; if (this._addOptZeichnen) this._addOptZeichnen();
    if (p.r) m.rp = this._person();
    this._nachOben = { ent, n: p.n, c: m.c, t: Date.now() };
    this._frisch = { n: p.n, c: m.c, t: Date.now() };
    if (!fueRuhig()) {
      const f = fueFlugStart(inp, p.n, fueZaehl('fue-baer-hinzu') ? 1 + Math.floor(Math.random() * 21) : 0); f.n = p.n; f.c = m.c; this._flug = f;
      setTimeout(() => { if (this._flug === f && f.phase === 'warten') { this._flug = null; fueFlugVerpuffen(this.shadowRoot, f); } }, 2500);
    }
    this._svc('todo', 'add_item', { entity_id: ent, item: p.n, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)) }, { oben: true });
    inp.value = '';
  }
  _addZiel() {
    const listen = this._listen(); const g = this._geteilt().map((l) => 'g:' + l.n);
    const gs = this._sicht.startsWith('grp:') ? listen.find((l) => this._gruppe(l) === this._sicht.slice(4)) : null;
    const std = gs || (this._sicht === 'Mein Tag' || this._sicht === 'Einkauf' || this._sicht === 'Statistik' ? listen[0] : this._sicht);
    const w = this._addListe && this._addListe.sicht === this._sicht ? this._addListe.k : std;
    return [...listen, ...g, 'Einkauf'].includes(w) ? w : listen[0];
  }
  _datum(s) {
    if (!s) return '';
    const d = new Date(s.length === 10 ? s + 'T00:00:00' : s); const h = new Date(); h.setHours(0, 0, 0, 0);
    const tage = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - h) / 86400000);
    const tag = tage === 0 ? 'Heute' : tage === 1 ? 'Morgen' : tage === -1 ? 'Gestern' : d.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' });
    return s.length > 10 ? `${tag} ${d.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' })}` : tag;
  }
  _ordner(g, kinder, offen, eintrag) {
    const w = document.createElement('div'); w.className = 'ogr sort' + (offen ? '' : ' zu'); w.dataset.key = 'grp:' + g; w.dataset.g = g;
    const k = document.createElement('div'); k.className = 'li ordner';
    const ic = document.createElement('ha-icon'); ic.setAttribute('icon', offen ? 'mdi:folder-open-outline' : 'mdi:folder-outline');
    const s = document.createElement('span'); s.textContent = fueEmoji(g).rest || g;
    const z = document.createElement('i'); const n = kinder.reduce((a, x) => a + this._zaehl(x), 0); z.textContent = n || '';
    const mk = document.createElement('button'); mk.className = 'omk' + (this._oMenue === g ? ' an' : ''); mk.title = 'Gruppe bearbeiten'; mk.setAttribute('aria-label', 'Gruppe bearbeiten'); mk.innerHTML = '<ha-icon icon="mdi:dots-horizontal"></ha-icon>';
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-down');
    k.append(ic, s, z, mk, pf);
    const kids = document.createElement('div'); kids.className = 'okids';
    kinder.forEach((x) => {
      const e = eintrag(x, 'mdi:format-list-bulleted', this._zaehl(x)); e.classList.add('sort'); e.dataset.key = x;
      const em = fueEmoji(this._kurz(x)); let i2;
      if (em.e) i2 = fueEmoEl(em.e); else { i2 = document.createElement('ha-icon'); i2.setAttribute('icon', 'mdi:format-list-bulleted'); }
      e.replaceChild(i2, e.firstChild); e.children[1].textContent = em.e ? em.rest : this._kurz(x);
      kids.appendChild(e);
    });
    if (offen) kids.style.maxHeight = 'none';
    const menue = (ev) => { ev.preventDefault(); ev.stopPropagation(); if (this._zieht) return; this._oMenue = this._oMenue === g ? null : g; this._zeichnen(); };
    mk.addEventListener('click', menue);
    k.addEventListener('contextmenu', menue);
    k.addEventListener('click', () => {
      if (this._gezogenBis > Date.now()) return;
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const jetztZu = !w.classList.contains('zu');
      fueMerk('fue-listen-zu', JSON.stringify(jetztZu ? [...zu.filter((x) => x !== g), g] : zu.filter((x) => x !== g)));
      ic.setAttribute('icon', jetztZu ? 'mdi:folder-outline' : 'mdi:folder-open-outline');
      const hoch = kids.scrollHeight;
      if (jetztZu) { kids.style.maxHeight = hoch + 'px'; void kids.offsetHeight; w.classList.add('zu'); kids.style.maxHeight = '0px'; }
      else { kids.style.maxHeight = '0px'; void kids.offsetHeight; w.classList.remove('zu'); kids.style.maxHeight = hoch + 'px'; setTimeout(() => { if (!w.classList.contains('zu')) kids.style.maxHeight = 'none'; }, 260); }
      fueHaptik('light');
    });
    w.append(k);
    if (this._oMenue === g) w.appendChild(this._ordnerMenue(g, kinder));
    w.append(kids);
    return w;
  }
  _ordnerMenue(g, kinder) {
    const m = document.createElement('div'); m.className = 'omen';
    const knopf = (icon, text, f, rot) => { const b = document.createElement('button'); if (rot) b.className = 'rot'; b.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span></span>`; b.querySelector('span').textContent = text; b.addEventListener('click', (ev) => { ev.stopPropagation(); f(b); }); return b; };
    const listen = this._listen();
    const zu = () => { this._oMenue = null; this._zeichnen(); };
    const um = knopf('mdi:pencil-outline', 'Umbenennen', () => { this._oMenue = null; this._grpDialog({ art: 'um', g }); });
    const auf = knopf('mdi:folder-remove-outline', 'Gruppe auflösen', () => {
      const map = {}; const belegt = new Set(listen.filter((l) => !kinder.includes(l)));
      kinder.forEach((x) => { let v = this._kurz(x); if (belegt.has(v)) v = `${v} (${g})`; belegt.add(v); map[x] = v; });
      this._oMenue = null; this._listenAendern(listen.map((l) => map[l] || l), map);
    });
    const weg = knopf('mdi:trash-can-outline', 'Gruppe löschen', (b) => {
      const alle = this._aufgaben().filter((x) => kinder.includes(x.k));
      const offen = alle.filter((x) => x.it.status === 'needs_action').length;
      const sp = b.querySelector('span');
      if (offen) { sp.textContent = `Noch ${offen} offen, erst erledigen oder verschieben`; return; }
      if (b.dataset.sicher !== '1') {
        // wie überall: rote Rückfrage, nach 3 s wieder zu
        b.dataset.sicher = '1'; b.classList.add('sicher'); fueHaptik('warning');
        clearTimeout(b._t); b._t = setTimeout(() => { b.dataset.sicher = ''; b.classList.remove('sicher'); sp.textContent = 'Gruppe löschen'; }, 3000);
        sp.textContent = `Sicher? Löscht ${kinder.length} Liste${kinder.length === 1 ? '' : 'n'}${alle.length ? ` und ${alle.length} erledigte Aufgabe${alle.length === 1 ? '' : 'n'}` : ''}`; return; }
      clearTimeout(b._t); this._oMenue = null;
      if (kinder.includes(this._sicht)) this._sicht = 'Mein Tag';
      this._listenSpeichern(listen.filter((l) => !kinder.includes(l)));
      alle.forEach((x) => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
      this._zeichnen();
    }, true);
    m.append(um, auf, weg);
    setTimeout(() => {
      const raus = (ev) => { if (ev.composedPath().includes(m) || ev.composedPath().some((el) => el.classList && el.classList.contains('omk'))) return; document.removeEventListener('pointerdown', raus, true); if (this._oMenue === g) zu(); };
      document.addEventListener('pointerdown', raus, true);
    }, 0);
    return m;
  }
  _ordnerUnter(pt, el) {
    const os = [...this._el.nav.querySelectorAll(':scope > .ogr')].filter((o) => o !== el && !o.contains(el));
    const eig = el.closest('.ogr');
    return [...os, ...(eig && eig !== el ? [eig] : [])].find((o) => { const r = o.querySelector(':scope > .ordner').getBoundingClientRect(); const ty = parseFloat((/translateY\((-?[\d.]+)px/.exec(o.style.transform || '') || [])[1] || 0); return pt.clientY >= r.top - ty && pt.clientY <= r.bottom - ty && pt.clientX >= r.left - 20 && pt.clientX <= r.right + 20; }) || null;
  }
  _listenAendern(liste, map) {
    this._listenSpeichern([...new Set(liste)]);
    this._aufgaben().filter((x) => !x.k.startsWith('g:') && map[x.k]).forEach((x) => this._speichern(x.it, { ...x.m, l: map[x.k] }));
    if (map[this._sicht]) this._sichtHalten(map[this._sicht]);
    this._zeichnen();
  }
  // Eine eben angelegte oder umbenannte Liste ist erst nach der Antwort von HA in der Listenliste; bis dahin (höchstens
  // 8 s) bleibt die Ansicht trotzdem auf ihr, statt auf „Mein Tag“ zurückzufallen.
  _sichtHalten(s) { this._sicht = s; this._halten = { s, bis: Date.now() + 8000 }; setTimeout(() => this._zeichnen(), 8100); }
  _listeVerschieben(l, g, kurz) {
    const listen = this._listen(); if (!listen.includes(l)) return;
    const k = kurz || this._kurz(l);
    let neu = g ? `${g} / ${k}` : k;
    if (neu === l) return;
    if (listen.includes(neu)) neu = g ? `${neu} (${this._gruppe(l) || 'neu'})` : `${neu} (${this._gruppe(l)})`;
    const alt = listen.indexOf(l); const rest = listen.filter((x) => x !== l);
    const letzte = rest.map((x) => this._gruppe(x)).lastIndexOf(g || this._gruppe(l));
    const pos = g ? (letzte < 0 ? alt : letzte + 1) : Math.max(alt, letzte + 1);
    rest.splice(pos, 0, neu);
    if (g) { let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; } if (zl.includes(g)) fueMerk('fue-listen-zu', JSON.stringify(zl.filter((x) => x !== g))); }
    this._listenAendern(rest, { [l]: neu });
  }
  _gruppeSort(g, keys) {
    const ls = this._listen(); let drin = false;
    const neu = ls.flatMap((x) => { if (this._gruppe(x) !== g) return [x]; if (drin) return []; drin = true; return keys; });
    this._listenSpeichern(neu);
  }
  _neueGruppe() { this._grpDialog({ art: 'neu' }); }
  _grpDialog(d) {
    this._grpDlg = d; this._grpEl = null; this._sel = null; if (this._sicht === 'Einkauf') this._sicht = 'Mein Tag'; this._neuOffen = false; this._listMenue = false;
    if (this._el.card) this._el.card.classList.remove('menu');
    this._zeichnen();
  }
  _grpDialogEl(listen) {
    const d = this._grpDlg;
    if (this._grpEl && this._grpEl._d === d) return this._grpEl;
    const zu = () => { this._grpDlg = null; this._grpEl = null; this._zeichnen(); };
    const sauber = (v) => v.trim().replace(/ \/ /g, ' ');
    const gruppen = [...new Set(listen.map((l) => this._gruppe(l)).filter(Boolean))];
    const box = document.createElement('div'); box.className = 'nl'; box._d = d;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = d.art === 'um' ? 'Gruppe umbenennen' : 'Neue Gruppe';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.setAttribute('aria-label', 'Abbrechen'); x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x); box.appendChild(kopf);
    const feld = (ph, wert) => {
      const r = document.createElement('div'); r.className = 'add nlf';
      const i = fueGross(document.createElement('input')); i.placeholder = ph; i.value = wert || '';
      const ew = fueEmojiWahl(i, () => pruef());
      r.append(ew.knopf, i); box.append(r, ew.raster);
      i.addEventListener('input', () => pruef()); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') zu(); });
      return i;
    };
    const ig = feld('Name der Gruppe', d.art === 'um' ? d.g : '');
    const il = d.art === 'neu' ? feld('Name der ersten Liste', '') : null;
    const hin = document.createElement('div'); hin.className = 'nlh';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = d.art === 'um' ? 'Speichern' : 'Anlegen';
    const grundText = d.art === 'um' ? 'Alle Listen der Gruppe ziehen mit um.' : d.art === 'liste' ? `„${this._kurz(d.l)}“ kommt in die neue Gruppe.` : 'Eine Gruppe braucht mindestens eine Liste, die legst du gleich mit an.';
    const pruef = () => {
      const g = sauber(ig.value); const l = il ? sauber(il.value) : 'x';
      let f = '';
      if (g && g !== d.g && gruppen.includes(g)) f = `Die Gruppe „${g}“ gibt es schon.`;
      else if (g && (g === 'Mein Tag' || g === 'Einkauf' || g === 'Statistik')) f = 'Dieser Name ist reserviert.';
      hin.textContent = f || grundText; hin.style.color = f ? 'var(--error-color,#db4437)' : '';
      ok.disabled = !!f || !g || !l || (d.art === 'um' && g === d.g);
    };
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const g = sauber(ig.value);
      this._grpDlg = null; this._grpEl = null;
      let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; }
      fueMerk('fue-listen-zu', JSON.stringify(zl.filter((y) => y !== g && y !== d.g)));
      if (d.art === 'um') {
        const map = {}; listen.filter((l) => this._gruppe(l) === d.g).forEach((l) => { map[l] = `${g} / ${this._kurz(l)}`; });
        this._listenAendern(listen.map((l) => map[l] || l), map); return;
      }
      if (d.art === 'liste') { this._listeVerschieben(d.l, g); return; }
      const n = `${g} / ${sauber(il.value)}`;
      this._listenSpeichern([...listen, n]); this._sichtHalten(n); this._zeichnen();
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef(); setTimeout(() => { ig.focus(); if (d.art === 'um') ig.select(); }, 0);
    this._grpEl = box;
    return box;
  }
  _gruppe(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(0, i) : null; }
  _kurz(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(i + 3) : l; }
  _inSicht(x, sicht, h) {
    if (sicht === 'Mein Tag') {
      if (x.m.day === h) return true;
      if (!(x.m.d && x.m.d <= h)) return false;
      if (x.it.status === 'needs_action') return true;
      const t = new Date(x.m.xt || x.it.completed || 0);
      return !isNaN(t) && t.getTime() > 0 && `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` === h;
    }
    if (sicht.startsWith('grp:')) return !x.k.startsWith('g:') && this._gruppe(x.k) === sicht.slice(4);
    return x.k === sicht;
  }
  _zaehl(l) {
    const h = this._heute();
    return this._aufgaben().filter((x) => x.it.status === 'needs_action' && (l === 'Mein Tag' ? (x.m.day === h || (x.m.d && x.m.d <= h)) : l.startsWith('grp:') ? this._inSicht(x, l, h) : x.k === l)).length;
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
    const ps = p && this._hass.states[p];
    const name = (ps && ps.attributes.friendly_name) || '';
    const ek = this._hass.states[this._config.einkauf];
    const nav = [];
    if (eig) {
      // Tablet (721 bis 1000 px): Navigation als schmale Schiene, dieser Knopf klappt sie aus
      const rk = document.createElement('button'); rk.className = 'rk'; rk.title = 'Navigation'; rk.setAttribute('aria-label', 'Navigation');
      rk.appendChild(fueSym(this._el.w.classList.contains('breit') ? 'mdi:menu-open' : 'mdi:menu'));
      rk.addEventListener('click', (ev) => { ev.stopPropagation(); this._el.w.classList.toggle('breit'); this._railSymbol(); });
      nav.push(rk);
      const me = document.createElement('div'); me.className = 'me';
      const mt = document.createElement('span'); mt.className = 'met'; mt.textContent = `${name} · nur für dich`;
      const nz = document.createElement('span'); nz.className = 'netz'; nz.setAttribute('role', 'status'); nz.hidden = true;
      const av = this._avatar(p); av.classList.add('einstk'); av.setAttribute('role', 'button'); av.tabIndex = 0; av.title = 'Einstellungen für dieses Gerät';
      av.addEventListener('click', (ev) => { ev.stopPropagation(); this._einstOffen = !this._einstOffen; this._zeichnen(); });
      // Statistik: runder Knopf rechts neben dem Profil (Milans Wunsch 20.12.2026)
      const sk = document.createElement('button'); sk.className = 'knopf stk' + (this._sicht === 'Statistik' && !this._neuOffen ? ' an' : '');
      sk.title = 'Statistik'; sk.setAttribute('aria-label', 'Statistik'); sk.appendChild(fueSym('mdi:chart-box-outline', 22));
      sk.addEventListener('click', (ev) => { ev.stopPropagation(); if (this._gezogenBis > Date.now()) return; this._grpDlg = null; this._sicht = 'Statistik'; this._sel = null; this._neuOffen = false; this._einstOffen = false; this._zeichnen(); if (this._menuZu) this._menuZu(); });
      me.append(av, mt, nz, sk);
      if (this._einstOffen) me.appendChild(this._einstellungen());
      nav.push(me); this._netzMalen(me);
    }
    const eintrag = (sicht, icon, zahl, mit) => {
      const e = document.createElement('div'); e.className = 'li' + (sicht === this._sicht && !this._neuOffen ? ' an' : '');
      const em = fueEmoji(this._titel(sicht));
      let i;
      if (em.e) { i = fueEmoEl(em.e); } else { i = document.createElement('ha-icon'); i.setAttribute('icon', icon); }
      const s = document.createElement('span'); s.textContent = em.e ? em.rest : this._titel(sicht);
      const z = document.createElement('i'); z.textContent = zahl || '';
      e.append(i, s); if (mit) e.appendChild(this._minis(mit)); e.appendChild(z); e.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._grpDlg = null; this._sicht = sicht; this._sel = null; this._neuOffen = false; this._zeichnen(); });
      return e;
    };
    if (eig) nav.push(eintrag('Mein Tag', 'mdi:white-balance-sunny', this._zaehl('Mein Tag')));
    nav.push(eintrag('Einkauf', 'mdi:cart-outline', ek ? ek.state : ''));
    if (eig) {
      const tr = document.createElement('div'); tr.className = 'trenn'; nav.push(tr);
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const gesehen = new Set();
      listen.forEach((l) => {
        const g = this._gruppe(l);
        if (!g) { const e = eintrag(l, 'mdi:format-list-bulleted', this._zaehl(l)); e.classList.add('sort'); e.dataset.key = l; nav.push(e); return; }
        if (gesehen.has(g)) return; gesehen.add(g);
        nav.push(this._ordner(g, listen.filter((x) => this._gruppe(x) === g), !zu.includes(g), eintrag));
      });
      if (gl.length) {
        const gh = document.createElement('div'); gh.className = 'gh'; gh.textContent = 'Geteilt'; nav.push(gh);
        gl.forEach((l) => { const k = 'g:' + l.n; const e = eintrag(k, 'mdi:account-multiple-outline', this._zaehl(k), (l.p || []).filter((x) => x !== p)); e.classList.add('sort'); e.dataset.key = k; nav.push(e); });
      }
      nav.push(this._neuListe(listen));
      if (/Windows/.test(navigator.userAgent) && !/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) && !fueAppSeite()) {
        const app = document.createElement('a'); app.className = 'appdl';
        // Installer: von der Integration für diese Instanz erzeugt. Beim Klick einen kurz gültigen signierten Link
        // holen und laden.
        app.href = '#';
        app.addEventListener('click', (ev) => {
          ev.preventDefault();
          const pfad = `/api/todo_app/windows?origin=${encodeURIComponent(location.origin)}`;
          this._hass.callWS({ type: 'auth/sign_path', path: pfad, expires: 120 }).then((r) => {
            const a = document.createElement('a'); a.href = r.path; a.download = fueDe() ? 'ToDo-installieren.cmd' : 'ToDo-install.cmd';
            document.body.appendChild(a); a.click(); a.remove();
          }).catch(() => {});
        });
        app.title = 'Lädt den Installer herunter: Doppelklick richtet „To Do“ im Startmenü, auf dem Desktop und in der Taskleiste ein';
        app.innerHTML = '<ha-icon icon="mdi:microsoft-windows"></ha-icon><span>Als Windows-App installieren</span>';
        nav.push(app);
      }
      const az = this._appZiel();
      if (az && /Android/.test(navigator.userAgent) && window.top === window && !matchMedia('(display-mode: standalone)').matches) {
        const app = document.createElement('a'); app.className = 'appdl appand'; app.href = az;
        app.innerHTML = '<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><span>Als App installieren</span>';
        nav.push(app);
      }
    }
    const ver = document.createElement('div'); ver.className = 'ver'; ver.textContent = `TodoBear ${FUE_VERSION}`; nav.push(ver);
    ver.addEventListener('click', () => { const t = Date.now(); this._verTipp = [...(this._verTipp || []).filter((x) => t - x < 2500), t]; if (this._verTipp.length >= 5) { this._verTipp = []; fueTastatur.diagWechseln(); } });
    this._el.nav.replaceChildren(...nav);
    if (this._el.abt) this._el.abt.replaceChildren(this._neuOffen ? 'Neue Liste' : fueTitelEl(this._titel(this._sicht || 'Mein Tag'), 22));
    this._ziehbar(this._el.nav, 'y', false, (keys) => this._sortSpeichern(keys), {
      finden: (pt, el) => (el.classList.contains('ogr') ? null : this._ordnerUnter(pt, el)),
      ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t.dataset.g),
    });
    this._el.nav.querySelectorAll(':scope > .ogr > .okids').forEach((kids) => {
      const g = kids.parentNode.dataset.g;
      this._ziehbar(kids, 'y', false, (keys) => this._gruppeSort(g, keys), {
        finden: (pt, el) => { const o = this._ordnerUnter(pt, el); if (o) return o.dataset.g === g ? null : o; const r = kids.getBoundingClientRect(); const k = kids.parentNode.querySelector(':scope > .ordner').getBoundingClientRect(); return pt.clientY > r.bottom + 10 || pt.clientY < k.top - 4 || pt.clientX > r.right + 30 ? kids : null; },
        ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t === kids ? null : t.dataset.g),
      });
    });
    this._el.chips.replaceChildren(...[...(eig ? ['Mein Tag'] : []), 'Einkauf', ...(eig ? ['Statistik'] : []), ...listen, ...gk, ...(eig ? ['+'] : [])].map((l) => {
      const c = document.createElement('div'); c.className = 'chp' + ((l === '+' ? this._neuOffen : l === this._sicht && !this._neuOffen) ? ' an' : '');
      const z = l === 'Einkauf' ? (ek ? ek.state : '') : l === '+' || l === 'Statistik' ? '' : this._zaehl(l);
      if (l === '+') c.textContent = '+ Liste';
      else { c.appendChild(fueTitelEl(this._titel(l), 16)); if (l.startsWith('g:')) c.insertBefore(fueSym('mdi:account-multiple-outline', 16), c.firstChild); if (z) c.appendChild(document.createTextNode(' ' + z)); }
      if (listen.includes(l) || gk.includes(l)) { c.classList.add('sort'); c.dataset.key = l; }
      c.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; if (l === '+') { if (!this._neuOffen) this._neuVon = this._sicht; this._neuOffen = true; this._sicht = this._sicht === 'Einkauf' ? 'Mein Tag' : this._sicht; } else { this._sicht = l; this._neuOffen = false; } this._sel = null; this._zeichnen(); });
      return c;
    }));
    this._ziehbar(this._el.chips, 'x', false, (keys) => this._sortSpeichern(keys));
    { const az = this._appZiel();
      if (az && /Android/.test(navigator.userAgent) && window.top === window && !matchMedia('(display-mode: standalone)').matches) {
        const c = document.createElement('a'); c.className = 'chp appchip'; c.href = az; c.innerHTML = '<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><span>Als App</span>'; this._el.chips.appendChild(c);
      } }
    if (this._sicht && this._sicht.startsWith('g:') && !gk.includes(this._sicht) && this._gEnt && this._gItems.length && !(this._gNeuBis > Date.now())) { this._sicht = 'Mein Tag'; this._sel = null; }
    this._el.chips.style.display = eig ? '' : 'none';
    this._el.nav.style.display = eig ? '' : 'none';
    if (!eig) this._el.w.style.gridTemplateColumns = 'minmax(0,1fr)';
    else this._el.w.style.gridTemplateColumns = '';
    const alt = this._el.w.querySelector(':scope > .det'); if (alt && alt !== this._keepDet) alt.remove();
    this._el.w.classList.remove('mitdet');
    if (this._el.abk) this._el.abk.replaceChildren();
    this._el.card.classList.toggle('nv', eig);
    if (this._ek) { this._ek.toggleAttribute('leiste', eig); if (this._sicht !== 'Einkauf') this._ek.removeAttribute('eingeben'); }
    this._leiste();
    if (this._sicht === 'Einkauf') {
      if (!this._ek) { this._ek = document.createElement('todo-app-einkauf'); this._ek.setAttribute('eingebettet', ''); this._ek.toggleAttribute('seite', this.hasAttribute('seite')); fueFarbenSetzen(this._ek, this._fbVars); this._ekAnbinden(); this._ek.setConfig({ entity: this._config.einkauf, konfig: this._config.konfig, farben: this._config.farben }); this._ek.hass = this._hass; }
      // gleich beim Anlegen, sonst steht das Eingabefeld bis zum nächsten Zeichnen hinter der Leiste
      this._ek.toggleAttribute('leiste', eig);
      // Solange die Ansicht einblendet, blenden ihre Zeilen nicht noch einmal einzeln ein
      if (this._blenden) this._ek._ruheBis = Date.now() + 500;
      if (this._el.haupt.firstChild !== this._ek || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(this._ek);
      this._el.haupt.classList.remove('voll'); this._gleitAnsicht = null;
      this._ekKnoepfe();
      this._rollZiel();
      return;
    }
    if (this._sicht === 'Statistik' && !this._neuOffen && !this._grpDlg) {
      const det = this._el.w.querySelector(':scope > .det'); if (det) det.remove();
      this._statistik(); this._gleitAnsicht = null;
      this._rollZiel();
      return;
    }
    this._stBaerWahl = null;
    this._haupt(listen, gl);
    this._rollZiel();
    const rest = this._el.w.querySelector(':scope > .det');
    if (rest && !this._detDa) rest.remove();
  }
  // Zurück-Geste (Android): Ein Wächter-Eintrag im Browserverlauf fängt „Zurück“ ab, bis „Mein Tag“ erreicht ist.
  // Chrome überspringt beim Zurück Verlaufseinträge, die ohne Nutzeraktion angelegt wurden (History Manipulation
  // Intervention) – sonst schließt das zweite Zurück die App. Deshalb: neuen Eintrag nur mit Nutzeraktion
  // (navigator.userActivation), nach einem Zurück per history.forward() auf den vorhandenen Wächter vorspringen.
  _wache(nachZurueck) {
    if (!this._el.card.classList.contains('app')) return;
    const offen = this._el.card.classList.contains('menu') || this._sel || this._awOffen() || this._neuOffen || this._verlauf.length || (this._sicht && this._sicht !== 'Mein Tag');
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
  // reihe = false: keine Aufgabenreihenfolge merken (_lokalReihe), z. B. für Schritte im Detail
  _ziehbar(box, achse, griff, fertig, ab, reihe = true) {
    const X = achse === 'x';
    box.querySelectorAll(':scope > .sort').forEach((el) => {
      const quelle = griff ? el.querySelector('.griff') : el;
      if (!quelle) return;
      let st = null;
      const pos = (p) => (X ? p.clientX : p.clientY);
      const beginnen = (p) => {
        const items = [...box.querySelectorAll(':scope > .sort')];
        const r = items.map((o) => o.getBoundingClientRect());
        const i0 = items.indexOf(el);
        const anf = (q) => (X ? q.left : q.top); const end = (q) => (X ? q.right : q.bottom);
        const schritt = i0 < items.length - 1 ? anf(r[i0 + 1]) - anf(r[i0]) : i0 > 0 ? anf(r[i0]) - anf(r[i0 - 1]) : (X ? r[i0].width : r[i0].height);
        Object.assign(st, { aktiv: true, items, r, i0, ziel: i0, p0: pos(p), d: 0, anf, end, schritt });
        this._zieht = true; el.classList.add('zieht');
        items.forEach((o) => { if (o !== el) o.classList.add('sortiert'); });
        el.style.transition = 'box-shadow .12s ease';
        el.style.transform = 'scale(1.02)';
        fueHaptik('light');
      };
      const bewegen = (p) => {
        if (!st || !st.aktiv) return;
        const { items, r, i0, anf, end, schritt } = st;
        const lo = anf(r[0]) - anf(r[i0]); const hi = end(r[r.length - 1]) - end(r[i0]);
        st.d = ab ? pos(p) - st.p0 : Math.max(lo - 12, Math.min(hi + 12, pos(p) - st.p0));
        el.style.transform = `${X ? 'translateX' : 'translateY'}(${st.d}px) scale(1.02)`;
        if (ab) {
          const t = ab.finden(p, el);
          if (t !== st.drop) { if (st.drop) st.drop.classList.remove(st.drop.classList.contains('okids') ? 'raus' : 'drop'); st.drop = t; if (t) { t.classList.add(t.classList.contains('okids') ? 'raus' : 'drop'); fueHaptik('light'); } }
          if (t) { if (st.ziel !== i0) { st.ziel = i0; items.forEach((o) => { if (o !== el) o.style.transform = ''; }); } return; }
        }
        const mitte = (anf(r[i0]) + end(r[i0])) / 2 + st.d;
        let z = i0;
        for (let i = 0; i < items.length; i++) { if (i === i0) continue; const m = (anf(r[i]) + end(r[i])) / 2; if (i > i0 && mitte > m) z = Math.max(z, i); if (i < i0 && mitte < m) z = Math.min(z, i); }
        if (z === st.ziel) return;
        st.ziel = z; fueHaptik('light');
        items.forEach((o, i) => {
          if (o === el) return;
          const v = i0 < z && i > i0 && i <= z ? -schritt : i0 > z && i >= z && i < i0 ? schritt : 0;
          o.style.transform = v ? `${X ? 'translateX' : 'translateY'}(${v}px)` : '';
        });
      };
      const ende = () => {
        if (!st) return;
        clearTimeout(st.t);
        const s = st; st = null;
        if (!s.aktiv) return;
        const { items, r, i0, ziel, anf, end } = s;
        if (s.drop) {
          const t = s.drop; t.classList.remove('drop', 'raus');
          el.style.transition = 'transform .16s ease, opacity .16s ease'; el.style.transform = 'scale(.9)'; el.style.opacity = '.3';
          setTimeout(() => {
            items.forEach((o) => { o.classList.remove('sortiert'); o.style.transform = ''; o.style.transition = ''; });
            el.classList.remove('zieht'); el.style.transition = ''; el.style.transform = ''; el.style.opacity = '';
            this._zieht = false; this._gezogenBis = Date.now() + 400;
            ab.ablegen(el, t);
            if (this._nachZiehen) { this._nachZiehen = false; setTimeout(() => this._zeichnen(), 50); }
          }, 170);
          return;
        }
        const soll = ziel === i0 ? 0 : ziel > i0 ? end(r[ziel]) - end(r[i0]) : anf(r[ziel]) - anf(r[i0]);
        el.style.transition = 'transform .16s ease, box-shadow .16s ease';
        el.style.transform = `${X ? 'translateX' : 'translateY'}(${soll}px)`;
        setTimeout(() => {
          items.forEach((o) => { o.classList.remove('sortiert'); o.style.transform = ''; o.style.transition = ''; });
          el.classList.remove('zieht'); el.style.transition = ''; el.style.transform = '';
          if (ziel !== i0) { const rest = items.filter((o) => o !== el); const vor = rest[ziel]; if (vor) box.insertBefore(el, vor); else if (rest.length) rest[rest.length - 1].after(el); }
          this._zieht = false; this._gezogenBis = Date.now() + 400;
          if (ziel !== i0) {
            const keys = [...box.querySelectorAll(':scope > .sort')].map((o) => o.dataset.key);
            if (reihe) this._lokalReihe = { keys, bis: Date.now() + 8000 };
            fertig(keys, el.dataset.key);
          }
          if (this._nachZiehen) { this._nachZiehen = false; setTimeout(() => this._zeichnen(), 50); }
        }, 170);
      };
      if (griff) {
        quelle.addEventListener('pointerdown', (ev) => {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          ev.stopPropagation(); ev.preventDefault();
          try { quelle.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
          st = { aktiv: false }; beginnen(ev);
          const mv = (m) => { if (st && st.aktiv) { m.preventDefault(); bewegen(m); } };
          const up = () => { quelle.removeEventListener('pointermove', mv); quelle.removeEventListener('pointerup', up); quelle.removeEventListener('pointercancel', up); ende(); };
          quelle.addEventListener('pointermove', mv); quelle.addEventListener('pointerup', up); quelle.addEventListener('pointercancel', up);
        });
        quelle.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
        return;
      }
      quelle.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        if (ab) ev.stopPropagation();
        st = { x: ev.clientX, y: ev.clientY, aktiv: false };
        const mv = (m) => {
          if (!st) return;
          if (!st.aktiv && Math.hypot(m.clientX - st.x, m.clientY - st.y) > 6) beginnen(m);
          if (st.aktiv) { m.preventDefault(); bewegen(m); }
        };
        const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); ende(); };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
      });
      quelle.addEventListener('touchstart', (ev) => {
        if (ab) ev.stopPropagation();
        const t = ev.touches[0];
        st = { x: t.clientX, y: t.clientY, aktiv: false, t: null };
        st.t = setTimeout(() => { if (st) beginnen({ clientX: st.x, clientY: st.y }); }, 380);
      }, { passive: true });
      quelle.addEventListener('touchmove', (ev) => {
        if (!st) return;
        const t = ev.touches[0];
        if (!st.aktiv) { if (Math.hypot(t.clientX - st.x, t.clientY - st.y) > 8) { clearTimeout(st.t); st = null; } return; }
        ev.preventDefault(); bewegen(t);
      }, { passive: false });
      quelle.addEventListener('touchend', ende);
      quelle.addEventListener('touchcancel', ende);
      quelle.addEventListener('contextmenu', (ev) => { if (st && st.aktiv) ev.preventDefault(); });
    });
  }
  _suchen(alle0) {
    let alle = alle0;
    if (!this._suchSk) {
      const sk0 = document.createElement('div'); sk0.className = 'sk';
      const inp0 = document.createElement('input'); inp0.type = 'search'; inp0.placeholder = 'In allen Listen suchen …';
      const zu0 = document.createElement('button'); zu0.setAttribute('aria-label', 'Suche schließen'); zu0.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>';
      zu0.addEventListener('click', () => { this._suchAn = false; this._suche = ''; this._keep = null; this._zeichnen(); });
      inp0.addEventListener('input', () => { this._suche = inp0.value; this._suchZeigen(); });
      inp0.addEventListener('keydown', (e) => { if (e.key === 'Escape') zu0.click(); });
      sk0.append(inp0, zu0); this._suchSk = sk0; this._suchInp = inp0; this._suchErg = document.createElement('div');
    }
    const sk = this._suchSk; const inp = this._suchInp; const erg = this._suchErg;
    if (document.activeElement !== this && inp.value !== (this._suche || '')) inp.value = this._suche || '';
    const out = [sk, erg];
    const zeigen = this._suchZeigen = () => {
      alle = this._aufgaben();
      const q = fueSuchText(this._suche).replace(/\s+/g, ' ').trim().toLowerCase(); erg.replaceChildren();
      if (!q) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Titel, Notizen, Schritte und Dateinamen in allen Listen'; erg.appendChild(l); return; }
      // Fundstellen außerhalb des Titels: je Art die erste, mit Anzahl der weiteren
      const stellen = (x) => [
        ['mdi:note-text-outline', 'Notiz', [[fueNotizKlar(x.m.no)]]],
        ['mdi:checkbox-marked-circle-outline', 'Schritt', (x.m.sub || []).map((s2) => [s2[0]])],
        ['mdi:paperclip', 'Datei', (x.m.f || []).map((f) => [f.n, fueDateiSymbol(f.t)])],
      ].map(([icon, art, texte]) => {
        const fund = texte.map(([t, ic]) => [fueFundstelle(t, q), ic]).filter(([f]) => f);
        return fund.length ? { icon: fund[0][1] || icon, art, teile: fund[0][0], mehr: fund.length - 1 } : null;
      }).filter(Boolean);
      const imTitel = (x) => !!fueFundstelle(x.it.summary, q);
      const tr = alle.filter((x) => imTitel(x) || stellen(x).length);
      // Steckt der Treffer nicht im Titel, steht darunter, wo er ist
      const wo = (x, wr) => {
        const tt = wr.querySelector('.tt'); if (!tt || imTitel(x)) return;
        stellen(x).forEach((f) => {
          const z = document.createElement('div'); z.className = 'fund'; const t = document.createElement('span'); t.className = 'ft';
          const m = document.createElement('mark'); m.textContent = f.teile[1]; t.append(f.teile[0], m, f.teile[2]);
          const ic = fueSym(f.icon); ic.title = f.art; ic.setAttribute('role', 'img'); ic.setAttribute('aria-label', f.art);
          z.append(ic, t); if (f.mehr) { const n = document.createElement('span'); n.textContent = `+${f.mehr}`; z.appendChild(n); }
          tt.appendChild(z);
        });
      };
      const offen = tr.filter((x) => x.it.status === 'needs_action'); const fertig = tr.filter((x) => x.it.status !== 'needs_action');
      const mark = (wr) => {
        const tt = wr.querySelector('.tt'); const tn = tt && tt.firstChild; if (!tn || tn.nodeType !== 3) return;
        const t = tn.textContent; const i = t.toLowerCase().indexOf(q); if (i < 0) return;
        const m = document.createElement('mark'); m.textContent = t.slice(i, i + q.length);
        tt.replaceChild(document.createTextNode(t.slice(i + q.length)), tn); tt.insertBefore(m, tt.firstChild); tt.insertBefore(document.createTextNode(t.slice(0, i)), m);
      };
      const hin = (x, el) => el.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('.cb')) return; this._suchAn = false; this._keep = null; this._sicht = x.k; this._sel = x.it.uid; this._zeichnen(); });
      offen.forEach((x) => this._zeile(x, true, false).forEach((el) => { mark(el); wo(x, el); hin(x, el); erg.appendChild(el); }));
      if (fertig.length) { const z = document.createElement('div'); z.className = 'sz'; z.textContent = `Erledigt ${fertig.length}`; erg.appendChild(z); fertig.forEach((x) => this._zeile(x, true, false).forEach((el) => { mark(el); wo(x, el); hin(x, el); el.style.opacity = '.6'; erg.appendChild(el); })); }
      if (!tr.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Nichts gefunden'; erg.appendChild(l); }
    };
    zeigen();
    if (sk.parentNode === this._el.haupt) this._keep = sk;
    this._ersetzen(this._el.haupt, out); this._keep = null;
    if (this._el.abk) this._el.abk.replaceChildren();
    if (!this._suchFokus) { this._suchFokus = true; setTimeout(() => { inp.focus(); this._suchFokus = false; }, 30); }
  }
  _meinTagReihe(keys) {
    const h = this._heute(); const alle = this._aufgaben();
    keys.forEach((uid, i) => {
      const x = alle.find((y) => y.it.uid === uid); if (!x) return;
      if (x.m.mo && x.m.mo.d === h && x.m.mo.p === i) return;
      this._speichern(x.it, { ...x.m, mo: { d: h, p: i } });
    });
  }
  _aufgabeVerschieben(keys, uid) {
    const i = keys.indexOf(uid); if (i < 0) return;
    const ent = this._entVon(uid);
    let prev = i > 0 ? keys[i - 1] : null;
    if (!prev && keys.length > 1) {
      const alle = (ent === this._gEnt ? this._gItems : this._items).map((x) => x.uid).filter((u) => u !== uid);
      const j = alle.indexOf(keys[1]); prev = j > 0 ? alle[j - 1] : null;
    }
    const msg = { type: 'todo/item/move', entity_id: ent, uid };
    if (prev) msg.previous_uid = prev;
    fueOffline.ws(this._hass, msg).catch(() => this._zeichnen());
  }
  _neuListe(listen, offen) {
    if (!offen) {
      const n = document.createElement('div'); n.className = 'li neu' + (this._neuOffen ? ' an' : '');
      const ic = document.createElement('ha-icon'); ic.setAttribute('icon', 'mdi:plus');
      const t = document.createElement('span'); t.textContent = 'Neue Liste';
      const ng = document.createElement('button'); ng.className = 'ng'; ng.title = 'Neue Gruppe'; ng.setAttribute('aria-label', 'Neue Gruppe');
      ng.innerHTML = '<ha-icon icon="mdi:folder-plus-outline"></ha-icon>';
      ng.addEventListener('click', (ev) => { ev.stopPropagation(); this._neueGruppe(); });
      n.append(ic, t, ng);
      n.addEventListener('click', () => { this._grpDlg = null; if (this._neuOffen) return; this._neuVon = this._sicht; this._neuOffen = true; this._sel = null; if (this._sicht === 'Einkauf') this._sicht = 'Mein Tag'; this._zeichnen(); });
      return n;
    }
    const zu = () => { this._neuOffen = false; this._neuName = ''; this._neuMit = new Set(); if (this._neuVon) this._sicht = this._neuVon; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl';
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = 'Neue Liste';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Abbrechen'; x.setAttribute('aria-label', 'Abbrechen');
    x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x);
    const r = document.createElement('div'); r.className = 'add nlf';
    const ni = fueGross(document.createElement('input')); ni.placeholder = 'Name der Liste'; ni.value = this._neuName || '';
    const nEw = fueEmojiWahl(ni, () => { this._neuName = ni.value; pruef(); });
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = 'Anlegen';
    const pruef = () => { const v = ni.value.trim(); ok.disabled = !v || v === 'Mein Tag' || v === 'Einkauf' || v === 'Statistik'; };
    ni.addEventListener('input', () => { this._neuName = ni.value; pruef(); });
    const anlegen = () => {
      const n = ni.value.trim(); const mit = [...this._neuMit]; const ich = this._person();
      if (!n || n === 'Mein Tag' || n === 'Einkauf' || n === 'Statistik') return;
      this._neuOffen = false; this._neuName = ''; this._neuMit = new Set(); this._sel = null;
      const gAlle = this._gAlle();
      if (mit.length && this._gEnt) {
        if (!gAlle.some((l) => l.n === n)) { this._gNeuBis = Date.now() + 4000; this._gListenSpeichern([...gAlle, { n, p: [ich, ...mit] }]); }
        this._sicht = 'g:' + n;
      } else {
        if (!listen.includes(n)) this._listenSpeichern([...listen, n]);
        this._sichtHalten(n);
      }
      this._zeichnen();
    };
    ok.addEventListener('click', anlegen);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') anlegen(); if (e.key === 'Escape') zu(); });
    setTimeout(() => ni.focus(), 0);
    r.append(nEw.knopf, ni); box.append(kopf, r, nEw.raster);
    const andere = this._bewohner().filter((y) => y !== this._person());
    if (this._gEnt && andere.length) box.appendChild(this._mitWahl(andere, this._neuMit, () => { this._neuName = ni.value; this._zeichnen(); }, this._neuMit.size ? 'Geteilt mit' : 'Teilen mit'));
    const hin = document.createElement('div'); hin.className = 'nlh';
    hin.textContent = this._neuMit.size ? 'Die Liste sehen alle, mit denen du sie teilst.' : 'Die Liste siehst nur du. Zum Teilen oben Personen antippen.';
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef();
    return box;
  }
  // Liste bearbeiten: eigene Seite wie „Neue Liste“ – Name mit Emoji, Gruppe als Chips (eigene Listen), Teilen (geteilte
  // Listen), Löschen mit Rückfrage. Löschen nimmt alle Aufgaben der Liste mit (sonst taucht sie über erledigte wieder auf).
  _listeBearbeiten(listen, gl) {
    const sicht = this._sicht;
    if (this._leEl && this._leEl._s === sicht) return this._leEl;
    const gIst = sicht.startsWith('g:');
    const gAlle = this._gAlle();
    const gL = gIst ? gl.find((l) => 'g:' + l.n === sicht) : null;
    const titel = gIst ? this._titel(sicht) : this._kurz(sicht);
    const sauber = (v) => v.trim().replace(/ \/ /g, ' ');
    const zu = () => { this._listMenue = null; this._leEl = null; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl le'; box._s = sicht;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = 'Liste bearbeiten';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen');
    x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x);
    const r = document.createElement('div'); r.className = 'add nlf';
    const ni = fueGross(document.createElement('input')); ni.placeholder = 'Name der Liste'; ni.value = titel;
    const ew = fueEmojiWahl(ni, () => pruef());
    r.append(ew.knopf, ni); box.append(kopf, r, ew.raster);
    let gruppe = gIst ? null : this._gruppe(sicht);
    if (!gIst) {
      const gruppen = [...new Set(listen.map((l) => this._gruppe(l)).filter(Boolean))];
      const w = document.createElement('div'); w.className = 'mit grw'; w.appendChild(fueText('span', 'lbl', 'Gruppe'));
      const chip = (wert, text) => {
        const c = document.createElement('span'); c.className = 'pp' + (wert === gruppe ? ' an' : ''); fueTaste(c, 'button');
        const ja = fueSym('mdi:check'); ja.classList.add('ja'); c.appendChild(ja);
        if (wert) { const nein = fueSym('mdi:folder-outline'); nein.classList.add('nein'); c.appendChild(nein); }
        c.appendChild(document.createTextNode(text));
        c.addEventListener('mousedown', (e) => e.preventDefault());
        c.addEventListener('click', () => { gruppe = wert; w.querySelectorAll('.pp').forEach((y) => y.classList.toggle('an', y === c)); pruef(); });
        return c;
      };
      w.append(chip(null, 'Keine'), ...gruppen.map((g) => chip(g, g)));
      const ng = document.createElement('span'); ng.className = 'pp gneu'; fueTaste(ng, 'button'); ng.append(fueSym('mdi:plus'), document.createTextNode('Neue Gruppe'));
      ng.addEventListener('click', () => { this._listMenue = null; this._leEl = null; this._grpDialog({ art: 'liste', l: sicht }); });
      w.appendChild(ng); box.appendChild(w);
    }
    if (gL) {
      const ich = this._person(); const andere = this._bewohner().filter((y) => y !== ich);
      const gew = new Set((gL.p || []).filter((y) => y !== ich));
      const mw = this._mitWahl(andere, gew, () => {
        mw.querySelectorAll('.pp').forEach((c, i) => c.classList.toggle('an', gew.has(andere[i])));
        this._gListenSpeichern(gAlle.map((l) => (l.n === gL.n ? { ...l, p: [ich, ...andere.filter((y) => gew.has(y))] } : l)));
      }, 'Geteilt mit');
      box.appendChild(mw);
    }
    const teil = this._aufgaben().filter((y) => y.k === sicht);
    const offen = teil.filter((y) => y.it.status === 'needs_action').length; const fertig = teil.length - offen;
    const anzahl = [offen ? `${offen} offenen` : '', fertig ? `${fertig} erledigten` : ''].filter(Boolean).join(' und ') + (teil.length === 1 ? ' Aufgabe' : ' Aufgaben');
    const hin = document.createElement('div'); hin.className = 'nlh';
    const los = document.createElement('button'); los.className = 'nlb rot';
    const losT = document.createElement('span'); losT.textContent = 'Löschen'; los.append(fueSym('mdi:trash-can-outline'), losT);
    const sp = document.createElement('span'); sp.className = 'sp';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = 'Speichern';
    const fehler = 'var(--m-err)';
    const pruef = () => {
      const kurz = sauber(ni.value);
      const neu = gIst ? ni.value.trim() : (gruppe ? `${gruppe} / ${kurz}` : kurz);
      const alt = gIst ? this._titel(sicht) : sicht;
      let f = '';
      if (kurz && (kurz === 'Mein Tag' || kurz === 'Einkauf' || kurz === 'Statistik')) f = 'Dieser Name ist reserviert.';
      else if (kurz && neu !== alt && (gIst ? gAlle.some((l) => l.n === neu) : listen.includes(neu))) f = `Eine Liste „${kurz}“ gibt es ${gruppe ? `in „${gruppe}“ ` : ''}schon.`;
      if (!los.classList.contains('an')) { hin.textContent = f; hin.style.color = f ? fehler : ''; }
      ok.disabled = !!f || !kurz || neu === alt;
      box._neu = neu; box._kurz = kurz;
    };
    ni.addEventListener('input', pruef);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') zu(); });
    los.addEventListener('click', () => {
      if (!los.classList.contains('an')) {
        los.classList.add('an'); losT.textContent = 'Sicher?'; fueHaptik('warning');
        hin.textContent = teil.length ? `Löscht „${titel}“ mit ${anzahl}. Das lässt sich nicht rückgängig machen.` : `Löscht die leere Liste „${titel}“.`;
        hin.style.color = fehler;
        clearTimeout(los._t); los._t = setTimeout(() => { los.classList.remove('an'); losT.textContent = 'Löschen'; pruef(); }, 3000);
        return;
      }
      clearTimeout(los._t); fueHaptik('success');
      this._listMenue = null; this._leEl = null;
      if (gIst) this._gListenSpeichern(gAlle.filter((l) => l.n !== gL.n));
      else this._listenSpeichern(listen.filter((l) => l !== sicht));
      teil.forEach((y) => this._svc('todo', 'remove_item', { entity_id: y.e, item: y.it.uid }));
      this._sicht = 'Mein Tag'; this._sel = null;
      this._zeichnen();
    });
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const neu = box._neu;
      this._listMenue = null; this._leEl = null;
      if (gIst) {
        this._gListenSpeichern(gAlle.map((l) => (l.n === gL.n ? { ...l, n: neu } : l)));
        teil.forEach((y) => this._speichern(y.it, { ...y.m, l: neu }));
        this._gNeuBis = Date.now() + 4000; this._sicht = 'g:' + neu; this._zeichnen();
      } else if ((gruppe || null) !== (this._gruppe(sicht) || null)) this._listeVerschieben(sicht, gruppe, box._kurz);
      else this._listenAendern(listen.map((l) => (l === sicht ? neu : l)), { [sicht]: neu });
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(los, sp, ab, ok);
    box.append(hin, knoepfe);
    pruef();
    this._leEl = box;
    return box;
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
  _mitWahl(andere, gewaehlt, neu, text) {
    const w = document.createElement('div'); w.className = 'mit'; w.appendChild(fueText('span', 'lbl', text));
    andere.forEach((x) => {
      const st = this._hass.states[x];
      const b = document.createElement('span'); b.className = 'pp' + (gewaehlt.has(x) ? ' an' : ''); fueTaste(b, 'button');
      b.append(this._avatar(x), document.createTextNode((st && st.attributes.friendly_name) || x));
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { if (gewaehlt.has(x)) gewaehlt.delete(x); else gewaehlt.add(x); neu(); });
      w.appendChild(b);
    });
    return w;
  }
  // Zeile einer Aufgabe in der Liste (für Zuklappen vor dem Speichern)
  _wrVon(uid) { return this._el.haupt.querySelector(`:scope > .wr[data-uid="${CSS.escape(uid)}"]`); }
  // Zeile verlässt nach dem Speichern die Ansicht (aus „Mein Tag“ entfernt, Fälligkeit geändert, andere Liste):
  // gleich zuklappen, statt erst nach der Antwort von Home Assistant zu verschwinden
  /** Board statt Liste zu sehen (nur ab 721 px Kartenbreite, nicht in Mein Tag und Gruppen) */
  _brett() { return !!this._board && this._sicht !== 'Mein Tag' && !String(this._sicht).startsWith('grp:') && this.clientWidth > 720; }
  // Mehrfachauswahl (FUE_AUSWAHL)
  _awOffen() { return this._aw ? this : this._ek && this._ek._aw ? this._ek : null; }
  _awVor() { this._sel = null; this._offenWisch = null; this._kontextZu(); this._el.card.classList.remove('eingeben'); if (this._addInp) this._addInp.blur(); }
  _awMitte() { return this._el.haupt; }
  _awWahl() { const ids = this._aw.ids; const l = this._aufgaben().filter((x) => ids.has(x.it.uid)); return this._awDa.map((u) => l.find((x) => x.it.uid === u)).filter(Boolean); }
  _awTaten() {
    const xs = this._awWahl(); const uid = (x) => x.it.uid; const istOffen = (x) => x.it.status === 'needs_action';
    const zu = xs.length > 0 && !xs.some(istOffen);
    const da = (u) => this._aufgaben().find((y) => y.it.uid === u);
    const status = (u, an) => { const y = da(u); return y ? this._speichern(y.it, { ...y.m, s: an ? 'Erledigt' : 'Offen', x: an ? fueIch(this._hass) : '', xt: an ? new Date().toISOString() : '' }, { status: an ? 'completed' : 'needs_action' }) : null; };
    const n = xs.length;
    return {
      fertig: zu ? ['mdi:restore', 'Wieder öffnen', () => { fueHaptik('light'); this._awEnde(); this._awNacheinander(xs.map(uid), (u) => status(u, false)); }]
        : ['mdi:check-circle-outline', 'Erledigt', () => {
          const offen = xs.filter(istOffen);
          const los = fueAwFrei(offen, uid, (x) => { const s = this._sperre(x); return { offen: s.offen.map((f) => f.it.uid), unbekannt: s.unbekannt }; }).map(uid);
          const rest = offen.map(uid).filter((u) => !los.includes(u));
          if (rest.length) fueOffline.hinweis(rest.length === 1 ? '1 Aufgabe wartet noch auf eine andere' : `${rest.length} Aufgaben warten noch auf andere`, 5000);
          fueHaptik(los.length ? 'success' : 'warning');
          this._abhaken = this._abhaken || new Set(); los.forEach((u) => this._abhaken.add(u));
          this._awNach(rest); if (!los.length) return;
          // Höchstens eine Bärenszene je Aktion, und nur am Balken von „Mein Tag“
          const fo = this._fo; const fr = this._sicht === 'Mein Tag' && fo && fo.el.isConnected ? fo.el.getBoundingClientRect() : null;
          if (fr && fr.width && fr.top >= 0 && fr.bottom <= window.innerHeight && !fueRuhig() && fueZaehl('fue-baer-ab')) {
            fueBaerBalken(this.shadowRoot, this, FUE_BALKEN_ARTEN[Math.floor(Math.random() * FUE_BALKEN_ARTEN.length)], fo.gesamt ? Math.min(1, (fo.fertig + los.length) / fo.gesamt) : 1);
          }
          this._awAbhaken(los, '.t', (u) => status(u, true));
        }],
      ziel: ['mdi:folder-move-outline', 'Verschieben'],
      titel: n === 1 ? '1 Aufgabe verschieben nach' : `${n} Aufgaben verschieben nach`,
      ziele: [...this._listen().map((l) => ['mdi:format-list-bulleted', l, l]),
        ...(this._geteilt().length ? [null, ...this._geteilt().map((l) => ['mdi:account-multiple-outline', l.n, 'g:' + l.n])] : []),
        ...(this._config.einkauf && !zu ? [null, ['mdi:cart-outline', 'Einkaufsliste', '@einkauf']] : [])],
      ziehen: (ziel) => {
        // Auf die Einkaufsliste nur Offenes, wie im Menü einer einzelnen Aufgabe
        const wahl = xs.filter((x) => x.k !== ziel); const los = wahl.filter((x) => istOffen(x) || ziel !== '@einkauf');
        const rest = wahl.filter((x) => !los.includes(x)).map(uid);
        if (rest.length) fueOffline.hinweis(rest.length === 1 ? '1 erledigte Aufgabe bleibt in ihrer Liste' : `${rest.length} erledigte Aufgaben bleiben in ihrer Liste`, 5000);
        fueHaptik('light'); this._awNach(rest);
        los.forEach((x) => (ziel === '@einkauf' ? fueZuklappen(this._wrVon(uid(x))) : this._rausKlappen(x, x.m, ziel)));
        this._awNacheinander(los.map(uid), (u) => { const y = da(u); return y ? this._umziehen(y, this._kopie(y.m), ziel) : null; });
      },
      weg: () => {
        this._awEnde(); xs.forEach((x) => fueZuklappen(this._wrVon(uid(x))));
        [...new Set(xs.map((x) => x.e))].forEach((ent) => this._awLoeschen(ent, xs.filter((x) => x.e === ent).map(uid)));
      },
    };
  }
  _rausKlappen(x, nm, k) {
    if (!this._sicht || this._inSicht({ ...x, m: nm, k: k === undefined ? x.k : k }, this._sicht, this._heute())) return;
    fueZuklappen(this._wrVon(x.it.uid));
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
    if (sicht === 'Mein Tag' && teil.length) out.push(this._fortschritt(teil.filter((x) => x.it.status === 'completed').length, teil.length));
    else if (sicht !== 'Mein Tag') { const ab = document.createElement('div'); ab.style.height = '14px'; out.push(ab); }
    if (vorschlaege && this._vorOffen && !this._aw) out.push(this._vorschlagBox(vorschlaege, h));
    if (!this._addBox) {
      const add = document.createElement('div'); add.className = 'add';
      const inp = fueGross(document.createElement('input')); inp.enterKeyHint = 'send';
      const ab = document.createElement('button'); ab.appendChild(fueSym('mdi:plus')); ab.setAttribute('aria-label', 'Hinzufügen');
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this._hinzu(inp); } });
      ab.addEventListener('mousedown', (e) => e.preventDefault());
      ab.addEventListener('click', () => { this._hinzu(inp); inp.focus(); });
      const opt = document.createElement('div'); opt.className = 'opt';
      const tippen = (el, fn) => {
        el.addEventListener('mousedown', (e) => e.preventDefault());
        el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
        el.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }, { passive: false });
        el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
      };
      const chip = (icon) => {
        const c = document.createElement('span'); c.className = 'och';
        const i = document.createElement('ha-icon'); i.setAttribute('icon', icon);
        const t = document.createElement('span');
        c.append(i, t); return { c, t };
      };
      const menue = document.createElement('div'); menue.className = 'omen';
      const zu = () => { menue.replaceChildren(); menue.style.display = 'none'; };
      zu();
      const zeigen = (unter, eintraege) => {
        menue.replaceChildren(...eintraege.map((e) => {
          if (e === '-') { const h = document.createElement('div'); h.className = 'otr'; return h; }
          const z = document.createElement('div'); z.className = 'oit' + (e.an ? ' an' : '');
          const i = document.createElement('ha-icon'); i.setAttribute('icon', e.icon);
          const t = document.createElement('span'); t.textContent = e.text;
          z.append(i, t);
          tippen(z, () => { zu(); e.fn(); });
          return z;
        }));
        menue.style.display = 'block';
        menue.style.left = `${Math.max(0, unter.offsetLeft)}px`;
      };
      document.addEventListener('click', (e) => { if (!e.composedPath().includes(add)) zu(); });
      document.addEventListener('touchstart', (e) => { if (!e.composedPath().includes(add)) zu(); }, { passive: true });
      const cl = chip('mdi:format-list-bulleted');
      const cd = chip('mdi:calendar-blank-outline');
      const dat = document.createElement('input'); dat.type = 'date'; dat.className = 'odat'; dat.tabIndex = -1;
      dat.addEventListener('change', () => { this._addFaellig = dat.value; this._addOptZeichnen(); });
      const weg = document.createElement('span'); weg.className = 'ox'; weg.appendChild(fueSym('mdi:close')); weg.setAttribute('aria-label', 'Entfernen');
      tippen(weg, () => { this._addFaellig = ''; zu(); this._addOptZeichnen(); });
      cd.c.append(weg, dat);
      const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const wt = (d) => d.toLocaleDateString(fueLoc(), { weekday: 'long' });
      tippen(cl.c, () => {
        if (menue.style.display === 'block' && menue._art === 'l') { zu(); return; }
        const ziel = this._addZiel();
        const eig = this._listen().map((l) => ({ icon: 'mdi:format-list-bulleted', text: l, an: l === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: l }; this._addOptZeichnen(); } }));
        const gl = this._geteilt().map((l) => ({ icon: 'mdi:account-multiple-outline', text: l.n, an: 'g:' + l.n === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: 'g:' + l.n }; this._addOptZeichnen(); } }));
        const ek = { icon: 'mdi:cart-outline', text: this._ekName(), an: ziel === 'Einkauf', fn: () => { this._addListe = { sicht: this._sicht, k: 'Einkauf' }; this._addOptZeichnen(); } };
        zeigen(cl.c, [...eig, ...(gl.length ? ['-', ...gl] : []), '-', ek]); menue._art = 'l';
      });
      tippen(cd.c, () => {
        if (menue.style.display === 'block' && menue._art === 'd') { zu(); return; }
        const h = new Date(); const m = new Date(h); m.setDate(h.getDate() + 1);
        const mo = new Date(h); mo.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
        const sa = new Date(h); sa.setDate(h.getDate() + (((6 - h.getDay()) + 7) % 7 || 7));
        const setz = (d) => () => { this._addFaellig = iso(d); this._addOptZeichnen(); };
        zeigen(cd.c, [
          { icon: 'mdi:calendar-today-outline', text: `Heute (${wt(h)})`, fn: setz(h) },
          { icon: 'mdi:calendar-arrow-right', text: `Morgen (${wt(m)})`, fn: setz(m) },
          { icon: 'mdi:calendar-weekend-outline', text: `Am Wochenende (${wt(sa)})`, fn: setz(sa) },
          { icon: 'mdi:calendar-week', text: `Nächste Woche (${wt(mo)})`, fn: setz(mo) },
          { icon: 'mdi:calendar-month-outline', text: 'Datum auswählen', fn: () => { try { dat.showPicker(); } catch (x) { dat.focus(); dat.click(); } } }
        ]); menue._art = 'd';
      });
      opt.append(cl.c, cd.c);
      this._addOptZeichnen = () => {
        const ziel = this._addZiel();
        cl.t.replaceChildren(fueTitelEl(this._titel(ziel), 14));
        dat.value = this._addFaellig || '';
        cd.t.textContent = this._addFaellig ? `Fällig ${this._datum(this._addFaellig)}` : 'Fällig';
        cd.c.style.display = ziel === 'Einkauf' ? 'none' : '';
        cd.c.classList.toggle('an', !!this._addFaellig); weg.style.display = this._addFaellig ? '' : 'none';
      };
      add.appendChild(menue);
      add.append(inp, ab, opt); this._addBox = add; this._addInp = inp;
      // Feld hinter Leiste und FAB (nv): schließen bzw. nur prüfen, ob es so eines ist
      const addZu = (schliessen) => { const c = this._el.card; if (!c.classList.contains('nv')) return false; if (schliessen) c.classList.remove('eingeben'); return true; };
      inp.addEventListener('focus', () => {
        // Fokus auf dem versteckten Feld (z. B. Tastatur nach dem Zurückkehren in die App): Feld zeigen
        const c = this._el.card; if (c.classList.contains('nv') && add.classList.contains('unten')) c.classList.add('eingeben');
      });
      add.addEventListener('focusout', (e) => { if (!add.contains(e.relatedTarget)) setTimeout(() => {
        if (add.contains(this.shadowRoot.activeElement)) return;
        const card = this._el.card;
        if (card.classList.contains('nv') && !inp.value) card.classList.remove('eingeben');
      }, 120); });
      fueTastaturLeiste(add, inp, () => add.classList.contains('unten'), addZu);
      inp.addEventListener('input', () => {
        if (!inp.value) { if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; } return; }
        if (this._tippBaer) { this._tippBaer.update(); return; }
        if (this._tippGeprueft || fueRuhig()) return;
        this._tippGeprueft = true;
        if (fueZaehl('fue-baer-tippen')) { const arten = ['computer', 'mitlesen', 'notiz', 'lupe', 'gaense', 'pick', 'musik', 'marsch', 'turm']; const a = arten[Math.floor(Math.random() * arten.length)]; this._tippBaer = (a === 'computer' || a === 'mitlesen' ? fueTippBaer : fueTippNeu)(this.shadowRoot, add, inp, a); }
      });
      inp.addEventListener('blur', () => setTimeout(() => { if (this._tippBaer && this.shadowRoot.activeElement !== inp) { this._tippBaer.ende(); this._tippBaer = null; } this._tippGeprueft = false; }, 300));
    }
    const handy = this.clientWidth <= 720;
    const add = this._addBox;
    add.classList.toggle('unten', handy);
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
  // Detail rechts neben den Aufgaben – bleiben daneben weniger als 420 px für die Aufgaben (schmales Fenster),
  // liegt es stattdessen über der ganzen Aufgabenspalte.
  _detLage() {
    const w = this._el && this._el.w; if (!w) return;
    if (!w.classList.contains('mitdet') || this.clientWidth <= 720) { w.classList.remove('ueber'); return; }
    const detb = this._detB || parseInt(getComputedStyle(this).getPropertyValue('--detb'), 10) || 340;
    const r = this._el.haupt.getBoundingClientRect();
    const ueber = r.width - detb - 44 < 420;
    w.classList.toggle('ueber', ueber);
    if (ueber) this.style.setProperty('--detl', `${Math.max(0, Math.round(r.left))}px`);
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
  // Wechsel der Ansicht am Handy weich: Die neue Ansicht blendet nach dem Zeichnen ein, von Anfang an schwach sichtbar,
  // damit nie ein leeres Bild steht. Die alte bleibt bis dahin voll stehen: Am echten Handy kommt der Klick bis zu
  // 0,3 s nach dem Aufsetzen, früheres Ausblenden flackert (0.20.4). Nur Deckkraft: Eine Verschiebung auf .haupt würde
  // die fest stehenden Teile darin (Eingabefeld, Detailblatt) versetzen, und der Mein-Tag-Balken soll stehen bleiben.
  _blendeEin() {
    (this._blenden || []).forEach((a) => a.cancel()); this._blenden = null;
    if (this._ohneBlende || fueRuhig() || !this._el.card.classList.contains('nv') || this.clientWidth > 720) return;
    const an = this._blenden = [this._el.haupt, this._el.abk].filter(Boolean).map((el) => el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,0,.4,1)' }));
    an[0].finished.then(() => { if (this._blenden === an) this._blenden = null; }, () => {});
  }
  _leiste() {
    if (this._sicht === 'Einkauf' || !this._sel) { document.documentElement.style.overscrollBehaviorY = ''; if (document.body) document.body.style.overscrollBehaviorY = ''; }
    const card = this._el.card; const l = this._el.leiste; if (!l || !card.classList.contains('nv')) return;
    const s = this._sicht || 'Mein Tag';
    card.classList.toggle('ek', s === 'Einkauf');
    card.classList.toggle('stat', s === 'Statistik');
    l.querySelector('.fab').setAttribute('aria-label', s === 'Einkauf' ? 'Neuer Artikel' : 'Neue Aufgabe');
    const an = s === 'Mein Tag' ? 'Mein Tag' : s === 'Einkauf' ? 'Einkauf' : 'listen';
    let name = 'Listen'; try { if (an === 'listen') name = fueEmoji(this._titel(s)).rest || 'Listen'; } catch (e) { /* egal */ }
    const knoepfe = [['Mein Tag', 'mdi:white-balance-sunny', 'Mein Tag'], ['listen', s === 'Statistik' ? 'mdi:chart-box-outline' : 'mdi:format-list-bulleted', name], ['Einkauf', 'mdi:cart-outline', 'Einkauf']];
    // Die drei Knöpfe bleiben über alle Neuzeichnungen stehen; beim Wechsel wächst die Markierung am neuen Knopf auf,
    // am alten schrumpft sie. Die neue Breite wird erst nach dem ganzen Neubau gemessen, sonst rechnet der Browser das
    // Layout doppelt; die alte ist gemerkt, nur mitten in einer Bewegung wird sie gelesen
    if (!this._lbs) {
      this._lbs = knoepfe.map(([z]) => {
        const b = document.createElement('button'); b.className = 'lb'; b.append(document.createElement('ha-icon'), document.createElement('span'));
        b.addEventListener('click', () => {
          if (z === 'listen') { card.classList.add('menu'); if (this._wache) this._wache(); return; }
          card.classList.remove('eingeben'); if (this._sicht === z) return;
          this._sicht = z; this._sel = null; this._neuOffen = false; this._zeichnen();
        });
        return b;
      });
      l.firstChild.replaceChildren(...this._lbs);
    }
    const stand = `${an}|${name}`;
    if (this._lbStand !== stand) {
      const vor = this._ohneBlende ? [] : this._lbs.map((b, i) => (b._an || (this._lbBreit && !this._lbBreit[i]) ? b.getBoundingClientRect().width : (this._lbBreit || [])[i]));
      this._lbStand = stand;
      this._lbs.forEach((b, i) => {
        const [z, ic, t] = knoepfe[i];
        if (b._an) { b._an.cancel(); b._an = null; }
        b.lastChild.getAnimations().forEach((a) => a.cancel());
        b.classList.remove('geht'); b.classList.toggle('an', z === an); b.setAttribute('aria-label', z === 'listen' ? 'Listen' : t);
        if (b.firstChild.getAttribute('icon') !== ic) b.firstChild.setAttribute('icon', ic);
        b.lastChild.textContent = t;
      });
      queueMicrotask(() => {
        const breit = this._lbBreit = this._lbs.map((b) => b.getBoundingClientRect().width);
        if (fueRuhig()) return;
        this._lbs.forEach((b, i) => {
          if (!vor[i] || !breit[i] || Math.abs(vor[i] - breit[i]) < 1) return;
          const a = b._an = b.animate([{ width: `${vor[i]}px`, overflow: 'hidden' }, { width: `${breit[i]}px`, overflow: 'hidden' }], { duration: 300, easing: FUE_GLEIT });
          a.finished.then(() => { if (b._an === a) { b._an = null; b.classList.remove('geht'); } }, () => {});
          if (b.classList.contains('an')) b.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 60, easing: 'ease-out', fill: 'backwards' });
          else { b.classList.add('geht'); b.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }); }
        });
      });
    }
    const add = this._addBox;
    if (add && !add._leiste) {
      add._leiste = true;
      add.addEventListener('focusout', () => setTimeout(() => { if (!add.contains(this.shadowRoot.activeElement) && !(this._addInp && this._addInp.value)) card.classList.remove('eingeben'); }, 300));
    }
  }
  // Fortschritt in „Mein Tag“ (Federsprung): das Element bleibt über alle Neuzeichnungen bestehen, ein eigener Motor
  // (requestAnimationFrame) führt den angezeigten Anteil mit einer weichen Feder zum Ziel. Sie schwingt über, dabei
  // sprühen Funken an der Spitze und die Karte federt; bei 100 % flutet die Primärfarbe die Karte. Beim Öffnen läuft
  // der Balken einmal hoch, die Welle fließt nur kurz nach einer Änderung. Balken-Bären halten den Motor an (fo.halt),
  // bewegen den Balken selbst und lassen die Zahl erst am Ende umspringen. Reduzierte Bewegung: alles ohne Animation.
  _fortschritt(fertig, gesamt) {
    if (!this._fo) this._fo = this._fortBauen();
    const fo = this._fo; const ruhig = fueRuhig();
    const war = fo.el.isConnected;
    const anteil = gesamt ? Math.max(0, Math.min(1, fertig / gesamt)) : 0;
    const geaendert = fo.fertig !== fertig || fo.gesamt !== gesamt;
    if (!war) {
      // Bei 100 % gleich voll, die Flut ohne Animation; sonst siehe fueFortErscheinen
      fo.zeige = anteil; fo.tempo = 0; fo.knall = 0; fo.knallT = 0; fo.funkeBei = null; fo.leise = true; fo.tw = null; fo.zj = anteil; fo.amp = anteil >= 0.999 ? 0 : 2.2;
      if (fo.fin) this._fortFinale(fo, false, true);
      if (ruhig) fo.wab = null; else fueFortErscheinen(fo, anteil);
    }
    const vorher = fo.tw ? fo.tw.nach : war ? fo.ziel : fo.zj;
    const altF = fo.fertig || 0; fo.fertig = fertig; fo.gesamt = gesamt; fo.ziel = anteil;
    if (war && fertig > altF) fo.funkeBei = anteil;
    // Neuer Stand: das Ziel gleitet weich (langsam an, langsam aus) dorthin, die Feder folgt
    if (!ruhig && Math.abs(anteil - vorher) > 1e-6) { const von = fo.zj === undefined ? fo.zeige : fo.zj; fo.tw = { von, nach: anteil, t0: performance.now(), d: 600 + 600 * Math.abs(anteil - von) }; }
    fo.el.setAttribute('aria-valuemax', String(gesamt)); fo.el.setAttribute('aria-valuenow', String(fertig));
    const offen = gesamt - fertig;
    const text = () => this._fortText(fo, `${fertig} von ${gesamt} erledigt`, offen ? `noch ${offen} offen` : 'alles geschafft', war && !ruhig);
    if (fo.halt && war) { if (geaendert) fo.textNach = text; } else { fo.textNach = null; text(); }
    if (!ruhig && war && geaendert) fueFortFliessen(fo, 3200);
    if (ruhig && !fo.halt) fo.zeige = anteil;
    this._fortStart();
    return fo.el;
  }
  _fortBauen() {
    const el = document.createElement('div'); el.className = 'fort';
    el.innerHTML = '<div class="flut"></div><div class="fz"><b><span></span></b><span class="rest"><ha-icon class="ziel-ic" icon="mdi:party-popper"></ha-icon><span></span></span></div><div class="wl"><svg aria-hidden="true"><path class="tr" fill="none" stroke-linecap="round"/><path class="ak" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="pp" fill="none" stroke-linecap="round"/></svg><div class="funken"></div></div>';
    el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0');
    const fo = { el, svg: el.querySelector('svg'), ak: el.querySelector('.ak'), tr: el.querySelector('.tr'), pp: el.querySelector('.pp'), b: el.querySelector('b'), rest: el.querySelector('.rest > span'), ic: el.querySelector('.ziel-ic'), flut: el.querySelector('.flut'), funken: el.querySelector('.funken'),
      zeige: 0, ziel: 0, tempo: 0, amp: 0, ampZ: 0, phase: 0, fliessBis: 0, knall: 0, fin: false, halt: false, delle: null, raf: 0, W: 0, funkeBei: null, textNach: null, leise: false, fliessAb: 0, vIst: 0, wab: null, uhr: null, knallT: 0, tw: null, zj: undefined };
    if (window.ResizeObserver) new ResizeObserver((e) => { const w = e[0].contentRect.width; if (w && w !== fo.W) { fo.W = w; this._fortMalen(fo); } }).observe(fo.svg);
    return fo;
  }
  _fortText(fo, txt, rest, blenden) {
    // Alter Text blendet nach oben aus, der neue kommt kurz danach von unten (kein harter Wechsel)
    const ueber = (sp, neu, dy) => {
      if (sp.textContent === neu) return;
      if (!blenden || !sp.textContent) { sp.textContent = neu; return; }
      const alt = sp.cloneNode(true); alt.className = 'alt'; alt.style.left = `${sp.offsetLeft}px`; alt.style.top = `${sp.offsetTop}px`;
      sp.parentNode.appendChild(alt); const weg = () => alt.remove();
      alt.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${-dy}px)` }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.then(weg, weg);
      setTimeout(weg, 800);
      sp.textContent = neu;
      sp.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: 150, easing: 'ease-out', fill: 'backwards' });
    };
    ueber(fo.b.firstChild, txt, 5); ueber(fo.rest, rest, 3);
  }
  _fortStart() {
    const fo = this._fo; if (!fo || fo.raf) return;
    let last = performance.now();
    const bild = (jetzt) => {
      fo.raf = 0;
      if (!fo.el.isConnected) return;
      const dt = Math.min(0.064, Math.max(0, (jetzt - last) / 1000)); last = jetzt;
      const ruhig = fueRuhig();
      if (fo.wab) fueFortTick(fo.wab);
      if (!fo.halt) {
        if (ruhig) { fo.zeige = fo.ziel; fo.tempo = 0; fo.tw = null; fo.zj = fo.ziel; } else if (fo.wab && fo.wab.ein) {
          fo.zeige = fo.wab.z; fo.tempo = fo.wab.v; fo.zj = fo.wab.zj;
        } else {
          // Das Ziel gleitet mit ease-in-out (fo.tw), die Feder folgt ihm: läuft sanft an und pendelt sich in gut 1 s ein
          let zj = fo.ziel;
          if (fo.tw) { const p = Math.min(1, (jetzt - fo.tw.t0) / fo.tw.d); zj = fo.tw.von + (fo.tw.nach - fo.tw.von) * fueFortGleiten(p); if (p >= 1) fo.tw = null; }
          fo.zj = zj; [fo.zeige, fo.tempo] = fueFortFeder(fo.zeige, fo.tempo, zj, dt);
        }
      } else { fo.tw = null; fo.zj = fo.zeige; }
      const z = Math.max(0, Math.min(1, fo.zeige));
      fo.ampZ = z >= 0.999 ? 0 : 2.2;
      fo.amp = ruhig ? fo.ampZ : fo.amp + (fo.ampZ - fo.amp) * (1 - Math.exp(-dt / 0.16));
      if (fo.wab) {
        // nach dem Erscheinen: Weg der Welle aus der gemeinsamen Uhr (fueFortErscheinen)
        const t = fo.wab.tau;
        fo.phase = fo.wab.p0 + fueWabWeg(t); fo.vIst = ruhig ? 0 : fueWabTempo(t);
        if (ruhig || t >= FUE_WAB.D) { fo.wab = null; fo.vIst = 0; }
      } else {
        // Welle: läuft in 0,5 s weich an und in der letzten Sekunde weich aus, das Tempo folgt geglättet
        const glatt = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
        const vZ = ruhig ? 0 : 22 * glatt((jetzt - fo.fliessAb) / 500) * glatt((fo.fliessBis - jetzt) / 1000);
        fo.vIst = ruhig ? 0 : fo.vIst + (vZ - fo.vIst) * (1 - Math.exp(-dt / 0.12));
        fo.phase += dt * fo.vIst;
      }
      // Spitze schwillt in 0,14 s an und klingt weich ab
      if (fo.knallT) { const t = (jetzt - fo.knallT) / 1000; fo.knall = t < 0.14 ? Math.sin(t / 0.14 * Math.PI / 2) : Math.exp(-(t - 0.14) / 0.22); if (t > 0.14 && fo.knall < 0.01) { fo.knall = 0; fo.knallT = 0; } }
      if (fo.funkeBei !== null && fo.zeige >= fo.funkeBei - 0.003) {
        fo.funkeBei = null;
        if (!ruhig && fo.ziel < 0.999) {
          fo.knallT = jetzt; this._fortFunken(fo, z * fo.W - 2, 10, 7, false);
          fo.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.008,.982)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-in-out' });
        }
      }
      const fin = fo.ziel >= 0.999 && fo.zeige >= 0.995;
      if (fin && !fo.fin) this._fortFinale(fo, true, fo.leise);
      else if (!fin && fo.fin && fo.ziel < 0.999) this._fortFinale(fo, false);
      this._fortMalen(fo);
      // Stand merken, falls gleich eine neue Karte übernimmt
      if (fo.uhr && fo.uhr.el === fo.el && !(fo.wab && fo.wab.ein)) { fo.uhr.z = fo.zeige; fo.uhr.v = fo.tempo; fo.uhr.a = fo.ziel; fo.uhr.ein = false; if (!fo.wab) { fo.uhr.tau = 99; fo.uhr.p0 = (fo.phase - fueWabWeg(FUE_WAB.D)) % 18; } }
      const ruht = !fo.halt && Math.abs(fo.zeige - fo.ziel) < 0.0005 && Math.abs(fo.tempo) < 0.003 && jetzt > fo.fliessBis && fo.knall < 0.01 && !fo.knallT && !fo.tw && !fo.wab && fo.vIst < 0.05 && Math.abs(fo.amp - fo.ampZ) < 0.02;
      if (ruht) { fo.zeige = fo.ziel; fo.tempo = 0; fo.knall = 0; fo.amp = fo.ampZ; fo.vIst = 0; fo.leise = false; this._fortMalen(fo); return; }
      fo.raf = requestAnimationFrame(bild);
    };
    fo.raf = requestAnimationFrame(bild);
  }
  _fortMalen(fo) {
    let W = fo.W; if (!W && fo.el.isConnected) W = fo.W = fo.svg.getBoundingClientRect().width;
    if (!W) return;
    const z = Math.max(0, Math.min(1, fo.zeige)); const Y = 10; const A = fo.amp; const R = 2.5; const G = 4;
    const yAn = (x) => { let y = Y - A * Math.sin(2 * Math.PI * (x - 3 - fo.phase) / 18); if (fo.delle) y += fo.delle.t * Math.exp(-(((x - fo.delle.x) / 16) ** 2)); return y; };
    const welle = (x0, x1) => { let d = ''; for (let x = x0; ; x += 1.5) { const xx = Math.min(x, x1); d += (d ? 'L' : 'M') + xx.toFixed(1) + ' ' + yAn(xx).toFixed(2); if (xx >= x1) break; } return d; };
    const xa = z * W; const ende = Math.max(R, z < 0.999 ? xa - G / 2 - R : W - R);
    fo.ak.setAttribute('d', z > 0.002 ? welle(R, ende) : '');
    const t0 = Math.max(R, xa + G / 2 + R);
    fo.tr.setAttribute('d', z < 0.999 && t0 <= W - R ? `M${t0.toFixed(1)} ${Y}L${(W - R).toFixed(1)} ${Y}` : '');
    // Spitze: ein Punkt, der beim Aufprall kurz anschwillt
    fo.pp.setAttribute('d', fo.knall > 0.02 && z > 0.002 ? `M${ende.toFixed(1)} ${yAn(ende).toFixed(2)}l0.01 0` : '');
    fo.pp.style.strokeWidth = 5 + 6 * fo.knall;
  }
  _fortFunken(fo, x, y, n, gross) {
    if (fueRuhig()) return;
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#ff6e9c', '#f08a4b'];
    const formen = ['<circle cx="5" cy="5" r="4.2"/>', '<path d="M5 0Q5.9 4.1 10 5Q5.9 5.9 5 10Q4.1 5.9 0 5Q4.1 4.1 5 0Z"/>', '<rect x="0" y="3" width="10" height="4" rx="2"/>'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'); const gr = (gross ? 10 : 8) + Math.random() * 5;
      s.style.cssText = `left:${x - gr / 2}px;top:${y - gr / 2}px;width:${gr}px;height:${gr}px`;
      s.innerHTML = `<svg viewBox="0 0 10 10" style="display:block;width:100%;height:100%;overflow:visible;fill:${farben[i % farben.length]}">${formen[i % 3]}</svg>`;
      fo.funken.appendChild(s);
      const w = (i / n) * Math.PI * 2 + Math.random() * 0.6 - Math.PI / 2; const dist = (gross ? 40 : 24) + Math.random() * (gross ? 50 : 20);
      const dx = Math.cos(w) * dist; const dy = Math.sin(w) * dist * 0.8; const weg = () => s.remove();
      s.animate([{ transform: 'translate(0,0) scale(.3) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${(Math.random() * 300) | 0}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx * 1.18}px,${dy * 1.18 + 6}px) scale(.2) rotate(${(Math.random() * 400) | 0}deg)`, opacity: 0 }], { duration: (gross ? 900 : 700) + Math.random() * 220, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).finished.then(weg, weg);
      setTimeout(weg, 1500);
    }
  }
  // 100 %: die Primärfarbe flutet von der Spitze aus die Karte, Konfetti, Partyhupe neben „alles geschafft“
  _fortFinale(fo, an, leise) {
    const still = fueRuhig() || leise;
    fo.fin = an; fo.el.classList.toggle('fin', an); fo.el.classList.toggle('voll', an);
    fo.flut.getAnimations().forEach((a) => a.cancel()); fo.ic.getAnimations().forEach((a) => a.cancel());
    if (!an) {
      if (!still) fo.flut.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in-out' });
      fo.flut.style.opacity = '0'; return;
    }
    fo.flut.style.opacity = '1';
    if (still) return;
    const r = fo.el.getBoundingClientRect(); const sr = fo.svg.getBoundingClientRect();
    const x = sr.right - r.left - 2; const y = sr.top - r.top + 10; const R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 4;
    fo.flut.animate([{ clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' });
    this._fortFunken(fo, sr.width - 2, 10, 16, true);
    fo.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.015,.975)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-in-out' });
    fo.ic.animate([{ transform: 'scale(.4) rotate(-60deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(6deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 680, delay: 350, easing: 'ease-in-out', fill: 'both' });
  }
  _metaZeile(x, mitListe) {
    const mt = document.createElement('div'); mt.className = 'mt'; const h = this._heute();
    const add = (txt, cls, icon, titel) => { const s = document.createElement('span'); if (icon) s.appendChild(fueSym(icon)); if (txt) s.appendChild(document.createTextNode(txt)); if (cls) s.className = cls; if (titel) { s.title = titel; s.setAttribute('aria-label', titel); } mt.appendChild(s); };
    if (x.it.status === 'completed' && x.m.x) add(fueWer(this._hass, x.m));
    if (x.m.day === h) add('Mein Tag', '', 'mdi:white-balance-sunny');
    if (x.m.d) add(this._datum(x.m.d), x.m.d < h && x.it.status === 'needs_action' ? 'rot' : '', 'mdi:calendar-blank-outline');
    if (x.m.r) add(this._datum(x.m.r), '', 'mdi:bell-outline');
    if (x.m.sub.length) add(`${x.m.sub.filter((s) => s[1]).length}/${x.m.sub.length}`, '', 'mdi:checkbox-marked-circle-outline');
    if (mitListe) add(x.m.l || '', '', x.k && x.k.startsWith('g:') ? 'mdi:account-multiple-outline' : '');
    if (x.m.no) add('', 'nt', 'mdi:note-text-outline', 'Notiz');
    if ((x.m.f || []).length) add(String(x.m.f.length), '', 'mdi:paperclip', 'Dateien');
    if (x.m.q === 'ha') { const s = document.createElement('span'); s.className = 'vonha'; const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:home-assistant'); s.append(i, document.createTextNode('von HA')); mt.appendChild(s); }
    if (x.it.status === 'needs_action') {
      const mk = (cls, ic, txt) => { const s = document.createElement('span'); s.className = cls; const i = document.createElement('ha-icon'); i.setAttribute('icon', ic); s.append(i, document.createTextNode(txt)); mt.appendChild(s); };
      const sp = this._sperre(x);
      if (sp.offen.length || sp.unbekannt) mk('lock', 'mdi:lock-outline', 'wartet auf: ' + [...sp.offen.map((f) => f.name), ...(sp.unbekannt ? [`${sp.unbekannt} ${sp.unbekannt > 1 ? 'Aufgaben' : 'Aufgabe'}`] : [])].join(', '));
      else if (this._bereit && this._bereit[x.it.uid] > Date.now()) mk('bereit', 'mdi:lock-open-variant-outline', 'bereit');
      const w = this._warten(x).length; if (w) mk('wart', 'mdi:arrow-right-bold', `${w} ${w > 1 ? 'warten' : 'wartet'} darauf`);
    }
    if (x.it.haengt) mt.appendChild(fueWartet());
    return mt;
  }
  _zeile(x, mitListe, sortierbar) {
    const ziehbar = (sortierbar || !mitListe) && x.it.status === 'needs_action';
    const e = document.createElement('div'); e.className = 't' + (x.it.uid === this._sel ? ' sel' : '') + (x.it.status === 'completed' ? ' ok' : '');
    const cb = document.createElement('div'); cb.className = 'cb';
    const haken = '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (!this._abhaken) this._abhaken = new Set();
    const laeuft = this._abhaken.has(x.it.uid);
    if (x.it.status === 'completed' || laeuft) { e.classList.add('ok'); cb.innerHTML = haken; }
    if (laeuft) e.classList.add('tick');
    const gesp = this._gesperrt(x);
    this._warGesp = this._warGesp || new Set(); this._bereit = this._bereit || {};
    if (gesp) { e.classList.add('gesperrt'); this._warGesp.add(x.it.uid); }
    else if (this._warGesp.has(x.it.uid)) { this._warGesp.delete(x.it.uid); if (x.it.status === 'needs_action') { this._bereit[x.it.uid] = Date.now() + 5000; setTimeout(() => this._bald(), 5100); } }
    let hinEl = null;
    cb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (this._abhaken.has(x.it.uid)) return;
      if (x.it.status !== 'completed' && this._gesperrt(x) && this._trotz !== x.it.uid) {
        fueHaptik('warning'); e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 250 });
        if (hinEl) { hinEl.parentNode.classList.add('hinw'); clearTimeout(hinEl._t); hinEl._t = setTimeout(() => hinEl.parentNode && hinEl.parentNode.classList.remove('hinw'), 6000); }
        return;
      }
      this._trotz = null;
      const fertig = x.it.status !== 'completed';
      const daten = () => this._speichern(x.it, { ...x.m, s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' }, { status: fertig ? 'completed' : 'needs_action' });
      if (!fertig) { fueHaptik('light'); daten(); return; }
      fueHaptik('success');
      this._abhaken.add(x.it.uid);
      const uid = x.it.uid; const zst = (z) => { (this._abZ = this._abZ || new Map()).set(uid, z); };
      const akt = () => { const w = this._abW && this._abW.get(uid); return w && w.isConnected ? w : (e.parentNode || e); };
      const fertigMachen = () => { zst('zu'); fueZuklappen(akt()).then(() => daten().finally(() => { this._abhaken.delete(uid); this._abZ.delete(uid); if (this._abW) this._abW.delete(uid); this._bald(); })); };
      if (!fueRuhig() && fueZaehl('fue-baer-ab')) {
        // In „Mein Tag“ mit sichtbarem Balken wird etwa jede zweite Abhak-Szene zum Balken-Bären; die Zeile hakt dann
        // wie ohne Bär ab und der Bär kümmert sich um den Balken.
        const fo = this._fo; const fr = this._sicht === 'Mein Tag' && fo && fo.el.isConnected ? fo.el.getBoundingClientRect() : null;
        if (fr && fr.width && fr.top >= 0 && fr.bottom <= window.innerHeight && Math.random() < 0.5) {
          fueBaerBalken(this.shadowRoot, this, FUE_BALKEN_ARTEN[Math.floor(Math.random() * FUE_BALKEN_ARTEN.length)], fo.gesamt ? Math.min(1, (fo.fertig + 1) / fo.gesamt) : 1);
        } else {
          let getickt = false; const tick = () => { if (getickt) return; getickt = true; e.classList.add('ok', 'tick'); cb.innerHTML = haken; };
          fueBaerAbhaken(this.shadowRoot, e.parentNode || e, e, tick).then(fertigMachen, fertigMachen);
          return;
        }
      }
      e.classList.add('ok', 'tick'); cb.innerHTML = haken;
      setTimeout(() => { zst('raus'); (akt().querySelector(':scope > .t') || e).classList.add('raus'); }, 200);
      setTimeout(fertigMachen, 260);
    });
    const tt = document.createElement('div'); tt.className = 'tt'; tt.textContent = x.it.summary; tt.appendChild(this._metaZeile(x, mitListe));
    if (this._aw && !laeuft) return [this._awReihe(x.it.uid, e.className, x.it.summary, tt)];
    fueTaste(tt);
    fueTaste(cb, 'checkbox', x.it.status === 'completed'); cb.setAttribute('aria-label', x.it.summary);
    const heuteAn = x.m.day === this._heute();
    const so = document.createElement('span'); so.className = 'sonne' + (heuteAn ? ' an' : '');
    so.appendChild(fueSym('mdi:white-balance-sunny')); so.title = heuteAn ? 'Aus „Mein Tag“ entfernen' : 'Zu „Mein Tag“ hinzufügen'; so.setAttribute('aria-label', so.title); so.setAttribute('role', 'button');
    so.addEventListener('click', (ev) => { ev.stopPropagation(); fueHaptik('light'); this._speichern(x.it, { ...x.m, day: heuteAn ? '' : this._heute() }); });
    if (!mitListe && x.it.status === 'needs_action') e.append(cb, tt, so); else e.append(cb, tt);
    if (ziehbar) {
      const g = document.createElement('span'); g.className = 'griff'; g.innerHTML = '<ha-icon icon="mdi:drag"></ha-icon>'; g.setAttribute('aria-label', 'Verschieben');
      g.addEventListener('click', (ev) => ev.stopPropagation());
      e.appendChild(g);
    }
    const wr = document.createElement('div'); wr.className = 'wr'; wr.dataset.uid = x.it.uid;
    if (laeuft) { (this._abW = this._abW || new Map()).set(x.it.uid, wr); const z = this._abZ && this._abZ.get(x.it.uid); if (z) e.classList.add('raus'); if (z === 'zu') wr.style.display = 'none'; }
    if (ziehbar) { wr.classList.add('sort'); wr.dataset.key = x.it.uid; }
    if (gesp) {
      const sp2 = this._sperre(x); hinEl = document.createElement('div'); hinEl.className = 'hin';
      const hi = document.createElement('ha-icon'); hi.setAttribute('icon', 'mdi:lock-outline');
      const ht = document.createElement('span'); ht.textContent = sp2.offen.length ? `Erst „${sp2.offen.map((f) => f.name).join('“, „')}“ erledigen` : 'Erst die anderen Aufgaben erledigen';
      const hb = document.createElement('button'); hb.textContent = 'Trotzdem erledigen';
      hb.addEventListener('click', (ev) => { ev.stopPropagation(); this._trotz = x.it.uid; wr.classList.remove('hinw'); cb.click(); });
      hinEl.append(hi, ht, hb);
    }
    const fl = this._flug;
    if (fl && fl.phase !== 'fertig' && x.it.status === 'needs_action' && x.it.summary === fl.n && x.m.c === fl.c) { wr.classList.add('wartet'); wr.dataset.flug = '1'; }
    const bg = document.createElement('div'); bg.className = 'wbg';
    const links = document.createElement('span'); links.className = 'wl'; links.append(fueSym('mdi:white-balance-sunny'), document.createTextNode(x.m.day === this._heute() ? 'aus Mein Tag' : 'Mein Tag'));
    const rechts = document.createElement('button'); rechts.className = 'wd'; rechts.textContent = 'Löschen';
    rechts.addEventListener('click', (ev) => { ev.stopPropagation(); this._offenWisch = null; this._sel = null; fueZuklappen(this._wrVon(x.it.uid) || wr); this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }); });
    bg.append(links, rechts); wr.append(bg, e);
    if (hinEl) wr.appendChild(hinEl);
    if (this._offenWisch === x.it.uid) { e.style.transform = 'translateX(-96px)'; bg.classList.add('rot'); }
    let x0 = null, y0 = 0, dx = 0, wisch = false;
    e.addEventListener('touchstart', (ev) => { if (ev.target.closest && ev.target.closest('.griff')) { x0 = null; return; } const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; wisch = false; e.style.transition = 'none'; }, { passive: true });
    e.addEventListener('touchmove', (ev) => {
      if (x0 === null) return;
      const t = ev.touches[0]; const ddx = t.clientX - x0; const ddy = t.clientY - y0;
      if (!wisch && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy) * 1.5) wisch = true;
      if (!wisch) return;
      dx = ddx + (this._offenWisch === x.it.uid ? -96 : 0);
      bg.classList.toggle('rot', dx < 0); bg.classList.toggle('gruen', dx > 0);
      e.style.transform = `translateX(${Math.max(-140, Math.min(140, dx))}px)`;
    }, { passive: true });
    e.addEventListener('touchend', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = 'transform .18s';
      if (!wisch) return;
      e._wischte = true; setTimeout(() => { e._wischte = false; }, 350);
      if (dx > 80) {
        e.style.transform = '';
        this._offenWisch = null;
        const nm = { ...x.m, day: x.m.day === this._heute() ? '' : this._heute() };
        this._rausKlappen(x, nm); this._speichern(x.it, nm);
      } else if (dx < -60) {
        e.style.transform = 'translateX(-96px)'; this._offenWisch = x.it.uid;
      } else { e.style.transform = ''; if (this._offenWisch === x.it.uid) this._offenWisch = null; }
      if (!e.style.transform) setTimeout(() => { if (!e.style.transform) bg.classList.remove('rot', 'gruen'); }, 200);
    });
    e.addEventListener('touchcancel', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = 'transform .18s';
      e.style.transform = this._offenWisch === x.it.uid ? 'translateX(-96px)' : '';
      if (!e.style.transform) setTimeout(() => { if (!e.style.transform) bg.classList.remove('rot', 'gruen'); }, 200);
    });
    // langer Druck (Handy) bzw. Rechtsklick: Kontextmenü (_kontext). Bewegung > 8 px bricht ab (Wischen, Scrollen);
    // Griff und Haken behalten ihre eigene Bedienung. Android schickt nach dem langen Druck selbst ein contextmenu und
    // beim Loslassen einen Klick an das, was dann unter dem Finger liegt – deshalb bleibt das Menü gesperrt, bis der
    // Finger weg ist, und das touchend unterdrückt den Klick.
    let lp = null, lx = 0, ly = 0;
    const lpStop = () => { if (lp) { clearTimeout(lp); lp = null; } };
    const lang = () => { lpStop(); if (e._lang) return; e._lang = true; this._kontext(x, e, true); };
    const los = (ev) => {
      lpStop(); e._finger = false;
      if (!e._lang) return;
      if (ev.cancelable) ev.preventDefault();
      setTimeout(() => { e._lang = false; this._kmSperre = false; }, 80);
    };
    e.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1 || (ev.target.closest && ev.target.closest('.griff, .cb'))) return;
      lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; lpStop(); e._finger = true; e._lang = false;
      lp = setTimeout(lang, 480);
    }, { passive: true });
    e.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
    e.addEventListener('touchend', los); e.addEventListener('touchcancel', los);
    e.addEventListener('contextmenu', (ev) => {
      ev.preventDefault(); if (this._zieht) return;
      if (e._finger) { if (!(ev.target.closest && ev.target.closest('.griff, .cb'))) lang(); return; }
      this._kontext(x, e, false);
    });
    e.addEventListener('click', (ev) => {
      if (e._wischte || e._lang || this._gezogenBis > Date.now()) return;
      if (this._offenWisch) { this._offenWisch = null; this._zeichnen(); return; }
      if ((ev.ctrlKey || ev.metaKey || ev.shiftKey) && !this._suchAn) { this._awStart([x.it.uid]); return; }
      this._sel = this._sel === x.it.uid ? null : x.it.uid; this._zeichnen();
    });
    if (this._sel === x.it.uid && this.clientWidth <= 720) { this._detDa = true; return [wr, this._detail(x, this._listen())]; }
    return [wr];
  }
  // Kontextmenü einer Aufgabe: die Zeile hebt sich ab, der Rest wird abgedunkelt, darunter (oder darüber, wenn unten kein
  // Platz ist) ein Menü – zuerst immer Mein Tag, dann Fälligkeit als Chips, Erledigt, Verschieben (aufklappbar), Bearbeiten, Text kopieren,
  // Löschen (zweiter Tipp bestätigt). Schließen: daneben tippen oder Escape.
  // Rahmen der Kontextmenüs (Aufgabe, Schritt): die Zeile hebt sich als Kopie ab, der Rest wird abgedunkelt.
  // rand: Kopie seitlich breiter mit Innenabstand, für Zeilen ohne eigenen (Schritte im Detail).
  _kmRahmen(zeile, gesperrt, rand = 0) {
    this._kontextZu();
    this._kmSperre = !!gesperrt;
    clearTimeout(this._kmSperreT); if (gesperrt) this._kmSperreT = setTimeout(() => { this._kmSperre = false; }, 8000);
    fueHaptik('medium');
    const b0 = zeile.getBoundingClientRect();
    const rect = rand ? { left: b0.left - rand, right: b0.right + rand, top: b0.top, bottom: b0.bottom, width: b0.width + 2 * rand, height: b0.height } : b0;
    const sc = document.createElement('div'); sc.className = 'km-s';
    const kl = zeile.cloneNode(true); kl.classList.add('km-z'); kl.classList.remove('sel', 'sort');
    Object.assign(kl.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px', transform: '' });
    if (rand) Object.assign(kl.style, { paddingLeft: rand + 'px', paddingRight: rand + 'px', boxSizing: 'border-box' });
    const mn = document.createElement('div'); mn.className = 'km'; mn.setAttribute('role', 'menu');
    const zu = () => this._kontextZu();
    const frei = (ev) => { ev.stopPropagation(); if (this._kmSperre) { ev.preventDefault(); return false; } return true; };
    const knopf = (icon, text, f, cls = '') => {
      const b = document.createElement('button'); b.className = 'kmb ' + cls; b.setAttribute('role', 'menuitem');
      b.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span></span>`; b.querySelector('span').textContent = text;
      b.addEventListener('click', (ev) => { if (frei(ev)) f(b); }); return b;
    };
    const zeigen = () => {
      sc.addEventListener('click', (ev) => { if (frei(ev)) zu(); });
      sc.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!this._kmSperre) zu(); });
      mn.addEventListener('contextmenu', (ev) => ev.preventDefault());
      (this._el.card || this.shadowRoot).append(sc, kl, mn);
      this._km = { sc, kl, mn, esc: (ev) => { if (ev.key === 'Escape') zu(); } };
      document.addEventListener('keydown', this._km.esc);
      const zt = this._kontextLage(rect, mn);
      requestAnimationFrame(() => { kl.style.top = zt + 'px'; sc.classList.add('auf'); kl.classList.add('auf'); mn.classList.add('auf'); });
    };
    return { rect, kl, mn, zu, frei, knopf, zeigen };
  }
  _kontext(x, zeile, gesperrt) {
    const { rect, kl, mn, zu, frei, knopf, zeigen } = this._kmRahmen(zeile, gesperrt);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = new Date(); const mo = new Date(h); mo.setDate(h.getDate() + 1);
    const nw = new Date(h); nw.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
    const m = this._kopie(x.m); const offen = x.it.status === 'needs_action';
    const tag = m.day === this._heute();
    mn.appendChild(knopf('mdi:white-balance-sunny', tag ? 'Aus „Mein Tag“ entfernen' : 'Zu „Mein Tag“ hinzufügen', () => { zu(); fueHaptik('light'); const nm = { ...m, day: tag ? '' : this._heute() }; this._rausKlappen(x, nm); this._speichern(x.it, nm); }));
    if (offen) {
      const tr0 = document.createElement('div'); tr0.className = 'kmt'; mn.appendChild(tr0);
      const lb = document.createElement('div'); lb.className = 'kml'; lb.textContent = 'Fällig';
      const ch = document.createElement('div'); ch.className = 'kmc';
      [['mdi:calendar-today', 'Heute', iso(h)], ['mdi:calendar-arrow-right', 'Morgen', iso(mo)], ['mdi:calendar-week', 'Nächste Woche', iso(nw)], ...(m.d ? [['mdi:calendar-remove-outline', 'Kein Datum', '']] : [])]
        .forEach(([ic, t, v]) => {
          const b = document.createElement('button'); if (v && m.d === v) b.className = 'an';
          b.innerHTML = `<ha-icon icon="${ic}"></ha-icon><span></span>`; b.querySelector('span').textContent = t;
          b.addEventListener('click', (ev) => { if (!frei(ev)) return; fueHaptik('light'); zu(); const nm = { ...m, d: v }; this._rausKlappen(x, nm); this._speichern(x.it, nm); });
          ch.appendChild(b);
        });
      const tr = document.createElement('div'); tr.className = 'kmt';
      mn.append(lb, ch, tr);
    }
    mn.appendChild(knopf(offen ? 'mdi:check-circle-outline' : 'mdi:restore', offen ? 'Erledigt' : 'Wieder öffnen', () => { zu(); const cb = zeile.querySelector('.cb'); if (cb) cb.click(); }));
    const ll = [...this._listen().map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf && offen ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
    const uw = document.createElement('div'); uw.className = 'kmu'; uw.hidden = true;
    ll.forEach(([v, t]) => {
      const b = knopf(v === x.k ? 'mdi:check' : 'mdi:format-list-bulleted', t, () => { zu(); if (v !== x.k) { this._rausKlappen(x, x.m, v); this._umziehen(x, this._kopie(x.m), v); } }, v === x.k ? 'akt' : '');
      uw.appendChild(b);
    });
    const vb = knopf('mdi:folder-move-outline', 'Verschieben nach …', (b) => { uw.hidden = !uw.hidden; b.classList.toggle('offen', !uw.hidden); this._kontextLage(rect, mn, kl); });
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-right'); vb.appendChild(pf);
    mn.append(vb, uw);
    if (!this._suchAn) mn.appendChild(knopf('mdi:checkbox-multiple-marked-outline', 'Auswählen', () => { zu(); this._awStart([x.it.uid]); }));
    mn.appendChild(knopf('mdi:pencil-outline', 'Bearbeiten', () => { zu(); this._sel = x.it.uid; this._zeichnen(); }));
    mn.appendChild(knopf('mdi:content-copy', 'Text kopieren', () => { zu(); try { navigator.clipboard.writeText(x.it.summary); fueHaptik('light'); } catch (e2) { /* egal */ } }));
    const tr2 = document.createElement('div'); tr2.className = 'kmt'; mn.appendChild(tr2);
    mn.appendChild(knopf('mdi:trash-can-outline', 'Löschen', (b) => {
      if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.querySelector('span').textContent = 'Sicher?'; fueHaptik('warning'); return; }
      zu(); fueZuklappen(this._wrVon(x.it.uid)); this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid });
    }, 'rot'));
    zeigen();
  }
  _kontextLage(rect, mn, kl) {
    // unter der Zeile, sonst darüber; passt beides nicht, rückt die Zeile so weit nach oben, dass Zeile + Menü passen
    // (wie bei iOS); erst wenn auch das nicht reicht, scrollt das Menü
    const vh = window.innerHeight, vw = window.innerWidth;
    mn.style.maxHeight = '';
    const hoch = mn.offsetHeight, br = mn.offsetWidth;
    const unten = vh - rect.bottom - 12, oben = rect.top - 12;
    let zt = rect.top, top;
    if (unten >= hoch + 8) top = rect.bottom + 8;
    else if (oben >= hoch + 8) top = rect.top - 8 - hoch;
    else {
      zt = Math.max(12, vh - 12 - hoch - 8 - rect.height);
      top = zt + rect.height + 8;
      if (top + hoch > vh - 12) mn.style.maxHeight = (vh - 12 - top) + 'px';
    }
    if (kl) kl.style.top = zt + 'px';
    const left = Math.min(Math.max(12, rect.left + 8), vw - 12 - br);
    mn.style.left = left + 'px'; mn.style.top = top + 'px';
    mn.style.transformOrigin = `${Math.min(br - 20, Math.max(20, rect.left + rect.width / 2 - left))}px ${top > zt ? 0 : mn.offsetHeight}px`;
    return zt;
  }
  _kontextZu() {
    const k = this._km; if (!k) return; this._km = null;
    document.removeEventListener('keydown', k.esc);
    k.sc.classList.remove('auf'); k.kl.classList.remove('auf'); k.mn.classList.remove('auf');
    setTimeout(() => { k.sc.remove(); k.kl.remove(); k.mn.remove(); }, 200);
  }
  _blattZu(d, v = 0, dy = 0) {
    const fertig = () => { this._sel = null; this._zeichnen(); };
    if (!d || !d.isConnected || getComputedStyle(d).position !== 'fixed' || matchMedia('(prefers-reduced-motion: reduce)').matches) { fertig(); return; }
    if (d._zu) return; d._zu = true;
    const h = this._el.haupt; const rest = Math.max(1, d.offsetHeight - dy);
    let ms = 320, kurve = 'cubic-bezier(.3,0,.2,1)';
    if (v > 0.15) { ms = Math.round(Math.max(220, Math.min(380, (rest / v) * 1.8))); const y1 = Math.min(1, (0.25 * v * ms) / rest); kurve = `cubic-bezier(.25,${y1.toFixed(3)},.4,1)`; }
    d.style.willChange = 'transform'; d.style.transition = `transform ${ms}ms ${kurve}`; d.classList.add('zu');
    if (h) { h.style.setProperty('--zugms', ms + 'ms'); h.style.setProperty('--zugkurve', kurve); }
    requestAnimationFrame(() => { d.style.transform = 'translate3d(0,100%,0)'; if (h) h.style.setProperty('--zug', '1'); });
    setTimeout(() => {
      fertig();
      d.style.transform = ''; d.style.transition = ''; d.style.willChange = ''; d.classList.remove('zu'); d._zu = false;
      if (h) { h.style.removeProperty('--zug'); h.style.removeProperty('--zugms'); h.style.removeProperty('--zugkurve'); }
    }, ms + 20);
  }
  _detail(x, listen) {
    if (this._keepDet && this._keepDet._uid === x.it.uid) { if (!this._laeuft) this._keepDet._update(x); return this._keepDet; }
    const d = document.createElement('div'); d.className = 'det'; d._uid = x.it.uid;
    const zu = document.createElement('button'); zu.className = 'dzu'; zu.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; zu.setAttribute('aria-label', 'Schließen');
    zu.addEventListener('click', () => this._blattZu(d));
    const dg = document.createElement('div'); dg.className = 'dgriff'; dg.title = 'Breite ziehen';
    dg.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { dg.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      dg.classList.add('zieht');
      const mv = (m) => { const b = Math.max(260, Math.min(Math.round(window.innerWidth * 0.7), Math.round(window.innerWidth - m.clientX))); this._detB = b; this.style.setProperty('--detb', b + 'px'); this._detLage(); };
      const up = () => { dg.classList.remove('zieht'); dg.removeEventListener('pointermove', mv); dg.removeEventListener('pointerup', up); dg.removeEventListener('pointercancel', up); if (this._detB) fueMerk('fue-listen-detb', String(this._detB)); };
      dg.addEventListener('pointermove', mv); dg.addEventListener('pointerup', up); dg.addEventListener('pointercancel', up);
    });
    d.append(zu, dg);
    const griff = document.createElement('div'); griff.className = 'dhandle'; griff.setAttribute('aria-hidden', 'true');
    let y0 = null, dy = 0, vy = 0, yl = 0, tl = 0, raf = 0;
    const malen = () => { raf = 0; d.style.transform = dy ? `translate3d(0,${dy}px,0)` : ''; const h = this._el.haupt; if (h) h.style.setProperty('--zug', String(Math.min(1, dy / Math.max(1, d.offsetHeight)))); };
    griff.addEventListener('pointerdown', (e) => { y0 = e.clientY; yl = e.clientY; tl = performance.now(); dy = 0; vy = 0; d.style.transition = 'none'; d.style.willChange = 'transform'; try { griff.setPointerCapture(e.pointerId); } catch (er) { /* egal */ } });
    griff.addEventListener('pointermove', (e) => {
      if (y0 === null) return;
      const t = performance.now(); if (t > tl) vy = 0.7 * vy + 0.3 * ((e.clientY - yl) / (t - tl)); yl = e.clientY; tl = t;
      const roh = e.clientY - y0; dy = roh > 0 ? roh : -Math.min(24, Math.sqrt(-roh) * 3);
      if (!raf) raf = requestAnimationFrame(malen);
    });
    const los = () => {
      if (y0 === null) return; y0 = null; cancelAnimationFrame(raf); raf = 0;
      const h = this._el.haupt;
      if (dy > 110 || (vy > 0.45 && dy > 20)) {
        this._blattZu(d, Math.max(0, vy), dy);
      } else { d.style.transition = 'transform .32s cubic-bezier(.34,1.56,.64,1)'; d.style.transform = ''; d.style.willChange = ''; dy = 0; if (h) h.style.removeProperty('--zug'); }
    };
    griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
    d.prepend(griff);
    const m = this._kopie(x.m);
    const sp = (extra) => this._speichern(x.it, m, extra);
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const lbl = (t) => { const l = document.createElement('div'); l.className = 'dl'; l.textContent = t; return l; };
    const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const kopf = document.createElement('div'); kopf.className = 'dkopf';
    const dcb = document.createElement('div'); dcb.className = 'cb dcb';
    const dhin = document.createElement('div'); dhin.className = 'dhin';
    dcb.addEventListener('click', () => {
      const fertig = x.it.status !== 'completed';
      if (fertig && this._gesperrt(x) && !dhin.classList.contains('an')) {
        fueHaptik('warning'); dhin.textContent = 'Wartet noch auf andere Aufgaben. Nochmal tippen zum Erledigen'; dhin.classList.add('an');
        clearTimeout(dhin._t); dhin._t = setTimeout(() => dhin.classList.remove('an'), 4000); return;
      }
      dhin.classList.remove('an');
      fueHaptik(fertig ? 'success' : 'light');
      Object.assign(m, { s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' });
      sp({ status: fertig ? 'completed' : 'needs_action' });
    });
    // Titel als mitwachsendes Feld (bis 3 Zeilen), damit lange Titel nicht abgeschnitten werden; Enter speichert, keine Zeilenumbrüche
    const titel = fueGross(document.createElement('textarea')); titel.className = 'titel'; titel.rows = 1; titel.value = x.it.summary;
    titel.setAttribute('enterkeyhint', 'done'); titel.setAttribute('aria-label', 'Titel');
    const tHoehe = () => { if (window.CSS && CSS.supports('field-sizing', 'content')) return; titel.style.height = 'auto'; if (titel.scrollHeight) titel.style.height = titel.scrollHeight + 'px'; };
    titel._hoehe = tHoehe; requestAnimationFrame(tHoehe);
    titel.addEventListener('input', () => { if (/[\r\n]/.test(titel.value)) titel.value = titel.value.replace(/\s*[\r\n]+\s*/g, ' '); tHoehe(); });
    titel.addEventListener('change', () => { if (titel.value.trim()) sp({ rename: titel.value.trim() }); });
    titel.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titel.blur(); } });
    kopf.append(dcb, titel); d.append(kopf, dhin);
    const sbox = document.createElement('div'); sbox.className = 'sbox';
    const zeilen = document.createElement('div');
    // Schritte: Text antippen = direkt bearbeiten (Enter/Wegtippen speichert, Esc verwirft, leer = löschen).
    // Handler suchen ihren Schritt per Objekt, nicht per Index, damit Löschen/Ändern einzelner Zeilen ohne
    // Neubau der Liste geht (ein Neubau während eines Tipps würde den Tipp auf Häkchen/✕ verschlucken).
    // Kommt während der Bearbeitung ein Update, wird die Liste erst danach neu aufgebaut.
    // Der Text wird erst beim Antippen bearbeitbar: so bleibt der lange Druck (Handy) bzw. Rechtsklick frei für das
    // Menü des Schritts, ohne dass Android vorher ein Wort markiert und die Tastatur öffnet. Ab zwei Schritten
    // lassen sie sich am Griff rechts in eine andere Reihenfolge ziehen.
    const bearbeitet = () => zeilen.contains(d.getRootNode().activeElement);
    // Abhaken mit derselben Haken-Animation wie bei Aufgaben (Klasse tick nur beim Neubau direkt danach)
    const sAbhaken = (s) => { const j = m.sub.indexOf(s); if (j < 0) return; s[1] = s[1] ? 0 : 1; fueHaptik(s[1] ? 'success' : 'light'); zeilen._tick = s[1] ? s : null; schritte(); sp(); };
    // Entfernen: Zeile klappt zu, statt dass die Schritte darunter springen
    const sZu = (r) => { zeilen._halt = (zeilen._halt || 0) + 1; fueZuklappen(r).then(() => { r.remove(); zeilen._halt--; if (!zeilen._halt && zeilen._spaeter && !bearbeitet()) schritte(); }); };
    const sWeg = (s, r) => { const j = m.sub.indexOf(s); if (j < 0) return; m.sub.splice(j, 1); sZu(r); sp(); };
    // Schritt wird eigene Aufgabe: gleiche Liste, „Mein Tag“ wie die Aufgabe, sonst leer; steht oben wie jede neue Aufgabe.
    // Die Zeile zeigt kurz „Als Aufgabe angelegt“ und klappt dann zu.
    const sBefoerdern = (s, r) => {
      const j = m.sub.indexOf(s); if (j < 0 || !s[0]) return;
      const c = new Date().toISOString();
      const nm = { l: m.l || '', tg: [], day: m.day === this._heute() ? m.day : '', d: '', r: '', rn: 0, s: 'Offen', sub: [], no: '', c, cp: fueIch(this._hass) };
      // erst die Zeile umstellen und die Aufgabe ohne den Schritt speichern, dann die neue Aufgabe anlegen: ein
      // Update dazwischen baut die Schritte so nicht mit dem alten Stand neu auf
      m.sub.splice(j, 1); fueHaptik('success');
      const ht = document.createElement('span'); ht.className = 'stx'; ht.textContent = 'Als Aufgabe angelegt';
      r.className = 'sub raufgabe'; r.replaceChildren(icon('mdi:arrow-up-circle-outline'), ht);
      zeilen._halt = (zeilen._halt || 0) + 1;
      setTimeout(() => fueZuklappen(r).then(() => { zeilen._halt--; if (zeilen._halt) return; if (bearbeitet()) zeilen._spaeter = true; else schritte(); }), 900);
      sp();
      this._nachOben = { ent: x.e, n: s[0], c, t: Date.now() };
      this._svc('todo', 'add_item', { entity_id: x.e, item: s[0], description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, x.e)) }, { oben: true });
    };
    const schritte = () => {
      zeilen._spaeter = false;
      const mehr = m.sub.length > 1;
      const zr = m.sub.map((s, i) => {
        const r = document.createElement('div'); r.className = 'sub' + (s[1] ? ' ok' : '') + (mehr ? ' sort' : '') + (s === zeilen._tick ? ' tick' : ''); r.dataset.key = String(i); r._s = s;
        const c = document.createElement('div'); c.className = 'cb';
        if (s[1]) c.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        c.addEventListener('click', () => sAbhaken(s));
        const t = document.createElement('span'); t.className = 'stx'; t.textContent = s[0]; t.tabIndex = 0;
        t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Schritt bearbeiten');
        const editierbar = () => {
          if (t.isContentEditable) return;
          try { t.contentEditable = 'plaintext-only'; } catch (e) { t.contentEditable = 'true'; }
          if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true';
          t.setAttribute('autocapitalize', 'sentences'); t.spellcheck = true; t.setAttribute('enterkeyhint', 'done');
        };
        // Schreibmarke an die getippte Stelle (sonst ans Ende), falls der Browser sie nicht schon gesetzt hat
        const marke = (ev) => {
          const wz = t.getRootNode(); const sel = wz.getSelection ? wz.getSelection() : document.getSelection();
          if (sel && sel.rangeCount && t.contains(sel.anchorNode)) return;
          let p = null;
          try {
            if (ev && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(ev.clientX, ev.clientY, { shadowRoots: [wz] }); if (q && t.contains(q.offsetNode)) p = [q.offsetNode, q.offset]; }
            if (ev && !p && document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (q && t.contains(q.startContainer)) p = [q.startContainer, q.startOffset]; }
            const ds = document.getSelection(); if (p) ds.collapse(p[0], p[1]); else { ds.selectAllChildren(t); ds.collapseToEnd(); }
          } catch (e) { /* egal */ }
        };
        const bearbeiten = (ev) => { editierbar(); if (d.getRootNode().activeElement !== t) t.focus(); marke(ev); };
        let alt = s[0], abbruch = false;
        t.addEventListener('focus', () => { editierbar(); alt = s[0]; abbruch = false; });
        t.addEventListener('click', (ev) => { if (r._lang || this._km) return; bearbeiten(ev); });
        // Rechtsklick (auch Strg+Klick am Mac) soll das Menü öffnen, nicht vorher den Text zum Bearbeiten fokussieren
        t.addEventListener('mousedown', (ev) => { if ((ev.button === 2 || ev.ctrlKey) && d.getRootNode().activeElement !== t) ev.preventDefault(); });
        t.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); abbruch = true; t.blur(); }
        });
        t.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { e.preventDefault(); t.blur(); } });
        t.addEventListener('blur', () => {
          t.removeAttribute('contenteditable');
          const v = abbruch ? alt : (t.textContent || '').replace(/\s*\n\s*/g, ' ').trim();
          let j = m.sub.indexOf(s); if (j < 0) j = m.sub.findIndex((z) => z[0] === alt);
          if (j >= 0 && !v) { m.sub.splice(j, 1); sZu(r); fueHaptik('light'); sp(); } else {
            t.textContent = v || alt;
            if (j >= 0 && v !== m.sub[j][0]) { m.sub[j][0] = v; sp(); }
          }
          if (zeilen._spaeter) setTimeout(() => { if (!bearbeitet() && !zeilen._halt) schritte(); }, 350);
        });
        const xx = document.createElement('button'); xx.className = 'x'; xx.setAttribute('aria-label', 'Schritt entfernen'); xx.appendChild(icon('mdi:close'));
        xx.addEventListener('click', () => sWeg(s, r));
        r.append(c, t, xx);
        if (mehr) {
          const g = document.createElement('span'); g.className = 'griff'; g.appendChild(icon('mdi:drag')); g.setAttribute('aria-label', 'Schritt verschieben');
          r.appendChild(g);
        }
        // Menü: langer Druck (Handy) bzw. Rechtsklick, wie bei Aufgaben. Beim Bearbeiten bleibt das Menü des
        // Browsers (Rechtschreibung, Einfügen). Griff, Haken und ✕ behalten ihre eigene Bedienung.
        const menue = (gesperrt) => {
          const { zu, knopf, mn, zeigen } = this._kmRahmen(r, gesperrt, 12);
          if (!s[1]) mn.appendChild(knopf('mdi:arrow-up-circle-outline', 'Zur Aufgabe machen', () => { zu(); sBefoerdern(s, r); }));
          mn.appendChild(knopf(s[1] ? 'mdi:restore' : 'mdi:check-circle-outline', s[1] ? 'Wieder öffnen' : 'Erledigt', () => { zu(); sAbhaken(s); }));
          mn.appendChild(knopf('mdi:pencil-outline', 'Bearbeiten', () => { zu(); bearbeiten(null); }));
          mn.appendChild(knopf('mdi:content-copy', 'Text kopieren', () => { zu(); try { navigator.clipboard.writeText(s[0]); fueHaptik('light'); } catch (e2) { /* egal */ } }));
          const tr = document.createElement('div'); tr.className = 'kmt'; mn.appendChild(tr);
          mn.appendChild(knopf('mdi:trash-can-outline', 'Löschen', (b) => {
            if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.querySelector('span').textContent = 'Sicher?'; fueHaptik('warning'); return; }
            zu(); sWeg(s, r);
          }, 'rot'));
          zeigen();
        };
        const frei = (ev) => !(ev.target.closest && ev.target.closest('.griff, .cb, .x'));
        let lp = null, lx = 0, ly = 0;
        const lpStop = () => { if (lp) { clearTimeout(lp); lp = null; } };
        const lang = () => { lpStop(); if (r._lang) return; r._lang = true; menue(true); };
        r.addEventListener('touchstart', (ev) => {
          if (ev.touches.length !== 1 || !frei(ev) || d.getRootNode().activeElement === t) return;
          lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; lpStop(); r._finger = true; r._lang = false;
          lp = setTimeout(lang, 480);
        }, { passive: true });
        r.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
        const los = (ev) => {
          lpStop(); r._finger = false;
          if (!r._lang) return;
          if (ev.cancelable) ev.preventDefault();
          setTimeout(() => { r._lang = false; this._kmSperre = false; }, 80);
        };
        r.addEventListener('touchend', los); r.addEventListener('touchcancel', los);
        r.addEventListener('contextmenu', (ev) => {
          if (d.getRootNode().activeElement === t) return;
          ev.preventDefault(); if (this._zieht) return;
          if (r._finger) { if (frei(ev)) lang(); return; }
          menue(false);
        });
        return r;
      });
      // neuer Schritt (auch von anderen): wächst auf, das Feld „Schritt hinzufügen“ und der Rest des Blatts rücken mit
      const alt = zeilen._gebaut ? new Set([...zeilen.children].map((r) => r._s && r._s[0])) : null;
      zeilen.replaceChildren(...zr);
      if (alt) zr.forEach((r) => { if (!alt.has(r._s[0])) fueAufklappen(r); });
      zeilen._gebaut = true; zeilen._tick = null;
      if (mehr) {
        // neue Reihenfolge aus den Zeilen selbst (je Zeile ihr Schritt-Objekt), nicht aus Indizes
        this._ziehbar(zeilen, 'y', true, () => {
          const neu = [...zeilen.querySelectorAll(':scope > .sort')].map((o) => o._s).filter((z) => m.sub.includes(z));
          m.sub.splice(0, m.sub.length, ...neu, ...m.sub.filter((z) => !neu.includes(z)));
          schritte(); sp();
        }, null, false);
      }
    };
    schritte();
    const nsr = document.createElement('div'); nsr.className = 'sub neu';
    const ns = fueGross(document.createElement('input')); ns.placeholder = 'Schritt hinzufügen'; ns.enterKeyHint = 'next';
    nsr.append(icon('mdi:plus'), ns);
    if (this._entwurf && this._entwurf.uid === x.it.uid) ns.value = this._entwurf.t;
    ns.addEventListener('input', () => { this._entwurf = { uid: x.it.uid, t: ns.value }; });
    ns.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = ns.value.trim(); if (!v) { ns.blur(); return; }
        m.sub.push([v, 0]); ns.value = ''; this._entwurf = null; schritte(); sp();
      } else if (e.key === 'Escape') { ns.value = ''; this._entwurf = null; ns.blur(); }
    });
    sbox.append(zeilen, nsr); d.appendChild(sbox);
    const tgl = document.createElement('div'); tgl.className = 'tgl';
    const tag = document.createElement('button'); tag.className = 'tk sonnig';
    tag.append(icon('mdi:white-balance-sunny'), document.createTextNode('Mein Tag'));
    tag.addEventListener('click', () => { fueHaptik('light'); m.day = m.day === this._heute() ? '' : this._heute(); ui(); sp(); });
    tgl.append(tag); d.appendChild(tgl);
    const g2 = document.createElement('div'); g2.className = 'dg2';
    const sel = document.createElement('select');
    const lw = document.createElement('div'); lw.append(lbl('Liste'), sel);
    sel.addEventListener('change', () => this._umziehen(x, m, sel.value));
    const fsel = document.createElement('select');
    const fdat = document.createElement('input'); fdat.type = 'date'; fdat.className = 'vers'; fdat.tabIndex = -1;
    fdat.addEventListener('change', () => { m.d = fdat.value; ui(); sp(); });
    const fw = document.createElement('div'); fw.className = 'mitvers'; fw.append(lbl('Fällig'), fsel, fdat);
    g2.append(lw, fw); d.appendChild(g2);
    const rsel = document.createElement('select');
    const rdat = document.createElement('input'); rdat.type = 'datetime-local'; rdat.className = 'vers'; rdat.tabIndex = -1;
    const rSetz = (v) => { m.r = v; m.rn = 0; m.rp = v ? this._person() : ''; if (v && !m.d) m.d = v.slice(0, 10); ui(); sp(); };
    rdat.addEventListener('change', () => rSetz(rdat.value ? rdat.value.slice(0, 16) + ':00' : ''));
    const rw = document.createElement('div'); rw.className = 'mitvers'; const ohnePush = fueOhnePush(this._hass, this._person());
    rw.append(lbl(ohnePush ? 'Erinnerung' : 'Erinnerung (Push an dein Handy)'), rsel, rdat);
    if (ohnePush) {
      const oh = document.createElement('div'); oh.className = 'ohnep';
      oh.append(fueSym('mdi:cellphone-off', 18), fueText('span', '', 'Kein Handy verbunden: Die Erinnerung steht dann nur unter „Benachrichtigungen“ in Home Assistant. Für Push die Home-Assistant-App installieren und das Handy deiner Person zuordnen.'));
      rw.appendChild(oh);
    }
    d.appendChild(rw);
    const picker = (inp) => { try { inp.showPicker(); } catch (e) { inp.focus(); inp.click(); } };
    const optionen = (s, liste, akt) => {
      s.replaceChildren(...liste.map(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === akt) o.selected = true; return o; }));
    };
    fsel.addEventListener('change', () => {
      const v = fsel.value;
      if (v === '?') { optionen(fsel, fsel._liste, m.d || ''); fdat.value = m.d || ''; picker(fdat); return; }
      m.d = v; ui(); sp();
    });
    rsel.addEventListener('change', () => {
      const v = rsel.value;
      if (v === '?') { optionen(rsel, rsel._liste, m.r || ''); rdat.value = m.r ? m.r.slice(0, 16) : ''; picker(rdat); return; }
      rSetz(v);
    });
    const meinRef = this._ref(x);
    const abW = document.createElement('div'); abW.className = 'abh';
    const such = document.createElement('input'); such.className = 'abs'; such.placeholder = '+ Aufgabe suchen …';
    const tref = document.createElement('div');
    const lblW = lbl('Darauf warten'); const wW = document.createElement('div'); wW.className = 'abh';
    d.append(lbl('Wartet auf'), abW, such, tref, lblW, wW);
    const haengtAb = (r, ziel, t = 0) => { if (t > 25) return false; const y = this._aufgaben().find((z) => this._ref(z) === r); return !!y && (y.m.nach || []).some((n) => n === ziel || haengtAb(n, ziel, t + 1)); };
    // Vorschläge, sobald das Feld den Fokus hat: leer zuerst offene Aufgaben aus derselben Liste, beim Tippen gefiltert
    // über alle Listen. Ein Tipp auf einen Vorschlag hält den Fokus im Feld (pointerdown), danach schließt die Liste.
    const treffer = () => {
      const q = such.value.trim().toLowerCase(); tref.replaceChildren();
      if (d.getRootNode().activeElement !== such) return;
      const kand = this._aufgaben().filter((y) => y.it.status === 'needs_action' && this._ref(y) !== meinRef && !(m.nach || []).includes(this._ref(y)) && !haengtAb(this._ref(y), meinRef) && (!q || y.it.summary.toLowerCase().includes(q)));
      if (!q) kand.sort((a, b2) => (b2.k === x.k) - (a.k === x.k));
      kand.slice(0, 6).forEach((y) => {
        const b = document.createElement('button'); b.className = 'abv'; b.append(icon('mdi:format-list-bulleted'), document.createTextNode(y.it.summary));
        const sm = document.createElement('small'); sm.textContent = this._titel(y.k); b.appendChild(sm);
        b.addEventListener('pointerdown', (ev) => ev.preventDefault()); b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.addEventListener('click', () => { fueHaptik('light'); m.nach = [...(m.nach || []), this._ref(y)]; such.value = ''; tref.replaceChildren(); ui(); sp(); such.blur(); });
        tref.appendChild(b);
      });
    };
    such.addEventListener('input', treffer);
    such.addEventListener('focus', treffer);
    such.addEventListener('blur', () => tref.replaceChildren());
    such.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); such.value = ''; such.blur(); } });
    const chip = (txt, ok, weg) => { const c = document.createElement('span'); c.className = 'abc' + (ok ? ' ok' : ''); c.appendChild(document.createTextNode(txt)); const xx = document.createElement('button'); xx.setAttribute('aria-label', 'Entfernen'); xx.appendChild(icon('mdi:close')); xx.addEventListener('click', weg); c.appendChild(xx); return c; };
    d._abh = () => {
      abW.replaceChildren(...(m.nach || []).map((r) => { const f = this._findRef(r); const txt = !f ? 'gelöscht' : f.unbekannt || f.fremd ? 'Aufgabe einer anderen Person' : f.name; return chip(txt, !!f && !f.unbekannt && !f.offen, () => { m.nach = m.nach.filter((z) => z !== r); ui(); sp(); }); }));
      const wl = this._warten(x); lblW.style.display = wl.length ? '' : 'none'; wW.style.display = wl.length ? '' : 'none';
      wW.replaceChildren(...wl.map((y) => chip(y.it.summary, false, () => this._speichern(y.it, { ...y.m, nach: (y.m.nach || []).filter((z) => z !== meinRef) }))));
    };
    d.appendChild(lbl('Notiz'));
    const notiz = this._notiz(m, sp, () => x.it.summary); d.appendChild(notiz);
    const dateien = this._dateien(d, () => x, m); d.appendChild(dateien);
    const fuss = document.createElement('div'); fuss.className = 'dfuss';
    const info = document.createElement('span');
    const del = document.createElement('button'); del.className = 'eweg'; del.setAttribute('aria-label', 'Aufgabe löschen'); del.title = 'Aufgabe löschen';
    del.appendChild(icon('mdi:trash-can-outline'));
    fueSicherKnopf(del, () => {
      // Handy: Blatt fährt herunter, die Zeile klappt dabei zu; am PC verschwindet das Detail wie bisher
      fueZuklappen(this._wrVon(x.it.uid));
      if (d.isConnected && getComputedStyle(d).position === 'fixed') this._blattZu(d); else this._sel = null;
      this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid });
    });
    fuss.append(info, del); d.appendChild(fuss);
    const ui = () => {
      const h = new Date(); const mo = new Date(h); mo.setDate(h.getDate() + 1);
      const nw = new Date(h); nw.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
      const sa = new Date(h); sa.setDate(h.getDate() + (((6 - h.getDay()) + 7) % 7 || 7));
      const wt = (dt) => dt.toLocaleDateString(fueLoc(), { weekday: 'short' });
      const ok = x.it.status === 'completed';
      kopf.classList.toggle('ok', ok);
      dcb.innerHTML = ok ? '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '';
      tag.classList.toggle('an', m.day === this._heute());
      const ll = [...listen.map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
      optionen(sel, ll, x.k);
      const fl = [['', 'Kein Datum'], [iso(h), `Heute (${wt(h)})`], [iso(mo), `Morgen (${wt(mo)})`], [iso(sa), `Am Wochenende (${wt(sa)})`], [iso(nw), `Nächste Woche (${wt(nw)})`]];
      if (m.d && !fl.some(([v]) => v === m.d)) fl.push([m.d, this._datum(m.d)]);
      fl.push(['?', 'Datum auswählen …']);
      fsel._liste = fl; optionen(fsel, fl, m.d || ''); fsel.classList.toggle('leer', !m.d);
      const t9 = (dt) => `${iso(dt)}T09:00:00`;
      const spaeter = new Date(h.getTime() + 3 * 3600000); spaeter.setMinutes(0, 0, 0);
      const rl = [['', 'Keine Erinnerung']];
      if (spaeter.getDate() === h.getDate() && spaeter.getHours() <= 21) rl.push([`${iso(spaeter)}T${String(spaeter.getHours()).padStart(2, '0')}:00:00`, `Heute später (${String(spaeter.getHours()).padStart(2, '0')}:00)`]);
      rl.push([t9(mo), `Morgen (${wt(mo)} 09:00)`], [t9(nw), `Nächste Woche (${wt(nw)} 09:00)`]);
      if (m.r && !rl.some(([v]) => v === m.r)) rl.push([m.r, this._datum(m.r)]);
      rl.push(['?', 'Datum und Uhrzeit …']);
      rsel._liste = rl; optionen(rsel, rl, m.r || ''); rsel.classList.toggle('leer', !m.r);
      const wer = m.cp && this._hass.states[m.cp] ? this._hass.states[m.cp].attributes.friendly_name : '';
      const c = m.c ? new Date(m.c) : null;
      info.textContent = c && !isNaN(c) ? `Erstellt ${c.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'short' })}${wer ? ' · ' + wer : ''}` : '';
      if (d._abh) d._abh();
    };
    ui();
    [sel, fsel, rsel].forEach((w) => fueWahl(w, this.shadowRoot));
    let tAus = null;
    const tast = (mm) => {
      if (!d.isConnected) { if (d._warDa && tAus) { tAus(); tAus = null; } return; }
      d._warDa = true;
      const blatt = this.clientWidth <= 720 && d.parentNode && d.parentNode.classList.contains('haupt');
      const u = blatt ? (mm.unten || 0) : 0;
      d.style.bottom = u ? u + 'px' : ''; d.style.maxHeight = u ? Math.max(180, mm.sicht - 56) + 'px' : '';
      d.style.borderBottomLeftRadius = d.style.borderBottomRightRadius = u ? '28px' : '';
      const ak = d.getRootNode().activeElement;
      if (u && ak && d.contains(ak) && ak.matches('input:not(.vers),textarea,[contenteditable]')) requestAnimationFrame(() => ak.scrollIntoView({ block: ak === such ? 'start' : 'center' }));
    };
    tAus = fueTastatur.an(tast);
    d.addEventListener('focusin', (e) => {
      if (this.clientWidth > 720 || !e.target.matches('input:not(.vers),textarea,[contenteditable]')) return;
      const t = e.target; const wo = t === such ? 'start' : 'center';
      [320, 700].forEach((ms) => setTimeout(() => { if (d.getRootNode().activeElement === t) t.scrollIntoView({ block: wo, behavior: 'smooth' }); }, ms));
    });
    d._update = (nx) => {
      x = nx; const f = this._kopie(nx.m); const altSub = m.sub;
      Object.keys(m).forEach((k) => delete m[k]); Object.assign(m, f);
      // Schritte unverändert (meist das Echo der eigenen Änderung): Zeilen stehen lassen, sonst bricht ihre Animation ab
      if (altSub && JSON.stringify(altSub) === JSON.stringify(m.sub || [])) m.sub = altSub;
      else if (bearbeitet() || zeilen._halt) zeilen._spaeter = true; else schritte();
      if (d.getRootNode().activeElement !== titel && titel.value !== nx.it.summary) { titel.value = nx.it.summary; titel._hoehe(); }
      if (notiz._sync) notiz._sync();
      dateien._malen();
      ui();
      d.querySelectorAll('.wahlk').forEach((b) => b._sync && b._sync());
    };
    return d;
  }
  // Dateien an der Aufgabe (custom_components/todo_app/files.py). Die Integration legt sie ab und trägt sie selbst in den
  // ⚙-Block ein (f: [{i, n, s, t}]); die Karte lädt hoch, zeigt und entfernt nur. Nur mit Verbindung. Laufende Uploads
  // (this._hoch) überleben das Schließen der Aufgabe.
  _dateien(d, akt, m) {
    const box = document.createElement('div'); box.className = 'anhb';
    const lb = document.createElement('div'); lb.className = 'dl'; lb.textContent = 'Dateien';
    const l = document.createElement('div'); l.className = 'anh';
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.className = 'vers'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
    const grenze = () => (fueKA(this._hass.states[this._config.konfig]) || {}).dateien;
    const uid = d._uid; this._hoch = this._hoch || [];
    const nehmen = (fl) => { const x = akt(); if (fl.length) this._hochladen(x.e, uid, [...fl], m.f || [], grenze()); };
    inp.addEventListener('change', () => { nehmen(inp.files); inp.value = ''; });
    const zeile = (bild, name, unter, fehler) => {
      const z = document.createElement('div'); z.className = 'az';
      const ab = document.createElement('div'); ab.className = 'ab'; ab.appendChild(fueSym(bild, 22));
      const t = document.createElement('div'); t.className = 'at'; const b = document.createElement('b'); b.textContent = name; const s = document.createElement('span'); s.textContent = unter;
      if (fehler) s.className = 'f';
      t.append(b, s); z.append(ab, t); return z;
    };
    const knopf = (bild, titel, f) => { const b = document.createElement('button'); b.className = 'ak'; b.title = titel; b.setAttribute('aria-label', titel); b.appendChild(fueSym(bild, 20)); b.addEventListener('click', (ev) => { ev.stopPropagation(); f(); }); return b; };
    const gesagt = new Map();
    const datei = (f) => {
      const z = zeile(fueDateiSymbol(f.t), f.n, fueGroesse(f.s)); z.tabIndex = 0; z.setAttribute('role', 'button');
      // Meldung in der Zeile selbst, unter dem Dateinamen; bleibt, wenn die Zeilen dabei neu gebaut werden
      const zeigen = (zz) => { const g = gesagt.get(f.i); const s = zz.querySelector('.at span'); s.textContent = g ? g.text : fueGroesse(f.s); s.classList.toggle('f', !!(g && g.fehler)); };
      const sagen = (text, fehler) => {
        const g = text ? { text, fehler } : null; if (g) gesagt.set(f.i, g); else gesagt.delete(f.i);
        const jetzt = () => [...l.children].forEach((zz) => { if (zz._datei === f.i) zeigen(zz); }); jetzt();
        if (fehler) { fueHaptik('warning'); setTimeout(() => { if (gesagt.get(f.i) === g) { gesagt.delete(f.i); jetzt(); } }, 5000); }
      };
      z._datei = f.i; zeigen(z);
      const auf = (laden) => this._dateiOeffnen(f, laden === true, sagen);
      z.addEventListener('click', () => auf()); z.addEventListener('keydown', (ev) => { if (ev.target === z && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); auf(); } });
      const menue = () => {
        const { zu, knopf: k, mn, zeigen } = this._kmRahmen(z, false);
        mn.appendChild(k('mdi:open-in-new', 'Öffnen', () => { zu(); auf(); }));
        mn.appendChild(k('mdi:download', 'Herunterladen', () => { zu(); auf(true); }));
        const tr = document.createElement('div'); tr.className = 'kmt'; mn.appendChild(tr);
        mn.appendChild(k('mdi:trash-can-outline', 'Löschen', (b) => {
          const s = b.querySelector('span');
          if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; s.textContent = 'Sicher?'; fueHaptik('warning'); setTimeout(() => { b.dataset.sicher = ''; s.textContent = 'Löschen'; }, 3000); return; }
          zu(); z.classList.add('weg');
          this._dateiRuf(`/${f.i}`, { method: 'DELETE' }).catch(() => { z.classList.remove('weg'); sagen(fueOffline.netz() ? 'Nicht gelöscht' : 'Keine Verbindung zu Home Assistant', true); });
        }, 'rot'));
        zeigen();
      };
      z.addEventListener('contextmenu', (ev) => { ev.preventDefault(); menue(); });
      z.appendChild(knopf('mdi:dots-vertical', 'Mehr', menue));
      // Eben hochgeladen: das Vorschaubild kommt erst mit dem Ende des Uploads
      if (/^image\//.test(f.t || '') && !this._hoch.some((h) => h.uid === uid && !h.fehler && !h.id && h.name === f.n)) this._dateiBild(f).then((url) => { if (!url) return; const ab = z.querySelector('.ab'); const im = document.createElement('img'); im.alt = ''; im.src = url; ab.replaceChildren(im); });
      return z;
    };
    let bild = '';
    box._malen = () => {
      const g = grenze(); const fl = m.f || []; const x = akt();
      const lauf = this._hoch.filter((h) => h.uid === uid && !fl.some((f) => f.i === h.id));
      const gleich = fueOffline.kurz(); clearTimeout(box._uhr); if (gleich) box._uhr = setTimeout(() => { if (box.isConnected) box._malen(); }, 1000);
      const geht = !!g && (gleich || !!fueOffline.netz()) && !uid.startsWith('off-') && !x.it.wartet;
      box.style.display = g || fl.length ? '' : 'none';
      const neu = JSON.stringify([fl, geht, lauf.map((h) => [h.nr, h.fehler, h.fertig])]);
      lauf.forEach((h) => { if (h.z && h.z.isConnected && !h.fehler) { h.z.querySelector('.at span').textContent = h.text(); h.z._bal.style.width = `${h.p}%`; } });
      if (neu === bild) return; bild = neu;
      const zn = fl.map(datei);
      lauf.forEach((h) => {
        const z = zeile(fueDateiSymbol(h.typ), h.name, h.fehler || h.text(), !!h.fehler); h.z = z;
        z.appendChild(knopf('mdi:close', h.fehler ? 'Schließen' : 'Abbrechen', () => h.weg()));
        z._bal = document.createElement('div'); z._bal.className = 'bal'; z._bal.style.width = `${h.p}%`; if (!h.fehler) z.appendChild(z._bal);
        zn.push(z);
      });
      if (g) {
        const summe = fl.reduce((s, f) => s + (f.s || 0), 0);
        const z = zeile('mdi:paperclip', 'Datei hinzufügen', !geht ? 'Wartet auf Verbindung zu Home Assistant' : summe ? `${fueGroesse(summe)} von ${fueGroesse(g.task)}` : `je bis ${fueGroesse(g.file)}, zusammen bis ${fueGroesse(g.task)}`);
        z.classList.add('plus'); z.setAttribute('role', 'button'); z.tabIndex = 0; z.classList.toggle('aus', !geht); z.setAttribute('aria-disabled', geht ? 'false' : 'true');
        const los = () => { if (geht) inp.click(); };
        z.addEventListener('click', los); z.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); los(); } });
        zn.push(z);
      }
      l.replaceChildren(...zn);
    };
    d._anhang = box;
    box.append(lb, l, inp); box._malen();
    // Am PC: Dateien auf die geöffnete Aufgabe ziehen
    let ueber = null; let uhr = null;
    const aus = () => { clearTimeout(uhr); if (ueber) { ueber.remove(); ueber = null; } };
    d.addEventListener('dragover', (ev) => {
      if (!fueHatDateien(ev) || !grenze()) return;
      ev.preventDefault(); const geht = (fueOffline.kurz() || !!fueOffline.netz()) && !uid.startsWith('off-'); ev.dataTransfer.dropEffect = geht ? 'copy' : 'none';
      if (!ueber && geht) {
        ueber = document.createElement('div'); ueber.className = 'abl'; const r = d.getBoundingClientRect();
        Object.assign(ueber.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: getComputedStyle(d).borderRadius });
        const i = document.createElement('div'); const t = document.createElement('b'); t.textContent = 'Hier ablegen'; const u = document.createElement('span'); u.textContent = 'An diese Aufgabe anhängen';
        i.append(fueSym('mdi:tray-arrow-down', 44), t, u); ueber.appendChild(i); d.appendChild(ueber);
      }
      clearTimeout(uhr); uhr = setTimeout(aus, 400);
    });
    d.addEventListener('drop', (ev) => { if (!fueHatDateien(ev)) return; ev.preventDefault(); aus(); if (grenze() && (fueOffline.kurz() || fueOffline.netz()) && !uid.startsWith('off-')) nehmen(ev.dataTransfer.files); });
    return box;
  }
  _dateienMalen() { const d = this.shadowRoot.querySelector('.det'); if (d && d._anhang) d._anhang._malen(); }
  // Aufruf an die Integration mit der Anmeldung von HA; ein Fehler trägt den Code der Integration (e.code)
  async _dateiRuf(pfad, init) {
    const h = fueOffline.netz(); if (!h) throw new Error('offline');
    const r = await h.fetchWithAuth('/api/todo_app/files' + pfad, init);
    if (!r.ok) throw Object.assign(new Error('datei'), { code: ((await r.json().catch(() => null)) || {}).error });
    return r;
  }
  // Öffnen über einen kurz gültigen signierten Link, damit der Browser selbst anzeigen oder speichern kann
  // Startet die App gerade, kurz auf die Verbindung warten; länger als 4 s ließe der Browser den neuen Tab nicht mehr zu
  async _dateiOeffnen(f, laden, sagen) {
    let h = fueOffline.netz();
    if (!h && navigator.onLine !== false) for (let i = 0; !h && i < 20; i++) { if (i === 3) sagen('Verbindet …'); await fuePause(200); h = fueOffline.netz(); }
    if (!h) { sagen('Keine Verbindung zu Home Assistant', true); return; }
    sagen('');
    h.callWS({ type: 'auth/sign_path', path: `/api/todo_app/files/${f.i}${laden ? '?download=1' : ''}`, expires: 3600 }).then((r) => {
      const a = document.createElement('a'); a.href = r.path; if (laden) a.download = f.n; else { a.target = '_blank'; a.rel = 'noopener'; }
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(() => sagen('Lässt sich nicht öffnen', true));
  }
  _dateiBild(f) {
    this._dBilder = this._dBilder || new Map();
    if (!this._dBilder.has(f.i)) {
      if (!fueOffline.netz()) return Promise.resolve(null);
      this._dBilder.set(f.i, this._dateiRuf(`/${f.i}/thumb`).then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch(() => { setTimeout(() => this._dBilder.delete(f.i), 5000); return null; }));
    }
    return this._dBilder.get(f.i);
  }
  _hochladen(ent, uid, dateien, da, g) {
    const summe = () => da.reduce((s, f) => s + (f.s || 0), 0) + this._hoch.filter((h) => h.uid === uid && !h.fehler && !da.some((f) => f.i === h.id)).reduce((s, h) => s + h.gr, 0);
    dateien.forEach((datei) => {
      const h = { nr: (this._hochNr = (this._hochNr || 0) + 1), ent, uid, datei, name: datei.name, typ: datei.type, gr: datei.size, p: 0, fehler: '', fertig: false };
      h.text = () => (h.fertig ? 'wird gespeichert …' : h.xhr ? `wird hochgeladen · ${Math.round(h.p)} %` : 'wartet');
      h.weg = () => { if (h.xhr) h.xhr.abort(); this._hoch = this._hoch.filter((o) => o !== h); this._dateienMalen(); };
      if (datei.size > g.file) h.fehler = `Zu groß (${fueGroesse(datei.size)}, höchstens ${fueGroesse(g.file)})`;
      else if (!datei.size) h.fehler = 'Leere Datei oder Ordner';
      else if (summe() + datei.size > g.task) h.fehler = `Kein Platz mehr (höchstens ${fueGroesse(g.task)} pro Aufgabe)`;
      this._hoch.push(h);
    });
    this._dateienMalen(); this._hochWeiter();
  }
  // Ein Upload nach dem anderen
  async _hochWeiter() {
    if (this._hochLaeuft) return;
    const h = this._hoch.find((o) => !o.fehler && !o.fertig && !o.xhr); if (!h) return;
    this._hochLaeuft = true;
    try {
      for (let i = 0; !fueOffline.netz() && navigator.onLine !== false && i < 50; i++) await fuePause(200);
      const auth = (fueOffline.netz() || {}).auth; if (!auth) throw new Error('offline');
      if (auth.expired) await auth.refreshAccessToken();
      if (!this._hoch.includes(h)) throw Object.assign(new Error('ab'), { code: 'ab' }); // inzwischen abgebrochen
      const e = await new Promise((ok, nein) => {
        const r = new XMLHttpRequest(); h.xhr = r;
        r.open('POST', `/api/todo_app/files?list=${encodeURIComponent(h.ent)}&task=${encodeURIComponent(h.uid)}`);
        r.setRequestHeader('Authorization', `Bearer ${auth.data.access_token}`); r.setRequestHeader('X-File-Name', encodeURIComponent(h.name));
        r.setRequestHeader('Content-Type', 'application/octet-stream');
        r.upload.onprogress = (ev) => { h.p = ev.total ? (ev.loaded / ev.total) * 100 : 0; this._dateienMalen(); };
        r.upload.onload = () => { h.fertig = true; this._dateienMalen(); };
        r.onload = () => { let j = {}; try { j = JSON.parse(r.responseText); } catch (x) { /* kein JSON, z. B. von einem Proxy */ } if (r.status === 200 && j.i) ok(j); else nein(Object.assign(new Error('datei'), { code: j.error || (r.status === 413 ? 'proxy' : '') })); };
        r.onerror = () => nein(new Error('netz')); r.onabort = () => nein(Object.assign(new Error('ab'), { code: 'ab' }));
        r.send(h.datei);
      });
      const klein = await fueDateiKlein(h.datei).catch(() => null);
      if (klein) { this._dBilder = this._dBilder || new Map(); this._dBilder.set(e.i, Promise.resolve(URL.createObjectURL(klein))); this._dateiRuf(`/${e.i}/thumb`, { method: 'POST', body: klein }).catch(() => {}); }
      h.id = e.i; this._dateienMalen();
      fueHaptik('success');
      // Die Zeile bleibt, bis die Aufgabe mit der neuen Datei da ist
      setTimeout(() => { this._hoch = this._hoch.filter((o) => o !== h); this._dateienMalen(); }, 5000);
    } catch (e) {
      const t = { too_large: 'Zu groß', task_full: 'Kein Platz mehr an dieser Aufgabe', no_space: 'Zu wenig Speicherplatz in Home Assistant', no_task: 'Die Aufgabe gibt es nicht mehr', not_allowed: 'Keine Berechtigung', proxy: 'Zu groß für den Zugang von außen' };
      if (e.code !== 'ab') { h.fehler = t[e.code] || 'Hochladen fehlgeschlagen'; fueHaptik('warning'); }
      h.fertig = false;
    } finally { h.datei = null; this._hochLaeuft = false; this._dateienMalen(); this._hochWeiter(); }
  }
  _md(t) { return fueNotizHtml(t); }
  // Notiz als Editor wie in einer Textverarbeitung: zeigt die Formatierung an, wird beim Antippen bearbeitbar (Schreibmarke an
  // der getippten Stelle), Links und Kästchen lassen sich ohne Bearbeiten antippen. Gespeichert wird Markdown (fueNotizMd)
  // 1,5 s nach der letzten Änderung und beim Verlassen; danach wird neu aus dem Markdown gezeichnet.
  // Vollbild: dieselbe Notiz deckt den ganzen Platz über der Tastatur (am PC die Fläche der Karte), Zurück verkleinert.
  _notiz(m, sp, titel) {
    const w = document.createElement('div'); w.className = 'nw';
    const ed = document.createElement('div'); ed.className = 'nvor'; ed.tabIndex = 0;
    ed.setAttribute('role', 'textbox'); ed.setAttribute('aria-multiline', 'true'); ed.setAttribute('aria-label', 'Notiz');
    ed.dataset.ph = fueT('Notiz hinzufügen'); ed.setAttribute('autocapitalize', 'sentences'); ed.spellcheck = true;
    const leiste = document.createElement('div'); leiste.className = 'nleiste';
    const lz = document.createElement('div'); lz.className = 'nlink'; lz.hidden = true;
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const kopf = document.createElement('div'); kopf.className = 'nkopf';
    const klein = document.createElement('button'); klein.type = 'button'; klein.title = 'Verkleinern'; klein.setAttribute('aria-label', 'Verkleinern'); klein.appendChild(icon('mdi:arrow-collapse'));
    const kt = document.createElement('div'); kt.className = 'nkt'; const kn = document.createElement('div'); kn.textContent = 'Notiz'; const ks = document.createElement('small'); kt.append(kn, ks);
    kopf.append(klein, kt);
    let gezeigt = null; let geaendert = false; let uhr = 0; let tippen = 0; let zeiger = 0; let linkA = [];
    const editiert = () => w.classList.contains('ed');
    const leer = () => ed.classList.toggle('nleer', !ed.textContent.trim() && !ed.querySelector('li'));
    // Kästchen: ::before am li.nck, getroffen wird es links in den ersten 24 px der Zeile
    const kaestchen = (e) => { const li = e.target.closest && e.target.closest('li.nck'); return li && ed.contains(li) && e.clientX - li.getBoundingClientRect().left < 24 ? li : null; };
    const zeigen = () => { gezeigt = m.no || ''; ed.innerHTML = fueNotizHtml(gezeigt); leer(); };
    const merken = () => {
      clearTimeout(uhr); if (!geaendert) return; geaendert = false;
      const v = fueNotizMd(ed); if (v !== (m.no || '')) { m.no = v; gezeigt = v; sp(); }
    };
    const spaeter = () => { geaendert = true; clearTimeout(uhr); uhr = setTimeout(merken, 1500); };
    const bereich = () => fueNotizBereich(ed);
    const sel = () => document.getSelection();
    const knoepfe = [];
    const zustand = () => {
      const an = {}; const r = editiert() ? bereich() : null;
      if (r) {
        ['bold', 'italic', 'underline', 'strikeThrough'].forEach((c) => { try { an[c] = document.queryCommandState(c); } catch (e) { an[c] = false; } });
        const el = fueNotizEl(r.startContainer); const li = el.closest('li'); const drin = li && ed.contains(li);
        const ck = drin && li.classList.contains('nck');
        an.insertUnorderedList = drin && !ck && li.parentElement.tagName === 'UL'; an.insertOrderedList = drin && li.parentElement.tagName === 'OL';
        an.ck = !!ck; const a = el.closest('a'); an.link = (!!a && ed.contains(a)) || !lz.hidden;
      }
      knoepfe.forEach(([b, c]) => { b.classList.toggle('an', !!an[c]); b.setAttribute('aria-pressed', an[c] ? 'true' : 'false'); });
    };
    const aufSel = () => { if (!w.isConnected) { document.removeEventListener('selectionchange', aufSel); return; } if (editiert()) zustand(); };
    // Schreibmarke an die getippte Stelle (wie bei den Schritten), sonst ans Ende
    const marke = (ev) => {
      if (bereich()) return;
      let p = null; const wz = ed.getRootNode();
      try {
        if (ev && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(ev.clientX, ev.clientY, { shadowRoots: [wz] }); if (q && ed.contains(q.offsetNode)) p = [q.offsetNode, q.offset]; }
        if (ev && !p && document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (q && ed.contains(q.startContainer)) p = [q.startContainer, q.startOffset]; }
        if (p) sel().collapse(p[0], p[1]); else { sel().selectAllChildren(ed); sel().collapseToEnd(); }
      } catch (e) { /* egal */ }
    };
    const anfangen = () => {
      if (!ed.isContentEditable) ed.contentEditable = 'true';
      if (!editiert()) { w.classList.add('ed'); document.addEventListener('selectionchange', aufSel); }
    };
    // Vollbild: .nw wird fest über den sichtbaren Bereich gelegt (Tastatur aus fueTastatur), der Inhalt bleibt derselbe
    let voll = false; let vollAus = null;
    const vollLage = (mm) => {
      if (!voll) return;
      if (!w.isConnected) { vollWeg(); return; }
      const st = w.style;
      if (window.innerWidth <= 720) { st.top = st.left = st.right = '0px'; st.bottom = (mm.unten || 0) + 'px'; w.classList.toggle('tast', mm.unten > 0); return; }
      const det = w.closest('.det'); const k = this.getBoundingClientRect(); const dr = det ? det.getBoundingClientRect() : k;
      const rand = Math.max(0, window.innerWidth - dr.right);
      st.top = Math.max(0, dr.top) + 'px'; st.bottom = Math.max(0, window.innerHeight - dr.bottom) + 'px';
      st.left = Math.max(0, k.left + rand) + 'px'; st.right = rand + 'px';
    };
    const vollWeg = () => {
      if (!voll) return; voll = false; if (vollAus) { vollAus(); vollAus = null; } window.removeEventListener('resize', vollGroesse);
      if (this._notizVoll === vollZu) this._notizVoll = null;
      w.classList.remove('voll', 'tast'); ['top', 'left', 'right', 'bottom'].forEach((k) => w.style.removeProperty(k));
    };
    const vollGroesse = () => vollLage(fueTastatur.messen());
    const vollZu = () => { if (!voll) return; vollWeg(); if (w.isConnected) requestAnimationFrame(() => w.scrollIntoView({ block: 'nearest' })); zustand(); };
    const vollAuf = () => {
      if (voll) return; voll = true; ks.textContent = titel ? titel() : '';
      w.classList.add('voll'); this._notizVoll = vollZu;
      vollAus = fueTastatur.an(vollLage); window.addEventListener('resize', vollGroesse);
      requestAnimationFrame(() => {
        const r = bereich(); const b = r && (r.getClientRects()[0] || fueNotizEl(r.startContainer).getBoundingClientRect()); if (!b) return;
        const e = ed.getBoundingClientRect(); if (b.bottom > e.bottom - 24 || b.top < e.top) ed.scrollTop += b.top - e.top - e.height / 3;
      });
      if (typeof this._wache === 'function') this._wache();
      zustand();
    };
    klein.addEventListener('mousedown', (e) => e.preventDefault());
    klein.addEventListener('touchstart', (e) => { e.preventDefault(); vollZu(); }, { passive: false });
    klein.addEventListener('click', vollZu);
    const ende = () => {
      if (!editiert()) return;
      vollWeg(); linkZu(); merken();
      w.classList.remove('ed'); ed.removeAttribute('contenteditable'); document.removeEventListener('selectionchange', aufSel);
      zeigen(); zustand();
    };
    // Antippen: Link öffnet, Kästchen hakt ab, sonst bearbeiten
    ed.addEventListener('pointerdown', (e) => { zeiger = Date.now(); if (!editiert() && ((e.target.closest && e.target.closest('a')) || kaestchen(e))) tippen = Date.now(); });
    ed.addEventListener('mousedown', (e) => { if (kaestchen(e)) e.preventDefault(); });
    ed.addEventListener('focus', () => {
      if (Date.now() - tippen < 800) return;
      if (!lz.hidden) linkZu();
      const neu = !editiert(); anfangen();
      if (neu && Date.now() - zeiger > 800) marke();
    });
    ed.addEventListener('click', (e) => {
      const ck = kaestchen(e);
      if (ck) { ck.classList.toggle('an'); fueHaptik('light'); if (editiert()) spaeter(); else { geaendert = true; merken(); } return; }
      if (!editiert() && e.target.closest && e.target.closest('a')) return;
      anfangen(); if (ed.getRootNode().activeElement !== ed) ed.focus(); marke(e); zustand();
    });
    w.addEventListener('focusout', () => setTimeout(() => { if (!w.contains(w.getRootNode().activeElement)) ende(); }, 0));
    ed.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); tun('link'); }
      else if (e.key === 'Escape') { e.preventDefault(); if (voll) vollZu(); else ed.blur(); }
    });
    // Kürzel am Zeilenanfang: „- “ oder „* “ Aufzählung, „1. “ Nummerierung, „[] “ Checkliste
    const kuerzel = () => {
      const r = bereich(); if (!r || !r.collapsed) return false;
      const n = r.startContainer; if (n.nodeType !== 3 || fueNotizEl(n).closest('li')) return false;
      const vorher = n.previousSibling; if (vorher && !(vorher.nodeName === 'BR' || FUE_NOTIZ_BLOCK.test(vorher.nodeName))) return false;
      const t = n.data.slice(0, r.startOffset).replace(/\u00a0/g, ' ');
      const art = /^[-*•] $/.test(t) ? 'ul' : /^1[.)] $/.test(t) ? 'ol' : /^\[ ?\] $/.test(t) ? 'ck' : '';
      if (!art) return false;
      sel().setBaseAndExtent(n, 0, n, r.startOffset); fueNotizBefehl('delete');
      if (art === 'ck') checkliste(); else fueNotizBefehl(art === 'ol' ? 'insertOrderedList' : 'insertUnorderedList');
      return true;
    };
    // Adresse vor dem gerade getippten Leerzeichen wird zum Link
    const autolink = () => {
      const r = bereich(); if (!r || !r.collapsed) return;
      const n = r.startContainer; if (n.nodeType !== 3 || fueNotizEl(n).closest('a')) return;
      const mm = n.data.slice(0, r.startOffset).match(/(^|[\s\u00a0(])((?:https?:\/\/|www\.)[^\s\u00a0]+?)([.,;:!?)'"]*)[\s\u00a0]$/i);
      const h = mm && fueNotizZiel(mm[2]); if (!h) return;
      const a0 = r.startOffset - mm[0].length + mm[1].length;
      const rr = document.createRange(); rr.setStart(n, a0); rr.setEnd(n, a0 + mm[2].length);
      const a = document.createElement('a'); a.href = h; a.target = '_blank'; a.rel = 'noopener'; rr.surroundContents(a);
      if (a.nextSibling) sel().collapse(a.nextSibling, mm[3].length + 1);
    };
    ed.addEventListener('input', (e) => {
      spaeter(); leer();
      // Neue Zeile in der Checkliste: der Browser kopiert li.nck samt Haken, die neue (leere) Zeile ist aber offen
      if (e.inputType === 'insertParagraph') {
        const r = bereich(); const li = r && fueNotizEl(r.startContainer).closest('li');
        if (li && ed.contains(li)) {
          const v = li.previousElementSibling;
          if (!li.textContent.trim()) li.classList.remove('an'); else if (v && v.tagName === 'LI' && !v.textContent.trim()) v.classList.remove('an');
        }
      }
      if (e.inputType === 'insertText' && e.data === ' ' && !kuerzel()) autolink();
      zustand();
    });
    // Einfügen: Fett, Listen und Links bleiben, Farben, Schriften und Bilder fallen weg; reiner Text bleibt wörtlich
    ed.addEventListener('paste', (e) => {
      const dt = e.clipboardData; if (!dt || !editiert()) return;
      e.preventDefault();
      const html = dt.getData('text/html'); let md;
      if (html) { const t = document.createElement('template'); t.innerHTML = html; md = fueNotizMd(t.content, true); }
      else md = (dt.getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/[\\*[\]~+]/g, '\\$&');
      if (!md) return;
      const z = md.split('\n');
      const h = z.length === 1 && !/^\s*([-*•] |\d+[.)] )/.test(z[0]) ? fueNotizInline(z[0]) : fueNotizHtml(md);
      fueNotizBefehl('insertHTML', h); spaeter(); leer(); zustand();
    });
    ed.addEventListener('drop', (e) => { if (editiert()) e.preventDefault(); });
    // Checkliste an/aus für die markierten Zeilen
    const lis = (r) => [...ed.querySelectorAll('li')].filter((li) => r.intersectsNode(li));
    const checkliste = () => {
      let r = bereich(); if (!r) return;
      let L = lis(r);
      if (L.length && L.every((li) => li.classList.contains('nck'))) { L.forEach((li) => li.classList.remove('nck', 'an')); fueNotizBefehl('insertUnorderedList'); return; }
      if (!L.length || L.some((li) => li.parentElement.tagName !== 'UL')) { fueNotizBefehl('insertUnorderedList'); r = bereich(); if (!r) return; L = lis(r); }
      L.forEach((li) => li.classList.add('nck'));
    };
    // Link: Feld unter der Leiste. Neuer Link: Markierung (sonst Wort am Cursor, sonst „Link“) wird sofort zum Link mit
    // vorläufigem Ziel, Übernehmen setzt die Adresse, Abbrechen nimmt ihn wieder weg. Leere Adresse entfernt den Link.
    const NEU = '#todobear-neu';
    const f = document.createElement('div'); f.className = 'f';
    const inp = document.createElement('input'); inp.type = 'url'; inp.placeholder = 'Adresse'; inp.setAttribute('inputmode', 'url');
    inp.setAttribute('autocapitalize', 'off'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'done');
    const xb = document.createElement('button'); xb.type = 'button'; xb.className = 'x'; xb.title = 'Leeren'; xb.setAttribute('aria-label', 'Leeren'); xb.appendChild(icon('mdi:close-circle'));
    f.append(icon('mdi:link-variant'), inp, xb);
    const auf = document.createElement('button'); auf.type = 'button'; auf.className = 'auf'; auf.title = 'Link öffnen'; auf.setAttribute('aria-label', 'Link öffnen'); auf.appendChild(icon('mdi:open-in-new'));
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = 'Übernehmen';
    lz.append(f, auf, ok);
    const linkZu = () => { linkA.filter((a) => a.dataset.neu).forEach(fueNotizAuspacken); linkA = []; lz.hidden = true; };
    const linkAuf = () => {
      const r = bereich(); if (!r) return;
      const el = fueNotizEl(r.startContainer); let a = el.closest('a'); if (a && !ed.contains(a)) a = null;
      if (a) { linkA = [a]; inp.value = a.getAttribute('href') || ''; auf.hidden = false; } else {
        if (r.collapsed) {
          const n = r.startContainer; let x = r.startOffset; let y = x;
          if (n.nodeType === 3) { while (x > 0 && /\S/.test(n.data[x - 1])) x--; while (y < n.data.length && /\S/.test(n.data[y])) y++; }
          if (x < y) sel().setBaseAndExtent(n, x, n, y); else {
            const t = fueT('Link'); fueNotizBefehl('insertText', t); const r2 = bereich();
            if (r2 && r2.startContainer.nodeType === 3 && r2.startOffset >= t.length) sel().setBaseAndExtent(r2.startContainer, r2.startOffset - t.length, r2.startContainer, r2.startOffset);
          }
        }
        const r3 = bereich(); const markiert = r3 ? r3.toString().trim() : '';
        fueNotizBefehl('createLink', NEU);
        linkA = [...ed.querySelectorAll('a')].filter((x) => x.getAttribute('href') === NEU);
        if (!linkA.length) return;
        linkA.forEach((x) => { x.dataset.neu = '1'; });
        inp.value = /^(https?:\/\/|www\.)\S+$/i.test(markiert) ? markiert : ''; auf.hidden = true;
      }
      f.classList.remove('fehl'); lz.hidden = false; zustand(); inp.focus();
    };
    const linkSetzen = () => {
      const roh = inp.value.trim(); const h = roh && fueNotizZiel(roh);
      if (roh && !h) { f.classList.add('fehl'); inp.focus(); return; }
      linkA.forEach((a) => { if (!a.isConnected) return; if (h) { a.setAttribute('href', h); a.removeAttribute('data-neu'); a.target = '_blank'; a.rel = 'noopener'; } else fueNotizAuspacken(a); });
      const letzt = h ? linkA[linkA.length - 1] : null; linkA = []; lz.hidden = true;
      tippen = Date.now(); ed.focus();
      if (letzt && letzt.isConnected) { const p = letzt.parentNode; sel().collapse(p, [...p.childNodes].indexOf(letzt) + 1); } else marke();
      spaeter(); zustand();
    };
    inp.addEventListener('input', () => f.classList.remove('fehl'));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); linkSetzen(); } else if (e.key === 'Escape') { e.preventDefault(); linkZu(); tippen = Date.now(); ed.focus(); marke(); zustand(); }
    });
    xb.addEventListener('click', () => { inp.value = ''; f.classList.remove('fehl'); inp.focus(); });
    auf.addEventListener('click', () => { const a = linkA[0]; if (a && a.href) window.open(a.href, '_blank', 'noopener'); });
    ok.addEventListener('click', linkSetzen);
    // Leiste: Knöpfe nehmen den Fokus nicht weg (Markierung bleibt), am Handy schon beim Berühren
    const tun = (cmd) => {
      if (!editiert()) return;
      if (!bereich()) { ed.focus(); marke(); }
      if (cmd === 'voll') { if (voll) vollZu(); else vollAuf(); return; }
      if (cmd === 'link') { if (lz.hidden) linkAuf(); else linkZu(); return; }
      const r = bereich(); const L = r ? lis(r) : [];
      const ckLis = L.length && L.every((li) => li.classList.contains('nck'));
      if (cmd === 'ck') checkliste();
      else if (cmd === 'insertUnorderedList' && ckLis) L.forEach((li) => li.classList.remove('nck', 'an'));
      else { if (cmd === 'insertOrderedList' && ckLis) L.forEach((li) => li.classList.remove('nck', 'an')); fueNotizBefehl(cmd); }
      spaeter(); leer(); zustand();
    };
    [['mdi:format-bold', 'Fett', 'bold'], ['mdi:format-italic', 'Kursiv', 'italic'], ['mdi:format-underline', 'Unterstrichen', 'underline'],
      ['mdi:format-strikethrough-variant', 'Durchgestrichen', 'strikeThrough'], null, ['mdi:format-list-bulleted', 'Aufzählung', 'insertUnorderedList'],
      ['mdi:format-list-numbered', 'Nummeriert', 'insertOrderedList'], ['mdi:format-list-checks', 'Checkliste', 'ck'], null, ['mdi:link-variant', 'Link', 'link'], ['mdi:arrow-expand', 'Vollbild', 'voll']]
      .forEach((k) => {
        if (!k) { const t = document.createElement('span'); t.className = 'tr'; leiste.appendChild(t); return; }
        const [ic, titelT, cmd] = k;
        const b = document.createElement('button'); b.type = 'button'; b.title = titelT; if (cmd === 'voll') b.className = 'nvollk'; b.setAttribute('aria-label', titelT); b.setAttribute('aria-pressed', 'false'); b.appendChild(icon(ic));
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('touchstart', (e) => { e.preventDefault(); tun(cmd); }, { passive: false });
        b.addEventListener('click', () => tun(cmd));
        knoepfe.push([b, cmd]); leiste.appendChild(b);
      });
    w.append(kopf, ed, leiste, lz);
    zeigen();
    w._sync = () => { if (!editiert() && (m.no || '') !== gezeigt) zeigen(); };
    return w;
  }
  // Seite „Statistik“: Reiter Ich, Listen und Haushalt, Zeitraum Woche, Monat oder Jahr. „Ich“ und „Listen“ rechnet die
  // Karte aus den eigenen Aufgaben (auch offline). Mein Tag je Tag und „Haushalt“ kommen von der Integration
  // (todo_app/statistics: nur Zahlen je Person, keine Titel); die letzte Antwort liegt für offline in fue-statistik.
  _stLaden() {
    if (!this._stDaten) { try { const c = JSON.parse(fueMerk('fue-statistik') || 'null'); if (c && Array.isArray(c.persons)) this._stDaten = c; } catch (e) { /* egal */ } }
    if (this._stLaedt || Date.now() - (this._stVersuch || 0) < 60000 || !fueOffline.verbunden()) return;
    this._stLaedt = true; this._stVersuch = Date.now();
    Promise.resolve(this._hass.callWS({ type: 'todo_app/statistics' })).then((r) => {
      this._stLaedt = false;
      if (r && Array.isArray(r.persons)) { this._stDaten = r; this._stFehler = false; fueMerk('fue-statistik', JSON.stringify(r)); } else this._stFehler = true;
      if (this._sicht === 'Statistik') this._zeichnen();
    }).catch(() => { this._stLaedt = false; this._stFehler = true; if (this._sicht === 'Statistik') this._zeichnen(); });
  }
  /** Link aus dem Push „Bären des Monats“: ?statistik=haushalt&monat=2026-11 öffnet Statistik, Reiter und Monat.
   *  Die Angaben verschwinden danach aus der Adresse, Neuladen bleibt also bei der zuletzt gewählten Ansicht. */
  _statLink() {
    const q = new URLSearchParams(location.search);
    const tab = q.get('statistik'); const m = /^(\d{4})-(\d{2})$/.exec(q.get('monat') || '');
    q.delete('statistik'); q.delete('monat');
    try { history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '') + location.hash); } catch (e) { /* Adresse bleibt */ }
    if (!['ich', 'listen', 'haushalt'].includes(tab)) return;
    this._sicht = 'Statistik'; this._stTab = tab; this._sel = null; this._neuOffen = false; this._einstOffen = false; this._grpDlg = null;
    if (m) {
      const h = new Date();
      this._stArt = 'monat'; this._stVers = Math.min(0, Number(m[1]) * 12 + Number(m[2]) - 1 - (h.getFullYear() * 12 + h.getMonth()));
    }
    this._zeichnen();
  }
  _statistik() {
    this._stLaden();
    const handy = this.clientWidth <= 720;
    const tab = this._stTab || 'ich'; const art = this._stArt || 'monat'; const vers = this._stVers || 0;
    const h0 = new Date(); h0.setHours(0, 0, 0, 0);
    const z = fueStatZeitraum(art, vers, h0);
    const dt = fueStEl('div', 'datum vor-kopf');
    const spanne = (d, mitJahr) => d.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long', ...(mitJahr ? { year: 'numeric' } : {}) });
    if (z.ende < z.von) dt.textContent = '–';
    else dt.append(fueStEl('span', '', spanne(z.von)), ' bis ', fueStEl('span', '', spanne(z.ende, z.von.getFullYear() !== h0.getFullYear())));
    const kopf = fueStEl('div', 'kopf sx-kopf', fueStEl('b', '', 'Statistik'));
    const zr = this._stZeitwahl(z, art, vers, handy);
    if (!handy) kopf.appendChild(zr);
    const reiter = fueStEl('div', 'sx-reiter'); reiter.setAttribute('role', 'tablist');
    [['ich', 'mdi:account-outline', 'Ich'], ['listen', 'mdi:format-list-bulleted', 'Listen'], ['haushalt', 'mdi:home-heart', 'Haushalt']].forEach(([k, ic, t]) => {
      const r = fueStEl('button', 'sx-tab' + (k === tab ? ' an' : ''), fueSym(ic, 20), fueStEl('span', '', t));
      r.setAttribute('role', 'tab'); r.setAttribute('aria-selected', String(k === tab));
      r.addEventListener('click', () => { if (this._stTab === k) return; this._stTab = k; fueHaptik('light'); this._zeichnen(); });
      reiter.appendChild(r);
    });
    const out = [dt, kopf, reiter];
    if (handy) out.push(zr);
    out.push(...(tab === 'listen' ? this._stListen(z) : tab === 'haushalt' ? this._stHaushalt(z, h0) : this._stIch(z, h0)));
    if (this._el.abk) this._el.abk.replaceChildren();
    const y = window.scrollY;
    this._el.haupt.replaceChildren(...out);
    this._el.haupt.classList.add('voll');
    if (window.scrollY !== y) window.scrollTo(0, y);
  }
  _stZeitwahl(z, art, vers, handy) {
    const seg = fueStEl('div', 'sx-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Zeitraum');
    [['woche', 'Woche'], ['monat', 'Monat'], ['jahr', 'Jahr']].forEach(([k, t]) => {
      const bt = fueStEl('button', k === art ? 'an' : '', k === art && !handy ? fueSym('mdi:check', 18) : null, fueStEl('span', '', t));
      bt.setAttribute('aria-pressed', String(k === art));
      bt.addEventListener('click', () => { if (this._stArt === k) return; this._stArt = k; this._stVers = 0; this._zeichnen(); });
      seg.appendChild(bt);
    });
    const pfeil = (ic, d, label) => {
      const bt = fueStEl('button', 'knopf', fueSym(ic)); bt.setAttribute('aria-label', label); bt.title = label;
      if (d > 0 && vers >= 0) bt.disabled = true;
      bt.addEventListener('click', () => { this._stVers = Math.min(0, vers + d); this._zeichnen(); });
      return bt;
    };
    const name = z.art === 'jahr' ? String(z.von.getFullYear()) : z.art === 'monat' ? z.von.toLocaleDateString(fueLoc(), { month: handy ? 'short' : 'long', year: 'numeric' }) : `KW ${fueKw(z.von)}`;
    return fueStEl('div', 'sx-zeit', seg, fueStEl('div', 'sx-blaettern', pfeil('mdi:chevron-left', -1, 'Zeitraum davor'), fueStEl('span', 'sx-name', name), pfeil('mdi:chevron-right', 1, 'Zeitraum danach')));
  }
  /** Eigene Aufgaben für die Statistik: erledigt (von mir), neu angelegt (von mir bzw. in meiner Liste) und offen */
  _stEigene() {
    const me = this._person(); const fertig = []; const neu = []; const offen = [];
    this._aufgaben().forEach((x) => {
      const m = x.m; const eigen = x.e === this._ent;
      const c = m.c ? new Date(m.c) : null; const cOk = c && !isNaN(c);
      if (cOk && (eigen || m.cp === me)) neu.push(fueIso(c));
      if (x.it.status !== 'completed') { offen.push({ x, alter: cOk ? Math.floor((Date.now() - c) / 864e5) : null }); return; }
      const von = m.x || '';
      if (!(von === me || (eigen && !(von.startsWith('person.') && von !== me)))) return;
      const t = new Date(m.xt || x.it.completed || '');
      if (isNaN(t)) return;
      fertig.push({ tag: fueIso(t), std: t.getHours(), h: cOk ? Math.max(0, (t - c) / 36e5) : null, d: String(m.d || '').slice(0, 10), k: x.k, x });
    });
    return { fertig, neu, offen };
  }
  /** Mein Tag je Tag ({Tag: [geplant, geschafft]}): gemerkt von der Integration, heute live aus den Aufgaben */
  _stMeinTag(h0) {
    const me = this._person(); const d = this._stDaten;
    const p = d && d.persons.find((x) => x.id === me);
    const tage = { ...((p && p.myday) || {}) };
    const h = fueIso(h0); let plan = 0; let ok = 0;
    this._aufgaben().forEach((x) => {
      if (x.m.day !== h) return; plan++;
      if (x.it.status === 'completed') { const t = new Date(x.m.xt || x.it.completed || ''); if (!isNaN(t) && fueIso(t) === h) ok++; }
    });
    if (plan) tage[h] = [plan, ok]; else delete tage[h];
    return { tage, seit: (d && d.since) || '' };
  }
  _stKachel(cls, ic, titel, wert, einheit, ...unter) {
    return fueStEl('div', 'sx-kpi' + (cls ? ' ' + cls : ''), fueStEl('div', 'sx-kt', fueSym(ic, 16), fueStEl('span', '', titel)),
      fueStEl('div', 'sx-kw', wert, einheit ? fueStEl('small', '', einheit) : null), fueStEl('div', 'sx-ks', ...unter));
  }
  _stDelta(jetzt, vorher, art) {
    if (!vorher) return null;
    const p = Math.round((jetzt - vorher) / vorher * 100);
    const zu = art === 'woche' ? 'zur Vorwoche' : art === 'jahr' ? 'zum Vorjahr' : 'zum Vormonat';
    return fueStEl('span', 'sx-delta' + (p < 0 ? ' runter' : ''), fueSym(p < 0 ? 'mdi:arrow-down' : 'mdi:arrow-up', 14), fueStEl('span', '', `${Math.abs(p)} %`), fueStEl('span', 'sx-zu', zu));
  }
  _stKarte(ic, titel, ...inhalt) {
    return fueStEl('div', 'sx-karte', fueStEl('div', 'sx-kh', fueSym(ic, 20), fueStEl('span', '', titel)), ...inhalt);
  }
  _stBreite(halb) {
    const w = this.clientWidth || 800;
    if (w <= 720) return Math.max(260, w - 64);
    const haupt = w - (w > 1000 ? 324 : 96) - 40;
    return Math.max(280, Math.round(halb && haupt > 700 ? (haupt - 12) / 2 - 40 : haupt - 40));
  }
  _stIch(z, h0) {
    const { fertig, neu, offen } = this._stEigene();
    const vor = fueStatZeitraum(z.art, (this._stVers || 0) - 1, h0);
    const im = fertig.filter((f) => z.im(f.tag)); const imVor = fertig.filter((f) => vor.im(f.tag));
    const neuIm = neu.filter((t) => z.im(t));
    const { tage, seit } = this._stMeinTag(h0); const h = fueIso(h0);
    const mtIm = Object.entries(tage).filter(([t]) => z.im(t) && t < h);
    const plan = mtIm.reduce((s, [, v]) => s + v[0], 0); const ok = mtIm.reduce((s, [, v]) => s + v[1], 0);
    let serie = 0; for (let d = new Date(h0); ; ) { d.setDate(d.getDate() - 1); const v = tage[fueIso(d)]; if (!v || v[1] < v[0]) break; serie++; }
    const out = [];
    // Kennzahlen
    const k = fueStEl('div', 'sx-kpis');
    const mtUnter = plan ? [fueStEl('span', '', `${ok} von ${plan} geschafft`), serie > 1 && !this._stVers ? fueStEl('span', '', ` · ${serie} Tage in Folge alles`) : null]
      : [fueStEl('span', '', seit ? `zählt ab ${fueAusIso(seit).toLocaleDateString(fueLoc())}` : 'Noch keine Daten')];
    k.appendChild(this._stKachel('hero', 'mdi:white-balance-sunny', 'Mein Tag geschafft', plan ? fueZahl(Math.round(ok / plan * 100), 0) : '–', plan ? '%' : '', ...mtUnter));
    const delta = this._stDelta(im.length, imVor.length, z.art);
    k.appendChild(this._stKachel('', 'mdi:check-circle-outline', 'Erledigt', fueZahl(im.length, 0), '',
      fueStEl('span', '', `Ø ${fueZahl(im.length / z.tage)}`), fueStEl('span', '', ' am Tag'), delta ? ' · ' : null, delta));
    const liege = fueMedian(im.map((f) => f.h).filter((v) => v !== null));
    const [lw, le] = liege === null ? ['–', ''] : fueDauer(liege);
    k.appendChild(this._stKachel('', 'mdi:timer-sand', 'Typische Liegezeit', lw, le ? ' ' + le : '', fueStEl('span', '', 'vom Anlegen bis Erledigt (Median)')));
    const mitD = im.filter((f) => f.d); const puenktlich = mitD.filter((f) => f.tag <= f.d).length;
    k.appendChild(this._stKachel('', 'mdi:calendar-check-outline', 'Pünktlich', mitD.length ? fueZahl(Math.round(puenktlich / mitD.length * 100), 0) : '–', mitD.length ? '%' : '',
      fueStEl('span', '', mitD.length ? `${puenktlich} von ${mitD.length} mit Fälligkeit` : 'keine fälligen Aufgaben')));
    out.push(k);
    const raster = fueStEl('div', 'sx-raster');
    raster.append(this._stMeinTagKarte(z, tage, seit, h), this._stFlussKarte(z, im, neuIm, offen.length));
    raster.append(this._stAufschiebenKarte(im, offen, z, tage), this._stRhythmusKarte(im, 'Am meisten geschafft:'));
    out.push(raster);
    out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:information-outline', 16), fueStEl('span', '',
      seit ? `Mein Tag und „liegen geblieben“ zählt TodoBear seit ${fueAusIso(seit).toLocaleDateString(fueLoc())}, alles andere ab der ersten Aufgabe.` : 'Mein Tag zählt TodoBear, sobald die Integration mindestens Version 0.13.0 hat.')));
    return out;
  }
  _stMeinTagKarte(z, tage, seit, h) {
    const f = fueStatFaecher(z);
    const werte = f.map((b) => {
      let p = 0; let o = 0; let da = false;
      Object.entries(tage).forEach(([t, v]) => { if (t >= b.von && t < b.bis) { p += v[0]; o += v[1]; da = true; } });
      return { b, p, o, da, heute: z.art !== 'jahr' && b.von === h };
    });
    const mit = werte.filter((w) => w.da && !w.heute);
    const karte = this._stKarte('mdi:white-balance-sunny', 'Mein Tag');
    if (!mit.length && !werte.some((w) => w.heute && w.da)) {
      karte.appendChild(fueStEl('div', 'sx-ku', seit && seit > z.vonI ? `Mein Tag zählt ab ${fueAusIso(seit).toLocaleDateString(fueLoc())}.` : 'In diesem Zeitraum stand nichts in Mein Tag.'));
      return karte;
    }
    const n = z.art === 'jahr' ? mit.reduce((s, w) => s + Object.keys(tage).filter((t) => t >= w.b.von && t < w.b.bis).length, 0) : mit.length;
    if (mit.length) karte.appendChild(fueStEl('div', 'sx-ku', `Ø ${fueZahl(mit.reduce((s, w) => s + w.p, 0) / n)} geplant · Ø ${fueZahl(mit.reduce((s, w) => s + w.o, 0) / n)} geschafft`));
    const max = Math.max(1, ...werte.map((w) => w.p));
    const viel = werte.length > 16;
    const saeulen = fueStEl('div', 'sx-mt' + (viel ? ' viel' : ''));
    werte.forEach((w, i) => {
      const s = fueStEl('div', 'sx-s' + (w.heute ? ' heute' : '') + (w.da && w.p && w.o >= w.p ? ' voll' : ''));
      s.style.height = `${Math.round(w.p / max * 100)}%`;
      if (w.p > w.o) { const r = fueStEl('div', 'sx-rest'); r.style.flex = String(w.p - w.o); s.appendChild(r); }
      if (w.o) { const o = fueStEl('div', 'sx-ok'); o.style.flex = String(w.o); s.appendChild(o); }
      if (!viel && w.da && w.p && w.o >= w.p && !w.heute) s.appendChild(fueSym('mdi:star-four-points', 12));
      s.title = `${w.b.lang}: ${w.o} von ${w.p}`;
      const zeigen = z.art !== 'monat' || i % 7 === 0 || i === werte.length - 1;
      const lbl = fueStEl('div', 'sx-lbl', zeigen ? (z.art === 'woche' ? w.b.wt : w.b.kurz) : '\u00a0');
      if (z.art === 'woche') lbl.append(fueStEl('br'), fueDe() ? `${w.b.kurz}.` : w.b.kurz);
      saeulen.appendChild(fueStEl('div', 'sx-tag' + (w.heute ? ' heute' : ''), fueStEl('div', 'sx-platz', s), lbl));
    });
    karte.appendChild(saeulen);
    karte.appendChild(fueStEl('div', 'sx-legende', fueStEl('span', '', fueStEl('i', 'c1'), 'geschafft'), fueStEl('span', '', fueStEl('i', 'c1w'), 'liegen geblieben'),
      viel ? null : fueStEl('span', '', fueSym('mdi:star-four-points', 12), 'alles geschafft')));
    return karte;
  }
  _stFlussKarte(z, fertig, neu, offenJetzt) {
    const f = fueStatFaecher(z);
    const raus = f.map((b) => fertig.filter((x) => x.tag >= b.von && x.tag < b.bis).length);
    const rein = f.map((b) => neu.filter((t) => t >= b.von && t < b.bis).length);
    const karte = this._stKarte('mdi:swap-vertical', 'Neu und erledigt');
    const diff = neu.length - fertig.length;
    const zahl = (w, t, extra) => fueStEl('div', 'sx-mz', fueStEl('b', '', w, extra || null), fueStEl('span', '', t));
    karte.appendChild(fueStEl('div', 'sx-mzeile', zahl(fueZahl(neu.length / z.tage), 'neu pro Tag'), zahl(fueZahl(fertig.length / z.tage), 'erledigt pro Tag'),
      zahl(fueZahl(offenJetzt, 0), 'offen jetzt', diff ? fueStEl('span', 'sx-delta' + (diff > 0 ? ' mehr' : ' runter'), fueSym(diff > 0 ? 'mdi:arrow-up' : 'mdi:arrow-down', 14), String(Math.abs(diff))) : null)));
    const W = this._stBreite(true); const H = 64; const L = 26; const n = f.length; const bw = (W - L) / n;
    const max = fueRund(Math.max(1, ...raus, ...rein)); const y0 = H + 4;
    let s = `<svg viewBox="0 0 ${W} ${H * 2 + 30}" width="100%" role="img" aria-hidden="true" style="display:block;overflow:visible">`;
    [max / 2, max].forEach((v) => {
      const yo = y0 - v / max * H; const yu = y0 + 2 + v / max * H;
      s += `<line x1="${L}" x2="${W}" y1="${yo}" y2="${yo}" class="sx-gitter"/><text x="${L - 6}" y="${yo + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`;
      s += `<line x1="${L}" x2="${W}" y1="${yu}" y2="${yu}" class="sx-gitter"/><text x="${L - 6}" y="${yu + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`;
    });
    const gap = Math.min(3, bw * 0.25);
    f.forEach((b, i) => {
      const x = L + i * bw + gap / 2; const w = bw - gap;
      s += fueSaeule(x, y0, w, raus[i] / max * H, true, 'var(--sx-c1)') + fueSaeule(x, y0 + 2, w, rein[i] / max * H, false, 'var(--sx-c2)');
      const zeigen = z.art !== 'monat' || i % 7 === 0 || i === n - 1;
      if (zeigen) s += `<text x="${(x + w / 2).toFixed(1)}" y="${H * 2 + 26}" class="sx-ax" text-anchor="middle">${z.art === 'woche' ? b.wt : b.kurz}</text>`;
    });
    s += `<line x1="${L}" x2="${W}" y1="${y0 + 1}" y2="${y0 + 1}" class="sx-achse"/></svg>`;
    const bild = fueStEl('div', 'sx-bild'); bild.innerHTML = s;
    karte.appendChild(bild);
    karte.appendChild(fueStEl('div', 'sx-legende', fueStEl('span', '', fueStEl('i', 'c1'), 'erledigt (nach oben)'), fueStEl('span', '', fueStEl('i', 'c2'), 'neu angelegt (nach unten)')));
    return karte;
  }
  _stAufschiebenKarte(fertig, offen, z, tage) {
    const karte = this._stKarte('mdi:sleep', 'Aufschieben', fueStEl('div', 'sx-ku', 'Wie lange eine Aufgabe liegt, bis du sie erledigst'));
    const grenzen = [[1, '< 1 Stunde'], [24, '< 1 Tag'], [72, '1 bis 3 Tage'], [168, '3 bis 7 Tage'], [336, '1 bis 2 Wochen'], [Infinity, 'länger']];
    const z0 = grenzen.map(() => 0);
    fertig.forEach((f) => { if (f.h === null) return; z0[grenzen.findIndex(([g]) => f.h < g)]++; });
    const max = Math.max(1, ...z0);
    grenzen.forEach(([, t], i) => {
      const bar = fueStEl('div', 'sx-bar' + (z0[i] ? '' : ' null')); bar.style.width = `${z0[i] / max * 100}%`;
      karte.appendChild(fueStEl('div', 'sx-hb', fueStEl('span', '', t), fueStEl('div', 'sx-spur', bar), fueStEl('em', '', fueZahl(z0[i], 0))));
    });
    const spaet = fertig.filter((f) => f.d && f.tag > f.d);
    const tageSpaet = spaet.map((f) => (fueAusIso(f.tag) - fueAusIso(f.d)) / 864e5);
    const mt = Object.entries(tage).filter(([t]) => z.im(t) && t < fueIso(new Date()));
    const liegen = mt.reduce((s, [, v]) => s + Math.max(0, v[0] - v[1]), 0);
    karte.appendChild(fueStEl('div', 'sx-duo',
      fueStEl('div', 'sx-mini', fueStEl('b', '', `${fueZahl(spaet.length, 0)}×`), fueStEl('span', '', 'nach Fälligkeit erledigt'), spaet.length ? fueStEl('span', '', `Ø ${fueZahl(tageSpaet.reduce((a, b) => a + b, 0) / spaet.length)} Tage zu spät`) : null),
      fueStEl('div', 'sx-mini', fueStEl('b', '', mt.length ? `${fueZahl(liegen, 0)}×` : '–'), fueStEl('span', '', 'in Mein Tag liegen geblieben'))));
    const vorHer = offen.filter((o) => (o.alter !== null && o.alter >= 7) || (+o.x.m.mv || 0) >= 2)
      .sort((a, b) => ((+b.x.m.mv || 0) - (+a.x.m.mv || 0)) || ((b.alter || 0) - (a.alter || 0))).slice(0, 3);
    if (vorHer.length) {
      const liste = fueStEl('div', 'sx-dauer', fueStEl('div', 'sx-dk', 'Schiebst du vor dir her'));
      vorHer.forEach((o) => {
        const mv = +o.x.m.mv || 0;
        const unter = fueStEl('small', '', fueTitelEl(this._titel(o.x.k), 14), mv ? fueStEl('span', '', ` · ${mv}× liegen geblieben`) : null);
        const zeile = fueStEl('button', 'sx-dz', fueStEl('span', 'sx-kr'), fueStEl('span', 'sx-dt', fueStEl('span', 'sx-dn', o.x.it.summary), unter),
          o.alter !== null ? fueStEl('span', 'sx-pill', o.alter === 1 ? '1 Tag' : `${o.alter} Tage`) : null);
        zeile.addEventListener('click', () => { this._sicht = o.x.k; this._sel = o.x.it.uid; this._zeichnen(); });
        liste.appendChild(zeile);
      });
      karte.appendChild(liste);
    }
    return karte;
  }
  _stRhythmusKarte(fertig, satz) {
    const m = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0, 0]);
    fertig.forEach((f) => { m[fueWt(f.tag)][fueSlot(f.std)]++; });
    const max = Math.max(0, ...m.flat());
    const karte = this._stKarte('mdi:clock-outline', 'Rhythmus');
    if (!max) { karte.appendChild(fueStEl('div', 'sx-ku', 'Noch nichts erledigt in diesem Zeitraum.')); return karte; }
    let bt = 0; let bs = 0; m.forEach((r, i) => r.forEach((v, j) => { if (v > m[bt][bs]) { bt = i; bs = j; } }));
    karte.appendChild(fueStEl('div', 'sx-ku', fueStEl('span', '', satz), ' ', fueStEl('b', '', fueWtName(bt, 'long')), ', ', fueStEl('b', '', FUE_SLOTS_KLEIN[bs])));
    const hm = fueStEl('div', 'sx-hm', fueStEl('div'), ...FUE_SLOTS.map((s) => fueStEl('div', 'sx-hk', s)));
    m.forEach((r, i) => {
      hm.appendChild(fueStEl('div', 'sx-hr', fueWtName(i)));
      r.forEach((v) => {
        const a = v ? 0.14 + 0.86 * v / max : 0.05;
        const c = fueStEl('div', 'sx-z' + (a > 0.58 ? ' hell' : ''), v >= max * 0.75 ? fueZahl(v, 0) : '');
        c.style.setProperty('--a', a.toFixed(2)); c.title = String(v);
        hm.appendChild(c);
      });
    });
    karte.append(hm, fueStEl('div', 'sx-legende', fueStEl('span', '', 'bis 12 Uhr · 12 bis 17 · 17 bis 21 · ab 21 Uhr')));
    return karte;
  }
  _stListen(z) {
    const { fertig, offen } = this._stEigene();
    const me = this._person();
    const zeilen = new Map();
    const zeile = (k) => { if (!zeilen.has(k)) zeilen.set(k, { k, e: 0, o: 0, n: 0, h: [], alt: null, kinder: new Map() }); return zeilen.get(k); };
    const ober = (k) => { const g = !k.startsWith('g:') && this._gruppe(k); return g ? 'grp:' + g : k; };
    const ziele = (k) => { const o = ober(k); const r = [zeile(o)]; if (o !== k) { const p = zeile(o); if (!p.kinder.has(k)) p.kinder.set(k, { k, e: 0, o: 0, n: 0, h: [], alt: null }); r.push(p.kinder.get(k)); } return r; };
    fertig.filter((f) => z.im(f.tag)).forEach((f) => ziele(f.k).forEach((r) => { r.e++; if (f.h !== null) r.h.push(f.h); }));
    offen.forEach((o) => ziele(o.x.k).forEach((r) => { r.o++; if (o.alter !== null) r.alt = Math.max(r.alt || 0, o.alter); }));
    this._aufgaben().forEach((x) => {
      const c = x.m.c ? new Date(x.m.c) : null;
      if (c && !isNaN(c) && z.im(fueIso(c)) && (x.e === this._ent || x.m.cp === me)) ziele(x.k).forEach((r) => { r.n++; });
    });
    const reihen = [...zeilen.values()].filter((r) => r.e || r.o || r.n).sort((a, b) => (b.e - a.e) || (b.o - a.o));
    const out = [];
    const name = (k) => fueEmoji(this._titel(k)).rest || this._titel(k);
    const einsicht = [];
    const wachs = reihen.filter((r) => r.n >= 3 && r.n > r.e).sort((a, b) => (b.n - b.e) - (a.n - a.e))[0];
    if (wachs) einsicht.push(`„${name(wachs.k)}“ wächst: ${wachs.n} neu, ${wachs.e} erledigt.`);
    const lang = reihen.filter((r) => r.h.length >= 3 && fueMedian(r.h) >= 48).sort((a, b) => fueMedian(b.h) - fueMedian(a.h))[0];
    if (lang) { const [w, e] = fueDauer(fueMedian(lang.h)); einsicht.push(`In „${name(lang.k)}“ liegen Aufgaben am längsten, typisch ${w} ${e}.`); }
    const leer = reihen.find((r) => !r.o && r.e);
    if (leer) einsicht.push(`„${name(leer.k)}“ ist leer.`);
    if (einsicht.length) out.push(fueStEl('div', 'sx-einsicht', fueSym('mdi:lightbulb-on-outline', 22), fueStEl('div', '', ...einsicht.map((t) => fueStEl('div', '', t)))));
    if (!reihen.length) { out.push(fueStEl('div', 'sx-karte sx-ku', 'In diesem Zeitraum ist in deinen Listen nichts passiert.')); return out; }
    const box = fueStEl('div', 'sx-listen');
    const offenG = this._stOffen || (this._stOffen = new Set());
    const malen = (r, kind) => {
      const grp = r.k.startsWith('grp:'); const geteilt = r.k.startsWith('g:');
      const titel = fueTitelEl(this._titel(r.k), 20);
      const ic = fueEmoji(this._titel(r.k)).e ? null : fueSym(grp ? 'mdi:folder-outline' : geteilt ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 22);
      const kopf = fueStEl(grp ? 'button' : 'div', 'sx-lk', ic, fueStEl('span', 'sx-ln', titel, grp ? fueStEl('small', '', r.kinder.size === 1 ? '1 Liste' : `${r.kinder.size} Listen`) : null),
        grp ? fueSym(offenG.has(r.k) ? 'mdi:chevron-up' : 'mdi:chevron-down', 22) : null);
      if (grp) { kopf.setAttribute('aria-expanded', String(offenG.has(r.k))); kopf.addEventListener('click', () => { if (offenG.has(r.k)) offenG.delete(r.k); else offenG.add(r.k); this._zeichnen(); }); }
      const balken = fueStEl('div', 'sx-lbalken');
      if (r.e) { const e = fueStEl('i', 'e'); e.style.flex = String(r.e); balken.appendChild(e); }
      if (r.o) { const o = fueStEl('i', 'o'); o.style.flex = String(r.o); balken.appendChild(o); }
      const lz = fueMedian(r.h); const [lw, le] = lz === null ? ['–', ''] : fueDauer(lz);
      const wert = (w, t, cls) => fueStEl('div', '', fueStEl('b', cls || '', w), fueStEl('span', '', t));
      const werte = fueStEl('div', 'sx-lw', wert(fueZahl(r.e, 0), 'erledigt'), wert(fueZahl(r.o, 0), 'offen'), wert(fueZahl(r.n, 0), 'neu'),
        wert(le ? `${lw} ${le}` : lw, 'Liegezeit', lz !== null && lz >= 72 ? 'warn' : ''), wert(r.alt === null || !r.o ? '–' : r.alt === 0 ? 'heute' : r.alt === 1 ? '1 Tag' : `${r.alt} Tage`, 'älteste offen'));
      box.appendChild(fueStEl('div', 'sx-lz' + (kind ? ' kind' : ''), kopf, balken, werte));
      if (grp && offenG.has(r.k)) [...r.kinder.values()].filter((c) => c.e || c.o || c.n).sort((a, b) => (b.e - a.e) || (b.o - a.o)).forEach((c) => malen(c, true));
    };
    reihen.forEach((r) => malen(r, false));
    out.push(box);
    out.push(fueStEl('div', 'sx-legende sx-unten', fueStEl('span', '', fueStEl('i', 'c1'), 'im Zeitraum erledigt'), fueStEl('span', '', fueStEl('i', 'c1w'), 'jetzt offen')));
    return out;
  }
  // Drei Bären des Zeitraums (Haushalt): Fleißbär (meiste Aufgaben erledigt), Einkaufsbär (meiste Einkäufe abgehakt),
  // Speed-Bär (kürzeste typische Liegezeit, zählt erst ab einigen erledigten Aufgaben je Person). Gleichstand: alle
  // Gleichen teilen sich den Titel (bei der Liegezeit gleich, was gleich angezeigt wird). Ohne Werte bleibt der Titel frei.
  // Je Titel ein zufälliger Bär aus FUE_TB, neu gewürfelt bei jedem Öffnen der Statistik. Die Bären bewegen sich 5 s lang,
  // danach blinzeln sie nur noch; Antippen einer Kachel spielt es erneut ab. Gleiche Regeln: manager._bears (Push).
  _stBaeren(z, P, h) {
    if (!this._stBaerWahl) { const r = () => Math.floor(Math.random() * 3); this._stBaerWahl = { fleiss: r(), einkauf: r(), tempo: r() }; this._stBaerBis = Date.now() + 5000; }
    const mind = z.art === 'woche' ? 3 : z.art === 'jahr' ? 10 : 5;
    const zeit = z.art === 'woche' ? 'der Woche' : z.art === 'jahr' ? 'des Jahres' : 'des Monats';
    const liste = (namen) => { try { return new Intl.ListFormat(fueLoc(), { type: 'conjunction' }).format(namen); } catch (e) { return namen.join(', '); } };
    const kachel = (art, titel, sym, name, werte, wertText, kleinBesser, leerText) => {
      const ok = P.map((p, i) => ({ p, v: werte[i] })).filter((x) => x.v !== null && (kleinBesser || x.v > 0));
      const k = fueStEl('div', `sx-bt ${art}`);
      const v = FUE_TB.baeren[titel][this._stBaerWahl[titel]];
      const bild = fueStEl('div', 'sx-bbild'); bild.style.setProperty('--w', +/viewBox="0 0 (\d+)/.exec(v.svg)[1] / 100); bild.innerHTML = v.svg;
      if (!ok.length) {
        k.classList.add('frei');
        k.append(fueStEl('span', 'sx-bav', fueStEl('span', 'sx-bfrei', fueSym(sym, 26))),
          fueStEl('div', 'sx-bx', fueStEl('small', '', name), fueStEl('b', '', 'Noch frei'), fueStEl('span', '', leerText)), bild);
        return k;
      }
      const best = kleinBesser ? Math.min(...ok.map((x) => x.v)) : Math.max(...ok.map((x) => x.v));
      const wer = ok.filter((x) => wertText(x.v) === wertText(best)).map((x) => x.p);
      const avs = fueStEl('span', 'sx-bav' + (wer.length > 1 ? ' mehr' : ''));
      wer.slice(0, 3).forEach((p) => { const av = this._avatar(p.id); av.classList.add('sx-av'); avs.appendChild(av); });
      avs.appendChild(fueStEl('span', 'sx-bsym', fueSym(sym, 18)));
      k.append(avs, fueStEl('div', 'sx-bx', fueStEl('small', '', name), fueStEl('b', '', liste(wer.map((p) => p.name))),
        fueStEl('span', '', (wer.length > 1 && !kleinBesser ? 'je ' : '') + wertText(best))), bild);
      return k;
    };
    const aufg = (v) => `${fueZahl(v, 0)} ${v === 1 ? 'Aufgabe' : 'Aufgaben'} erledigt`;
    const eink = (v) => `${fueZahl(v, 0)} ${v === 1 ? 'Einkauf' : 'Einkäufe'} abgehakt`;
    const tempo = (v) => `typische Liegezeit ${fueDauer(v).join(' ')}`;
    const laeuft = h < z.bisI;
    const el = fueStEl('div', 'sx-baeren',
      fueStEl('div', 'sx-bk', fueStEl('b', '', `Bären ${zeit}`), laeuft ? fueStEl('small', '', 'läuft noch') : null),
      fueStEl('div', 'sx-bg',
        kachel('fleiss', 'fleiss', 'mdi:crown', 'Fleißbär', P.map((p) => p.n), aufg, false, 'Die erste erledigte Aufgabe zählt'),
        kachel('einkauf', 'einkauf', 'mdi:cart', 'Einkaufsbär', P.map((p) => p.shop), eink, false, 'Der erste Einkauf zählt'),
        kachel('tempo', 'tempo', 'mdi:lightning-bolt', 'Speed-Bär', P.map((p) => (p.n >= mind ? p.liege : null)), tempo, true, `ab ${mind} erledigten Aufgaben je Person`)));
    const spielen = () => {
      const rest = this._stBaerBis - Date.now(); clearTimeout(el._t);
      el.classList.toggle('an', rest > 0); if (rest > 0) el._t = setTimeout(() => el.classList.remove('an'), rest);
    };
    spielen();
    el.addEventListener('click', (e) => { if (!e.target.closest('.sx-bt:not(.frei)')) return; this._stBaerBis = Date.now() + 5000; spielen(); });
    return el;
  }
  _stHaushalt(z, h0) {
    const d = this._stDaten; const out = [];
    if (!d) {
      out.push(fueStEl('div', 'sx-karte sx-leer', fueSym(this._stLaedt ? 'mdi:progress-clock' : 'mdi:cloud-off-outline', 22),
        fueStEl('span', '', this._stLaedt ? 'Lädt …' : 'Der Vergleich braucht eine Verbindung zu Home Assistant.')));
      return out;
    }
    const h = fueIso(h0);
    const P = d.persons.map((p) => {
      const done = (p.done || []).filter((r) => z.im(r[0]));
      const md = Object.entries(p.myday || {}).filter(([t]) => z.im(t) && t < h);
      const plan = md.reduce((s, [, v]) => s + v[0], 0); const ok = md.reduce((s, [, v]) => s + v[1], 0);
      return { id: p.id, name: p.name || p.id.split('.')[1], done, n: done.length, shop: (p.shop || []).filter((t) => z.im(t)).length,
        geteilt: done.filter((r) => r[3]).length, quote: plan ? Math.round(ok / plan * 100) : null, liege: fueMedian(done.map((r) => r[2]).filter((v) => v !== null && v !== undefined)) };
    });
    if (P.length > 1) out.push(this._stBaeren(z, P, h));
    const raster = fueStEl('div', 'sx-raster');
    const vg = this._stKarte('mdi:scale-balance', 'Wer macht wie viel', fueStEl('div', 'sx-ku', P.length === 1 ? 'Im Haushalt gibt es bisher nur eine Person.' : 'Alle Personen im Zeitraum'));
    const metrik = (titel, unter, wert, text) => {
      const werte = P.map(wert); const max = Math.max(0, ...werte.filter((v) => v !== null));
      if (!werte.some((v) => v !== null)) return;
      const g = fueStEl('div', 'sx-vg', fueStEl('div', 'sx-vt', fueStEl('span', '', titel), unter ? fueStEl('small', '', unter) : null));
      P.forEach((p, i) => {
        const bar = fueStEl('div', 'sx-bar'); bar.style.width = werte[i] === null || !max ? '0' : `${werte[i] / max * 100}%`; bar.style.background = this._farbe(p.id);
        const av = this._avatar(p.id); av.classList.add('sx-avk');
        g.appendChild(fueStEl('div', 'sx-pz', fueStEl('span', 'sx-pn', av, fueStEl('span', '', p.name)), fueStEl('div', 'sx-spur', bar), fueStEl('em', '', werte[i] === null ? '–' : text(werte[i]))));
      });
      vg.appendChild(g);
    };
    metrik('Aufgaben erledigt', '', (p) => p.n, (v) => fueZahl(v, 0));
    metrik('Mein Tag geschafft', '', (p) => p.quote, (v) => `${fueZahl(v, 0)} %`);
    metrik('Einkäufe abgehakt', '', (p) => p.shop, (v) => fueZahl(v, 0));
    if (P.some((p) => p.geteilt)) metrik('Geteilte Aufgaben erledigt', '', (p) => p.geteilt, (v) => fueZahl(v, 0));
    metrik('Typische Liegezeit', 'kürzer ist besser', (p) => p.liege, (v) => fueDauer(v).join(' '));
    raster.appendChild(vg);
    // Erledigt je Tag, Woche oder Monat
    const f = fueStatFaecher(z, z.art === 'monat');
    const titel = z.art === 'woche' ? 'Erledigt je Tag' : z.art === 'jahr' ? 'Erledigt je Monat' : 'Erledigt je Woche';
    const reihe = P.map((p) => f.map((b) => p.done.filter((r) => r[0] >= b.von && r[0] < b.bis).length));
    const W = this._stBreite(true); const H = 120; const L = 24;
    const max = fueRund(Math.max(1, ...reihe.flat())); const gw = (W - L) / f.length;
    const bw = Math.max(3, Math.min(30, (gw - 8) / P.length - 2)); const zahlen = f.length * P.length <= 16;
    let s = `<svg viewBox="0 0 ${W} ${H + 24}" width="100%" aria-hidden="true" style="display:block;overflow:visible">`;
    [max / 2, max].forEach((v) => { const y = H - v / max * (H - 14); s += `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" class="sx-gitter"/><text x="${L - 6}" y="${y + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`; });
    f.forEach((b, i) => {
      const x0 = L + i * gw + (gw - (bw + 2) * P.length + 2) / 2;
      P.forEach((p, j) => {
        const v = reihe[j][i]; const hh = v / max * (H - 14); const x = x0 + j * (bw + 2);
        s += fueSaeule(x, H, bw, hh, true, this._farbe(p.id));
        if (zahlen && v) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - hh - 5).toFixed(1)}" class="sx-wert" text-anchor="middle">${v}</text>`;
      });
      if (z.art !== 'jahr' || i % 2 === 0) s += `<text x="${(L + i * gw + gw / 2).toFixed(1)}" y="${H + 18}" class="sx-ax" text-anchor="middle">${z.art === 'woche' ? b.wt : b.kurz}</text>`;
    });
    s += `<line x1="${L}" x2="${W}" y1="${H}" y2="${H}" class="sx-achse"/></svg>`;
    const bild = fueStEl('div', 'sx-bild'); bild.innerHTML = s;
    const leg = fueStEl('div', 'sx-legende');
    P.forEach((p) => { const i = fueStEl('i'); i.style.background = this._farbe(p.id); leg.appendChild(fueStEl('span', '', i, p.name)); });
    const minis = fueStEl('div', 'sx-duo');
    P.forEach((p) => {
      const m = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0, 0]); p.done.forEach((r) => { m[fueWt(r[0])][fueSlot(r[1])]++; });
      let bt = 0; let bs = 0; m.forEach((r, i) => r.forEach((v, j) => { if (v > m[bt][bs]) { bt = i; bs = j; } }));
      minis.appendChild(fueStEl('div', 'sx-mini', fueStEl('b', '', p.name), p.n ? fueStEl('span', '', fueStEl('span', '', 'am meisten:'), ' ', fueWtName(bt, 'long'), ', ', fueStEl('span', '', FUE_SLOTS_KLEIN[bs])) : fueStEl('span', '', 'noch nichts erledigt')));
    });
    raster.appendChild(this._stKarte('mdi:chart-bar', titel, fueStEl('div', 'sx-ku', 'Aufgaben, ohne Einkäufe'), bild, leg, P.length > 1 ? minis : null));
    out.push(raster);
    out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:shield-account-outline', 16), fueStEl('span', '', 'Hier stehen nur Zahlen, keine Aufgaben. Eigene Listen der anderen bleiben privat.')));
    if (this._stFehler || !fueOffline.verbunden()) out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:cloud-off-outline', 16), fueStEl('span', '', 'Stand der letzten Verbindung.')));
    return out;
  }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueListen.prototype, FUE_AUSWAHL);
if (!customElements.get('todo-app-listen')) customElements.define('todo-app-listen', FueListen);
