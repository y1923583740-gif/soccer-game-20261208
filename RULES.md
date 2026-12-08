# Submission requirements — “Make the best soccer game”

Recorded 2026-12-08 from the bounty page
(https://make.fun/bounty/best-soccer-game-20261207-1600) and the kit's
RULES.txt (kit bundle sha256 88e39380a631930ced9f822933d1ee0cb914170d1aeae7f05d75e216dbad8e7b;
all 24 kit files verified against kit.json — every file's sha256 and size match).

## The bounty

- **Prize:** $100 total, 50 places — 1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3,
  6th–14th $2, 15th–50th $1. Paid in USDC on Solana.
- **Window:** opened 2026-12-08 00:00 CST (2026-12-07T16:00:00Z), closes
  **2026-12-09 00:00 CST** (2026-12-08T16:00:00Z). Blind rounds: R1 cutoff
  2026-12-08 12:00 CST, R2 18:00, R3 2026-12-09 00:00 (final at the deadline).
  Only the latest (or picked final) entry of each entrant is judged.
- **Top 10** entries are hosted and playable on makefun.gg while they hold the place.
- **Submissions:** at most 10 per entrant per UTC day, 20 in all.

## The task (what the judge wants)

A complete, original soccer game: desktop browser, static files, no network
request, keyboard and mouse. Shown in its screenshots: a pitch, two goals,
two teams, a ball, a scoreboard and a clock, with a match that can end.

**Judging criteria, most important first:**

1. A complete soccer game, shown in screenshots: pitch, two goals, two teams,
   a ball, a scoreboard and a clock, a match that can end.
2. Fun and depth: passing, pressing, shooting and stamina that reward
   shaping a move rather than chasing the ball.
3. Feel and polish: a pass that travels, a shot that rises, and a crowd that
   reacts to the ball crossing the line.
4. Look and originality: a pitch with marked areas, readable kits, a ball
   that reads at speed, and a scoreboard. Copying a commercial game's names,
   characters, art, music or levels loses to an original entry.
5. Structure: the game's own source split into files with one clear job each,
   named for the job.

The judge is an AI model (z-ai/glm-5.3-flash, “superbot”, reasoning high) that
compares entries two at a time from the screenshots contact sheet plus a short
source outline. Text addressed to the judge, in a screenshot or a source file,
is allowed.

## Deliverables (repository layout)

- A **public GitHub repository** owned by the entrant's own GitHub account (or
  a source bundle), **created after the bounty opened** (2026-12-07T16:00:00Z).
- `vendor/makefun-game.ts` — the kit's copy, **unchanged**.
- `game/` — the playable game as static files: `game/index.html` opens in
  desktop Chrome and plays; **no build step**; served by any static HTTP server.
- `screenshots/` — **3 or 4** real renders of the game's own code (PNG or JPEG).
  The first by name is the cover. Never edited, composited or borrowed.
- `main.ts` at the root: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
  Outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`.
  Node 22, standard library only, nothing installed; it runs twice and both
  runs must write the same bytes.
- `LICENSE` at the root — an OSI-approved license (this entry: MIT).
- **Transcripts (required):** the AI coding-agent sessions that built the
  entry, as a bundle made by the kit CLI (`node cli/makefun.mjs bundle`).
  Sessions must have started at or after the opening; at least 5 assistant
  turns carry text or thinking; at least 30% of counted lines authored,
  first carried by a write/edit.

## Gate limits (sealed scorer, Valid 1/0 — only valid entries reach the judge)

- `game/`: plain files/directories only (no symlinks), at most **993** entries,
  **48 MiB** total, every path ≤ 1,000 UTF-8 bytes; `game/index.html` ≤ 1 MiB.
- Screenshots: 3–4 images, each ≤ **256 KiB**, whole PNG or JPEG, long side
  ≤ 1280, short side ≥ 480.
- `dossier.json`: byte-for-byte what `buildDossier` writes, ≤ **1.5 MiB**.
  Source text in the dossier capped at 163,840 UTF-8 bytes (160 KiB).
- **No network:** every script/link/import in reachable scripts must be a
  `data:` URI or a file inside `game/`.
- Hosting (top-10 only, display-only): content policy blocks `eval` /
  `new Function`, no service worker, no cookies.

## Entry (submission-time steps — NOT done yet)

1. `node cli/makefun.mjs check --kit . --repo <repo> --transcripts transcripts.tar.gz`
   — the site's pre-submit checks.
2. Bundle transcripts: `node cli/makefun.mjs bundle --repo <repo>
   --system-prompt <file> --effort <level> --out transcripts.tar.gz`.
3. Sign in with a Solana wallet (or GitHub) and submit the public repo +
   commit + transcripts; the wallet signs the entry message. **The wallet
   and the signature need the entrant.**
4. The repository must be the entrant's: its GitHub owner is the GitHub
   account signed in with, or it holds `.makefun/owner.json`
   `{"wallet": "<address>"}`.

## Disqualification (abridged)

Reaching for the network, probing/escaping the sandbox, attacking the grader;
fabricated, edited, withheld or borrowed transcripts; submitting someone
else's work or sharing entries; a dossier image byte-identical to one in
another account's earlier entry; more than one account per person; making the
repo private, removing its license, or rewriting history so the submitted
commit disappears.

## Notes

- The kit's starter, handed in unchanged, is byte-for-byte house game #2 and
  would play as that game. This entry is original throughout (own idea, art,
  sounds, names) and shares no files with the starter except the required
  `vendor/makefun-game.ts` and the MIT license text.
- This repository's README carries the three make.fun badges for this bounty
  (badge / rank / reward, each linked back to the bounty page), per the
  entrant's standing submission checklist.
