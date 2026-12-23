// Aussehen dessen, was im Detailblatt steht: Titel, Schritte, Felder, Fußzeile. Das Blatt selbst: bausteine/blatt.js
const FUE_AG_DETAIL_CSS = `
  .det .titel{margin-right:34px}
  .sub.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s .06s ease-out forwards}
  .sub.tick .stx{animation:fue-sub-grau .25s ease-out}
  @media (prefers-reduced-motion: reduce){
    .sub.tick .cb,.sub.tick .cb path,.sub.tick .stx{animation:none;transition:none}
    .sub.tick .cb path{stroke-dashoffset:0}
  }
  .abh{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
  .abc{display:inline-flex;align-items:center;gap:4px;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:16px;padding:3px 4px 3px 10px;font-size:13px;--mdc-icon-size:14px}
  .abc.ok{opacity:.55;text-decoration:line-through}
  .abc button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:2px}
  .abs{width:100%;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:10px;color:var(--primary-text-color);padding:8px 10px;font:inherit;font-size:13px;margin-bottom:4px}
  .abv{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;border-bottom:1px solid var(--divider-color);color:var(--primary-text-color);font:inherit;font-size:13px;padding:7px 4px;cursor:pointer;text-align:left;--mdc-icon-size:15px}
  .abv small{margin-left:auto;color:var(--secondary-text-color);font-size:11px}
  .dhin{font-size:12px;color:var(--warning-color,#ffb74d);margin:-4px 0 8px;display:none}
  .dhin.an{display:block}
  .det input:focus,.det textarea:focus,.det select:focus{border-bottom:2px solid var(--primary-color);padding-bottom:8px;outline:2px solid var(--m-p)}
  .det select.leer{color:var(--secondary-text-color)}
  .dkopf .cb{width:24px;height:24px}
  .dkopf.ok .cb{background:var(--green-color);border-color:var(--green-color)}
  .dkopf.ok .titel{text-decoration:line-through;color:var(--secondary-text-color)}
  .sub:last-child{border-bottom:none}
  .sub .cb{border-width:2px;width:22px;height:22px}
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
  .det .sub.neu input{background:transparent;border:none;padding:0;height:auto;font-size:14px}
  .det .sub.neu input:focus{border:none;padding:0}
  .tk ha-icon{color:var(--secondary-text-color)}
  .dg2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
  .mitvers{position:relative}
  .ohnep{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:12px;line-height:16px;color:var(--m-onv,var(--secondary-text-color))}
  .ohnep ha-icon{flex:none}
  .det input.vers{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;padding:0;border:none}
  .eweg:hover{background:rgba(244,67,54,.1)}
  .eweg .sk{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-size:14px;font-weight:600;transition:max-width .22s cubic-bezier(.2,.8,.2,1),opacity .15s,margin .22s}
  .eweg.sicher{background:#dc2626;color:#fff;padding:0 13px 0 9px}
  .eweg.sicher .sk{max-width:80px;opacity:1;margin-left:6px}
  .det .nlink input{flex:1;min-width:0;width:auto;height:auto;border:none !important;background:none !important;outline:none !important;box-shadow:none;padding:0 !important;font:inherit;font-size:14px;color:inherit;border-radius:0}
  .det .dkopf .titel,.det .dkopf .titel:focus{outline:none;border-radius:0;box-shadow:none;transition:box-shadow .15s}
  .det .dkopf .titel:focus{box-shadow:inset 0 -2px 0 var(--m-p)}
  .dkopf{display:flex;margin:4px 54px 16px 0;gap:12px;align-items:flex-start}
  .dkopf > .cb{flex:none;margin-top:6px}
  .det .dkopf .titel{flex:1 1 auto;min-width:0;width:auto;margin-right:0;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 106;background:transparent !important;padding:4px 2px !important;display:block;resize:none;field-sizing:content;max-height:min(420px,50vh);overflow-y:auto;overflow-wrap:anywhere;scrollbar-width:none}
  .sbox{border-radius:var(--ha-card-border-radius,12px);background:transparent;padding:0}
  .sub.neu{--mdc-icon-size:20px;color:var(--m-p);font-weight:600}
  .tk{display:flex;align-items:center;justify-content:center;gap:7px;color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer;--mdc-icon-size:19px;border:none;background:var(--m-sfh);border-radius:8px;font-weight:500;transition:border-radius .3s var(--m-feder),background-color .2s;height:40px}
  .tk.sonnig.an{background:var(--m-p);color:var(--m-onp);border:none}
  .tk.sonnig.an ha-icon{color:var(--m-onp)}
  .eweg{min-width:36px;height:36px;padding:0;border:none;background:none;color:var(--red-color,#f44336);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:21px;margin-left:auto;font:inherit;transition:background-color .15s,color .15s,padding .22s cubic-bezier(.2,.8,.2,1);border-radius:20px}
  .dl{font-size:12px;font-weight:600;color:var(--m-onv);margin:12px 0 5px}
  .det input,.det textarea,.det select{width:100%;box-sizing:border-box;color:var(--primary-text-color);font:inherit;outline:none;transition:border-color .15s;background:var(--m-sfh);border:none !important;padding:8px 12px !important;font-size:14px;border-radius:12px}
  .det select{appearance:none;-webkit-appearance:none;cursor:pointer;height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
  .tgl{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:10px}
  .tgl .tk:nth-child(odd){border-radius:20px 8px 8px 20px}
  .tgl .tk:nth-child(even){border-radius:8px 20px 20px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:20px}
  .sub{display:flex;align-items:center;gap:10px;border-bottom:none;font-size:14px;padding:5px 0}
  .dfuss{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:var(--secondary-text-color);border-top:none;padding-top:0;margin-top:12px}
  .det select.versteckt{display:none}
  @media (min-width:721px){
    .det .dkopf .titel{font-size:18px;line-height:24px}
    .dkopf > .cb{margin-top:4px}
  }
  @media (max-width:720px){
    .haupt > .det .dkopf{display:flex !important;margin:0 56px 12px 0}
    ha-card:has(.haupt > .det:not(.zu)) .add.fe-unten{display:none}
  }
`;
