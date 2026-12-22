// Aussehen des Detailblatts, rechts neben den Aufgaben oder am Handy als Blatt von unten
const FUE_AG_DETAIL_CSS = `
  .w > .det{position:fixed;top:var(--header-height, 56px);right:0;bottom:0;width:var(--detb, 340px);max-width:calc(100vw - 120px);z-index:6;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;background:var(--primary-background-color);border-left:1px solid var(--divider-color);box-shadow:var(--m-sch3);padding:14px 16px 24px}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 16px)}
  .det .dzu{position:absolute;top:10px;right:10px;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
  .det .dzu:hover{background:rgba(var(--rgb-primary-text-color,255,255,255),.08)}
  .det .dgriff{position:fixed;top:var(--header-height, 56px);bottom:0;right:calc(var(--detb, 340px) - 4px);width:8px;cursor:col-resize;z-index:7;touch-action:none}
  .det .dgriff::after{content:'';position:absolute;left:3px;top:50%;width:2px;height:40px;margin-top:-20px;border-radius:2px;background:var(--divider-color)}
  .det .dgriff:hover::after,.det .dgriff.zieht::after{background:var(--primary-color)}
  .w.ueber > .det{left:var(--detl, 220px);width:auto;max-width:none}
  .w.ueber.mitdet > .haupt{padding-right:16px;visibility:hidden}
  .w.ueber .det .dgriff{display:none}
  ha-card.app .w.ueber > .det{top:20px}
  .det .titel{margin-right:34px}
  .sub.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s .06s ease-out forwards}
  .sub.tick .stx{animation:fue-sub-grau .25s ease-out}
  @media (prefers-reduced-motion: reduce){.sub.tick .cb,.sub.tick .cb path,.sub.tick .stx{animation:none;transition:none}.sub.tick .cb path{stroke-dashoffset:0}}
  .abh{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
  .abc{display:inline-flex;align-items:center;gap:4px;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:16px;padding:3px 4px 3px 10px;font-size:13px;--mdc-icon-size:14px}
  .abc.ok{opacity:.55;text-decoration:line-through}
  .abc button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:2px}
  .abs{width:100%;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:10px;color:var(--primary-text-color);padding:8px 10px;font:inherit;font-size:13px;margin-bottom:4px}
  .abv{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;border-bottom:1px solid var(--divider-color);color:var(--primary-text-color);font:inherit;font-size:13px;padding:7px 4px;cursor:pointer;text-align:left;--mdc-icon-size:15px}
  .abv small{margin-left:auto;color:var(--secondary-text-color);font-size:11px}
  .dhin{font-size:12px;color:var(--warning-color,#ffb74d);margin:-4px 0 8px;display:none}
  .dhin.an{display:block}
  .det{background:transparent;padding:14px 12px;border-left:1px solid var(--divider-color)}
  .det input,.det textarea,.det select{width:100%;box-sizing:border-box;background:var(--input-fill-color,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-bottom:1px solid var(--input-idle-line-color,var(--divider-color));border-radius:4px 4px 0 0;font:inherit;font-size:14px;padding:9px 10px;outline:none;transition:border-color .15s}
  .det input:focus,.det textarea:focus,.det select:focus{border-bottom:2px solid var(--primary-color);padding-bottom:8px}
  .det select{appearance:none;-webkit-appearance:none;padding-right:30px;cursor:pointer;height:40px;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 16px) 18px,calc(100% - 11px) 18px;background-size:5px 5px;background-repeat:no-repeat}
  .det select.leer{color:var(--secondary-text-color)}
  .dkopf{display:flex;align-items:center;gap:10px;margin:2px 34px 14px 0}
  .dkopf .cb{width:24px;height:24px}
  .dkopf.ok .cb{background:var(--green-color);border-color:var(--green-color)}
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
  @media (pointer:coarse){
    .sub .griff{padding:8px 4px 8px 12px;margin:-8px -4px -8px 0;--mdc-icon-size:20px}
  }
  .sub.zieht{position:relative;z-index:3;margin:0 -12px;padding-left:12px;padding-right:12px;border-radius:14px;background:var(--m-sfhh,var(--secondary-background-color));box-shadow:var(--m-sch3,0 4px 14px rgba(0,0,0,.3))}
  .sub.raufgabe{color:var(--m-p,var(--primary-color));font-weight:600;--mdc-icon-size:22px}
  .sub .stx:not([contenteditable]){cursor:text;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  .sub.neu{color:var(--primary-color);--mdc-icon-size:20px}
  .det .sub.neu input{background:transparent;border:none;padding:0;height:auto;font-size:14px}
  .det .sub.neu input:focus{border:none;padding:0}
  .tgl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
  .tk{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border-radius:10px;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer;--mdc-icon-size:19px;transition:background-color .15s,border-color .15s,color .15s}
  .tk ha-icon{color:var(--secondary-text-color)}
  .tk.sonnig.an{border-color:var(--primary-color);background:rgba(var(--rgb-primary-color),.14);color:var(--primary-color)}
  .tk.sonnig.an ha-icon{color:var(--primary-color)}
  .tk.wichtig.an{border-color:var(--amber-color,#ffc107);background:rgba(255,193,7,.12)}
  .tk.wichtig.an ha-icon{color:var(--amber-color,#ffc107)}
  .dg2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
  .mitvers{position:relative}
  .ohnep{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:12px;line-height:16px;color:var(--m-onv,var(--secondary-text-color))}
  .ohnep ha-icon{flex:none}
  .det input.vers{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;padding:0;border:none}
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
  .det .nlink input{flex:1;min-width:0;width:auto;height:auto;border:none !important;background:none !important;outline:none !important;box-shadow:none;padding:0 !important;font:inherit;font-size:14px;color:inherit;border-radius:0}
  @media (max-width:720px){
    .w > .det{position:static;width:auto;max-width:none;box-shadow:none;background:transparent;overflow:visible;padding:14px 12px}
    .w.mitdet > .haupt{padding-right:16px}
    .det .dgriff,.det .dzu{display:none}
    .w > .det{border-left:none;border-top:1px solid var(--divider-color)}
    .haupt > .det{background:rgba(var(--rgb-primary-color),.10);border:none;border-radius:0 0 13px 13px;margin:-4px 0 10px;padding:12px 12px 14px}
    .haupt > .det .dkopf{display:none}
  }
  .w > .det{top:calc(var(--header-height, 56px) + 12px);right:12px;bottom:12px;background:var(--m-sfc);border-left:none;border-radius:28px;box-shadow:var(--m-schatten);padding:20px 22px 24px}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 28px)}
  .w.ueber.mitdet > .haupt{padding-right:16px}
  .w.ueber > .det{left:calc(var(--detl, 220px) + 4px)}
  @media (min-width:721px){
    .w > .det{padding:16px 18px 20px}
    .det .dzu{width:38px;height:38px;top:12px;right:12px}
    .dkopf{margin:2px 46px 12px 0}
    .dl{margin:14px 0 6px}
    .det input,.det textarea,.det select{font-size:14px;padding:9px 12px !important;border-radius:14px}
    .det select{height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
    .sub{padding:6px 0;font-size:14px}
    .sub .cb{width:20px;height:20px}
    .tk{height:40px}
    .dfuss{margin-top:14px}
  }
  @media (min-width:721px){
    ha-card.app .w > .det{top:20px;right:20px;bottom:20px}
    ha-card.app .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 36px)}
    ha-card.app .det .dgriff{top:20px;bottom:20px;right:calc(var(--detb, 340px) + 16px)}
  }
  .dhandle{display:none}
  .det .dgriff{top:calc(var(--header-height, 56px) + 12px);bottom:12px;right:calc(var(--detb, 340px) + 8px)}
  .det .dzu{background:var(--m-sfh);width:44px;height:44px;top:16px;right:16px}
  .det input,.det textarea,.det select{background:var(--m-sfh);border:none !important;border-radius:16px;padding:12px 14px !important;font-size:14px}
  .det input:focus,.det textarea:focus,.det select:focus{outline:2px solid var(--m-p)}
  .det .dkopf .titel,.det .dkopf .titel:focus{outline:none;border-radius:0;box-shadow:none;transition:box-shadow .15s}
  .det .dkopf .titel:focus{box-shadow:inset 0 -2px 0 var(--m-p)}
  .det select{background-position:calc(100% - 18px) 21px,calc(100% - 13px) 21px;height:48px}
  .dkopf{margin:4px 54px 16px 0;gap:12px;align-items:flex-start}
  .dkopf > .cb{flex:none;margin-top:6px}
  .det .dkopf .titel{flex:1 1 auto;min-width:0;width:auto;margin-right:0;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 106;background:transparent !important;padding:4px 2px !important;display:block;resize:none;field-sizing:content;max-height:92px;overflow-y:auto;overflow-wrap:anywhere;scrollbar-width:none}
  .dl{font-size:14px;font-weight:700;color:var(--m-on);margin:20px 0 8px}
  .sbox{background:transparent;padding:0}
  .sub{border-bottom:none;padding:8px 0;font-size:14px}
  .sub .cb{width:22px;height:22px}
  .sub.neu{color:var(--m-p);font-weight:600}
  .tgl{gap:4px;margin-top:16px}
  .tk{border:none;background:var(--m-sfh);height:48px;border-radius:8px;font-weight:500;transition:border-radius .3s var(--m-feder),background-color .2s}
  .tgl .tk:nth-child(odd){border-radius:24px 8px 8px 24px}
  .tgl .tk:nth-child(even){border-radius:8px 24px 24px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:24px}
  .tk.sonnig.an,.tk.wichtig.an{background:var(--m-p);color:var(--m-onp);border:none}
  .tk.sonnig.an ha-icon,.tk.wichtig.an ha-icon{color:var(--m-onp)}
  .tgc{border-radius:8px;background:var(--m-sc);color:var(--m-onsc)}
  .dfuss{border-top:none;margin-top:20px;padding-top:0}
  .eweg{border-radius:20px}
  .dl{font-size:12px;font-weight:600;color:var(--m-onv);margin:12px 0 5px}
  .det input,.det textarea,.det select{padding:8px 12px !important;font-size:14px;border-radius:12px}
  .det select{height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
  .tk{height:40px}
  .tgl{margin-top:10px}
  .tgl .tk:nth-child(odd){border-radius:20px 8px 8px 20px}
  .tgl .tk:nth-child(even){border-radius:8px 20px 20px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:20px}
  .sub{padding:5px 0}
  .dfuss{margin-top:12px}
  .det select.versteckt{display:none}
  @media (max-width:720px){
    .w > .det{position:static;width:auto;max-width:none;box-shadow:none;border-radius:0;background:transparent;padding:14px 16px}
    .w.mitdet > .haupt{padding-right:16px}
    .haupt > .det{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-height:calc(100% - 64px - env(safe-area-inset-top, 0px));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;z-index:21;margin:0;background:var(--m-sfc);border:none;border-radius:28px 28px 0 0;padding:10px 20px calc(24px + env(safe-area-inset-bottom, 0px));box-shadow:var(--m-sch2);animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1)}
    .haupt > .det{padding-top:0}
    .haupt > .det::-webkit-scrollbar{display:none}
    .haupt > .det .dhandle{display:flex;justify-content:center;align-items:flex-start;padding-top:12px;box-sizing:border-box;position:sticky;top:0;z-index:2;height:54px;margin:0 -20px 0;background:var(--m-sfc);touch-action:none;cursor:grab}
    .haupt > .det .dhandle::after{content:'';width:36px;height:4px;border-radius:2px;background:var(--m-ol)}
    .haupt > .det .dkopf{display:flex !important;margin:0 56px 12px 0}
    .haupt > .det .dzu{display:flex !important;position:absolute;top:56px;right:16px;z-index:3}
    .haupt:has(> .det)::after{content:'';position:fixed;inset:0;background:var(--m-scrim);opacity:calc(1 - var(--zug, 0));z-index:20;animation:fue-m3-schleier .25s ease-out;transition:opacity var(--zugms, 0ms) var(--zugkurve, linear)}
    ha-card:has(.haupt > .det:not(.zu)) .add.fe-unten{display:none}
    @media (prefers-reduced-motion: reduce){
    .haupt > .det,.haupt:has(> .det)::after{animation:none}
  }
  }
`;
