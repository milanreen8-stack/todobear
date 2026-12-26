// Listen mit einem anderen Haushalt teilen (eigenes Home Assistant): einladen, annehmen, Stand, beenden
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte. Verbindung, Verschlüsselung und
// Abgleich macht die Integration (households.py); die Seiten hier stehen wie „Neue Gruppe“ über _grpDlg an der Stelle der
// Liste: {art: 'hh-einladen' | 'hh-offen' | 'hh-link' | 'hh-angebot' | 'hh-da', …}.
const FUE_HH_FEHLER = {
  household_unreachable: 'Die Verbindung zwischen den Haushalten ist gerade nicht möglich. Bitte später noch einmal versuchen.',
  household_silent: 'Der andere Haushalt antwortet nicht. Dort muss Home Assistant laufen, bitte später noch einmal versuchen.',
  invitation_invalid: 'Diese Einladung gilt nicht mehr. Bitte lass dir eine neue schicken.',
  invitation_own: 'Das ist deine eigene Einladung. Öffnen muss sie der andere Haushalt.',
  household_missing: 'Mit diesem Haushalt besteht keine Verbindung mehr.',
  household_already: 'Diese Liste ist schon mit einem anderen Haushalt geteilt.',
  hh_name: 'Eine Liste mit diesem Namen gibt es hier schon. Bitte wähle einen anderen.',
  list_missing: 'Diese Liste gibt es nicht mehr.',
  list_unavailable: 'Die Liste ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.',
};
const FUE_HH_LINK = /\/e#[A-Za-z0-9_-]{43}/;
/** Wer was teilt, steht mit hinter dem #: für die Seite hinter dem Link, der Dienst bekommt es nicht zu sehen (cloud/sync/page.js) */
const fueHhLink = (link, von, liste) => `${link}&v=${encodeURIComponent(von || '')}${liste ? `&n=${encodeURIComponent(liste)}` : ''}`.replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

const FUE_AG_HAUSHALTE = {
  /** Verbundene Haushalte; null, solange die Integration das noch nicht kann (vor dem Neustart) */
  _hh() { const app = fueApp(this._hass); return app && Array.isArray(app.a.households) && this._gEnt ? app.a.households : null; },
  /** Name des Haushalts, wie er in Home Assistant heißt; mit gL die Leute, die diese Liste dort haben */
  _hhName(h, gL) { if (!gL) return h.name; const p = this._hhNamen(h, gL); return p.length > 2 ? `${p.slice(0, -1).join(', ')} & ${p[p.length - 1]}` : p.join(' & '); },
  /** Die Leute, die diese Liste dort haben (who, ab 0.24.2 auf beiden Seiten), sonst alle im Haushalt oder sein Name */
  _hhNamen(h, gL) { const w = gL && h.who && h.who[gL.h]; if (w && w.length) return w; const p = h.people || []; return p.length && p.length <= 2 ? p : [h.name]; },
  /** Neuer Stand der Haushalte (Angebot, verbunden oder nicht) oder eine andere Profilfarbe: Menü und eine offene Seite „Liste bearbeiten“ auffrischen */
  _hhNeu() {
    const app = fueApp(this._hass); const j = JSON.stringify([this._hh(), app && app.a.colors]); if (j === this._hhAlt) return;
    const erst = this._hhAlt === undefined; this._hhAlt = j; if (erst) return;
    if (this._ekWunsch && this._ekHaus(this._ekWunsch)) { const w = this._ekWunsch; this._ekWunsch = null; this._zeige(w); }
    if (this._leEl && this._leEl._hhMalen) this._leEl._hhMalen();
    this._bald();
  },
  _hhVon(gL) { return (gL && gL.h && (this._hh() || []).find((h) => gL.h in h.lists)) || null; },
  /** Personen einer geteilten Liste, auch die im anderen Haushalt (wie x und cp in Aufgaben, siehe data-format.md) */
  _hhLeute(gL) { const h = this._hhVon(gL); return [...(gL.p || []), ...(h ? this._hhNamen(h, gL).map((n) => `h.${n}`) : [])]; },
  /** Offene Angebote; for nennt die Personen, wenn eins nicht für alle hier ist */
  _hhAngebote() { const ich = this._person(); return (this._hh() || []).flatMap((h) => h.offers.filter((o) => !o.for || o.for.includes(ich)).map((o) => ({ h, o }))); },
  async _hhRuf(dienst, daten, antwort) {
    this._hhLaeuft = (this._hhLaeuft || 0) + 1;
    try {
      const h = await fueOffline.verbindung();
      if (daten.list && !daten.shared && ['share_list', 'offer_list', 'invite_household'].includes(dienst)) await this._stdEinordnen();
      const x = await h.callWS({ type: 'call_service', domain: 'todo_app', service: dienst, service_data: daten, ...(antwort ? { return_response: true } : {}) });
      await this._hhStandHolen(h);
      return (x && x.response) || {};
    } finally { this._hhLaeuft--; }
  },
  /** Karten der Hülle: Der Aufruf lief über die Live-Seite dahinter (h), der gemerkte Stand hier weiß noch nichts davon */
  async _hhStandHolen(h) {
    const app = fueApp(h); if (!app || h.connection === this._hass.connection) return;
    await fuePause(300);
    const st = (fueOffline.netz() || h).states[app.id];
    if (st) this.hass = { ...this._hass, states: { ...this._hass.states, [app.id]: st } };
  },
  _hhFehler(e) { return e && (e === 3 || e.message === 'offline') ? 'Keine Verbindung zu Home Assistant' : (e && FUE_HH_FEHLER[e.translation_key]) || 'Hat nicht geklappt, bitte noch einmal versuchen'; },
  _hhZeile(icon, text) { const z = document.createElement('div'); z.className = 'hhz'; z.append(fueSym(icon, 20), fueText('span', '', text)); return z; },

  // „Liste bearbeiten“: Haushalte im Blatt „Teilen“ (teilen.js). offen() ist wahr, solange etwas nicht gespeichert ist.
  // Liefert { zeilen(st, eins), h, ab(), wartet }: ab() ist wahr, wenn das Teilen mit dem Haushalt h beim Speichern enden soll.
  _hhTeilen(sicht, gL, offen, neu) {
    const alle = this._hh(); if (!alle) return null;
    const h = this._hhVon(gL);
    if (h) {
      let weg = false; const wer = this._hhNamen(h, gL);
      return { h, ab: () => weg, zeilen: () => [{ bild: this._teilHaus('mdi:home-outline'), name: h.name, klein: () => [wer[0] === h.name ? '' : this._und(wer), this._hhStand(this._hhVon(gL) || h)], an: () => !weg, tun: () => { weg = !weg; neu(); } }] };
    }
    const liste = gL ? gL.n : sicht; const geteilt = !!gL;
    const seite = (d) => { this._listMenue = null; this._leEl = null; this._grpDialog({ ...d, l: liste, geteilt }); };
    const frei = (st) => { if (!offen()) return true; st.zu(); fueOffline.hinweis('Bitte zuerst speichern', 4000); return false; };
    const inv = (fueApp(this._hass).a.invites || []).find((i) => i.list === liste && i.shared === geteilt);
    const gefragt = alle.find((x) => (x.asked || []).includes(geteilt ? liste : this._kurz(liste)));
    const zeile = (icon, name, klein, tun) => ({ bild: this._teilHaus(icon), name, klein: () => klein, tun });
    const auf = (st, d) => () => { if (frei(st)) { st.zu(); seite(d); } };
    const zeilen = (st, eins) => (gefragt ? [zeile('mdi:home-clock-outline', gefragt.name, 'Einladung noch nicht angenommen', auf(st, { art: 'hh-offen', h: gefragt }))]
      : inv ? [zeile('mdi:home-clock-outline', 'Anderer Haushalt', 'Einladung noch nicht angenommen', auf(st, { art: 'hh-offen', inv }))]
        : [...alle.map((x) => zeile('mdi:home-outline', x.name, (x.people || []).length ? 'Personen auswählen' : '', () => { if (frei(st)) this._teilPersonen(st, eins, x, null, 'Einladen', (p, ja) => {
          if (!ja) { eins(); return; }
          st.zu(); const d = { h: x, l: liste, geteilt, p };
          this._hhAnbieten(d).then(() => { fueHaptik('success'); this._leEl = null; this._zeichnen(); this._hhGesagt(d); }, (e) => { fueHaptik('warning'); fueOffline.hinweis(this._hhFehler(e), 6000); });
        }); })), zeile('mdi:home-plus-outline', 'Haushalt einladen', 'Link per WhatsApp oder SMS', auf(st, { art: 'hh-einladen' }))]);
    return { zeilen, h: null, ab: () => false, wartet: !!(gefragt || inv) };
  },
  /** Einkauf, „Liste bearbeiten“: Zeile „Einkaufsliste teilen“, null, wenn die Integration das noch nicht kann. Den Einkauf sieht dort der ganze Haushalt. */
  _hhEinkauf() {
    const alle = this._hh(); if (!alle || !fueApp(this._hass).a.household_shop) return null;
    const inv = (fueApp(this._hass).a.invites || []).find((i) => i.shop); const mit = alle.filter((h) => h.shop && h.shop.on);
    const blatt = (anker) => {
      const st = fueStufen(anker, 'Einkaufsliste teilen');
      const zeile = (icon, name, klein, d) => ({ bild: this._teilHaus(icon), name, klein: () => klein, tun: () => { st.zu(); this._grpDialog({ ...d, ek: true, l: '', geteilt: false }); } });
      st.seite({ titel: 'Einkaufsliste teilen', text: 'Ein anderer Haushalt sieht sie dann und kann Artikel eintragen und abhaken.', zeilen: [
        ...alle.map((h) => (!h.shop ? zeile('mdi:home-outline', h.name, this._und(h.people || []), { art: 'hh-einladen', h })
          : h.shop.on ? zeile('mdi:home-outline', h.name, this._hhStand(h), { art: 'hh-offen', h })
            : zeile('mdi:home-clock-outline', h.name, h.can_shop ? 'Noch nicht angenommen' : 'Wartet auf das Update von TodoBear dort', { art: 'hh-offen', h }))),
        inv ? zeile('mdi:home-clock-outline', 'Anderer Haushalt', 'Einladung noch nicht angenommen', { art: 'hh-offen', inv }) : zeile('mdi:home-plus-outline', 'Haushalt einladen', 'Link per WhatsApp oder SMS', { art: 'hh-einladen' })] });
    };
    return fueWahlZeilen([{ icon: 'mdi:account-multiple-plus-outline', titel: 'Einkaufsliste teilen', wert: () => (mit.length ? this._und(mit.map((h) => h.name)) : 'Nur euer Haushalt sieht diese Liste'), tun: blatt }]);
  },
  /** Einkaufsliste nicht mehr teilen, von beiden Seiten */
  _ekEnde(id) { return this._hhRuf('leave_household_list', { shopping: id }).catch((e) => { fueOffline.hinweis(this._hhFehler(e), 5000); throw e; }); },
  /** „Neue Liste“: höchstens ein Haushalt. this._neuHh ist { id, p: Personen dort } oder 'neu' für eine Einladung per Link */
  _hhNeueListe(st, eins, neu) {
    const alle = this._hh(); if (!alle) return [];
    const setzen = (x) => { this._neuHh = x; neu(); }; const jetzt = (h) => (this._neuHh && this._neuHh.id === h.id ? this._neuHh.p : null);
    return [...alle.map((h) => ({ bild: this._teilHaus('mdi:home-outline'), name: h.name, klein: () => { const p = jetzt(h); return !p ? 'Personen auswählen' : p.length ? (fueDe() ? `${this._und(p)} ausgewählt` : `${this._und(p)} selected`) : 'Ausgewählt'; },
      tun: () => this._teilPersonen(st, eins, h, jetzt(h), 'Übernehmen', (p, ja) => { if (ja) setzen({ id: h.id, p }); else if (jetzt(h)) setzen(null); eins(); }) })),
    { bild: this._teilHaus('mdi:home-plus-outline'), name: 'Haushalt einladen', klein: () => 'Link per WhatsApp oder SMS', an: () => this._neuHh === 'neu', tun: () => setzen(this._neuHh === 'neu' ? null : 'neu') }];
  },
  _hhStand(h) {
    if (h.state === 'lost') return 'Verbindung beendet. Zum Erneuern ausschalten und neu einladen.';
    if (h.state !== 'on') return 'Gerade keine Verbindung';
    if (h.on) return 'Verbunden';
    const wann = h.seen ? new Date(h.seen * 1000).toLocaleString(fueLoc(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    return wann ? `Seit ${wann} nicht erreichbar. Änderungen kommen später an.` : 'Gerade keine Verbindung';
  },

  /** Seite eines dieser Schritte (Aufruf aus _grpDialogEl) */
  _hhSeite(d) {
    if (d.art === 'hh-angebot') return this._hhAngebot(d);
    if (d.art === 'hh-da') return this._hhDa(d);
    const zu = () => { this._grpDlg = null; this._grpEl = null; if (d.ek) this._sicht = 'Einkauf'; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl hh'; box._d = d;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); x.appendChild(fueSym('mdi:close')); x.addEventListener('click', zu);
    const b = document.createElement('b'); kopf.append(b, x);
    const hin = document.createElement('div'); hin.className = 'nlh'; hin.setAttribute('role', 'status');
    const reihe = document.createElement('div'); reihe.className = 'nlk';
    const knopf = (text, f, art = '', icon) => { const k = document.createElement('button'); k.className = 'nlb' + (art ? ' ' + art : ''); if (icon) k.appendChild(fueSym(icon, 18)); k.appendChild(fueText('span', '', text)); k.addEventListener('click', () => f(k)); return k; };
    const sagen = (text, fehler) => { hin.textContent = text; hin.style.color = fehler ? 'var(--m-err)' : ''; };
    // Ein Aufruf nach dem anderen: solange einer läuft, ist die Reihe der Knöpfe gesperrt
    const tun = (text, f) => { reihe.inert = true; sagen(text); return f().catch((e) => { sagen(this._hhFehler(e), true); fueHaptik('warning'); }).finally(() => { reihe.inert = false; }); };
    const teile = { zu, b, hin, reihe, knopf, sagen, tun, gross: (t) => fueText('div', 'hhg', t), klein: (t) => fueText('div', 'hhk', t) };
    const inhalt = d.art === 'hh-einladen' ? this._hhEinladen(d, teile) : d.art === 'hh-offen' ? this._hhOffen(d, teile) : this._hhLink(d, teile);
    box.append(kopf, ...inhalt, hin, reihe);
    return box;
  },
  /** Eine eben angelegte Liste (d.neu) kennt Home Assistant vielleicht noch nicht: dann noch einmal */
  _hhGleich(d, ruf) { return ruf().catch((e) => { if (!d.neu || !e || e.translation_key !== 'list_missing') throw e; return fuePause(1500).then(ruf); }); },
  /** Einem verbundenen Haushalt anbieten, d.p: die Personen dort */
  _hhAnbieten(d) {
    return this._hhGleich(d, () => this._hhRuf('offer_list', { household: d.h.id, ...(d.ek ? { shopping: true } : { list: d.l, shared: d.geteilt }), ...(d.h.pick && d.p && d.p.length ? { people: d.p } : {}) }));
  },
  _hhGesagt(d) { const p = d.p && d.p.length ? d.p : [d.h.name]; fueOffline.hinweis(`${this._und(p)} ${p.length > 1 ? 'bekommen' : 'bekommt'} eine Nachricht`, 5000); },
  _hhEinladen(d, { zu, b, reihe, knopf, tun, sagen, gross, klein }) {
    const name = d.ek ? 'Einkaufsliste' : fueOhneEmoji(fueListeT(d.geteilt ? d.l : this._kurz(d.l)));
    const was = d.ek ? { shopping: true } : { list: d.l, shared: d.geteilt };
    const ziele = d.ek ? [this._hhZeile('mdi:cart-outline', 'Der andere Haushalt sieht dann eure ganze Einkaufsliste, kann eintragen, abhaken und löschen.'), this._hhZeile('mdi:store-outline', 'Läden bearbeiten und die Statistik bleiben bei dir.'),
      ...(d.h && !d.h.can_shop ? [this._hhZeile('mdi:update', 'Dort läuft noch eine ältere Version von TodoBear. Das Angebot kommt an, sobald sie aktualisiert ist.')] : [])] : [this._hhZeile('mdi:format-list-checks', `Der andere Haushalt sieht dann alles in „${name}“ und kann es ändern.`), this._hhZeile('mdi:home-outline', 'Dateien, Erinnerungen und „Mein Tag“ bleiben bei dir.')];
    const stand = document.createElement('div'); stand.className = 'hhs';
    if (d.h) {
      const n = this._hhName(d.h); b.textContent = 'Liste anbieten'; stand.append(...ziele);
      reihe.append(knopf('Abbrechen', zu), knopf('Anbieten', () => tun('Einen Moment …', () => this._hhAnbieten(d).then(() => {
        fueHaptik('success'); zu(); if (!d.ek || d.h.can_shop) this._hhGesagt(d);
      })), 'an'));
      return [gross(d.ek ? `Einkaufsliste mit ${n} teilen` : `„${name}“ mit ${n} teilen`), stand];
    }
    b.textContent = 'Haushalt einladen';
    stand.append(...ziele, this._hhZeile('mdi:home-assistant', 'Dort braucht es ein eigenes Home Assistant mit TodoBear.'));
    // Der Link entsteht erst beim ersten Tippen, danach bleibt er für weitere Wege derselbe
    const mitText = (f) => tun('Einen Moment …', async () => {
      if (!d.link) {
        const r = await this._hhGleich(d, () => this._hhRuf('invite_household', was, true)); d.von = r.by; d.link = fueHhLink(r.link, r.by, d.ek ? '' : name);
      }
      if (d.ek) { await f(fueDe() ? `${d.von} teilt die Einkaufsliste mit dir. Tippe zum Annehmen auf den Link, er gilt 24 Stunden:\n${d.link}` : `${d.von} is sharing the shopping list with you. Tap the link to accept, it is valid for 24 hours:\n${d.link}`); return; }
      await f(fueDe() ? `${d.von} teilt die Liste „${name}“ mit dir. Tippe zum Annehmen auf den Link, er gilt 24 Stunden:\n${d.link}` : `${d.von} is sharing the list "${name}" with you. Tap the link to accept, it is valid for 24 hours:\n${d.link}`);
    });
    const raus = () => { fueHaptik('success'); sagen('Du bekommst eine Nachricht, sobald die Liste angenommen ist.'); };
    const kopieren = knopf('Kopieren', () => mitText(async (t) => { await this._hhKopieren(t); raus(); sagen('Einladung kopiert. Du kannst sie jetzt in einen Chat einfügen.'); }), '', 'mdi:content-copy');
    if (navigator.share) {
      const senden = knopf('Einladung senden', () => mitText(async (t) => {
        try { await navigator.share({ text: t }); raus(); } catch (e) {
          // Hat der Link zu lange gebraucht, verlangt der Browser noch einen Tipp; abgebrochen: nichts sagen
          sagen(e.name === 'AbortError' ? '' : 'Die Einladung ist fertig. Bitte noch einmal auf „Einladung senden“ tippen.');
        }
      }), 'an', 'mdi:send-outline');
      reihe.append(kopieren, senden);
    } else {
      // Die Home-Assistant-App kennt das Teilen-Menü nicht: WhatsApp und SMS direkt
      const auf = (url) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.click(); };
      reihe.classList.add('um');
      reihe.append(kopieren, knopf('SMS', () => mitText(async (t) => { auf(`sms:?&body=${encodeURIComponent(t)}`); raus(); }), '', 'mdi:message-text-outline'),
        knopf('WhatsApp', () => mitText(async (t) => { auf(`https://wa.me/?text=${encodeURIComponent(t)}`); raus(); }), 'an', 'mdi:whatsapp'));
    }
    return [gross(d.ek ? 'Einkaufsliste mit einem anderen Haushalt teilen' : `„${name}“ mit einem anderen Haushalt teilen`), klein('Schick die Einladung per WhatsApp, SMS oder Mail. Wer sie antippt, kann die Liste annehmen. Sie gilt 24 Stunden und nur einmal.'), stand];
  },
  async _hhKopieren(t) {
    try { await navigator.clipboard.writeText(t); return; } catch (e) { /* ohne https oder ohne Erlaubnis: auf dem alten Weg */ }
    const f = document.createElement('textarea'); f.value = t; f.style.cssText = 'position:fixed;opacity:0'; this.shadowRoot.appendChild(f); f.select();
    const ok = document.execCommand('copy'); f.remove(); if (!ok) throw new Error('kopieren');
  },
  _hhOffen(d, { zu, b, reihe, knopf, tun, gross, klein }) {
    const name = d.ek ? 'Einkaufsliste' : fueOhneEmoji(fueListeT(d.geteilt ? d.l : this._kurz(d.l)));
    const an = d.ek && d.h && d.h.shop && d.h.shop.on;
    b.textContent = an ? 'Einkaufsliste geteilt' : d.h ? 'Liste angeboten' : 'Einladung offen';
    const neu = d.h ? null : knopf('Neu senden', () => { this._grpDialog({ art: 'hh-einladen', l: d.l, geteilt: d.geteilt, ek: d.ek }); }, 'an', 'mdi:send-outline');
    const zurueck = knopf(an ? 'Nicht mehr teilen' : 'Zurückziehen', () => tun('Einen Moment …', () => (d.ek && d.h ? this._hhRuf('leave_household_list', { shopping: d.h.shop.id }) : d.h ? this._hhRuf('leave_household_list', { list: d.geteilt ? d.l : this._kurz(d.l) }) : this._hhRuf('cancel_invite', { invite: d.inv.id })).then(zu)), 'rot');
    reihe.append(zurueck, fueText('span', 'sp', ''), ...(neu ? [neu] : [knopf('Schließen', zu)]));
    const bis = d.inv ? new Date(d.inv.until * 1000).toLocaleString(fueLoc(), { weekday: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    if (an) return [gross(`${this._hhName(d.h)} sieht eure Einkaufsliste`), klein(this._hhStand(d.h))];
    if (d.ek && d.h && !d.h.can_shop) return [gross(`${this._hhName(d.h)} braucht zuerst ein Update`), klein('Dort läuft noch eine ältere Version von TodoBear. Das Angebot kommt an, sobald sie aktualisiert ist.')];
    return [gross(d.h ? `${this._hhName(d.h)} hat „${name}“ noch nicht angenommen` : `Die Einladung zu „${name}“ ist noch nicht angenommen`),
      klein(d.h ? 'Du bekommst eine Nachricht, sobald es eine Antwort gibt.' : `Sie gilt bis ${bis}. Sendest du sie neu, gilt nur noch der neue Link.`)];
  },

  /** „Einladung annehmen“: liegt sie schon in der Zwischenablage, geht es ohne Einfügen weiter */
  async _hhAnnehmen() {
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch (e) { /* keine Erlaubnis: von Hand einfügen */ }
    this._grpDialog({ art: 'hh-link', text: FUE_HH_LINK.test(t) ? t : '', gleich: FUE_HH_LINK.test(t) });
  },
  _hhLink(d, { zu, b, reihe, knopf, tun, sagen, klein }) {
    b.textContent = 'Einladung annehmen';
    const r = document.createElement('div'); r.className = 'add nlf';
    const i = document.createElement('input'); i.placeholder = 'Einladung einfügen'; i.value = d.text || ''; i.autocomplete = 'off'; r.appendChild(i);
    const weiter = () => tun('Verbindet mit dem anderen Haushalt …', () => this._hhRuf('open_invitation', { link: i.value.trim() }, true).then((a) => {
      if (this._grpDlg !== d) return;
      const o = a.offers[0];
      if (!o) { sagen('Ihr seid schon verbunden, eine offene Liste gibt es gerade nicht.'); return; }
      fueHaptik('success'); this._grpDialog({ art: 'hh-angebot', ganz: true, h: { id: a.household, name: a.name }, o });
    }));
    const ok = knopf('Weiter', weiter, 'an'); const pruef = () => { ok.disabled = i.value.trim().length < 43; };
    i.addEventListener('input', () => { d.text = i.value; pruef(); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !ok.disabled) weiter(); if (e.key === 'Escape') zu(); });
    pruef(); reihe.append(knopf('Abbrechen', zu), ok);
    if (d.gleich) { d.gleich = false; setTimeout(weiter, 0); }
    return [klein('Kopiere die Nachricht mit der Einladung und füge sie hier ein.'), r];
  },
  /** Angebot annehmen, als ganze Seite: wer teilt was, wer hier die Liste sieht, danach „ist da“ (_hhDa) */
  _hhAngebot(d) {
    const { h, o } = d; const wer = o.by || h.name; const ich = this._person(); d.mit = d.mit || new Set((o.for || []).filter((p) => p !== ich));
    const zu = () => { this._grpDlg = null; this._grpEl = null; this._zeichnen(); };
    const { el, sagen, knopf, unten } = fueSeite({ titel: o.shop ? `${wer} teilt die Einkaufsliste mit euch` : `${wer} teilt „${fueOhneEmoji(fueListeT(o.name))}“ mit dir`, bild: this._avatar(`h.${wer}`), mitte: true });
    el.classList.add('hh'); el._d = d;
    const zahl = o.shop ? `${o.count} Artikel` : o.count === 1 ? '1 Aufgabe' : `${o.count} Aufgaben`;
    el.append(fueText('p', '', `${zahl} · Haushalt „${h.name}“`),
      fueText('p', '', o.shop ? `Sie steht dann bei allen hier unter „Geteilt“ als „${o.name}“. Ihr könnt eintragen, abhaken und löschen.` : `${wer} sieht auch, was ihr in dieser Liste ändert.`));
    const andere = this._bewohner().filter((y) => y !== ich);
    if (andere.length && !o.shop) {
      el.append(fueText('div', 'ab', 'Wer sieht die Liste bei euch?'), fueKasten([{ bild: this._avatar(ich), name: `${this._teilName(ich)} (${fueDe() ? 'du' : 'you'})` },
        ...andere.map((p) => ({ bild: this._avatar(p), name: this._teilName(p), an: d.mit.has(p), tun: (an) => { if (an) d.mit.add(p); else d.mit.delete(p); } }))]));
    }
    const r = document.createElement('div'); r.className = 'add nlf'; r.hidden = true; r.style.marginTop = '16px';
    const i = document.createElement('input'); i.placeholder = 'Name der Liste'; r.appendChild(i); el.append(r);
    const antwort = (ja) => this._hhRuf('answer_offer', { household: h.id, offer: o.id, accept: ja, ...(ja ? { persons: [...d.mit], ...(r.hidden ? {} : { name: i.value.trim() }) } : {}) }, true);
    const tun = (ja, dann) => {
      knoepfe.forEach((k) => { k.disabled = true; }); sagen('Einen Moment …');
      antwort(ja).then(dann, (e) => {
        // Den Namen gibt es hier schon: unter einem anderen annehmen
        const doppelt = e.translation_key === 'list_exists'; if (doppelt && r.hidden) { r.hidden = false; i.value = `${fueListeT(o.name)} ${wer}`; }
        knoepfe.forEach((k) => { k.disabled = false; }); sagen(this._hhFehler(doppelt ? { translation_key: 'hh_name' } : e), true); fueHaptik('warning');
      });
    };
    const knoepfe = [knopf('Annehmen', () => tun(true, (a) => {
      fueHaptik('success'); if (!o.shop) this._gNeuBis = Date.now() + 15000;
      this._grpDialog({ art: 'hh-da', ganz: true, name: o.shop ? o.name : a.list, sicht: o.shop ? `ek:${o.id}` : `g:${a.list}` });
    }), 'an'), knopf('Ablehnen', () => tun(false, zu))];
    unten(...knoepfe); return el;
  },
  _hhDa(d) {
    const { el, knopf, unten } = fueSeite({ titel: `„${fueOhneEmoji(fueListeT(d.name))}“ ist da`, bild: fueSym('mdi:check', 48), mitte: true }); el._d = d; el.classList.add('hh');
    el.append(fueText('p', '', 'Du findest die Liste im Menü unter „Geteilt“, hier und überall sonst, wo du TodoBear nutzt.'));
    unten(knopf('Liste öffnen', () => {
      this._grpDlg = null; this._grpEl = null;
      if (d.sicht.startsWith('ek:') && !this._ekHaus(d.sicht)) this._ekWunsch = d.sicht; else this._sicht = d.sicht;
      this._gNeuBis = Date.now() + 15000; this._zeichnen(); setTimeout(fueOffline.wechseln, 0);
    }, 'an')); return el;
  },

  /** Zeilen im Menü für Listen, die ein anderer Haushalt anbietet */
  _hhMenue() {
    return this._hhAngebote().map(({ h, o }) => {
      const e = document.createElement('div'); e.className = 'li hha';
      e.append(fueSym('mdi:home-import-outline'), fueText('span', '', `${o.by || h.name} teilt „${fueOhneEmoji(fueListeT(o.name))}“`));
      e.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._drueberZu(); this._grpDialog({ art: 'hh-angebot', ganz: true, h, o }); });
      return e;
    });
  },
  /** Aus der Seite hinter dem Link (?einladung=<Einladung>) oder aus dem Push (?einladung=<Kennung der Liste>). Bis die
   *  Integration geladen ist, wartet die Angabe; danach verschwindet sie aus der Adresse. */
  _hhVonAussen() {
    if (!this._hh() || !this._el) return;
    const q = new URLSearchParams(location.search); const w = q.get('einladung') || ''; q.delete('einladung');
    try { history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '') + location.hash); } catch (e) { /* Adresse bleibt */ }
    this._drueberZu();
    if (/^[A-Za-z0-9_-]{43}$/.test(w)) { this._grpDialog({ art: 'hh-link', text: w, gleich: true }); return; }
    const a = this._hhAngebote().find((y) => y.o.id === w);
    if (a) this._grpDialog({ art: 'hh-angebot', ganz: true, ...a }); else fueOffline.hinweis('Diese Einladung ist schon beantwortet', 5000);
  },
};
