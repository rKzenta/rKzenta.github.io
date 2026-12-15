"""The bar's guests as sprites (roadmap phase 10), from the crowd sprite sheet.

`generate.py crowd` draws the sheet on flat green and `slice.py --sheet out/crowd.png out/crowd/crowd` cuts it into
trimmed pieces (`out/crowd/crowd-<n>.png`). `crowd.json` says which pieces are whose frames:

    {"<guest>": {"height": 180, "colors": 96, "tone": 1.1,
                 "frames": {"idle": "crowd/crowd-1.png", "raise": {"src": "crowd/crowd-2.png", "dx": 0, "dy": 0}}}}

`height` is the first frame's height in sprite px: twice the scene px it fills (the 2x sprite rule). Every frame of a
guest is scaled by the same factor, so a raised arm doesn't shrink the figure, and padded onto one canvas, bottom
aligned, centred on the lower third of the figure (the body, which doesn't move when the arm does; `"anchor": "top"`
centres a walk cycle on its head and umbrella instead); `dx`/`dy` nudge a
frame in sprite px. Pixels the key left green-tinted (the model's green fringe, a lace loop drawn in the backdrop's
colour) and specks cut off from the figure are dropped. Writes `public/art/crowd/<guest>-<frame>.png` and `src/data/crowdArt.ts`.

A guest can also be drawn into a room itself (`generate.py arcade-juno`), so it sits in the furniture and the room's
light; then it is cut out of the edited scene by its difference from the room:

    {"<guest>": {"scene": "arcade", "rect": [x, y, w, h], "poly": [[x, y], ...], "threshold": 36,
                 "frames": {"idle": "scene-arcade-juno-0.png", "raise": "scene-arcade-juno-raise.png"}}}

Each frame is pixelated like the room and aligned to it (±4 px), then its tone is matched to the room's and the figure
lifted by `lift` (`relight`). With `poly` (a
silhouette traced by hand in wall px, covering every frame) the sprite is everything inside it, the furniture it sits
in included; without, the pixels inside `rect` that differ from the room (dark on dark gets lost that way: trace a
poly). At the room's grid (1x), placed by `at`.

    python tools/art/crowd.py             (build the sprites and crowdArt.ts)
    python tools/art/crowd.py --preview   (out/crowd-preview.png: each guest's frames side by side and over each other)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from pixelate import snap
from slice import SPECK, THRESHOLD, align, components, differs, fill_holes, grow, shifted, shrink

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = HERE / "out"
MANIFEST = HERE / "crowd.json"
ART = ROOT / "public" / "art" / "crowd"
TS = ROOT / "src" / "data" / "crowdArt.ts"
SAME = 36  # summed channel difference under which a guest frame's pixel is the room's own
SCENES = {"arcade": HERE / "layers" / "arcade-back.png"}


def frame_entry(f):
    return {"src": f} if isinstance(f, str) else f


def clean(img):
    """Drop green-tinted pixels (none of the guests wears green) and the specks left apart from the figure."""
    a = np.asarray(img.convert("RGBA")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[..., 3] = np.where((g > 40) & (g > np.maximum(r, b) * 1.1), 0, a[..., 3])
    solid = a[..., 3] > 24
    label, sizes = np.zeros(solid.shape, np.int32), [0]
    h, w = solid.shape
    for y0, x0 in zip(*np.nonzero(solid)):
        if label[y0, x0]:
            continue
        n, stack, size = len(sizes), [(y0, x0)], 0
        label[y0, x0] = n
        while stack:
            y, x = stack.pop()
            size += 1
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and solid[yy, xx] and not label[yy, xx]:
                    label[yy, xx] = n
                    stack.append((yy, xx))
        sizes.append(size)
    keep = np.array(sizes) >= max(sizes) * 0.002
    keep[0] = False
    a[..., 3] = np.where(keep[label], a[..., 3], 0)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def body_x(img, anchor="low"):
    """The horizontal centre of the figure's lower third (a sitter's legs stay put), or its upper third (a walker's head
    and umbrella stay put while the legs swing)."""
    a = np.asarray(img.getchannel("A")) > 0
    ys, xs = np.nonzero(a)
    span = ys.max() - ys.min()
    part = ys >= ys.min() + span * 2 / 3 if anchor == "low" else ys <= ys.min() + span / 3
    return float(xs[part].mean())


def guest_frames(entry):
    """The guest's frames snapped at one scale and padded onto one canvas, by frame name."""
    frames = {name: frame_entry(f) for name, f in entry["frames"].items()}
    raw = {name: clean(Image.open(OUT / f["src"])) for name, f in frames.items()}
    first = next(iter(raw.values()))
    factor = entry["height"] / first.height
    colors, tone = entry.get("colors", 96), entry.get("tone")
    snapped = {name: snap(im, max(1, round(im.height * factor)), colors, gamma=tone, key=True) for name, im in raw.items()}
    # place each on a shared canvas: bottoms on one line, bodies on one centre
    centre = {name: body_x(im, entry.get("anchor", "low")) for name, im in snapped.items()}
    left = max(centre.values())
    w = max(round(left - centre[n] + im.width) for n, im in snapped.items()) + 2
    h = max(im.height for im in snapped.values()) + 2
    out = {}
    for name, im in snapped.items():
        f = frames[name]
        canvas = Image.new("RGBA", (w, h))
        x = round(left - centre[name]) + f.get("dx", 0)
        y = h - im.height + f.get("dy", 0)
        canvas.alpha_composite(im, (max(0, x), max(0, y)))
        out[name] = canvas
    return out


def relight(base, edited, rect, part, lift):
    """
    The model's edit drifts darker than the room, so the furniture cut out with a guest showed as a shadow round them.
    To tell that furniture from the figure, each channel of `part` is mapped onto the room's, matched over the ground
    just outside `rect` (the same things in both): what then matches the room is taken from the room itself. The rest,
    the figure, keeps the edit's own colours (the room's palette has no skin), lifted (`lift`, a gamma below 1
    brightens).
    """
    x, y, w, h = rect
    pad = 24
    y0, x0 = max(0, y - pad), max(0, x - pad)
    ring = np.ones(base[y0:y + h + pad, x0:x + w + pad].shape[:2], bool)
    ring[y - y0:y - y0 + h, x - x0:x - x0 + w] = False
    steps = np.linspace(0, 100, 33)
    out = part.astype(np.float32)
    for c in range(3):
        of = np.percentile(edited[y0:y + h + pad, x0:x + w + pad, c][ring], steps)
        to = np.percentile(base[y0:y + h + pad, x0:x + w + pad, c][ring], steps)
        out[..., c] = np.interp(out[..., c], of, to)
    room = base[y:y + h, x:x + w, :3].astype(np.float32)
    same = np.abs(out - room).sum(-1) < SAME
    out = 255 * (part.astype(np.float32) / 255) ** lift
    out[same] = room[same]
    return np.clip(out, 0, 255).astype(np.uint8)


def scene_frames(entry):
    """A guest drawn into a room: each frame's difference from the room inside `rect`/`poly`, at the room's grid."""
    base = np.asarray(Image.open(SCENES[entry["scene"]]).convert("RGBA"))
    # the room's manifest says what grid the coordinates here are on and how its source was pixelated
    room = json.loads((HERE / "layers" / f"{entry['scene']}.json").read_text(encoding="utf-8"))
    s = room.get("scale", 1)
    x, y, w, h = rect = [v * s for v in entry["rect"]]
    keep = np.ones((h, w), bool)
    if entry.get("poly"):
        poly = Image.new("1", (w, h), 0)
        ImageDraw.Draw(poly).polygon([(px * s - x, py * s - y) for px, py in entry["poly"]], fill=1, outline=1)
        keep = np.asarray(poly, bool)
    out = {}
    for name, f in entry["frames"].items():
        src = Image.open(OUT / frame_entry(f)["src"])
        edited = np.asarray(snap(src, None, 256, width=base.shape[1], opaque=True, sharpen=room.get("sharpen")))
        edited = edited[: base.shape[0]]
        dx, dy = align(base, edited, rect, s)
        part = shifted(edited, dx, dy)[y:y + h, x:x + w].copy()
        part[..., :3] = relight(base, shifted(edited, dx, dy), rect, part[..., :3], entry.get("lift", 1.0))
        if entry.get("poly"):
            m = keep
        else:
            m = differs(base[y:y + h, x:x + w], part, entry.get("threshold", THRESHOLD))
            for comp in components(m):
                if len(comp) < SPECK * 2 * s * s:
                    for py, px in comp:
                        m[py, px] = False
            m = fill_holes(shrink(grow(m, s), s))
        rgba = np.zeros((h, w, 4), np.uint8)
        rgba[..., :3] = part[..., :3]
        rgba[..., 3] = np.where(m, 255, 0)
        print(f"  {name}: offset {dx:+d},{dy:+d}, {int(m.sum())} px")
        out[name] = Image.fromarray(rgba, "RGBA")
    return out


def scene_at(entry):
    """A scene guest's place on its room's grid."""
    room = json.loads((HERE / "layers" / f"{entry['scene']}.json").read_text(encoding="utf-8"))
    return [v * room.get("scale", 1) for v in entry["rect"][:2]]


def frames_of(entry):
    return scene_frames(entry) if "scene" in entry else guest_frames(entry)


def build(manifest):
    ART.mkdir(parents=True, exist_ok=True)
    entries = []
    for guest, entry in manifest.items():
        frames = frames_of(entry)
        size = next(iter(frames.values())).size
        arts = []
        for name, img in frames.items():
            path = ART / f"{guest}-{name}.png"
            img.save(path, optimize=True)
            print("saved", path, img.size)
            arts.append(f'{name}: {{ src: "/art/crowd/{guest}-{name}.png" }}')
        at = f", at: [{', '.join(map(str, scene_at(entry)))}]" if "scene" in entry else ""
        entries.append(f"  {guest}: {{ size: [{size[0]}, {size[1]}]{at}, art: {{ {', '.join(arts)} }} }},")
    TS.write_text(
        "// Generated by tools/art/crowd.py from tools/art/crowd.json. Never edit.\n"
        'import type { PoseArt } from "../bar/PoseSprite";\n\n'
        "/**\n * The guests' sprites: each guest's frames on one canvas (`size`, sprite px: twice the bar wall's 512x341 grid,\n"
        " * which is the arcade's own); a guest drawn into its room is cut at that room's grid and placed at `at` (wall px).\n */\n"
        "export const crowdArt = {\n" + "\n".join(entries) + "\n} satisfies Record<\n  string,\n  { size: readonly [number, number]; at?: readonly [number, number]; art: Record<string, PoseArt> }\n>;\n",
        encoding="utf-8",
    )
    print("wrote", TS)


def preview(manifest):
    rows = []
    for entry in manifest.values():
        frames = list(frames_of(entry).values())
        w, h = frames[0].size
        over = Image.new("RGBA", (w, h))
        if "scene" in entry:
            # a scene guest over its room, so a stray piece of furniture in the cut shows
            x, y = scene_at(entry)
            room = Image.open(SCENES[entry["scene"]]).convert("RGBA").crop((x, y, x + w, y + h))
            frames = [Image.alpha_composite(room, f) for f in frames] + frames
        for im in frames:
            ghost = im.copy()
            ghost.putalpha(ghost.getchannel("A").point(lambda a: a // 2))
            over.alpha_composite(ghost)
        row = Image.new("RGBA", ((w + 4) * (len(frames) + 1), h + 4), (20, 10, 30, 255))
        for i, im in enumerate([*frames, over]):
            row.alpha_composite(im, (i * (w + 4) + 2, 2))
        rows.append(row)
    sheet = Image.new("RGBA", (max(r.width for r in rows), sum(r.height for r in rows)), (20, 10, 30, 255))
    y = 0
    for r in rows:
        sheet.alpha_composite(r, (0, y))
        y += r.height
    path = OUT / "crowd-preview.png"
    sheet.resize((sheet.width * 2, sheet.height * 2), Image.Resampling.NEAREST).save(path)
    print("saved", path)


def main(argv):
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if "--preview" in argv:
        preview(manifest)
    else:
        build(manifest)


if __name__ == "__main__":
    main(sys.argv[1:])
