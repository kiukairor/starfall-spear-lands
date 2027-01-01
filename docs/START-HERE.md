# Start here (handover, 31 December 2026)

For the main agent of the author. You last knew the game before the new direction. **Almost everything you remember is the old game.** Read this page first, then `NEW-STORY.md`, `ART-DIRECTION.md` and `HANDOFF.md`.

**Branch: `wouahhh`.** Make your own branch from it. **Folder: `look-tests/limoges/`** (first files: `index.html`, `main.js`; one file for each chapter).

## 1. The old style is over

| Never again | Now |
|---|---|
| The farmer, the spear, the castle, the queen, the lantern keeper | A normal teenager of today: grey hoodie, headphones |
| Watercolour, engraving, old paint, parchment, ornaments | **A film of today**: real places, real materials, one warm light in cool air |
| Bright, even daylight, plastic, rounded toy shapes | Dirt with a reason, wet ground, soft shadows, faces that live |
| The name "Spear Lands", the look of v0.28 | **Starfall** |

The author was very clear about this. If your own notes or a comment in the code say something else, they are wrong. The only place that may look like a toy is the toy world.

**Look at these before you draw anything.** Your work must look like the same film:

| | |
|---|---|
| ![](pictures/look-samurai-1.jpg) | ![](pictures/look-tokyo-1.jpg) |
| ![](pictures/now-senegal-arena.jpg) | ![](pictures/now-lille.jpg) |
| ![](pictures/now-kabylia-mountain.jpg) | ![](pictures/now-limoges-cellar.jpg) |
| ![](pictures/now-la-reunion.jpg) | ![](pictures/now-shops.jpg) |

The toy world: ![](pictures/now-toy-races.jpg)

(The first two are approved by the author. The `now-` pictures show the newest places; he has not played all of them yet.)

## 2. Where the game is

**The game is `look-tests/limoges/`**, with the race in `look-tests/tokyo/`. The whole story can be played there from the museum to the last picture. Work there.

`index.html` and `js/` in the root are the **old game** v0.28 (old engine, old look). Do not build there and do not copy its pictures. Bringing the new game to the front page is a separate step: ask the author first.

To run it: `cd look-tests && python3 -m http.server 8124`, then open `http://localhost:8124/limoges/`. The menu "Places" opens every chapter.

**Order of the story:** museum → china → nagasaki → school → garage → clocks → the race → tower → roof → (shop) → ship → creek → press → ride → rapids → newyork → toys → bedtime → stage → newyork again (shop, food) → skyride → reunion → dakar → wave → laamb → (shop) → terrace → village → (mountain) → lille → mill → liftoff → orbit → wish → (dark, darkyork, darkhome, cell: only after bad choices) → glacius → last → cellar → after → london. Outside the story: `tour` (six more races).

## 3. State of the newest parts

| Part | State |
|---|---|
| Canoe, wrestling arena, La Réunion, shops and food, music, cellar and new ending, mountain in Kabylia, Lille | Built, with voices, played through by a robot |
| **The Grand Tour, six races** (`tour.js`, `race-*.js`) | Built, with voices and its own music for each race. All six raced to the end by a robot after merging, the shelf played with real keys. Not yet played by hand |
| All of it | Hardly played by hand, never measured on a real graphics card, sounds and music never heard by the one who made them |

## 4. What comes next (the author's order, 31 December 2026)

**The new look is approved (the author, 1 January 2027: "i have tested all the new look and they should go in the main game").** It is part of the game and on from the start; the key L and the button "Look" still show the old one. Places that have it: the list `PILOT` in `look-tests/limoges/look2.js`. Sections of `HANDOFF.md` that still call it a proposal were written before this.

**Order of the next tasks (the author, 1 January 2027):** first the new opening with Papi and the enemy cars in the Tokyo race, together; then more realistic fights; then the small repairs in the new places. The better-looking heroes are parked. **After that, only when the author says so:** the 18 points of his play-through in `PLAYTEST-TODO.md`.

**Built (1 January 2027, the author has not played it): the small repairs in the new places.** Tab does nothing bad while one plays; the chooser no longer catches touches while it fades; the driver who climbs out in the Tokyo race is a person; the old man's head and short hair shine less; in the city that waits the robots keep their things and walk round the table; the pounder in China is out of the way; the officer's face can be read; London's kitchen is a little less flat. Not done: the dark court in Beaubreuil. See `HANDOFF.md`, "Helper report: the small repairs".

**Built (1 January 2027, a proposal, the author has not played it): more realistic fights, part 2.** Behind the look switch, in the school in Tokyo, New York and the tower: a guard with the whole body, waiting between blows, a knee and a hand on the floor after a heavy hit while the other waits, and people who watch and step back (`fight3.js`; numbers in `FEEL` in `fight2.js`). The robot wins and loses as before. See `HANDOFF.md`, "Helper report: the fights, part 2".

Done: the Grand Tour with voices and music; loops, corkscrews, flights and figures in the air; the Bedtime Cup without stunts again, and the Bedtime Cup 2 with them. **Cup 2 and the Grand Tour are a bonus** (the author, 31 December): the menu shows only the Bedtime Cup until one has been first in each of its first three races. In testing mode everything is in the menu.

1. **The fights: done** (the author still has to play them). Everybody bows in the Tokyo school, the first opponent can be won, the hammer stops at the body; La Réunion is readable now. See `HANDOFF.md`, "The fights, reworked".
2. **The AI world: done** (the author still has to play it): robots, a city of glass, "find the robot that lies", porcelain as the secret. See `NEW-STORY.md`.
3. **Dialogues: done** (first pass over the whole story): the hero talks like a child of 11. Rules in `HANDOFF.md`, "How the hero talks".
4. **The joke with the cheese: done.** He finds the box in the Lumen and carries it from country to country (`stinks()` in `food.js`).
5. **More levels for Shiyo: done.** “Shiyo’s own lands” (`shiyo-lands.js`): four lands where he runs himself, flies on his leaves and breathes fire. See `HANDOFF.md`.
6. **Lille and Roubaix: reworked.** The street is now the big street fair, with stalls, flags, people, a brass band and two dancing giants; the hero is the legs of one of them. See `HANDOFF.md`.
   **Done (31 December):** in the races one can fall off at the sides of loops, bridges and jumps, drives back by oneself, and is put back only if there is no way back. Every loop (except in space) has a way past it on the right, and nobody is pulled to the side any more. Sir Tock and the Ladybird have many more scenes (`Duo` in `tour.js`). From the shelf and from the end of each race one menu leads to every other race, the theatre and Shiyo's lands (`ways()` in `tour.js`).
   **Done (31 December):** helpers in every race (a rocket is a rocket boost); New York without blinking shop windows; Mafate with the faham, Shiyo's tree and the eggshell; the boat in Senegal is pulled with a rope; words in capital letters are spoken, not spelled.
   **Done (31 December):** Beaubreuil rebuilt after the author's photographs; the yard of the school Gérard Philipe with the football match for the ship; before it, the basketball evening of 1993 in Beaublanc with Richard Dacoury and Yann Bonato. See `HANDOFF.md`, "Beaubreuil, the school yard and the hall".
   **Next:** more of Voss's people. Later, not urgent: a race through the old tunnels under Limoges and past its famous station.
   **Known bugs, repaired (31 December, late evening, the author: "go tower"):** in the Tokyo tower (`tower.js`) men lay on the floor before anybody had fought, and one floated outside the big window. The cause: the building moves around the hero, but a man on the floor did not move with it, so the beaten men of one floor came along to the next one, and those who had just spoken slid sideways through walls and windows. The whole tower was checked again with a robot and with real keys; the author has not played it yet. See `HANDOFF.md`, "Helper report: the tower, men on the floor".
7. More of Voss's people in other places. **Built (31 December, a proposal):** a kit for every place (`voss-kit.js`), a third group at the lava of La Réunion, two hikers in Mafate, and Voss himself seen once from far away. See `HANDOFF.md`, "Helper report: more of Voss's people". The new places of Beaubreuil still have to be played by the author.
   **Built (31 December, a proposal):** New York: two of Voss's men in trench coats check every drain of the avenue (`agents-ny.js`). See `HANDOFF.md`, "Helper report: Voss's people in New York".
   **Built (31 December, a proposal):** the machine of Voss in the museum, the scene that was missing in the first chapter (`museum-voss.js`; its first line is the switch). **Switched on by the author (31 December, late evening: "Museum on")**, `SCENE3 = true`. See `HANDOFF.md`, "Helper report: the machine in the museum".
   **Built (31 December, a proposal):** Senegal and Kabylia, without any fight: two with metal detectors on the beach of Ngor, who buy a surf lesson from Awa and float away; two in wool hats in the village, who sit at Nna Ouardia's table and are sent the wrong way. See `HANDOFF.md`, "Helper report: Voss's people in Senegal and in Kabylia".
   **Built (31 December, a proposal):** Roubaix: two of Voss's people have a stall at the street fair and step back from the cheese; Big Odile chases them into the mussel shells. The AI world: two false robots with cardboard boxes, sent to the end of a very long queue by a wish. See `HANDOFF.md`, "Helper report: Voss's people in Roubaix and in the AI world".
   **Repaired (31 December, evening):** the faults that the builders of these seven scenes had named themselves: one can always score against Yanis now, walking past the two in Mafate works, the cameras, the hats, Voss further away and in a long coat. No new scenes and no new lines. The museum scene was switched on by the author afterwards. See `HANDOFF.md`, "Helper report: repairs of the Voss scenes".
8. **No longer parked: the author said "go parked ideas" (31 December, late evening), all three are being built now.** They were: a race through the old tunnels under Limoges and past its famous station (not urgent; look at real photographs first), choose your hero (girl or boy, skin, style; then Tonton changes too), jiu-jitsu in the darkness.
   **Built (31 December, a proposal):** jiu-jitsu in the darkness. See `HANDOFF.md`, "Helper report: jiu-jitsu in the darkness".
   **Built (31 December, night, a proposal): choose your hero, step 1.** The chooser "Who are you?" before the museum, the girl, five tones of skin, three styles, Tata for Tonton (`hero.js`). Texts and voices are the next two steps. See `HANDOFF.md`, "Helper report: choose your hero".
   **Built (1 January 2027, a proposal): choose your hero, repairs and step 2.** The girl wears the hero's grey hoodie with the hood up; all five tones of skin are even; the toy hero, the drawing on the torn page and the old photograph follow the choice; every line about the hero or Tonton has a second version for a girl, in one table (`hero-words.js`). **Step 3, the voices:** the girl, Tata and the second versions of the others are recorded (1221 lines, 20.8 MB more, loaded only for a girl); no old recording changed; the two new voices were chosen from measurements and still have to be heard by the author. In the Tokyo race a girl hears her own voice (one line of `tokyo/main.js`, allowed by the author on 1 January 2027); the driver's body there is still the boy. See `HANDOFF.md`, "Helper report: choose your hero, the repairs of step 1 and the texts".
   **Parked (the author, 1 January 2027: "we will come back to it later"): better-looking heroes.** A first study with candidates is finished; nobody has been chosen and nothing is built. The male heroes with the two darkest tones of skin look good and stay as they are. The other choices do not look good to him: "not due to bad graphics", the heroes themselves are not nice to look at. So: the face, the hair and the style of the other choices, not the light or the textures. Do not start before he brings it up again.
   **Built on 1 January 2027, the author has not seen it yet: the new opening before the museum** (place `opening`, file `opening.js`; a plain address starts there). Papi and the hero walk through the old town of Limoges. See `NEW-STORY.md`, "Scene 0", and `HANDOFF.md`, "The walk with Papi".
   **Built (1 January 2027, a proposal, the author has not played it): enemy cars in the Tokyo race.** The author wanted cars of the enemy that attack, and crashes. Voss's drivers now attack one at a time with a warning (they swing out, the lights flash, a horn, a mark `!` on that side), ram from the side or brake in front, and let go again; a black car that misses, or that the hero pushes into the wall or into traffic, crashes, stops at the side, and the driver climbs out and shakes a fist (`look-tests/tokyo/drive.js`: `plot`, `crash`, `wreck`; the pictures: `wreck.js`; `main.js`). How the hero's own car drives is not changed (rule of the author). Nobody gets hurt: cars break, drivers climb out. See `HANDOFF.md`, "Helper report: enemy cars in the Tokyo race".

   **Built (31 December, night, a proposal):** the race through the tunnels, on foot, against three kids of Beaubreuil, from a cellar to the door of the clock tower of the station (`tunnels.js`, menu "The tunnels race"; not in the order of the story). See `HANDOFF.md`, "Helper report: the tunnels race".
   **Decided by the author (31 December): "You can add this new race to the grand tour."** Done: it stands on the shelf of the Grand Tour after the last tin (an arch of toy blocks with a lamp, label "The Tunnels, on foot", no lid), it is in the menu from each race to every other one (`ways()` in `tour.js`), and from its end one goes back to the shelf. It stays in the menu "Places", and it is still not in the order of the story.

**Questions the author has not answered yet:** the rap with the voice or without words? Émile (19, carried the coal) as the first person who disappeared? The new fights in the school: right, too easy or too hard? Is Lille right after Kabylia, for everybody?

## 5. How to work here

- Write to the author in **simple English, short sentences**, direct and honest: what is done, what is not tested. Show pictures.
- One place at a time. When the author decides something, write it into `NEW-STORY.md`, `ART-DIRECTION.md` or `HANDOFF.md` in the same commit.
- **The laptop comes first.** Children play too: the assist in races, the keys for two hands, testing mode.
- Dialogue: short, funny, natural. ARIA is dry. "Bring it back" is a running joke and is never explained. Nothing cruel, no blood; mystery, not horror.
- Senegal, Kabylia and La Réunion: read the list "what to avoid" in `NEW-STORY.md` first.
- No brands, no copies of figures of other games. One exception by the author: MANÉ on Modou's shirt (needs permission before a real release).
- **Voices:** the hero is voice 8 and ARIA is voice 4 of Supertonic. The author chose them by ear. Never change them, never give them to somebody else. Never chop or shake Shiyo's voice.
- Do not change how the cars drive in the Tokyo race.
- The repository is public: nothing private in files or commits.

## 6. Traps that cost us hours

- **Lines are very long. A `//` comment in the middle of a line switches off the rest of the line** (once it was gravity). Comments only on lines of their own. After every change: copy the file to `x.mjs` and run `node --check x.mjs`.
- After a changed line of dialogue, run `tools/make/voices.py` (it records only what is new). The voice model is not in the repository; the top of the script says which one.
- `say()` throws the line before away. Whoever waits for that old line waits for ever. After every `await`, check `live()`.
- **A robot that plays well does not find where a player gets stuck.** Walk to wrong places, use real keys (`tools/quick/keys.js`). The author was stuck in La Réunion although the robot always came through.
- A number that is not a number (NaN) in one material makes a whole place grey.
- After any change to the mountain in Kabylia the old photograph must be taken again (`tools/make/mountain-photo.js`).
- Tools for tests: `look-tests/tools/README.md` and `look-tests/tools/quick/`.
