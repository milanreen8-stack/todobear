const fueNotizEl = (n) => (n.nodeType === 1 ? n : n.parentElement);
/** Lage der Schreibmarke in der Notiz, ohne Schreibmarke null. In leeren Zeilen hat sie selbst keine, dann gilt das Element daneben */
const fueNotizMarke = (ed) => {
  const r = fueNotizBereich(ed); if (!r) return null;
  const c = r.getClientRects()[0]; if (c) return c;
  const n = r.startContainer; if (n.nodeType !== 1) return fueNotizEl(n).getBoundingClientRect();
  const k = n.childNodes[r.startOffset] || n.lastChild; if (!k) return n.getBoundingClientRect();
  const x = document.createRange(); x.selectNode(k); return x.getBoundingClientRect();
};
const fueNotizBefehl = (cmd, wert) => { try { document.execCommand('styleWithCSS', false, false); } catch (e) { /* egal */ } try { return document.execCommand(cmd, false, wert); } catch (e) { return false; } };
const fueNotizAuspacken = (a) => { const p = a.parentNode; if (!p) return; while (a.firstChild) p.insertBefore(a.firstChild, a); p.removeChild(a); };
