// The Ninth Bell Archive — UI. Scenes are hand-drawn SVG; every
// clickable thing comes from the engine's hotspot list, so the
// picture can never promise an action the rules do not allow.

import { createGame, act, hotspots, objective, score, solution, ITEMS, GLYPHS, GLYPH_ICON } from './engine.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'ninth-bell';
const shot = params.get('shot');
let state = createGame(seed);
let selected = [];
let startTime = Date.now();
let frozenElapsed = null;

const $ = (id) => document.getElementById(id);
const scene = $('scene'), spots = $('spots'), logEl = $('log');

// Hotspot anchor points per room (percent of scene).
const POS = {
  study: { painting: [50, 26], book: [24, 52], drawer: [50, 68], matches: [66, 56], candle: [35, 58],
           doorObservatory: [87, 48], doorCellar: [10, 62], fuseBox: [72, 76], vault: [88, 80] },
  observatory: { telescope: [62, 42], chart: [22, 34], levers: [50, 76], cabinet: [85, 58], doorStudy: [10, 66] },
  cellar: { dark: [50, 50], crate: [68, 66], barrels: [26, 62], doorStudy: [10, 40] },
};
const ROOM_NAME = { study: 'The Study', observatory: 'The Observatory', cellar: 'The Cellar' };

function books(x, y, n, seedOff) {
  let s = '';
  const cols = ['#7a3b2e', '#2e5a6b', '#6b5a2e', '#3f6b3a', '#5a2e6b', '#8a6d3b'];
  for (let i = 0; i < n; i++) {
    const h = 52 + ((i * 37 + seedOff) % 26);
    s += `<rect x="${x + i * 17}" y="${y - h}" width="13" height="${h}" rx="2" fill="${cols[(i + seedOff) % cols.length]}"/>`;
  }
  return s;
}

function sceneSVG() {
  const f = state.flags, p = state.puzzle;
  if (state.room === 'study') {
    const c = p.corners;
    return `
    <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#232a52"/><stop offset="1" stop-color="#141830"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".45" r=".75">
      <stop offset="0" stop-color="#f3d98b" stop-opacity=".20"/><stop offset="1" stop-color="#000" stop-opacity=".45"/>
    </radialGradient></defs>
    <rect width="1000" height="588" fill="url(#wall)"/>
    <rect y="470" width="1000" height="118" fill="#1a1408"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<line x1="${i * 115}" y1="470" x2="${i * 115 - 60}" y2="588" stroke="#2a2010" stroke-width="3"/>`).join('')}
    <rect x="30" y="90" width="180" height="330" fill="#241a10" stroke="#4a3418" stroke-width="4"/>
    ${books(44, 180, 9, 1)}${books(44, 280, 9, 3)}${books(44, 380, 9, 5)}
    <rect x="790" y="90" width="180" height="330" fill="#241a10" stroke="#4a3418" stroke-width="4"/>
    ${books(804, 180, 9, 2)}${books(804, 280, 9, 4)}${books(804, 380, 9, 0)}
    <g><rect x="390" y="60" width="220" height="170" fill="#0e2a3a" stroke="#c9a84c" stroke-width="7"/>
    <circle cx="545" cy="105" r="17" fill="#f3e9c8"/>
    ${[[430, 95], [470, 80], [500, 130], [450, 160], [560, 170], [420, 195]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff"/>`).join('')}
    <path d="M390 200 Q470 165 540 195 T610 185 V230 H390Z" fill="#123a4d"/>
    <text x="402" y="86" fill="#f3d98b" font-size="21" font-family="Georgia">${c[0]}</text>
    <text x="584" y="86" fill="#f3d98b" font-size="21" font-family="Georgia">${c[1]}</text>
    <text x="584" y="222" fill="#f3d98b" font-size="21" font-family="Georgia">${c[2]}</text>
    <text x="402" y="222" fill="#f3d98b" font-size="21" font-family="Georgia">${c[3]}</text></g>
    <rect x="330" y="380" width="340" height="26" fill="#3a2812"/>
    <rect x="355" y="406" width="290" height="78" fill="#2c1e0e" stroke="#4a3418" stroke-width="3"/>
    <rect x="445" y="422" width="110" height="42" fill="${f.drawerOpen ? '#120c04' : '#241806'}" stroke="#c9a84c" stroke-width="2"/>
    <circle cx="500" cy="443" r="5" fill="#c9a84c"/>
    <g><rect x="215" y="330" width="52" height="66" fill="#5a2e2e" transform="rotate(-8 241 363)"/>
    <rect x="222" y="338" width="38" height="50" fill="#e8e0c8" transform="rotate(-8 241 363)"/></g>
    ${!f.candleTaken ? '<g><rect x="338" y="340" width="14" height="42" fill="#e8ddba"/><ellipse cx="345" cy="332" rx="5" ry="10" fill="#ffb84d"/></g>' : ''}
    ${!f.matchesTaken ? '<rect x="648" y="362" width="34" height="18" rx="3" fill="#7a3b2e" stroke="#c9a84c"/>' : ''}
    <g><rect x="838" y="200" width="86" height="240" fill="#1c2a1c" stroke="#4a6b4a" stroke-width="4"/>
    <text x="881" y="180" text-anchor="middle" fill="#b8d8b8" font-size="26">★</text>
    <circle cx="905" cy="325" r="6" fill="#c9a84c"/></g>
    <g><rect x="52" y="300" width="86" height="170" fill="#0a0a12" stroke="#3a4066" stroke-width="4"/>
    <path d="M60 440 L130 440 L130 460 L60 460Z M60 405 L130 405 L130 420 L60 420Z" fill="#232a52"/></g>
    <g><rect x="690" y="420" width="64" height="76" fill="#22263f" stroke="${f.fuseIn ? '#7dd87d' : '#4a5178'}" stroke-width="3"/>
    <circle cx="722" cy="445" r="9" fill="${f.fuseIn ? '#7dd87d' : '#39406b'}"/>
    <text x="722" y="482" text-anchor="middle" fill="#9aa3c0" font-size="13">FUSE</text></g>
    <g><rect x="800" y="428" width="150" height="130" rx="10" fill="#2e3448" stroke="#8a93b8" stroke-width="5"/>
    <circle cx="875" cy="493" r="34" fill="none" stroke="#c9a84c" stroke-width="5"/>
    <circle cx="875" cy="493" r="7" fill="#c9a84c"/>
    ${[0, 60, 120, 180, 240, 300].map((a) => `<line x1="875" y1="493" x2="${875 + 30 * Math.cos(a * Math.PI / 180)}" y2="${493 + 30 * Math.sin(a * Math.PI / 180)}" stroke="#c9a84c" stroke-width="4"/>`).join('')}
    <circle cx="822" cy="450" r="5" fill="${f.fuseIn ? '#7dd87d' : '#39406b'}"/></g>
    <rect width="1000" height="588" fill="url(#glow)"/>`;
  }
  if (state.room === 'observatory') {
    const stars = p.constellation.map((g, i) => {
      const x = 330 + i * 95, y = 120 + Math.sin(i * 1.7) * 42;
      return `<circle cx="${x}" cy="${y}" r="5" fill="#fff6d8"/><text x="${x}" y="${y - 16}" text-anchor="middle" fill="#f3d98b" font-size="24">${GLYPH_ICON[g]}</text>`;
    }).join('');
    const bg = Array.from({ length: 90 }, (_, i) => {
      const x = (i * 137) % 1000, y = (i * 89) % 330;
      return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.7}" fill="#cfd8ff" opacity="${0.35 + (i % 5) * 0.13}"/>`;
    }).join('');
    return `
    <rect width="1000" height="588" fill="#070b20"/>
    <path d="M60 340 A460 460 0 0 1 940 340 L940 588 L60 588Z" fill="#101736"/>
    ${bg}${stars}
    <circle cx="855" cy="95" r="30" fill="#f3e9c8"/><circle cx="842" cy="86" r="26" fill="#070b20"/>
    <rect y="470" width="1000" height="118" fill="#141830"/>
    <g transform="rotate(-24 620 330)"><rect x="520" y="306" width="240" height="42" rx="18" fill="#8a6d3b"/>
    <rect x="735" y="296" width="46" height="62" rx="10" fill="#c9a84c"/></g>
    <path d="M600 350 L555 480 M640 350 L690 480 M620 350 L620 480" stroke="#5a4a28" stroke-width="9"/>
    <g><rect x="130" y="130" width="190" height="150" fill="#e8e0c8" stroke="#8a6d3b" stroke-width="5"/>
    ${GLYPHS.map((g, i) => `<text x="${162 + (i % 4) * 44}" y="${185 + Math.floor(i / 4) * 62}" fill="#2a2f52" font-size="30">${GLYPH_ICON[g]}</text>`).join('')}</g>
    <g><rect x="330" y="420" width="340" height="86" rx="10" fill="#1b2142" stroke="#4a5178" stroke-width="3"/>
    ${GLYPHS.map((g, i) => `<g><rect x="${352 + i * 40}" y="438" width="26" height="48" rx="6" fill="${p.constellation.slice(0, state.leverProgress).includes(g) && !f.cabinetOpen ? '#f3d98b' : '#2a2f52'}"/><text x="${365 + i * 40}" y="470" text-anchor="middle" fill="${p.constellation.slice(0, state.leverProgress).includes(g) && !f.cabinetOpen ? '#1a1405' : '#f3d98b'}" font-size="19">${GLYPH_ICON[g]}</text></g>`).join('')}</g>
    <g><rect x="800" y="300" width="110" height="170" fill="#241a10" stroke="#c9a84c" stroke-width="4"/>
    ${f.cabinetOpen ? '<rect x="812" y="312" width="86" height="146" fill="#0e2a3a"/><text x="855" y="398" text-anchor="middle" font-size="42">🔑</text>' : '<circle cx="855" cy="385" r="10" fill="#c9a84c"/>'}</g>
    <rect x="52" y="340" width="86" height="170" fill="#1c2a1c" stroke="#4a6b4a" stroke-width="4"/>`;
  }
  // cellar
  const lit = state.inventory.includes('litCandle');
  if (!lit) {
    return `<rect width="1000" height="588" fill="#020208"/>
    <text x="500" y="270" text-anchor="middle" fill="#2c3257" font-size="30" font-style="italic">… drip … drip …</text>
    <rect x="52" y="180" width="86" height="200" fill="#0d1024" stroke="#232a52" stroke-width="4"/>`;
  }
  return `
  <defs><radialGradient id="candle" cx=".5" cy=".55" r=".62">
    <stop offset="0" stop-color="#ffdf9e" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity=".88"/>
  </radialGradient></defs>
  <rect width="1000" height="588" fill="#171126"/>
  ${[0, 1, 2, 3, 4].map((i) => `<line x1="0" y1="${90 + i * 95}" x2="1000" y2="${90 + i * 95}" stroke="#241a3a" stroke-width="4"/>`).join('')}
  <rect y="478" width="1000" height="110" fill="#0d0a18"/>
  ${[180, 290].map((x) => `<g><ellipse cx="${x}" cy="380" rx="52" ry="14" fill="#4a3418"/>
    <path d="M${x - 52} 380 Q${x - 62} 440 ${x - 44} 500 L${x + 44} 500 Q${x + 62} 440 ${x + 52} 380Z" fill="#5a4020"/>
    <path d="M${x - 56} 420 H${x + 56} M${x - 50} 465 H${x + 50}" stroke="#2c1e0e" stroke-width="7"/></g>`).join('')}
  <g><rect x="600" y="380" width="170" height="125" fill="#6b4a26" stroke="#3a2812" stroke-width="5"/>
  <path d="M600 380 L770 505 M770 380 L600 505" stroke="#3a2812" stroke-width="5"/>
  ${!f.fuseTaken ? '<text x="685" y="365" text-anchor="middle" font-size="34">🔌</text>' : ''}</g>
  <rect x="52" y="180" width="86" height="200" fill="#1c2a1c" stroke="#4a6b4a" stroke-width="4"/>
  <g><rect x="490" y="430" width="18" height="52" fill="#e8ddba"/><ellipse cx="499" cy="418" rx="7" ry="14" fill="#ffb84d"/></g>
  <rect width="1000" height="588" fill="url(#candle)"/>`;
}

function render() {
  scene.innerHTML = sceneSVG();
  $('roomName').textContent = ROOM_NAME[state.room];
  $('objective').textContent = '🎯 ' + objective(state);
  spots.innerHTML = '';
  for (const h of hotspots(state)) {
    const pos = POS[state.room][h.id];
    if (!pos) continue;
    const b = document.createElement('button');
    b.className = 'hotspot'; b.textContent = h.label;
    b.style.left = pos[0] + '%'; b.style.top = pos[1] + '%';
    b.onclick = () => doAct(h.id.startsWith('door') ? { type: 'move', id: h.id } : { type: 'examine', id: h.id });
    spots.appendChild(b);
  }
  logEl.innerHTML = state.log.slice(-30).map((m) => `<p>${m}</p>`).join('');
  logEl.scrollTop = logEl.scrollHeight;
  const sat = $('satchel');
  sat.innerHTML = state.inventory.length ? '' : '<span class="empty">Empty. The archive provides.</span>';
  for (const item of state.inventory) {
    const b = document.createElement('button');
    b.className = 'item' + (selected.includes(item) ? ' sel' : '');
    b.textContent = `${ITEMS[item].icon} ${ITEMS[item].name}`;
    b.title = ITEMS[item].desc;
    b.onclick = () => {
      selected = selected.includes(item) ? selected.filter((i) => i !== item) : [...selected, item];
      if (selected.length === 2) { const items = selected; selected = []; doAct({ type: 'combine', items }); }
      else render();
    };
    sat.appendChild(b);
  }
  const lev = $('levers');
  const showLevers = state.room === 'observatory' && !state.flags.cabinetOpen;
  lev.style.display = showLevers ? 'flex' : 'none';
  if (showLevers && !lev.children.length) {
    for (const g of GLYPHS) {
      const b = document.createElement('button');
      b.className = 'lever'; b.textContent = GLYPH_ICON[g]; b.title = g;
      b.onclick = () => { sfx.lever(); doAct({ type: 'lever', glyph: g }, true); };
      lev.appendChild(b);
    }
  }
  if (state.escaped) {
    if (frozenElapsed === null) frozenElapsed = (Date.now() - startTime) / 1000;
    const s = score(state, frozenElapsed);
    $('winText').innerHTML = `Out before the ninth bell.<br>⏱ ${fmt(frozenElapsed)} · hints ${state.hintsUsed} · mistakes ${state.mistakes}<br><b style="font-size:26px;color:#f3d98b">${s.points} points — grade ${s.grade}</b>`;
    $('win').style.display = 'grid';
  }
  tick();
}

function fmt(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function tick() {
  const el = frozenElapsed ?? (Date.now() - startTime) / 1000;
  $('clock').textContent = `⏱ ${fmt(el)} · hints ${state.hintsUsed} · mistakes ${state.mistakes}`;
}
setInterval(tick, 500);

function doAct(action, silent = false) {
  const r = act(state, action);
  if (!silent) (sfx[r.kind] || sfx.info)();
  render();
  return r;
}

$('enterCode').onclick = () => { doAct({ type: 'code', code: $('code').value }); $('code').value = ''; };
$('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('enterCode').click(); });
$('hint').onclick = () => doAct({ type: 'hint' });
function restart(newSeed) {
  state = createGame(newSeed || seed);
  selected = []; startTime = Date.now(); frozenElapsed = null;
  $('win').style.display = 'none'; $('levers').innerHTML = '';
  render();
}
$('restart').onclick = () => restart();
$('again').onclick = () => restart('archive-' + Math.floor(Math.random() * 1e9));

// Screenshot staging: play = mid-escape in the observatory,
// end = escaped with the score card up.
if (shot === 'play') {
  for (const a of solution(state).slice(0, 8)) act(state, a);
  startTime = Date.now() - 754000;
} else if (shot === 'end') {
  for (const a of solution(state)) act(state, a);
  frozenElapsed = 612;
}
render();
