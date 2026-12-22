// Text in die Zwischenablage: erst Clipboard-API, sonst (z. B. Android-WebView der HA-App) über ein verstecktes Textfeld.
const fueMerk = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* egal */ } return null; };
