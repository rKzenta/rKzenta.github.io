"""Cut the pieces of the card and menu close-ups (roadmap phase 21) out of their sheets.

    python tools/art/closeup.py

Writes public/art/closeup/. Sources are the accepted pictures in tools/art/sheets/closeup/ (flat green backdrop; the holding glove has a flat blue
card or menu where the real one goes). Writes her four leaning frames on one canvas, the guest's gloves, the card
holder with its front card written on, the card, the near counter, the menu (open, closed, on a clipboard, and its
pages alone), and closeupArt.json (src/data): where her head, her fingertips, each glove's grip and the menu's pages are, which the
scenes place everything by.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

from pixelate import key_out, snap
from slice import components, fill_holes, grow

ART = Path(__file__).resolve().parent
SHEETS = ART / "sheets" / "closeup"
OUT = ART.parent.parent / "public" / "art" / "closeup"
META = ART.parent.parent / "src" / "data" / "closeupArt.json"

# height of her leaning frame, sprite px
TALL = 300
# width of the card in the glove sprites, sprite px: makes the gloves' pixels about as big as hers on screen
CARD_W = 330
# widths of the open menu and of the clipboard, sprite px: their pixels about as big as hers on screen
SPREAD_W = 640
BOARD_W = 400
# the pages inside the gold frames, source px of the sheets: x0, y0, x1, y1
PAGES = {"left": (200, 90, 732, 925), "right": (812, 90, 1344, 925)}
SHEET = (100, 195, 922, 1405)
# how much bigger a hand is drawn than the menu it was painted with: the thumbs stay on the page edges
GRIP = {"hands": 1.2, "hand": 1.0}


def sheet(name):
    return Image.open(SHEETS / f"{name}.png").convert("RGBA")


def save(img, name):
    img.save(OUT / f"{name}.png", optimize=True)


def mask(img):
    return np.asarray(img)[..., 3] > 24


def bbox(img):
    return img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()


def hair_height(img):
    """Height of her hair: the one thing that keeps its size whatever her arms do, so frames are scaled by it."""
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hair = (a[..., 3] > 0) & (r > 110) & (g < 45) & (b > 50) & (b < 160) & (r > g * 3)
    rows = np.nonzero(hair.sum(1) > hair.shape[1] * 0.008)[0]
    return rows.max() - rows.min()


def head_x(img):
    """The middle of her hair, across."""
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hair = (a[..., 3] > 0) & (r > 110) & (g < 45) & (b > 50) & (b < 160) & (r > g * 3)
    return float(np.median(np.nonzero(hair)[1]))


def hair_width(img):
    """Width of her hair: the measure for the shot game's poses, whose shading breaks up the height."""
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hair = (a[..., 3] > 0) & (r > 110) & (g < 45) & (b > 50) & (b < 160) & (r > g * 3)
    lo, hi = np.percentile(np.nonzero(hair)[1], (0.5, 99.5))
    return hi - lo


def anchor(img):
    """Her resting arm (on the left) never moves: its elbow and the bottom of that forearm."""
    m = mask(img)
    left = np.nonzero(m.any(0))[0].min()
    return left, np.nonzero(m[:, left + 20 : left + 90].any(1))[0].max()


def her():
    """Her frames: scaled to one head size, one palette (the lean's), placed by the resting arm on one canvas."""
    raw = key_out(sheet("her-lean"))
    raw = raw.crop(bbox(raw))
    frames = {"lean": snap(raw, TALL, 96)}
    for name in ("take", "near", "far"):
        img = key_out(sheet(f"her-{name}"))
        img = img.crop(bbox(img))
        factor = TALL / raw.height * hair_height(raw) / hair_height(img)
        frames[name] = snap(img, round(img.height * factor), 96)

    palette = np.unique(np.asarray(frames["lean"])[mask(frames["lean"])][:, :3], axis=0).astype(int)
    for name in ("take", "near", "far"):
        a = np.array(frames[name])
        flat = a[..., :3].reshape(-1, 3).astype(int)
        nearest = ((flat[:, None, :] - palette[None]) ** 2).sum(-1).argmin(1)
        a[..., :3] = palette[nearest].reshape(a[..., :3].shape)
        frames[name] = Image.fromarray(a.astype(np.uint8), "RGBA")

    at = {name: anchor(img) for name, img in frames.items()}
    off = {name: (at["lean"][0] - x, at["lean"][1] - y) for name, (x, y) in at.items()}
    x0 = min(x for x, _ in off.values())
    y0 = min(y for _, y in off.values())
    w = int(max(off[n][0] + f.width for n, f in frames.items()) - x0)
    h = int(max(off[n][1] + f.height for n, f in frames.items()) - y0)
    canvas = {}
    for name, img in frames.items():
        canvas[name] = Image.new("RGBA", (w, h))
        canvas[name].paste(img, (int(off[name][0] - x0), int(off[name][1] - y0)))
        save(canvas[name], f"her-{name}")


    lean = bbox(canvas["lean"])

    def rightmost(img):
        ys, xs = np.nonzero(mask(img))
        right = xs.max()
        return [int(right - 4), int(np.median(ys[xs > right - 10]))]

    def lowest(img):
        m = mask(img)
        m[:, : (lean[0] + lean[2]) // 2] = False
        m[: int(lean[3] * 0.75)] = False
        ys, xs = np.nonzero(m)
        bottom = ys.max()
        return [int(np.median(xs[ys > bottom - 6])), int(bottom - 3)]

    return {
        "w": w,
        "h": h,
        "base": lean[3],
        "mid": (lean[0] + lean[2]) / 2,
        "leanW": lean[2] - lean[0],
        "headX": lean[0] + 0.523 * (lean[2] - lean[0]),
        "headY": lean[1] + 0.265 * (lean[3] - lean[1]),
        "take": rightmost(canvas["take"]),
        "near": lowest(canvas["near"]),
        "far": lowest(canvas["far"]),
    }


def backdrop_gone(name):
    """A glove without its green backdrop and blue card, and where the blue was."""
    a = np.array(sheet(name)).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    blue = (b > 170) & (r < 70) & (g < 70)
    green = (g > 140) & (g > r * 1.5) & (g > b * 1.5)
    a[..., 3] = np.where(blue | green, 0, 255)
    a[..., 1] = np.minimum(g, np.maximum(r, b))  # green spill off the rim
    return Image.fromarray(a.astype(np.uint8), "RGBA"), blue


def longer_sleeve(px):
    """The sleeve runs off the drawn picture: carry it on to the right and down, so no screen sees it end."""
    h, w = px.shape[:2]
    big = np.zeros((h + 300, w + 300, 4), np.uint8)
    big[:h, :w] = px
    # from a column a little inside the edge, where the rim light is only a thin line on top
    edge = w - 24
    for x in range(edge + 1, w + 300):
        down = round((x - edge) * 1.1)
        big[:, x] = 0
        big[down:, x] = big[: h + 300 - down, edge]
    for y in range(h, h + 300):
        right = round((y - h + 1) * 0.35)
        row = big[h - 1].copy()
        big[y] = 0
        big[y, right:] = row[: w + 300 - right]
    return Image.fromarray(big, "RGBA")


def gloves():
    """Both gloves at one scale, set by the blue card the holding one was drawn with."""
    hold, blue = backdrop_gone("glove-hold")
    ys, xs = np.nonzero(blue)
    card = (xs.min(), ys.min(), xs.max(), ys.max())
    k = CARD_W / (card[2] - card[0])
    meta = {}
    for name, img in (("hold", hold), ("reach", backdrop_gone("glove-reach")[0])):
        small = snap(img, 0, 56, width=round(img.width * k), crop=False)
        px = np.array(small)
        px[(px[..., 2] > 150) & (px[..., 0] < 70) & (px[..., 1] < 70), 3] = 0
        # only the hand itself: the blue card leaves a thin fringe along its outline
        hand = max(components(px[..., 3] > 0), key=len)
        keep = np.zeros(px.shape[:2], bool)
        keep[tuple(zip(*hand))] = True
        px[~keep, 3] = 0
        if name == "hold":
            # nothing a pixel or two thick is part of a hand
            solid = px[..., 3] > 0
            px[solid & ~np.roll(solid, 3, 0) & ~np.roll(solid, -3, 0), 3] = 0
        big = longer_sleeve(px)
        save(big, f"glove-{name}")
        m = px[..., 3] > 0
        if name == "hold":
            right = round(card[2] * k)
            thumb = m.copy()
            thumb[:, right - 4 :] = False
            thumb[: round(card[1] * k)] = False
            ys, xs = np.nonzero(thumb)
            top = int(ys.min())
            meta["hold"] = {
                "w": big.width,
                "h": big.height,
                "cardW": CARD_W,
                "cardRight": right,
                "cardBottom": round(card[3] * k),
                "thumbTop": top,
                "thumbX": int(np.median(xs[ys < top + 6])),
            }
        else:
            ys, xs = np.nonzero(m)
            top = int(ys.min())
            meta["reach"] = {"w": big.width, "h": big.height, "tip": [int(np.median(xs[ys < top + 6])), top + 4]}
    return meta


def cut(name, width):
    """A thing drawn on green, trimmed and snapped to `width`; also where it was, to carry source points over."""
    img = key_out(sheet(name))
    box = bbox(img)
    return snap(img.crop(box), 0, 64, width=width, crop=False), box


def rect(source, box, k):
    """A rectangle of the sheet (x0, y0, x1, y1) in the sprite's px, as x, y, w, h."""
    x0, y0, x1, y1 = source
    return [round((x0 - box[0]) * k), round((y0 - box[1]) * k), round((x1 - x0) * k), round((y1 - y0) * k)]


def widened(img, width):
    """The closed cover as wide as one half of the open menu: plain leather carried on either side of the emblem."""
    a = np.array(img)
    more = width - a.shape[1]
    out = [a]
    # strips between a brass corner and the emblem, mirrored back and forth so the grain never steps
    for lo, hi, count in ((0.72, 0.78, more - more // 2), (0.27, 0.35, more // 2)):
        x0, x1 = round(a.shape[1] * lo), round(a.shape[1] * hi)
        strip = a[:, x0:x1]
        tiles = np.concatenate([strip[:, ::-1], strip] * (count // (x1 - x0) + 1), 1)[:, :count]
        base = out[-1]
        out.append(np.concatenate([base[:, :x1], tiles, base[:, x1:]], 1))
    return Image.fromarray(out[-1], "RGBA")


def menu():
    """The menu open, closed and on a clipboard, its pages alone, and the gloves that hold it, each hand apart."""
    meta = {}
    spread, box = cut("menu-spread", SPREAD_W)
    save(spread, "menu-spread")
    k = SPREAD_W / (box[2] - box[0])
    meta["spread"] = {"w": spread.width, "h": spread.height}
    for side, source in PAGES.items():
        x, y, w, h = meta["spread"][side] = rect(source, box, k)
        save(spread.crop((x, y, x + w, y + h)), f"menu-page-{side}")

    closed, _ = cut("menu-closed", round(SPREAD_W / 2 * 0.8))
    closed = closed.resize((closed.width, spread.height), Image.Resampling.NEAREST)
    cover = widened(closed, SPREAD_W // 2)
    save(cover, "menu-cover")
    meta["cover"] = {"w": cover.width, "h": cover.height}

    board, box = cut("menu-clipboard", BOARD_W)
    save(board, "menu-clipboard")
    x, y, w, h = page = rect(SHEET, box, BOARD_W / (box[2] - box[0]))
    save(board.crop((x, y, x + w, y + h)), "menu-sheet")
    meta["board"] = {"w": board.width, "h": board.height, "sheet": page}

    for name, sides, width in (("hands", ("left", "right"), SPREAD_W), ("hand", ("one",), BOARD_W)):
        img, blue = backdrop_gone(f"menu-{name}")
        ys, xs = np.nonzero(blue)
        card = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        k = width / (card[2] - card[0]) * GRIP[name]
        found = sorted(sorted(components(mask(img)), key=len)[-len(sides) :], key=lambda c: min(x for _, x in c))
        for side, comp in zip(sides, found):
            a = np.array(img)
            keep = np.zeros(a.shape[:2], bool)
            keep[tuple(zip(*comp))] = True
            a[~keep, 3] = 0
            x0, y0, x1, y1 = crop = Image.fromarray(a, "RGBA").getchannel("A").getbbox()
            hand = snap(Image.fromarray(a, "RGBA").crop(crop), 0, 56, width=round((x1 - x0) * k), crop=False)
            px = np.array(hand)
            px[(px[..., 2] > 150) & (px[..., 0] < 70) & (px[..., 1] < 70), 3] = 0
            save(Image.fromarray(px, "RGBA"), f"menu-glove-{side}")
            # the corner of the menu the hand holds, in its sprite
            corner = card[0] if side == "left" else card[2]
            meta[side] = {"w": hand.width, "h": hand.height, "x": round((corner - x0) * k), "y": round((card[3] - y0) * k)}
    return meta


# the shot game: the tray's width and the gloves' scale (sprite px per sheet px)
TRAY_W = 420
GLASS_K = 0.39
# The bar seen through a shot glass, where the backdrop blue showed through it.
GLASS_DARK = (46, 22, 84)
# the glass in each glove picture, sheet px (x0, y0, x1, y1): the scene sizes and places a glove by it
GLASSES = {"hold": (345, 165, 675, 590), "tip": (110, 10, 895, 830), "down": (198, 612, 468, 975)}
# the six drinks, light and dark, in the order of the shot sprites (the shot game's colours)
DRINKS = [("#ff5fb8", "#c2185b"), ("#c084fc", "#9d4edd"), ("#22d3ee", "#0e7490"), ("#fde68a", "#fb923c"), ("#4ade80", "#15803d"), ("#ffd6ec", "#ff5fb8")]


def poured(px, liquid, light, dark):
    """The glove picture with its green drink recoloured; the bright yellow glints go toward white."""
    out = px.copy()
    g = px[..., 1].astype(float)
    t = np.clip((g - 90) / 150, 0, 1)[..., None]
    # the drink seen through the wall is darker than the darkest of the two
    deep = np.clip(g / 90, 0.35, 1)[..., None]
    hi, lo = (np.array([int(c[i : i + 2], 16) for i in (1, 3, 5)], float) for c in (light, dark))
    colour = (lo + (hi - lo) * t) * deep
    glint = (px[..., 0] > 140) & (g > 200)
    colour[glint] = colour[glint] * 0.3 + 255 * 0.7
    out[..., :3][liquid] = colour[liquid].astype(np.uint8)
    return out


def longer_down(px, rows, slope):
    """The sleeve runs off the bottom of the picture: carry it on down at its slant, so no screen sees it end."""
    h, w = px.shape[:2]
    big = np.zeros((h + rows, w + int(rows * slope) + 1, 4), np.uint8)
    big[:h, :w] = px
    for y in range(rows):
        right = round((y + 1) * slope)
        big[h + y, right : right + w] = px[h - 1]
    return Image.fromarray(big, "RGBA")


# the shot game's table: the rows of wood in perspective, then the counter's front lip from where it begins
WOOD = 125
LIP_FROM = 93


def table():
    """The counter you lean on, seen from the guest's side: its wood top running away from you (the grain close
    together far off), a lit nosing along the far edge, then the lip with the brass rail."""
    top = np.array(snap(sheet("counter-top"), 0, 64, width=512, crop=False))
    lip = near_counter().crop((0, LIP_FROM, 512, 137))
    out = np.zeros((WOOD + lip.height, 512, 4), np.uint8)
    q, reach = 0.6, 210
    for y in range(WOOD):
        d = (y + 0.5) / WOOD
        row = top[min(top.shape[0] - 1, int(reach * d * (1 + q) / (1 + q * d)))].astype(float)
        # dimmer where it is farther from the lamp over the game
        row[:, :3] *= 0.8 + 0.25 * d
        out[y] = row.clip(0, 255).astype(np.uint8)
    out[0, :, :3] = (255, 95, 184)
    out[1:3, :, :3] = (74, 26, 72)
    out[WOOD:] = np.array(lip)
    return Image.fromarray(out, "RGBA")


def shots():
    """The tray and its coaster, and your glove with a shot: held, tipped up to you, and set down upside down."""
    meta = {}
    wood = table()
    save(wood, "counter-table")
    meta["table"] = {"h": wood.height, "wood": WOOD}
    img = key_out(sheet("tray"))
    found = []
    for comp in components(grow(mask(img), 2)):
        if len(comp) >= 400:
            ys, xs = zip(*comp)
            found.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    tray, coaster = [img.crop(box) for box in sorted(found)]
    tray, coaster = tray.crop(bbox(tray)), coaster.crop(bbox(coaster))
    k = TRAY_W / tray.width
    for name, piece in (("tray", tray), ("coaster", coaster)):
        small = snap(piece, 0, 48, width=round(piece.width * k), crop=False)
        save(small, name)
        meta[name] = {"w": small.width, "h": small.height}

    for name, (x0, y0, x1, y1) in GLASSES.items():
        a = np.array(sheet(f"glass-{name}")).astype(int)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        blue = (b > 190) & (r < 60) & (g < 60)
        a[..., 3] = np.where(blue, 0, 255)
        # the blue seen through the clear glass is not backdrop: what of it the glass encloses is filled back in, as
        # dark glass (the bar's violet seen through it), so its walls have no holes
        inside = np.zeros_like(blue)
        inside[y0:y1, x0:x1] = True
        # the rim's pattern has blue specks that would let the backdrop in: close them first, then give the backdrop
        # back what the closing took from its edge
        backdrop = grow(~fill_holes(grow(~blue, 6)), 6) & blue
        holes = blue & ~backdrop & inside
        # a pocket between the glass and a finger reaches the glass's box; what is inside the glass does not
        for comp in components(holes):
            ys, xs = zip(*comp)
            if min(xs) <= x0 + 2 or max(xs) >= x1 - 3 or min(ys) <= y0 + 2 or max(ys) >= y1 - 3:
                holes[tuple(np.array(comp).T)] = False
        a[holes] = [*GLASS_DARK, 255]
        a[..., 3] = np.where(blue & ~holes, 0, 255)
        src = Image.fromarray(a.astype(np.uint8), "RGBA")
        box = bbox(src)
        small = snap(src.crop(box), 0, 96, width=round((box[2] - box[0]) * GLASS_K), crop=False)
        px = np.array(small)
        px[(px[..., 2] > 180) & (px[..., 0] < 60) & (px[..., 1] < 60) & (px[..., 3] < 255), 3] = 0
        solid = px[..., 3] > 0
        px[~solid] = 0
        r, g, b = (px[..., i].astype(int) for i in range(3))
        liquid = solid & (g > 45) & (g > r * 1.15) & (g > b * 1.25)
        rows = 420
        meta[name] = {"glass": [round((x0 - box[0]) * GLASS_K), round((y0 - box[1]) * GLASS_K), round((x1 - x0) * GLASS_K), round((y1 - y0) * GLASS_K)]}
        if name == "down":
            big = longer_down(px, rows, 0.25)
            save(big, "glass-down")
        else:
            for n, (light, dark) in enumerate(DRINKS):
                big = longer_down(poured(px, liquid, light, dark), rows, 0.25)
                save(big, f"glass-{name}-{n}")
        meta[name].update(w=big.width, h=big.height)
    return meta


def holder_pieces():
    """The holder sheet's two objects, left to right: the holder with its stack, and one card."""
    img = key_out(sheet("card-holder"))
    found = []
    for comp in components(grow(np.asarray(img)[..., 3] > 24, 2)):
        if len(comp) < 400:
            continue
        ys, xs = zip(*comp)
        found.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    pieces = [img.crop(box) for box in sorted(found)]
    return [piece.crop(bbox(piece)) for piece in pieces]


# a 3x5 face for the name on the holder's front card
GLYPHS = {
    "R": "110101110101101", "K": "101101110101101", "Z": "111001010100111", "E": "111100110100111",
    "N": "110101101101101", "T": "111010010010010", "A": "010101111101101",
}
# the corners of that card's face, sprite px: top left, top right, bottom right, bottom left
FACE = ((16, 12), (81, 21), (78, 51), (15, 42))
FACE_W, FACE_H = 64, 30
INK, PINK, SOFT = (74, 26, 106), (194, 24, 91), (157, 108, 176)


def written(holder):
    """Mirrored, so the stack's edge is on the right as on the bar's counter, and the front card written on."""
    a = np.array(holder.transpose(Image.Transpose.FLIP_LEFT_RIGHT).convert("RGBA"))
    cream = (a[..., 0] > 235) & (a[..., 1] > 205) & (a[..., 2] > 180) & (a[..., 3] > 0)
    top_left, top_right, bottom_right, bottom_left = FACE

    def at(u, v):
        """A point of the card's face (FACE_W x FACE_H) laid into its four corners, so lines follow its slant."""
        u, v = u / FACE_W, v / FACE_H
        top = [top_left[i] + (top_right[i] - top_left[i]) * u for i in (0, 1)]
        low = [bottom_left[i] + (bottom_right[i] - bottom_left[i]) * u for i in (0, 1)]
        return [top[i] + (low[i] - top[i]) * v for i in (0, 1)]

    def put(x, y, color):
        x, y = int(round(x)), int(round(y))
        if 0 <= y < a.shape[0] and 0 <= x < a.shape[1] and cream[y, x]:
            a[y, x] = (*color, 255)

    def line(u0, v, u1, color):
        for i in range(int((u1 - u0) * 2) + 1):
            put(*at(u0 + i / 2, v), color)

    def stamp(u, v, pixels, color):
        """A glyph or a mark moves as a whole, so the slant never breaks it."""
        x, y = at(u, v)
        for dx, dy in pixels:
            put(x + dx, y + dy, color)

    # the frame
    line(2, 2, FACE_W - 2, SOFT)
    line(2, FACE_H - 2, FACE_W - 2, SOFT)
    for i in range((FACE_H - 4) * 2 + 1):
        put(*at(2, 2 + i / 2), SOFT)
        put(*at(FACE_W - 2, 2 + i / 2), SOFT)
    # a neon glass, the owner's name, the role in two strokes, one link
    glass = [(x, y) for y in range(4) for x in range(y, 9 - y)]
    stamp(6, 6, glass + [(4, y) for y in range(4, 8)] + [(x, 8) for x in range(2, 7)], PINK)
    for n, letter in enumerate("RKZENTA"):
        stamp(20 + n * 4.4, 6, [(k % 3, k // 3) for k, bit in enumerate(GLYPHS[letter]) if bit == "1"], INK)
    line(20, 15, 50, SOFT)
    line(20, 18, 40, SOFT)
    line(6, 22, 14, SOFT)
    line(18, 22, 44, INK)
    line(18, 25, 44, SOFT)
    return Image.fromarray(a, "RGBA")


def near_counter():
    """The near counter at the wall's grid, with all of its wood."""
    front = snap(sheet("counter-front"), 0, 48, width=512, crop=False, key=True)
    return front.crop(bbox(front))


def counter():
    """The near counter at the wall's grid, its wood shortened so the far edge and the rail both fit under her."""
    front = near_counter()
    short = Image.new("RGBA", (front.width, front.height - 40))
    short.paste(front.crop((0, 0, front.width, 30)), (0, 0))
    short.paste(front.crop((0, 70, front.width, front.height)), (0, 30))
    return short


SHOTS_POSES = ("lean", "chin", "arms", "cheek")
# Sprite px a frame stands higher than its drawn counter edge: chin's waistcoat runs on past that edge, so she is
# raised (scaled with the frame) until it ends at the table's edge.
SHOTS_LIFT = {"chin": 13}
# Eye to eye (the iris centres) on each sheet, source px, measured by hand: her frames are scaled by it so her face is
# as big in every pose (her hair is not a measure: it is tousled in the first pose and sleek in the rest).
SHOTS_EYES = {"lean": 136, "chin": 143, "arms": 168, "cheek": 157}


def shots_her(meta, preview=None):
    """The shot game's frames of her: drawn leaning on a counter whose top is flat blue, so keying it out ends her body
    at the counter's far edge, and the top row of the blue is that edge. Scaled and coloured like her other frames and
    placed on their canvas by her head across and that edge down (at the canvas's base row, where the shot game's table edge
    goes). The card's and the menu's frames are not touched."""
    raw = key_out(sheet("her-lean"))
    raw = raw.crop(bbox(raw))
    lean = Image.open(OUT / "her-lean.png").convert("RGBA")
    palette = np.unique(np.asarray(lean)[mask(lean)][:, :3], axis=0).astype(int)
    mid_x = head_x(lean)
    out = {}
    for name in SHOTS_POSES:
        a = np.array(sheet(f"her-shots-{name}")).astype(int)
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        blue = (b > 170) & (r < 80) & (g < 80)
        # the counter's far edge: the first blue row at both sides, clear of her
        w = a.shape[1]
        sides = np.concatenate([blue[:, : w // 12], blue[:, -w // 12 :]], 1)
        edge = int(np.nonzero(sides.mean(1) > 0.9)[0].min())
        a[..., 3] = np.where(blue, 0, 255)
        img = key_out(Image.fromarray(a.astype(np.uint8), "RGBA"))
        box = bbox(img)
        img = img.crop(box)
        factor = TALL / raw.height * SHOTS_EYES["lean"] / SHOTS_EYES[name]
        small = snap(img, round(img.height * factor), 96)
        px = np.array(small)
        flat = px[..., :3].reshape(-1, 3).astype(int)
        px[..., :3] = palette[((flat[:, None, :] - palette[None]) ** 2).sum(-1).argmin(1)].reshape(px[..., :3].shape)
        small = Image.fromarray(px.astype(np.uint8), "RGBA")
        if preview is None:
            save(small, f"her-shots-{name}")
        else:
            preview[name] = small
        e = round((edge - box[1]) * small.height / img.height)
        out[name] = [round(mid_x - head_x(small)), meta["her"]["base"] - e - SHOTS_LIFT.get(name, 0), small.width, small.height]
        print(name, small.size, "edge row", e)
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    meta = {"her": her(), **gloves()}
    holder, card = holder_pieces()
    save(written(snap(holder, 72, 48)), "card-holder")
    save(snap(card, 80, 24), "card")
    save(counter(), "counter-front")
    meta["menu"] = menu()
    meta["shots"] = shots()
    meta["shots"]["her"] = shots_her(meta)
    META.write_text(json.dumps(meta, indent=1), encoding="utf-8")
    print("saved to", OUT)


if __name__ == "__main__":
    import sys

    if sys.argv[1:] == ["shots-her"]:
        # only the shot game's frames of her, into the metadata that is there
        meta = json.loads(META.read_text(encoding="utf-8"))
        meta["shots"]["her"] = shots_her(meta)
        META.write_text(json.dumps(meta, indent=1), encoding="utf-8")
    else:
        main()
