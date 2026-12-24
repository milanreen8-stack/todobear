// Bären der drei Titel (Statistik, Haushalt): Fleißbär (Champion, Checkliste, Bastler), Einkaufsbär (Wagen, Tüte, Korb),
// Speed-Bär (Rennen, Skateboard, Superheld). Stil wie FUE_BAER_SVG. Bewegt per CSS (Klassen tb-*, je Variante tbv-*),
// Drehpunkte relativ zum eigenen Umriss (fill-box). Die Integration schickt dieselben Bären als Bild in der Push am
// Monatsersten (custom_components/todo_app/baeren/, gebaut mit scripts/baeren_png.mjs).
const FUE_TB = (() => {
  const F = '#c98352', D = '#a0602e', DD = '#7b4218', M = '#ffdbc9', E = '#331200';
  const frontKopf = (extra = '', augen = 'auf') => `<circle cx="24" cy="18" r="8" fill="${D}"/><circle cx="56" cy="18" r="8" fill="${D}"/><ellipse cx="40" cy="34" rx="22" ry="18" fill="${F}"/><ellipse cx="40" cy="40" rx="8" ry="5" fill="${M}"/><ellipse cx="40" cy="37" rx="3" ry="2.2" fill="${E}"/>${augen === 'froh' ? `<path d="M29.5 31Q32 27.5 34.5 31M45.5 31Q48 27.5 50.5 31" stroke="${E}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : `<g class="tb-blink"><circle cx="32" cy="30" r="2.2" fill="${E}"/><circle cx="48" cy="30" r="2.2" fill="${E}"/></g>`}<path d="M37 42.2Q40 44.8 43 42.2" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/>${extra}`;
  const frontBeine = `<rect x="28" y="78" width="11" height="16" rx="5.5" fill="${D}"/><rect x="41" y="78" width="11" height="16" rx="5.5" fill="${D}"/>`;
  const frontBauch = `<ellipse cx="40" cy="66" rx="19" ry="16" fill="${F}"/><ellipse cx="40" cy="69" rx="10" ry="9" fill="${M}"/>`;
  const funkel = (x, y, r, c = '#f2c230', d = 0) => `<path class="tb-fk" style="animation-delay:${d}s" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
  const svg = (w, inhalt) => `<svg aria-hidden="true" viewBox="0 0 ${w} 100" width="100%" height="100%" style="display:block;overflow:visible">${inhalt}</svg>`;
  const linien = (x, ys, c = 'rgba(127,127,127,.55)') => ys.map(([y, l], i) => `<rect class="tb-tl" style="animation-delay:${-i * 0.13}s" x="${x - l}" y="${y - 1.5}" width="${l}" height="3" rx="1.5" fill="${c}"/>`).join('');
  // Seitenbär (schaut nach rechts). Winkel null: Glied ohne Grundhaltung, die Bewegung (CSS) gibt den ganzen Winkel vor;
  // dann liegt der Drehpunkt (Hüfte, Schulter) an fester Stelle im Umriss: Bein 33 % 9 %, hinterer Arm 8 % 50 %, vorderer Arm 10 % 50 %.
  const rot = (a, x, y) => (a === null ? '' : ` transform="rotate(${a} ${x} ${y})"`);
  const seit = ({ hb = 0, vb = 0, ha = 0, va = 0, rumpf = 0, vorn = '', kopfExtra = '', hinten = '' } = {}) =>
    `${hinten}<g class="tb-hb"><g${rot(hb, 45, 72)}><rect x="40" y="70" width="10" height="20" rx="5" fill="${DD}"/><ellipse cx="48" cy="89" rx="7" ry="4" fill="${DD}"/></g></g>` +
    `<g transform="rotate(${rumpf} 45 76)"><g class="tb-ha"><g${rot(ha, 56, 44)}><rect x="54" y="40" width="24" height="9" rx="4.5" fill="${DD}"/></g></g>` +
    `<g class="tb-rumpf"><circle cx="25" cy="64" r="4.5" fill="${D}"/><ellipse cx="44" cy="56" rx="20" ry="23" fill="${F}"/><ellipse cx="52" cy="60" rx="8" ry="14" fill="${M}"/>` +
    `<circle cx="40" cy="9" r="5.5" fill="${DD}"/><circle cx="45" cy="8" r="7" fill="${D}"/><ellipse cx="50" cy="22" rx="16" ry="14" fill="${F}"/><ellipse cx="64" cy="26" rx="9" ry="6.5" fill="${M}"/><ellipse cx="72" cy="24" rx="3.2" ry="2.5" fill="${E}"/><circle class="tb-blink" cx="55" cy="18" r="2.3" fill="${E}"/><path d="M64 30.5Q68 32.5 71.5 29.5" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/>${kopfExtra}</g></g>` +
    `<g class="tb-vb"><g${rot(vb, 47, 72)}><rect x="41" y="70" width="11" height="20" rx="5.5" fill="${D}"/><ellipse cx="50" cy="89" rx="7.5" ry="4.2" fill="${D}"/></g></g>` +
    `${vorn}<g transform="rotate(${rumpf} 45 76)"><g class="tb-va"><g${rot(va, 58, 44)}><rect x="55" y="40" width="25" height="10" rx="5" fill="${D}"/><circle cx="79" cy="45" r="5.5" fill="${D}"/></g></g></g>`;
  const baeren = {
    fleiss: [
      { k: 'tbv-fa', svg: svg(100, `<g transform="translate(10 4)"><g class="tb-bob">
        <g class="tb-al"><ellipse cx="18" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(-28 18 44)"/></g><g class="tb-ar"><ellipse cx="62" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(28 62 44)"/></g>
        ${frontBeine}${frontBauch}
        <path d="M33 52L40 63L47 52" stroke="#d93a3a" stroke-width="3.2" fill="none" stroke-linejoin="round"/><circle cx="40" cy="66" r="5.5" fill="#f2c230" stroke="#c98a1b" stroke-width="1.2"/>${funkel(40, 66, 3, '#fff6d0', 0.3)}
        ${frontKopf('<path d="M27 16L29 5L35 11L40 2L45 11L51 5L53 16Z" fill="#f2c230" stroke="#c98a1b" stroke-width="1.2" stroke-linejoin="round"/><circle cx="40" cy="9" r="1.6" fill="#d93a3a"/>', 'froh')}
        </g></g>${funkel(10, 16, 5, '#f2c230', 0)}${funkel(92, 12, 4, '#f2c230', 0.5)}${funkel(90, 46, 3, '#f2c230', 0.9)}${funkel(6, 50, 3, '#f2c230', 1.2)}`) },
      { k: 'tbv-fb', svg: svg(100, `<g transform="translate(8 4)">
        ${frontBeine}${frontBauch}
        <g class="tb-stift"><ellipse cx="61" cy="50" rx="5" ry="9" fill="${D}" transform="rotate(25 61 50)"/><rect x="62" y="26" width="5" height="22" rx="1.5" fill="#f2c230" transform="rotate(25 64.5 37)"/><path d="M66.6 46.5l-1.2 5.2 3.7-3.4z" fill="#331200"/></g>
        <rect x="24" y="52" width="30" height="34" rx="3.5" fill="#8d5a2b"/><rect x="27" y="56" width="24" height="27" rx="1.5" fill="#fffdf7"/><rect x="34" y="50" width="10" height="5" rx="1.5" fill="#9aa0a6"/>
        ${[61, 68.5, 76].map((y, i) => `<path d="M29.5 ${y}l2.2 2.2l4.2-4.6" stroke="${i < 2 ? '#2e7d32' : '#c4c6d0'}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${i === 2 ? `<path class="tb-haken" d="M29.5 ${y}l2.2 2.2l4.2-4.6" stroke="#2e7d32" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<rect x="38" y="${y - 1}" width="${i === 1 ? 9 : 11}" height="2.2" rx="1.1" fill="#c4c6d0"/>`).join('')}
        <ellipse cx="23" cy="70" rx="5" ry="6" fill="${D}"/>
        ${frontKopf('<path class="tb-tropf" d="M63 18q2.6 4.2 0 6.4q-2.6-2.2 0-6.4z" fill="#90caf9"/>')}
        </g>`) },
      { k: 'tbv-fc', svg: svg(110, `
        <path class="tb-licht" d="M33 44L14 72L58 72Z" fill="#ffe08a" opacity=".45"/>
        <g transform="translate(15 2)"><g class="tb-nick">
        <circle cx="24" cy="18" r="8" fill="${D}"/><circle cx="56" cy="18" r="8" fill="${D}"/><ellipse cx="40" cy="62" rx="19" ry="12" fill="${F}"/><ellipse cx="40" cy="64" rx="10" ry="7" fill="${M}"/>
        <ellipse cx="40" cy="34" rx="22" ry="18" fill="${F}"/><ellipse cx="41.5" cy="40" rx="8" ry="5" fill="${M}"/><ellipse cx="42" cy="37" rx="3" ry="2.2" fill="${E}"/>
        <g class="tb-blink"><circle cx="34" cy="30" r="2.2" fill="${E}"/><circle cx="50" cy="30" r="2.2" fill="${E}"/></g>
        <path d="M38 42.2Q41.5 44.6 45 42.2" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/><ellipse cx="44" cy="44.5" rx="2" ry="1.6" fill="#ef7a8a"/>
        <rect x="29" y="23.5" width="8" height="2.4" rx="1.2" fill="${DD}" transform="rotate(-10 33 24.7)"/><rect x="46" y="23.5" width="8" height="2.4" rx="1.2" fill="${DD}" transform="rotate(10 50 24.7)"/>
        </g></g>
        <rect x="2" y="72" width="106" height="6" rx="2" fill="#8d5a2b"/><rect x="8" y="78" width="6" height="20" rx="1.5" fill="#6d4420"/><rect x="96" y="78" width="6" height="20" rx="1.5" fill="#6d4420"/><rect x="66" y="78" width="30" height="14" rx="1.5" fill="#a5703f"/><rect x="77" y="83" width="8" height="2.4" rx="1.2" fill="#6d4420"/>
        <ellipse cx="12" cy="71" rx="8" ry="2.4" fill="#5d5f67"/><path d="M12 70L18 48L31 42" stroke="#5d5f67" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M27 37L40 42L33 49Z" fill="#4f6fbf"/><circle cx="33" cy="45" r="2.2" fill="#fff6c2"/>
        <g class="tb-zahnrad"><circle cx="40" cy="67" r="3.6" fill="none" stroke="#9aa0a6" stroke-width="2.8" stroke-dasharray="1.9 1.25"/><circle cx="40" cy="67" r="1.4" fill="#9aa0a6"/></g><rect x="48" y="67" width="6" height="2" rx="1" fill="#9aa0a6"/>
        <ellipse cx="44" cy="69" rx="7" ry="4.5" fill="${D}"/>
        <g class="tb-robo"><rect x="79" y="52" width="18" height="20" rx="3" fill="#90a4ae"/><rect x="82" y="56" width="12" height="6" rx="1.5" fill="#cfd8dc"/><circle cx="85" cy="59" r="1.3" fill="#37474f"/><circle cx="91" cy="59" r="1.3" fill="#37474f"/>
        <rect x="83" y="42" width="10" height="10" rx="2" fill="#b0bec5"/><line x1="88" y1="42" x2="88" y2="36" stroke="#78909c" stroke-width="1.4"/><circle class="tb-lampe" cx="88" cy="35" r="2.2" fill="#e53935"/><rect x="97" y="58" width="6" height="3.5" rx="1.75" fill="#90a4ae"/></g>
        <g class="tb-werk"><ellipse cx="70" cy="64" rx="9" ry="5" fill="${D}" transform="rotate(-15 70 64)"/><rect x="72" y="58.5" width="7" height="4" rx="1.5" fill="#d93a3a" transform="rotate(-15 75 60.5)"/><rect x="78" y="58" width="6" height="1.6" fill="#c4c6d0" transform="rotate(-15 81 59)"/></g>
        ${funkel(84, 50, 3, '#f2c230', 0)}${funkel(78, 46, 2.2, '#f2c230', 0.5)}${funkel(102, 46, 2.6, '#f2c230', 0.9)}`) },
    ],
    einkauf: [
      { k: 'tbv-ea', svg: svg(124, `<g transform="translate(-4 2)">
        <g class="tb-bob">${seit({ hb: null, vb: null, ha: 4, va: 0, rumpf: 8 })}</g>
        <g class="tb-wagen"><g class="tb-ware"><ellipse cx="98" cy="37" rx="4.5" ry="14" fill="#e0a458" transform="rotate(35 98 37)"/><path d="M95 30l3 2M99 34l3 2M103 38l3 2" stroke="#b97a32" stroke-width="1.2"/>
        <circle cx="113" cy="41" r="6.5" fill="#e53935"/><path d="M113 34.5q2-3 5-3" stroke="#2e7d32" stroke-width="1.8" fill="none"/>
        <circle cx="90" cy="43" r="7" fill="#66bb6a"/><circle cx="94" cy="40" r="5" fill="#81c784"/></g>
        <path d="M82 40L86 44L124 44L119 68L91 68Z" fill="rgba(144,164,174,.25)" stroke="#5d5f67" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M93 50L122 50M95 56L121 56M97 62L120 62M100 44L102 68M109 44L109 68M118 44L116 68" stroke="#5d5f67" stroke-width="1.1"/>
        <path d="M91 68L93 76L118 76" stroke="#5d5f67" stroke-width="2.4" fill="none" stroke-linejoin="round"/></g><circle cx="97" cy="82" r="4.5" fill="#44474e"/><circle cx="115" cy="82" r="4.5" fill="#44474e"/>
        </g>`) },
      { k: 'tbv-eb', svg: svg(100, `<g transform="translate(4 4)"><g class="tb-bob">
        <g class="tb-al"><ellipse cx="18" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(-30 18 44)"/></g>
        ${frontBeine}${frontBauch}
        <g class="tb-lauch"><ellipse cx="68" cy="34" rx="4.5" ry="17" fill="#e0a458" transform="rotate(16 68 34)"/><path d="M63 27l4 1.5M64.5 33l4 1.5M66 39l4 1.5" stroke="#b97a32" stroke-width="1.2"/>
        <path d="M78 52Q80 30 88 22" stroke="#43a047" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M80 50Q86 34 95 30" stroke="#66bb6a" stroke-width="3.5" fill="none" stroke-linecap="round"/><rect x="74" y="44" width="7" height="12" rx="3" fill="#f1f0e8"/></g>
        <path d="M52 52L88 52L86 90L54 90Z" fill="#d7a86e"/><path d="M52 52L88 52L87.5 57L52.5 57Z" fill="#c08f52"/><path d="M60 70q10 4 20 0" stroke="#c08f52" stroke-width="1.5" fill="none"/>
        <ellipse cx="56" cy="68" rx="9" ry="5.5" fill="${D}" transform="rotate(-10 56 68)"/>
        ${frontKopf('', 'froh')}
        </g></g>`) },
      { k: 'tbv-ec', svg: svg(100, `<g transform="translate(12 4)">
        ${frontBeine}${frontBauch}
        <g class="tb-korb"><path d="M2 56Q12 40 24 56" stroke="#a66a2c" stroke-width="2.6" fill="none"/>
        <circle cx="8" cy="57" r="5" fill="#e53935"/><rect x="14" y="48" width="5" height="12" rx="2" fill="#43a047"/><rect x="15" y="46" width="3" height="3" rx="1" fill="#2e7d32"/>
        <path d="M0 58L26 58L23 74L3 74Z" fill="#c98a4b"/><path d="M1.5 63h23M2.5 68.5h21.5M7 58l1 16M13 58v16M19 58l-1 16" stroke="#a66a2c" stroke-width="1"/></g>
        <ellipse cx="20" cy="56" rx="7" ry="5" fill="${D}" transform="rotate(-35 20 56)"/>
        <g class="tb-zettel"><path d="M58 58L70 58L71 86Q71 92 66 96L56 96Q61 92 60 86Z" fill="#fffdf7" stroke="#c4c6d0" stroke-width=".8"/>
        ${[63, 68, 73, 78, 83].map((y, i) => `<rect x="${60.5 + (i > 2 ? 0.5 : 0)}" y="${y}" width="${i % 2 ? 6 : 8}" height="1.6" rx=".8" fill="#9aa0a6"/>`).join('')}</g>
        <ellipse cx="60" cy="60" rx="7" ry="5" fill="${D}" transform="rotate(30 60 60)"/>
        ${frontKopf()}
        </g>`) },
    ],
    tempo: [
      { k: 'tbv-sa', svg: svg(110, `<g transform="translate(18 2)"><g class="tb-bob">
        ${seit({ hb: null, vb: null, ha: null, va: null, rumpf: 14 })}
        </g></g>${linien(30, [[30, 18], [44, 26], [58, 14], [72, 22]])}<circle class="tb-staub" cx="34" cy="92" r="5" fill="rgba(158,158,158,.35)"/><circle class="tb-staub" style="animation-delay:-.17s" cx="24" cy="94" r="3.5" fill="rgba(158,158,158,.3)"/><circle class="tb-staub" style="animation-delay:-.34s" cx="16" cy="95" r="2.2" fill="rgba(158,158,158,.25)"/>`) },
      { k: 'tbv-sb', svg: svg(110, `<g class="tb-bob"><g transform="translate(16 -4)">
        ${seit({ hb: 8, vb: -6, ha: -60, va: -35, rumpf: 10, hinten: '<path class="tb-schal" d="M38 34Q22 30 8 36Q16 38 6 44Q22 42 36 40Z" fill="#e53935"/>', kopfExtra: '<rect x="35" y="32" width="24" height="6" rx="3" fill="#e53935"/>' })}
        </g><rect x="34" y="88" width="56" height="4.5" rx="2.25" fill="#5c6bc0"/><circle cx="44" cy="96" r="3.4" fill="#44474e"/><circle cx="80" cy="96" r="3.4" fill="#44474e"/></g>${linien(26, [[50, 16], [64, 22], [80, 14]])}`) },
      { k: 'tbv-sc', svg: svg(124, `<g transform="translate(0 6)"><g class="tb-bob">
        <path class="tb-cape" d="M68 40Q40 30 14 22Q24 34 10 40Q26 44 14 56Q42 54 66 52Z" fill="#e53935"/><g class="tb-cape" style="animation-delay:-.07s"><path d="M34 34l-6 9h6l-4 9l10-12h-6l4-6z" fill="#f2c230"/></g>
        <rect x="26" y="52" width="24" height="10" rx="5" fill="${DD}"/><ellipse cx="25" cy="57" rx="4.2" ry="6" fill="${DD}"/>
        <ellipse cx="58" cy="54" rx="22" ry="14" fill="${F}"/><ellipse cx="60" cy="60" rx="13" ry="6" fill="${M}"/>
        <rect x="28" y="60" width="26" height="11" rx="5.5" fill="${D}"/><ellipse cx="27" cy="65.5" rx="4.5" ry="6.5" fill="${D}"/>
        <circle cx="76" cy="31" r="5.5" fill="${DD}"/><circle cx="81" cy="30" r="7" fill="${D}"/><ellipse cx="86" cy="44" rx="16" ry="14" fill="${F}"/><ellipse cx="100" cy="48" rx="9" ry="6.5" fill="${M}"/><ellipse cx="108" cy="46" rx="3.2" ry="2.5" fill="${E}"/><circle class="tb-blink" cx="91" cy="40" r="2.3" fill="${E}"/><path d="M100 52.5Q104 54.5 107.5 51.5" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <rect x="74" y="52" width="36" height="9.5" rx="4.75" fill="${D}"/><circle cx="110" cy="56.75" r="5.8" fill="${D}"/>
        </g></g>${linien(12, [[40, 10], [56, 12], [72, 8]])}`) },
    ],
  };
  // Bären für „Das ist neu“, passend zum Thema ihres Kastens (nicht Teil der Statistik)
  const pfote = (x, y, w) => `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="7.5" fill="${D}" transform="rotate(${w} ${x} ${y})"/>`;
  const vorn = (davor, kopf = '', augen = 'auf') => `${frontBeine}${frontBauch}${davor}${frontKopf(kopf, augen)}`;
  const blatt = {
    // Spricht mit dem Lautsprecher, daneben die Liste, auf der es landet
    alexa: { k: 'tbv-fa', svg: svg(262, `<g transform="translate(0 4)"><g class="tb-bob">${pfote(19, 56, 20)}<g class="tb-ar"><ellipse cx="62" cy="46" rx="5.5" ry="9" fill="${D}" transform="rotate(38 62 46)"/></g>${vorn('')}<ellipse cx="40" cy="43.5" rx="3.6" ry="2.8" fill="${E}"/></g></g>
      <path d="M84 6H124A9 9 0 0 1 133 15V37A9 9 0 0 1 124 46H88L73 53L76 40V15A9 9 0 0 1 84 6Z" fill="#fffdf7"/><path d="M97 21L104 13L111 21V39H97Z" fill="#90caf9"/><path d="M97 21H111V26H97Z" fill="#1e88e5"/><rect x="101" y="9.5" width="6" height="4.5" rx="1" fill="#1e88e5"/>
      <rect x="142" y="50" width="48" height="46" rx="18" fill="#5f6b7a"/><ellipse cx="166" cy="59" rx="20" ry="7.5" fill="#3c4653" stroke="#4fd8eb" stroke-width="3.2"/><path class="tb-fk" d="M154 42Q166 31 178 42M160 48.500Q166 43 172 48.5" stroke="#4fd8eb" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="206" y="26" width="54" height="70" rx="8" fill="#fffdf7"/>${[43, 61, 79].map((y, i) => `<path d="M213 ${y}l3.5 3.500l6.5-7" stroke="${i < 2 ? '#2e7d32' : '#c4c6d0'}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="229" y="${y - 2.5}" width="23" height="5" rx="2.5" fill="#9aa0a6"/>`).join('')}`) },
    // Hält einen Ordner mit Icon, wie die Gruppen in der Seitenleiste
    ordner: { k: 'tbv-fb', svg: svg(100, `<g transform="translate(10 4)">${vorn(`<path d="M12 54a4 4 0 0 1 4-4H31L36 55H64a4 4 0 0 1 4 4V84a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4Z" fill="#1e88e5"/><rect x="12" y="59" width="56" height="29" rx="4" fill="#64b5f6"/><path d="M40 82C31 75.5 32.5 66.5 37 66.500Q39 66.5 40 69Q41 66.5 43 66.500C47.5 66.5 49 75.5 40 82Z" fill="#fffdf7"/>${pfote(13, 71, 0)}${pfote(67, 71, 0)}`)}</g>`) },
    // Malt mit Pinsel und Palette
    farbe: { k: 'tbv-fb', svg: svg(100, `<g transform="translate(10 4)">${vorn(`<path d="M8 66C6 54 20 48 32 51C44 54 46 66 38 69C33 71 36 76 31 80C22 85 10 78 8 66Z" fill="#e8c39e" stroke="#8d5a2b" stroke-width="1.5"/><circle cx="17" cy="60" r="4" fill="#e53935"/><circle cx="27" cy="57" r="4" fill="#f2c230"/><circle cx="36" cy="61" r="4" fill="#43a047"/><circle cx="16" cy="70" r="4" fill="#1e88e5"/><circle cx="25" cy="75" r="4" fill="#ab47bc"/>${pfote(28, 67, 60)}<g class="tb-stift"><rect x="66" y="26" width="5" height="34" rx="2.5" fill="#8d5a2b" transform="rotate(18 68 44)"/><path d="M69 29L78 32Q82 22 77 12Q69 19 69 29Z" fill="#1e88e5"/>${pfote(63, 57, 40)}</g>`, '', 'froh')}</g>`) },
    // Sitzt hinter dem Laptop
    pc: { k: 'tbv-fb', svg: svg(100, `<g transform="translate(10 4)">${vorn(`<rect x="10" y="50" width="60" height="38" rx="4" fill="#9aa7b8"/><rect x="13.5" y="53.5" width="53" height="31" rx="2" fill="#b8c4d3"/><ellipse cx="40" cy="72" rx="5.5" ry="4.5" fill="#fffdf7"/><circle cx="32.5" cy="67" r="2.3" fill="#fffdf7"/><circle cx="37.3" cy="63.5" r="2.3" fill="#fffdf7"/><circle cx="42.7" cy="63.5" r="2.3" fill="#fffdf7"/><circle cx="47.5" cy="67" r="2.3" fill="#fffdf7"/><rect x="2" y="87" width="76" height="6" rx="3" fill="#6b7787"/>${pfote(12, 84, 70)}${pfote(68, 84, -70)}`)}</g>`) },
    // Mit Mütze und Tannenbaum, für den Weihnachtsgruß
    weihnacht: { k: 'tbv-fa', svg: svg(150, `<path d="M112 14L94 42H102L86 64H98L80 86H144L126 64H138L122 42H130Z" fill="#3f8f4f" stroke="#3f8f4f" stroke-width="4" stroke-linejoin="round"/><rect x="106" y="88" width="12" height="9" rx="1.5" fill="#7b4218"/>
    <circle cx="104" cy="54" r="3.4" fill="#e53935"/><circle cx="119" cy="48" r="3.4" fill="#f2c230"/><circle cx="98" cy="78" r="3.4" fill="#f2c230"/><circle cx="114" cy="70" r="3.4" fill="#90caf9"/><circle cx="129" cy="79" r="3.4" fill="#e53935"/>${funkel(112, 11, 9, '#f2c230', 0)}
    <g transform="translate(0 4)"><g class="tb-bob"><g class="tb-al"><ellipse cx="18" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(-28 18 44)"/></g><g class="tb-ar"><ellipse cx="62" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(28 62 44)"/></g>
    ${frontBeine}${frontBauch}<path d="M25 51Q40 60 55 51" stroke="#d93a3a" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${frontKopf('<path d="M22 20Q26 -4 48 -3Q62 -2 67 13Q59 9 54 9L58 20Z" fill="#d93a3a"/><rect x="19" y="15.5" width="42" height="8" rx="4" fill="#fffdf7"/><circle cx="67" cy="14" r="5" fill="#fffdf7"/>', 'froh')}</g></g>`) },
  };
  for (const vs of [...Object.values(baeren), Object.values(blatt)]) vs.forEach((v) => { v.svg = v.svg.replace('<svg ', `<svg class="tb ${v.k}" `); });
  return { baeren, blatt, css: `.tb [class^="tb-"]{transform-box:fill-box}.tb-fk{transform-origin:50% 50%;animation:tbfk 1.6s ease-in-out infinite}@keyframes tbfk{0%,100%{transform:scale(.55);opacity:.5}50%{transform:scale(1.1);opacity:1}}.tb-blink{transform-origin:50% 50%;animation:tbbl 4s infinite}@keyframes tbbl{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.1)}}.tb-tl{animation:tbtl .52s linear infinite}@keyframes tbtl{0%{transform:translateX(6px);opacity:0}25%{opacity:1}100%{transform:translateX(-10px);opacity:0}}.tbv-fa .tb-bob{animation:tbbob .55s ease-in-out infinite alternate}.tbv-fa .tb-al{transform-origin:85% 85%;animation:tbwl .55s ease-in-out infinite alternate}.tbv-fa .tb-ar{transform-origin:15% 85%;animation:tbwr .55s ease-in-out infinite alternate}@keyframes tbbob{from{transform:translateY(0)}to{transform:translateY(-2.5px)}}@keyframes tbwl{from{transform:rotate(8deg)}to{transform:rotate(-14deg)}}@keyframes tbwr{from{transform:rotate(-8deg)}to{transform:rotate(14deg)}}.tbv-fb .tb-stift{transform-origin:10% 100%;animation:tbsch .18s ease-in-out infinite alternate}@keyframes tbsch{from{transform:rotate(-5deg)}to{transform:rotate(4deg)}}.tbv-fb .tb-haken{stroke-dasharray:10;animation:tbhk 2.6s ease-in-out infinite}@keyframes tbhk{0%,35%{stroke-dashoffset:10}60%,92%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}.tbv-fb .tb-tropf{animation:tbtr 1.8s ease-in infinite}@keyframes tbtr{0%,30%{transform:translateY(0);opacity:0}40%{opacity:1}100%{transform:translateY(9px);opacity:0}}.tbv-fc .tb-werk{transform-origin:20% 60%;animation:tbdr .22s ease-in-out infinite alternate}@keyframes tbdr{from{transform:rotate(-7deg)}to{transform:rotate(6deg) translateX(.6px)}}.tbv-fc .tb-nick{transform-origin:50% 80%;animation:tbni 1.4s ease-in-out infinite alternate}@keyframes tbni{from{transform:rotate(0)}to{transform:rotate(4deg) translateY(1px)}}.tbv-fc .tb-lampe{animation:tbla2 .9s steps(1) infinite}@keyframes tbla2{0%{fill:#e53935}50%{fill:#ffcdd2}}.tbv-fc .tb-licht{animation:tbli 2.2s ease-in-out infinite alternate}@keyframes tbli{from{opacity:.35}to{opacity:.55}}.tbv-fc .tb-zahnrad{transform-origin:50% 50%;animation:tbzr 3s linear infinite}@keyframes tbzr{to{transform:rotate(360deg)}}.tbv-fc .tb-robo{transform-origin:50% 100%;animation:tbrw .22s ease-in-out infinite alternate}@keyframes tbrw{from{transform:rotate(0)}to{transform:rotate(1.2deg)}}.tbv-ea .tb-hb,.tbv-ea .tb-vb{transform-origin:33% 9%;animation:tbgeh .8s ease-in-out infinite}.tbv-ea .tb-vb{animation-delay:-.4s}@keyframes tbgeh{0%,100%{transform:rotate(24deg)}50%{transform:rotate(-20deg)}}.tbv-ea .tb-bob{animation:tbhop .4s ease-in-out infinite}@keyframes tbhop{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}.tbv-ea .tb-wagen{animation:tbwg .4s ease-in-out infinite alternate}@keyframes tbwg{from{transform:translateY(0)}to{transform:translateY(-1px)}}.tbv-ea .tb-ware{transform-origin:50% 100%;animation:tbwa .8s ease-in-out infinite alternate}@keyframes tbwa{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}.tbv-eb .tb-al{transform-origin:85% 85%;animation:tbwk .32s ease-in-out infinite alternate}@keyframes tbwk{from{transform:rotate(10deg)}to{transform:rotate(-22deg)}}.tbv-eb .tb-lauch{transform-origin:0% 100%;animation:tbla 1.1s ease-in-out infinite alternate}@keyframes tbla{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}.tbv-eb .tb-bob{animation:tbbob .64s ease-in-out infinite alternate}.tbv-ec .tb-korb{transform-origin:75% 0%;animation:tbko .8s ease-in-out infinite alternate}@keyframes tbko{from{transform:rotate(-7deg)}to{transform:rotate(6deg)}}.tbv-ec .tb-zettel{transform-origin:30% 0%;animation:tbze .5s ease-in-out infinite alternate}@keyframes tbze{from{transform:rotate(-4deg) skewX(0)}to{transform:rotate(3deg) skewX(-4deg)}}.tbv-sa .tb-hb,.tbv-sa .tb-vb{transform-origin:33% 9%;animation:tbrn .44s ease-in-out infinite}.tbv-sa .tb-vb{animation-delay:-.22s}@keyframes tbrn{0%,100%{transform:rotate(55deg)}50%{transform:rotate(-50deg)}}.tbv-sa .tb-ha{transform-origin:8% 50%;animation:tbra .44s ease-in-out infinite}.tbv-sa .tb-va{transform-origin:10% 50%;animation:tbra .44s ease-in-out infinite;animation-delay:-.22s}@keyframes tbra{0%,100%{transform:rotate(25deg)}50%{transform:rotate(125deg)}}.tbv-sa .tb-bob{animation:tbsp .22s ease-in-out infinite}@keyframes tbsp{0%,100%{transform:translateY(1px)}50%{transform:translateY(-4px)}}.tbv-sa .tb-staub{transform-origin:50% 50%;animation:tbst .44s ease-out infinite}@keyframes tbst{0%{transform:translateX(4px) scale(.4);opacity:.9}100%{transform:translateX(-10px) scale(1.4);opacity:0}}.tbv-sb .tb-bob{animation:tbsk .3s ease-in-out infinite alternate}@keyframes tbsk{from{transform:translateY(0) rotate(0)}to{transform:translateY(-1.5px) rotate(-1deg)}}.tbv-sb .tb-schal{transform-origin:100% 30%;animation:tbsc .16s ease-in-out infinite alternate}@keyframes tbsc{from{transform:scaleY(1) rotate(0)}to{transform:scaleY(.7) rotate(5deg)}}.tbv-sc .tb-bob{animation:tbfl 1s ease-in-out infinite alternate}@keyframes tbfl{from{transform:translateY(2px) rotate(1deg)}to{transform:translateY(-3px) rotate(-2deg)}}.tbv-sc .tb-cape{transform-origin:100% 50%;animation:tbca .14s ease-in-out infinite alternate}@keyframes tbca{from{transform:scaleY(1) skewY(0)}to{transform:scaleY(.82) skewY(-6deg)}}@media (prefers-reduced-motion:reduce){.tb *{animation:none!important}}` };
})();
