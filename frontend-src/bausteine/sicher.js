// Löschen mit Rückfrage: das erste Tippen klappt den Mülleimer zur roten Pille „Sicher?“ auf, das zweite löscht.
// Ohne zweites Tippen klappt sie nach 3 s wieder zu.
const fueSicherKnopf = (k, los) => {
  const t = document.createElement('span'); t.className = 'sk'; t.textContent = 'Sicher?'; k.appendChild(t);
  const label = k.getAttribute('aria-label') || '';
  const zu = () => { k.classList.remove('sicher'); k.setAttribute('aria-label', label); };
  k.addEventListener('click', () => {
    if (!k.classList.contains('sicher')) { k.classList.add('sicher'); k.setAttribute('aria-label', 'Nochmal tippen zum Löschen'); fueHaptik('warning'); clearTimeout(k._t); k._t = setTimeout(zu, 3000); return; }
    clearTimeout(k._t); los();
  });
};
