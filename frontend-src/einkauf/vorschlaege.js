// Vorschläge: „Oft gekauft“ und passende Artikel beim Tippen
// Teil von FueEinkauf (einkauf/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_EK_VORSCHLAEGE = {
  /** Gekaufte Artikel aus der Historie: je Name Anzahl, Kauftage, üblicher Laden, Abteilung, ob er wieder dran wäre */
  _kaeufe() {
    if (this._kCache && this._kCache.von === this._hItems) return this._kCache.k;
    const je = new Map();
    for (const it of this._hItems || []) {
      const m = this._meta(it); if (!m || !m.n || !m.d) continue;
      const key = String(m.n).toLowerCase().trim();
      const e = je.get(key) || { n: m.n, key, zahl: 0, tage: new Set(), laeden: {}, a: '' };
      e.zahl += 1; e.tage.add(m.d); if (m.a) e.a = m.a;
      const l = m.l ? this._laden(m.l) : ''; if (l) e.laeden[l] = (e.laeden[l] || 0) + 1;
      je.set(key, e);
    }
    const jetzt = Date.now();
    const k = [...je.values()].map((e) => {
      const tage = [...e.tage].sort(); const erst = Date.parse(tage[0]); const letzt = Date.parse(tage[tage.length - 1]);
      // Üblicher Abstand ab drei Kauftagen; „wieder dran“, wenn seit dem letzten Kauf fast so viel Zeit vergangen ist
      const abstand = tage.length >= 3 ? (letzt - erst) / (tage.length - 1) : 0;
      const l = Object.keys(e.laeden).sort((x, y) => e.laeden[y] - e.laeden[x])[0] || '';
      return { n: e.n, key: e.key, zahl: e.zahl, tage: tage.length, letzt, l, a: e.a, dran: abstand > 0 && jetzt - letzt >= abstand * 0.9 };
    });
    this._kCache = { von: this._hItems, k };
    return k;
  },
  _offeneNamen() {
    return new Set(this._items.filter((i) => i.status === 'needs_action').map((i) => { const m = this._meta(i); return String((m && m.n) || i.summary || '').toLowerCase().trim(); }));
  },
  _vorschlaege() {
    const vk = this._el && this._el.vk; if (!vk) return;
    const add = vk.parentElement;
    const inhalt = this._vkOffen && this._hass && !this._gross && !this._lEdit ? (this._el.inp.value.trim() ? this._vkTippen(this._el.inp.value.trim()) : this._vkOft()) : null;
    if (!inhalt) { vk.hidden = true; vk.replaceChildren(); add.classList.remove('vkoffen'); return; }
    vk.replaceChildren(inhalt); vk.hidden = false; add.classList.add('vkoffen');
  },
  _vkEl(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; },
  _vkIcon(icon) { const i = document.createElement('ha-icon'); i.setAttribute('icon', icon); return i; },
  /** Feld leer: was oft gekauft wird und gerade nicht auf der Liste steht, im gewählten Laden; „wieder dran“ zuerst */
  _vkOft() {
    const offen = this._offeneNamen(); const tab = this._tab && this._tab !== 'Alle' ? this._tab : '';
    const k = this._kaeufe().filter((e) => e.tage >= 2 && !offen.has(e.key) && (!tab || !e.l || e.l === tab))
      .sort((a, b) => (b.dran - a.dran) || (b.zahl - a.zahl) || (b.letzt - a.letzt)).slice(0, 14);
    if (!k.length) return null;
    const f = document.createDocumentFragment();
    const kopf = this._vkEl('div', 'kopf'); kopf.append(this._vkIcon('mdi:history'), this._vkEl('span', '', 'Oft gekauft'));
    if (k.some((e) => e.dran)) { const leg = this._vkEl('span', 'leg'); leg.append(this._vkEl('i'), this._vkEl('span', '', 'wieder dran')); kopf.append(leg); }
    const chips = this._vkEl('div', 'chips');
    k.forEach((e) => {
      const c = this._vkEl('span', 'c' + (e.dran ? ' f' : '')); c.setAttribute('role', 'button');
      if (e.dran) c.title = 'Wäre wieder dran';
      c.append(this._vkIcon('mdi:plus'), this._vkEl('span', '', e.n));
      c.addEventListener('click', () => this._vkNehmen(e));
      chips.append(c);
    });
    f.append(kopf, chips);
    return f;
  },
  /** Beim Tippen: Artikel, die schon drauf stehen (+1), und früher gekaufte; höchstens zwei */
  _vkTippen(q) {
    const w = q.toLowerCase().replace(/^\d+([.,]\d+)?\s*(×|x|stk\.?|stück|g|kg|ml|l|pck\.?)?\s+/i, '').trim();
    if (w.length < 2) return null;
    const passt = (n) => {
      const s = String(n).toLowerCase();
      return s.startsWith(w) ? 3 : s.split(/[\s-]+/).some((x) => x.startsWith(w)) ? 2 : w.length >= 3 && s.includes(w) ? 1 : 0;
    };
    const zeilen = [];
    this._items.forEach((it) => {
      if (it.status !== 'needs_action') return;
      const m = this._meta(it); const p = m && m.n ? passt(m.n) : 0;
      if (p) zeilen.push({ p: p + 10, it, m });
    });
    const offen = this._offeneNamen();
    this._kaeufe().forEach((e) => { const p = offen.has(e.key) ? 0 : passt(e.n); if (p) zeilen.push({ p, e }); });
    if (!zeilen.length) return null;
    zeilen.sort((a, b) => (b.p - a.p) || ((b.e ? b.e.zahl : 0) - (a.e ? a.e.zahl : 0)));
    const tab = this._tab && this._tab !== 'Alle' ? this._tab : '';
    const name = (n) => {
      const b = document.createElement('b');
      if (String(n).toLowerCase().startsWith(w)) b.append(this._vkEl('u', '', String(n).slice(0, w.length)), document.createTextNode(String(n).slice(w.length)));
      else b.textContent = n;
      return b;
    };
    const f = document.createDocumentFragment();
    zeilen.slice(0, 2).forEach((z) => {
      const d = this._vkEl('div', 'z' + (z.it ? ' d' : '')); d.setAttribute('role', 'button');
      const ic = this._vkEl('span', 'ic'); ic.append(this._vkIcon(z.it ? 'mdi:cart-outline' : 'mdi:history'));
      const tx = this._vkEl('span', 'tx');
      const pl = this._vkEl('span', 'pl');
      if (z.it) {
        tx.append(name(z.m.n), this._vkEl('small', '', ['Steht schon drauf', z.m.q, this._laden(z.m.l)].filter(Boolean).join(' · ')));
        pl.textContent = '+1';
        d.addEventListener('click', () => this._vkPlus(z.it, z.m));
      } else {
        const e = z.e;
        tx.append(name(e.n), this._vkEl('small', '', [e.a, `${e.zahl}× gekauft`, e.l !== tab ? e.l : '', fueVor(e.letzt)].filter(Boolean).join(' · ')));
        pl.append(this._vkIcon('mdi:plus'));
        d.addEventListener('click', () => this._vkNehmen(e));
      }
      d.append(ic, tx, pl); f.append(d);
    });
    return f;
  },
  _vkNehmen(e) {
    const text = e.l ? `${e.n} ${fueDe() ? 'bei' : 'at'} ${e.l}` : e.n;
    this._svc('todo', 'add_item', { entity_id: this._config.entity, item: text });
    fueHaptik('light'); this._el.inp.value = ''; this._vorschlaege();
  },
  _vkPlus(it, m) {
    this._svc('todo_app', 'update_shopping_item', { item: it.uid, field: 'quantity', value: fueMehr(m.q) });
    fueHaptik('light'); this._el.inp.value = ''; this._vorschlaege();
  },
};
