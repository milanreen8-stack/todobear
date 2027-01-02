// Einstellungen in der App: Profil, Nutzerverwaltung, Benachrichtigungen, Sprachassistenten, verbundene Haushalte, App. Erreichbar über das
// Profilbild. Jede Änderung gilt sofort. Nutzerverwaltung, Benachrichtigungen und Sprachassistenten sieht und ändert nur ein Administrator von Home Assistant.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
// Seiten: { art: 'ei-start' | 'ei-weg' | 'ei-fehlt' | 'ei-sprache' | 'ei-liste' | 'ei-app' | 'ei-teilen' | 'ei-haus', ganz: true, von }
const FUE_SPRACHE = {
  alexa_devices: { name: 'Alexa', icon: 'mdi:microphone-outline' },
  google_tasks: { name: 'Google Tasks', icon: 'mdi:google' },
  shopping_list: { name: 'Assist', icon: 'mdi:home-assistant' },
};
const FUE_AG_EINST = {
  _einAuf(d) { this._einstOffen = false; this._menue.zu(); this._grpDialog({ ganz: true, von: 'ei-start', ...d }); requestAnimationFrame(() => fueAnfangZeigen(this, fueRoller(this))); },
  _einZu() { this._grpDlg = null; this._grpEl = null; this._zeichnen(); },
  /** Zeile im kleinen Menü hinter dem Profilbild */
  _einZeile() {
    if (!this._einStandort()) return null;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'en';
    b.append(fueSym('mdi:cog-outline'), fueText('span', '', 'Einstellungen'), fueSym('mdi:chevron-right'));
    b.addEventListener('click', () => this._einAuf({ art: 'ei-start', von: 'zu' })); return b;
  },
  _einSeite(d) {
    const zurueck = () => { if (d.von === 'zu') this._einZu(); else if (d.von === 'st-wer') this._startAuf('st-wer'); else this._einAuf({ art: d.von, von: d.von === 'ei-start' ? 'zu' : 'ei-start' }); };
    const teile = { 'ei-start': '_eiStart', 'ei-weg': '_eiWeg', 'ei-fehlt': '_eiFehlt', 'ei-sprache': '_eiSprache', 'ei-liste': '_eiListe', 'ei-app': '_eiApp', 'ei-teilen': '_eiTeilen', 'ei-haus': '_eiHaus' };
    const titel = { 'ei-start': 'Einstellungen', 'ei-fehlt': 'Person hinzufügen', 'ei-sprache': 'Sprachassistenten', 'ei-liste': (FUE_SPRACHE[d.was] || {}).name, 'ei-app': 'App installieren', 'ei-teilen': 'Liste teilen', 'ei-weg': d.p && this._einWegTitel(d.p), 'ei-haus': d.h && this._hhName(d.h) }[d.art];
    // Am PC steht das Menü daneben, zurück braucht es dort nur auf den Unterseiten
    const seite = fueSeite({ titel, zurueck: this.clientWidth <= 720 || d.von !== 'zu' ? zurueck : null });
    const inhalt = document.createElement('div'); seite.el._d = d; seite.el.append(inhalt, seite.hin);
    const malen = (s) => { if (s) this._einDaten = s; const neu = this[teile[d.art]](d, this._einDaten || {}, { ...seite, zurueck, malen, tun }).filter(Boolean); if (neu.length !== 1 || inhalt.firstChild !== neu[0]) inhalt.replaceChildren(...neu); /* sonst verlöre ein Formular den Cursor */ };
    /** Ändern: Antwortet Home Assistant mit einem Fehler, steht alles wieder wie vorher */
    const tun = (typ, daten) => { seite.sagen(''); return this._einRuf(typ, daten).then((s) => { setTimeout(() => { if (this._grpDlg === d) malen(s); }, 200); return s; }, (e) => { seite.sagen(this._einFehler(e), true); fueHaptik('warning'); malen(); throw e; }); };
    malen();
    if (d.art === 'ei-app') fueHttpsHolen(this._hass).then((da) => { if (da && this._grpDlg === d) malen(); });
    if (['ei-start', 'ei-sprache', 'ei-liste'].includes(d.art)) this._einRuf('setup').then((s) => { if (this._grpDlg === d) malen(s); }, (e) => seite.sagen(this._einFehler(e), true));
    return seite.el;
  },
  _eiStart(d, s, { tun, malen }) {
    const lb = (t) => fueText('div', 'ab', t); const out = [];
    const profil = this._einProfil(tun, malen); if (profil) out.push(lb('Profil'), profil);
    const still = () => {};
    if (s.people) {
      const schalten = (p) => (an, i) => {
        // Hat die Person Aufgaben, zuerst fragen, was damit passiert
        if (!an && p.tasks) { i.checked = true; this._einAuf({ art: 'ei-weg', p }); return; }
        tun('set_person', { person: p.id, on: an }).then((x) => { if (!an && p.id === x.me) this._einSelbstWeg(); }).catch(still);
      };
      out.push(lb('Nutzerverwaltung'), fueKasten([
        ...s.people.filter((p) => !p.gone).map((p) => this._einPerson(p, s, p.on, schalten(p))),
        { bild: fueKreis('mdi:account-plus-outline'), name: 'Person hinzufügen', tun: () => this._einAuf({ art: 'ei-fehlt' }) },
      ]));
      const liegt = s.people.filter((p) => !p.on && p.tasks);
      if (liegt.length) out.push(lb('Gespeicherte Aufgaben'), fueKasten(liegt.map((p) => ({ bild: this._avatar(p.id), name: p.name, klein: p.tasks === 1 ? '1 Aufgabe' : `${p.tasks} Aufgaben`, tun: () => this._einAuf({ art: 'ei-weg', p }) }))));
      const push = (k, icon, name, klein) => ({ bild: fueKreis(icon), name, klein, an: s[k], tun: (an) => tun('setup_save', { [k]: an }).catch(still) });
      out.push(lb('Benachrichtigungen'), fueKasten([push('shopping_push', 'mdi:cart-outline', 'Einkauf gestartet', 'Die anderen können melden, was noch fehlt'), push('bears_push', 'mdi:trophy-outline', 'Bären des Monats', 'Am 1. um 18 Uhr')]));
      out.push(lb('Sprachassistenten'), fueKasten(this._einSprachZeilen(s)));
    }
    const hh = this._hh() || [];
    // Eine Zeile je verbundenem Haushalt, darunter der Weg zu neuen
    if (this._hh()) {
      out.push(lb('Verbundene Haushalte'), fueKasten([
        ...hh.map((h) => ({ bild: fueKreis('mdi:home-outline'), name: this._hhName(h), klein: this._einHausStand(h), tun: () => this._einAuf({ art: 'ei-haus', h }) })),
        { bild: fueKreis('mdi:account-multiple-plus-outline'), name: 'Liste teilen', klein: hh.length ? '' : 'Noch keiner verbunden', knopf: 'Einladen', tun: () => this._einAuf({ art: 'ei-teilen' }) },
        // Hierher schickt die Seite hinter dem Link (cloud/sync/page.js), wer sie ohne Home-Assistant-App öffnet
        { bild: fueKreis('mdi:email-open-outline'), name: 'Einladung annehmen', tun: () => this._hhAnnehmen() },
      ]));
    }
    out.push(lb('App'), fueKasten([
      fueKiosk() ? null : { bild: fueKreis('mdi:cellphone-arrow-down'), name: 'App installieren', tun: () => this._einAuf({ art: 'ei-app' }) },
      { bild: fueKreis('mdi:star-outline'), name: 'Neuerungen', klein: `TodoBear ${FUE_VERSION}`, tun: () => this._nuAuf() },
      { bild: fueKreis('mdi:teddy-bear'), name: 'Bären-Animationen', klein: 'Nur auf diesem Gerät', an: !fueBaerAus(), tun: (an) => { fueMerk('fue-baer-aus', an ? '0' : '1'); } },
    ]));
    return out;
  },
  /** Kasten mit dem eigenen Kreis und den Farben zur Wahl. Eine vergebene zeigt, wer sie hat, und geht trotzdem */
  _einProfil(tun, neu) {
    const ich = this._person(); const app = fueApp(this._hass); const farben = app && app.a.colors;
    if (!ich || !farben || !farben[ich]) return null;
    const el = fueKasten([{ bild: this._avatar(ich), name: this._teilName(ich), klein: 'So sehen dich die anderen' }]); el.classList.add('profil');
    const wahl = document.createElement('div'); wahl.className = 'pfw'; wahl.setAttribute('role', 'radiogroup'); wahl.setAttribute('aria-label', 'Deine Farbe');
    // Bis Home Assistant die neue Farbe meldet, gilt die angetippte
    if (this._einFarbe === farben[ich]) this._einFarbe = null;
    const jetzt = this._einFarbe || farben[ich]; const kreis = el.querySelector('.teiz .av');
    kreis.style.background = fueProfilFarbe(this._hass, jetzt); kreis.style.color = fueAufFarbe(kreis.style.background);
    wahl.append(...FUE_PROFILFARBEN.map(([k, name]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pfk' + (k === jetzt ? ' an' : ''); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === jetzt));
      const wer = Object.keys(farben).filter((p) => p !== ich && farben[p] === k).map((p) => this._teilName(p));
      b.title = [fueT(name), ...wer].join(' · '); b.setAttribute('aria-label', b.title);
      b.style.background = fueProfilFarbe(this._hass, k); b.style.color = fueAufFarbe(b.style.background);
      if (k === jetzt) b.append(fueSym('mdi:check', 22)); else if (wer.length) b.textContent = wer[0].slice(0, 1).toUpperCase();
      b.addEventListener('click', () => {
        if (k === jetzt) return;
        this._einFarbe = k; fueHaptik('light'); neu();
        tun('set_color', { color: k }).catch(() => { this._einFarbe = null; neu(); });
      });
      return b;
    }));
    el.append(fueText('div', 'pft', 'Deine Farbe'), wahl); return el;
  },
  _einSprachZeilen(s) {
    return Object.entries(FUE_SPRACHE).map(([was, { name, icon }]) => {
      const v = (s.voice || {})[was]; if (!v || (was === 'shopping_list' && !v.lists.length)) return null;
      const n = v.lists.length; const an = v.lists.filter((x) => x.on).length;
      const klein = v.renew ? 'Anmeldung abgelaufen' : was === 'shopping_list' ? (an ? 'Verbunden' : 'Einkaufsliste von Home Assistant gefunden, noch nicht verbunden')
        : an ? (an === 1 ? '1 Liste verbunden' : `${an} Listen verbunden`) : n ? (n === 1 ? '1 Liste gefunden, noch nicht verbunden' : `${n} Listen gefunden, noch nicht verbunden`) : v.set_up ? 'Eingerichtet, aber ohne Listen' : 'Nicht eingerichtet';
      return { bild: fueKreis(icon), name, klein, knopf: v.renew ? 'Neu anmelden' : an ? 'Ändern' : n ? 'Verbinden' : v.possible && !v.set_up ? 'Einrichten' : 'Anleitung', tun: () => this._einAuf({ art: 'ei-liste', was, von: this._grpDlg && this._grpDlg.art === 'ei-sprache' ? 'ei-sprache' : 'ei-start' }) };
    });
  },
  _eiSprache(d, s) { return [fueText('p', '', 'Was du Alexa, Google oder Assist sagst, landet in TodoBear.'), s.voice ? fueKasten(this._einSprachZeilen(s)) : null]; },
  /** Listen eines Sprachdienstes an- und abwählen, oder die Anleitung, wenn es keine gibt */
  _eiListe(d, s, seite) {
    const { tun } = seite;
    const v = (s.voice || {})[d.was]; if (!v) return [];
    const alexa = d.was === 'alexa_devices' && this._alexaSeite(d, s, v, seite); if (alexa) return alexa;
    if (!v.lists.length) return this._einAnleitung(d.was, v);
    const senden = (liste, an) => {
      const alle = Object.values(s.voice).flatMap((x) => x.lists).map((x) => (x.id === liste.id ? { ...x, on: an } : x));
      const von = (k) => alle.filter((x) => x.on && x.kind === k).map((x) => x.id);
      tun('setup_save', { inbox_shopping_lists: von('inbox_shopping_lists'), inbox_tasks_lists: von('inbox_tasks_lists') }).catch(() => {});
    };
    const out = [fueText('p', '', 'TodoBear holt die Einträge alle 2 Minuten ab. Die verbundenen Listen sind danach dort leer, auch in der App des Anbieters.'),
      fueKasten(v.lists.map((x) => this._einListenZeile(x, x.on, (an) => senden(x, an))))];
    if (Object.values(s.voice).some((y) => y.lists.some((x) => x.on && x.kind === 'inbox_tasks_lists')) && s.persons.length > 1) {
      out.push(fueText('div', 'ab', 'Aufgaben ohne Namen'), fueKasten(s.persons.map((p) => ({ bild: this._avatar(p), name: this._teilName(p), an: p === s.inbox_person, wahl: 'fuer', tun: () => tun('setup_save', { inbox_person: p }).catch(() => {}) }))),
        fueText('p', 'kl', 'Mit Namen geht es direkt: „Anna: Zahnarzt anrufen morgen“.'));
    }
    return out;
  },
  _einListenZeile(x, an, tun) { const ek = x.kind === 'inbox_shopping_lists'; return { bild: fueKreis(ek ? 'mdi:cart-outline' : 'mdi:format-list-checks'), name: x.name, klein: ek ? 'Kommt auf die Einkaufsliste' : 'Wird zu Aufgaben', an, tun }; },
  _einAnleitung(was, v) {
    const ol = document.createElement('ol');
    const schritt = (text, ziel, wort) => { const li = document.createElement('li'); li.append(fueText('span', '', text)); if (ziel) { const a = document.createElement('a'); a.href = ziel; if (!ziel.startsWith('/') || fueKiosk()) { a.target = '_blank'; a.rel = 'noopener'; } a.textContent = wort; li.append(document.createElement('br'), a); } ol.append(li); };
    const ha = `/_my_redirect/config_flow_start?domain=${was}`;
    if (was === 'alexa_devices') {
      if (v.set_up) return [fueText('p', '', v.possible ? 'Alexa ist eingerichtet, zeigt aber noch keine Listen. Gleich nach dem Einrichten kann das ein paar Minuten dauern.' : 'Alexa ist eingerichtet, zeigt aber keine Listen. Die gibt es ab Home Assistant 2026.7.')];
      return [fueText('p', '', v.possible === false ? 'Alexa verbindest du ab Home Assistant 2026.7. Bitte aktualisiere zuerst Home Assistant.' : 'Bitte starte Home Assistant einmal neu. Danach verbindest du Alexa hier.')];
    } else {
      if (v.set_up) return [fueText('p', '', 'Google Tasks ist eingerichtet, zeigt aber keine Listen.')];
      schritt('In der Google Cloud Console ein Projekt anlegen und die Google Tasks API einschalten.', 'https://console.cloud.google.com/apis/library/tasks.googleapis.com', 'Google Cloud Console öffnen');
      schritt('Bei „Google Auth Platform“ auf „Jetzt starten“ klicken: einen App-Namen (zum Beispiel Home Assistant) und deine E-Mail eintragen, als Zielgruppe „Extern“ wählen.', 'https://console.cloud.google.com/auth/branding', 'Google Auth Platform öffnen');
      schritt('Unter „Branding“ als Startseite https://www.home-assistant.io eintragen, als Datenschutzerklärung https://www.home-assistant.io/privacy und als autorisierte Domain home-assistant.io. Kein Logo hochladen, sonst will Google die App prüfen. Speichern.', 'https://console.cloud.google.com/auth/branding', 'Branding öffnen');
      schritt('Unter „Zielgruppe“ auf „App veröffentlichen“ klicken und bestätigen, sonst läuft die Anmeldung alle 7 Tage ab. Ist der Knopf grau, fehlt unter „Branding“ noch eine Angabe.', 'https://console.cloud.google.com/auth/audience', 'Zielgruppe öffnen');
      schritt('Unter „Clients“ einen Client vom Typ „Webanwendung“ anlegen, mit der Weiterleitungs-URI https://my.home-assistant.io/redirect/oauth. Client-ID und Clientschlüssel gleich kopieren, den Schlüssel zeigt Google nur einmal.', 'https://console.cloud.google.com/auth/clients', 'Clients öffnen');
      schritt('Weiter in Home Assistant, nicht mehr bei Google: Der Link öffnet dort den Dialog für „Google Tasks“. Von Hand: Einstellungen → Geräte & Dienste → Integration hinzufügen → „Google Tasks“. Einen beliebigen Namen eintragen, dazu die Client-ID und als OAuth-Client-Geheimnis den Clientschlüssel von Google, dann „Hinzufügen“.', ha, 'In Home Assistant öffnen');
      schritt('Danach öffnet sich Google: dein Konto wählen und zustimmen. Meldet Google, dass die App nicht überprüft ist, ist das normal: Es ist die App, die du gerade selbst angelegt hast. Auf „Erweitert“ klicken und dann auf den Link, der mit „(unsicher)“ endet. Zum Schluss auf „Link account“ klicken.');
      schritt('Zurück in TodoBear: auf dein Profilbild tippen, dann Einstellungen → Google Tasks → „Verbinden“ und die Listen einschalten. Gemini legt Aufgaben auch dort ab.');
    }
    return [ol];
  },
  _eiFehlt() {
    const ol = document.createElement('ol');
    ['In Home Assistant unter Einstellungen → Personen auf „Person hinzufügen“ tippen und den Namen eintragen.', '„Person darf sich anmelden“ einschalten, damit sie TodoBear auf dem eigenen Handy öffnen kann.', 'Hierher zurückkommen und die Person einschalten.'].forEach((t) => ol.append(fueText('li', '', t)));
    const u = document.createElement('div'); u.className = 'gzu';
    const link = (ziel, text, art, wohin) => { const a = document.createElement('a'); a.className = art; a.href = ziel; a.textContent = text; if (wohin) { a.target = wohin; a.rel = 'noopener'; } u.append(a); };
    // In der installierten App am Handy öffnet der Link die App von Home Assistant, über den Namen auf dem Server, auf dem
    // TodoBear läuft. Passt er nicht (in der App umbenannt), fragt Android nach, das iPhone nimmt den ersten Server.
    // Ob die App installiert ist, lässt sich nicht erkennen, darum der zweite Weg über den Browser.
    if (fueKiosk() && fueHandy()) {
      const name = this._hass && this._hass.config && this._hass.config.location_name;
      link('homeassistant://navigate/config/person' + (name ? '?server=' + encodeURIComponent(name) : ''), 'Personen öffnen', 'nlb an', '_top');
      link('/config/person', 'Im Browser öffnen', 'nlb', '_blank');
    } else link('/config/person', 'Personen öffnen', 'nlb an', fueKiosk() && '_blank');
    return [ol, u];
  },
  _eiApp() {
    const u = document.createElement('div'); u.className = 'gzu'; const ua = navigator.userAgent;
    // Das iPad meldet sich als Mac, nur mit Fingern
    const mac = /Macintosh/.test(ua); const ios = /iPhone|iPad/.test(ua) || (mac && navigator.maxTouchPoints > 1);
    const link = (ziel, text, neu) => { const a = document.createElement('a'); a.className = 'nlb an'; a.href = ziel; a.textContent = text; if (neu) { a.target = '_blank'; a.rel = 'noopener'; } u.append(a); };
    const p = [fueText('p', '', 'TodoBear hat dann ein eigenes Symbol, startet schneller und geht auch ohne Netz.')];
    const adresse = this._windowsZiel().replace(/\?.*$/, '');
    if (!adresse) return [...p, fueText('p', '', 'Dafür braucht Home Assistant eine Adresse mit https, zum Beispiel über Nabu Casa oder eine eigene Domain.')];
    if (/Android/.test(ua) && this._appZiel()) link(this._appZiel(), 'Als App installieren');
    else if (ios || (mac && !/Chrome/.test(ua))) {
      const ol = document.createElement('ol'); ['Diese Adresse in Safari öffnen und anmelden.', ios ? 'Auf das Teilen-Symbol tippen, dann „Zum Home-Bildschirm“.' : 'In der Menüleiste auf „Ablage“ klicken, dann „Zum Dock hinzufügen“.'].forEach((t) => ol.append(fueText('li', '', t))); p.push(ol, fueText('p', 'kl', adresse));
      const b = document.createElement('button'); b.className = 'nlb an'; b.textContent = 'Adresse kopieren'; b.addEventListener('click', () => this._hhKopieren(adresse).then(() => { b.textContent = 'Kopiert'; })); u.append(b);
    } else { link(this._windowsZiel(), 'Auf diesem Computer installieren', true); p.push(fueText('p', 'kl', 'Am Handy: TodoBear dort öffnen und in den Einstellungen auf „App installieren“ tippen.')); }
    return [...p, u];
  },
  /** Mit wem, wählt man wie sonst in „Liste bearbeiten“; hier nur, welche Liste */
  _eiTeilen() {
    const auf = (sicht) => () => { this._einZu(); this._zeige(sicht); this._abtTun(sicht); };
    const app = fueApp(this._hass); const eigen = this._listen(); const gl = this._geteilt();
    return [fueText('p', '', 'Welche Liste möchtest du teilen? Im nächsten Schritt wählst du, mit wem.'), fueKasten([
      ...eigen.map((l) => ({ bild: fueKreis('mdi:format-list-bulleted'), name: fueOhneEmoji(l), tun: auf(l) })),
      ...gl.map((l) => ({ bild: fueKreis('mdi:account-multiple-outline'), name: fueOhneEmoji(l.n), klein: 'Schon geteilt', tun: auf('g:' + l.n) })),
      app && app.a.household_shop ? { bild: fueKreis('mdi:cart-outline'), name: 'Einkaufsliste', klein: 'Mit einem anderen Haushalt', tun: auf('Einkauf') } : null,
    ])];
  },
  /** Listen, die mit diesem Haushalt geteilt sind: eigene mit Namen, die der anderen hier nur als Zahl */
  _einHausListen(h) {
    const meine = this._geteilt().filter((l) => l.h in h.lists);
    return { meine, fremd: Object.keys(h.lists).length - meine.length, shop: !!(h.shop && h.shop.on), ihre: h.shop_theirs || null };
  },
  _einHausStand(h) {
    if (h.state === 'lost') return 'Verbindung beendet';
    const n = Object.keys(h.lists).length + (h.shop && h.shop.on ? 1 : 0) + (h.shop_theirs ? 1 : 0);
    if (fueDe()) return `${h.on ? `Verbunden` : `Gerade nicht erreichbar`} · ${n === 1 ? '1 Liste' : `${n} Listen`}`;
    return `${h.on ? `Connected` : `Not reachable right now`} · ${n === 1 ? '1 list' : `${n} lists`}`;
  },
  /** Ein verbundener Haushalt: was geteilt ist, und alles auf einmal beenden */
  _eiHaus(d, s, { sagen, zurueck }) {
    const h = (this._hh() || []).find((x) => x.id === d.h.id) || d.h; const de = fueDe(); const weg = h.state === 'lost';
    const { meine, fremd, shop, ihre } = this._einHausListen(h); const wer = this._hhName(h);
    const seit = h.since ? new Date(h.since * 1000).toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const out = [weg ? fueText('p', 'kl', 'Die Verbindung ist beendet. Eure Listen sind noch da, werden aber nicht mehr abgeglichen.')
      : fueText('p', 'kl', de ? `Haushalt „${h.name}“${seit ? ` · verbunden seit ${seit}` : ''}` : `Household "${h.name}"${seit ? ` · connected since ${seit}` : ''}`)];
    const zeilen = [
      ...meine.map((l) => ({ bild: fueKreis('mdi:format-list-bulleted'), name: fueOhneEmoji(l.n), klein: de ? `Mit ${this._hhName(h, l)}` : `With ${this._hhName(h, l)}` })),
      fremd ? { bild: fueKreis('mdi:format-list-bulleted'), name: de ? (fremd === 1 ? '1 weitere Liste' : `${fremd} weitere Listen`) : (fremd === 1 ? '1 more list' : `${fremd} more lists`), klein: 'Von anderen bei euch, du siehst sie nicht' } : null,
      shop ? { bild: fueKreis('mdi:cart-outline'), name: 'Eure Einkaufsliste', klein: de ? `${wer} kann eintragen und abhaken` : `${wer} can add and check off` } : null,
      ihre ? { bild: fueKreis('mdi:cart-outline'), name: ihre.name, klein: 'Die Einkaufsliste des anderen Haushalts' } : null,
    ].filter(Boolean);
    if (!weg && (h.people || []).length) out.push(fueText('p', 'kl', this._und(h.people)));
    if (zeilen.length) out.push(fueText('div', 'ab', weg ? 'Das habt ihr geteilt' : 'Das teilt ihr'), fueKasten(zeilen));
    const text = weg ? 'Haushalt entfernen' : 'Verbindung trennen';
    const b = document.createElement('button'); b.className = 'nlb rand warn'; b.textContent = text;
    const ruhig = () => { clearTimeout(b._zeit); b._sicher = false; b.className = 'nlb rand warn'; b.textContent = text; };
    b.addEventListener('click', () => {
      if (!b._sicher) { b._sicher = true; b.className = 'nlb rot'; b.textContent = `Sicher? ${text}`; fueHaptik('warning'); b._zeit = setTimeout(ruhig, 3000); return; }
      clearTimeout(b._zeit); b.disabled = true; sagen('Einen Moment …');
      this._hhRuf('disconnect_household', { household: h.id }).then(() => {
        fueHaptik('success'); fueOffline.hinweis('Die Verbindung ist getrennt', 4000); if (this._grpDlg === d) zurueck();
      }, (e) => { b.disabled = false; ruhig(); sagen(this._hhFehler(e), true); fueHaptik('warning'); });
    });
    const u = document.createElement('div'); u.className = 'gzu'; u.append(b); out.push(u);
    const folgen = [];
    if (!weg) folgen.push(de ? `Danach teilt ihr nichts mehr.` : `After that you no longer share anything.`);
    if (meine.length + fremd) folgen.push(de ? `Gemeinsame Listen behalten beide Haushalte als eigene Kopie.` : `Both households keep the shared lists as copies of their own.`);
    if (shop && !weg) folgen.push(de ? `Eure Einkaufsliste verschwindet drüben.` : `Your shopping list disappears from theirs.`);
    if (ihre) folgen.push(de ? `„${ihre.name}“ verschwindet bei euch.` : `"${ihre.name}" disappears here.`);
    if (weg) folgen.push(de ? `Zum Erneuern danach eine neue Einladung schicken.` : `To reconnect, send a new invitation afterwards.`);
    out.push(fueText('p', 'kl', folgen.join(' '))); return out;
  },
  _abtTun(sicht) { const f = this._bearbeitbar(sicht); if (f) f(); },

  // Jemand geht: Was passiert mit den eigenen Aufgaben?
  _einWegTitel(p) { return fueDe() ? (p.on ? `${p.name} entfernen` : `Aufgaben von ${p.name}`) : (p.on ? `Remove ${p.name}` : `Tasks of ${p.name}`); },
  _einSelbstWeg() { this._nurEinkauf(); },
  async _einExport(p) {
    const h = await fueOffline.verbindung();
    const r = await h.callWS({ type: 'auth/sign_path', path: `/api/todo_app/export/${p.id}`, expires: 300 });
    const a = document.createElement('a'); a.href = r.path; a.download = `TodoBear ${p.name}.csv`; document.body.appendChild(a); a.click(); a.remove();
  },
  _eiWeg(d, s, { sagen, zurueck }) {
    const p = d.p; const de = fueDe(); const n = p.tasks; const out = [];
    const viele = de ? (n === 1 ? '1 Aufgabe' : `${n} Aufgaben`) : (n === 1 ? '1 task' : `${n} tasks`);
    if (p.on) out.push(fueText('p', '', de ? `${p.name} sieht dann nur noch die Einkaufsliste. Aufgaben in geteilten Listen bleiben für die anderen da.` : `${p.name} then only sees the shopping list. Tasks in shared lists stay for the others.`));
    out.push(fueText('div', 'ab', p.on ? 'Was passiert mit den eigenen Aufgaben?' : 'Was möchtest du tun?'));
    d.wahl = d.wahl || (p.on ? 'lassen' : 'csv');
    const ok = document.createElement('button'); const u = document.createElement('div'); u.className = 'gzu'; const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zurueck);
    const knopf = () => {
      const text = { lassen: 'Entfernen', csv: p.on ? 'Exportieren und entfernen' : 'Exportieren', weg: de ? `${viele} löschen` : `Delete ${viele}` }[d.wahl];
      ok.className = `nlb ${d.wahl === 'weg' ? 'rot' : 'an'}`; ok.textContent = text; ok._sicher = false;
    };
    const wahl = (k, name, klein, rot) => ({ name, klein, rot, wahl: 'weg', an: d.wahl === k, tun: () => { d.wahl = k; sagen(''); knopf(); } });
    out.push(fueKasten([
      p.on ? wahl('lassen', 'Gespeichert lassen', 'Macht die Person wieder mit, ist alles wieder da.') : null,
      wahl('csv', 'Als CSV exportieren', 'Eine Tabelle für Excel und andere Programme. Die Aufgaben bleiben gespeichert.'),
      wahl('weg', 'Alle löschen', 'Endgültig, mit Notizen und Dateien.', true),
    ]));
    ok.addEventListener('click', async () => {
      if (d.wahl === 'weg' && !ok._sicher) { ok._sicher = true; ok.textContent = 'Wirklich endgültig löschen?'; fueHaptik('warning'); return; }
      ok.disabled = true; sagen('Einen Moment …');
      try {
        if (d.wahl === 'csv') await this._einExport(p);
        if (p.on || d.wahl === 'weg') this._einDaten = await this._einRuf('set_person', { person: p.id, on: false, delete: d.wahl === 'weg' });
        fueHaptik('success');
        fueOffline.hinweis({ lassen: 'Die Aufgaben bleiben gespeichert', csv: 'Die Datei wird heruntergeladen', weg: 'Die Aufgaben sind gelöscht' }[d.wahl], 4000);
        if (p.on && p.id === (this._einDaten || {}).me) this._einSelbstWeg(); else zurueck();
      } catch (e) { ok.disabled = false; knopf(); sagen(this._einFehler(e), true); fueHaptik('warning'); }
    });
    knopf(); u.append(ok, ab); out.push(u); return out;
  },
};
