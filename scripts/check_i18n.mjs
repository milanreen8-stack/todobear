// Prüft, ob jeder deutsche Text der Karten eine englische Übersetzung hat (frontend-src/i18n-en.js).
// Die Karten übersetzen zur Laufzeit (fueT in frontend-src/kern/sprache.js): ganzer Text als Schlüssel in FUE_EN, ein Muster aus
// FUE_EN_RX, Teile an „ · “ oder ein Symbol davor. Hier läuft dieselbe Logik über alle Texte in einfachen
// Anführungszeichen, die nach sichtbarem Text aussehen. Texte aus Vorlagen (`…${x}…`) decken die Muster ab und
// werden hier nicht geprüft. Was kein sichtbarer Text ist, steht in AUSNAHMEN.
// Aufruf: node scripts/check_i18n.mjs   (Exit 1, wenn eine Übersetzung fehlt)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIR = path.join(ROOT, 'frontend-src');
const DICT = path.join(DIR, 'i18n-en.js');
// kern/satz.js enthält nur Muster, nach denen gesucht wird, keine sichtbaren Texte
const QUELLEN = fs.readFileSync(path.join(DIR, 'reihenfolge.txt'), 'utf8').split('\n').map((z) => z.trim()).filter((z) => z && !z.startsWith('#') && !['i18n-en.js', 'kern/satz.js'].includes(z));

// Kein sichtbarer Text (Klassen, CSS, Medienabfragen, Konsole) oder in beiden Sprachen gleich (Eigennamen)
const AUSNAHMEN = new Set([
  'Google Tasks', 'aàáâäãå', 'oòóôöõ', 'uùúûü', 'äöü',
  '(prefers-reduced-motion: reduce)', '(pointer: coarse)', '(pointer: fine)', '(display-mode: standalone)',
  '(display-mode: minimal-ui)', 'Roboto Flex', 'TodoBear: Bären-Szene', 'M3 10', 'T00:00:00',
  'Home Assistant', 'Material 3 Expressive', 'TV & Audio',
]);

const { FUE_EN, FUE_EN_RX } = new Function(`${fs.readFileSync(DICT, 'utf8')}; return { FUE_EN, FUE_EN_RX };`)();
const MAP = new Map(Object.entries(FUE_EN));
// Wie fueT in kern/sprache.js
const fueT = (s) => {
  const t = s.trim(); if (!t) return s;
  let r = MAP.get(t);
  if (r === undefined) {
    for (const [rx, en] of FUE_EN_RX) {
      const m = t.match(rx);
      if (m) { r = typeof en === 'function' ? en(fueT, ...m.slice(1)) : t.replace(rx, en); break; }
    }
  }
  if (r === undefined && t.includes(' · ')) { const x = t.split(' · ').map(fueT).join(' · '); if (x !== t) r = x; }
  if (r === undefined) { const v = t.match(/^([^\p{L}\p{N}\s„"(]{1,2}\s+)(.+)$/u); if (v) { const x = fueT(v[2]); if (x !== v[2]) r = v[1] + x; } }
  return r === undefined ? s : r;
};

// Davor steht Code, der keinen sichtbaren Text bekommt
const KEIN_TEXT = /(className\s*[=:]\s*|classList\.\w+\(|div\(|querySelector(All)?\(|closest\(|matches\(|matchMedia\(|transition\s*[=:]\s*|cssText\s*[=+]+\s*|console\.\w+\(|fueEl\([^)]*,\s*)$/;
const sichtbar = (s) => {
  if (s.length < 2 || !/\p{L}/u.test(s) || AUSNAHMEN.has(s)) return false;
  if (/^(mdi|fue|todo|sensor|person|input_|script|automation|http|\/|#|\.|--)/.test(s)) return false;
  if (/[{};<>=]|var\(|\dpx\b|\\u|^[\w$.-]+$/.test(s) && !/[äöüßÄÖÜ]/.test(s)) return false;
  if (/[^\s|]\|[^\s|]/.test(s)) return false; // Alternativen eines Suchmusters (g|kg|stück)
  if (/^[a-z][\w-]*( [a-z][\w-]*)*$/.test(s) && s.split(' ').every((w) => w.length <= 8)) return false; // Klassenlisten
  return /^[\p{Lu}„✓☀⏰↺▾▸⋮★+🛒]|[äöüß]|^\p{Ll}+ \p{Ll}+/u.test(s);
};

const fehlt = new Map();
for (const datei of QUELLEN) {
  const code = fs.readFileSync(path.join(DIR, datei), 'utf8');
  for (const m of code.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
    if (KEIN_TEXT.test(code.slice(Math.max(0, m.index - 40), m.index))) continue;
    // innerHTML: übersetzt wird jeder Textknoten für sich, also jeder Text zwischen zwei Tags
    const teile = /<\/?[a-z][^>]*>/i.test(m[1]) ? m[1].split(/<[^>]*>/).filter((t) => t.trim()) : [m[1]];
    for (const s of teile) {
      if (fehlt.has(s) || !sichtbar(s)) continue;
      // Bruchstücke wie 'wartet auf: ' werden mit Inhalt zusammengesetzt und dann über ein Muster übersetzt
      const probe = /\s$/.test(s) ? `${s}X` : /^\s/.test(s) ? `X${s}` : s;
      if (fueT(probe) === probe) fehlt.set(s, `${datei}:${code.slice(0, m.index).split('\n').length}`);
    }
  }
}
if (fehlt.size) {
  console.error(`Ohne englische Übersetzung (${fehlt.size}), bitte in frontend-src/i18n-en.js ergänzen:`);
  for (const [s, z] of fehlt) console.error(`  ${z}  '${s}'`);
  process.exit(1);
}
console.log('Übersetzungen vollständig');
