# best-escape-room-game-20261221-1600

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Xiadan-8872/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Xiadan-8872/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Ninth Bell Archive** is a three-room escape game. Eight bells hang in
the tower; the ninth keeps the archive — and tonight it keeps you. Escape
through the **Reading Room**, the **Mechanism Room** and the **Bell
Chamber** before dawn, in about 10–15 minutes.

Every run deals a new seed (`?seed=anything`), and every lock is re-dealt
with it — but every clue is hidden in plain sight, in the room itself:

- 🔢 A **keypad door** whose four digits are counts you can see: bells in
  the founder's portrait (I), the stopped clock's hour (II), red book
  spines (III), lit mantel candles (IV).
- 🧰 A **dial toolbox** opened by the founder's rule — the three hanging
  counterweights, lightest first.
- 🔔 Four **bells** to ring in the order written in absurdly small sheet
  music, and an iron exit lock whose key waits in the dark.

Between the locks: a rusty key that wants oil, a lens that wants a frame,
a flashlight that wants a battery — click two inventory items to combine
them. A timer, a score (escape + time bonus − hints − wrong attempts),
tiered hints that cost points, an objective tracker, a journal of
everything you learn, and procedural WebAudio bells, clicks and creaks.

## Play

```sh
node serve.ts        # then open http://localhost:8080
node test.mjs        # engine + scene tests: seeded locks, full escape chain
```

Mouse: click hotspots to examine and use; click two inventory items to
combine. Keyboard: `Tab` + `Enter` everywhere, number keys on the keypad,
`H` hint, `I` inventory, `1`–`3` rooms, `Esc` step back. Zero
dependencies, no build step, no network — the whole game is static files
under `game/`, with the pure puzzle engine in `game/src/engine.js`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2bdkx0kf&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
