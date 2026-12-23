// „Das ist neu“: Blatt mit den Neuerungen (am Handy von unten, am PC in der Mitte). Kommt nach einem größeren Update von
// selbst, einmal je Person (gemerkt in den Nutzerdaten von Home Assistant), und lässt sich über das Profilbild immer öffnen.
// Texte für Leute, die sich nicht für Technik interessieren: nur, was man beim Benutzen merkt, in ganzen Sätzen.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
/** Nächste größere Version: v und seit ändern, gross und punkte neu schreiben, die bisherigen Punkte kurz in FUE_NEU_FRUEHER.
 *  seit = Tag, an dem sie erscheint: Nur wer davor schon Aufgaben hatte, bekommt das Blatt von selbst (nicht nach einer
 *  Neuinstallation). Ohne neues v kommt es bei einem Update nicht wieder. Bär = [Titel, Variante] aus FUE_TB. */
const FUE_NEU = {
  v: '0.24', seit: '2026-12-24',
  gross: ['Listen mit einem anderen Haushalt teilen', 'Zum Beispiel mit deinen Eltern, wenn sie auch TodoBear haben. Die Einladung schickst du per WhatsApp oder SMS.'],
  punkte: [
    [['einkauf', 0], 'Einkaufen', 'Geht jemand einkaufen, bekommen die anderen eine Nachricht und antworten, was noch fehlt.'],
    [['fleiss', 1], 'Aufgaben', 'Erinnerungen verschiebst du gleich in der Nachricht. Fotos und Dateien hängst du an die Aufgabe.'],
    [['einkauf', 2], 'Zu Hause teilen', 'Eine Liste kannst du jetzt auch später noch teilen. Alles darin kommt mit.'],
    [['tempo', 1], 'Auch ohne Netz', 'Im Supermarkt ohne Empfang hast du jetzt die ganze App dabei.'],
    [['fleiss', 0], 'Bären des Monats', 'Wer war am fleißigsten? Am 1. kommen die Gewinner als Nachricht mit Bild.'],
    [['fleiss', 2], 'Neues Aussehen', 'Alles ist runder und ruhiger. Den Balken in „Mein Tag“ schiebt manchmal ein Bär mit an.'],
  ],
};
/** Vergangene Versionen, neueste zuerst: Version, Tag, Titel, Text */
const FUE_NEU_FRUEHER = [
  ['0.23', '2026-12-23', 'Nachricht bei geteilten Listen', 'Teilt jemand eine Liste mit dir, bekommst du eine Nachricht. Das Teilen lässt sich auch wieder beenden.'],
  ['0.22', '2026-12-23', 'Listen sortieren', 'Nach Fälligkeit, nach offenen Unteraufgaben oder nach dem, was am längsten liegt.'],
  ['0.21', '2026-12-23', 'Listen später teilen', 'Auch eine volle Liste kannst du noch mit anderen teilen.'],
  ['0.20', '2026-12-22', 'Bären des Monats', 'Dazu stehen deine Läden besser im Blick, Artikel ziehst du in die richtige Abteilung, und für Listen gibt es 242 Symbole.'],
  ['0.19', '2026-12-22', 'Schneller unterwegs', 'Listen öffnen sich spürbar schneller. Dauert der Start einmal länger, hakt ein Bär solange Aufgaben ab.'],
  ['0.17', '2026-12-22', 'Mehreres auf einmal', 'Wähle mehrere Aufgaben oder Artikel aus und erledige, verschiebe oder lösche sie zusammen.'],
  ['0.16', '2026-12-22', 'Dateien an Aufgaben', 'Häng Fotos und Dokumente an. Die Suche findet sie über ihren Namen.'],
  ['0.15', '2026-12-21', 'Sofort da', 'Beim Öffnen stehen deine Listen gleich da, und Zeilen gleiten, statt zu springen.'],
  ['0.13', '2026-12-20', 'Statistik', 'Sieh nach, was du geschafft hast und was du vor dir herschiebst.'],
  ['0.12', '2026-12-20', 'Notizen wie im Textprogramm', 'Mit fetter Schrift, Checklisten, Links und Vollbild.'],
  ['0.11', '2026-12-19', '„Mein Tag“ bewegt sich', 'Der Balken wächst mit jedem Haken, und manchmal hilft ein Bär mit.'],
  ['0.10', '2026-12-19', 'Neues Aussehen', 'Runder, ruhiger und in den Farben deines Home Assistant.'],
  ['0.9', '2026-12-18', 'Die ganze App ohne Netz', 'Auch ohne Empfang kannst du fast alles machen. Abgeglichen wird, sobald du wieder online bist.'],
  ['0.8', '2026-12-18', 'Vorschläge beim Einkaufen', 'Die Liste zeigt, was ihr oft kauft und was wohl wieder dran ist.'],
  ['0.7', '2026-12-18', 'Wer kauft gerade ein?', 'Geht jemand einkaufen, bekommen die anderen eine Nachricht. Erinnerungen lassen sich verschieben.'],
];
const FUE_NEU_MERK = 'fue-neuerungen';
const FUE_NEU_CSS = `
  /* über den Bären-Szenen (60) */
  .wahl-s.nus{z-index:61}
  .nu{position:fixed;z-index:62;scroll-padding-bottom:84px;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;background:var(--m-sfc);color:var(--m-on);box-shadow:var(--m-schatten);outline:none;--nu-e:#5b3524;--nu-f:#574500;--nu-t:#2a4674}
  :host([hell]) .nu{--nu-e:#ffdbca;--nu-f:#ffe9b0;--nu-t:#d7e3ff}
  .nu::-webkit-scrollbar{display:none}
  .nu.unten{left:0;right:0;bottom:0;max-height:88%;border-radius:28px 28px 0 0;padding:0 16px;animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1)}
  .nu.mitte{inset:0;margin:auto;width:720px;max-width:calc(100% - 48px);height:fit-content;max-height:calc(100% - 48px);border-radius:28px;padding:26px 24px 0;animation:fue-m3-auf .22s cubic-bezier(.2,.9,.25,1)}
  .nu h2{margin:0;padding:4px 8px 14px;font-size:28px;line-height:34px;font-weight:800;letter-spacing:-.01em}
  .nu.mitte h2{padding:0 0 16px}
  .nug{background:var(--m-pc);color:var(--m-onpc);border-radius:24px;padding:16px 18px}
  .nug b{display:block;font-size:18px;line-height:23px;font-weight:700}
  .nug span{display:block;margin-top:6px;font-size:14px;line-height:20px}
  .nub{position:relative;width:230px;max-width:100%;height:64px;margin:0 auto 12px}
  .nub > svg{position:absolute;inset:0;width:100%;height:100%}
  .nub > div{position:absolute;left:72px;top:-4px;width:84px;height:68px}
  .nup{display:grid;gap:2px;margin-top:10px}
  .nu.mitte .nup{grid-template-columns:1fr 1fr;column-gap:16px}
  .nuz{display:flex;gap:14px;align-items:center;padding:8px 4px}
  .nuk{flex:none;width:60px;height:60px;box-sizing:border-box;padding:6px;border-radius:18px}
  .nuz b,.nuv b{display:block;font-size:16px;line-height:21px;font-weight:650}
  .nuz span,.nuv span{display:block;font-size:14px;line-height:19px;color:var(--m-onv)}
  .nuf{width:100%;min-height:52px;margin-top:10px;padding:0 16px;display:flex;align-items:center;gap:12px;border:none;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer;--mdc-icon-size:22px}
  .nuf span{flex:1}
  .nuf ha-icon{color:var(--m-onv)}
  .nuf ha-icon:last-child{transition:transform .2s}
  .nuf[aria-expanded="true"] ha-icon:last-child{transform:rotate(180deg)}
  .nua{margin:6px 0 0;padding:0 12px;scroll-margin-top:64px}
  .nua[hidden]{display:none}
  .nuv{padding:12px 4px;border-top:1px solid var(--m-olv)}
  .nuv:first-child{border-top:none}
  .nuv small{display:block;margin-bottom:2px;font-size:12px;line-height:16px;color:var(--m-onv)}
  .nuo{position:sticky;bottom:0;z-index:1;margin:0 -16px;padding:12px 16px calc(18px + env(safe-area-inset-bottom, 0px));background:linear-gradient(to top,var(--m-sfc) calc(100% - 12px),transparent)}
  .nu.mitte .nuo{margin:0 -24px;padding:16px 24px 22px;display:flex;justify-content:flex-end}
  .nuo button{width:100%;height:52px;border:none;border-radius:26px;background:var(--m-p);color:var(--m-onp);font:inherit;font-size:16px;font-weight:650;cursor:pointer}
  .nu.mitte .nuo button{width:auto;height:44px;padding:0 32px;font-size:14px}
  .nu[role]:focus-visible{outline:none}
  .nu button:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  .nu:not(.an) .tb *{animation-play-state:paused}
  .einst .en{width:100%;min-height:44px;margin-top:8px;padding:8px 0 0;display:flex;align-items:center;gap:10px;border:none;border-top:1px solid var(--m-olv);background:none;color:var(--m-on);font:inherit;font-size:14px;text-align:left;cursor:pointer;--mdc-icon-size:20px}
  .einst .en span{flex:1}
  .einst .en ha-icon{color:var(--m-onv)}
  .einst .en:focus-visible{outline:2px solid var(--m-p);outline-offset:2px;border-radius:8px}
  @media (prefers-reduced-motion: reduce){
    .nu.unten,.nu.mitte{animation:none}
    .nuf ha-icon:last-child{transition:none}
  }
`;
/** Sieht der Nutzer diese Seite gerade? In der App lädt sie erst verdeckt hinter dem gemerkten Stand (huelle-src/live.js). */
const fueZuSehen = () => {
  if (document.visibilityState !== 'visible') return false;
  try {
    const f = window.frameElement; if (!f) return true;
    const r = f.getBoundingClientRect(); return f.ownerDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === f;
  } catch (e) { return true; }
};
const FUE_AG_NEUERUNGEN = {
  /** Nach neuen Daten: Soll das Blatt von selbst kommen? Nur auf der Seite „To Do“ mit Verbindung, sonst wüsste Home Assistant nicht, wer es schon kennt. */
  _nuPruefen() {
    if (this._nuGeprueft || window.__fueHuelle || !this.hasAttribute('seite') || !fueOffline.verbunden()) return;
    if (fueMerk(FUE_NEU_MERK) === FUE_NEU.v) { this._nuGeprueft = true; return; }
    const seit = Date.parse(FUE_NEU.seit); const vorher = (geteilt) => (i) => Date.parse(this._meta(i, geteilt).c) < seit;
    if (!this._items.some(vorher(false)) && !this._gItems.some(vorher(true))) return;
    this._nuGeprueft = true;
    this._hass.callWS({ type: 'frontend/get_user_data', key: FUE_NEU_MERK }).then((r) => {
      if (r && r.value === FUE_NEU.v) fueMerk(FUE_NEU_MERK, FUE_NEU.v); else this._nuWarten();
    }).catch(() => { this._nuGeprueft = false; });
  },
  /** Auf einen ruhigen Moment warten: Seite zu sehen, nichts offen, seit 1,5 s keine Eingabe. Wer nach dem Öffnen eine
   *  Minute lang beschäftigt ist, sieht das Blatt erst beim nächsten Öffnen oder Zurückholen. */
  _nuWarten() {
    if (this._nuUhr) return;
    let da = 0; let ruhe = Date.now();
    const an = () => { ruhe = Date.now(); }; const arten = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'];
    arten.forEach((t) => window.addEventListener(t, an, { capture: true, passive: true }));
    const aus = () => { clearInterval(this._nuUhr); this._nuUhr = null; arten.forEach((t) => window.removeEventListener(t, an, { capture: true })); };
    this._nuUhr = setInterval(() => {
      if (!this.isConnected || this._nuOffen || fueMerk(FUE_NEU_MERK) === FUE_NEU.v) { aus(); if (!this.isConnected) this._nuGeprueft = false; return; }
      if (!fueZuSehen()) { da = 0; return; }
      const jetzt = Date.now(); if (!da) { da = jetzt; ruhe = jetzt; }
      if (jetzt - da > 60000 || jetzt - ruhe < 1500 || this._nuBelegt()) return;
      aus(); this._nuAuf();
    }, 300);
  },
  _nuBelegt() {
    let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return !this.wieFrisch() || this._drueber() || this._awOffen() || this._einstOffen || !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)));
  },
  _nuGesehen() {
    if (fueMerk(FUE_NEU_MERK) === FUE_NEU.v) return;
    fueMerk(FUE_NEU_MERK, FUE_NEU.v);
    if (fueOffline.verbunden()) this._hass.callWS({ type: 'frontend/set_user_data', key: FUE_NEU_MERK, value: FUE_NEU.v }).catch(() => {});
  },
  /** Zeile im Menü hinter dem Profilbild */
  _nuZeile() {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'en';
    b.append(fueSym('mdi:star-outline'), fueText('span', '', 'Neuerungen'), fueSym('mdi:chevron-right'));
    b.addEventListener('click', () => { this._einstOffen = false; this._menue.zu(); this._zeichnen(); this._nuAuf(); });
    return b;
  },
  _nuAuf() {
    this._nuZu();
    const handy = this.clientWidth <= 720; const baer = ([titel, i]) => FUE_TB.baeren[titel][i].svg;
    const sch = document.createElement('div'); sch.className = 'wahl-s nus';
    const box = document.createElement('div'); box.className = 'nu ' + (handy ? 'unten' : 'mitte'); box.tabIndex = -1;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Das ist neu');
    if (handy) box.appendChild(fueText('div', 'wgriff', ''));
    const gross = document.createElement('div'); gross.className = 'nug';
    const buehne = document.createElement('div'); buehne.className = 'nub';
    const haus = (x, c) => `<path d="M${x} 34L${x + 27} 11L${x + 54} 34V58a5 5 0 0 1-5 5H${x + 5}a5 5 0 0 1-5-5z" fill="${c}"/><rect x="${x + 19}" y="42" width="16" height="21" rx="3" fill="#7b4218"/>`;
    buehne.innerHTML = `<svg aria-hidden="true" viewBox="0 0 230 64">${haus(4, '#ffb78f')}${haus(172, '#ffd75e')}</svg><div>${baer(['tempo', 2])}</div>`;
    gross.append(buehne, fueText('b', '', FUE_NEU.gross[0]), fueText('span', '', FUE_NEU.gross[1]));
    const punkte = document.createElement('div'); punkte.className = 'nup';
    FUE_NEU.punkte.forEach(([b, titel, text]) => {
      const z = document.createElement('div'); z.className = 'nuz';
      const k = document.createElement('div'); k.className = 'nuk'; k.style.background = `var(--nu-${b[0][0]})`; k.innerHTML = baer(b);
      const t = document.createElement('div'); t.append(fueText('b', '', titel), fueText('span', '', text));
      z.append(k, t); punkte.appendChild(z);
    });
    // Vergangene Versionen, zugeklappt
    const auf = document.createElement('button'); auf.type = 'button'; auf.className = 'nuf'; auf.setAttribute('aria-expanded', 'false');
    auf.append(fueSym('mdi:history'), fueText('span', '', 'Entdecke die letzten Updates'), fueSym('mdi:chevron-down'));
    const alt = document.createElement('div'); alt.className = 'nua'; alt.hidden = true;
    FUE_NEU_FRUEHER.forEach(([v, tag, titel, text]) => {
      const z = document.createElement('div'); z.className = 'nuv';
      z.append(fueText('small', '', `${new Date(`${tag}T12:00:00`).toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long', year: 'numeric' })} · ${v}`), fueText('b', '', titel), fueText('span', '', text));
      alt.appendChild(z);
    });
    auf.addEventListener('click', () => {
      alt.hidden = !alt.hidden; auf.setAttribute('aria-expanded', String(!alt.hidden)); fueHaptik('light');
      if (!alt.hidden) alt.scrollIntoView({ block: 'start', behavior: fueRuhig() ? 'auto' : 'smooth' });
    });
    const fuss = document.createElement('div'); fuss.className = 'nuo';
    const ok = fueText('button', '', 'Alles klar'); ok.type = 'button'; ok.addEventListener('click', () => this._nuZu()); fuss.appendChild(ok);
    box.append(fueText('h2', '', 'Das ist neu'), gross, punkte, auf, alt, fuss);
    const esc = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); this._nuZu(); } };
    // Die Bären bewegen sich 5 s lang, wie in der Statistik
    let uhr = 0; if (!fueBaerAus() && !fueRuhig()) { box.classList.add('an'); uhr = setTimeout(() => box.classList.remove('an'), 5000); }
    this._nuOffen = () => { clearTimeout(uhr); document.removeEventListener('keydown', esc, true); sch.remove(); box.remove(); };
    sch.addEventListener('click', () => this._nuZu()); document.addEventListener('keydown', esc, true);
    this.shadowRoot.append(sch, box); if (handy) fueWegziehen(box, sch, () => this._nuZu());
    box.focus({ preventScroll: true }); this._wache();
  },
  _nuZu() {
    if (!this._nuOffen) return;
    this._nuOffen(); this._nuOffen = null; this._nuGesehen();
  },
};
