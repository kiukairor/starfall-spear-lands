# Handoff: where the new Starfall stands

For any agent that continues this work without the first conversation. Last updated 31 December 2026. **The short version is `START-HERE.md`; this page is the long one, in the order in which things happened: where two points disagree, the later one is right.** Update this page at the end of each piece of work.

## What the author decided

- **Look:** modern, realistic, made today. It is the main priority. The samurai duel and the Tokyo race are approved: "exactly the mood I wanted".
- They are **samples**, not the full story, and not connected to the main game.
- **Name:** Starfall. **Hero:** a normal pupil from south-west London; the player chooses age 12, 16 or 20.
- **Laptop first**, phone second.
- **Endgame** keeps the creatures, football and kart races, in smaller doses.
- **Glacius** gets a space-opera mood and a fight with a sword of light. Not to be built yet.
- Tokyo's driving is right as it is. Do not retune it. The author found the race too short: it is now 3.5 km (port, neon street, long avenue) instead of 2.1.
- After the race the hero climbs the tower on foot and fights the drivers, because the elevator is out of order (the author's idea).
- **Default camera: over the shoulder, and it follows the hero by itself.** The author does not want to need the pad. Forward + left/right steers; left, right or back alone turns the hero once and the camera swings behind. V (Y on a controller, or the button) shows the place from above. Check with `camera-limoges.js`.
- The camera can also be turned by hand everywhere: two fingers on a trackpad, dragging, or the right stick of a controller. In the race, C changes the view.
- One place at a time: pictures first, then the author's yes.
- **Limoges must be recognisable.** The author asked for: the city hall as it stands after the fire of October 2026 (something terrible happened), the station with its dome and tower, Beaubreuil, place de la République, and what the town is proud of: porcelain, basketball, Limousin cows and beef.
- The fire was real and recent. Show the loss and the care. Never say who did it, no politics, no real people, and do not blame Voss for it.
- **Beaubreuil has buses, no trolleys.** Line 10.
- Seen in the author's photos: Beaubreuil is pale grey-white concrete, stepped blocks of 6 to 9 floors with rows of white windows and thin pink bands, and small houses with brown roofs. République has pale stone ground, long balconies, red awnings, white and dark parasols, stone cubes and round planters, a tall jet of water, a striped carousel, and the spire of Saint-Michel behind.
- **The story now goes first.** The author, after playing the museum: "You have the vibe, you have the spirit, you have everything I wanted you to get." Some pictures may be reworked later; that is not the priority. Go on with the story, in this mood.
- **The forgetting joke** must be rare, not in every scene.
- **Two murders** run along the game (`NEW-STORY.md`, "The two murders"). Decided by the author: ARIA is a suspect in the hero's own murder; before it comes another murder that she helps to solve while leading the hero the wrong way. The details (the clockmaker Mr. Arata, the clues, the answers) are a proposal.
- **Kabylia finds out that the Lumen can fly to space.** So nobody says "spaceship" before, and the planet comes after Kabylia. The running joke there, "we invented it", is the author's.
- **Senegal and Kabylia: no clichés.** The author asked to check the list "what to avoid" in `NEW-STORY.md` before building them.
- **Testing mode** (menu): the author wants to go through the chapters without having to win. Every new fight or test must respect it (`easy()`), and must have a way to win at once. **Since 1 January 2027 (the author: "I need to win fights easily to progress") the button "Win this fight" and the key N are there in every fight, also without the testing mode** (`.fight #win` and a small script in `index.html`).
- Things that go through bodies or through other things are the first faults the author sees: hands, weapons, walls. Check them from the side, not only from the player's camera.
- **The grandparents' house** in Beaubreuil is the hero's home in Limoges, to come in and rest.
- People must move like real people: arms with a natural gap from the body, a real run, and passers-by who notice you. The author showed two videos of a recent open-world game as the level to aim for.

## The walk with Papi (1 January 2027, helper report; the author has not seen it)

- **What:** the new first scene (`NEW-STORY.md`, "Scene 0"). Place `opening`, file `limoges/opening.js`. It reuses the old town of `street.js` and `town.js` and adds nothing of the later visit: nobody is stopped, no shops, no cat, no cup.
- **How a player meets it:** a plain address opens it ("Start"), then the chooser "Who are you?", then the walk, then the door "Go in" and the museum. The menu "Places" has "The walk with Papi" first; "Museum" still starts in the museum.
- **Papi** (`old.think` in `people()`): walks beside the hero at the hero's pace (up to a brisk 1.95 m/s), on the side where there is room, never walks back, waits and looks round if the hero stays behind, steps round benches, the passer-by and the hero, and changes sides if he cannot get on. If the hero runs ahead, the door opens when Papi is near it (or after 6 seconds at the door, so nobody can get stuck).
- **The talk:** 12 lines in two parts (`TALK1` at the start, `TALK2` when the museum can be seen, about 21 m down the street). The player keeps walking while they talk. Small calls of Papi if the hero stands still or walks the wrong way. No line says "boy" except the two old calls of Papi, which have their row in `hero-words.js`.
- **The museum:** the first question is now an echo, "And the cellar, Papi? Now?". "Not yet, my boy." is unchanged. `home.js` is untouched.
- **Shared files, new lines only:** `main.js` (the place, the menu button; and ONE changed word: a plain address starts in `opening`, not `museum`), `look2.js` (`opening` in the list), `tools/make/voices.py` (`opening.js` in `MORE`).
- **Test:** `node tools/quick/opening-keys.js 8124 good` (also `ahead`, `still`, `wrong`, `girl`; `TOUCH=1 W=844 H=390` for a phone with a real thumb): real keys from an empty store through the chooser into the museum.
- **The clock** of the watchmaker is a painted dial at 4:12 in `town.js`; the walk puts a running dial of its own in front of it (twenty to four, `runClock`). The title has a camera of its own, over the two shoulders.
- **Open:** the light is the same as in the later visit (no own early light); the class stands beside the door and only idles; passers-by still answer a running hero in French, as in the street; with no recording a line stays about 4 seconds; the last lines are said at the door (with voices the walk takes about 46 seconds). For about a second after the chooser closes, its faded buttons still catch a touch on a phone (`hero.js`, not changed here).

## What exists

| | State |
|---|---|
| `docs/NEW-STORY.md` | The full route. Steps 1 to 4 and the London ending are written in detail; the other places are only outlines |
| `docs/ART-DIRECTION.md` | The look: rules, pictures, code to reuse, checks |
| `look-tests/duel/` | Playable samurai duel |
| `look-tests/tokyo/` | Playable race, 2.1 km, 62 seconds, winning and losing end |
| `look-tests/limoges/` | **Step 1 of the story is playable: scenes 1, 2 and 4** (`museum.js`, words and quiz in `story.js`): the cup, the clocks at 4:12, ARIA, the door with five questions, the fall. Scene 3 (the machine of Voss) was missing until 31 December; it is built now as a proposal, see "Helper report: the machine in the museum" at the end. **Step 3 is playable** (`nagasaki.js`: the cup breaks and is mended; `school.js`: training, Goro, the Twins, Ren, the Iron Guest, the first key, the gate). One chapter leads into the next without a menu. **Step 2 is playable** (`china.js`): the kiln town, Mei, carrying the cup past people and guards, the fight at the river, the ship. The museum falls straight into it. Then five places and one room, walking and running: old town (`street.js`, `town.js`), city hall after the fire (`hall.js`), station (`station.js`), place de la République at nightfall (`republique.js`), Beaubreuil (`beaubreuil.js`), the grandparents' living room (`home.js`). The author approved the feeling of the old town and said "you are on the good track" for République and Beaubreuil, then sent photos; both were corrected from them. The museum is approved. China: "the rest is fine for now, keep going". Japan is **waiting for the author's yes** |
| `look-tests/tools/` | Robots and checks for both |
| The page in the root (`index.html`, `js/`) | The old game v0.28, old look, old story. The new game is `look-tests/limoges/` |

## Known problems

- On the author's phone the picture dropped to very low quality. The phone now aims at 30 pictures a second and keeps a sharper picture; not yet confirmed on the real phone.

- China was built **without photos**: no photo site answered that day. Compare it with real pictures of the old ovens of Jingdezhen before you polish it.
- China draws much (about 1.6 million triangles with shadows and mirror). Never measured on a real graphics card.
- The voices are made by a computer (Supertonic 3 since 29 December) and were checked by a speech recogniser, not by ear. The author found the first ones robotic and the hero too girlish. Two other models were tried: Kokoro (flat) and Pocket TTS (it sometimes says a wrong word, once a rude one: never use it without checking every line).

- **Speed:** on the author's laptop (a Mac), Tokyo drops from High to Medium by itself. It should stay on High. Never measured on a real graphics card. Look first at: the mirror (`ref`), the haze pass (`air`), the live cube picture on the car (`cube`), 4 samples, `dpr` 1.5.
- **Sound** has never been heard by the one who wrote it. No music yet.
- Shops in Tokyo repeat, and some upper walls are blank.
- Only one hero body exists. Three are needed.

## Lessons

- A number that starts as `undefined` becomes NaN and makes a part of a body disappear: a forehead was missing. After a change to bodies, open every place and check all bones for NaN.
- `Person.hold()` (hands given by numbers) does not know `base`: something that carries the hero up must set `me.root.position.y`.
- The author looks at **hands** first. Fingers must close around what they hold.
- Smoke and steam: thin, pale, never coloured by the brake lights.
- Milky night pictures came from too much lamp light and haze. Dark walls and more contrast fixed it.
- Sliding must gain time (about 5 seconds a race), or nobody does it.
- After each change, test losing and playing again, not only winning.
- Look at real photos before building a real place. The first city hall was guessed and wrong; one photo of the front fixed it.
- Open squares need much less light from the sky than a narrow street (`done(at, .6)` in `site.js`), or everything looks flat.
- When time stands still for a story moment, set `W.still` (people and rain stop), `W.hold` (the player waits) and `W.shot` (a film camera). `begin()` in a place runs its story; every wait ends by itself when the player leaves.
- **Nobody walks through things.** `solid.js` reads the real shapes of a place (between knee and chest) and draws a map seen from above; the hero, the people, the fighters and the camera use it. A new place needs nothing for this, except: put things that move or that one may walk through in `W.soft`. Run `walls-limoges.js <place>` after every change of a place.
- **Steps** are made in `steps.js`: heel, roll, toe, for each floor (`floor`), with the echo of the place (`echo`). The author found the first version unnatural.
- **People of another time** are the same modern bodies in new clothes: `dress.js` cuts jackets, skirts, armour, hats and masks from the body itself, so they move with it. `tools/make/dress.html` shows them in a row (copy it into `limoges/` to open it).
- **Hands that carry something while walking:** `person.carry` returns where each hand goes (`reach()` in `folk.js`). Look at the grip from above and from the side; fingers went through the cup three times before it was right.
- **Voices:** `tools/make/voices.py` reads every spoken line out of the chapters, records what is new or changed, and packs one file for each chapter. After changing a line, run it again. The cast is at its top. **The author chose the voices of the hero (number 8) and ARIA (number 4) by ear, out of fourteen: keep them, and give them to nobody else.** **Write lines as people speak** ("don't", "it's"): the author hears long forms as robotic. Only Master Tomoe, the door and the iron men speak formally. Mouths follow the loudness of the voice.
- **Pause** (P or Esc) and the case file (C) were added on the same day; the pause first appeared on the preview page, not in the repository. Before updating the preview, compare its files with the repository, or somebody's work is lost.
- **Stairs above stairs** (`tower.js`): the hero stays at height zero and the building moves down around them, so fights, camera and mirror floor need no change. `W.put(person, x, z, level)` places somebody; `W.ownMap` is a hand-made map of walls instead of the one that `solid.js` reads.
- **The little console:** `pocket.js` is the whole game without a page (rules, picture, letters), `pocket-map.js` its levels, `console.js` the thing itself and the panel in one's hands. The toy world has its own rules and lands since 29 December 2026 (`land16.js`, `toy-lands.js`). Everybody finds the console on floor 24; `play()` in `begin()` opens it and answers what was seen (`hello`, `done`, `locked`).
- **The race** (`tokyo/route.js`): the way is a list of straight pieces and arcs; the town builds itself along it. After a change, check that the way does not come near itself. `W.cull` hides blocks beyond 650 m.
- **Weapons never enter the body** that holds them (`clear()` in `fighter.js`). `weapons-limoges.js` measures it in every frame of a fight.
- **Fights** outside the duel: `fighter.js` (body, weapons) and `fight.js` (rules). Each opponent has a style: slow and too heavy to stop (`heavy`), two at once (`duo`), one who punishes repeating (`copy`). Lose and you try that fight again.
- The courtyard `yard.js` is a copy of the approved `duel/world.js`. The master wears clothes from `dress.js` here, not the moving cloth of the duel.
- `.bin` files are not served on public artifact pages. Models are stored as `.json` with base64.

## For later (the author's wishes, not built yet)

- **The fights on the stairs of the tower are too short.** The leader of the drivers talks smart but fights badly: he should be as clever as he sounds (feints, uses the room, learns your moves).
- **The umbrella opens:** a move that opens it in the opponent's face and knocks them down; perhaps also as a shield. The author loves this one.
- **ARIA really helps sometimes** in the investigations (see "The two murders" in `NEW-STORY.md`).

## Next

Step 4, Tokyo, **is built to the end**: `garage.js`, `clocks.js` (the first case), `kase.js` (the case file, kept in the browser), and the approved race, which opens as a page inside the story (`race()` in `main.js`; the race sends a message when it is won). Then `tower.js` (lobby, stairs, three fights), `drivers.js`, `roof.js`, `lumen.js`. She does not go to space here. Step 5, Georgia, 1829, **is built to the end** too: `creek.js`, `press.js`, `rapids.js`, shared parts in `georgia-kit.js` (golden trees, running water, log houses, corn, animals, clothes). `tools/walk-limoges.js <place>` plays a chapter alone and takes pictures of chosen lines. Step 6: the street in New York, 1989, is built (`newyork.js`; cars, brick houses with iron stairs, shops and towers are in `city-kit.js`). Under it lies the toy world: `toys.js` (the first level of the little game, with its real rules, in three dimensions) and `stage.js` (the theatre that solves case one). `tools/toys-limoges.js` is a robot that plays it. In `kit.js`, `turn()` is `lathe()` that is never inside out: use it for new round things. **After the author played it, also done:** the chase on horseback (`ride.js`, `steed.js`), shooters on the river, New York built again (`cars89.js`, `landmarks.js`, shops with real rooms in `city-kit.js`), five lands, a boss and real skills in the little game (`pocket.js`, `pocket-map.js`, `Skills` in `kase.js`; test: `tools/pocket-test.mjs`, `tools/skills-limoges.js`, `tools/ride-limoges.js`). The knocked-out pose is `lay()` in `fighter.js`. The inside of the Lumen **is built again** (`cabin.js`). Step 7, La Réunion, **is built to the end**: `reunion.js` and `island-kit.js` (palms, bananas, bushes, roselle, Creole house, bird, lava). `wayOver()` proves that the lava can be crossed. Case two is open. New York and Georgia **are lifted** with `wear.js` (dirt, soot, goods, rubbish, leaves; list and marks in `ART-DIRECTION.md`). The tower and the roof in Tokyo **are built again** (`tokyo-night.js`: a city with rooms behind the windows). Step 8, Senegal, **is built to the end**: `dakar.js`, `wave.js` (the surf game; `tools/wave-limoges.js real` plays it), `terrace.js`, parts in `dakar-kit.js`. Step 9, Kabylia, **is built to the end**: `village.js` + `village-story.js`, `liftoff.js`, `orbit.js`, parts in `kabyle-kit.js` and `earth-kit.js` (the Earth from any height). To test only the last scene of the village: `AT=repair node walk-limoges.js village`. Step 10, the cold planet, **is built to the end**: `glacius.js`, parts in `ice-kit.js`. Step 11, Limoges, and London **are built: the story can be played from the museum to the last picture** (`last.js` + `last-story.js`, `london.js`). A person with `stop = 1` is frozen in time. A long chapter needs a longer test: `MAX=100000 node walk-limoges.js last` (use `PICK='*'` so that it tries every answer). **Next: the author plays it; then the weak old places (the theatre, the garage, Beaubreuil), and the endgame.** Scene 3 of step 1, the machine of Voss and the fight with a metal pole, is built since 31 December (a proposal, see the helper report at the end).

A place with hills gives `W.height(x, z)`; a place where one does not walk (a boat) gives `W.ownMap` and `W.sit`.

New bodies: Microsoft Rocketbox (MIT, on GitHub) has 110 more, also children. The same library has more than 400 **recorded movements** for these bodies. 46 are in `limoges/data/moves.json`; `moves.js` plays and mixes them, `walk.js` chooses them and makes people look, jump aside or speak. Do not animate walking by hand again: it was tried twice and looked wrong. `folk.js` can still pose hands by numbers (holding a ball). `site.js` holds the tools for open places.

## Skills that helped

The three.js skills (lighting, materials, shaders, post-processing, performance) from `github.com/cloudai-x/threejs-skills`, MIT. They were installed on the cloud machine only.

## Wishes of the author (29 December 2026, evening)

**Built:** the lava of La Réunion (jump from rock to rock, wet clothes against the heat), a smaller number 10, Elie and Lina speak Creole (`KREOL` in `tools/make/voices.py`), a small jump for the hero everywhere (Space, 34 cm).

**To build next:**

1. **The toy world in 2D: built** (29 December 2026). Rules in `land16.js`, lands in `toy-lands.js`, pictures in `art16.js` (all drawn in code), screen, sounds and tune in `play16.js`, story in `toys.js`. A place with `flat: 1` draws its own flat picture and skips the 3D one. The author asked for the feeling of the classic 16-bit platform games (weight, speed, a jump that is higher the longer one holds it), with our own figures, pictures and music, never those of a real game. After each change to a land: `OUT=dir node tools/land-limoges.js` (can it be finished?), then `OUT=dir node tools/toys-limoges.js` (plays it in the browser).
2. **The Bedtime Cup and the new Shiyo: built** (30 December 2026), see `NEW-STORY.md`. `node tools/kart-limoges.js map` shows the track and lets robots race.
3. **Cars that one can drive: built** for Kabylia (3) and Beaubreuil (9), 30 December 2026: `drivable.js`; a place calls `drivable(W, scene, [[kind, x, z, yaw, colour]], { box, crashed })` and nothing else. E gets in and out, a hard crash into a wall or a tree breaks the car for good, cars stop by themselves for people. Test: `node tools/cars-limoges.js village`. Also new: feet find the ground that is drawn (`W.treads`, `tread()` in `solid.js`, `plant()` in `folk.js`), and footsteps are much quieter.
4. **The world of the AIs: built** (30 December 2026), see `NEW-STORY.md`. **The darkness: built** on the same day, see `NEW-STORY.md`. Only for players with bad choices (`starfall-anger`); all four parts are also in the menu. A place that exists can be built by night: set `Night.on` in `site.js` before its `make()`. `stony(person).k` (0 to 1) turns anybody to stone. To test: `LS='{"starfall-dark":"{\"hits\":[\"driver\",\"papi\"],\"sorry\":1}"}' node walk-limoges.js darkhome` is the morning; `PICK=2,1` gives the answers one after the other.
5. **Next:** the author plays the darkness; then his wishes below. **Wishes for later:** Brazilian jiu-jitsu (a fight on the ground: position, hold, tap out), and a proper football game (the author doesn't like the small one in Kabylia yet).
6. **The Bedtime Cup, second version: built** (30 December 2026), after the author played the first one: three tracks (`ROOMS` in `kartsim.js`), a road that is 17 metres wide instead of 12, ten cars, nine things to use (new: three marbles, umbrella against one hit, magnet, flour, a spinning top that runs to whoever is first), a push for driving close behind somebody, points, and a prize for the story (see `NEW-STORY.md`). `node tools/kart-limoges.js [bedroom|kitchen|bath] [map]` lets ten robots race and measures each road (sharpest bend, gap to itself, steepest piece): run it after every change of a road. The Cup lives in `globalThis.__cup` while one plays; `{go:1, race:1, pts:{}}` before loading opens the second race. Kept in the browser: `starfall-cup-key`, `starfall-doll`.
7. **The theatre:** new entrance of the iron man: built.
8. The look of La Réunion in general. The author has not played the whole level yet.

## Wishes of the author after playing the whole story (30 December 2026, afternoon)

He likes the story in general. What is missing: **small adventures and enemies on the way**. Things to build, in this order unless he says otherwise:

1. **Objects in hands: built.** `hands.js`: `give(person, 'R', 'phone')`, `person.tool = { R: 'spoon' }`. Recorded moves of people who hold something (phone, bag, camera, tool) get the thing by themselves. In Kabylia: both hands on the oil can, the glass can be seen, Lila has a screwdriver and a torch. Last chapter: he takes the blanket off his shoulders and catches the hot key in it. Rule for every new scene: **what somebody holds must be seen, the hand must touch it, and the camera must not stand in somebody's back.**
2. **New York, the drain:** he must really try to catch the console through the grate; the grate breaks; he falls.
3. **From New York to La Réunion:** after the drain the big Shiyo takes him on his back and flies him there (instead of the shell).
4. **A race in the sewer** under New York, because he fell into it: a fourth track of the Bedtime Cup.
5. **La Réunion:** the music is out (a cliché). The volcano stays. The author will send suggestions. His idea: the bissap lacks a secret ingredient, it grows in Mafate, and one must hike there: waterfalls, small adventures.
6. **The ending must say it clearly:** (a) why ARIA lied, although she wanted to save him, (b) that Voss is not a monster but a trapped father.
7. **Senegal, the surf: again from zero.** Riding the wave was terrible, so were the arms on the board, and he surfed fully dressed. New: he has no swim shorts and no money; somebody lends him some for a favour (part of the story). He falls in any case, and still wins the key. Also **a wrestling match** (*laamb*).
8. **Beaubreuil:** he will send photos (also of a school). More than a closed square. The children say that the ship is theirs now; only a **proper football match** settles it, then he may go to the ship and bake the key.
9. **The AI world:** more futuristic, robots of the future, only a few of porcelain. Porcelain is their secret: they hide it and protect it, and one finds that out during the level. Asked why, they only say: "Because Limoges is the source."
10. **Graphics:** he feels that the end of the game looks weaker than the beginning, and that some views of New York look like a cartoon. An independent review of all worlds is under way.
11. French names are spoken the French way (`NAMES` in `tools/make/voices.py`).

**Second list (30 December 2026, evening):**

12. **Voss and ARIA, decided by the author:** Voss lost his daughter. He breaks time to live with her again. At first he was not a bad man, but he went on although he knew that it hurts the world. That is why ARIA stepped in; she made wrong choices eleven times, but to stop him. **Each time Voss does it, people disappear from the story**: first an arm, later almost everything. Papi in Limoges: one sees it at the beginning, and at the end nearly nothing is left of him. (`gone.js`; the full story in `NEW-STORY.md`.)
13. **Fights are too easy**: in the normal game one blow must not be enough. Beaten people lie on the floor; they don't bow.
14. **Kabylia: a walk in the mountains.** Not needed for the story. One explores and finds something, and this something gives something else later.
15. **A new level: Lille / Roubaix.** On the way he gets a very smelly cheese and is told to bring it where it belongs. Everybody says that it stinks. With ARIA he finds out: it is a Maroilles, it belongs in the north. In Lille he gives it to **Sonia, an old lady who loves Maroilles**. There he also meets somebody who teaches him **computing** with small challenges. ARIA has forgotten how to fly the Lumen; because of what he learned in Lille, he can fly it himself.
16. **Who Voss was, decided by the author:** a very famous scientist of time, from Limoges. He found out that he could bend time **with porcelain from Limoges**, and built a big machine of it. That is why the AI world says "Limoges is the source".
17. **Dialogues more natural (parked, do it over the whole story):** people talk too politely. Children of 10 to 12 can take "what the hell" and "it stinks". The hero talks like a real teenager; no strong swear words.
18. **Clothes shops, a running gag:** the hero cares about his style. Never needed for the story. He has no money, so he helps in the shop and gets clothes for it. New York: streetwear, baggy. Senegal and Kabylia: real clothes from there, with respect (see the avoid-lists). Tokyo: simple, clean Japanese clothes (no real brand). In the race he sees a shop ("That's my kind of shop!" "Focus on the race."); after the tower, before the ship: "Time for shopping." "Oh dear." The game asks: yes or no. ARIA each time: "We should be saving the world, not your style."
19. **Fights with swords of light:** the blades went through each other, and one didn't know who was winning. They must stop each other, and a hit must be clear.
20. **AI world: no fights there** (the author changed his mind while he said it). It should feel like another planet, and one has to be clever. Parked: which kind of thinking.
21. **The gag of the Maroilles:** in every country somebody asks: "You know what we do with this kind of thing here?" "No." "We throw it away. And you know why?" "No." "Because it freaking STINKS!" Each time a little different, and each country does it in its own way. In Lille it turns round: "You know what we do with this here?" "... You throw it away?" "Are you crazy? We put it in our COFFEE!"
22. **The five keys (proposal, waiting for his yes):** the front door is too weak as an ending. Voss's machine, a huge clock of porcelain, stands in the cellar of Papi, where the hero was never allowed to go. Papi baked it for him. When the first man disappeared, five friends locked it with five locks; each of them hid one key, made of what he worked with (iron, paper, wood, clay, gold). At the end the last hand of Papi points at the cellar.
18. **Clothes, a running gag:** the hero wants to look good. In some places there is a shop; it is always the player's choice to go in. He has no money, so he helps in the shop and gets the clothes in return. New York: streetwear, baggy. Senegal and Kabylia: real clothes from there. Japan: plain, modern, well made (no real brand names). In the Tokyo race he sees a shop ("that shop looks like my kind of thing"), ARIA: "Focus on the race." After the tower, before the ship: "Time for shopping." ARIA: "Oh dear. We should be saving the planet, not your style."
19. **Fights with swords of light:** the blades go through the people, and one doesn't know who is winning. A blow must be felt, and one must see how many lives the other one has.
20. **AI world (parked):** it should feel like another planet. No fight there: they are machines that think, so one has to be clever. The author will come back to it.

23. **The cellar: yes** (point 22), "and in a way that Papi knew this cellar was for the hero, but not before the right time". So Papi never says no, he says "not yet". Inès does not come back: agreed.
24. **"Bring it back":** many people lend him things and want them back (the canoe, the blanket). It stays a joke and stays open. At the very end the hero asks ARIA one very last question: why did they all say that, although it was impossible? ARIA: "Because they knew you ...", and she laughs. No explanation; it leaves the door open for a next adventure.
25. **New York:** the cars look like a cartoon, and there is mud on them that one does not find there; taxis are clean. **Done** (`cars89.js`: enamel paint with thin door gaps and grey road dust, lamps with ribs, rubber round the windows, real seats). Bricks have their real size now, in every place (`skins.js`, .5 in the builders = one metre). The drain: one bar is missing, his arm goes through that gap, he lies along the kerb.
26. **The toy world (the 2D part):** the author likes the mood and that it is 2D. The spirit is a 16-bit platform game, but the pictures must look modern, not like pixels of 1990.
    Also: **Shiyo has a role there: one rides on him to cross water**, and at the end one has to beat **a man who is like Voss**. The hero says: "He reminds me of somebody."
27. **Voss is seen here and there** in the story. When the hero has seen him in two different places, he says that this man is strange ("That guy again?").
28. **Toy world, high buttons:** he could not jump high enough. Either everything can be reached, or the game explains why not (an ability from a side quest is missing).
    **Built:** `diorama.js` shows the same squares (`land16.js`, `toy-lands.js`) as a stage of real toys filmed from the side: felt, plywood, cushions, books, wool, porcelain, tin. `play16.js` only keeps the sounds and the tune, `art16.js` only draws the hearts and letters. A spring always throws high enough now. From the shelf he falls into the bedroom and is completely surprised (the author's wish). **Colours there are strong, not pastel** (the author: "the red is more red, the green is more green", with some glow). **The end of it (30 December 2026, the author's wish):** two more lands. *The flood*: the water of the drain came in with him; Shiyo takes a deep breath, grows, and carries him (S dives, letting go shoots them out, Space leaps). *Four twelve*: a tin professor (`toy-voss.js`) with the signs of the real Voss: black hair, black suit, red tie, red shoulders, a watch. He takes every blow back by turning time back; a golden chain ties him to a clock. Jump on his head, hold the button, hit the clock three times, then once more on his head. Only then does the last pot open, the way to the races. The hero: "He reminds me of somebody." Nobody says the name Voss here. The rules are in `land16.js` (`sea`, `think`), `tools/land-limoges.js` proves that all lands can be finished. **Never put a `//` comment in the middle of a line of `land16.js`:** it once switched off gravity. **Still to do there:** a line when an ability from the pocket console is missing.
29. **Music:** rap that belongs to the place: Japanese rap in the Tokyo race, American rap of the time in New York, and so on. Everything made by us, no real songs.

**Built on the evening of 30 December 2026:** 2 (the drain), 3 (`skyride.js`), 6 and 12 (the new Voss, `gone.js`, the new ending), 13 (fights: `fight.js` gives every opponent one blow more and a faster temper; in testing mode one cannot lose, but opponents need all their blows; beaten people lie down with loose arms, only `f.kneel` stays on the knees; the lives of both sides are shown), 19 (swords of light stop each other: `bounce`, a flash, more distance). From the review (`GRAPHICS-REVIEW.md`): darkhome, La Réunion ground, wish light, London, last, and one fine plaster for all walls. `nature.js` has grass, stones and a real relief for ground that is drawn by numbers. After a playtest: `sprawl()` in `fighter.js` and `room4()` in `fight.js`: a beaten body looks for free space, its knees give way, it hits the ground and then the limbs come down; the box of the sun is short now (no light leaks in rooms); a full-screen button. **Careful: files have very long lines. A `//` comment in the middle of a line switches off the rest of it.**
**Third list (30 December 2026, night, all from the author):**

30. **Shiyo is a dragon, also by ear.** His voice was "too toddler, too weak". Now he is gruff when small and huge when big, and he roars when he breathes fire. **Built:** `tools/make/dragon.py` (the throat, the roars, the fire: all made by us), a second recording of his lines when he is big (`Shiyo (big)`, used while `snd.deep` is on), `snd.roar(loudness, 'roar' | 'fire' | 'small' | 'growl' | 'grr')`. Never give him a small child's voice again.
31. **Toy world: between the old pixels and the new toys.** The colours stay. "We need to fake the character design as well": the real boy does not belong in a toy world. **Built:** big square points and dark outlines over the real light (`post.set.pix`, 324 rows; 0 switches it off), hearts and letters of the old game, movements in steps, and the hero as a small toy (`toy-hero.js`: big head, beige hood, headphones, black curls, white shoes). The real body still carries the numbers there, but nobody sees it (`me.ghost`).
32. **La Réunion, after the landing:** he looks into his pocket. Shiyo is small again and sleeps, because he gave everything. He puts him back carefully.
33. **The lava is real:** with dry clothes, or after a missed jump on the rocks, one falls in and loses, and starts again from the beginning of the level. One may lose. Hard, but nothing cruel on the screen.
34. **More of Voss's people, in every place.** Voss knows what ARIA knows: the area, not the exact spot. So he sends troops who look for it. La Réunion first: where one lands and further on, never at the house of Gramoun Elie. One fights with what lies around: fists, an umbrella, stones.

35. **The sewer race: built** (point 4). `sewer.js` draws it, the rules are in `kartsim.js` (`ROOMS.sewer`): pipes with walls one can drive on (`rise`, `lean`, `q.pp`), a stream that is slow, slime (`pools`, `goo`), rats (`rats`), an alligator (`gators`). It is dark, green and dirty, as the author wants it. **What one throws belongs to the kind of track:** `theme: 'sewer'` has slime, a tin rat, flies, a baby alligator, a shaken bottle, the lid of a bin. It is the fourth and last race of the Cup.
36. **About ten races in the end**, not needed for the story, together with the side quests; also more levels for Shiyo. One should want to come back to the toy world. Ideas are in `NEW-STORY.md`.
37. **Buttons become money (parked):** back in the real world the buttons from the toy world turn into the coins of that country. With them he buys clothes (18) and food; he loves to eat. `localStorage starfall-buttons` already keeps the number of the last visit.
38. **Museum: done.** The last word of ARIA is cut off in the middle ("do..."), never the letter (`SAID` in `voices.py`: the text there must be the same as in the chapter, or it does nothing). He stands at the door and is pulled through the door. Papi never complains when he runs by (`person.mine`: own lines for somebody who knows him).
39. **In the street he may answer** when somebody is rude although he only runs by: button "Answer" (`answer()` in `main.js`), and they say sorry. Not in the museum: there they are right.
40. **Darkness mode (parked):** there he throws people who complain on the floor with a jiu-jitsu move, and ARIA scolds him for it.
41. **Keys for two hands, for children: done** (`two` in `main.js`, places with `W.two`): the left half of the keyboard goes left, the right half goes right, Space jumps, both together: down (toy world) or throw (races). In the races the car drives by itself. It switches itself on when a key of the right side is pressed; the button "Keys" at the top switches it back.
42. **Frogs in the toy world:** the first time he meets one: "You know that some people in France eat those?" Later perhaps a joke together with the cheese and Sonia (15, 21).

43. **The surf: built again from zero** (point 7). `wave.js`: he paddles (left, right), stands up (Space), steers up and down the wave with the camera right behind him, jumps at the top, rides through the tunnel, and at the end he always falls; the jury gives ten points for the fall. The pose is `Person.surfing()` in `walk.js` (`me.surf = { low, turn, wob, air, touch, prone, stroke }`): low loose arms, the front hand shows the way. **Never again arms in the air or a small figure far away.** Swim shorts, bare legs and rubber shoes are drawn on the body (`body.surf.value`, a place with `shorts: 1`). `dakar.js`: he has no swim shorts and no money; Tonton has kept a pair that fits perfectly, and for it he helps Pape to pull a boat out of the water (Space on the shout).
44. **Assist in all races** (the author's exact wish): it goes ahead by itself as if the up arrow were held; ALL left keys go left, ALL right keys go right, Space drifts, Enter throws (Tokyo: boost), the down arrow goes back. **No help with the steering.** On from the beginning, the button at the top switches it off (`localStorage starfall-assist`). `two.as` in `limoges/main.js`, `aid` in `tokyo/main.js`. In the toy world the two-hand keys stay as they are (point 41).

**Next:** 8 the wrestling (point 7), 32 to 34 (La Réunion), 23 the cellar, 29 the music, then and wrestling, 5 Mafate, 14 Kabylia, 15 Lille, 18 clothes, the football match, the AI world, liftoff (3.7 in the review), then 17 over the whole story.

45. **Georgia, the canoe (`rapids.js`)**: the author was hit by a bullet or a stone every time. The river is now about three metres wider on each side, the stones have more room between them, there are 9 shots instead of 11, and the red ring stands still for more than a second before the shot. If a stone is near, the man aims at the stone, so the free way stays free. Measured with a simulated player who reacts a third to half a second late: before 6 to 9 bullets, 17 to 18 stones, sunk twice; now no bullets, 3 to 4 stones, never sunk. If it is too easy now: `T1` (time to aim) and `wide` are the two values to change.

46. **Senegal, the wrestling (`laamb.js`) is now a big event**: the author wanted it "like a big event, super crowded, typical music, but check online before inventing something". An arena at dusk with 17 rows and about 3,850 spectators (our own people, photographed once when the place opens, sitting and with their arms up; `crowdOf`; `W.cheer` in seconds and `W.loud` 0 to 1 make them louder), flags, floodlights, a gate, banners with invented names, seven sabar drums, three referees. He dances in with his team (left, right, left, right; one cannot fail), then Modou, then the cousin Assane, best of three. Read up in the French Wikipedia ("Lutte sénégalaise", "Sabar", with the names of the drums); the pages about the exact rhythms could not be opened, so the drums will be our own pattern in that manner and must not be called a traditional rhythm. **Somebody from Senegal should look at it.** The evening beach (`evening` in `dakar.js`) is not used any more.
47. **Modou's shirt** (`fan` in `dakar.js`): white Senegal fan shirt, 10 and MANÉ on the back (the author's wish), no crest and no logo. It is the name of a real player: before the game is ever sold or widely released, ask for permission or change the name (one word in `fan`).
48. **Tonton and the shorts**: "If you knew they'd fit, why didn't you just give them to me?" "Because then you'd only have shorts. Here, people help each other. That was always the point." (the author)
49. **Ground material (`wear.js`)**: a division by zero in the normal made everything grey when the camera looked exactly level (this happens when the light of a place is baked). Fixed.

## Helper report: La Réunion (points 32, 33, 34)

**Built** (chapter `reunion.js`; new files `pocket-dragon.js` and `searchers.js`):

- **The pocket** (`pocket-dragon.js`): he sits in the black sand, wet, takes Shiyo out of a small pocket on his shirt, and Shiyo sleeps in his open hand, snores and blows a spark. `shiyo.sleep = 1` is the sleeping pose (`shiyo.js`; then x, y, z is the place under the middle of him).
- **One may lose** (`lose(why)` in `reunion.js`): dry clothes and a step into the lava (`dry`), a jump that is too short (`miss`), a stone that sinks (`sink`), clothes that get dry on the way (`out`), a lost fight (`fight`). He stumbles, orange and white light, steam, black, one line of ARIA, and he stands on the beach again. `again()` sets everything back; nothing in the main flow waits for a line while one can lose. **Keep it so:** `say()` throws the old line away, and whoever waits for it waits for ever. Testing mode: one cannot lose, clothes dry slower.
- **Voss's people** (`searchers.js`): two on the beach, two at a camp on the road to the west (the place is 10 metres longer there). Closed helmets and flower shirts, "undercover". They look ahead about 7 metres; one can walk round them, throw a stone to send them away, or fight: fists, driftwood, stones, the beach umbrella. Beaten once, they are back after he has lost; beaten twice, they stay down. In the box at the camp lies a wet towel: clothes dry slower. They never cross the lava.
- **Shared files:** `fight.js` (`y0`: height of the ground; `near` and `reach` of a weapon), `fighter.js` (`bare()`: two fists), `drivers.js` (`driver()` makes one man), `dress.js` (`print: 1`: a flower shirt).

**Open:** the lines have no recorded voices yet (three new speakers in `voices.py`: Coconut, Mango, Papaya). Never played by hand, nor on a phone or a real graphics card. How hard the fights and the sixty seconds feel must be judged by somebody who plays.

## Helper report: shops, purse, food (points 18 and 37)

**Built:** `purse.js` (one purse, counted in buttons; coins and names of money for each country), `pocket-money.js` (the buttons in the hand turn into coins), `wardrobe.js` (clothes cut from the body itself, two versions: over the hoodie, and for warm places), `pieces.js` (all pieces, prices, patterns, ARIA's comments; all our own designs), `shop.js` + `shop-kit.js` (one place `shop`, dressed as New York, Tokyo or Dakar, with a real mirror), `shop-help.js` (no money: catch caps, fold shirts in rhythm, dress a dummy), `food.js` (`foodStand()`: hot dog, ramen, fataya, samoussa; one more life in the next fight, `Fed`).

- **To go in:** `if (await wantShop(tools, 'dakar')) return visit(next, 'dakar', 'where he goes afterwards');`. Connected: New York after the toy world (`spend()` in `newyork.js`), Tokyo between the roof and the ship.
- **A new piece** is one entry in `PIECES`; `slot`, `cold`, `warm`. It works on every body with the same bones: `outfit(person, { top: 'kaftan' }, { warm: 1 })`.
- A place with clothes of its own says `dress: 0`. When the swim shorts are on (`body.surf`), new trousers, shoes and long shirts disappear by themselves.
- **Kept in the browser:** `starfall-purse`, `starfall-buttons` (still buttons, not money yet), `starfall-wardrobe`, `starfall-fed`.
- **Open:** Kabylia has no shop yet; Dakar and La Réunion are built but not connected; the lines have no voices yet.

50. **Shops and food, connected in Senegal**: Khady's fataya stand in `dakar.js` (`ST`, `cook`, `wax`: a dress of wax print painted on the body) and the tailor after the wrestling (`laamb.js`; whoever goes in misses Awa's "Dinner! Run!"). La Réunion has no stand on purpose: Lina says that the whole village has left except Elie. `food.js` still knows the samoussa for later.

## Helper report: music

- **Built:** `tools/make/music.py` (studio: drums, strings, horns, sabar-like drums, crowd, mix, master), `rap.py` (the rapper: speech model, then every syllable is moved onto the beat), `measure.py` (loudness, octaves, loop seam, timing, key, picture). Result: `limoges/data/music-tokyo.json` (layers `beat`, `voice`), `music-newyork.json` (`beat`, `voice`), `music-sewer.json` (`base`, `last`), `music-laamb.json` (drums `wait`, `fight`, `win`, to be added on top of each other; crowd loops `calm`, `excited`; single sounds `ooh`, `roar`).
- **In the game:** `limoges/music.js`. `Track` (load, `start`, `stop`, `layer(name, level, seconds)`, `once(name)`, `duck`, `far`, `sink`), `Tape` (the same handles as `Band`), `shop` (music out of a door), `Music` (setting on / no words / off, kept in `starfall-music`; button in the Tokyo race and on the pause page). Tokyo: the first bar is as long as the countdown (2.4 s), the beat drops on Go. New York: comes out of the record shop. Sewer: `Tape` instead of `Band`, the last round adds a layer.
- **Wrestling, not connected yet** (`laamb.js` belongs to somebody else): `const m = new Track(snd, 'laamb', { on: ['wait', 'calm'] }); m.start();` then `m.layer('fight', 1)`, `m.layer('win', 1)`, `m.layer('excited', W.loud)`, `m.once('ooh')`, `m.once('roar')`, and `m.stop()` when leaving.
- **Make it again:** `pip install numpy sherpa-onnx pyworld`, then `python3 music.py OUT_FOLDER MODEL_FOLDER [name]` (3 to 8 minutes each), `python3 measure.py OUT_FOLDER [name]`.
- **Open:** nobody has listened to it yet, it is only measured. The author decides if the rap voices are cool or silly; “no words” is ready in both cases.

## Helper report: Papi's cellar and the new ending

**Built and playable from the menu:** "The last key" (`last`) → "The cellar" (`cellar`) → "4:13" (`after`) → London → end card. Each part can also be opened alone. The five locks in the blue door are gone.

- **`cellar.js`** is the place: a piece of the hall with the door, 21 steps, the workshop (oven, shelves, bench, lamp), the curtain, the big room. **`cellar-kit.js`** has the door with its sign (also used in `home.js`), the machine, the locks, the keys and the lever. **`cellar-story.js`** is the story. **`after.js`** is the yard of `last.js` one minute later, with its story in `after-story.js`.
- **What the player does:** turns the sign (PAS ENCORE, on the back MAINTENANT), goes down, pulls the cord of the lamp, looks at three things (a cap, six small cups, a photo), pulls the curtain, wipes the dust off, turns five keys, says the names, pulls the lever twice. Everything heavy can be held (Space, E, Enter, touch) or tapped a few times.
- **People come back as light through the porcelain:** a second small stage is drawn into a picture (`W.stage`), and the dial shows it as a lithophane. Walt and Modou finish the sentence in which they disappeared. Papi is formed out of the dust of the room (`W.gather`).
- **`gone.js`:** the right arm now goes last, together with the face, so that Papi's last hand can point at the house. Nobody else changes, because the others disappear completely.
- **The machine throws flowers on the walls** with a lamp that has a slide in it (`W.backL.map`), not with real shadows of the wheels: those were six times as slow.
- **`main.js`:** `W.tell` is now there in every place, not only in places with cars.
- The photo `data/friends.jpg` was taken inside our own game.
- **To record:** all of `cellar-story.js`, most of `after-story.js`, and single lines in `museum.js`, `home.js`, `garage.js`, `glacius.js`, `last-story.js`. `voices.py` knows the two new files and one new person, Émile (19, carried the coal). ARIA laughs for the first time in the whole game: check by ear how the voice says "Ha ha ha ha!".
- **Open:** never seen on a real graphics card; the sounds were never heard; the cap looks a little like a plate from above.

51. **La Réunion, played by the author (30 December)**: he could not go on after the first fight. Reasons, all fixed: the scene at the lava began only in one small circle on the road (now along the whole edge); one could be killed by the lava before anybody had said that wet clothes help; between x = -2 and x = 10 an invisible wall stood before the water, so that one could not get wet; "Get wet" worked at one place only (now one simply runs into the sea, anywhere). After three falls into the lava ARIA offers help. Shiyo is now half as big (7 cm) and lives in the front pocket of the trousers.

## The fights, reworked (31 December)

The author played them by hand and found them awkward. What was wrong, and what it is now:
- **School, first opponent (Master Tomoe):** the training could not be won: he had endless lives and nothing said so. Now three numbered lessons (strike, guard, dodge), then a real short fight: "Now touch me three times." (`o.train`, `o.bout`, `o.known` in `round()`, `school.js`).
- **After every defeat** in the school the opponent becomes a little slower and calmer (three steps, then it stays). Not the Iron Guest.
- **Everybody bows** (`bows`, `greet` in `Fight`): before the first try, and after the last blow both step back, lower their weapon and bow, whoever has won. Space or a strike makes the first bow shorter. The Iron Guest does not bow; he is not a guest. In all other places beaten people lie down as before.
- **Goro's hammer:** he carries it on the shoulder (`stance: 'carry'`), it stops at the body (`touches()` in `fighter.js`: a weapon that meets a body bounces back; for all weapons except fists and light blades), and when it misses, its head is in the ground and he is open: "Now! Strike!" (`slam`). Getting out of the way too early counts too.
- **La Réunion:** on the beach the two men come one after the other, on the road both at once. Nobody attacks from behind the camera any more (`seen2`: the second one stays beside the first, in all fights). Fists really arrive. Long things are held upright when the hero has only his fists (`stance: 'high'`). The camera stands more to the side.
- **Test:** `tools/quick/duels.js` (five simple players). A player who only strikes wins against Tomoe and Goro and mostly loses against the twins, Ren, the soldiers in China and the printing house; whoever guards or waits for the right moment almost always won. Not replayed: the last fight against Voss. Never tested by hand or by ear.

## The AI world, reworked (31 December)

- `wish-kit.js`: bodies (`PRO` is the outline, `hull`, `glowG`), faces of light (`face(g, kind, w, glow)`), `makeNoon({ name, k, light, gold })` for everybody with a name (`openTo = 1` opens the chest, `bare` = no heart inside, `watch = 0` = does not follow him with the eyes), `towers`, `traffic`, `planet`, `heartTree` (`set(0..1)` lifts it out of the water).
- `liar.js`: the rules of the puzzle without any picture. A new round: five rows `[who, words, is it true if L lies]` and two hints; then `check()` must stay true. It must be clear to a child that the two who contradict each other can't both be right.
- For tests: `W.liarCase = 0..3` before `begin()`; `W.robot` finds the way through the whole chapter.
- About 1.4 million triangles, 113 draw calls (as before). Never measured on a real graphics card, never played by hand, voices never heard by a person.

## The bonus races (the author, 31 December)

Only the Bedtime Cup is shown. **The Bedtime Cup 2 and the Grand Tour are a bonus** for whoever has been first in the bedroom, the kitchen and the bathroom (in any order, each as often as one likes; kept in `starfall-firsts`), or has won the whole Cup. The rule stands twice: `second()` in `bedtime.js` and the class `bonus` in `main.js` (`index.html` hides the two buttons without it). Testing mode shows everything.

## How the hero talks (31 December)

A child of 11, not a small grown-up: surprised, proud, impatient, hungry ("Has it got snacks?", "Are we there yet?", "I can count, ARIA."). Capital letters for the one word that he shouts. Short, simple English, no slang that gets old. In sad scenes (Kaz, Oda, Papi, the darkness) he stays quiet and plain.

## The cheese (31 December)

The box "Sonia. Bring it back." stands on the shelf of the Lumen. Then somebody asks in every country what is in it, and what one does there with such a thing: Georgia 1829 (bury it, twice), New York (out of the window), La Réunion (Voss's men: into the volcano), Dakar (not even into the sea, the fish would move to Brazil), Kabylia (the only thing they did not invent), the AI world (four hundred uses, all of them outside). In Roubaix he can finish the sentence of the man from Paris himself, and Sonia turns it round. `const away = await stinks(W, me)` puts the box into his hand, `away.look()` is a shot of it, `away()` takes it away.

## Shiyo's own lands (31 December)

Four lands of the toy world in which **Shiyo** is the one who runs; the hero only holds the buttons: The Cotton Snow, The Hot Oven, The High Books, Grandfather's Cave. He looks for his grandfather, a real dragon, and finds one warm scale: "Home smells of vanilla, and a bit of fire" (that leads to La Réunion). Not needed for the story: from the start question of the Bedtime Cup and from the menu (`shiyo`).

- `shiyo-lands.js`: the maps. `solo: 1` = Shiyo runs. Colours of a land: `felt`, `ply`, `wall`, `light`; `snow: 1`.
- `land16.js`: with `solo`, E breathes fire (`p.fire`): it burns biscuits (`b`), melts ice (`i`, new) and throws beetles, moths and frogs away; the leaves carry him nearly twice as long, so gaps of 8 to 12 squares are possible.
- `diorama.js`: `alone()` moves him; `toys.js`: `W.solo` tells the story. `variant()` in `main.js` gives one place a second name (also for the Bedtime Cup 2; `bedtime2.js` is gone).
- **Proof:** `node tools/solo-lands.mjs` : a robot finishes all four with the real rules. After every change of a map run it again. Never played by hand.

## Roubaix, reworked (31 December)

The author found the street poor: good houses, nobody in it. It is now **the big street fair** of the north: 13 stalls with old things (`stall`), strings of flags that move in the wind (`bunting`), a hill of mussel shells (`shells`), twelve people, a brass band made of notes (`brassband`, our own tune), and **two giants of willow and paper** (`giant`): Big Odile and Little Marcel, five metres tall, as the towns of the north really have them (names and figures are ours). All parts are at the end of `lille-kit.js`.

- When the rain stops, the band begins and Odile dances. On the way to the mill a woman stops the hero: Marcel can't dance, because his legs are eating chips. "I'll be his legs!" or "I've got no time" (one may refuse).
- **The dance** (`giants()` in `lille-story.js`): keep the giant upright with left and right for 24 seconds; who falls sits down, everybody laughs, and it goes on from there, a little easier each time. Tried with simulated players: who reacts after half a second falls about once.
- Inside, somebody has scratched into the wood: "Listen to the big drum. And bring him back."
- About 1.75 million triangles, 370 draw calls: the heaviest of the northern places. Never measured on a real graphics card, band never heard by a person.

## Helper report: Kabylia, a walk up the mountain (point 14)

**Built:** an optional chapter between two moments of the village. New files: `mountain.js` (the place), `mountain-story.js` (what happens), `mountain-kit.js` (land, limestone, cedars, prints, the wide land down to the sea), `fur.js` (a Barbary macaque and a kid with bones and real fur), `data/mountain-photo.jpg` (made by `tools/make/mountain-photo.js` and `.py`).

- **The way:** in the free part of the village Yanis calls that Director, the smallest goat, is gone again. "Talk to Yanis", then "Not now" or "Go and look for Director". Tracks in the snow; a monkey takes the headphones, with ARIA in them; balance over a fallen cedar; climb a wall; do nothing until the monkey is bored; its cupboard in the rock with an old tin behind a stone; fog, where one shouts and the echo shows where rock is; carry Director up; the fog sinks and shows the land down to the sea; the photograph; the last echo. Then back to the village with everything collected so far (`globalThis.__walk = { have, done }`).
- **The find:** five friends without faces (hammer, letter, spoon, white clay, something golden) and a sixth on a kitchen chair, in the hero's hoodie, with a line of gold on the headphones. It names nobody. In the case file as `photo`.
- **What it gives:** the skill `wind` ("Second wind": once in every fight one gets up again, `fight.js`), and Tonton knows the photograph in the last chapter. The chair belongs to Nna Ouardia, and she wants it back.
- **The avoid-list:** no weapons, no magic friendship: the monkey is wild, a thief, and only bored. The one Kabyle word (tizi) was left out.
- **Another hero:** no "boy" in the lines. The photograph must be taken again with the other body (one command, see the top of `mountain-photo.js`).
- **After every change of the mountain** (land, stones, trees) take the photograph again, or it no longer fits when one holds it up. The stones are thrown with a fixed row of random numbers: one stone more or less moves all the next ones.
- **For tests:** `W.robotAt` starts in the middle: `tracks, hands, voice, log, wall, spring, hole, fog, kid, view, tin, echo`. The fog is one number, `fogTo(metres)` in the story: how high it stands in the valley.
- **Open:** no voices yet (new speaker `Echo`). Never measured on a real graphics card (about 4 million triangles with shadows, like the village), never played by hand or on a phone. The sun stands over the sea, which is not right for winter there; it was chosen for the light.

## Helper report: Lille and Roubaix (points 15 and 21)

**Built and playable from the menu:** “Lille and Roubaix” (`lille`) and “The mill” (`mill`), between Kabylia and the take-off. Whoever is sent to `liftoff` from anywhere but the mill goes to `lille` first (one condition in `go()` in `main.js`), so `village-story.js` did not have to change.

- **`lille.js`**: a street along a canal in the rain: brick houses, barges, a green footbridge, a friterie, the mill, the belfry in the haze. He carries the cheese; people step back from it (`think` in `people`). The rain stops during the story (`W.sky(0..1)`, `W.to = 1`).
- **`mill.js`**: the hall: the loom (`W.loom.weave(row)`), a robot made of a crate (`W.bob`), a wall of thread, a board with the three ideas (`W.ideas(n)`), and the canal outside the gate where the ship flies.
- **`lille-kit.js`**: `terraced`, `mill`, `chimney`, `belfry`, `canal`, `barge`, `footbridge`, `rain`, `cheese` (steam and three flies of its own), and the people `north()`. An old face and white hair without a new body: `aged(p)`.
- **`cards.js`**: programming with big cards. `weave`, `cart`, `ship` are plain rules without pictures (they say what happens for every possible answer). `deck()` is the row of cards on the screen: arrows and Space, numbers, two hands, mouse, touch, controller. It can be used for other places.
- **`lille-story.js`**: all lines. One cannot lose: after each mistake the right cards stay, and the help gets clearer.
- **Used later:** the flag `starfall-cards` (browser storage) changes the first lines of `liftoff.js`: he puts his own cards in.
- **For testing:** `W.robotGo` solves all three. `W.trial = [chain, ...]` gives other answers first.

**Open:** no recorded voices yet (new in `voices.py`: Sonia, Nour, Didier, Neighbour; French names: Roubaix, Lille, Maroilles, wassingue, to be checked by ear). Never seen on a real graphics card or a phone, never heard. The gag of the Maroilles exists only here (a man from Paris, then Sonia turns it round); the other countries are still to be written.

## Helper report: the Grand Tour (races from every place of the journey)

**Finished on 31 December 2026:** all six races driven to the end after merging (24 times each without pictures, twice each in the browser), voices recorded, music made.

**Built:** six new races, a shelf with six biscuit tins as the way to them (menu: "The Grand Tour"; also a choice at the Bedtime Cup for somebody who comes back), and the mystery. The Cup of the story and its four races are unchanged (checked: the simulation gives exactly the same numbers as before).

| Tin | What is different to drive | What one throws |
|---|---|---|
| 1 The Oven (Limoges) | After each round two thin shelves lose one half; hot air carries one over the fire | Glaze, plate, straw, gold dust, white dust, teapot |
| 2 The Kilns (China, 1650), four rounds | Bridges swing under the car; kiln doors blow fire; under the paper dragon one is faster | Firecrackers (they explode a moment later), swallow, teacup, fan, silk, tiger |
| 3 The Clocks (Japan) | Brass wheels in the road turn the car away, one tooth after the other; two pendulums; a spring board | Crane, alarm clock, paper umbrella, spring (one jumps), clock hand, top |
| 4 The River (Georgia) | Slippery, with a current that is fast in the middle; stones, logs, a whirl, a waterfall | Pine cone, nugget, frying pan, paddle, tin beaver |
| 5 The Beach (Senegal) | The sea comes over the road; where it has just been, one is faster; drums throw one over the boats | Flip-flop, football, basket lid, sail, drum (the others dance), tin crab |
| 6 Space | Hardly any weight, four gaps one must fly over, one steers in the air | Paper rocket, sock, tin-foil hat, star, comet |

- **Files:** `tour.js` (the shelf, the order, what is open, all the dialogue), `tour-tracks.js` (roads and rules, no pictures; `TOURS`, `GRAND`), `tour-kit.js` (lights along a road, landscape, foam, crushed paper), `race-limoges.js`, `race-china.js`, `race-japan.js`, `race-georgia.js`, `race-senegal.js`, `race-space.js` (pictures, things to throw, sounds). Small hooks in `kartsim.js` and `bedtime.js` (`W.mod`), one line in `main.js`, a few lines in `orbit.js`.
- **A new race** is one entry in `TOURS` and `GRAND`, one file with `look, tells, build, props, tick, hear`, one entry in `FILES`, `MINI`, `COL`, `hello` and `after`.
- **To open a lid:** first, second or third in the race before, **or come to the end of it twice** (a beginner who only steers and never slides hardly ever comes in among the first three: he would have stayed in front of the second tin for ever). Reward in buttons: 15, 10, 6 (a better place later pays the difference). In testing mode all tins are open.
- **Kept in the browser:** `starfall-tour` (best places, lines already said), `starfall-seen` (all places where a story has started, written by `main.js`: useful for other things too).
- **The mystery:** he recognises a place only if he has really been there. In space: "I’ve never been to space. So that must be wrong." In orbit, only for somebody who has raced in the last tin: "Wait. I know this one."
- **Music:** `tools/make/tour_music.py` makes one piece for each race (`data/music-tour-*.json`): house with porcelain cups (Limoges), slow heavy drums and a zither (China), city pop with ticking clocks (Japan), banjo and hands (Georgia), our own drum patterns and a wooden xylophone (Senegal), synthesizers (space). In the last round a second layer comes in. Measured (loudness, seam of the loop, notes against the chords), never heard by the one who made it.
- **Stunts (the author's wish, 31 December: "loopings and other crazy jumps", "hit space during a jump to add a figure"):** loops, corkscrews, long flights through hoops, a drive round the outside of a planet. In the six races of the Grand Tour and the four of the second Cup. `stunts.js` has the rules: `STUNTS` is the list (kind, where it begins and ends on the road, how high); a stunt is a path of its own ("rail") on which a car keeps its lane and sticks upside down; with `lane` only those get on who drive over the arrows (a short cut for the brave). `stunt-kit.js` has the pictures: `LOOK`, one entry for each place. **A new loop is one entry in `STUNTS`**, on a straight piece of road (about 32 m for one loop, 55 m for two); then nothing else may stand there.
- **Falling off (the author, 31 December):** `StuntRace.spill / spilling` in `stunts.js`. Who keeps steering out at the edge of a loop, a corkscrew or a high road goes over it (0.3 s, with help 0.55 s) and tumbles down. On the ground he drives on by himself. Without a way back (gap, water, space) he comes down on a thread before the place, and for 14 s the edges hold him (`c.guard`), so that nobody falls off the same loop for ever. The others fall now and then, too. The jokes are in our own words: never name a figure of another company's game.
- **The way past a loop (the author: "we should be sometimes able to avoid loops", and "there is a shift of the car to the right"):** a loop with `way` stands on the left half of the road (`WAY` in `stunts.js`: it begins 7.6 m left of the middle and comes down 0.2 m left of it). Left of the middle one gets on and keeps one's own line; right of it one drives past on a door mat, which is slow. A fence and a sign part the two. The loop is a little quicker for whoever stays on it. Only the loop in space takes the whole road, because there is no floor. A loop must stand on a straight piece: in Tokyo it was moved, because everybody slid past it after the bend.
- **Sir Tock and the Ladybird:** `Duo` in `tour.js`, lists that go round (`starfall-duo` remembers the place): after a race for first / near / late / fell off, when a round begins, when one comes back. While one drives, Space, E and the thumb belong to the car, not to the words (`W.racing`).
- **From one race to another:** `ways()` in `tour.js`. On the shelf: S, down, or the thumb down, or the cup at the left end. After each race: "Other races". What is still a bonus is only in the list when it is open or in testing mode.
- **Helpers (the author, 31 December: "more items in favor of the racer ... the rocket should give a rocket boost rather than hitting an opponent"):** `HELP` in `tour-tracks.js` has the rules and the words, `HELPERS` in `tour-kit.js` the small models and what one sees on the car. Five kinds: jet (rocket, kettle, firework), push three times (chili, mango), tow, which pulls and steers (flying saucer, horse, tug boat, taxi), ghost (bed sheet: through everybody), luck (cat: five buttons and an umbrella). A new one needs only an entry in both lists. In space nothing is shot forwards any more.
- **The two Cups:** `bedtime` is the first one, on the plain roads (`makeTrack(room, plain)`); `bedtime2` is the same place with the stunts (`Cup.two`). Before the first one Sir Tock says that these races are the most difficult ones. After the win: "I lied." The second Cup is open for whoever has won the first or has come to its end twice. Order in the menu: Cup, Cup 2, Grand Tour.
- **Figures:** Space in the air: a backflip; with left or right: a roll; with back: a full turn. In every jump, as many as fit. Each finished one pays a button, all together a push on landing. Not finished on landing: slower. A jump that is too short for a figure does nothing.
- **Tests:** `tools/quick/tourlaps.mjs` (every race in seconds, with a robot, a beginner and somebody quite lost) and `tools/quick/tourrace.js` (one whole race in the browser).
- **Open:** never played by hand. A beginner who does not slide comes in last in most races, also in the old ones of the Cup: ask the author if the help should be stronger. La Réunion and Kabylia could follow.

## Two faults in New York (31 December)

- **Shop windows blinked:** the wall inside each shop lay exactly in the wall of the house. Never let two walls share one plane: a few centimetres between them. To find such places: the same view several times with the camera moved by 2 mm, and mark the pixels that jump there and back.
- **Shiyo was invisible after the clothes shop:** `back(W, tools, 2)` in `newyork.js` starts in the middle of the scene, and Shiyo still stood 30 m under the street. Whoever starts a scene in the middle has to put everybody in their place.

## Mafate: the faham, Shiyo's tree, the eggshell (31 December, the author's idea)

- **The chain:** in the theatre he takes Shiyo's **eggshell** (it was a sea shell before). Shiyo flies him to the island "where my eggshell comes from". Elie: the bissap is good, but with **faham** it is way better. Without it he drinks and is still there: stuck in La Réunion (he may try again, the lines change). So he walks to **Mafate** (`mafate.js`), finds the faham, puts the eggshell under a tree, comes back (`globalThis.__faham = 1` starts `reunion.js` at Elie's table), drinks, and is in Senegal.
- **`mafate.js`** is the place, its plants and its story in one file: a path along x (`WAY`), the near land (`H`), the wide land (`FAR`), Trois Roches with the river, a trunk to balance on, five trunks with something on them (`FAHAM`, the fourth is right; Shiyo says cold, warm, hot), the big tree, the egg (`makeEgg()` in `shiyo.js`: `close(k)`, `glow(k)`).
- **Real:** no road into Mafate; Trois Roches; faham is an orchid of these islands, used for rum and tea, and too much of it has been taken (that is why he takes only three leaves); the **benjoin** (Terminalia bentzoe) grows only on these islands, is very rare, is being planted again in Mafate, and its fruit has two wings.
- **To check with somebody from the island:** whether the old leaves of the benjoin turn red (no source found, it is our picture of it), the Creole lines of Elie and Lina in `tools/make/voices.py`, and how to say "faham" (the author says fa-am).
- **A person whose hands are set by `p.hands`** does not know how high the ground is: set `p.root.position.y`, too, or use `p.carry` with places in the world. Two scenes had people in the ground because of this.

## Senegal: the boat (31 December)

A rope at the bow, three people in a line who look at the boat, lean back from the heels and walk backwards up the beach, rollers under the keel. `shorts()` in `dakar.js`: `lay(u)` (the boat on the slope), `line()` (where the rope runs), `stand()` (people), `draw()` (rope).

## Voices: words in capital letters

The voice spelled them ("G, I, V, E"). `calm()` in `voices.py` gives it the word in small letters; the screen keeps the capitals. Only ARIA is a name. 167 lines were recorded again.


## Beaubreuil, the school yard and the hall (31 December)

- **The quarter** (`beaubreuil.js`) follows eight photographs of the author (they are not in the project). `part(L, floors, style)` builds one step of a block in one of four styles: `tile` (belts of small tiles, grey with pink triangles, green balconies), `strip` (ribbed, brick at the foot), `ochre`, `grey`. A gable of coloured boards, white shutters at every height, a covered walkway with a milky roof, a playground, red bins. `farBlocks(K, scene, list)` draws the blocks far away and is used by the school yard, too. `last.js`, `after.js` and `darkhome.js` use the same quarter: look at them after every change.
- **`cour.js` holds two places.** `default` is the yard of the **École Gérard Philipe** (`#cour`), `hall` is the sports hall (`#csp`).
- **The football match** (`match()`): three against three, no keeper, the fence plays along, three goals win. Arrows run, Space passes, shoots near the goal, and takes the ball. `tools/quick/matches.js` plays it with real keys: a clumsy player wins about 7 of 10, a good one always; in testing mode one cannot lose. Whoever loses may try again or give up. In every case the kids look after ARIA, so she isn't alone.
- **The order in the story** (the author, 31 December): time runs again, soup → ARIA finds one clock that still says 4:12, the scoreboard in **Beaublanc** (`__evening = 1`, place `csp`) → he plays the evening of 1993 again → he comes back (`__evening = 2`), and the kids have taken the ship: "Oh no. Not sport AGAIN." (`__match = 1`, place `cour`) → football → the goodbye at the blue door (`__kids = 1`). `after-story.js` starts at the right place by these three marks.
- **The bib** (`bib(person, colour, number)`) is cut out of the person's own body, so it moves with it. It can be used for every team.
- **The basketball quest** (`evening93()`): one evening has fallen out of time, and only the caretaker Raymond remembers the cup. **Richard Dacoury and Yann Bonato** come out of the light, teach him, and check whether he is really from Limoges: cherries with stones, plates turned over, "There's nothing to do here". Three rounds: stay in front and take the ball (Dacoury), pass to the one who is free (Bonato), the last seconds in Athens. Each miss makes the next try easier. **Whoever plays badly sulks** (`SULK`, `sulk()`), and they say: "He's a real Limougeaud. I can tell. Even if he can't play." Whoever plays well is suspicious until he grumbles. Also from the court of Beaubreuil and from the menu.
- **What is real:** 15 April 1993, Athens, Limoges 59, Treviso 55, the first French club to become champion of Europe in a team sport; Korać Cup 1982, 1983 and 2000, Cup Winners' Cup 1988; three trophies in 1999/2000; nobody else wears Richard Dacoury's 7. **Invented:** Raymond, his wife, the seconds on the clock and how the last points fell.
- **Real people:** the scene with Richard Dacoury and Yann Bonato is a tribute by the author in his private game. The bodies are ordinary bodies of the game, no likeness; every word is invented. Dacoury wears the 7, Bonato the 8 (the author told us). If the game is ever released, ask both of them and the club first.


## Nobody gets stuck between people and furniture (31 December)

The author got stuck in the clock room between the armchair, Kaz and the table. People pushed him back by a fixed distance, the furniture pushed him the other way, and every step was undone. Now (`free()` and `slip()` in `main.js`): nobody can come nearer to a person, but a person never throws anybody back; and whoever pushes for half a second without moving, squeezed in, slips out to the nearest free place, never through a wall. `tools/quick/stuck.js place [goal] [seconds]` walks into people from all sides and counts who does not get out. Run it when a place gets new furniture or people.

## Toy world: nobody is stuck at a pot any more (31 December)

- **What was wrong (the author was stuck on the Shelf, down arrow, "Run to the last pot"):** K, J and L are keys of the normal game (jump, run, spin), but they are on the right side of the keyboard, so one press switched the keys for two hands on, and from then on the down arrow did nothing at a pot (only left and right together did). A pot also took him only within 9 points of its middle, so on its rim nothing happened. And in "Four twelve" a jump on the professor's head stopped the rules (`L` was not known in `think()`, since Shiyo's own lands), so he could never be beaten.
- **What it is now** (`land16.js`, `toys.js`): the down arrow goes down with both kinds of keys; the whole top of a pot counts; **the last pot of every land takes him in by itself when he stands still on it for a second**, so a land can be finished without any side pot and without knowing the key. Pots without a way stay closed, as before. The professor can be beaten again.
- **How to test:** `node tools/land-limoges.js` (all five lands, with the professor) and `node tools/solo-lands.mjs`; `node tools/quick/pots.mjs` stands badly on every pot of every land (rim, no key) and says which ones take him; `node tools/quick/potkeys.js PORT` presses real keys in the browser (normal keys, keys for two hands, K pressed first, no key at all). Not played by hand.

## Helper report: more of Voss's people (the kit, La Réunion, Mafate, Voss seen once) (31 December)

**The running idea, for every place:** the closed helmet stays on, and over it they wear what they think the locals wear. They are a little stupid and never cruel, and they obey rules: they queue, they ask before they hit, they say sorry. They know the area and not the spot.

**The kit, `voss-kit.js`.** How a place calls it:

1. In `cast()`: `c.guava = await undercover(Person, { look: 'hike', a, b, c, hat: {...}, pack: colour })`. `LOOKS` has `beach` (flower shirt), `hike` (anorak) and `city` (a coat); a new look is one more row there. `hat()` and `pack()` put a hat on the helmet and a rucksack on the back.
2. In `begin()`: `const g = search(W, tools, { who: [p1, p2], paths: [[[x, z, yaw, rest], ...], ...], at: [[x, z, yaw], ...], lines: [...], ask: [...], seen: () => meet() })`. They walk their rounds, talk while he is near, and `seen` is called when they notice him (a few metres in front of them; behind them only when he is very near or runs). `g.blind = 1` switches their eyes off, `g.down = 1` their legs.
3. Tricks: `g.noise(x, z)` (a stone into a bush: they go and look there), `g.send([[x, z], ...], then)` (they march away one behind the other), and in the place's own `seen` a `choose(...)` to lie to them.
4. A fight, only where it fits the place: `const won = await brawl(W, tools, { who, room: [x0, x1, z0, z1], own: his weapon or null, arms: [() => weapon, ...], style: [...], life: [...], duo: true })`, then `floor(W, p)` lays a beaten man down. In testing mode one cannot lose it.
5. Voss himself: `c.voss = await vossMan(Person)`, `far(W, c.voss, x, z, yaw)` puts him far away with his porcelain watch, and `const n = sawVoss('place id')` writes the browser storage `starfall-voss-seen` (a list of place ids, each once). `n.again` is true exactly once, at the second place: there the hero says "That guy again?". Also in the kit: `lob()` (something that flies), `cry()` and `echo()` (a shout and its echo).

All lines of these people stay in `searchers.js`, because `voices.py` reads that file. The two old groups of La Réunion keep their own code there (`troop()`); only the new groups use the kit. `brawl()` is the old `bout()` with the numbers taken out.

**La Réunion, the third group** (`hotMen`, `hotTeam` at the end of `searchers.js`; four hooks in `reunion.js`). Lychee (bucket hat) reads a map that he holds upside down, Pineapple (big sun hat) measures the lava with a spade. They stand inland of the road, at the edge of the lava.
- **The moment:** right after ARIA has explained the lava, the camera goes to them: "It's here somewhere. Voss said: near the hot bit." "I've measured it. It's ALL the hot bit." The hero: "They don't even know WHERE it is!"
- **Voss, once:** then a long lens shows a man in a fine coat far up the slope, looking at a watch. "Who wears a COAT on a volcano?" When the camera comes back he is gone. Nobody says his name.
- **Afterwards they look for the hero.** Wait until they look away; or throw a stone into the bushes (the stones from the beach; they run to the noise); or be seen: they stop him politely and show a photo of him, upside down. Three answers: "That's not me. That one's upside down." (they believe it and never look at him again), "That one went into the sea." (they march to the sea in a line and measure it), "That's me!" (Pineapple asks: "May I hit you with the spade? Sorry. I have to ask."; then a fight against both).
- **Coconuts** lie under the palm at the end of the beach. One in the left hand: in a fight the button throws it at a helmet ("Bonk."): it takes two lives, never the last.
- Lost fight: back to the beach as before (`lose('fight')`); they are back, too. Fooled or sent to the sea, they stay so.

**Mafate** (`hikeMen`, `hikers` at the end of `searchers.js`; three hooks in `mafate.js`). Guava and Tamarind, anoraks, bucket hats and rucksacks that are too big, on the path behind the trunk of Trois Roches. "Voss said: under a special tree." "They're ALL trees." They look under every tree and are at number forty-one. **No fight here.**
- **The echo:** button "Shout" (from the trunk to the signpost). The echo comes back from where he looks. Looking at the valley or at the mountain: they run after it, in a line, the wrong way ("Marla. One hour and thirty minutes."). Looking at them, or back: "That wasn't an echo. That was a kid. Bonjour!", and he is sent back behind the sign, politely.
- **Or walk past** while both look under a tree with their backs to the path.
- **After two tries that went wrong**, Shiyo burns a small hole into their map with his one spark, exactly at Marla, and they go there. So nobody is stuck. In testing mode every shout works.
- They walk away from the forest. They never come near Shiyo's tree.

**New speakers** in `voices.py`: Lychee, Pineapple, Guava, Tamarind (mixes, with the helmet sound; never voice 8 or 4).

**Test:** `tools/quick/voss.js reunion talk|sea|fight|lose|nut|stone` and `voss.js mafate valley|up|at|behind|walk|sneak|turn`: a robot walks to the place, from there real keys answer, shout and throw. `SHOT='regex'` takes pictures at lines.
- **Open:** never played by hand, on a phone or on a real graphics card; the voices were recorded and never heard. The hats look almost white in the full sun. Voss on the slope is small: if the author wants him nearer, `VOSS` in `searchers.js` is his place. How hard the fight against the two with the spade feels must be judged by somebody who plays. In Mafate the two walk straight up or down the slope when they leave, through the plants. Other places do not use the kit yet (New York is built by another helper).
- **For another hero:** the new lines say "this one" and "a kid", never "he" or "boy".

## Helper report: Voss's people in New York (31 December)

**A proposal, built. The author has not seen it.** Everything is in one new file, `look-tests/limoges/agents-ny.js`. `newyork.js` has two changed lines: the place is now `const NY = {...}`, and the last line hooks the new file on (`hookNY`). The dark New York uses the same street and gets none of this.

- **Who:** two men of Voss, **Bagel** and **Pretzel**. The closed helmet stays on. Over it: a trench coat, and a hat ON the helmet. Pretzel reads a newspaper with two holes. It is upside down.
- **First visit.** Bagel lies on his belly at a wrong drain near Rosa's stand, one arm in it, and reports to nobody ("Nothing special. Next drain."). Then he really gets up, walks down the pavement, and lies down at the next drain. If one stands in his way he waits and says "Excuse me". A taxi driver shouts at him. Pretzel waits at the red light that has been red for an hour. One can talk to him ("Talk to the man with the newspaper"). When the hero runs after Shiyo over the crossing: "Stop! It's RED!" "After him!" "I can't. It's red." They never step off the pavement, so they never block the way to the real drain.
- **Second visit** (after the toy world, also out of the shop). They are two drains further, at the corner where Shiyo waits. Pretzel looks up and down the pavement (about 5.6 metres, shorter in testing mode). Three ways: walk behind his back, walk in the road (they do not leave the pavement), or "Say hello". Then there is a fight on the pavement, one man after the other, they have rolled newspapers. The hero has his fists, or "Take a newspaper out of the bin", or "Borrow Rosa's umbrella" (these two prompts come only after ARIA's advice, or after a lost fight). Whoever loses is carried back to the coffee cart, "very politely", and can try again. Whoever wins: both lie on the pavement and talk. In testing mode one cannot lose (that is how `Fight` works everywhere).
- **Voss himself** is the man with the watch (`c.suit`). Coming within about 4 metres of him writes `newyork` into the browser storage `starfall-voss-seen` with `sawVoss()` of `voss-kit.js`. If this is the second place where he was seen: "That guy again?" and ARIA says something dry that is not true.
- **Drains:** eight small kerb drains along the avenue, so that "every drain" can be seen. The real one in front of the toy shop is as before.
- **Voices:** new speakers `Bagel` and `Pretzel` in `tools/make/voices.py` (own mixes, with the helmet sound), and `agents-ny.js` is in its list of files.
- **How to test:** `tools/quick/keys-newyork.js v1 | lose | road | back [testing 0|1] [picture prefix]` plays with real keys, badly: walks into the men, stands in the way, goes into the road, loses the fight on purpose. `SEEN='["clocks"]'` in front of it fills the list of Voss. The robot: `film.js newyork ...` and `GO=back ON=1 film.js newyork ...`.
- **Open:** see the builder's report for what was tested and what was not. The fight was only played by a robot and by random keys. Of the kit for every place (`voss-kit.js`) only `sawVoss()` is used. The two men, their search and their fight were built before the kit was there and are their own code in `agents-ny.js`; moving them onto `undercover()`, `search()` and `brawl()` of the kit is not a small change and is not done.

## Helper report: Voss's people in Senegal and in Kabylia (31 December)

**A proposal, built. The author has not seen it.** Nobody is fought in these two places, not with fists and not with things. Voss's people are strangers who do not fit. The people of the place deal with them in their own way, and the hero helps with one answer. The "local clothes" are the tourist's mistake: the joke is always on Voss's people. The list "what to avoid" in `NEW-STORY.md` was read before and after.

**Where the code is.** All of it, and every line, is in `searchers.js` (the block "Senegal and Kabylia", before the Mafate block), because `voices.py` reads that file. It uses the kit (`undercover`, `search`, `vossMan`, `far`, `sawVoss`). The hooks are new lines: `dakar.js` (an import, the cast `beach`, `ngorPut` in `people`, `ngor()` and `voss.lesson()` in `begin`), `village.js` (an import and the cast `folks`), `village-story.js` (two lines: `figs()` after the walk to the ship, `figs.leave()` before the repair). The cast of the two helmets is added only in these two places, so they are not in the arena, on the roof, at the take-off or in orbit.

**Senegal, the beach of Ngor (`dakar`).** **Melon** (straw hat on the helmet) and **Cashew** (bucket hat), in flower shirts, sweep the wet sand with metal detectors. They beep.
- **The first time he comes near** (about 7 metres, any time before the lesson): "Voss said: near the water." "It's ALL near the water." They find bottle cap number forty-one. The hero: "Sun hats. Over HELMETS." Modou films it ("Day three! ... Eleven views."), and Tonton laughs before anything has happened.
- **If he walks into them**, the detectors beep at his headphones: "Excuse me. Are you a bottle cap?" Three answers (No. / Yes. / It's only my headphones.), all harmless. Afterwards they leave him alone.
- **Khady** brings them fataya, because Madame Sarr wants everybody to eat. They can't eat: the helmets stay on. So they hold them.
- **After the lesson on dry sand** (everybody sees this, also who walked round them): they stand behind him, because three people in a row are a queue. Awa tells them about the holes in the beach. Modou takes the fataya. The player says what the queue is for (the surf lesson / the island, which is ALL near the water / it isn't a queue). In every case **Awa sells them a surf lesson**, six thousand francs each, on the two old boards. They lie down on them, on their backs, and the sea takes them away. "They paid to leave. I've never seen that work before." Awa has the money for a new fin; Modou has nine hundred views.
- **Voss, once:** then a long lens shows a man in a fine coat on a balcony of the second floor, far down the beach, with his watch. "In a COAT. It's thirty degrees!" "Then he isn't here for the beach. Don't wave." Then he is gone. `NG.voss` and `NG.up` are his place.
- The arena (`laamb.js`) and the roof (`terrace.js`) are **not touched**: the arena is one long ceremony, and the roof ends with Modou, who disappears. Two helmets would be wrong in both.

**Kabylia, the village (`village`).** **Fig** and **Olive**, in skiing jackets and wool hats with a bobble on the helmets, come in a rented car that is much too clean.
- **They arrive** when he comes back into the square after Lila has said what the ship needs: "Voss said: up in the mountains." "It's ALL mountains." The ship stands in plain view behind them, about twenty metres away, and they do not see it: "The ship is RIGHT behind them!" "Voss said 'up'. So they look up. Don't point." (`CARAT` is the place of the car, if they should stand further away.) Nna Ouardia: "Have you eaten? ... Sit down." They can't eat (the helmets), so they sit at her table and look at it, "until it's polite". While he is near the table they talk with her (three small scenes).
- **The radio** (optional, button "Look into the clean car"): a radio with a long aerial lies on the seat, and one word about a ship would bring Voss. Dda Meziane, forty years with the telephone company, changes one wire. The player chooses what Voss hears from now on: the weather, the football results of this village, or Nna Ouardia's kitchen. If the player never looks, Dda Meziane has done it by himself (the weather).
- **They leave before the repair**, when the three things are found and he walks back towards the ship: Nna Ouardia has packed their lunch ("You'll have a mouth one day"), Yanis has beaten them 48 to 0, and **Samia**, who picks the olives, needs the place of their car for her crates: she wants the harvest in before the snow. They ask the way up the mountain. Three answers (Down. Until it's flat. / Left. Then left. Then left. / Ask Samia.), all wrong ways, all away from the ship. They drive off across the square. They never notice the ship, they never go to it, and they are gone before the repair: that stays the work of the village.
- **Voss, once:** far away between the olive trees on the terraces, in his coat, with the watch (after the radio, or else after the car has gone). `VK` is his place, `VCAM` the camera.
- The car is one more car of `drivable.js`, parked by hand (`park()`); it has no "Drive" button and its own circle that nobody walks through. The mountain (`mountain.js`) is not touched; a macaque that takes a hat was left out (not cheap).
- `KV` (stage 0, 1, 3; the radio; Voss seen) lives in the module, so a walk up the mountain in the middle does not start them again. From the menu with `AT=repair` (`W.robotAt`) they are not there.

**"That guy again?"** Both places write `dakar` and `kabylia` into `starfall-voss-seen` with `sawVoss()`. At the second place where he is seen, whichever it is: "That guy again?"

**New speakers** in `voices.py`, on a line of their own: Melon, Cashew, Fig, Olive (mixes, with the helmet sound) and Samia. Never voice 8 or 4.

**How to test:** `tools/quick/voss-south.js dakar lesson1|lesson2|lesson3|bump1|bump2|bump3|round` and `voss-south.js village radio1|radio2|radio3|skip1|skip2|skip3|car` (add `end` to a village mode and it plays on to the next place). A robot walks the story; real keys walk (`w`), press E and answer. `bump` walks into the two men, `round` walks round them along the houses, `car` walks into the car from four sides, `skip` never looks at the radio. `SHOT='regex'` takes pictures at lines; it says STUCK if he does not move for 8 seconds.

**To check with somebody from there:**
- Senegal: that fataya are sold and given like this on the beach; the prices in francs (CFA) for a surf lesson (six thousand each); "Maman" is not used; "madame" and "Madame Sarr" as forms of address; whether strangers who dig in the beach would be sent to sea with a joke like this.
- Kabylia: "madame" from strangers to Nna Ouardia; whether a guest who cannot eat would be made to sit at the table and get the food packed; Samia's name, and olives picked into crates when there is snow on the mountain; "the port" two hours down, where one asks for candles (the town that gave candles their French name is not named).
- No new Wolof or Kabyle word is used in these scenes; the lines are English with the French words that were already there.

**Open:** never played by hand, on a phone or on a real graphics card. The voices are recorded and never heard. On the boards the two men lie on their backs and do not paddle with their arms; the sea carries them. Their sitting pose at the table is the one of the village people, with helmets. Whether six thousand francs is funny or only a number is for the author. The hero's lines say no "he" or "boy" about himself.

## Helper report: Voss's people in Roubaix and in the AI world (31 December)

**A proposal, built. The author has not seen it.** No new files: the code stands at the end of `lille-story.js` and `wish-story.js` (so `voices.py` finds the lines), and each place gets it through one hook in its last line (`hookNorth` in `lille.js`, `hookWish` in `wish.js`; both places are now `const LILLE = {...}` / `const WISH = {...}`). Two more changed lines: in `street()` the gate waits for `W.north.gate()`, and in `tale()` the new line `W.leaving = 1`. No fight in either place.

**Roubaix, the street fair. Waffle and Endive.** The closed helmet stays on; over it the blue work jacket of the north and a beret ON the helmet.
- **The stall** (canal side, a few steps after the landing). To be undercover they sell what they dug up while searching: bottle caps, one sock, a leaf, a stone, a mussel shell, a fork, each with a price in francs. The board says "CHOSES TROUVÉES, tout est honnête". They call out while he is near. "Look at the stall with the helmets" (E) is a short scene; one may also walk past. "Four francs. No. I'll be fair. Three." "Voss said: near a mill." "They're ALL mills."
- **The trick of the place: where the cheese goes, they do not.** They smell it through the helmets. Whoever comes within three metres with the box makes them step back, along the water; when he leaves they walk back to their place.
- **Voss himself, once:** a man in a fine coat on the other side of the canal, looking at his watch (in the scene at the stall; whoever did not look at the stall sees him from the gate). Nobody can cross to him. No line from him. `sawVoss('lille')`.
- **The gate of the mill.** When the rain has stopped they have left the stall and stand in the gate: "The mill is closed. We're measuring the door." "It's mill number nine. The first eight were houses." They have a paper (the leaf). ARIA remembers the smell, and the box is on Sonia's table: "Take it. And then you bring it back." One fetches the box, walks at them, and they step back from the gate. Walk away, and they come back.
- **Big Odile.** Stepping back, they get into the dance and begin to measure the giant ("Number ten. It's got a skirt."). Nobody measures Big Odile: she turns round and comes after them, and they run into the hill of mussel shells and stay sitting there. "Mills don't follow!" "This one does!" Then Sonia takes the box: "That's what they all say." This works whether he was Marcel's legs or not.
- **Nobody is stuck:** if they are pushed into a corner for five seconds, that counts as well. Two crates close the strip between the table and the water, so nobody is caught behind the stall, and while the two stand in the gate one cannot slip in behind them (a new `free()` around the old one in `hookNorth`). In testing mode Sonia has brought the box to the gate herself, and one step towards them is enough.
- **How it uses the kit:** `undercover()` for the clothes (a new look is passed as numbers), `search()` for where they stand and what they call out, `vossMan()`, `far()`, `sawVoss()`. Stepping back from the box and the run from the giant are written in `fair()`; the kit has no "run away from something" (its `noise()` puts both men on fixed places beside a point, which does not fit the narrow strip behind the stall).

**The AI world. Teatime and Lunch.** They are the "somebody" who is looking for the porcelain. Disguise: a cardboard box over the helmet with a face drawn on it ("ROBOT", "ALSO ROBOT") and a torch stuck on top as the light. The robots cannot tell: a head with corners and a light is a robot.
- **At the landing** they stand in the rows, two steps from the ship, and try not to move. "My nose itches." "Robots haven't got noses." "Please may I scratch it?" He and ARIA notice them (four lines); then they are left alone for the whole chapter.
- **At the end, on the way back to the Lumen** (clearly after "find the robot that lies"; `liar.js` is not touched). They stand at the edge of the water and ask Noon: "Where is the porcelain, please?" "Define 'where'." The tree of hearts stands in the water right behind them. Noon: "This morning we are forty thousand and two." He cannot want them to go, but a guest may wish.
- **The test: four wishes, taken word for word.** "That they go away" (they are moved one metre: "You did not say 'further'."), "A queue" (three robots; the two join it because it is the rule, and are through in four seconds: "You did not say how long."), "That they find what they're looking for" ("No. That one would hold for ever."), and the right one: "A very long queue, with its end far away from here". Forty-six robots line up along the avenue, the two walk to the end of it, "one doesn't push in". ARIA gives a hint after each wrong wish. One cannot lose; the right wish is there from the start.
- **Voss himself, once:** a long lens along the queue shows the two at its end, and beyond them a man in a fine coat with a watch. `sawVoss('wish')`.
- **How it uses the kit:** `undercover()` (the box is their "hat"), `search()` for standing and whispering, `vossMan()`, `far()`, `sawVoss()`. The queue of the robots is written in `guests()`. In the scenes the two are walked by `march()` in `guests()`, not by the kit, so that a scene never waits for a walk that does not come.

**One fault mended in the kit (`voss-kit.js`, `walk()`, a commit of its own):** `if (p.v < .03) p.v = 0` stopped a man who stood still from ever starting to walk when the picture runs at 60 a second or more (the first step is smaller than .03; at 30 a second it worked). Measured: at 1/60 and 1/120 he did not move in four seconds, at 1/30 he walked. Now `if (p.v < .03 && !want)`. This touches every place that uses `search()`: their people now start to walk on fast screens too. Those places were not played again here.

**New speakers** in `voices.py`, on a line of their own: Waffle, Endive, Teatime, Lunch (mixes with the helmet sound; never voice 8 or 4). Recorded: 103 new lines.

**Test:** `tools/quick/keys-voss4.js stall|past|wish|wishright [testing 0|1] [picture prefix]`: real keys (W, Shift, E, digits), also badly: into the table, behind the stall, into the two men with and without the box, away again, from the wrong side; into the false robots, every wrong wish first, into the queue. `SEEN='["newyork"]'` in front of it fills the list of Voss ("That guy again?"). The robot: `film.js lille ...` and `film.js wish ...`.

**To decide by the author:** the names (Waffle and Endive; Teatime and Lunch are meals because the robots are called after times of the day); francs as the joke; whether the stall should be a scene that everybody sees instead of one that he may walk past; whether Voss over the water is too near (about 14 metres from the quay).

## Helper report: the machine in the museum (step 1, scene 3) (31 December)

**A proposal, built. The author has not seen it.** The story is in `NEW-STORY.md`, step 1, scene 3.

**The switch.** The first line of code in `look-tests/limoges/museum-voss.js`: `export const SCENE3 = true;`. **The author switched it on (31 December, late evening: "Museum on").** Before that it was merged switched off (31 December): the museum is the opening that the author approved and that his child plays first, so the scene waited for his yes. To switch it off again, write `false` there; nothing else is needed. With `false` the museum is built and played exactly as before: no machine, no cut in the room, the story goes from Papi's hand straight to "Go to the white door".

**Files.** `museum-voss.js` is new and holds everything: `room()` (the things in the room) and `scene3()` (the scene). `museum.js` has four new lines and one changed line: the import, the words (`VOSS3`; they stay in `museum.js` because `voices.py` reads that file), `if (SCENE3) await room3(...)` before the room is closed, and `if (SCENE3) { await scene3(...) }` between Papi's hand and "Go to the white door". Nothing else is touched: not the quiz, not `fight.js`, not `fighter.js`.

**How it is made.**
- The right brass post, the red rope, the glass and two bars of the last window are part of big merged shapes of the room. `room()` cuts their triangles out before the room is closed (`cut()`), and builds them again as things of their own, at the same place. `W.v3.cut` says how many triangles were cut; if a number there is 0, somebody has moved the post or the window in `museum.js`, and `PX`, `PZ`, `WZ` at the top of the file must follow.
- The glass: 96 pieces that fly for a moment and then hang in the air (time stands still for them).
- The machine is the body and the armour of the Iron Guest of Japan without the crest, with bare fists. It is a `Fighter`; the fight is a real `Fight` with `easy: () => true`, so the hero cannot be hurt and every blow of his counts. Its will is `drive()`: it walks to the cup (`WAY`), waits when he stands in its way, and never attacks, except once after his first blow, slowly; then the scene holds the guard for him.
- The post is the weapon (`R.post`). The pose `TAKE` puts both hands on it while it still stands. Then the usual poses of `fighter.js` hold it, with the foot as the head.
- The pieces (`R.parts`): helmet, breast plate with the brass plate (`R.tag`), back plate, shoulders, arms, shins, skirt plates, a ring. They fall with a small physics of their own, and nothing stays lying on the breast plate.
- The help: after 4.5 s ARIA names the post and it glows a little; after 9.5 s (or when the machine has arrived at the rope) his hands take it; in the fight ARIA says "Now hit it" after 3.5 s without a blow, and after 7.5 s his hands strike by themselves (`hands()`), from wherever he stands. In testing mode N wins at once, before or after the post.
- When it is over the post lies on the floor beside him, the rope lies where it fell, the pieces and the broken window stay. `W.fight` is closed, the old story goes on.

**How to test.** `tools/quick/museum3.js MODE [prefix]` plays the chapter from its first line to China with real keys: `good`, `slow` (one blow, then he waits: the machine hits back), `idle` (touches nothing), `away` (runs to the other end of the room), `bump` (walks into the people who stand still, then into the machine), `mash` (every key), `far` (takes the post and walks away), `skip` and `skip2` (testing mode, N before and after the post), `off` (for the switch on `false`). It prints every line with its second, and STUCK when nothing happens for 40 seconds.

**Open.**
- Never played by hand, on a phone or on a real graphics card. The voices are recorded and never heard. The sounds (glass, steps of iron, the pieces) were never heard.
- The machine has the bare hands of the body under the armour, like the Iron Guest and the guards in China. The pieces on the floor have no hands. Gloves of iron would be better.
- China, written before this scene, had "It's ... empty. There's nobody in there!" and "Voss? Like the professor on the little sign in the museum?". Repaired: with the scene switched on, two new lines are said there. See "Helper report: the tower, men on the floor", last part.
- The glass that hangs in the air and the brass plate with the name are our ideas, not the author's.
- `tools/museum-limoges.js` is old and was left alone; it does not know this scene.


## Helper report: repairs of the Voss scenes (31 December, evening)

Seven places got Voss's people on one day, and nobody had played them by hand. This is the list of the faults that the builders had named themselves, and what was done. No new scenes, no new spoken lines, no new voices. Where this report and a helper report above disagree, this one is right.

**A. Things that could spoil play**

- **The goal game against Yanis (`village-story.js`): it was a real fault, repaired.** Once Yanis followed the ring he was never further from it than 1.2 m, and a goal needed 1.35 m (1.56 m for the first shot). So only a shot in the first moment after the ball came back could go in. A player who did what the tip says ("Shoot when Yanis is far from it") and waited for the best moment never scored: 24 shots, 24 saves in a test with a real E key. Now Yanis gets tired: after every save he is a little slower in the air (`Math.max(.4, .88 - .14 * n)` after `dt` in the flight). The first shot is still always saved, as before, so "Forty-eight." is still heard. The same player now scores after two saves, a player who presses E all the time after one, and one who shoots badly four times after four. The robot's own rule was changed with it (it shoots at 1.15 m after the first save). Test: `tools/quick/goal-yanis.js late|mash|near`.
- **Mafate, walking past the two (`hikers` in `searchers.js`): repaired.** It did not work for two reasons. In `search()` of the kit a man who rests at a point turns to the yaw that is written at the NEXT point, so the two always looked across the path and never away from it; and their rounds were not in step. Now both walk in step (the kit has a new number `vary`, how much the rests differ; 3 as before, 0 here): twelve seconds under the tree fern on the valley side with their backs to the path, across to the mountain side for three seconds, and back. They always turn by the forest side, away from the corner where he waits. Each time they are put back they first cross over, so that he sees how they walk before he tries. The tip on the screen now ends with "Or walk past behind their backs." (a tip, not a spoken line). Their eyes reach 4.6 m here and not 6.5, so that waiting at the corner is safe. Running past is still heard. Test: `tools/quick/past-mafate.js wait|mid|now|short|run` (wait and mid get past, the three others are caught twice and then Shiyo's spark sends the two away, as before).
- **Mafate, how they leave: repaired.** They walked straight through trees. Now each of the two ways (`WAYS` in `hikers`) is cleared: `lane()` takes away the plants that stand on it (all plants of the place are instances, so this needs no change in `mafate.js`), and the way down to the valley gets a strip of trodden earth. The way up the slope has no strip, because the line says "There's no path up there. Then we make one."
- **New York, second visit (`agents-ny.js`): repaired.** Beaten men lay against the coffee cart, in the wall or on each other, because `room4()` in `fight.js` only asks for a narrow line of free floor behind a falling man, and the old fight room had the cart in its middle. The fight now stays on the open pavement between the cart and the corner (`ROOM`, 3.8 x 4.2 m, was 4.75 x 8.5 m). A man who falls gets a place with half a metre of room on all sides (`spot()`, `fallen()`, `rest()`), and the places are kept (`MEM.lie`) for the way back out of the shop.
- **New York, lines and tips:** what the two men say in passing (`aside()`, `once()`) waits until a tip of the game is over, and does not start while a prompt of the story is in reach. If the story takes over while such a line is on screen (E on a prompt, a question, a fade), `cut()` takes the line away at once. The tip of the fight goes away with the fight; the tip "Walk behind his back..." comes after ARIA's line and not on top of it. Part of the old fault was only the test: any line that starts fades a tip out over half a second (`main.js`, everywhere, not touched), and a picture taken in that moment shows both.

**B. Things one sees**

- **Senegal, the bottle-cap question:** the camera stood behind Melon's helmet. Now `faceQ()` in `ngor()` shows the hero's face from beside Melon.
- **The village, when they leave:** Samia stood between the camera and the others with her back to it. She now stands at the left of the two helmets and one sees her face.
- **Roubaix, cameras (`fair()` in `lille-story.js`):** the close-ups at the stall use `near()`: the camera stands over the table, between the two poles of the board, so no pole cuts the picture. In the chase the camera waits near the mussel shells and follows the middle of Big Odile and the two men; they run at the camera and grow from small to filling the picture.
- **Roubaix, Voss:** he stood 13.6 m from the camera. `BANK` is now `[his x, his z, camera x, camera z]` for the stall and for the gate: he stands at the houses, about 20 m from the camera, lens 22, turned a little so that one sees the arm with the watch. He is about a fifth of the picture height, before almost half. Barges hide the far bank, so he is only seen cleanly at z 9.5 to 17 and south of z -13.5.
- **The AI world, cameras (`wish-story.js`):** at the landing the hero stood behind the box; the camera moved. Noon's head follows the hero unless `no.watch = 0`, so on "Define 'here'" one saw the back of it: the scene at the water sets it to 0 while he talks to the two, and back to 1 afterwards. `solo(p)` shows one of the two alone, from the middle, and turns both to Noon at the cut (after a wrong wish they came walking back and still looked the way they walked, so the camera sat behind the other box). Until `S.end` the crowd robots and the five named ones keep 4 m away from the place at the water, so nobody walks between the camera and a face. In the tree shot Noon's head was in front; the camera moved to the hero's side.
- **The AI world, Voss:** the long lens stood at the hero's place, 53 m away, and the two box heads were very small. Now it stands beside the end of the queue (`c0`: 7 m before it, 5 m to the side, lens 18): both boxes can be read, and Voss stands 18 m behind them, small.
- **Voss far away.** His coat was a short cape that one saw only from behind, so from the front he was a man in a dark suit. `cape()` in `ice-kit.js` takes a third number now, how much longer; Voss gets .32, down to the calf, in every place where `vossMan()` is used. In La Réunion and in the village he stands side-on to the camera, so that the coat and the hand with the watch can be read. The village: he could not stand further down, the walls of the terraces hide him there; so the camera went back and is wider (`VCAM`, `f: 15`). He is about a third as tall in the picture as before.
- **Hats in La Réunion and Mafate:** three hat colours were so pale that the sun made them white. Lychee's bucket hat is khaki now, Pineapple's sun hat is straw, Guava's bucket hat is khaki (`hat.c` in `hotMen` and `hikeMen`, `searchers.js`). Colours of `hat()` are not darkened by the engine: under these suns anything above about .4 turns white, and a low blue value keeps a hat coloured. Cashew's bucket hat in Dakar had the same fault (pure white in the picture) and is sand-coloured now.
- **The museum, the post (scene 3, switched on by the author since):** the lower hand closed on air beside the standing post, because the arm was too short: he stood 42 cm away and almost upright. Now `TAKE` in `museum-voss.js` bends him to it (knees and back) and `TZ` puts him 36 cm from the post; both hands are on it during the take and the lift. **Not fully repaired:** from his right one still sees the heel of that hand. He holds the post thumbs down, because its foot is the head of the weapon. A thumbs-up grip would need a change in `folk.js`.

**Tested** (rented machine, software drawing, real keys where the tool has them): `goal-yanis.js late|mash|near`; `past-mafate.js wait|mid|now|short|run`; `voss.js mafate valley|up`, `reunion talk`; `voss-south.js dakar` and `village`; `keys-voss4.js stall|past|wish|wishright`; `keys-newyork.js lose|back|road|v1`; `museum3.js good|far` with the switch on in a copy only, and `off` with the pushed file; `openall.js` for every place touched. All played through to the next place with no page errors.

**Not tested:** by hand, on a phone or with touch, with a controller, on a real graphics card, `film.js`.

**Open**

- Nobody has played any of this by hand.
- New York: the fight room is much smaller now, and nobody has judged how the fight feels in it. A hero who is seen beside the cart is put up to 2.5 m south under the black before the fight.
- The AI world: at the short queue of the wrong wish "A queue" a walking robot can still stand in front of the camera; the 4 m rule only covers the place at the water.
- Roubaix: the stall close-ups are tight (helmet, beret and collar); for a wider picture change `1.0` and the lens in `near()`. Upright on a phone a pole of the board may come back into them.
- The village: the wall of the terrace hides Voss's shins.
- Mafate: the way up the slope is cleared of plants but has no earth; the two long looks under the tree fern are twelve seconds, which is long if one only watches.
- The museum: the heel of the lower hand, see above.
- The longer coat of Voss is the same cloth as before, only longer. From straight in front he still reads mostly as a dark suit; that is why he stands side-on everywhere now.

## Helper report: jiu-jitsu in the darkness (31 December)

**A proposal, built. The author has not seen it.** Only in the four places of the darkness. The story is in `NEW-STORY.md`, "Jiu-jitsu in the darkness".

**Files.** `grapple.js` is new and has only the bodies: the positions (`POSE`), two throws (`throwing('hip' | 'sweep', height, height)`) and `Pair`, which holds two people in one small world. `jiu.js` is new and has everything else: the men who complain (`grumblers`, `WORDS`), the throw (`grumble`), the morning (`LANE`, `SORRY`), the room with the mat (`dojo`), Mr. Kubo (`kubo`, `invite`) and the evening on the mat (`mat`). In `walk.js` there is one new function, `Person.grappling()`, and one line that calls it when `person.gr` is set. The four places and `darkkit.js` have a few new lines each. `lille-kit.js` now exports `aged()`.

**How the bodies are made.** A position says for A and B: where the hip is, where the spine and the belly point, where the feet stand, and where each hand goes: to a place on the ground, or onto a bone of the other one (`['B', 'L_Forearm', [x, y, z]]`). So hands stay on the jacket when the other one moves. `pair.go(POSE.side, seconds, ...on the way)` moves from what is on the screen now, `pair.now()` cuts, `pair.run(row)` plays a throw. `pair.lean`, `pair.push` and `pair.slap` are laid on top. At the end `pair.leave()` or `stand([people])`. **Nothing at the neck, nobody lands on the head:** keep it so in every new position.

**The throw.** `grumble(W, tools, F, [{ p, id, throw, to, mid, ...WORDS.x }], { tool, low })`. A man complains when the hero comes near; for some seconds there is the prompt "Throw" (E). Whoever simply goes on hears him calm down. Whoever throws: the man lands on his back or sitting, taps the ground twice, says one small sentence, turns grey, and counts in the list of the darkness like everybody else (less colour, more push-ups, and he stands in the lane in the morning). No points, no music. ARIA speaks out of the pocket, another line each time (`SCOLD`); after the fifth she says nothing.

**The mat.** Four positions and the hold. A key at a time, shown on the screen: left or right (every key of that half of the keyboard), or Space, E, Enter; fingers press the same signs; a controller works with the stick and its first button (written, not tested). After each defeat the time to answer is half a second longer (three times). In testing mode there is no time limit and N ends it. After three taps that he did not hear the evening ends without a win, so nobody is stuck.

**Kept in the browser:** `starfall-jiu` = `{ thrown, spared, mat }`, set back when the darkness begins.

**Test:** `tools/quick/jiu.js MODE` with real keys: `throw`, `past`, `win`, `late`, `never`, `idle`, `wrong`, `skip`; `PLACE=darkyork` or `PLACE=darkhome` for the other places.

**Open.** Never played by hand, on a phone, with a controller or on a real graphics card; the voices were recorded and never heard. After every third defeat Mr. Kubo waits and one may say "Enough for tonight". Seen from very close, a few fingers go a little into the cloth, and the bones of a lying coat do not fall like cloth.

**Second pass (1 January).**
- **A real fault, repaired:** after one throw in New York the prompts of the story were gone ("Make it quiet", "Go down to the trains"), and one could not leave the place. `fling()` calls `F.stop()`, which empties `W.acts`; now the throw gives them back. **Whoever calls `F.stop()` in a side scene must put `W.acts` back.**
- **One prompt at a time:** where the story has something to do (`taken()` in `grumble`), the man who complains is quiet, the throw is not offered, and his time does not run. When one has moved on and is still near him, the throw comes back. In New York nobody complains any more when all four loud ones are quiet.
- **The hold goes on by itself:** without the key for 5 seconds the sign says "Press SPACE and keep it down"; after 12 seconds "Your arms hold him", he taps twice, and the arms let go. Mr. Kubo says the same as after a win, but `mat` is not counted. Whoever presses the key in between takes over. In testing mode every sign of the mat goes on after 20 seconds.
- **Test:** `tools/quick/jiu.js` has `VIA='x,z;x,z'` (walk there first), `STRIKE=1`, `WALK=1`, `MASH=1` and the mode `nohold`; its first lines say what they do.
- **The chosen hero:** the throw in Tokyo and the whole mat were also played with the girl (skin 1, style 1), and the pictures were looked at. Other skins and styles, and the other places, were not.

## Helper report: the tunnels race (31 December, night)

**A proposal, built. The author has not seen it.** A place of its own in the menu "Places" ("The tunnels race", `#tunnels`). It is not in the order of the story.

**What was seen in real photographs first** (public pages about the underground passages of the old town and about the station; no photograph is in the project):
- *The passages.* The town stands on granite. The cellars are dug into soft, rotten granite, often on two levels; the first level is often masonry. Most are from the 11th to the 13th century. Seen: a gallery of round barrel vaults, one bay after the other, each a little lower and narrower, so that the arches sit inside each other like a telescope. About 3 to 4 m wide. Small rough stones in mortar, grey-beige with pale lime patches. **One arch of orange-red brick** among the stone ones. Further in, raw rock, brown and ochre, lumpy. A straight stair of big pale granite steps under a round vault; the way in is a trapdoor in the pavement. A floor of beaten earth, and one room with flat granite slabs. A square well, and a round pit in the rock floor that is always full of water. Light: warm lamps on the floor at the foot of the walls that shine up the stone, a few glass boxes in the floor that glow green-blue, deep shadows. About 12 degrees. No pointed vaults, no spiral stairs.
- *The station.* It stands on a deck over the tracks. Pale limestone. A big copper dome, dark grey-green, with small stone turrets at its corners. The clock tower stands **left of the dome** when one comes from the gardens: a slim pale shaft, four clock faces, a bright green copper cap. A large glazed arch in the front, a long wing with a slate roof. In front: the gardens with a wide basin with a low kerb and jets, pale gravel, lawns.

**What is built.** A race **on foot** (the passages are too narrow for cars), in the walking engine that exists; no new engine. The hero against three kids of Beaubreuil who are already in the game: **Kenza, Momo, Titouan** (`kids()` of `cour.js`). About 230 m, 65 to 75 seconds.
1. A cellar door, a stone stair down (18 steps), and three vaulted bays that get narrower; the second arch is the brick one.
2. A long narrow passage in the raw rock (2.2 m wide), lamps at the foot of the walls.
3. The big room with four pillars and a bulb. **Here the way parts:** left, a small hole in the rock (1.5 m wide, short); straight on, the wide masonry way round (3.4 m wide, about 25 m longer). Momo takes the hole, Kenza the wide way.
4. Both meet in the room of the well. Then a rock passage with the round flooded pit, a last cellar, and the open stair (40 steps) up into daylight.
5. One comes up at the south end of the gardens and sees the station at once: the dome, and the clock tower left of it. Left or right round the basin, over the road, and **the finish is the door of the clock tower**.
- **A liberty:** the real passages lie about one kilometre from the station. Here the stair comes out in the gardens in front of it.
- The place above ground is the station of the game (`station.make()`), with its people; nothing of `station.js` is changed. A hole for the stair is cut into its ground net at run time.

**For a child.** The place has `drive: 1` and `W.two`, so the button "Assist" of the races is there: with it he runs by himself, ALL keys on the left go left, ALL on the right go right. Without it: W runs, A and D steer (he always sprints in the race). Nobody can fall anywhere; walls hold him. The rivals wait a little for somebody far behind and run harder when they are behind (`gap` in `think`). After the door: who was which place, four different endings, and "Race again" at once, or stay. **"Start again"** (E) comes by itself when he stands still for 5 seconds, when all three others are at the door, or when he is more than 16 m behind the last. In testing mode the others never touch the door first and "Testing: to the last metres" (E) jumps to the end.

**File.** `look-tests/limoges/tunnels.js` holds everything. The tunnel is one list, `SEG`: straight pieces with a width, the height of wall and vault, and the height of the floor at both ends. The same list draws the vaults, keeps runners between the walls (`hold()`), gives the height of the floor (`height()`), and holds the camera inside (`eye`). **A new passage is one more `seg(...)` line** and a point in `HOLE` / `WIDE` (the ways of the rivals). `LAMPS` is the list of lamps; six real lights jump to the lamps nearest to the camera, and under the ground the sun and the sky are switched off (`W.inside`). New lines in shared files: one in `main.js` (`PLACES.tunnels`), one in `index.html` (the button in the menu), and in `tools/make/voices.py` the new line `MORE = ('tunnels.js',)` (the end of the old list of files got `+ MORE`: **this one old line is touched**).

**How to test.** `tools/quick/tunnels.js MODE [testing 0|1] [picture prefix]` plays with real keys, with the assist, as a child does (only keys on the left and on the right): `hole`, `wide` (steers well), `late` (waits nine seconds first, then races twice), `none` (never steers: runs into the first wall), `mash` (any key), `again` (takes "Start again"), `end` (testing mode: the jump to the last metres). `SHOT=5` takes a picture every 5 seconds. It says STUCK when he does not move for 8 seconds while he steers.

**Open.**
- Never played by hand, on a phone or on a real graphics card; only with keys pressed by a tool, in software drawing. Not tried: touch, a controller, the keys W A D without the assist.
- No music of its own (the place is `quiet`).
- The rivals do not see each other well in the narrow hole: they push each other a little.
- The walls underground are not in the wall map of `solid.js` (the place keeps its own list); people of the station never come down, and the camera is held by `eye`.
- Whether a child can win, the dark hole, the fork without a sign and the passers-by: repaired, see "The tunnels race: second pass" below.
- Voices: the 17 lines are recorded (Kenza, Momo, Titouan and the hero with their old voices; no new speaker) and were never heard.
- The fire at the city hall is not shown and not spoken of.

## Helper report: the tower, men on the floor (31 December, late evening)

**What the author saw:** men lie on the floor before any fight, and one floats in the air outside the window.

**The cause, measured, not guessed.** In the tower the hero stays at height zero and the building goes down around them. Everybody else gets the difference in height as `lift` (`W.climb`). For a man on the floor that was wrong in two ways:
- **Beaten, eyes shut (`asleep`):** his pose (`sprawl`) does not know `lift`. He stayed at the height of the hero, so on the next floor he lay there again, although nobody had fought there (floors 2, 25, 42 and 60).
- **Beaten, and he had spoken (`asleep = 0`: the driver on floor 24, the leader on 59):** he got `lift`, but his body is turned on its back, so "down" was "along the floor". He slid as many metres sideways as the hero had climbed, up to seven, through desks and walls, or, when he had fallen with his feet to the glass, out of the window.

It was not a pose set too early and nothing left over from an earlier visit.

**What it is now** (all in `tower.js`):
- `W.climb` lays a beaten man on his own floor and moves him with the building. `W.put` always makes somebody stand up who still lay.
- Whoever speaks on the floor keeps the pose of his fall (before, he lay as stiff as a board).
- `spot()` finds the nearest place with free floor on all sides: no wall, no window, no desk, no other man, and not where somebody stands or runs in the next scene (`keep` in each `round`). `falls()` gives him that place when he begins to fall; after the fight it is checked once more while the picture is black.
- `around()`: a man on the floor pushes the hero away softly: one walks around him, steps over him slowly or jumps. Never a hard wall: the robot was locked in once between a man, a desk and the window. `off()` does the same during a fight.
- `apart()`: two drivers who are pushed into the same corner no longer stand in each other. Open: for a moment in a fight, the feet of one who stands can still be at the feet of one who lies.
- Nothing in the rules of the fights was changed: same blows, same lives, same times.

**Found on the way, in every chapter:** the hidden menu still took keys. Tab and then Enter while playing pressed the invisible button "Museum" and threw the player out of the chapter. One new line in `index.html` (`#menu.off`, `visibility:hidden`) repairs it.

**How to test:** `tools/quick/tower.js MODE [prefix]` climbs from the lobby to the roof and looks at every man after every step of time: is he on his own floor, inside the walls and the glass, not in a desk? `win`, `play` (really fights), `lose` (loses every fight once), `bad` (real keys: every key, into everything, back down the stairs), `again` (leaves on floor 24, comes back through "Places"). It prints BAD and takes a picture for each fault. The tower as it was gave 26 of them in one climb.

**Seen, not changed:** the author's wish for longer fights on the stairs and a cleverer leader is still open. Floors 2 and 3 are empty rooms without furniture, although the board in the lobby calls them "Clock museum".

**China, the empty armour.** Since the machine in the museum is switched on, the hero has already seen an empty armour and the name on it. Two lines of the hero in `china.js` are new, only when `SCENE3` is true ("It’s ... empty! Like the one in the museum!", "Voss? That was written on it! And on the little sign!"). ARIA's lines and all old recordings are the same; the voices of the two new lines are recorded (voice 8), and nobody has listened to them yet.

## The tunnels race: second pass, and the Grand Tour (31 December, night)

**Decided by the author (31 December): "You can add this new race to the grand tour."** The rest of this section repairs the faults that the first report had named. No new scenes.

**Part of the Grand Tour.**
- **On the shelf** (`tour.js`): after the last tin stands an arch of toy blocks with one red brick, a small stair and a warm lamp, with its own label, "The Tunnels, on foot". It is not a tin and has no lid: it is always open on the shelf (the shelf itself is the bonus). Left and right choose it like a tin, Space starts it. `FOOT` in `tour.js` is its name and its place; in `W.tins` it is one more entry with `foot: 1`. The six races, `GRAND`, `TOURS` and how the cars drive are not touched.
- **From every other race:** `ways()` has one more line, "The Tunnels, on foot", under the same rule as the shelf with the tins (only when the bonus is open, or in testing mode).
- **Back:** who came from the shelf or from `ways()` (`globalThis.__foot = 'tour'`) gets other answers at the end: "Race again", "Back to the shelf with the tins", "Other races". Back on the shelf he stands in front of the arch again. Who came from the menu "Places" keeps "Stay at the station", and gets "Other races" only when the bonus is open.
- **Buttons** as in the other races of the Tour: 15, 10, 6 for the first three places, a better place later pays the difference (`Tour.done('tunnels', place)`; it is kept in `starfall-tour` like the tins). It opens no lid.
- **Old lines touched in `tour.js`** (they are long; everything else is new lines): the clamp of the choice (`N - 1` became `N`), the label (`TOURS[GRAND[sel]] || FOOT`), the end of `go()` (one `if` before the cup is set), the line that puts him in front of a tin when he comes back (one `if`), and two small insertions in `ways()`.
- **Our choices, not the author's:** that the arch has no lid; the label; that the hero says nothing about it on the shelf.

**A child can win now.** What was wrong: under the ground the three ran in the middle of the passage, and somebody who ran into a back pushed that rival forward. Now:
- Under the ground all three **keep to the same side** of a passage (`keep` in `RUN`), so the other side is always free. Even in the small hole (1.5 m) there is room to pass.
- They **give way**: 10% slower while he is right behind them (up to 3 m). They **wait** 3% for each metre that he is behind, 25% at most, and they never run harder than their own speed (.92, .89, .86 of his).
- Nobody pushes a rival forward any more.
- Measured with `tools/quick/tunnels.js`, real keys, assist on (places of single races, 1 = first of four):

| Player | What it does | Places |
|---|---|---|
| `hole` | steers sensibly, round people, takes the small hole | 10 races: first in all (66 to 69 s) |
| `wide` | the same by the wide way | 6 races: first in all (70 to 71 s) |
| `late` | stands still for 9 seconds at the start, so it has to pass all three | 5 races: first in all (70 to 72 s) |
| `plain`, `plainw` | only follows the middle of the way (hole, wide), never steers round anybody | 9 races: first in all |
| `clumsy` | as `plain`, decides twice a second, one key in eight is wrong | 8 races: first 4 times, second 3 times, third once |
| `bad` | decides every three quarters of a second, three keys in ten are wrong | 3 races: fourth, third, fourth (82 to 111 s) |

  So one can still lose (`bad`), and the one who holds on is not stuck behind anybody. **It may be too easy now** for somebody who plays well: that is for the author to judge, the values are `v` and `keep` in `RUN` and the line with `gap` in `think`.

**The small hole** has a warm lamp at the foot of the wall at each of its bends and a bulb just inside its mouth: the runner always stands against lit rock.

**The fork** has three signs: chalk on the floor of the big room (a short arrow with a flash into the hole, a long arrow with a snail straight on), the bulb that glows in the mouth of the hole, and one line of the hero the first time he comes there: "Left! The small hole is the short way!"

**The people of the station** (`people()` in `tunnels.js`) keep off both ways of the race: the two walkers only go up and down the kerbs of the basin, the third only the east half of the square, the two with the ball stand further east. All of them are `calm`: they say nothing when somebody runs past, so the button "Answer" of the street cannot come; the race also takes it away if it ever does.

**Test:** `tools/quick/tunnels.js` has new players (`plain`, `plainw`, `clumsy`, `bad`), `RACES=3` for several races in a row, and `tour`: it starts on the shelf, walks to the arch with the arrow keys, starts the race with Space, runs it, takes "Back to the shelf", and starts another race there.

**Open:** never played by hand, on a phone, with touch or a controller. Voices never heard. At the place where the second piece of the small hole meets the third, a dark corner of rock hangs from the roof (a piece of wall that was not cut away); it was there before. The arch on the shelf is smaller than the tins. The chalk snail is small.

## Helper report: choose your hero, step 1 (the chooser, the bodies, skin, style, the older hero) (31 December, night)

**A proposal, built, the author has not seen it.** It follows "Parked: choose your hero" in `NEW-STORY.md`. Step 2 (the texts) and step 3 (the voices) are not done.

**What a player meets**

- **Whoever does not choose keeps the hero as he always was.** The same body, the same pictures, voice 8, every old recording. Nothing is painted for him, and no file of his was changed.
- **The chooser "Who are you?"** opens at the first "Walk here", before the museum begins: the camera goes to the hero, white text on the left, no frame. Three rows: a girl or a boy; five tones of skin; three styles (Grey, Night, Sand: the same hoodie, trousers and headphones in other colours). Arrows or W A S D and Enter, the mouse, or a finger. The body changes at once. "This is me" starts the story.
- **It is kept in the browser** (`starfall-hero`), so it is asked only once. The menu of every place has the button "Change the hero"; the place is then built again with the new hero.
- **The girl** is a body and a face of her own (a child's face, a ponytail), about 1.52 m; the boy is 1.74 m. She wears the grey hoodie with the hood on her back, and the same headphones on her hair. In warm places: the black shirt with the number 10, light jeans, the hat, the headphones around her neck.
- **The older hero** follows. For a boy he is Tonton, as before, with the chosen skin. For a girl she is **Tata**: a woman with white hair, the same dark blue on her head with the two gold lines, the same sunglasses, long sleeves, the chosen skin. She sits where he sits in Dakar, on the wave, in the arena, on the roof and on the bench in Limoges.
- **A girl never speaks with the boy's voice**, and Tata never with Tonton's: until their recordings exist (step 3) their lines are text without sound. The speaker's name on screen still says "Tonton", and the lines still say "boy" (step 2).

**Decided by the helper, to be confirmed by the author**

1. The name stays open, as today. Nobody says a name.
2. The older self keeps the same lines. Only "Tonton" becomes "Tata", and he/him/his become she/her.
3. The girl is smaller than the boy (1.52 m against 1.74 m), because she is a child's body and looks wrong when it is stretched.
4. The three styles are colours, not other clothes.

**Where it is in the code**

- `hero.js`: everything. `Hero` (the choice, `Hero.girl`, `Hero.name('Tonton')`, `Hero.voice(who)`, `Hero.ask()`, `Hero.menu()`), `SKINS`, `STYLES`, and `heroKind()`.
- A chapter says only `Person.make('hero')`, `Person.make('hot')` or `Person.make('elder')` (the hero grown up). `makeBody()` in `folk.js` asks `heroKind()` which body and which pictures that is. For the hero who was never chosen it answers "as it is".
- Skin, hair and style are **painted over the pictures** once for each choice, in a canvas, with one small mask for each body (`data/*_m.jpg`: red = skin, green = hair, blue = cloth). So everything that reads the pictures follows.
- `main.js`: five new lines (the chooser before `begin()`, the menu button, a new hero after a new choice, the voice rule). `dakar.js` and `last.js` ask for `'elder'` instead of `'a3'`, and make their people again after a new choice. `swim()` in `folk.js` takes the colour of the bare legs.
- New bodies: `data/girl.json` (Female_Child_01) and `data/tata.json` (Female_Adult_02), both Microsoft Rocketbox, MIT. How they were made: `tools/make/rocketbox.js` (the body), `rocketbox-tex.py` (the pictures), `hero-bake.py` (her clothes, Tata's white hair, all masks).

**How to test**

- `node tools/quick/herochoose.js PREFIX`: the chooser with real keys and the mouse, also badly; four pictures.
- `node tools/quick/heroview.js PLACE HERO PREFIX [tonton]`: the hero from the front, whole and close (`g00` = girl, skin 0, style 0; `b40` = boy, darkest skin; `-` = nobody has chosen).
- `node tools/quick/heroall.js HERO PREFIX PLACE PLACE`: opens places with that hero, counts errors and broken bones, one picture each.
- By hand: open the game in a private window, "Walk here". Without the chooser: add `?hero=ask` only for tools; tools (`?test`) never see the chooser by themselves, so no robot of another helper waits for it.

**What a second voice needs (counted with `voices.py`, nothing recorded yet)**

- The hero speaks **1106 lines, 1805 seconds, 19.6 MB** in the voice packs (all packs together are 83 MB). A girl's voice for all of them is about 20 MB more, loaded only for a girl.
- The older hero (Tonton, and "The man" on the record of the cold planet) speaks 47 lines, 120 seconds, about 1.3 MB.
- Texts (step 2): 20 lines of other speakers say "boy" or "son" (Papi 4, Elie 6, Tonton 6, Madame Sarr, Oda, the officer, and one of Dda Meziane that is about Fibonacci and stays). About 280 more lines of other speakers hold "he", "him", "his" or "man"; most are about other people and have to be read one by one. "Tonton" stands in one spoken line and is the speaker's name in 42 places of five files.

**Tested** (rented machine, software drawing)

- The chooser with real keys and the mouse, also badly (keys that mean nothing, Escape, a click beside the buttons, many quick clicks, Enter twice): it stays open, the choice is kept, the story starts with the chosen body. The same from the menu button: the place stands at its title again with the new hero.
- Pictures from close: girl and boy in three tones in the museum, on the roof in Tokyo and on the beach of Ngor; Tonton and Tata in Dakar in five versions.
- With a girl (skin 3): the whole first chapter with real keys, from the first line to China, once played well and once pressing every key there is (`museum3.js good`, `mash`: her hands take the post and strike; 109 seconds, against 104 for the hero as he was); the first fight of the school (`fightrun.js`: won); walking into everybody in the museum (`stuck.js`: 937 walks, nobody stuck).
- Every place opened once with a girl of the lightest skin, a girl of the darkest skin and a boy of the lightest skin (`heroall.js`, after merging the tunnels race and the tower): no error and no broken bone in any of them, and one picture of each looked at: her own head on her own body everywhere, hands and neck in the chosen tone, the scarf and the swim shorts on her, the bare legs in the chosen tone.
- "Enter at once" in the chooser: the hero as he always was is back in the scene, and the story starts.
- The hero who was never chosen, against the common branch, in the museum, in Dakar and in Limoges: the same by eye. (Two pictures of the same code are never equal here, because people sway at random; my branch differs from the common branch about as much as the common branch differs from itself.)

- After merging the jiu-jitsu in the darkness, with a girl and real keys (`jiu.js` with `LS`): Mr. Kubo's mat played well to its end, and one throw in the street; the four dark places opened with her, and the chooser once more. Her body is smaller than the one the holds were measured for: they are readable in the pictures, nobody has looked at each hold from close.

**Not tested:** by hand; on a phone or with touch; with a controller (the chooser has no controller keys); on a real graphics card; any chapter played to its end with a girl, so no cut scene was seen with her; the wave with her (opened only: the shorts and her bare legs are there, but nobody has surfed); Tata in the arena, on the roof and on the bench in Limoges (only opened, not played); sound.

**Open**

- **Texts and voices** (steps 2 and 3). Today a girl reads "boy" and "Tonton" on the screen, and she and Tata are silent.
- **Her hoodie** is the body's own long-sleeved top, painted grey, with a hood of our own on the back. From the front it reads as a sweatshirt. A hood that is up needs a new shape for her head.
- **Light skin on the boy and on Tonton** is painted over photographs of dark skin. From close the face is a little uneven (the shade around the eyes stays dark, Tonton's beard turns grey-brown). The girl's and Tata's pictures are light, so their dark tones are cleaner than his light ones.
- **She walks with the boy's moves** (`HERO` in `main.js`). Nothing looked wrong in the pictures, but nobody has watched her walk for long.
- **Things that still show the boy:** the driver in the Tokyo race (`tokyo/cars.js` reads his pictures), the toy hero (`toy-hero.js`), the drawing on the torn page (`data/traveller.jpg`), the photograph with the sixth person, the old photograph of the mountain. The clothes of the shops are cut for his body and were not looked at on hers.
- **Cameras** are set for a hero of 1.74 m. She is 1.52 m; close-ups of her may sit a little high.
- The chooser changes the place under it when it is opened from the menu of another place than the museum: it is built again from its beginning.

## Helper report: choose your hero, the repairs of step 1 and the texts (1 January 2027)

**A proposal, built, the author has not seen it.** It goes on from "Helper report: choose your hero, step 1". Where the two disagree, this one is right.

**Repairs of step 1**

- **The girl wears THE hoodie.** It is the boy's own hoodie, cut out of his body and fitted to hers: the hood up around her face, the headphones over the hood, the buttons, the same cloth. "Grey" is the grey of the boy. Her own long-sleeved top is cut away under it. `tools/make/hoodie.py` makes `data/girl_hoodie.json` (which points, which bones, where her top is cut); `hoodie()` in `hero.js` puts it on. Her ponytail is under the hood, as his hair is. In warm places nothing changed: the black shirt with the 10, the hat, the headphones around her neck.
- **Skin, all five tones, everybody.** The old way made a lighter skin by multiplying the old picture: the light and dark of the photograph (a bright cheek, dark sides, a darker face than the hands) became patches. Now the skin of a picture is taken apart into its soft light and dark and its fine grain (`soft()`, `paint()` in `hero.js`): the lit skin becomes the chosen tone, in a face as on a hand; a lighter skin keeps only a little of the old light and dark, a darker one a little more. Tonton's beard stays white on a lighter skin. On the three lighter boys the mouth is painted, too (`MOUTH`, `LIP` in `hero.js`): in the photograph the lips are lighter than the dark skin around them and there is black hair under the lip; on a light skin that was a white mouth with a dark spot. Now the lips are a little darker and rosier than the skin, and the spot is skin. The masks were cleaned (`hero-bake.py`): speckles at her hairline, a light rectangle on Tata's neck, six triangles of the boy's shoulders that counted as trousers.
- **The darkest tone** is a little lighter than before and the head shines a little more, so that a face keeps its shape in a dim room. In the museum it is as bright as the hero always was (measured: the same brightness of the face within one tenth).
- **The chooser opens on the hero as he always was** (a boy, skin 4 of 5, Grey). "This is me" at once stores nothing (`starfall-hero` stays empty), so he keeps everything as it always was. Only `starfall-hero-asked` is written, so that the question comes once.
- **Cameras for her height.** The film cameras of the chapters are set for a head at 1.52 m; hers is at 1.32 m. `Hero.eye()` lowers a film camera that looks at her head or stands over her shoulder by that difference (three new lines in `main.js`; for the boy nothing is computed). The walking camera was not changed.
- **The toy hero follows** (`Hero.toy()` in `hero.js`, three changed lines in `toy-hero.js`): the hoodie in the colour of the style, the skin, the hair; a girl has two bunches with ties that come out of the hood.
- **The drawing on the torn page follows** (`Hero.picture('traveller')`): `data/traveller-b0.jpg` ... `-g4.jpg`, made by `tools/make/traveller.py` from the old drawing. For a boy the same drawing with a lighter or a heavier pencil on face and hands. For a girl her own face, older, drawn into the same hood with pencil lines; no beard. Without a file the old drawing is shown.
- **The old photograph of the mountain follows** (`Hero.picture('mountain-photo')`): nine more photographs, taken inside the game with `mountain-photo.js` (`HERO=g00`) and `mountain-photo.py`. After any change of the mountain all ten have to be taken again (the loop stands at the top of `mountain-photo.js`).
- **Not changed, on purpose:** the driver in the Tokyo race (`look-tests/tokyo/` is not touched). He stays the boy, whoever is chosen.

**The texts (step 2)**

- **One table, `hero-words.js`**: a row is `[who says it, as it is, for a girl]`. 95 rows. No chapter was copied or changed.
- **How it reaches the player.** `Hero.words(text)` gives the second version when the hero is a girl, else the text itself. It is asked in two places only: where a line is spoken (`snd.say` in `main.js`) and where a text appears on the page (`Hero.show()`: it looks every new text of the page up once, so names, lines, answers, goals, tips, titles and the notes of the case file follow without a change in the chapters). For a boy nothing is looked up.
- **What changes for a girl:** "my boy" is "my girl" (Papi), "boy" is "girl" (Elie, Tonton, Oda, Madame Sarr), "son" is "kid" (the officer); he, him, his about the hero become she and her (Ibou, Dacoury and Bonato, Momo, ARIA, Nna Ouardia, Bagel); and everything about the hero grown up: "Tonton" is "Tata" as the name of the speaker and in the lines ("Here they call me Tata. It means auntie."), "the man next to me" is "the woman", "the old man" is "the old lady", "a white beard" is "white hair", "a dead man with your face" is "a dead woman", the man who brought the spoon, who sat on Elie's chair and who told Papi about the summer is a woman. "Limougeaud" is "Limougeaude". The chapter "He Laughs First" is "She Laughs First".
- **What does not change:** every line about somebody else (Mr. Arata, Kaz, Papi, Voss, Modou, the goat), and all lines that say "kid" or "this one".
- **Elie and Lina** speak Creole: the lines for a girl have their own entries in `KREOL` in `voices.py` ("ti fi", "in fam"; "li" is he and she). To be checked by somebody from the island, like the others.
- **The race in Tokyo, one line (the author allowed this one line on 1 January 2027: "Yes change the one line"; `look-tests/tokyo/` stays closed otherwise).** The line of `tokyo/main.js` that loads the recordings now also reads `her=1` from its address: then it loads `voice-race-her.json` beside `voice-race.json` and looks her lines up as `You (girl)`. The story adds `&her=1` for a girl (`Hero.show()` in `hero.js`); without it the race loads and plays exactly what it did before. Her 5 lines of the race are recorded (69 KB); ARIA and Kaz are the old recordings.
- **Open:** the driver's body in the race is still the boy, whoever is chosen.
- **A new line about the hero** that needs "boy", "he" or "man" gets a row in `hero-words.js`. A line that works without them needs nothing.

**The voices (step 3)**

- **Three new speakers** in `CAST` of `tools/make/voices.py`, on a line of their own: `You (girl)` (voice 1 of the model, a little faster and 2.6 semitones higher), `Tata`, and `The woman` (both a mix of voices 3 and 2, slower and lower; `The woman` with the sound of the old record, as `The man` has it). Not 8, not 4, and nobody with a name has these voices. **Chosen by the helper from measurements, never heard: to be confirmed by the author by ear.** Another voice is one change in that line and one run of `voices.py`.
- **`voices.py` reads `hero-words.js`** (`HERS`, `her()`). For every chapter it makes a second pack, `data/voice-<chapter>-her.json`: every line of the hero in the girl's voice, every line of Tonton in Tata's, and the second versions of other speakers **in their own voices** (Papi says "my girl" with Papi's voice, Elie and Lina in Creole).
- **Numbers:** 1221 new recordings (the girl 1120, Tata 40, The woman 7, other speakers 54), 1882 seconds, 53 packs, **20.8 MB**. All voice files together are now 105.7 MB. A `-her` pack is loaded only when the hero is a girl (`snd.chapter` in `main.js`); for a boy nothing more is loaded, only `voice-index.json` is bigger for everybody (173 KB before, 234 KB now).
- **No old recording was replaced:** the 55 old packs are the same files (git shows no change in them), and every old entry of the index is the same.
- **In the game** `Hero.voice(who)` gives the speaker for the recording (`You (girl)`, `Tata`, `The woman`) and `Hero.words(text)` the text; the story itself keeps "You" and "Tonton", so lips and cameras work as before. Where a recording is missing, the line is shown without sound; the boy's voice is never played for a girl.
- **After a new or changed line of the hero** run `voices.py` as always: it records the boy's line and the girl's line.
- **A recogniser listened** (`hear.py`, Whisper small) to all 1221 new lines. The girl: 93% of the words understood on average, Tata 94%, the second versions of the others 94 to 100%. Elie and Lina speak Creole, which it cannot judge. 56 lines came out below 60%; nearly all are names (ARIA, Shiyo, Voss, Modou, Émile), numbers that it writes as digits, and shouts. Worth hearing by a person: "Footprints.", "A tin.", "A newspaper.", "I’ve carried a goat up a mountain." (the girl), "Ha. No. I know." (The woman).

**Tested** (rented machine, software drawing)

- Pictures from close, front and side: the boy and the girl in all five tones in the museum; the lightest and the darkest on the roof in Tokyo and on the beach of Ngor; Tonton in three tones and Tata in three. No broken bone in any of them. The hero who was never chosen beside the darkest boy in the museum, in numbers and by eye.
- The chooser with real keys (`herochoose.js`, and with `SAME=1`): it opens on "A boy / Skin 4 / Grey"; Enter at once: nothing is kept, the old body is in the scene, the story starts.
- With a girl and real keys: the first chapter to China (`museum3.js good`: her hands take the post and strike); Mr. Kubo's mat to its end (`jiu.js win`); with the robot: the wave, the first lines of the school, La Réunion to the bissap, Dakar and the roof, the cold planet, the last key into the cellar. The pictures of the post, the fight, the mat, the wave and the close shots were looked at.
- The toy world with a girl (`toys-limoges.js`): the toy hero has her skin and hair; no error.
- Which files a place asks for: La Réunion takes `traveller-g1.jpg` for a girl of skin 2, `traveller-b0.jpg` for the lightest boy, and the old drawing for the hero who was never chosen and for a boy of skin 4 in another style; the mountain the same with its photograph.
- The texts with a girl, read on the screen in pictures and in the logs: "Not yet, my girl." (Papi), "The woman next to me.", "Tata" as the speaker, "A woman brought it ... She said", "Show me your hands, girl.", "She left me a glass. A girl will come over the lava, she said.", "So does she.", "The woman" on the record, "a dead woman with your face", "Eleven times she burned her hands there", "An old edition. Show me your hands, girl."
- Every row of `hero-words.js` was checked against the chapters by a script: the old text stands there exactly, and no other speaker says the same words about somebody else.

**Not tested:** by hand; on a phone or with touch; with a controller; on a real graphics card; any long chapter played to its end with a girl by a person; the basketball evening, the football match, the wrestling, Roubaix and the AI world with a girl (their rows were only checked against the chapters); the case file opened with a girl; the page in La Réunion seen in the game with her face on it (the file it loads was checked, and the drawing was looked at as a picture); her walk over a long time.

**Open**

- **The driver in the Tokyo race** is still the boy (his body; the voices follow since the one line above).
- **The new voices were never heard by a person.** A recogniser understands them; it cannot say whether the girl sounds like a girl of 11, or whether Tata sounds like the same person grown old.
- **Her face from close** is smoother than his: her pictures are a child's face with less grain. It got more relief and a little less shine; it is still the weaker face of the two.
- **The lighter boys in full sun** (beach): even now. One still sees some grain on the cheeks; Tonton in the lightest tone the same, less.
- **The drawing of the girl** is a photograph of her face turned into pencil lines by a filter. It reads as the same page, but a hand would draw it better; from close her face is softer than the engraving around it.
- **The style** (Grey, Night, Sand) is not in the drawing and not in the photograph: both are brown pictures.
- **`data/friends.jpg`** in the cellar shows the five friends without the hero, so it did not change.
- **The walking camera** is still set for 1.52 m; behind her it stands 20 cm higher than behind him. Nothing looked wrong.
- **The toy girl:** her two bunches are very small on the screen.
- **In the school** a close shot over her shoulder shows the edge of her headphones at the side of the picture.
- **The five robots of "find the robot that lies"** have no recordings at all (for any hero): `liar.js` is not in the list of files of `voices.py`. Found on the way, not changed.

## Helper report: the new fights of the look pilot (1 January 2027)

**A proposal, built, behind the switch of the pilot. The author has not played it, and nobody has heard it.** It follows the fight part of the graphics audit: leads 1 to 7. Where: the school in Tokyo (all five fights) and the fight of New York 1989 (second visit).

**The switch.** The same one as for the light: `look2.js` (`look2For(place)`, key L, the button at the top, `?look=old`). In a fight L is the leaf, so flip it before the fight. With the switch off, or in any other place, the old code of `fight.js` runs untouched: the new file only steps in when a fight has a `place` and `look2For(place)` says yes.

**Files.** Everything is in one new file, `look-tests/limoges/fight2.js`. Hooks: two lines at the end of `fight.js` (`fight2(Fight)` puts itself in front of `contact`, `camera`, `attack`, `strike`, `swing`, `close` and calls the old ones when the fight is not a new one), and `place: 'school'` in `school.js` and `place: 'newyork'` in `agents-ny.js`, where the two places make their `Fight`. `fighter.js` is not touched.

**To take it to another place:** give its fight `place: 'name'` (`new Fight({ place: 'tower', ... })`) and put the name into `PILOT` in `look2.js`. Nothing else. Then play that fight old and new with `tools/quick/fights2.js` (the tool has to learn how to get to the new fight: it knows only the school and New York). A place with its own camera trick in `F.eye` (New York pushes the old camera aside): add the place to `FEEL.ownEye`, then the new camera only asks the wall map.

**Every number is in the table `FEEL`** at the top of `fight2.js`. What it does:

| Lead | What one gets | Numbers |
|---|---|---|
| 1. Hits sound and look like what they are | The sound is chosen by what lands on what (`tool()`: fist, wood, mallet, newspaper, umbrella, steel, light). Sparks only when steel or light is in the blow; cloth and wood give a small puff of pale dust (`puffs()`), never blood | pitch varies 8% each time |
| 2. Weight in time | The picture holds: 35 ms on a guard, 65 ms on a clean hit, 110 ms on a heavy, third or last hit, 70 ms on a perfect guard. The camera is pushed along the blow and swings back once; the picture comes 2.8% nearer for 150 ms. Slow motion only on a perfect guard and on the last blow | `stop`, `kick`, `push` |
| 3. His blow can be heard | A sound at the very start of every enemy blow, always the same for the same kind (normal, next blow of a combo, heavy). When he blocks during his own wind-up, his weapon comes across for 0.12 s | `flick` |
| 4. Four ways to be hit | From the left, from the right, pushed back, folded at the belly, chosen by the blow (`HURT`, `hurtKind()`); the face shows `pain` for half a second | `pain` |
| 5. The chain | Blows 2 and 3 on somebody who is hurt make him flinch and give ground (no life, at most two for each hurt); the third blow is slower, has its own sound, pushes 35% further. A perfect guard has one sound on every material | `third`, `flinch` |
| 6. The camera fights too | Only while a fight runs: 29 to 44 degrees beside the two (more when they are near), 26% closer, 1.42 m high, a slow drift. The hero's back never hides the opponent. Hit: the edge of the picture goes dark for a moment (no red), a controller shakes | `cam` |
| 7. Stance and breath | Knees a little bent, chin down. `tired = 1 - life / all lives`: hands 4 cm lower, deeper knees; a tired enemy needs up to 10% longer to come back (with 30% a player who only strikes beat Ren 8 times of 10; measured, so it is 10%); from half tired one hears the breath; a short breath of effort on every strike | `tired` |

**What changed for the one who plays.** A dodged blow no longer gives slow motion; the one who missed is open 0.30 s longer instead (`missRec`), so there is as much time to answer as before. Nothing else in the rules: same lives, same blows, same times of the enemies, same guard window (0.26 s).

**The sounds, in words** (all made by code in `sounds()`; nobody has heard them; `tools/quick/fights2-sounds.js` renders each one without loudspeakers and measures length, peak and where its weight lies):

| Sound | What makes it | Pitch | Length |
|---|---|---|---|
| Fist on a body | a sine that falls, dull noise under it, a short slap of cloth | 190 to 62 Hz, slap at 2.1 kHz | 45 to 65 ms |
| Wood on a body | the same thud, softer, with a woody knock | knock 330 to 190 Hz | 40 to 65 ms |
| Rolled newspaper | a papery smack with a crackle, hardly any bass | 1.5 kHz, crackle above 4 kHz | 25 ms |
| Umbrella | the thud with a rustle of nylon and a small tick of the ribs | rustle 3.2 kHz | 45 to 65 ms |
| Fists on forearms (a guard) | a short slap | 1.3 kHz and 270 Hz | 25 ms |
| Two soft things | a small "tock" | 300 Hz | 20 ms |
| Hammer on a guard | the old knock and a deep thump | 160 to 55 Hz | 75 ms |
| Perfect guard | a small bright "tick", the same everywhere | 1250 Hz, with 2500 Hz | 50 ms |
| His blow begins | a rising "fff" of cloth | 520 to 1500 Hz | 125 ms |
| His next blow in a combo | the same, shorter | 720 to 1700 Hz | 60 ms |
| His heavy blow begins | a deep long "whooom" | under 500 Hz | 215 ms |
| His blow went past | air that falls | 950 to 380 Hz | 110 ms |
| The hero's third blow | a low sweep | 520 to 300 Hz | 120 ms |
| Effort on a strike | a short breath out | 1.9 to 1.3 kHz | 45 to 65 ms |
| Tired | a breath in, then out, quiet, every 1.4 to 1.7 s | 1.3 to 1.8 kHz, then 900 to 560 Hz | 480 ms |

The lengths are measured (until 5% of the peak). The first thuds were too deep for a laptop (half of the energy under 100 Hz); they start higher now.

**How to test.** `tools/quick/fights2.js PLACE NTH MODE`, with `LOOK=old` or `LOOK=new`: `duel N` (six kinds of players, N fights each: how many are won, how much of the time the picture holds or is slow, which sounds were asked for), `shots PREFIX` (two staged views and live moments with the fight's own camera; `AFTER=16` takes them a moment later, to see how somebody is hit), `keys SECONDS` (real keys, badly, also L, P and Tab). `TOOL=paper` or `umbrella` for New York, `HERO='{"girl":1,"skin":1,"style":0}'` for the chosen hero. `FEEL='{"cam":{"near":.8}}'` tries other numbers of the table for one run. Its first lines say the rest.

**Measured** (rented machine, software drawing; 10 to 12 duels for each kind of player): old and new are won equally often, within noise. Tomoe, Goro and New York: every kind of player wins. The Twins and Ren: whoever only strikes loses most fights, old and new; whoever guards wins. The picture holds 8 to 11% of the time (old 6 to 9%), slow motion went from about 20% of the time to 0 to 10%.

**Tested** (rented machine, software drawing): robot duels old and new for all five school fights and New York with fists, newspaper and umbrella; real keys played badly (random keys, also L, P, Tab) old and new in both places: no page error, every fight ends, nobody is stuck; with the switch off only the old sounds are asked for and the old camera numbers come back; six other places opened with the switch on (museum, china, tower, reunion, glacius, street): no error, their fights have no `place` and are the old ones; the chosen girl against Goro: pictures looked at.

**Not tested:** by hand; by ear (no sound was ever heard, only measured); with a controller (the shake is written, never felt); on a phone; on a real graphics card.

**Open, weak.**
- The camera is close: at striking distance the hero's back fills a quarter of the picture. The opponent is always fully seen, but whether it is too close is for the author. `FEEL.cam.near` (.74 = 26% closer) and `FEEL.cam.y` are the two numbers.
- The picture holds a little more than the old one (8 to 11% of the time for somebody who strikes all the time). If it feels sticky: `FEEL.stop.clean` first.
- Pain on a face was only seen in small pictures (a mouth that opens). The two men in New York wear helmets: no face there.
- "Pushed back" is the rarest of the four ways: it needs a thrust or a heavy blow that is not from above.
- The audit also asked for a foot that steps back and plants, a knee on the ground after a heavy hit, small steps in and out while waiting, and people who watch and gasp. None of these is built.
- Lead 7 changes one rule a little: a tired enemy is up to 10% slower to come back.
- The fights of the other places (China, the tower, the printing house, La Réunion, the cold planet, Voss) are the old ones. Swords of light (`light`) are foreseen in `tool()` but were never played.

## Helper report: the fights, part 2: guard, waiting, a knee, people who watch (1 January 2027)

**A proposal, built, behind the look switch. The author has not played it, and nobody has heard it.** Part 1 is the report above. With the old look nothing changes.
- **Files.** `fight3.js` is new: it puts itself in front of `reset`, `tick`, `hero`, `enemy`, `contact`, `camera`, `close` of `Fight` and sleeps until part 1 is awake (two new lines at the end of `fight.js`). The numbers are new rows of `FEEL` in `fight2.js`: `guard`, `step`, `wait`, `knee`, `crowd`.
- **Guard** (`stance()` in `fight2.js`): knees bent, hips back on the back foot, the body turned and leaning a little, chin down, breath in the back, a slow sway. Bare fists come up to the chin with the elbows in. The hero has it too, without the longer step (`guard.heroK`): with it a player who only strikes lost more often against the Twins.
- **Waiting.** After a blow the opponent looks for a short time, after the next one for a long time (`wait.short`; together as long as before), takes small steps in and out (`step.in`), and the picture comes a little nearer while nobody strikes (`wait.push`). Not for two at once.
- **A knee on the floor** (`kneel()`, `knees()`): the third blow of a chain, a heavy blow, or the blow that leaves the hero one life puts a knee and the free hand on the floor for 0.8 s, once for each fighter in a fight. Everybody else lowers the weapon and waits; a blow at somebody on a knee does not count, and the hero's strike key is held back ("Down. Wait."). Whoever gets up needs half a second before the next blow (`knee.after`).
- **People who watch** (`watchers(place, () => [people])`): the nearest six within 13 m turn body, head and eyes to the fight, step back when a fighter comes nearer than 2.7 m (never into a wall, at most 2.4 m), flinch at a hard hit, and get their place and look back at the end. School: Tomoe and the pupils. New York: the cast of the street. One new line in `school.js`, one in `agents-ny.js`.
- **The tower** has the new fights without the new light: the list `FIGHTS` in `look2.js` (`fight2For(place)`), and one new line in `tower.js` that names the place. Nobody stands there, so nobody watches.
- **As winnable as before** (robot duels of `tools/quick/fights2.js`, 16 fights each, six kinds of player, the untouched game beside it): New York, Tomoe and Goro are won by everybody as before; the Twins 4 of 16 for the player who only strikes (before 4), 5 to 9 for the one who dodges early (before 7), Ren 0 and 13 (before 0 to 1 and 11 to 14), the Iron Guest 11 (before 8 to 13 of 16); seconds within one second. The tower was climbed by the fighting robot: four fights won, no fault.
- **Test:** `fights2.js PLACE N duel 16` now prints `quiet` (share of the time in which nobody strikes), `mine`, `his`, `took`; `fights2.js PLACE N part2 PREFIX` takes the pictures of guard, people and both knees; `LOOK=new tower.js play`. `FEEL='{"off3":1}'` switches part 2 off, `{"knee":{"on":0}}` only the knee.
- **Open.** The robots strike whenever they can, so with them the quiet time rose only from about 8 to 10% of a fight (Tomoe and Goro: up to 20%); whether a person feels the waiting must be judged by hand. Other fights (China, the printing house, La Réunion, the cold planet, the last fight, the museum, the darkness) have no `place` and stay old. No watchers in the tower. Never played by hand, on a phone or on a real graphics card; no sound was heard.

## Look pilot, the part "People": people, small things, surfaces (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look (`look2.js`, the key L), and only in the three pilot places: the old town (`street`), the school (`school`) and New York 1989 (`newyork`). With the old look nothing of this is built and no material is touched. The dark New York (`Night.on`) gets none of it.

**Three new files, and one line in each place.**

| File | What it does | Where to tune |
|---|---|---|
| `people2.js` | People who read from three metres: soft light where light turns to shade on skin (less on pale skin), red light through thin skin against the sun, a point of light and a wet lower lid on each eye, a band of shine on hair, a bright edge against the sun, and an edge from the sky in the shade | `K` at its top: `wrap`, `red`, `thru`, `sheen`, `shine`, `hair`, `hair2`, `rim`, `sky`, `eye` |
| `clutter.js` | Small true things, drawn as copies: each kind is one draw call, whatever their number. Stickers that darken (`stain`), cut-outs that take light (`flat`), things (`thing`), things that shine (`glow`), puddles (`wet`), wires (`wire`) | `SHAPES` (how a thing is built), `PLACES` and `MORE` (what stands where) |
| `patina.js` | Surfaces with a history, laid over the materials that exist: patches, rain streaks, a dark and green foot of the wall, dirt patches on floors, worn paint, roughness that follows, a fine relief near the camera | `PLACE`: one row of numbers for each place |

- `folk.js` calls `people2(out, ...)` once for each body. Everybody that `folk.js` makes gets it, so the hero in every choice (girl, boy, five skins, three styles) has it without more code. Clothes that a chapter puts on later are found by themselves.
- The people look is **one number that is switched for each picture** (`P2.on`): the bodies of the crew are made once and walk through all places. `clutter2()` sets `scene.userData.look2 = 1` in a pilot place; everywhere else the number is 0 and the old light runs.
- `street.js`, `school.js` and `newyork.js` each call `clutter2(id, { scene, W })` once (the old town also gives `at`). That call lays the patina and places the things.

**How to take a lead to a new place.**

1. Add the place to `PILOT` in `look2.js` (or give it its own flag).
2. In the place, after its own things are built: `import { clutter2 } from './clutter.js';` and `clutter2('id', { scene, W });`. The people look is on from that moment.
3. Surfaces: one row in `PLACE` in `patina.js`. `keys` are names of materials in `W.S`; or `scene: 1` walks the whole scene and takes every plain wall with a picture. Numbers: `a` = patches, streaks, foot of the wall, relief; `b` = height of the ground, roughness, green at the foot, height where streaks begin; `chip` = worn paint for a named material.
4. Things: one function in `PLACES` (or `MORE`) in `clutter.js`: `K.thing('crate', x, z, turn, { y, s, c })`, `K.stain('damp', x, z, size, { k })`, `K.flat('leafA', ...)`, `K.wet(x, z, size)`, `K.glow(...)`, `K.wire(a, b, sag)`, `K.scatter(n, f)`. A new kind of thing is one entry in `SHAPES`; a new sticker is one cell of the sheet in `atlas()` (it has 16 cells, all used).
5. Take a plan view first (`tools/quick/look2-plan.js`: a picture from above with a grid of numbers) and place things in groups beside the way, never on it. Then walk into every one of them (`tools/quick/look2-things.js`).

**Traps.**

- The wall map (`solid.js`) reads every thing that is not `soft`, also copies. So a thing is a wall by itself in the school and in New York. A thing to walk through gets `soft: 1` (the first one of its kind decides for all).
- The old town has no wall map: it keeps the walker in a band and pushes him out of circles (`W.solid`, `[s, l, r]`). **A circle that reaches a wall from inside pins the walker against that wall.** Keep the middle of a circle at the wall or behind it (|l| > 2.45), or far away from every wall. Two places were wrong in this way and are repaired (the hand cart, the tables in the square).
- A sticker that darkens multiplies: a very dark colour makes a black hole. Leaves in dark red on the ground of the school looked like blood: the leaves there are orange and yellow now, and single.
- All effects on people that come from the sun vanish in the shade. That is why there is also an edge from the sky (`sky`).
- `patina.js` and `people2.js` put their lines into shaders that exist (`onBeforeCompile`). The old function is called first; if a line that they look for is missing, they do nothing.

**What stands where now.**

| Place | Things |
|---|---|
| Old town | Washing on three lines across the street; two café tables with chairs and a market corner (four stands, crates) in the little square; bread baskets at the bakery; a hand cart with sacks and a cat; a second cat at a wall; flower pots in rows; bins, crates, bollards, wires; drains with damp, covers, puddles, cracks, moss, single leaves |
| School | A well with a roof, rope and buckets; two racks of wooden swords; straw mats; six paper lanterns on the ground that glow; sandals in a row at the step; firewood, straw bales, brooms; wet footprints from the gate; about 900 single leaves, most of them against the walls and under the trees |
| New York | Barriers and cones round a drain, with a pigeon on top; a heap of bin bags, a can on its side and its lid, newspapers; pigeons in two groups; papers against the newspaper stand; stacked crates; covers, grates, tar seams, oil, tyre marks, gum, cracks, damp, puddles at the kerb and at the hydrant |

**How to test.** All three tools need a server in `look-tests` (see `tools/README.md`).

- `node tools/quick/look2-things.js PORT PLACE look=new [seconds] [hero]`: walks the ways of the place with a real W key held down, then walks into every new thing from many sides, keeps pushing, and tries to get out in eight directions. It prints who does not get out.
- `node tools/quick/look2-view.js PORT PLACE PREFIX look=new 'VIEWS' [hero]`: fixed cameras, also in front of a person by name (`["@rosa", 3, .3, 28]`), with draw calls and triangles. The same views with `look=old` give the pair "old next to new". `TOG=1` takes the same pose with the people look on and off.
- `node tools/quick/look2-plan.js PORT PLACE PREFIX look=old 'VIEWS'`: plan views from above.

**Measured** (rented machine, software drawing, level Medium, one fixed camera on the way of each place).

| Place | Old look | New look (light, people, things and surfaces together) |
|---|---|---|
| Old town | 133 draw calls, 957,000 triangles | 187 draw calls, 1,064,000 triangles |
| School | 225, 975,000 | 245, 994,000 |
| New York | 568, 4,079,000 | 588, 4,100,000 |

- **With the old look the three places are as before the pilot:** the same draw calls and triangles to the last one, and the pictures differ only where people sway (less than 1 of 255 on average).
- **Five other places with the new look switched on** (museum, China, garage, Dakar, Beaubreuil): draw calls and triangles equal to before the pilot.
- **Walking** (`look2-things.js`): the way through each place is walked to its end with a real W key, old look and new look alike. Then 730 walks into the things of the old town, 286 in the school, 359 in New York: nobody stayed stuck. Two side ways of the test stop at a tree, with the old look too.
- **The chosen hero:** a girl with the lightest skin in the old town (also the walk), a boy with the lightest skin in the school and in New York, a girl with the darkest skin in New York: pictures looked at, no fault seen.

**Not tested:** by hand; on a real graphics card (speed is unknown); on a phone; the picture levels other than Medium; the fights of the school with the new things in the yard (they stand at the walls, outside the paved middle); the story of each place played to its end with the new things; the dark New York (it gets none of this, by the switch `Night.on`; only read, not opened).

**Weak, said plainly.**

- **People at three metres are still the smallest change.** One sees it from about 1.5 m: eye lights, the shadow edge, an edge of light on hood and hair. Against the strong new sun the edge is clear; in the shade of the old town it is faint.
- The paper lanterns of the school are plain glowing boxes; they give no light to the ground around them.
- The washing hangs still. Nothing of the new things moves (no steam, no swinging cloth, the pigeons and cats do not move).
- Worn paint is a noise pattern: on a big flat door (the gate of the museum) it looks a little like blots.
- The old town costs 54 draw calls and about 107,000 triangles more (each kind of thing is drawn twice, once for its shadow). The flower pots and the vegetables are the most expensive and could be made of fewer points.
- Rain streaks do not know where a window sill is: they come from a pattern, not from the shape of the wall.
- The ground of the three places keeps its own mirror shader: the patina does not touch it. Dirt on the ground is stickers only.
- All new things are drawn by code. No asset was loaded, so there is nothing to credit.

## Helper report: the look pilot, light and camera (1 January 2027)

**A proposal, built, the author has not seen it.** A new look, first in three places: the old town of Limoges (`street`), the school in Japan (`school`), New York 1989 (`newyork`). Other places join with a row each (see "To take it to a new place"). One switch turns it on and off, so that old and new can be compared at once. Everything else in the game is as it was.

**The switch** (`look2.js`). The button "Look: new / old" at the top, or the key L. It loads the page again at the same place with the other look. The browser remembers it (`starfall-look2`); `?look=old` and `?look=new` in the address do the same. The new look is the default. L does nothing while a fight runs (there L is the leaf), in a text field, and together with Ctrl. In a place outside the list the button is dim. Other code asks `look2For(placeId)`. The places are the list `PILOT`.

**With the switch off** nothing of the new look is loaded: no file, no picture. Proved with the same camera before this work and with the switch off: the same draw calls and triangles in all three places, and pictures that differ only by the film grain.

**What the new look is** (two files; nothing in `post.js`, `site.js`, `town.js`, `yard.js` is changed; `main.js` has three new lines):

- `look2-world.js`, `dress()`: what is added to a place after it is built.
  - **A photographed sky** (Poly Haven, CC0, in `CREDITS.md`; 100 to 300 KB each, `data/sky2-*.jpg`). It is turned so that its sun sits on the sun of the place, and the place takes its light from it. Around the sun there is a warm glow. The photographs have their sun at another height than the game (school: 6 degrees against 15); the sky is tilted to fit, so the horizon is stretched on the side of the sun.
  - **An exact shadow near the camera**: a second, small shadow picture of the sun that follows the camera (11 to 14 m to each side). The light of three.js reads it where it exists and the old wide one elsewhere (`cascade()` changes one line of the light code of three.js; without the second picture that line does what it did). Small things now have shadows: a bicycle, a flower box, a drain pipe. The old wide picture is drawn every sixth picture only.
  - **A hand-held camera**: the camera sways a little, more when the hero runs. Not with "less motion", and not in the `?test` mode of the tools (there `scene.userData.look2.sway = true` switches it on). It never adds up in a pause.
- `look2-post.js`, `look2Post()`: a second way to draw the picture, used only when the scene is one of the three. If anything in it fails, the old picture is drawn.
  - **Shadows at the feet**: a short search towards the sun in the picture itself, laid into the sun light only.
  - **A real dark end**: where the light of the sky does not reach (under awnings, in doorways, under cars) it gets clearly darker, but only in the shade, and never on lamps, signs or lit windows.
  - **Sun and shade have two colours**, read from the real shadows, not from the brightness: warm stone in the sun, cool shade.
  - **A sun that burns**: bright things shine into the air with a warm colour (the sun, lamps, paper windows, wet ground; a white wall in the sun does not), and very bright things end softly.
  - **Air with depth**: more haze with distance, glowing towards the sun, and stronger light shafts (the old ones, times 1.5).
  - **An eye** that gets used to bright and dark (fast to bright, slow to dark), within narrow limits.
  - **One colour table for each place**, made from a few numbers (`table()`): the old town is a late morning with warm stone and cool shade; the school is the golden hour with deep teal shadows; New York is a film of 1989, a little faded, with a strong blue sky. Skin keeps its own colour (`skin`).
  - **Blur of a fast camera** (copied from the Tokyo race), only while the camera turns or moves fast; what is nearer than about three metres stays sharp. `blur` in `LOOKS` is its strength, 0 switches it off.
  - The soft background takes 24 looks instead of 64.
- All numbers are in two tables: `SKIES` in `look2-world.js` and `LOOKS` in `look2-post.js`. The comments above them say what each number does.

**To take it to a new place:** (1) add its name to `PILOT` in `look2.js`; (2) make a sky: a "pure sky" from Poly Haven, 4k, `.hdr`, then `python3 tools/make/sky2.py in.hdr limoges/data/sky2-NAME.jpg`; write the `sunU` and `sunEl` that it prints into a new row of `SKIES`, and name the sky in `CREDITS.md`; (3) copy a row of `LOOKS` and change it by eye, with pictures of old and new side by side. The place must have `W.sun` (the only light with shadows), `W.SUN`, and a sky that is a ball with the numbers `sun`, `disc` and `t` (all places built with `site.js`, `town.js` or `yard.js` have them). A place that takes its light from itself (`W.bake`) needs `env: 'bake'`, one with an empty `bake()` needs `env: 'sky'`. To take only one part: every part can be switched off for a place, `scene.userData.look2.q = { contact: false }` (also `near`, `bold`, `eye`, `grade`, `blur`); that is how each part was tested alone.

**A device that cannot do it.** `look2Post()` checks in the first pictures whether a shader failed, and catches every error of its drawing. Then the switch goes off and the page loads again once with the old look, at the same place (`bad()` in `look2-post.js`; the reason is kept in `starfall-look2-fail` for this visit). The eye can never make the picture black: a number that is not a number counts as "no change". Not tried on a real phone.

**The debug box** (`debug-box.js`, one line in `index.html`, one in `main.js`): add `?debug` to any address, in any place, with the old or the new look. A text box over the picture says: errors of the page, shaders that failed, how many pictures the page draws in a second, three points of the finished picture (black or not), the picture level, what the picture chain draws into, and what the graphics card of the device can do. One screenshot of it from a phone is enough to find a fault.

**A trap that cost an hour: never give a player an address with `?test`.** `?test` is the mode of the test tools: the game then builds `window.dbg` and does NOT start its picture loop, so the scene stays black while the top bar and the thumb circle live. A player who gets such an address sees a black old town on a phone, with the old and the new look: it happened. The debug box says so in capital letters.

**Tools** (they need the machine with the browser, see `tools/README.md`): `tools/quick/look2-shot.js` (the same cameras with `look=old` and `look=new`, and one part switched off in the same picture), `look2-key.js` (the button and the key with a real key and a real click), `look2-motion.js` (the blur, the sway, draw calls of eight pictures in a row at three picture levels, and walking from a pilot place into other places and back), `look2-guard.js` (breaks a shader on purpose: the page must come back with the old look).

**What it costs** (counted, not timed: the test machine draws in software, and no machine with a real graphics card could be rented, the project has a limit of zero for them):

| Place, level High | Old: draw calls / triangles | New, five pictures of six | New, every sixth picture |
|---|---|---|---|
| Old town | 179 / 1.43 M | 178 / 1.43 M | 223 / 1.90 M |
| The school | 283 / 1.21 M | 285 / 1.21 M | 390 / 1.54 M |
| New York | 807 / 5.88 M | 811 / 5.90 M | 1029 / 7.71 M |

(The row of New York was counted with the new people and things of the pilot in it; the other two without.) So about 4 to 7% more draw calls and 5% more triangles on average; the sixth picture is the one that draws both shadow pictures. If that picture stutters on a real card: `box` in `SKIES` smaller, or the number 6 in `nearShadow()` larger. In the picture chain itself: 8 more looks around each point and 10 steps towards the sun at half size, two very small passes for the eye, one pass for the blur only while the camera is fast, and 40 looks fewer for the soft background.

**Tested** (rented machine, software drawing, tools with real keys):
- The three places with the switch on and off, the same cameras, pictures of old and new side by side looked at (the sheets are not in the repository).
- Switch off against the branch before this work: the same draw calls and triangles, pictures that differ by the grain only. Five other places with the switch on (museum, station, République, China, garage): the same as before.
- The button and the key L with a real key and a real click: the same place after the reload; nothing in a text field, with Ctrl, or while the page has the class `fight`.
- Walking in one visit from the old town into the museum, back, into the city hall, the school, New York and the station: the new look is there in the three places and nowhere else, no error.
- The girl of the chooser in the old town: her skin keeps its colour.
- The blur while the camera turns, and the sway (numbers of the camera and pictures).
- As a phone (touch, a phone screen on its side, level Low chosen by the game): the old town is drawn with both looks, no error.
- The guard: one shader broken on purpose, and the drawing broken on purpose: both times the page came back with the old look.

**Not tested:** by hand; on a real phone; on a real graphics card (so nobody knows the real time for a picture); a real fight with the new look (only the key during one); the blur and the sway seen as a film (only single pictures); the levels Low and Very low seen in pictures side by side; any place outside the three with the new look (the tables have rows for these three only).

**Open, and weak:**
- The old town at its start view is much hazier towards the sun than before. That is wanted ("the end of the street disappears in light"), but it may be too much for the author: `air` and `halo` of `street` in `LOOKS`.
- The dark end is clear under awnings and in doorways, weaker under cars (the wide search is 8 looks at half size: coarse, and it sees only what is in the picture).
- Sun and shade colours come from the real shadow pictures, so beyond the wide shadow picture (far away) everything counts as lit.
- The photographed sky is turned and tilted to the sun of the place; near the horizon on the side of the sun it is stretched.
- Shadows at the feet see only what is in the picture: a thing that hides the feet takes the shadow away.
- The colour tables were chosen by eye from pictures in software, never on a real screen beside the old look in motion.
- The near shadow draws every caster of the place again (the places are a few big merged shapes, so cutting by distance saves nothing).

## Wave 1 of the new look: the roof in Tokyo (1 January 2027)

**A proposal, built, the author has not seen it.** The place `roof` has a second set behind the old/new switch (key L, `?look=old|new`). With the old look the place is as it was: same draw calls, same triangles, the same picture as on `wouahhh`. Story, words, ways and the trigger at the white machine are not changed.

**What stands behind the switch** (all in the new file `look-tests/limoges/roof2.js`; `roof.js` has a few hooks: one import line, `N2`, `get far()`, the line of the town, the end of `make()`):

- **`city2()`: a town of its own**, instead of `town()` of `tokyo-night.js`. Low roofs close by (nothing higher than our roof inside 118 m: the flight goes round at 66 to 78 m), a ring of 15 named towers (`HERO`, by block), a middle town with groups of towers (`CL`), a far skyline to 2 km, streets with lamps and cars, signs with plain words, red lamps that blink. One draw call for all houses (the machines on their roofs are in it, kind 5), one for signs, one for screens, one for all small lights, one for the streets.
- **Its own haze** (`HAZE`, `haze2()`, numbers in `AIR`): every surface of the town fades by itself, warm near the horizon and below it, bluer above, thicker low down. The haze pass of `post.js` is switched off by the story during the flight, and it would fill everything below the roof with one colour, so `LOOKS.roof` has `air: 0`.
- **Three big screens** (`screenM`): hills at dawn, a wave, a white cup of tea with a line of gold. No words, no faces, no brand. `screenC()` gives the colour a screen throws at this moment: the walls near it get that light (`screens()` in the shader of the houses), and so does the wet roof (`glow` in `live2`).
- **`roof2()`: the things on the roof**, built into the merged shapes of the old roof before `K.done()`, so they cost no draw call: four air machines with pipes, a duct with a pipe for warm air, a lying tank, a tray of cables with a switch cabinet, a mast with aerials and two lamps on the stair house, a wind sock pole with a lamp, a hatch with light from below, a second rail and rust at the posts, lamps in the floor round the machine. All of them stand at the walls, each has a circle in `W.solid`. **A new wet floor** (`FLOOR2`): the same slabs, lines and H, with big puddles that are real mirrors.
- **`live2()`: light and life.** Three lights on the white machine: a warm spot from the stair house (without a shadow of its own: that cost up to 40 draw calls), a cold lamp on the pole of the wind sock behind it, and the colour of the big screen. The shape of the Lumen is not touched; only `envMapIntensity` in this place. Fans that turn and a wind sock that flies (one shape, `moverM`), steam from the pipe (`steamM`). The moon: the layer draws a warm sun with a wide glow; here its line in the sky shader is replaced once by a small cold disc.
- **Rows of the layer:** `PILOT.push('roof')` (`look2.js`), `SKIES.roof`, `LOOKS.roof`, `PLACES.roof` (`clutter.js`: stains, rust streaks, crates and cartons at the walls, pigeons on the wall, cables through the air), `PLACE.roof` (`patina.js`).
- **The sky** `data/sky2-roof.jpg` is made by the new tool `tools/make/sky2-night.py` from a photographed cloudy sky (Poly Haven, CC0, in `CREDITS.md`): it keeps the shapes of the clouds and paints the night: the glow of the town from below, stronger on one side, a moon patch, a few stars. Usage in its first lines. The fifth number is the height of the moon: give the height of the moon of the place, and the same number as `sunEl` in `SKIES`, or the moon is seen twice.

**How to use it for another night town:** `city2(scene, W, Q, { seed, own: [x, z, w, d, top] })` can be called by any place that stands above street level `DEEP`; `HERO`, `CL`, `IRON` and the ring sizes are at the top of the function. A place that sees further than 400 m needs `far` (here only for the new look). For a new night sky: one run of `sky2-night.py`.

**Traps found**
- **A number that is the same for a whole house must be rounded in the fragment shader** before dice are made of it (`vR0` in `front2`). It arrives with a last digit that differs from point to point, and `fract(sin(x) * 43758.)` makes big noise of that: every lit window was full of dots. `tokyo-night.js`, where this shader comes from, passes its number the same way (`vR`); whether its windows show it was not checked, and nothing was changed there. Seen in software drawing only: a real graphics card may not show it at all.
- zsh: `$IP:wh/` is read as `$IP` with a modifier. Write `${IP}:wh/`.
- The key **L** loads the page again with the other look. A test that presses every key must leave it out.

**Numbers** (960 x 540, software drawing, four fixed cameras: from the stairs, across the roof, low behind the tripod, the flight). New data: 0.2 MB.

| Level | Old, draw calls | New, draw calls | Most | Triangles, old to new |
|---|---|---|---|---|
| High | 82 / 77 / 75 / 89 | 120 / 94 / 94 / 89 | 1.46 times | 0.32 M to 0.54 M |
| Medium | 65 / 60 / 58 / 72 | 78 / 73 / 73 / 85 | 1.26 times | 0.23 M to 0.32 M |
| Very low | 42 / 37 / 36 / 43 | 51 / 46 / 46 / 52 | 1.28 times | 0.12 M to 0.16 M |

**What costs draw calls here, and what was taken out for it:** every shape of its own is drawn again in the mirror of the floor and in each shadow picture, so one new kind of small thing in `clutter.js` costs up to four calls, and a second light with a shadow cost up to 40 on High. So the warm spot has no shadow, the small things are only three kinds (crate, carton, pigeon) and the streets are not in the mirror.

**Tested** (rented machine, software drawing): `tower-limoges.js roof` plays the roof to the end of the flight with the new look, pictures looked at; `walls-limoges.js roof`: nothing crossed; `tools/quick/roof-keys.js` (new): a real W key into every new thing from six sides, 98 walks, nobody stuck, nobody through the wall, then the story with every key pressed at random to the next place, no page error; look=old against `origin/wouahhh` with the same four cameras: same draw calls and triangles, same picture (people sway); `tools/quick/roof-plain.js` (new): the plain address without `?test` in a phone-sized window (upright and lying) and a laptop-sized one: it draws in all three, no page error. One camera was looked at on High, Medium and Very low: the mood holds.

**Open**
- Never seen on a real graphics card, a real phone or by hand. Never played with the chosen heroes (the girl, other skins).
- The roof things and the small things were looked at in stills, not each one from close.
- The towers are boxes: no setbacks, no round shapes. From the flight the low roofs close by are plain.
- The warm spot makes a bright pool on the wet floor in front of the machine when one comes out of the stair house.
- The screens give light to walls, but the puddles mirror them only where they stand in the mirror picture.
- The steam is thin; against the dark sky one hardly sees it from far.

## Look pilot, wave 1: the dark home (`darkhome`) (1 January 2027)

**A proposal, built, the author has not seen it.** Behind the old/new switch (key L, `?look=old|new`). With the switch off nothing of it is loaded and the place is as before. The story, the ways, the people, the words and the fights are not changed.

**The place is outdoors** (the quarter by night, and again in the morning). So "what room am I in" became: two real rooms behind the two windows of the home, and a quarter that one can read.

**What stands behind the switch**
- **Two rooms behind the windows of the home** (living room with the soup on the table, kitchen), with a faked inside light (`inside2.js`). Their light falls into the garden with the cross of the window. All lights of the home follow `W.home`: when the story makes the house dark, the rooms, the light in the garden and the halo at the door go out with it.
- **The night has a new shape.** The moon stands low in the north, in the gap between the far towers: one sees it from where one starts and all the way up the lane, and trees and lamp posts throw long shadows toward the camera. The sky is made by code (torn clouds that drift, silver where they are thin, stars in the gaps). Moon side blue, lamp side orange.
- **Street lamps:** a halo, a soft beam, a pool on the ground, moths. **Blocks:** every lit window is another room (warm, cold, a television that flickers, curtains, a blind), lit halls at the doors, red lamps on the far towers, a sheet of haze before them. Three lamps on arms light the big picture of the cup (`cupLamp()`). Thin mist over lawns, court and square, blue in the moon and orange near a lamp.
- **Things of a family:** a bike, a ball, a hose, a watering can, boots and a doormat, washing on a line, a paper on the bench, smoke from the chimney, bins at the gates, a cat on the wall, pots; on the square seams of tar, iron covers, grates, leaves, a chalk hopscotch, a football at the court.
- **The morning** (the same place after the cell): a photographed sky, a low warm sun a little higher than before, warm mist, the lamps off, the kitchen still lit.

**Files**
- `darkhome2.js` (new): the whole set. `night2(N, M)` says where moon and morning sun stand (asked before the quarter is built), `build2(...)` builds the rest. `darkhome.js` has one import and two hook lines, nothing else.
- `inside2.js` (new, shared): the faked inside light.
- Rows on lines of their own: `PILOT` (`look2.js`), `SKIES` (`darkhome`, `darkhome_am` in `look2-world.js`), `LOOKS` (the same two in `look2-post.js`), `PLACES.darkhome` (`clutter.js`), `PLACE.darkhome` (`patina.js`).
- `data/sky2-darkhome.jpg`, `data/sky2-darkhome-am.jpg` (Poly Haven, CC0, in `CREDITS.md`; 0.56 MB together). The night one is only the sky that is shown for a moment before the sky of clouds takes its place.

**How another room uses `inside2.js`** (its head comment says the same, `rooms()` in `darkhome2.js` is the example): `const R = inside2({ box, lamps, windows })`; build the room with `Build` as always; `R.bake(b)` writes the light of the lamps into the colours; `R.mesh(b)` gives a mesh that needs no real light; `R.lamp(scene, i)` is the lamp one sees; `R.level(0..1)` dims everything together (the lamps-off picture is baked, too). No real light, no shadow map, one draw call for a room.

**Two tricks that others may need**
- A place in the pilot that is built twice with two lights (night, morning): one `SKIES` row each, and the set file puts the right one under the place's id before the place is dressed (`SKIES.darkhome = M ? SKIES.darkhome_am : PM`); after dressing it sets `scene.userData.look2.id` so that `LOOKS` takes the second row as well.
- A sky of one's own: swap `scene.userData.look2.sky.material` before the place takes its light from itself (`W.bake` is wrapped in `build2`), and keep the `disc` uniform of the old one.

**Open**
- Never seen by hand, on a real phone or a real graphics card; only in software drawing on a rented machine.
- The mist is small stacks of thin flat nets (`mist()`); there is none within about 11 m of the camera, so it cuts nothing near the hero and the ground there keeps its stones and puddles. From above (key V) one still sees what it is.
- On the lane in front of the home the low moon makes a bright patch on the wet ground, and the shadow of the home cuts it with a straight edge. It is real light. Its edge cannot be made softer from the set file: how soft shadows are is one setting for the whole game.
- The blocks have no new balconies and no stair-house lights; only windows, doors and haze are new.
- The trees are the old ones. Lamps light them a little more (the four real lamp lights are stronger), there is no new leaf work.
- The sky of clouds costs one noise shader over the sky; on the lowest quality level it is the same shader.
- The moon of the new look stands elsewhere than the old moon, so shadows differ from the old look on purpose.
- The lit windows of the blocks are random at each visit (as before), with the new look there are more of them.

## Wave 1: the take-off in Kabylia, built again behind the look switch (1 January 2027)

**A proposal, built, the author has not seen it.** Place `liftoff`. With the switch off (key L, the button, `?look=old`) the place is the old one: `liftoff2.js` is never loaded. Story, words, keys, times and the way the ship flies are not changed.

**What stands behind the switch**

- **The field:** short grass that bends in the wind and lies down in the blast, a track with two ruts from the shed to the east, a stone shed (the `axxam` of the village) with crates, bags and a ladder, a fence, telephone poles with wires, a low wall of stones, olive terraces above, single olive trees round the field, footprints to the ship.
- **The land:** 15 km drawn by numbers (`land(x, z)`): fields in several colours, olive rows, pale tracks, terraces, a lake, rock, the **Djurdjura** with snow in the north-west, the sea in the north-east.
- **The village** on the next shoulder: houses in rows with lanes, stone and plaster walls, windows, tiled roofs, a free square with 34 small people who wave, one chimney that smokes, olive trees round it.
- **The sky:** a photographed sky as a dome of its own. It fades out between 2.4 and 6.4 km, and the old sky of the Earth (`earthSky`) takes over, so the way to the stars has no cut.
- **The clouds:** four real clouds cut out of that photograph (`data/clouds-liftoff.jpg`). They hang in the land as boards that face the camera, a few boards for each cloud, in a layer at about 600 to 700 m, with five towers and thin ones above. From the field one does not see them (they come in with height). At 9.5 to 10.6 s the ship is inside the layer: white, with streaks that come at it; then blue, and the clouds lie below.
- **The take-off:** the ship stands level and lifts its nose in the first seconds. The beam of the engine has a white core and a blue rim and flickers. One ring of dust runs over the ground and lays the grass down. Under the engine the ground glows a little and its pattern wobbles.
- **Softer shadows:** the near shadow of the new look is switched off in this place (it is made for a sun that stands still; here the sun turns with the ship), and the shadow picture of the sun is small on purpose (1024), so the edges are soft.

**Files**

- `liftoff2.js`: everything. `set2()` builds, `S2.begin()` moves it. Exports `land`, `terr`, `trackZ`, `GY`, `SEA`.
- `liftoff.js`: three hooks (the import, `set2()` before `K.done`, `W.set2.begin()` before the updater).
- Rows, each on a line of its own: `PILOT` (`look2.js`), `SKIES` (`look2-world.js`), `LOOKS` (`look2-post.js`), `PLACES` (`clutter.js`), `PLACE` (`patina.js`, with no stains: they are drawn in the space of the world and would swim on land that moves).
- `data/sky2-liftoff.jpg`, `data/clouds-liftoff.jpg` (`tools/make/cloud-cuts.py` cuts the clouds out of a sky picture).
- Tools: `tools/quick/liftoff-shots.js` (pictures and counts at story times, `ROBOT=1` flies through the rings), `tools/quick/liftoff-keys.js` (bad play with real keys; the plain address in any window size).

**How it works, and how to reuse it**

- **One group under the ship.** The old place keeps the ship at the middle and turns and drops the world. So everything new hangs in ONE group `G` (turn) with `L` inside (drop). **Every pattern is drawn in the space of the land, never of the world**, or it swims. A new thing on the field: add it to `L`, its height is `land(x, z) - GY`.
- **The climb** is one curve in `S2.begin()`: `drop` and `zoff` from the story time. The land is hidden from 13.4 s.
- **`sprites(parent, n, { map, soft, haze, near, wrap })`**: boards that face the camera, one draw call: puffs drawn by numbers, or cut-outs from a picture with four tiles (red = brightness, green = thickness). Used for the clouds, the white inside a cloud, the dust and the smoke. Another place with a wide view can use it as it is.
- **`hazed(material)`** lays the blue of far air over any material of the land (this place has no fog of its own).
- **The camera sees 400 m** in the game. While the land is there, this place sets near .4 and far 9600 and puts both back when it is left (`lens()`).
- **The mirror picture of the ground** (`W.reflect`) is not drawn here: nothing in this place mirrors, and it would draw the land twice.
- The beam of the engine is a new material on the old cone `W.fire` (the old material is kept in `userData.old`).

**Numbers** (960 × 540, Medium, software drawing): old 91 to 95 draw calls, 0.27 million triangles. New: 80 draw calls and 1.53 million triangles before "Go", 67 and 1.52 million at 5 s, 51 and 1.49 million from 7.5 s, 23 to 28 calls and under 0.13 million triangles once the land is gone (from 13.4 s). High and Very low draw the same triangles. The budget was 139 calls and 2.5 million triangles.

**Tested** (rented machine, software drawing): 
- The whole flight with the robot through the rings (`ROBOT=1 liftoff-shots.js`, pictures at 14, 17, 20, 30, 45, 60, 70 and 76 s): the land, the clouds, the white, the blue, the old Earth and the stars follow each other with no cut and no page error.
- Bad play with real keys (`liftoff-keys.js bad`, two runs): S, A, D, W and the arrows held before and after "Go", other keys in between. The ship was pushed to its left limit and to the ground; the flight reached its end; no page error. (The first run also pressed Tab, and Tab with Space on the button "Places" starts any place again: that is the page, and the tool no longer does it.)
- The plain address `/limoges/#liftoff` without `?test`: it draws with the new look in a phone-sized window (390 × 844) and a laptop-sized one (1366 × 768), at the title with the menu over it. In software the tool could not click "Start" in time there, so the flight itself at the plain address was seen only with the old look.
- Picture levels High, Medium and Very low: pictures before "Go" and at 5 s.
- The switch off, next to the author's branch at the same story times: the same pictures at 0.1, 1.2 and 5 s (only the streaks of air differ, they are placed by chance). At 10.8 s the old clouds differ, and they are placed by chance as well. The old draw calls and triangles are the same numbers.
- `node --check` on every changed file.

**Not tested:** by hand; on a real phone; on a real graphics card (nobody knows the real time for a picture); with sound; as a film (only single pictures); the girl as the hero; a controller or touch.

**Open, and weak**

- **Heat shimmer is a fake.** The picture behind the beam is not bent: that would need a change in the shared last pass, or a second drawing of the place. Only the ground pattern wobbles and glows, and the beam flickers.
- **The clouds are flat boards.** From the side and from above they read as clouds; when the camera passes close by one, it fades instead of being flown through. The white inside the layer is a veil over the whole picture, not the cloud one saw coming.
- **Between 12.7 and 14 s** a second thin veil hides that the land is taken away. Whoever looks for it sees the mountains fade into white.
- **The village is 200 m away** and is made of simple houses with painted walls. It is good from the air at 5 s; nobody can walk there. The people on the square are small waving figures, not the people of the story.
- **The shed stands by the track** at the west edge. If the ship is pushed fully to the left before "Go", its wing tip comes within a few metres of the shed and its things. Nothing of the new set stands where the ship can be pushed (a low wall that did was taken away).
- **The sun of the sky photograph** stands higher than a winter sun in Kabylia would.
- **1.5 million triangles** is much for a phone. The lowest picture level draws the same land; nothing is made simpler for it yet.
- The old clouds (`W.puffs`) and the old hills are only hidden, not removed.
- **At the title** (before "Start") the hero stands on top of the ship. The old look does the same; it was not changed.
- The dust ring is a pale band on the ground with small puffs over it. It is thin on purpose: big puffs near the camera looked like cotton pads.

## Wave 1 of the new look: La Réunion (1 January 2027)

**A proposal, built, the author has not seen it.** The place `reunion` has a second set behind the old/new switch (key L, `?look=old|new`). With the old look the place is as it was: the same draw calls and triangles as on `wouahhh`, the same picture (only waves and leaves differ, they move). Story, words, ways, fights and the old collision are not changed: the near ground is the same mesh with a new surface, so `W.height`, `W.treads` and the wall map are the old ones.

**What stands behind the switch**

- **`reunion.js`** has 11 new lines: one import, `mark2('land')` ... `mark2('plants')` between its sections (they only note which scene objects each section made), and one call `L2.build(...)` before the robot. Nothing else.
- **`reunion2.js`, the new set.** `wide()` is the shape of the far land: the old mountain with its rivers of fire, and two high shelves left and right of the lava field with walls in two steps, gullies cut into their edges, and capes that close the bay. `hillMat()` is its surface: a photographed dark rock laid on from the side in two sizes, forest only on ledges and gentle ground, six thin waterfalls (`FALLS`: x, z, which way the wall faces), black young lava between the walls. `sandMat()` is the near ground: the old road, yard, path and lava bed word for word, and a new beach: dry dull sand with wind ripples and green grains, a damp band, a wet film at the water that mirrors the sky, a line of sea wrack, two lines of footprints; behind the road patches of colour in the grass and lava rubble. `build()` takes the old mountain, the old sea, the old palms and the old smoke out of the scene, and puts the new things in.
- **`island2.js`, plants and steam for any island place** (`island-kit.js` is not changed, Mafate looks as before): `palms2` (four trunks with ringed bark from a photograph, 25 feather leaves in four ages, dry ones that hang, nuts; the shadow of a crown is cast by plain strips, because the fine leaflets made a striped net on the road and the stones), `ferns2`, `blocks2` (blocks of old lava), `crowns2` (a skyline of forest), `steam2` (a cloud that boils up, rolls and drifts: one draw call), `leaf2` (a leaf that lets the sun through and moves). Usage in its first lines.
- **`water2.js`, the shared water** (lead 9). Long swell and short waves, colour by depth (clear over the shallow bed with light patterns on it, deep blue outside), a lace of foam at the land and thin broken lines that roll in, the path of the sun with single sparks, the mirror picture of the place. How another place uses it stands in its first lines: `water2(scene, W, { level, bed: (x, z) => height of the ground, box, at, size, sun, gu: K.S.gu })`. `calm: 1` gives a lake without rolling foam. It returns `{ mesh, U, swash, level, drop() }`; `SWASH` is the same rolling line as GLSL, for a beach that gets wet and dry with it.
- **A reflector for faces:** the sun stands behind the hero for most of this place, and he wears a hat. A light probe in `build()` gives soft light from the side away from the sun and from a little below. It has no shine of its own. Without it a dark face in the shade was nearly black in the new look.
- **Rows of the layer:** `PILOT.push('reunion')`, `SKIES.reunion`, `LOOKS.reunion`, `PLACES.reunion` (`clutter.js`: a bucket and a basket at the fire place, two crates at the gate), `PLACE.reunion` (`patina.js`).
- **Sources** (all Poly Haven, CC0, in `CREDITS.md`): the sky "Kloofendal 48d Partly Cloudy (Pure Sky)", the rock "Dark Rock 02", the bark "Palm Tree Bark". 0.9 MB new data. Leaves, ferns, foam and steam are drawn by code.

**Room was made first:** the rocks at the banks of the lava keep their shape with an eighth of the triangles (`thin()`), far palms throw no shadow and are not in the mirror picture, grass, pebbles, ferns and blocks are not drawn a second time for the mirror.

**Numbers** (960 x 540, software drawing, four fixed cameras: beach, hills, lava, house). Medium: old 266 / 185 / 205 / 166 draw calls and 2.17 to 2.24 M triangles; new 238 / 167 / 234 / 179 and 1.14 to 1.20 M. High (beach, lava): old 370 / 308 and 3.0 M; new 465 / 348 and 1.92 / 1.55 M. Most draw calls against the old look: 1.26 times (limit 1.5).

**Traps found**
- **The mirror plane of a `site` place is y = 0 and has no cutting plane.** Anything that lies under it and is drawn in the mirror picture shows as a dark blot on the water (here: the old rocks on the sea bed, once the new water really mirrored). `build()` puts every old copy-mesh with a piece under y = 0 into `W.hide`.
- **`W.hide` shows its things again after every mirror picture.** To take an old piece away, remove it from the scene and from `W.hide` (`out()` in `build()`); `visible = false` does not last.
- A low lamp as a fill light made the black lava glitter. A light probe lights without shine.
- `TOG=1` of `tools/quick/look2-view.js` (the people look off for one picture) sets `scene.userData.look2` to a number; the light layer now keeps an object there, so after the first picture the new look switches itself off with a message. The tool needs a repair; it is not a fault of a place.

**Tested** (rented machine, software drawing, new look): `film.js reunion` plays the chapter from the landing to "Go to Mafate" (40 pictures looked at, no page error); `keys.js` with real keys, three runs (testing off and on, three lanes): into the sea anywhere, the fight, rock after rock across the lava, "ACROSS" each time; `voss.js reunion talk|sea|fight|stone|nut|bump`: all six through; the plain address without `?test` in a phone-sized window upright and lying and in a laptop-sized window; the old look next to `wouahhh` at four cameras; the levels High and Very low drawn once; faces of the hero, Elie and Lina from close.

**Open**
- Never seen on a real graphics card, a real phone or by hand. Only Medium was looked at closely.
- The safe stones: grey against the glowing lava as before, and the striped shadow is gone. The first two stones at the road still lie in the shade of a palm at this hour, as in the old look.
- The forest on top of the walls is a row of round crowns; from close it reads as bushes. The walls have no plants hanging on them.
- The mountain itself is still a smooth cone with the old rivers of fire; only its lower slopes got the new rock.
- The foam lines are thin and broken but still run parallel to the shore, and they do not throw spray at the rocks in the water.
- The wet film mirrors the sky; people and palms are in it only where the mirror picture has them (far palms are left out to save triangles).
- The banana plants and the low bushes with flowers are the old ones (the bananas only a deeper green).
- Elie's face under his big hat is dark on the side away from the light.

## Wave 1 of the new look: the kiln town in China (`china`) (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look (`?look=new`, key L, the button). With the old look the place is as it was: same draw calls, same triangles, and the robot plays it with the same log, line for line.

**Files.** `china2.js` is new and holds the whole new set. `china.js` has two new lines: the import of `look2For`, and one line before `K.done` that calls `china2.js` with the helpers of the old place (`wood`, `sag`, `house`, `lamp`, `light` and the places of the ovens and the quay). Rows on lines of their own: `PILOT` (`look2.js`), `SKIES` (`look2-world.js`), `LOOKS` (`look2-post.js`), `PLACES` (`clutter.js`), `PLACE` (`patina.js`), `CREDITS.md`. The sky is `data/sky2-china.jpg` (Poly Haven, CC0, 182 KB); nothing else was downloaded.

**What stands behind the switch**
- **Hills** (`hills()`): the twelve flat cut-outs of the old place are hidden. One mesh of five rings around the town, with relief and a tree line on the crest. Near rings are dark and green, far ones pale, each one pale at its foot, where the mist lies. They are drawn at the far end of the depth, each ring one small step nearer than the one behind it, so the haze of the picture treats them as sky and they bring their own haze; they look the same in the puddles.
- **The ground** (`earth()`): the same mesh with a material of its own, instead of the cobbles with their bright dots. Beaten earth in the yards, patches of white clay dust, ash at the two ovens, a paler trodden way down the middle with prints of feet, puddles that mirror, green at the wall feet; stone slabs in the lane and on the quay, some wet, moss in the joints at the walls. It takes the lights, the shadows and the mirror picture of the place as `floor.js` does.
- **The edges of the town**: yard walls with tiled caps, wood ricks, a wall of old saggars at the wood yard, trees, far roofs. Before, the town ended in nothing beside the cold oven and behind the burning one.
- **Work**: water jars, rakes, shard heaps, stacks of white clay bricks, low boards with unfired bowls in two rows (the middle of the yard stays free), wheelbarrows with one wheel, baskets with a carrying pole, hens, washing on a bamboo pole behind the start, straw bundles on the quay.
- **The river**: six small boats with a mat roof, five with a paper lantern; mist over the water; a warm light at the ship, and the sails take a little light from behind.
- **Smoke** (`smoke()`, one draw call, 182 flat pieces): out of the mouth of the burning oven, lit orange; the foot of the column over its chimney; a thin haze in the yards; four thin cook fires behind the roofs; mist on the river.
- **Light**: the sun is lower in strength and the sky light less blue, so that the fire of the oven leads. Two more small lights without shadows: one in the mouth of the kiln shed, one at the cold oven so that a face can be read in the opening picture.

**What was kept for play**
- Nothing new is in `W.blocks` (what hides the hero from the guards). In the guarded lane (z -14 to -58) nothing new stands above the knee: only brooms and buckets against the walls, and the new slabs. The piles, the guards and their lantern light are the old ones.
- Nothing new stands in the room of the fight on the quay.
- The burning oven is still the only strong fire. The cook fires are thin grey smoke far away, without light.
- Everything new that one can reach is solid by itself (`solid.js` reads it). The flat things and the smoke are `soft`.

**How to reuse**
- `hills(SUN)` works for any place in a valley: `RING` is the list of rings (distance at the sides, distance on the far side, heights, how far 0..1, a seed).
- `earth(K, o)` is the pattern for a ground of one's own: take `K.S.gu` (the mirror picture) and give `W.ground` a new material. All of the look is the GLSL in one place: colour `al`, roughness `fR`, how much it mirrors `fM`, a small tilt `fN`.
- `?look=new&c2=h` (or `t`, `g`, `e`, `s`, `c`; several letters at once) leaves a part of the new set out: hills, trees, flat things, earth, smoke, small things of the shared kit. That is how the faults below were found.

**Traps found**
- `patina.js`: the key `'slate'` in a row turned puddles black wherever they mirror the underside of a shed roof. The key `'plain'` broke the whole picture of this place (white dots everywhere). Both are left out of the row of China.
- Big `damp` stains of `clutter.js` on dark earth are black, not damp. They are only used small, at the wall feet of the lane.
- Two ways of drawing cart ruts (a sticker that darkens, then lines in the ground itself) read as lines painted on a road. They are left out.
- Hill rings at one and the same depth showed through each other in patches; each ring needs its own small step of depth.

**Not done, of what was asked for:** more people in the distance who carry boards, people with cases on the quay (new people can be run into while one carries the cup; that would change play); lantern glow on the walls of the lane; wear on the planks of the ship.

**Numbers** (software drawing, 960 x 540, the view from the cold oven down the yard, which is the heaviest):

| Picture level | Old look | New look | New look without `china2.js` (`c2=x`) |
|---|---|---|---|
| Medium | 488 draw calls, 1.27 million triangles | 482, 1.67 million | 490, 1.27 million |
| High | 673, 1.88 million | 819, **3.20 million** | 817, 2.45 million |
| Very low | | 247, 0.85 million | |

So the new set costs almost no draw calls (it is merged into the builders of the old town), and 0.4 million triangles on Medium. **On High it is over the 2.5 million of the order**: the look layer alone puts the old town at 2.45 million there, and the new set adds 0.75 million (it is drawn again for the shadows and for the mirror). Not repaired. The first things to look at: the fourteen trees (0.15 million on High), the wood ricks and the saggar wall.

**Tested** (rented machine, software drawing): the robot of the place plays it with the new look as with the old one, line for line the same (oven found, caught once by a guard, at the river; the fight won; on board; the fight lost on purpose and won again). Real keys walked into every new thing from all sides (28 places, 561 walks, nobody stuck) and into the things of the shared kit (349 walks, nobody stuck). The ways of the people end at the same places in the same seconds with both looks. Switch off: same numbers as before, and the same picture as the main branch side by side. The plain address draws in a phone-sized window (level Low, no error) and in a laptop-sized one (level High, no error; in software drawing a picture takes seven seconds there, so a tool that waits for a screenshot gives up: read the picture from the canvas). Key L and the button: the shared test of the switch passes. Very low and High keep the mood in stills.

**Not tested:** by hand, on a phone, on a real graphics card, with sound. The motion (smoke, mist, the fire light) was only seen in stills.

**Weak, said plainly**
- The shade is still rather violet, and the near ground is dark in the opening view.
- The face in the mouth of the cold oven is still dark; the fill light lifts the brick and the floor more than the face.
- The hens are made of a few round shapes and stand still.
- The sails are smooth cloth; the light behind them is a glow of the whole cloth, not light through it.
- From the start one sees the far hill crest with a hard, even tree line.
- The middle of the yard is clear on purpose (the porters walk there), so it still reads as empty ground from the cold oven.

## Wave 2 of the new look: the cell of the dark (`cell`) (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look (`?look=new`, key L, the button). With the old look the place is as it was: same draw calls (148), same triangles (187,251), the same picture, and real keys play it to the same end.

**The idea.** The room is bare on purpose, so the light does the work: one hard lamp in the corridor shines through the bars. Nothing in it is cruel; a child plays.

**Files.** `cell2.js` is new and holds the whole new set, its three materials and its lights. `cell.js` has three new lines: the import of `look2For`, a comment, and one line before the walls that lets `cell2.js` build after the old place stands (`K.done` is wrapped). Rows on lines of their own: `PILOT` (`look2.js`), `SKIES` (`look2-world.js`: the night sky of the dark home, seen only through the small window; no new file), `LOOKS` (`look2-post.js`), `PLACES` (`clutter.js`: stains only), `PLACE` (`patina.js`). No new data, nothing downloaded. New test tool: `tools/quick/cell-keys.js`.

**What stands behind the switch**
- **The lamp**: a real spot light with a shadow (2048), in a dish with a wire cage on the corridor wall, aimed through the bars. The bars throw their shadows on the floor, the walls, the bed and on whoever stands there. The old desk lamp no longer throws the big shadow of the officer's hat on the wall (it was a point light with six shadow pictures: that is why the new place needs fewer draw calls than the old one).
- **Dust in the beam**: one box that is marched through in 32 steps and reads the shadow of the lamp, so one sees the shafts between the bars. Just before it is drawn, the room is drawn once more, depth only (`vol.onBeforeRender`), and the dust stops at what stands in it: it never lies over the hero. 420 single motes drift in it.
- **The moon**: the old cold light, lower now, so that the patch of the small window lies on the right wall, beside the marks of other people.
- **Walls** (`wallM()`, drawn by numbers, no pictures): two old coats of paint (pale above, dark green below, a painted line between), small flakes in groups with a soft edge and a thin lip of shade, more of them where the wall is damp; damp that rises from the floor with a tide line; streaks from the ceiling and one under the window; fine cracks that branch and break off; rings of old water on the ceiling.
- **Iron** (`ironM()`): paint with small chips and dark brown rust under them, dull steel on the bars where hands hold them.
- **The floor** (`FLOOR`, with `floor.js`): a cement screed with joints, damp places that mirror the lamp, a worn way from the bed to the bars, a drain, a steel sill under the bars.
- **Things**: an iron bed with bows at head and foot, a thin striped mattress that sags, a pillow with a hollow, a grey wool blanket with folds, a roll where it was pushed back and pleats where it hangs down; its band is ochre (never red: in the dark red could read as blood). A basin with a pipe, a shelf with a cup. The corridor runs left and right now and is closed: the desk, the chair, the tray with the shoelaces and the broken umbrella, a ledger, a mug, a key board, a clock, a sand bucket, pipes, a bench, a steel door with a lit pane.
- **The close pictures**: the small lamp of the story for close pictures (`W.key`) stood beside the camera and made a face flat. With the new look it comes from the side of the corridor lamp and has its colour: a lit cheek and a dark one.

**What was kept for play.** Every place of the story is where it was: the hero's spots, the bed he sits on, the desk and the officer, the gate group that the story turns (`W.gate`: its old bars are hidden and new ones hang in the same group), the chalk marks (`W.chalk`), the headphones with their light, the clock face, all cameras and all words. Two things moved on purpose: the bars of the gate stand 4.5 cm further to the hinge, so that no bar crosses the eyes or the mouth in the picture through the bars; and the old scratches with "I STARTED IT" are the same drawing with more chalk in it, so that one can read them in the hard light.

**How to tune.** `C2` at the top of `cell2.js`: `lamp` (strength), `angle`, `moon`, `win` (cold light below the window), `desk`, `spill`, `fill` (a soft light everywhere, for small screens in daylight), `key` (the close-up lamp), `dust`, `motes`. In a test page `dbg.W.cell2` holds the lamp, the dust box and its numbers. The place is at `LAMP` and `AIM`.

**Traps**
- Value noise cut at a threshold gives square flakes ("cut-out pixels"). Flakes and chips use gradient noise (`gn3`) and an edge as wide as a pixel (`fwidth`).
- The dust box has no depth test of its own. Whoever adds a see-through thing to this room must put it into `W.hide`, or it is drawn into the depth picture as a wall.
- `K.hang` sheets (the scratches) are meshes of their own in the scene: hiding `W.plaster` and the others does not hide them.
- With Tab and then Enter a key test presses a button of the menu and the chapter begins again. That is the menu of the game, in the old look too; `cell-keys.js` leaves Tab out unless `TAB=1`.

**Numbers** (software drawing, 960 x 540): old 148 draw calls and 187,251 triangles. New: 92 to 119 draw calls and 170 to 250 thousand triangles, depending on the frame (shadow, mirror). No new data files.

**Tested** (rented machine, software drawing)
- Switch off, next to `origin/wouahhh`, same cameras: the same draw calls and triangles (148 and 187,251 with eight cameras, 138 and 182,304 with two), and the pictures differ by less than one step of 255 (grain).
- The robot (`tools/walk-limoges.js cell`) plays both ends with the new look: "Listen" goes on to the dark home and from there to the cold planet; three times no is the game over. No line without a voice.
- Real keys, badly (`tools/quick/cell-keys.js`): `mash` (every key, W held down, turned at the bed, the bars, the basin and every corner), `listen`, `refuse`, `idle` (40 seconds of nothing first), and `listen` with a girl (`HERO=g00`). All come to the right end, no page error, nobody stuck, nobody outside the cell before the gate opens. `listen` was also played with the old look: the same lines in the same order.
- The plain address `/limoges/#cell` without `?test`, in a phone-sized window (upright and wide) and a laptop-sized one: it draws before and after "Start", no page error.
- Pictures on High, Medium, Low and Very low, and in an upright phone window: the bar shadows and the beam are there on all of them.
- The close picture of the face was looked at with the boy and with a girl.

**Not tested:** by hand; on a real phone or with touch; with a controller; on a real graphics card (the beam is 32 steps for every pixel of the cell, and the room is drawn once more for its depth: measure it there first); sound; other skins and styles of the hero.

**Weak, said plainly**
- Once, on a machine that was busy with four other tests, a phone picture showed the floor black and the bars pale for a moment after the quality had dropped to "Very low". Two more runs on a quiet machine were right, with the old and the new look. Not explained.
- The officer sits in the haze of the lamp and is rather dim from the first camera; his face is not lit by anything of its own.
- The bars are smooth, clean tubes with a few chips; from very close they look new.
- The upper walls are nearly bare. That is wanted, but it is also the cheapest part of the picture.
- The blanket is a bent sheet: its folds are right from the story's cameras, and stiff from directly above.
- "I STARTED IT" can be read from two metres; in the wide opening picture it is only a line of marks.
- The light of the desk lamp throws no shadow any more.
- The dust is the same everywhere in the beam; it does not stir when somebody walks through it.

## Helper report: the talk of the four seconds, and talk on a black picture (1 January 2027)

**Why.** The author played the dark home and saw its last talk ("There you are. You took them off." ... "Four seconds.") on a black screen. It was written so: `fourSeconds()` in `darkkit.js` faded to black and then said everything. To a player it looks broken.

**What is built (a proposal, the author has not seen it).**
- `fourSeconds()` now only ends the darkness: black in 0.8 s, then the new small place **`four`** (`four.js`, "Four Seconds"). It is not in the menu "Places"; the address `#four` opens it.
- `four.js` is the cabin of the Lumen in space, the one of `orbit.js` (without the flying spoon and olives). That is where the hero is: he got into the Lumen at the end of the AI world, and there he took the headphones off. The hero sits in the seat. The headphones float next to the shoulder and turn slowly (nothing has a weight up there): a copy of the hero's own pair, the real pair is hidden with `phones(me, false)`.
- Three quiet pictures: over the shoulder (hood, headphones in the air, the desk, the blue world in the window), the face from the aisle, the face from the window side. At the end a cut: the headphones are back on (`phones(me, true)`), 1.5 s, black, and on to `glacius` as before.
- **No word, no voice and no order changed.** The lines moved from the inside of `fourSeconds()` into `fourLines()` in the same file `darkkit.js`, because `voices.py` files recordings under the name of the file a line stands in. `four.js` holds no line and is not in the list of `voices.py`; it calls `snd.chapter('darkkit')`.
- Cost: one more small place is loaded on black (about 150 to 190 draw calls, 0.33 million triangles), between the dark home and the cold planet. That load is the "short black".

**Every talk on black in the game** (every `fade(1`, `post.set.fade = 1` in `limoges/` read; the darkness, the cell and the cold planet also played by a robot that prints the fade at each line, `tools/quick/black.js`):

| Where | Lines on black | Kept or repaired |
|---|---|---|
| End of the darkness (`darkkit.js`, from the dark home by night and in the morning) | 7 to 10, the whole talk | **Repaired:** `four.js` |
| La Réunion, after a fall or a lost fight (`reunion.js`, `lose()`) | 1 dry remark of ARIA each time. At the third fall 3 more lines ("Shall I count for you?") | The one remark is **kept**: black means "that was the lava", it is short and on purpose. The 3 lines are **repaired**: they come when the picture is back |
| First moment of the darkness (`dark.js`) | 1 line of ARIA, then the button "Take off the headphones"; black until the player presses | **Kept**, on purpose: one line, and the button is on the screen. Open idea: play it in the cabin of `four.js` too, then one sees the headphones come off and finds them in the air four seconds later (one more small load) |
| Leaving the shops from the menu (`shop.js`) | the question "Which shop?" with its buttons | **Kept**: a menu, not a talk |
| The cell, "no" three times (`cell.js`) | none: the end card of the game lies over the black | nothing to do |
| Tower (each new floor), school (between the fights), the fights of Voss's people, the keys in the cellar, the toy races, the morning in the dark home | none: the place is set up on black, the picture comes back, and the first line starts during a fade of 0.3 to 0.9 s | nothing to do |
| The race page (`tokyo/`) | no fade to black at all | nothing to do |

**How to test.** `node tools/quick/black.js darkhome out/x-` plays a place with the robot and prints every line with the fade when it comes and 0.6 s later (`BLACK` = both above 0.85). `FOLLOW=2` goes on into the next places, `SHOT=1` takes a picture per line, `PICK=2` answers, `NOACT=Throw` leaves a button alone, `LS='{"starfall-dark":"{\"sorry\":1,\"hits\":[\"papi\"]}"}'` starts in the morning, `LOOK=new`, `PORT`.

`TELE="9,0,sea|Cross"` on `reunion` puts the hero on the lava again and again (that is how the three lines of La Réunion were seen with the picture back).

**Tested:** the robot played 21 places to their end with no line on black (after, creek, dakar, darkyork, laamb, liftoff, lille, london, mafate, mill, mountain, newyork, orbit, press, rapids, reunion, ride, terrace, village, wave, wish), it got stuck early in the others (museum, china, clocks, garage, tower, roof, ship, school, ...): those were read in the code only. The new scene: from a fresh start by night (turn round, nobody thrown: the three lines "Somebody shouted at you"), from the cell through the morning (the lines about push-ups), a girl, `#four` opened directly, with the old look and merged with `look-pilot` with `?look=new`; the plain address in a laptop-sized and a phone-sized window.

**Open.** In the picture over the shoulder a girl sits lower, and the yoke of the desk is in the lower edge of her face pictures. The new look has no row for `four` (it looks the same with the switch on or off, like `ship` and `orbit`). Nobody has heard whether the first line still starts at a good moment on a real machine: the talk begins about 2 s after the cabin is built.

## Wave 2 of the new look: Mafate (`mafate`) (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look (`?look=new`, key L, the button). With the old look the place is as it was: the same draw calls and triangles as on `wouahhh` (229 calls and 2,986,299 triangles at the first camera), and the same picture by eye. Story and play are not touched: the same path, the same spots, people, words and lengths, the old collision.

**Files.** `mafate2.js` is new and holds the whole new set. `mafate.js` has new lines only: the import of `look2For`, one line after `makeSite` that loads `mafate2.js`, eleven `mark2('name')` lines that say which things the old code has just added, and one line before `W.height` that calls `build()`. Rows on lines of their own: `PILOT` (`look2.js`), `SKIES` (`look2-world.js`), `LOOKS` (`look2-post.js`), `PLACES` (`clutter.js`), `PLACE` (`patina.js`), `CREDITS.md`. **Nothing was downloaded: 0 MB new.** The sky is the sky of La Réunion (same island, and the sun of Mafate stands exactly as high, 47.9 degrees; three other skies were tried and had the sun too low), the rock is the rock of La Réunion, the clouds are the four cut-out clouds of the take-off.

**What stands behind the switch**
- **The wide land** (`wide()`, `ring()`, `farMat()`): the old far land is taken out; one sheet of 132,000 triangles around the path takes its place. The wall of the cirque has ribs and gullies, a shoulder half way up, and knife ridges on the floor of the hole. Its surface is painted by numbers over the rock photograph: layers of lava with red scoria layers and joints, dark wet stripes, eleven thin falls that move, green on every ledge and in every gully, bare rock where it is steep. The shade of the ridges is baked into the points once (`aS`: a walk from each point towards the sun), because the shadow picture of the place ends a hundred metres out. Near the camera the same sheet is darker and finer, and rock shows earlier.
- **The cloud in the hole** (`cloudSea()`): two soft flat sheets deep down, and on them 330 photographs of real clouds as boards that face the camera; 110 small ones climb the ridges; 46 lie on the rim of the wall. Everything thins out where it comes near rock or land: the height of the land is read once into two small pictures (a wide one, and a fine one around the path). Grey-blue in its own shade, warm white in the sun, below white. It drifts slowly. The boards are sorted once, far ones first, as seen from the path. **The air of the picture is off here** (`air: 0` in `LOOKS`): the old cloud was the height fog of `post.js`, and that fog would paint over the new cloud.
- **Sun shafts** (`shafts()`): 18 long sheets of light along the way of the sun, in four groups, one draw call.
- **The near ground** (`groundMat()`): the old mesh with a new surface. Grass in three greens with dry and mossy patches and leaf litter, dark fern on steep ground and rock where it is steeper, a trodden path (lighter in the middle, damp places, pebbles, roots across it), and the slab of Trois Roches: cracked blocks of lava, lichen, a damp film beside the river.
- **Leaves** (`leafMat()`, `twigPic()`): the leaf cards of the old trees get a new picture (twigs with long bent leaves, each shaded and with a rib) and a new surface: darker, more olive, every bunch in a tone of its own, and the sun comes through a leaf only when one looks against the sun. The beards of lichen and the fronds of the tree ferns get the same surface with their old pictures. The benjoin keeps its own leaves: they are the wings of Shiyo.
- **Ferns**: the 420 small ferns are `ferns2()` of `island2.js`, at the old places.
- **The big aloes** (`choca()`): built again as a Furcraea: a rosette of folded sword leaves with dry ones hanging underneath; three of the seven carry the thin dry pole of their one flowering. The old ones looked like plastic toys.
- **The forest goes on**: 180 more trees in the hundred metres beyond the strip one walks in (the old tree shapes, trunks with a coarser net of 256 instead of 1872 triangles, no shadows of their own), and 44 lava blocks on steep ground. Further away the forest is painted on the land.
- **Small places where people live** (îlets): up to eight groups of houses with coloured iron roofs on flat shoulders, far away.
- **Room**: nothing in Mafate mirrors, so the mirror picture is not made (`W.reflect` does nothing here); pebbles throw no shadow; half of the tufts of grass.

**Numbers** (software drawing; old, then new, the same cameras)
- Medium, a picture without the shadow pass: 118 to 229 calls and 2.90 to 2.99 million triangles; now 80 to 128 calls and 1.33 to 1.37 million.
- High, every pass in the picture: 277 calls and 3.59 million triangles at the first camera; now 229 calls and 2.50 million. At Trois Roches: 244 and 3.52 million; now 152 and 1.89 million.

**How to reuse**
- `marks(scene)` gives a function: call it with a name after a block of the old file, and `M[name]` holds what that block added. To take an old thing out, use `out()` in `build()`: it also takes it out of `W.hide` and `W.soft` (a thing that is only made invisible comes back after every mirror picture).
- A cloud that must end softly at land: `cloudSea()` shows the way (`LAND`, `landAt()`): a height picture of the land, and the cloud fades by its own height above it. It needs no depth picture, so it works in the main pass.
- `leafMat(W, map, key, { dark, sat, through, wind, cut })` can be put on any leaf card of an old place.
- `thin()` in `build()` gives an old tree trunk a coarser net without new points.

**Traps**
- `K.done()` sets `W.reflect` after `build()` has run, so `build()` fixes it with `Object.defineProperty`.
- The shadow pass is not in every picture at Medium (every second one) and at Low (every fourth): count triangles at High, or compare like with like.
- `lane()` of `searchers.js` clears every `InstancedMesh` on the ways of the two hikers, the new trees and ferns too. The cloud boards are not an `InstancedMesh` and are left alone.
- A `Math.pow` of a sine that is a hair below zero gave NaN in one leaf and a warning of three.js; see `choca()`.

**Tested** (rented machine, software drawing): `node --check` on every changed file; the robot through the whole chapter with the new look, to "The Floor Is Lava", no errors (`film.js mafate`, three times); real keys, also badly: `past-mafate.js wait` (past, unseen), `mid`, `now` and `run` (caught twice, then Shiyo's spark, as before), `voss.js mafate valley`, `at`, `walk` (all through); the plain address `/limoges/#mafate` without `?test` in a phone-sized window (new look, Low) and a laptop-sized one (new look, High); High and Very low drawn and looked at; the old look beside `wouahhh`, same cameras.

**Not tested:** by hand; on a phone or a real graphics card; with a girl as the hero; sound. How fast it is on a laptop is not known: the numbers above are counts, not times.

**Open, said plainly**
- Near plants are still made by code (the ferns of `island2.js`, the old tree shapes with new leaves), not scanned plants. Far plants are painted on the land, not flat cards.
- The river is the old river. `water2.js` is not used: it is a sea or a lake with a level, and this water runs down a slope.
- The cloud boards are upright pictures. From the path they read as cloud; a camera that flew down into them would see boards.
- The sun shafts are sheets: they do not know where the ridges are, so a shaft can start in front of a wall.
- The houses of the îlets are boxes with roofs, fine at 400 metres, no more.
- `PLACES.mafate` in `clutter.js` lays nothing yet, and `PLACE.mafate` in `patina.js` has no keys: the path climbs and falls by sixteen metres and that wear knows one height only. The ground paints its own wear.
- The sky is shared with La Réunion. If Mafate should have its own, it needs a photographed sky with the sun near 48 degrees.

## Wave 2 of the new look: the city that waits (`wish`) (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look. With the old look the place is as it was: same draw calls and triangles as on the main branch (176 / 1,477,023 and 173 / 1,479,553 in two views), the same picture.

**The idea.** The robots hide porcelain, so their town is made of it: towers in the shape of vases, bottles and plate stands, of mirror glass with collars and feet of white porcelain and hoops of blue. No fights, calm, a little sad and funny.

**Files.** `wish2.js` is new and holds the whole new set. `wish.js` has three hooks: the import of `look2For`, the old towers are not built with the new look (their list goes to `W.L2`), and the last line of `make()` calls `city2()`. `data/sky2-wish.jpg` is the sky (Poly Haven, CC0, in `CREDITS.md`). Rows on lines of their own: `PILOT`, `SKIES`, `LOOKS` (`wish` before the morning, `wish_am` the morning), `PLACES`, `PLACE`.

**What stands behind the switch**
- **Towers** (`towers2`, `glassM`): 74 near, on the places of the old ones, and about 110 far away, all in one shape: one draw call in the picture and one in the mirror. The glass reads the sky photograph of the look layer directly (`skyAt` in the shader), so it shows the same sky as the sky itself. The picture of the sky runs over many panes; a few single panes sit crooked and flash; a few are lit warm before the morning. Far away the seams, lines and single panes fade out, so nothing flickers.
- **Floor** (`ground2`, `STONE`): dark polished stone slabs with seams and veins in the shared `floor.js`. It mirrors the sky, the towers, the robots, Noon, the ship, the planet and the hero: sharp near the camera, softer far away.
- **Robots in groups** (`groups2`): the 21 that stood about far away now make six groups, each ready for a wish nobody has made: a ladder, a table for one, a door with a queue, three umbrellas over a stool, a stand for winners, three who polish the floor. The table for one stands at the water beside the bridge, where everybody passes; it and its four waiters are solid. The other groups stand just outside the walk area. The rows in the square are story and are not touched.
- **Garden** (`garden2`): grass with height in two greens (`tufts` of `nature.js`), thin at the path and in front of the bench, flowers in seven groups, darker places on the lawn.
- **Canal** (`canal2`): the shared `water2.js`, calm.
- **Light** (`dawn2`, `AIR2`): the story's `W.dawn` drives the sky, the glass, the colour of the sun and the row of `LOOKS`. Before the morning: a warm band at the horizon under a blue sky, white stays white. The band is added to the sky material of the look layer for this place only.

**How to reuse.** `glassM(U)` is a mirror glass for any round tower: give each point its place in its own tower (`aO.xyz`) and a number for the tower (`aO.w`). A place whose light changes during play can wrap `W.applyDawn` and `W.bake` as `city2()` does, and switch `scene.userData.look2.id` between two rows of `LOOKS`.

**A trap.** Never put things that the story hides into `W.hide`: the mirror switches everything in that list on again after its pass. Here the five robots and the tree of hearts became visible that way. `city2()` now wraps `W.reflect` and hides for one pass only what is visible.

**Numbers** (Medium, software drawing, six cameras, worst frame): draw calls old 171 to 180, new 190 to 257 (at most 1.45 times the old view). Triangles at most 2.42 million. New files 410 KB.

**Tested.** The robot through the whole chapter and real keys played badly (`keys-voss4.js wish`), new look, after pass 1 and again at the end of pass 2: see the builder's report. Switch off against the main branch, same camera. The plain address in a phone-sized and a laptop-sized window draws, no page error.

**Open.** Never played by hand, on a real graphics card or a real phone. Quality levels other than Medium were not looked at. After the morning the robots of the groups walk off like all others and their things stay behind; walking robots can pass through the table at the water. The floor may be too much of a mirror. The dark leaf shapes on the lawn are from the old set. The square is still one block of rows. The wear row in `PLACE` was not looked at from close.

## Wave 2 of the new look: Beaubreuil by day (`last`, `after`, `beaubreuil`) (1 January 2027)

**A proposal, built, the author has not seen it.** The quarter is built by one code (`beaubreuil.js`), so all three places got the same new set: "The Last Key" (`last`), "4:13" (`after`) and the normal visit (`beaubreuil`). The dark home (`darkhome`) builds the same quarter by night and is not touched. With the switch off the three places are the old ones (same draw calls and triangles as on the common branch).

**What stands behind the switch**
- **A real sky** (`data/sky2-beau.jpg`, a late afternoon with small high clouds), one row each in `SKIES`, and one look in `LOOKS` for the three places: warm low sun, cool shade, a little haze.
- **Windows with life.** The flat glass of every block window is left out (its frame stays). One mesh with one material draws a room behind each window: back wall in the colour of that flat, ceiling, floor, a picture, a door or a sideboard; in front of it net curtains, drapes in seven colours, half-closed blinds, a plant on the sill; about one window in eleven has a lamp on. The sky mirrors in the glass. It costs two triangles a window.
- **Loggias with things:** washing on a rack, towels and rugs over the rail, reed screens, flower boxes, dishes, chairs, a small table, a bike, a cupboard, boxes, a closed parasol, pots. All of it goes into the merged shapes of the quarter: no new draw call.
- **Lawns worn by feet:** paths across the corners, bare earth under the trees, behind the hoop and beside the benches, dry patches, daisies. One picture seen from above (`wornMap()`), read by the lawn.
- **The court:** paint that peels down to the asphalt (most under the hoop and at the edges), cracks with moss, dirt. One see-through sheet 2 cm over the old court, with soft edges (no cut-out pixels).
- **Small things** through the shared kit (`clutter.js`): chewing gum where people wait and sit, tar seams, cracks, damp and moss at the kerbs, iron covers and grates, oil and tyre marks where cars stand, leaves, paper and a bag at the bins, a chalk hopscotch, a cat on a wall, pigeons on a lawn. Wear on the walls through `patina.js`.
- **People in groups** (`CROWD`): eight more people. At 4:12 they are frozen in the middle of something: three who talk and laugh on the square, three children at the hopscotch (one in the middle of a hop), two beside the court. At 4:13 the adults are the same people and move again; the four children are not shown there, because the real children of the yard come.

**Files.** `beau2.js` is new and holds everything. Hooks: `beaubreuil.js` (one import line, the fourth argument `as` of `make`, one new line after `makeSite`), `last.js` (an import line, `as`, two short insertions in `cast` and `people`), `after.js` (`'after'` and one insertion in `people`). Rows: `PILOT`, `SKIES`, `LOOKS`, `PLACES` (`clutter.js`), `PLACE` (`patina.js`).

**How it works, for the next place**
- `open2(K, scene, Q, id)` wraps `K.window` (it writes down where each window is and passes `glass: null`) and `K.done` (just before it the new things go into the merged shapes, just after it the lawn gets its material and the kit lays the small things). Any place built with `site.js` can get rooms behind its windows the same way.
- `bald()` puts the old grass blades (`tufts()` of `nature.js`) under the ground where the map of wear says bare earth. It finds their mesh by its material; if `tufts()` changes its material, this does nothing any more.
- **Pass 2, asked by the lead:** the shade is lifted (`amb: .80` in `SKIES`; in `LOOKS` `deep: .6`, `cs: .7`, `toe: .10`, a little `lift`), because the court and the tar were almost black-blue. If it is still too dark where one plays: `amb` first.
- **A trap that cost half an hour:** a value that is the same at all corners of a window (its seed) is still not exactly the same in every pixel after it came through a varying. A hash of it gave a pattern of dots. Use whole numbers and round them in the shader (`floor(vS.z+.5)`).
- `clutter2()` does nothing while `Night.on` is set. `last.js` sets it only for another sun, so `close()` puts it aside for that one call.
- A group of the crowd is drawn only within about 36 metres of the hero (each body is drawn again for every shadow and for the wet ground: about 10 draw calls and 31,000 triangles a person at High).
- A new person of the crowd is one row in `CROWD`: `[key, body, clip, x, z, looks at x, z, where in the clip, child]`.

**Numbers** (Medium, software drawing, six fixed cameras): `last` old 104 to 196 draw calls and 1.28 to 1.45 million triangles, new 116 to 263 and 1.32 to 1.62 million (at most 1.33 times the old calls in the same view). `after` new up to 254 calls and 1.59 million. `beaubreuil` new up to 205 calls and 1.38 million. At High, from where the chapter starts: old 270 calls and 1.89 million, new 281 and 1.98 million. **The first picture after loading counts one more pass in the new look** (about 120 calls and 470,000 triangles, once): measure the second picture.

**Tested** (rented machine, software drawing): `node --check` on every changed file; `walk-limoges.js last` (into the cellar) and `after` (into Beaublanc) with the new look, no page error, nobody stuck; a real W key along four ways of each place (court, blue door, square, ship) and walking into every new solid thing from all sides (`look2-things.js` with ways of this place: 0 stuck); switch off against the common branch: the same numbers; the dark home: the same draw calls as before.

**Open**
- Never played by hand, on a phone or on a real graphics card. The later visits of `after` (after Beaublanc, after the football, the goodbye at the blue door) were not played with the new look; they use the same set.
- The adults of the crowd are second copies of four passers-by (the bodies `p3`, `p4`, `p6`, `p7`): one may meet the same face twice in the quarter.
- The groups come and go at 36 metres; nobody has looked at that moment while walking.
- The plain address of `last` is almost white right after "Start": that is the white of the arrival in the story, and the old look shows the same white. `after` draws well on both phone sizes. The laptop-sized window was not seen (the tool did not get that far in software drawing).
- Nothing new moves: the washing and the towels are stiff, at 4:13 too.
- Against the sun the haze is strong and the far blocks go pale.
- From high up and very flat one still looks through the open sides of some loggias (it was so before).
- The rooms are drawn, not built: from very close one sees that the curtain is a flat picture 10 cm behind the glass.

## Wave 2 of the new look: faces and hair, for everybody (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look, in every place of `PILOT`. With the old look nothing of it runs (`people2()` returns at once). Voices, bodies and moves are not touched.

**What was wrong, found with pictures first** (six places, 3 m, 1.5 m, 0.6 m): (1) skin was a dark flat patch in the shade and one burnt orange tone in the sun; (2) the white of an eye was lit like a lamp; (3) hair was a smooth black cap with a hard edge; (4) hats and shoulders glowed at night.

**What stands behind the switch now.**

| What | Where | Tune |
|---|---|---|
| A face has a form: a soft light from beside the camera, less light from below, shade in the eye sockets, under the nose, the lip and the chin, light back from a sunlit ground | `people2.js`, `SKY` and `MASK.head` | `F.fill`, `form`, `ao`, `top`, `bounce` |
| Skin does not burn in the sun or by a fire; a lamp gives skin less of its own colour; forehead and nose shine a little | `people2.js` | `F.knee`, `room`, `grey`, `oil` |
| Eyes: darker white, shade of the lid, a dark ring round the iris. The point of light is smaller in a dark place | `people2.js` | `F.white`, `lid`, `ring`, `iris`, `eyeRoom` |
| The bright edge at night is limited | `people2.js` | `F.rimMax` |
| Hair: `hair2.js` reads the picture of a head once for each kind of body and finds the painted hair. That hair is dull, not a plastic cap, has a broken band of light also in the shade, and is not a black hole. The hairline fades into the skin in strokes | `hair2.js` (`scan`), `people2.js` | `F.dull`, `lift`, `band`, `break`, `edge`, `under` |
| Wisps: about 250 small cards with single hairs for one head, one draw call, no shadow. On the hairline and on the outline. Only nearer than 9 m | `hair2.js` | `H2` |
| The rim of a cut-out hair card is smoothed (four more looks at its picture) | `people2.js`, `SOFT` | `F.soft` |

**Two faults found on the way.**
- **The pale band in the girl's fringe** (old town) was no colour fault. Some bodies have every hair card twice, back to back, and a card was lit as if the sun stood behind the head. With the new look a card takes its light on the side that is seen. **The old look still has the band**: one change in `folk.js` would repair it there (`side: T.FrontSide` for the hair cards), not done, because the old look must stay as it is.
- **The point of light in the eyes was only drawn within 10 m of the middle of a place**: the distance was measured from the root of a body, and that stays at zero. Now it is measured from the head, so everybody has it.

**Rules the wisps follow by themselves:** none for the hero (hood or hat); none where a cut-out card lies over the head; none when a chapter gave the head or the cards another material (white hair by `aged()`); under a hat only the low ones (temples, neck), under a helmet, a scarf or a head band none (`cover()` in `people2.js` measures what is stuck on the bone `Head`). A body without cut-out cards counts as short hair and gets wisps of half the length.

**Cost** (software drawing, street, eight people near): 16 draw calls and about 9,300 triangles more than before the pass, of these 2 calls (the eyes) and 1 call with up to 1,000 triangles (the wisps) for each person nearer than 10 m. No new picture is loaded. Shader work for a head: one more number for each point, about 25 more lines; for a hair card four more looks at its picture.

**How to test.** `tools/quick/look2-view.js PORT PLACE PREFIX look=new '[["@girl",3,0.35,40],["@girl",1.5,0.35,40]]' b30`, and the same with `look=old`.

**Tested** (rented machine, software drawing): every place of `PILOT` opened with the new look, no error; pictures at 3 m, 1.5 m and 0.6 m in the old town, the school, New York, La Réunion, China and the dark home, looked at from close. **Not tested:** by hand, on a phone, on a real graphics card (the wisps use the samples of the picture and look coarser in software); a robot walk; the shops' hats; the old look compared point by point (it is untouched by construction).

**Open.**
- Pores and wet lips (they only show under 1 m): not built.
- Motion was checked with one short film at 1.2 m (a test without sound): the blink, the eyes that turn to somebody and the open mouth can all be seen. Nothing was made bigger. Not checked with a real voice.
- The quiff of the boy in the old town and the big cards of long hair are still flat plates from close. Oda's hair in the city that waits has tan stripes in both looks (her own recolouring).
- Shadows of leaves on a neck are square from close (the shadow picture of the place, not the skin).
- The old man's eyes look yellow in full sun.


## Helper report: China, three repairs of the new look (1 January 2027)

Only with the new look (`?look=new`, key L). With the switch off nothing of this is loaded: `china2.js` is not called, and the new option in `look2-world.js` is off by default.

**1. The cost at level High.** Before: up to 826 draw calls and 3.18 million triangles in one picture. Now: 742 to 802 draw calls and 2.35 to 2.44 million, measured over seven pictures in a row from four places (the cold oven, the yard, the middle, looking back). Two things did it:
- `look2-world.js`, a new option `turn` in the row of a place (only China has it): the wide shadow picture is drawn every sixth time, and in that turn the near shadow picture now waits. Before, that one picture paid for both. The shadow of a walking person stands still for one picture in six.
- `china2.js`, `apart()`: a big piece of the town is drawn whole in every picture of the game, also when most of it is behind the camera. So the new set is cut out of the big pieces again at the end and sorted in five bands across the town (`BANDS`). A band that is not in a picture is not drawn there, and the puddles leave out a band that is more than 34 m away (`FAR`). Same surfaces, same shadows, and each band is a wall as before. `?look=new&c2=a` leaves the set in the big pieces, to compare.
- Not repaired: the first four pictures after loading still draw both shadow pictures (3.05 to 3.15 million). That is the old rule "always in the first pictures of a place".

**2. The middle of the yard** (`china2.js`, part 4c; `c2=m` leaves it out). The porters walk a long ring, down on one side and back on the other. Inside the ring, on the line of the middle: the pounder for the white stone (a long beam on a pin, a bowl of stone, a bar to hold on, the heap, a basket) at z 17 to 20, and three vats where the clay is washed (white in two of them, a paddle, a sieve, pails) at z 12.5 to 15.4. Above the ring, beside the straight way from the cold oven: a well with a windlass (x 1.75, z 26.3). All made by code, about 5 thousand triangles, all solid. Nothing lies under z 12 (two people talk there and the title picture looks from there), nothing in the guarded lane.
- Tested with the keys: one walks into the well, the pounder and the vats and is stopped; both lanes of the porters (x -1.6 and x 1.6) and the straight way from the cold oven down to z 23 are free.
- Weak: whoever holds "forward" from the start meets the pounder after 15 m and has to step to the side. The porters were not watched for a whole round next to the new things.

**3. The face in the mouth of the cold oven** (`china2.js`, `c2=f` leaves it out): one narrow warm beam without shadow from the side of the lantern, on head and chest only, so the brick around stays dark. The older fill light is still there.

**Tested:** `node --check`; the numbers above; the walk with keys; pictures before and after with the same camera (sheet `shots/wave2/black-2.jpg` in the work folder); the plain address in a laptop-sized and a phone-sized window. **Not tested:** a real graphics card, level Medium and lower after the change (the band cut also works there, the shadow turn only matters at High), the whole story of the place with the new things (the robot cannot walk it).

## Helper report: the first moment of the darkness is in the seat of the Lumen (1 January 2027)

**What it was:** `dark.js` began on a black screen: ARIA's line ("... I’ve made a list. It has forty points. Point one ...") and the button "Take off the headphones".

**What is built:** a new small place `off` (`off.js`, not in the menu): the cabin of `orbit.js`, the seat of `four.js`. Two pictures (over the shoulder, then the face), ARIA's line, the button after the same 2.6 s. On the button both hands go up to the ears, the headphones come off (that is when ARIA stops, then the tone and the hush, in the old order), they stay in the air and turn away to the spot where `four.js` finds them four seconds later; the picture cuts to black and `dark` is loaded.
- The line stays in `dark.js` (`offLine`), because the recordings are kept under the name of that file; `off.js` loads that pack.
- Every way in: the AI world now sends to `off` (one word in `wish-story.js`). Whoever opens `dark` another way (the address `#dark`) is sent to `off` first: `dark.js` looks for the mark `me.unplugged`, which only the way from `off` sets (`from:` in `dark.js`). A lost fight does not come back here.
- **The price:** one more loading. On the test machine (software drawing) the cabin took 2.7 s and the street 5.2 s. The menu button "The dark" opens `off` (`data-p="off"` in `index.html`), so the street is built only once; `data-also="dark"` keeps the button marked while one is in the street. Only the address `#dark` still builds the street twice. The two waits on black of the old beginning (0.8 s and 1.6 s) are gone or shorter (0.7 s).

**Tested (once, on a rented machine):** `node --check`; the way `#dark` → cabin → button → Tokyo with its first four lines, no line on black, headphones on before and off after, no errors; pictures of the hands and the headphones with the first hero and with a girl; the plain address of `off` in a laptop-sized and a phone-sized window. One click on "The dark" in the menu, then "Walk here": the cabin, the line, the button, one loading, the street. **Not tested:** the way from the end of the AI world by play (read in the code only), the new look (`off` has no row, like `four`), sound by ear, a real machine.

## Wave 2 of the new look: the home in London (`london`) (1 January 2027)

**A proposal, built. The author has not seen it.** Only with the new look (`?look=new`, key L, the button). With the old look the place is as it was: the same draw calls and triangles at eight cameras (144 to 201 calls, 325 to 382 thousand triangles), and real keys play it to the same end.

**The idea.** A Saturday morning at 10:13 in a home where a family lives: grey daylight from the windows that fills the rooms, rain on the glass, one warm lamp over the breakfast table as an accent, corners that go a little softer. It is the warm home at the end of the story: it must feel richer than the old picture, not sadder (the first pass was far too dark and cold, like a cellar at night; the coordinator sent it back). The audit said "clean like a show room"; so the work is mostly things, and a light with one direction.

**Files.** `london2.js` is new and holds the whole new set and its light. `london.js` has four new lines (the import of `look2For`; `mark()` before the old view of the garden; `garden()` after it, which takes the old view away and builds the new one; and one line before the end that lets `set2()` and `build2()` work after the old place stands). Rows on lines of their own: `PILOT` (`look2.js`), `SKIES` (`look2-world.js`), `LOOKS` (`look2-post.js`), `PLACES` (`clutter.js`: puddles and moss on the slabs), `PLACE` (`patina.js`). New data: `data/sky2-london.jpg` (185 KB). New test: `tools/quick/london-keys.js`.

**What stands behind the switch**
- **Outside** (`gardens()`): the back of a London terrace of today, 24 metres away: eleven houses of yellow stock brick with back additions, slate roofs, chimney stacks, drain pipes, a few lit windows; in front of it wet lawns, fences, a shed, a rotary washing line, a goal and a ball, a covered barbecue, pots, a hose. Further away roofs, one tower block, a crane. In the side passage: the neighbour's wall, two wheelie bins, a food caddy, a bike. No brands, no signs. Upstairs one sees the same gardens from above.
- **Rain**: drops that stand and drops that run on the four panes (`wetGlass()`, one see-through mesh, soft round edges, no white), and thin streaks that fall in the gardens (`rainFall()`). Both are in `W.soft`: nobody can walk into them.
- **The kitchen after breakfast** (`set2()`): dish rack, things in the sink, a cloth over the tap, pans on the hob, a tea towel on the oven rail, bread board with crumbs, fruit, a phone on its lead; the table with teapot, mugs, cereal box, post and keys; a bag on a chair back and a hoodie over another; magnets, drawings, a bin-day sheet and letters on the fridge; a calendar, a clock at 10:13, a noticeboard, a shelf unit with books and shoes, a row of shoes, wellies, an umbrella and a football at the garden door, bin, recycling box and a tied bag, an airer with washing, socks on the radiator, a rolled-up blind; a few faint scuffs and hand marks on the walls (the first ones looked like faults, so they are fewer and weaker now) and the marks of a growing child on the cupboard frame.
- **His room**: the desk lamp is on, books, pens, a letter from school, curtains, a school bag that was never unpacked, a ball, shoes, a small cup on the sill, a drawing and a photograph on the wall.
- **Printed things** (`atlas()`): one picture of 2048 x 2048, drawn by code when the place opens: calendar, letters, drawings, lists, clock face, sockets, marks. All words are invented.
- **The light** (`build2()`): one soft light from all sides at the level of the rooms (hemisphere, `hemi`). People take it as it is. Walls and things read a small stored picture of each room's light (`stored()`, made with `inside2.js`: two rooms, 3D textures of half floats) and take their share of it: more at the window, a little less in the far corners and under the worktop; out of doors it is stronger (`out`), so the gardens are the brightest thing in the picture. The "sun" of the old place is the soft grey light through the big window, with a shadow. Lamps without shadow stand in the window openings and shine into the room; one soft light without shadow comes back from the room onto the wall with the window and onto whoever stands at it (`back`). The lamp over the table is a warm spot with a shadow, weak; its shade glows a little.
- **The close pictures**: the small lamp of the story (`W.key`) comes from the side of the nearest lamp and is warm, because a face stands against the grey window here.

**What was kept for play.** Every way, spot, person, word and camera. New things stand on the worktop, on the table, on the walls or against walls, out of the ways of the story; those on the floor are solid (one walks round them). The old sill plants were neon green; their colour is duller now (only with the new look).

**How to tune.** `C2` at the top of `london2.js` (every number has a comment). In a test page: `Object.assign(dbg.W.look2.C2, {...}); dbg.W.look2.apply()`.

**How to reuse.** `stored()` and `reads()` give any room a light that falls off from its windows without one more real light: give the box, the windows and the lamps as for `inside2()`. `wetGlass()` takes a list of panes. `atlas()` with `onWall()` / `lay()` puts paper on walls and tables.

**Traps**
- People keep their materials from place to place. The uniforms of the stored light are one object for ever (`U`), and on leaving they are set so that the extra code does nothing.
- The glass of a window mirrors every lamp that has it in its cone as a white star: a point lamp anywhere in the room, and the lamp of the side window in the big window. Lamps that stand for a window are spots in the plane of their wall, aimed away from the other windows, without falling off (`decay` 0). Wet slate did the same with the sky light (a white bar in the window upstairs): slate, brass and paint are duller here.
- Two lights cast shadows in each room, so the near shadows of `look2-world.js` are off here (it says so in the console).
- The picture adapts its brightness by itself (`amt` in `LOOKS`): more light on everything changes little; what counts is the balance between the soft light, the lamps and `key` of the row in `look2-post.js`.
- People do not read the stored light for sure (their materials are made elsewhere). So the soft light itself is set for a person in the room, and the shader only makes it stronger out of doors. The other way round (a strong sky, made weaker in the room) gave white faces.

**Numbers** (software drawing, 1280 x 720, High): old 144 to 201 draw calls and 325 to 382 thousand triangles; new 174 to 221 draw calls and 718 to 881 thousand triangles.

**Tested** (rented machine, software drawing)
- Switch off, eight cameras, next to the common branch before this work: the same draw calls and triangles at every camera. Real keys (`london-keys.js`, `mash` and `plain` with a girl) come to the same end card with the old look.
- The robot (`tools/quick/film.js london`) plays the chapter to the end card with the new look: every line in its order.
- Real keys, badly (`tools/quick/london-keys.js PORT look=new mash`): W held down, turned at every new thing (bins, garden door, shelves, shoes, airer, fridge, table, bag on the chair; upstairs every corner, the bed, the desk), a key four times a second. It comes to the end card, no page error, never outside the rooms, never stuck. The same with a girl (`HERO=g00`, mode `plain`).
- The plain address `/limoges/#london` without `?test`, phone upright, phone wide and laptop: the title draws with the place behind it, no page error. After "Start" the picture is black at first; that is the cupboard of the story.
- One picture each on Low and Very low: the light keeps its direction.
- The close pictures of Mum ("How was France?", "Toast!") were looked at.

**Not tested:** by hand; on a real phone or with touch; with a controller; on a real graphics card; sound; other skins and styles of the hero; the place in motion (only stills were looked at, so the running drops and the falling rain were never seen moving).

**Open**
- The light was set in a hurry after the first pass was sent back: four stills next to the old picture, not more. It is close to the old brightness minus a little; whether it still has enough shape (a darker side to things) is for the author's eye. `C2` has all numbers.
- Mum's face from close is lit warm from the room side by the small lamp of the story (`key`); it shines a little on her forehead. Her face itself is the work of the builder of the faces.
- The terrace behind the gardens is built from plain boxes: no gutters, no window sills from close. From the windows it holds; nobody can walk there.
- The room upstairs got fewer things than the kitchen: no clothes on the chair, nothing on the bed.
- Through the side window one sees the neighbour's wall and the bins only; no street is seen from any window, so there is no London street in this place.

## Helper report: enemy cars in the Tokyo race (1 January 2027)

A proposal, built, the author has not played it. The author: "in tokyo race we were supposed to add car ennemies crashes and all".
- **The rule kept:** `TUNE` and the hero's part of `tick` in `tokyo/drive.js` are not touched. A hit pushes the hero as before (`bump`); a wreck only pushes him sideways, it never stops him.
- **Attacks** (`plot` in `drive.js`): one black car at a time, never two. It comes up beside the hero, then the warning for 0.7 s (it swings out, its lights flash, a horn, a mark `!` on that side of the screen), then it rams from the side and lets go. Every third attack is a car that gets in front, flashes and brakes. The first attack comes after 7 s, the next ones 6 to 8.5 s after the last; when the hero is late (`LATE`) they wait longer and nobody brakes in front. No attack while he stands or crawls.
- **Crashes** (`crash`, `wreck`): a car that rams and misses (brake at the warning and it flies past), or that the hero pushes into the wall or into traffic, or that was hit four times, spins, throws sparks and smoke, loses two parts, slides to the side and stops there. The door on the road side opens, the driver (helmet, overalls) climbs out, walks to the wall and shakes a fist. Traffic changes lane before a wreck. When the hero is 110 m further, another driver of Voss joins from behind, so there are always three in the end.
- **Damage before:** a black car that was hit smokes (`dmg` 1) and its rear bumper hangs (`dmg` 2). A traffic car that is hit hard gives a burst of sparks. The hero's own car: after six hits a thin wisp of steam from the nose, looks only.
- **Files:** `tokyo/drive.js` (rules), `tokyo/wreck.js` (new: parts, door, driver, smoke), `tokyo/main.js` (new lines: the events `warn`, `foeHit`, `foeCrash`, `knock`, a blink of slow motion and a shake at a crash), `tools/quick/racecars.js` (new robot). Only `tokyo/main.js` uses `drive.js`; the story (`race()` in `limoges/main.js`) shows the same page, so it has the same cars. No new words, no new voices; the pieces are a fixed small number (per black car: two parts, a door, a bumper, a driver).
- **Tested** (rented machine, software drawing, the robot steers with assist on; the numbers change a little from run to run because a hit has chance in it): finish time before → after, of 100 s: plain 85.1 → 82.5 to 88.1 (five runs), with slides 85.0 → 78.9 to 87.1, braking at every warning 86.4 → 90.9 to 92.0. A robot that drives into everything: late before (at 3127 m of 3476), after late or just in time (90.4 s). One that stands still for 20 s in the middle: late before and after, at about the same place; nobody attacks a standing car. No broken numbers, the hero is never turned around, the slowest moment is the same as before. Won: the ending comes as before, on the plain page ("Drive again") and on the story page ("Go on"). Too late: "Too late" as before.
- **How to test:** `node tools/quick/racecars.js plain` (or `good`, `dodge`, `hit`, `still`); with `warn,crash,rest 960 540` it takes pictures. It prints what the black cars did.
- **Open:** the old tools `tools/robot.js` and `tools/win.js` do not fit any more (W steers left since the assist exists, and the road is longer): use `racecars.js`. The driver was made of plain boxes (repaired, see "Helper report: the small repairs"); the open door is black on black from behind. The real loop with real keys at the plain address was run only for the first 13 s of the race (software drawing is slow on the rented machine), steered badly, through the first attack, no errors. **Not tested:** a whole race in the real loop, a phone, and a person playing. How often they attack (`cool` in `plot`) and how easily a push counts (`sideV > 4` in `bump`) are first guesses.

## Helper report: the small repairs (1 January 2027)

**Built. The author has not played it.** Repairs 4 to 9 are only in the new look; with the old look (key L) nothing changes there. No story, word, voice or difficulty changed, and no hero is touched.

1. **Tab** (`main.js`, two new lines before `window.dbg`): while one plays, Tab is swallowed, so the focus never lands on a hidden or faded button that the next Enter presses. In the menu, on the title, the end card, the pause page, the case file, the console and the chooser it works as always. Old code: the chapter began again 11 times in 40 s of Tab, Enter and Space; now never.
2. **Phone, the chooser** (`hero.js`, where it closes): the fading buttons let touches through at once. Old code: all 11 buttons still caught a touch 60 and 250 ms after "This is me".
3. **Tokyo, the driver of a wrecked car** (`tokyo/wreck.js`; one new export line in `cars.js`, one changed call in `main.js`): the man of the pavement crowd in dark clothes, without the umbrella, drawn with the shader of the crowd. He rises beside the door, walks to the wall, turns to the player and shakes a fist. Same places and times; while he walks he looks where he walks. Driving, `TUNE` and the length of the race are not touched.
4. **The old man's pale head** (`people2.js`: `oldKnee`, `oldRoom` in `F`; body `p5`, so Papi too): a ceiling for all the light on his skin and hair, also for the stored light of the place. It is better, not perfect: in full sun he is still the brightest thing in the street.
5. **Short hair** (`hair2.js`: `shine`, `knee`, `room` in `H2`; `people2.js`): a body without cut-out hair cards takes .30 of the band of light and of the lift in the shade. Dad is brown now, not blond. The wisps share one material and keep their full shine. The hero has a hood or a hat and gets none of this; the hero grown up is left out by name.
6. **The city that waits** (`wish2.js`, `groups2`: `keep`, `things`): in the morning the two at the ladder, the first waiter and the first at the door stay with their things; everybody who walks goes round the ladder, the table, the chair, the door and the stands. A robot that plays the chapter counted walking robots inside the ladder: 43 moments before, 0 after.
7. **China** (`china2.js`, `MID = -.85`): the pounder and the clay vats stand .85 m further west; holding forward alone from the cold oven now reaches the lane.
8. **The cell** (`cell2.js`, `C2.face`): one small warm light without a shadow in front of the officer at the desk. The black floor at Very low: looked at once (390 x 700, level 3); it was not black, the fault could not be repeated.
9. **London** (`london2.js`): one number, `vol` 1.0 to 1.5: the stored light shapes the kitchen more (`skyK`, the lamp and `nook` were tried first and changed almost nothing).
10. **Beaubreuil, the court in the shade: not done.** Tried `amb` (no change to see), `shadeC` and the `lift` of the grade: none lifts the shade of the trees on the court without making the whole quarter milky, and the row is shared with `last` and `after`. It needs the light of the place itself.
- **Found on the way** (`look2-post.js`, one condition and a comment): a picture drawn while a place was still being built failed and switched the new look off for good. Seen when the walk with Papi was opened after another place; the old code had it too.
- **Test:** `node tools/quick/repairs-keys.js PORT tab PLACE`, `... touch`, `... china`: real keys and real touches, it prints ok or FAULT. **Not tested:** by hand, on a real phone, on a real graphics card, with a controller; a whole race with the new driver in the real loop (the race robot that drives into everything ran its 100 s with two wrecks and no error, too late as before).

## Playtest list, 2 Jan 2027 (docs/PLAYTEST-TODO.md)
All 27 points were worked on; each point carries its own note there. Point 1 (grey screen) is only partly done.
Built as proposals that the author has not seen: 6 (the trick in the door), 10, 15 (waterfall and the shore with the statue),
16 (Sarah's gold), 19 (recipes from La Reunion).
- Falls: `Fight.way()` in `fight.js` picks back, side or face from the blow and the room; `p.fallOff` carries it to `lay` and `sprawl` in `fighter.js`.
  Friendly bouts still end with a bow. Seen with staged blows only.
- The shore at the end of the river is a small set of its own, built and removed inside `rapids.js`.
Not tested: real keys and phone, new voices by ear, clothes while fighting or running.
