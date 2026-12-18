"""The bartender's bar poses as sprites on one shared canvas, plus their blink patches (roadmap phase 06).

Every pose comes from the image model on the same 1024x1536 canvas and framing as `out/relit-bar.png` (the `pour`
pose), so each one is snapped whole (no crop) to 450 px high, the 2x grid of the 341 px bar wall: the sprites share one
size and one anchor, and swapping them never moves her slot. `poses.json` lists them:

    {"<pose>": {"src": "<file in out/>", "dx": 0, "dy": 0, "blink": "<file in out/>", "eyes": [[x, y, w, h], ...]}}

`dx`/`dy` nudge a pose in sprite px when the model drifted (the hair line printed per pose helps). `blink` is the same
pose with closed eyes (`generate.py blink`): what changed inside the `eyes` boxes (sprite px) is taken from it, aligned
to the open sprite by the ring around the eyes and mapped to the open sprite's palette, onto a transparent canvas of
the pose's size, so it lies over the pose pixel for pixel. Writes
`public/art/bartender/<pose>.png`, `<pose>-blink.png` and `src/data/poseArt.ts`.

    python tools/art/poses.py             (build the sprites and poseArt.ts)
    python tools/art/poses.py --sheet     (out/poses-sheet.png: the drafts side by side, to pick from)
    python tools/art/poses.py --preview   (out/poses-preview.png: each pose over pour, to check the alignment)
    python tools/art/poses.py --blink-preview   (out/blink-preview.gif: the heads blinking at 3x)
    python tools/art/poses.py --blink-heads <pose>=<v>...   (only the blink patches, from `generate.py blink-head`)

The blink patches can also be redone without the poses' sources: `generate.py blink-head` closes the eyes on a
`head_crop` of the served sprite (128 sprite px square around the eyes, 8x, on the dark of the bar), and
`--blink-heads` scales the pick back down into the sprite and cuts the eyes out the same way.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from pixelate import snap

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = HERE / "out"
MANIFEST = HERE / "poses.json"
ART = ROOT / "public" / "art" / "bartender"
TS = ROOT / "src" / "data" / "poseArt.ts"
HEIGHT, COLORS, TONE = 450, 96, 1.1


def sprite(entry):
    """A pose snapped to the shared grid and moved by its nudge."""
    img = snap(Image.open(OUT / entry["src"]), HEIGHT, COLORS, crop=False, gamma=TONE)
    dx, dy = entry.get("dx", 0), entry.get("dy", 0)
    if dx or dy:
        moved = Image.new("RGBA", img.size)
        moved.alpha_composite(img, (max(0, dx), max(0, dy)), (max(0, -dx), max(0, -dy)))
        img = moved
    return img


def hair_line(img):
    """Top row and center column of the wine-magenta hair, to compare a pose's head with pour's."""
    a = np.asarray(img).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    hair = (al > 0) & (r > 90) & (r > 1.8 * g) & (r > b) & (b > 0.25 * r)
    ys, xs = np.nonzero(hair[: img.height // 2])
    return (int(ys.min()), round(float(xs.mean()), 1)) if len(ys) else None


def nearest(pixels, palette):
    """Each RGB pixel as the closest color of the palette (so a patch blends into its sprite)."""
    d = ((pixels[:, None, :].astype(int) - palette[None, :, :].astype(int)) ** 2).sum(-1)
    return palette[d.argmin(1)]


def fill_holes(mask):
    """Closes the gaps inside a mask: what the outside can't reach becomes part of it."""
    h, w = mask.shape
    outside = np.zeros_like(mask)
    stack = [(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)]
    while stack:
        y, x = stack.pop()
        if 0 <= y < h and 0 <= x < w and not mask[y, x] and not outside[y, x]:
            outside[y, x] = True
            stack += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    return ~outside


def blink(img, entry):
    """
    The closed eyes on the full canvas, transparent elsewhere: shown over the pose in the same box, it shares the
    pose's pixel grid exactly. Only what changed inside the eye boxes is taken from the closed-eyes version (aligned to
    the open sprite by the ring around the eyes, mapped to its palette), so hair strands around them stay put.
    """
    return eyes_patch(img, sprite({**entry, "src": entry["blink"]}), entry["eyes"])


def eyes_patch(img, closed, eyes):
    """`blink` on any pair of pictures on one grid (the counter view's scene too)."""
    x0, y0 = min(e[0] for e in eyes), min(e[1] for e in eyes)
    x1, y1 = max(e[0] + e[2] for e in eyes), max(e[1] + e[3] for e in eyes)
    a, b = np.asarray(img).astype(int), np.asarray(closed).astype(int)
    # the model may have moved the face a pixel or two: match the ring around the eyes
    m = 10
    ring = np.zeros(a.shape[:2], bool)
    ring[max(0, y0 - m):y1 + m, max(0, x0 - m):x1 + m] = True
    ring[y0:y1, x0:x1] = False
    best = None
    for oy in range(-4, 5):
        for ox in range(-4, 5):
            sb = np.roll(b, (oy, ox), (0, 1))
            both = ring & (a[..., 3] > 0) & (sb[..., 3] > 0)
            err = np.abs(a[..., :3] - sb[..., :3]).sum(-1)[both].mean()
            if best is None or err < best[0]:
                best = (err, ox, oy)
    _, ox, oy = best
    b = np.roll(b, (oy, ox), (0, 1))
    changed = (np.abs(a[..., :3] - b[..., :3]).sum(-1) > 40) & (a[..., 3] > 0) & (b[..., 3] > 0)
    mask = np.zeros(a.shape[:2], bool)
    for x, y, w, h in eyes:
        box = changed[y:y + h, x:x + w].copy()
        grown = box.copy()  # 1 px out, so a lid has no ragged edge
        grown[1:] |= box[:-1]; grown[:-1] |= box[1:]; grown[:, 1:] |= box[:, :-1]; grown[:, :-1] |= box[:, 1:]
        mask[y:y + h, x:x + w] = fill_holes(grown) & (a[y:y + h, x:x + w, 3] > 0)
    palette = np.unique(a[a[..., 3] > 0][:, :3], axis=0)
    out = np.zeros_like(a)
    out[mask, :3] = nearest(b[mask, :3], palette)
    out[mask, 3] = 255
    print(f"  blink: shifted {ox:+d},{oy:+d}, ring error {best[0]:.1f}, {int(mask.sum())} px")
    return Image.fromarray(out.astype(np.uint8), "RGBA")


HEAD, HEAD_K, HEAD_BG = 128, 8, (20, 12, 28, 255)


def head_box(entry):
    """The square around the eyes, in sprite px, kept inside the sprite."""
    eyes = entry["eyes"]
    cx = (min(e[0] for e in eyes) + max(e[0] + e[2] for e in eyes)) // 2
    cy = (min(e[1] for e in eyes) + max(e[1] + e[3] for e in eyes)) // 2
    w, h = Image.open(ART / "pour.png").size
    x = min(max(0, cx - HEAD // 2), w - HEAD)
    y = min(max(0, cy - HEAD // 2), h - HEAD)
    return x, y, x + HEAD, y + HEAD


def head_crop(name, entry):
    """The served sprite's head on the bar's dark, 8x: the picture `generate.py blink-head` edits."""
    img = Image.open(ART / f"{name}.png").convert("RGBA")
    out = Image.new("RGBA", (HEAD, HEAD), HEAD_BG)
    out.alpha_composite(img.crop(head_box(entry)))
    return out.convert("RGB").resize((HEAD * HEAD_K, HEAD * HEAD_K), Image.Resampling.NEAREST)


def head_eyes(entry, pad=3):
    """The eye boxes grown by `pad`: a head edit lies on the sprite's own grid, so only its changes are taken anyway."""
    return [[x - pad, y - pad, w + 2 * pad, h + 2 * pad] for x, y, w, h in entry["eyes"]]


def blink_heads(manifest, picks):
    """Rebuilds `<pose>-blink.png` from `out/blink-head-<pose>-<v>.png`, leaving the poses as they are."""
    for pick in picks:
        name, v = pick.split("=")
        entry = manifest[name]
        img = Image.open(ART / f"{name}.png").convert("RGBA")
        box = head_box(entry)
        head = Image.open(OUT / f"blink-head-{name}-{v}.png").convert("RGBA")
        head = head.resize((HEAD, HEAD), Image.Resampling.BOX)
        head.putalpha(img.crop(box).getchannel("A"))
        closed = img.copy()
        closed.paste(head, box[:2])
        eyes_patch(img, closed, head_eyes(entry)).save(ART / f"{name}-blink.png", optimize=True)
        print("saved", ART / f"{name}-blink.png")


def blink_preview(manifest):
    """out/blink-preview.gif: every blinking pose's head at 3x, open and closed in turn."""
    names = [n for n, e in manifest.items() if e.get("blink")]
    crop = (90, 40, 260, 170)
    frames = []
    for closed in (False, True):
        sheet = Image.new("RGBA", ((crop[2] - crop[0]) * len(names), crop[3] - crop[1]), (20, 12, 28, 255))
        for i, n in enumerate(names):
            im = Image.open(ART / f"{n}.png").convert("RGBA")
            if closed:
                im.alpha_composite(Image.open(ART / f"{n}-blink.png").convert("RGBA"))
            sheet.alpha_composite(im.crop(crop), (i * (crop[2] - crop[0]), 0))
        frames.append(sheet.resize((sheet.width * 3, sheet.height * 3), Image.Resampling.NEAREST).convert("RGB"))
    frames[0].save(OUT / "blink-preview.gif", save_all=True, append_images=frames[1:], duration=[900, 250], loop=0)
    print("saved", OUT / "blink-preview.gif")


def build(manifest):
    ART.mkdir(parents=True, exist_ok=True)
    size, ref, entries = None, None, []
    for name, entry in manifest.items():
        img = sprite(entry)
        if size and img.size != size:
            sys.exit(f"{name}: {img.size} is not the shared size {size}; all poses need the same canvas")
        size = img.size
        img.save(ART / f"{name}.png", optimize=True)
        line = hair_line(img)
        ref = ref or line
        drift = f"  hair top {line[0]} (pour {ref[0]}), center {line[1]} (pour {ref[1]})" if line and ref else ""
        print("saved", ART / f"{name}.png", img.size, drift)
        blink_ts = ""
        if entry.get("blink"):
            blink(img, entry).save(ART / f"{name}-blink.png", optimize=True)
            blink_ts = f', blink: "/art/bartender/{name}-blink.png"'
        entries.append(f'  {name}: {{ src: "/art/bartender/{name}.png"{blink_ts} }},')
    TS.write_text(
        "// Generated by tools/art/poses.py from tools/art/poses.json. Never edit.\n"
        'import type { PoseArt } from "../bar/PoseSprite";\n\n'
        f"/** The sprites' shared size in sprite px (2x the bar wall's grid). */\n"
        f"export const POSE_SIZE = [{size[0]}, {size[1]}] as const;\n\n"
        "/** The bartender's poses behind the bar. */\n"
        "export const poseArt = {\n" + "\n".join(entries) + "\n} satisfies Record<string, PoseArt>;\n\n"
        "export type PoseName = keyof typeof poseArt;\n",
        encoding="utf-8",
    )
    print("wrote", TS)


def sheet():
    drafts = sorted(OUT.glob("draft-pose-*.png"))
    if not drafts:
        sys.exit("no out/draft-pose-*.png yet")
    cell = (256, 384)
    rows = sorted({p.stem.rsplit("-", 1)[0] for p in drafts})
    out = Image.new("RGBA", (cell[0] * 2 + 140, cell[1] * len(rows)), (20, 12, 28, 255))
    draw = ImageDraw.Draw(out)
    for i, row in enumerate(rows):
        draw.text((8, i * cell[1] + cell[1] // 2), row.removeprefix("draft-pose-"), fill=(255, 200, 230, 255))
        for v in (0, 1):
            p = OUT / f"{row}-{v}.png"
            if p.exists():
                im = Image.open(p).convert("RGBA").resize(cell, Image.Resampling.LANCZOS)
                out.alpha_composite(im, (140 + v * cell[0], i * cell[1]))
                draw.text((140 + v * cell[0] + 6, i * cell[1] + 6), str(v), fill=(255, 255, 255, 255))
    out.save(OUT / "poses-sheet.png")
    print("saved", OUT / "poses-sheet.png")


def preview(manifest):
    names = list(manifest)
    sprites = {n: Image.open(ART / f"{n}.png").convert("RGBA") for n in names}
    w, h = sprites[names[0]].size
    out = Image.new("RGBA", (w * len(names), h), (20, 12, 28, 255))
    base = sprites.get("pour", sprites[names[0]]).copy()
    base.putalpha(base.getchannel("A").point(lambda a: a * 0.35))
    draw = ImageDraw.Draw(out)
    for i, n in enumerate(names):
        out.alpha_composite(base, (i * w, 0))
        out.alpha_composite(sprites[n], (i * w, 0))
        draw.line([(i * w + w // 2, 0), (i * w + w // 2, h)], fill=(0, 255, 200, 160))
        draw.text((i * w + 4, 4), n, fill=(255, 255, 255, 255))
    out = out.resize((out.width * 2, out.height * 2), Image.Resampling.NEAREST)
    out.save(OUT / "poses-preview.png")
    print("saved", OUT / "poses-preview.png")


def main(argv):
    if "--sheet" in argv:
        return sheet()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if "--preview" in argv:
        return preview(manifest)
    if "--blink-preview" in argv:
        return blink_preview(manifest)
    if "--blink-heads" in argv:
        return blink_heads(manifest, [a for a in argv if "=" in a])
    build(manifest)


if __name__ == "__main__":
    main(sys.argv[1:])
