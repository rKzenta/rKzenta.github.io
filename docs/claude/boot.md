# Boot and loading screen

Part of the project notes linked from [`CLAUDE.md`](../../CLAUDE.md).

`src/boot.ts`: the entry. Puts up `src/loader/screen.ts` (the street's opening shot: the dark left of the street
where only the viaduct goes on (its tile), the train standing on it in the middle of the screen (`trainPlace.ts`
`trainRect` / `tailRect`, then the street's own elements measured): its windows light up car by car as the progress,
a phone from the first one on screen, the destination board and headlights last, a 0.55 s beat lit; no React, no
stylesheet), loads
and decodes (`img.decode()`) the app and `FIRST` (street and bar pictures, `src/data/preload.ts`),
mounts the app under it (`main.tsx` `mount`; the last 10% stands for it), with `#root` `inert` until the screen is gone
(no key reaches what can't be seen; the screen's quick read link is outside it; a modal `<dialog>` escapes `inert`,
so a link's panel or label opens only after the screen is gone, `whenScreenGone` in `BarPanels`), and waits for the bar to be up
(`src/ready.ts` `whenBarReady`, called by `BarWall` two frames and an idle moment after it mounts, so the work its
pictures queue on load is done; 3 s at most). A page that opens on the street (no hash, no restored scroll) holds the
street in the opening shot under the screen (`holdTrain`), the screen is taken away (the same picture) and the
opening move starts (`departTrain`); otherwise the screen's train rolls off to the right and the screen dithers away.
Quick loads (phase 25): on the street, for someone who has seen the opening (`openingSeen()`, storage blocked counts
as seen) and not under reduced motion, the screen's drawing waits `QUICK_MS` (600 ms from navigation) instead of
0.2 s, and if `boot:art` comes before it (`boot:quick`) there is no hold: the bar is put up, `skipOpening` starts a
train already crossing the street, and the screen dithers off it with no camera move (its plain dark, or its train if
putting the bar up ran past `QUICK_MS`). A slower load reveals the screen at `QUICK_MS` and plays the whole opening.
Measured (`tools/perf.ts`, warm loads): desktop `art` 256-284 ms, street by 0.7-1.5 s; the throttled phone profile
(4x CPU, 150 ms latency) 3.6 s, so it keeps the opening.
Then it loads `LATER`
(arcade, counter view).
A "quick read ▸" link to `/cv/` stands in the bottom right corner while the screen is up (a sibling of the
progress bar, not in it, shown with the picture, removed with the screen).
All the opening's numbers (the screen, the street's hold, `departTrain`) come from `trainPlace.ts`
`layoutViewport()`: `innerWidth` and the px height of CSS `100vh` (a probe), not `innerHeight`. The street is laid
out in `vh` and on a phone `100vh` is the height with the address bar hidden; with `innerHeight` the screen's shot
and the street's differed and the train jumped at `follow()` (phase 24). `follow()` also takes the street's
elements over only when its train is within 2 px (`FOLLOW_PX`) of the screen's; otherwise it keeps its own shot (a
warning in dev).
15 s at most; nothing visible if it takes under 0.2 s; a reload restores the scroll (`bar.scroll`). `?loader` in dev
slows it down to be seen. With `LATER` in, `probeLite` measures 2 s of frames to decide lite mode.
Failed downloads: pictures (and the `preload` chunk) are gone without; anything else that fails before the app is up
reloads the page once (`bar.retried` in `sessionStorage`), then shows a line with a link to `/cv/` over the screen
(`giveUp`). Once the app is up nothing reloads: an error on the way in only takes the screen away; `bar.retried` is
cleared after it.
`main.tsx` wraps `App` in `ErrorBoundary` (`src/ErrorBoundary.tsx`), which shows a link to `/cv/`; `Story` wraps
`BarPanels` in one that shows nothing (`Panels`): a panel that throws is closed and its hash dropped, so the bar isn't
held behind it, and the next panel opened gets a new try (`retryKey`).
