// Aussehen der Dateien an Aufgaben und der Ablage beim Hineinziehen
const FUE_AG_DATEIEN_CSS = `
  .az{display:flex;align-items:center;gap:12px;min-height:56px;box-sizing:border-box;padding:6px 4px 6px 8px;background:var(--m-sfh);border-radius:6px;margin-bottom:2px;position:relative;overflow:hidden;cursor:pointer;transition:opacity .2s}
  .az:first-child{border-top-left-radius:18px;border-top-right-radius:18px}
  .az:last-child{border-bottom-left-radius:18px;border-bottom-right-radius:18px;margin-bottom:0}
  .az:focus-visible{outline:2px solid var(--m-p);outline-offset:-2px}
  .az.weg{opacity:.35;pointer-events:none}
  .anhb{position:relative}
  /* Das Dateifeld des Browsers bleibt unsichtbar, „Datei hinzufügen“ öffnet es */
  .anhb input.vers{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;padding:0 !important}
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
  .abl{position:fixed;z-index:9;display:flex;background:color-mix(in srgb,var(--m-sfc) 95%,transparent);pointer-events:none}
  .abl > div{flex:1;margin:14px;border:2.5px dashed var(--m-p);border-radius:22px;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;color:var(--m-p)}
  .abl b{font-size:18px;color:var(--m-on)}
  .abl span{font-size:13px;color:var(--m-onv)}
`;
