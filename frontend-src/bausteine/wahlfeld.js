// Aussehen der Auswahlfelder aus fueWahl (Liste, Laden, Abteilung, Wiederholen)
const FUE_WAHL_CSS = `
  @keyframes fue-m3-auf{from{opacity:0;transform:scale(.96)}}
  @keyframes fue-m3-blatt{from{transform:translateY(100%)}to{transform:none}}
  @keyframes fue-m3-schleier{from{opacity:0}}
  .wahlk{width:100%;height:40px;box-sizing:border-box;border:none;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:14px;display:flex;align-items:center;gap:8px;padding:0 8px 0 12px;text-align:left;cursor:pointer;--mdc-icon-size:18px}
  .wahlk .wt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wahlk .emo{width:auto;color:var(--m-onv)}
  .wahlk .wp{color:var(--m-onv);--mdc-icon-size:22px}
  .wahl-s{position:fixed;inset:0;z-index:30;background:var(--m-scrim);animation:fue-m3-schleier .2s ease-out}
  .wahl::-webkit-scrollbar{display:none}
  .wahl{position:fixed;z-index:31;box-sizing:border-box;scrollbar-width:none;background:var(--m-sfc);border-radius:20px;box-shadow:var(--m-schatten);padding:8px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;animation:fue-m3-auf .22s cubic-bezier(.2,.9,.25,1)}
  .wahl:not(.unten){max-height:calc(100vh - 24px)}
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
`;
