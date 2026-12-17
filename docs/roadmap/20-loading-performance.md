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
- [ ] Baseline measured: bytes, time to first scene, frame time
- [ ] Loading screen and preload order
- [ ] Lossless picture compression
- [ ] Caching decided, and built if it pays off
- [ ] Hot spots optimized
- [ ] Light mode, the benchmark and the switch
- [ ] Measured again against the baseline
