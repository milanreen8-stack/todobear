// Seite „Noch nichts gespeichert“
const versionZeigen = () => {
  const el = document.getElementById('leerver');
  const sp = (window.caches ? caches.keys() : Promise.resolve([])).then((ks) => ks.filter((k) => k.startsWith('todo-app-')).map((k) => k.replace('todo-app-', '')).join(', ')).catch(() => '');
  sp.then((k) => { el.textContent = 'App ' + STAND + (k ? ' · Speicher ' + k : ''); });
};
const leerGrund = async () => {
  const g = await netzGrund();
  document.getElementById('leerpill').textContent = g.kurz; document.getElementById('leergrund').textContent = g.lang;
};
const zeigeLeer = async () => {
  startAuf(null); document.getElementById('leer').style.display = 'flex'; fueEigen = true; fueStatusleiste(); versionZeigen();
  const b = document.getElementById('leerneu');
  b.onclick = async () => {
    // Sofort prüfen statt auf die nächste Runde (alle 3 s) zu warten; antwortet Home Assistant, lädt die Seite neu
    b.disabled = true; document.getElementById('leerneut').textContent = 'Prüft …';
    try { if (await erreichbar(4000)) { location.reload(); return; } await leerGrund(); } finally { b.disabled = false; document.getElementById('leerneut').textContent = 'Erneut versuchen'; }
  };
  await leerGrund();
};
