// SVG room scenes for The Ninth Bell Archive. Each room is one frame,
// drawn from game state: seeded clue counts (bells in the portrait, red
// spines, lit candles, stamped weights) are literally countable on screen.
// Clickable things are <g class="hotspot" data-action="..."> groups.

const ROMAN = ['I', 'II', 'III', 'IV'];

function plaque(x, y, label) {
  return `<g class="plaque"><rect x="${x - 13}" y="${y - 11}" width="26" height="22" rx="4"/>
    <text x="${x}" y="${y + 5}">${label}</text></g>`;
}

function hotspot(action, label, x, y, w, h, inner) {
  return `<g class="hotspot" data-action="${action}" tabindex="0" role="button" aria-label="${label}">
    ${inner}<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></g>`;
}

function smallBell(x, y, s, fill = '#c9a44a') {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -14 C7 -14 9 -6 9 2 L12 10 L-12 10 L-9 2 C-9 -6 -7 -14 0 -14Z" fill="${fill}" stroke="#7a5c1e" stroke-width="1.6"/>
    <circle cx="0" cy="14" r="3.4" fill="#7a5c1e"/><rect x="-3" y="-19" width="6" height="6" rx="2" fill="#7a5c1e"/></g>`;
}

function gear(cx, cy, r, teeth, rot, fill) {
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const a2 = a + Math.PI / teeth;
    const p = (ang, rad) => `${(cx + Math.cos(ang) * rad).toFixed(1)} ${(cy + Math.sin(ang) * rad).toFixed(1)}`;
    d += `${i === 0 ? 'M' : 'L'}${p(a, r)} L${p(a, r * 1.18)} L${p(a2, r * 1.18)} L${p(a2, r)} `;
  }
  return `<g class="gear" style="transform-origin:${cx}px ${cy}px;--rot:${rot}deg">
    <path d="${d}Z" fill="${fill}" stroke="#3a2c14" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="none" stroke="#3a2c14" stroke-width="5" opacity=".45"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.18}" fill="#2c2110"/></g>`;
}

function floorAndWall(top, bottom, floor) {
  let planks = '';
  for (let i = 0; i < 9; i++) {
    planks += `<line x1="${i * 110 - 60}" y1="604" x2="${330 + i * 34}" y2="448" stroke="rgba(0,0,0,.28)" stroke-width="2"/>`;
  }
  let stripes = '';
  for (let i = 0; i < 20; i++) stripes += `<rect x="${i * 44}" width="22" height="448" fill="rgba(255,240,200,.045)"/>`;
  return `<rect width="880" height="448" fill="url(#wall)"/>${stripes}
    <rect y="392" width="880" height="56" fill="rgba(0,0,0,.16)"/>
    <rect y="448" width="880" height="156" fill="${floor}"/>${planks}
    <rect y="440" width="880" height="10" fill="rgba(0,0,0,.35)"/>
    <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".38" r=".75">
      <stop offset="0" stop-color="#ffe9b0" stop-opacity=".20"/><stop offset="1" stop-color="#000" stop-opacity=".34"/>
    </radialGradient></defs>`;
}

function vignette() {
  return `<rect width="880" height="604" fill="url(#glow)" pointer-events="none"/>`;
}

// ---- Room 1: The Reading Room ------------------------------------------
function readingRoom(s) {
  const p = s.puzzles;
  // Bookshelf with a seeded number of red spines among muted ones.
  let books = '';
  const redAt = new Set();
  for (let i = 0; i < p.keypadDigits[2]; i++) {
    redAt.add(Math.floor(((i + 0.5) * 11) / p.keypadDigits[2]));
  }
  const palette = ['#5d6e52', '#71563a', '#46586e', '#6e4a3a', '#556052', '#7a6a42'];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 11; i++) {
      const idx = row * 11 + i;
      const red = row === 1 && redAt.has(i);
      const h = 52 + ((idx * 37) % 14);
      books += `<rect x="${44 + i * 15}" y="${118 + row * 86 - h + 58}" width="12" height="${h}" rx="2"
        fill="${red ? '#b0332c' : palette[idx % palette.length]}" stroke="rgba(0,0,0,.4)"/>
        <line x1="${46 + i * 15}" y1="${132 + row * 86 - h + 58}" x2="${54 + i * 15}" y2="${132 + row * 86 - h + 58}" stroke="#e8d9a8" stroke-width="1.4" opacity=".7"/>`;
    }
    books += `<rect x="34" y="${178 + row * 86}" width="186" height="9" fill="#4a3319"/>`;
  }
  // Portrait: the founder, with a seeded count of bells in the arch.
  let archBells = '';
  for (let i = 0; i < p.keypadDigits[0]; i++) {
    const t = p.keypadDigits[0] === 1 ? 0.5 : i / (p.keypadDigits[0] - 1);
    const x = 278 + t * 104;
    const y = 96 - Math.sin(t * Math.PI) * 22;
    archBells += smallBell(x, y, 0.72);
  }
  // Clock stopped at the seeded hour.
  const hourAngle = (p.clockHour % 12) * 30 - 90;
  const hx = 492 + Math.cos(hourAngle * Math.PI / 180) * 30;
  const hy = 128 + Math.sin(hourAngle * Math.PI / 180) * 30;
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * Math.PI / 180;
    ticks += `<line x1="${492 + Math.cos(a) * 42}" y1="${128 + Math.sin(a) * 42}" x2="${492 + Math.cos(a) * 48}" y2="${128 + Math.sin(a) * 48}" stroke="#3a2c14" stroke-width="2.4"/>`;
  }
  // Mantel candles: seeded number lit of nine.
  let candles = '';
  for (let i = 0; i < 9; i++) {
    const x = 466 + i * 17;
    const lit = i < p.keypadDigits[3];
    candles += `<rect x="${x - 4}" y="238" width="8" height="${26 + (i % 3) * 6}" rx="2" fill="#e9dfc8" stroke="#b8a67e"/>`
      + (lit
        ? `<ellipse class="flame" cx="${x}" cy="${228 - (i % 3) * 6}" rx="4" ry="8" fill="#ffb84d"/>
           <ellipse cx="${x}" cy="${231 - (i % 3) * 6}" rx="1.8" ry="4" fill="#fff3c4"/>`
        : `<line x1="${x}" y1="238" x2="${x}" y2="232" stroke="#555" stroke-width="1.6"/>`);
  }
  const doorOpen = s.flags.keypadOpen;
  return `
  ${floorAndWall('#4b3a2a', '#33261a', '#5a4028')}
  ${hotspot('shelf', 'Search the bookshelf', 28, 84, 198, 368, `
    <rect x="28" y="84" width="198" height="368" rx="6" fill="#3c2812" stroke="#241708" stroke-width="3"/>
    ${books}
    <text class="prop-label" x="127" y="472">BOOKSHELF</text>`)}
  ${plaque(127, 70, ROMAN[2])}
  ${hotspot('portrait', 'Examine the founder portrait', 252, 52, 156, 238, `
    <rect x="252" y="52" width="156" height="238" rx="8" fill="#6d5320" stroke="#3f2f0e" stroke-width="4"/>
    <rect x="264" y="64" width="132" height="214" fill="#2e3a44"/>
    <path d="M264 278 L264 150 Q330 78 396 150 L396 278Z" fill="#22303c"/>
    ${archBells}
    <circle cx="330" cy="176" r="27" fill="#d9b48f"/>
    <path d="M303 176 Q300 138 330 136 Q360 138 357 176 Q356 150 330 148 Q304 150 303 176Z" fill="#4a3421"/>
    <path d="M292 278 Q296 222 330 216 Q364 222 368 278Z" fill="#5c2e35"/>
    <circle cx="319" cy="174" r="3" fill="#2c2110"/><circle cx="341" cy="174" r="3" fill="#2c2110"/>
    <path d="M322 192 Q330 197 338 192" fill="none" stroke="#8a5a44" stroke-width="2.4"/>
    <circle cx="330" cy="232" r="6" fill="#c9a44a"/>
    <text class="prop-label" x="330" y="306">THE FOUNDER</text>`)}
  ${plaque(330, 38, ROMAN[0])}
  ${hotspot('clock', 'Examine the stopped clock', 436, 66, 112, 124, `
    <circle cx="492" cy="128" r="56" fill="#6d5320" stroke="#3f2f0e" stroke-width="4"/>
    <circle cx="492" cy="128" r="50" fill="#efe3c2"/>${ticks}
    <line x1="492" y1="128" x2="${hx}" y2="${hy}" stroke="#2c2110" stroke-width="5" stroke-linecap="round"/>
    <line x1="492" y1="128" x2="492" y2="92" stroke="#2c2110" stroke-width="3" stroke-linecap="round"/>
    <circle cx="492" cy="128" r="5" fill="#7a5c1e"/>
    <text class="prop-label" x="492" y="206">STOPPED CLOCK</text>`)}
  ${plaque(492, 52, ROMAN[1])}
  ${hotspot('candles', 'Examine the mantel candles', 446, 196, 168, 92, `
    <rect x="446" y="272" width="168" height="14" rx="3" fill="#4a3319"/>
    <rect x="460" y="286" width="140" height="64" fill="#241a12"/>
    <path class="hearth" d="M486 350 Q530 306 574 350Z" fill="#e07b2a" opacity=".85"/>
    <path class="hearth" d="M506 350 Q530 322 554 350Z" fill="#ffb84d"/>
    ${candles}
    <text class="prop-label" x="530" y="368">MANTEL</text>`)}
  ${plaque(432, 244, ROMAN[3])}
  ${hotspot('desk', s.flags.drawerOpen ? 'The open desk drawer' : 'Try the locked desk drawer', 452, 352, 252, 118, `
    <rect x="452" y="352" width="252" height="16" rx="4" fill="#5d3f1e"/>
    <rect x="462" y="368" width="232" height="86" fill="#4a3319"/>
    <rect x="560" y="380" width="118" height="52" rx="4" fill="${s.flags.drawerOpen ? '#2c1d0c' : '#5d3f1e'}" stroke="#241708" stroke-width="2.4"/>
    ${s.flags.drawerOpen
      ? '<rect x="566" y="424" width="106" height="10" rx="3" fill="#7a5a2e"/><text class="prop-label" x="619" y="406">OPEN</text>'
      : `<circle cx="619" cy="406" r="8" fill="#c9a44a" stroke="#7a5c1e" stroke-width="2"/><rect x="616" y="406" width="6" height="12" fill="#7a5c1e"/>
         <text class="prop-label" x="619" y="452">LOCKED DRAWER</text>`}
    <rect x="476" y="384" width="58" height="40" rx="3" fill="#e9dfc8" transform="rotate(-4 505 404)"/>
    <line x1="484" y1="396" x2="526" y2="392" stroke="#8a7a55" stroke-width="2"/>
    <line x1="484" y1="406" x2="520" y2="402" stroke="#8a7a55" stroke-width="2"/>
    ${smallBell(505, 356, 0.8)}`)}
  ${hotspot('rug', 'Lift the rug', 238, 472, 330, 74, `
    <polygon points="262,478 544,478 586,544 220,544" fill="#6e2f35" stroke="#c9a44a" stroke-width="3"/>
    <polygon points="292,490 514,490 540,532 266,532" fill="none" stroke="#c9a44a" stroke-width="1.6" opacity=".7"/>
    ${s.flags.rugLifted ? '<polygon points="262,478 360,478 340,544 220,544" fill="#57262b"/>' : ''}
    <text class="prop-label" x="403" y="518">RUG</text>`)}
  ${hotspot('keypad-door', doorOpen ? 'Go through the keypad door' : 'Use the keypad door', 748, 78, 112, 372, `
    <rect x="748" y="78" width="112" height="372" rx="6" fill="${doorOpen ? '#101820' : '#3d4a52'}" stroke="#1c262c" stroke-width="4"/>
    ${doorOpen
      ? '<polygon points="760,450 760,96 812,130 812,450" fill="#7fb2c9" opacity=".28"/><text class="prop-label" x="804" y="470">MECHANISM →</text>'
      : `<rect x="762" y="96" width="84" height="150" rx="4" fill="none" stroke="#2a363e" stroke-width="3"/>
         <rect x="762" y="262" width="84" height="150" rx="4" fill="none" stroke="#2a363e" stroke-width="3"/>
         <rect x="782" y="196" width="44" height="62" rx="6" fill="#18222a" stroke="#c9a44a" stroke-width="2"/>
         <rect x="788" y="202" width="32" height="14" rx="2" fill="#9fd8a8"/>
         ${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<circle cx="${794 + c * 10}" cy="${226 + r * 10}" r="3.2" fill="#c9a44a"/>`).join('')).join('')}
         <text class="prop-label" x="804" y="470">KEYPAD DOOR</text>`}`)}
  ${vignette()}`;
}

// ---- Room 2: The Mechanism Room -----------------------------------------
function mechanismRoom(s) {
  const p = s.puzzles;
  let weights = '';
  p.weights.forEach((w, i) => {
    const x = 404 + i * 68;
    const drop = 120 + w * 9;
    weights += `<line x1="${x}" y1="58" x2="${x}" y2="${drop}" stroke="#999" stroke-width="2.4"/>
      <path d="M${x - 24} ${drop + 56} L${x - 15} ${drop} L${x + 15} ${drop} L${x + 24} ${drop + 56}Z"
        fill="#5a6068" stroke="#2c3138" stroke-width="2.4"/>
      <text class="weight-num" x="${x}" y="${drop + 40}">${w}</text>`;
  });
  const up = s.flags.portcullisUp;
  return `
  ${floorAndWall('#3c4148', '#262a30', '#4a4238')}
  ${gear(150, 150, 62, 12, 0, '#8a6a34')}
  ${gear(268, 104, 42, 10, 18, '#6e7a84')}
  ${gear(238, 232, 50, 11, -12, '#7a5c2e')}
  ${hotspot('weights', 'Examine the hanging weights', 360, 48, 224, 300, `
    <rect x="360" y="48" width="224" height="12" fill="#3a2c14"/>${weights}
    <text class="prop-label" x="472" y="352">COUNTERWEIGHTS</text>`)}
  ${hotspot('wheel', 'The great wheel', 96, 268, 240, 200, `
    <circle cx="216" cy="368" r="86" fill="none" stroke="#8a6a34" stroke-width="16"/>
    ${[0, 45, 90, 135].map((a) => `<line x1="${216 - Math.cos(a * Math.PI / 180) * 80}" y1="${368 - Math.sin(a * Math.PI / 180) * 80}" x2="${216 + Math.cos(a * Math.PI / 180) * 80}" y2="${368 + Math.sin(a * Math.PI / 180) * 80}" stroke="#8a6a34" stroke-width="9"/>`).join('')}
    <rect x="202" y="354" width="28" height="28" fill="#2c2110" stroke="#c9a44a" stroke-width="2"/>
    ${s.flags.crankInstalled || up
      ? '<line x1="216" y1="368" x2="282" y2="320" stroke="#c9a44a" stroke-width="10" stroke-linecap="round"/><circle cx="290" cy="314" r="12" fill="#5d3f1e" stroke="#c9a44a" stroke-width="2"/>'
      : '<text class="prop-label" x="216" y="372">NO HANDLE</text>'}
    <text class="prop-label" x="216" y="486">GREAT WHEEL</text>`)}
  ${hotspot('workbench', 'Search the workbench', 372, 330, 210, 130, `
    <rect x="372" y="392" width="210" height="16" fill="#5d3f1e"/>
    <rect x="384" y="408" width="14" height="52" fill="#4a3319"/><rect x="556" y="408" width="14" height="52" fill="#4a3319"/>
    ${s.taken['brass-frame'] ? '' : '<circle cx="440" cy="372" r="19" fill="none" stroke="#c9a44a" stroke-width="6"/><line x1="454" y1="386" x2="476" y2="398" stroke="#c9a44a" stroke-width="7" stroke-linecap="round"/>'}
    <rect x="492" y="366" width="66" height="26" rx="3" fill="#46586e"/>
    <text class="prop-label" x="477" y="432">WORKBENCH</text>`)}
  ${hotspot('flashlight-hook', 'Take the flashlight', 292, 76, 80, 140, `
    <rect x="327" y="76" width="10" height="24" fill="#2c3138"/>
    ${s.taken.flashlight ? '' : `<g transform="rotate(14 332 140)">
      <rect x="317" y="112" width="30" height="66" rx="7" fill="#8a3324" stroke="#4a1a10" stroke-width="2"/>
      <polygon points="313,112 351,112 343,88 321,88" fill="#c9a44a" stroke="#7a5c1e" stroke-width="2"/>
      <circle cx="332" cy="100" r="7" fill="#5a6068"/></g>`}
    <text class="prop-label" x="332" y="206">FLASHLIGHT</text>`)}
  ${hotspot('toolbox', s.flags.toolboxOpen ? 'The open toolbox' : 'Use the dial toolbox', 596, 384, 196, 96, `
    <rect x="596" y="404" width="196" height="66" rx="9" fill="#7a2e28" stroke="#451713" stroke-width="3"/>
    ${s.flags.toolboxOpen
      ? '<rect x="596" y="372" width="196" height="34" rx="9" fill="#5c211c" stroke="#451713" stroke-width="3"/><text class="prop-label" x="694" y="446">OPEN</text>'
      : `<rect x="596" y="392" width="196" height="24" rx="9" fill="#93392f" stroke="#451713" stroke-width="3"/>
         ${[0, 1, 2].map((i) => `<circle cx="${652 + i * 42}" cy="442" r="16" fill="#18222a" stroke="#c9a44a" stroke-width="2.4"/><text class="dial-num" x="${652 + i * 42}" y="449">?</text>`).join('')}
         <text class="prop-label" x="694" y="492">DIAL TOOLBOX</text>`}`)}
  ${hotspot('portcullis', up ? 'Go through the portcullis' : 'The portcullis', 806, 96, 66, 354, `
    <rect x="806" y="96" width="66" height="354" fill="${up ? '#141c24' : '#20262c'}" stroke="#0e1216" stroke-width="3"/>
    ${up
      ? '<polygon points="812,450 812,150 866,120 866,450" fill="#c9d8e8" opacity=".22"/><text class="prop-label" x="839" y="472">BELLS →</text>'
      : `${[0, 1, 2, 3].map((i) => `<line x1="${820 + i * 14}" y1="104" x2="${820 + i * 14}" y2="442" stroke="#7a828c" stroke-width="5"/>`).join('')}
         ${[0, 1, 2, 3, 4].map((i) => `<line x1="810" y1="${140 + i * 68}" x2="868" y2="${140 + i * 68}" stroke="#7a828c" stroke-width="5"/>`).join('')}
         <text class="prop-label" x="839" y="472">PORTCULLIS</text>`}`)}
  ${hotspot('back-reading', 'Back to the Reading Room', 8, 452, 120, 52, `
    <rect x="8" y="452" width="120" height="44" rx="8" fill="rgba(20,16,10,.72)" stroke="#c9a44a"/>
    <text class="nav-label" x="68" y="480">← READING</text>`)}
  ${vignette()}`;
}

// ---- Room 3: The Bell Chamber -------------------------------------------
function bellRoom(s) {
  const bells = [0, 1, 2, 3].map((i) => {
    const x = 252 + i * 128;
    const rung = s.flags.bellsRung;
    return hotspot(`bell-${i}`, `Ring bell ${'ABCD'[i]}`, x - 52, 96, 104, 190, `
      <line x1="${x}" y1="58" x2="${x}" y2="128" stroke="#999" stroke-width="3"/>
      <g class="big-bell" style="transform-origin:${x}px 128px">
        <path d="M${x} 128 C${x + 34} 128 ${x + 40} 168 ${x + 40} 196 L${x + 50} 232 L${x - 50} 232 L${x - 40} 196 C${x - 40} 168 ${x - 34} 128 ${x} 128Z"
          fill="${rung ? '#d9b45a' : '#b8933f'}" stroke="#6d5320" stroke-width="3"/>
        <path d="M${x - 38} 206 L${x + 38} 206" stroke="#6d5320" stroke-width="3"/>
        <circle cx="${x}" cy="244" r="10" fill="#6d5320"/>
      </g>
      <circle cx="${x}" cy="282" r="17" fill="#18222a" stroke="#c9a44a" stroke-width="2.4"/>
      <text class="bell-letter" x="${x}" y="290">${'ABCD'[i]}</text>`);
  }).join('');
  const progress = s.flags.bellsRung
    ? '<text class="prop-label" x="444" y="330">THE LATCH IS THROWN ✓</text>'
    : `<text class="prop-label" x="444" y="330">SEQUENCE ${'●'.repeat(s.bellProgress)}${'○'.repeat(5 - s.bellProgress)}</text>`;
  return `
  ${floorAndWall('#2e3440', '#1c2129', '#3c3830')}
  <path d="M180 448 L180 140 Q444 20 708 140 L708 448" fill="none" stroke="#141a21" stroke-width="26"/>
  <rect x="170" y="48" width="548" height="16" fill="#3a2c14"/>
  ${bells}
  ${progress}
  ${hotspot('exit-door', 'Try the exit door', 36, 130, 128, 320, `
    <rect x="36" y="130" width="128" height="320" rx="8" fill="${s.won ? '#f4e2ae' : '#31404a'}" stroke="#141d24" stroke-width="4"/>
    ${s.won
      ? '<text class="prop-label" x="100" y="300">DAWN</text>'
      : `<rect x="52" y="150" width="96" height="130" fill="none" stroke="#22303a" stroke-width="3"/>
         <rect x="52" y="296" width="96" height="130" fill="none" stroke="#22303a" stroke-width="3"/>
         <circle cx="100" cy="288" r="17" fill="#18222a" stroke="${s.flags.bellsRung ? '#9fd8a8' : '#c9a44a'}" stroke-width="3"/>
         <rect x="96" y="288" width="8" height="18" fill="#c9a44a"/>
         <text class="prop-label" x="100" y="160">EXIT</text><text class="prop-label" x="100" y="440">IRON LOCK</text>`}`)}
  ${hotspot('lectern', 'Read the sheet music', 330, 356, 150, 118, `
    <polygon points="348,356 462,356 448,414 362,414" fill="#e9dfc8" stroke="#b8a67e" stroke-width="2"/>
    ${[0, 1, 2, 3].map((r) => `<line x1="360" y1="${368 + r * 11}" x2="450" y2="${368 + r * 11}" stroke="#8a7a55" stroke-width="1.4"/>`).join('')}
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${374 + i * 17}" cy="${392 - (i % 3) * 9}" r="4" fill="#2c2110"/>`).join('')}
    <polygon points="392,414 418,414 428,474 382,474" fill="#4a3319"/>
    <text class="prop-label" x="405" y="496">SHEET MUSIC</text>`)}
  ${hotspot('dark-corner', 'Search behind the great bell', 700, 210, 168, 250, `
    <path d="M724 448 L724 300 Q784 226 844 300 L844 448Z" fill="#0a0d11" stroke="#232a33" stroke-width="3"/>
    ${s.taken['iron-key']
      ? '<text class="prop-label" x="784" y="380">EMPTY HOOK</text>'
      : `<g opacity="${s.flags.darkSearched ? 1 : 0.16}">
           <circle cx="784" cy="330" r="15" fill="none" stroke="#c9d2dc" stroke-width="6"/>
           <line x1="784" y1="345" x2="784" y2="398" stroke="#c9d2dc" stroke-width="8"/>
           <line x1="784" y1="382" x2="806" y2="382" stroke="#c9d2dc" stroke-width="7"/>
           <line x1="784" y1="398" x2="802" y2="398" stroke="#c9d2dc" stroke-width="7"/></g>`}
    <text class="prop-label" x="784" y="478">DARK CORNER</text>`)}
  ${hotspot('plaque', 'Read the plaque', 540, 356, 140, 84, `
    <rect x="540" y="356" width="140" height="84" rx="6" fill="#5a6068" stroke="#2c3138" stroke-width="3"/>
    <text class="plaque-text" x="610" y="386">NINE BELLS WERE CAST.</text>
    <text class="plaque-text" x="610" y="406">EIGHT HANG IN THE TOWER.</text>
    <text class="plaque-text" x="610" y="426">THE NINTH KEEPS THIS ROOM.</text>`)}
  ${hotspot('back-mechanism', 'Back to the Mechanism Room', 8, 452, 150, 52, `
    <rect x="8" y="452" width="150" height="44" rx="8" fill="rgba(20,16,10,.72)" stroke="#c9a44a"/>
    <text class="nav-label" x="83" y="480">← MECHANISM</text>`)}
  ${vignette()}`;
}

export function roomSvg(state) {
  const scene = state.room === 'reading'
    ? readingRoom(state)
    : state.room === 'mechanism'
      ? mechanismRoom(state)
      : bellRoom(state);
  return `<svg viewBox="0 0 880 604" role="img" aria-label="${state.room} room scene" preserveAspectRatio="xMidYMid meet">${scene}</svg>`;
}
