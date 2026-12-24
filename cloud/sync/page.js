// Page behind an invitation link: https://<service>/e#<invitation>, since 0.26 with &v=<who shares>&n=<list> behind it
//
// The link cannot know the Home Assistant of the person who gets it. So this page opens the invitation in the Home
// Assistant app. Devices without it find three steps and a button that copies the link. A browser does not send what follows the #: the service never gets
// the invitation, and the page is not allowed to connect to anything (Content-Security-Policy below).

const BEAR = `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 104"><rect width="104" height="104" rx="24" fill="#a6c8ff"/><g transform="translate(52 52) scale(1.0) translate(-52 -56)"><circle cx="36" cy="24" r="8" fill="#a0602e"/><circle cx="68" cy="24" r="8" fill="#a0602e"/><ellipse cx="52" cy="38" rx="22" ry="18" fill="#c98352"/><ellipse cx="52" cy="44" rx="8" ry="5" fill="#ffdbc9"/><ellipse cx="52" cy="41" rx="3" ry="2.2" fill="#331200"/><circle cx="44" cy="34" r="2.3" fill="#331200"/><circle cx="60" cy="34" r="2.3" fill="#331200"/><rect x="20" y="48" width="64" height="44" rx="14" fill="#f9f9ff"/><path d="M32.0 54.2L32.4 54.3L32.8 54.7L33.1 55.3L33.4 55.8L33.7 56.1L34.0 56.1L34.5 56.0L35.0 55.8L35.6 55.6L36.1 55.7L36.5 55.9L36.6 56.4L36.6 56.9L36.5 57.5L36.4 58.0L36.5 58.4L36.8 58.6L37.3 58.8L37.8 59.0L38.3 59.3L38.7 59.7L38.7 60.1L38.4 60.6L38.0 61.0L37.5 61.4L37.2 61.7L37.1 62.0L37.2 62.4L37.5 62.9L37.8 63.4L38.0 63.9L37.9 64.4L37.5 64.7L37.0 64.8L36.4 64.9L35.8 64.8L35.4 64.9L35.2 65.2L35.1 65.6L35.0 66.2L34.9 66.8L34.6 67.2L34.2 67.4L33.7 67.3L33.2 67.0L32.7 66.6L32.3 66.3L32.0 66.2L31.7 66.3L31.3 66.6L30.8 67.0L30.3 67.3L29.8 67.4L29.4 67.2L29.1 66.8L29.0 66.2L28.9 65.6L28.8 65.2L28.6 64.9L28.2 64.8L27.6 64.9L27.0 64.8L26.5 64.7L26.1 64.4L26.0 63.9L26.2 63.4L26.5 62.9L26.8 62.4L26.9 62.0L26.8 61.7L26.5 61.4L26.0 61.0L25.6 60.6L25.3 60.1L25.3 59.7L25.7 59.3L26.2 59.0L26.7 58.8L27.2 58.6L27.5 58.4L27.6 58.0L27.5 57.5L27.4 56.9L27.4 56.4L27.5 55.9L27.9 55.7L28.4 55.6L29.0 55.8L29.5 56.0L30.0 56.1L30.3 56.1L30.6 55.8L30.9 55.3L31.2 54.7L31.6 54.3Z" fill="#2d5da1"/><path d="M29.3 61.2l2 2 3.6-3.8" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="42" y="58.5" width="32" height="5" rx="2.5" fill="#d5e3ff"/><circle cx="32" cy="78" r="5.5" fill="none" stroke="#74777f" stroke-width="1.8"/><rect x="42" y="75.5" width="24" height="5" rx="2.5" fill="#d5e3ff"/><ellipse cx="33" cy="49" rx="7" ry="5" fill="#a0602e"/><ellipse cx="71" cy="49" rx="7" ry="5" fill="#a0602e"/></g></svg>`;

const TEXT = {
  de: {
    title: 'Einladung in TodoBear', head: 'Eine Liste wird mit dir geteilt', list: '{v} teilt „{n}“ mit dir', shop: '{v} teilt etwas mit dir',
    sub: 'Nimm die Einladung an, dann steht die Liste in deinem TodoBear. Der Link gilt 24 Stunden.',
    ha: 'In Home Assistant annehmen', other: 'Keine Home-Assistant-App auf diesem Gerät?', copy: 'Link kopieren', copied: 'Kopiert',
    steps: ['Kopiere den Link.', 'Öffne TodoBear und tippe im Menü oben auf dein Profilbild.', 'Tippe auf „Einstellungen“, dann auf „Einladung annehmen“ (bis Version 0.25 unter „Neue Liste“), und füge den Link ein.'],
    none: 'Noch kein TodoBear? Es läuft in deinem eigenen Home Assistant.', more: 'So richtest du es ein', docs: 'https://github.com/milanreen8-stack/todobear/blob/main/README.de.md',
    broken: 'Dieser Link ist unvollständig. Bitte lass dir die Einladung noch einmal schicken.',
  },
  en: {
    title: 'TodoBear invitation', head: 'Someone is sharing a list with you', list: '{v} is sharing "{n}" with you', shop: '{v} is sharing something with you',
    sub: 'Accept the invitation and the list appears in your TodoBear. The link is valid for 24 hours.',
    ha: 'Accept in Home Assistant', other: 'No Home Assistant app on this device?', copy: 'Copy link', copied: 'Copied',
    steps: ['Copy the link.', 'Open TodoBear and tap your profile picture at the top of the menu.', 'Tap "Settings", then "Accept invitation" (up to version 0.25 under "New list"), and paste the link.'],
    none: 'No TodoBear yet? It runs in your own Home Assistant.', more: 'How to set it up', docs: 'https://github.com/milanreen8-stack/todobear#readme',
    broken: 'This link is incomplete. Please ask for the invitation again.',
  },
};

const STYLE = `*{box-sizing:border-box}body{margin:0 auto;max-width:440px;padding:44px 28px;text-align:center;font:16px/24px Roboto,system-ui,sans-serif;background:#f9f9ff;color:#191c20}
svg{width:96px;height:96px}h1{font-size:24px;line-height:31px;margin:20px 0 10px;overflow-wrap:anywhere}p{margin:0 0 24px;color:#44474e}.s{font-size:14px;line-height:20px;margin:0 0 14px}
.b{display:block;width:100%;border-radius:28px;padding:16px;font:600 16px/24px Roboto,system-ui,sans-serif;border:1px solid #74777f;margin:0 0 12px;color:#2d5da1;background:none;text-decoration:none;cursor:pointer}
.f{background:#2d5da1;color:#fff;border-color:#2d5da1}.b:focus-visible{outline:3px solid #a6c8ff;outline-offset:2px}a{color:#2d5da1}[hidden]{display:none}
details{margin:8px 0 20px}summary{padding:12px;color:#2d5da1;font-weight:600;font-size:14px;line-height:20px;cursor:pointer}ol{text-align:left;margin:4px 0 16px;padding-left:28px}li{margin:0 0 8px}
@media(prefers-color-scheme:dark){body{background:#111318;color:#e2e2e9}p{color:#c4c6cf}.b,a,summary{color:#a6c8ff}.b{border-color:#8e9099}.f{background:#a6c8ff;color:#00315f;border-color:#a6c8ff}}`;

const SCRIPT = `const m=/^#([A-Za-z0-9_-]{43})(&.*)?$/.exec(location.hash),$=(i)=>document.getElementById(i);
if(m){$('ha').href='homeassistant://navigate/todo-app?einladung='+m[1];const q=new URLSearchParams((m[2]||'').slice(1)),v=(q.get('v')||'').slice(0,60),n=(q.get('n')||'').slice(0,60),h=$('h');if(v)h.textContent=(n?h.dataset.list:h.dataset.shop).replace(/{[vn]}/g,(x)=>x==='{v}'?v:n)}else{$('ok').hidden=true;$('no').hidden=false}
$('copy').onclick=async()=>{const b=$('copy');try{await navigator.clipboard.writeText(location.href)}catch(e){const f=document.createElement('textarea');f.value=location.href;document.body.append(f);f.select();document.execCommand('copy');f.remove()}b.textContent=b.dataset.done}`;

const hash = async (text) => `'sha256-${btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))))}'`;

export async function page(request) {
  const lang = /^\s*de\b/i.test(request.headers.get('accept-language') || '') ? 'de' : 'en';
  const t = TEXT[lang];
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${t.title}</title><style>${STYLE}</style></head><body>${BEAR}<main id="ok"><h1 id="h" data-list='${t.list}' data-shop='${t.shop}'>${t.head}</h1><p>${t.sub}</p>
<a class="b f" id="ha" href="#">${t.ha}</a><details><summary>${t.other}</summary><ol>${t.steps.map((x) => `<li>${x}</li>`).join('')}</ol><button class="b" id="copy" data-done="${t.copied}">${t.copy}</button></details>
<p class="s">${t.none} <a href="${t.docs}" rel="noreferrer">${t.more}</a></p></main><main id="no" hidden><h1>${t.broken}</h1></main><script>${SCRIPT}</script></body></html>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', vary: 'accept-language', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
      'content-security-policy': `default-src 'none'; script-src ${await hash(SCRIPT)}; style-src ${await hash(STYLE)}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    },
  });
}
