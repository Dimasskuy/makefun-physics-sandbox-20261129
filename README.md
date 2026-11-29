# TUMBLEWORKS — Bengkel Runtuh

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dimasskuy/makefun-physics-sandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dimasskuy/makefun-physics-sandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A make.fun entry for [`best-physics-sandbox-game-20261129-0300`](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300):
a complete 2D physics sandbox game that plays offline in a desktop browser.

**TUMBLEWORKS — Bengkel Runtuh**: build structures from blocks and parts on a
workshop bench, then test them — drop a wrecking ball, blow wind, or fire the
cannon — and watch whether they stand. Original name, art, and sounds; no
commercial game copied.

## How to play

Serve `game/` with any static server (or `node serve.ts` → http://localhost:8080)
and open `game/index.html`:

- **Click the arena** to spawn the selected shape; **drag a body** to move it,
  release while moving to **throw** it.
- **5 shapes** (box, plank, triangle, ball, wheel — keys 1–5) × **7 materials**:
  wood (light, breakable), stone (heavy), rubber (bouncy), steel (very heavy),
  ice (slippery), balloon (rises), bomb (explodes on hard impact).
- **Tools**: move (Q), pin two parts together (W), erase (E), cannon (C).
- **Test it**: wrecking ball on a chain, wind (←/→), gravity slider and flip (G),
  slow-mo (S), pause (P), grid snap, rotate (R).
- **3 challenges**: Tower (build the tallest in 60 s), Bridge (span the gap,
  drive the cart across), Demolish (knock the target tower down in 3 cannon shots).
- Juice: trauma screen shake, hit-stop on explosions, dust particles, pop-up
  scores, and synthesized WebAudio sound effects — no audio files, no network.

## Files

- `game/index.html` — the game page (canvas + toolbar)
- `game/src/` — one job per file: `config.js` (tuning), `physics.js` (engine:
  SAT collisions, impulse solver, joints, sleep), `world.js` (state, spawn,
  explode, break), `materials.js`, `tools.js`, `input.js`, `render.js`,
  `effects.js` (shake / hit-stop / particles), `audio.js` (synth SFX),
  `goals.js` (3 challenges), `shots.js` (deterministic screenshot staging),
  `main.js` (boot + fixed-timestep loop), `random.js` (seeded RNG)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game's own code (1280×800)

## Screenshots (deterministic staging)

Each screenshot is staged by `game/src/shots.js` via `?shot=<name>&seed=<n>`
and listed in `shots.json`: tower collapse (cover), bridge challenge,
toolbar build, balloon flight.

## License

MIT — see `LICENSE`.
