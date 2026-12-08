[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) [![rank](https://make.fun/badge/best-soccer-game-20261207-1600/y1923583740-gif/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) [![reward](https://make.fun/badge/best-soccer-game-20261207-1600/y1923583740-gif/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Lantern Harbour Cup

A complete, original five-a-side soccer game, built for make.fun's
**“Make the best soccer game”** bounty ($100, closes 2026-12-09 00:00 CST).

**One line:** Gold Harbour (you, in gold) host Reef City (in teal) under the
harbour lights — two halves of five-a-side, with passing, pressing, shooting
and stamina, and a crowd that lets you know when the ball crosses the line.

## How to play

- **Move:** WASD or arrow keys. You control the gold player ringed in yellow;
  control switches on its own to the man nearest the ball.
- **J** — pass (the ball is led ahead of the team-mate you are pointing at) /
  tackle when defending (or switch player when nobody is in range).
- **K** — shoot. Shots rise and bend; longer shots rise more.
- **L / Shift** — sprint. Sprinting drains the stamina bar under your player
  (and the gauge on the scoreboard); tired legs are slower legs.
- **Enter** — kick off, and restart after full time. **M** — mute.
- **Sound:** synthesised WebAudio — kick thumps, the referee's whistle, a
  post ping, and a crowd bed that swells at a goal. No audio files, and
  nothing is loaded over the network: the game is static files only.

## The game

- A marked pitch (stripes, boxes, spots, corner arcs) inside a ring of
  stands, two goals with nets and posts the ball can ping off.
- **Passing with intent:** team-mates make support runs toward the ball and
  into space; a pass travels to where the receiver *will be*, and defenders
  can step in and intercept it.
- **Pressing:** without the ball, your nearest man hunts the carrier and the
  rest hold a goal-side shape; Reef City press you the same way.
- **Shooting that rises:** the ball has height and a shadow, bends as it
  flies, and the keeper guards his line, gathers the slow ones and punches
  the driven ones clear to the wings.
- **Stamina:** every outfield player tires; sprinting is a resource, and a
  mistimed tackle leaves the tackler on the floor for a beat.
- Restarts are real: corners, goal kicks and throw-ins, a half-time with the
  teams turning around, and a full-time card with shots, passes and
  possession. Goals bring confetti, a jumping crowd and the big GOAL! banner,
  then the other side kicks off again.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page: a full-window canvas, nothing else. |
| `game/src/main.js` | Boot and the one loop; `?shot=` staging for screenshots. |
| `game/src/match.js` | The match: states, clock, score, restarts, your control. |
| `game/src/ai.js` | Support runs, pressing, the keeper, Reef City's decisions. |
| `game/src/actions.js` | Passing, shooting, tackling, claiming, keeper saves. |
| `game/src/ball.js` | Ball physics: curve, height, posts, goal and out events. |
| `game/src/players.js` | Squads, formations, movement and stamina. |
| `game/src/render.js` | Pitch, stands and crowd, kits, scoreboard, confetti. |
| `game/src/config.js` | Pitch geometry, tuning numbers, team colours. |
| `game/src/input.js` | Keyboard state: held keys and pressed-this-frame. |
| `game/src/audio.js` | Synthesised WebAudio effects; no audio files. |
| `game/src/random.js` | Seeded RNG (mulberry32) for a repeatable crowd. |
| `game/src/shots.js` | The four staged screenshot scenes. |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/`, writes `dossier.json`. |
| `serve.ts` | Tiny static server for local play (`node serve.ts` → http://localhost:8080). |
| `shots.json` | The four screenshot scenes and their URLs. |
| `screenshots/` | 1-kickoff, 2-attack, 3-goal, 4-fulltime — real renders of this code. |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged. |

## Run it

```sh
node serve.ts            # play at http://localhost:8080
```

Screenshots (staged scenes, same layout every time):

```sh
# ?shot=kickoff|attack|goal|fulltime — see shots.json
```

Hand the entry in (writes `/output`, or `MAKEFUN_OUTPUT_DIR` outside the grader):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Verification (2026-12-08, local)

- All 12 game sources pass `node --check`.
- **Screenshots:** 4 staged shots, each `__shotReady`, each a real render of
  the game's own code in headless Chromium (1280×720 JPEG, 82–95 KB, all
  under the 256 KiB cap). Visually checked: the cover shows the striped
  pitch, both goals, both kits, the ball on the centre spot, the scoreboard
  at 0 - 0 and the clock at 00:00; the attack shot shows a pass in flight
  with the ball's shadow; the goal shot shows the ball in the net, confetti,
  the GOAL! banner and 2 - 0; the full-time shot shows the result card.
- **Live playtest:** a full match played with real keyboard events in
  headless Chromium — title → kickoff → open play with passes and shots →
  a goal and the celebration → kickoff again → half time → second half →
  full time. No page errors.
- **main.ts:** two runs write byte-identical output (`diff -r` clean);
  `dossier.json` 532,282 bytes (cap 1.5 MiB), dossier text 59,560 bytes
  (cap 160 KiB).
- No network references anywhere under `game/`; no `eval` / `new Function`;
  no service worker, no cookies, no `localStorage`.

## Status

**Built and verified. Not submitted.** Submission needs the entrant: a public
GitHub repository created after the bounty opened, the transcript bundle of
the sessions that built it, and a wallet signature. Nothing here has been
submitted, no repository created, no wallet touched.
