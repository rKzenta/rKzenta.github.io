# Phase 12: weather snow (#12, low priority)

Part of the roadmap, see [README](README.md) for the decisions and the phase order.

**Weather state:** `rain | snow | clear`, chosen by date (winter months favor snow) with a seeded PRNG; the TV weather channel shows the same.

**Code:** `PixelRain` → `PixelWeather` with a snow mode (slow flakes, drift, slight wind), accumulation drawn in code: find the top edges of opaque pixels in `street-near/mid.png` (and the window sill) and add white pixel caps, so no new art is needed. Audio: snow = rain bus muted + soft wind.

**Done when:** snow appears on the street and in the bar window, with snow caps, and rain still works.
