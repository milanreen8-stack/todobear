/** Am Handy oben herunterziehen löst aktion aus. darf(): gerade erlaubt? */
const fueZiehen = (host, aktion, darf = () => true) => {
  if (host._fueZiehen || host.hasAttribute('eingebettet') || !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || !host.shadowRoot) return;
  host._fueZiehen = true;
  const wurzel = host.shadowRoot;
  let start = null; let dy = 0; let laeuft = false; let ind = null;
  const oben = (pfad) => {
    if ((window.scrollY || 0) > 0 || (document.scrollingElement && document.scrollingElement.scrollTop > 0)) return false;
    return !pfad.some((el) => el instanceof Element && el.scrollTop > 0);
  };
  const verboten = (pfad) => pfad.some((el) => el instanceof Element && (el.matches('input,textarea,[contenteditable],.schleier,.wr.zieht,.wahl,.wahl-s,.awm,.aws,.add .omen') || el.getAttribute('icon') === 'mdi:drag'));
  const zeige = () => {
    if (!ind) {
      ind = document.createElement('div');
      ind.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 6px);z-index:70;width:38px;height:38px;margin-left:-19px;border-radius:50%;background:var(--card-background-color,#1c1c1c);box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0';
      ind.innerHTML = '<ha-icon icon="mdi:refresh" style="--mdc-icon-size:22px;color:var(--primary-color)"></ha-icon>';
      wurzel.appendChild(ind);
    }
    return ind;
  };
  const zurueck = () => { if (!ind) return; ind.style.transition = 'transform .2s,opacity .2s'; ind.style.opacity = '0'; ind.style.transform = 'translateY(0)'; setTimeout(() => { if (ind) ind.style.transition = ''; }, 220); };
  host.addEventListener('touchstart', (e) => {
    start = null;
    if (laeuft || e.touches.length !== 1) return;
    const pfad = e.composedPath();
    if (verboten(pfad) || !oben(pfad) || fueTastatur.messen().unten > 0) return;
    if (!darf()) return;
    start = { x: e.touches[0].clientX, y: e.touches[0].clientY }; dy = 0;
  }, { passive: true });
  host.addEventListener('touchmove', (e) => {
    if (!start) return;
    const ddx = e.touches[0].clientX - start.x; const ddy = e.touches[0].clientY - start.y;
    if (dy === 0 && Math.abs(ddx) > Math.abs(ddy)) { start = null; return; }
    if (ddy <= 0) { dy = 0; if (ind) ind.style.opacity = '0'; return; }
    dy = Math.min(ddy * 0.5, 110);
    if (e.cancelable) e.preventDefault();
    const i = zeige(); i.style.opacity = String(Math.min(1, dy / 70)); i.style.transform = `translateY(${dy}px) rotate(${dy * 3}deg)`;
  }, { passive: false });
  const ende = async () => {
    if (!start) return;
    start = null;
    if (dy < 70) { zurueck(); dy = 0; return; }
    laeuft = true; fueHaptik('light');
    const i = zeige(); i.style.transition = 'transform .2s'; i.style.transform = 'translateY(70px)';
    const dreh = i.firstChild.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 700, iterations: Infinity });
    try { await Promise.race([Promise.resolve().then(aktion), fuePause(5000)]); } catch (x) { /* egal */ }
    dreh.cancel(); zurueck(); laeuft = false; dy = 0;
  };
  host.addEventListener('touchend', ende); host.addEventListener('touchcancel', ende);
};
