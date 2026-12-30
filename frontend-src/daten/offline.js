// Kleine Marke an Einträgen, deren Änderung noch nicht bei Home Assistant angekommen ist
const fueWartet = () => {
  const s = document.createElement('span'); s.className = 'sync';
  const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:cloud-upload-outline');
  s.append(i, document.createTextNode('wartet')); return s;
};
// Offline-Puffer: Änderungen ohne Verbindung landen in einer Warteschlange (localStorage), werden sofort lokal
// angezeigt und beim Wiederverbinden der Reihe nach an HA geschickt. Mitgeschrieben werden der letzte Stand jeder
// Liste und ein Abbild der nötigen Teile von hass (Personen, Listen, Einstellungen der Integration): Damit startet
// die Handy- und Windows-App die Karten auch ganz ohne Home Assistant (window.__fueHuelle, siehe app/index.html).
const fueOffline = (() => {
  const QK = 'fue-off-queue'; const IK = 'fue-off-items'; const CK = 'fue-off-cfg'; const HK = 'fue-off-hass'; const UK = 'fue-off-uids'; const LK = 'fue-off-weg';
  const lies = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const legeAb = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  // Speicher voll: die gemerkte Einkaufs-Historie weglassen (nur für Vorschläge und Statistik ohne Netz), dann nochmal
  const schreib = (k, v) => {
    if (legeAb(k, v)) return true;
    const h = lies(CK, {}).historie; const alle = lies(IK, {});
    if (!h || !alle[h]) return false;
    delete alle[h];
    if (k === IK) { v = { ...v }; delete v[h]; }
    return legeAb(IK, alle) && legeAb(k, v);
  };
  const huelle = () => !!window.__fueHuelle;
  // Was der Browser über die Listen weiß (dieselben Schlüssel in app/index.html). Einstellungen des Geräts gehören nicht
  // dazu, die Warteschlange und ihr Besitzer (WK) nur beim Nutzerwechsel.
  const WK = 'fue-off-wer';
  const PERSOENLICH = [IK, CK, HK, UK, 'fue-listen-sicht', 'fue-listen-zu', 'fue-einkauf-tab', 'fue-einkauf-tab-haus', 'fue-statistik'];
  const vergessen = (auchWartende) => { try { [...PERSOENLICH, ...(auchWartende ? [QK, WK, LK] : [])].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* egal */ } };
  // Meldet sich im selben Browser jemand anderes an: Stand und wartende Änderungen des vorigen Nutzers löschen, bevor
  // etwas angezeigt oder abgeglichen wird
  let werGeprueft = '';
  const werPruefen = (h) => {
    const id = h && h.user && h.user.id; if (!id || id === werGeprueft || huelle()) return;
    const vor = lies(WK, null) || (lies(HK, {}).user || {}).id;
    if (vor && vor !== id) vergessen(true);
    werGeprueft = id; schreib(WK, id);
  };
  const roh = {}; const verb = new WeakSet();
  const FELD = { name: 'n', department: 'a', store: 'l', person: 'p', urgent: 'u', quantity: 'q', note: 'no' };
  const metaLesen = (s) => { if (typeof s !== 'string' || !s.startsWith('⚙')) return null; try { const v = JSON.parse(s.slice(1).trim()); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch (e) { return null; } };
  let hass = null; let leert = false; let nochmal = null; let versuche = 0; let pille = null; let aktiv = false;
  let hinweisText = ''; let hinweisBis = 0; let hinweisZiel = false;
  const queue = () => lies(QK, []);
  // Was in der Liste steht, bevor ein neuer Eintrag direkt gesendet wird. Bricht die Verbindung ab, bevor HA antwortet,
  // zeigt es beim Abgleich, ob der Eintrag schon angekommen ist, sonst stünde er doppelt da.
  const davor = (ent) => (roh[ent] ? roh[ent].map((i) => i.uid) : undefined);
  const opEnt = (op) => op.e || op.d.entity_id;
  const gleichOp = (o, op) => (op.id ? o.id === op.id : (o.t === op.t && o.s === op.s && o.d.item === op.d.item));
  const verbunden = () => !!(hass && hass.connection && hass.connection.connected) && navigator.onLine !== false;
  // hass, das Home Assistant erreicht. In der App-Hülle kann das schon die Live-Seite dahinter sein (index.html, __fueLive)
  const netz = () => { if (verbunden()) return hass; try { return (huelle() && navigator.onLine !== false && window.__fueLive && window.__fueLive()) || null; } catch (e) { return null; } };
  // hass für einen Aufruf, der nicht in die Warteschlange kann: Nach dem Start oder dem Zurückholen der App steht die
  // Verbindung oft erst nach ein paar Sekunden, so lange warten
  const verbindung = async (ms = 10000) => {
    let h = netz();
    if (!h && navigator.onLine !== false) {
      try { hass.connection.reconnect(true); } catch (e) { /* verbindet sich von selbst */ }
      for (const bis = Date.now() + ms; !h && navigator.onLine !== false && Date.now() < bis;) { await new Promise((r) => { setTimeout(r, 200); }); h = netz(); }
    }
    if (!h) throw new Error('offline');
    return h;
  };
  // Karten der Hülle: jetzt zur Live-Seite wechseln, der gemerkte Stand hier ist überholt
  const wechseln = () => { try { if (huelle() && window.__fueWechsel) window.__fueWechsel(); } catch (e) { /* dann wie sonst nach 4 s Ruhe */ } };
  // Verbindung erst seit unter 5 s weg (Start der App, Zurückholen): noch nichts von „offline“ zeigen, das bringt nur Unruhe
  const kurz = () => !netz() && navigator.onLine !== false && (!offenSeit || Date.now() - offenSeit < 5000);
  // Marke „wartet“ und „Sync“ erst zeigen, wenn etwas wirklich hängt: ohne Verbindung (sobald der Hinweis „Offline“
  // steht) oder wenn eine Änderung nach 5 s noch nicht angekommen ist. Kurz in der Warteschlange liegen Änderungen auch
  // im normalen Betrieb: beim Start der App, nach dem Zurückholen, beim Umzug in eine andere Liste.
  let offlineGezeigt = false; let markeUhr = null;
  const haengt = (op) => offlineGezeigt || Date.now() - op.t >= 5000;
  // Was sich an anderen Einträgen nur mitändert (still: Plätze nach dem Ziehen in „Mein Tag“, Name der Liste an ihren
  // Aufgaben), wird genauso gepuffert, trägt aber keine Marke. Gezählt werden Einträge, nicht einzelne Änderungen.
  const markiert = (op) => !op.still && haengt(op);
  const anzahl = (q) => (q.length ? Math.max(1, new Set(q.filter((op) => !op.still).flatMap((op) => op.nach || op.tmp || op.d.uid || op.d.item || op.s)).size) : 0);
  const markeSpaeter = (q) => {
    clearTimeout(markeUhr); const offen = q.filter((op) => !haengt(op)).map((op) => op.t);
    if (offen.length) markeUhr = setTimeout(melden, Math.max(0, 5000 - (Date.now() - Math.min(...offen))) + 50);
  };
  const melden = () => { window.dispatchEvent(new CustomEvent('fue-offline')); zeigen(); };
  let offenSeit = 0; let zeigUhr = null; let grundUhr = null; let grund = null; let grundZeit = 0; let grundLaeuft = false;
  // Hintergrund: seit wann die Seite wieder vorn ist (0 = seit dem Start nie im Hintergrund gewesen)
  let warHinten = false; let vornSeit = 0;
  const grundPruefen = () => {
    if (grundLaeuft || (grund && Date.now() - grundZeit < 15000)) return;
    grundLaeuft = true;
    fueNetzGrund().then((g) => { grund = g; grundZeit = Date.now(); }).finally(() => { grundLaeuft = false; zeigen(); });
  };
  // In der App eingebettet: der Hülle melden, wann diese Seite live ist und nichts mehr wartet (dann darf sie von den
  // Offline-Karten auf diese Seite wechseln)
  const huelleMelden = (bereit) => { try { if (window.parent !== window) window.parent.postMessage({ fueLive: bereit ? 1 : 0 }, location.origin); } catch (e) { /* egal */ } };
  function zeigen() {
    if (!aktiv) return;
    // In der Hülle, nachdem die Live-Seite übernommen hat: nur sie prüft und meldet die Verbindung
    if (huelle() && window.__fueAbgeloest) { clearTimeout(zeigUhr); clearTimeout(zeigen._t); if (pille) pille.style.display = 'none'; return; }
    const q = queue(); const n = anzahl(q); const on = !!netz();
    huelleMelden(verbunden() && !n && !leert);
    // Im Hintergrund nichts prüfen und nichts zeigen: HA schließt dort die Verbindung selbst (nach 5 min, auf Android
    // auch, wenn das System die Seite einfriert). Gezählt wird erst ab dem Zurückholen, sonst stünde der Hinweis dann
    // sofort da, obwohl HA gleich wieder verbunden ist. Der Grund von vorher gilt dann auch nicht mehr.
    const hinten = document.visibilityState === 'hidden';
    if (warHinten && !hinten) { vornSeit = Date.now(); offenSeit = 0; grund = null; grundZeit = 0; }
    warHinten = hinten;
    if (on || hinten) { offenSeit = 0; if (on) grund = null; } else {
      if (!offenSeit) offenSeit = Date.now();
      // Jeder Start der App läuft kurz ohne Verbindung: erst nach 3 s nach dem Grund suchen
      const zuFrueh = huelle() && navigator.onLine !== false ? 3000 - (Date.now() - offenSeit) : 0;
      if (zuFrueh > 0) { clearTimeout(grundUhr); grundUhr = setTimeout(zeigen, zuFrueh + 50); } else grundPruefen();
    }
    // Kurze Verbindungsaussetzer (Start der App, Zurückkehren, Wechsel der Hülle auf die Live-Seite) nicht melden:
    // erst nach 5 s ohne Verbindung, auch wenn Änderungen warten. Ganz ohne Netz sofort, außer in den ersten 5 s nach
    // dem Zurückholen (das WLAN braucht nach dem Aufwachen oft ein paar Sekunden).
    const frisch = vornSeit && Date.now() - vornSeit < 5000;
    const warte = navigator.onLine === false && !frisch ? 0 : 5000;
    const offlineLange = !on && !hinten && Date.now() - offenSeit > warte;
    if (offlineLange !== offlineGezeigt) { offlineGezeigt = offlineLange; if (n) window.dispatchEvent(new CustomEvent('fue-offline')); }
    markeSpaeter(q);
    const was = grund ? grund.kurz : 'Offline';
    const hinweis = !hinweisZiel && Date.now() < hinweisBis ? hinweisText : '';
    const text = hinten ? '' : hinweis || (!on ? (offlineLange ? (n ? `${was} · ${n} wartet` : was) : '') : (q.some(haengt) ? `Sync · ${n}` : ''));
    clearTimeout(zeigUhr);
    if (!on && !hinten && !offlineLange) zeigUhr = setTimeout(zeigen, warte - (Date.now() - offenSeit) + 100);
    if (window.__fueNetzZiel) { if (pille) pille.style.display = 'none'; window.__fueNetzZiel(text ? { text: fueT(text), on: on && !hinweis, lang: !on && grund ? fueT(grund.lang) : '', zahl: hinweis ? null : n, knapp: !on ? `Offline${n ? ` · ${n}` : ''}` : '' } : null); if (!on && text) { clearTimeout(zeigen._t); zeigen._t = setTimeout(zeigen, 16000); } return; }
    if (!text) { if (pille) pille.style.display = 'none'; return; }
    if (!pille) {
      pille = document.createElement('div');
      pille.style.cssText = 'position:fixed;right:10px;z-index:9999;padding:3px 10px 3px 8px;border-radius:12px;font:500 12px/16px Roboto,system-ui,sans-serif;color:var(--secondary-text-color,#bbb);background:var(--card-background-color,#1c1c1c);border:1px solid var(--divider-color,#333);pointer-events:none;display:flex;gap:6px;align-items:center;opacity:.92';
      pille.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;display:inline-block"></span><span></span>';
      document.body.appendChild(pille);
    }
    pille.style.top = fueAppSeite() ? 'calc(env(safe-area-inset-top) + 14px)' : '64px';
    pille.firstChild.style.background = on ? 'var(--primary-color,#4f8fe0)' : '#d9743a';
    pille.lastChild.textContent = fueT(text); pille.title = !on && grund ? fueT(grund.lang) : ''; pille.style.display = 'flex';
    if (!on) { clearTimeout(zeigen._t); zeigen._t = setTimeout(zeigen, 16000); }
  }
  // Offline hinzugefügter Einkaufsartikel: bis HA ihn einordnet, Laden und Abteilung aus früheren Käufen raten
  function vorlaeufig(ent, text) {
    const cfg = lies(CK, {}); if (!ent || (ent !== cfg.einkauf && !(cfg.haeuser || []).includes(ent))) return null;
    let n = String(text || '').trim(); let l = '';
    const b = n.match(/^(.+?)\s+(?:bei|at)\s+(\S.*)$/i); if (b) { n = b[1].trim(); l = b[2].trim(); }
    const key = n.toLowerCase();
    const alle = lies(IK, {});
    const kandidaten = [...(((alle[cfg.historie] || {}).items) || []), ...(((alle[ent] || {}).items) || [])];
    let treffer = null;
    for (const it of kandidaten) { const m = metaLesen(it.description); if (m && m.a && String(m.n || '').toLowerCase().trim() === key) treffer = m; }
    return { n, l: l || (treffer && treffer.l) || '', a: (treffer && treffer.a) || '' };
  }
  // Wurde der neue Eintrag schon einmal gesendet (op.v: was davor in der Liste stand), aber die Antwort ging verloren:
  // Steht er da? Trägt er den Zeitpunkt seiner Anlage (c), muss auch der stimmen, andere können dasselbe eintragen. Im
  // Einkauf kann er schon eingeordnet sein und anders heißen („Butter · Rewe“).
  const neu = (l, vor) => l.filter((i) => !vor.includes(i.uid));
  function angekommen(op, l) {
    if (!op.v) return null;
    const cfg = lies(CK, {}); const n = neu(l, op.v); const d = op.d; const c = (t) => (metaLesen(t) || {}).c; const einkauf = [cfg.einkauf, ...(cfg.haeuser || [])].includes(d.entity_id);
    const eingeordnet = (i) => { const m = metaLesen(i.description); return !!(m && m.n) && d.item.toLowerCase().includes(String(m.n).toLowerCase()); };
    return n.find((i) => i.summary === d.item && (!c(d.description) || c(i.description) === c(d.description))) || (einkauf && n.find(eingeordnet)) || null;
  }
  // Gelöschtes verschwindet gleich, in Home Assistant aber erst, wenn „Rückgängig“ nicht mehr geht: So kommt der Eintrag
  // mit allem zurück (Platz, Dateien, wer auf ihn wartet). Gemerkt in localStorage, damit das Löschen nicht verloren geht,
  // wenn die App vorher verschwindet: [{ e Liste, u uids, o davon offen, t seit wann, l seit wann es läuft }]
  // Muss länger sein als FUE_RUECK_ZEIT und FUE_RUECK_REST zusammen (bausteine/rueckgaengig.js).
  const WEG_FRIST = 4500; let wegUhr = null;
  const weggelegt = (ent) => lies(LK, []).filter((x) => x.e === ent);
  async function wegEndgueltig(alle) {
    clearTimeout(wegUhr); wegUhr = null; if (!hass) return; const jetzt = Date.now(); const l = lies(LK, []);
    const dran = l.filter((x) => (alle || jetzt - x.t >= WEG_FRIST) && !(x.l && jetzt - x.l < 15000));
    schreib(LK, l.map((x) => (dran.includes(x) ? { ...x, l: jetzt } : x)));
    const rest = l.filter((x) => !dran.includes(x)); // auch, was vor dem Schließen der App noch lief: Vielleicht kam es nie an
    if (rest.length) wegUhr = setTimeout(wegEndgueltig, Math.max(50, Math.min(...rest.map((x) => (x.l ? x.l + 15000 : x.t + WEG_FRIST))) - jetzt));
    await Promise.all(dran.map(async (x) => {
      const weg = (u) => api.svc(hass, 'todo', 'remove_item', { entity_id: x.e, item: u });
      // Ist einer davon schon weg, lehnt HA alles ab: dann einzeln
      try { await weg(x.u.length === 1 ? x.u[0] : x.u); } catch (e) { for (const u of x.u) { try { await weg(u); } catch (e2) { /* schon weg */ } } }
      // Der neue Stand der Liste kommt kurz nach der Antwort
      setTimeout(() => { schreib(LK, lies(LK, []).filter((y) => !(y.e === x.e && y.t === x.t))); melden(); }, 1500);
    }));
  }
  function sicht(ent) {
    const verborgen = new Set(weggelegt(ent).flatMap((x) => x.u));
    const basis = ((!huelle() && roh[ent]) || ((lies(IK, {})[ent]) || {}).items || []).filter((i) => !verborgen.has(i.uid));
    const l = basis.map((i) => ({ ...i }));
    // schon: offline angelegte Einträge, die inzwischen da sind; was noch auf sie wartet, soll weiter zu sehen sein
    const schon = { ...lies(UK, {}) }; const finde = (k0) => { const k = schon[k0] || k0; return l.findIndex((x) => x.uid === k || x.summary === k); };
    for (const op of queue()) {
      if (opEnt(op) !== ent) continue;
      const dom = op.dom || 'todo';
      if (op.ws) {
        const i = finde(op.d.uid); if (i < 0) continue;
        const [it] = l.splice(i, 1); it.wartet = 1; if (markiert(op)) it.haengt = 1;
        l.splice(op.d.previous_uid ? finde(op.d.previous_uid) + 1 : 0, 0, it);
        continue;
      }
      if (dom === 'todo' && op.s === 'add_item') {
        const da = angekommen(op, l); if (da) { schon[op.tmp] = da.uid; continue; }
        const it = { uid: op.tmp, summary: op.d.item, description: op.d.description || '', status: 'needs_action', due: op.d.due_date, wartet: 1 }; if (haengt(op)) it.haengt = 1;
        if (!it.description) it.vorl = vorlaeufig(ent, op.d.item);
        if (verborgen.has(it.uid)) continue;
        if (op.oben) l.unshift(it); else l.push(it);
        continue;
      }
      if (dom === 'todo' && op.s === 'remove_item') { [].concat(op.d.item).forEach((k) => { const i = finde(k); if (i >= 0) l.splice(i, 1); }); continue; }
      const i = finde(op.d.item); if (i < 0) continue;
      const it = l[i]; it.wartet = 1; if (markiert(op)) it.haengt = 1;
      if (dom === 'todo_app') {
        const m = metaLesen(it.description); const k = FELD[op.d.field];
        if (op.s === 'update_shopping_item' && m && k) { m[k] = k === 'u' ? (parseInt(op.d.value, 10) || 0) : String(op.d.value == null ? '' : op.d.value); it.description = '⚙ ' + JSON.stringify(m); }
        continue;
      }
      if (op.d.status) it.status = op.d.status;
      if ('description' in op.d) it.description = op.d.description;
      if (op.d.rename) it.summary = op.d.rename;
      if ('due_date' in op.d) it.due = op.d.due_date;
    }
    return l;
  }
  function einreihen(s, data, x = {}) {
    let q = queue(); const d = { ...data }; const dom = x.dom || 'todo';
    const ref = x.ws ? d.uid : d.item;
    // Offline angelegt und gleich wieder gelöscht: fällt ganz weg, samt allen Änderungen dazwischen
    // (nur solange er sicher noch nicht gesendet ist). Kam er aus einer anderen Liste, wartet dort noch das Löschen auf ihn:
    // Das wartet jetzt auf den nächsten Eintrag (gleich weiter umgezogen) oder auf nichts mehr (gelöscht).
    if (dom === 'todo' && s === 'remove_item' && typeof ref === 'string' && ref.startsWith('off-') && q.some((o) => o.tmp === ref && !o.v)) {
      const alt = q.find((o) => o.tmp === ref);
      q = q.filter((o) => o.tmp !== ref && o.d.item !== ref && o.d.uid !== ref && o.d.previous_uid !== ref);
      q = [...q.filter((o) => o.nach !== ref), ...q.filter((o) => o.nach === ref).map((o) => ({ ...o, nach: x.nach }))];
      q = q.map((o) => (o.aus && o.aus.u === ref ? { ...o, aus: alt.aus } : o));
      schreib(QK, q); melden(); return true;
    }
    const op = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, s, d, t: Date.now() };
    if (dom !== 'todo') op.dom = dom;
    if (x.ws) op.ws = 1;
    if (x.e) op.e = x.e;
    if (x.oben) op.oben = 1;
    if (x.still) op.still = 1; // nur mitgeändert: ohne Marke (markiert)
    if (dom === 'todo' && !x.ws && s === 'add_item') op.tmp = x.tmp || `off-${op.id}`;
    if (x.v) op.v = x.v; // schon einmal gesendet, vielleicht angekommen (siehe leeren)
    if (x.aus) op.aus = x.aus; // umgezogen: aus welcher Liste (e) und welcher Eintrag (u)
    if (x.nach) op.nach = x.nach; // erst senden, wenn der Eintrag mit dieser vorläufigen uid angekommen ist
    // Stand vor der Änderung merken: beim Abgleich wird nur übertragen, was sich gegenüber diesem Stand geändert hat
    if (dom === 'todo' && s === 'update_item' && 'description' in d) {
      const it = sicht(d.entity_id).find((y) => y.uid === d.item || y.summary === d.item);
      if (it) op.b = it.description || '';
    }
    q.push(op);
    if (!schreib(QK, q)) { api.hinweis('Speicher voll, Änderung nicht gespeichert', 10000); return false; }
    melden(); return true;
  }
  // Nimmt HA Änderungen schon an? Beim Hochfahren steht die Verbindung, bevor die Listen geladen sind.
  const haBereit = async () => { const c = await hass.callWS({ type: 'get_config' }); return !c || !c.state || c.state === 'RUNNING'; };
  // Dasselbe nach dem Stand der Oberfläche, ohne Nachfrage (Aufrufe an noch fehlende Listen gehen in HA still ins Leere)
  const startet = (h) => !!(h && h.config && h.config.state && h.config.state !== 'RUNNING');
  // Später noch einmal: nach 3 s, dann in größeren Abständen, höchstens 1 min
  const spaeter = () => { clearTimeout(nochmal); nochmal = setTimeout(leeren, Math.min(60000, 3000 * 2 ** Math.min(versuche, 5))); versuche++; };
  // Mehrere offene Fenster teilen sich die Warteschlange: Nur eines sendet, die anderen warten so lange (sonst käme ein
  // neuer Eintrag doppelt an). Web Locks gibt es nur über https; ohne sie sendet jedes Fenster für sich.
  const allein = (f) => (navigator.locks ? navigator.locks.request(QK, f) : f());
  // Fürs Protokoll der Aufgabe (history.py): Was hier länger als 1 min gewartet hat, wurde früher geändert, als HA es
  // erfährt. Eine Integration vor 0.31 kennt den Befehl nicht, dann gilt dort die Zeit der Übertragung.
  const zeitpunkt = async (op, ent, item) => {
    const cfg = lies(CK, {});
    if (Date.now() - op.t < 60000 || [cfg.einkauf, ...(cfg.haeuser || [])].includes(ent)) return;
    await hass.callWS({ type: 'todo_app/changed_at', entity_id: ent, item, at: new Date(op.t).toISOString() }).catch(() => {});
  };
  // Warteschlange der Reihe nach an HA schicken. Eine Änderung fällt nur heraus, wenn sie angekommen ist oder nie mehr
  // ankommen kann (Eintrag inzwischen gelöscht, von HA als ungültig abgelehnt). Bei jedem anderen Fehler (HA startet
  // noch, Liste nicht geladen, Speichern in HA gescheitert) bleibt sie stehen und wird später noch einmal versucht.
  async function leeren() {
    if (leert || huelle() || !verbunden() || !queue().length) { zeigen(); return; }
    leert = true; clearTimeout(nochmal); zeigen();
    const liste = async (ent) => { const r = await hass.callWS({ type: 'todo/item/list', entity_id: ent }); return (r && r.items) || []; };
    const merke = (op, teil) => schreib(QK, queue().map((o) => (gleichOp(o, op) ? { ...o, ...teil } : o)));
    const fort = async (ent, uid) => {
      const st = hass.states && hass.states[ent]; if (!st || st.state === 'unavailable') return false;
      try { return !(await liste(ent)).some((i) => i.uid === uid); } catch (e) { return false; }
    };
    let warten = false;
    try {
      await allein(async () => {
        if (!(await haBereit())) warten = true;
        while (!warten && verbunden()) {
          const q = queue(); if (!q.length) break;
          const op = q[0]; const ent = opEnt(op); const d = { ...op.d };
          const uids = lies(UK, {}); const fremd = (k) => typeof k === 'string' && k.startsWith('off-') && !uids[k];
          const echt = (k) => uids[k] || k;
          let weg = '';
          // Bezug auf einen offline angelegten Eintrag, den es nie gab: nichts mehr zu tun
          if ([].concat(op.ws ? [d.uid, d.previous_uid] : d.item).some(fremd) || (op.nach && !uids[op.nach])) weg = 'fehlt';
          else {
            try {
              // Fehlt die Liste (noch), scheitert schon das Lesen. HA selbst meldet bei fehlenden Listen keinen Fehler.
              const da = ent ? await liste(ent) : [];
              const st = ent && hass.states && hass.states[ent];
              if (!da.length && st && st.state === 'unavailable') throw new Error('unavailable');
              const gibt = (k) => da.some((i) => i.uid === k || i.summary === k);
              if (op.ws) {
                d.uid = echt(d.uid); if (d.previous_uid) d.previous_uid = echt(d.previous_uid);
                if (!gibt(d.uid) || (d.previous_uid && !gibt(d.previous_uid))) weg = 'fehlt';
                else await hass.callWS({ type: op.s, ...d });
              } else if (!op.dom && op.s === 'add_item') {
                // Neue uid merken, damit spätere Änderungen an diesem Eintrag ihn finden
                const cfg = lies(CK, {}); let it = angekommen(op, da);
                if (!it) {
                  // Umzug, aber der Eintrag ist in der alten Liste schon weg: Jemand hat ihn gelöscht oder selbst verschoben.
                  // Nur wenn sich die alte Liste sicher lesen lässt, sonst lieber senden als verlieren.
                  if (op.aus && !fremd(op.aus.u) && !op.v && await fort(op.aus.e, echt(op.aus.u))) { schreib(QK, queue().filter((o) => !gleichOp(o, op))); continue; }
                  // Inzwischen gelöscht oder weiter umgezogen (einreihen): nicht mehr senden
                  if (!queue().some((o) => gleichOp(o, op))) continue;
                  const vor = da.map((i) => i.uid); merke(op, { v: vor }); await zeitpunkt(op, ent, d.item);
                  await hass.callService('todo', 'add_item', d);
                  const n = neu(await liste(ent), vor);
                  it = n.find((i) => i.summary === d.item) || (n.length === 1 ? n[0] : null);
                }
                // Im Einkauf nicht zu finden heißt: angekommen, aber gleich zusammengelegt. Was darauf wartet (nach), darf los
                const uid = it ? it.uid : [cfg.einkauf, ...(cfg.haeuser || [])].includes(ent) ? op.tmp : '';
                if (uid && op.tmp) {
                  schreib(UK, { ...lies(UK, {}), [op.tmp]: uid });
                  // Schon gelöscht, die Frist für „Rückgängig“ läuft noch: gilt jetzt für den Eintrag in Home Assistant
                  if (lies(LK, []).some((x) => x.u.includes(op.tmp))) schreib(LK, lies(LK, []).map((x) => ({ ...x, u: x.u.map((u) => (u === op.tmp ? uid : u)) })));
                }
                if (it && op.oben) await hass.callWS({ type: 'todo/item/move', entity_id: ent, uid: it.uid }).catch(() => {});
              } else {
                if (Array.isArray(d.item)) { d.item = d.item.map(echt).filter(gibt); if (!d.item.length) weg = 'fehlt'; } else if (d.item !== undefined) { d.item = echt(d.item); if (!gibt(d.item)) weg = 'fehlt'; }
                if (!op.dom && op.s === 'update_item' && 'description' in d && op.b !== undefined) {
                  const jetzt = da.find((i) => i.uid === d.item || i.summary === d.item);
                  if (jetzt) d.description = fueMetaMischen(op.b, d.description, jetzt.description || '');
                }
                if (!weg && !op.dom && op.s === 'update_item') await zeitpunkt(op, ent, d.item);
                if (!weg) await hass.callService(op.dom || 'todo', op.s, d);
              }
            } catch (e) {
              if (!verbunden()) break;
              // Endgültig: HA lehnt den Aufruf als ungültig ab, oder es klappt auch nach einem Tag nicht
              if ((e && ['invalid_format', 'not_supported'].includes(e.code)) || (versuche >= 5 && Date.now() - op.t > 86400000)) weg = 'abgelehnt';
              else { warten = true; break; }
            }
          }
          if (weg === 'abgelehnt') api.hinweis('Eine Änderung wurde von Home Assistant abgelehnt', 10000);
          else if (!weg) versuche = 0;
          schreib(QK, queue().filter((o) => !gleichOp(o, op)));
        }
        if (!queue().length) { schreib(UK, {}); versuche = 0; }
      });
    } catch (e) { warten = true; } finally {
      leert = false; melden();
      if (warten && verbunden()) spaeter();
    }
  }
  function anmelden(h) {
    werPruefen(h); hass = h; aktiv = true;
    const c = h && h.connection;
    if (c && !verb.has(c)) {
      verb.add(c);
      c.addEventListener('ready', () => setTimeout(leeren, 500));
      ['ready', 'disconnected'].forEach((t) => c.addEventListener(t, () => window.dispatchEvent(new CustomEvent('fue-netz'))));
      // HA lehnt die Anmeldung ab (Sitzung von einem anderen Gerät beendet): gemerkten Stand löschen. Wartende
      // Änderungen bleiben, bis sich derselbe Nutzer wieder anmeldet.
      c.addEventListener('reconnect-error', (_c, fehler) => { if (fehler === 2) vergessen(false); });
    }
    if (queue().length) setTimeout(leeren, 300); else zeigen();
    if (!wegUhr && lies(LK, []).length) wegUhr = setTimeout(wegEndgueltig, 1000);
  }
  // Abbild der Teile von hass, die die Karten brauchen; ohne Standorte o. Ä. der Personen
  let abbildText = ''; let abbildZeit = 0; let abbildUhr = null;
  function abbild(h) {
    if (huelle() || !h || !h.states || !h.entities || !h.user || !(h.connection && h.connection.connected)) return;
    werPruefen(h); hass = h;
    const jetzt = Date.now();
    if (jetzt - abbildZeit < 10000) { clearTimeout(abbildUhr); abbildUhr = setTimeout(() => abbild(h), 10000 - (jetzt - abbildZeit) + 50); return; }
    abbildZeit = jetzt;
    const entities = {}; const states = {};
    Object.values(h.entities).forEach((e) => { if (e.platform === 'todo_app') entities[e.entity_id] = { entity_id: e.entity_id, platform: e.platform, translation_key: e.translation_key }; });
    const nur = (a, keys) => Object.fromEntries(keys.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]));
    Object.entries(h.states).forEach(([id, s]) => {
      let a = null;
      if (entities[id]) a = s.attributes;
      else if (id.startsWith('person.')) a = nur(s.attributes, ['friendly_name', 'user_id', 'entity_picture']);
      else if (id.startsWith('todo.')) a = nur(s.attributes, ['friendly_name', 'supported_features', 'icon']);
      if (a) states[id] = { entity_id: id, state: s.state, attributes: a, last_changed: s.last_changed, last_updated: s.last_updated };
    });
    const t = h.selectedTheme;
    const abb = { user: { id: h.user.id, name: h.user.name, is_admin: h.user.is_admin, is_owner: h.user.is_owner }, language: h.language,
      dunkel: t && typeof t.dark === 'boolean' ? t.dark : null, dark: !!(h.themes && h.themes.darkMode), entities, states };
    const text = JSON.stringify(abb);
    if (text === abbildText) return;
    abbildText = text; schreib(HK, { ...abb, t: jetzt });
  }
  window.addEventListener('online', () => setTimeout(leeren, 1500));
  window.addEventListener('offline', () => zeigen());
  window.addEventListener('fue-netz', () => zeigen());
  // In den Hintergrund und zurück: Hinweis ausblenden bzw. die Frist neu starten (siehe zeigen)
  document.addEventListener('visibilitychange', () => { zeigen(); if (document.visibilityState === 'hidden' && lies(LK, []).length) wegEndgueltig(true); });
  if (!huelle()) window.addEventListener('storage', (e) => { if (e.key === LK) melden(); });
  // In der App ohne HA: was die eingebettete HA-Seite im Hintergrund abgleicht, sofort hier anzeigen
  if (huelle()) window.addEventListener('storage', (e) => { if ([QK, IK, LK].includes(e.key)) melden(); });
  // Umgekehrt: Diese Seite liegt noch hinter den Karten der Hülle, dort kam etwas dazu: gleich abgleichen, nicht erst auf
  // Nachfrage. Nur mit Web Locks, sonst könnten zwei offene Fenster dasselbe senden.
  else if (window.parent !== window && navigator.locks) window.addEventListener('storage', (e) => { if (e.key === QK && queue().length) leeren(); });
  // Die App fragt nach, ob diese (eingebettete) Seite schon live ist. Wartet noch etwas (in den Karten der Hülle
  // eingegeben, während diese Seite schon verbunden war), gleich abgleichen; leeren meldet den Stand in jedem Fall.
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.fueFrage) leeren(); });
  const api = {
    anmelden, sicht, leeren, verbunden, netz, verbindung, wechseln, kurz, abbild,
    wartend: () => queue().length > 0,
    speichern(ent, items) {
      if (huelle()) return;
      roh[ent] = items;
      const alle = lies(IK, {}); alle[ent] = { items, t: Date.now() }; schreib(IK, alle);
    },
    // Wann der Wagen zuletzt offline ausgeblendet wurde (ms), bis der Abgleich es an HA weitergibt
    alt(ent, ms) { const e = lies(IK, {})[ent]; return !e || !e.t || Date.now() - e.t > ms; },
    wagen() { return Math.max(0, ...queue().filter((o) => o.dom === 'todo_app' && o.s === 'hide_cart').map((o) => o.t)); },
    // Kurze Meldung: unten in der Seite (FueListen, Ereignis fue-hinweis), ohne sie in der Pille des Netz-Hinweises
    hinweis(text, ms = 3500) {
      hinweisZiel = !window.dispatchEvent(new CustomEvent('fue-hinweis', { detail: { text, ms }, cancelable: true }));
      hinweisText = text; hinweisBis = Date.now() + ms; zeigen(); setTimeout(zeigen, ms + 100);
    },
    konfig(teil) { schreib(CK, { ...lies(CK, {}), ...teil }); },
    svc(h, d, s, data, x = {}) {
      if (h) anmelden(h);
      // Steuerzeichen (etwa aus einem PDF kopiert) schreibt ein älteres HA in die Datei der Liste und kann sie dann nicht mehr lesen
      if (d === 'todo') data = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === 'string' ? v.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\x85\u2028\u2029]+/g, ' ') : v]));
      const puffer = (d === 'todo' && ['add_item', 'update_item', 'remove_item'].includes(s)) || (d === 'todo_app' && ['update_shopping_item', 'hide_cart'].includes(s));
      if (!puffer) {
        // Einstellungen (Läden u. Ä.) gehen nur mit Verbindung; Hintergrundaufrufe (Eingang abrufen, kauft gerade ein) still
        if (!verbunden() && d === 'todo_app' && !['shopping_started', 'fetch_inbox'].includes(s)) { this.hinweis('Offline nicht möglich'); return Promise.reject(new Error('offline')); }
        return h.callService(d, s, data);
      }
      const merken = () => (einreihen(s, data, extra) ? undefined : Promise.reject(new Error('voll')));
      const extra = { dom: d, oben: x.oben, still: x.still, e: d === 'todo_app' ? data.list || lies(CK, {}).einkauf : undefined };
      if (verbunden() && !startet(h) && !queue().length) {
        // Steht die Verbindung, aber HA startet noch: warten lassen wie ohne Verbindung
        const v = d === 'todo' && s === 'add_item' ? davor(data.entity_id) : undefined;
        return h.callService(d, s, data).catch(async (e) => {
          if (verbunden() && await haBereit().catch(() => false)) throw e;
          extra.v = v; const r = merken(); spaeter(); return r;
        });
      }
      const r = merken(); leeren(); return Promise.resolve(r);
    },
    /** Einträge löschen, eine kurze Zeit noch zurückzuholen: gibt die Funktion dafür zurück */
    loeschen(h, ent, uids) {
      if (h) anmelden(h);
      const da = sicht(ent).filter((i) => uids.includes(i.uid)); const t = Date.now() + Math.random();
      const eintrag = { e: ent, u: uids, o: da.filter((i) => i.status === 'needs_action').length, t };
      if (!uids.length) return () => {};
      if (!schreib(LK, [...lies(LK, []), eintrag])) { this.svc(h, 'todo', 'remove_item', { entity_id: ent, item: uids }).catch(() => {}); return () => {}; }
      clearTimeout(wegUhr); wegUhr = setTimeout(wegEndgueltig, WEG_FRIST); melden();
      return () => { schreib(LK, lies(LK, []).filter((x) => !(x.e === ent && x.t === t && !x.l))); melden(); };
    },
    /** offene Einträge, die Home Assistant noch zählt, obwohl sie hier schon gelöscht sind */
    zaehltNoch: (ent) => weggelegt(ent).reduce((n, x) => n + (x.o || 0), 0),
    // Eintrag in eine andere Liste umziehen: Der alte wird erst gelöscht, wenn der neue angekommen ist, auch wenn beides
    // wartet. HA legt neue Einträge immer offen an, ein erledigter geht darum immer über die Warteschlange: nur sie kennt
    // die uid des neuen Eintrags.
    umzug(h, von, uid, nach, data, erledigt = false) {
      if (h) anmelden(h);
      // Fehlt die andere Liste gerade, nimmt HA den Eintrag ohne Fehler an und legt nichts an: dann warten
      const st = h.states && h.states[nach]; const da = !!st && st.state !== 'unavailable';
      if (!erledigt && da && verbunden() && !startet(h) && !queue().length) {
        const v = davor(nach);
        return h.callService('todo', 'add_item', { entity_id: nach, ...data }).then(() => this.svc(h, 'todo', 'remove_item', { entity_id: von, item: uid }), async (e) => {
          if (verbunden() && await haBereit().catch(() => false)) throw e;
          const r = this._umzugWartet(von, uid, nach, data, false, v); spaeter(); return r;
        });
      }
      const r = this._umzugWartet(von, uid, nach, data, erledigt); leeren(); return r;
    },
    _umzugWartet(von, uid, nach, data, erledigt, v) {
      const tmp = `off-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      const ok = einreihen('add_item', { entity_id: nach, ...data }, { tmp, v, aus: { e: von, u: uid } }) && (!erledigt || einreihen('update_item', { entity_id: nach, item: tmp, status: 'completed' }))
        && einreihen('remove_item', { entity_id: von, item: uid }, { nach: tmp });
      return ok ? Promise.resolve() : Promise.reject(new Error('voll'));
    },
    // Websocket-Befehl, der offline warten darf (Reihenfolge: todo/item/move)
    ws(h, msg) {
      if (h) anmelden(h);
      const { type, ...d } = msg;
      if (verbunden() && !startet(h) && !queue().length) return h.callWS(msg).catch(async (e) => { if (verbunden() && await haBereit().catch(() => false)) throw e; einreihen(type, d, { ws: 1 }); spaeter(); return null; });
      einreihen(type, d, { ws: 1 }); leeren(); return Promise.resolve(null);
    },
  };
  return api;
})();
