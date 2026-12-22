// Dateien an Aufgaben: Größe, Symbol, Vorschaubild (JPEG, 96 px), „werden gerade Dateien gezogen?“
const fueGroesse = (b) => { const [t, e] = b >= 1048576 ? [b / 1048576, 'MB'] : [Math.max(1, b / 1024), 'KB']; return `${t.toLocaleString(fueLoc(), { maximumFractionDigits: t < 10 && e === 'MB' ? 1 : 0 })} ${e}`; };
const fueDateiSymbol = (t) => {
  const s = String(t || '');
  if (s === 'application/pdf') return 'mdi:file-pdf-box';
  if (s.startsWith('image/')) return 'mdi:image-outline';
  if (s.startsWith('video/')) return 'mdi:movie-outline';
  if (s.startsWith('audio/')) return 'mdi:music-note';
  if (/excel|spreadsheet|csv/.test(s)) return 'mdi:file-excel-outline';
  if (/word|opendocument\.text/.test(s)) return 'mdi:file-word-outline';
  return 'mdi:file-outline';
};
const fueDateiKlein = async (datei) => {
  if (!datei || !/^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(datei.type)) return null;
  const b = await createImageBitmap(datei); const k = Math.min(b.width, b.height); const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 96); g.imageSmoothingQuality = 'high';
  g.drawImage(b, (b.width - k) / 2, (b.height - k) / 2, k, k, 0, 0, 96, 96); b.close();
  return new Promise((r) => { c.toBlob(r, 'image/jpeg', 0.8); });
};
const fueHatDateien = (ev) => !!ev.dataTransfer && [...ev.dataTransfer.types].includes('Files');
