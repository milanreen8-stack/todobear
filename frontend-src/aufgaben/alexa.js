// Alexa in TodoBear verbinden und nach Ablauf neu anmelden (Einstellungen → Alexa, nur Administratoren).
// TodoBear zeigt einen kurzen Code, den man auf der Seite von Amazon eingibt. Den Code holt alexa.py, dort wird auch auf die
// Bestätigung gewartet; hier steht nur, wie weit es ist (code). Ein Passwort kommt nirgends vor.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte. Was die Integration dazu weiß
// (possible, renew, code, main), steht in onboarding.py.
// An der Seite { art: 'ei-liste', was: 'alexa_devices' }: form (die Anmeldung, bleibt beim Neuzeichnen stehen), lauf (Nummer des
// Versuchs, ein neuer oder „Abbrechen“ macht den alten ungültig), frisch (gerade eingerichtet: Listen vorschlagen),
// code (der Code steht auf der Seite).
const FUE_ALEXA_FEHLER = {
  no_code: 'Amazon hat keinen Code geschickt. Bitte später noch einmal versuchen.',
  expired: 'Der Code wurde nicht rechtzeitig bestätigt. Bitte noch einmal anfangen.',
  other_account: 'Du hast dich bei Amazon mit einem anderen Konto angemeldet. Bitte nimm das Konto, das hier steht.',
  library: 'Mit dieser Version von Home Assistant geht die Anmeldung noch nicht. Bitte nach einem Update für TodoBear suchen.',
  failed: 'Amazon hat den Code angenommen, danach ging etwas schief. Bitte noch einmal versuchen.',
};
const FUE_AG_ALEXA = {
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
    // code fehlt, bis Home Assistant nach dem Update neu gestartet ist
    if (v.code === undefined || (!v.renew && (v.set_up || v.lists.length || !v.possible))) return null;
    if (!d.form || (v.code && v.code.state === 'waiting' && !d.code)) d.form = this._alexaForm(d, v, seite);
    return [d.form];
  },
  _alexaForm(d, v, { el, sagen, malen }) {
    const neu = v.renew; const form = document.createElement('form'); form.noValidate = true;
    const titel = (t) => { el.querySelector('h1').textContent = t; };
    const l = document.createElement('label'); l.className = 'fw'; const r = document.createElement('span'); r.className = 'add nlf';
    const mail = Object.assign(document.createElement('input'), { type: 'email', name: 'username', autocomplete: 'username', autocapitalize: 'off', spellcheck: false, value: neu ? neu.account : '', readOnly: !!neu });
    r.append(mail); l.append(fueText('span', 'fl', 'E-Mail bei Amazon'), r);
    const hin = fueText('div', 'gzh f', ''); hin.setAttribute('role', 'alert'); hin.hidden = true;
    const fehler = (t) => { hin.textContent = t; hin.hidden = !t; };
    const los = fueText('button', 'nlb an', neu ? 'Neu anmelden' : 'Verbinden'); los.type = 'submit';
    const unten = document.createElement('div'); unten.className = 'gzu'; unten.append(los);
    const felder = [fueText('p', '', neu ? 'Amazon hat die Anmeldung beendet. Bis du dich neu anmeldest, bleiben neue Einträge bei Alexa liegen. Deine Einstellungen bleiben.' : 'Melde dich mit deinem Amazon-Konto an, dann holt TodoBear ab, was du Alexa sagst.'),
      l, hin, fueText('p', 'kl', 'Du bekommst gleich einen kurzen Code, den du bei Amazon eingibst. Dein Passwort brauchst du nur dort.'),
      neu ? null : fueText('p', 'kl', 'Deine Echo-Geräte erscheinen danach auch in Home Assistant.'), unten].filter(Boolean);
    const zeigen = () => { titel(neu ? 'Bei Alexa neu anmelden' : 'Alexa'); form.replaceChildren(...felder); };
    const fertig = async (gilt) => {
      const s = await this._alexaWarten(gilt); if (!gilt()) return;
      fueHaptik('success'); d.form = null; d.frisch = !neu; titel('Alexa'); malen(s); if (neu) sagen('Alexa ist wieder verbunden.');
    };
    /** Der Code steht hier, bestätigt wird er bei Amazon. Gewartet wird in alexa.py, auch wenn die Seite zwischendurch zu ist */
    const codeSeite = async (c) => {
      d.lauf = (d.lauf || 0) + 1; const lauf = d.lauf; const gilt = () => this._grpDlg === d && d.lauf === lauf; d.code = true;
      const ol = document.createElement('ol'); const schritt = (...k) => { const li = document.createElement('li'); li.append(...k); ol.append(li); };
      schritt(fueText('span', '', 'Amazon öffnen und mit dem Konto anmelden, zu dem die Echo-Geräte gehören.'));
      const kop = document.createElement('button'); kop.type = 'button'; kop.className = 'akop'; const wort = fueText('span', '', 'Kopieren'); kop.append(fueSym('mdi:content-copy', 20), wort); kop.setAttribute('aria-live', 'polite');
      kop.addEventListener('click', async () => {
        const ok = await this._hhKopieren(c.code).then(() => true, () => false); if (ok) fueHaptik('light');
        wort.textContent = ok ? 'Kopiert' : 'Bitte von Hand kopieren'; await fuePause(2500); wort.textContent = 'Kopieren';
      });
      const zeile = document.createElement('div'); zeile.className = 'acz'; zeile.append(fueText('span', 'acode', c.code), kop);
      schritt(fueText('span', '', 'Dort diesen Code eingeben:'), zeile);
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
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); if (los.disabled || d.code) return;
      sagen(''); fehler(''); const account = mail.value.trim(); if (!account) { fehler('Bitte zuerst die E-Mail eintragen.'); mail.focus(); return; }
      los.disabled = true; let s; try { s = await this._einRuf('alexa_code', { account }); } catch (x) { fehler(this._einFehler(x)); return; } finally { los.disabled = false; }
      if (this._grpDlg !== d) return;
      const c = s.voice.alexa_devices.code; if (c && c.state === 'waiting') codeSeite(c); else fehler(FUE_ALEXA_FEHLER[(c || {}).state] || FUE_ALEXA_FEHLER.no_code);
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
