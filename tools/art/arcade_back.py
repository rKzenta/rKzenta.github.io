"""The arcade's layer sources from its renders, on the 1024x682 grid (roadmap phase 17).

    python tools/art/arcade_back.py

Pixelates `out/scene-arcade.png` (the room) and `out/scene-arcade-plate.png` (the same room emptied of its props) into
`layers/arcade-back.png` and `layers/arcade-plate-ai.png`, sharpened as the manifest says, and takes the stool by the
drink rail out of the room (`layers/arcade-stool.png` marks its pixels: Tam brings his own). Then `slice.py` with
`layers/arcade.json`, and `crowd.py` for Juno.
"""
import json
from pathlib import Path

from PIL import Image

from pixelate import snap

HERE = Path(__file__).resolve().parent
LAYERS = HERE / "layers"
SIZE = (1024, 682)


def main():
    sharpen = json.loads((LAYERS / "arcade.json").read_text(encoding="utf-8")).get("sharpen")
    back, plate = (
        snap(Image.open(HERE / "out" / f"{name}.png"), None, 256, width=SIZE[0], opaque=True, sharpen=sharpen)
        .crop((0, 0, *SIZE))  # the render is 3:2, the wall a row short of it
        for name in ("scene-arcade", "scene-arcade-plate")
    )
    back.paste(plate, (0, 0), Image.open(LAYERS / "arcade-stool.png").convert("L"))
    for img, name in ((back, "arcade-back"), (plate, "arcade-plate-ai")):
        img.save(LAYERS / f"{name}.png", optimize=True)
        print("saved", LAYERS / f"{name}.png", img.size)


if __name__ == "__main__":
    main()
