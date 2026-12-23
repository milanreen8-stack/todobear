const fueEmojiRx = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D(?:\p{Extended_Pictographic}|\p{Regional_Indicator}))*)\s*/u;
const fueEmoji = (t) => { const m = String(t || '').match(fueEmojiRx); return m ? { e: m[1], rest: String(t).slice(m[0].length) } : { e: '', rest: String(t || '') }; };
// Symbole für Listennamen: Im Namen steht das Emoji, gezeigt wird das MDI-Symbol dahinter. Nach Themen geordnet wie in der
// Auswahl. Emojis nie entfernen, bestehende Listen benutzen sie.
const FUE_EMO_MDI = {
  // Zuhause
  '🏠': 'home-outline', '🏡': 'home-variant-outline', '🛋️': 'sofa-outline', '🛏️': 'bed-outline', '🚿': 'shower', '🛁': 'bathtub-outline', '🚽': 'toilet',
  '🚪': 'door', '🪟': 'window-closed-variant', '🪑': 'chair-rolling', '🍽️': 'silverware-fork-knife', '🧹': 'broom', '🧽': 'spray-bottle',
  '🧺': 'basket-outline', '👕': 'tshirt-crew-outline', '🗑️': 'trash-can-outline', '♻️': 'recycle', '🔑': 'key-outline', '🔒': 'lock-outline',
  '🛡️': 'shield-outline', '📦': 'package-variant-closed', '💡': 'lightbulb-outline', '🔌': 'power-plug-outline', '🔋': 'battery-outline',
  '⚡': 'lightning-bolt-outline', '💧': 'water-outline', '🌡️': 'thermometer', '🔥': 'fire', '🔆': 'solar-power-variant-outline',
  '🏢': 'office-building-outline', '🔔': 'bell-outline', '🕯️': 'candle',
  // Werken & Garten
  '🛠️': 'tools', '🔧': 'wrench-outline', '🔨': 'hammer', '🪛': 'screwdriver', '🪚': 'hand-saw', '🪜': 'ladder', '🧰': 'toolbox-outline',
  '🖌️': 'brush-outline', '🎨': 'palette-outline', '📏': 'ruler', '🧱': 'wall', '🏗️': 'crane', '🌱': 'sprout-outline', '🌸': 'flower-outline',
  '🌷': 'flower-tulip-outline', '🌿': 'leaf', '🌳': 'tree-outline', '🌵': 'cactus', '🍄': 'mushroom-outline', '🚜': 'tractor', '🪣': 'pail-outline',
  '⛏️': 'shovel', '🍖': 'grill-outline',
  // Essen & Einkauf
  '🛒': 'cart-outline', '🛍️': 'shopping-outline', '🏪': 'storefront-outline', '🍞': 'bread-slice-outline', '🥐': 'food-croissant',
  '🍎': 'food-apple-outline', '🍒': 'fruit-cherries', '🍇': 'fruit-grapes-outline', '🍋': 'fruit-citrus', '🥕': 'carrot', '🌽': 'corn',
  '🌶️': 'chili-mild-outline', '🥚': 'egg-outline', '🧀': 'cheese', '🥩': 'food-steak', '🍗': 'food-drumstick-outline', '🐟': 'fish', '🍕': 'pizza',
  '🍔': 'hamburger', '🌭': 'food-hot-dog', '🍜': 'noodles', '🍲': 'pot-steam-outline', '🍚': 'rice', '🍦': 'ice-cream', '🧁': 'cupcake',
  '🍪': 'cookie-outline', '🍬': 'candy-outline', '🥛': 'cup-outline', '☕': 'coffee-outline', '🍵': 'tea-outline', '🥤': 'bottle-soda-outline',
  '🍺': 'glass-mug-variant', '🍷': 'glass-wine', '🍸': 'glass-cocktail', '🧊': 'fridge-outline', '👩‍🍳': 'chef-hat',
  // Familie & Tiere
  '🐻': 'teddy-bear', '❤️': 'heart-outline', '👶': 'baby-face-outline', '🍼': 'baby-bottle-outline', '🧸': 'toy-brick-outline',
  '👪': 'account-group-outline', '👤': 'account-outline', '👵': 'human-cane', '💍': 'ring', '🎂': 'cake-variant-outline', '🎁': 'gift-outline',
  '🎉': 'party-popper', '🎈': 'balloon', '🎄': 'pine-tree', '⛄': 'snowman', '🐣': 'egg-easter', '🎃': 'halloween', '🙏': 'hands-pray',
  '⛪': 'church-outline', '🐶': 'dog', '🐱': 'cat', '🐾': 'paw-outline', '🐰': 'rabbit', '🐴': 'horse-variant', '🐦': 'bird', '🐠': 'fishbowl-outline',
  '🐢': 'turtle', '🐝': 'bee', '🐑': 'sheep', '🐮': 'cow', '🦋': 'butterfly-outline',
  // Gesundheit
  '🩺': 'stethoscope', '💊': 'pill', '🩹': 'bandage', '💉': 'needle', '🦷': 'tooth-outline', '👓': 'glasses', '🏥': 'hospital-building',
  '🧠': 'head-lightbulb-outline', '🏋️': 'dumbbell', '🧘': 'yoga', '🏃': 'run', '🚶': 'walk', '🏊': 'swim', '😴': 'sleep', '💄': 'lipstick',
  '💇': 'hair-dryer-outline', '✂️': 'content-cut',
  // Arbeit & Schule
  '💼': 'briefcase-outline', '📋': 'clipboard-text-outline', '✅': 'check-circle-outline', '📝': 'note-edit-outline', '📌': 'pin-outline',
  '⭐': 'star-outline', '🚩': 'flag-outline', '🎯': 'target', '📅': 'calendar-month-outline', '⏰': 'alarm', '⏳': 'timer-sand', '📁': 'folder-outline',
  '📎': 'paperclip', '🖨️': 'printer-outline', '📬': 'email-outline', '📞': 'phone-outline', '💬': 'chat-outline', '👥': 'account-multiple-outline',
  '🤝': 'handshake-outline', '📊': 'chart-bar', '🚀': 'rocket-launch-outline', '🎓': 'school-outline', '📚': 'book-open-variant',
  '📖': 'book-open-page-variant-outline', '🎒': 'bag-personal-outline', '✏️': 'pencil-outline', '🧮': 'calculator-variant-outline', '🔬': 'microscope',
  '🧪': 'flask-outline', '🗣️': 'translate', '💻': 'laptop', '🖥️': 'monitor', '📱': 'cellphone', '🌐': 'web', '🤖': 'robot-outline', '🐛': 'bug-outline',
  // Geld & Verträge
  '💰': 'cash', '💶': 'currency-eur', '💳': 'credit-card-outline', '🐷': 'piggy-bank-outline', '🏦': 'bank-outline', '🧾': 'receipt-text-outline',
  '📈': 'trending-up', '🛂': 'passport', '📜': 'script-text-outline', '✍️': 'draw', '⚖️': 'scale-balance', '🏷️': 'tag-outline',
  '☂️': 'umbrella-outline',
  // Unterwegs
  '🚗': 'car-outline', '🚐': 'van-utility', '🚲': 'bicycle', '🏍️': 'motorbike', '🛴': 'scooter', '🚌': 'bus', '🚆': 'train', '🚢': 'ferry',
  '⛵': 'sail-boat', '✈️': 'airplane', '⛽': 'gas-station-outline', '🅿️': 'parking', '🧳': 'bag-suitcase-outline', '🏨': 'bed-king-outline',
  '🗺️': 'map-outline', '📍': 'map-marker-outline', '🧭': 'compass-outline', '🌍': 'earth', '🏖️': 'beach', '🌴': 'palm-tree', '⛰️': 'image-filter-hdr',
  '🥾': 'hiking', '🏕️': 'tent', '⛷️': 'ski', '❄️': 'snowflake', '☀️': 'white-balance-sunny', '🏰': 'castle',
  // Freizeit
  '🎮': 'controller', '🎲': 'dice-multiple-outline', '🧩': 'puzzle-outline', '♟️': 'chess-knight', '🃏': 'cards-playing-outline',
  '🎬': 'movie-open-outline', '🍿': 'popcorn', '📺': 'television', '🎵': 'music', '🎸': 'guitar-acoustic', '🎹': 'piano', '🎧': 'headphones',
  '🎤': 'microphone-outline', '🎭': 'drama-masks', '🎟️': 'ticket-outline', '📷': 'camera-outline', '⚽': 'soccer', '🏀': 'basketball', '🎾': 'tennis',
  '🏐': 'volleyball', '🏈': 'football', '⛳': 'golf', '🎣': 'hook', '🎳': 'bowling', '🏆': 'trophy-outline', '🚁': 'quadcopter', '✨': 'creation-outline',
  // nicht in der Auswahl (gleiches Symbol wie ein anderes)
  '🪴': 'flower-outline', '✉️': 'email-outline',
};
// Thema, sein erstes Emoji und das Symbol auf dem Knopf dafür
const FUE_EMO_THEMEN = [['Zuhause', '🏠', 'mdi:home-outline'], ['Werken & Garten', '🛠️', 'mdi:tools'], ['Essen & Einkauf', '🛒', 'mdi:cart-outline'], ['Familie & Tiere', '🐻', 'mdi:paw-outline'], ['Gesundheit', '🩺', 'mdi:stethoscope'], ['Arbeit & Schule', '💼', 'mdi:briefcase-outline'], ['Geld & Verträge', '💰', 'mdi:cash'], ['Unterwegs', '🚗', 'mdi:car-outline'], ['Freizeit', '🎮', 'mdi:controller']];
const FUE_EMOJIS = Object.keys(FUE_EMO_MDI).slice(0, -2);
const fueEmoMdi = (e) => { if (!e) return null; const k = Object.keys(FUE_EMO_MDI).find((x) => x.replace(/\uFE0F/g, '') === e.replace(/\uFE0F/g, '')); return k ? 'mdi:' + FUE_EMO_MDI[k] : null; };
const fueEmoEl = (e, groesse) => {
  const m = fueEmoMdi(e);
  if (m) { const i = document.createElement('ha-icon'); i.setAttribute('icon', m); i.className = 'emo'; if (groesse) i.style.setProperty('--mdc-icon-size', groesse + 'px'); return i; }
  const sp = document.createElement('span'); sp.className = 'emo emo-grau'; sp.textContent = e; return sp;
};
// Listenname, auch „Gruppe / Liste“, getrennt in Emoji (das der Liste, sonst das der Gruppe) und Text ganz ohne Emojis
const fueListenTeile = (t) => { const te = String(t || '').split(' / ').map((x) => fueEmoji(x)); return { e: te[te.length - 1].e || te[0].e, rest: te.map((x) => x.rest).join(' / ') }; };
/** Name für Sätze und Platzhalter, ohne Emoji (nur wenn er allein daraus besteht, bleibt es stehen) */
const fueOhneEmoji = (t) => fueListenTeile(t).rest || String(t || '');
/** Symbol für einen Eintrag im Menü: das der Liste, sonst das genannte */
const fueListenSym = (t, icon, groesse) => { const e = fueListenTeile(t).e; return e ? fueEmoEl(e, groesse) : fueSym(icon, groesse); };
const fueTitelEl = (text, groesse) => {
  const em = fueListenTeile(text); const f = document.createDocumentFragment();
  if (em.e) { const el = fueEmoEl(em.e, groesse); el.style.marginRight = '6px'; el.style.verticalAlign = '-3px'; f.appendChild(el); }
  f.appendChild(document.createTextNode(em.rest)); return f;
};
// Listenname in kleiner Zeile, auch „Gruppe / Liste“: jedes Emoji als einfarbiges Symbol, nie als farbiges Zeichen
const fuePfadEl = (text, groesse = 14) => {
  const f = document.createDocumentFragment();
  String(text || '').split(' / ').forEach((t, i) => {
    if (i) f.appendChild(document.createTextNode(' / '));
    const em = fueEmoji(t); if (em.e) f.appendChild(fueEmoEl(em.e, groesse)); f.appendChild(document.createTextNode(em.rest));
  });
  return f;
};
// Auswahl zum Namensfeld: Das Emoji steht nur auf dem Knopf, im Feld nur der Name. wert() ist beides zusammen, so wie es
// gespeichert wird. Tippt jemand vorn ein Emoji ins Feld, wandert es auf den Knopf.
const fueEmojiWahl = (inp, aufNeu) => {
  const start = inp.value; const anfang = fueEmoji(start); let emo = anfang.e; inp.value = anfang.rest;
  const wert = () => (emo === anfang.e && inp.value === anfang.rest ? start : `${emo} ${inp.value}`.trim());
  const b = document.createElement('button'); b.className = 'emok'; b.type = 'button';
  const g = document.createElement('div'); g.className = 'emog'; g.style.display = 'none';
  const zeigen = () => {
    b.replaceChildren(); b.setAttribute('aria-label', 'Symbol wählen');
    if (emo) b.appendChild(fueEmoEl(emo, 26)); else { const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:emoticon-outline'); b.appendChild(i); }
  };
  const waehlen = (em) => { emo = em; g.style.display = 'none'; zeigen(); if (aufNeu) aufNeu(); inp.focus(); };
  // Erst beim ersten Öffnen: gut 200 Symbole. Oben die Themen, darunter alle Symbole zum Rollen
  const bauen = () => {
    const leiste = document.createElement('div'); leiste.className = 'emot'; const feld = document.createElement('div'); feld.className = 'emof'; const koepfe = [];
    const zelle = (el, titel, em) => { const x = document.createElement('span'); x.setAttribute('aria-label', titel); x.appendChild(el); x._em = em; fueTaste(x); x.addEventListener('click', () => waehlen(em)); feld.appendChild(x); };
    const markieren = () => { const ende = feld.scrollTop > 0 && feld.scrollTop + feld.clientHeight >= feld.scrollHeight - 2; const i = ende ? koepfe.length - 1 : koepfe.findLastIndex((k) => k.offsetTop <= feld.scrollTop + 24); [...leiste.children].forEach((t, j) => t.classList.toggle('an', j === Math.max(0, i))); };
    FUE_EMOJIS.forEach((em) => {
      const thema = FUE_EMO_THEMEN.find((t) => t[1] === em);
      if (thema) {
        const k = document.createElement('div'); k.className = 'emoh'; k.textContent = thema[0]; feld.appendChild(k); koepfe.push(k);
        const t = document.createElement('button'); t.type = 'button'; t.title = thema[0]; t.setAttribute('aria-label', thema[0]); t.appendChild(fueSym(thema[2], 20));
        t.addEventListener('click', () => feld.scrollTo({ top: k.offsetTop, behavior: fueRuhig() ? 'auto' : 'smooth' })); leiste.appendChild(t);
        if (koepfe.length === 1) zelle(fueSym('mdi:close', 22), 'ohne Emoji', '');
      }
      zelle(fueEmoEl(em, 22), em, em);
    });
    feld.addEventListener('scroll', markieren, { passive: true }); g.addEventListener('mousedown', (e) => { if (e.target !== feld) e.preventDefault(); }); // Rollbalken geht weiter
    g.append(leiste, feld); g._auf = () => {
      const e = emo.replace(/\uFE0F/g, ''); let da = null;
      feld.querySelectorAll('span').forEach((x) => { const an = !!e && x._em !== undefined && x._em.replace(/\uFE0F/g, '') === e; x.classList.toggle('an', an); if (an) da = x; });
      feld.scrollTop = da ? da.offsetTop - 80 : 0; markieren();
    };
  };
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', () => {
    const auf = g.style.display === 'none'; if (auf && !g.firstChild) bauen();
    g.style.display = auf ? '' : 'none'; if (auf) g._auf();
  });
  const holen = () => {
    const em = fueEmoji(inp.value); const rest = em.rest.trimStart(); if (rest === inp.value) return;
    const weg = inp.value.length - rest.length; const pos = Math.max(0, (inp.selectionStart || 0) - weg);
    if (em.e) emo = em.e; inp.value = rest; inp.setSelectionRange(pos, pos); zeigen();
  };
  // vor den Zuhörern des Aufrufers angemeldet, sie lesen danach wert()
  inp.addEventListener('input', (e) => { if (!e.isComposing) holen(); });
  inp.addEventListener('compositionend', () => { holen(); if (aufNeu) aufNeu(); });
  zeigen();
  return { knopf: b, raster: g, wert };
};
const FUE_EMO_CSS = `
  .emok{flex:none;width:34px;height:34px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);font-size:18px;cursor:pointer;padding:0;line-height:1}
  .emog{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:16px;margin:4px 0 8px;overflow:hidden}
  .emot{display:flex;justify-content:space-between;gap:2px;padding:6px;border-bottom:1px solid var(--divider-color)}
  .emot button{flex:1 1 0;min-width:0;max-width:48px;height:36px;padding:0;border:none;border-radius:18px;background:none;color:var(--secondary-text-color);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .2s}
  .emot button.an{background:var(--m-sc,rgba(var(--rgb-primary-color),.18));color:var(--m-onsc,var(--primary-text-color))}
  .emof{position:relative;display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:2px;height:264px;overflow-y:auto;overscroll-behavior:contain;padding:0 6px 6px}
  .emoh{grid-column:1/-1;padding:10px 6px 4px;font-size:12px;font-weight:600;color:var(--secondary-text-color)}
  .emog span{height:40px;border-radius:12px;cursor:pointer;user-select:none}
  .emog span.an{background:var(--m-sc,rgba(var(--rgb-primary-color),.18))}
  .emog span:active{background:rgba(var(--rgb-primary-color),.15)}
  .emo{width:20px;text-align:center;font-size:16px;flex:none;line-height:1;--mdc-icon-size:20px;color:var(--secondary-text-color)}
  .mt .emo,.vtx small .emo,.abv small .emo{width:14px;font-size:12px;vertical-align:-2px;margin-right:3px;color:inherit}
  .mt .emo{margin-right:0}
  .emo-grau{color:transparent;text-shadow:0 0 0 var(--secondary-text-color)}
  .emog span{display:flex;align-items:center;justify-content:center;color:var(--primary-text-color)}
  .emog .emo{color:var(--primary-text-color)}
  .emog .emo-grau{text-shadow:0 0 0 var(--primary-text-color)}
  .emok .emo-grau{font-size:22px;text-shadow:0 0 0 var(--m-ontc,var(--primary-text-color))}
  .emok{display:inline-flex;align-items:center;justify-content:center;color:var(--primary-text-color)}
  .emok .emo{width:auto;color:inherit}
  .emok .emo-grau{color:transparent}
`;
