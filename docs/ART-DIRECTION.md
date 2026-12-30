# Art direction: the new mood

This is the look of Starfall from now on. Two playable scenes prove it, and the author approved both. When a rule here and an older page disagree, this page wins. The story is in `NEW-STORY.md`.

| | |
|---|---|
| ![](pictures/look-samurai-1.jpg) | ![](pictures/look-samurai-2.jpg) |
| ![](pictures/look-tokyo-1.jpg) | ![](pictures/look-tokyo-2.jpg) |

- `look-tests/duel/` : samurai Japan at dusk
- `look-tests/tokyo/` : modern Tokyo at night, in the rain

**Play both before you change anything.** Run `python3 -m http.server` in `look-tests`, then open `/duel/` and `/tokyo/`.

## The mood in one line

A film of today: real places, real materials, low warm light against cool dark air, and a normal teenager who does not belong there.

## Rules

1. **Real first.** Each place looks like a photo of that place. Old things appear only when the story goes to an old time. Collect three real photos before you build.
2. **One idea of light for each scene.** One warm source leads (paper doors, shop windows, low sun). The rest is cool and dark. No flat light that fills everything.
3. **The ground tells the story.** Wet stone or asphalt that mirrors the light, with puddles, cracks and joints. A clean flat floor breaks the picture.
4. **Real surfaces.** Photo textures with relief. Wear, seams, folds. No plain colours, no plastic shine.
5. **Dark, but readable.** The hero and the danger always stand out against something lighter. Never lose the player in black.
6. **Air.** Mist, drizzle or dust that glows near lamps. Far things fade.
7. **Few strong colours.** One or two accents in each scene: red maple and gold paper; neon and gold seams.
8. **Things move a little.** Leaves, cloth, rain, steam, people walking by.
9. **The hero is always from today.** Beige hoodie, dark trousers, headphones. In old places this contrast is the point.
10. **Hands and feet touch things.** Fingers close around a handle, feet stay on the ground. If it looks awkward, fix it before you add more.
11. **A film camera.** Low, close, slow. Soft background in quiet moments, wide and shaking a little at speed.
12. **A quiet screen.** White text, one plain font, small. No frames, no parchment, no ornaments.

## What goes

The watercolour look, the engraving look, the fantasy-village look, the spear as a symbol, rounded toy shapes, bright even daylight without shadow, decorated menus. The one exception is the toy world, which is fully toy on purpose.

## Mood for each place

| Place | Light | Ground and air | Accent |
|---|---|---|---|
| Limoges, today | Soft morning sun after rain | Pale stone, wet slate | Porcelain white, cobalt |
| China, about 1650 | Kiln fire in a dark workshop | Clay dust, smoke | Fire orange, blue glaze |
| Samurai Japan | Low sun, paper doors | Wet stone, leaves | Red maple, gold |
| Modern Tokyo | Neon and shop windows at night | Wet asphalt, drizzle | Gold seams, red lights |
| Glacius | Two suns, long shadows | Rock, ice, dust | The blue sword of light |
| Georgia, 1829 | Hazy forest sun | Mud, river, wood smoke | Dull gold |
| New York | Hard sun between towers | Steam, dry asphalt | Taxi yellow |
| Toy world | Bright studio light | Plastic, wood | All colours |
| La Réunion, Senegal, Kabylie | Strong sun, real nature | Lava rock; red earth; mountain stone | Sea; cloth; silver and coral |
| London | Grey evening, warm windows | Wet pavement | Bus red |

Samurai Japan, Tokyo and today's Limoges are built and approved. China is built and waits for a yes. The other rows are a first proposal.

## How it is made

Files are in `look-tests/`. The order matters: most of the mood comes from the first three.

| What | Where |
|---|---|
| Draw in high range (half float), grade once at the end: film curve, a little more contrast, cool shadows, dark corners, fine grain | `post.js`, last pass (`fin`) |
| Wet ground: a real mirror picture, blurred and broken by the relief, stronger in puddles | `duel/world.js`, `tokyo/skins.js` (`road`) |
| Light: one low warm sun against a weak cool light (duel); a map of all lamps seen from above, read by every surface (Tokyo) | `duel/world.js`, `tokyo/city.js`, `tokyo/glsl.js` |
| Contact shadows, glow, soft background | `post.js` |
| Light shafts (duel), glowing drizzle and speed blur (Tokyo) | `post.js` |
| Bodies, cloth that moves, hands on the sword | `duel/body.js`, `duel/moves.js` |
| Four quality levels that drop by themselves when it is slow | `LV` in `main.js` |

## Bringing it into the main game

- The main game uses a **changed three.js r149** as a global script. The tests use **r180** as modules. Do not copy light values across: r180 counts light and colour differently. Match by eye, with pictures side by side. Do not swap the engine version as a side effect.
- The passes in `post.js` and the shader code in `glsl.js` are plain GLSL and are the easiest parts to move. `js/gfx.js` and `js/look.js` are where they belong.
- **One place at a time.** Finish it, show pictures, wait for a yes, then start the next one. Do not repaint the whole game at once.
- The laptop comes first. The phone must work, at a lower quality level.

## Twelve things instead of "realistic"

From two short videos the author chose (youtube.com/watch?v=FGpDUv2Lark and youtube.com/watch?v=RsUVvO-knGo). Both show one scene that becomes real in twelve steps. **The shapes never change. The surfaces and the light do.** Check every place against this list:

| Step | What to look for in a picture | In our engine |
|---|---|---|
| 1. Procedural texture | **Dirt with a reason:** mud at the bottom of walls and doors, broken plaster, rust, cracks in the road, tyre marks | `wear.js`: pavement, brick with soot, chipped paint, cars with mud and rust, tent cloth. Use it in every new place |
| 2. Normal map | Stones, planks and cloth one can feel | `skins.js`, photo textures |
| 3. Roughness | Dusty paint is dull, chrome and wet ground shine, **in the same picture** | `skins.js`; often one value for a whole wall |
| 4. One low, warm sun | Long shadows, one side of the street dark | `sun`, `sunC` in `site.js` |
| 5. Soft shadows | Things stand on the ground | yes |
| 6. Ambient occlusion | Dark gaps, dark under cars | `post.js` |
| 7. Light through thin things | Leaves, paper, flags, awnings glow against the sun | leaves only; also needed for cloth and paper |
| 8. Reflections | Puddles as mirrors, broken by cracks and dirt | `floor.js` |
| 9. Fog with sun in it | The end of the street disappears in light | `air` of each place |
| 10. Bloom | Lamps and signs glow, white walls do not | `post.js` |
| 11. Motion blur | Only when something is fast (horse, car, canoe) | not built |
| 12. Film colours | One mood for the whole picture | `post.js` |

Water also needs light patterns on its bed (caustics): not built. Fine bright edges against the sun (rim light) help people stand out.

**Life in a street**, from two videos of a new open-world game (StP06NrDXP8, Cl4lkmS_iz4): many people in **groups** who do things (talk, carry, wait, sit); things that belong to them on the ground; footprints; wires, poles, bins and signs in every view. Each person reacts in a different way: one is angry, one is afraid, one films with a phone.

## Life and edges (30 December 2026)

From eight more videos the author chose. What was missing most is built, for all places at once:

- **Living faces** (`face.js`): the bodies always had 20 small bones in the face and nobody used them. Now everybody blinks, eyes look at the one who speaks or at the nearest person, lids follow the eyes, lips shape words, brows move. `person.mood`: `smile`, `sad`, `angry`, `fear`, `pain`, `tired`, `ask`, `hard`. Without a mood, the line itself gives a small one (`tone()`: a question lifts the brows, three dots make sad). `person.watch` = a person, a point, or null: whom the eyes follow. Beyond 14 metres faces rest.
- **Soft edges** (`Build.box` in `kit.js`): every box near the ground has rounded edges of a few millimetres. No extra points, only a few triangles more (New York: 12%). `Build.soft = false` turns it off.
- **Rubbed edges, dirt at the foot of walls** (`rubbed.js`): written into the light of three.js itself, for everything built from photographs. A place says `wear: [rub, dirt]` (0 to 1) or `wear: 0` when it is new and clean.
- **Feet that stay** (`lock` in `folk.js`): a foot that carries weight does not move. Too far away, it takes a small step. Measured: walking slid 12 cm a second, now 0. The body leans when it speeds up and brakes.
- **What feet and wheels throw up** (`underfoot.js`): a place says `under: ['wet' or 'dust', how bright, colour]`.

All of it together costs about 5% more time for a picture (measured in software, not on a real graphics card).

Still open from those videos: more real parts on simple things (hinges, gaps, handles, gutters), scanned plants and rocks near the camera (Poly Haven, CC0; the site must be allowed first), loose ends of cloth that swing, simpler shapes far away for speed. Method that worked: the same camera before and after, side by side, and a look from close.

## Marks from an independent look (29 December 2026)

A second pair of eyes took its own pictures of 22 levels and gave marks (10 = a big-budget game of today). Before the work of that day:

| Mark | Levels |
|---|---|
| 7 | the old street in Limoges |
| 6.5 | the school in Japan |
| 6 | station, New York, museum, creek |
| 5.5 | China, town hall, rapids, Place de la République, ship |
| 5 | the ride, Nagasaki, clocks |
| 4.5 | La Réunion, garage, Beaubreuil, printing room |
| 4 | home, theatre, roof |
| 3 | the tower in Tokyo |

Then New York and Georgia were built again with `wear.js` (creek, printing room, ride, rapids). They have no new mark yet. The tower and the roof were built again on the same day. The grandparents' room followed (paper on the walls, photos and a view taken inside our own game, a real clafoutis). **Weakest now: the theatre**, then La Réunion, the garage and Beaubreuil. What the best levels do: photo textures with relief, a real ground, one warm light against cool shade, and people and things within three metres of the path.

## Check before you call a place done

- [ ] Put a picture next to the four above. Does it look like the same film?
- [ ] Put it next to three real photos. What gives it away?
- [ ] Can you say in one word where the light comes from?
- [ ] Is the hero easy to see within one second?
- [ ] Look closely at hands, feet, faces and cloth.
- [ ] Look at it in motion, not only in a still.
- [ ] Do all quality levels keep the mood?
- [ ] Is every source and licence in the credits?

## What the hero wears (decided by the author, 29 December 2026)

| Where | Clothes |
|---|---|
| Cold or mild places, and the city | The grey hoodie, headphones over the hood |
| **Warm places:** La Réunion, Dakar | **A black shirt with the number 10 on the back, and a hat.** The headphones hang around his neck |

In the code: a place with `warm: 1` gives him these clothes (body `data/hot.json`, hat and headphones in `folk.js`). Kabylia is in winter, so he wears the hoodie there. His face and voice stay the same everywhere.

Only in the toy world he is not himself: there he is a small toy with a big head (`toy-hero.js`), in the picture of an old game with real light (the author, 30 December 2026: "we need to fake the character design as well, so that it fits better").
