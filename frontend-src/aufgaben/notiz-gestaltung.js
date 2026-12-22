// Aussehen der Notiz: Anzeige, Editor, Werkzeugleiste, Vollbild
const FUE_AG_NOTIZ_CSS = `
  .nvor.nleer::before{content:attr(data-ph);position:absolute;left:0;top:0;padding:inherit;box-sizing:border-box;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--secondary-text-color);pointer-events:none}
  .nw.ed .nvor{box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}
  .nw .nvor:focus-visible{outline:none}
  .nvor ul,.nvor ol{margin:2px 0;padding-left:22px}
  .nvor li.nck{list-style:none;position:relative;margin-left:-22px;padding-left:22px}
  .nvor li.nck::before{content:'';position:absolute;left:2px;top:calc(.7em - 6px);width:12px;height:12px;border:1.5px solid var(--secondary-text-color);border-radius:3px;box-sizing:border-box;cursor:pointer}
  .nvor li.nck.an::before{background:var(--green-color);border-color:var(--green-color)}
  .nvor a{color:var(--m-p,var(--primary-color));text-underline-offset:2px}
  .nw.ed .nleiste{display:flex}
  .nleiste button{min-width:0;padding:0;border:none;border-radius:20px;background:transparent;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-radius .2s,background-color .2s}
  .nleiste button.an{background:var(--m-sc,rgba(var(--rgb-primary-color),.15));color:var(--m-onsc,var(--primary-color));border-radius:12px}
  .nleiste .tr{width:1px;height:24px;background:var(--m-olv,var(--divider-color));margin:0 3px}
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
    .nw.voll .nkopf{padding:12px 20px 4px 10px}
    .nw.voll .nleiste{order:0;border-top:none;border-bottom:1px solid var(--m-olv,var(--divider-color));padding:4px 12px 8px}
    .nw.voll .nlink{order:0;margin:8px auto 0;width:min(720px,calc(100% - 40px))}
    .nw.voll .nvor{order:1;padding:20px max(24px,calc((100% - 720px) / 2)) 32px}
  }
  .nvor{border:none;font-size:14px;min-height:7em;cursor:text;line-height:1.4;word-break:break-word;position:relative;white-space:pre-wrap;outline:none;-webkit-user-select:text;user-select:text;background:var(--m-sfh);padding:10px 12px;border-radius:14px}
  .nleiste{display:none;margin-top:6px;align-items:center;flex-wrap:wrap;gap:1px}
  .nleiste button{width:32px;height:32px;--mdc-icon-size:20px}
  .nlink .f,.nlink .ok{height:40px}
  @keyframes fue-notiz-voll{from{opacity:0;transform:translateY(12px)}}
`;
