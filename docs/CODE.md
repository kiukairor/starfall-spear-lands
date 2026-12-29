# How the code is laid out

The look has changed since v0.28: [the art direction](ART-DIRECTION.md) says what new places look like. `js/paint.js` belongs to the old look.

Plain JavaScript in one shared scope, loaded by `index.html` in order. No build step.

| File | Purpose |
| --- | --- |
| `js/data.js` | Balance data: planets, sectors, weapons, gadgets, enemies, themes |
| `js/layouts.js`, `js/world.js`, `js/explore.js` | The six maps; terrain, caves and scenery; views, stealth, enemy groups, places and map |
| `js/story.js` | Characters, NPCs, main quest, side quests and the quest engine |
| `js/models.js` | 3D models built from primitives: creatures, weapons, ship, kart, scenery, leaf-card trees |
| `js/humans.js` | Realistic people: loads the bodies, moves the animation library onto each skeleton, sockets for hats and weapons |
| `js/grip.js` | Hands on weapons: closed fists, two-bone arm IK, spear and gun poses |
| `js/look.js` | The look of each planet: light, sky, fog, colour grade, mountains, landmarks |
| `js/feel.js` | Combat feel: combos, wind-ups, perfect dodge, stagger, hit effects, boss attacks |
| `js/cine.js` | Title scene, opening film, first fight, boss entrances, arrivals |
| `js/scenery.js` | Photo ground, photo stone/bark/metal, scanned rocks, barrels, crates and ferns |
| `assets/` | 3D bodies, animations, scans and photos packed as scripts (`CREDITS.md` lists sources and licences) |
| `tools/` | `pack.js` packs files into `assets/*.js`; `strip.js`, `compact.js`, `classic.js` prepared the assets and loaders; `score/` builds and measures the music; `voices/` lists every spoken line and packs the recordings |
| `js/render3d.js` | Three.js scene, sky, lakes, camera, effects and the 2D overlay |
| `js/gfx.js` | Bloom, tone mapping, sky reflections, ground textures, grass, water, graphics quality |
| `js/aim.js` | Mouse aiming, crosshair, shot spread |
| `js/challenge.js` | The three difficulty settings and the curve over the planets |
| `js/harrow.js` | The walker over Haven: how it moves, its scenes, its wreck |
| `js/takeoff.js` | Take-off, and the cloud that joins ground and space |
| `js/flight.js`, `js/space.js` | Flying the ship; the space chapter: story, goals, rewards, the choice |
| `js/mastery.js` | Ripostes, breaking bosses, Echoes, the last fight |
| `js/arms.js`, `js/viewmodel.js` | Weapon models; hands and sleeves in first person |
| `js/outposts.js`, `js/surfaces.js` | Buildings of the settlements; photo-scanned surfaces |
| `js/nature.js` | The sound of each area |
| `js/game.js` | Simulation: input, planets, combat, AI, bosses, thieves, raids, swimming |
| `js/colossus.js` | the still figure of basalt by the lake: its body, its look, its ember |
| `js/starkey.js` | the five star keys: cut glass with a light inside, a worn gold ring, the room in their facets |
| `js/hall.js`, `js/hallbuild.js`, `js/halllight.js`, `js/hallwave.js` | Glacius: the Hall of Old Things: its plan and rules; the building; the light of three hundred lamps; the wave at the glass and what looks in |
| `js/breakin.js`, `js/lamplighters.js`, `js/watch.js` | The night in the Hall: its seven steps; the rounds, light and noise of the keepers; the spyglass, Oren's plan and the snowflakes |
| `js/lampbody.js`, `js/lampview.js` | The lamplighters' body; what one sees of the night: lamps, eyes in the dark, the case in the vault |
| `js/page.js`, `js/walk.js`, `js/hill.js` | The last hour: the folded page, the walk with Voss, the hill with forty lights |
| `js/handbody.js`, `js/filmhands.js` | Hands for close pictures: the model and its fingers; who holds what in which film |
| `js/glacius.js`, `js/icewave.js` | The lake that stands still, the great model of the worlds, the wave of ice |
| `js/anomaly.js`, `js/hens.js` | Things out of their time: who notices, the cracks, what they are good for; the hens |
| `js/folk.js` | The people: puts head, face, hair, beard, headgear and clothes of `assets/folk.js` together into one mesh with one material; skin, hair and cloth shading; moving mouths and eyelids; eyes that follow you. Bodies are painted from outside only and have a lining where one can look in (`folkOutside`); on Light they have fewer corners beyond 8 m and beyond 25 m (`folkAfar`, `folkSpeck`), and nobody there throws a shadow |
| `js/headgear.js` | Helmets, crown, space helmet and mask, and eight haircuts made from the modelled ones |
| `js/people.js` | One-piece people: builds, shared tools, and the armoured trooper |
| `js/talkcam.js` | The camera in conversations |
| `js/voice.js` | The voices: the spoken lines (`assets/voices*.js`): finds the recording of a line, plays it in the world, in the ship or over the radio, stops it with its scene, and tells the mouths how loud it is |
| `js/friends.js`, `js/dragon.js` | How the friends find, attack and beat enemies, the whistle, the net on a boss; Dracofour |
| `js/dracobody.js`, `js/zapbody.js` | Their bodies: fires, eyes, fur, age, soot |
| `js/crash.js`, `js/kiln.js`, `js/forge.js`, `js/ride.js` | The Pyra chapter: the fall and the wreck, the small dragon, the smith's forge, the ride home |
| `js/homecoming.js` | Haven after Pyra: the landing, the building night |
| `js/newship.js`, `js/newlumen.js` | The Lumen and her wreck: her shapes, glaze, glass and light lines, the cockpit with its pane; legs, canopy, engines, the pilot, breaking |
| `js/match.js`, `js/dive.js` | Football against the imps; the lakes, diving and what lies in them |
| `js/cars.js` | Where karts stand, what breaks them, and where the next one is |
| `js/buddy.js`, `js/evening.js`, `js/relics.js` | The fuse thief; dusk at Halfway Rock; what stands where the wrong tool is the right one |
| `js/hands.js` | The modelled first-person hands |
| `js/pack.js` | Joins the many parts of a building or a prop into one mesh, so the graphics card has less to do |
| `js/letters.js` | The six apple trees, their pages and the meeting on Haven |
| `js/portraits.js` | Photographs of the characters for the conversation window |
| `js/bonus.js` | What the box at the top says while you sit in something |
| `js/convoy.js`, `js/longroad.js`, `js/raiders.js`, `js/oldsmoke.js` | Kesh: the moving ground and the wagons; the steps of the story; carts, raiders and jars; Captain Raxa's truck |
| `js/roadpals.js`, `js/roadwind.js` | Kesh: the friends at road speed and the little map; smoke, dust and wind |
| `js/earth.js`, `js/earthplan.js`, `js/earthcity.js`, `js/earthlook.js` | Earth: the world and its places; the plan of the town as a short sheet; houses, ground and water made from it; wet stone, lamps, mirror and rain |
| `js/earthlink.js`, `js/earthload.js` | Earth: the names its parts share; its stone, models and people are fetched only when the ship sets course for it |
| `js/earthgare.js`, `js/earthstation.js`, `js/earthhotel.js`, `js/earthmason.js`, `js/earthmarks.js`, `js/earthpieces.js`, `js/earthviaduct.js`, `js/earthquarter.js` | Earth: station, city hall, cathedral, bridges and the other great things |
| `js/earthstreet.js`, `js/earththings.js`, `js/earthold.js`, `js/earthshade.js`, `js/earthgold.js`, `js/earthmood.js` | Earth: what stands and hangs in the streets, how it aged, shadows, the mended cracks, the mood of each quarter |
| `js/earthtale.js`, `js/earthwords.js`, `js/earthjobs.js`, `js/earthjobview.js`, `js/earthmap.js` | Earth: the chapter, every spoken line, the jobs on foot, the map |
| `js/wheels.js`, `js/jobs-wheels.js`, `js/wheelview.js`, `js/wheelbatch.js`, `js/carbodies.js`, `js/traffic.js`, `js/wardens.js` | Earth on wheels: what can be driven and how it feels, the jobs at a wheel, the drawing, the traffic, the wardens |
| `js/crowd.js`, `js/crowdview.js`, `js/passer.js`, `js/passerfar.js`, `js/named.js` | Earth: everybody on foot, near and far, and the people with a name |
| `js/inside.js` and the places in it | Earth: rooms and ways that have a scene of their own |
| `js/kesh.js`, `js/buggy.js`, `js/smokebody.js`, `js/wyrm.js` | The modelled cart, raiders, sail buggy, body of Old Smoke and Sand Wyrm (`assets/kesh.js`, `assets/buggy.js`, `assets/oldsmoke.js`, `assets/wyrm.js`) |
| `js/firstnight.js` | Kesh: the big brake, the first night, the well, and the convoy as it is afterwards |
| `js/drive.js`, `js/rides.js` | One handling core for everything you drive; the sail buggy and the wind-up kart |
| `js/race.js`, `js/tracks.js`, `js/tracks-kesh.js`, `js/tracks-rattle.js` | The race engine, its tracks as rows of data, and the skins that dress them |
| `js/rattle.js`, `js/toys.js`, `js/flat.js` | Rattle, the toy box: the room, the cup, the toys that race; the minute in which everything is flat |
| `js/speed.js` | Keeps the game smooth: watches the pictures per second and takes small steps up or down |
| `js/kart.js` | Kart driving, drifting and skip-stones |
| `js/grab.js` | Grabbing and throwing enemy weapons |
| `js/audio.js` | Sound effects (recorded in `assets/sounds.js`, and synthesised) and the synth music that stands in if the score cannot play |
| `js/scorebook.js`, `js/score.js` | The written music: one motif and its variations, and the orchestra that plays it in layers |
| `js/ui.js` | HUD, hotbar, arsenal, dialogue, star map, shop and modals |
| `js/avatar.js` | Avatar creation screen |
| `js/save.js` | localStorage save/load |
| `js/main.js` | Menu flow and boot |
| `js/chapter.js`, `js/paint.js` | R11: chapters that keep their own place in the save, tied hands; the last pass of the picture: old paint, wet ink, the engraving of Nocturne |
| `js/verdant.js`, `js/greenmore.js`, `js/greenend.js`, `js/flower.js` | Verdant: the five guardians, what else there is to find, the pot and the Queen, the landing |
| `js/greenfolk.js`, `js/line.js`, `js/greenmoss.js`, `js/greencub.js`, `js/greenqueen.js` and the `*body.js` files | The guardians and the Queen: how they move, how they follow you, their modelled bodies (`assets/green.js`, `assets/queen.js`) |
| `js/storm.js` | The storm over Verdant, its giant trees, its shafts of light, the lightning, and the morning after |
| `js/blight.js`, `js/blightfx.js` | The one fight of Verdant: its rules, and how it looks and sounds |
| `js/lantern.js`, `js/ghosts.js`, `js/case.js`, `js/ballroom.js`, `js/castle.js`, `js/moonrise.js`, `js/glass.js` | Nocturne: the lantern, those who are left, the case, the ball, the citadel, the first morning, the way there |
| `js/score11.js` | The music of Verdant and Nocturne, tied to what happens |
| `js/mood.js` | The light, sky, storm and mist of Haven, Glacius, Kesh and Pyra; the player's brightness |
| `js/placed.js` | Where every part stands and how it is turned, reckoned as three.js does it but with less work; stands directly behind three.js. `PLACED.off = true` in the console: the old way |
| `js/light.js` | "Light", the fourth level of graphics, for small old laptops |
| `js/giveback.js`, `js/nightstage.js` | Pictures of worlds you left go back to the graphics card; what need not be drawn on Nocturne |
| `js/guide.js` | What do I do now: the short line for every step, the lights on the ground, whoever waves to you |
| `js/leads.js`, `js/leadwords.js` | "Guide me": the card that says the one next thing, where it is and which key; help for whoever is stuck (Y: show me, do it for me). The words for every step, job, place inside and race. On in a new game, off in the pause menu |
| `js/captain.js`, `js/speedtest.js` | Captain's mode, and its speed test |
| `js/ending.js`, `js/gate.js` | The end of the story; the Void Gate |
| `js/wardrobe.js`, `js/cloth.js`, `js/kits.js`, `js/flora.js`, `js/greenwood.js`, `js/worldtrees.js` | Clothes, the cape, what people use, small plants, the trees |
| `js/street.js` with `assets/street.js` | Street clothes of the hero: tracksuit, hoodie, quilted jacket, cap, beanie, sneakers |
| `js/dress.js` | "Change clothes" in the pause menu, on the page of `js/avatar.js` |
| `js/hangout.js` | People on Earth in street clothes: four who stand about two by two, three among those who walk by |
| `js/today.js`, `js/todaywear.js`, `js/todayfar.js` | Earth, the people of today in the crowd: who they are (24 looks, `TODAY_LOOKS`), how many there are in which street, their bodies, their walk and their hands, the light of the lamps on them; their clothes; their shapes from afar |
| `js/stranded.js` | Earth, people of today with a name and the others who wait: where they stand before and after a hole closes, what they say and when, the bench at the football court |
| `js/ahead.js` | Asks the graphics chip early, one thing at a time, for what the last hour of the story needs, so that no picture waits for it; and the one queue of the title: clothes, heads, then the programs of the first minutes of the saved game |
| `js/townahead.js` | Asks the graphics chip for the dear programs of the town before there is a town: on the flight there, and at the title when the last game stands on Earth |
| `js/aheadlist.js` | The lists for it: which creatures and effects the first minutes of a saved game bring, per world and step of the story |
| `js/earthwake.js` | Earth wakes up during the film of the arrival: in the clouds one of everything is made, hidden, and its programs begin; in the dark at the end cars, wheels and passers-by are made a step per picture, and the door of the ship waits for them |
| `js/earthhome.js`, `assets/earthtoday.js`, `assets/earthshops.js` | The two looks of the town: new everywhere, old in ten places ("holes"); a job done closes one of them in four to five seconds (paint window by window, white lamps, shops, paint on the road). Which part a place belongs to, the shop fronts dealt out house by house, the colours of the lit rooms; nothing is saved |
| `js/earthedge.js` | The edges of the ten holes: islands of old cobbles, the thin line of gold that stays, the white posts round them, the town from above with its ten stains, the avenue that opens after the first one |
| `js/homebits.js`, `js/look-bits.js`, `assets/look-bits.js` | Open shops, stands of bicycles and charging cars in the old quarters: one table of places (`HBITS`), seen where the town is new |
| `js/ready.js` | The cover at the start and at every landing: a world is made a step per picture behind a cloud with its name and a bar; a watchdog if a driver never says that it is ready |

## Features

- **Story**: six chapters on six planets (Haven, Glacius, Verdant, Kesh, Nocturne, Pyra), with characters,
  dialogue, objectives (talk, explore, collect, activate pylons, bosses, and on Pyra a dragon to bring up), boss fights and side quests.
  A cyan beacon and arrow always point to your next objective, and the **Journal** (J) tells the story so far,
  where to go and how to do the current objective, and lets you replay conversations.
- **Travel**: repair the starship Lumen, then use its star map to fly between planets, at the controls of the ship: steer with
  the mouse or WASD, hold the button or Space to fire, E for missiles, Shift to boost. Enter twice skips a flight; the story goes on.
- **Weapons**: 27 weapons in 6 classes (spears, blades, twin blades, axes, hammers, guns) plus 5 gadgets.
  The **Arsenal** lists everything you don't own and where to get it; "Show me" puts a gold marker on
  the way to the right terminal, even on another planet.
- **Guide me**: a small card says the one next thing, where it is (metres and side) and which key. Whoever makes no way for
  a while is shown the place, and after three minutes the step can be done for them, never a talk and never a film. On in every
  new game; the pause menu switches it off, and then the game is as quiet as before.
- **Grab weapons**: press G next to an armed enemy to disarm them. It always works on enemies below half
  health, stunned, frozen in time or facing away. Their weapon hits their own kind 50% harder, wears out
  after a number of hits, and G throws it for a big final hit. Armed enemies sometimes drop their weapon.
- **Driving**: take a hover-kart wherever one is parked, or a sail buggy on Kesh. Ram enemies, hold Shift in a bend to slide
  and leave it with a push, throw skip-stones: grey ones bounce, warm ones find their target. F is the horn.
- **Friends**: Zapachou and Dracofour fight beside you by themselves; X sends them at what you look at.
- **Lakes**: wade in at the shore, swim in deep water (no attacks), hold Space to dive. Out of air you float up, unhurt.
- **Sectors**: find every place in a sector to secure it, unlock its terminal and earn credits over time.
  Thieves steal credits and weapons; Syndicate warlords raid your sectors.
- **Aiming**: guns only help a tiny bit with aiming. Shots spread when you move or hold the trigger, and enemies
  zigzag towards you, so you have to aim. Without a mouse, you aim where you face.
- **Realistic people**: the hero, townsfolk and human enemies are real rigged 3D bodies (man, woman, a heavy build, armoured
  trooper), each with an own face, moved by motion-captured animations: walking, jogging, sprinting, sword swings, aiming and shooting,
  swimming, driving, talking and falling when they die. Skin tones, hair (fitted to the head), beards and clothes
  colours follow your avatar. Creatures and robots keep their own models.
- **Photo scenery**: photo-scanned ground (with relief), stone, bark and metal, scanned rocks, barrels, crates
  and ferns, and trees and bushes made of leaf cards.
- **Graphics**: realistic lighting (sky reflections, film tone mapping, long sun shadows), a sky with clouds,
  sculpted rocks, trees and stone with surface detail, detailed characters, glowing neon (bloom),
  the map's edge rolls up into hills with a natural line of trees and rocks, textured ground, grass that sways in the wind and bends around you, reflective water. "Balanced", "Fast" and "Light" in the pause menu draw less; the game chooses by itself if it runs slowly, and never overrules your own choice.
- **Avatar**: man or woman, 12 skin tones from very light to very dark, hair, beards, headgear, suits
  (the armoured suit is the trooper body) and neon trims.
- **Day and night**, weather per sector, recorded and synthesised sounds, and an orchestral score on recorded instruments that follows the action,
  with special tracks for boss fights and the kart.
