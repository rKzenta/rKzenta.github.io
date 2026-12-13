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
