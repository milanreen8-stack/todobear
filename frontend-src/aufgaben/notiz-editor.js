const fueNotizEl = (n) => (n.nodeType === 1 ? n : n.parentElement);
const fueNotizBefehl = (cmd, wert) => { try { document.execCommand('styleWithCSS', false, false); } catch (e) { /* egal */ } try { return document.execCommand(cmd, false, wert); } catch (e) { return false; } };
const fueNotizAuspacken = (a) => { const p = a.parentNode; if (!p) return; while (a.firstChild) p.insertBefore(a.firstChild, a); p.removeChild(a); };
