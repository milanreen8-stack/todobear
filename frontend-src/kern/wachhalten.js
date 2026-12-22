const fueWach = (() => {
  let an = false, sperre = null, video = null;
  const holen = () => {
    if (!an || document.hidden) return;
    if (window.isSecureContext && navigator.wakeLock && !sperre) {
      navigator.wakeLock.request('screen').then((s) => { sperre = s; s.addEventListener('release', () => { sperre = null; }); }).catch(() => {});
      return;
    }
    if (!window.isSecureContext || !navigator.wakeLock) {
      if (!video) {
        video = document.createElement('video');
        video.src = '/local/fue-wach.mp4'; video.muted = true; video.loop = true; video.playsInline = true;
        video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
        video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';
        document.body.appendChild(video);
      }
      video.play().catch(() => {});
    }
  };
  document.addEventListener('visibilitychange', holen);
  return (wert) => {
    an = !!wert;
    if (an) { holen(); return; }
    if (sperre) { sperre.release().catch(() => {}); sperre = null; }
    if (video) { video.pause(); video.remove(); video = null; }
  };
})();
