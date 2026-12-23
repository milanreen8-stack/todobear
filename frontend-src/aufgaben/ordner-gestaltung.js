// Aussehen von „Neue Liste“ und „Liste bearbeiten“
const FUE_AG_ORDNER_CSS = `
  .nl{max-width:560px}
  .nl .kopf{justify-content:space-between;margin-bottom:12px}
  .nl .nlzu{--mdc-icon-size:20px}
  .nl .nlf input{height:40px;font-size:16px}
  .nlh{font-size:14px;color:var(--secondary-text-color);margin:4px 4px 16px}
  .nlk{display:flex;justify-content:flex-end;gap:8px}
  .nlk .sp{flex:1}
  .grw{margin:4px 0 14px 4px;font-size:14px;gap:8px}
  .grw .pp{padding:6px 12px;font-size:14px}
  .grw .pp.gneu{border-style:dashed;color:var(--secondary-text-color)}
  .le .mit{margin-bottom:14px}
  .le .grw.aus{opacity:.4;pointer-events:none}
  .mit{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--secondary-text-color);margin:-2px 0 8px 4px}
  .mit .pp .av{width:20px;height:20px;font-size:11px;opacity:.45}
  .mit .pp.an .av{opacity:1}
  .mit .pp{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 3px;border:1px solid var(--divider-color);cursor:pointer;color:var(--primary-text-color);font-size:12px;border-radius:8px;border-color:var(--m-olv)}
  .mit .pp.an{background:var(--m-sc);border-color:transparent}
  .nl .nlf{padding:6px 12px;margin-bottom:10px;border-radius:32px}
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
  .nlb{border:none;background:none;font:inherit;font-size:14px;cursor:pointer;height:40px;border-radius:20px;font-weight:600;display:inline-flex;align-items:center;gap:8px;padding:0 16px;color:var(--m-p);--mdc-icon-size:18px}
  .nlb.an{background:var(--m-p);color:var(--m-onp);padding:0 24px}
  .nlb::after{content:'';position:absolute;left:0;right:0;top:50%;height:48px;transform:translateY(-50%)}
  .nlb:disabled{cursor:default;opacity:1;color:color-mix(in srgb,var(--m-on) 38%,transparent)}
  .nlb.an:disabled{background:color-mix(in srgb,var(--m-on) 12%,transparent)}
  .nlb.rot{color:var(--m-err);padding:0 16px 0 12px}
  .nlb.rot.an{background:#dc2626;color:#fff}
  .hh .kopf{flex-wrap:nowrap;align-items:flex-start}
  .hhg{font-size:18px;line-height:24px;font-weight:600;color:var(--m-on);margin:4px 4px 6px}
  .hhk{font-size:var(--m-bm);line-height:20px;color:var(--m-onv);margin:0 4px 14px}
  .hhs{margin:0 0 14px}.hhs:empty{display:none}
  .hhz{display:flex;gap:12px;align-items:flex-start;padding:8px 4px;font-size:var(--m-bm);line-height:20px;color:var(--m-on)}
  .hhz ha-icon{flex:none;color:var(--m-onv)}
  .hh .mit.hhw .lbl{flex-basis:100%}
  .hh .nlk.um{flex-wrap:wrap}
  .tei{background:var(--m-sfl);border-radius:24px;padding:16px 16px 4px;margin:4px 0 16px;color:var(--m-on)}
  .teik{display:flex;gap:12px;align-items:center;margin-bottom:8px}
  .teik ha-icon{flex:none;width:32px;display:flex;justify-content:center;color:var(--m-p)}
  .teik b{display:block;font-size:16px;line-height:24px;font-weight:600}
  .teik span{display:block;font-size:var(--m-bm);line-height:20px;color:var(--m-onv)}
  .teiz{display:flex;gap:12px;align-items:center;min-height:56px;border-top:1px solid var(--m-olv);cursor:pointer}
  .teiz .av{flex:none;width:32px;height:32px;font-size:14px}
  .teiz .av.haus{background:var(--m-sc);color:var(--m-onsc)}
  .teiz .tt{flex:1;min-width:0;padding:6px 0;font-size:16px;line-height:22px;overflow-wrap:anywhere}
  .teiz small{display:block;font-size:13px;line-height:18px;color:var(--m-onv)}
  .teiz .nlb{position:relative;flex:none;padding:0 4px}
  .eib{display:flex;align-items:center;justify-content:space-between;margin-top:20px;padding:0 4px;font-size:var(--m-bm);color:var(--m-onv)}
  .eib .nlb{position:relative}
  .mini.tipp{cursor:pointer}
  .nlk .nlb{white-space:nowrap}
  @media (max-width:380px){
    .nlk{gap:0}
    .nlk .nlb{padding:0 10px}
    .nlk .nlb.an{padding:0 18px}
  }
  .hh .nlf input{padding-left:8px}
`;
