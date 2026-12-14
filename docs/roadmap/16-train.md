# Phase 16: the train on the viaduct

Part of the roadmap, see [README](README.md) for the decisions and the phase order. Low priority; asked for by the
user while reviewing phase 10 (2026-12-14).

**Idea:** a train crosses the viaduct behind the canal now and then: in the street intro (`street-mid.png`, the
viaduct with its lit cars) and in the bar window, which looks onto the same street since phase 10
(`barBack.windowView`). Sound with it: a synthesized rumble that swells and fades, the clack of the rail joints at the
train's speed, a horn far off now and then, muffled inside the bar like the rain (`setMuffle`).

**Open questions (discuss first):**
- The art: the viaduct in `street-mid.png` already has train cars painted on it. Cut them out (a plate of the empty
  viaduct, `slice.py`) and draw the train as a moving layer, or keep them as a parked train and run another track?
- One train sprite (a few cars, lit windows) as a sprite sheet, or code-drawn cars (a box with window strips)?
- How often: every minute or two, and never while the dialog's typewriter runs?

**Done when:** a train crosses the street and the bar window, its sound follows it across the stereo field and is
muffled inside, all of it stopped under reduced motion (a still train or none) and paused in a hidden tab.
