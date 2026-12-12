"""GitHub avatar: the background snapped to a 128 grid, the cut-out character to 256 (2x finer), at 512.

Usage: python avatar2x.py <full.png> <cutout.png> <out.png>
"""
import sys
import numpy as np
from PIL import Image
full, cut, out = sys.argv[1:4]
bg = Image.open(full).convert("RGB")
fig = Image.open(cut).convert("RGBA")
a = np.asarray(fig)[..., 3] > 128
d = np.abs(np.asarray(bg).astype(int) - np.asarray(fig.convert("RGB")).astype(int)).sum(2)
print("figure share %.2f, mean diff inside figure %.1f" % (a.mean(), d[a].mean()))
# background on the 128 grid, the character on the 256 grid (2x finer), both shown at 512
b = bg.resize((128, 128), Image.Resampling.BOX).quantize(96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
b = b.convert("RGBA").resize((512, 512), Image.Resampling.NEAREST)
f = fig.resize((256, 256), Image.Resampling.BOX)
alpha = f.getchannel("A").point(lambda v: 255 if v >= 128 else 0)
f = f.convert("RGB").quantize(128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
f.putalpha(alpha)
f = f.resize((512, 512), Image.Resampling.NEAREST)
b.alpha_composite(f)
b.convert("RGB").save(out)
print("saved", out)
