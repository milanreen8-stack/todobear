// Sichtbare Höhe ohne Tastatur melden
try { const d = new URLSearchParams(location.search).get('diag'); if (d !== null) { if (d === '0') localStorage.removeItem('fue-diag'); else localStorage.setItem('fue-diag', '1'); } } catch (e) {}
let tastatur = 0;
// Sichtbare Höhe ohne Tastatur an die Karten melden (die Tastatur liegt wegen overlaysContent über der Seite):
// an die Live-Seite im iframe und, ohne Home Assistant, an die Karten hier in der Hülle (fueTastatur hört auf beides)
const hoehe = () => {
  const vv = window.visualViewport; if (!vv) return;
  // Chrome meldet die Tastatur ohne den Maßstab der Seite (ungleich 1 beim Ausgleich des hängenden Zooms, siehe oben)
  const sicht = Math.min(vv.height + vv.offsetTop, window.innerHeight - tastatur / (vv.scale || 1));
  if (document.getElementById('karten').style.display === 'block') try { window.postMessage({ fueSicht: Math.round(sicht) }, location.origin); } catch (e) {}
  const f = document.querySelector('iframe#live'); if (!f) return;
  f.style.height = Math.round(vv.height) + 'px';
  const oben = parseFloat(getComputedStyle(f).paddingTop) || 0;
  try { f.contentWindow.postMessage({ fueSicht: Math.round(sicht - oben) }, location.origin); } catch (e) {}
};
if ('virtualKeyboard' in navigator) {
  try {
    navigator.virtualKeyboard.overlaysContent = true;
    navigator.virtualKeyboard.addEventListener('geometrychange', (e) => { tastatur = (e.target.boundingRect && e.target.boundingRect.height) || 0; hoehe(); setTimeout(hoehe, 200); });
  } catch (e) {}
}
setInterval(hoehe, 1000);
if (window.visualViewport) { window.visualViewport.addEventListener('resize', hoehe); }
