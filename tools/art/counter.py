"""The counter view and the project glasses (roadmap phase 13).

The counter view is one picture, Vesper drawn in (`generate.py counter-her`; the model redraws the whole frame, so a
separate sprite of her would carry a halo), snapped to 1024 px wide, plus a transparent patch with her eyes closed
(`counter-blink`) cut inside `EYES`. The sources are `layers/counter-scene.png` and `layers/counter-blink.png`. The
card holder is cut from the counter sheet (`sheets/counter-sheet.png`). Writes `public/art/counter/` and
`src/data/counterArt.ts`.

The glasses: empty glasses, their liquid masks and the garnishes.

`generate.py glasses` draws nine empty glasses and nine garnishes on flat green (`out/glasses.png`) and
`glasses-fill` pours one liquid into every glass of the same sheet (`out/glasses-fill.png`), pixel for pixel on top of
it. Both are copied to `tools/art/sheets/`, where this reads them: every piece is cut by its box in the empty sheet,
all are scaled by one factor (the tallest glass is `MAX_H` wall px, so they match the shelf's show cocktails), and the
liquid of a glass is what differs between the two sheets, kept as its luminance so code can tint it with a project's own
colors and drain it. Writes `public/art/glasses/<id>.png`, `<id>-liquid.png` and `src/data/glassArt.ts`.

    python tools/art/counter.py [--preview]   (--preview: out/glasses-preview.png, out/counter-blink-preview.png)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from pixelate import key_out, snap
from poses import eyes_patch
from slice import components, fill_holes, grow

ART = Path(__file__).resolve().parent
ROOT = ART.parent.parent
PUBLIC = ROOT / "public" / "art" / "glasses"
TS = ROOT / "src" / "data" / "glassArt.ts"
EMPTY, FILLED = ART / "sheets" / "glasses.png", ART / "sheets" / "glasses-fill.png"

GLASSES = [["martini", "coupe", "rocks", "highball", "flute"], ["shot", "mug", "tiki", "snifter"]]
GARNISHES = ["cherry", "lime", "orange", "twist", "mint", "olive", "straw", "umbrella", "ice"]
MAX_H = 30
COLORS = 40
TONE = 1.1
CHANGED = 60  # summed channel difference under which a pixel of the filled sheet is the empty glass's own

VIEW = ROOT / "public" / "art" / "counter"
VIEW_TS = ROOT / "src" / "data" / "counterArt.ts"
VIEW_W = 1024
# The view's files are saved this much larger (nearest neighbour) than their scene px, and drawn smoothed: only the
# rest of the scaling is soft, so pixels stay crisp without the hard edges of a non-integer nearest neighbour.
UP = 2
VIEW_TONE = 1.25  # night grade, milder than the bar wall's 1.4 (user's pick)
EYES = [[574, 103, 34, 24], [610, 115, 34, 24]]  # scene px: what the blink patch may change
HOLDER_H = 74  # the card holder's height in scene px
BAR_HOLDER_H, BAR_BOOKLET_W = 17, 30  # the card holder and the closed booklet on the bar scene, in wall px
FLAT = 4  # the flat menu pages and card are snapped to a quarter of the source
PAPER = 0.6  # the open booklet's dark paper and leather is dimmed by this, so the page text reads on it
VIOLET = 272  # the booklets' leather is turned to this hue (the model painted it wine red); the gold stays
MENU_LETTERS = ["#...#.###.#..#.#..#", "##.##.#...##.#.#..#", "#.#.#.##..#.##.#..#", "#...#.#...#..#.#..#", "#...#.###.#..#..##."]


def boxes(img):
    """The sheet's objects as boxes, rows top to bottom, each left to right."""
    a = np.asarray(key_out(img)).copy()
    solid = a[..., 3] > 24
    found = []
    for comp in components(grow(solid, 2)):
        if len(comp) < 400:
            continue
        ys, xs = zip(*comp)
        found.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    found.sort(key=lambda b: b[1] + b[3])
    mids = [(b[1] + b[3]) / 2 for b in found]
    cuts = [0, *sorted(sorted(range(1, len(found)), key=lambda i: mids[i] - mids[i - 1])[-2:]), len(found)]
    return [sorted(found[cuts[i]:cuts[i + 1]]) for i in range(3)]


def keyed(sheet, box):
    """A piece with the background keyed out; green-keyed glass inside its outline is put back."""
    raw = sheet.crop(box).convert("RGBA")
    a = np.asarray(key_out(raw)).copy()
    solid = a[..., 3] > 24
    holes = fill_holes(solid) & ~solid
    r, g, b = [np.asarray(raw)[..., i].astype(int) for i in range(3)]
    holes &= ~((g > 200) & (r < 80) & (b < 80))  # a handle's hole stays see-through
    a[holes] = np.asarray(raw)[holes]
    a[holes, 3] = 255
    return Image.fromarray(a, "RGBA")


def scaled(piece, s):
    """The piece at `s`, snapped to whole pixels with a shared night grade, its bounding box trimmed."""
    out = snap(piece, max(1, round(piece.height * s)), COLORS, crop=False, gamma=TONE)
    return out.crop(out.getchannel("A").getbbox())


def liquid_of(empty, filled, box, s, size):
    """The liquid of a glass at sprite size: grey = its shading, alpha = where it is."""
    a = np.asarray(empty.crop(box).convert("RGB")).astype(int)
    b = np.asarray(filled.crop(box).convert("RGB")).astype(int)
    r, g, bl = b[..., 0], b[..., 1], b[..., 2]
    # poured liquid only: what changed and is magenta pink (not the model's redrawn outline or glints)
    mask = (np.abs(a - b).sum(-1) > CHANGED) & (r > 110) & (g < 110) & (r > g * 2) & (bl > g)
    w, h = max(1, round(mask.shape[1] * s)), max(1, round(mask.shape[0] * s))
    cover = Image.fromarray((mask * 255).astype(np.uint8), "L").resize((w, h), Image.Resampling.BOX)
    lum = np.asarray(Image.fromarray((b * mask[..., None]).astype(np.uint8), "RGB").resize((w, h), Image.Resampling.BOX))
    cov = np.asarray(cover).astype(float) / 255
    keep = cov >= 0.5
    y = (lum * [0.299, 0.587, 0.114]).sum(-1) / np.maximum(cov, 1e-6)
    median = np.median(y[keep]) if keep.any() else 1
    shade = np.clip(y / median * 128, 0, 255)  # 128 = the liquid's own color
    out = np.zeros((h, w, 4), np.uint8)
    out[..., :3] = shade[..., None]
    out[..., 3] = np.where(keep, 255, 0)
    img = Image.fromarray(out, "RGBA")
    return fit(img, size)


def fit(img, size):
    """Put the liquid on the glass's own canvas: both were cropped from one box, so bottom-center lines them up."""
    canvas = Image.new("RGBA", size)
    canvas.paste(img, ((size[0] - img.width) // 2, size[1] - img.height))
    return canvas


def rim_of(img):
    """Where a garnish sits: just under the top of the glass, at its right edge there."""
    a = np.asarray(img.getchannel("A")) > 0
    top = int(np.nonzero(a.any(1))[0].min())
    xs = np.nonzero(a[top:top + 3].any(0))[0]
    return [int(xs.max()) - 1, top + 1]


def violet(img):
    """The plum-to-red leather turned violet: every hue outside the gold's set to `VIOLET`, a little less saturated."""
    a = np.asarray(img.convert("RGBA"))
    hsv = np.asarray(img.convert("RGB").convert("HSV")).copy()
    gold = (hsv[..., 0] >= 3) & (hsv[..., 0] < 45) & (hsv[..., 2] > 120)  # hue and value on 0..255
    hsv[..., 0] = np.where(gold, hsv[..., 0], round(VIOLET / 360 * 255))
    hsv[..., 1] = np.where(gold, hsv[..., 1], (hsv[..., 1] * 0.82).astype(np.uint8))
    out = np.asarray(Image.fromarray(hsv, "HSV").convert("RGB"))
    return Image.fromarray(np.dstack([out, a[..., 3]]), "RGBA")


def view(preview):
    """The counter scene, her closed eyes and the card holder."""
    def up(img):
        return img.resize((img.width * UP, img.height * UP), Image.Resampling.NEAREST)
    def grid(name):
        return snap(Image.open(ART / "layers" / name), 0, 256, width=VIEW_W, crop=False, opaque=True, gamma=VIEW_TONE)

    VIEW.mkdir(parents=True, exist_ok=True)
    scene = grid("counter-scene.png")
    up(scene).save(VIEW / "scene.png", optimize=True)
    patch = eyes_patch(scene, grid("counter-blink.png"), EYES)
    box = patch.getchannel("A").getbbox()
    up(patch.crop(box)).save(VIEW / "blink.png", optimize=True)

    sheet = Image.open(ART / "sheets" / "counter-sheet.png").convert("RGBA")
    a = np.asarray(key_out(sheet))[..., 3] > 24
    found = []
    for comp in components(grow(a, 2)):
        if len(comp) >= 400:
            ys, xs = zip(*comp)
            found.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    low = sorted(sorted(found, key=lambda b: b[1] + b[3])[-4:])  # coaster, card holder, booklet closed, open
    holder = keyed(sheet, low[1])
    holder = scaled(holder, HOLDER_H / holder.height)
    up(holder).save(VIEW / "card-holder.png", optimize=True)

    def thing(box, **size):
        piece = keyed(sheet, box)
        return scaled(piece, size["h"] / piece.height if "h" in size else size["w"] / piece.width)

    bar_holder = thing(low[1], h=BAR_HOLDER_H)
    bar_holder.save(VIEW / "bar-card-holder.png", optimize=True)
    booklet = violet(thing(low[2], w=BAR_BOOKLET_W))
    # the word on its cover, so it reads as the menu at this size
    x0, y0 = (booklet.width - len(MENU_LETTERS[0])) // 2 + 1, (booklet.height - len(MENU_LETTERS)) // 2 - 1
    for y, line in enumerate(MENU_LETTERS):
        for x, c in enumerate(line):
            if c == "#":
                booklet.putpixel((x0 + x, y0 + y), (255, 122, 200, 255))
    booklet.save(VIEW / "bar-booklet.png", optimize=True)

    # the flat pieces the panels lay their text on: the open booklet split down its spine (nine-slice), and a blank card
    def flat(name):
        raw = Image.open(ART / "sheets" / name).convert("RGBA")
        img = key_out(raw)
        img = img.crop(img.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())
        return snap(img, max(1, round(img.height / FLAT)), 64, crop=False)

    spread = flat("flat-menu.png")
    a = np.asarray(spread).astype(np.float32)
    dark = (a[..., :3] * [0.299, 0.587, 0.114]).sum(-1) < 75
    a[dark, :3] *= PAPER
    spread = violet(Image.fromarray(a.astype(np.uint8), "RGBA"))
    half = spread.width // 2
    pages = {"left": spread.crop((0, 0, half, spread.height)), "right": spread.crop((spread.width - half, 0, spread.width, spread.height))}
    for side, page in pages.items():
        page.save(VIEW / f"page-{side}.png", optimize=True)
    card = flat("flat-card.png")
    card.save(VIEW / "card.png", optimize=True)
    print("bar card holder", bar_holder.size, "bar booklet", booklet.size, "page", pages["left"].size, "card", card.size)

    def entry(name, img):
        return f'  {name}: {{ src: "/art/counter/{ {"cardHolder": "card-holder", "barCardHolder": "bar-card-holder", "barBooklet": "bar-booklet"}[name]}.png", w: {img.width}, h: {img.height} }},\n'

    VIEW_TS.write_text(
        "// Generated by tools/art/counter.py: never edit.\n\n"
        "/** The counter from the guest's stool, Vesper in it (`w`x`h` scene px); `blink` lies over her eyes. */\n"
        "export const counterArt = {\n"
        f"  w: {scene.width},\n  h: {scene.height},\n"
        '  scene: "/art/counter/scene.png",\n'
        f'  blink: {{ src: "/art/counter/blink.png", x: {box[0]}, y: {box[1]}, w: {box[2] - box[0]}, h: {box[3] - box[1]} }},\n'
        + entry("cardHolder", holder)
        + "  // on the bar scene, in wall px\n"
        + entry("barCardHolder", bar_holder)
        + entry("barBooklet", booklet)
        + "  // nine-slice images for `border-image`: the open booklet's two pages and a blank business card\n"
        + '  pages: { left: "/art/counter/page-left.png", right: "/art/counter/page-right.png" },\n'
        + '  card: "/art/counter/card.png",\n'
        + "};\n",
        encoding="utf-8", newline="\n",
    )
    print("wrote", VIEW_TS, scene.size, "blink", box, "card holder", holder.size)
    if preview:
        head = (520, 40, 700, 200)
        both = Image.new("RGBA", (360 * 3, 160 * 3))
        closed = scene.copy()
        closed.alpha_composite(patch)
        for i, im in enumerate((scene, closed)):
            both.paste(im.crop(head).resize((540, 480), Image.Resampling.NEAREST), (i * 540, 0))
        both.save(ART / "out" / "counter-blink-preview.png")


def main(argv):
    view("--preview" in argv)
    empty = Image.open(EMPTY).convert("RGBA")
    filled = Image.open(FILLED).convert("RGBA")
    rows = boxes(empty)
    want = [*GLASSES, GARNISHES]
    if [len(r) for r in rows] != [len(r) for r in want]:
        sys.exit(f"found {[len(r) for r in rows]} objects per row, expected {[len(r) for r in want]}")
    tallest = max(b[3] - b[1] for row in rows[:2] for b in row)
    s = MAX_H / tallest
    PUBLIC.mkdir(parents=True, exist_ok=True)
    glasses, garnishes = {}, {}
    for row, ids in zip(rows, want):
        for box, id_ in zip(row, ids):
            piece = keyed(empty, box)
            img = scaled(piece, s)
            img.save(PUBLIC / f"{id_}.png", optimize=True)
            if id_ in GARNISHES:
                garnishes[id_] = img
                continue
            # the liquid is cut with the same box and trimmed like the glass
            liquid = liquid_of(empty, filled, box, s, img.size)
            liquid.save(PUBLIC / f"{id_}-liquid.png", optimize=True)
            glasses[id_] = (img, liquid)

    lines = ["// Generated by tools/art/counter.py from tools/art/sheets/glasses*.png: never edit.", ""]
    lines.append("/** An empty glass, its liquid (grey shading, 128 = the drink's color) and where a garnish sits. */")
    lines.append("export type GlassSprite = { src: string; liquid: string; w: number; h: number; rim: [number, number] };")
    lines.append("")
    lines.append("export const GLASS_ART = {")
    for id_, (img, _) in glasses.items():
        x, y = rim_of(img)
        lines.append(f'  {id_}: {{ src: "/art/glasses/{id_}.png", liquid: "/art/glasses/{id_}-liquid.png", '
                     f'w: {img.width}, h: {img.height}, rim: [{x}, {y}] }},')
    lines.append("} satisfies Record<string, GlassSprite>;")
    lines.append("")
    lines.append("export const GARNISH_ART = {")
    for id_, img in garnishes.items():
        lines.append(f'  {id_}: {{ src: "/art/glasses/{id_}.png", w: {img.width}, h: {img.height} }},')
    lines.append("};")
    TS.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print("wrote", TS)
    print(", ".join(f"{i} {g.width}x{g.height} ({int((np.asarray(l)[..., 3] > 0).sum())} liquid px)"
                    for i, (g, l) in glasses.items()))
    print(", ".join(f"{i} {g.width}x{g.height}" for i, g in garnishes.items()))

    if "--preview" in argv:
        k = 8
        out = Image.new("RGBA", ((len(glasses) * 26 + 4) * k, 72 * k), (26, 15, 36, 255))
        for i, (img, liquid) in enumerate(glasses.values()):
            a = np.asarray(liquid).astype(float)
            tint = np.zeros_like(a)
            tint[..., :3] = np.clip(a[..., :1] / 128 * np.array([255, 95, 184]), 0, 255)
            tint[..., 3] = a[..., 3]
            full = img.copy()
            full.alpha_composite(Image.fromarray(tint.astype(np.uint8), "RGBA"))
            for row, pic in ((0, img), (1, full)):
                big = pic.resize((pic.width * k, pic.height * k), Image.Resampling.NEAREST)
                out.alpha_composite(big, ((2 + i * 26) * k, (2 + row * 34 + 32 - pic.height) * k))
        out.save(ART / "out" / "glasses-preview.png")
        print("wrote", ART / "out" / "glasses-preview.png")


if __name__ == "__main__":
    main(sys.argv[1:])
