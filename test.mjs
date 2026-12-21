// Headless tests for The Ninth Bell Archive engine: seeded puzzle
// derivation, the full escape chain, wrong-attempt handling, item
// combinations, hints, scoring and grades. Run: node test.mjs
import assert from 'node:assert/strict';
import {
  COMBOS, ITEMS, OBJECTIVES, combine, createGame, currentObjective,
  derivePuzzles, examine, formatTime, grade, has, liftRug, moveTo,
  nextHint, readMusic, ringBell, score, searchDark, searchShelf,
  takeFlashlight, takeFrame, tryDrawer, tryExit, tryKeypad, tryToolbox,
  turnCrank, unlockedRooms,
} from './game/src/engine.js';

let count = 0;
function check(name, fn) {
  fn();
  count += 1;
  console.log(`ok ${count} - ${name}`);
}

// ---- seeded puzzles ------------------------------------------------------
check('same seed deals the same locks', () => {
  assert.deepEqual(derivePuzzles('bell-7'), derivePuzzles('bell-7'));
});
check('different seeds usually deal different codes', () => {
  const codes = new Set(Array.from({ length: 40 }, (_, i) => derivePuzzles(`s${i}`).keypadCode));
  assert.ok(codes.size > 30, `only ${codes.size} distinct codes`);
});
check('keypad code is four countable digits 1-9', () => {
  for (let i = 0; i < 200; i++) {
    const p = derivePuzzles(i);
    assert.match(p.keypadCode, /^[1-9]{4}$/);
    assert.equal(p.clockHour, p.keypadDigits[1]);
  }
});
check('weights are three distinct stamps, dial is lightest first', () => {
  for (let i = 0; i < 200; i++) {
    const p = derivePuzzles(`w${i}`);
    assert.equal(new Set(p.weights).size, 3);
    assert.deepEqual(p.dial, [...p.weights].sort((a, b) => a - b));
    assert.equal(p.dialCode, p.dial.join(''));
  }
});
check('bell order is five strikes, never the same bell twice running', () => {
  for (let i = 0; i < 200; i++) {
    const { bells } = derivePuzzles(`b${i}`);
    assert.equal(bells.length, 5);
    for (let j = 1; j < 5; j++) assert.notEqual(bells[j], bells[j - 1]);
    assert.ok(bells.every((b) => b >= 0 && b <= 3));
  }
});
check('clue text reports the seeded counts', () => {
  const s = createGame('clues');
  assert.ok(examine(s, 'portrait').includes(String(s.puzzles.keypadDigits[0])));
  assert.ok(examine(s, 'clock').includes(String(s.puzzles.clockHour)));
  assert.ok(examine(s, 'books').includes(String(s.puzzles.keypadDigits[2])));
  assert.ok(examine(s, 'candles').includes(String(s.puzzles.keypadDigits[3])));
  assert.ok(examine(s, 'weights').includes(s.puzzles.weights.join(', ')));
});

// ---- room 1 --------------------------------------------------------------
check('locked rooms refuse entry before their locks open', () => {
  const s = createGame('rooms');
  assert.deepEqual(unlockedRooms(s), ['reading']);
  assert.equal(moveTo(s, 'mechanism').ok, false);
  assert.equal(moveTo(s, 'bell').ok, false);
  assert.equal(s.room, 'reading');
});
check('rug hides the rusty key, shelf hides the oil, once each', () => {
  const s = createGame('loot');
  assert.equal(liftRug(s).got, 'rusty-key');
  assert.equal(liftRug(s).got, undefined);
  assert.equal(searchShelf(s).got, 'oil-can');
  assert.equal(searchShelf(s).got, undefined);
  assert.deepEqual([...s.inventory].sort(), ['oil-can', 'rusty-key']);
});
check('drawer refuses no key and a rusty key, opens for the oiled key', () => {
  const s = createGame('drawer');
  assert.equal(tryDrawer(s).ok, false);
  liftRug(s);
  assert.equal(tryDrawer(s).ok, false);
  assert.equal(s.wrongAttempts, 1);
  searchShelf(s);
  assert.equal(combine(s, 'oil-can', 'rusty-key').ok, true);
  assert.ok(has(s, 'oiled-key') && !has(s, 'oil-can') && !has(s, 'rusty-key'));
  assert.equal(tryDrawer(s).ok, true);
  assert.ok(has(s, 'lens') && has(s, 'note') && s.flags.noteRead);
});
check('combinations are order-free and reject nonsense pairs', () => {
  const s = createGame('combo');
  s.inventory.push('rusty-key', 'oil-can', 'lens');
  assert.equal(combine(s, 'rusty-key', 'lens').ok, false);
  assert.equal(combine(s, 'rusty-key', 'oil-can').makes, 'oiled-key');
  assert.equal(combine(s, 'lens', 'brass-frame').ok, false); // not carrying the frame
});
check('every combo output is a real item', () => {
  for (const c of COMBOS) {
    assert.ok(ITEMS[c.a] && ITEMS[c.b] && ITEMS[c.makes], JSON.stringify(c));
  }
});
check('keypad accepts only the seeded code', () => {
  const s = createGame('pad');
  const wrong = s.puzzles.keypadCode === '1111' ? '2222' : '1111';
  assert.equal(tryKeypad(s, wrong).ok, false);
  assert.equal(s.flags.keypadOpen, false);
  assert.equal(tryKeypad(s, s.puzzles.keypadCode).ok, true);
  assert.deepEqual(unlockedRooms(s), ['reading', 'mechanism']);
});
check('three wrong codes lock the keypad briefly, then it recovers', () => {
  const s = createGame('lockout');
  const wrong = s.puzzles.keypadCode === '9999' ? '8888' : '9999';
  tryKeypad(s, wrong); tryKeypad(s, wrong); tryKeypad(s, wrong);
  assert.equal(tryKeypad(s, s.puzzles.keypadCode).lockedOut, true);
  s.elapsedSec += 11;
  assert.equal(tryKeypad(s, s.puzzles.keypadCode).ok, true);
});

// ---- room 2 --------------------------------------------------------------
function toMechanism(seed) {
  const s = createGame(seed);
  liftRug(s); searchShelf(s);
  combine(s, 'oil-can', 'rusty-key');
  tryDrawer(s);
  tryKeypad(s, s.puzzles.keypadCode);
  moveTo(s, 'mechanism');
  return s;
}
check('dial toolbox opens lightest-first and yields crank + battery', () => {
  const s = toMechanism('toolbox');
  const reversed = [...s.puzzles.dial].reverse().join('');
  if (reversed !== s.puzzles.dialCode) assert.equal(tryToolbox(s, reversed).ok, false);
  assert.equal(tryToolbox(s, s.puzzles.dial).ok, true);
  assert.ok(has(s, 'crank') && has(s, 'battery'));
});
check('flashlight and frame are single pickups', () => {
  const s = toMechanism('pickups');
  assert.equal(takeFlashlight(s).got, 'flashlight');
  assert.equal(takeFlashlight(s).got, undefined);
  assert.equal(takeFrame(s).got, 'brass-frame');
  assert.equal(takeFrame(s).got, undefined);
});
check('crank seats, then turns, then the portcullis is up', () => {
  const s = toMechanism('crank');
  assert.equal(turnCrank(s).ok, false); // no crank yet
  tryToolbox(s, s.puzzles.dial);
  assert.equal(turnCrank(s).ok, true);
  assert.ok(s.flags.crankInstalled && !s.flags.portcullisUp && !has(s, 'crank'));
  assert.equal(turnCrank(s).ok, true);
  assert.ok(s.flags.portcullisUp);
  assert.deepEqual(unlockedRooms(s), ['reading', 'mechanism', 'bell']);
});

// ---- room 3 --------------------------------------------------------------
function toBell(seed) {
  const s = toMechanism(seed);
  takeFrame(s); takeFlashlight(s);
  tryToolbox(s, s.puzzles.dial);
  combine(s, 'lens', 'brass-frame');
  combine(s, 'battery', 'flashlight');
  turnCrank(s); turnCrank(s);
  moveTo(s, 'bell');
  return s;
}
check('sheet music needs the magnifier, then names the order', () => {
  const s = toMechanism('music');
  assert.equal(readMusic(s).ok, false); // lens alone is not enough
  takeFrame(s);
  combine(s, 'lens', 'brass-frame');
  const r = readMusic(s);
  assert.equal(r.ok, true);
  assert.ok(r.text.includes('ABCD'[s.puzzles.bells[0]]));
});
check('dark corner needs a lit flashlight and yields the iron key', () => {
  const s = toMechanism('dark');
  assert.equal(searchDark(s).ok, false);
  takeFlashlight(s);
  assert.equal(searchDark(s).ok, false); // dead flashlight is not a light
  tryToolbox(s, s.puzzles.dial);
  combine(s, 'battery', 'flashlight');
  assert.equal(searchDark(s).got, 'iron-key');
  assert.equal(searchDark(s).got, undefined);
});
check('bells ring in order; a wrong bell resets the sequence', () => {
  const s = toBell('bells');
  const order = s.puzzles.bells;
  assert.equal(ringBell(s, order[0]).ok, true);
  const wrongBell = [0, 1, 2, 3].find((b) => b !== order[1]);
  assert.equal(ringBell(s, wrongBell).ok, false);
  assert.equal(s.bellProgress, 0);
  for (const b of order) ringBell(s, b);
  assert.ok(s.flags.bellsRung);
});
check('exit needs bells rung AND the iron key, in any order of finding', () => {
  const s = toBell('exit');
  assert.equal(tryExit(s).ok, false); // neither
  for (const b of s.puzzles.bells) ringBell(s, b);
  assert.equal(tryExit(s).ok, false); // latch thrown, no key
  searchDark(s);
  assert.equal(tryExit(s).won, true);
  assert.ok(s.won && s.flags.exitOpen);
});

// ---- objectives, hints, scoring -------------------------------------------
check('objective chain advances through all eight steps', () => {
  const s = createGame('objectives');
  const seen = [];
  const note = () => seen.push(currentObjective(s)?.id);
  note();
  liftRug(s); searchShelf(s); note();
  combine(s, 'oil-can', 'rusty-key'); tryDrawer(s); note();
  tryKeypad(s, s.puzzles.keypadCode); note();
  moveTo(s, 'mechanism'); tryToolbox(s, s.puzzles.dial); note();
  takeFrame(s); takeFlashlight(s);
  turnCrank(s); turnCrank(s); note();
  combine(s, 'lens', 'brass-frame'); combine(s, 'battery', 'flashlight'); note();
  moveTo(s, 'bell');
  for (const b of s.puzzles.bells) ringBell(s, b);
  note();
  searchDark(s); tryExit(s); note();
  assert.deepEqual(seen, [
    'find-key', 'open-drawer', 'keypad', 'toolbox',
    'portcullis', 'prepare', 'bells', 'exit', undefined,
  ]);
  assert.equal(OBJECTIVES.length, 8);
});
check('hints escalate in tiers and are counted', () => {
  const s = createGame('hints');
  const h1 = nextHint(s); const h2 = nextHint(s); const h3 = nextHint(s); const h4 = nextHint(s);
  assert.deepEqual([h1.tier, h2.tier, h3.tier, h4.tier], [1, 2, 3, 3]);
  assert.notEqual(h1.text, h2.text);
  assert.equal(s.hintsUsed, 4);
});
check('score: base + fading time bonus − hints − wrong attempts', () => {
  const s = createGame('score');
  s.elapsedSec = 300; s.hintsUsed = 2; s.wrongAttempts = 3;
  assert.deepEqual(score(s), {
    base: 1000, timeBonus: 600, hintPenalty: 80, wrongPenalty: 45, total: 1475,
  });
  s.elapsedSec = 99999;
  assert.equal(score(s).timeBonus, 0);
  assert.ok(score(s).total >= 0);
});
check('grades span S to D', () => {
  assert.equal(grade(1900).rank, 'S');
  assert.equal(grade(1400).rank, 'A');
  assert.equal(grade(1100).rank, 'B');
  assert.equal(grade(800).rank, 'C');
  assert.equal(grade(100).rank, 'D');
});
check('formatTime pads minutes and seconds', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(754), '12:34');
});

// ---- the whole escape, many seeds -----------------------------------------
check('full escape is winnable on 60 different seeds', () => {
  for (let i = 0; i < 60; i++) {
    const s = toBell(`run-${i}`);
    readMusic(s);
    for (const b of s.puzzles.bells) assert.equal(ringBell(s, b).ok, true);
    searchDark(s);
    assert.equal(tryExit(s).won, true, `seed run-${i}`);
    assert.equal(currentObjective(s), null);
  }
});
check('journal records the story of a run', () => {
  const s = toBell('journal');
  assert.ok(s.journal.length >= 8);
  assert.ok(s.journal.every((line) => typeof line === 'string' && line.length > 0));
});

// ---- rendered scenes carry the clues --------------------------------------
const { roomSvg } = await import('./game/src/render.js');
const countOf = (haystack, needle) => haystack.split(needle).length - 1;

check('reading room renders countable clues matching the seed', () => {
  for (const seed of ['a', 'bell-7', 'xyz', '42']) {
    const s = createGame(seed);
    const svg = roomSvg(s);
    assert.equal(countOf(svg, 'class="flame"'), s.puzzles.keypadDigits[3], seed);
    assert.equal(countOf(svg, 'fill="#b0332c"'), s.puzzles.keypadDigits[2], seed);
    for (const action of ['shelf', 'rug', 'desk', 'portrait', 'clock', 'candles', 'keypad-door']) {
      assert.ok(svg.includes(`data-action="${action}"`), `${seed} ${action}`);
    }
    for (const roman of ['>I<', '>II<', '>III<', '>IV<']) assert.ok(svg.includes(roman), roman);
  }
});
check('mechanism room stamps the seeded weights left to right', () => {
  const s = toMechanism('weights-render');
  const svg = roomSvg(s);
  const stamped = [...svg.matchAll(/class="weight-num"[^>]*>(\d)</g)].map((m) => Number(m[1]));
  assert.deepEqual(stamped, s.puzzles.weights);
  for (const action of ['weights', 'wheel', 'workbench', 'flashlight-hook', 'toolbox', 'portcullis']) {
    assert.ok(svg.includes(`data-action="${action}"`), action);
  }
});
check('bell chamber renders four lettered bells and the exit lock', () => {
  const s = toBell('bell-render');
  const svg = roomSvg(s);
  for (let i = 0; i < 4; i++) {
    assert.ok(svg.includes(`data-action="bell-${i}"`));
    assert.ok(svg.includes(`>${'ABCD'[i]}<`));
  }
  for (const action of ['exit-door', 'lectern', 'dark-corner', 'plaque']) {
    assert.ok(svg.includes(`data-action="${action}"`), action);
  }
});
check('scene state changes are visible (open drawer, raised portcullis)', () => {
  const s = createGame('state-render');
  assert.ok(roomSvg(s).includes('LOCKED DRAWER'));
  liftRug(s); searchShelf(s); combine(s, 'oil-can', 'rusty-key'); tryDrawer(s);
  assert.ok(!roomSvg(s).includes('LOCKED DRAWER'));
  const m = toMechanism('state-render-2');
  assert.ok(roomSvg(m).includes('PORTCULLIS'));
  tryToolbox(m, m.puzzles.dial); turnCrank(m); turnCrank(m);
  assert.ok(roomSvg(m).includes('BELLS →'));
});

console.log(`\n${count} tests passed — the archive can be escaped.`);
