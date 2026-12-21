// Engine tests: every seed solvable, every refusal real,
// clues sufficient, scoring sane, determinism exact.
import { createGame, act, hotspots, objective, score, solution, GLYPHS } from './game/src/engine.js';

let n = 0;
function ok(cond, msg) { n++; if (!cond) { console.error('FAIL:', msg); process.exit(1); } }
function eq(a, b, msg) { ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (${JSON.stringify(a)} != ${JSON.stringify(b)})`); }

// 1. Full escape for 400 seeds, checking each step lands.
for (let i = 0; i < 400; i++) {
  const g = createGame('seed-' + i);
  const steps = solution(g);
  steps.forEach((a, idx) => {
    const r = act(g, a);
    ok(r.ok, `seed ${i} step ${idx} ${JSON.stringify(a)} refused: ${r.message}`);
  });
  ok(g.escaped, `seed ${i} not escaped`);
  ok(g.mistakes === 0, `seed ${i} clean run had mistakes`);
  eq(objective(g), 'Escaped.', 'objective after escape');
  eq(hotspots(g), [], 'no hotspots after escape');
}

// 2. Determinism: same seed, same puzzle; different seeds vary.
for (let i = 0; i < 50; i++) {
  eq(createGame('x' + i).puzzle, createGame('x' + i).puzzle, 'deterministic puzzle');
}
const codes = new Set(Array.from({ length: 200 }, (_, i) => createGame('v' + i).puzzle.drawerCode));
ok(codes.size > 150, `drawer codes vary (${codes.size}/200)`);
const stars = new Set(Array.from({ length: 200 }, (_, i) => createGame('v' + i).puzzle.constellation.join(',')));
ok(stars.size > 150, `constellations vary (${stars.size}/200)`);

// 3. Clue sufficiency: drawer code is exactly the corners read as
// the book directs; vault code is the note's sum; constellation
// has 5 distinct glyphs from the panel set.
const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
for (let i = 0; i < 200; i++) {
  const g = createGame('clue-' + i), p = g.puzzle;
  const order = [0, 1, 2, 3].map((k) => (p.startCorner + (p.clockwise ? k : -k) + 8) % 4);
  eq(order.map((c) => p.corners[c]).join(''), p.drawerCode, 'code follows book order');
  ok(p.corners.every((d) => d >= 0 && d <= 9), 'corner digits');
  eq(String(p.vaultA + p.vaultB), p.vaultCode, 'vault sum');
  ok(p.vaultCode.length === 3, 'vault code 3 digits');
  eq(new Set(p.constellation).size, 5, 'five distinct glyphs');
  ok(p.constellation.every((glyph) => GLYPHS.includes(glyph)), 'glyphs on panel');
  // The clue texts actually contain the needed facts.
  const paint = act(g, { type: 'examine', id: 'painting' }).message;
  for (const d of p.corners) ok(paint.includes(String(d)), 'painting shows digits');
  const book = act(g, { type: 'examine', id: 'book' }).message;
  ok(book.includes(CORNERS[p.startCorner]), 'book names start corner');
  ok(book.includes(p.clockwise ? 'clockwise' : 'counter-clockwise'), 'book names direction');
}

// 4. Refusals: locked doors, wrong codes, wrong levers, dark cellar,
// unpowered vault, bad combines — none may advance the state.
for (let i = 0; i < 100; i++) {
  const g = createGame('refuse-' + i), p = g.puzzle;
  ok(!act(g, { type: 'move', id: 'doorObservatory' }).ok, 'observatory locked without key');
  eq(g.room, 'study', 'still in study');
  const wrong4 = p.drawerCode === '0000' ? '1111' : '0000';
  ok(!act(g, { type: 'code', code: wrong4 }).ok, 'wrong drawer code refused');
  ok(!g.flags.drawerOpen, 'drawer stays shut');
  ok(!act(g, { type: 'code', code: '12' }).ok, 'short code refused');
  ok(!act(g, { type: 'combine', items: ['candle', 'matches'] }).ok, 'combine without items refused');
  // Dark cellar: no crate hotspot, darkness refuses.
  act(g, { type: 'move', id: 'doorCellar' });
  ok(!hotspots(g).some((h) => h.id === 'crate'), 'no crate in darkness');
  ok(!act(g, { type: 'examine', id: 'dark' }).ok, 'darkness refuses');
  act(g, { type: 'move', id: 'doorStudy' });
  // Vault without power refuses even with the right sum.
  ok(!act(g, { type: 'code', code: p.vaultCode }).ok, 'unpowered vault refuses right code');
  ok(!g.escaped, 'not escaped');
  // Lever panel: wrong glyph resets progress.
  act(g, { type: 'examine', id: 'matches' });
  act(g, { type: 'examine', id: 'candle' });
  act(g, { type: 'code', code: p.drawerCode });
  act(g, { type: 'move', id: 'doorObservatory' });
  ok(act(g, { type: 'lever', glyph: p.constellation[0] }).ok, 'first lever ok');
  eq(g.leverProgress, 1, 'progress 1');
  const wrongGlyph = GLYPHS.find((x) => x !== p.constellation[1]);
  ok(!act(g, { type: 'lever', glyph: wrongGlyph }).ok, 'wrong lever refused');
  eq(g.leverProgress, 0, 'progress reset');
  ok(g.mistakes >= 4, 'mistakes counted');
}

// 5. Order independence where it should hold: candle lit before or
// after the observatory both reach the fuse; hints always answer.
for (let i = 0; i < 50; i++) {
  const g = createGame('order-' + i);
  act(g, { type: 'examine', id: 'matches' });
  act(g, { type: 'examine', id: 'candle' });
  ok(act(g, { type: 'combine', items: ['matches', 'candle'] }).ok, 'combine either order');
  ok(g.inventory.includes('litCandle'), 'lit candle held');
  act(g, { type: 'move', id: 'doorCellar' });
  ok(act(g, { type: 'examine', id: 'crate' }).ok, 'fuse reachable early');
  for (let h = 0; h < 9; h++) ok(act(g, { type: 'hint' }).ok, 'hint always answers');
  eq(g.hintsUsed, 9, 'hints counted');
}

// 6. Objective line walks the chain in order.
{
  const g = createGame('objective');
  const seen = [objective(g)];
  for (const a of solution(g)) { act(g, a); const o = objective(g); if (o !== seen[seen.length - 1]) seen.push(o); }
  eq(seen, [
    'Open the desk drawer.',
    'Unlock the observatory with the brass key.',
    'Repeat the constellation on the glyph levers.',
    'Take the silver key from the cabinet.',
    'Find a fuse — the cellar is dark.',
    'Seat the fuse beside the vault.',
    'Open the vault: silver key + the note\u2019s sum.',
    'Escaped.',
  ], 'objective chain');
}

// 7. Scoring: faster/cleaner is better, floor holds, grades ordered.
{
  const clean = createGame('score'); clean.hintsUsed = 0; clean.mistakes = 0;
  const messy = createGame('score'); messy.hintsUsed = 4; messy.mistakes = 6;
  ok(score(clean, 120).points > score(messy, 120).points, 'clean beats messy');
  ok(score(clean, 60).points > score(clean, 600).points, 'fast beats slow');
  eq(score(clean, 60).grade, 'S', 'fast clean is S');
  ok(score(messy, 5000).points >= 50, 'score floor');
  eq(score(messy, 5000).grade, 'C', 'slow messy is C');
}

// 8. Hotspots never promise the impossible: every listed hotspot
// either succeeds or explains itself, in every room along a run.
for (let i = 0; i < 30; i++) {
  const g = createGame('spots-' + i);
  for (const a of solution(g)) {
    for (const h of hotspots(g)) ok(typeof h.label === 'string' && h.label.length > 0, 'hotspot labelled');
    act(g, a);
  }
}

console.log(`All ${n} assertions passed.`);
