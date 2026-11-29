[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/indraHA01/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/indraHA01/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# 🌙 Lullock — a bedtime puzzle that dims you to sleep

**Lullock** is an original bedtime puzzle built for the [make.fun](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) **u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95** bounty ("Lullock: the bedtime puzzle that dims you to sleep"). It plays offline in desktop Chrome from static files — no build step, no network request, no library. Every pixel is drawn in code and every sound is synthesized with WebAudio: no borrowed art, no copied levels, no commercial characters.

A sleepy crescent moon hangs at the heart of a great slow ring — the Dream Ring — carrying eight drifting dream-charms. Three glowing nests wait in the sky, each holding the faint ghost of the charm it wants: the star, the moon, the feather. Turn the ring, gently, and tuck each charm home. Every charm that settles dims the room a shade and quiets the hum a little. When all three are home, the moon closes its eye and the session ends on a short breathing cue — three slow breaths, in and out — then good night.

There is no score, no timer, no fail state and no fast action. The whole point is to switch off.

## How to play

- **← → or A / D:** turn the ring slowly
- **Mouse / touch:** drag the ring around — it follows your hand, never faster than its sleepy pace
- **Space / click:** begin · **P:** pause · **M:** hush the sound · **R:** drift again

## The wind-down, by design

- **One slow puzzle.** The ring's speed is capped and eased, so it can never spin, rush or startle. A charm that drifts near its nest settles home by itself over almost a second.
- **The room dims with you.** Each nest filled deepens the dusk by a third: the sky sinks from evening indigo to night, stars fade in, the moon's eye closes, the text thins. The change is gradual — never a jump.
- **The sound quiets with you.** A soft two-note pad hums underneath; each settled charm rings one low chime, and the pad thins as the dusk deepens, ending almost silent.
- **The breathing cue.** Three breaths — four seconds in, six seconds out — paced by a swelling circle, then "Good night."

## Run it locally

```sh
node serve.ts        # game/ is on http://localhost:8080
```

Screenshots are posed with `?shot=start|play|end` (see `shots.json`). Hand in with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Files

- `game/index.html` + `game/src/` — the game: `config.js` (tuning, palette, charms and nests), `world.js` (the ring, settling, dusk and breathing), `render.js` (the night sky, moon, ring, charms and breathing circle), `audio.js` (synthesized pad and chimes), `input.js` (keyboard and drag), `shots.js` (posed screenshots), `random.js` (seeded randomness), `main.js` (loop and screens)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play-testing
- `screenshots/` — 3 real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
