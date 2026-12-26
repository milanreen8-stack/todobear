// Inhalt des Menüs links: Profil, Listen, Ordner, geteilte Listen, App-Hinweise. Dazu die Chips der Karte im Dashboard.
// Fach, Schiene und Schleier: bausteine/menue.js. Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_MENUE_CSS = `
  .nav{--mn-grund:var(--m-sfl);--mn-karte:var(--m-sfhh);display:flex;flex-direction:column;background:var(--mn-grund);border-right:none;border-radius:28px;padding:16px 12px;align-self:start;gap:2px}
  /* Hell sind die Karten heller als das Menü, dunkel auch: jeweils der größte Abstand, den die Töne hergeben */
  :host([hell]) .nav{--mn-grund:var(--m-sfh);--mn-karte:var(--m-sf)}
  .omen{display:flex;flex-direction:column;margin:2px 6px 6px 26px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:10px;overflow:hidden}
  .omen button{background:none;border:none;text-align:left;padding:9px 12px;font:inherit;font-size:14px;color:var(--primary-text-color);cursor:pointer;display:flex;gap:8px;align-items:center;--mdc-icon-size:18px}
  .omen button:hover{background:var(--secondary-background-color)}
  .omen button.rot{color:var(--error-color,#db4437)}
  .ogr .ordner .pf{--mdc-icon-size:18px;margin-left:-8px;flex:none;color:var(--secondary-text-color);transition:transform .2s ease}
  .ogr.zu .ordner .pf{transform:rotate(-90deg)}
  .ogr .li.ordner>span:not(.mini){flex:0 1 auto}
  /* Der Ordner ist größer als die anderen Symbole (sonst erkennt man das darauf nicht), nimmt aber nicht mehr Platz ein */
  .fo{display:flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;color:var(--m-onv)}
  .fo>span{position:relative;flex:none;width:26px;height:26px;margin:-3px}
  .fo svg{display:block;width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round;overflow:visible}
  .ogr.zu .fo .fa,.ogr:not(.zu) .fo .fz{display:none}
  .fo .emo{position:absolute;left:8.6px;top:8.6px;width:12px;height:12px;display:flex;align-items:center;justify-content:center;font-size:9px;line-height:1}
  .fo ha-icon.emo{color:var(--m-on)}
  .ogr.zu .fo .emo{left:7px;top:8px}
  .ogr .ordner .omk{position:relative;background:none;border:none;padding:0;margin-left:auto;width:20px;justify-content:center;flex:none;color:var(--secondary-text-color);cursor:pointer;display:flex;opacity:0;--mdc-icon-size:18px}
  .ogr .ordner .omk::after{content:'';position:absolute;inset:-12px -8px}
  .ogr .ordner:hover .omk,.ogr .ordner .omk.an{opacity:1}
  @media (pointer:coarse){
    .ogr .ordner .omk{opacity:1}
  }
  /* Die Zeilen reichen bis an den Rand der Karte, die Linie der Gruppe liegt dahinter: Ausgewähltes deckt sie zu */
  .okids{--linie:var(--m-olv);overflow:hidden;transition:max-height .25s ease;background:linear-gradient(var(--linie),var(--linie)) 26px 0/1px calc(100% - 6px) no-repeat}
  /* Bearbeiten nur an der offenen Gruppe; zu ist sie eine ruhige Zeile */
  .ogr.zu .ordner .omk{display:none}
  .ogr.zu .ordner>i{margin-left:auto}
  .ogr.zu .okids{max-height:0}
  .oleer{margin:4px 8px 8px 42px;padding:10px 6px 10px 10px;border:1px dashed var(--m-olv);border-radius:16px;font-size:13px;line-height:18px;color:var(--m-onv);display:flex;align-items:center;gap:6px;cursor:pointer;text-wrap:balance}
  .oleer ha-icon{flex:none}
  .oleer:focus-visible{background:color-mix(in srgb,var(--m-on) 8%,transparent)}
  @media (hover:hover){
    .oleer:hover{background:color-mix(in srgb,var(--m-on) 8%,transparent)}
  }
  .gneul{display:flex;align-items:center;gap:8px;min-height:44px;box-sizing:border-box;padding:8px 16px 8px 49px;font-size:14px;font-weight:500;color:var(--m-onv);cursor:pointer}
  .gneul ha-icon{--mdc-icon-size:18px;width:18px;flex:none}
  .gneul:focus-visible{background:rgba(var(--m-rgbon),.08)}
  @media (hover:hover){
    .gneul:hover{background:rgba(var(--m-rgbon),.08)}
  }
  .ogr.drop .oleer{border-color:var(--primary-color);color:transparent}
  .nav .li,.nav .ogr{user-select:none;-webkit-user-select:none}
  .okids:has(.zieht){overflow:visible}
  .ogr:has(.okids .zieht){z-index:3;position:relative}
  .ogr.drop{outline:2px solid var(--m-p);outline-offset:-2px;border-radius:16px}
  .ogr.drop>.ordner{background:rgba(var(--rgb-primary-color),.22)}
  /* Deckend, sonst stehen beim Ziehen zwei Namen übereinander */
  .blk .li.zieht:not(.an){background:color-mix(in srgb,var(--m-p) 22%,var(--mn-karte));border-radius:12px}
  .okids.raus{--linie:var(--m-p)}
  .ogr.zieht{position:relative;z-index:3;border-radius:16px;box-shadow:var(--m-sch2);background:var(--mn-karte)}
  .ogr.sort{touch-action:pan-x pan-y}
  .appdl{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13px;color:var(--secondary-text-color);text-decoration:none;--mdc-icon-size:18px;border-top:none;border-radius:20px;padding:10px 16px}
  .appdl:hover{color:var(--primary-color)}
  @media (max-width:720px),(pointer:coarse){
    .appdl{display:none}
  }
  .mini{display:inline-flex;margin-left:auto}
  .mini .av{width:20px;height:20px;font-size:11px;margin-left:-5px;border:2px solid var(--secondary-background-color)}
  .mini .av:first-child{margin-left:0}
  .li .mini{flex:none;overflow:visible}
  .kopf .mini .av{width:24px;height:24px;font-size:11px;border-color:var(--card-background-color)}
  @media (max-width:720px){
    .nav{display:none}
  }
  @media (min-width:721px){
    :host([seite]) ha-card:not(.app) .nav{position:sticky;top:var(--wrand);max-height:calc(100vh - 2 * var(--wrand));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  }
  .navo{display:contents}
  /* Neben dem Menü steht die Suche dort, im Kopf der Liste bleibt sie nur am Handy */
  @media (min-width:721px){
    .w:has(>.nav>.navo) .suk{display:none}
  }
  .me{display:flex;align-items:center;color:var(--secondary-text-color);position:relative;font-size:12px;padding:4px 8px 14px;gap:12px}
  .me .av{width:40px;height:40px;border-radius:14px;font-size:16px;font-weight:800}
  .li{display:flex;align-items:center;cursor:pointer;min-height:44px;box-sizing:border-box;padding:8px 16px;gap:14px;border-radius:22px;font-size:14px;font-weight:500;line-height:1.25;transition:background-color .25s var(--m-feder)}
  .li>span:not(.mini){flex:1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}
  /* Nur mit Maus: Am Handy bleibt :hover nach dem Tippen stehen, die Zeile sähe dann dauerhaft aus wie ein eigener Kasten */
  @media (hover:hover){
    .li:hover{background:rgba(var(--m-rgbon),.08)}
  }
  .nav .li{border-radius:0}
  .nav .li.an{background:var(--m-pc);color:var(--m-onpc);font-weight:700}
  .nav .li.an :is(ha-icon,i){color:var(--m-onpc)}
  .li ha-icon{--mdc-icon-size:22px;color:var(--m-onv)}
  .nav .li>:is(ha-icon,.emo):first-child{--mdc-icon-size:22px;width:22px;flex:none}
  .li>i{flex:none;box-sizing:border-box;min-width:28px;padding-left:8px;margin-left:-12px;text-align:right;font-variant-numeric:tabular-nums;font-style:normal;font-size:12px;font-weight:600;color:var(--m-onv)}
  /* Alles liegt in Karten, die Überschrift steht darüber (Milan 26.12.2026). Ausgewähltes füllt die Zeile von Rand zu
     Rand, die Ecken der Karte schneiden es ab. Beim Ziehen darf die Zeile aus der Karte heraus */
  .kart{display:flex;flex-direction:column;flex:none;border-radius:16px;background:var(--mn-karte);overflow:hidden}
  .kart:has(.zieht){overflow:visible}
  .kart>:first-child{border-top-left-radius:16px;border-top-right-radius:16px}
  .kart>:last-child{border-bottom-left-radius:16px;border-bottom-right-radius:16px}
  .blk .mini .av{border-color:var(--mn-karte)}
  .blk .li.an .mini .av{border-color:var(--m-pc)}
  .navo .kart,.blk{margin-top:8px}
  .gh+.blk{margin-top:0}
  /* Gleiche Schriftgröße wie die Listen (keine zusätzliche, Milan 25.12.2026) */
  .gh{flex:none;padding:16px 16px 8px;font-size:14px;line-height:20px;font-weight:700;color:var(--m-onv)}
  /* In Gruppen ohne das immer gleiche Listensymbol: Der Name beginnt dort, wo auch der Name der Gruppe beginnt */
  .okids .li{padding-left:52px}
  .okids .li.ohne>ha-icon:first-child{display:none}
  /* Fuß: bis an die Ränder des Menüs, sonst scheinen die Listen daneben durch */
  .fuss{position:sticky;bottom:-20px;z-index:2;flex:none;margin:auto -12px -20px;padding:12px 12px calc(env(safe-area-inset-bottom) + 14px);background:var(--mn-grund)}
  /* Die Listen laufen weich unter den Fuß, statt an einer Kante abzubrechen */
  .fuss::before{content:'';position:absolute;left:0;right:0;bottom:100%;height:16px;background:linear-gradient(to top,var(--mn-grund),transparent);pointer-events:none}
  .nav > :nth-last-child(2){margin-bottom:12px}
  .fkn{display:flex;gap:8px}
  .fk{flex:1;min-width:0;height:48px;box-sizing:border-box;padding:0 6px;border:none;border-radius:12px;background:var(--mn-karte);color:var(--m-on);font:inherit;font-size:13px;font-weight:600;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;--mdc-icon-size:20px}
  .fk ha-icon{color:var(--m-p)}
  .fk.an,.fk.an ha-icon{background:var(--m-pc);color:var(--m-onpc)}
  .fk:active{border-radius:8px}
  .fk:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  @media (hover:hover){
    .fk:hover{background:color-mix(in srgb,var(--m-on) 8%,var(--mn-karte))}
    .fk.an:hover{background:var(--m-pc)}
  }
  .nav .ver{padding:10px 16px 0;font-size:11px;line-height:16px;color:var(--m-onv);opacity:.6;user-select:text}
  .nav .appdl.appand{display:flex;margin-top:10px;min-height:48px;box-sizing:border-box;background:var(--m-pc);color:var(--m-onpc);border-radius:16px;padding:0 16px;gap:12px;font-size:14px;font-weight:600;--mdc-icon-size:20px}
  .me .av.einstk{cursor:pointer}
  .me .met{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:600;color:var(--m-on)}
  .einst{position:absolute;left:0;right:0;top:52px;z-index:30;background:var(--mn-karte);color:var(--m-on);border-radius:16px;box-shadow:var(--m-schatten);padding:6px 14px}
  @media (min-width:721px){
    .nav{padding:12px 10px}
    .me{padding:2px 6px 10px;gap:10px}
    .me .av{width:34px;height:34px;border-radius:12px;font-size:16px}
    .einst{top:44px}
    /* Profil, „Mein Tag“ und Einkauf bleiben beim Rollen stehen, passend zum Fuß. In sehr niedrigen Fenstern bliebe
       dazwischen kaum Platz für die Listen, da rollt alles mit */
    .navo{display:flex;flex-direction:column;gap:2px;flex:none;margin:-12px -10px 0;padding:12px 10px 8px;background:var(--mn-grund)}
    @media (min-height:520px){
      .navo{position:sticky;top:-12px;z-index:2}
      .navo:has(.einst){z-index:4}
      .navo::after{content:'';position:absolute;left:0;right:0;top:100%;height:10px;background:linear-gradient(var(--mn-grund),transparent);pointer-events:none}
      .navo .einst{max-height:calc(100vh - 150px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain}
    }
    .li{min-height:40px;padding:8px 14px;gap:12px;font-size:14px}
    .li ha-icon{--mdc-icon-size:20px}
    .nav .li>:is(ha-icon,.emo):first-child{--mdc-icon-size:20px;width:20px}
    .fo{width:20px;height:20px}
    .okids{background-position-x:23px}
    .okids .li{padding-left:46px}
    .oleer{margin-left:36px}
    .gneul{min-height:40px;padding:8px 14px 8px 43px}
    .gh{padding:14px 14px 6px}
    .navo+.gh{padding-top:6px}
    .navo+.blk{margin-top:0}
    .fuss{bottom:-12px;margin:auto -10px -12px;padding:12px 10px 14px}
    .fk{height:40px}
    .nav .ver{padding-left:14px}
  }
  @media (min-width:721px){
    ha-card.app .nav{position:sticky;top:20px;height:calc(100vh - 40px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  }
  .me .netz{margin-left:auto;max-width:190px}
  .me .knopf.stk{margin-left:auto;flex:none;width:40px;height:40px;min-width:40px;padding:0;border:0;border-radius:12px;background:var(--mn-karte);color:var(--m-on);cursor:pointer;--mdc-icon-size:22px}
  .me .netz:not([hidden])+.knopf.stk{margin-left:8px}
  .me .knopf.stk:active{border-radius:8px}
  .me .knopf.stk.an{background:var(--m-pc);color:var(--m-onpc)}
  @media (max-width:720px){
    .nav.mn-fach .li{padding-top:8px;padding-bottom:8px}
  }
  ${fueSchieneCss((w) => `
    ${w}:not(.breit) .nav{padding:8px 4px;align-items:center;gap:4px;border-radius:24px}
    ${w}:not(.breit) .navo{top:-8px;align-items:center;gap:4px;width:100%;box-sizing:border-box;margin:-8px 0 0;padding:8px 0}
    /* Untereinander ist der Kopf doppelt so hoch, da steht er erst in höheren Fenstern */
    @media (max-height:639px){
      ${w}:not(.breit) .navo{position:static}
      ${w}:not(.breit) .navo::after{display:none}
    }
    ${w}:not(.breit) .me{flex-direction:column;padding:4px 0 8px;gap:6px}
    /* Oben nur die Suche (Milan 26.12.2026). Profil und Statistik stehen in der ausgeklappten Leiste */
    ${w}:not(.breit) .me :is(.av,.met,.einst),${w}:not(.breit) .me .netz span{display:none}
    ${w}:not(.breit) .me .netz{padding:0 7px;margin:0;max-width:none}
    ${w}:not(.breit) .me .knopf.stk{width:56px;margin:0}
    ${w}:not(.breit) .li{flex-direction:column;justify-content:center;gap:4px;width:84px;min-height:56px;padding:4px 0;border-radius:16px;background:none !important;color:var(--m-onv);font-size:var(--m-lm);font-weight:500;text-align:center}
    ${w}:not(.breit) .blk .li.zieht{background:var(--mn-karte) !important}
    ${w}:not(.breit) .li::before{display:none}
    ${w}:not(.breit) .li > :first-child,${w}:not(.breit) .okids .li.ohne > :first-child{flex:none;box-sizing:content-box;width:24px;height:24px;padding:4px 16px;border-radius:12px;--mdc-icon-size:24px;display:flex;align-items:center;justify-content:center;font-size:20px;transition:background-color .2s}
    ${w}:not(.breit) .li:hover > :first-child{background:rgba(var(--m-rgbon),.08)}
    ${w}:not(.breit) .li.an > :first-child{background:var(--m-pc);color:var(--m-onpc)}
    ${w}:not(.breit) .li.an{color:var(--m-on);font-weight:700}
    ${w}:not(.breit) .li > span{display:block;flex:none;width:100%;box-sizing:border-box;padding:0 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;-webkit-line-clamp:none}
    ${w}:not(.breit) .li > i,${w}:not(.breit) .li .mini,${w}:not(.breit) .gh,${w}:not(.breit) .appdl,${w}:not(.breit) .ordner .omk,${w}:not(.breit) .ordner .pf,${w}:not(.breit) .fk span,${w}:not(.breit) .fk.ng{display:none}
    ${w}:not(.breit) .gneul{display:none}
    ${w}:not(.breit) .kart{align-items:center;width:88px;padding:4px 0;margin-top:8px}
    ${w}:not(.breit) :is(.navo .kart,.navo+.gh+.blk){margin-top:0}
    ${w}:not(.breit) .fuss{bottom:-8px;width:100%;margin:auto 0 -8px;padding:8px 0 12px}
    ${w}:not(.breit) .fkn{justify-content:center}
    ${w}:not(.breit) .fk{flex:none;width:56px}
    ${w}:not(.breit) .nav .ver{width:auto;padding:6px 0 0;text-align:center;font-size:10px;line-height:14px}
    ${w}:not(.breit) .ogr{background:none;padding:0;margin:0;display:flex;flex-direction:column;align-items:center}
    ${w}:not(.breit) .ogr>.ordner{margin:0}
    ${w}:not(.breit) .okids{display:flex;flex-direction:column;align-items:center;background:none}
    ${w}.breit .nav{z-index:21;width:312px;box-sizing:border-box;box-shadow:var(--m-sch3)}
    ha-card:not(.app) ${w}.breit .nav{position:relative}
  `)}
  .ogr .omen{background:var(--m-sfh);border:none;border-radius:16px;box-shadow:var(--m-sch2);padding:8px 0}
  .ogr .omen button{min-height:48px;padding:0 16px;gap:12px;color:var(--m-on);--mdc-icon-size:20px}
  @media (hover:hover){
    .ogr .omen button:hover{background:color-mix(in srgb,var(--m-on) 8%,transparent)}
  }
  .ogr .omen button.rot{color:var(--m-err)}
  :is(.ogr,.add) .omen button.rot.sicher,:is(.ogr,.add) .omen button.rot.sicher ha-icon{background:#dc2626;color:#fff}
`;
const FUE_AG_MENUE = {
  _menueZeichnen(eig, listen, gl) {
    const p = this._person(); const gk = gl.map((l) => 'g:' + l.n);
    const ps = p && this._hass.states[p];
    const name = (ps && ps.attributes.friendly_name) || '';
    const ek = this._hass.states[this._config.einkauf];
    const nav = [];
    if (eig) {
      // Tablet (721 bis 1000 px): Navigation als schmale Schiene, dieser Knopf klappt sie aus
      nav.push(this._menue.schienenKnopf());
      const me = document.createElement('div'); me.className = 'me';
      const mt = document.createElement('span'); mt.className = 'met'; mt.textContent = name;
      const nz = document.createElement('span'); nz.className = 'netz'; nz.setAttribute('role', 'status'); nz.hidden = true;
      const av = this._avatar(p); av.classList.add('einstk'); av.setAttribute('role', 'button'); av.tabIndex = 0; av.title = 'Statistik, Einstellungen und Neuerungen';
      av.addEventListener('click', (ev) => { ev.stopPropagation(); this._einstOffen = !this._einstOffen; this._zeichnen(); });
      // Suche in allen Listen, immer an derselben Stelle (Milans Wunsch 26.12.2026); die Statistik steht im Menü am Profilbild
      const sk = document.createElement('button'); sk.className = 'knopf stk' + (this._suchAn ? ' an' : '');
      sk.title = matchMedia('(hover:hover)').matches ? 'Suchen (/)' : 'Suchen'; sk.setAttribute('aria-label', 'Suchen'); sk.appendChild(fueSym('mdi:magnify', 22));
      sk.addEventListener('click', (ev) => { ev.stopPropagation(); if (this._gezogenBis > Date.now()) return; this._einstOffen = false; this._zeige(this._sicht || 'Mein Tag'); this._sucheAuf(); this._menue.zu(); });
      me.append(av, mt, nz, sk);
      if (this._einstOffen) me.appendChild(this._einstellungen());
      nav.push(me); this._netzMalen(me);
    }
    const eintrag = (sicht, icon, zahl, mit) => {
      const e = document.createElement('div'); e.className = 'li' + (sicht === this._sicht && !this._neuOffen && !this._suchAn && !(this._grpDlg && this._grpDlg.ganz) ? ' an' : '');
      const em = fueListenTeile(this._titel(sicht));
      let i;
      if (em.e) { i = fueEmoEl(em.e); } else { i = document.createElement('ha-icon'); i.setAttribute('icon', icon); }
      const s = document.createElement('span'); s.textContent = em.e ? em.rest : this._titel(sicht); e.title = s.textContent;
      const z = document.createElement('i'); z.textContent = zahl || '';
      e.append(i, s); if (mit) e.appendChild(this._minis(mit)); e.appendChild(z); e.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._zeige(sicht); });
      return e;
    };
    const ekZahl = (st) => (st ? Math.max(0, (+st.state || 0) - fueOffline.zaehltNoch(st.entity_id)) || '' : '');
    if (eig) nav.push(eintrag('Mein Tag', 'mdi:white-balance-sunny', this._zaehl('Mein Tag')));
    nav.push(eintrag('Einkauf', 'mdi:cart-outline', ekZahl(ek)));
    if (eig) {
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const gesehen = new Set(); const eigene = []; const drin = new Set();
      const geteiltEl = (l) => { const k = 'g:' + l.n; const e = eintrag(k, 'mdi:account-multiple-outline', this._zaehl(k), this._hhLeute(l).filter((x) => x !== p)); e.classList.add('sort'); e.dataset.key = k; return e; };
      this._listenRoh().forEach((l) => {
        const g = this._gruppe(l);
        if (!g) { const e = eintrag(l, 'mdi:format-list-bulleted', this._zaehl(l)); e.classList.add('sort'); e.dataset.key = l; eigene.push(e); return; }
        if (gesehen.has(g)) return; gesehen.add(g);
        // Geteilte Listen stehen in der Gruppe zwischen den eigenen
        const kinder = this._listenRoh().filter((x) => this._gruppe(x) === g && !this._leereGruppe(x)).map((x) => { const n = this._gVon(x); return n === null ? x : gl.find((y) => y.n === n); }).filter(Boolean);
        kinder.forEach((x) => { if (x.n) drin.add(x.n); });
        eigene.push(this._ordner(g, kinder, !zu.includes(g), eintrag, geteiltEl));
      });
      const haeuser = fueEkHaeuser(this._hass);
      const geteilt = [
        ...gl.filter((l) => !drin.has(l.n)).map(geteiltEl),
        ...haeuser.map((x) => { const st = this._hass.states[x.list]; return eintrag(`ek:${x.id}`, 'mdi:cart-outline', ekZahl(st), (x.who || []).slice(0, 3).map((n) => `h.${n}`)); }),
        ...this._hhMenue(),
      ];
      // Eigene und geteilte Listen je in einer Fläche; die Überschriften gibt es erst, wenn es beides zu trennen gibt
      const flaeche = (titel, zeilen) => {
        const f = document.createElement('div'); f.className = 'kart blk';
        if (geteilt.length) nav.push(fueText('div', 'gh', titel));
        f.append(...zeilen); nav.push(f);
      };
      // Nicht über i18n-en.js: Das übersetzte sonst auch eine Liste oder Aufgabe, die jemand „Privat“ genannt hat
      if (eigene.length) flaeche(fueDe() ? 'Privat' : 'Private', eigene);
      if (geteilt.length) flaeche('Geteilt', geteilt);
      const wz = this._windowsZiel();
      if (wz && /Windows/.test(navigator.userAgent) && !fueAppSeite()) {
        const app = document.createElement('a'); app.className = 'appdl'; app.href = wz; app.target = '_blank'; app.rel = 'noopener';
        app.title = 'Öffnet einen neuen Tab, dort installiert der Browser „TodoBear“ mit eigenem Fenster und Eintrag im Startmenü';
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
    const ver = document.createElement('div'); ver.className = 'ver'; ver.textContent = `TodoBear ${FUE_VERSION}`;
    // Bleibt unten stehen, die Listen rollen darunter durch
    if (eig) { const fuss = document.createElement('div'); fuss.className = 'fuss'; fuss.append(this._neuKnoepfe(), ver); nav.push(fuss); }
    ver.addEventListener('click', () => { const t = Date.now(); this._verTipp = [...(this._verTipp || []).filter((x) => t - x < 2500), t]; if (this._verTipp.length >= 5) { this._verTipp = []; fueTastatur.diagWechseln(); } });
    // Am PC bleibt das oben stehen, die Listen rollen darunter durch
    if (eig) { const oben = document.createElement('div'); oben.className = 'navo'; const k = document.createElement('div'); k.className = 'kart'; const [rk, me, ...haupt] = nav.splice(0, 4); k.append(...haupt); oben.append(rk, me, k); nav.unshift(oben); }
    this._el.nav.replaceChildren(...nav);
    // Beim Ziehen rollt das Menü am Rand mit. Sichtbar sind Listen nur zwischen dem Kopf (wenn er steht) und dem Fuß
    const rollen = () => {
      const n = this._el.nav; const r = n.getBoundingClientRect(); const o = n.querySelector('.navo'); const u = n.querySelector('.fuss');
      return { el: n, oben: Math.max(r.top, o && getComputedStyle(o).position === 'sticky' ? o.getBoundingClientRect().bottom : 0), unten: u ? u.getBoundingClientRect().top : r.bottom };
    };
    // Jede Fläche sortiert für sich; in eine Gruppe ziehen geht aus beiden
    this._el.nav.querySelectorAll(':scope > .blk').forEach((blk) => this._ziehbar(blk, 'y', false, (keys) => this._sortSpeichern(keys), {
      rollen, orte: (el) => this._ordnerOrte(el),
      finden: (pt, el, mitte, orte) => (el.dataset.key.startsWith('g:') && !this._gInGruppen() ? null : this._ordnerUnter(pt, mitte, orte)),
      ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t.dataset.g),
    }));
    this._el.nav.querySelectorAll('.ogr > .okids').forEach((kids) => {
      const g = kids.parentNode.dataset.g;
      this._ziehbar(kids, 'y', false, (keys) => this._gruppeSort(g, keys), {
        rollen, orte: (el) => this._ordnerOrte(el),
        finden: (pt, el, mitte, orte) => { const o = this._ordnerUnter(pt, mitte, orte); if (o) return o; const r = kids.getBoundingClientRect(); const k = kids.parentNode.querySelector(':scope > .ordner').getBoundingClientRect(); return pt.clientY > r.bottom + 10 || pt.clientY < k.top - 4 || pt.clientX > r.right + 30 ? kids : null; },
        raus: kids,
        ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t === kids ? null : t.dataset.g),
      });
    });
    this._el.chips.replaceChildren(...[...(eig ? ['Mein Tag'] : []), 'Einkauf', ...(eig ? ['Statistik'] : []), ...listen, ...gk, ...(eig ? fueEkHaeuser(this._hass).map((x) => `ek:${x.id}`) : []), ...(eig ? ['+'] : [])].map((l) => {
      const c = document.createElement('div'); c.className = 'chp' + ((l === '+' ? this._neuOffen : l === this._sicht && !this._neuOffen) ? ' an' : '');
      const hl = l.startsWith('ek:') && this._ekHaus(l); const hst = hl && this._hass.states[hl.list];
      const z = hl ? ekZahl(hst) : l === 'Einkauf' ? ekZahl(ek) : l === '+' || l === 'Statistik' ? '' : this._zaehl(l);
      if (l === '+') c.textContent = '+ Liste';
      else { c.appendChild(fueTitelEl(this._titel(l), 16)); if (l.startsWith('g:')) c.insertBefore(fueSym('mdi:account-multiple-outline', 16), c.firstChild); if (z) c.appendChild(document.createTextNode(' ' + z)); }
      if (listen.includes(l) || gk.includes(l)) { c.classList.add('sort'); c.dataset.key = l; }
      c.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; if (l !== '+') { this._zeige(l); return; } if (!this._neuOffen) this._neuVon = this._sicht; this._neuOffen = true; this._sicht = this._ekSicht() ? 'Mein Tag' : this._sicht; this._sel = null; this._zeichnen(); });
      return c;
    }));
    this._ziehbar(this._el.chips, 'x', false, (keys) => this._sortSpeichern(keys));
    { const az = this._appZiel();
      if (az && /Android/.test(navigator.userAgent) && window.top === window && !matchMedia('(display-mode: standalone)').matches) {
        const c = document.createElement('a'); c.className = 'chp appchip'; c.href = az; c.innerHTML = '<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><span>Als App</span>'; this._el.chips.appendChild(c);
      } }
    this._el.chips.style.display = eig ? '' : 'none';
    this._el.nav.style.display = eig ? '' : 'none';
  },
};
