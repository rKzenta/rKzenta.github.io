"""The train on the street's viaduct (phase 16): cut out of street-mid.png as a moving sprite, the viaduct left empty.

    python tools/art/train.py ref          the original layer kept as layers/street-mid-train.png (once), and the
                                           crop around the train scaled 3x for generate.py viaduct (out/street-mid-crop.png)
    python tools/art/train.py plate <v>    out/viaduct-empty-<v>.png snapped back to the layer's grid and palette, put
                                           under the train only: public/art/street-mid.png
    python tools/art/train.py cut [--preview]
                                           the train (the original inside BODY) as public/art/train.png, its unlit
                                           copy train-dark.png, the viaduct's tile viaduct-tile.png (its deck and one
                                           pillar, repeated left of the street) and src/data/trainArt.ts

The train is the original inside BODY (traced by hand); the plate takes the model's pixels only inside TRAIN, everything
outside it stays the original, pixel for pixel.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parent
ROOT = ART.parent.parent
OUT = ART / "out"
SOURCE = ART / "layers" / "street-mid-train.png"
LAYER = ROOT / "public" / "art" / "street-mid.png"
SPRITE = ROOT / "public" / "art" / "train.png"
DARK = ROOT / "public" / "art" / "train-dark.png"
TS = ROOT / "src" / "data" / "trainArt.ts"

# The crop sent to the model (x, y, w, h on the 1152x384 grid; 3:1 like the API's 2304x768) and its scale.
CROP = (0, 128, 768, 256)
K = 3
# Where the train stands, with a margin: only here does the plate come from the model.
TRAIN = (10, 194, 390, 36)
# The train's silhouette on the street grid, traced by hand: the rear cab's slope on the left, the roof, the driver's
# cab sloping down to its nose on the right, the skirt over the deck.
BODY = [(30, 200), (351, 200), (378, 201), (384, 206), (389, 216), (391, 226), (19, 226), (19, 219), (24, 206)]
# Where the driver's cab starts: windows right of it light with the headlight, last.
CAB_X = 351
# The headlights (x, y, w, h on the street grid) and the destination board low on the cab's side, under its window,
# which code fills with the bar's name in the 3x5 font at half a street pixel.
HEADLIGHT = (373, 223, 13, 2)
BOARD = (352, 220, 14, 3)


def rgb(img):
    return np.asarray(img.convert("RGB")).astype(np.int32)


def ref():
    if not SOURCE.exists():
        SOURCE.write_bytes(LAYER.read_bytes())
        print("kept", SOURCE)
    x, y, w, h = CROP
    crop = Image.open(SOURCE).convert("RGB").crop((x, y, x + w, y + h))
    OUT.mkdir(parents=True, exist_ok=True)
    crop.resize((w * K, h * K), Image.Resampling.NEAREST).save(OUT / "street-mid-crop.png")
    print("saved", OUT / "street-mid-crop.png")


def palette_map(pixels, palette):
    """Each pixel to the nearest colour of the palette (so the patch is drawn in the layer's own colours)."""
    flat = pixels.reshape(-1, 3)
    out = np.empty_like(flat)
    for i in range(0, len(flat), 4096):
        part = flat[i:i + 4096]
        d = ((part[:, None, :] - palette[None, :, :]) ** 2).sum(-1)
        out[i:i + 4096] = palette[d.argmin(1)]
    return out.reshape(pixels.shape)


def plate(variant):
    src = Image.open(SOURCE).convert("RGBA")
    # "1" is out/viaduct-empty-1.png, "2-1" out/viaduct-empty2-1.png (the second prompt)
    stem = f"viaduct-empty{variant}" if "-" in variant else f"viaduct-empty-{variant}"
    edited = Image.open(OUT / f"{stem}.png").convert("RGB")
    x, y, w, h = CROP
    # box downscale back to the layer's grid: the model kept the 3x pixels only roughly
    small = rgb(edited.resize((w, h), Image.Resampling.BOX))
    palette = np.unique(rgb(src).reshape(-1, 3), axis=0)
    tx, ty, tw, th = TRAIN
    patch = palette_map(small[ty - y:ty - y + th, tx - x:tx - x + tw], palette)
    out = np.asarray(src).copy()
    out[ty:ty + th, tx:tx + tw, :3] = patch
    Image.fromarray(out, "RGBA").save(LAYER)
    # the check: outside TRAIN the layer is the original
    before, after = np.asarray(src), out
    mask = np.ones(before.shape[:2], bool)
    mask[ty:ty + th, tx:tx + tw] = False
    assert (before[mask] == after[mask]).all(), "the plate changed pixels outside the train"
    # how far the patch's rows are from the same rows further right (a haze band shows as a big number)
    rows = range(ty + 4, ty + th - 6)
    gap = [np.abs(after[y, tx:tx + tw, :3].astype(int).mean(0) - after[y, 420:800, :3].astype(int).mean(0)).sum() for y in rows]
    print("saved", LAYER, f"row gap mean {np.mean(gap):.1f} max {np.max(gap):.1f}")


# The viaduct going on left of the street, into the dark (the loading screen's world): the deck's rows, and under them
# only the first pillar, cut from the layer's own left end. The period is picked so the tile's next column is the
# layer's column 0, so the join at x=0 doesn't show.
DECK = (224, 249)
PILLAR = (38, 69, 303)
PERIOD = (190, 220)
TILE = ROOT / "public" / "art" / "viaduct-tile.png"


def tile():
    a = np.asarray(Image.open(LAYER).convert("RGBA")).copy()
    y0, y1 = DECK
    deck = a[y0:y1, :, :3].astype(np.int32)
    # the period whose next few columns look most like the first few
    best = min(range(*PERIOD), key=lambda p: np.abs(deck[:, p:p + 6] - deck[:, 0:6]).sum())
    px0, px1, bottom = PILLAR
    t = a[y0:bottom, 0:best].copy()
    t[y1 - y0:, :, 3] = 0
    t[y1 - y0:, px0:px1, 3] = 255
    Image.fromarray(t, "RGBA").save(TILE)
    print("saved", TILE, "period", best, "size", t.shape[1], t.shape[0])
    return {"y": y0, "w": int(best), "h": int(bottom - y0), "deck": int(y1 - y0)}


def components(mask):
    """Boxes (x, y, w, h) of the 4-connected regions of a boolean mask."""
    seen = np.zeros_like(mask)
    boxes = []
    for sy, sx in zip(*np.nonzero(mask)):
        if seen[sy, sx]:
            continue
        stack, xs, ys = [(sy, sx)], [], []
        seen[sy, sx] = True
        while stack:
            cy, cx = stack.pop()
            xs.append(cx)
            ys.append(cy)
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < mask.shape[0] and 0 <= nx < mask.shape[1] and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        boxes.append((min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1, len(xs)))
    return boxes


def cut(preview=False):
    from PIL import ImageDraw
    xs, ys = [p[0] for p in BODY], [p[1] for p in BODY]
    x0, y0, x1, y1 = min(xs), min(ys), max(xs) + 1, max(ys) + 1
    mask = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(mask).polygon([(x - x0, y - y0) for x, y in BODY], fill=255, outline=255)
    sprite = np.asarray(Image.open(SOURCE).convert("RGBA"))[y0:y1, x0:x1].copy()
    sprite[..., 3] = np.asarray(mask)
    tx, ty = x0, y0
    x0 = y0 = 0
    # the lit windows (and the headlight): bright warm pixels
    r, g, b = (sprite[..., i].astype(np.int32) for i in range(3))
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    # (amber: green over blue, which leaves out the magenta trim)
    lit = (sprite[..., 3] > 0) & (lum > 95) & (r > b + 40) & (g > b + 10)
    # windows: lit regions grown by a pixel so a window's speckled pixels join up
    grown = lit.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        grown |= np.roll(lit, (dy, dx), (0, 1))
    boxes = [bx for bx in components(grown) if bx[4] >= 3]
    # unlit glass: every warm pixel inside a window's box, turned to the window's own hue, very dark
    glass = np.zeros_like(lit)
    for bx, by, bw, bh, _ in boxes:
        glass[by:by + bh, bx:bx + bw] = True
    glass &= (sprite[..., 3] > 0) & (r > b + 15)
    dark = sprite.copy()
    for i, f in enumerate((0.16, 0.12, 0.22)):
        dark[..., i] = np.where(glass, np.clip(sprite[..., i] * f + (14, 10, 26)[i], 0, 255), sprite[..., i])
    Image.fromarray(sprite, "RGBA").save(SPRITE)
    Image.fromarray(dark, "RGBA").save(DARK)
    boxes.sort(key=lambda bx: bx[0])
    local = lambda box: [int(box[0] - tx), int(box[1] - ty), int(box[2]), int(box[3])]
    windows = [[int(v) for v in bx[:4]] for bx in boxes if bx[0] < CAB_X - tx]
    cab = [[int(v) for v in bx[:4]] for bx in boxes if bx[0] >= CAB_X - tx]
    h, w = sprite.shape[:2]
    data = {"w": int(w), "h": int(h), "x": int(tx), "y": int(ty), "windows": windows, "cab": cab,
            "headlight": local(HEADLIGHT), "board": local(BOARD)}
    TS.write_text(
        "/* Generated by tools/art/train.py: the train cut out of street-mid.png. Never edit. */\n"
        "/**\n"
        " * The sprite's size and its parked place on the 1152x384 street grid (top-left). In sprite px (x, y, w, h): the\n"
        " * passenger windows from the back, the cab's windows, the headlights, the destination board.\n"
        " */\n"
        f"export const TRAIN = {json.dumps(data)} as const;\n"
        "/** The viaduct's tile (viaduct-tile.png): its top row on the street grid, its period, height and deck rows. */\n"
        f"export const VIADUCT = {json.dumps(tile())} as const;\n",
        encoding="utf-8",
    )
    print("saved", SPRITE, DARK, TS)
    print(json.dumps({k: v for k, v in data.items() if k != "windows"}), len(windows), "windows")
    if preview:
        k = 4
        sheet = Image.new("RGBA", (w * k, h * k * 3), (10, 5, 16, 255))
        sheet.alpha_composite(Image.fromarray(sprite, "RGBA").resize((w * k, h * k), Image.Resampling.NEAREST), (0, 0))
        sheet.alpha_composite(Image.fromarray(dark, "RGBA").resize((w * k, h * k), Image.Resampling.NEAREST), (0, h * k))
        boxes_img = np.zeros((h, w, 4), np.uint8)
        for i, (bx, by, bw, bh) in enumerate(windows + cab + [data["headlight"], data["board"]]):
            boxes_img[by:by + bh, bx:bx + bw] = (255, 80 + (i * 37) % 170, 40, 255)
        sheet.alpha_composite(Image.fromarray(boxes_img, "RGBA").resize((w * k, h * k), Image.Resampling.NEAREST), (0, h * k * 2))
        sheet.save(OUT / "train-preview.png")
        print("saved", OUT / "train-preview.png")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "ref":
        ref()
    elif cmd == "plate":
        plate(sys.argv[2] if len(sys.argv) > 2 else "0")
    elif cmd == "cut":
        cut("--preview" in sys.argv)
    else:
        sys.exit(__doc__)
