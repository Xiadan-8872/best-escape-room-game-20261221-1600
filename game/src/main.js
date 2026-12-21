// UI controller for The Ninth Bell Archive: renders engine state, routes
// clicks/keys into engine actions, plays procedural sound, runs the clock.
// Screenshot presets (?shot=cover|keypad|vault) drive the real engine
// through real actions, so shots are honest renders of play states.

import {
  ITEMS, ROOM_NAMES, createGame, currentObjective, examine, formatTime,
  grade, liftRug, moveTo, nextHint, readMusic, ringBell, score,
  searchDark, searchShelf, takeFlashlight, takeFrame, tryDrawer,
  tryExit, tryKeypad, tryToolbox, turnCrank, unlockedRooms, combine,
} from './engine.js';
import { roomSvg } from './render.js';
import * as sfx from './audio.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 900000) + 100000);
let state = createGame(seed);
let keypadEntry = '';
let dialEntry = [1, 1, 1];
let timerId = null;

const $ = (id) => document.getElementById(id);
const els = {
  scene: $('scene'), timer: $('timer'), score: $('score'),
  objective: $('objective'), roomName: $('room-name'),
  inventory: $('inventory'), combineHint: $('combine-hint'),
  journal: $('journal'), keypadPanel: $('keypad-panel'),
  keypadDisplay: $('keypad-display'), dialPanel: $('dial-panel'),
  dialWheels: $('dial-wheels'), startOverlay: $('start-overlay'),
  winOverlay: $('win-overlay'),
};

function log(text, cls = '') {
  const p = document.createElement('p');
  if (cls) p.className = cls;
  p.textContent = text;
  els.journal.appendChild(p);
  els.journal.scrollTop = els.journal.scrollHeight;
}

function render() {
  els.scene.innerHTML = roomSvg(state);
  els.timer.textContent = formatTime(state.elapsedSec);
  els.score.textContent = score(state).total;
  els.roomName.textContent = ROOM_NAMES[state.room].toUpperCase();
  const objective = currentObjective(state);
  els.objective.textContent = state.won
    ? 'Out. Dawn, and the ninth bell tolls for someone else now.'
    : objective.title;
  els.inventory.innerHTML = state.inventory.length
    ? state.inventory.map((id) => `
      <button type="button" class="inv-item ${state.selected === id ? 'selected' : ''}"
        data-item="${id}" role="option" aria-selected="${state.selected === id}"
        title="${ITEMS[id].name} — ${ITEMS[id].blurb}">
        <span class="ico">${ITEMS[id].icon}</span><span class="nm">${ITEMS[id].name}</span>
      </button>`).join('')
    : '<div class="inv-empty">Nothing yet. The room is keeping secrets.</div>';
  els.combineHint.textContent = state.selected
    ? `${ITEMS[state.selected].name} selected — click another item to combine, or click it again to put it back.`
    : 'Click an item, then another, to combine them.';
  document.querySelectorAll('#rooms button').forEach((btn) => {
    const room = btn.dataset.room;
    const open = unlockedRooms(state).includes(room);
    btn.disabled = !open;
    btn.setAttribute('aria-current', room === state.room ? 'true' : 'false');
    btn.textContent = `${{ reading: '📚 1 · Reading Room', mechanism: '⚙️ 2 · Mechanism Room', bell: '🔔 3 · Bell Chamber' }[room]}${open ? '' : ' 🔒'}`;
  });
  els.keypadDisplay.textContent = (keypadEntry + '····').slice(0, 4);
  els.dialWheels.innerHTML = dialEntry.map((d, i) => `
    <div class="dial">
      <button type="button" data-dial="${i}" data-dir="1" aria-label="Dial ${i + 1} up">▲</button>
      <div class="wheel" aria-label="Dial ${i + 1} shows ${d}">${d}</div>
      <button type="button" data-dial="${i}" data-dir="-1" aria-label="Dial ${i + 1} down">▼</button>
    </div>`).join('');
}

// Apply an engine result: journal it, sound it, re-render, check the win.
function apply(result, sound = 'click') {
  if (result && result.text) log(result.text);
  if (result && result.got) sfx.pickup();
  else if (result && result.ok === false) sfx.denied();
  else if (sound === 'unlock') sfx.unlock();
  else if (sound === 'bell') { /* rung by caller */ }
  else sfx.click();
  render();
  if (state.won) showWin();
  return result;
}

function closePanels() {
  els.keypadPanel.hidden = true;
  els.dialPanel.hidden = true;
  keypadEntry = '';
}

const ACTIONS = {
  shelf: () => apply(searchShelf(state)),
  rug: () => apply(liftRug(state)),
  desk: () => apply(tryDrawer(state), state.flags.drawerOpen ? 'unlock' : 'click'),
  portrait: () => { log(examine(state, 'portrait')); sfx.click(); },
  clock: () => { log(examine(state, 'clock')); sfx.click(); },
  books: () => { log(examine(state, 'books')); sfx.click(); },
  candles: () => { log(examine(state, 'candles')); sfx.click(); },
  'keypad-door': () => {
    if (state.flags.keypadOpen) { apply(moveTo(state, 'mechanism')); return; }
    closePanels();
    els.keypadPanel.hidden = false;
    log('A brass keypad. Four digits, and this room is full of numbered clues.');
    sfx.click(); render();
  },
  weights: () => { log(examine(state, 'weights')); sfx.click(); },
  wheel: () => {
    const before = state.flags.portcullisUp;
    const r = turnCrank(state);
    if (r.ok && state.flags.portcullisUp && !before) sfx.creak();
    apply(r, r.ok ? 'unlock' : 'click');
  },
  workbench: () => apply(takeFrame(state)),
  'flashlight-hook': () => apply(takeFlashlight(state)),
  toolbox: () => {
    if (state.flags.toolboxOpen) { apply(tryToolbox(state, dialEntry)); return; }
    closePanels();
    els.dialPanel.hidden = false;
    log('A three-dial toolbox. The weights hang right there, stamped and patient.');
    sfx.click(); render();
  },
  portcullis: () => {
    if (state.flags.portcullisUp) apply(moveTo(state, 'bell'));
    else { log('Iron bars, chained to the great wheel. Raise it from the wheel.'); sfx.denied(); }
  },
  'back-reading': () => apply(moveTo(state, 'reading')),
  'back-mechanism': () => apply(moveTo(state, 'mechanism')),
  lectern: () => apply(readMusic(state)),
  'dark-corner': () => apply(searchDark(state)),
  plaque: () => { log(examine(state, 'plaque')); sfx.click(); },
  'exit-door': () => {
    const r = tryExit(state);
    if (r.won) sfx.win();
    apply(r, r.won ? 'bell' : 'click');
  },
};
for (let i = 0; i < 4; i++) {
  ACTIONS[`bell-${i}`] = () => {
    sfx.bell(i);
    apply(ringBell(state, i), 'bell');
  };
}

els.scene.addEventListener('click', (e) => {
  const g = e.target.closest('[data-action]');
  if (g && ACTIONS[g.dataset.action]) ACTIONS[g.dataset.action]();
});
els.scene.addEventListener('keydown', (e) => {
  const g = e.target.closest('[data-action]');
  if (g && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    ACTIONS[g.dataset.action]?.();
  }
});

els.inventory.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-item]');
  if (!btn) return;
  const item = btn.dataset.item;
  if (!state.selected) {
    state.selected = item;
    log(`${ITEMS[item].icon} ${ITEMS[item].name} — ${ITEMS[item].blurb}`);
    sfx.click(); render();
    return;
  }
  if (state.selected === item) { state.selected = null; render(); return; }
  const first = state.selected;
  state.selected = null;
  const r = combine(state, first, item);
  if (r.ok) sfx.combine();
  apply(r, 'bell');
});

// Keypad buttons 1-9, 0, backspace.
$('keypad-keys').innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎']
  .map((k) => `<button type="button" data-key="${k}" aria-label="Keypad ${k}">${k}</button>`).join('');
$('keypad-keys').addEventListener('click', (e) => {
  const k = e.target.closest('[data-key]')?.dataset.key;
  if (k) pressKey(k);
});
function pressKey(k) {
  if (k === '⌫') { keypadEntry = keypadEntry.slice(0, -1); sfx.keypadBeep(); render(); return; }
  if (k === '⏎') { submitKeypad(); return; }
  if (keypadEntry.length < 4) {
    keypadEntry += k;
    sfx.keypadBeep(); render();
    if (keypadEntry.length === 4) submitKeypad();
  }
}
function submitKeypad() {
  const r = tryKeypad(state, keypadEntry);
  keypadEntry = '';
  if (r.ok) { closePanels(); sfx.unlock(); }
  else {
    els.keypadPanel.classList.remove('shake');
    void els.keypadPanel.offsetWidth;
    els.keypadPanel.classList.add('shake');
  }
  apply(r, r.ok ? 'bell' : 'click');
}
$('keypad-clear').addEventListener('click', () => { keypadEntry = ''; render(); });
$('keypad-close').addEventListener('click', () => { closePanels(); render(); });

els.dialWheels.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-dial]');
  if (!btn) return;
  const i = Number(btn.dataset.dial);
  dialEntry[i] = ((dialEntry[i] - 1 + Number(btn.dataset.dir) + 9) % 9) + 1;
  sfx.dialTick(); render();
});
$('dial-try').addEventListener('click', () => {
  const r = tryToolbox(state, dialEntry);
  if (r.ok) { closePanels(); sfx.unlock(); }
  else {
    els.dialPanel.classList.remove('shake');
    void els.dialPanel.offsetWidth;
    els.dialPanel.classList.add('shake');
  }
  apply(r, r.ok ? 'bell' : 'click');
});
$('dial-close').addEventListener('click', () => { closePanels(); render(); });

document.querySelectorAll('#rooms button').forEach((btn) => {
  btn.addEventListener('click', () => { closePanels(); apply(moveTo(state, btn.dataset.room)); });
});

function useHint() {
  const r = nextHint(state);
  log(r.text, 'hint');
  sfx.click(); render();
}
$('hint-btn').addEventListener('click', useHint);
$('mute-btn').addEventListener('click', (e) => {
  sfx.setMuted(!sfx.isMuted());
  e.currentTarget.textContent = sfx.isMuted() ? '🔇' : '🔊';
  e.currentTarget.setAttribute('aria-pressed', String(sfx.isMuted()));
});
$('restart-btn').addEventListener('click', () => {
  location.search = `?seed=${Math.floor(Math.random() * 900000) + 100000}`;
});
$('again-btn').addEventListener('click', () => {
  location.search = `?seed=${Math.floor(Math.random() * 900000) + 100000}`;
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closePanels(); render(); return; }
  if (!els.keypadPanel.hidden && /^[0-9]$/.test(e.key)) { pressKey(e.key); return; }
  if (!els.keypadPanel.hidden && e.key === 'Backspace') { pressKey('⌫'); return; }
  if (e.key === 'h' || e.key === 'H') useHint();
  else if (e.key === 'i' || e.key === 'I') els.inventory.querySelector('button')?.focus();
  else if (['1', '2', '3'].includes(e.key) && els.keypadPanel.hidden) {
    const room = ['reading', 'mechanism', 'bell'][Number(e.key) - 1];
    if (unlockedRooms(state).includes(room)) { closePanels(); apply(moveTo(state, room)); }
  }
});

function showWin() {
  clearInterval(timerId);
  const s = score(state);
  const g = grade(s.total);
  $('win-rank').textContent = g.rank;
  $('win-title').textContent = 'You escaped the archive!';
  $('win-sub').textContent = `${g.title} · seed ${state.seed} · ${formatTime(state.elapsedSec)} · ${state.hintsUsed} hints · ${state.wrongAttempts} wrong attempts`;
  $('win-table').innerHTML = `
    <tr><td>Escape</td><td>${s.base}</td></tr>
    <tr><td>Time bonus</td><td>+${s.timeBonus}</td></tr>
    <tr><td>Hints (${state.hintsUsed} × 40)</td><td>−${s.hintPenalty}</td></tr>
    <tr><td>Wrong attempts (${state.wrongAttempts} × 15)</td><td>−${s.wrongPenalty}</td></tr>
    <tr class="total"><td>Final score</td><td>${s.total}</td></tr>`;
  els.winOverlay.hidden = false;
}

function startClock() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (!state.won) {
      state.elapsedSec += 1;
      els.timer.textContent = formatTime(state.elapsedSec);
      els.score.textContent = score(state).total;
    }
  }, 1000);
}

$('seed-line').textContent = `Seed ${seed} — the same seed always deals the same locks.`;
$('start-btn').addEventListener('click', () => {
  els.startOverlay.hidden = true;
  state.started = true;
  sfx.bell(0);
  log('Dusk. A locked archive, a keypad door, and four brass numerals winking from the walls. Begin.');
  startClock();
  render();
});

// Screenshot presets: honest mid-game states reached through engine actions.
function shotPreset(name) {
  els.startOverlay.hidden = true;
  state.started = true;
  if (name === 'cover') {
    // Reading Room, drawer open, keypad panel up: room, locks, clues, inventory.
    liftRug(state); searchShelf(state);
    combine(state, 'oil-can', 'rusty-key');
    tryDrawer(state);
    state.elapsedSec = 214;
    log('The oiled key turns. Inside: a glass lens and a founder’s note.');
    log(examine(state, 'portrait'));
    els.keypadPanel.hidden = false;
    keypadEntry = String(state.puzzles.keypadDigits[0]);
  } else if (name === 'mechanism') {
    liftRug(state); searchShelf(state);
    combine(state, 'oil-can', 'rusty-key');
    tryDrawer(state);
    tryKeypad(state, state.puzzles.keypadCode);
    moveTo(state, 'mechanism');
    takeFrame(state); takeFlashlight(state);
    state.elapsedSec = 402;
    log('Gears, counterweights, and a toolbox that wants them lightest first.');
    els.dialPanel.hidden = false;
    dialEntry = [state.puzzles.dial[0], 1, 1];
  } else if (name === 'vault') {
    liftRug(state); searchShelf(state);
    combine(state, 'oil-can', 'rusty-key');
    tryDrawer(state);
    tryKeypad(state, state.puzzles.keypadCode);
    moveTo(state, 'mechanism');
    takeFrame(state); takeFlashlight(state);
    tryToolbox(state, state.puzzles.dial);
    combine(state, 'lens', 'brass-frame');
    combine(state, 'battery', 'flashlight');
    turnCrank(state); turnCrank(state);
    moveTo(state, 'bell');
    readMusic(state);
    ringBell(state, state.puzzles.bells[0]);
    ringBell(state, state.puzzles.bells[1]);
    state.elapsedSec = 587;
    log(`Through the magnifier, the order is clear: ring ${state.puzzles.bells.map((b) => 'ABCD'[b]).join(' · ')}.`);
  }
  render();
}

const shot = params.get('shot');
if (shot) shotPreset(shot);
else render();
