const fueFeiern = (wurzel, text, figuren) => {
  fueHaptik('heavy'); setTimeout(() => fueHaptik('success'), 180);
  const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden';
  const t = document.createElement('div'); t.textContent = text;
  t.style.cssText = 'position:absolute;left:50%;top:38%;transform:translate(-50%,-50%) scale(.6);background:var(--card-background-color);color:var(--primary-text-color);border:1px solid var(--divider-color);box-shadow:0 10px 30px rgba(0,0,0,.45);border-radius:12px;padding:14px 22px;font-size:20px;font-weight:600;opacity:0;white-space:nowrap';
  box.appendChild(t); wurzel.appendChild(box);
  const S = fueSzene(wurzel, { box, baer: figuren === 'wagen' });
  if (figuren === 'wagen' && !ruhig && !fueBaerAus()) fueBaerWagen(S, 4200);
  else if (figuren && figuren.length && figuren !== 'wagen') {
    const f = document.createElement('div');
    f.style.cssText = 'position:absolute;left:50%;top:38%;transform:translate(-50%,-125%);display:flex;align-items:flex-end;gap:6px;font-size:64px;line-height:1;opacity:0';
    box.appendChild(f);
    f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 2400, fill: 'forwards' });
    figuren.forEach((z, i) => {
      const e = document.createElement('span'); e.textContent = z;
      if (i === Math.floor(figuren.length / 2)) e.style.fontSize = '78px';
      f.appendChild(e);
      if (!ruhig) {
        const mitte = i === Math.floor(figuren.length / 2);
        e.animate(mitte
          ? [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0deg)' }]
          : [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px) rotate(' + (i < figuren.length / 2 ? '-' : '') + '10deg)' }, { transform: 'translateY(0)' }],
        { duration: mitte ? 600 : 520, delay: i * 90, iterations: 4, easing: 'ease-in-out' });
      }
    });
  }
  t.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.05)', offset: 0.25 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.8 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }], { duration: figuren === 'wagen' ? 4100 : 2200, easing: 'ease-out', fill: 'forwards' });
  if (!ruhig) {
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#f08a4b', '#ff6e9c', '#4fc7d9', '#8d63d6'];
    const w = window.innerWidth; const h = window.innerHeight;
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('i');
      const g = 6 + Math.random() * 6;
      c.style.cssText = `position:absolute;left:${w / 2}px;top:${h * 0.62}px;width:${g}px;height:${g * (Math.random() < 0.5 ? 1 : 0.45)}px;background:${farben[i % farben.length]};border-radius:${['50%', '999px', '35%'][i % 3]}`;
      box.appendChild(c);
      const winkel = (-90 + (Math.random() - 0.5) * 140) * Math.PI / 180; const v = h * (0.35 + Math.random() * 0.4);
      const zx = Math.cos(winkel) * v; const zy = Math.sin(winkel) * v;
      c.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${zx}px,${zy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${zx * 1.25}px,${zy + h * 0.55}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }
      ], { duration: 1700 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
  }
  S.fx.fueZeit(() => S.ende(250), figuren === 'wagen' ? 4550 : 2550);
};
