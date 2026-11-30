[![Lantern Brawl v5 — best two-player fighting game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yiw8551/lantern-brawl-v5/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yiw8551/lantern-brawl-v5/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Lantern Brawl v5 — Rooftop Rumble

A two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200**.

Six original fighters battle on a lantern-lit rooftop at night: KOBO the
Lantern Keeper, VEX the Shadow Blade, BRAM the Iron Smith, SABLE the Ribbon
Dancer, MIRA the Fan Mistress, and JUNO the Rooftop Boxer. Best of 3 rounds,
60 seconds a round. Play against the CPU (EASY / NORMAL / HARD) or a second
player on the same keyboard.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network requests, no build step, all sound synthesized
with WebAudio.

- **P1:** A/D move · W jump · S block · F light · G heavy · H special · T throw · R super
- **P2:** Arrow keys · , light · . heavy · / special · M throw · N super
- Hold away from your opponent to block. Throws break blocks. A full SUPER
  meter unleashes each fighter's signature super move.

## What is in this entry

- `game/src/fighters.js` — the six fighters: silhouettes, stats, move sets
- `game/src/combat.js` — the fixed-60 Hz fight simulation (deterministic)
- `game/src/ai.js` — three CPU difficulty tiers with readable behaviour
- `game/src/input.js` — keyboard + mouse input
- `game/src/render.js` — the living rooftop stage, fighters, HUD, hit feedback
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/shots.js` — staged screenshot states (real game states, frozen)
- `game/src/main.js` — screens, game loop, `?shot=` / `?autotest=` modes
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the kit's `vendor/makefun-game.ts`

## License

MIT — see `LICENSE`.
