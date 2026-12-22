// Prüft, wer in den Karten wen benutzt (frontend-src/, eine Schicht je Ordner):
//   seite > aufgaben > einkauf, statistik > baeren > bausteine > daten, design > kern
// Ein Teil darf nur seine eigene Schicht und die Schichten darunter benutzen; Einkauf und Statistik kennen einander
// nicht, Daten und Design auch nicht. Dazu: kein Name doppelt auf oberster Ebene, und nichts wird beim Laden benutzt,
// bevor es (nach reihenfolge.txt) da ist.
// Braucht acorn; kommt mit terser (scripts/build.py legt es nach /tmp/bau, sonst TERSER_DIR).
// Aufruf: node scripts/check_grenzen.mjs   (Exit 1 bei einem Verstoß). Selbstaufrufende Funktionen gelten nicht als „beim Laden“.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const acorn = createRequire(path.join(process.env.TERSER_DIR || '/tmp/bau', 'x.js'))('acorn');
const DIR = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'frontend-src');

const ERLAUBT = {
  kern: [],
  daten: ['kern'],
  design: ['kern'],
  bausteine: ['daten', 'design', 'kern'],
  baeren: ['bausteine', 'daten', 'design', 'kern'],
  statistik: ['baeren', 'bausteine', 'daten', 'design', 'kern'],
  einkauf: ['baeren', 'bausteine', 'daten', 'design', 'kern'],
  aufgaben: ['statistik', 'baeren', 'bausteine', 'daten', 'design', 'kern'],
  seite: ['aufgaben', 'einkauf', 'statistik', 'baeren', 'bausteine', 'daten', 'design', 'kern'],
};
// Bekannte Ausnahmen, sollen weniger werden: '<datei> <name>'
const AUSNAHMEN = new Set([
  'bausteine/ziehen.js fuePause', // allgemeine Pause, steckt noch in den Werkzeugen der Bären (fueWerkzeug)
]);

const dateien = fs.readFileSync(path.join(DIR, 'reihenfolge.txt'), 'utf8').split('\n').map((z) => z.trim()).filter((z) => z && !z.startsWith('#') && z !== 'i18n-en.js');
const fehler = [];
const da = new Map(); // Name → { datei, platz (Nummer der Anweisung über alle Dateien) }
const anweisungen = [];
const namen = (m) => (!m ? [] : m.type === 'Identifier' ? [m.name] : m.type === 'ObjectPattern' ? m.properties.flatMap((p) => namen(p.value || p.argument)) : m.type === 'ArrayPattern' ? m.elements.flatMap(namen) : m.type === 'AssignmentPattern' ? namen(m.left) : m.type === 'RestElement' ? namen(m.argument) : []);
for (const datei of dateien) {
  const schicht = datei.split('/')[0];
  if (!ERLAUBT[schicht]) { fehler.push(`${datei}: Ordner „${schicht}“ hat keine Schicht (scripts/check_grenzen.mjs)`); continue; }
  const baum = acorn.parse(fs.readFileSync(path.join(DIR, datei), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  for (const n of baum.body) {
    const platz = anweisungen.push({ datei, schicht, n }) - 1;
    for (const name of n.type === 'VariableDeclaration' ? n.declarations.flatMap((d) => namen(d.id)) : n.id ? [n.id.name] : []) {
      if (da.has(name)) fehler.push(`${datei}:${n.loc.start.line}  ${name} gibt es schon in ${da.get(name).datei}`);
      da.set(name, { datei, platz });
    }
  }
}

// Alle benutzten Namen einer Anweisung, ohne Eigenschaften (a.name, { name: … }); lokale Namen, die wie ein Name der
// obersten Ebene heißen, zählen mit. sofort = steht nicht in einer Funktion, läuft also schon beim Laden.
const gehe = (n, melde, sofort) => {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'Identifier') { melde(n, sofort); return; }
  const innen = sofort && !/Function/.test(n.type) && !(n.type === 'PropertyDefinition' && !n.static);
  for (const [k, v] of Object.entries(n)) {
    if ((k === 'property' && n.type === 'MemberExpression' && !n.computed) || (k === 'key' && !n.computed && !n.shorthand)) continue;
    if (Array.isArray(v)) v.forEach((x) => gehe(x, melde, innen)); else if (v && typeof v === 'object') gehe(v, melde, innen);
  }
};
const gemeldet = new Set(); const benutzt = new Set();
anweisungen.forEach(({ datei, schicht, n }, platz) => gehe(n, (id, sofort) => {
  const ziel = da.get(id.name); if (!ziel) return;
  const s = ziel.datei.split('/')[0]; const k = `${datei} ${id.name}`;
  if (s !== schicht && !ERLAUBT[schicht].includes(s)) {
    if (AUSNAHMEN.has(k)) benutzt.add(k);
    else if (!gemeldet.has(k)) { gemeldet.add(k); fehler.push(`${datei}:${id.loc.start.line}  benutzt ${id.name} aus ${ziel.datei} (Schicht ${s} liegt nicht unter ${schicht})`); }
  }
  if (sofort && ziel.platz > platz) fehler.push(`${datei}:${id.loc.start.line}  braucht ${id.name} schon beim Laden, ${ziel.datei} kommt aber später (reihenfolge.txt)`);
}, true));
AUSNAHMEN.forEach((k) => { if (!benutzt.has(k)) fehler.push(`Ausnahme nicht mehr nötig, bitte in scripts/check_grenzen.mjs löschen: ${k}`); });

if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); }
console.log(`Schichten in Ordnung (${dateien.length} Dateien, ${AUSNAHMEN.size} Ausnahme)`);
