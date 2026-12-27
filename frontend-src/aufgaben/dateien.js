// Dateien an Aufgaben: zeigen, öffnen, hochladen
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_DATEIEN = {
  // Dateien an der Aufgabe (custom_components/todo_app/files.py). Die Integration legt sie ab und trägt sie selbst in den
  // ⚙-Block ein (f: [{i, n, s, t}]); die Karte lädt hoch, zeigt und entfernt nur. Nur mit Verbindung. Laufende Uploads
  // (this._hoch) überleben das Schließen der Aufgabe.
  _dateien(d, akt, m) {
    const box = document.createElement('div'); box.className = 'anhb';
    const lb = document.createElement('div'); lb.className = 'dl'; lb.textContent = 'Dateien';
    const l = document.createElement('div'); l.className = 'anh';
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.className = 'vers'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
    const grenze = () => (fueKA(this._hass.states[this._config.konfig]) || {}).dateien;
    const uid = d._uid; this._hoch = this._hoch || [];
    const nehmen = (fl) => { const x = akt(); if (fl.length) this._hochladen(x.e, uid, [...fl], m.f || [], grenze()); };
    inp.addEventListener('change', () => { nehmen(inp.files); inp.value = ''; });
    const zeile = (bild, name, unter, fehler) => {
      const z = document.createElement('div'); z.className = 'az';
      const ab = document.createElement('div'); ab.className = 'ab'; ab.appendChild(fueSym(bild, 22));
      const t = document.createElement('div'); t.className = 'at'; const b = document.createElement('b'); b.textContent = name; const s = document.createElement('span'); s.textContent = unter;
      if (fehler) s.className = 'f';
      t.append(b, s); z.append(ab, t); return z;
    };
    const knopf = (bild, titel, f) => { const b = document.createElement('button'); b.className = 'ak'; b.title = titel; b.setAttribute('aria-label', titel); b.appendChild(fueSym(bild, 20)); b.addEventListener('click', (ev) => { ev.stopPropagation(); f(); }); return b; };
    const gesagt = new Map();
    const datei = (f) => {
      const z = zeile(fueDateiSymbol(f.t), f.n, fueGroesse(f.s)); z.tabIndex = 0; z.setAttribute('role', 'button');
      // Meldung in der Zeile selbst, unter dem Dateinamen; bleibt, wenn die Zeilen dabei neu gebaut werden
      const zeigen = (zz) => { const g = gesagt.get(f.i); const s = zz.querySelector('.at span'); s.textContent = g ? g.text : fueGroesse(f.s); s.classList.toggle('f', !!(g && g.fehler)); };
      const sagen = (text, fehler) => {
        const g = text ? { text, fehler } : null; if (g) gesagt.set(f.i, g); else gesagt.delete(f.i);
        const jetzt = () => [...l.children].forEach((zz) => { if (zz._datei === f.i) zeigen(zz); }); jetzt();
        if (fehler) { fueHaptik('warning'); setTimeout(() => { if (gesagt.get(f.i) === g) { gesagt.delete(f.i); jetzt(); } }, 5000); }
      };
      z._datei = f.i; zeigen(z);
      const auf = (laden) => this._dateiOeffnen(f, laden === true, sagen);
      z.addEventListener('click', () => auf()); z.addEventListener('keydown', (ev) => { if (ev.target === z && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); auf(); } });
      const menue = () => {
        const { zu, knopf: k, mn, zeigen } = this._kmRahmen(z, false);
        mn.appendChild(k('mdi:open-in-new', 'Öffnen', () => { zu(); auf(); }));
        mn.appendChild(k('mdi:download', 'Herunterladen', () => { zu(); auf(true); }));
        const tr = document.createElement('div'); tr.className = 'kmt'; mn.appendChild(tr);
        mn.appendChild(k('mdi:trash-can-outline', 'Löschen', (b) => {
          const s = b.querySelector('span');
          if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; s.textContent = 'Sicher?'; fueHaptik('warning'); setTimeout(() => { b.dataset.sicher = ''; s.textContent = 'Löschen'; }, 3000); return; }
          zu(); z.classList.add('weg');
          this._dateiRuf(`/${f.i}?${new URLSearchParams({ list: akt().e, task: akt().it.uid })}`, { method: 'DELETE' }).catch(() => { z.classList.remove('weg'); sagen(fueOffline.netz() ? 'Nicht gelöscht' : 'Keine Verbindung zu Home Assistant', true); });
        }, 'rot'));
        zeigen();
      };
      z.addEventListener('contextmenu', (ev) => { ev.preventDefault(); menue(); });
      z.appendChild(knopf('mdi:dots-vertical', 'Mehr', menue));
      // Eben hochgeladen: das Vorschaubild kommt erst mit dem Ende des Uploads
      if (/^image\//.test(f.t || '') && !this._hoch.some((h) => h.uid === uid && !h.fehler && !h.id && h.name === f.n)) this._dateiBild(f).then((url) => { if (!url) return; const ab = z.querySelector('.ab'); const im = document.createElement('img'); im.alt = ''; im.src = url; ab.replaceChildren(im); });
      return z;
    };
    let bild = '';
    box._malen = () => {
      const g = grenze(); const fl = m.f || []; const x = akt();
      const lauf = this._hoch.filter((h) => h.uid === uid && !fl.some((f) => f.i === h.id));
      const gleich = fueOffline.kurz(); clearTimeout(box._uhr); if (gleich) box._uhr = setTimeout(() => { if (box.isConnected) box._malen(); }, 1000);
      const geht = !!g && (gleich || !!fueOffline.netz()) && !uid.startsWith('off-') && !x.it.wartet;
      box.style.display = g || fl.length || m.fh > 0 ? '' : 'none';
      const neu = JSON.stringify([fl, m.fh, geht, lauf.map((h) => [h.nr, h.fehler, h.fertig])]);
      lauf.forEach((h) => { if (h.z && h.z.isConnected && !h.fehler) { h.z.querySelector('.at span').textContent = h.text(); h.z._bal.style.width = `${h.p}%`; } });
      if (neu === bild) return; bild = neu;
      const zn = fl.map(datei);
      lauf.forEach((h) => {
        const z = zeile(fueDateiSymbol(h.typ), h.name, h.fehler || h.text(), !!h.fehler); h.z = z;
        z.appendChild(knopf('mdi:close', h.fehler ? 'Schließen' : 'Abbrechen', () => h.weg()));
        z._bal = document.createElement('div'); z._bal.className = 'bal'; z._bal.style.width = `${h.p}%`; if (!h.fehler) z.appendChild(z._bal);
        zn.push(z);
      });
      // Dateien bleiben in ihrem Haushalt, von denen des anderen kommt nur die Zahl mit (merge.py)
      if (m.fh > 0) zn.push(zeile('mdi:home-outline', m.fh === 1 ? '1 weitere Datei' : `${m.fh} weitere Dateien`, 'Liegt beim anderen Haushalt'));
      if (g) {
        const summe = fl.reduce((s, f) => s + (f.s || 0), 0);
        const z = zeile('mdi:paperclip', 'Datei hinzufügen', !geht ? 'Wartet auf Verbindung zu Home Assistant' : summe ? `${fueGroesse(summe)} von ${fueGroesse(g.task)}` : `je bis ${fueGroesse(g.file)}, zusammen bis ${fueGroesse(g.task)}`);
        z.classList.add('plus'); z.setAttribute('role', 'button'); z.tabIndex = 0; z.classList.toggle('aus', !geht); z.setAttribute('aria-disabled', geht ? 'false' : 'true');
        const los = () => { if (geht) inp.click(); };
        z.addEventListener('click', los); z.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); los(); } });
        zn.push(z);
      }
      l.replaceChildren(...zn);
    };
    d._anhang = box;
    box.append(lb, l, inp); box._malen();
    // Am PC: Dateien auf die geöffnete Aufgabe ziehen
    let ueber = null; let uhr = null;
    const aus = () => { clearTimeout(uhr); if (ueber) { ueber.remove(); ueber = null; } };
    d.addEventListener('dragover', (ev) => {
      if (!fueHatDateien(ev) || !grenze()) return;
      ev.preventDefault(); const geht = (fueOffline.kurz() || !!fueOffline.netz()) && !uid.startsWith('off-'); ev.dataTransfer.dropEffect = geht ? 'copy' : 'none';
      if (!ueber && geht) {
        ueber = document.createElement('div'); ueber.className = 'abl'; const r = d.getBoundingClientRect();
        Object.assign(ueber.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: getComputedStyle(d).borderRadius });
        const i = document.createElement('div'); const t = document.createElement('b'); t.textContent = 'Hier ablegen'; const u = document.createElement('span'); u.textContent = 'An diese Aufgabe anhängen';
        i.append(fueSym('mdi:tray-arrow-down', 44), t, u); ueber.appendChild(i); d.appendChild(ueber);
      }
      clearTimeout(uhr); uhr = setTimeout(aus, 400);
    });
    d.addEventListener('drop', (ev) => { if (!fueHatDateien(ev)) return; ev.preventDefault(); aus(); if (grenze() && (fueOffline.kurz() || fueOffline.netz()) && !uid.startsWith('off-')) nehmen(ev.dataTransfer.files); });
    return box;
  },
  _dateienMalen() { const d = this.shadowRoot.querySelector('.det'); if (d && d._anhang) d._anhang._malen(); },
  // Aufruf an die Integration mit der Anmeldung von HA; ein Fehler trägt den Code der Integration (e.code)
  async _dateiRuf(pfad, init) {
    const h = fueOffline.netz(); if (!h) throw new Error('offline');
    const r = await h.fetchWithAuth('/api/todo_app/files' + pfad, init);
    if (!r.ok) throw Object.assign(new Error('datei'), { code: ((await r.json().catch(() => null)) || {}).error });
    return r;
  },
  // Öffnen über einen kurz gültigen signierten Link, damit der Browser selbst anzeigen oder speichern kann
  // Startet die App gerade, kurz auf die Verbindung warten; länger als 4 s ließe der Browser den neuen Tab nicht mehr zu
  async _dateiOeffnen(f, laden, sagen) {
    let h = fueOffline.netz();
    if (!h && navigator.onLine !== false) for (let i = 0; !h && i < 20; i++) { if (i === 3) sagen('Verbindet …'); await fuePause(200); h = fueOffline.netz(); }
    if (!h) { sagen('Keine Verbindung zu Home Assistant', true); return; }
    sagen('');
    h.callWS({ type: 'auth/sign_path', path: `/api/todo_app/files/${f.i}${laden ? '?download=1' : ''}`, expires: 3600 }).then((r) => {
      const a = document.createElement('a'); a.href = r.path; if (laden) a.download = f.n; else { a.target = '_blank'; a.rel = 'noopener'; }
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(() => sagen('Lässt sich nicht öffnen', true));
  },
  _dateiBild(f) {
    this._dBilder = this._dBilder || new Map();
    if (!this._dBilder.has(f.i)) {
      if (!fueOffline.netz()) return Promise.resolve(null);
      this._dBilder.set(f.i, this._dateiRuf(`/${f.i}/thumb`).then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch(() => { setTimeout(() => this._dBilder.delete(f.i), 5000); return null; }));
    }
    return this._dBilder.get(f.i);
  },
  _hochladen(ent, uid, dateien, da, g) {
    const summe = () => da.reduce((s, f) => s + (f.s || 0), 0) + this._hoch.filter((h) => h.uid === uid && !h.fehler && !da.some((f) => f.i === h.id)).reduce((s, h) => s + h.gr, 0);
    dateien.forEach((datei) => {
      const h = { nr: (this._hochNr = (this._hochNr || 0) + 1), ent, uid, datei, name: datei.name, typ: datei.type, gr: datei.size, p: 0, fehler: '', fertig: false };
      h.text = () => (h.fertig ? 'wird gespeichert …' : h.xhr ? `wird hochgeladen · ${Math.round(h.p)} %` : 'wartet');
      h.weg = () => { if (h.xhr) h.xhr.abort(); this._hoch = this._hoch.filter((o) => o !== h); this._dateienMalen(); };
      if (datei.size > g.file) h.fehler = `Zu groß (${fueGroesse(datei.size)}, höchstens ${fueGroesse(g.file)})`;
      else if (!datei.size) h.fehler = 'Leere Datei oder Ordner';
      else if (summe() + datei.size > g.task) h.fehler = `Kein Platz mehr (höchstens ${fueGroesse(g.task)} pro Aufgabe)`;
      this._hoch.push(h);
    });
    this._dateienMalen(); this._hochWeiter();
  },
  // Ein Upload nach dem anderen
  async _hochWeiter() {
    if (this._hochLaeuft) return;
    const h = this._hoch.find((o) => !o.fehler && !o.fertig && !o.xhr); if (!h) return;
    this._hochLaeuft = true;
    try {
      for (let i = 0; !fueOffline.netz() && navigator.onLine !== false && i < 50; i++) await fuePause(200);
      const auth = (fueOffline.netz() || {}).auth; if (!auth) throw new Error('offline');
      if (auth.expired) await auth.refreshAccessToken();
      if (!this._hoch.includes(h)) throw Object.assign(new Error('ab'), { code: 'ab' }); // inzwischen abgebrochen
      const e = await new Promise((ok, nein) => {
        const r = new XMLHttpRequest(); h.xhr = r;
        r.open('POST', `/api/todo_app/files?list=${encodeURIComponent(h.ent)}&task=${encodeURIComponent(h.uid)}`);
        r.setRequestHeader('Authorization', `Bearer ${auth.data.access_token}`); r.setRequestHeader('X-File-Name', encodeURIComponent(h.name));
        r.setRequestHeader('Content-Type', 'application/octet-stream');
        r.upload.onprogress = (ev) => { h.p = ev.total ? (ev.loaded / ev.total) * 100 : 0; this._dateienMalen(); };
        r.upload.onload = () => { h.fertig = true; this._dateienMalen(); };
        r.onload = () => { let j = {}; try { j = JSON.parse(r.responseText); } catch (x) { /* kein JSON, z. B. von einem Proxy */ } if (r.status === 200 && j.i) ok(j); else nein(Object.assign(new Error('datei'), { code: j.error || (r.status === 413 ? 'proxy' : '') })); };
        r.onerror = () => nein(new Error('netz')); r.onabort = () => nein(Object.assign(new Error('ab'), { code: 'ab' }));
        r.send(h.datei);
      });
      const klein = await fueDateiKlein(h.datei).catch(() => null);
      if (klein) { this._dBilder = this._dBilder || new Map(); this._dBilder.set(e.i, Promise.resolve(URL.createObjectURL(klein))); this._dateiRuf(`/${e.i}/thumb`, { method: 'POST', body: klein }).catch(() => {}); }
      h.id = e.i; this._dateienMalen();
      fueHaptik('success');
      // Die Zeile bleibt, bis die Aufgabe mit der neuen Datei da ist
      setTimeout(() => { this._hoch = this._hoch.filter((o) => o !== h); this._dateienMalen(); }, 5000);
    } catch (e) {
      const t = { too_large: 'Zu groß', task_full: 'Kein Platz mehr an dieser Aufgabe', no_space: 'Zu wenig Speicherplatz in Home Assistant', no_task: 'Die Aufgabe gibt es nicht mehr', not_allowed: 'Keine Berechtigung', proxy: 'Zu groß für den Zugang von außen' };
      if (e.code !== 'ab') { h.fehler = t[e.code] || 'Hochladen fehlgeschlagen'; fueHaptik('warning'); }
      h.fertig = false;
    } finally { h.datei = null; this._hochLaeuft = false; this._dateienMalen(); this._ablAufraeumen(); this._hochWeiter(); }
  },
};
