"""Generate bartender and cocktail art with the OpenAI Images API.

Runs locally by hand, never in CI: it costs money and the output changes on every run.
Needs OPENAI_API_KEY in the environment. Raw results go to tools/art/out/ (not committed).

    python tools/art/generate.py concepts
    python tools/art/generate.py round2..round5   (cheap draft model)
    python tools/art/generate.py pose <ref.png> idle|shake|portrait
    python tools/art/generate.py pixel <ref.png> <name>
    python tools/art/generate.py pixel-batch <ref.png>...
    python tools/art/generate.py scenes [final] [name...]   (street and bar background layers)
    python tools/art/generate.py scenes3 [name...] | scenes3 final <name>=<variant>...   (round 3 street)
    python tools/art/generate.py bar-plate   (the bar wall emptied of its props, for slice.py)
    python tools/art/generate.py arcade [dir...] | arcade mix [dir...] | arcade combo [variant...] | arcade final <draft> [lamp...] | arcade-shelf [light...] | arcade-tune | arcade-belt [variant...] | arcade-settle | arcade-restore | arcade-plant | arcade-cabinet [final <v>] | arcade-plate   (the arcade corner, phase 09)
    python tools/art/generate.py crowd | crowd final <variant>   (the guests' sprite sheet, phase 10, then crowd.py)
    python tools/art/generate.py arcade-juno | arcade-juno turn <v> | arcade-juno raise <v | turn-v>   (Juno drawn into the arcade; crowd.py cuts her)
    python tools/art/generate.py counter | counter-sheet | counter final <v> | counter-sheet final <v> | counter-her [draft v] | counter-blink <v> | flat-menu | flat-card   (phase 13)
    python tools/art/generate.py counter2 refs | counter2 [dir...]   (phase 21: the counter scene again, one draft per framing)
    python tools/art/generate.py counter3 refs | counter3 [name...]   (phase 21: the close-ups' pieces, then closeup.py)
    python tools/art/generate.py glasses | glasses final | glasses-fill   (phase 13, the project glasses)
    python tools/art/generate.py walk-cycle(the passer-by's four walking frames, then slice.py --sheet and crowd.py)
    python tools/art/generate.py bar-sheets [bottles|tools|showpieces...] | bar-sheets final <sheet>=<v>...   (phase 11a sprite sheets, then slice.py --sheet)
    python tools/art/generate.py bottle-labels [band|vintage|etched|crest...]   (the bottles sheet with other label styles)
    python tools/art/generate.py viaduct   (phase 16: the street's viaduct without its train, after train.py ref)
    python tools/art/generate.py explode <scene.png> <objects> <name>   (a scene as a sheet of its objects, then slice.py --sheet)
    python tools/art/generate.py brick  (tileable brick wall for the shelves)
    python tools/art/generate.py relight [railing|street|bar]   (the finals relit for the dark scenes)
    python tools/art/generate.py poses [name...] | poses final <name>=<variant>...   (bar poses, then poses.py)
    python tools/art/generate.py blink [name...]   (the bar poses with closed eyes, for the blink patches)
    python tools/art/generate.py blink-head [name...]   (the same from the served sprites' heads, then poses.py --blink-heads)
    python tools/art/generate.py final <ref.png>   (bar, street and portrait from the chosen character)
    python tools/art/generate.py cocktail <slug> "<description>"

Set OPENAI_IMAGE_MODEL to override the model (default gpt-image-2.6-sunburst, the precision tier that keeps
characters more consistent across edits).
"""
import base64
import json
import os
import sys
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import prompts

API = "https://api.openai.com/v1/images"
MODEL = os.environ.get("OPENAI_IMAGE_MODEL", "gpt-image-2.6-sunburst")
# Cheap settings for exploring ideas; switch to MODEL + "high" for the final art.
DRAFT_MODEL, DRAFT_QUALITY = "gpt-image-2.6-flare", "medium"
ART = Path(__file__).resolve().parent
OUT = ART / "out"


def _key():
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        sys.exit("OPENAI_API_KEY is not set")
    return key


def _post(url, body, content_type):
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Authorization": f"Bearer {_key()}", "Content-Type": content_type})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"{e.code}: {e.read().decode(errors='replace')}")


def _save(result, name):
    OUT.mkdir(parents=True, exist_ok=True)
    paths = []
    for i, item in enumerate(result["data"]):
        path = OUT / (f"{name}.png" if len(result["data"]) == 1 else f"{name}-{i}.png")
        path.write_bytes(base64.b64decode(item["b64_json"]))
        paths.append(path)
        print("saved", path)
    return paths


def generate(prompt, name, size="1024x1536", quality="high", model=None, background="transparent", n=1):
    body = json.dumps({"model": model or MODEL, "prompt": prompt, "size": size, "quality": quality,
                       "background": background, "output_format": "png", "n": n}).encode()
    return _save(_post(f"{API}/generations", body, "application/json"), name)


def edit(refs, prompt, name, size="1024x1536", quality="high", background="transparent", model=None, n=1):
    """Edit call: the first image is the subject, the others are references."""
    boundary = uuid.uuid4().hex
    parts = []
    fields = {"model": model or MODEL, "prompt": prompt, "size": size, "quality": quality,
              "background": background, "output_format": "png", "n": str(n)}
    for k, v in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for ref in refs:
        ref = Path(ref)
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="image[]"; filename="{ref.name}"\r\n'
                     f'Content-Type: image/png\r\n\r\n'.encode() + ref.read_bytes() + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    return _save(_post(f"{API}/edits", b"".join(parts), f"multipart/form-data; boundary={boundary}"), name)


def counter2_refs():
    """The bar as it is now (her in it) and her up close, from the committed art, scaled up without smoothing."""
    from PIL import Image
    art = ART.parent.parent / "public" / "art"
    wall = Image.open(ART / "layers" / "bar-back.png").convert("RGBA")
    her = Image.open(art / "bartender" / "talk.png").convert("RGBA")
    counter = Image.open(art / "bar-counter.png").convert("RGBA")
    # as on the site: 66% of the wall's height, her foot 16% above the bottom, centred at 34.5%
    tall = round(wall.height * 0.66)
    body = her.resize((round(her.width * tall / her.height), tall), Image.Resampling.NEAREST)
    wall.alpha_composite(body, (round(wall.width * 0.345 - body.width / 2), round(wall.height * 0.84) - tall))
    wall.alpha_composite(counter, (0, wall.height - counter.height))
    close = Image.new("RGBA", her.size, (26, 11, 34, 255))
    close.alpha_composite(her)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, img, k in (("ref-bar", wall, 3), ("ref-vesper", close, 3)):
        img.resize((img.width * k, img.height * k), Image.Resampling.NEAREST).convert("RGB").save(OUT / f"{name}.png")
        print("saved", OUT / f"{name}.png")


def counter3_refs():
    """Her leaning, small and to the left on flat green, so a redrawn arm has room to its right and below."""
    from PIL import Image
    from pixelate import key_out
    her = key_out(Image.open(ART / "sheets" / "closeup" / "her-lean.png"))
    her = her.crop(her.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
    tall = 600
    her = her.resize((round(her.width * tall / her.height), tall), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (1536, 1024), (0, 255, 0, 255))
    canvas.alpha_composite(her, (560 - her.width // 2, 660 - tall))
    OUT.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT / "ref-lean-wide.png")
    print("saved", OUT / "ref-lean-wide.png")


def main(argv):
    if not argv:
        sys.exit(__doc__)
    cmd, args = argv[0], argv[1:]
    if cmd == "concepts":
        jobs = {name: f"{prompts.STYLE} {prompts.BARTENDER} {desc}" for name, desc in prompts.CONCEPTS.items()}
        with ThreadPoolExecutor(len(jobs)) as pool:
            list(pool.map(lambda kv: generate(kv[1], f"concept-{kv[0]}"), jobs.items()))
    elif cmd == "round2":
        jobs = {n: f"{prompts.STYLE} {prompts.CHARACTER} {d}" for n, d in prompts.ROUND2.items()}
        with ThreadPoolExecutor(len(jobs)) as pool:
            list(pool.map(lambda kv: generate(kv[1], f"r2-{kv[0]}", quality=DRAFT_QUALITY, model=DRAFT_MODEL),
                          jobs.items()))
    elif cmd == "round3":
        jobs = {f"{h}-{o}": f"{prompts.STYLE} {hair} {prompts.FEATURES} {outfit}"
                for h, hair in prompts.HAIR.items() for o, outfit in prompts.OUTFIT.items()}
        with ThreadPoolExecutor(len(jobs)) as pool:
            list(pool.map(lambda kv: generate(kv[1], f"r3-{kv[0]}", quality=DRAFT_QUALITY, model=DRAFT_MODEL),
                          jobs.items()))
    elif cmd == "round4":
        jobs = {f"{h}-{o}": f"{prompts.STYLE} {hair} {prompts.FEATURES4} {outfit}"
                for h, hair in prompts.HAIR4.items() for o, outfit in prompts.OUTFIT4.items()}
        with ThreadPoolExecutor(len(jobs)) as pool:
            list(pool.map(lambda kv: generate(kv[1], f"r4-{kv[0]}", quality=DRAFT_QUALITY, model=DRAFT_MODEL),
                          jobs.items()))
    elif cmd == "round5":
        jobs = {n: f"{prompts.PIXEL_STYLE} {prompts.STRICT} {d}" for n, d in prompts.ROUND5.items()}
        with ThreadPoolExecutor(len(jobs)) as pool:
            list(pool.map(lambda kv: generate(kv[1], f"r5-{kv[0]}", quality=DRAFT_QUALITY, model=DRAFT_MODEL),
                          jobs.items()))
    elif cmd == "final":
        ref = args[0]
        sizes = {"portrait": "1024x1024"}
        with ThreadPoolExecutor(len(prompts.FINAL)) as pool:
            list(pool.map(lambda kv: edit([ref], f"{prompts.PIXEL_STYLE} {prompts.SAME} {kv[1]}", f"final-{kv[0]}",
                                          size=sizes.get(kv[0], "1024x1536")), prompts.FINAL.items()))
    elif cmd == "scenes":
        # Drafts by default; "scenes final <name>..." renders the chosen ones with the precision model.
        # The final pass edits the chosen draft, so the composition the user approved stays.
        final = args[:1] == ["final"]
        names = (args[1:] if final else args) or list(prompts.SCENES)
        big = {"1536x512": "2304x768"}
        def one(name):
            size, desc = prompts.SCENES[name]
            if final:
                edit([OUT / f"draft-{name}.png"], f"{prompts.SCENE_STYLE} {desc}{prompts.KEEP_LAYOUT}", f"scene-{name}",
                     size=big.get(size, size))
            else:
                generate(f"{prompts.SCENE_STYLE} {desc}", f"draft-{name}", size=size, quality=DRAFT_QUALITY,
                         model=DRAFT_MODEL)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(one, names))
    elif cmd == "scenes3":
        # Round 3 street, three parallax layers. Drafts: two variants each (draft3-<name>-0/1).
        # "scenes3 final <name>=<variant>..." redraws the chosen variant with the precision model.
        final = args[:1] == ["final"]
        picks = args[1:] if final else (args or list(prompts.STREET3))
        def one(pick):
            name, _, variant = pick.partition("=")
            size, bg, desc = prompts.STREET3[name]
            keep = ""
            if bg == "key":  # drawn opaque on flat green, keyed out by pixelate.py --key
                bg, keep = "opaque", " Keep the flat solid pure green #00FF00 chroma key areas exactly flat green."
            if final:
                edit([OUT / f"draft3-{name}-{variant or 0}.png"], f"{prompts.STREET3_STYLE} {desc}{prompts.STREET3_FINAL}{keep}",
                     f"scene3-{name}", size="2304x768", background=bg)
            else:
                generate(f"{prompts.STREET3_STYLE} {desc}", f"draft3-{name}", size=size, quality=DRAFT_QUALITY,
                         model=DRAFT_MODEL, background=bg, n=2)
        with ThreadPoolExecutor(len(picks)) as pool:
            list(pool.map(one, picks))
    elif cmd == "relight":
        # Round 4: the chosen poses relit for the dark scenes, finer pixels. Subject: the current finals.
        names = args or list(prompts.RELIGHT)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / f"final-{n}.png"], prompts.RELIGHT_BASE + prompts.RELIGHT[n] + prompts.RELIGHT_ISOLATE,
                                         f"relit-{n}"), names))
    elif cmd == "bar2":
        # Round 5 bar wall. Drafts: draft-bar2-0/1. "bar2 final <variant>" redraws the chosen one (scene-bar2.png).
        if args[:1] == ["final"]:
            edit([OUT / f"draft-bar2-{args[1] if len(args) > 1 else 0}.png"], prompts.BAR2 + prompts.BAR2_FINAL + prompts.BAR2_COZY,
                 "scene-bar2", size="1536x1024", background="opaque")
        else:
            generate(prompts.BAR2, "draft-bar2", size="1536x1024", quality=DRAFT_QUALITY, model=DRAFT_MODEL,
                     background="opaque", n=2)
    elif cmd == "bar2-cat":
        edit([OUT / "scene-bar2.png"], prompts.BAR2_CAT, "scene-bar2-cat", size="1536x1024", background="opaque")
    elif cmd == "bar2-recolor":
        edit([OUT / "scene-bar2-cat.png", OUT / "scene-bar-back.png"], prompts.BAR2_RECOLOR, "scene-bar2-violet",
             size="1536x1024", background="opaque")
    elif cmd == "bar-plate":
        # The empty room under the bar's props (scene-bar-plate.png), from the source of bar-back.png.
        edit([OUT / "scene-bar2-violet.png"], prompts.BAR_PLATE, "scene-bar-plate", size="1536x1024",
             background="opaque")
    elif cmd == "arcade":
        # Phase 09: the arcade corner, the bar wall as style reference. Drafts: draft-arcade-<dir>.png, one per
        # direction in prompts.ARCADE_DIRS. "arcade final <dir>" redraws the chosen one (scene-arcade.png).
        ref = OUT / "scene-bar2-violet.png"
        if args[:1] == ["final"]:
            # a direction ("corner") or a round 2 mix draft ("mix-platform-1")
            name = args[1]
            room = name.removeprefix("mix-").rsplit("-", 1)[0] if name.startswith("mix-") else name
            if name.startswith("combo-"):
                text = prompts.ARCADE_COMBO + prompts.ARCADE_COMBO_VARIANTS[name.removeprefix("combo-").rsplit("-", 1)[0]]
            elif name.startswith("mix-"):
                text = prompts.ARCADE_MIX + prompts.ARCADE_MIX_ROOMS[room]
            else:
                text = prompts.ARCADE_DIRS[name]
            # optional lamp variants (prompts.ARCADE_LAMP): one final per name, scene-arcade-<lamp>.png
            lamps = args[2:]
            def one(lamp):
                fix = prompts.ARCADE_FINAL_FIX + prompts.ARCADE_LAMP[lamp] if lamp else ""
                edit([OUT / f"draft-arcade-{name}.png", ref], prompts.ARCADE + text + prompts.ARCADE_FINAL + fix,
                     f"scene-arcade-{lamp}" if lamp else "scene-arcade", size="1536x1024", background="opaque")
            with ThreadPoolExecutor(max(1, len(lamps))) as pool:
                list(pool.map(one, lamps or [None]))
        elif args[:1] == ["combo"]:
            # round 3: draft-arcade-combo-<variant>-0/1, one room from three round 2 drafts
            refs = [OUT / f"draft-arcade-mix-{n}-0.png" for n in ("platform", "shadows", "rain-window")] + [ref]
            names = args[1:] or list(prompts.ARCADE_COMBO_VARIANTS)
            with ThreadPoolExecutor(len(names)) as pool:
                list(pool.map(lambda n: edit(refs, prompts.ARCADE + prompts.ARCADE_COMBO + prompts.ARCADE_COMBO_VARIANTS[n],
                                             f"draft-arcade-combo-{n}", size="1536x1024", quality=DRAFT_QUALITY,
                                             model=DRAFT_MODEL, background="opaque", n=2), names))
        elif args[:1] == ["mix"]:
            # round 2: draft-arcade-mix-<room>-0/1, a room draft with the arch and mood of draft-arcade-corner
            names = args[1:] or list(prompts.ARCADE_MIX_ROOMS)
            with ThreadPoolExecutor(len(names)) as pool:
                list(pool.map(lambda n: edit([OUT / f"draft-arcade-{n}.png", OUT / "draft-arcade-corner.png", ref],
                                             prompts.ARCADE + prompts.ARCADE_MIX + prompts.ARCADE_MIX_ROOMS[n],
                                             f"draft-arcade-mix-{n}", size="1536x1024", quality=DRAFT_QUALITY,
                                             model=DRAFT_MODEL, background="opaque", n=2), names))
        else:
            names = args or list(prompts.ARCADE_DIRS)
            with ThreadPoolExecutor(len(names)) as pool:
                list(pool.map(lambda n: edit([ref], prompts.ARCADE + prompts.ARCADE_DIRS[n], f"draft-arcade-{n}",
                                             size="1536x1024", quality=DRAFT_QUALITY, model=DRAFT_MODEL,
                                             background="opaque"), names))
    elif cmd == "counter2":
        # Phase 21: the counter scene again, one cheap draft per framing (draft-counter2-<dir>.png).
        if args[:1] == ["refs"]:
            return counter2_refs()
        refs = [OUT / "ref-bar.png", OUT / "ref-vesper.png"]
        names = args or list(prompts.COUNTER2_DIRS)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit(refs, prompts.COUNTER2 + prompts.COUNTER2_DIRS[n], f"draft-counter2-{n}",
                                         size="1536x1024", quality=DRAFT_QUALITY, model=DRAFT_MODEL,
                                         background="opaque"), names))
    elif cmd == "counter3":
        # Phase 21: the close-ups' pieces on flat green (draft-counter3-<name>.png).
        if args[:1] == ["refs"]:
            return counter3_refs()

        def one(n):
            refs, prompt, size = prompts.COUNTER3[n]
            final = n.endswith("-final")
            twice = n in ("her-take", "her-slide-near", "her-slide-far", "menu-spread", "menu-closed", "menu-clipboard", "tray") or n.startswith("her-shots-")
            edit([OUT / r for r in refs], prompt, f"draft-counter3-{n}", size=size,
                 quality="high" if final else DRAFT_QUALITY, model=MODEL if final else DRAFT_MODEL,
                 background="opaque", n=2 if final or twice else 1)
        names = args or list(prompts.COUNTER3)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(one, names))
    elif cmd == "arcade-shelf":
        # the full-width recess over the sofa: scene-arcade-shelf-<light>.png, edits of scene-arcade-niche.png
        names = args or list(prompts.ARCADE_SHELF_LIGHT)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / "scene-arcade-niche.png"], prompts.ARCADE_SHELF + prompts.ARCADE_SHELF_LIGHT[n],
                                         f"scene-arcade-shelf-{n}", size="1536x1024", background="opaque"), names))
    elif cmd == "arcade-tune":
        # the chosen recess, dimmer and with drinks: scene-arcade-tuned-0/1.png
        edit([OUT / "scene-arcade-shelf-strip.png"], prompts.ARCADE_SHELF_TUNE, "scene-arcade-tuned", size="1536x1024",
             background="opaque", n=2)
    elif cmd == "arcade-belt":
        # belt lights and fewer cabinets: scene-arcade-belt-<variant>.png, edits of scene-arcade-tuned-1.png
        names = args or list(prompts.ARCADE_BELT_VARIANTS)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / "scene-arcade-tuned-1.png"], prompts.ARCADE_BELT + prompts.ARCADE_BELT_VARIANTS[n],
                                         f"scene-arcade-belt-{n}", size="1536x1024", background="opaque"), names))
    elif cmd == "arcade-settle":
        # the chosen room: scene-arcade-settled-0/1.png (two-cab-niche's layout with tuned-1's recess light)
        edit([OUT / "scene-arcade-belt-two-cab-niche.png", OUT / "scene-arcade-tuned-1.png"], prompts.ARCADE_SETTLE,
             "scene-arcade-settled", size="1536x1024", background="opaque", n=2)
    elif cmd == "arcade-restore":
        # clean furniture and styled cabinets: scene-arcade-restored-0/1.png, an edit of scene-arcade-settled-0.png
        edit([OUT / "scene-arcade-settled-0.png", OUT / "draft-arcade-mix-platform-0.png",
              OUT / "draft-arcade-mix-rain-window-0.png"], prompts.ARCADE_RESTORE, "scene-arcade-restored",
             size="1536x1024", background="opaque", n=2)
    elif cmd == "arcade-plant":
        # a plant in the empty corner: scene-arcade-plant-0/1.png, an edit of scene-arcade-restored-1.png
        edit([OUT / "scene-arcade-restored-1.png"], prompts.ARCADE_PLANT, "scene-arcade-plant", size="1536x1024",
             background="opaque", n=2)
    elif cmd == "arcade-cabinet":
        # the Memory Leak cabinet up close: drafts draft-arcade-cabinet-0/1, "arcade-cabinet final <v>" the final
        ref = OUT / "scene-arcade.png"
        if args[:1] == ["final"]:
            edit([OUT / f"draft-arcade-cabinet-{args[1] if len(args) > 1 else 0}.png", ref],
                 prompts.ARCADE_CABINET + prompts.ARCADE_CABINET_FINAL, "scene-arcade-cabinet", size="1024x1536",
                 background="opaque")
        else:
            edit([ref], prompts.ARCADE_CABINET, "draft-arcade-cabinet", size="1024x1536", quality=DRAFT_QUALITY,
                 model=DRAFT_MODEL, background="opaque", n=2)
    elif cmd == "arcade-plate":
        # the arcade emptied of its props (scene-arcade-plate.png), for slice.py
        edit([OUT / "scene-arcade.png"], prompts.ARCADE_PLATE, "scene-arcade-plate", size="1536x1024",
             background="opaque")
    elif cmd == "crowd":
        # The guests' sprite sheet on flat green (phase 10), the arcade as the style reference and a guest's dim face
        # (crowd-face-ref.png, cut from an earlier draft) as the face reference: drafts
        # draft-crowd-0/1, "crowd final <v>" redraws the chosen one (crowd.png); then slice.py --sheet and crowd.py.
        ref, face = OUT / "scene-arcade.png", OUT / "crowd-face-ref.png"
        if args[:1] == ["final"]:
            edit([OUT / f"draft-crowd-{args[1] if len(args) > 1 else 0}.png", ref, face], prompts.CROWD + prompts.CROWD_FINAL,
                 "crowd", size="1536x1024", background="opaque")
        else:
            edit([ref, face], prompts.CROWD, "draft-crowd", size="1536x1024", quality=DRAFT_QUALITY, model=DRAFT_MODEL,
                 background="opaque", n=2)
    elif cmd == "arcade-juno":
        # Juno sitting in the arcade itself (scene-arcade-juno-0/1.png), her crowd sprite as the reference; then
        # "arcade-juno raise <v>" sips from the chosen one (scene-arcade-juno-raise.png).
        if args[:1] == ["turn"]:
            # turned toward the table: scene-arcade-juno-turn-0/1.png, an edit of the chosen render
            edit([OUT / f"scene-arcade-juno-{args[1] if len(args) > 1 else 1}.png"], prompts.ARCADE_JUNO_TURN,
                 "scene-arcade-juno-turn", size="1536x1024", background="opaque", n=2)
        elif args[:1] == ["raise"]:
            edit([OUT / f"scene-arcade-juno-{args[1] if len(args) > 1 else 0}.png"], prompts.ARCADE_JUNO_RAISE,
                 "scene-arcade-juno-raise", size="1536x1024", background="opaque")
        else:
            edit([OUT / "scene-arcade.png", OUT / "crowd" / "crowd-3.png"], prompts.ARCADE_JUNO, "scene-arcade-juno",
                 size="1536x1024", background="opaque", n=2)
    elif cmd == "bar-sheets":
        # Phase 11a, round 2: the skill bottles, the bar tools and the showpiece cocktails as sprite sheets on flat
        # green, the counter bottles (counter-bottles-ref.png) and the bar (scene-bar2-violet.png) as style references.
        # "bar-sheets [bottles|tools|showpieces...]" makes two drafts each (draft-<sheet>-0/1.png);
        # "bar-sheets final <sheet>=<v>..." redraws the picks (<sheet>.png). Then slice.py --sheet.
        refs = [ART / "sheets" / "counter-bottles-ref.png", OUT / "scene-bar2-violet.png"]
        sheets = {"bottles": prompts.BOTTLES_SHEET, "tools": prompts.TOOLS_SHEET, "showpieces": prompts.SHOWPIECES_SHEET}
        if args[:1] == ["final"]:
            # a bottles draft from "bottle-labels" (bottles=vintage...) keeps its label style in the final
            def prompt(name, v):
                if name == "bottles" and v in prompts.BOTTLES_LABELS:
                    return sheets[name].replace(prompts.BOTTLES_LABEL, prompts.BOTTLES_LABELS[v])
                return sheets[name]
            jobs = [(name, v) for name, v in (a.split("=") for a in args[1:])]
            with ThreadPoolExecutor() as pool:
                list(pool.map(lambda j: edit(refs + [OUT / f"draft-{j[0]}-{j[1]}.png"], prompt(*j) + prompts.BAR_SHEET_FINAL,
                                             j[0], size="1536x1024", background="opaque"), jobs))
        else:
            with ThreadPoolExecutor() as pool:
                list(pool.map(lambda name: edit(refs, sheets[name], f"draft-{name}", size="1536x1024",
                                                quality=DRAFT_QUALITY, model=DRAFT_MODEL, background="opaque", n=2),
                              args or list(sheets)))
    elif cmd == "bottle-labels":
        # The bottles sheet in other label styles (draft-bottles-<style>.png), one cheap draft each:
        # "bottle-labels [band|vintage|etched|crest...]".
        refs = [ART / "sheets" / "counter-bottles-ref.png", OUT / "scene-bar2-violet.png"]
        styles = args or list(prompts.BOTTLES_LABELS)
        with ThreadPoolExecutor() as pool:
            list(pool.map(lambda st: edit(refs, prompts.BOTTLES_SHEET.replace(prompts.BOTTLES_LABEL,
                                                                              prompts.BOTTLES_LABELS[st]),
                                          f"draft-bottles-{st}", size="1536x1024", quality=DRAFT_QUALITY,
                                          model=DRAFT_MODEL, background="opaque"), styles))
    elif cmd in ("counter", "counter-sheet"):
        # Phase 13: the counter view and the things on it. "counter" / "counter-sheet" make two drafts each
        # (draft-counter-0/1.png); "... final <v>" redraws the pick (scene-counter.png, counter-sheet.png).
        sheet = cmd == "counter-sheet"
        refs = ([ART / "sheets" / "showpieces.png", ART / "sheets" / "tools.png"] if sheet
                else [OUT / "scene-bar2-violet.png"])
        prompt = prompts.COUNTER_SHEET if sheet else prompts.COUNTER
        if args[:1] == ["final"]:
            draft = OUT / f"draft-{cmd}-{args[1]}.png"
            if sheet:
                edit(refs + [draft], prompt + prompts.COUNTER_SHEET_FINAL, "counter-sheet", size="1536x1024",
                     background="opaque")
            else:
                edit([draft] + refs, prompt + prompts.COUNTER_FINAL, "scene-counter", size="1536x1024",
                     background="opaque")
        else:
            edit(refs, prompt, f"draft-{cmd}", size="1536x1024", quality=DRAFT_QUALITY, model=DRAFT_MODEL,
                 background="opaque", n=2)
    elif cmd in ("glasses", "glasses-fill"):
        # The project glasses: "glasses" drafts the sheet (draft-glasses.png), "glasses final" redraws it
        # (glasses.png), "glasses-fill" fills every glass with one liquid (glasses-fill.png), the liquid masks.
        ref = ART / "sheets" / "showpieces.png"
        if cmd == "glasses-fill":
            edit([OUT / "glasses.png"], prompts.GLASSES_FILL, "glasses-fill", size="1536x1024", background="opaque")
        elif args[:1] == ["final"]:
            edit([ref, OUT / "draft-glasses.png"], prompts.GLASSES_SHEET + prompts.GLASSES_SHEET_FINAL, "glasses",
                 size="1536x1024", background="opaque")
        else:
            edit([ref], prompts.GLASSES_SHEET, "draft-glasses", size="1536x1024", quality=DRAFT_QUALITY,
                 model=DRAFT_MODEL, background="opaque")
    elif cmd == "counter-her":
        # Vesper drawn into the chosen counter view, forearms on the counter (counter-her-0/1.png).
        # "counter-her <v>" tries it cheaply on a draft view (draft-counter-her-<v>.png).
        if args:
            edit([OUT / f"draft-counter-{args[0]}.png", OUT / "relit-bar.png"], prompts.COUNTER_HER,
                 f"draft-counter-her-{args[0]}", size="1536x1024", quality=DRAFT_QUALITY, model=DRAFT_MODEL,
                 background="opaque")
        else:
            edit([OUT / "scene-counter.png", OUT / "relit-bar.png"], prompts.COUNTER_HER, "counter-her",
                 size="1536x1024", background="opaque", n=2)
    elif cmd in ("flat-menu", "flat-card"):
        # The open booklet and a blank card seen from straight above (flat-menu.png, flat-card.png).
        prompt = prompts.FLAT_MENU if cmd == "flat-menu" else prompts.FLAT_CARD
        edit([ART / "sheets" / "counter-sheet.png"], prompt, cmd, size="1536x1024", background="opaque")
    elif cmd == "counter-blink":
        # The chosen counter-her with her eyes closed (counter-blink.png); counter.py cuts the eyes out.
        prompt = prompts.BLINK.replace("Transparent background, no text.", "Keep the background as it is, no text.")
        edit([OUT / f"counter-her-{args[0]}.png"], prompt, "counter-blink", size="1536x1024", background="opaque")
    elif cmd == "walk-cycle":
        # The passer-by in four frames (walk-cycle-0/1.png), the crowd sheet's two steps as references.
        edit([OUT / "crowd" / "crowd-5.png", OUT / "crowd" / "crowd-6.png"], prompts.WALK_CYCLE, "walk-cycle",
             size="1536x1024", background="opaque", n=2)
    elif cmd == "viaduct":
        # Phase 16: the viaduct of street-mid.png without its train (out/viaduct-empty-<i>.png), from the crop
        # train.py ref writes; train.py plate puts it under the train.
        # "viaduct [PROMPT_NAME]": VIADUCT_EMPTY2 asks for no haze where the train was (out/viaduct-empty2-<i>.png)
        prompt = args[0] if args else "VIADUCT_EMPTY"
        name = "viaduct-empty" + prompt.removeprefix("VIADUCT_EMPTY")
        edit([OUT / "street-mid-crop.png"], getattr(prompts, prompt), name, size="2304x768", background="opaque", n=2)
    elif cmd == "explode":
        # The scene-sprites rule: a finished scene as a sheet of its objects on flat green (out/<name>.png), objects
        # from prompts (e.g. ARCADE_OBJECTS); cut it with slice.py --sheet.
        scene, objects, name = args[0], getattr(prompts, args[1]), args[2]
        edit([Path(scene)], prompts.SCENE_EXPLODE + objects, name, size="1536x1024", background="opaque")
    elif cmd == "poses":
        # Bar poses for the pose state machine (roadmap phase 06), the relit bar pose as the character reference.
        # Drafts: draft-pose-<name>-0/1. "poses final <name>=<variant>..." redraws the chosen draft (pose-<name>.png).
        ref = OUT / "relit-bar.png"
        if args[:1] == ["final"]:
            def one(pick):
                name, _, variant = pick.partition("=")
                edit([OUT / f"draft-pose-{name}-{variant or 0}.png", ref],
                     prompts.POSE_BASE + prompts.POSES2[name] + prompts.POSE_FINAL + prompts.RELIGHT_ISOLATE,
                     f"pose-{name}")
            picks = args[1:]
        else:
            def one(name):
                edit([ref], prompts.POSE_BASE + prompts.POSES2[name] + prompts.RELIGHT_ISOLATE, f"draft-pose-{name}",
                     model=DRAFT_MODEL, quality=DRAFT_QUALITY, n=2)
            picks = args or list(prompts.POSES2)
        with ThreadPoolExecutor(len(picks)) as pool:
            list(pool.map(one, picks))
    elif cmd == "blink":
        # Each bar pose with the eyes closed (blink-<name>.png); poses.py cuts the eyes out for the blink patch.
        src = {"pour": "relit-bar.png"}
        names = args or ["pour", "idle", "talk", "serve", "reach"]
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / src.get(n, f"pose-{n}.png")], prompts.BLINK, f"blink-{n}"), names))
    elif cmd == "blink-head":
        # The served sprite's head with the eyes closed (blink-head-<name>-<v>.png), for when the pose's source is gone.
        from poses import head_crop
        manifest = json.loads((ART / "poses.json").read_text(encoding="utf-8"))
        names = args or [n for n, e in manifest.items() if e.get("blink")]
        for n in names:
            head_crop(n, manifest[n]).save(OUT / f"blink-head-src-{n}.png")
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / f"blink-head-src-{n}.png"], prompts.BLINK_HEAD, f"blink-head-{n}",
                                         size="1024x1024", background="opaque", n=2), names))
    elif cmd == "avatar":
        # GitHub avatar variants (avatar-<name>.png), the relit bar pose as the character reference.
        names = args or list(prompts.AVATAR)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / "relit-bar.png"], prompts.AVATAR_BASE + prompts.AVATAR[n], f"avatar-{n}",
                                         size="1024x1024", background="opaque"), names))
    elif cmd == "avatar-cutout":
        # the avatar's character alone (avatar-<name>-cut.png), for the 2x composite
        names = args or list(prompts.AVATAR)
        with ThreadPoolExecutor(len(names)) as pool:
            list(pool.map(lambda n: edit([OUT / f"avatar-{n}.png"], prompts.AVATAR_CUTOUT, f"avatar-{n}-cut",
                                         size="1024x1024", background="transparent"), names))
    elif cmd == "brick":
        generate(prompts.BRICK, "brick", size="1024x1024", background="opaque")
    elif cmd == "railing":
        edit([args[0]], f"{prompts.PIXEL_STYLE} {prompts.RAILING}", "final-railing")
    elif cmd == "pixel-batch":
        # Final quality: every given draft redrawn as pixel art with the precision model.
        with ThreadPoolExecutor(len(args)) as pool:
            list(pool.map(lambda ref: edit([ref], prompts.PIXEL, f"pixel-{Path(ref).stem}"), args))
    elif cmd == "pose":
        ref, pose = args
        edit([ref], f"{prompts.STYLE} {prompts.POSES[pose]}", f"pose-{pose}",
             size="1024x1024" if pose == "portrait" else "1024x1536")
    elif cmd == "pixel":
        ref, name = args
        edit([ref], prompts.PIXEL, f"pixel-{name}", size="1024x1024" if "portrait" in name else "1024x1536")
    elif cmd == "cocktail":
        slug, desc = args
        generate(prompts.COCKTAIL.format(desc=desc), f"cocktail-{slug}", size="1024x1024")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
