// Material 3 Expressive für die To-Do-App (todo-app-listen, todo-app-einkauf): Farbrollen dunkel/hell, Roboto Flex
// (von der Integration ausgeliefert), gewellte Formen. Die HA-Variablen werden im Shadow-DOM auf die
// Farbrollen umgelegt, damit alle bestehenden Regeln automatisch passen.
const FUE_M3_KEKS = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><path d="M14.0 0.4L15.5 1.2L16.7 2.8L17.7 3.9L19.2 3.7L21.1 3.2L22.7 3.6L23.4 5.1L23.2 7.1L23.4 8.6L24.6 9.4L26.4 10.3L27.4 11.6L26.9 13.2L25.5 14.7L24.6 15.9L25.0 17.3L25.8 19.1L25.8 20.8L24.3 21.7L22.4 21.9L20.9 22.3L20.3 23.6L19.8 25.5L18.7 26.8L17.0 26.6L15.3 25.4L14.0 24.8L12.7 25.4L11.0 26.6L9.3 26.8L8.2 25.5L7.7 23.6L7.1 22.3L5.6 21.9L3.7 21.7L2.2 20.8L2.2 19.1L3.0 17.3L3.4 15.9L2.5 14.7L1.1 13.2L0.6 11.6L1.6 10.3L3.4 9.4L4.6 8.6L4.8 7.1L4.6 5.1L5.3 3.6L6.9 3.2L8.8 3.7L10.3 3.9L11.3 2.8L12.5 1.2Z"/></svg>')}")`;
const fueWahl = (sel, root) => {
  if (sel._wahl) return sel._wahl;
  sel.classList.add('versteckt');
  const k = document.createElement('button'); k.type = 'button'; k.className = 'wahlk';
  const sync = () => {
    const o = sel.options[sel.selectedIndex]; const t = o ? o.textContent : '';
    const em = fueEmoji(t.split(' / ').pop()); k.replaceChildren();
    if (em.e) k.appendChild(fueEmoEl(em.e, 18));
    const sp = document.createElement('span'); sp.className = 'wt'; sp.textContent = em.e ? em.rest : t; k.appendChild(sp);
    const pf = document.createElement('ha-icon'); pf.setAttribute('icon', 'mdi:menu-down'); pf.className = 'wp'; k.appendChild(pf);
  };
  k._sync = sync;
  new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['selected'] });
  sel.addEventListener('change', sync);
  k.addEventListener('click', () => {
    sync();
    const handy = window.innerWidth <= 720;
    const sch = document.createElement('div'); sch.className = 'wahl-s';
    const box = document.createElement('div'); box.className = 'wahl' + (handy ? ' unten' : ''); box.setAttribute('role', 'listbox');
    const zu = () => { sch.remove(); box.remove(); };
    sch.addEventListener('click', zu);
    if (handy) { const g = document.createElement('div'); g.className = 'wgriff'; box.appendChild(g); }
    let gruppe = null;
    [...sel.options].forEach((o) => {
      const teile = o.textContent.split(' / ');
      if (teile.length > 1 && teile[0] !== gruppe) {
        gruppe = teile[0]; const h = document.createElement('div'); h.className = 'wg';
        const em = fueEmoji(gruppe); if (em.e) h.appendChild(fueEmoEl(em.e, 16)); h.appendChild(document.createTextNode(em.e ? em.rest : gruppe)); box.appendChild(h);
      } else if (teile.length === 1) gruppe = null;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wo' + (teile.length > 1 ? ' kind' : '') + (o.value === sel.value ? ' an' : '');
      b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(o.value === sel.value));
      const em = fueEmoji(teile[teile.length - 1]); if (em.e) b.appendChild(fueEmoEl(em.e, 20));
      const sp = document.createElement('span'); sp.textContent = em.e ? em.rest : teile[teile.length - 1]; b.appendChild(sp);
      if (o.value === sel.value) { const h = document.createElement('ha-icon'); h.setAttribute('icon', 'mdi:check'); h.className = 'wh'; b.appendChild(h); }
      b.addEventListener('click', () => { zu(); if (o.value !== sel.value) { sel.value = o.value; sel.dispatchEvent(new Event('change')); } sync(); });
      box.appendChild(b);
    });
    root.append(sch, box);
    if (!handy) {
      const r = k.getBoundingClientRect(); const w = Math.max(r.width, 260);
      box.style.width = w + 'px'; box.style.left = Math.min(r.left, window.innerWidth - w - 12) + 'px';
      const platzUnten = window.innerHeight - r.bottom - 12;
      if (platzUnten > 240 || platzUnten > r.top) { box.style.top = (r.bottom + 6) + 'px'; box.style.maxHeight = Math.max(160, platzUnten) + 'px'; }
      else { box.style.bottom = (window.innerHeight - r.top + 6) + 'px'; box.style.maxHeight = (r.top - 18) + 'px'; }
    }
    const an = box.querySelector('.wo.an'); if (an) an.scrollIntoView({ block: 'center' });
  });
  sel.after(k); sync(); sel._wahl = k; return k;
};
const fueM3Schrift = () => {
  if (document.getElementById('fue-m3-schrift')) return;
  const st = document.createElement('style'); st.id = 'fue-m3-schrift';
  // Schrift neben der Handy-App, von der Integration unter /todo_app/app ausgeliefert
  const schrift = '/todo_app/app/fonts/roboto-flex.woff2';
  st.textContent = `@font-face{font-family:'Roboto Flex';src:url('${schrift}') format('woff2');font-weight:400 900;font-stretch:100% 125%;font-display:swap}`;
  document.head.appendChild(st);
};
