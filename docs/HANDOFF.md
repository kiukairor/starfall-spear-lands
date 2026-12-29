# Handoff: where the new Starfall stands

For any agent that continues this work without the first conversation. Last updated 29 December 2026. Update this page at the end of each piece of work.

## What the author decided

- **Look:** modern, realistic, made today. It is the main priority. The samurai duel and the Tokyo race are approved: "exactly the mood I wanted".
- They are **samples**, not the full story, and not connected to the main game.
- **Name:** Starfall. **Hero:** a normal pupil from south-west London; the player chooses age 12, 16 or 20.
- **Laptop first**, phone second.
- **Endgame** keeps the creatures, football and kart races, in smaller doses.
- **Glacius** gets a space-opera mood and a fight with a sword of light. Not to be built yet.
- Tokyo's driving is right as it is. Do not retune it.
- One place at a time: pictures first, then the author's yes.

## What exists

| | State |
|---|---|
| `docs/NEW-STORY.md` | The full route. Steps 1 to 4 and the London ending are written in detail; the other places are only outlines |
| `docs/ART-DIRECTION.md` | The look: rules, pictures, code to reuse, checks |
| `look-tests/duel/` | Playable samurai duel |
| `look-tests/tokyo/` | Playable race, 2.1 km, 62 seconds, winning and losing end |
| `look-tests/limoges/` | First look of one street in daylight, with a walk to the museum. **Waiting for the author's yes** |
| `look-tests/tools/` | Robots and checks for both |
| The main game (`index.html`, `js/`) | Still v0.28, old look, old story. Nothing changed yet, not even the name |

## Known problems

- **Speed:** on the author's laptop (a Mac), Tokyo drops from High to Medium by itself. It should stay on High. Never measured on a real graphics card. Look first at: the mirror (`ref`), the haze pass (`air`), the live cube picture on the car (`cube`), 4 samples, `dpr` 1.5.
- **Sound** has never been heard by the one who wrote it. No music yet.
- Shops in Tokyo repeat, and some upper walls are blank.
- Only one hero body exists. Three are needed.

## Lessons

- The author looks at **hands** first. Fingers must close around what they hold.
- Smoke and steam: thin, pale, never coloured by the brake lights.
- Milky night pictures came from too much lamp light and haze. Dark walls and more contrast fixed it.
- Sliding must gain time (about 5 seconds a race), or nobody does it.
- After each change, test losing and playing again, not only winning.
- `.bin` files are not served on public artifact pages. Models are stored as `.json` with base64.

## Next, proposed and not yet approved

**Limoges, today** (step 1 of the story): the street stands in `look-tests/limoges/`. After the author's yes: the museum room, the cup, ARIA's first words, the quiz.

New bodies: Microsoft Rocketbox (MIT, on GitHub) has 115 more, also children. `limoges/folk.js` and `walk.js` make any of them stand, walk and sit without sliding feet.

## Skills that helped

The three.js skills (lighting, materials, shaders, post-processing, performance) from `github.com/cloudai-x/threejs-skills`, MIT. They were installed on the cloud machine only.
