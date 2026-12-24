// Seite „TodoBear installieren“ für den Computer
// Der Menüeintrag „Als Windows-App installieren“ öffnet index.html?installieren. Installiert wird vom Browser selbst;
// danach einmal der Hinweis zur Taskleiste. Chrome macht aus dem Tab das App-Fenster, Edge kann ein neues öffnen:
// darum merkt sich die App den offenen Hinweis und zeigt ihn auch beim nächsten Start im eigenen Fenster.
(() => {
  const K = 'fue-einbau'; const el = (id) => document.getElementById(id);
  const mac = /Macintosh/.test(navigator.userAgent);
  const vorteil = mac ? 'Eigenes Fenster und eigenes Symbol. Läuft auch ohne Netz.' : 'Eigenes Fenster und Eintrag im Startmenü. Läuft auch ohne Netz.';
  const gewuenscht = new URLSearchParams(location.search).has('installieren');
  const eigenes = matchMedia('(display-mode: standalone)').matches;
  const zeigen = () => { el('einbau').style.display = 'flex'; };
  const fertig = () => {
    el('einh').textContent = 'TodoBear ist installiert';
    el('eint').textContent = mac ? 'Zum Anheften: Rechtsklick auf das Symbol im Dock, dann „Optionen“ und „Im Dock behalten“.'
      : 'Rechtsklick auf das Symbol in der Taskleiste, dann „An Taskleiste anheften“. Entfernen geht wie bei jeder App über die Windows-Einstellungen.';
    const b = el('einja'); b.textContent = 'Los geht’s'; b.style.display = '';
    b.onclick = () => { schreib(K, null); el('einbau').style.display = 'none'; history.replaceState(history.state, '', 'index.html'); };
    zeigen();
  };
  if (eigenes) { if (gewuenscht || lies(K, null)) fertig(); return; }
  if (!gewuenscht) return;
  el('eint').textContent = vorteil; let angebot = null;
  const vonHand = () => {
    el('eint').textContent = /Firefox/.test(navigator.userAgent)
      ? 'In Firefox geht es über das App-Symbol rechts in der Adresszeile (ab Version 143). Oder diese Seite in Chrome oder Edge öffnen.'
      : mac ? 'Der Browser bietet es gerade nicht an. Vielleicht ist TodoBear schon installiert. Sonst im Menü des Browsers nach „installieren“ suchen.'
      : 'Der Browser bietet es gerade nicht an. Ist TodoBear schon installiert, steht es im Startmenü. Sonst im Menü des Browsers nach „installieren“ suchen.';
    el('einja').style.display = 'none';
  };
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); angebot = e;
    el('eint').textContent = vorteil; el('einja').style.display = '';
  });
  window.addEventListener('appinstalled', () => { schreib(K, 1); fertig(); });
  el('einja').onclick = async () => {
    if (!angebot) { vonHand(); return; }
    const a = angebot; angebot = null; a.prompt(); await a.userChoice;
  };
  if (/Firefox/.test(navigator.userAgent)) vonHand();
  zeigen();
})();
