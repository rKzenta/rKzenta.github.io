# Build, performance and stats tools

Part of the project notes linked from [`CLAUDE.md`](../../CLAUDE.md).

- `tools/vite-art.ts` (Vite plugin): the WebP pictures (needs `sharp`; a picture's pixels are compared, the build fails
  if they differ; cached in `node_modules/.cache/art`, which the deploy workflow keeps), `avatar.png` kept as is;
  `virtual:art` exports their sizes for the loader.
- `node tools/perf.ts [desktop|phone] [closeup|entrance]` after `npm run build` (`closeup`: only the three counter
  close-ups, each way in and out, with frames over 34 ms and long animation frames; `entrance`: the first way into the
  bar on a fresh load, from the door straight in, with how long it took and the long frames over 100 ms and their
  scripts, readable after `npx vite build --minify false`): bytes, time to the first scene, frame times and main
  thread load in a visible Chrome, and the loading's steps (`boot.ts`'s `performance.mark("boot:…")`). Numbers in [`docs/roadmap/20-loading-performance.md`](docs/roadmap/20-loading-performance.md).

### Project stats (`tools/stats.ts`)

- `node tools/stats.ts` (Node's type stripping, no dependencies) reads each project's repo from the GitHub API (stars,
  release downloads, created/pushed dates; `GITHUB_TOKEN` if set) into `src/data/projects.stats.json`, which is
  committed. On any failure it keeps the file and exits 0. The deploy workflow runs it before the build, also weekly
  on a schedule.
- `node tools/contributions.ts` reads the public contribution calendar (`github.com/users/rKzenta/contributions`,
  `data-date`/`data-level` per day) into `src/data/contributions.json` (`{fetchedAt, days: [[date, level]]}`,
  committed) for Memory Leak; same failure rule, run by the deploy workflow after the stats.
