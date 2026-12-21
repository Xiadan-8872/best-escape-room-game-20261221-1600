// The Ninth Bell Archive — pure escape-room engine (no DOM).
//
// You are locked in a candlelit archive at midnight. Three rooms,
// one chained escape:
//   Study      painting corners + a marginal note -> drawer code
//              -> brass key (and a torn vault note)
//   Observatory brass key opens it; the telescope shows a seeded
//              constellation, the star chart names the order ->
//              press the five glyph levers -> silver key
//   Cellar     pitch dark; combine candle + matches for light ->
//              fuse in the crate
//   Vault      fuse restores power, silver key turns, and the
//              keypad wants the sum from the torn note -> escape
//
// Every code is derived from the seed, and every clue needed to
// derive it is readable inside the rooms, so each seed is provably
// solvable (test.mjs plays a full solution for hundreds of seeds).

import { makeRng, randInt, shuffle } from './random.js';

export const GLYPHS = ['moon', 'star', 'comet', 'ring', 'cross', 'wave', 'eye', 'key'];
export const GLYPH_ICON = { moon: '☾', star: '★', comet: '☄', ring: '◎', cross: '✚', wave: '≈', eye: '◉', key: '⚿' };
export const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];

export const ITEMS = {
  matches: { name: 'Matches', icon: '🕯', desc: 'A tin of long matches.' },
  candle: { name: 'Candle', icon: '🕯', desc: 'A fat beeswax candle, unlit.' },
  litCandle: { name: 'Lit candle', icon: '🔥', desc: 'It throws a brave little circle of light.' },
  brassKey: { name: 'Brass key', icon: '🗝', desc: 'Heavy, warm, stamped with a star.' },
  silverKey: { name: 'Silver key', icon: '🔑', desc: 'Cold and bright, stamped with a bell.' },
  fuse: { name: 'Fuse', icon: '🔌', desc: 'A fat ceramic fuse, intact.' },
  note: { name: 'Torn note', icon: '📜', desc: 'Half a sentence and two numbers.' },
};

const HINTS = [
  'The painting over the desk has a number in every corner. Something in the room says how to read them.',
  'The book on the lectern: start at the corner it names and walk the way it says. That is the drawer code.',
  'The brass key opens the observatory. Look through the telescope, then read the star chart.',
  'Press the glyph levers in the order the telescope showed. A wrong glyph resets the panel.',
  'The cellar is dark. A candle plus matches makes light — combine them in your satchel.',
  'Take the fuse from the cellar crate and seat it in the fuse box beside the vault.',
  'The vault wants three things: power, the silver key, and the sum written on the torn note.',
];

export function createGame(seed = 'ninth-bell') {
  const rng = makeRng(seed);
  // Drawer code: four corner digits, read from a seeded start corner
  // in a seeded direction (the lectern book states both).
  const corners = [0, 1, 2, 3].map(() => randInt(rng, 0, 9));
  const startCorner = randInt(rng, 0, 3);
  const clockwise = rng() < 0.5;
  const order = [0, 1, 2, 3].map((i) => (startCorner + (clockwise ? i : -i) + 8) % 4);
  const drawerCode = order.map((c) => String(corners[c])).join('');
  // Constellation: five distinct glyphs in telescope order.
  const constellation = shuffle(rng, GLYPHS).slice(0, 5);
  // Vault code: a three-digit sum split across the torn note.
  const vaultA = randInt(rng, 120, 480);
  const vaultB = randInt(rng, 120, 480);
  const vaultCode = String(vaultA + vaultB);

  return {
    seed: String(seed),
    room: 'study',
    inventory: [],
    flags: {},
    leverProgress: 0,
    hintsUsed: 0,
    mistakes: 0,
    moves: 0,
    startedAt: null,
    escaped: false,
    log: ['The archive door clicks shut behind you. Nine bells. One way out.'],
    puzzle: { corners, startCorner, clockwise, drawerCode, constellation, vaultA, vaultB, vaultCode },
  };
}

function say(state, msg) { state.log.push(msg); return msg; }
function has(state, item) { return state.inventory.includes(item); }
function give(state, item) { if (!has(state, item)) state.inventory.push(item); }
function take(state, item) { state.inventory = state.inventory.filter((i) => i !== item); }

// What can be clicked in the current room, given the state.
// The UI renders exactly these; tests drive the same list.
export function hotspots(state) {
  const f = state.flags;
  if (state.escaped) return [];
  if (state.room === 'study') {
    return [
      { id: 'painting', label: 'Painting' },
      { id: 'book', label: 'Lectern book' },
      { id: 'drawer', label: f.drawerOpen ? 'Open drawer' : 'Locked drawer' },
      ...(!has(state, 'matches') && !f.matchesTaken ? [{ id: 'matches', label: 'Match tin' }] : []),
      ...(!has(state, 'candle') && !has(state, 'litCandle') && !f.candleTaken ? [{ id: 'candle', label: 'Candle' }] : []),
      { id: 'doorObservatory', label: f.observatoryOpen ? 'Observatory door' : 'Observatory door (locked)' },
      { id: 'doorCellar', label: 'Cellar stairs' },
      { id: 'fuseBox', label: f.fuseIn ? 'Fuse box (humming)' : 'Fuse box (dead)' },
      { id: 'vault', label: 'Vault door' },
    ];
  }
  if (state.room === 'observatory') {
    return [
      { id: 'telescope', label: 'Telescope' },
      { id: 'chart', label: 'Star chart' },
      { id: 'levers', label: f.cabinetOpen ? 'Glyph levers (solved)' : 'Glyph levers' },
      ...(f.cabinetOpen && !has(state, 'silverKey') && !f.silverTaken ? [{ id: 'cabinet', label: 'Open cabinet' }] : []),
      { id: 'doorStudy', label: 'Back to the study' },
    ];
  }
  // cellar
  if (!has(state, 'litCandle')) {
    return [{ id: 'dark', label: 'Pitch darkness' }, { id: 'doorStudy', label: 'Back up the stairs' }];
  }
  return [
    ...(!has(state, 'fuse') && !f.fuseTaken ? [{ id: 'crate', label: 'Wooden crate' }] : []),
    { id: 'barrels', label: 'Barrels' },
    { id: 'doorStudy', label: 'Back up the stairs' },
  ];
}

// One action. Returns { ok, message, kind } where kind lets the UI
// pick a sound: 'pickup' | 'unlock' | 'fail' | 'clue' | 'move' |
// 'win' | 'info'. Keypad/lever input arrives as its own action.
export function act(state, action) {
  if (state.escaped) return { ok: false, message: 'You are already out.', kind: 'info' };
  state.moves++;
  const f = state.flags;
  const p = state.puzzle;
  const done = (ok, message, kind = 'info') => ({ ok, message: say(state, message), kind });

  switch (action.type) {
    case 'examine': {
      switch (action.id) {
        case 'painting': {
          f.sawPainting = true;
          const c = p.corners;
          return done(true, `A harbour at night. Inked in the corners — top-left ${c[0]}, top-right ${c[1]}, bottom-right ${c[2]}, bottom-left ${c[3]}.`, 'clue');
        }
        case 'book': {
          f.sawBook = true;
          return done(true, `Marginalia, underlined twice: "Read the harbour corners from the ${CORNERS[p.startCorner]}, ${p.clockwise ? 'clockwise' : 'counter-clockwise'}, and the desk will open."`, 'clue');
        }
        case 'matches': f.matchesTaken = true; give(state, 'matches'); return done(true, 'You take the match tin.', 'pickup');
        case 'candle': f.candleTaken = true; give(state, 'candle'); return done(true, 'You take the beeswax candle.', 'pickup');
        case 'drawer':
          return f.drawerOpen
            ? done(true, 'The drawer is empty now, smelling of cedar.', 'info')
            : done(false, 'Locked. A four-digit keypad glows faintly. (Enter a code below.)', 'info');
        case 'telescope': {
          f.sawStars = true;
          const seq = p.constellation.map((g) => `${GLYPH_ICON[g]} ${g}`).join(' → ');
          return done(true, `Through the brass tube, five bright glyphs hang in a line: ${seq}.`, 'clue');
        }
        case 'chart':
          f.sawChart = true;
          return done(true, 'The star chart is annotated: "What the glass shows, the levers must repeat, in order. One wrong glyph and the panel forgets."', 'clue');
        case 'levers':
          return f.cabinetOpen
            ? done(true, 'The levers rest in their solved pattern.', 'info')
            : done(false, `Eight glyph levers. Progress: ${state.leverProgress} of 5. Press them in the telescope's order.`, 'info');
        case 'cabinet':
          f.silverTaken = true; give(state, 'silverKey');
          return done(true, 'Inside the cabinet: a silver key, stamped with a bell. You take it.', 'pickup');
        case 'dark':
          return done(false, 'You can see nothing at all. Something drips, somewhere, patiently.', 'fail');
        case 'crate':
          f.fuseTaken = true; give(state, 'fuse');
          return done(true, 'Packed in straw: a fat ceramic fuse. You take it.', 'pickup');
        case 'barrels':
          return done(true, 'Salt pork, lamp oil, and a smell like old pennies. Nothing useful.', 'info');
        case 'fuseBox':
          if (f.fuseIn) return done(true, 'The fuse hums. Somewhere, the vault keypad wakes.', 'info');
          if (has(state, 'fuse')) {
            take(state, 'fuse'); f.fuseIn = true;
            return done(true, 'You seat the fuse. Lights stutter on; the vault keypad glows green.', 'unlock');
          }
          return done(false, 'The fuse socket is empty and scorched. The vault has no power.', 'info');
        case 'vault': {
          if (!f.fuseIn) return done(false, 'The vault keypad is dark. No power, no escape.', 'fail');
          if (!has(state, 'silverKey')) return done(false, 'The keypad glows, but the silver keyhole beside it is empty.', 'fail');
          return done(false, 'Power on, silver key in hand. The keypad wants a three-digit sum. (Enter a code below.)', 'info');
        }
        default: return done(false, 'Nothing happens.', 'info');
      }
    }
    case 'move': {
      const to = action.id;
      if (to === 'doorObservatory') {
        if (!f.observatoryOpen) {
          if (!has(state, 'brassKey')) { state.mistakes++; return done(false, 'Locked fast. The keyhole is stamped with a star.', 'fail'); }
          f.observatoryOpen = true;
          state.room = 'observatory';
          return done(true, 'The brass key turns with a musical clunk. Cold air, starlight: the observatory.', 'unlock');
        }
        state.room = 'observatory'; return done(true, 'You step into the observatory.', 'move');
      }
      if (to === 'doorCellar') { state.room = 'cellar'; return done(true, has(state, 'litCandle') ? 'Candle held high, you descend into the cellar.' : 'You feel your way down into total darkness.', 'move'); }
      if (to === 'doorStudy') { state.room = 'study'; return done(true, 'Back in the study, among the books.', 'move'); }
      return done(false, 'You cannot go that way.', 'fail');
    }
    case 'code': {
      const code = String(action.code || '').trim();
      if (state.room === 'study' && !f.drawerOpen && code.length === 4) {
        if (code === p.drawerCode) {
          f.drawerOpen = true; give(state, 'brassKey'); give(state, 'note');
          return done(true, `Click. The drawer slides open: a brass key, and a torn note — "the vault remembers ${p.vaultA} + ${p.vaultB}…"`, 'unlock');
        }
        state.mistakes++; return done(false, 'The keypad buzzes red. Wrong code.', 'fail');
      }
      if (state.room === 'study' && f.fuseIn && has(state, 'silverKey') && code.length === 3) {
        if (code === p.vaultCode) {
          state.escaped = true;
          return done(true, 'Silver key, green light, and the vault swings wide onto a moonlit lane. You are out — before the ninth bell.', 'win');
        }
        state.mistakes++; return done(false, 'The vault refuses. Wrong sum.', 'fail');
      }
      state.mistakes++;
      return done(false, 'That code fits nothing here.', 'fail');
    }
    case 'lever': {
      if (state.room !== 'observatory' || f.cabinetOpen) return done(false, 'No levers within reach.', 'fail');
      const want = p.constellation[state.leverProgress];
      if (action.glyph === want) {
        state.leverProgress++;
        if (state.leverProgress === 5) {
          f.cabinetOpen = true;
          return done(true, 'The fifth lever sinks home. Across the room, a cabinet clicks open.', 'unlock');
        }
        return done(true, `The ${action.glyph} lever sinks and stays. (${state.leverProgress} of 5)`, 'clue');
      }
      state.leverProgress = 0; state.mistakes++;
      return done(false, 'A grinding reset — every lever springs back up.', 'fail');
    }
    case 'combine': {
      const [a, b] = action.items || [];
      const pair = [a, b].sort().join('+');
      if (pair === 'candle+matches' && has(state, 'candle') && has(state, 'matches')) {
        take(state, 'candle'); give(state, 'litCandle');
        return done(true, 'The wick catches. Now the dark has edges.', 'unlock');
      }
      return done(false, 'Those do not combine into anything useful.', 'fail');
    }
    case 'hint': {
      const idx = Math.min(state.hintsUsed, HINTS.length - 1);
      state.hintsUsed++;
      return done(true, `Hint: ${HINTS[idx]}`, 'clue');
    }
    default:
      return done(false, 'Nothing happens.', 'info');
  }
}

// The next unsolved step, for the UI's objective line.
export function objective(state) {
  const f = state.flags;
  if (state.escaped) return 'Escaped.';
  if (!f.drawerOpen) return 'Open the desk drawer.';
  if (!f.observatoryOpen) return 'Unlock the observatory with the brass key.';
  if (!f.cabinetOpen) return 'Repeat the constellation on the glyph levers.';
  if (!has(state, 'silverKey') && !f.silverTaken) return 'Take the silver key from the cabinet.';
  if (!f.fuseIn && !has(state, 'fuse')) return 'Find a fuse — the cellar is dark.';
  if (!f.fuseIn) return 'Seat the fuse beside the vault.';
  return 'Open the vault: silver key + the note\u2019s sum.';
}

export function score(state, elapsedSec) {
  const raw = 1600 - Math.floor(elapsedSec) - state.hintsUsed * 50 - state.mistakes * 10;
  const points = Math.max(50, raw);
  const grade = points >= 1400 ? 'S' : points >= 1150 ? 'A' : points >= 800 ? 'B' : 'C';
  return { points, grade };
}

// A full solution as an action list, derived from the puzzle itself.
// Tests replay it to prove every seed is solvable end to end.
export function solution(state) {
  const p = state.puzzle;
  return [
    { type: 'examine', id: 'painting' },
    { type: 'examine', id: 'book' },
    { type: 'examine', id: 'matches' },
    { type: 'examine', id: 'candle' },
    { type: 'code', code: p.drawerCode },
    { type: 'move', id: 'doorObservatory' },
    { type: 'examine', id: 'telescope' },
    { type: 'examine', id: 'chart' },
    ...p.constellation.map((glyph) => ({ type: 'lever', glyph })),
    { type: 'examine', id: 'cabinet' },
    { type: 'move', id: 'doorStudy' },
    { type: 'combine', items: ['candle', 'matches'] },
    { type: 'move', id: 'doorCellar' },
    { type: 'examine', id: 'crate' },
    { type: 'move', id: 'doorStudy' },
    { type: 'examine', id: 'fuseBox' },
    { type: 'code', code: p.vaultCode },
  ];
}
