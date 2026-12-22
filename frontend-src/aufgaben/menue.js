// Inhalt des Menüs links: Profil, Listen, Ordner, geteilte Listen, App-Hinweise. Dazu die Chips der Karte im Dashboard.
// Fach, Schiene und Schleier: bausteine/menue.js. Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_MENUE_CSS = `
  .nav{background:transparent;border-right:1px solid var(--divider-color);padding:12px 10px 12px 4px;display:flex;flex-direction:column;gap:2px}
  .me{display:flex;align-items:center;gap:8px;padding:2px 6px 12px;font-size:12px;color:var(--secondary-text-color)}
  .li{display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:9px;cursor:pointer;font-size:14px}
  .li.an{background:rgba(var(--rgb-primary-color),.18)}
  .li ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
  .li i{font-style:normal;margin-left:auto;font-size:12px;color:var(--secondary-text-color)}
  .trenn{height:1px;background:var(--divider-color);margin:6px 4px}
  .neu{color:var(--primary-color);cursor:pointer;padding:8px 9px;font-size:14px}.omen{display:flex;flex-direction:column;margin:2px 6px 6px 26px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:10px;overflow:hidden}.omen button{background:none;border:none;text-align:left;padding:9px 12px;font:inherit;font-size:14px;color:var(--primary-text-color);cursor:pointer;display:flex;gap:8px;align-items:center;--mdc-icon-size:18px}.omen button:hover{background:var(--secondary-background-color)}.omen button.rot{color:var(--error-color,#db4437)}
  .li.neu{--mdc-icon-size:20px}
  .ogr{border-radius:9px}
  .ogr .ordner .pf{--mdc-icon-size:18px;margin-left:2px;color:var(--secondary-text-color);transition:transform .2s ease}
  .ogr.zu .ordner .pf{transform:rotate(-90deg)}
  .ogr .ordner i{margin-left:auto}
  .ogr .ordner .omk{background:none;border:none;padding:0 2px;margin:0;color:var(--secondary-text-color);cursor:pointer;display:flex;opacity:0;--mdc-icon-size:18px}
  .ogr .ordner:hover .omk,.ogr .ordner .omk.an{opacity:1}
  @media (pointer:coarse){
    .ogr .ordner .omk{opacity:1}
  }
  @media (pointer:fine){
    .ogr .ordner .omk{display:none}
    .ogr .ordner:hover .omk,.ogr .ordner .omk.an{display:flex}
    .ogr .ordner:hover>i,.ogr .ordner:has(.omk.an)>i{display:none}
  }
  .okids{overflow:hidden;transition:max-height .25s ease;margin-left:17px;padding-left:3px;border-left:1px solid var(--divider-color)}
  .ogr.zu .okids{max-height:0}
  .okids:has(.zieht){overflow:visible}
  .ogr:has(.okids .zieht){z-index:3;position:relative}
  .ogr.drop>.ordner{background:rgba(var(--rgb-primary-color),.22);outline:1px dashed var(--primary-color);outline-offset:-1px}
  .okids.raus{border-left-color:var(--primary-color)}
  .ogr.zieht{position:relative;z-index:3;box-shadow:var(--m-sch2);background:var(--card-background-color)}
  .ogr.sort{touch-action:pan-x pan-y}
  .li.neu .ng{margin-left:auto;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:0;--mdc-icon-size:20px}
  .li.neu .ng:hover{color:var(--primary-color)}
  .appdl{display:flex;align-items:center;gap:10px;margin-top:12px;padding:8px 9px;border-top:1px solid var(--divider-color);font-size:13px;color:var(--secondary-text-color);text-decoration:none;--mdc-icon-size:18px;border-radius:0 0 8px 8px}
  .appdl:hover{color:var(--primary-color)}
  @media (max-width:720px),(pointer:coarse){
    .appdl{display:none}
  }
  .gh{font-size:11px;color:var(--secondary-text-color);padding:6px 9px 2px;text-transform:uppercase;letter-spacing:.04em}
  .mini{display:inline-flex;margin-left:auto}
  .mini .av{width:20px;height:20px;font-size:11px;margin-left:-5px;border:2px solid var(--secondary-background-color)}
  .li .mini + i{margin-left:6px}
  .kopf .mini .av{width:24px;height:24px;font-size:11px;border-color:var(--card-background-color)}
  @media (max-width:720px){
    .nav{display:none}
    .nav.mn-fach .li{padding-top:13px;padding-bottom:13px}
  }
  @media (min-width:721px){
    :host([seite]) ha-card:not(.app) .nav{position:sticky;top:var(--wrand);max-height:calc(100vh - 2 * var(--wrand));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  }
  .nav{background:var(--m-sfl);border-right:none;border-radius:28px;padding:16px 12px;align-self:start;gap:2px}
  .me{font-size:12px;padding:4px 8px 14px;gap:12px}
  .me .av{width:40px;height:40px;border-radius:14px;font-size:16px;font-weight:800}
  .li{min-height:44px;box-sizing:border-box;padding:8px 16px;gap:14px;border-radius:22px;font-size:14px;font-weight:500;line-height:1.25;transition:background-color .25s var(--m-feder)}
  .li>span{flex:1;min-width:0;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .li:hover{background:rgba(var(--m-rgbon),.08)}
  .li.an{background:var(--m-sc);color:var(--m-onsc);font-weight:700}
  .li.an ha-icon,.li.an i{color:var(--m-onsc)}
  .li ha-icon{--mdc-icon-size:22px;color:var(--m-onv)}
  .li i{font-size:12px;font-weight:600;color:var(--m-onv)}
  .trenn{background:var(--m-olv);margin:10px 16px}
  .gh{font-size:12px;font-weight:600;letter-spacing:.1px;text-transform:none;padding:10px 16px 4px;color:var(--m-onv)}
  .ogr{background:var(--m-sfc);border-radius:24px;padding:2px 0 4px;margin:4px 0}
  .ogr.zu{background:transparent}
  .ogr .li:not(.ordner){min-height:40px;font-size:14px}
  .neu{min-height:48px;display:flex;align-items:center;gap:10px;border-radius:24px;padding:0 16px;font-weight:700;color:var(--m-p)}
  .li.neu{background:transparent}
  .appdl{border-top:none;border-radius:20px;padding:10px 16px}
  .nav .ver{margin-top:auto;padding:20px 16px 4px;font-size:11px;line-height:16px;color:var(--m-onv);opacity:.6;user-select:text}
  .nav .appdl.appand{display:flex;margin-top:10px;min-height:48px;box-sizing:border-box;background:var(--m-pc);color:var(--m-onpc);border-radius:24px;padding:0 16px;gap:12px;font-size:14px;font-weight:600;--mdc-icon-size:20px}
  .me{position:relative}
  .me .av.einstk{cursor:pointer}
  .einst{position:absolute;left:0;right:0;top:52px;z-index:30;background:var(--m-sfh);color:var(--m-on);border-radius:16px;box-shadow:var(--m-schatten);padding:10px 14px 12px}
  .einst .eh{font-size:12px;font-weight:600;color:var(--m-onv);margin-bottom:6px}
  .einst .ez{display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:14px;min-height:36px;cursor:pointer}
  .einst input{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:44px;height:26px;border-radius:13px;background:var(--m-sfh);border:2px solid var(--m-ol);box-sizing:border-box;position:relative;cursor:pointer;transition:background-color .2s,border-color .2s}
  .einst input::after{content:'';position:absolute;left:4px;top:50%;width:14px;height:14px;margin-top:-7px;border-radius:50%;background:var(--m-ol);transition:left .2s var(--m-feder),width .2s,height .2s,margin .2s,background-color .2s}
  .einst input:checked{background:var(--m-p);border-color:var(--m-p)}
  .einst input:checked::after{left:20px;width:18px;height:18px;margin-top:-9px;background:var(--m-onp)}
  .einst input:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  @media (min-width:721px){
    .nav{padding:12px 10px}
    .me{padding:2px 6px 10px;gap:10px}
    .me .av{width:34px;height:34px;border-radius:12px;font-size:16px}
    .einst{top:44px}
    .li{min-height:38px;padding:7px 14px;gap:12px;font-size:14px;border-radius:19px}
    .li ha-icon{--mdc-icon-size:20px}
    .li i{font-size:12px}
    .trenn{margin:8px 14px}
    .neu{min-height:40px;padding:0 14px;font-size:14px}
  }
  @media (min-width:721px){
    ha-card.app .nav{position:sticky;top:20px;height:calc(100vh - 40px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  }
  .me .netz{margin-left:auto;max-width:190px}
  .me .knopf.stk{margin-left:auto;flex:none;width:40px;height:40px;min-width:40px;padding:0;border:0;border-radius:20px;background:var(--m-sfh);color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px}
  .me .netz:not([hidden])+.knopf.stk{margin-left:8px}
  .me .knopf.stk:active{border-radius:12px}
  .me .knopf.stk.an{background:var(--m-sc);color:var(--m-onsc)}
  @media (max-width:720px){
    .nav.mn-fach .li{padding-top:8px;padding-bottom:8px}
  }
  @media (min-width:721px) and (max-width:1000px){
    .w:not(.breit) .nav{padding:8px 4px;align-items:center;gap:4px;border-radius:24px}
    .w:not(.breit) .me{flex-direction:column;padding:4px 0 8px;gap:6px}
    .w:not(.breit) .me .met,.w:not(.breit) .me .netz span{display:none}
    .w:not(.breit) .me .netz{padding:0 7px;max-width:none}
    .w:not(.breit) .me .knopf.stk{margin-left:0}
    .w:not(.breit) .einst{right:auto;width:280px}
    .w:not(.breit) .li{flex-direction:column;justify-content:center;gap:4px;width:84px;min-height:56px;padding:4px 0;border-radius:16px;background:none !important;color:var(--m-onv);font-size:var(--m-lm);font-weight:500;text-align:center}
    .w:not(.breit) .li::before{display:none}
    .w:not(.breit) .li > :first-child{flex:none;box-sizing:content-box;width:24px;height:24px;padding:4px 16px;border-radius:16px;--mdc-icon-size:24px;display:flex;align-items:center;justify-content:center;font-size:20px;transition:background-color .2s}
    .w:not(.breit) .li:hover > :first-child{background:rgba(var(--m-rgbon),.08)}
    .w:not(.breit) .li.an > :first-child{background:var(--m-sc);color:var(--m-onsc)}
    .w:not(.breit) .li.an{color:var(--m-on);font-weight:700}
    .w:not(.breit) .li > span{display:block;flex:none;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;-webkit-line-clamp:none}
    .w:not(.breit) .li > i,.w:not(.breit) .li .mini,.w:not(.breit) .gh,.w:not(.breit) .appdl,.w:not(.breit) .ordner .omk,.w:not(.breit) .ordner .pf,.w:not(.breit) .li .ng{display:none}
    .w:not(.breit) .trenn{width:56px;margin:6px auto}
    .w:not(.breit) .nav .ver{width:84px;padding:16px 0 4px;text-align:center;font-size:10px;line-height:14px}
    .w:not(.breit) .ogr{background:none;padding:0;margin:0;display:flex;flex-direction:column;align-items:center}
    .w:not(.breit) .okids{display:flex;flex-direction:column;align-items:center}
    .w.breit .nav{z-index:21;width:284px;box-sizing:border-box;box-shadow:var(--m-sch3)}
    ha-card:not(.app) .w.breit .nav{position:relative}
  }
  .ogr .omen{background:var(--m-sfc);border:none;border-radius:16px;box-shadow:var(--m-sch2);padding:8px 0}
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
      const mt = document.createElement('span'); mt.className = 'met'; mt.textContent = `${name} · nur für dich`;
      const nz = document.createElement('span'); nz.className = 'netz'; nz.setAttribute('role', 'status'); nz.hidden = true;
      const av = this._avatar(p); av.classList.add('einstk'); av.setAttribute('role', 'button'); av.tabIndex = 0; av.title = 'Einstellungen für dieses Gerät';
      av.addEventListener('click', (ev) => { ev.stopPropagation(); this._einstOffen = !this._einstOffen; this._zeichnen(); });
      // Statistik: runder Knopf rechts neben dem Profil (Milans Wunsch 20.12.2026)
      const sk = document.createElement('button'); sk.className = 'knopf stk' + (this._sicht === 'Statistik' && !this._neuOffen ? ' an' : '');
      sk.title = 'Statistik'; sk.setAttribute('aria-label', 'Statistik'); sk.appendChild(fueSym('mdi:chart-box-outline', 22));
      sk.addEventListener('click', (ev) => { ev.stopPropagation(); if (this._gezogenBis > Date.now()) return; this._grpDlg = null; this._sicht = 'Statistik'; this._sel = null; this._neuOffen = false; this._einstOffen = false; this._zeichnen(); this._menue.gleichZu(); });
      me.append(av, mt, nz, sk);
      if (this._einstOffen) me.appendChild(this._einstellungen());
      nav.push(me); this._netzMalen(me);
    }
    const eintrag = (sicht, icon, zahl, mit) => {
      const e = document.createElement('div'); e.className = 'li' + (sicht === this._sicht && !this._neuOffen ? ' an' : '');
      const em = fueEmoji(this._titel(sicht));
      let i;
      if (em.e) { i = fueEmoEl(em.e); } else { i = document.createElement('ha-icon'); i.setAttribute('icon', icon); }
      const s = document.createElement('span'); s.textContent = em.e ? em.rest : this._titel(sicht);
      const z = document.createElement('i'); z.textContent = zahl || '';
      e.append(i, s); if (mit) e.appendChild(this._minis(mit)); e.appendChild(z); e.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._grpDlg = null; this._sicht = sicht; this._sel = null; this._neuOffen = false; this._zeichnen(); });
      return e;
    };
    if (eig) nav.push(eintrag('Mein Tag', 'mdi:white-balance-sunny', this._zaehl('Mein Tag')));
    nav.push(eintrag('Einkauf', 'mdi:cart-outline', ek ? ek.state : ''));
    if (eig) {
      const tr = document.createElement('div'); tr.className = 'trenn'; nav.push(tr);
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const gesehen = new Set();
      listen.forEach((l) => {
        const g = this._gruppe(l);
        if (!g) { const e = eintrag(l, 'mdi:format-list-bulleted', this._zaehl(l)); e.classList.add('sort'); e.dataset.key = l; nav.push(e); return; }
        if (gesehen.has(g)) return; gesehen.add(g);
        nav.push(this._ordner(g, listen.filter((x) => this._gruppe(x) === g), !zu.includes(g), eintrag));
      });
      if (gl.length) {
        const gh = document.createElement('div'); gh.className = 'gh'; gh.textContent = 'Geteilt'; nav.push(gh);
        gl.forEach((l) => { const k = 'g:' + l.n; const e = eintrag(k, 'mdi:account-multiple-outline', this._zaehl(k), (l.p || []).filter((x) => x !== p)); e.classList.add('sort'); e.dataset.key = k; nav.push(e); });
      }
      nav.push(this._neuListe(listen));
      if (/Windows/.test(navigator.userAgent) && !/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) && !fueAppSeite()) {
        const app = document.createElement('a'); app.className = 'appdl';
        // Installer: von der Integration für diese Instanz erzeugt. Beim Klick einen kurz gültigen signierten Link
        // holen und laden.
        app.href = '#';
        app.addEventListener('click', (ev) => {
          ev.preventDefault();
          const pfad = `/api/todo_app/windows?origin=${encodeURIComponent(location.origin)}`;
          this._hass.callWS({ type: 'auth/sign_path', path: pfad, expires: 120 }).then((r) => {
            const a = document.createElement('a'); a.href = r.path; a.download = fueDe() ? 'ToDo-installieren.cmd' : 'ToDo-install.cmd';
            document.body.appendChild(a); a.click(); a.remove();
          }).catch(() => {});
        });
        app.title = 'Lädt den Installer herunter: Doppelklick richtet „To Do“ im Startmenü, auf dem Desktop und in der Taskleiste ein';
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
    const ver = document.createElement('div'); ver.className = 'ver'; ver.textContent = `TodoBear ${FUE_VERSION}`; nav.push(ver);
    ver.addEventListener('click', () => { const t = Date.now(); this._verTipp = [...(this._verTipp || []).filter((x) => t - x < 2500), t]; if (this._verTipp.length >= 5) { this._verTipp = []; fueTastatur.diagWechseln(); } });
    this._el.nav.replaceChildren(...nav);
    this._ziehbar(this._el.nav, 'y', false, (keys) => this._sortSpeichern(keys), {
      finden: (pt, el) => (el.classList.contains('ogr') ? null : this._ordnerUnter(pt, el)),
      ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t.dataset.g),
    });
    this._el.nav.querySelectorAll(':scope > .ogr > .okids').forEach((kids) => {
      const g = kids.parentNode.dataset.g;
      this._ziehbar(kids, 'y', false, (keys) => this._gruppeSort(g, keys), {
        finden: (pt, el) => { const o = this._ordnerUnter(pt, el); if (o) return o.dataset.g === g ? null : o; const r = kids.getBoundingClientRect(); const k = kids.parentNode.querySelector(':scope > .ordner').getBoundingClientRect(); return pt.clientY > r.bottom + 10 || pt.clientY < k.top - 4 || pt.clientX > r.right + 30 ? kids : null; },
        ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t === kids ? null : t.dataset.g),
      });
    });
    this._el.chips.replaceChildren(...[...(eig ? ['Mein Tag'] : []), 'Einkauf', ...(eig ? ['Statistik'] : []), ...listen, ...gk, ...(eig ? ['+'] : [])].map((l) => {
      const c = document.createElement('div'); c.className = 'chp' + ((l === '+' ? this._neuOffen : l === this._sicht && !this._neuOffen) ? ' an' : '');
      const z = l === 'Einkauf' ? (ek ? ek.state : '') : l === '+' || l === 'Statistik' ? '' : this._zaehl(l);
      if (l === '+') c.textContent = '+ Liste';
      else { c.appendChild(fueTitelEl(this._titel(l), 16)); if (l.startsWith('g:')) c.insertBefore(fueSym('mdi:account-multiple-outline', 16), c.firstChild); if (z) c.appendChild(document.createTextNode(' ' + z)); }
      if (listen.includes(l) || gk.includes(l)) { c.classList.add('sort'); c.dataset.key = l; }
      c.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; if (l === '+') { if (!this._neuOffen) this._neuVon = this._sicht; this._neuOffen = true; this._sicht = this._sicht === 'Einkauf' ? 'Mein Tag' : this._sicht; } else { this._sicht = l; this._neuOffen = false; } this._sel = null; this._zeichnen(); });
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
