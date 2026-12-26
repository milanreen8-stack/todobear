// Seite „Statistik“: Aufgaben, Listen, Haushalt
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_STATISTIK = {
  // Seite „Statistik“: Reiter Ich, Listen und Haushalt, Zeitraum Woche, Monat oder Jahr. „Ich“ und „Listen“ rechnet die
  // Karte aus den eigenen Aufgaben (auch offline). Mein Tag je Tag und „Haushalt“ kommen von der Integration
  // (todo_app/statistics: nur Zahlen je Person, keine Titel); die letzte Antwort liegt für offline in fue-statistik.
  _stLaden() {
    if (!this._stDaten) { try { const c = JSON.parse(fueMerk('fue-statistik') || 'null'); if (c && Array.isArray(c.persons)) this._stDaten = c; } catch (e) { /* egal */ } }
    if (this._stLaedt || Date.now() - (this._stVersuch || 0) < 60000 || !fueOffline.verbunden()) return;
    this._stLaedt = true; this._stVersuch = Date.now();
    Promise.resolve(this._hass.callWS({ type: 'todo_app/statistics' })).then((r) => {
      this._stLaedt = false;
      if (r && Array.isArray(r.persons)) { this._stDaten = r; this._stFehler = false; fueMerk('fue-statistik', JSON.stringify(r)); } else this._stFehler = true;
      if (this._sicht === 'Statistik') this._zeichnen();
    }).catch(() => { this._stLaedt = false; this._stFehler = true; if (this._sicht === 'Statistik') this._zeichnen(); });
  },
  /** Link aus dem Push „Bären des Monats“: ?statistik=haushalt&monat=2026-11 öffnet Statistik, Reiter und Monat.
   *  Die Angaben verschwinden danach aus der Adresse, Neuladen bleibt also bei der zuletzt gewählten Ansicht. */
  _statLink() {
    const q = new URLSearchParams(location.search);
    const tab = q.get('statistik'); const m = /^(\d{4})-(\d{2})$/.exec(q.get('monat') || '');
    q.delete('statistik'); q.delete('monat');
    try { history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '') + location.hash); } catch (e) { /* Adresse bleibt */ }
    if (!['ich', 'listen', 'haushalt'].includes(tab)) return;
    this._drueberZu(); this._sicht = 'Statistik'; this._stTab = tab; this._sel = null; this._einstOffen = false;
    if (m) {
      const h = new Date();
      this._stArt = 'monat'; this._stVers = Math.min(0, Number(m[1]) * 12 + Number(m[2]) - 1 - (h.getFullYear() * 12 + h.getMonth()));
    }
    this._zeichnen();
  },
  /** Zeile im Menü am Profilbild */
  _statZeile() {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'en';
    b.append(fueSym('mdi:chart-box-outline'), fueText('span', '', 'Statistik'), fueSym('mdi:chevron-right'));
    b.addEventListener('click', () => { this._einstOffen = false; this._zeige('Statistik'); this._menue.zu(); });
    return b;
  },
  _statistik() {
    this._stLaden();
    const handy = this.clientWidth <= 720;
    const tab = this._stTab || 'ich'; const art = this._stArt || 'monat'; const vers = this._stVers || 0;
    const h0 = new Date(); h0.setHours(0, 0, 0, 0);
    const z = fueStatZeitraum(art, vers, h0);
    const dt = fueStEl('div', 'datum vor-kopf');
    const spanne = (d, mitJahr) => d.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long', ...(mitJahr ? { year: 'numeric' } : {}) });
    if (z.ende < z.von) dt.textContent = '–';
    else dt.append(fueStEl('span', '', spanne(z.von)), ' bis ', fueStEl('span', '', spanne(z.ende, z.von.getFullYear() !== h0.getFullYear())));
    const kopf = fueStEl('div', 'kopf sx-kopf', fueStEl('b', '', 'Statistik'));
    const zr = this._stZeitwahl(z, art, vers, handy);
    if (!handy) kopf.appendChild(zr);
    const reiter = fueStEl('div', 'sx-reiter'); reiter.setAttribute('role', 'tablist');
    [['ich', 'mdi:account-outline', 'Ich'], ['listen', 'mdi:format-list-bulleted', 'Listen'], ['haushalt', 'mdi:home-heart', 'Haushalt']].forEach(([k, ic, t]) => {
      const r = fueStEl('button', 'sx-tab' + (k === tab ? ' an' : ''), fueSym(ic, 20), fueStEl('span', '', t));
      r.setAttribute('role', 'tab'); r.setAttribute('aria-selected', String(k === tab));
      r.addEventListener('click', () => { if (this._stTab === k) return; this._stTab = k; fueHaptik('light'); this._zeichnen(); });
      reiter.appendChild(r);
    });
    const out = [dt, kopf, reiter];
    if (handy) out.push(zr);
    out.push(...(tab === 'listen' ? this._stListen(z) : tab === 'haushalt' ? this._stHaushalt(z, h0) : this._stIch(z, h0)));
    if (this._el.abk) this._el.abk.replaceChildren();
    const y = window.scrollY;
    this._el.haupt.replaceChildren(...out);
    this._el.haupt.classList.add('voll');
    if (window.scrollY !== y) window.scrollTo(0, y);
  },
  _stZeitwahl(z, art, vers, handy) {
    const seg = fueStEl('div', 'sx-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Zeitraum');
    [['woche', 'Woche'], ['monat', 'Monat'], ['jahr', 'Jahr']].forEach(([k, t]) => {
      const bt = fueStEl('button', k === art ? 'an' : '', k === art && !handy ? fueSym('mdi:check', 18) : null, fueStEl('span', '', t));
      bt.setAttribute('aria-pressed', String(k === art));
      bt.addEventListener('click', () => { if (this._stArt === k) return; this._stArt = k; this._stVers = 0; this._zeichnen(); });
      seg.appendChild(bt);
    });
    const pfeil = (ic, d, label) => {
      const bt = fueStEl('button', 'knopf', fueSym(ic)); bt.setAttribute('aria-label', label); bt.title = label;
      if (d > 0 && vers >= 0) bt.disabled = true;
      bt.addEventListener('click', () => { this._stVers = Math.min(0, vers + d); this._zeichnen(); });
      return bt;
    };
    const name = z.art === 'jahr' ? String(z.von.getFullYear()) : z.art === 'monat' ? z.von.toLocaleDateString(fueLoc(), { month: handy ? 'short' : 'long', year: 'numeric' }) : `KW ${fueKw(z.von)}`;
    return fueStEl('div', 'sx-zeit', seg, fueStEl('div', 'sx-blaettern', pfeil('mdi:chevron-left', -1, 'Zeitraum davor'), fueStEl('span', 'sx-name', name), pfeil('mdi:chevron-right', 1, 'Zeitraum danach')));
  },
  /** Eigene Aufgaben für die Statistik: erledigt (von mir), neu angelegt (von mir bzw. in meiner Liste) und offen */
  _stEigene() {
    const me = this._person(); const fertig = []; const neu = []; const offen = [];
    this._aufgaben().forEach((x) => {
      const m = x.m; const eigen = x.e === this._ent;
      const c = m.c ? new Date(m.c) : null; const cOk = c && !isNaN(c);
      if (cOk && !m.rv && (eigen || m.cp === me)) neu.push(fueIso(c));
      if (x.it.status !== 'completed') { const seit = m.rv ? (m.d && m.d < this._heute() ? new Date(`${m.d}T00:00:00`) : null) : cOk ? c : null; offen.push({ x, alter: seit ? Math.floor((Date.now() - seit) / 864e5) : null }); return; }
      const von = m.x || '';
      if (!(von === me || (eigen && !(von.startsWith('person.') && von !== me)))) return;
      const t = new Date(m.xt || x.it.completed || '');
      if (isNaN(t)) return;
      // Wiederkehrende (⚙ rr, ro, rv) lagen nicht herum, sie waren nur noch nicht dran
      fertig.push({ tag: fueIso(t), std: t.getHours(), h: cOk && !(m.ro || m.rr || m.rv) ? Math.max(0, (t - c) / 36e5) : null, d: String(m.d || '').slice(0, 10), k: x.k, x });
    });
    return { fertig, neu, offen };
  },
  /** Mein Tag je Tag ({Tag: [geplant, geschafft]}): gemerkt von der Integration, heute live aus den Aufgaben */
  _stMeinTag(h0) {
    const me = this._person(); const d = this._stDaten;
    const p = d && d.persons.find((x) => x.id === me);
    const tage = { ...((p && p.myday) || {}) };
    const h = fueIso(h0); let plan = 0; let ok = 0;
    this._aufgaben().forEach((x) => {
      if (x.m.day !== h) return; plan++;
      if (x.it.status === 'completed') { const t = new Date(x.m.xt || x.it.completed || ''); if (!isNaN(t) && fueIso(t) === h) ok++; }
    });
    if (plan) tage[h] = [plan, ok]; else delete tage[h];
    return { tage, seit: (d && d.since) || '' };
  },
  _stKachel(cls, ic, titel, wert, einheit, ...unter) {
    return fueStEl('div', 'sx-kpi' + (cls ? ' ' + cls : ''), fueStEl('div', 'sx-kt', fueSym(ic, 16), fueStEl('span', '', titel)),
      fueStEl('div', 'sx-kw', wert, einheit ? fueStEl('small', '', einheit) : null), fueStEl('div', 'sx-ks', ...unter));
  },
  _stDelta(jetzt, vorher, art) {
    if (!vorher) return null;
    const p = Math.round((jetzt - vorher) / vorher * 100);
    const zu = art === 'woche' ? 'zur Vorwoche' : art === 'jahr' ? 'zum Vorjahr' : 'zum Vormonat';
    return fueStEl('span', 'sx-delta' + (p < 0 ? ' runter' : ''), fueSym(p < 0 ? 'mdi:arrow-down' : 'mdi:arrow-up', 14), fueStEl('span', '', `${Math.abs(p)} %`), fueStEl('span', 'sx-zu', zu));
  },
  _stKarte(ic, titel, ...inhalt) {
    return fueStEl('div', 'sx-karte', fueStEl('div', 'sx-kh', fueSym(ic, 20), fueStEl('span', '', titel)), ...inhalt);
  },
  _stBreite(halb) {
    const w = this.clientWidth || 800;
    if (w <= 720) return Math.max(260, w - 64);
    const haupt = w - (w > 1000 ? 324 : 96) - 40;
    return Math.max(280, Math.round(halb && haupt > 700 ? (haupt - 12) / 2 - 40 : haupt - 40));
  },
  _stIch(z, h0) {
    const { fertig, neu, offen } = this._stEigene();
    const vor = fueStatZeitraum(z.art, (this._stVers || 0) - 1, h0);
    const im = fertig.filter((f) => z.im(f.tag)); const imVor = fertig.filter((f) => vor.im(f.tag));
    const neuIm = neu.filter((t) => z.im(t));
    const { tage, seit } = this._stMeinTag(h0); const h = fueIso(h0);
    const mtIm = Object.entries(tage).filter(([t]) => z.im(t) && t < h);
    const plan = mtIm.reduce((s, [, v]) => s + v[0], 0); const ok = mtIm.reduce((s, [, v]) => s + v[1], 0);
    let serie = 0; for (let d = new Date(h0); ; ) { d.setDate(d.getDate() - 1); const v = tage[fueIso(d)]; if (!v || v[1] < v[0]) break; serie++; }
    const out = [];
    // Kennzahlen
    const k = fueStEl('div', 'sx-kpis');
    const mtUnter = plan ? [fueStEl('span', '', `${ok} von ${plan} geschafft`), serie > 1 && !this._stVers ? fueStEl('span', '', ` · ${serie} Tage in Folge alles`) : null]
      : [fueStEl('span', '', seit ? `zählt ab ${fueAusIso(seit).toLocaleDateString(fueLoc())}` : 'Noch keine Daten')];
    k.appendChild(this._stKachel('hero', 'mdi:white-balance-sunny', 'Mein Tag geschafft', plan ? fueZahl(Math.round(ok / plan * 100), 0) : '–', plan ? '%' : '', ...mtUnter));
    const delta = this._stDelta(im.length, imVor.length, z.art);
    k.appendChild(this._stKachel('', 'mdi:check-circle-outline', 'Erledigt', fueZahl(im.length, 0), '',
      fueStEl('span', '', `Ø ${fueZahl(im.length / z.tage)}`), fueStEl('span', '', ' am Tag'), delta ? ' · ' : null, delta));
    const liege = fueMedian(im.map((f) => f.h).filter((v) => v !== null));
    const [lw, le] = liege === null ? ['–', ''] : fueDauer(liege);
    k.appendChild(this._stKachel('', 'mdi:timer-sand', 'Typische Liegezeit', lw, le ? ' ' + le : '', fueStEl('span', '', 'vom Anlegen bis Erledigt (Median)')));
    const mitD = im.filter((f) => f.d); const puenktlich = mitD.filter((f) => f.tag <= f.d).length;
    k.appendChild(this._stKachel('', 'mdi:calendar-check-outline', 'Pünktlich', mitD.length ? fueZahl(Math.round(puenktlich / mitD.length * 100), 0) : '–', mitD.length ? '%' : '',
      fueStEl('span', '', mitD.length ? `${puenktlich} von ${mitD.length} mit Fälligkeit` : 'keine fälligen Aufgaben')));
    out.push(k);
    const raster = fueStEl('div', 'sx-raster');
    raster.append(this._stMeinTagKarte(z, tage, seit, h), this._stFlussKarte(z, im, neuIm, offen.length));
    raster.append(this._stAufschiebenKarte(im, offen, z, tage), this._stRhythmusKarte(im, 'Am meisten geschafft:'));
    out.push(raster);
    out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:information-outline', 16), fueStEl('span', '',
      seit ? `Mein Tag und „liegen geblieben“ zählt TodoBear seit ${fueAusIso(seit).toLocaleDateString(fueLoc())}, alles andere ab der ersten Aufgabe.` : 'Mein Tag zählt TodoBear, sobald die Integration mindestens Version 0.13.0 hat.')));
    return out;
  },
  _stMeinTagKarte(z, tage, seit, h) {
    const f = fueStatFaecher(z);
    const werte = f.map((b) => {
      let p = 0; let o = 0; let da = false;
      Object.entries(tage).forEach(([t, v]) => { if (t >= b.von && t < b.bis) { p += v[0]; o += v[1]; da = true; } });
      return { b, p, o, da, heute: z.art !== 'jahr' && b.von === h };
    });
    const mit = werte.filter((w) => w.da && !w.heute);
    const karte = this._stKarte('mdi:white-balance-sunny', 'Mein Tag');
    if (!mit.length && !werte.some((w) => w.heute && w.da)) {
      karte.appendChild(fueStEl('div', 'sx-ku', seit && seit > z.vonI ? `Mein Tag zählt ab ${fueAusIso(seit).toLocaleDateString(fueLoc())}.` : 'In diesem Zeitraum stand nichts in Mein Tag.'));
      return karte;
    }
    const n = z.art === 'jahr' ? mit.reduce((s, w) => s + Object.keys(tage).filter((t) => t >= w.b.von && t < w.b.bis).length, 0) : mit.length;
    if (mit.length) karte.appendChild(fueStEl('div', 'sx-ku', `Ø ${fueZahl(mit.reduce((s, w) => s + w.p, 0) / n)} geplant · Ø ${fueZahl(mit.reduce((s, w) => s + w.o, 0) / n)} geschafft`));
    const max = Math.max(1, ...werte.map((w) => w.p));
    const viel = werte.length > 16;
    const saeulen = fueStEl('div', 'sx-mt' + (viel ? ' viel' : ''));
    werte.forEach((w, i) => {
      const s = fueStEl('div', 'sx-s' + (w.heute ? ' heute' : '') + (w.da && w.p && w.o >= w.p ? ' voll' : ''));
      s.style.height = `${Math.round(w.p / max * 100)}%`;
      if (w.p > w.o) { const r = fueStEl('div', 'sx-rest'); r.style.flex = String(w.p - w.o); s.appendChild(r); }
      if (w.o) { const o = fueStEl('div', 'sx-ok'); o.style.flex = String(w.o); s.appendChild(o); }
      if (!viel && w.da && w.p && w.o >= w.p && !w.heute) s.appendChild(fueSym('mdi:star-four-points', 12));
      s.title = `${w.b.lang}: ${w.o} von ${w.p}`;
      const zeigen = z.art !== 'monat' || i % 7 === 0 || i === werte.length - 1;
      const lbl = fueStEl('div', 'sx-lbl', zeigen ? (z.art === 'woche' ? w.b.wt : w.b.kurz) : '\u00a0');
      if (z.art === 'woche') lbl.append(fueStEl('br'), fueDe() ? `${w.b.kurz}.` : w.b.kurz);
      saeulen.appendChild(fueStEl('div', 'sx-tag' + (w.heute ? ' heute' : ''), fueStEl('div', 'sx-platz', s), lbl));
    });
    karte.appendChild(saeulen);
    karte.appendChild(fueStEl('div', 'sx-legende', fueStEl('span', '', fueStEl('i', 'c1'), 'geschafft'), fueStEl('span', '', fueStEl('i', 'c1w'), 'liegen geblieben'),
      viel ? null : fueStEl('span', '', fueSym('mdi:star-four-points', 12), 'alles geschafft')));
    return karte;
  },
  _stFlussKarte(z, fertig, neu, offenJetzt) {
    const f = fueStatFaecher(z);
    const raus = f.map((b) => fertig.filter((x) => x.tag >= b.von && x.tag < b.bis).length);
    const rein = f.map((b) => neu.filter((t) => t >= b.von && t < b.bis).length);
    const karte = this._stKarte('mdi:swap-vertical', 'Neu und erledigt');
    const diff = neu.length - fertig.length;
    const zahl = (w, t, extra) => fueStEl('div', 'sx-mz', fueStEl('b', '', w, extra || null), fueStEl('span', '', t));
    karte.appendChild(fueStEl('div', 'sx-mzeile', zahl(fueZahl(neu.length / z.tage), 'neu pro Tag'), zahl(fueZahl(fertig.length / z.tage), 'erledigt pro Tag'),
      zahl(fueZahl(offenJetzt, 0), 'offen jetzt', diff ? fueStEl('span', 'sx-delta' + (diff > 0 ? ' mehr' : ' runter'), fueSym(diff > 0 ? 'mdi:arrow-up' : 'mdi:arrow-down', 14), String(Math.abs(diff))) : null)));
    const W = this._stBreite(true); const H = 64; const L = 26; const n = f.length; const bw = (W - L) / n;
    const max = fueRund(Math.max(1, ...raus, ...rein)); const y0 = H + 4;
    let s = `<svg viewBox="0 0 ${W} ${H * 2 + 30}" width="100%" role="img" aria-hidden="true" style="display:block;overflow:visible">`;
    [max / 2, max].forEach((v) => {
      const yo = y0 - v / max * H; const yu = y0 + 2 + v / max * H;
      s += `<line x1="${L}" x2="${W}" y1="${yo}" y2="${yo}" class="sx-gitter"/><text x="${L - 6}" y="${yo + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`;
      s += `<line x1="${L}" x2="${W}" y1="${yu}" y2="${yu}" class="sx-gitter"/><text x="${L - 6}" y="${yu + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`;
    });
    const gap = Math.min(3, bw * 0.25);
    f.forEach((b, i) => {
      const x = L + i * bw + gap / 2; const w = bw - gap;
      s += fueSaeule(x, y0, w, raus[i] / max * H, true, 'var(--sx-c1)') + fueSaeule(x, y0 + 2, w, rein[i] / max * H, false, 'var(--sx-c2)');
      const zeigen = z.art !== 'monat' || i % 7 === 0 || i === n - 1;
      if (zeigen) s += `<text x="${(x + w / 2).toFixed(1)}" y="${H * 2 + 26}" class="sx-ax" text-anchor="middle">${z.art === 'woche' ? b.wt : b.kurz}</text>`;
    });
    s += `<line x1="${L}" x2="${W}" y1="${y0 + 1}" y2="${y0 + 1}" class="sx-achse"/></svg>`;
    const bild = fueStEl('div', 'sx-bild'); bild.innerHTML = s;
    karte.appendChild(bild);
    karte.appendChild(fueStEl('div', 'sx-legende', fueStEl('span', '', fueStEl('i', 'c1'), 'erledigt (nach oben)'), fueStEl('span', '', fueStEl('i', 'c2'), 'neu angelegt (nach unten)')));
    return karte;
  },
  _stAufschiebenKarte(fertig, offen, z, tage) {
    const karte = this._stKarte('mdi:sleep', 'Aufschieben', fueStEl('div', 'sx-ku', 'Wie lange eine Aufgabe liegt, bis du sie erledigst'));
    const grenzen = [[1, '< 1 Stunde'], [24, '< 1 Tag'], [72, '1 bis 3 Tage'], [168, '3 bis 7 Tage'], [336, '1 bis 2 Wochen'], [Infinity, 'länger']];
    const z0 = grenzen.map(() => 0);
    fertig.forEach((f) => { if (f.h === null) return; z0[grenzen.findIndex(([g]) => f.h < g)]++; });
    const max = Math.max(1, ...z0);
    grenzen.forEach(([, t], i) => {
      const bar = fueStEl('div', 'sx-bar' + (z0[i] ? '' : ' null')); bar.style.width = `${z0[i] / max * 100}%`;
      karte.appendChild(fueStEl('div', 'sx-hb', fueStEl('span', '', t), fueStEl('div', 'sx-spur', bar), fueStEl('em', '', fueZahl(z0[i], 0))));
    });
    const spaet = fertig.filter((f) => f.d && f.tag > f.d);
    const tageSpaet = spaet.map((f) => (fueAusIso(f.tag) - fueAusIso(f.d)) / 864e5);
    const mt = Object.entries(tage).filter(([t]) => z.im(t) && t < fueIso(new Date()));
    const liegen = mt.reduce((s, [, v]) => s + Math.max(0, v[0] - v[1]), 0);
    karte.appendChild(fueStEl('div', 'sx-duo',
      fueStEl('div', 'sx-mini', fueStEl('b', '', `${fueZahl(spaet.length, 0)}×`), fueStEl('span', '', 'nach Fälligkeit erledigt'), spaet.length ? fueStEl('span', '', `Ø ${fueZahl(tageSpaet.reduce((a, b) => a + b, 0) / spaet.length)} Tage zu spät`) : null),
      fueStEl('div', 'sx-mini', fueStEl('b', '', mt.length ? `${fueZahl(liegen, 0)}×` : '–'), fueStEl('span', '', 'in Mein Tag liegen geblieben'))));
    const vorHer = offen.filter((o) => (o.alter !== null && o.alter >= 7) || (+o.x.m.mv || 0) >= 2)
      .sort((a, b) => ((+b.x.m.mv || 0) - (+a.x.m.mv || 0)) || ((b.alter || 0) - (a.alter || 0))).slice(0, 3);
    if (vorHer.length) {
      const liste = fueStEl('div', 'sx-dauer', fueStEl('div', 'sx-dk', 'Schiebst du vor dir her'));
      vorHer.forEach((o) => {
        const mv = +o.x.m.mv || 0;
        const unter = fueStEl('small', '', fueTitelEl(this._titel(o.x.k), 14), mv ? fueStEl('span', '', ` · ${mv}× liegen geblieben`) : null);
        const zeile = fueStEl('button', 'sx-dz', fueStEl('span', 'sx-kr'), fueStEl('span', 'sx-dt', fueStEl('span', 'sx-dn', o.x.it.summary), unter),
          o.alter !== null ? fueStEl('span', 'sx-pill', o.alter === 1 ? '1 Tag' : `${o.alter} Tage`) : null);
        zeile.addEventListener('click', () => { this._sicht = o.x.k; this._sel = o.x.it.uid; this._zeichnen(); });
        liste.appendChild(zeile);
      });
      karte.appendChild(liste);
    }
    return karte;
  },
  _stRhythmusKarte(fertig, satz) {
    const m = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0, 0]);
    fertig.forEach((f) => { m[fueWt(f.tag)][fueSlot(f.std)]++; });
    const max = Math.max(0, ...m.flat());
    const karte = this._stKarte('mdi:clock-outline', 'Rhythmus');
    if (!max) { karte.appendChild(fueStEl('div', 'sx-ku', 'Noch nichts erledigt in diesem Zeitraum.')); return karte; }
    let bt = 0; let bs = 0; m.forEach((r, i) => r.forEach((v, j) => { if (v > m[bt][bs]) { bt = i; bs = j; } }));
    karte.appendChild(fueStEl('div', 'sx-ku', fueStEl('span', '', satz), ' ', fueStEl('b', '', fueWtName(bt, 'long')), ', ', fueStEl('b', '', FUE_SLOTS_KLEIN[bs])));
    const hm = fueStEl('div', 'sx-hm', fueStEl('div'), ...FUE_SLOTS.map((s) => fueStEl('div', 'sx-hk', s)));
    m.forEach((r, i) => {
      hm.appendChild(fueStEl('div', 'sx-hr', fueWtName(i)));
      r.forEach((v) => {
        const a = v ? 0.14 + 0.86 * v / max : 0.05;
        const c = fueStEl('div', 'sx-z' + (a > 0.58 ? ' hell' : ''), v >= max * 0.75 ? fueZahl(v, 0) : '');
        c.style.setProperty('--a', a.toFixed(2)); c.title = String(v);
        hm.appendChild(c);
      });
    });
    karte.append(hm, fueStEl('div', 'sx-legende', fueStEl('span', '', 'bis 12 Uhr · 12 bis 17 · 17 bis 21 · ab 21 Uhr')));
    return karte;
  },
  _stListen(z) {
    const { fertig, offen } = this._stEigene();
    const me = this._person();
    const zeilen = new Map();
    const zeile = (k) => { if (!zeilen.has(k)) zeilen.set(k, { k, e: 0, o: 0, n: 0, h: [], alt: null, kinder: new Map() }); return zeilen.get(k); };
    const ober = (k) => { const g = !k.startsWith('g:') && this._gruppe(k); return g ? 'grp:' + g : k; };
    const ziele = (k) => { const o = ober(k); const r = [zeile(o)]; if (o !== k) { const p = zeile(o); if (!p.kinder.has(k)) p.kinder.set(k, { k, e: 0, o: 0, n: 0, h: [], alt: null }); r.push(p.kinder.get(k)); } return r; };
    fertig.filter((f) => z.im(f.tag)).forEach((f) => ziele(f.k).forEach((r) => { r.e++; if (f.h !== null) r.h.push(f.h); }));
    offen.forEach((o) => ziele(o.x.k).forEach((r) => { r.o++; if (o.alter !== null) r.alt = Math.max(r.alt || 0, o.alter); }));
    this._aufgaben().forEach((x) => {
      const c = x.m.c ? new Date(x.m.c) : null;
      if (c && !isNaN(c) && !x.m.rv && z.im(fueIso(c)) && (x.e === this._ent || x.m.cp === me)) ziele(x.k).forEach((r) => { r.n++; });
    });
    const reihen = [...zeilen.values()].filter((r) => r.e || r.o || r.n).sort((a, b) => (b.e - a.e) || (b.o - a.o));
    const out = [];
    const name = (k) => fueOhneEmoji(this._titel(k));
    const einsicht = [];
    const wachs = reihen.filter((r) => r.n >= 3 && r.n > r.e).sort((a, b) => (b.n - b.e) - (a.n - a.e))[0];
    if (wachs) einsicht.push(`„${name(wachs.k)}“ wächst: ${wachs.n} neu, ${wachs.e} erledigt.`);
    const lang = reihen.filter((r) => r.h.length >= 3 && fueMedian(r.h) >= 48).sort((a, b) => fueMedian(b.h) - fueMedian(a.h))[0];
    if (lang) { const [w, e] = fueDauer(fueMedian(lang.h)); einsicht.push(`In „${name(lang.k)}“ liegen Aufgaben am längsten, typisch ${w} ${e}.`); }
    const leer = reihen.find((r) => !r.o && r.e);
    if (leer) einsicht.push(`„${name(leer.k)}“ ist leer.`);
    if (einsicht.length) out.push(fueStEl('div', 'sx-einsicht', fueSym('mdi:lightbulb-on-outline', 22), fueStEl('div', '', ...einsicht.map((t) => fueStEl('div', '', t)))));
    if (!reihen.length) { out.push(fueStEl('div', 'sx-karte sx-ku', 'In diesem Zeitraum ist in deinen Listen nichts passiert.')); return out; }
    const box = fueStEl('div', 'sx-listen');
    const offenG = this._stOffen || (this._stOffen = new Set());
    const malen = (r, kind) => {
      const grp = r.k.startsWith('grp:'); const geteilt = r.k.startsWith('g:');
      const titel = fueTitelEl(this._titel(r.k), 20);
      const ic = fueListenTeile(this._titel(r.k)).e ? null : fueSym(grp ? 'mdi:folder-outline' : geteilt ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 22);
      const kopf = fueStEl(grp ? 'button' : 'div', 'sx-lk', ic, fueStEl('span', 'sx-ln', titel, grp ? fueStEl('small', '', r.kinder.size === 1 ? '1 Liste' : `${r.kinder.size} Listen`) : null),
        grp ? fueSym(offenG.has(r.k) ? 'mdi:chevron-up' : 'mdi:chevron-down', 22) : null);
      if (grp) { kopf.setAttribute('aria-expanded', String(offenG.has(r.k))); kopf.addEventListener('click', () => { if (offenG.has(r.k)) offenG.delete(r.k); else offenG.add(r.k); this._zeichnen(); }); }
      const balken = fueStEl('div', 'sx-lbalken');
      if (r.e) { const e = fueStEl('i', 'e'); e.style.flex = String(r.e); balken.appendChild(e); }
      if (r.o) { const o = fueStEl('i', 'o'); o.style.flex = String(r.o); balken.appendChild(o); }
      const lz = fueMedian(r.h); const [lw, le] = lz === null ? ['–', ''] : fueDauer(lz);
      const wert = (w, t, cls) => fueStEl('div', '', fueStEl('b', cls || '', w), fueStEl('span', '', t));
      const werte = fueStEl('div', 'sx-lw', wert(fueZahl(r.e, 0), 'erledigt'), wert(fueZahl(r.o, 0), 'offen'), wert(fueZahl(r.n, 0), 'neu'),
        wert(le ? `${lw} ${le}` : lw, 'Liegezeit', lz !== null && lz >= 72 ? 'warn' : ''), wert(r.alt === null || !r.o ? '–' : r.alt === 0 ? 'heute' : r.alt === 1 ? '1 Tag' : `${r.alt} Tage`, 'älteste offen'));
      box.appendChild(fueStEl('div', 'sx-lz' + (kind ? ' kind' : ''), kopf, balken, werte));
      if (grp && offenG.has(r.k)) [...r.kinder.values()].filter((c) => c.e || c.o || c.n).sort((a, b) => (b.e - a.e) || (b.o - a.o)).forEach((c) => malen(c, true));
    };
    reihen.forEach((r) => malen(r, false));
    out.push(box);
    out.push(fueStEl('div', 'sx-legende sx-unten', fueStEl('span', '', fueStEl('i', 'c1'), 'im Zeitraum erledigt'), fueStEl('span', '', fueStEl('i', 'c1w'), 'jetzt offen')));
    return out;
  },
  // Drei Bären des Zeitraums (Haushalt): Fleißbär (meiste Aufgaben erledigt), Einkaufsbär (meiste Einkäufe abgehakt),
  // Speed-Bär (kürzeste typische Liegezeit, zählt erst ab einigen erledigten Aufgaben je Person). Gleichstand: alle
  // Gleichen teilen sich den Titel (bei der Liegezeit gleich, was gleich angezeigt wird). Ohne Werte bleibt der Titel frei.
  // Je Titel ein zufälliger Bär aus FUE_TB, neu gewürfelt bei jedem Öffnen der Statistik. Die Bären bewegen sich 5 s lang,
  // danach blinzeln sie nur noch; Antippen einer Kachel spielt es erneut ab. Gleiche Regeln: manager._bears (Push).
  _stBaeren(z, P, h) {
    if (!this._stBaerWahl) { const r = () => Math.floor(Math.random() * 3); this._stBaerWahl = { fleiss: r(), einkauf: r(), tempo: r() }; this._stBaerBis = Date.now() + 5000; }
    const mind = z.art === 'woche' ? 3 : z.art === 'jahr' ? 10 : 5;
    const zeit = z.art === 'woche' ? 'der Woche' : z.art === 'jahr' ? 'des Jahres' : 'des Monats';
    const liste = (namen) => { try { return new Intl.ListFormat(fueLoc(), { type: 'conjunction' }).format(namen); } catch (e) { return namen.join(', '); } };
    const kachel = (art, titel, sym, name, werte, wertText, kleinBesser, leerText) => {
      const ok = P.map((p, i) => ({ p, v: werte[i] })).filter((x) => x.v !== null && (kleinBesser || x.v > 0));
      const k = fueStEl('div', `sx-bt ${art}`);
      const v = FUE_TB.baeren[titel][this._stBaerWahl[titel]];
      const bild = fueStEl('div', 'sx-bbild'); bild.style.setProperty('--w', +/viewBox="0 0 (\d+)/.exec(v.svg)[1] / 100); bild.innerHTML = v.svg;
      if (!ok.length) {
        k.classList.add('frei');
        k.append(fueStEl('span', 'sx-bav', fueStEl('span', 'sx-bfrei', fueSym(sym, 26))),
          fueStEl('div', 'sx-bx', fueStEl('small', '', name), fueStEl('b', '', 'Noch frei'), fueStEl('span', '', leerText)), bild);
        return k;
      }
      const best = kleinBesser ? Math.min(...ok.map((x) => x.v)) : Math.max(...ok.map((x) => x.v));
      const wer = ok.filter((x) => wertText(x.v) === wertText(best)).map((x) => x.p);
      const avs = fueStEl('span', 'sx-bav' + (wer.length > 1 ? ' mehr' : ''));
      wer.slice(0, 3).forEach((p) => { const av = this._avatar(p.id); av.classList.add('sx-av'); avs.appendChild(av); });
      avs.appendChild(fueStEl('span', 'sx-bsym', fueSym(sym, 18)));
      k.append(avs, fueStEl('div', 'sx-bx', fueStEl('small', '', name), fueStEl('b', '', liste(wer.map((p) => p.name))),
        fueStEl('span', '', (wer.length > 1 && !kleinBesser ? 'je ' : '') + wertText(best))), bild);
      return k;
    };
    const aufg = (v) => `${fueZahl(v, 0)} ${v === 1 ? 'Aufgabe' : 'Aufgaben'} erledigt`;
    const eink = (v) => `${fueZahl(v, 0)} ${v === 1 ? 'Einkauf' : 'Einkäufe'} abgehakt`;
    const tempo = (v) => `typische Liegezeit ${fueDauer(v).join(' ')}`;
    const laeuft = h < z.bisI;
    const el = fueStEl('div', 'sx-baeren',
      fueStEl('div', 'sx-bk', fueStEl('b', '', `Bären ${zeit}`), laeuft ? fueStEl('small', '', 'läuft noch') : null),
      fueStEl('div', 'sx-bg',
        kachel('fleiss', 'fleiss', 'mdi:crown', 'Fleißbär', P.map((p) => p.n), aufg, false, 'Die erste erledigte Aufgabe zählt'),
        kachel('einkauf', 'einkauf', 'mdi:cart', 'Einkaufsbär', P.map((p) => p.shop), eink, false, 'Der erste Einkauf zählt'),
        kachel('tempo', 'tempo', 'mdi:lightning-bolt', 'Speed-Bär', P.map((p) => (p.n >= mind ? p.liege : null)), tempo, true, `ab ${mind} erledigten Aufgaben je Person`)));
    const spielen = () => {
      const rest = this._stBaerBis - Date.now(); clearTimeout(el._t);
      el.classList.toggle('an', rest > 0); if (rest > 0) el._t = setTimeout(() => el.classList.remove('an'), rest);
    };
    spielen();
    el.addEventListener('click', (e) => { if (!e.target.closest('.sx-bt:not(.frei)')) return; this._stBaerBis = Date.now() + 5000; spielen(); });
    return el;
  },
  _stHaushalt(z, h0) {
    const d = this._stDaten; const out = [];
    if (!d) {
      out.push(fueStEl('div', 'sx-karte sx-leer', fueSym(this._stLaedt ? 'mdi:progress-clock' : 'mdi:cloud-off-outline', 22),
        fueStEl('span', '', this._stLaedt ? 'Lädt …' : 'Der Vergleich braucht eine Verbindung zu Home Assistant.')));
      return out;
    }
    const h = fueIso(h0);
    const P = d.persons.map((p) => {
      const done = (p.done || []).filter((r) => z.im(r[0]));
      const md = Object.entries(p.myday || {}).filter(([t]) => z.im(t) && t < h);
      const plan = md.reduce((s, [, v]) => s + v[0], 0); const ok = md.reduce((s, [, v]) => s + v[1], 0);
      return { id: p.id, name: p.name || p.id.split('.')[1], done, n: done.length, shop: (p.shop || []).filter((t) => z.im(t)).length,
        geteilt: done.filter((r) => r[3]).length, quote: plan ? Math.round(ok / plan * 100) : null, liege: fueMedian(done.map((r) => r[2]).filter((v) => v !== null && v !== undefined)) };
    });
    if (P.length > 1) out.push(this._stBaeren(z, P, h));
    const raster = fueStEl('div', 'sx-raster');
    const vg = this._stKarte('mdi:scale-balance', 'Wer macht wie viel', fueStEl('div', 'sx-ku', P.length === 1 ? 'Im Haushalt gibt es bisher nur eine Person.' : 'Alle Personen im Zeitraum'));
    const metrik = (titel, unter, wert, text) => {
      const werte = P.map(wert); const max = Math.max(0, ...werte.filter((v) => v !== null));
      if (!werte.some((v) => v !== null)) return;
      const g = fueStEl('div', 'sx-vg', fueStEl('div', 'sx-vt', fueStEl('span', '', titel), unter ? fueStEl('small', '', unter) : null));
      P.forEach((p, i) => {
        const bar = fueStEl('div', 'sx-bar'); bar.style.width = werte[i] === null || !max ? '0' : `${werte[i] / max * 100}%`; bar.style.background = this._farbe(p.id);
        const av = this._avatar(p.id); av.classList.add('sx-avk');
        g.appendChild(fueStEl('div', 'sx-pz', fueStEl('span', 'sx-pn', av, fueStEl('span', '', p.name)), fueStEl('div', 'sx-spur', bar), fueStEl('em', '', werte[i] === null ? '–' : text(werte[i]))));
      });
      vg.appendChild(g);
    };
    metrik('Aufgaben erledigt', '', (p) => p.n, (v) => fueZahl(v, 0));
    metrik('Mein Tag geschafft', '', (p) => p.quote, (v) => `${fueZahl(v, 0)} %`);
    metrik('Einkäufe abgehakt', '', (p) => p.shop, (v) => fueZahl(v, 0));
    if (P.some((p) => p.geteilt)) metrik('Geteilte Aufgaben erledigt', '', (p) => p.geteilt, (v) => fueZahl(v, 0));
    metrik('Typische Liegezeit', 'kürzer ist besser', (p) => p.liege, (v) => fueDauer(v).join(' '));
    raster.appendChild(vg);
    // Erledigt je Tag, Woche oder Monat
    const f = fueStatFaecher(z, z.art === 'monat');
    const titel = z.art === 'woche' ? 'Erledigt je Tag' : z.art === 'jahr' ? 'Erledigt je Monat' : 'Erledigt je Woche';
    const reihe = P.map((p) => f.map((b) => p.done.filter((r) => r[0] >= b.von && r[0] < b.bis).length));
    const W = this._stBreite(true); const H = 120; const L = 24;
    const max = fueRund(Math.max(1, ...reihe.flat())); const gw = (W - L) / f.length;
    const bw = Math.max(3, Math.min(30, (gw - 8) / P.length - 2)); const zahlen = f.length * P.length <= 16;
    let s = `<svg viewBox="0 0 ${W} ${H + 24}" width="100%" aria-hidden="true" style="display:block;overflow:visible">`;
    [max / 2, max].forEach((v) => { const y = H - v / max * (H - 14); s += `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" class="sx-gitter"/><text x="${L - 6}" y="${y + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`; });
    f.forEach((b, i) => {
      const x0 = L + i * gw + (gw - (bw + 2) * P.length + 2) / 2;
      P.forEach((p, j) => {
        const v = reihe[j][i]; const hh = v / max * (H - 14); const x = x0 + j * (bw + 2);
        s += fueSaeule(x, H, bw, hh, true, this._farbe(p.id));
        if (zahlen && v) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - hh - 5).toFixed(1)}" class="sx-wert" text-anchor="middle">${v}</text>`;
      });
      if (z.art !== 'jahr' || i % 2 === 0) s += `<text x="${(L + i * gw + gw / 2).toFixed(1)}" y="${H + 18}" class="sx-ax" text-anchor="middle">${z.art === 'woche' ? b.wt : b.kurz}</text>`;
    });
    s += `<line x1="${L}" x2="${W}" y1="${H}" y2="${H}" class="sx-achse"/></svg>`;
    const bild = fueStEl('div', 'sx-bild'); bild.innerHTML = s;
    const leg = fueStEl('div', 'sx-legende');
    P.forEach((p) => { const i = fueStEl('i'); i.style.background = this._farbe(p.id); leg.appendChild(fueStEl('span', '', i, p.name)); });
    const minis = fueStEl('div', 'sx-duo');
    P.forEach((p) => {
      const m = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0, 0]); p.done.forEach((r) => { m[fueWt(r[0])][fueSlot(r[1])]++; });
      let bt = 0; let bs = 0; m.forEach((r, i) => r.forEach((v, j) => { if (v > m[bt][bs]) { bt = i; bs = j; } }));
      minis.appendChild(fueStEl('div', 'sx-mini', fueStEl('b', '', p.name), p.n ? fueStEl('span', '', fueStEl('span', '', 'am meisten:'), ' ', fueWtName(bt, 'long'), ', ', fueStEl('span', '', FUE_SLOTS_KLEIN[bs])) : fueStEl('span', '', 'noch nichts erledigt')));
    });
    raster.appendChild(this._stKarte('mdi:chart-bar', titel, fueStEl('div', 'sx-ku', 'Aufgaben, ohne Einkäufe'), bild, leg, P.length > 1 ? minis : null));
    out.push(raster);
    out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:shield-account-outline', 16), fueStEl('span', '', 'Hier stehen nur Zahlen, keine Aufgaben. Eigene Listen der anderen bleiben privat.')));
    if (this._stFehler || !fueOffline.verbunden()) out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:cloud-off-outline', 16), fueStEl('span', '', 'Stand der letzten Verbindung.')));
    return out;
  },
};
