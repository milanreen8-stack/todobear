// Menge im Eingabefeld: Knopf unter dem Feld (dort, wo bei Aufgaben die Fälligkeit steht), ein Tipp zeigt Zahl und Einheit.
// Steht die Menge schon im Text („Mehl 500 g“), zeigt der Knopf sie an. Gewählte Mengen gehen vor dem Artikel an die
// Integration („500 g Mehl“): Vorn kennt der Parser (parser.py) alle Einheiten.
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_MG_CSS = `
  .add .opt{box-sizing:content-box;min-height:36px;align-items:center}
  .stp{display:flex;align-items:center;flex:none;height:36px;border-radius:18px;background:var(--m-sc);color:var(--m-onsc);--mdc-icon-size:20px}
  .stp button{width:36px;height:36px;padding:0;border:none;border-radius:18px;background:none;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;position:relative}
  .stp button::after{content:'';position:absolute;inset:-6px 0}
  .add .stp input{flex:none;width:44px;height:36px !important;padding:0;text-align:center;color:inherit;font-size:16px;font-weight:700}
  .ehs{display:flex;flex:1;gap:2px;max-width:300px;justify-content:space-between}
  .ehs button{flex:none;min-width:34px;height:36px;padding:0 7px;border:none;border-radius:12px;background:none;color:var(--m-onv);font:inherit;font-size:14px;font-weight:500;cursor:pointer;touch-action:manipulation;position:relative}
  .ehs button::after{content:'';position:absolute;inset:-6px 0}
  .ehs button.an{background:var(--m-p);color:var(--m-onp);font-weight:700}
  @media (min-width:721px){
    .add .opt{min-height:32px}
    .stp,.stp button,.add .stp input,.ehs button{height:32px !important}
  }
`;
// Einheit: [Anzeige, Startwert, Schritt]. „Pack“ verstehen beide Sprachen des Parsers.
const FUE_EINHEITEN = { '×': ['Stück', 1, 1], g: ['g', 500, 50], kg: ['kg', 1, 0.5], l: ['l', 1, 0.5], Pack: ['Pack', 1, 1] };
// Wie GRAMMAR in lexicon.py (units_front, units_back, numbers), beide Sprachen zusammen
const FUE_MG_VORN = 'packungen|flaschen|scheiben|kanister|päckchen|packung|flasche|stangen|scheibe|dutzend|bottles|bunches|gallons|cartons|kisten|beutel|becher|gläser|kasten|kästen|rollen|tafeln|stange|pakete|pieces|liters|litres|bottle|pounds|ounces|gallon|quarts|loaves|sticks|cloves|carton|slices|stück|gramm|liter|dosen|kiste|kilos|pfund|tüten|rolle|tafel|netze|köpfe|säcke|tuben|paket|eimer|times|piece|grams|litre|packs|boxes|bunch|pound|ounce|quart|pints|dozen|rolls|heads|clove|cases|tubes|pairs|pack|dose|bund|glas|kilo|tüte|netz|kopf|sack|tube|paar|cans|bags|jars|pint|cups|loaf|roll|case|tubs|pair|mal|stk|pcs|lbs|can|box|bag|jar|gal|tub|kg|ml|cl|dl|pc|lb|oz|qt|pt|x|×|g|l';
const FUE_MG_HINTEN = 'packungen|flaschen|gallons|bottles|kisten|kästen|rollen|tafeln|beutel|gläser|pounds|gallon|quarts|loaves|gramm|pfund|liter|stück|dosen|tüten|grams|pints|packs|boxes|rolls|dozen|kilo|pack|cans|bags|jars|lbs|pcs|kg|ml|cl|dl|lb|oz|x|×|g|l';
const FUE_MG_ZAHLWORT = { a: 1, an: 1, ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwölf: 12, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, dozen: 12 };
const fueMgText = (m) => (!m ? '' : m.e === '×' ? `${m.z}×` : `${m.z} ${m.e}`);
const FUE_EK_MENGE = {
  /** Menge im getippten Text: { z Zahl, e Einheit, rest Text ohne Menge } oder null */
  _mgLesen(text) {
    const einheit = (e) => { const k = (e || '').toLowerCase(); return !k || /^(x|×|mal|times|stück|stk|pcs?|pieces?)$/.test(k) ? '×' : k === 'pack' ? 'Pack' : e; };
    let t = text.trim(); const w = t.split(/\s+/)[0]; const zw = FUE_MG_ZAHLWORT[w.toLowerCase()];
    if (zw && t.length > w.length && !/^\S+\s+(paar|dutzend|few|couple|dozen)\s/i.test(t)) t = zw + t.slice(w.length);
    let m = t.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)(?!\\s*%)\\s*(${FUE_MG_VORN})?\\s+(.+)$`, 'i'));
    if (m) return { z: m[1], e: einheit(m[2]), rest: m[3] };
    // Hinten: Laden, Person und „dringend“ dürfen noch folgen
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const laeden = this._lListe().flatMap((l) => [l.n, ...(l.w || [])]).filter(Boolean).map(esc);
    const namen = this._personen().map((p) => esc(p.n.split(' ')[0]));
    const nach = ['dringend|wichtig|asap|urgent|important', ...(namen.length ? [`(?:für|fuer|for)\\s+(?:${namen.join('|')})`] : []), ...(laeden.length ? [`(?:(?:bei|beim|von|vom|im|in|für|fuer|aus|at|from|for)\\s+)?(?:${laeden.join('|')})s?`] : [])].join('|');
    m = t.match(new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${FUE_MG_HINTEN})?((?:\\s+(?:${nach}))*)$`, 'i'));
    return m ? { z: m[2], e: einheit(m[3]), rest: m[1] + m[4] } : null;
  },
  /** Menge, die gerade gilt: aus dem Text, sonst die gewählte */
  _mgJetzt() { return this._mgLesen(this._el.inp.value) || this._mg || null; },
  /** Text für die Integration; eine im Text getippte Menge bleibt, wie sie ist */
  _mgDazu(t) { return this._mg && !this._mgLesen(t) ? `${fueMgText(this._mg)} ${t}` : t; },
  _mgWeg() { this._mg = null; this._mgAuf = false; this._mgZeichnen(); },
  /** Menge wählen; eine im Text getippte wandert dabei aus dem Text in den Knopf */
  _mgSetz(m) {
    const g = this._mgLesen(this._el.inp.value); if (g) this._el.inp.value = g.rest;
    this._mg = m; this._mgZeichnen();
  },
  _mgBauen(opt, vor) {
    this._el.opt = opt;
    // Ein Tipp hier lässt den Fokus im Feld (Tastatur bleibt offen), nur die Zahl nimmt ihn sich
    ['pointerdown', 'mousedown'].forEach((t) => opt.addEventListener(t, (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }));
    // Weitertippen: zurück zum Knopf, damit die Vorschläge wieder Platz haben
    vor.addEventListener('input', () => { if (this._mgLesen(vor.value)) this._mg = null; this._mgAuf = false; this._mgZeichnen(); });
    this._mgZeichnen();
  },
  _mgZeichnen() {
    const opt = this._el.opt; if (!opt) return;
    const m = this._mgJetzt(); const el = this._vkEl;
    const stand = JSON.stringify([!!this._mgAuf, m && [m.z, m.e]]); if (stand === this._mgStand) return; this._mgStand = stand;
    if (!this._mgAuf) {
      const c = fueTaste(el('span', 'och' + (m ? ' an' : ''))); c.append(this._vkIcon('mdi:counter'), el('span', '', m ? fueMgText(m) : 'Menge'));
      c.addEventListener('click', () => { this._mgAuf = true; this._mgZeichnen(); this._vorschlaege(); });
      if (m) {
        const x = el('span', 'ox'); x.append(this._vkIcon('mdi:close')); x.setAttribute('aria-label', 'Entfernen'); x.setAttribute('role', 'button');
        x.addEventListener('click', (e) => { e.stopPropagation(); this._mgSetz(null); this._vorschlaege(); }); c.append(x);
      }
      opt.replaceChildren(c); return;
    }
    const e = m ? m.e : '×'; const [, start, schritt] = FUE_EINHEITEN[e] || [e, 1, 1];
    const zahl = m ? parseFloat(String(m.z).replace(',', '.')) : 1;
    const text = (z) => { const s = String(Math.round(z * 100) / 100); return fueDe() ? s.replace('.', ',') : s; };
    const stp = el('div', 'stp');
    const knopf = (icon, name, richtung) => {
      const b = el('button'); b.type = 'button'; b.append(this._vkIcon(icon)); b.setAttribute('aria-label', name);
      b.addEventListener('click', () => {
        // auf den nächsten vollen Schritt: 520 g → 550 g, 1,2 kg → 1,5 kg; weniger als 1 Stück heißt keine Menge
        const ziel = richtung > 0 ? (Math.floor(zahl / schritt + 1e-6) + 1) * schritt : (Math.ceil(zahl / schritt - 1e-6) - 1) * schritt;
        fueHaptik('light'); this._mgSetz(ziel > 0 && !(e === '×' && ziel === 1 && richtung < 0) ? { z: text(ziel), e } : e === '×' ? null : { z: text(Math.min(zahl, schritt)), e });
      });
      return b;
    };
    const inp = el('input'); inp.value = m ? m.z : '1'; inp.inputMode = 'decimal'; inp.enterKeyHint = 'done'; inp.setAttribute('aria-label', 'Menge'); inp.setAttribute('autocomplete', 'off');
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('input', () => {
      // Ohne Neuzeichnen, sonst verliert die Zahl beim Tippen den Fokus
      const v = inp.value.trim(); const g = this._mgLesen(this._el.inp.value); if (g) this._el.inp.value = g.rest;
      if (/^\d+([.,]\d+)?$/.test(v) && parseFloat(v.replace(',', '.')) > 0) this._mg = { z: v, e }; else if (!v) this._mg = null;
    });
    inp.addEventListener('blur', () => { if (this._mgAuf) this._mgZeichnen(); });
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (this._el.inp.value.trim()) this._hinzu(); this._el.inp.focus(); } });
    stp.append(knopf('mdi:minus', 'Weniger', -1), inp, knopf('mdi:plus', 'Mehr', 1));
    const ehs = el('div', 'ehs');
    const arten = FUE_EINHEITEN[e] ? Object.keys(FUE_EINHEITEN) : [e, ...Object.keys(FUE_EINHEITEN)];
    arten.forEach((k) => {
      const b = el('button', k === e ? 'an' : '', (FUE_EINHEITEN[k] || [k])[0]); b.type = 'button'; b.setAttribute('aria-pressed', k === e ? 'true' : 'false');
      b.addEventListener('click', () => {
        if (k === e) return; fueHaptik('light');
        // Kleine Zahlen passen nicht zu Gramm und umgekehrt: dann der Startwert der Einheit
        const z0 = (FUE_EINHEITEN[k] || [k, start])[1]; const passt = m && (k === 'g' ? zahl >= 20 : e !== 'g');
        this._mgSetz({ z: passt ? text(k === '×' || k === 'Pack' ? Math.max(1, Math.round(zahl)) : zahl) : text(z0), e: k });
      });
      ehs.append(b);
    });
    opt.replaceChildren(stp, ehs);
  },
};
