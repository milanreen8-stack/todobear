// Aussehen des Kurzmenüs (langer Druck, Rechtsklick); steht vor FUE_M3_BASIS
const FUE_AG_KURZ_CSS = `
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
  .km .kmb .emo{flex:none;width:21px;color:var(--m-onv,#c4c6d0)}
  .km .kmb .emo-grau{color:transparent}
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
