"""Turn image-model output into true pixel art for the site.

The model draws "pixel art" with soft, uneven pseudo-pixels. This snaps it to a real grid:
crop to the opaque area, box-downscale to the target height, quantize to a limited palette, make alpha binary.
The browser scales the small PNG back up with image-rendering: pixelated.

    python tools/art/pixelate.py <in.png> <out.png> [height=256] [colors=48]
    python tools/art/pixelate.py <in.png> <out.png> --avatar [grid=96] [size=460]
    python tools/art/pixelate.py <in.png> <out.png> --width <grid width> [colors=64]   (scene layers, no crop)

Flags for any mode: --tone[=gamma] darkens mid-tones for a night look but spares bright saturated pixels (neon,
lit windows), so the lights stay lit; --opaque forces full alpha (the farthest layer must not show holes);
--key makes the flat #00FF00 chroma-key background transparent (layers the model cannot draw with real alpha).
--sharpen[=amount] restores edges a non-integer downscale softens (unsharp mask, 1 px radius, default 0.8).
--hole keeps only the largest see-through region (a keyed window) and makes stray keyed pixels opaque.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


def tone(img, gamma=1.5):
    """Night grade: luminance gamma on mid-tones, cool shadows, neon and lit windows kept bright."""
    a = np.asarray(img.convert("RGBA"), dtype=np.float32) / 255
    rgb, alpha = a[..., :3], a[..., 3:]
    mx, mn = rgb.max(-1, keepdims=True), rgb.min(-1, keepdims=True)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    lum = (rgb * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    dark = np.where(lum > 0, np.power(lum, gamma) / np.maximum(lum, 1e-6), 1)
    smooth = lambda e0, e1, x: np.clip((x - e0) / (e1 - e0), 0, 1) ** 2 * (3 - 2 * np.clip((x - e0) / (e1 - e0), 0, 1))
    keep = np.maximum(smooth(0.55, 0.9, mx) * smooth(0.3, 0.65, sat), smooth(0.85, 1.0, lum))
    out = rgb * (dark + (1 - dark) * keep)
    l2 = (out * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    out = l2 + (out - l2) * 1.2  # darker colors read greyer: give back a little saturation
    shadow = 1 - smooth(0.0, 0.35, lum)  # tint only the dark end toward blue-violet
    out = out * (1 - 0.12 * shadow * np.array([1, 1.2, -0.6]))
    return Image.fromarray((np.concatenate([np.clip(out, 0, 1), alpha], -1) * 255).astype(np.uint8), "RGBA")


def key_out(img):
    """Flat green to transparent, with the green fringe pulled off the edges."""
    a = np.asarray(img.convert("RGBA")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = (g > 150) & (g > r * 1.6) & (g > b * 1.6)
    a[..., 3] = np.where(green, 0, a[..., 3])
    # Despill only along the keyed area (a few px out), so real greens (plants, teal neon) elsewhere survive.
    near = green.copy()
    for _ in range(6):
        grown = near.copy()
        grown[1:] |= near[:-1]; grown[:-1] |= near[1:]
        grown[:, 1:] |= near[:, :-1]; grown[:, :-1] |= near[:, 1:]
        near = grown
    spill = near & (g > np.maximum(r, b))
    a[..., 1] = np.where(spill, np.maximum(r, b), g)  # despill: green never exceeds the other two
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def largest_hole(alpha):
    """Keep only the biggest see-through region (a window); stray keyed pixels elsewhere (bright leaves) go opaque."""
    a = np.asarray(alpha) == 0
    h, w = a.shape
    label = np.zeros((h, w), np.int32)
    sizes = [0]
    for y0, x0 in zip(*np.nonzero(a)):
        if label[y0, x0]:
            continue
        n = len(sizes)
        stack, size = [(y0, x0)], 0
        label[y0, x0] = n
        while stack:
            y, x = stack.pop()
            size += 1
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and a[yy, xx] and not label[yy, xx]:
                    label[yy, xx] = n
                    stack.append((yy, xx))
        sizes.append(size)
    keep = int(np.argmax(sizes)) if len(sizes) > 1 else -1
    return Image.fromarray(np.where(label == keep, 0, 255).astype(np.uint8), "L")


def snap(img, height, colors, width=None, crop=True, gamma=None, opaque=False, key=False, hole=False, sharpen=None):
    img = key_out(img) if key else img.convert("RGBA")
    box = img.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox() if crop else None
    if box:
        img = img.crop(box)
    if width:
        height = max(1, round(img.height * width / img.width))
    w = width or max(1, round(img.width * height / img.height))
    small = img.resize((w, height), Image.Resampling.BOX)
    if sharpen:
        rgb_sharp = small.convert("RGB").filter(ImageFilter.UnsharpMask(radius=1, percent=round(sharpen * 100), threshold=2))
        rgb_sharp.putalpha(small.getchannel("A"))
        small = rgb_sharp
    if gamma:
        small = tone(small, gamma)
    if opaque:
        small.putalpha(255)
    alpha = small.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
    if hole:
        alpha = largest_hole(alpha)
    rgb = small.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out


def _glow(size):
    """Square backdrop: the site's near-black with a soft pink glow behind the head, posterized to a few steps."""
    side = max(size)
    bg = Image.new("RGBA", (side, side))
    px = bg.load()
    for y in range(side):
        for x in range(side):
            d = ((x - side / 2) ** 2 + (y - side * 0.42) ** 2) ** 0.5 / side
            t = max(0.0, 1 - d * 1.6)
            t = round(t * 5) / 5  # banded like a dithered PC-98 gradient
            px[x, y] = (int(10 + 80 * t), int(5 + 20 * t), int(16 + 60 * t), 255)
    return bg


def avatar(img, grid, size):
    """Square bust crop: top of the figure, upscaled with nearest-neighbour, on the site's background color."""
    img = img.convert("RGBA")
    box = img.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox() or (0, 0, img.width, img.height)
    img = img.crop(box)
    side = img.width
    img = img.crop((0, 0, side, min(side, img.height)))
    small = snap(img, grid, 48)
    bg = _glow(small.size)
    bg.alpha_composite(small, ((bg.width - small.width) // 2, bg.height - small.height))
    return bg.convert("RGB").resize((size, size), Image.Resampling.NEAREST)


def main(argv):
    if len(argv) < 2:
        sys.exit(__doc__)
    src, dst = Path(argv[0]), Path(argv[1])
    dst.parent.mkdir(parents=True, exist_ok=True)
    img = Image.open(src)
    flags = [a for a in argv[2:] if a.startswith(("--tone", "--sharpen")) or a in ("--opaque", "--key", "--hole")]
    argv = [a for a in argv if a not in flags]
    gamma = next((float(f.partition("=")[2] or 1.5) for f in flags if f.startswith("--tone")), None)
    sharpen = next((float(f.partition("=")[2] or 0.8) for f in flags if f.startswith("--sharpen")), None)
    opts = {"sharpen": sharpen, "gamma": gamma, "opaque": "--opaque" in flags, "key": "--key" in flags, "hole": "--hole" in flags}
    if "--avatar" in argv:
        rest = [a for a in argv[2:] if a != "--avatar"]
        grid = int(rest[0]) if rest else 96
        size = int(rest[1]) if len(rest) > 1 else 460
        avatar(img, grid, size).save(dst)
    elif "--width" in argv:
        # Scenes: keep the full frame (no crop) so layers stay aligned, snap to a grid this many pixels wide.
        rest = [a for a in argv[2:] if a != "--width"]
        snap(img, 0, int(rest[1]) if len(rest) > 1 else 64, width=int(rest[0]), crop=False, **opts).save(dst, optimize=True)
    else:
        height = int(argv[2]) if len(argv) > 2 else 256
        colors = int(argv[3]) if len(argv) > 3 else 48
        snap(img, height, colors, **opts).save(dst, optimize=True)
    print("saved", dst, Image.open(dst).size)


if __name__ == "__main__":
    main(sys.argv[1:])
