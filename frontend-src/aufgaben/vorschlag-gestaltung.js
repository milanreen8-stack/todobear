// Aussehen der Vorschläge für „Mein Tag“
const FUE_AG_VOR_CSS = `
  .vkopf{display:flex;align-items:center;gap:4px;margin-bottom:4px}
  .vkopf b{flex:1;display:flex;align-items:center;gap:8px;font-weight:500;font-size:16px;--mdc-icon-size:20px}
  .vkopf b ha-icon{color:var(--amber-color,#ffc107)}
  .vtext{flex:none;background:none;border:none;color:var(--primary-color);font:inherit;font-size:14px;cursor:pointer;padding:6px 8px;border-radius:8px}
  .vzu{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:18px}
  .vgr{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--secondary-text-color);margin:10px 0 2px;--mdc-icon-size:15px}
  .vz:last-child{border-bottom:none}
  .vz.weg{opacity:0;transform:translateX(30px)}
  .vtx{flex:1;min-width:0;display:flex;flex-direction:column}
  .vtx > span{font-size:14px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}
  .vtx small{font-size:12px;color:var(--secondary-text-color)}
  .vleer{font-size:14px;color:var(--secondary-text-color);padding:4px 0 8px}
  .vor{background:var(--m-sfc);border-radius:24px;padding:14px 16px 10px;margin:0 0 16px}
  .vz{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--divider-color);transition:opacity .25s,transform .25s;border-bottom-color:var(--m-olv)}
  .vplus{flex:none;border-radius:50%;color:var(--primary-color);cursor:pointer;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px;border:none;background:var(--m-sfh);width:40px;height:40px}
  @media (max-width:720px){
    .vkopf{margin-right:-8px}
    .vkopf b{gap:6px;font-size:15px;white-space:nowrap}
  }
  @media (min-width:721px){
    .vor{border-radius:20px;padding:10px 14px 8px;margin:0 0 12px}
  }
`;
