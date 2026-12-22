const fueEmojiRx = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D(?:\p{Extended_Pictographic}|\p{Regional_Indicator}))*)\s*/u;
const fueEmoji = (t) => { const m = String(t || '').match(fueEmojiRx); return m ? { e: m[1], rest: String(t).slice(m[0].length) } : { e: '', rest: String(t || '') }; };
const FUE_EMO_MDI = {
  '📋': 'clipboard-text-outline', '✅': 'check-circle-outline', '⭐': 'star-outline', '🏠': 'home-outline', '🛠️': 'tools', '🧹': 'broom',
  '🧺': 'basket-outline', '🛒': 'cart-outline', '🐻': 'teddy-bear', '🍞': 'bread-slice-outline', '🍎': 'food-apple-outline', '🍷': 'glass-wine',
  '☕': 'coffee-outline', '🎁': 'gift-outline', '🎄': 'pine-tree', '🎂': 'cake-variant-outline', '🙏': 'hands-pray', '❤️': 'heart-outline',
  '👶': 'baby-face-outline', '🐶': 'dog', '🌱': 'sprout-outline', '🌸': 'flower-outline', '💡': 'lightbulb-outline', '📦': 'package-variant-closed',
  '📬': 'email-outline', '💼': 'briefcase-outline', '💰': 'cash', '📚': 'book-open-variant', '🎓': 'school-outline', '✈️': 'airplane',
  '🚗': 'car-outline', '🏖️': 'beach', '⛰️': 'image-filter-hdr', '🎮': 'controller', '🎬': 'movie-open-outline', '🎵': 'music',
  '🏋️': 'dumbbell', '🩺': 'stethoscope', '🧾': 'receipt-text-outline', '📅': 'calendar-month-outline',
  '🔧': 'wrench-outline', '🔨': 'hammer', '🧰': 'toolbox-outline', '🔥': 'fire', '📱': 'cellphone', '💻': 'laptop', '🖥️': 'monitor',
  '🛡️': 'shield-outline', '🔒': 'lock-outline', '🔑': 'key-outline', '📷': 'camera-outline', '🌿': 'leaf', '🪴': 'flower-outline',
  '🔌': 'power-plug-outline', '🔋': 'battery-outline', '⚡': 'lightning-bolt-outline', '💧': 'water-outline', '🌡️': 'thermometer',
  '🚿': 'shower', '🛏️': 'bed-outline', '🔔': 'bell-outline', '📝': 'note-edit-outline', '📌': 'pin-outline', '🏡': 'home-variant-outline',
  '🏢': 'office-building-outline', '🐾': 'paw-outline', '🐱': 'cat', '👕': 'tshirt-crew-outline', '💊': 'pill', '🍽️': 'silverware-fork-knife',
  '🎉': 'party-popper', '📞': 'phone-outline', '✉️': 'email-outline', '🧠': 'head-lightbulb-outline', '💬': 'chat-outline', '🌍': 'earth',
  '🚲': 'bicycle', '⚽': 'soccer', '🎨': 'palette-outline', '📖': 'book-open-page-variant-outline', '🗑️': 'trash-can-outline'
};
const FUE_EMOJIS = Object.keys(FUE_EMO_MDI);
const fueEmoMdi = (e) => { if (!e) return null; const k = Object.keys(FUE_EMO_MDI).find((x) => x.replace(/\uFE0F/g, '') === e.replace(/\uFE0F/g, '')); return k ? 'mdi:' + FUE_EMO_MDI[k] : null; };
const fueEmoEl = (e, groesse) => {
  const m = fueEmoMdi(e);
  if (m) { const i = document.createElement('ha-icon'); i.setAttribute('icon', m); i.className = 'emo'; if (groesse) i.style.setProperty('--mdc-icon-size', groesse + 'px'); return i; }
  const sp = document.createElement('span'); sp.className = 'emo emo-grau'; sp.textContent = e; return sp;
};
const fueTitelEl = (text, groesse) => {
  const em = fueEmoji(text); const f = document.createDocumentFragment();
  if (em.e) { const el = fueEmoEl(em.e, groesse); el.style.marginRight = '6px'; el.style.verticalAlign = '-3px'; f.appendChild(el); f.appendChild(document.createTextNode(em.rest)); } else f.appendChild(document.createTextNode(text));
  return f;
};
const fueEmojiWahl = (inp, aufNeu) => {
  const b = document.createElement('button'); b.className = 'emok'; b.type = 'button';
  const g = document.createElement('div'); g.className = 'emog'; g.style.display = 'none';
  const zeigen = () => {
    const e = fueEmoji(inp.value).e; b.replaceChildren();
    if (e) b.appendChild(fueEmoEl(e, 20)); else { const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:emoticon-outline'); b.appendChild(i); }
  };
  FUE_EMOJIS.forEach((em) => {
    const x = document.createElement('span'); x.title = em; x.appendChild(fueEmoEl(em, 22));
    x.addEventListener('mousedown', (e) => e.preventDefault());
    x.addEventListener('click', () => { inp.value = `${em} ${fueEmoji(inp.value).rest}`; g.style.display = 'none'; zeigen(); if (aufNeu) aufNeu(); inp.focus(); });
    g.appendChild(x);
  });
  const ohne = document.createElement('span'); ohne.appendChild(fueSym('mdi:close', 22)); ohne.title = 'ohne Emoji';
  ohne.addEventListener('click', () => { inp.value = fueEmoji(inp.value).rest; g.style.display = 'none'; zeigen(); if (aufNeu) aufNeu(); inp.focus(); });
  g.appendChild(ohne);
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', () => { g.style.display = g.style.display === 'none' ? 'grid' : 'none'; });
  inp.addEventListener('input', zeigen);
  zeigen();
  return { knopf: b, raster: g };
};
const FUE_EMO_CSS = `.emok{flex:none;width:34px;height:34px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);font-size:18px;cursor:pointer;padding:0;line-height:1}
      .emog{grid-template-columns:repeat(auto-fill,minmax(36px,1fr));gap:2px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:6px;margin:4px 0 8px}
      .emog span{font-size:20px;text-align:center;padding:4px 0;border-radius:6px;cursor:pointer;user-select:none}
      .emog span:active{background:rgba(var(--rgb-primary-color),.15)}
      .emo{width:20px;text-align:center;font-size:16px;flex:none;line-height:1;--mdc-icon-size:20px;color:var(--secondary-text-color)}
      .emo-grau{color:transparent;text-shadow:0 0 0 var(--secondary-text-color)}
      .emog span{display:flex;align-items:center;justify-content:center;color:var(--primary-text-color)}
      .emog .emo{color:var(--primary-text-color)}
      .emog .emo-grau,.emok .emo-grau{text-shadow:0 0 0 var(--primary-text-color)}
      .emok{display:inline-flex;align-items:center;justify-content:center;color:var(--primary-text-color)}
      .emok .emo{color:var(--primary-text-color)}`;
