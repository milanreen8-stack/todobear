const FUE_M3_BASIS = `
  :host{--m-sf:#111111;--m-sfl:#1a1c20;--m-sfc:#1e2024;--m-sfh:#292a2f;--m-sfhh:#33353a;--m-on:#e3e2e6;--m-onv:#c4c6d0;--m-ol:#8e9099;--m-olv:#44474e;--m-p:#a6c8ff;--m-onp:#003061;--m-pc:#00468a;--m-onpc:#d5e3ff;--m-sc:#3d4758;--m-onsc:#d8e3f8;--m-tc:#ffb68d;--m-ontc:#542200;--m-err:#ffb4ab;--m-tcc:#6e3a12;--m-ontcc:#ffdbc9;--m-stern:#ffb68d;--m-bal:#a6c8ff;--m-balf:#a6c8ff;--m-rgbp:166,200,255;--m-rgbon:227,226,230;--m-feder:cubic-bezier(.34,1.56,.64,1);--m-errc:#93000a;--m-onerrc:#ffdad6;--m-scrim:rgba(0,0,0,.32);--m-sch1:0 1px 3px rgba(0,0,0,.5);--m-sch2:0 3px 10px rgba(0,0,0,.45);--m-sch3:0 6px 20px rgba(0,0,0,.45);--m-schatten:var(--m-sch3);--m-hl:32px;--m-hs:24px;--m-tl:22px;--m-tm:16px;--m-bl:16px;--m-bm:14px;--m-bs:12px;--m-ll:14px;--m-lm:12px;--m-ls:11px;--primary-color:var(--m-p);--rgb-primary-color:var(--m-rgbp);--text-primary-color:var(--m-onp);--primary-text-color:var(--m-on);--secondary-text-color:var(--m-onv);--secondary-background-color:var(--m-sfc);--card-background-color:var(--m-sfl);--primary-background-color:var(--m-sf);--divider-color:var(--m-olv);--green-color:var(--m-p);--rgb-green-color:var(--m-rgbp);--red-color:var(--m-err);--amber-color:var(--m-stern);--rgb-primary-text-color:var(--m-rgbon);--input-fill-color:var(--m-sfh);--input-idle-line-color:transparent;--ha-card-border-radius:24px;--warning-color:var(--m-tc);font-family:'Roboto Flex',Roboto,system-ui,sans-serif;color:var(--m-on)}
  :host([hell]){--m-sf:#f9f9ff;--m-sfl:#f3f3fa;--m-sfc:#ededf4;--m-sfh:#e7e8ee;--m-sfhh:#e1e2e9;--m-on:#191c20;--m-onv:#44474e;--m-ol:#74777f;--m-olv:#c4c6d0;--m-p:#2d5da1;--m-onp:#ffffff;--m-pc:#d5e3ff;--m-onpc:#001b3c;--m-sc:#d8e3f8;--m-onsc:#111c2b;--m-tc:#ffdbc9;--m-ontc:#331200;--m-err:#ba1a1a;--m-tcc:#ffdbc9;--m-ontcc:#331200;--m-stern:#b25d1d;--m-bal:#7dacfa;--m-balf:#a9c7ff;--m-rgbp:45,93,161;--m-rgbon:25,28,32;--m-errc:#ffdad6;--m-onerrc:#410002;--m-sch1:0 1px 2px rgba(0,0,0,.2);--m-sch2:0 2px 8px rgba(0,0,0,.16);--m-sch3:0 4px 14px rgba(0,0,0,.16)}
  button,input,select,textarea{font-family:inherit}
  /* Platz für Symbole von Anfang an: Home Assistant zeichnet sie erst kurz nach dem Einfügen, bis dahin wären sie 0 px
     groß. fueGleitMessen läse sonst falsche Lagen (langer Titel ohne Griff einzeilig), und die Zeilen darunter zuckten */
  ha-icon{min-width:var(--mdc-icon-size,24px);min-height:var(--mdc-icon-size,24px)}
  .cb path{stroke:var(--m-onp)}
  .ok .cb,.ok > .cb,.it.ok .cb,.sub.ok .cb,.dkopf.ok .cb,.t.ok .cb{border:none !important;border-radius:0 !important;background:var(--m-p) !important;-webkit-mask:${FUE_M3_KEKS} center/100% 100% no-repeat;mask:${FUE_M3_KEKS} center/100% 100% no-repeat}
  .tick .cb{animation:fue-m3-keks .3s var(--m-feder) !important}
  @keyframes fue-m3-keks{0%{transform:rotate(-60deg) scale(.55)}100%{transform:rotate(0) scale(1)}}
  .tick{background:rgba(var(--m-rgbp),.18) !important}
  @media (prefers-reduced-motion: reduce){
    .tick .cb{animation:none !important}
  }
  .nm span.sync,.mt span.sync{display:inline-flex;align-items:center;gap:3px;margin-left:6px;padding:0 7px 0 5px;border-radius:8px;font-size:11px;font-weight:500;line-height:18px;white-space:nowrap;vertical-align:middle;background:var(--m-tcc);color:var(--m-ontcc);--mdc-icon-size:13px}
  .mt span.sync{margin-left:0}
  /* Zustandsebenen (8 % Hover, 10 % Fokus und Druck) und Fokusring für alles Bedienbare */
  :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg){position:relative}
  :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg)::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){
    :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg):hover::before{opacity:.08}
  }
  :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg):is(:focus-visible,:active)::before{opacity:.1}
  :is(button,a,select,[role="button"],[role="checkbox"],[tabindex]):focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  .wr :is(.t,.it):focus-visible{outline-offset:-2px}
  /* größere Trefferfläche bei kleinen Bedienelementen (48 px) */
  :is(.mehr,.pa,.fil .av,.fl,.eweg,.x,.ox,.stern,.griff,.cb,.och)::after{content:'';position:absolute;inset:auto;left:50%;top:50%;width:max(100%,48px);height:max(100%,48px);transform:translate(-50%,-50%)}
  .sub :is(.cb,.x,.griff)::after{height:32px}
  :is(.x,.ox,.griff){position:relative}
`;
