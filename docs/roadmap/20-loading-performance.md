# Phase 20: first load and performance

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Current:** assets load as each scene asks for them, so pictures appear one by one. `public/art` is about 6.7 MB, the
largest files being the counter view (1.2 MB), the arcade plate (1.1 MB) and the street layers (1.8 MB together). Vite
copies `public/` as it is, so publishing does not compress or convert any picture.

**Goal** (user request, 2026-12-17): a proper first load, smaller assets and a page that runs well on weak devices.

- A loading screen in the bar's style that preloads what the first scenes need; the rest (arcade, counter view) loads
  afterwards in the background.
- Keep assets on the device where it pays off: a service worker with Cache Storage is the candidate. Measure what a
  repeat visit costs today first, and make sure a new deploy replaces the cached files.
- Compress the pictures without changing a pixel (lossless WebP or an optimized PNG), as a build step or in the art
  pipeline.
- Profile the running page (frame time, paint, memory) on desktop and a throttled phone, then optimize what is costly.
- Lighter variants of the expensive effects (rain, glows, sway, ghosting, canvases' frame rates).
- A small benchmark that picks the light variants on a device that cannot keep up, with a manual switch to override it.

Takes over the lazy loading and first-load budget item of [phase 11b](11b-ux-pass.md).

## Checklist
- [x] Baseline measured: bytes, time to first scene, frame time
- [x] Loading screen and preload order
- [x] Lossless picture compression
- [x] Caching decided: no service worker for now (user, 2026-12-17); measure a repeat visit on the live site first
- [x] Hot spots optimized
- [ ] Light mode, the benchmark and the switch (deferred, user 2026-12-17: try a real phone first)
- [x] Measured again against the baseline

## Measurements

`node tools/perf.ts` against `vite preview`, on a 60 Hz desktop. "Phone" is 375x812 at 3x, CPU slowed 4x, 1.6 Mbit/s
with 150 ms latency.

Baseline (2026-12-17):

| | desktop | phone |
|---|---|---|
| First scene | 0.17 s, 2.24 MB, 12 requests | 12.33 s, 2.25 MB, 12 requests |
| Repeat visit (local server, so no real revalidation cost) | 0.06 s | 0.73 s |
| Frame p95: walk / into the bar / bar / arcade / drunk | 33 / 17 / 17 / 17 / 34 ms | 17 / 100 / 18 / 36 / 19 ms |
| Main thread busy: walk / bar / drunk | 66 / 27 / 56 % | 83 / 66 / 80 % |

Built: `public/art` 6.7 MB, CSS 244 kB (106 kB gzip, mostly the unused DotGothic16 font faces), JS 442 kB (144 kB gzip).

Hot spots (2026-12-17). The rain and the TV ran `requestAnimationFrame` loops that skipped frames, which still made the
browser recalculate every CSS animation 60 times a second; they now ask for a frame only when one is due
(`src/bar/ticker.ts`). Main thread busy on the phone profile without the network limit, two runs, before -> after:

| Scene | Before | After |
|---|---|---|
| Street, idle | 61-66 % | 12-18 % |
| Street, walking | 85-89 % | 64-66 % |
| Bar, greeting typing | 20-36 % | 9-16 % |
| Bar, settled | 13-18 % | 13-16 % |
| Arcade, settled | 8-15 % | 3-4 % |
| Bar, drunk | 25-32 % | 19-24 % |

Not rendering the off-screen room with `content-visibility: hidden` was tried and dropped: it made the bar much heavier
(15 % -> 66 %). Measure only once a scene has settled; the first seconds after entering it vary wildly.

After (2026-12-17):

| | desktop | phone |
|---|---|---|
| First scene (the street and the bar ready) | 1.14 s, 2.48 MB | 10.23 s, 1.55 MB |
| Repeat visit (local HTTP/1.1 server) | 0.66 s, 103 requests | 3.80 s, 103 requests |
| Frame p95: walk / into the bar / bar / arcade / drunk | 18 / 18 / 18 / 18 / 19 ms | 18 / 18 / 18 / 18 / 18 ms |
| Main thread busy: walk / bar / drunk | 22 / 9 / 45 % | 81 / 17 / 35 % |

Built: `public/art` 2.9 MB as WebP, CSS 90 kB, the loading screen's script 11 kB.

The baseline's frame and load rows are not comparable with these: the script then recorded frames all the time (which
itself made the page busy) and did not wait for a scene to settle. The before/after under Hot spots is the fair one.

Left open: the repeat visit got slower on the local server because there are now about 100 pictures to revalidate
(they are all preloaded). GitHub Pages serves over HTTP/2 and trusts them for 10 minutes; if a repeat visit on the live
site is slow, build the service worker: cache first for the hashed files, network first for the page, only `/`,
`/assets/` and `/art/` (other projects' pages share the origin), old files dropped once every old tab is closed.

Live site (2026-12-17, GitHub Pages, HTTP/2, one run per profile), a repeat visit 11 minutes after the first:

| | First visit | Repeat visit |
|---|---|---|
| desktop | 1.42 s | 1.96 s, 91 requests, about 10 kB |
| phone | 10.29 s | 2.82 s, 90 requests, about 10 kB |

The revalidations cost more than expected, so the service worker is worth building (recommended, not yet decided by the
user). Measure the same way afterwards.


### The first way in (2026-12-18)

The first entrance into the bar on a load stalled: the dissolve stuttered or was skipped, the bar just there. The whole
bar (and the arcade) was mounted only 20vh before the door, so React put it up and its sprites were processed as the
visitor arrived at the door, and the entrance's clock counted wall time, so a stall longer than the dissolve ate it.
Now its clock moves at most 50 ms a frame, the bar is mounted on the first idle moment after the street shows and waits
off the stage, the arcade's wall waits for an idle moment inside, and the first pictures are decoded while loading.

`node tools/perf.ts phone entrance` (from the door straight in; the dissolve and the HUD take 500 ms):

| | Before | After |
|---|---|---|
| Scroll to the door | 1.55-1.58 s, one frame of 1.36-1.67 s | 0.14 s |
| Door to the bar | 1.02-1.13 s, frames of 120-620 ms | 0.53-0.60 s, one frame of 140-215 ms at its end |
| Frames over 34 ms | 21-22 of 47-54 | 5-7 of 70-72 |

First scene unchanged (10.4-11.0 s phone, 1.21 s desktop); walk p95 16.9 ms, bar settled 20 %, arcade 9 %.

The bar was then moved from an idle moment on the street to the loading screen (user, 2026-12-18), so a visitor who
scrolls at once never meets it: `boot.ts` mounts the app under the screen and waits for `whenBarReady` (3 s at most)
before the sign lights. First scene 11.1-12.6 s phone (was 10.4-11.0), 1.64 s desktop (was 1.21); walk p95 17-33 ms,
max 50-67 ms phone; the way in 0.54-0.58 s.

The loading screen became the street's opening shot, the train on the viaduct in the dark (phase 16, 2026-12-18),
taken away without a fade: first scene 1.60 s desktop, the way in 0.61 s (`perf.ts desktop entrance`).
