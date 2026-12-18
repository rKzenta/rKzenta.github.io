"""Prompts for the bartender and cocktail art.

The bartender is an original character for this site. Keep it clearly distinct from any existing game character:
no purple twin-tails, no red tie on a navy vest.
"""

STYLE = (
    "Anime-style character illustration, clean line art, cel shading, rim light in hot pink (#ff5fb8) and lilac "
    "(#c084fc), deep violet-black shadows (#0a0510). Mood: a quiet cyberpunk dive bar late at night, rain outside. "
    "Three-quarter view, plain transparent background, no text, no logo, no watermark."
)

# Shared by every concept so the four only differ in the character itself.
BARTENDER = (
    "A bartender standing behind a bar, holding a cocktail shaker or polishing a glass. "
    "Calm, slightly tired, friendly half-smile. Expressive eyes with pink highlights."
)

CONCEPTS = {
    "a-silver-bob": (
        "Young woman with a silver-white chin-length bob, one hot-pink streak, small black cat-ear headphones around "
        "the neck. Outfit: black turtleneck under a lilac double-breasted waistcoat, thin pink choker, rolled sleeves, "
        "a dark bar apron. A small neon cocktail pin on the waistcoat."
    ),
    "a-black-ponytail": (
        "Young woman with long black hair with hot-pink inner color, tied in a single low ponytail, short side bangs, "
        "small silver earrings. Outfit: oversized cropped dark bomber jacket with a pink inner lining worn open over "
        "a white shirt, loose black ribbon bow instead of a tie, fingerless gloves."
    ),
    "a-pink-wolfcut": (
        "Young woman with a messy pastel-pink wolf cut, a black hair clip shaped like a cocktail glass, a bandage on "
        "one cheek. Outfit: sleeveless black high-collar top, long violet bartender apron, a holographic arm band, "
        "a thin chain necklace with a tiny bottle charm."
    ),
    "a-lilac-androgynous": (
        "Androgynous young bartender with short lilac hair swept to one side, half-lidded eyes, a small beauty mark. "
        "Outfit: charcoal grey vest over a black shirt, a hot-pink bolo tie, sleeve garters, a cyberpunk ear cuff "
        "with a faint pink LED."
    ),
}

# Pose prompts used with the chosen concept as reference image.
POSES = {
    "idle": (
        "Same character as in the reference image, same face, hair, colors and outfit. Do not redesign the character. "
        "Standing behind a bar counter, seen from the waist up, idle pose, hands resting on the counter, looking at "
        "the viewer. Transparent background, nothing in front of the counter line."
    ),
    "shake": (
        "Same character as in the reference image, same face, hair, colors and outfit. Do not redesign the character. "
        "Shaking a cocktail shaker over the shoulder with both hands, eyes closed, a confident smile, waist up. "
        "Transparent background."
    ),
    "portrait": (
        "Same character as in the reference image, same face, hair, colors and outfit. Do not redesign the character. "
        "Bust portrait, head and shoulders, centered, looking at the viewer with a small smile, soft neon rim light. "
        "Transparent background."
    ),
}

PIXEL = (
    "Redraw the character from the reference image as detailed anime pixel art in the style of late-80s Japanese "
    "PC-98 visual novels and modern cyberpunk pixel-art games: a visible pixel grid, hard pixel edges, no "
    "anti-aliasing, no soft gradients, ordered dithering for shading, a limited palette of about 32 colors (deep "
    "violet, magenta, hot pink, lilac, warm skin tones, near-black), crisp dark outlines, neon rim light. "
    "Keep exactly the same face, hair, outfit, accessories and pose. Do not redesign the character. "
    "Transparent background, no text."
)

COCKTAIL = (
    "A single cocktail in crisp 16-bit pixel art, centered, seen from the front, glowing softly in neon light, "
    "hard pixel edges, no anti-aliasing, limited palette, transparent background, no text. The drink: {desc}"
)

# Round 2: one character merging concepts A (hair), C (clip and pendant) and D (headphones, waistcoat),
# in bar and street outfits for the scroll story (street outside, then behind the counter).
CHARACTER = (
    "The same young woman in every image: long straight black hair with hot-pink inner color, gathered in a low "
    "loose ponytail with a few strands falling over the face, side-swept bangs, pink eyes, a small beauty mark under "
    "the left eye, a small black hair clip shaped like a martini glass, a thin chain necklace with a tiny glowing "
    "bottle charm, small black headphones with cat-ear shapes resting around the neck."
)

ROUND2 = {
    "bar-waistcoat": "Behind a bar counter polishing a coupe glass. Outfit: lilac double-breasted waistcoat over a "
                     "black turtleneck, thin pink choker, rolled sleeves, dark bar apron.",
    "bar-ribbon": "Behind a bar counter holding a cocktail shaker. Outfit: white shirt, loose black ribbon bow, dark "
                  "violet waistcoat with hot-pink piping, black sleeve garters, fingerless gloves.",
    "bar-cigarette": "Leaning on a bar counter with a bored half-lidded look, an unlit cigarette between the lips. "
                     "Outfit: black shirt with rolled sleeves, charcoal waistcoat, hot-pink bolo tie.",
    "street-furcoat": "Standing outside in the rain at night, full body, hands in pockets, wind in the hair. Outfit: "
                      "long dark plum coat with a big white faux-fur collar over the bar outfit, black boots.",
    "street-bomber": "Standing outside at night, full body, holding a transparent umbrella, looking back over the "
                     "shoulder. Outfit: oversized black bomber jacket with a fur-lined hood down and hot-pink lining, "
                     "black skirt, tights, chunky boots.",
    "street-raincoat": "Walking in the rain at night, full body, one hand raised to shield the eyes. Outfit: a "
                       "translucent clear raincoat with neon reflections over a lilac waistcoat, black trousers, boots.",
}

# Round 3: outfits 1 (waistcoat) and 4 (fur coat) from round 2, no headphones (a professional bartender),
# purple hair in two cuts. No twin-tails and no red tie, so she stays her own character.
FEATURES = (
    "pink-violet eyes, a small beauty mark under the left eye, a small black hair clip shaped like a martini glass, "
    "a thin chain necklace with a tiny glowing bottle charm. No headphones, no earphones."
)
HAIR = {
    "loose": "Young woman with very long straight dark purple hair worn loose down to the waist, soft straight bangs "
             "across the forehead, a few long side strands framing the face.",
    "ponytail": "Young woman with long dark purple hair with a subtle hot-pink inner color, tied in a single low loose "
                "ponytail over one shoulder, side-swept bangs.",
}
OUTFIT = {
    "bar": "Behind a bar counter polishing a coupe glass, waist up, calm professional look. Outfit: lilac "
           "double-breasted waistcoat over a black turtleneck, thin pink choker, rolled sleeves, dark bar apron.",
    "street": "Standing outside in the rain at night, full body, hands in the pockets, wind in the hair. Outfit: "
              "long dark plum coat with a big white faux-fur collar, open over the lilac waistcoat and black "
              "turtleneck, black skirt, tights, black boots.",
}

# Round 4: the low ponytail from round 3 with touches the user liked in Kafka (Honkai: Star Rail):
# wine-purple hair, tinted glasses pushed up on the head, a confident smirk, a coat over the shoulders.
# Only the mood is borrowed; the outfit and accessories stay her own.
FEATURES4 = (
    "pink-violet eyes, a confident knowing smirk, a small beauty mark under the left eye, round purple-tinted "
    "sunglasses pushed up on top of the head, a small black hair clip shaped like a martini glass, a thin chain "
    "necklace with a tiny glowing bottle charm. No headphones."
)
HAIR4 = {
    "wine": "Elegant young woman with long layered wine-magenta purple hair tied in a low loose ponytail over one "
            "shoulder, long layered bangs falling between the eyes.",
    "violet": "Elegant young woman with long dark violet hair with a subtle hot-pink inner color, tied in a low loose "
              "ponytail over one shoulder, side-swept bangs.",
}
OUTFIT4 = {
    "bar": "Behind a bar counter polishing a coupe glass, waist up. Outfit: white high-collar shirt under a lilac "
           "double-breasted waistcoat, black leather gloves, thin pink ribbon at the collar, dark bar apron.",
    "street": "Standing outside in the rain at night, full body, one hand in a pocket. Outfit: long dark plum coat "
              "with a big white faux-fur collar worn draped over the shoulders like a cape, over the lilac waistcoat "
              "and white high-collar shirt, black gloves, black skirt, tights, black boots.",
}

# Round 5: stricter, professional bartender (reference: a real bartender in a white shirt, black waistcoat and tie,
# blunt bangs). Shorter hair, only one or two accessories each. A small hint of a gothic, drinking-themed demon
# character only in the choice of accessories.
PIXEL_STYLE = (
    "Detailed anime pixel art in the style of late-80s Japanese PC-98 visual novels and modern cyberpunk pixel-art "
    "games: visible pixel grid, hard pixel edges, no anti-aliasing, ordered dithering for shading, limited palette "
    "of about 32 colors (deep violet, magenta, hot pink, lilac, warm skin tones, near-black), crisp dark outlines, "
    "neon rim light. Three-quarter view, transparent background, no text."
)
STRICT = (
    "Waist up behind a bar counter. A composed, professional young woman bartender with a calm, focused expression, pouring a cocktail from a "
    "mixing glass into a martini glass. Outfit: crisp white shirt with sleeves rolled to the elbow, a fitted black "
    "waistcoat, a slim black tie. Pink-violet eyes."
)
ROUND5 = {
    "bob-clip": "Dark violet chin-length blunt bob with straight blunt bangs. Accessories: only a small silver hair "
                "clip shaped like a martini glass and small drop earrings.",
    "bun-choker": "Dark violet hair tied back in a neat low bun with straight blunt bangs and two short strands "
                  "framing the face. Accessories: only a thin black choker with a tiny glass shot-glass charm.",
    "shoulder-glasses": "Dark violet straight shoulder-length hair with blunt bangs. Accessories: only round "
                        "purple-tinted glasses pushed up on the head and a thin black choker with a tiny glass charm.",
    "bob-wine-gloves": "Wine-magenta chin-length layered bob with side bangs. Accessories: only white bartender "
                       "gloves and small drop earrings.",
}

# Final: the chosen character (round 5 "bob-wine-gloves") as reference for every image.
SAME = (
    "Same character as in the reference image: same face, wine-magenta chin-length layered bob with side bangs, "
    "pink-violet eyes, small drop earrings, white bartender gloves, white shirt, slim black tie, fitted black "
    "waistcoat. Do not redesign the character and do not add accessories. "
)
FINAL = {
    "bar": "Waist up behind a bar counter, pouring a cocktail from a mixing glass into a martini glass, calm and "
           "focused, exactly the pose of the reference.",
    "street": "Full body, standing outside on a rainy night street, hands in the coat pockets, a slight wind in the "
              "hair, looking at the viewer. She wears a long dark plum coat with a big white faux-fur collar, open "
              "over the uniform, a black pencil skirt, black tights and black heeled boots.",
    "portrait": "Bust portrait, head and shoulders, centered, facing the viewer with a faint confident smile, soft "
                "neon rim light.",
}

# Scenes: background layers for the street and the bar. No people, no readable text anywhere.
SCENE_STYLE = (
    "Detailed pixel-art background in the style of late-80s Japanese PC-98 adventure games and modern cyberpunk "
    "pixel-art games: visible pixel grid, hard pixel edges, no anti-aliasing, ordered dithering for gradients and "
    "light, limited palette of deep navy, violet, magenta, hot pink, teal and warm amber window lights. Night, rain. "
    "No people, no characters, no readable letters or words anywhere: signs show only simple shapes, glyph-like "
    "squiggles or icons (a cocktail glass, a cat, a moon)."
)
SCENES = {
    "street-far": (
        "1536x512",
        "Wide panoramic layer: a dark river in the lower third with long shimmering reflections of neon lights, a "
        "dense city skyline across the river with lit windows, a few tall towers with teal and pink light bands, "
        "rooftop red aircraft lights, a bridge with tiny car lights far away, a hazy starless night sky with low "
        "violet clouds. Flat side view, no foreground objects.",
    ),
    "street-near": (
        "1536x512",
        "Wide panoramic foreground layer, seen from the side: the open-air walkway on the second floor of an old "
        "building. A metal railing runs along the bottom edge, wet tiled floor with pink reflections, on the right a "
        "bar entrance: a dark wooden door with warm light around it and an empty blank sign board above it, small "
        "neon signs shaped like a cocktail glass and a moon, a vending machine glowing teal, pipes, an AC unit, a "
        "potted plant, hanging cables and lanterns. Everything above the building roof line and the view between the "
        "railing bars is fully transparent so a far background can show through.",
    ),
    "bar-back": (
        "1536x1024",
        "The back wall of a small cozy neon bar seen straight on from behind the counter level: three lit wooden "
        "shelves full of colorful bottles in the middle, two glowing neon signs made of simple glyph shapes, an empty "
        "plain dark window on the left side, a wall-mounted TV with a completely black screen at the upper right, "
        "pink and violet ceiling spot lights, brick and dark wood, a cat-shaped neon icon, posters with abstract "
        "shapes. The lower fifth of the image is a plain dark wall (a counter will be placed in front). No counter.",
    ),
    "bar-counter": (
        "1536x512",
        "Only a detailed front bar counter seen straight on, filling the lower part of the image: a polished dark "
        "wood top with pink reflections, a neon underglow strip along its front edge, a beer tap and a few bottles "
        "at the ends of the counter top, four round bar stools in front with pink seats. Everything above the "
        "counter top is fully transparent.",
    ),
}

KEEP_LAYOUT = (
    " Redraw the input image as the final, more detailed version: keep exactly the same composition, layout, "
    "objects and colors, sharpen the pixel art, add small details (rain streaks are NOT needed, they are added in "
    "code). Keep fully transparent areas transparent."
)
RAILING = (
    "Same character as in the reference image: same face, wine-magenta chin-length layered bob, the long dark plum "
    "coat with a big white faux-fur collar, black tights, black heeled boots. Do not redesign the character. "
    "Full body, seen from behind at a three-quarter angle, standing and leaning with both forearms on a railing "
    "(the railing itself is NOT drawn), head turned slightly so her profile shows, looking at a city across a river, "
    "the coat moving a little in the wind."
)

# Round 3 street: darker, more detailed, three parallax layers. Mood after dark purple pixel cityscapes and rainy
# canal walkways lined with vertical signs; low-key light, neon only as accents.
STREET3_STYLE = (
    "Highly detailed pixel-art background in the style of late-80s Japanese PC-98 adventure games and modern "
    "cyberpunk pixel art: small crisp pixels as on a 1152x384 canvas, hard pixel edges, no anti-aliasing, no blur, "
    "ordered dithering for gradients, fog and light. A very dark rainy night: deep indigo, navy and violet shadows "
    "everywhere, low-key lighting, most surfaces almost black-violet; light comes only from small neon accents in "
    "magenta, hot pink, teal and a few warm amber windows, with soft haze and fog around the lights and long wet "
    "reflections. Muted and moody, not bright, not saturated overall. No people, no characters, no readable letters "
    "or words anywhere: signs show only simple shapes, glyph-like squiggles or icons."
)
STREET3 = {
    "street-far": (
        "1536x512", "opaque",
        "Wide panoramic farthest layer, flat side view of a huge modern metropolis at night: a dark sky filling the "
        "upper part with a smooth dithered gradient from near-black indigo at the top edge to dusky violet near the "
        "horizon, low heavy clouds lit faintly pink and violet from below by the city; along the lower two thirds a "
        "dense skyline of modern glass skyscrapers and office towers of many heights, thousands of tiny lit windows in "
        "warm amber and cool white, thin vertical light strips, antennas and spires with red aircraft lights, a few "
        "glowing advertisement screens near the tops showing abstract shapes, the towers fading into haze and rain "
        "fog with distance. The image is fully opaque and filled edge to edge, sky all the way to the top edge. No "
        "water, no foreground, no old or traditional buildings.",
    ),
    "street-mid": (
        "1536x512", "transparent",
        "Wide panoramic middle layer, flat side view across a canal in the center of a modern metropolis: on the far "
        "bank a dense row of modern mid-rise and high-rise commercial buildings of concrete and glass, 10 to 30 "
        "floors, many lit office windows, big stacked vertical neon sign boards and LED billboards with glyph shapes "
        "on their facades, rooftop water tanks and antennas, power lines; an elevated railway on a steel and concrete "
        "viaduct runs across the whole width in front of the buildings with a lit commuter train on the left half. "
        "The lower third is dark canal water with long vertical neon reflections broken by ripples. Everything above "
        "the rooftops is fully transparent (no sky). No old or traditional houses.",
    ),
    "street-near": (
        "1536x512", "key",
        "Wide panoramic foreground layer, seen from the side: the open-air walkway on the second floor of an old "
        "building, very dark. A dark metal railing with thin vertical balusters runs along the left two thirds; the "
        "top rail of the railing is at 62 percent of the image height from the top, the walkway floor line is at 92 "
        "percent, below it dark wet floor tiles with faint pink and teal reflections. On the right third, the "
        "building wall: a tall dark wooden bar door whose top is at 36 percent of the image height, a faint warm glow "
        "around it, an empty blank dark sign board above the door, a small dim vending machine glowing teal, a paper "
        "lantern, pipes, an AC unit, a potted plant, hanging cables. CHROMA KEY: everything that is not part of the "
        "walkway, the railing or the building (the whole sky area, everything above the railing, and every gap "
        "between the railing balusters) is one flat solid pure green #00FF00 with no texture, no gradient and no "
        "scenery at all: no city, no water, no buildings behind the railing.",
    ),
}
BRICK = (
    "Seamless tileable texture, flat straight-on view: an old dark brick wall inside a dim bar at night, very dark "
    "violet-brown bricks with thin darker mortar, a few chipped bricks, faint warm amber light grazing from below "
    "and faint pink from above. Highly detailed pixel art, hard pixel edges, no anti-aliasing, ordered dithering, "
    "limited dark palette. Tiles seamlessly on all four edges. No objects, no text."
)
STREET3_FINAL = (
    " Redraw the input image as the final version: keep exactly the same composition, layout, objects, lighting and "
    "dark palette; sharpen the pixel art into small crisp pixels and add fine detail (rain streaks are NOT needed, "
    "they are added in code). Keep it dark. Keep fully transparent areas transparent."
)

# Round 4: the same poses relit for the dark scenes and drawn with finer pixels (snapped at 2x the scene grid).
RELIGHT_BASE = (
    "Redraw the input image: exactly the same character, same face, same pose, same framing and the same outfit; do "
    "not redesign anything and do not add accessories. Render it as finer, highly detailed anime pixel art: small "
    "crisp pixels, hard pixel edges, no anti-aliasing, no blur, clean dark outline, limited palette, ordered "
    "dithering in the shading. Transparent background, no text. Lighting: "
)
RELIGHT_ISOLATE = (
    " IMPORTANT: draw only the character (and what she holds) as an isolated figure on a fully transparent "
    "background: no environment at all, no walls, no door, no floor, no shelves, no bottles behind her, no counter, "
    "no light sources drawn; the light only falls on her."
)
RELIGHT = {
    "railing": "a dark rainy night outdoors. Cool blue-violet ambient light and deep violet shadows over the whole "
               "figure; strong magenta neon rim light from behind on the right and a thin teal rim light on the left "
               "edges of the hair and coat; a wet sheen on the hair and the coat; no bright frontal light, the front "
               "of the figure stays in soft shadow.",
    "street": "a dark rainy night. Cool blue-violet ambient light and deep violet shadows; a warm amber light from "
              "her left (an off-screen doorway) on one side of her face and coat; a magenta neon rim light on the "
              "other side; a wet sheen on the hair and the coat; no bright flat frontal light.",
    "bar": "a dim neon bar at night (the bar itself is NOT drawn). Warm amber backlight from behind her rimming the "
           "hair and shoulders, a pink overhead spotlight from above, a soft violet fill from the front; darker overall, "
           "deep shadows under the arms and on the waistcoat, the white shirt is tinted lilac by the light, not "
           "pure white.",
}

# Phase 06: more bar poses for the pose state machine. The reference is relit-bar.png; every pose keeps its canvas,
# scale and framing, so the sprites line up in the same slot (poses.py snaps them onto one shared canvas).
POSE_BASE = (
    "Redraw the input image with the same character in a new pose. " + SAME +
    "Keep the same canvas, the same framing and the same scale: waist up, the head at about the same height and the "
    "same size as in the reference, the body centered at the same place, the figure cut at the hips by the bottom edge "
    "of the image (a bar counter will hide that edge). Render it as finer, highly detailed anime pixel art: small crisp "
    "pixels, hard pixel edges, no anti-aliasing, no blur, clean dark outline, limited palette, ordered dithering in the "
    "shading. Transparent background, no text. Lighting: " + RELIGHT["bar"] + " The pose: "
)
POSES2 = {
    "idle": "standing relaxed behind the bar, polishing an empty coupe glass with a small white cloth held in both "
            "gloved hands at chest height, eyes lowered to the glass, calm.",
    "talk": "leaning forward a little with both forearms resting on the bar counter in front of her (the counter is "
            "NOT drawn, her forearms are cut by the bottom edge), hands loosely together, looking at the viewer with a "
            "faint friendly smile, as if listening and answering.",
    "shake": "shaking a silver two-piece cocktail shaker over her right shoulder with both gloved hands, eyes closed, a "
             "small confident smile.",
    "serve": "sliding a full martini glass of pink cocktail forward toward the viewer with the fingertips of one gloved "
             "hand at the bottom of the image, the other hand resting at her side, looking at the viewer, a small "
             "smile.",
    "reach": "seen from behind, her back turned to the viewer, reaching up with her right arm to a high shelf on the "
             "right side of the image (the shelf is NOT drawn), her gloved hand open as if taking a bottle, the head "
             "turned a little so her profile shows over the shoulder. The back of the black waistcoat and of the "
             "white shirt are visible.",
}
# The same pose with the eyes closed, for the blink: poses.py cuts the eye area out of it.
BLINK = (
    "Edit the input image and change only her eyes: both eyes closed, as in the middle of a blink, relaxed closed "
    "eyelids drawn as soft curved lash lines with the eyelashes pointing down, the eye shadow and the skin around them "
    "unchanged. Keep everything else exactly as it is, pixel for pixel: the same pose, framing, position and size, the "
    "same face shape, eyebrows, mouth, hair, earrings, clothes, colors, lighting and pixel grid. Transparent "
    "background, no text."
)
# The same, on a close-up of the sprite's head (poses.py head_crop: 8 image px per sprite px), when the pose's source
# picture is gone: poses.py --blink-heads scales it back down and cuts the eyes out.
BLINK_HEAD = (
    "This is a close-up of a pixel art character's face: every pixel of the art is a square block of 8x8 image "
    "pixels. Edit only her eyes: both eyes fully closed, as in the middle of a blink. Each closed eye is one crisp, "
    "dark wine-colored lash line, a gentle downward curve following where the lower edge of the open eye's upper lid "
    "was, a few short lashes at its outer end pointing down, and above it a smooth eyelid in the same skin tone and "
    "shading as the skin around it. No iris, no white of the eye, no pink smear, no blur. Keep the eyebrows, the hair "
    "strands that fall over the eyes, the eye shadow, nose, mouth, earrings and everything else exactly as they are, "
    "pixel for pixel, on the same 8x8 block grid with the same palette and the same dark background."
)
POSE_FINAL = (
    " The first image is the chosen draft: keep its pose, framing and composition exactly. The second image is the "
    "character reference: match its face, hair, outfit, colors and pixel style."
)

# Round 5: the bar wall as a point-and-click hub. Code draws the project glasses on the empty display shelf, the
# blind slats over the window and the word on the chalkboard, so those spots stay empty in the art.
BAR2 = (
    "Highly detailed pixel-art background in the style of late-80s Japanese PC-98 adventure games and modern "
    "cyberpunk pixel art: small crisp pixels as on a 512x341 canvas, hard pixel edges, no anti-aliasing, no blur, "
    "ordered dithering for gradients and light. A dark, cozy, low-key neon bar at night: deep violet and plum "
    "shadows, light only from warm amber strip lights, small pink and violet neon accents and hanging lamps. Muted "
    "and moody, not bright. No people, no characters, no animals, no cats, no readable letters or words anywhere. "
    "The back wall of the bar seen straight on from behind the counter level, dark brick and dark wood. Layout from "
    "left to right: "
    "(1) from 2 to 21 percent of the width, a tall window from 24 to 62 percent of the height; the window glass is "
    "one flat solid pure green #00FF00 with no texture and no scenery; only the empty box of a roller blind "
    "(a headrail) runs along the top of the window frame, no slats hanging; under the window on a low back counter "
    "a small glowing vintage radio jukebox with a warm amber dial and a little brass lamp. "
    "(2) from 22 to 50 percent, plain dark brick wall with two hanging pendant lamps from the ceiling and a faint "
    "pink neon tube line; nothing else (a person will stand here). "
    "(3) from 52 to 80 percent, a wooden back-bar cabinet with three shelves: the top shelf (around 30 percent of "
    "the height) and the bottom shelf (around 62 percent) are full of colorful bottles; the middle shelf (its plank "
    "at 47 percent of the height) is a lit glass display shelf with a warm amber LED strip under its front edge and a "
    "soft glow on the wall behind it, and it is COMPLETELY EMPTY: no bottles, no glasses, no objects on it at all. "
    "(4) from 82 to 98 percent: at the top a wall-mounted TV at a slight angle with a completely black screen, under "
    "it a small blank dark chalkboard in a wooden frame with nothing written on it, and a potted plant at the bottom. "
    "Pink and violet ceiling spot lights along the top. The lower fifth of the image is a plain dark wall (a counter "
    "will be placed in front). No counter. The image is filled edge to edge."
)
BAR2_FINAL = (
    " Redraw the input image as the final version: keep exactly the same composition, layout, objects, lighting and "
    "dark palette; sharpen the pixel art into small crisp pixels and add fine detail. Keep the window glass flat pure "
    "green #00FF00, keep the middle display shelf completely empty and the chalkboard blank. Keep it dark."
)
# The first final was too bare next to the round 2 wall: bring back the cozy clutter around the fixed hub spots.
BAR2_COZY = (
    " Make it much cozier and fuller, like a lived-in little bar, while keeping every hub spot as it is: on the brick "
    "wall above and around the middle area add a glowing pink neon sign shaped like a martini glass and two short "
    "teal neon tubes, a framed poster of a crescent moon over a city by the sea, a trailing hanging plant from the "
    "ceiling, a warm string of tiny fairy lights along the top of the wall; on top of the bottle cabinet a potted "
    "plant with long hanging leaves and a few upside-down glasses; on the back counter a small glowing lantern, a "
    "couple of bottles and a stack of records by the jukebox; a framed abstract pink poster and a small neon "
    "glyph sign near the TV; a soft magenta glow on the bricks. Still no people, no animals, no cats and no readable "
    "words. The middle display shelf stays completely empty, the chalkboard stays blank, the window glass stays flat "
    "pure green #00FF00."
)
# The neon cat sign of the old wall was liked (only the cat sprite on the counter had to go): put one back.
BAR2_CAT = (
    "Edit the input image and change only one thing: replace the small pink diamond-shaped neon sign on the brick "
    "wall between the bottle cabinet and the TV with a glowing pink-violet neon tube outline of a sitting cat seen "
    "from the side, tail curled up, about twice as big as the diamond, on the brick between the cabinet and the "
    "chalkboard, with a soft magenta glow on the bricks around it. Keep everything else exactly as it is: same "
    "composition, objects, pixel grid, colors and lighting. The middle display shelf stays completely empty, the "
    "chalkboard stays blank, the window glass stays flat pure green #00FF00."
)
# The cozy wall came out amber-brown; the round 2 wall's violet-and-magenta look was liked. Recolor to match it.
BAR2_RECOLOR = (
    "Recolor the first image to match the color palette, brightness and lighting of the second image (the reference): "
    "violet-purple and plum brick, saturated violet shadows, strong pink and magenta cones of light falling from the "
    "ceiling spot lights onto the wall, magenta and violet glow everywhere; warm amber stays only as small accents "
    "(the LED strips of the shelves, the lantern, the lamp, the jukebox dial, the fairy lights). Not brown, not "
    "yellow overall. Keep the first image's composition, every object, its position and the pixel grid exactly as "
    "they are; only the colors and lighting change. The middle display shelf stays completely empty, the "
    "chalkboard stays blank, the window glass stays flat pure green #00FF00."
)
# The empty room plate for the layered bar (roadmap phase 02): every loose prop is cut from bar-back.png and the plate
# only shows where a prop is hidden, so it must keep the camera, grid, palette and architecture exactly.
BAR_PLATE = (
    "Edit the input image: remove every loose object and keep the room. Same room, same camera, same framing, same "
    "pixel grid, same violet and magenta palette and lighting, every wall, shelf and edge at exactly the same place. "
    "Remove: all bottles on the cabinet shelves, the glasses and the potted plant on top of the cabinet, the hanging "
    "plant, every neon sign (the martini glass, the teal tubes, the cat), both framed posters, the vintage radio "
    "jukebox, the brass desk lamp, the lantern, the stack of records and the small bottles on the back counter, the "
    "TV, the chalkboard and the potted plant on the right. Where they were, continue the dark violet brick wall, the "
    "back counter top and the cabinet's empty wooden shelves with their amber LED strips, with the same light falling "
    "on them. Keep: the brick wall, the window frame and its headrail, the ceiling spot lights, the two pendant lamps, "
    "the string of fairy lights, the empty bottle cabinet with its three empty shelves and LED strips, the back "
    "counter. No people, no animals, no readable words. The window glass stays one flat pure green #00FF00."
)

# Phase 09: the arcade corner left of the bar, a second straight-on wall on the same grid. The bar wall
# (scene-bar2-violet.png) is the reference for the style, palette and pixel size. Code draws the cabinet screens and
# marquees, the CRT picture and anything with words, so those stay black or blank.
ARCADE = (
    "Draw a NEW room in exactly the same style, pixel size and palette as the input image (the reference, the bar "
    "this room belongs to): highly detailed pixel art in the style of late-80s Japanese PC-98 adventure games and "
    "modern cyberpunk pixel art, small crisp pixels as on a 512x341 canvas, hard pixel edges, no anti-aliasing, no "
    "blur, ordered dithering. The same violet-plum brick, dark wood and string of tiny warm fairy lights as the "
    "reference, so it reads as the next corner of the same bar, not a separate place. "
    "It is MUCH DARKER than the reference: low-key, most of the room sinks into deep violet-black shadow, light comes "
    "only in small pools (a lamp, a neon tube, the glow of the cabinet marquees); this corner is a quiet side nook, "
    "not the main room, slightly worn and lived-in, not polished. "
    "The room has depth: we see into a corner, part of the side walls and the floor going back, not a flat wall. "
    "Arcade cabinets have completely BLANK marquees (lit, no picture, no letters) and screens that are flat solid "
    "black rectangles. Any TV screen is flat solid black. Posters show fictional games as illustrations only "
    "(silhouettes, a city, a bartender's glass, mechs, music notes), with no letters, no logos, no titles. "
    "No people, no characters, no animals, no readable letters, numbers or words anywhere. The image is filled "
    "edge to edge. "
)
# Eight directions for the arcade corner (round 1 was a flat wall, too bright and tidy): camera, furniture and light
# vary on purpose, the user picks what clicks.
ARCADE_DIRS = {
    "corner": (
        "One-point perspective into a corner: the back wall in the middle, the left side wall receding toward us. "
        "Three cabinets stand along the left side wall, angled in perspective, their marquees glowing magenta, teal "
        "and amber. In the right foreground the back of a black leather sofa faces a small CRT on a low cabinet with a "
        "console. A brick archway post at the right edge leads back into the bar."
    ),
    "two-walls": (
        "Two-point view straight into the corner where two walls meet in the middle of the image. On the left wall a "
        "row of four cabinets going back in perspective; on the right wall a low TV bench with a CRT and game "
        "consoles, a shelf of cartridges above. A dark oxblood leather sofa and a low coffee table with controllers, "
        "cans and an ashtray in the foreground. One hanging lamp with a warm shade."
    ),
    "alcove": (
        "Seen through a wide brick archway from the bar: the arch frames the image, its right post and the bar's brick "
        "wall at the right edge; beyond the arch a dim, lower-ceilinged alcove, one step down, with two cabinets at "
        "the back and a black leather couch along the left wall under framed game posters. A single pendant lamp."
    ),
    "rain-window": (
        "A dim back corner with a window in the side wall: rain streaking on the glass, the city lights blurred "
        "beyond it (the window glass may show a dark rainy city). Cabinets along the back wall, a claw machine and a "
        "drinks vending machine glowing faintly, a deep black leather sofa with a cushion, a low wooden table with "
        "a can and a bowl of snacks, a patterned dark carpet."
    ),
    "posters": (
        "A cramped nook whose walls are covered from floor to ceiling with framed and pinned posters of fictional "
        "indie games (a cyberpunk bartending story, a rhythm game, a mech game, a space shooter), illustrations "
        "only. A chunky CRT on a low table with consoles and tangled cables, two cabinets squeezed in the corner, a "
        "dark teal velvet sofa seen from the side, a worn rug, a stack of game boxes."
    ),
    "lounge": (
        "A long view down a narrow lounge: a row of five cabinets recedes along the left wall to a dark far end, a "
        "low black leather chesterfield sofa on the right with a coffee table, a thin pink neon tube along the "
        "ceiling edge. The far end of the room disappears into darkness."
    ),
    "platform": (
        "A corner raised two steps above the bar floor, edged with a brass rail; on the platform three cabinets and "
        "a dark burgundy leather sofa; along the wall a narrow drink rail with a few empty glasses and coasters, as "
        "in a bar. Framed game posters above the sofa, a pendant lamp, the steps in the foreground."
    ),
    "shadows": (
        "Almost dark: the corner is lit only by the faint glow of three cabinet marquees and one small green-shaded "
        "lamp; a dark bottle-green leather sofa and an armchair barely visible, a CRT on a cart, posters half lost in "
        "shadow, the floor reflecting the marquee colors. Very moody and quiet."
    ),
}
# Round 2 (user's pick): the arch and mood of "corner" with the rooms of four other directions. Refs: the room's
# draft, then draft-arcade-corner, then the bar wall.
ARCADE_MIX = (
    " Combine the input images into one new room. Take the room itself (layout, furniture, camera, depth) from the "
    "FIRST image. Take from the SECOND image only its brick archway post at the right edge, the passage back to the "
    "bar: keep it a NARROW strip, about one tenth of the width at the right edge, not a big arch framing the scene; "
    "and take its mood: dim, worn, warm pools of light in deep violet shadow. Match the THIRD image's palette, "
    "brick and pixel size. "
)
ARCADE_MIX_ROOMS = {
    "two-walls": "Keep the first image's oxblood leather sofa, coffee table with controllers and cans, the TV bench, "
                 "the row of cabinets and the shelf of cartridges.",
    "rain-window": "Keep the first image's rainy window, claw machine, drinks vending machine, black leather sofa "
                   "and low table; the window shows a dark rainy city.",
    "platform": "Keep the first image's raised platform with the brass rail, the cabinets, the burgundy chesterfield "
                "and the drink rail with glasses; the steps may be lower so they take less of the image.",
    "shadows": "Keep the first image's green leather sofa and armchair, green-shaded lamp, CRT on a cart and the "
               "cabinets, but make it noticeably brighter than the first image: the furniture and posters must read "
               "clearly, while the corner stays dim and moody.",
}
# Round 3 (user's notes on round 2): one room from three drafts. Refs: mix-platform-0, mix-shadows-0,
# mix-rain-window-0, then the bar wall.
ARCADE_COMBO = (
    " Combine the first three input images into ONE new room; match the fourth image's palette, brick and pixel "
    "size. From the FIRST image take the overall mood and camera, the narrow brick archway post at the right edge "
    "(the passage back to the bar, about one tenth of the width), the narrow drink rail along the wall with a few "
    "glasses and a bar stool in front of it, the tufted dark leather chesterfield sofa, the look of the arcade "
    "cabinets and the framed posters; but NO raised platform and no steps: the floor is level. From the SECOND image "
    "take the brick wall and its posters. From the THIRD image take the variety: a drinks vending machine and a claw "
    "machine next to the cabinets, a small TV hanging on the wall (screen flat solid black), a low table in front of "
    "the sofa with a can and a bowl of snacks on it, and a patterned rug under it. Three arcade cabinets with blank "
    "lit marquees in different colors (magenta, teal, amber) and flat solid black screens. Dim, worn, cozy, warm "
    "pools of light in deep violet shadow, but every object reads clearly. "
)
ARCADE_COMBO_VARIANTS = {
    "gloss-corner": "The low table is NOT wood: a black polished table, a glossy black top with sharp reflections of "
                    "the neon. The small TV hangs high in the corner on a wall bracket, angled toward the sofa.",
    "lacquer-corner": "The low table is NOT wood: it matches the bar counter, a dark lacquered top with a thin brass "
                      "edge and a metal base. The small TV hangs high in the corner on a wall bracket, angled toward "
                      "the sofa.",
    "gloss-wall": "The low table is NOT wood: a black polished table, a glossy black top with sharp reflections of "
                  "the neon. The small TV hangs flat on the brick wall above the drink rail.",
    "lacquer-wall": "The low table is NOT wood: it matches the bar counter, a dark lacquered top with a thin brass "
                    "edge and a metal base. The small TV hangs flat on the brick wall above the drink rail.",
}
ARCADE_FINAL = (
    " Redraw the first input image as the final version: keep exactly the same composition, camera, layout, objects "
    "and darkness; match the second image's palette and pixel size; sharpen the pixel art into small crisp pixels and "
    "add fine detail. Keep the cabinet screens and the TV screen flat solid black, the marquees blank, no letters."
)
# The user's changes to the chosen draft (combo-lacquer-corner-1): the claw machine goes, the vending machine takes its
# place (so drinks can be bought while someone plays), the wall where it stood stays bare; the lamp stood on the sofa.
ARCADE_FINAL_FIX = (
    " Changes to the first image: remove the claw machine; move the drinks vending machine into the place where the "
    "claw machine stood, right of the three arcade cabinets; where the vending machine stood before (between the "
    "sofa and the cabinets) leave only the empty brick wall, nothing in its place, so that corner breathes. "
    "Nothing stands on the sofa. "
)
ARCADE_LAMP = {
    "niche": "Above the left end of the sofa, a shallow arched niche set into the brick wall, lit warmly from inside, "
             "with the green-shaded lamp standing in it and a little decor: a small plant, a stack of game cartridges "
             "and a tiny figurine.",
    "sconce": "Instead of a table lamp, a brass wall sconce with a green glass shade is mounted on the brick wall "
              "above the left end of the sofa, throwing a warm cone of light down the wall onto the sofa.",
}
# The niche the user meant: a recess along the whole left wall above the sofa, not a small arch. Edits of
# scene-arcade-niche.png, one per lighting idea.
ARCADE_SHELF = (
    "Edit the input image and change only the left wall above the sofa: replace the small arched niche with one long "
    "rectangular recess cut into the brick wall, running the WHOLE width of the left wall, from the left edge of the "
    "image to the first arcade cabinet; its top just under the bottom edge of the posters, its bottom just above the "
    "sofa's backrest; it has depth: a brick back, a darker inner top, and a flat dark wood ledge as its floor. On the "
    "ledge, spread out with space between them: a stack of game cartridges, the small robot figurine, a small potted "
    "plant, a few game boxes, a retro handheld console. "
    "Keep everything else exactly as it is: same composition, objects, pixel grid, colors and lighting; the arcade "
    "screens and the TV screen stay flat solid black, the marquees blank, no readable words. "
)
ARCADE_SHELF_LIGHT = {
    "two-lamps": "Two identical green-shaded brass banker's lamps stand on the ledge, one near each end, each "
                 "throwing a warm pool of light on the brick behind it.",
    "strip": "No lamps: the recess is lit from inside by a hidden warm amber LED strip along its top edge, an even "
             "warm glow along the whole back wall of the recess.",
    "neon-lamps": "Two small lamps of a different style stand on the ledge, one near each end: retro mushroom-shaped "
                  "lamps with frosted pink-violet glass domes, glowing softly.",
}
# The user's pick: the LED strip recess, dimmer, with drinks on the ledge (it is still a bar).
ARCADE_SHELF_TUNE = (
    "Edit the input image and change only the recess above the sofa: make its amber LED glow much dimmer and softer, "
    "about half as bright, a low warm glow that fades toward the bottom of the recess, so the recess no longer "
    "outshines the arcade marquees; and add two cocktails standing on the ledge among the things already there: a "
    "martini glass with a pale pink drink and a short rocks glass with an amber drink and ice, each on a small "
    "coaster. Keep everything else exactly as it is: same composition, objects, pixel grid, colors and lighting; the "
    "arcade screens and the TV screen stay flat solid black, the marquees blank, no readable words."
)
# Round 5 (the dimmed strip felt too dark, the corner too cramped): retro Edison belt lights and one cabinet less.
# Edits of scene-arcade-tuned-1.png.
ARCADE_BELT = (
    "Edit the input image. Make the whole room a little brighter, about as bright as a cozy dim bar: the furniture, "
    "posters and floor read clearly, the shadows stay violet. Keep the composition, the objects on the ledge (the "
    "two cocktails included), the pixel grid and the palette; the arcade screens and the TV screen stay flat solid "
    "black, the marquees blank, no readable words. "
)
BELT_IN_NICHE = (
    "Remove the LED strip in the recess above the sofa; instead a retro Edison belt light (a black cable with "
    "clear-glass bulbs with glowing warm filaments, about a hand apart) hangs along the top inner edge of the recess "
    "in shallow loops, the bulbs dangling, lighting the shelf and the brick behind it in warm pools. "
)
BELT_ON_CEILING = (
    "A retro Edison belt light (a black cable with clear-glass bulbs with glowing warm filaments) hangs across the "
    "ceiling of the room in three long sagging swags from the left wall to the right, the bulbs warm and soft, giving "
    "the room depth like a bar's patio lights. "
)
SOFT_STRIP = "Keep the LED strip in the recess, at a medium, soft warm brightness. "
ONE_CABINET_LESS = (
    "Remove the left arcade cabinet (the magenta one nearest the sofa): only the teal and the amber cabinets remain, "
    "where they stand now; where the magenta one stood, show the brick wall and the floor, so the corner has room to "
    "breathe. "
)
ARCADE_BELT_VARIANTS = {
    "niche": BELT_IN_NICHE,
    "ceiling": BELT_ON_CEILING + SOFT_STRIP,
    "both": BELT_IN_NICHE + BELT_ON_CEILING,
    "two-cab-niche": ONE_CABINET_LESS + BELT_IN_NICHE,
    "two-cab-ceiling": ONE_CABINET_LESS + BELT_ON_CEILING + SOFT_STRIP,
}
# The user's pick: two-cab-niche's layout, tuned-1's soft LED strip in the recess, a brightness between the two.
ARCADE_SETTLE = (
    "Edit the first image. Remove the hanging Edison bulbs and their cable from the recess above the sofa; light the "
    "recess instead with a hidden LED strip along its top edge, exactly like the recess in the second image: a soft, "
    "low warm amber glow on the brick that fades toward the ledge. No bulbs anywhere. Make the whole room's "
    "brightness halfway between the first image (brighter) and the second image (darker): the furniture and posters "
    "still read, the shadows are deeper and more violet than in the first image, less pink. Keep the first image's "
    "layout exactly: two arcade cabinets (teal and amber), the vending machine, the sofa, the table, the rug, the "
    "drink rail and stool, the posters, the TV and every object on the ledge, at the same places, same pixel grid. "
    "The arcade screens and the TV screen stay flat solid black, the marquees blank, no readable words."
)
# The furniture looked worn out; in a bar everything is kept neat. The cabinets get their own side art again, like
# the left cabinet of mix-platform-0 (moon and mountains) and the cabinet of mix-rain-window-0 (diagonal stripes).
ARCADE_RESTORE = (
    "Edit the first image. Restore the furniture to a well-kept, clean state, as in a neat bar: the chesterfield "
    "sofa's leather is smooth and polished, with no cracks, tears, scuffs or peeling; the two arcade cabinets and the "
    "vending machine have clean intact paint, no scratches, cracks or rust. Give each arcade cabinet its own "
    "illustrated side art and color scheme: the teal cabinet gets a painted side panel with a big moon over layered "
    "mountains, like the left cabinet in the second image; the amber cabinet gets bold diagonal stripes and a "
    "starburst, like the cabinet in the third image. Their marquees stay blank (no letters), the screens flat solid "
    "black. Keep everything else exactly as in the first image: composition, layout, objects, pixel grid, colors, "
    "the soft LED strip in the recess and the brightness. No readable words."
)
# The empty corner between the sofa's right end and the teal cabinet: one plant, not more clutter.
ARCADE_PLANT = (
    "Edit the input image and add only one thing: in the empty corner where the two walls meet, between the right "
    "end of the sofa and the teal arcade cabinet, a tall potted plant on the floor (a fiddle-leaf fig or a slim "
    "palm in a dark ceramic pot), partly in shadow, its leaves reaching about the height of the recess. Keep "
    "everything else exactly as it is: same composition, objects, pixel grid, colors, brightness and lighting; the "
    "arcade screens and the TV screen stay flat solid black, the marquees blank, no readable words."
)
# The Memory Leak cabinet up close (the arcade panel): the teal cabinet of the corner seen straight on. Code puts the
# game in the screen hole (flat green, keyed out) and the name on the blank marquee.
ARCADE_CABINET = (
    "Highly detailed pixel art in exactly the same style, palette and pixel size as the input image (the arcade corner "
    "of a small neon bar): late-80s PC-98 adventure games and modern cyberpunk pixel art, crisp pixels, no blur, "
    "ordered dithering. One upright arcade cabinet seen straight on and close, filling the image from top to bottom, "
    "centered, a tall portrait composition: the teal cabinet of the input image, well kept and clean, its side panels "
    "painted with a big pink moon over layered violet mountains and stars, chrome trim and a teal glow on the edges. "
    "From top to bottom: a lit marquee panel that is completely BLANK (an even soft teal glow, no picture, no letters); "
    "a thick dark bezel around a big screen; the screen itself is one flat solid pure green #00FF00 rectangle with "
    "slightly rounded corners, nothing on it; a sloped control panel with a red ball-top joystick on the left and six "
    "round arcade buttons (pink, yellow, teal) on the right, two small start buttons; under it a coin door with two "
    "glowing coin slots, a kick plate at the bottom. Behind the cabinet only the dark violet brick wall, dim. No "
    "people, no animals, no readable letters, numbers or logos anywhere."
)
ARCADE_CABINET_FINAL = (
    " Redraw the first input image as the final version: keep exactly the same composition, cabinet and proportions; "
    "sharpen it into small crisp pixels and add fine detail (worn-in but clean paint, screws, chrome edges, button "
    "highlights). The screen stays one flat solid pure green #00FF00 rectangle, the marquee blank, no letters."
)
ARCADE_PLATE = (
    "Edit the input image: remove every loose object and keep the room. Same room, same camera, same framing, same "
    "pixel grid, same palette and lighting, every wall, edge, the recess and the archway at exactly the same place. "
    "Remove: the sofa, the low table with the can and the bowl, the rug, both arcade cabinets, the drinks vending "
    "machine, the bar stool, the glasses on the drink rail, the TV and its wall bracket, all five framed posters, "
    "both hanging plants and the small shelf with bottles, the tall potted plant in the corner, and every object on "
    "the recess ledge (cartridges, figurine, plant, cocktails, game boxes, handheld). Where they were, continue the "
    "violet brick walls, the wooden floor and its reflections, with the same light falling on them. Keep: the brick "
    "walls, the empty recess with its ledge and its soft LED glow, the narrow drink rail itself (empty), the "
    "archway post at the right, the ceiling and the string of fairy lights. No people, no animals, no readable "
    "words."
)

# GitHub avatar: a square bust in the bar, made for a small circle (face centered, big and readable).
AVATAR_BASE = (
    "Square profile picture. Highly detailed anime pixel art in the style of late-80s Japanese PC-98 visual novels "
    "and modern cyberpunk pixel art: small crisp pixels as on a 128x128 canvas, hard pixel edges, no anti-aliasing, "
    "ordered dithering, clean dark outlines. " + SAME +
    "Head and shoulders, the face large and centered with a little room above the hair, so it still reads inside a "
    "small circle. Behind her a dark, cozy neon bar: softly out-of-focus shelves of glowing bottles, warm amber "
    "strip lights, violet shadows. Strong magenta and pink neon rim light on her hair and shoulder, a soft pink "
    "spotlight from above, the background darker than her. Palette of deep violet, plum, magenta, hot pink, lilac "
    "and warm skin tones. No text, no letters, no watermark, no animals."
)
AVATAR = {
    "look": " She looks straight at the viewer with a calm, slightly amused half-smile, chin a little lowered.",
    "glass": " She looks at the viewer over a martini glass of pink cocktail she holds up near her face in a white "
             "gloved hand, a faint knowing smile.",
}
# The avatar's character on her own, so she can be snapped at 2x the background's pixel density.
AVATAR_CUTOUT = (
    "Edit the input image: remove the whole background and keep only the character, exactly as she is (same pose, "
    "framing, face, hair, clothes, hand and glass, same pixels and colors, same position in the frame). Everything "
    "behind her becomes fully transparent. No new objects, no text."
)

# The bar's guests (phase 10): one sprite sheet of regulars with dim, barely drawn faces (`out/crowd-face-ref.png`), cut by `slice.py --sheet`, snapped by crowd.py.
# Each guest is drawn twice side by side at one scale (glass low / raised), so the two frames match; the walker is
# for the passers-by behind the bar window. The arcade corner is the style reference.
CROWD = (
    "A sprite sheet in exactly the same style, palette and pixel size as the input image (the arcade corner of a small "
    "neon bar): late-80s PC-98 adventure games and modern cyberpunk pixel art, crisp pixels, hard edges, no blur, "
    "ordered dithering. The whole background is one flat solid pure green #00FF00, with nothing else on it: no floor, "
    "no furniture, no shadows on the ground, no frames or grid lines. Eight figures of bar guests, each standing alone "
    "with plenty of green between them, in two rows of four, all at the same scale, full body from head to feet. "
    "The guests are anonymous night-time regulars whose faces are dim and barely drawn, exactly like the face in the "
    "second input image: the face sits in the dark of the room, its skin tone muted and darkened, lit only by a thin "
    "magenta rim along one cheek; the features are only hinted by a few dark pixels (a shadow where the eyes are, the "
    "line of the nose, a mouth as one darker stroke), never drawn in detail, no visible eyes or eye whites; not a "
    "pure black blank, not a bright flat skin oval either. Dark clothes (black, charcoal, deep plum, navy) with only a few dim details, a thin bright magenta neon rim light "
    "along one edge of each figure, otherwise low-key and dark. Top row, left to right: (1) a woman with a short dark "
    "bob sitting on an invisible sofa seen three-quarters from the front, legs crossed, a cocktail glass held low in "
    "her lap; (2) the very same woman in the very same pose, only the glass raised to her lips; (3) a man in a hoodie "
    "sitting on a tall bar stool seen from behind and a little from the left, one elbow resting forward on an "
    "invisible rail, a glass in that hand down on the rail; (4) the very same man in the very same pose, only the "
    "glass lifted to his mouth. Bottom row: (5) a lanky person in a long coat and a beanie standing, one shoulder "
    "leaning on an invisible wall, a beer bottle held low; (6) the very same person in the very same pose, only the "
    "bottle raised to drink; (7) a person in a long coat walking to the right in profile under an open umbrella, "
    "mid-stride; (8) the very same walker at the next step, the other leg forward. The pairs must be identical "
    "except for the arm and glass. Draw the stool, the sofa and the wall only as empty green: the sitting figures "
    "float in their sitting pose. No text, no letters, no numbers, no logos, no animals."
)
CROWD_FINAL = (
    " Redraw the first input image as the final version: keep exactly the same eight figures, poses, layout and "
    "scale; sharpen them into small crisp pixels with fine detail in the folds of the clothes and the rim light; the "
    "background stays one flat solid pure green #00FF00, the faces stay dim and only hinted (no detailed eyes or "
    "mouth), no letters. Fix one thing: the man on the bar stool (figures 3 and 4) has both legs, the near leg bent "
    "with its foot on the stool's footrest ring and the far leg visible behind it, its foot also on the ring, the "
    "same in both frames."
)

# Phase 10, round 2: Juno drawn into the arcade itself, so she sits in the sofa in the room's light (a sprite pasted
# over the room looked stuck on). The first image is the arcade (out/scene-arcade.png), the second her sprite from the
# crowd sheet. crowd.py cuts her out of the result by its difference from the room.
ARCADE_JUNO = (
    "Edit the first image (the arcade corner of a small neon bar) and add exactly one person, changing nothing else: "
    "the woman of the second image, the same character and outfit (dark plum-black chin-length bob, black leather "
    "jacket over a dark top, dark sheer tights, black ankle boots, a pink martini held low in her lap), sitting on the "
    "LEFT seat cushion of the leather chesterfield sofa, just right of the left armrest. She sits in the sofa's own "
    "perspective, the way the sofa faces: the sofa stands along the back wall and is seen almost from the front, a "
    "little from the right, so she faces out of it toward the viewer, her hips square on the seat cushion, her back "
    "and shoulders flat against the tufted backrest and parallel to it, her head straight above her shoulders; her "
    "legs come forward off the front edge of the cushion, crossed at the knee, her knees pointing out of the sofa "
    "toward the viewer, her boots on the floor right in front of the sofa. Not turned sideways, not leaning toward "
    "the armrest, not twisted. She really sits in it: her weight presses the "
    "cushion down a little, the leather creases around her, her shadow falls softly on the seat and the backrest. She "
    "is lit like the room: warm orange light from the LED strip of the recess above and behind her on her hair and "
    "shoulders, the magenta and violet of the room on her side, the rest of her dim. Her face is dim and barely drawn, "
    "the features only hinted by a few dark pixels, as in the second image. Same scale as the room (a seated adult "
    "next to that sofa). Keep everything else exactly as it is: same composition, objects, pixel grid, palette, "
    "lighting and brightness; the screens stay black, the marquees blank, no readable words."
)
ARCADE_JUNO_RAISE = (
    "Edit the input image and change only one thing: the woman sitting on the sofa raises her martini glass to her "
    "lips to sip, her arm bent, the glass in front of her chin. Everything else stays exactly the same, pixel for pixel: "
    "her body, legs, boots, hair, the sofa, the room, the light."
)
# Phase 16: the train on the viaduct becomes a moving sprite, so the street needs the viaduct without it. The input is
# the left part of street-mid.png scaled up 3x without smoothing.
VIADUCT_EMPTY = (
    "Edit the input image (dark night pixel art of a city across a canal, an elevated railway viaduct in front of the "
    "buildings, a train standing on it on the left): remove the train completely and keep everything else. Where the "
    "train was, show the empty elevated track: the same rails, the same low parapet and the same deck as on the right "
    "of the viaduct, continued straight to the left edge, and behind them the dark buildings, their few lit amber "
    "windows and the haze, continued as they are above and beside the train. Same camera, same framing, same pixel "
    "grid and pixel size, same dark indigo, violet and magenta palette, same light; every building, sign, pillar, lamp "
    "and reflection at exactly the same place. No train, no cars, no people, no readable words."
)
# The first edit left a pale haze band where the train stood; this one asks the rows there to match the rest.
VIADUCT_EMPTY2 = VIADUCT_EMPTY + (
    " Important: where the train was, the lower floors of the buildings right above the viaduct deck are exactly as "
    "dark as the same floors further right in the image: dark indigo walls with only a few small lit windows. No fog, "
    "no haze, no mist, no glow, no light band, no bright or blue strip along the track; the air above the deck is as "
    "clear and dark as elsewhere."
)
STREET_MID_OBJECTS = (
    "the train (the driver's cab and each passenger car on its own, windows lit amber as in the scene), a section of "
    "the elevated viaduct with its pillar and lamps, each of the tall buildings with a neon billboard, two of the "
    "plain dark buildings, the water towers on the roofs. Billboards show only simple shapes, no readable words."
)
# The scene-sprites rule (user, 2026-12-14): with every edit of a finished scene, also ask for the scene broken into
# its objects, each apart on flat green, so later adds, removals and swaps are easy. slice.py --sheet cuts the result.
SCENE_EXPLODE = (
    "Redraw the input image (a pixel-art room) as a sprite sheet of its objects: every separate object of the room "
    "drawn on its own, whole and complete (also the parts that other objects hide in the room), in exactly the same "
    "pixel-art style, palette, lighting and pixel size, and at the same scale relative to each other as in the room. "
    "Lay them out in rows with wide gaps of empty background between them; no object touches another or the edge. The "
    "whole background is one flat solid pure green #00FF00: no walls, no floor, no shadows on the ground, no frames, "
    "no labels. Objects to include, each once: "
)
ARCADE_OBJECTS = (
    "the leather chesterfield sofa (empty), the woman sitting on it (only her, in her sitting pose, without the sofa), "
    "the low coffee table with the soda can and the bowl of snacks, the rug, the teal arcade cabinet, the amber arcade "
    "cabinet, the drinks vending machine, the TV with its wall bracket, each of the five framed posters, the two "
    "hanging plants, the small wall shelf with bottles, the tall potted plant, and each item on the recess ledge "
    "(cartridges, figurine, small plant, two cocktails, game boxes, handheld), the drink rail with its glasses. The "
    "arcade and TV screens stay flat black, the marquees blank, no readable words."
)

# The passer-by's walk cycle (phase 10, round 3): two steps walked oddly, so four frames of the same walker, the
# references being the two frames of the crowd sheet (out/crowd/crowd-5.png, -6.png).
WALK_CYCLE = (
    "A sprite sheet of a walk cycle, in exactly the same pixel-art style, palette, pixel size and character as the "
    "input images: the same person in a long dark coat with a shoulder bag, walking to the right in profile under the "
    "same open dark umbrella with a magenta neon rim light. Four frames in one row, left to right, evenly spaced with "
    "wide gaps, every frame the same scale, the head and the umbrella at the same height in all four (only a slight "
    "bob): (1) contact, the right leg forward, heel down, the left leg back; (2) passing, the left leg swinging "
    "forward past the standing right leg, the body a little higher; (3) contact, the left leg forward, heel down, the "
    "right leg back; (4) passing, the right leg swinging forward past the standing left leg. The arm with the "
    "umbrella stays still, the coat swings a little with the legs. The background is one flat solid pure green "
    "#00FF00 with nothing else on it, no ground, no shadows, no letters."
)
# Round 4: facing the camera she looked posed; she turns toward the coffee table (an edit of the pick of ARCADE_JUNO).
ARCADE_JUNO_TURN = (
    "Edit the input image and change only the woman sitting on the sofa: turn her about 30 degrees to her left, toward "
    "the low coffee table on the right of the image, as if she were sitting with friends around it. Her hips and "
    "shoulders turn toward the table, her head turns that way too, her crossed legs come off the front of the cushion "
    "pointing toward the table (down and to the right of the image), her boots on the floor between the sofa and the "
    "table. She still sits deep in the same seat cushion with her back half against the backrest, the pink martini "
    "held low in her lap, the same character, outfit, dim barely drawn face and lighting. Everything else stays "
    "exactly the same, pixel for pixel: the sofa, the table, the room, the light."
)

# Phase 11a, round 2 (user, 2026-12-14): the skill bottles, the bar tools and the display shelf's showpiece cocktails
# as generated sprite sheets in the style of the counter bottles (`sheets/counter-bottles-ref.png`, cut from
# `out/scene-bar2-violet.png`: dark tinted glass with a neon rim, a dark label with one simple glowing neon icon). The
# room itself is the second reference. sprites.py cuts them and snaps them to the wall's grid.
BAR_SHEET_STYLE = (
    "A sprite sheet in exactly the same pixel-art style, palette and pixel size as the bottles in the first input image "
    "(the bottles standing on the counter of a small neon bar, the whole bar is the second input image): crisp pixels, "
    "hard edges, no blur, a little ordered dithering; dark tinted glass with deep shadows, a thin bright neon rim light "
    "(magenta on one side, teal or violet on the other) tracing the silhouette, a few small hard glints on the glass, "
    "low-key and moody, lit by the room's magenta, violet and warm amber light. The whole background is one flat solid "
    "pure green #00FF00 with nothing else on it: no shelf, no counter, no floor, no shadows on the ground, no frames, no "
    "grid lines. Every object stands alone, upright, seen straight from the front at eye level, with wide gaps of green "
    "between them; none touches another or the edge. No text, no letters, no numbers, no brand logos anywhere. "
)
BOTTLES_SHEET = BAR_SHEET_STYLE + (
    "Sixteen liquor bottles, all at one common scale with real proportions between them (a beer bottle is shorter "
    "and slimmer than a whisky bottle, a liqueur bottle is squat), standing on one invisible baseline per row, in "
    "two rows of eight. Each bottle has a dark label (near black, navy or plum) with ONE simple glowing neon icon on it, "
    "drawn like the martini glass, the cat, the waves and the triangle on the reference bottles: a few bold strokes, "
    "one neon color, no words. The bottle's shape and glass show how strong the drink is: beer, wine, liqueur, spirit, "
    "cask strength. Top row, left to right: "
    "(1) a tall slim absinthe bottle, dark green glass, green liquid, a wax-sealed cap, neon green icon: a key; "
    "(2) a square-shouldered whisky bottle with a wooden-topped cork, clear glass, pale blue liquid, neon violet icon: a "
    "window of four panes; "
    "(3) a round crystal decanter with a glass stopper, amber-orange liquid, neon violet icon: a puzzle piece; "
    "(4) a broad whisky bottle with a cork, golden liquid, neon violet icon: a lightning bolt; "
    "(5) an absinthe-style bottle with a long neck, cyan liquid, wax seal, neon green icon: a padlock; "
    "(6) a rum bottle with a short neck and a cork, amber liquid, neon pink icon: two plus signs side by side; "
    "(7) a square gin bottle with a screw cap, violet liquid, neon pink icon: a hash sign (#); "
    "(8) a tall vodka-style bottle with a long neck, deep purple liquid, neon violet icon: a small dot inside a ring. "
    "Bottom row, left to right, weaker drinks: "
    "(9) a squat round liqueur bottle with a wax-dipped cap and drips, indigo liquid, neon amber icon: a globe; "
    "(10) a tall square liqueur bottle, blue liquid, neon amber icon: a paint brush; "
    "(11) a liqueur bottle with a rounded body, pink liquid, neon amber icon: a mountain peak; "
    "(12) a short liqueur bottle with a stopper cork, red liquid, neon amber icon: a ticked checkbox; "
    "(13) a slim wine bottle with a foil capsule, dark glass, purple wine, neon green icon: a flame; "
    "(14) a burgundy wine bottle with sloping shoulders and a foil capsule, dark green glass, golden wine, neon green "
    "icon: two arrows pointing opposite ways; "
    "(15) a brown glass longneck beer bottle with a crown cap, neon cyan icon: a paper plane; "
    "(16) a green glass longneck beer bottle with a crown cap, neon cyan icon: a speech bubble."
)
TOOLS_SHEET = BAR_SHEET_STYLE + (
    "A bartender's tools, all at one common scale, in one row with wide gaps: (1) a steel cobbler cocktail shaker with "
    "its cap; (2) a long bar spoon with a twisted handle, standing upright in a small glass; (3) a double-cone steel "
    "jigger; (4) a Hawthorne strainer lying flat on its side, seen from the front, its spring coil showing; (5) a tip jar: "
    "a glass jar with a few coins and folded banknotes inside, a dark label with a neon pink star icon; (6) a steel ice "
    "bucket full of ice cubes, with tongs. Polished steel reflects the magenta and teal neon."
)
SHOWPIECES_SHEET = BAR_SHEET_STYLE + (
    "Six beautiful show cocktails for a lit display shelf, each a little jewel, all at one common scale, in one row "
    "with wide gaps, detailed like a cocktail poster in pixel art: faceted glass with bright glints, ice with "
    "highlights, the liquid glowing a little. (1) the house signature: a tall elegant martini glass with a long stem, "
    "a glowing hot-pink drink, a dark cherry on a pick, a sugared rim with a few sparkles; (2) a negroni in a cut-crystal "
    "rocks glass with one big ice cube and an orange peel; (3) a mojito in a highball glass with crushed ice, mint "
    "leaves and a lime wheel on the rim; (4) a margarita in a coupe with a salted rim and a lime wheel; (5) an old "
    "fashioned in a heavy rocks glass with an amber drink, an orange slice and a cherry; (6) a blue lagoon in a "
    "hurricane glass with a paper umbrella and a straw."
)
BAR_SHEET_FINAL = (
    " Redraw the third input image (a draft) as the final version: keep exactly the same objects, order, layout and "
    "scale, sharpen them into small crisp pixels with fine detail (glints on the glass, the label edges, the neon icons "
    "clean and bold); the background stays one flat solid pure green #00FF00; no letters."
)

# Phase 13: the counter seen from the guest's stool, shared by the close-up panels, and the things that stand on it.
COUNTER = (
    "Highly detailed pixel art in exactly the same style, palette and lighting as the input image (a small dark neon "
    "bar): late-80s PC-98 adventure games and modern cyberpunk pixel art, small crisp pixels, hard pixel edges, no blur, "
    "no anti-aliasing, ordered dithering. A NEW camera, not the straight-on view of the input image: the first-person "
    "view of a guest at the bar counter from a HIGH viewpoint, the camera well above the counter and tilted down by "
    "about 30 degrees, a wide landscape composition with clear perspective. The lower 60 percent of the image is the top "
    "of the counter seen from above: deep plum lacquered wood, planks and edges converging toward a vanishing point, pink "
    "and violet neon reflections, a brass trim along the far edge; it is completely EMPTY. Beyond the far edge we look "
    "DOWN into the bartender's side: the dark floor where the bartender stands, a rubber mat, and only the lower part of "
    "the back bar of the input image (its wooden cabinet doors and drawers, the bottom row of bottles, a warm amber strip "
    "light). No high wall, no window, no TV, no lamps: they are above the frame. The middle, where a bartender stands "
    "behind the counter, is calm and uncluttered. Muted and moody, shadows deep violet. No people, no characters, no "
    "hands, no animals, no readable letters or words anywhere."
)
COUNTER_SHEET = BAR_SHEET_STYLE + (
    "Things standing on a bar counter, all at one common scale, all seen from the same slightly-above front angle, in "
    "four rows with wide gaps of green between them. Row 1: six small shot glasses full of liquor, each a different "
    "color: hot pink, violet, cyan, amber, green, pale rose. Row 2: six of the same shot glasses, completely empty. "
    "Row 3: a full rocks glass with an amber drink and an ice cube; the same rocks glass empty; a full coupe glass with "
    "a pink drink; the same coupe empty. Row 4: a round cork coaster "
    "with a pink ring; a small brass card holder with a few blank cream cards standing in it; a closed menu booklet with "
    "a plum leather cover and gold corners, lying flat, no writing; an OPEN menu booklet lying flat, two completely "
    "blank dark plum pages with gold corners and a stitched spine, large."
)
COUNTER_HER = (
    "Edit the first image (a pixel-art view over a bar counter): draw the bartender from the second image standing "
    "behind the counter, in the middle. " + SAME +
    "She stands on the floor behind the counter, relaxed, her gloved hands resting on the far edge of the counter, "
    "seen from the same high viewpoint as the image (we look slightly down at her), looking up at the viewer with a calm "
    "small half-smile. The counter hides her below the hips; her head is near the top of the image, fully inside it, and "
    "she takes about a quarter of the image's width. She is lit by the bar: warm "
    "amber from behind, violet shadows, a magenta rim light, a soft shadow and reflection of her arms on the lacquer. "
    "Keep everything else of the first image exactly as it is: the same framing, the same counter, the same bar, the "
    "same pixel size. The counter stays empty apart from her arms. No text."
)
COUNTER_FINAL = (
    " The first image is the chosen draft: keep its composition, camera, perspective and layout exactly, and sharpen it "
    "into small crisp pixels with fine detail."
)
COUNTER_SHEET_FINAL = (
    " Redraw the third input image (a draft) as the final version: keep exactly the same objects, rows, order and "
    "scale, sharpen them into small crisp pixels with fine detail; the background stays one flat solid pure green "
    "#00FF00; no letters."
)
# The project glasses (user, 2026-12-15): one empty glass per type, seen like the shelf's show cocktails; the same sheet
# filled with one flat liquid gives each glass its liquid mask, and code pours the project's own colors into it.
GLASSES_SHEET = BAR_SHEET_STYLE + (
    "Cocktail glassware and garnishes for a lit display shelf, all at one common scale, seen straight on from very "
    "slightly above like the glasses of the reference image, detailed like a cocktail poster in pixel art: clear glass "
    "with bright glints and a dark clean outline. Three rows with wide gaps of green. Row 1, all completely EMPTY and "
    "dry, no ice, no garnish: (1) a martini glass with a long stem; (2) a coupe; (3) a short cut-crystal rocks glass; "
    "(4) a tall highball glass; (5) a champagne flute. Row 2, also completely EMPTY: (6) a small shot glass; (7) a "
    "glass mug with a handle; (8) a carved ceramic tiki mug; (9) a brandy snifter. Row 3, small garnishes on their own: "
    "a dark cherry on a pick, a lime wheel, an orange slice, a curl of orange peel, a sprig of mint, a green olive on a "
    "pick, a purple drinking straw, a pink paper cocktail umbrella, one ice cube."
)
GLASSES_SHEET_FINAL = (
    " Redraw the second input image (a draft) as the final version: keep exactly the same objects, rows, order and "
    "scale, sharpen them into small crisp pixels with fine detail; the background stays one flat solid pure green "
    "#00FF00; no letters."
)
GLASSES_FILL = (
    "Edit the input image: pour liquid into every one of the nine glasses of the first two rows, filled to a little "
    "below the rim. The liquid is the same bright magenta-pink in every glass, with soft pixel shading (lighter at the "
    "left, darker at the bottom) and a clear surface line. No ice, no garnish, no bubbles. Change NOTHING else: every "
    "glass, its outline, its position, size and glints, the garnishes of the third row and the pure green background "
    "stay exactly as they are, pixel for pixel."
)
# The two flat pieces the panels lay their text on (user, 2026-12-15): the open booklet of the counter sheet and one of
# its business cards, seen exactly from above, so HTML pages sit on them squarely.
FLAT_STYLE = (
    "Highly detailed pixel art in exactly the same style, palette and pixel size as the input image, crisp small pixels, "
    "hard edges, no blur, no anti-aliasing. ONE object only, seen EXACTLY from straight above with no perspective at all: "
    "a perfect upright rectangle, every side parallel to the image's edges, centered, on one flat solid pure green "
    "#00FF00 background with a wide green margin. No letters, no words, no drawings in the blank areas. The object: "
)
FLAT_MENU = FLAT_STYLE + (
    "the OPEN menu booklet of the input image: two completely blank pages of very dark plum paper (almost black, calm and "
    "even, so light text reads on it) inside a plum leather cover with a stitched border and small gold corner pieces, a "
    "stitched spine down the exact middle. Wide landscape, filling most of the image."
)
FLAT_CARD = FLAT_STYLE + (
    "ONE blank business card of the card holder in the input image, much larger: warm cream card stock with a fine paper "
    "grain, a thin double rule frame near the edges in muted violet, a narrow hot-pink stripe down the left edge, the "
    "rest completely empty. Landscape, about 16 by 10."
)
COUNTER_OBJECTS = (
    "the woman (only her, waist up with her forearms, without the counter), the counter top alone, each hanging lamp, "
    "the neon martini sign, the shelf of bottles. No readable words."
)

# Round 2b (user, 2026-12-14): the label icons of draft-bottles-0 looked odd (big flat clip-art in a box), so the
# same sixteen bottles are tried with other label styles: `BOTTLES_SHEET` with its label sentence swapped.
BOTTLES_LABEL = (
    "Each bottle has a dark label (near black, navy or plum) with ONE simple glowing neon icon on it, drawn like the "
    "martini glass, the cat, the waves and the triangle on the reference bottles: a few bold strokes, one neon color, "
    "no words."
)
BOTTLES_LABELS = {
    "band": (
        "Each bottle wears a dark label band (near black, navy or plum) wrapped all the way around it, edged top and "
        "bottom with a thin dull metallic trim, exactly like the counter bottles of the first image; on it ONE small "
        "neon icon painted right on the band, no box or frame around it, about a third of the band's width, a few bold "
        "pixel strokes in one glowing color with a faint glow, like the cat and the triangle on the reference bottles. "
        "No words."
    ),
    "vintage": (
        "Each bottle has an old-fashioned liquor label in its own shape (oval, shield, arch, rectangle with cut "
        "corners), aged paper in a muted color (cream, dusty rose, sage, slate), an ornate thin border, a small round "
        "medallion in the middle with the icon drawn small in dark ink, a few rows of tiny unreadable squiggles for "
        "print under it, and a narrow neck label. The labels sit in the room's dim light, not glowing. No readable "
        "words."
    ),
    "etched": (
        "The bottles have no paper label: the icon is painted straight onto the glass in glowing neon paint, like a "
        "tiny neon sign on the bottle, a few bold strokes in one color with a soft glow on the glass around it; a thin "
        "foil band around the neck. No words."
    ),
    "crest": (
        "Each bottle has a deep-colored label (wine red, bottle green, navy, black) with a gold foil trim, shaped "
        "differently per bottle (shield, oval, tall rectangle, arch), and the icon stamped small in gold foil inside a "
        "little crest, catching the light with one bright pixel; a gold foil neck band on the strong bottles. No words."
    ),
}

# Phase 21: the counter scene again. Eight framings, one cheap draft each (generate.py counter2); refs: the bar as it
# is now (ref-bar.png) and her up close (ref-vesper.png).
COUNTER2 = (
    "Draw a NEW view inside the same bar as the first input image, in exactly the same art style, the same pixel size "
    "(chunky pixels as on a 512x341 canvas), the same violet-plum, magenta, amber and teal palette and the same "
    "lighting: highly detailed pixel art in the style of late-80s Japanese PC-98 adventure games and modern cyberpunk "
    "pixel art, small crisp pixels, hard pixel edges, no anti-aliasing, no blur, ordered dithering. The counter is the "
    "same dark lacquered counter with a glowing pink edge, not a golden one. Behind the bartender the same bar is "
    "recognisable: the bottle shelves, the lit display shelf, the neon signs, the brick wall. The bartender is the "
    "woman of the second input image. " + SAME +
    "The part of the counter nearest to us is EMPTY: a menu, a business card and six shot glasses will be placed there "
    "later. No other people, no readable letters, numbers or words anywhere. The image is filled edge to edge. "
)
COUNTER2_DIRS = {
    "stool": (
        "Framing: from a bar stool, facing her straight on, a level horizon. The counter top fills the lower 40 percent "
        "of the image in a gentle one-point perspective; she stands behind it, waist up, a little left of the middle, "
        "looking at us with a calm half-smile."
    ),
    "lean": (
        "Framing: a close shot, a level horizon. She leans on the counter with her forearms, face close and large, "
        "chin slightly lowered, looking straight at us with a sly smile; the counter top fills the lower third."
    ),
    "high": (
        "Framing: the camera higher than a sitting guest, looking down but with a level, symmetrical counter. The "
        "counter top fills the lower 60 percent of the image; she stands beyond its far edge, waist up, small enough "
        "to fit with her whole head, looking up at us."
    ),
    "corner": (
        "Framing: a three-quarter view of the corner of the counter, a deliberate cinematic diagonal: the counter turns "
        "a corner and recedes to one side. She stands behind it at one third of the width, turned slightly toward us; "
        "the wide near part of the counter is free."
    ),
    "pov": (
        "Framing: first person of a guest sitting at the counter. The near edge of the counter runs across the bottom "
        "with its padded brass-railed lip; at the far left and right edges a cork coaster and a napkin holder frame the "
        "view. She stands across the counter, waist up, in the middle."
    ),
    "along": (
        "Framing: from the end of the counter, looking along it: the counter runs away into the depth, lit by a row of "
        "hanging pendant lamps, bottle shelves along one side. She stands behind it in the middle distance, waist up, "
        "turned toward us; the near end of the counter is wide and free."
    ),
    "tabletop": (
        "Framing: looking down at the counter top from almost straight above the guest's side: the lacquered wood fills "
        "nearly the whole image, with neon reflections. At the top edge only her white-gloved hands, forearms and the "
        "lower part of her waistcoat are visible, hands resting on the counter. Her face is out of the frame."
    ),
    "spotlight": (
        "Framing: facing her, a level horizon, very dark and tense, as before a game of roulette: a single hanging lamp "
        "throws a cone of warm light onto the middle of the counter top in the lower half; she stands behind it half in "
        "shadow, lit from below, the bar barely visible around her."
    ),
}

# Phase 21: the pieces of the three close-ups, each drawn apart so the real bar stays behind them (generate.py
# counter3). Value: (reference pictures in out/, prompt, size).
_SPRITE = (
    "Pixel art sprite in exactly the art style, pixel size, palette and neon lighting of the input images: small crisp "
    "pixels, hard edges, no anti-aliasing, no blur, ordered dithering. The background is one perfectly flat pure green "
    "#00FF00, with no shadow, no gradient and no glow on it. No letters, numbers or words. "
)
_HER = _SPRITE + "The bartender of the input images, alone. " + SAME
COUNTER3 = {
    "her-lean": (
        ["draft-counter2-lean.png", "ref-vesper.png"],
        _HER + "Redraw only her from the first image, the same pose: leaning on a counter with both forearms, hands "
        "folded, face close, sly smile, looking at us. No counter, no room: the figure ends with a straight horizontal "
        "cut just under her forearms and hands.",
        "1536x1024",
    ),
    "her-menu": (
        ["draft-counter2-pov.png", "ref-vesper.png"],
        _HER + "Redraw only her from the first image, the same pose: standing straight, waist up, gloved hands folded "
        "in front of her, calm half-smile. No counter, no room: the figure ends with a straight horizontal cut just "
        "under her hands.",
        "1024x1536",
    ),
    "hands-shots": (
        ["draft-counter2-tabletop.png"],
        _SPRITE + "A sprite sheet of three pictures of the same bartender's torso without the head, seen from above and "
        "in front as in the input: black waistcoat, lilac-lit shirt sleeves rolled up, bare forearms, white gloves. "
        "Three rows with wide green gaps between them: (1) both hands folded and at rest; (2) one hand slid forward "
        "toward us, fingers on something flat, the other at rest; (3) both hands clasped tight, knuckles up, tense. "
        "Same scale and width in all three; no counter drawn.",
        "1024x1536",
    ),
    "counter-front": (
        ["draft-counter2-pov.png"],
        _SPRITE + "Only the near bar counter of the input image, seen from the guest's side, spanning the whole width "
        "from the left edge to the right edge: a dark plum lacquered wood top in gentle one-point perspective, a thin "
        "glowing pink line along its far edge, a padded front lip with a brass rail at the bottom. MATTE: absolutely no "
        "reflections, no streaks of light, no objects. It fills the lower 45 percent of the picture; everything above "
        "it is flat green.",
        "1536x1024",
    ),
    "counter-top": (
        ["draft-counter2-tabletop.png"],
        "Pixel art in exactly the style, pixel size and palette of the input. A dark plum lacquered wooden bar counter "
        "top seen from straight above, filling the whole picture edge to edge: planks running left to right, fine wood "
        "grain, a few small scratches and a ring left by a glass. MATTE and evenly dim: absolutely no reflections, no "
        "streaks or spots of light, no objects, no people.",
        "1536x1024",
    ),
    "shots": (
        ["draft-counter2-tabletop.png"],
        _SPRITE + "A sprite sheet of seven shot glasses seen from high above at an angle, all the same size, in one "
        "row of four and one row of three with wide green gaps: six thick glasses full of drink, each a different "
        "colour (pink, violet, teal, amber, green, pale rose), and one empty glass turned upside down.",
        "1536x1024",
    ),
    "menu": (
        ["draft-counter2-pov.png"],
        _SPRITE + "A sprite sheet of a bar menu seen straight on, three objects apart with wide green gaps: (1) the "
        "closed menu, a tall dark violet leather cover with gold metal corners and a small gold cocktail emblem; (2) "
        "one tall blank page of the open menu, dark parchment with a thin gold frame and the leather edge around it; "
        "(3) the thin side edge of the closed menu showing its stacked pages. No writing.",
        "1536x1024",
    ),
    "fingers": (
        ["ref-bar.png"],
        _SPRITE + "Two hands of the guest holding something up from below, seen from behind it: only dark silhouettes, "
        "almost black plum, with a thin neon pink rim light on one side. One picture of a left thumb and fingertips "
        "curling over an edge, one of a right thumb, far apart. Large and simple shapes; no sleeves, no skin detail.",
        "1536x1024",
    ),
    "card-holder": (
        ["draft-counter2-pov.png"],
        _SPRITE + "Two objects apart with a wide green gap, seen from the guest's side slightly above: (1) a brass "
        "business card holder with a thick stack of blank cream cards standing in it; (2) one blank cream business "
        "card seen straight on, flat, with a thin violet border.",
        "1536x1024",
    ),
}

# The card handed over, three frames of the lean with room for a full arm (ref-lean-wide.png: her small and left on
# green, generate.py counter3 refs). Two variants each. The accepted pictures of the card close-up are in
# sheets/closeup/, cut by closeup.py.
_REACH = (
    "The first image shows the same bartender leaning on a counter, placed small with free green space to her right "
    "and below. Redraw HER in that free space in a new pose, at exactly the same scale, the same face, hair and "
    "clothes. She reaches with HER WHOLE BODY: you must move her shoulder, torso and head with the arm, not only the "
    "hand. Her arm has natural adult proportions, never short or stubby: from shoulder to fingertips it is longer "
    "than twice the height of her head, with an upper arm, an elbow and a full forearm. Five fingers. No card, no "
    "holder, no counter and no other objects are drawn. Her other forearm rests flat on the counter. Pose: "
)
COUNTER3.update({
    "her-take": (
        ["ref-lean-wide.png", "ref-vesper.png"],
        _HER + _REACH + "the arm on the RIGHT side of the picture is stretched almost straight out to the right along "
        "the counter, its shoulder pushed out after it, thumb and forefinger pinching at counter height far to the "
        "right, as if taking the top card out of a holder; her head tilts and she glances that way with a smile.",
        "1536x1024",
    ),
    "her-slide-near": (
        ["ref-lean-wide.png", "ref-vesper.png"],
        _HER + _REACH + "the arm on the RIGHT side of the picture has its elbow out and bent, two gloved fingertips "
        "pressed flat on the counter just in front of her, a little to the right (on a card that will be added "
        "later); she looks at us.",
        "1536x1024",
    ),
    "her-slide-far": (
        ["ref-lean-wide.png", "ref-vesper.png"],
        _HER + _REACH + "the arm on the RIGHT side of the picture is stretched straight FORWARD toward the viewer and "
        "a little to the right, sliding something across the counter to us: the arm is seen in perspective, the hand "
        "noticeably larger because it is nearer, two fingertips pressed flat, the hand well below the level of her "
        "other forearm, near the bottom of the picture; that shoulder drops forward, she looks at us, smiling.",
        "1536x1024",
    ),
})
# The guest's gloves: the precision model, after photographs of fitted leather gloves (out/ref-glove-1..5.png; other
# people's pictures, so not committed). The accepted gloves are the pose references.
_PHOTOS = (
    "The other images are photographs showing how a fitted leather glove is really cut, stitched and creased; take only "
    "the glove's construction from them, never their backgrounds, people, clothes or watch. The glove: thin black lamb "
    "leather fitted close to a slim hand, the three stitched lines on the back of the hand, a seam running along the "
    "side of every finger, soft folds where the fingers bend and at the palm, a short stitched cuff at the wrist. Every "
    "fingertip is closed rounded leather with its seam: a glove has NO fingernails, no nail shape and no oval highlight "
    "on a tip. It reads as black, with violet and magenta reflections of the bar and a thin neon pink rim light on one "
    "side, so it stays visible on a dark counter. Above the cuff, the edge of a dark coat sleeve; wrist and sleeve go "
    "down and leave the picture through the BOTTOM edge, not through a side. "
)
_REFS = [f"ref-glove-{i}.png" for i in range(1, 6)]
COUNTER3.update({
    "glove-hold-final": (
        ["../sheets/closeup/glove-hold.png", "../sheets/closeup/her-lean.png", *_REFS],
        _SPRITE + "Redraw the first image as finished pixel art, keeping its framing, its pose (a right hand holding a "
        "card from below, thumb across the lower right corner) and the flat pure blue #0000FF rectangle of the card "
        "exactly where and as large as it is, with no shading or drawing on the card. Pixel style and pixel size as in "
        "the first two images. " + _PHOTOS,
        "1024x1536",
    ),
    "glove-reach-final": (
        ["../sheets/closeup/glove-reach.png", "../sheets/closeup/glove-hold.png", *_REFS],
        _SPRITE + "Redraw the first image as finished pixel art, keeping its framing and pose (a right hand reaching "
        "forward and up to pick a card off a counter, fingers slightly apart, no card drawn). The glove and the sleeve "
        "are EXACTLY the ones of the second image: same leather, stitching, cuff, colours and pixel style; its blue "
        "rectangle is not part of this picture. " + _PHOTOS,
        "1024x1536",
    ),
})

# The menu close-up: the booklet open as a spread, closed, the phone's clipboard, and the guest's gloves holding them.
# Pages stay blank: the site writes on them.
_FRONT = (
    "Seen perfectly straight on, flat, with no perspective and no tilt: every edge is exactly horizontal or vertical. "
    "No writing, no letters, no pictures on the pages. Large and filling most of the picture. "
)
COUNTER3.update({
    "menu-spread": (
        ["draft-counter3-menu.png", "../sheets/closeup/glove-hold.png"],
        _SPRITE + "An open bar menu booklet in the leather, gold corners and colours of the first image: a landscape "
        "spread about 1.3 times as wide as it is tall, two identical tall pages of blank dark plum parchment side by "
        "side with a soft shaded spine gutter between them, each page with a thin gold frame and a wide clear field "
        "inside it, the leather cover showing around the pages and a few stacked page edges at the outer sides. " + _FRONT,
        "1536x1024",
    ),
    "menu-closed": (
        ["menu-spread-chosen.png", "draft-counter3-menu.png"],
        _SPRITE + "The same booklet as the first image, CLOSED: only its front cover, portrait, exactly as large and "
        "as tall as one half of that spread, the same leather and gold corners, with a small gold cocktail emblem in "
        "the middle, as on the second image. " + _FRONT,
        "1024x1536",
    ),
    "menu-clipboard": (
        ["menu-spread-chosen.png"],
        _SPRITE + "A bar's clipboard menu in the same materials and colours as the input: a portrait dark leather "
        "board about 0.62 times as wide as it is tall, a brass clip across its top, and one blank sheet of the same "
        "dark plum parchment with a thin gold frame held under the clip, the sheet covering almost the whole board. "
        + _FRONT,
        "1024x1536",
    ),
})
_HOLDING = (
    "The gloves and coat sleeves are EXACTLY those of the second image: same thin black leather with three stitched "
    "lines, seams and cuff, same colours, rim light and pixel style, no fingernails. The object held is one perfectly "
    "flat pure blue #0000FF rectangle with no shading, border or drawing on it. Sleeves leave the picture through the "
    "bottom edge. "
)
COUNTER3.update({
    "menu-hands-final": (
        ["../sheets/closeup/glove-hold.png", "../sheets/closeup/glove-hold.png"],
        _SPRITE + "Seen through the eyes of a guest holding an open menu up with BOTH hands: a flat blue landscape "
        "rectangle, 1.55 times as wide as tall, filling the upper part of the picture; the left hand holds its lower "
        "left corner and the right hand its lower right corner, only the thumbs lying over the front of the rectangle, "
        "small and close to the corners, the other fingers hidden behind it. " + _HOLDING,
        "1536x1024",
    ),
    "menu-hand-final": (
        ["../sheets/closeup/glove-hold.png", "../sheets/closeup/glove-hold.png"],
        _SPRITE + "Seen through the eyes of a guest holding a clipboard up with the RIGHT hand: a flat blue portrait "
        "rectangle, 0.64 times as wide as tall, filling most of the picture; the hand holds its lower right corner, "
        "only the thumb lying over the front, the other fingers hidden behind it. " + _HOLDING,
        "1024x1536",
    ),
})

# The shot game: a round tray that is spun, and the guest's glove with a shot (in hand, tipped up to the mouth, set down
# upside down). The drink is drawn pure green on a blue backdrop, so one drawing is recoloured for all six.
_GLASS = (
    "The hand, glove and coat sleeve are EXACTLY those of the first image: same thin black leather with three stitched "
    "lines, seams and cuff, same colours, rim light and pixel style, no fingernails; its blue rectangle is not part of "
    "this picture. The shot glass is thick clear glass like the glasses of the second image, seen through the same way. "
    "The whole background is flat pure blue #0000FF, also where it shows through clear glass. The sleeve leaves the "
    "picture through the bottom edge. No counter and no other objects. "
)
_SHOT_REFS = ["../sheets/closeup/glove-hold.png", "draft-counter3-shots.png"]
COUNTER3.update({
    "tray": (
        ["draft-counter3-shots.png", "../sheets/closeup/counter-front.png"],
        _SPRITE + "A sprite sheet of two objects apart with a wide green gap, both seen from above at the same angle as "
        "the glasses of the first image: (1) a large round serving tray for shot glasses, dark plum lacquer with a low "
        "polished brass rim and a small brass hub in the centre, a wide ellipse about twice as wide as it is tall, "
        "perfectly symmetrical, no handles, empty; (2) one small round coaster of dark leather with a brass edge, much "
        "smaller, at the same angle. No glasses, no writing.",
        "1536x1024",
    ),
    "glass-hold-final": (
        _SHOT_REFS,
        _SPRITE + "Seen through the eyes of a guest: the RIGHT gloved hand holds a full shot glass upright between "
        "thumb and fingers, lifted up toward us, the glass seen slightly from above. The drink inside is pure green "
        "#00FF00 in two or three shades of green. " + _GLASS,
        "1024x1536",
    ),
    "glass-tip-final": (
        _SHOT_REFS,
        _SPRITE + "Seen through the eyes of a guest drinking: the RIGHT gloved hand has tipped a shot glass up to the "
        "guest's own mouth. We look into the round open mouth of the glass from very close: it is large, in the upper "
        "middle of the picture, its near rim lowest, and the drink, pure green #00FF00 in two or three shades of green, "
        "slides down the inside toward us. The hand holds the glass from below and the right. " + _GLASS,
        "1024x1536",
    ),
    "glass-down-final": (
        _SHOT_REFS,
        _SPRITE + "Seen through the eyes of a guest: the RIGHT gloved hand sets an EMPTY shot glass down UPSIDE DOWN, "
        "wide rim at the bottom and thick base on top, holding it from above between thumb and two fingers, the glass "
        "seen slightly from above. No drink in it. " + _GLASS,
        "1024x1536",
    ),
})

# The shot game's own frames of her (phase 21): she leans on a counter whose top is drawn flat blue, so keying it out
# ends her body at the counter's far edge while her forearms and hands lie whole on it. The top row of the blue is that
# edge, put on the far edge of the shot game's table.
_AT_TABLE = (
    "Redraw only her from the first image, the same pose, face, expression and clothes, the same pixel size. She is "
    "behind a bar counter, close to us. The counter's top is ONE perfectly flat plane of pure blue #0000FF with no "
    "texture, no shading, no reflections and no objects, reaching from the left edge of the picture to the right edge "
    "and down to the bottom edge. Its far edge is a perfectly straight horizontal line at about 60 percent of the "
    "picture's height. Her body below that line is hidden behind the counter. Her forearms, elbows and gloved hands "
    "lie on the blue top in front of her, drawn whole with natural adult proportions: nothing of her is cut by the "
    "frame, no straight cut anywhere. Everything above the counter around her is flat green #00FF00. Pose: "
)
_SHOTS_HER = ["../sheets/closeup/her-{}.png", "ref-vesper.png"]
COUNTER3.update({
    f"her-shots-{pose}": ([_SHOTS_HER[0].format(pose), _SHOTS_HER[1]], _HER + _AT_TABLE + text, "1536x1024")
    for pose, text in {
        "lean": "leaning on the counter on both forearms, hands folded on it in front of her, sly smile, looking at us.",
        "chin": "both elbows on the counter, her fingers laced together and her chin resting on her hands, a curious "
        "smile, looking at us.",
        "arms": "arms crossed flat on the counter, her chin low just above her forearms, eyes on us from under her "
        "bangs, amused.",
        "cheek": "one elbow on the counter with her cheek resting on that gloved hand, the other forearm lying flat on "
        "the counter, a lazy curious smile, looking at us.",
    }.items()
})
