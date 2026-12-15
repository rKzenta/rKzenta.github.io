"""Cut a scene into an empty room plate plus prop sprites (roadmap phase 02).

    python tools/art/slice.py [manifest=tools/art/layers/layers.json] [--preview]
    python tools/art/slice.py --sheet <sheet.png> <out-prefix>

Slicing reads the manifest: the source scene (the flat art), an AI plate (the same scene with the props removed,
`generate.py bar-plate` run through `pixelate.py` with the scene's flags) and the props as `{id, rect: [x, y, w, h],
z, mask?}` in art pixels. For each prop the plate is aligned on the wall around its rect (a few px of drift), the
pixels inside the rect that differ from it are the prop (specks dropped, gaps closed, holes filled, grown by 1 px).
`threshold` lowers the color difference that counts for dark props on the dark wall, `grow: 0` skips the 1 px a diff
mask is grown by, `mask: "rect"` takes the whole rect, `mask: {"poly": [[x, y], ...]}` a polygon traced by hand (scene
pixels; a clean silhouette for props with a hover look), `mask: "<file.png>"` (rect-sized, opaque = prop, next to the
manifest) overrides both.

It writes:
- the plate: the source everywhere except under the prop masks, where the AI plate shows (its colors snapped to the
  source palette), so hiding a prop shows an empty wall;
- one atlas of the props (each trimmed to its mask), and a generated TS module with their places in the scene and in
  the atlas;
- then checks that plate + every prop gives back the source exactly (exit 1 if not). `--preview` writes
  out/layers-preview.png: the plate alone next to the source with the mask outlines, at 2x.

A prop with `light: {core, off, mask?}` is a light: the art shows it on, so an off look is derived from it and the
lit pixels are kept apart. `core` (luminance 0..255) picks the glowing pixels (or `mask`, a rect-sized PNG, opaque =
glowing); `off: "dim"` darkens them hard and the rest of the prop a little, `off: "plate"` (neon on a wall) puts the
aligned AI plate under everything but the tube, which turns into dark glass, so the light it threw on the wall goes
too (`keep`: pixels darker than this are the fitting, and stay). Two more atlas cells per light: the off sprite and the emit sprite (the source pixels that differ from off, the
rest transparent). The scene draws the off sprite and turns the light on by drawing emit over it; the check then
covers plate + props off + emit. `--preview` also writes out/lights-preview.png: on | off | emit per light, at 4x.

The manifest's optional `scale` (default 1) multiplies every `rect` and `poly`, and the pixel thresholds with them, so a
scene redrawn on a finer grid keeps its coordinates (the arcade: 2). A `mask` PNG is not scaled.

The manifest's optional `name` (default "BAR") prefixes the generated exports (`<NAME>_PLATE`, `_ATLAS`, `_PROPS`), so
each scene has its own manifest: `layers.json` the bar, `arcade.json` the arcade corner.

`--sheet` cuts a sprite sheet (objects drawn apart on flat #00FF00) into trimmed sprites <prefix>-<n>.png, for new
props made in one call; pixelate them afterwards.
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from pixelate import key_out

ART = Path(__file__).resolve().parent
ROOT = ART.parents[1]
DRIFT = 4  # how far the AI plate may sit off the source grid, px
RING = 6  # the wall around a rect used to align the plate
THRESHOLD = 36  # max channel difference that still counts as the same wall
SPECK = 6  # smaller diff islands are noise, not prop
SHADOW = np.array([26, 13, 36], np.float32)  # the wall's plum shadow, what an unlit thing sinks toward
GLASS = np.array([74, 48, 80], np.float32)  # an unlit neon tube


def grow(m, n=1):
    for _ in range(n):
        g = m.copy()
        g[1:] |= m[:-1]; g[:-1] |= m[1:]
        g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        m = g
    return m


def shrink(m, n=1):
    return ~grow(~m, n)


def components(m):
    """4-connected components of a boolean mask, as lists of (y, x)."""
    seen = np.zeros_like(m)
    h, w = m.shape
    out = []
    for y0, x0 in zip(*np.nonzero(m)):
        if seen[y0, x0]:
            continue
        seen[y0, x0] = True
        comp, todo = [], deque([(y0, x0)])
        while todo:
            y, x = todo.popleft()
            comp.append((y, x))
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True
                    todo.append((yy, xx))
        out.append(comp)
    return out


def fill_holes(m):
    """Everything not reachable from the border through non-mask pixels is inside."""
    free = ~m
    outside = np.zeros_like(m)
    outside[0, :] = free[0, :]; outside[-1, :] = free[-1, :]
    outside[:, 0] |= free[:, 0]; outside[:, -1] |= free[:, -1]
    while True:
        nxt = grow(outside) & free
        if (nxt == outside).all():
            return ~outside
        outside = nxt


def shifted(img, dx, dy):
    """img moved so that out[y, x] = img[y + dy, x + dx] (edges repeat)."""
    h, w = img.shape[:2]
    ys = np.clip(np.arange(h) + dy, 0, h - 1)
    xs = np.clip(np.arange(w) + dx, 0, w - 1)
    return img[ys][:, xs]


def differs(a, b, threshold=THRESHOLD):
    """Pixels that are not the same wall: a big color change, or one side see-through and the other not."""
    color = np.abs(a[..., :3].astype(np.int16) - b[..., :3].astype(np.int16)).max(-1) > threshold
    return color | ((a[..., 3] > 0) != (b[..., 3] > 0))


def align(src, ai, rect, s=1):
    """The plate offset that best matches the wall in a ring around the rect."""
    x, y, w, h = rect
    H, W = src.shape[:2]
    ring_px, drift = RING * s, DRIFT * s
    y0, y1, x0, x1 = max(0, y - ring_px), min(H, y + h + ring_px), max(0, x - ring_px), min(W, x + w + ring_px)
    ring = np.ones((y1 - y0, x1 - x0), bool)
    ring[y - y0:y - y0 + h, x - x0:x - x0 + w] = False
    best, pick = None, (0, 0)
    for dy in range(-drift, drift + 1):
        for dx in range(-drift, drift + 1):
            a = src[y0:y1, x0:x1].astype(np.int16)
            b = shifted(ai, dx, dy)[y0:y1, x0:x1].astype(np.int16)
            both = ring & (a[..., 3] > 0) & (b[..., 3] > 0)
            if not both.any():
                continue
            err = np.abs(a[..., :3] - b[..., :3]).sum(-1)[both].mean() + 0.5 * (abs(dx) + abs(dy)) / s
            if best is None or err < best:
                best, pick = err, (dx, dy)
    return pick


def scaled(prop, s):
    """A manifest prop's coordinates on a grid `s` times the one they were written on."""
    if s == 1:
        return prop
    p = dict(prop, rect=[v * s for v in prop["rect"]])
    if isinstance(p.get("mask"), dict):
        p["mask"] = {"poly": [[px * s, py * s] for px, py in p["mask"]["poly"]]}
    return p


def prop_mask(src, ai, prop, base, s=1):
    x, y, w, h = prop["rect"]
    mode = prop.get("mask", "diff")
    opaque = src[y:y + h, x:x + w, 3] > 0
    if mode == "rect":
        return np.ones((h, w), bool) & opaque, (0, 0)
    if isinstance(mode, dict):
        # a clean outline traced by hand: the polygon's points in scene pixels, filled with its edge
        poly = Image.new("1", (w, h), 0)
        ImageDraw.Draw(poly).polygon([(px - x, py - y) for px, py in mode["poly"]], fill=1, outline=1)
        return np.asarray(poly, bool) & opaque, align(src, ai, prop["rect"], s)
    if mode != "diff":
        m = np.asarray(Image.open(base / mode).convert("RGBA"))[..., 3] > 0
        return m[:h, :w] & opaque, align(src, ai, prop["rect"], s)
    dx, dy = align(src, ai, prop["rect"], s)
    m = differs(src[y:y + h, x:x + w], shifted(ai, dx, dy)[y:y + h, x:x + w], prop.get("threshold", THRESHOLD))
    for comp in components(m):
        if len(comp) < SPECK * s * s:
            for py, px in comp:
                m[py, px] = False
    m = shrink(grow(m, s), s)  # close one-pixel gaps (the source has no pixels outside the rect, so it is padded off)
    m = fill_holes(m)
    m = grow(m, prop.get("grow", 1) * s)
    return m & opaque, (dx, dy)


def to_palette(rgb, palette):
    """Snap colors to the nearest of the source's palette, so the plate's new pixels look drawn with the same paint."""
    flat = rgb.reshape(-1, 3).astype(np.int32)
    pal = palette.astype(np.int32)
    out = np.empty_like(flat)
    for i in range(0, len(flat), 4096):
        d = ((flat[i:i + 4096, None, :] - pal[None, :, :]) ** 2).sum(-1)
        out[i:i + 4096] = pal[d.argmin(1)]
    return out.reshape(rgb.shape).astype(np.uint8)


def luminance(rgb):
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def light_off(sprite, under, light, core_mask, colors):
    """The prop with its light off (see the module doc); same size and alpha as the sprite."""
    rgb = sprite[..., :3].astype(np.float32)
    seen = sprite[..., 3] > 0
    core = core_mask & seen
    gray = luminance(rgb)[..., None]
    flat = rgb * 0.6 + gray * 0.4  # an unlit thing loses some color
    if light.get("off", "dim") == "plate":
        out = under[..., :3].astype(np.float32).copy()
        out[core] = out[core] * 0.45 + GLASS * 0.55
        # the fitting itself (dark pixels under `keep`) stays, dimmed, while the light it threw on the wall goes
        keep = ~core & (gray[..., 0] < light.get("keep", 0))
        out[keep] = SHADOW + (flat[keep] - SHADOW) * 0.75
    else:
        out = SHADOW + (flat - SHADOW) * 0.75
        out[core] = SHADOW + (flat[core] - SHADOW) * 0.3
    off = sprite.copy()
    off[..., :3] = to_palette(np.clip(out, 0, 255).astype(np.uint8), colors)
    off[~seen] = 0
    return off


def pack(sizes, width):
    """Shelf packing, tallest first, 1 px apart; returns positions and the atlas height."""
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i][1])
    pos, x, y, row = [None] * len(sizes), 0, 0, 0
    for i in order:
        w, h = sizes[i]
        if x + w > width:
            x, y, row = 0, y + row + 1, 0
        pos[i] = (x, y)
        x, row = x + w + 1, max(row, h)
    return pos, y + row


def write_ts(path, props, plate, atlas, name="BAR", manifest="layers.json"):
    lines = [
        f"// Generated by tools/art/slice.py from tools/art/layers/{manifest}: do not edit, rerun the script.",
        'import type { SceneProp } from "../bar/SceneLayer";',
        "",
        f'export const {name}_PLATE = "/{plate}";',
        f'export const {name}_ATLAS = "/{atlas}";',
        "",
        "/** The scene's props: place and size in wall pixels, place in the atlas, z-order; a light's off and emit cells. */",
        f"export const {name}_PROPS: SceneProp[] = [",
    ]
    for p in props:
        light = ""
        if "off" in p:
            light = (f', light: {{ off: {{ sx: {p["off"]["sx"]}, sy: {p["off"]["sy"]} }}, '
                     f'emit: {{ sx: {p["emit"]["sx"]}, sy: {p["emit"]["sy"]} }} }}')
        lines.append(f'  {{ id: "{p["id"]}", x: {p["x"]}, y: {p["y"]}, w: {p["w"]}, h: {p["h"]}, '
                     f'sx: {p["sx"]}, sy: {p["sy"]}, z: {p["z"]}{light} }},')
    lines.append("];")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def slice_scene(manifest, preview):
    spec = json.loads(manifest.read_text(encoding="utf-8"))
    base = manifest.parent
    src = np.asarray(Image.open(base / spec["source"]).convert("RGBA")).copy()
    ai = np.asarray(Image.open(base / spec["plate"]).convert("RGBA")).copy()
    if ai.shape != src.shape:
        sys.exit(f"plate {ai.shape[1]}x{ai.shape[0]} does not match the source {src.shape[1]}x{src.shape[0]}")
    colors = np.unique(src[src[..., 3] > 0][:, :3], axis=0)
    ai[..., :3] = to_palette(ai[..., :3], colors)

    plate = src.copy()
    union = np.zeros(src.shape[:2], bool)
    cut = []
    s = spec.get("scale", 1)
    for prop in spec["props"]:
        prop = scaled(prop, s)
        x, y, w, h = prop["rect"]
        m, (dx, dy) = prop_mask(src, ai, prop, base, s)
        if not m.any():
            print(f"  {prop['id']}: empty mask, skipped")
            continue
        under = shifted(ai, dx, dy)[y:y + h, x:x + w]
        region = plate[y:y + h, x:x + w]
        region[m] = under[m]
        union[y:y + h, x:x + w] |= m
        ys, xs = np.nonzero(m)
        t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        sprite = np.zeros((b - t, r - l, 4), np.uint8)
        sub = m[t:b, l:r]
        sprite[sub] = src[y + t:y + b, x + l:x + r][sub]
        c = {"id": prop["id"], "x": x + l, "y": y + t, "w": r - l, "h": b - t, "z": prop.get("z", 1),
             "sprite": sprite, "mask": m, "rect": prop["rect"]}
        light = prop.get("light")
        if light:
            if "mask" in light:
                core = np.asarray(Image.open(base / light["mask"]).convert("RGBA"))[..., 3] > 0
                core = core[:h, :w][t:b, l:r]
            else:
                core = luminance(sprite[..., :3].astype(np.float32)) >= light.get("core", 150)
            off = light_off(sprite, under[t:b, l:r], light, core, colors)
            lit = (off != sprite).any(-1) & (sprite[..., 3] > 0)
            emit = np.zeros_like(sprite)
            emit[lit] = sprite[lit]
            c["cells"] = {"off": off, "emit": emit}
            print(f"  {prop['id']}: light, {int(lit.sum())} lit px ({light.get('off', 'dim')})")
        cut.append(c)
        print(f"  {prop['id']}: {int(m.sum())} px, plate offset {dx:+d},{dy:+d}")

    for c in cut:
        if "cells" not in c:
            continue
        emit = c["cells"]["emit"]
        for o in cut:
            if o["z"] <= c["z"]:
                continue
            ys, xs = np.nonzero(o["sprite"][..., 3] > 0)
            ys, xs = ys + o["y"] - c["y"], xs + o["x"] - c["x"]
            inside = (ys >= 0) & (ys < c["h"]) & (xs >= 0) & (xs < c["w"])
            emit[ys[inside], xs[inside]] = 0

    W = src.shape[1]
    # every sprite, then each light's off and emit cells: (prop, key or None, image)
    cells = [(c, None, c["sprite"]) for c in cut] + [(c, k, img) for c in cut for k, img in c.get("cells", {}).items()]
    pos, height = pack([(img.shape[1], img.shape[0]) for _, _, img in cells], W)
    atlas = np.zeros((max(1, height), W, 4), np.uint8)
    for (c, key, img), (sx, sy) in zip(cells, pos):
        atlas[sy:sy + img.shape[0], sx:sx + img.shape[1]] = img
        if key is None:
            c["sx"], c["sy"] = sx, sy
        else:
            c[key] = {"sx": sx, "sy": sy}

    out = spec["out"]
    Image.fromarray(plate, "RGBA").save(ROOT / out["plate"], optimize=True)
    Image.fromarray(atlas, "RGBA").save(ROOT / out["atlas"], optimize=True)
    rel = lambda p: p.removeprefix("public/")
    write_ts(ROOT / out["ts"], cut, rel(out["plate"]), rel(out["atlas"]), spec.get("name", "BAR"), manifest.name)
    print("saved", out["plate"], out["atlas"], out["ts"])

    # plate + every prop by z (a light drawn off, its emit cell over it) must give the source back, pixel for pixel
    comp = plate.copy()
    cell = lambda at, c: atlas[at["sy"]:at["sy"] + c["h"], at["sx"]:at["sx"] + c["w"]]
    for c in sorted(cut, key=lambda c: c["z"]):
        for s in ([cell(c["off"], c), cell(c["emit"], c)] if "off" in c else [cell(c, c)]):
            on = s[..., 3] > 0
            comp[c["y"]:c["y"] + c["h"], c["x"]:c["x"] + c["w"]][on] = s[on]
    bad = int((comp != src).any(-1).sum())
    print(f"check: {bad} pixels differ from the source")

    if preview:
        outline = union & ~shrink(union)
        marked = src.copy()
        marked[outline] = [0, 255, 255, 255]
        side = np.concatenate([plate, np.zeros((src.shape[0], 4, 4), np.uint8), marked], 1)
        img = Image.fromarray(side, "RGBA")
        bg = Image.new("RGBA", img.size, (0, 160, 0, 255))
        bg.alpha_composite(img)
        (ART / "out").mkdir(exist_ok=True)
        bg.resize((img.width * 2, img.height * 2), Image.Resampling.NEAREST).save(ART / "out" / "layers-preview.png")
        print("saved", ART / "out" / "layers-preview.png")
        lights = [c for c in cut if "off" in c]
        if lights:
            # each light on its own wall: on | off | emit, side by side
            rows = []
            for c in lights:
                wall = src[c["y"]:c["y"] + c["h"], c["x"]:c["x"] + c["w"]]
                lay = lambda s: np.where((s[..., 3] > 0)[..., None], s, plate[c["y"]:c["y"] + c["h"], c["x"]:c["x"] + c["w"]])
                gap = np.zeros((c["h"], 2, 4), np.uint8)
                rows.append(np.concatenate([wall, gap, lay(cell(c["off"], c)), gap, cell(c["emit"], c)], 1))
            width = max(r.shape[1] for r in rows)
            rows = [np.pad(r, ((0, 2), (0, width - r.shape[1]), (0, 0))) for r in rows]
            img = Image.fromarray(np.concatenate(rows, 0), "RGBA")
            bg = Image.new("RGBA", img.size, (0, 160, 0, 255))
            bg.alpha_composite(img)
            bg.resize((img.width * 4, img.height * 4), Image.Resampling.NEAREST).save(ART / "out" / "lights-preview.png")
            print("saved", ART / "out" / "lights-preview.png")
    return bad == 0


def slice_sheet(sheet, prefix):
    img = key_out(Image.open(sheet))
    a = np.asarray(img)
    m = grow(a[..., 3] > 24, 2)  # bridge small gaps inside one object
    n = 0
    for comp in components(m):
        if len(comp) < 64:
            continue
        ys, xs = zip(*comp)
        box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
        piece = img.crop(box)
        bbox = piece.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
        if bbox:
            piece = piece.crop(bbox)
        n += 1
        path = Path(f"{prefix}-{n}.png")
        piece.save(path)
        print("saved", path, piece.size)


def main(argv):
    if argv[:1] == ["--sheet"]:
        if len(argv) != 3:
            sys.exit(__doc__)
        return slice_sheet(argv[1], argv[2])
    preview = "--preview" in argv
    rest = [a for a in argv if a != "--preview"]
    manifest = Path(rest[0]) if rest else ART / "layers" / "layers.json"
    if not slice_scene(manifest, preview):
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1:])
