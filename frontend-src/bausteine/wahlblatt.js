// Blatt für eine Auswahl, die mehr ist als eine Liste: am Handy von unten und wegziehbar, am PC neben dem Feld (anker).
// Aussehen: bausteine/wahlfeld.js. root: hier hinein, name: für Vorleseprogramme. box füllen, dann auf() aufrufen.
const fueWahlBlatt = (root, anker, breite, name, beimZu) => {
  const handy = window.innerWidth <= 720;
  const sch = document.createElement('div'); sch.className = 'wahl-s';
  const box = document.createElement('div'); box.className = 'wahl' + (handy ? ' unten' : ''); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', name);
  const zu = () => { if (box.isConnected && beimZu) beimZu(); sch.remove(); box.remove(); document.removeEventListener('keydown', taste, true); };
  // Liegt noch eine Auswahl darüber, gilt Escape nicht diesem Blatt
  const taste = (e) => { if (e.key === 'Escape' && [...root.querySelectorAll('.wahl')].pop() === box) { e.stopImmediatePropagation(); zu(); } };
  sch.addEventListener('click', zu);
  if (handy) box.appendChild(fueText('div', 'wgriff', ''));
  const lage = () => {
    if (handy) return;
    const b = anker.getBoundingClientRect(); box.style.width = breite + 'px';
    box.style.left = Math.min(b.left, window.innerWidth - breite - 12) + 'px';
    box.style.top = Math.max(12, Math.min(b.bottom + 6, window.innerHeight - box.offsetHeight - 12)) + 'px';
  };
  // lage(): nach einem neuen Inhalt, der höher oder niedriger ist
  return { box, zu, lage, auf() {
    document.addEventListener('keydown', taste, true); root.append(sch, box); fueWahlAn(box, zu);
    if (handy) fueWegziehen(box, sch, zu); else lage();
  } };
};
