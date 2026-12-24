// Erste Schritte in TodoBear selbst: „Nutzer auswählen“ (Administrator, beim ersten Öffnen), „Mitmachen“ und „Wer bist du?“
// für Leute, die noch nicht dabei sind, danach der Kasten „Weitere Einrichtung“ in „Mein Tag“.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte. Was die Integration dazu kann,
// steht in onboarding.py; der Sensor hat dafür das Merkmal setup: 'open' (noch niemand gewählt) oder 'done'.
// Ganze Seiten stehen über _grpDlg an der Stelle der Listen: { art: 'st-…' | 'ei-…' | 'hh-…', ganz: true, vorn }. vorn: auch ohne Menü.
const FUE_NUR_EK = 'fue-nur-einkauf';
const FUE_MAGST = 'fue-wenn-du-magst';
const FUE_EIN_FEHLER = {
  nobody_left: 'Mindestens eine Person muss mitmachen.',
  person_missing: 'Diese Person gibt es in Home Assistant nicht mehr.',
  list_unavailable: 'Die Liste ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.',
  list_missing: 'Für diese Person gibt es keine Aufgabenliste.',
};
const FUE_AG_START = {
  /** Kann die Integration das schon (nach dem Update erst nach einem Neustart)? 'open', 'done' oder null */
  _einStandort() { const app = fueApp(this._hass); return (app && app.a.setup) || null; },
  _istAdmin() { return !!(this._hass.user && this._hass.user.is_admin); },
  /** Aufruf an die Integration; auch die Karten der App-Hülle kommen darüber zur echten Verbindung */
  async _einRuf(typ, daten = {}) {
    this._hhLaeuft = (this._hhLaeuft || 0) + 1;
    try { const h = await fueOffline.verbindung(); const r = await h.callWS({ type: `todo_app/${typ}`, ...daten }); await this._hhStandHolen(h); return r; } finally { this._hhLaeuft--; }
  },
  _einFehler(e) { return e && e.message === 'offline' ? 'Keine Verbindung zu Home Assistant' : (e && FUE_EIN_FEHLER[e.translation_key]) || 'Hat nicht geklappt, bitte noch einmal versuchen'; },
  /** Bei jedem neuen Stand: Braucht es eine der Startseiten, oder hat sie sich erledigt? Nur auf der eigenen Seite, nicht in
   *  Karten auf einem Dashboard. Beim Hochfahren fehlen Personen kurz, darum gilt es erst nach 1,5 s. */
  _startPruefen() {
    if (!this.hasAttribute('seite') || !this._hass.user) return;
    const noetig = () => {
      const s = this._einStandort(); if (!s || (this._hass.config && this._hass.config.state && this._hass.config.state !== 'RUNNING')) return '';
      if (s === 'open' && this._istAdmin()) return 'st-wer';
      return this._person() ? '' : 'st-mit';
    };
    const d = this._grpDlg;
    if (d && d.vorn && !this._hhLaeuft && !noetig()) { this._grpDlg = null; this._grpEl = null; this._zeichnen(); return; }
    if (!noetig() || this._startUhr || this._startWeg || (d && d.vorn)) return;
    this._startUhr = setTimeout(async () => {
      const art = this.isConnected && noetig();
      const gast = art === 'st-mit' && !/[?&]einladung=/.test(location.search);
      let nur = null; if (gast) { nur = fueMerk(FUE_NUR_EK); if (nur !== this._hass.user.id) nur = await this._hass.callWS({ type: 'frontend/get_user_data', key: FUE_NUR_EK }).then((r) => (r && r.value ? this._hass.user.id : null), () => null); }
      this._startUhr = null;
      if (!art || this._startWeg || (this._grpDlg && this._grpDlg.vorn)) return;
      if (nur) { this._startWeg = true; this._zeichnen(); return; }
      this._startAuf(art);
    }, 1500);
  },
  _startAuf(art = this._einStandort() === 'open' && this._istAdmin() ? 'st-wer' : 'st-mit') { this._startWeg = false; this._grpDialog({ art, ganz: true, vorn: true }); },
  _startZu() { this._startWeg = true; this._grpDlg = null; this._grpEl = null; this._zeichnen(); },
  _nurEinkauf() {
    const id = this._hass.user.id; fueMerk(FUE_NUR_EK, id);
    this._hass.callWS({ type: 'frontend/set_user_data', key: FUE_NUR_EK, value: true }).catch(() => {}); this._startZu();
  },
  /** Zeile über dem Einkauf für alle, die nicht dabei sind: der Weg zurück zu diesen Seiten */
  _startZeile() {
    if (!this.hasAttribute('seite') || !this._einStandort() || !this._startWeg || this._person()) return null;
    if (this._stZeile) return this._stZeile;
    const z = document.createElement('div'); z.className = 'gzr';
    const b = document.createElement('button'); b.className = 'nlb'; b.textContent = 'Mitmachen'; b.addEventListener('click', () => this._startAuf());
    z.append(fueText('span', '', 'Du siehst nur die Einkaufsliste.'), b); this._stZeile = z; return z;
  },
  /** Seite zu { art: 'st-…' } (Aufruf aus _grpDialogEl) */
  _stSeite(d) {
    const el = document.createElement('div'); el._d = d;
    const zeigen = (s) => {
      if (this._grpDlg !== d) return;
      const seite = d.art === 'st-wer' ? this._stWer(s) : s.me || !s.admin ? this._stMit(s) : this._stBist(s);
      el.replaceChildren(seite); el.style.display = 'contents';
    };
    this._einRuf('setup').then(zeigen, (e) => {
      const { el: x, sagen, knopf, unten } = fueSeite({ titel: 'TodoBear', bild: fueBaerBild(), mitte: true });
      unten(knopf('Noch einmal versuchen', () => { this._grpEl = null; this._zeichnen(); }, 'an')); sagen(this._einFehler(e), true); el.replaceChildren(x);
    });
    return el;
  },
  _einPerson(p, s, an, tun) {
    const klein = p.gone ? 'Nicht mehr in Home Assistant' : !an ? 'Sieht nur die Einkaufsliste' : p.push ? 'Erinnerungen kommen aufs Handy' : 'Noch kein Handy verbunden';
    return { bild: this._avatar(p.id), name: p.id === s.me ? `${p.name} (${fueDe() ? 'du' : 'you'})` : p.name, klein, an, tun };
  },
  _stWer(s) {
    const { el, sagen, knopf, unten } = fueSeite({ titel: 'Nutzer auswählen', bild: fueBaerBild(), mitte: true });
    // Vorausgewählt: wer schon dabei ist, man selbst und alle mit Handy
    const mit = new Set(s.people.filter((p) => !p.gone && (p.on || p.push || p.id === s.me)).map((p) => p.id));
    const kasten = document.createElement('div');
    const malen = () => kasten.replaceChildren(fueKasten([...s.people.filter((p) => !p.gone).map((p) => this._einPerson(p, s, mit.has(p.id), (an) => { if (an) mit.add(p.id); else mit.delete(p.id); ok.disabled = !mit.size; setTimeout(malen, 250); })),
      { bild: fueKreis('mdi:account-plus-outline'), name: 'Person hinzufügen', klein: 'In Home Assistant anlegen', tun: () => this._grpDialog({ art: 'ei-fehlt', ganz: true, vorn: true, von: 'st-wer' }) }]));
    const ok = knopf('Los geht’s', async () => {
      ok.disabled = true; sagen('Einen Moment …');
      try {
        await this._einRuf('setup_save', { persons: [...mit] }); fueHaptik('success'); fueMerk(FUE_MAGST, '1');
        this._grpDlg = null; this._grpEl = null;
        // Selbst nicht dabei: nicht gleich noch einmal fragen
        if (!s.me || !mit.has(s.me)) { if (s.me) { this._nurEinkauf(); return; } this._startAuf('st-mit'); return; }
        this._sicht = 'Mein Tag'; this._zeichnen();
      } catch (e) { sagen(this._einFehler(e), true); fueHaptik('warning'); ok.disabled = false; }
    }, 'an');
    malen(); ok.disabled = !mit.size;
    el.append(fueText('p', '', 'Wer mitmacht, bekommt eigene Aufgaben, die in TodoBear sonst niemand sieht. Die Einkaufsliste habt ihr zusammen.'), kasten);
    unten(ok).append(Object.assign(fueText('p', 'kl', 'Das kannst du später ändern.'), { style: 'text-align:center;margin:0' }));
    return el;
  },
  _stWeiter(sagen, knoepfe, daten) {
    knoepfe.forEach((k) => { k.disabled = true; }); sagen('Einen Moment …');
    return this._einRuf('join', daten).then(() => {
      fueHaptik('success'); fueMerk(FUE_NUR_EK, ''); this._hass.callWS({ type: 'frontend/set_user_data', key: FUE_NUR_EK, value: false }).catch(() => {});
      this._grpDlg = null; this._grpEl = null; this._sicht = 'Mein Tag'; this._zeichnen();
    }).catch((e) => { sagen(this._einFehler(e), true); fueHaptik('warning'); knoepfe.forEach((k) => { k.disabled = false; }); });
  },
  _stMit(s) {
    const { el, sagen, knopf, unten } = fueSeite({ titel: fueDe() ? `Hallo ${s.name.split(' ')[0]}!` : `Hello ${s.name.split(' ')[0]}!`, bild: fueBaerBild(), mitte: true });
    const n = s.persons.map((p) => this._teilName(p)); const alle = n.length > 1 ? `${n.slice(0, -1).join(', ')} ${fueDe() ? 'und' : 'and'} ${n[n.length - 1]}` : n[0];
    el.append(fueText('p', '', !n.length || n.length > 3 ? 'Du bist hier noch nicht dabei. Mach mit, dann bekommst du eigene Aufgaben und kannst Listen teilen.'
      : fueDe() ? `Du bist hier noch nicht dabei. Mach mit, dann bekommst du eigene Aufgaben und kannst Listen mit ${alle} teilen.` : `You haven't joined yet. Join in to get tasks of your own and share lists with ${alle}.`));
    const ja = knopf('Mitmachen', () => this._stWeiter(sagen, [ja, nein], {}), 'an'); const nein = knopf('Nur die Einkaufsliste zeigen', () => this._nurEinkauf());
    unten(ja, nein); return el;
  },
  /** Anmeldung ohne Person in Home Assistant. Nur Administratoren dürfen sich eine vorhandene zuordnen, alle anderen bekommen eine (_stMit) */
  _stBist(s) {
    const { el, sagen, knopf, unten } = fueSeite({ titel: 'Wer bist du?', bild: fueBaerBild(), mitte: true });
    el.append(fueText('p', '', 'Deine Anmeldung gehört in Home Assistant noch zu keiner Person. Sag TodoBear, wer du bist, den Rest erledigt es.'));
    const knoepfe = [];
    if (s.free.length) {
      const k = fueKasten(s.free.map((p) => ({ bild: this._avatar(p.id), name: p.name, klein: 'Hat noch keine Anmeldung', knopf: 'Das bin ich', tun: () => { if (!knoepfe[0].disabled || !i.value.trim()) this._stWeiter(sagen, knoepfe, { person: p.id }); } })));
      el.append(k, fueText('div', 'ab', 'Oder neu dazukommen'));
    }
    const r = document.createElement('div'); r.className = 'add nlf'; const i = document.createElement('input'); i.placeholder = 'Dein Name'; i.value = s.name; i.autocomplete = 'off'; r.append(i);
    const ok = knopf('Weiter', () => this._stWeiter(sagen, knoepfe, { name: i.value.trim() }), 'an'); knoepfe.push(ok, knopf('Nur die Einkaufsliste zeigen', () => this._nurEinkauf()));
    i.addEventListener('input', () => { ok.disabled = !i.value.trim(); }); ok.disabled = !i.value.trim();
    el.append(r); unten(...knoepfe); return el;
  },
  /** Nach dem Einrichten in „Mein Tag“: was es noch gibt. Bis man es schließt, nur auf diesem Gerät */
  _magst() {
    if (fueMerk(FUE_MAGST) !== '1' || !this._einStandort()) return null;
    if (this._magstEl) return this._magstEl;
    const b = document.createElement('button'); b.title = 'Schließen'; b.setAttribute('aria-label', 'Schließen'); b.append(fueSym('mdi:close', 20));
    b.addEventListener('click', () => { fueMerk(FUE_MAGST, '0'); this._zeichnen(); });
    const t = document.createElement('div'); t.append(fueText('b', '', 'Weitere Einrichtung'), fueText('span', '', 'Geht auch später in den Einstellungen.'));
    const kopf = document.createElement('div'); kopf.className = 'teik'; kopf.append(t, b);
    const auf = (art) => () => this._einAuf({ art, von: 'zu' });
    const el = fueKasten([
      fueKiosk() ? null : { bild: fueKreis('mdi:cellphone-arrow-down'), name: 'App installieren', klein: 'Läuft auch ohne Netz', knopf: 'Zeigen', tun: auf('ei-app') },
      this._istAdmin() ? { bild: fueKreis('mdi:microphone-outline'), name: 'Sprachassistenten', klein: 'Einträge per Sprache', knopf: 'Verbinden', tun: auf('ei-sprache') } : null,
      { bild: fueKreis('mdi:account-multiple-plus-outline'), name: 'Liste teilen', klein: 'Auch mit einem anderen Haushalt', knopf: 'Zeigen', tun: auf('ei-teilen') },
    ]);
    el.classList.add('magst'); el.prepend(kopf); el.style.padding = '16px 16px 4px'; el.style.margin = '16px 0'; this._magstEl = el; return el;
  },
};
