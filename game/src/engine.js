// The Ninth Bell Archive — pure game engine (no DOM, no timers).
// Every puzzle value is derived from the run seed, and every clue the
// player needs is rendered in the room itself, so any seed is solvable:
//   I   bells painted in the portrait        -> keypad digit 1
//   II  hour on the stopped reading-room clock -> keypad digit 2
//   III red-spined books on the shelf        -> keypad digit 3
//   IV  lit candles on the mantel            -> keypad digit 4
//   the three hanging weights, lightest first -> toolbox dial
//   the tiny sheet music (needs the magnifier) -> bell order
// test.mjs imports this file in Node and plays the whole chain.

export const ROOMS = ['reading', 'mechanism', 'bell'];
export const ROOM_NAMES = {
  reading: 'The Reading Room',
  mechanism: 'The Mechanism Room',
  bell: 'The Bell Chamber',
};

export const ITEMS = {
  'oil-can': { name: 'Oil Can', icon: '🫙', blurb: 'Bell-founder’s machine oil. Still slick.' },
  'rusty-key': { name: 'Rusty Key', icon: '🗝️', blurb: 'A small drawer key, furred with rust.' },
  'oiled-key': { name: 'Oiled Key', icon: '🔑', blurb: 'The rusty key, oiled until it turns freely.' },
  lens: { name: 'Glass Lens', icon: '🔍', blurb: 'A polished lens with no frame to hold it.' },
  'brass-frame': { name: 'Brass Frame', icon: '⭕', blurb: 'An empty brass magnifier frame.' },
  magnifier: { name: 'Magnifier', icon: '🔎', blurb: 'Lens seated in brass. Tiny print fears it.' },
  battery: { name: 'Battery', icon: '🔋', blurb: 'A heavy torch battery, charge intact.' },
  flashlight: { name: 'Dead Flashlight', icon: '🔦', blurb: 'A sturdy flashlight with an empty belly.' },
  'lit-flashlight': { name: 'Lit Flashlight', icon: '💡', blurb: 'A bright, steady beam.' },
  crank: { name: 'Crank Handle', icon: '⚙️', blurb: 'A squared crank that fits the great wheel.' },
  'iron-key': { name: 'Iron Key', icon: '🗝️', blurb: 'Cold, heavy, unmistakably the exit key.' },
  note: { name: 'Founder’s Note', icon: '📜', blurb: '“Weights remember their order: lightest first.”' },
};

// Two inventory items that become a third. Order does not matter.
export const COMBOS = [
  { a: 'oil-can', b: 'rusty-key', makes: 'oiled-key', text: 'You work oil into the rust until the key turns like new.' },
  { a: 'lens', b: 'brass-frame', makes: 'magnifier', text: 'The lens clicks into the brass frame. A proper magnifier.' },
  { a: 'battery', b: 'flashlight', makes: 'lit-flashlight', text: 'Battery in, switch on — a clean white beam.' },
];

export function hashSeed(seed) {
  const s = String(seed ?? 'ninth-bell');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(a) {
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// All seeded puzzle values for one run. Digits are 1..9 so every clue
// object can literally be counted in the scene.
export function derivePuzzles(seed) {
  const rnd = mulberry32(hashSeed(seed));
  const digit = () => 1 + Math.floor(rnd() * 9);
  const keypadDigits = [digit(), digit(), digit(), digit()];
  // Three distinct weights; the dial wants them lightest first, and each
  // weight's stamped number is its dial digit.
  const pool = [2, 3, 4, 5, 6, 7, 8, 9];
  const weights = [];
  while (weights.length < 3) {
    const w = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    weights.push(w);
  }
  const dial = [...weights].sort((x, y) => x - y);
  // Five strikes over four bells, no bell twice in a row.
  const bells = [];
  while (bells.length < 5) {
    const b = Math.floor(rnd() * 4);
    if (bells[bells.length - 1] !== b) bells.push(b);
  }
  return {
    keypadDigits,
    keypadCode: keypadDigits.join(''),
    clockHour: keypadDigits[1],
    weights, // left-to-right as they hang
    dial,
    dialCode: dial.join(''),
    bells,
  };
}

export function createGame(seed = 'ninth-bell') {
  return {
    seed: String(seed),
    puzzles: derivePuzzles(seed),
    room: 'reading',
    started: false,
    won: false,
    elapsedSec: 0,
    inventory: [],
    selected: null,
    flags: {
      rugLifted: false, shelfSearched: false, drawerOpen: false,
      noteRead: false, keypadOpen: false, toolboxOpen: false,
      crankInstalled: false, portcullisUp: false, musicRead: false,
      darkSearched: false, bellsRung: false, exitOpen: false,
    },
    taken: {}, // hotspot id -> true once its item is collected
    bellProgress: 0,
    hintsUsed: 0,
    hintTierByObjective: {},
    wrongAttempts: 0,
    keypadLockoutUntil: 0, // elapsedSec at which the keypad accepts input again
    journal: [],
  };
}

function say(state, text) {
  state.journal.push(text);
  return text;
}

export function has(state, item) { return state.inventory.includes(item); }

export function give(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}

export function remove(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selected === item) state.selected = null;
}

export function unlockedRooms(state) {
  const rooms = ['reading'];
  if (state.flags.keypadOpen) rooms.push('mechanism');
  if (state.flags.portcullisUp) rooms.push('bell');
  return rooms;
}

export function moveTo(state, room) {
  if (!unlockedRooms(state).includes(room)) {
    return { ok: false, text: say(state, 'That way is still locked.') };
  }
  state.room = room;
  return { ok: true, text: say(state, `You step into ${ROOM_NAMES[room]}.`) };
}

// ---- item combination -------------------------------------------------
export function combine(state, a, b) {
  const combo = COMBOS.find(
    (c) => (c.a === a && c.b === b) || (c.a === b && c.b === a),
  );
  if (!combo) return { ok: false, text: say(state, 'Those two do not belong together.') };
  if (!has(state, a) || !has(state, b)) {
    return { ok: false, text: say(state, 'You are not carrying both of those.') };
  }
  remove(state, combo.a);
  remove(state, combo.b);
  give(state, combo.makes);
  return { ok: true, makes: combo.makes, text: say(state, combo.text) };
}

export function comboFor(a, b) {
  return COMBOS.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a)) || null;
}

// ---- room 1: reading room ---------------------------------------------
export function liftRug(state) {
  state.flags.rugLifted = true;
  if (!state.taken['rusty-key']) {
    state.taken['rusty-key'] = true;
    give(state, 'rusty-key');
    return { ok: true, got: 'rusty-key', text: say(state, 'Under the rug: a rusty key, hidden by someone in a hurry.') };
  }
  return { ok: true, text: say(state, 'Dust, and the outline where the key lay.') };
}

export function searchShelf(state) {
  state.flags.shelfSearched = true;
  if (!state.taken['oil-can']) {
    state.taken['oil-can'] = true;
    give(state, 'oil-can');
    return { ok: true, got: 'oil-can', text: say(state, 'Behind the Bellfounders’ Ledger sits a can of machine oil.') };
  }
  return { ok: true, text: say(state, 'Ledgers, ledgers, and one suspiciously clean gap.') };
}

export function tryDrawer(state) {
  if (state.flags.drawerOpen) {
    return { ok: true, text: say(state, 'The drawer stands open, empty but for dust.') };
  }
  if (has(state, 'oiled-key')) {
    state.flags.drawerOpen = true;
    give(state, 'lens');
    give(state, 'note');
    state.flags.noteRead = true;
    return {
      ok: true, got: 'lens',
      text: say(state, 'The oiled key turns. Inside: a glass lens and a founder’s note — “Weights remember their order: lightest first.”'),
    };
  }
  if (has(state, 'rusty-key')) {
    state.wrongAttempts += 1;
    return { ok: false, text: say(state, 'The rusty key fits but will not turn. It needs oil.') };
  }
  return { ok: false, text: say(state, 'A locked desk drawer. The keyhole is small and old.') };
}

export function tryKeypad(state, code) {
  if (state.flags.keypadOpen) return { ok: true, text: say(state, 'The keypad door already stands open.') };
  if (state.elapsedSec < state.keypadLockoutUntil) {
    return { ok: false, lockedOut: true, text: say(state, 'The keypad is sulking after wrong codes. Give it a moment.') };
  }
  if (String(code) === state.puzzles.keypadCode) {
    state.flags.keypadOpen = true;
    return { ok: true, text: say(state, 'Four soft chimes. The mechanism door swings inward.') };
  }
  state.wrongAttempts += 1;
  // Every third wrong code earns a short lockout — feedback, never a soft-lock.
  if (state.wrongAttempts % 3 === 0) state.keypadLockoutUntil = state.elapsedSec + 10;
  return { ok: false, text: say(state, 'A flat buzz. The four numbered clues in this room hold the code.') };
}

// ---- room 2: mechanism room -------------------------------------------
export function tryToolbox(state, dialDigits) {
  if (state.flags.toolboxOpen) return { ok: true, text: say(state, 'The toolbox gapes open, its work done.') };
  const entered = Array.isArray(dialDigits) ? dialDigits.join('') : String(dialDigits);
  if (entered === state.puzzles.dialCode) {
    state.flags.toolboxOpen = true;
    give(state, 'crank');
    give(state, 'battery');
    return { ok: true, got: 'crank', text: say(state, 'Lightest first — the dial clicks open. Inside: a crank handle and a torch battery.') };
  }
  state.wrongAttempts += 1;
  return { ok: false, text: say(state, 'The dial resists. The hanging weights know the order.') };
}

export function takeFlashlight(state) {
  if (!state.taken.flashlight) {
    state.taken.flashlight = true;
    give(state, 'flashlight');
    return { ok: true, got: 'flashlight', text: say(state, 'A flashlight hangs by the door — dead, but only for want of a battery.') };
  }
  return { ok: true, text: say(state, 'Only the hook remains.') };
}

export function takeFrame(state) {
  if (!state.taken['brass-frame']) {
    state.taken['brass-frame'] = true;
    give(state, 'brass-frame');
    return { ok: true, got: 'brass-frame', text: say(state, 'On the workbench: an empty brass magnifier frame.') };
  }
  return { ok: true, text: say(state, 'The workbench holds only filings now.') };
}

export function turnCrank(state) {
  if (state.flags.portcullisUp) return { ok: true, text: say(state, 'The great wheel rests, its portcullis raised.') };
  if (!state.flags.crankInstalled) {
    if (!has(state, 'crank')) {
      return { ok: false, text: say(state, 'The great wheel has a square socket and no handle. Something crank-shaped is missing.') };
    }
    remove(state, 'crank');
    state.flags.crankInstalled = true;
    return { ok: true, text: say(state, 'The crank seats into the socket with a satisfying clunk. Turn it again.') };
  }
  state.flags.portcullisUp = true;
  return { ok: true, text: say(state, 'Gears groan, chains sing — the portcullis to the Bell Chamber rises.') };
}

// ---- room 3: bell chamber ---------------------------------------------
export function readMusic(state) {
  if (!has(state, 'magnifier')) {
    return { ok: false, text: say(state, 'Sheet music on the lectern, printed absurdly small. You need magnification.') };
  }
  state.flags.musicRead = true;
  const names = state.puzzles.bells.map((b) => 'ABCD'[b]).join(' · ');
  return { ok: true, text: say(state, `Through the magnifier, the order is clear: ring ${names}.`) };
}

export function searchDark(state) {
  if (!has(state, 'lit-flashlight')) {
    return { ok: false, text: say(state, 'Pitch dark behind the great bell. You need a light before you reach in.') };
  }
  state.flags.darkSearched = true;
  if (!state.taken['iron-key']) {
    state.taken['iron-key'] = true;
    give(state, 'iron-key');
    return { ok: true, got: 'iron-key', text: say(state, 'Your beam finds it: a heavy iron key on a hook behind the bell.') };
  }
  return { ok: true, text: say(state, 'Only cobwebs answer the beam now.') };
}

export function ringBell(state, bellIndex) {
  if (state.flags.bellsRung) return { ok: true, text: say(state, 'The bells hum contentedly. The latch is already thrown.') };
  const expected = state.puzzles.bells[state.bellProgress];
  if (bellIndex === expected) {
    state.bellProgress += 1;
    if (state.bellProgress >= state.puzzles.bells.length) {
      state.flags.bellsRung = true;
      return { ok: true, complete: true, text: say(state, 'The fifth strike lands and somewhere inside the exit door, a latch throws back.') };
    }
    return { ok: true, progress: state.bellProgress, text: say(state, `Bell ${'ABCD'[bellIndex]} rings true. (${state.bellProgress} of ${state.puzzles.bells.length})`) };
  }
  state.wrongAttempts += 1;
  state.bellProgress = 0;
  return { ok: false, text: say(state, 'A discordant clang. The sequence resets — the sheet music knows it.') };
}

export function tryExit(state) {
  if (state.won) return { ok: true, text: say(state, 'You are already out, breathing dawn air.') };
  if (!state.flags.bellsRung) {
    return { ok: false, text: say(state, 'The exit door has no handle, only a latch held by the bells’ counterweight. Ring the order first.') };
  }
  if (!has(state, 'iron-key')) {
    return { ok: false, text: say(state, 'The latch is thrown, but the iron lock still wants its key.') };
  }
  state.flags.exitOpen = true;
  state.won = true;
  return { ok: true, won: true, text: say(state, 'The iron key turns, the ninth bell tolls once for you, and the archive lets you go.') };
}

// ---- objectives & tiered hints -----------------------------------------
// The first unmet step is the current objective; each has three hints of
// rising specificity. Hints cost score, so the journal records every one.
export const OBJECTIVES = [
  {
    id: 'find-key', done: (s) => has(s, 'rusty-key') || has(s, 'oiled-key') || s.flags.drawerOpen,
    title: 'Find a way into the locked drawer',
    hints: [
      'Someone hid things in this room in a hurry. Look low.',
      'The rug is not lying flat. Lift it.',
      'Lift the rug for the rusty key, then search the bookshelf for oil and combine the two.',
    ],
  },
  {
    id: 'open-drawer', done: (s) => s.flags.drawerOpen,
    title: 'Open the desk drawer',
    hints: [
      'Rust is the enemy; the shelf keeps the cure.',
      'Combine the oil can with the rusty key in your inventory.',
      'Select the oil can, then the rusty key, to make the oiled key — then click the drawer.',
    ],
  },
  {
    id: 'keypad', done: (s) => s.flags.keypadOpen,
    title: 'Crack the keypad door (clues I–IV)',
    hints: [
      'Four numbered clues hide in plain sight in this room.',
      'I: bells in the portrait. II: the stopped clock’s hour. III: red book spines. IV: lit candles.',
      'Count each clue object in order I, II, III, IV — those four counts are the code.',
    ],
  },
  {
    id: 'toolbox', done: (s) => s.flags.toolboxOpen,
    title: 'Open the dial toolbox',
    hints: [
      'The founder’s note in the drawer is about order.',
      'Three weights hang in the Mechanism Room, each stamped with a number.',
      'Set the dial to the stamped numbers from the lightest weight to the heaviest.',
    ],
  },
  {
    id: 'portcullis', done: (s) => s.flags.portcullisUp,
    title: 'Raise the portcullis',
    hints: [
      'The great wheel is missing its handle.',
      'The crank from the toolbox fits the wheel’s square socket.',
      'Click the great wheel once to seat the crank, and again to turn it.',
    ],
  },
  {
    id: 'prepare', done: (s) => has(s, 'magnifier') && has(s, 'lit-flashlight'),
    title: 'Prepare: a magnifier and a light',
    hints: [
      'Two tools want assembling before the Bell Chamber makes sense.',
      'Lens + brass frame (workbench) makes a magnifier. Battery + flashlight makes a light.',
      'Combine both pairs in your inventory, then head through the portcullis.',
    ],
  },
  {
    id: 'bells', done: (s) => s.flags.bellsRung,
    title: 'Ring the bells in order',
    hints: [
      'The lectern’s sheet music holds the order — in tiny print.',
      'Read the music through the magnifier, then strike bells A–D in that order.',
      'A wrong bell resets the sequence. Re-read the music any time; it costs nothing.',
    ],
  },
  {
    id: 'exit', done: (s) => s.won,
    title: 'Find the iron key and escape',
    hints: [
      'The exit lock still wants a key, and the chamber has a dark corner.',
      'Shine the lit flashlight behind the great bell.',
      'Take the iron key from behind the bell, then click the exit door.',
    ],
  },
];

export function currentObjective(state) {
  return OBJECTIVES.find((o) => !o.done(state)) || null;
}

export function nextHint(state) {
  const objective = currentObjective(state);
  if (!objective) return { ok: false, text: 'No hints needed — you are out.' };
  const tier = Math.min(state.hintTierByObjective[objective.id] || 0, 2);
  state.hintTierByObjective[objective.id] = tier + 1;
  state.hintsUsed += 1;
  return { ok: true, objective: objective.id, tier: tier + 1, text: say(state, `Hint: ${objective.hints[tier]}`) };
}

// ---- scoring ------------------------------------------------------------
export function score(state) {
  const base = 1000;
  const timeBonus = Math.max(0, 900 - state.elapsedSec); // fades over 15 min
  const hintPenalty = state.hintsUsed * 40;
  const wrongPenalty = state.wrongAttempts * 15;
  const total = Math.max(0, base + timeBonus - hintPenalty - wrongPenalty);
  return { base, timeBonus, hintPenalty, wrongPenalty, total };
}

export function grade(total) {
  if (total >= 1600) return { rank: 'S', title: 'Master Bellfounder' };
  if (total >= 1300) return { rank: 'A', title: 'Archive Keeper' };
  if (total >= 1000) return { rank: 'B', title: 'Journeyman of the Ninth Bell' };
  if (total >= 700) return { rank: 'C', title: 'Apprentice, Escaped' };
  return { rank: 'D', title: 'Out, Eventually' };
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Examine text for every clickable thing, seeded where a clue lives.
export function examine(state, id) {
  const p = state.puzzles;
  const texts = {
    portrait: `The founder’s portrait. Behind her, the painter counted carefully: ${p.keypadDigits[0]} small bells hang in the arch. A brass numeral I is screwed to the frame.`,
    clock: `A wall clock, stopped dead. Its hour hand rests on ${p.clockHour}. A brass numeral II is screwed beneath it.`,
    books: `Bellfounders’ ledgers. ${p.keypadDigits[2]} of them wear red spines. A brass numeral III marks the shelf.`,
    candles: `A mantel of candles, ${p.keypadDigits[3]} still lit against the draught. A brass numeral IV is set into the stone.`,
    weights: `Three counterweights hang in a row, stamped ${p.weights.join(', ')} left to right. The note said: lightest first.`,
    music: state.flags.musicRead
      ? `The order, in the founder’s hand: ${p.bells.map((b) => 'ABCD'[b]).join(' · ')}.`
      : 'Sheet music in print so small it might as well be embroidery.',
    plaque: '“Nine bells were cast. Eight hang in the tower. The ninth keeps the archive.”',
  };
  return texts[id] || 'Nothing remarkable — which, in this archive, is itself suspicious.';
}
