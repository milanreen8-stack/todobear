// Alexa in TodoBear einrichten und nach Ablauf neu anmelden (Einstellungen → Alexa, nur Administratoren).
// Die Seite führt den Einrichtungsdialog von Home Assistant für „Alexa Devices“ über dessen Schnittstelle, wie es Home Assistant
// selbst tut. E-Mail, Passwort und Code gehen nur dorthin, TodoBear merkt sich nichts davon.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte. Was die Integration dazu weiß
// (possible, renew, main), steht in onboarding.py.
// Klappt das bei einem Konto nicht, geht es auch mit einem kurzen Code, den man bei Amazon eingibt (code, siehe alexa.py).
// An der Seite { art: 'ei-liste', was: 'alexa_devices' }: form (die Anmeldung, bleibt beim Neuzeichnen stehen), lauf (Nummer des
// Versuchs, ein neuer oder „Abbrechen“ macht den alten ungültig), frisch (gerade eingerichtet: Listen vorschlagen),
// code (der Code steht auf der Seite).
const FUE_DIALOG = '/api/config/config_entries/flow';
const FUE_ALEXA_FEHLER = {
  invalid_auth: 'Die Anmeldung hat nicht geklappt. Prüfe E-Mail und Passwort und nimm einen neuen Code aus der Authenticator-App.',
  cannot_connect: 'Amazon ist gerade nicht erreichbar. Bitte später noch einmal versuchen.',
  cannot_retrieve_data: 'Die Anmeldung hat geklappt, aber Amazon schickt gerade keine Daten. Bitte später noch einmal versuchen.',
  offline: 'Keine Verbindung zu Home Assistant',
  // Anmelden mit Code (alexa.py)
  no_code: 'Amazon hat keinen Code geschickt. Bitte später noch einmal versuchen.',
  expired: 'Der Code wurde nicht rechtzeitig bestätigt. Bitte noch einmal anfangen.',
  failed: 'Amazon hat den Code angenommen, danach ging etwas schief. Bitte noch einmal versuchen.',
};
// invalid_auth meldet Home Assistant auch, wenn Amazon eine Seite zeigt, die es nicht kennt. Ob die Daten stimmen, weiß hier also niemand.
const FUE_ALEXA_KONTO = 'Klappt die Anmeldung mit denselben Daten auf der Amazon-Seite? Dann liegt es nicht an dir. Nimm „Mit Code anmelden“, dabei meldest du dich direkt bei Amazon an.';
const FUE_ALEXA_APP = ['Amazon muss dich beim Anmelden nach dem Code aus einer Authenticator-App fragen, nicht nach einem per SMS. Das stellst du unter Mein Konto → Anmelden und Sicherheit → Zwei-Schritt-Verifizierung ein.',
  'Kommt der Code bisher per SMS? Umstellen geht nicht direkt: Klicke dort auf „Deaktivieren“, setze im Fenster das Häkchen zum Löschen der Einstellungen und schalte die Verifizierung neu ein. Wähle dabei zuerst die App.'];
const FUE_AG_ALEXA = {
  /** Schnittstelle von Home Assistant. Fehler mit code: Home Assistant hat geantwortet, ohne: die Verbindung war weg */
  async _haDialog(art, pfad = '', daten) {
    const { auth } = await fueOffline.verbindung(); if (!auth) throw new Error('offline');
    if (auth.expired) await auth.refreshAccessToken();
    const r = await fetch(FUE_DIALOG + pfad, { method: art, headers: { Authorization: `Bearer ${auth.data.access_token}`, 'Content-Type': 'application/json' }, body: daten && JSON.stringify(daten) });
    if (!r.ok) throw Object.assign(new Error('dialog'), r.status < 500 ? { code: r.status } : {});
    return r.json();
  },
  /** Ein Versuch: '' = angemeldet, sonst der Grund; null = inzwischen abgebrochen (gilt() ist falsch) */
  async _alexaVersuch(neu, daten, gilt) {
    let id = neu;
    // Der Dialog fürs neue Anmelden gehört Home Assistant und bleibt offen, ein eigener wird nach jedem Versuch geschlossen
    const zu = () => { if (id && !neu) this._haDialog('DELETE', `/${id}`).catch(() => {}); };
    try {
      if (!id) { const f = await this._haDialog('POST', '', { handler: 'alexa_devices' }); id = f.flow_id; if (f.type !== 'form') return f.reason || 'unknown'; }
      if (!gilt()) { zu(); return null; }
      let r = await this._haDialog('POST', `/${id}`, daten); let weg = 0;
      while (gilt() && /^progress/.test(r.type)) {
        await fuePause(1500);
        if (gilt()) try { r = await this._haDialog('GET', `/${id}`); weg = 0; } catch (e) { if (e.code || ++weg > 20) throw e; }
      }
      if (r.type === 'create_entry' || (r.type === 'abort' && /^(already_configured|reauth_successful)$/.test(r.reason))) return gilt() ? '' : null;
      zu(); return gilt() ? (r.errors || {}).base || r.reason || 'unknown' : null;
    } catch (e) { zu(); throw e; }
  },
  /** Listen kommen kurz nach der Anmeldung dazu */
  async _alexaWarten(gilt) {
    let s = null;
    for (let i = 0; i < 40 && gilt(); i++) {
      s = await this._einRuf('setup').catch(() => s); const v = s && s.voice && s.voice.alexa_devices;
      if (v && v.lists.length && !v.renew) break;
      await fuePause(1000);
    }
    return s;
  },
  /** Was die Seite statt der Listen zeigt: Anmeldung, Vorschlag der Listen oder nichts davon (null) */
  _alexaSeite(d, s, v, seite) {
    if (d.frisch && v.lists.length) return this._alexaListen(d, s, v, seite);
    if (!v.renew && (v.set_up || v.lists.length || !v.possible)) return null;
    if (!d.form || (v.code && v.code.state === 'waiting' && !d.code)) d.form = this._alexaForm(d, v, seite);
    return [d.form];
  },
  _alexaForm(d, v, { el, sagen, malen }) {
    const neu = v.renew; const form = document.createElement('form'); form.noValidate = true;
    const titel = (t) => { el.querySelector('h1').textContent = t; };
    const feld = (name, eig) => {
      const l = document.createElement('label'); l.className = 'fw'; const r = document.createElement('span'); r.className = 'add nlf';
      const i = Object.assign(document.createElement('input'), { autocapitalize: 'off', spellcheck: false }, eig); r.append(i); l.append(fueText('span', 'fl', name), r); return { l, r, i };
    };
    const mail = feld('E-Mail bei Amazon', { type: 'email', name: 'username', autocomplete: 'username', value: neu ? neu.account : '', readOnly: !!neu });
    const wort = feld('Passwort', { type: 'password', name: 'password', autocomplete: 'current-password' });
    const code = feld('Code aus der Authenticator-App', { type: 'text', name: 'code', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 9 });
    const auge = document.createElement('button'); auge.type = 'button'; auge.className = 'auge'; auge.append(fueSym('mdi:eye-outline', 22));
    const sicht = (an) => { wort.i.type = an ? 'text' : 'password'; auge.title = an ? 'Passwort verbergen' : 'Passwort zeigen'; auge.setAttribute('aria-label', auge.title); auge.firstChild.setAttribute('icon', an ? 'mdi:eye-off-outline' : 'mdi:eye-outline'); };
    sicht(false); auge.addEventListener('click', () => sicht(wort.i.type === 'password')); wort.r.append(auge);
    const hin = fueText('div', 'gzh f', ''); hin.setAttribute('role', 'alert'); hin.hidden = true;
    const fehler = (t, mehr) => { hin.replaceChildren(t, ...(mehr ? [fueText('div', '', mehr)] : [])); hin.hidden = !t; };
    const vorher = document.createElement('div'); vorher.className = 'vor'; vorher.hidden = !!neu; const vt = document.createElement('div');
    vt.append(fueText('b', '', 'Einmal vorher bei Amazon'), ...FUE_ALEXA_APP.map((t) => fueText('p', '', t)));
    vorher.append(fueSym('mdi:shield-key-outline', 24), vt);
    const los = fueText('button', 'nlb an', neu ? 'Neu anmelden' : 'Verbinden'); los.type = 'submit';
    const ha = fueText('a', 'nlb', 'In Home Assistant einrichten'); ha.href = '/_my_redirect/config_flow_start?domain=alexa_devices'; if (fueKiosk()) { ha.target = '_blank'; ha.rel = 'noopener'; } ha.hidden = true;
    const unten = document.createElement('div'); unten.className = 'gzu'; unten.append(los, ha);
    const mit = fueText('button', 'nlb', 'Mit Code anmelden'); mit.type = 'button'; if (v.code !== undefined) unten.append(mit);
    const felder = [fueText('p', '', neu ? 'Amazon hat die Anmeldung beendet. Bis du dich neu anmeldest, bleiben neue Einträge bei Alexa liegen. Deine Einstellungen bleiben.' : 'Melde dich mit deinem Amazon-Konto an, dann holt TodoBear ab, was du Alexa sagst.'),
      vorher, mail.l, wort.l, code.l, hin,
      neu ? null : fueText('p', 'kl', 'Das Passwort speichert Home Assistant bei „Alexa Devices“, TodoBear nicht. Deine Echo-Geräte erscheinen danach auch in Home Assistant.'), unten].filter(Boolean);
    const zeigen = () => { titel(neu ? 'Bei Alexa neu anmelden' : 'Alexa'); form.replaceChildren(...felder); };
    const warten = () => {
      const ab = fueText('button', 'nlb', 'Abbrechen'); ab.type = 'button'; ab.addEventListener('click', () => { d.lauf++; zeigen(); });
      const u = document.createElement('div'); u.className = 'gzu'; u.append(ab); const w = document.createElement('div'); w.className = 'wart'; w.setAttribute('role', 'status');
      w.append(fueText('div', 'rad', ''), fueText('h2', '', 'Verbinde mit Alexa'), fueText('p', '', 'Mit vielen Echo-Geräten kann das ein paar Minuten dauern. Lass die Seite so lange offen.'));
      titel('Alexa'); form.replaceChildren(w, u);
    };
    const fertig = async (gilt) => {
      wort.i.value = ''; code.i.value = '';
      const s = await this._alexaWarten(gilt); if (!gilt()) return;
      fueHaptik('success'); d.form = null; d.frisch = !neu; titel('Alexa'); malen(s); if (neu) sagen('Alexa ist wieder verbunden.');
    };
    /** Der Code steht hier, bestätigt wird er bei Amazon. Gewartet wird in alexa.py, auch wenn die Seite zwischendurch zu ist */
    const codeSeite = async (c) => {
      d.lauf = (d.lauf || 0) + 1; const lauf = d.lauf; const gilt = () => this._grpDlg === d && d.lauf === lauf; d.code = true;
      const ol = document.createElement('ol'); const schritt = (...k) => { const li = document.createElement('li'); li.append(...k); ol.append(li); };
      schritt(fueText('span', '', 'Amazon öffnen und mit dem Konto anmelden, zu dem die Echo-Geräte gehören.'));
      schritt(fueText('span', '', 'Dort diesen Code eingeben:'), fueText('div', 'acode', c.code));
      const auf = fueText('a', 'nlb an', 'Amazon öffnen'); auf.href = c.url; auf.target = '_blank'; auf.rel = 'noopener';
      const ab = fueText('button', 'nlb', 'Abbrechen'); ab.type = 'button'; ab.addEventListener('click', () => { d.lauf++; d.code = false; this._einRuf('alexa_code').catch(() => {}); zeigen(); });
      const u = document.createElement('div'); u.className = 'gzu'; u.append(auf, ab); const w = fueText('p', 'kl', 'TodoBear wartet auf die Bestätigung und macht dann von selbst weiter. Der Code gilt 10 Minuten.'); w.setAttribute('role', 'status');
      titel('Mit Code anmelden'); form.replaceChildren(ol, u, w);
      let x = null; let jetzt = c;
      while (gilt() && jetzt && jetzt.state === 'waiting') {
        await fuePause(2000); if (!gilt()) return;
        const s = await this._einRuf('setup').catch(() => null); if (s) { x = s.voice.alexa_devices; jetzt = x.code; }
      }
      if (!gilt()) return;
      d.code = false; if (!jetzt && x.set_up && !x.renew) { fertig(gilt); return; }
      zeigen(); fehler(FUE_ALEXA_FEHLER[(jetzt || {}).state] || FUE_ALEXA_FEHLER.expired); fueHaptik('warning');
    };
    mit.addEventListener('click', async () => {
      sagen(''); fehler(''); const account = mail.i.value.trim(); if (!account) { fehler('Bitte zuerst die E-Mail eintragen.'); mail.i.focus(); return; }
      mit.disabled = true; let s; try { s = await this._einRuf('alexa_code', { account }); } catch (e) { fehler(this._einFehler(e)); return; } finally { mit.disabled = false; }
      if (this._grpDlg !== d) return;
      const c = s.voice.alexa_devices.code; if (c && c.state === 'waiting') codeSeite(c); else fehler(FUE_ALEXA_FEHLER.no_code);
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); sagen(''); fehler('');
      const zahl = code.i.value.replace(/\D/g, ''); const leer = [mail, wort].find((f) => !f.i.value.trim()) || (zahl.length === 6 ? null : code);
      if (leer) { fehler(leer === code ? 'Der Code hat 6 Ziffern.' : 'Bitte alle Felder ausfüllen.'); leer.i.focus(); return; }
      d.lauf = (d.lauf || 0) + 1; const lauf = d.lauf; const gilt = () => this._grpDlg === d && d.lauf === lauf;
      sicht(false); warten();
      const daten = { password: wort.i.value, code: zahl, ...(neu ? {} : { username: mail.i.value.trim() }) };
      let grund; try { grund = await this._alexaVersuch(neu && neu.flow, daten, gilt); } catch (x) {
        // Die Antwort kann unterwegs verloren gegangen sein, obwohl die Anmeldung geklappt hat
        const s = await this._einRuf('setup').catch(() => null); const w = s && s.voice.alexa_devices;
        grund = w && w.set_up && !w.renew ? '' : x.message === 'offline' || x instanceof TypeError ? 'offline' : 'unknown';
        if (w && w.renew && neu) neu.flow = w.renew.flow;
      }
      if (grund === null || !gilt()) return;
      if (grund) {
        // Im Dialog von Home Assistant läuft dieselbe Anmeldung, der Weg dorthin hilft nach einer Ablehnung nicht
        const nein = grund === 'invalid_auth'; code.i.value = ''; ha.hidden = !!neu || nein; if (nein) vorher.hidden = false;
        zeigen(); fehler(FUE_ALEXA_FEHLER[grund] || 'Hat nicht geklappt, bitte noch einmal versuchen', nein && FUE_ALEXA_KONTO); fueHaptik('warning'); return;
      }
      fertig(gilt);
    });
    if (v.code && v.code.state === 'waiting') codeSeite(v.code); else zeigen();
    return form;
  },
  /** Gleich nach dem Einrichten: Alexas eigene zwei Listen sind vorgeschlagen, geleert wird erst nach dem Knopf */
  _alexaListen(d, s, v, { el, knopf, sagen, tun, zurueck }) {
    if (!d.wahl) d.wahl = new Set(v.lists.filter((x) => x.main || x.on).map((x) => x.id));
    el.querySelector('h1').textContent = 'Alexa ist verbunden';
    const b = knopf('Listen einschalten', () => {
      const alle = Object.entries(s.voice).flatMap(([was, y]) => y.lists.filter((x) => (was === d.was ? d.wahl.has(x.id) : x.on)));
      const von = (k) => alle.filter((x) => x.kind === k).map((x) => x.id);
      b.disabled = true; d.frisch = false; el.querySelector('h1').textContent = 'Alexa';
      tun('setup_save', { inbox_shopping_lists: von('inbox_shopping_lists'), inbox_tasks_lists: von('inbox_tasks_lists') }).then(() => { fueHaptik('success'); sagen('Fertig. TodoBear holt neue Einträge jetzt alle 2 Minuten ab.'); }, () => {});
    }, 'an');
    b.disabled = !d.wahl.size;
    const u = document.createElement('div'); u.className = 'gzu'; u.append(b, knopf('Später', zurueck));
    return [fueText('p', '', 'Was soll TodoBear abholen? Eingeschaltete Listen werden alle 2 Minuten geleert, auch in der Alexa-App.'),
      fueKasten(v.lists.map((x) => this._einListenZeile(x, d.wahl.has(x.id), (an) => { d.wahl[an ? 'add' : 'delete'](x.id); b.disabled = !d.wahl.size; }))),
      fueText('p', 'kl', 'Zum Beispiel: „Alexa, setz Hafermilch auf die Einkaufsliste.“'), u];
  },
};
