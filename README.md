# best-escape-room-game-20261221-1600

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Xiadan-8872/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Xiadan-8872/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Ninth Bell Archive** — a candlelit escape room in three rooms. You are locked in a
midnight archive with one chained way out: read the harbour painting's corner numbers the
way the lectern book directs to open the desk drawer (brass key, torn note); unlock the
observatory and repeat the telescope's five-glyph constellation on the lever panel (silver
key); combine candle and matches to light the pitch-dark cellar and fetch a fuse; then give
the vault its power, its silver key, and the sum from the torn note — before the ninth bell.

Every code is derived from a seed and every clue is readable inside the rooms, so each
archive is provably solvable: `test.mjs` plays a full escape for hundreds of seeds and
checks that wrong codes, wrong levers and locked doors all refuse properly. Timed scoring
with hint and mistake penalties (S/A/B/C grades), staged hints, an objective line that
always names the next step, synthesized WebAudio sounds, zero dependencies, no build step.
Add `?seed=anything` for a fresh archive with new codes and new stars.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node test.mjs        # engine tests: solvability, refusals, scoring
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=2bdkx0kf&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
