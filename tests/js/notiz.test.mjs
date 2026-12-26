// Notiz → HTML (frontend-src/aufgaben/notiz-text.js). Notizen kommen auch aus einem anderen Haushalt: nichts darin darf HTML werden
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { fueNotizHtml, fueNotizName, fueNotizHaken } = new Function(`${readFileSync(new URL('../../frontend-src/aufgaben/notiz-text.js', import.meta.url), 'utf8')}; return { fueNotizHtml, fueNotizName, fueNotizHaken };`)();

test('Links, Formate und Escapes', () => {
  assert.equal(fueNotizHtml('**a** [b](https://x.de/y)'), '<div><b>a</b> <a href="https://x.de/y" target="_blank" rel="noopener">b</a></div>');
  assert.equal(fueNotizHtml('\\*a\\* <b>'), '<div>*a* &lt;b&gt;</div>');
  assert.equal(fueNotizHtml('[b](https://x.de/\\"y)'), '<div><a href="https://x.de/&quot;y" target="_blank" rel="noopener">b</a></div>');
  assert.ok(!fueNotizHtml('[b](javascript:alert)').includes('<a'));
});

test('Platzhalterzeichen in der Notiz setzen keinen Link in die Adresse eines anderen', () => {
  const html = fueNotizHtml('[a](https://x/onmouseover=boese//) [b](https://a/\uE0000\uE001) \uE0000\uE001');
  assert.equal(html, '<div><a href="https://x/onmouseover=boese//" target="_blank" rel="noopener">a</a> <a href="https://a/0" target="_blank" rel="noopener">b</a> 0</div>');
});

test('Link ohne eigenen Text heißt wie die Seite', () => {
  const name = { 'https://meinebackwelt.de/Rezepte': 'Meinebackwelt', 'https://www.spiegel.de': 'Spiegel', 'http://m.shop.example.com:81/x?y=a.b': 'Example', 'https://www.bbc.co.uk/a': 'Bbc', 'https://t.co/a': 'T', 'http://192.168.1.5:8123/x': '192.168.1.5', 'http://homeassistant.local:8123': 'Homeassistant', 'https://x@evil.de/bank.de': 'Evil', 'mailto:a@b.de?subject=x': 'a@b.de', 'tel:0911': '0911' };
  for (const [h, n] of Object.entries(name)) assert.equal(fueNotizName(h), n);
  assert.match(fueNotizHtml('[Link](https://meinebackwelt.de/Rezepte)'), />Meinebackwelt<\/a>/);
  assert.match(fueNotizHtml('https://meinebackwelt.de/Rezepte.'), />Meinebackwelt<\/a>\.</);
  assert.match(fueNotizHtml('[Brot](https://meinebackwelt.de/Rezepte)'), />Brot<\/a>/);
});

test('Eingefügte ☐/☑ werden Kästchen', () => {
  assert.equal(fueNotizHaken('☐ a\n- ☑ b\nc ☐'), '- [ ] a\n- [x] b\nc ☐');
});
