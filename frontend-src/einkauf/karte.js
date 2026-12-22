class FueEinkauf extends HTMLElement {
  setConfig(config) {
    this._user = config || {};
    this._config = { entity: '', konfig: '', historie: '', ...config };
    this._stat = false; this._statArt = 'monat'; this._statVers = 0; this._hItems = null;
    fueM3Schrift();
    this._tab = fueMerk('fue-einkauf-tab'); this._gross = fueMerk('fue-einkauf-gross') === '1'; this._wagen = false; this._offen = null; this._items = []; this._abhaken = new Set();
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>
      :host{display:block}
      ${FUE_EMO_CSS}
      ${FUE_VK_CSS}
      ha-card{padding:12px 12px 14px}
      :host([eingebettet]) ha-card{padding:0;background:transparent;border:none;box-shadow:none}
      .hd{display:flex;align-items:center;gap:8px;padding:2px 4px 10px}
      .hd b{flex:1;font-size:22px;font-weight:500}
      .knopf{font:inherit;font-size:12px;padding:6px 11px;border-radius:6px;border:none;cursor:pointer;background:var(--secondary-background-color);color:var(--primary-text-color)}
      .knopf.an{background:var(--green-color);color:#fff}
      .tabs{display:flex;gap:6px;overflow-x:auto;padding:0 2px 10px;scrollbar-width:none}
      .tab{flex:none;padding:7px 12px;border-radius:6px;background:var(--secondary-background-color);font-size:14px;cursor:pointer;border:1px solid transparent;color:var(--secondary-text-color)}
      .tab.an{border-color:var(--primary-color);color:var(--primary-text-color)}
      .tab i{font-style:normal;font-size:11px;margin-left:5px;opacity:.7}
      .add{display:flex;gap:6px;background:var(--secondary-background-color);border-radius:14px;padding:6px 6px 6px 12px;margin:0 0 4px;align-items:center}
      .add input{flex:1;min-width:0;background:transparent;border:none;color:var(--primary-text-color);font:inherit;font-size:15px;outline:none;height:32px}
      .add{padding:8px 8px 8px 14px} .add input{font-size:16px;height:38px}
      .add{background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);box-shadow:0 2px 10px rgba(0,0,0,.25);transition:border-color .15s,box-shadow .15s}
      .add:focus-within{border-color:rgba(var(--rgb-primary-text-color,255,255,255),.38)}
      .add input::placeholder{color:var(--secondary-text-color);opacity:1}
      .add button{background:var(--primary-color);color:var(--text-primary-color,#fff);border:none;border-radius:10px;height:34px;width:40px;font-size:20px;cursor:pointer}
      .hint{font-size:11px;color:var(--secondary-text-color);padding:2px 8px 8px}
      .fil{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--secondary-text-color);padding:0 6px 6px}
      .fil .av{cursor:pointer;opacity:.35}.fil .av.an{opacity:1}
      .grp{display:flex;align-items:center;gap:8px;margin:10px 4px 4px;font-size:12px;color:var(--secondary-text-color)}
      .grp:after{content:"";flex:1;height:1px;background:var(--divider-color)}
      .wr{position:relative;margin:5px 0;border-radius:13px;overflow:hidden}
      .wr.wartet{opacity:0}
      .wbg{position:absolute;inset:1px;border-radius:12px;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 16px;font-size:13px;color:#fff;background:transparent}
      .wbg.gruen{background:var(--green-color,#4caf50)}.wbg.rot{background:#dc2626}
      .wbg .wl{opacity:0}.wbg.gruen .wl{opacity:1}
      .wd{height:100%;width:96px;border:none;background:transparent;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;opacity:0}
      .wbg.rot .wd{opacity:1}
      .wr > .it{position:relative;margin:0;touch-action:pan-y}
      .it{display:flex;align-items:center;gap:12px;background:var(--secondary-background-color);border-radius:13px;padding:13px 12px;margin:5px 0;cursor:pointer;border-left:3px solid transparent;user-select:none;font-size:16px;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent}
      .it:active{transform:scale(.985)}
      .gross .it{padding:17px 14px;font-size:22px}
      .lkopf{display:flex;align-items:center;gap:12px;padding:2px 4px 6px;width:100%}
      .lkopf select{appearance:none;-webkit-appearance:none;font:inherit;font-size:22px;font-weight:500;color:var(--primary-text-color);background:transparent;border:none;padding:4px 26px 4px 0;cursor:pointer;outline:none;min-width:0;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 12px) 55%,calc(100% - 6px) 55%;background-size:6px 6px;background-repeat:no-repeat}
      .lkopf select option{font-size:16px;background:var(--card-background-color)}
      .lkopf span{margin-left:auto;font-size:14px;color:var(--secondary-text-color);white-space:nowrap}
      .it.tick{background:rgba(var(--rgb-green-color,76,175,80),.16)}
      .it.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
      .it.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
      .it.tick .nm{animation:fue-ek-grau .2s ease-out}
      .it.raus{opacity:0;transform:translateX(28px)}
      @keyframes fue-ek-pop{0%{transform:scale(.7)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
      @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
      @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
      @media (prefers-reduced-motion: reduce){.it,.it.tick .cb,.it.tick .cb path,.it.tick .nm{animation:none;transition:none}.it.tick .cb path{stroke-dashoffset:0}}
      .it.dr{border-left-color:var(--red-color,#f44336)}
      .cb{width:26px;height:26px;border-radius:8px;border:2px solid var(--secondary-text-color);flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;transition:background-color .15s,border-color .15s;position:relative;cursor:pointer}
      .cb::after{content:'';position:absolute;inset:-10px}
      .gross .cb{width:30px;height:30px}
      .it.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .it.ok .nm{text-decoration:line-through;color:var(--secondary-text-color)}
      .nm{flex:1;min-width:0;line-height:1.25}
      .nm span{color:var(--secondary-text-color)}
      .sub{display:block;font-size:11px;color:var(--secondary-text-color);margin-top:1px}
      .av{width:24px;height:24px;border-radius:50%;font-size:11px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;color:#fff;flex:none}
      .mehr{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;padding:0 2px}
      .wr.auf{border-radius:13px 13px 0 0;margin-bottom:0}.wr.auf > .it{border-radius:13px 13px 0 0}
      .ed{background:var(--card-background-color);border:1px solid var(--divider-color);border-top:none;border-radius:0 0 13px 13px;padding:12px;margin:0 0 8px}
      .ed textarea.notiz{box-sizing:border-box;width:100%;background:var(--m-sfh,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-radius:14px;font:inherit;font-size:15px;line-height:20px;padding:10px 12px;outline:none;resize:vertical}.ed textarea.notiz:focus{outline:2px solid var(--m-p,var(--primary-color))}
      .nrow{display:grid;grid-template-columns:1fr 84px;gap:8px}
      .ed input,.ed select{box-sizing:border-box;width:100%;min-width:0;background:var(--input-fill-color,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-bottom:1px solid var(--input-idle-line-color,var(--divider-color));border-radius:4px 4px 0 0;font:inherit;font-size:15px;padding:9px 10px;height:40px;outline:none}
      .ed select{appearance:none;-webkit-appearance:none;padding-right:28px;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 15px) 17px,calc(100% - 10px) 17px;background-size:5px 5px;background-repeat:no-repeat;cursor:pointer}
      .ed input:focus,.ed select:focus{border-bottom:2px solid var(--primary-color)}
      .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
      .fd{display:block}.fd > span,.ft{display:block;font-size:11px;color:var(--secondary-text-color);margin:8px 0 5px}
      .fuer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px}.fuer .ft{margin:0 4px 0 0}
      .pa{width:30px;height:30px;font-size:12px;cursor:pointer;opacity:.4;border:2px solid transparent;box-sizing:border-box;transition:opacity .15s}
      .pa.an{opacity:1;border-color:var(--primary-text-color)}
      .pa.alle{width:auto;height:30px;padding:0 11px;border-radius:15px;background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;font-size:12px}
      .fuer .sp{flex:1}
      .fl{display:inline-flex;align-items:center;gap:5px;--mdc-icon-size:18px;font:inherit;font-size:14px;height:34px;padding:0 11px;border-radius:8px;border:1px solid var(--divider-color);background:none;color:var(--secondary-text-color);cursor:pointer}
      .fl.an{border-color:var(--orange-color,#ef6c00);color:var(--orange-color,#ff9800);background:rgba(255,152,0,.1)}
      .eweg{min-width:34px;height:34px;padding:0;border-radius:17px;border:none;background:none;color:var(--red-color,#f44336);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:19px;font:inherit;transition:background-color .15s,color .15s,padding .22s cubic-bezier(.2,.8,.2,1)}
      .eweg .sk{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-size:14px;font-weight:600;transition:max-width .22s cubic-bezier(.2,.8,.2,1),opacity .15s,margin .22s}
      .eweg.sicher{background:#dc2626;color:#fff;padding:0 12px 0 9px}
      .eweg.sicher .sk{max-width:80px;opacity:1;margin-left:5px}
      .chip{font:inherit;font-size:12px;padding:4px 9px;border-radius:5px;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);cursor:pointer}
      .chip.an{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color,#fff)}
      .chip.weg{color:var(--red-color,#f44336)}
      .leer{text-align:center;color:var(--secondary-text-color);padding:26px 0}
      .wagen{display:flex;justify-content:space-between;margin:12px 0 0;padding:9px 12px;border-radius:12px;background:var(--secondary-background-color);font-size:12px;color:var(--secondary-text-color);cursor:pointer}
      .wagen button{font:inherit;font-size:12px;background:none;border:none;color:var(--primary-color);cursor:pointer}
      .led .lz{background:var(--secondary-background-color);border-radius:12px;margin:5px 0;padding:2px 0}
      .led .zz{display:flex;align-items:center;gap:8px;padding:9px 10px;cursor:pointer}
      .led .zz b{flex:1;font-weight:500;font-size:16px}
      .led .griff{color:var(--secondary-text-color);letter-spacing:-3px;padding:2px 6px 2px 2px;cursor:grab;user-select:none}
      .led .stern{background:none;border:none;cursor:pointer;color:var(--secondary-text-color);padding:0 4px}.led .stern.an{color:#ffca28}
      .led .ld{padding:0 12px 12px 30px}
      .led .ld label{display:block;font-size:11px;color:var(--secondary-text-color);margin:10px 0 4px}
      .led input{box-sizing:border-box;width:100%;background:var(--card-background-color);color:var(--primary-text-color);border:1px solid var(--divider-color);border-radius:8px;font:inherit;font-size:14px;padding:7px 9px}
      .led .chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
      .led .chips input{width:120px}
      .led .ab{display:flex;align-items:center;gap:8px;background:var(--card-background-color);border-radius:8px;padding:6px 8px;margin:3px 0;font-size:14px}
      .led .ab span.t{flex:1}
      .led .ab .x,.led .chip .x{cursor:pointer;color:var(--secondary-text-color)}
      .led .zieht{opacity:.6;outline:2px dashed var(--primary-color);outline-offset:-2px}
      .led .hint{padding:2px 4px 8px}
      .led .unten{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
      .st{container-type:inline-size}
      @media (max-width:720px){
        :host([eingebettet]) ha-card{padding-bottom:86px;background:transparent;border:none;box-shadow:none}
        :host([eingebettet]) .eingabe{transition:transform .12s ease-out;position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:6}
        :host([eingebettet]) .eingabe .add{background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);padding:8px 8px 8px 14px;margin:0}
        .eingabe .add input{height:42px}
        :host([eingebettet]) .eingabe .hint{display:none}
      }
      .stk{display:flex;align-items:center;justify-content:center;gap:6px;margin:10px 0 0;padding:9px 12px;border-radius:12px;font-size:13px;color:var(--secondary-text-color);cursor:pointer;border:1px dashed var(--divider-color)}
      .st{margin-top:10px}
      .st .k{display:flex;align-items:center;gap:6px;margin-bottom:6px}
      .st .k b{flex:1;font-size:16px;font-weight:500;white-space:nowrap}
      .st .k .knopf{flex:none}
      .st .nav{display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;margin:0 0 10px}
      .st .nav span{min-width:140px;text-align:center;white-space:nowrap}
      .st .nav button{background:none;border:none;color:var(--primary-text-color);cursor:pointer;padding:2px 12px;line-height:1}
      .st .nav button:disabled{opacity:.25;cursor:default}
      .st .m{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:6px}
      .st .m div{background:var(--secondary-background-color);border-radius:10px;padding:8px 10px;min-width:0}
      .st .m b{display:block;font-size:22px;font-weight:500;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .st .m b.lang{font-size:14px;line-height:1.53}
      .st .m span{display:block;font-size:11px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      @container (min-width:520px){.st .m{grid-template-columns:repeat(4,minmax(0,1fr))}}
      .st .h{font-size:11px;color:var(--secondary-text-color);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.04em}
      .st .bars{display:flex;align-items:flex-end;gap:4px;height:112px;padding-top:16px;box-sizing:border-box}
      .st .bars div{flex:1;background:rgba(var(--rgb-primary-color),.45);border-radius:3px 3px 0 0;min-height:2px;position:relative;cursor:pointer}
      .st .bars div.an{background:var(--primary-color)}
      .st .bars div i{position:absolute;top:-15px;left:0;right:0;text-align:center;font-style:normal;font-size:11px;color:var(--secondary-text-color)}
      .st .lbl{display:flex;gap:4px;font-size:11px;color:var(--secondary-text-color);margin-top:3px}.st .lbl span{flex:1;text-align:center}
      .st .hb{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr) auto;gap:8px;align-items:center;margin:5px 0;font-size:13px;line-height:1.2}
      .st .hb span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word;hyphens:auto}
      .st .hb em{min-width:28px}
      .st .hb i{display:block;height:10px;border-radius:5px;min-width:3px;transition:width .4s ease}
      .st .hb em{font-style:normal;color:var(--secondary-text-color);text-align:right;font-size:12px}
      .st .sp{display:grid;grid-template-columns:minmax(0,1fr);gap:0 24px}
      .st .sp > div{min-width:0}
      .st .nix{color:var(--secondary-text-color);font-size:14px;padding:6px 0}
      @container (min-width:640px){.st .sp{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
      ${FUE_M3_BASIS}${FUE_M3_EINKAUF}${FUE_AW_CSS}
    </style><ha-card><div class="hd"><b id="titel">Einkauf</b><button class="knopf sym" id="ledit" title="Läden bearbeiten" aria-label="Läden bearbeiten"><ha-icon icon="mdi:store-edit-outline"></ha-icon></button><button class="knopf sym" id="wahl" title="Auswählen" aria-label="Auswählen"><ha-icon icon="mdi:checkbox-multiple-marked-outline"></ha-icon></button><button class="knopf" id="modus" title="Einkaufsmodus" aria-label="Einkaufsmodus"><ha-icon icon="mdi:cart-check"></ha-icon><span class="kt">Einkaufsmodus</span></button></div>
      <div class="tabs"></div>
      <div class="eingabe"><div class="add"><input placeholder="Hafermilch 2× bei dm" enterkeyhint="done" autocapitalize="sentences"><button aria-label="Hinzufügen"><ha-icon icon="mdi:plus"></ha-icon></button><div class="vk" hidden></div></div>
      <div class="hint">Laden, Menge und Person werden aus dem Text erkannt, auch per Alexa</div></div>
      <div class="fil"></div><div class="liste"></div><div class="wagen"></div><div class="stk"></div><div class="st"></div></ha-card>`;
    const r = this.shadowRoot;
    this._el = { tabs: r.querySelector('.tabs'), eingabe: r.querySelector('.eingabe'), inp: r.querySelector('input'), fil: r.querySelector('.fil'), liste: r.querySelector('.liste'), wagen: r.querySelector('.wagen'), stk: r.querySelector('.stk'), st: r.querySelector('.st'), card: r.querySelector('ha-card'), modus: r.querySelector('#modus'), wahl: r.querySelector('#wahl') };
    r.querySelector('.add button').addEventListener('mousedown', (e) => e.preventDefault());
    r.querySelector('.add button').addEventListener('click', () => { this._hinzu(); this._el.inp.focus(); });
    this._el.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._hinzu(); });
    // Vorschläge: beim Antippen des Felds „Oft gekauft“, beim Tippen passende Artikel. Ein Tipp darauf lässt den
    // Fokus im Feld (Tastatur bleibt offen).
    this._el.vk = r.querySelector('.vk');
    const vkAuf = () => { this._vkOffen = true; this._hAbo(); this._vorschlaege(); };
    this._el.inp.addEventListener('focus', vkAuf);
    this._el.inp.addEventListener('input', () => (this._vkOffen ? this._vorschlaege() : vkAuf()));
    this._el.inp.addEventListener('blur', () => setTimeout(() => { if (this.shadowRoot.activeElement !== this._el.inp) { this._vkOffen = false; this._vorschlaege(); } }, 150));
    this._el.inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this._vkOffen = false; this._vorschlaege(); } });
    ['pointerdown', 'mousedown'].forEach((t) => this._el.vk.addEventListener(t, (e) => e.preventDefault()));
    fueTastaturLeiste(this._el.eingabe, this._el.inp, () => this.hasAttribute('eingebettet') && window.matchMedia('(max-width:720px)').matches,
      (schliessen) => { if (!this.hasAttribute('leiste')) return false; if (schliessen) this.dispatchEvent(new CustomEvent('fue-ek-zu')); return true; });
    // Hat das versteckte Feld den Fokus (z. B. Tastatur nach dem Zurückkehren in die App), Feld zeigen statt ins Leere zu tippen
    this._el.inp.addEventListener('focus', () => { if (this.hasAttribute('leiste') && !this.hasAttribute('eingeben')) this.dispatchEvent(new CustomEvent('fue-ek-auf')); });
    fueTastatur.an((m) => { this._el.liste.style.paddingBottom = m.unten > 0 && this.hasAttribute('eingebettet') && window.matchMedia('(max-width:720px)').matches ? `${m.unten + 96}px` : ''; });
    r.querySelector('#ledit').addEventListener('click', () => this._laedenUmschalten());
    this._el.modus.addEventListener('click', () => this._modus(!this._gross, true));
    this._el.wahl.addEventListener('click', () => this._awStart());
    this._el.card.addEventListener('pointerdown', () => { if (this._gross) this._beruehrt(); }, { passive: true });
    this._pf = null;
  }
  set hass(hass) {
    fueSprache(hass); fueI18n(this.shadowRoot); fueNeueVersion.hass(hass);
    if (fueOhneApp(this, hass)) return;
    const erst = !this._hass;
    this._hass = hass;
    this._appAnwenden(hass);
    this.toggleAttribute('hell', !!(hass.themes && hass.themes.darkMode === false));
    if (!this.hasAttribute('eingebettet')) {
      // eigene Karte im Dashboard: Farben aus dem HA-Thema, Kartenfläche, Rahmen und Radius wie die anderen HA-Karten
      const cs = fueFarben(this, hass, [this]);
      if (cs) {
        const g = (k) => cs.getPropertyValue(k).trim(); const setz = (k, v) => (v ? this.style.setProperty(k, v) : this.style.removeProperty(k));
        setz('--fue-k-bg', g('--ha-card-background') || g('--card-background-color')); setz('--fue-k-r', g('--ha-card-border-radius'));
        setz('--fue-k-bc', g('--ha-card-border-color') || g('--divider-color')); setz('--fue-k-bw', g('--ha-card-border-width')); setz('--fue-k-sh', g('--ha-card-box-shadow'));
      }
    }
    if (erst && this.isConnected) this._abo();
    fueOffline.abbild(hass);
    // Historie für Vorschläge, Statistik und das Einordnen ohne Netz höchstens alle 12 Stunden neu merken
    if (!this._hUnsub && !this._hPlan && this._config.historie && fueOffline.verbunden() && fueOffline.alt(this._config.historie, 12 * 3600000)) {
      this._hPlan = setTimeout(() => { this._hPlan = null; if (this.isConnected && fueOffline.verbunden()) this._hAbo(); }, 5000);
    }
    this._platzhalter();
    const k = hass.states[this._config.konfig];
    const key = k ? JSON.stringify(k.attributes) : '';
    if (key !== this._kkey) { this._kkey = key; this._zeichnen(); }
  }
  /** Integration eingerichtet: Listen und Konfiguration von ihr (ausdrücklich gesetzte Kartenoptionen haben Vorrang) */
  _appAnwenden(hass) {
    if (this._appId) return;
    const app = fueApp(hass); if (!app) return;
    this._appId = app.id; const l = app.a.lists || {};
    this._config = { ...this._config, entity: l.shopping || '', konfig: app.id, historie: l.history || '', ...this._user };
  }
  _wagenBis() { return Math.max(fueKA(this._hass.states[this._config.konfig]).wagen * 1000, fueOffline.wagen()); }
  _wagenAus() { return this._svc('todo_app', 'hide_cart', {}); }
  connectedCallback() {
    this._fbT = undefined;
    if (!this._groesse) this._groesse = () => this._fuellen();
    window.addEventListener('resize', this._groesse);
    if (this._hass && !this._unsub) this._abo();
    fueZiehen(this, () => this._aktualisieren());
    if (this._gross) {
      const z = +(fueMerk('fue-einkauf-zuletzt') || 0);
      if (z && Date.now() - z > 45 * 60000) this._modus(false); else { fueWach(true); this._beruehrt(); }
    }
    if (!this._sichtbar) {
      this._sichtbar = () => {
        if (document.hidden || !this._gross) return;
        const z = +(fueMerk('fue-einkauf-zuletzt') || 0);
        if (z && Date.now() - z > 45 * 60000) this._modus(false);
      };
    }
    document.addEventListener('visibilitychange', this._sichtbar);
  }
  _fuellen() { /* Leiste ist am Handy position: fixed, keine Höhenrechnung nötig */ }
  _modus(an, vonHand) {
    this._gross = an; fueMerk('fue-einkauf-gross', an ? '1' : '0'); this._offen = null;
    if (an && vonHand && this._tab === 'Alle') this._tab = this._meisterLaden() || this._tab;
    // Die anderen erfahren, dass hier jemand einkauft (die Integration entscheidet, ob und an wen)
    if (an && vonHand && fueApp(this._hass)) this._hass.callService('todo_app', 'shopping_started', this._tab && this._tab !== 'Alle' ? { store: this._tab } : {}).catch(() => {});
    if (an) this._beruehrt(); else clearTimeout(this._modusUhr);
    fueWach(an && this.isConnected);
    if (this._hass) this._zeichnen();
  }
  _beruehrt() {
    fueMerk('fue-einkauf-zuletzt', String(Date.now()));
    clearTimeout(this._modusUhr);
    this._modusUhr = setTimeout(() => { if (this._gross) this._modus(false); }, 45 * 60000);
  }
  _meisterLaden() {
    const z = {};
    this._items.filter((i) => i.status === 'needs_action').forEach((i) => { const m = this._meta(i); const l = m ? this._laden(m.l) : ''; if (l) z[l] = (z[l] || 0) + 1; });
    return Object.keys(z).sort((a, b) => z[b] - z[a])[0] || '';
  }
  disconnectedCallback() {
    if (this._groesse) { window.removeEventListener('resize', this._groesse);  }
    if (this._sichtbar) document.removeEventListener('visibilitychange', this._sichtbar);
    clearTimeout(this._modusUhr); fueWach(false);
    if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
    if (this._hUnsub) { this._hUnsub.then((u) => u && u()).catch(() => {}); this._hUnsub = null; this._hItems = null; }
  }
  _aktualisieren() {
    if (!fueOffline.verbunden()) { try { this._hass.connection.reconnect(true); } catch (e) { /* egal */ } return fuePause(1500).then(() => fueOffline.leeren()); }
    return Promise.all([fueNeuAbo(this, '_unsub', () => this._abo()), fueEingangAbrufen(this._hass)]).then(() => fuePause(3500));
  }
  _abo() {
    fueOffline.anmelden(this._hass); fueOffline.konfig({ einkauf: this._config.entity, historie: this._config.historie || '' });
    if (!this._offH) { this._offH = () => { this._items = fueOffline.sicht(this._config.entity); this._bald(); }; window.addEventListener('fue-offline', this._offH); }
    if (!(this._items && this._items.length)) { const c = fueOffline.sicht(this._config.entity); if (c.length) { this._items = c; this._zeichnen(); } }
    this._unsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(this._config.entity, (m && m.items) || []); this._items = fueOffline.sicht(this._config.entity); this._bald(); },
      { type: 'todo/item/subscribe', entity_id: this._config.entity });
  }
  _hAbo() {
    if (this._hUnsub || !this._hass.states[this._config.historie]) return;
    this._hUnsub = this._hass.connection.subscribeMessage((m) => { this._hItems = (m && m.items) || []; fueOffline.speichern(this._config.historie, this._hItems); this._statZeichnen(); if (this._vkOffen) this._vorschlaege(); },
      { type: 'todo/item/subscribe', entity_id: this._config.historie });
  }
  _meta(it) {
    const d = it.description || '';
    if (d.startsWith('⚙')) { try { return JSON.parse(d.slice(1).trim()); } catch (e) { /* roh */ } }
    return null;
  }
  _personen() {
    const k = this._hass && this._hass.states[this._config.konfig];
    return fueKA(k).personen.map((id) => {
      const s = this._hass.states[id]; const n = (s && s.attributes.friendly_name) || id.split('.')[1];
      return { id, n, k: n.slice(0, 1).toUpperCase() };
    });
  }
  /** Beispiel im Eingabefeld mit dem Namen einer anderen Person aus der Konfiguration („für <Name>“), sonst ohne */
  _platzhalter() {
    const inp = this.shadowRoot && this.shadowRoot.querySelector('.eingabe input');
    if (!inp || this._platzhalterGesetzt) return;
    const ich = fueIch(this._hass);
    const andere = this._personen().find((p) => p.id !== ich);
    if (!andere) return;
    inp.placeholder = `Hafermilch 2× für ${andere.n.split(' ')[0]} bei dm`;
    this._platzhalterGesetzt = true;
  }
  _farbe(id) {
    const fest = (this._config.farben || {})[id];
    if (fest) return fest;
    const f = ['#1565c0', '#ad1457', '#2e7d32', '#bf360c', '#6a1b9a', '#00695c'];
    const ids = this._personen().map((p) => p.id); const i = ids.indexOf(id);
    return f[(i < 0 ? 0 : i) % f.length];
  }
  _av(id) {
    const p = this._personen().find((x) => x.id === id);
    const a = document.createElement('span'); a.className = 'av'; a.style.background = this._farbe(id); a.style.color = fueAufFarbe(a.style.background);
    a.textContent = p ? p.k : '?'; a.title = p ? p.n : id; return a;
  }
  _svc(d, s, data) { return fueOffline.svc(this._hass, d, s, data); }
  _lListe() {
    const k = this._hass && this._hass.states[this._config.konfig];
    const l = fueKA(k).liste;
    return Array.isArray(l) ? l : [];
  }
  _laden(name) {
    const liste = this._lListe(); if (!liste.length) return name;
    if (liste.some((l) => l.n === name)) return name;
    const k = String(name || '').toLowerCase();
    const t = k && liste.find((l) => l.n.toLowerCase() === k || (l.w || []).includes(k));
    if (t) return t.n;
    return fueKA(this._hass.states[this._config.konfig]).standard || liste[0].n;
  }
  _hinzu() {
    const t = this._el.inp.value.trim(); if (!t) return;
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const genannt = this._lListe().some((l) => [l.n, ...(l.w || [])].some((w) => w && new RegExp(`(^|\\s)${esc(w)}s?(\\s|$)`, 'i').test(t)));
    const text = !genannt && this._tab && this._tab !== 'Alle' ? `${t} ${fueDe() ? 'bei' : 'at'} ${this._tab}` : t;
    if (!fueRuhig()) {
      const f = fueFlugStart(this._el.inp, t, fueZaehl('fue-baer-einkauf') ? 1 + Math.floor(Math.random() * 21) : 0); f.vorher = new Set(this._items.map((i) => i.uid)); this._flug = f;
      setTimeout(() => { if (this._flug === f && f.phase === 'warten') { this._flug = null; fueFlugVerpuffen(this.shadowRoot, f); } }, 2500);
    }
    this._svc('todo', 'add_item', { entity_id: this._config.entity, item: text });
    this._el.inp.value = '';
    this._vorschlaege();
  }
  // Neuzeichnen aus Abo, Speichern und Netz im nächsten Bild bündeln: kommen Antwort und Abo-Update kurz nacheinander,
  // wird die Liste einmal statt zwei- bis dreimal neu gebaut (jeder Neubau kostet auf dem Handy spürbar Zeit)
  _bald() { if (!this._baldR) this._baldR = requestAnimationFrame(() => { this._baldR = 0; this._zeichnen(); }); }
  _zeichnen() {
    if (this._baldR) { cancelAnimationFrame(this._baldR); this._baldR = 0; }
    if (!this._hass || !this._el) return;
    if (this._aw && (this._gross || this._lEdit)) this._awWeg();
    this._awDa = [];
    const gleitVor = fueGleitMessen(this._el.liste, ':scope > *', (el) => el.dataset.uid || (el.dataset.ed ? 'ed:' + el.dataset.ed : el.classList.contains('grp') ? 'grp:' + el.textContent : el.classList.contains('wkopf') ? 'wkopf' : el.classList.contains('leer') ? 'leer' : null));
    if (this._vkOffen) this._vorschlaege();
    fueZiehen(this, () => this._aktualisieren());
    const ent = this._hass.states[this._config.entity];
    const k = this._hass.states[this._config.konfig];
    const ka = fueKA(k); const emo = ka.emoji;
    this.shadowRoot.querySelector('#titel').replaceChildren(fueTitelEl(`${emo ? emo + ' ' : ''}${(ent && ent.attributes.friendly_name) || 'Einkauf'}`, 22));
    const laeden = ka.laeden;
    const std = ka.standard || Object.keys(laeden)[0];
    const pers = this._personen();
    if (!this._pf) this._pf = new Set(['', ...pers.map((p) => p.id)]);
    if (!this._tab || (this._tab !== 'Alle' && Object.keys(laeden).length && !(this._tab in laeden))) this._tab = std;
    const alle = this._items.map((it) => {
      const m = this._meta(it); const v = it.vorl || {};
      return { it, m: m ? { ...m, l: this._laden(m.l) } : { n: v.n || it.summary, q: '', l: (v.l && this._laden(v.l)) || std, p: '', a: v.a || fueSonst(this._hass), u: 0, roh: true } };
    });
    this._el.wahl.style.display = this._gross || this._lEdit || !alle.length ? 'none' : '';
    if (this._aw && this._aw.kopf.parentNode !== this._el.card) this._el.tabs.before(this._aw.kopf);
    if (this._lEdit && !this._gross) {
      [this._el.tabs, this._el.eingabe, this._el.fil, this._el.wagen, this._el.stk, this._el.st].forEach((x) => { x.style.display = 'none'; });
      this._el.liste.replaceChildren(this._laedenEditor()); this._gleitAnsicht = null;
      return;
    }
    [this._el.tabs, this._el.fil].forEach((x) => { x.style.display = ''; });
    this._el.card.classList.toggle('gross', this._gross);
    this._el.modus.classList.toggle('an', this._gross);
    this._el.eingabe.style.display = this._gross || (this._offen && this.clientWidth <= 720 && this.hasAttribute('eingebettet') && !this.hasAttribute('leiste')) ? 'none' : '';
    this.toggleAttribute('gross', this._gross);
    const tabs = ['Alle', ...Object.keys(laeden)];
    if (this._gross) {
      const kopf = document.createElement('div'); kopf.className = 'lkopf';
      const n = alle.filter((x) => x.it.status === 'needs_action' && (this._tab === 'Alle' || x.m.l === this._tab)).length;
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Laden wechseln');
      tabs.forEach((t) => { const o = document.createElement('option'); o.value = t; o.textContent = t; if (t === this._tab) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', () => { this._tab = sel.value; fueMerk('fue-einkauf-tab', sel.value); this._zeichnen(); });
      const zahl = document.createElement('span'); zahl.textContent = `${n} offen`;
      kopf.append(sel, zahl);
      this._el.tabs.replaceChildren(kopf);
    } else this._el.tabs.replaceChildren(...tabs.map((t) => {
      const e = document.createElement('div'); e.className = 'tab' + (t === this._tab ? ' an' : ''); fueTaste(e); e.setAttribute('aria-pressed', t === this._tab ? 'true' : 'false');
      const n = alle.filter((x) => x.it.status === 'needs_action' && (t === 'Alle' || x.m.l === t)).length;
      e.textContent = t; const i = document.createElement('i'); i.textContent = n; e.appendChild(i);
      e.addEventListener('click', () => { this._tab = t; fueMerk('fue-einkauf-tab', t); this._offen = null; this._zeichnen(); });
      return e;
    }));
    if (pers.length > 1) {
      const f = [document.createTextNode('Für:')];
      pers.forEach((p) => {
        const a = this._av(p.id); a.classList.toggle('an', this._pf.has(p.id)); fueTaste(a); a.setAttribute('aria-pressed', this._pf.has(p.id) ? 'true' : 'false'); a.setAttribute('aria-label', p.n);
        a.addEventListener('click', () => { this._pf.has(p.id) ? this._pf.delete(p.id) : this._pf.add(p.id); this._zeichnen(); });
        f.push(a);
      });
      this._el.fil.replaceChildren(...f);
    }
    const sicht = alle.filter((x) => (this._tab === 'Alle' || x.m.l === this._tab) && this._pf.has(x.m.p || ''));
    const offen = sicht.filter((x) => x.it.status === 'needs_action');
    this._offenSicht = offen.map((x) => x.it.uid);
    const grenze = this._wagenBis();
    const zeit = (x) => { const d = Date.parse(x.m.xt || x.it.completed || ''); return isNaN(d) ? 0 : d; };
    const fertigAlle = sicht.filter((x) => x.it.status === 'completed');
    const versteckt = fertigAlle.filter((x) => grenze && zeit(x) <= grenze);
    const fertig = this._zeigAus ? fertigAlle : fertigAlle.filter((x) => !versteckt.includes(x));
    const reihe = this._tab === 'Alle' ? [...new Set(Object.values(laeden).flat())] : (laeden[this._tab] || []);
    const gruppen = [...reihe, ...new Set(offen.map((x) => x.m.a).filter((a) => !reihe.includes(a)))];
    const out = [];
    gruppen.forEach((g) => {
      const z = offen.filter((x) => (x.m.a || fueSonst(this._hass)) === g).sort((a, b) => (b.m.u || 0) - (a.m.u || 0) || a.m.n.localeCompare(b.m.n, 'de'));
      if (!z.length) return;
      const h = document.createElement('div'); h.className = 'grp'; h.textContent = g; out.push(h);
      z.forEach((x) => out.push(...this._zeile(x, laeden, reihe)));
    });
    if (!out.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Nichts zu kaufen'; out.push(l); }
    if (fertigAlle.length) {
      // Kopf „Im Wagen“ wie „Erledigt“ bei den Aufgaben: Pfeil, Zähler, rechts die Knöpfe
      const wk = document.createElement('div'); wk.className = 'wkopf';
      if (fertig.length) { fueTaste(wk); wk.setAttribute('aria-expanded', this._wagen ? 'true' : 'false'); wk.appendChild(fueSym(this._wagen ? 'mdi:chevron-down' : 'mdi:chevron-right')); }
      wk.appendChild(document.createTextNode(fertig.length ? 'Im Wagen' : 'Wagen leer'));
      if (fertig.length) { const z = document.createElement('span'); z.className = 'anz'; z.textContent = fertig.length; wk.appendChild(z); }
      const sp = document.createElement('span'); sp.className = 'sp'; wk.appendChild(sp);
      if (fertig.length && !this._zeigAus) {
        const b = document.createElement('button'); b.textContent = 'Wagen ausblenden';
        b.addEventListener('click', (e) => { e.stopPropagation(); fueHaptik('light'); fueAbschnittZu(wk, () => {}); this._wagen = false; this._wagenAus(); });
        wk.appendChild(b);
      }
      if (versteckt.length) {
        const v = document.createElement('button'); v.textContent = this._zeigAus ? 'Ausgeblendete verbergen' : `Ausgeblendete anzeigen (${versteckt.length})`;
        v.addEventListener('click', (e) => { e.stopPropagation(); this._zeigAus = !this._zeigAus; this._wagen = this._zeigAus || this._wagen; this._zeichnen(); });
        wk.appendChild(v);
      }
      wk.addEventListener('click', () => {
        if (!fertig.length) return;
        const auf = !this._wagen;
        const los = () => { this._wagen = auf; this._zeichnen(); fuePfeilDrehen(this._el.liste.querySelector(':scope > .wkopf'), auf); };
        if (auf) los(); else fueAbschnittZu(wk, los);
      });
      out.push(wk);
      if (this._wagen) fertig.forEach((x) => out.push(...this._zeile(x, laeden, reihe)));
    }
    // wie bei den Aufgaben: Zeilen gleiten statt zu springen, nur innerhalb derselben Ansicht (Laden, Filter, Modus)
    const ansicht = [this._tab, [...this._pf].sort().join(','), this._gross ? 'g' : ''].join('|');
    const gleiten = this._gleitAnsicht === ansicht; this._gleitAnsicht = ansicht;
    this._el.liste.replaceChildren(...out);
    fueFlugPruefen(this.shadowRoot, this._el.liste, this._flug, () => { this._flug = null; });
    this._el.wagen.style.display = 'none';
    this._statZeichnen(); this._awMalen();
    this.dispatchEvent(new CustomEvent('fue-ek'));
    this._fuellen();
    if (gleiten && !(this._ruheBis > Date.now())) fueGleitAnwenden(gleitVor);
  }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueEinkauf.prototype, FUE_AUSWAHL, FUE_EK_LAEDEN, FUE_EK_VORSCHLAEGE, FUE_EK_ZEILEN);
if (!customElements.get('todo-app-einkauf')) customElements.define('todo-app-einkauf', FueEinkauf);
window.customCards.push({ type: 'todo-app-einkauf', name: fueT('TodoBear: Einkauf'), description: fueT('Einkaufsliste mit Läden, Abteilungen und Personen') });

