// Protokoll einer Aufgabe: im Detailblatt unten an „Erstellt …“ aufzuklappen. Die Einträge führt die Integration
// (history.py) und schickt sie erst beim Aufklappen. Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
const FUE_AG_PROT_CSS = `
  .dfuss .pauf{display:flex;align-items:center;gap:4px;min-height:40px;margin-left:-6px;padding:0 10px 0 6px;border:none;border-radius:20px;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left;--mdc-icon-size:20px}
  .dfuss .pauf ha-icon{flex:none;transition:transform .2s}
  .dfuss .pauf[aria-expanded=true] ha-icon{transform:rotate(180deg)}
  @media (prefers-reduced-motion: reduce){.dfuss .pauf ha-icon{transition:none}}
  .prot{padding:2px 0 8px}
  .prot .ptag{font-size:12px;font-weight:600;color:var(--m-onv);margin:12px 0 6px}
  .prot .ptag:first-child{margin-top:4px}
  .prot .pz{display:flex;gap:10px;padding:6px 0;font-size:14px;line-height:20px;color:var(--m-on)}
  .prot .pz > .av{flex:none;width:28px;height:28px;font-size:13px;margin:0}
  .prot .pz > .av.haus{background:var(--m-sfh);color:var(--m-onv)}
  .prot .pt{flex:1;min-width:0;padding-top:4px;overflow-wrap:anywhere}
  .prot .pt b{font-weight:600}
  .prot .pt small{display:block;font-size:12px;line-height:16px;color:var(--m-onv);margin-top:2px}
  .prot time{flex:none;padding-top:4px;font-size:12px;line-height:20px;color:var(--m-onv);font-variant-numeric:tabular-nums}
  .prot .phin{font-size:13px;line-height:18px;color:var(--m-onv);margin:4px 0 8px}
  .prot .pmehr{height:40px;padding:0 12px;margin:4px 0 0 26px;border:none;border-radius:20px;background:none;color:var(--m-p);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
`;
const FUE_PROT_ZEIGEN = 6; // so viele Einträge zuerst, der Rest mit „Alle … anzeigen“
// Was die Integration ohne vorher und nachher nennt
const FUE_PROT_TEXT = {
  new: 'hat die Aufgabe erstellt', done: 'hat die Aufgabe erledigt', open: 'hat die Aufgabe wieder geöffnet', title: 'hat den Titel geändert',
  note: 'hat die Notiz geändert', wait: 'hat geändert, worauf die Aufgabe wartet', move: 'hat die Aufgabe verschoben', step_name: 'hat einen Schritt umbenannt',
  day_add: 'hat die Aufgabe in Mein Tag gelegt', day_del: 'hat die Aufgabe aus Mein Tag genommen',
};
// Vorher nichts, geändert, danach nichts
const FUE_PROT_WERT = {
  due: ['hat eine Fälligkeit gesetzt', 'hat die Fälligkeit geändert', 'hat die Fälligkeit entfernt'],
  remind: ['hat eine Erinnerung gesetzt', 'hat die Erinnerung geändert', 'hat die Erinnerung entfernt'],
  repeat: ['hat eine Wiederholung eingestellt', 'hat die Wiederholung geändert', 'hat die Wiederholung beendet'],
  prio: ['hat eine Priorität gesetzt', 'hat die Priorität geändert', 'hat die Priorität entfernt'],
  for: ['hat die Aufgabe zugeteilt', 'hat die Aufgabe weitergegeben', 'hat die Zuteilung aufgehoben'],
};
// Einer, mehrere
const FUE_PROT_NAMEN = {
  step_add: ['hat einen Schritt hinzugefügt', (n) => `hat ${n} Schritte hinzugefügt`], step_del: ['hat einen Schritt gelöscht', (n) => `hat ${n} Schritte gelöscht`],
  step_done: ['hat einen Schritt abgehakt', (n) => `hat ${n} Schritte abgehakt`], step_open: ['hat einen Schritt wieder geöffnet', (n) => `hat ${n} Schritte wieder geöffnet`],
  file_add: ['hat eine Datei hinzugefügt', (n) => `hat ${n} Dateien hinzugefügt`], file_del: ['hat eine Datei entfernt', (n) => `hat ${n} Dateien entfernt`],
};
const FUE_AG_PROT = {
  /** { knopf, zu() }: Fußzeile „Erstellt …“ zum Aufklappen. akt() liefert die Aufgabe, vor(el) setzt das Protokoll ins Blatt.
   *  neu(text) nach jeder Änderung der Aufgabe: Text der Fußzeile, ein offenes Protokoll lädt nach. */
  _protokollFuss(akt, vor) {
    const kann = !!(fueApp(this._hass) || { a: {} }).a.log;
    const knopf = document.createElement(kann ? 'button' : 'span'); const text = fueText('span', '', ''); knopf.append(text);
    let el = null; let stand = '';
    const jetzt = () => { const x = akt(); return JSON.stringify([x.e, x.it.uid, x.it.summary, x.it.status, x.m]); };
    const laden = async () => {
      stand = jetzt(); const x = akt(); let log = []; let hinweis = '';
      if (!x.it.uid.startsWith('off-')) {
        const h = fueOffline.netz();
        if (!h) hinweis = 'Das ganze Protokoll gibt es nur mit Verbindung zu Home Assistant';
        else try { log = (await h.callWS({ type: 'todo_app/log', entity_id: x.e, item: x.it.uid })).log; } catch (e) { hinweis = 'Das Protokoll ließ sich nicht laden'; }
      }
      if (el) this._protokollMalen(el, this._protokollGanz(log, akt()), hinweis);
    };
    if (kann) {
      knopf.type = 'button'; knopf.className = 'pauf'; knopf.setAttribute('aria-expanded', 'false'); knopf.append(fueSym('mdi:chevron-down', 20));
      knopf.addEventListener('click', () => {
        fueHaptik('light');
        if (el) { el.remove(); el = null; } else {
          el = document.createElement('div'); el.className = 'prot'; vor(el);
          laden().then(() => { if (el) knopf.parentNode.scrollIntoView({ block: 'start', behavior: fueRuhig() ? 'auto' : 'smooth' }); });
        }
        knopf.setAttribute('aria-expanded', String(!!el));
      });
    }
    return { knopf, neu: (t) => { text.textContent = t || (kann ? 'Protokoll' : ''); if (el && jetzt() !== stand) laden(); } };
  },
  /** Aufgaben von vor dem Protokoll (0.31): Anlegen und Erledigen stehen in der Aufgabe selbst */
  _protokollGanz(log, x) {
    const l = [...log]; const { m } = x; const gibt = (...a) => l.some((e) => a.includes(e.a));
    if (x.it.status === 'completed' && m.xt && !gibt('done')) l.push({ t: m.xt, w: m.x || '', a: 'done' });
    if (m.c && !gibt('new', 'next')) l.push({ t: m.c, w: ['alexa', 'google', 'ha'].includes(m.q) ? m.q : m.cp || '', a: m.rv ? 'next' : 'new' });
    const z = (e) => new Date(e.t).getTime() || 0;
    return l.sort((a, b) => z(b) - z(a));
  },
  _protokollWer(w) {
    if (w.startsWith('person.')) { const st = this._hass.states[w]; return [((st && st.attributes.friendly_name) || w.slice(7)).split(' ')[0], this._avatar(w)]; }
    if (w.startsWith('h.')) { const n = w.slice(2); return [n, (this._hh() || []).some((h) => h.name === n) ? fueKreis('mdi:home-outline') : this._avatar(w)]; }
    if (w === 'alexa' || w === 'google') return [w === 'alexa' ? 'Alexa' : 'Google', fueKreis('mdi:microphone-outline')];
    if (w === 'ha') return ['Home Assistant', fueKreis('mdi:robot-outline')];
    return [w.slice(2) || 'Jemand', fueKreis('mdi:account-outline')];
  },
  /** [Satz nach dem Namen, Zeile darunter] */
  _protokollSatz(e) {
    const v = Array.isArray(e.v) ? e.v : [];
    if (FUE_PROT_NAMEN[e.a]) return [v.length > 1 ? FUE_PROT_NAMEN[e.a][1](v.length) : FUE_PROT_NAMEN[e.a][0], v.join(', ')];
    if (FUE_PROT_WERT[e.a]) {
      const tag = (s) => { const d = new Date(s.length === 10 ? `${s}T00:00:00` : s); return Number.isNaN(d.getTime()) ? s : d.toLocaleString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}), ...(s.length > 10 ? { hour: '2-digit', minute: '2-digit' } : {}) }); };
      const zeig = { due: tag, remind: tag, repeat: (r) => fueT(fueWdhText(r)), prio: (n) => fueT((FUE_PRIO[n] || [''])[0]), for: (p) => this._protokollWer(p)[0] }[e.a];
      const [a, b] = v.map((w) => (w ? zeig(w) : ''));
      if (e.a === 'for' && v[1] && v[1] === e.w) return ['hat die Aufgabe übernommen', ''];
      return [FUE_PROT_WERT[e.a][!v[0] ? 0 : v[1] ? 1 : 2], [a, b].filter(Boolean).join(' → ')];
    }
    if (e.a === 'title' || e.a === 'step_name') return [FUE_PROT_TEXT[e.a], v.map((s) => (fueDe() ? `„${s}“` : `"${s}"`)).join(' → ')];
    if (e.a === 'move') return [FUE_PROT_TEXT.move, `${fueListeT(v[0] || 'Aufgaben')} → ${fueListeT(v[1] || 'Aufgaben')}${v[2] ? (fueDe() ? ' (geteilt)' : ' (shared)') : ''}`];
    return [FUE_PROT_TEXT[e.a] || 'hat die Aufgabe geändert', '']; // eine neuere Integration kann mehr
  },
  _protokollMalen(el, liste, hinweis) {
    const alle = !!el._alle; let tag = ''; el.replaceChildren();
    if (hinweis) el.appendChild(fueText('div', 'phin', hinweis));
    const heute = new Date(); const gestern = new Date(heute); gestern.setDate(gestern.getDate() - 1);
    const uhr = (t) => t.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' });
    const name = (t) => (t.toDateString() === heute.toDateString() ? 'Heute' : t.toDateString() === gestern.toDateString() ? 'Gestern'
      : t.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'short', ...(t.getFullYear() !== heute.getFullYear() ? { year: 'numeric' } : {}) }));
    (alle ? liste : liste.slice(0, FUE_PROT_ZEIGEN)).forEach((e) => {
      const t = new Date(e.t); if (Number.isNaN(t.getTime())) return;
      if (name(t) !== tag) { tag = name(t); el.appendChild(fueText('div', 'ptag', tag)); }
      const z = document.createElement('div'); z.className = 'pz'; const pt = document.createElement('div'); pt.className = 'pt';
      let bild;
      if (e.a === 'next') { bild = fueKreis('mdi:repeat'); pt.append('Nächste Aufgabe der Reihe angelegt'); } else {
        const [wer, b] = this._protokollWer(e.w || ''); const [satz, klein] = this._protokollSatz(e); bild = b;
        pt.append(fueText('b', '', wer), document.createTextNode(` ${satz}`)); if (klein) pt.appendChild(fueText('small', '', klein));
        if (e.s) { const s = new Date(e.s); pt.appendChild(fueText('small', '', `Offline geändert, übertragen ${name(s) === name(t) ? uhr(s) : `${fueT(name(s))}, ${uhr(s)}`}`)); }
      }
      z.append(bild, pt, fueText('time', '', uhr(t))); el.appendChild(z);
    });
    if (!alle && liste.length > FUE_PROT_ZEIGEN) {
      const b = fueText('button', 'pmehr', `Alle ${liste.length} anzeigen`); b.type = 'button';
      b.addEventListener('click', () => { fueHaptik('light'); el._alle = true; this._protokollMalen(el, liste, hinweis); }); el.appendChild(b);
    }
  },
};
