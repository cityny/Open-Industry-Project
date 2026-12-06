# Working on the fork: the fast loop

The original project's checks are thorough and slow (full tests about 7 minutes, lint 2, thumbnails 4, deploy 3). For the fork the day-to-day
loop is shorter. GitHub Actions still runs the full set on every push, so this loop is a fast first answer, not the last word.

## Tools (native on the VPS, no Docker)

| Command | What it does | Time |
|---|---|---|
| `scripts/fork-check.sh` | type check, eslint on the changed files, the tests that import them, the i18n / theme / keymap gates, and `build-parts --check` when a part changed | about 10-60 s |
| `scripts/fork-check.sh --full` | everything CI runs without the browser (`npm run check -- --quick`) | about 7 min |
| `scripts/fork-dev.sh` / `scripts/fork-dev.sh stop` | a vite dev server on 127.0.0.1:5198, left running | seconds |
| `node scripts/fork-probe.mjs e2e/probes/<probe>.mjs` | drives the dev server with a native headless browser; the probe script gets the page and prints JSON | about 90 s, mostly the page load in software GL |
| `npm run thumbnails -- --stale` | pictures for new parts; needs port 5197 free | about 3 min |

The thumbnail generator is the one slow native step (it can sit for 10+ minutes in software GL); if it stalls, run the Docker recipe in this repo's git history (a Playwright container, Node 24, vite started first, `gen-thumbnails.mjs` with `startVite` replaced) and chown the result back. Node 22 and Playwright's Chromium are installed on the VPS. `node_modules` belongs to `debian` (Docker used to make it root-owned: if a Docker run is
ever used again, chown it back).

## Habits that keep changes short

- Fork code goes in files of its own (`controller/pilotBuild.ts`, `PilotBuildHud.tsx`, `docs/fork-design.md` lists them), and the shared
  files take only small hooks. That keeps merges from `upstream` short.
- A new part: `examples/parts/<dir>/part.js`, `npm run build-parts -- <dir>`, `npm run parts:record`, regenerate the snap and census
  goldens with `-u` (they list every part on purpose), commit.
- A headless page only renders on input, so a probe that waits for the next frame calls `tools.settle()`.
- The headless pilot cannot aim at a wall: a probe fakes the hit with `window.__oip.controller.view.surfaceAt = () => ({ point, normal, partId })`
  (see `e2e/probes/pilot-build.mjs`).
- Disk is tight on the VPS (about 8 GB free): `docker image prune` and the Playwright browsers under `~/.cache/ms-playwright` are the first places to look.
