# Starfall: Spear Lands

A 3D sci-fi action game in the browser. Wake an Ancient starship AI, fly between six planets, find the
five Star Keys and stop Admiral Kael Voss and the Void Syndicate. Fight with spears, blades, hammers and
guns, use gadgets, grab your enemies' weapons, race around in a hover-kart and win bonuses from ❓ boxes.

## Play

Open `index.html` in Chrome, Firefox, Edge or Safari. No install or build step is needed
(Three.js is bundled in `vendor/`). Progress is saved in the browser automatically, and saves from older versions keep working.
This is v0.9. Older versions are kept in `versions/` (v0.1 to v0.8); later ones are git tags.

## New in v0.9

- **Opening**: a living title scene, a short film and a first fight at dawn that teaches attack, dodge and counter while you play.
- **Combat**: three-hit combos with a spinning finisher, enemy wind-ups you can see and hear, perfect dodges that slow time and
  charge a counter, deflected shots, staggers, machines that break apart, and hit-stop, camera and recorded sounds to match.
- **Weapons are held**: fingers close round every handle and both arms follow long weapons (spears, axes, hammers, rifles).
- **Worlds**: every planet has its own light, sky, colour grade, mountains and one giant landmark on the horizon, shown as you land.
- **Bosses** get an entrance, readable attacks and a second, angrier half. The Scrap Titan is a new machine.
- **Camera**: closer and lower, behind the hero. The old high view is still there (C).
- New starship, capes that move, lava, HUD and typography.

## Controls

Keys are read by their **position**, so they work the same on QWERTY, AZERTY (ZQSD) and other layouts.
The help line at the bottom of the screen shows the letters of your own keyboard.

| Action | Key (QWERTY position) |
| --- | --- |
| Move | W/S walk forward/back, **A/D turn on the spot** (every camera). Pause menu → Steering switches A/D to moving sideways |
| Aim | **Mouse**: the hero faces the cursor, a crosshair shows where shots go |
| Attack | **Left click** or Space (hold to keep attacking) |
| Dash | Shift. Just before a blow lands it is a **perfect dodge**: time slows and your next hit is a counter |
| Interact (talk, shop, ship, kart, pylons) | E |
| Pick a weapon from the hotbar | 1-9, or Q to cycle |
| Arsenal (choose hotbar weapons, see where to get more) | Tab |
| Journal (the story so far, what to do now, side quests) | J |
| Gadget / switch gadget | F / T |
| Grab an enemy's weapon / throw it | G |
| Medkit | H |
| Camera: change / rotate / zoom | C / Z, X or right-drag / mouse wheel |
| Mute | M (music, camera follow on/off and graphics Beautiful/Fast in the pause menu) |
| Pause / play | Esc, P, or the **⏸ Pause / ▶ Play** button at the bottom left |

**In the kart:** W/S drive, A/D steer, hold Shift while turning to drift (release for a turbo),
Space throws shells, E gets out.

## Features

- **Story**: six chapters on six planets (Haven, Glacius, Verdant, Kesh, Nocturne, Pyra), with characters,
  dialogue, objectives (talk, explore, collect, activate pylons, bosses), seven boss fights and side quests.
  A cyan beacon and arrow always point to your next objective, and the **Journal** (J) tells the story so far,
  where to go and how to do the current objective, and lets you replay conversations.
- **Travel**: repair the starship Lumen, then use its star map to fly between planets. The trip is a short flight at the
  controls of the ship: steer through an asteroid field, fly through gold stardust rings for credits, Shift to boost, Enter to skip.
- **Weapons**: 27 weapons in 6 classes (spears, blades, twin blades, axes, hammers, guns) plus 5 gadgets.
  The **Arsenal** lists everything you don't own and where to get it; "Show me" puts a gold marker on
  the way to the right terminal, even on another planet.
- **Grab weapons**: press G next to an armed enemy to disarm them. It always works on enemies below half
  health, stunned, frozen in time or facing away. Their weapon hits their own kind 50% harder, wears out
  after a number of hits, and G throws it for a big final hit. Armed enemies sometimes drop their weapon.
- **Bonus boxes** ❓ in every sector spin a roulette: Time Freeze (everything stops but you), Overdrive
  (double damage), Star Power (invincible, touching enemies hurts them), Credit Magnet, Full Repair, or a kart.
- **Kart mode**: drive a hover-kart from any outpost garage (or win one), ram enemies, drift for turbos and
  throw green (bouncing) and red (homing) shells. Boxes give shells while you drive.
- **Lakes**: wade in at the shore, swim in deep water (no attacks), and watch your air under water.
- **Sectors**: defeat enough enemies to secure a sector, unlock its terminal and earn credits over time.
  Thieves steal credits and weapons; Syndicate warlords raid your sectors.
- **Aiming**: guns only help a tiny bit with aiming. Shots spread when you move or hold the trigger, and enemies
  zigzag towards you, so you have to aim. Without a mouse, you aim where you face.
- **Realistic people**: the hero, townsfolk and human enemies are real rigged 3D bodies (man, woman, armoured
  trooper) moved by motion-captured animations: walking, jogging, sprinting, sword swings, aiming and shooting,
  swimming, driving, talking and falling when they die. Skin tones, hair (fitted to the head), beards and clothes
  colours follow your avatar. Creatures and robots keep their own models.
- **Photo scenery**: photo-scanned ground (with relief), stone, bark and metal, scanned rocks, barrels, crates
  and ferns, and trees and bushes made of leaf cards.
- **Graphics**: realistic lighting (sky reflections, film tone mapping, long sun shadows), a sky with clouds,
  sculpted rocks, trees and stone with surface detail, detailed characters, glowing neon (bloom),
  the map's edge rolls up into hills with a natural line of trees and rocks, textured ground, grass that sways in the wind and bends around you, reflective water. "Fast" mode in the pause menu turns the extras off; the game switches by itself if it runs slowly.
- **Avatar**: man or woman, 12 skin tones from very light to very dark, hair, beards, headgear, suits
  (the armoured suit is the trooper body) and neon trims.
- **Day and night**, weather per sector, recorded and synthesised sounds, and music composed on the fly for every sector theme,
  with special tracks for boss fights and the kart.

## Code layout

| File | Purpose |
| --- | --- |
| `js/data.js` | Balance data: planets, sectors, weapons, gadgets, enemies, themes |
| `js/story.js` | Characters, NPCs, main quest, side quests and the quest engine |
| `js/models.js` | 3D models built from primitives: creatures, weapons, ship, kart, scenery, leaf-card trees |
| `js/humans.js` | Realistic people: loads the bodies, moves the animation library onto each skeleton, skin and clothes colours, hair, sockets for hats and weapons |
| `js/grip.js` | Hands on weapons: closed fists, two-bone arm IK, spear and gun poses |
| `js/look.js` | The look of each planet: light, sky, fog, colour grade, mountains, landmarks |
| `js/feel.js` | Combat feel: combos, wind-ups, perfect dodge, stagger, hit effects, boss attacks |
| `js/cine.js` | Title scene, opening film, first fight, boss entrances, arrivals |
| `js/scenery.js` | Photo ground, photo stone/bark/metal, scanned rocks, barrels, crates and ferns |
| `assets/` | 3D bodies, animations, scans and photos packed as scripts (`CREDITS.md` lists sources and licences) |
| `tools/` | `pack.js` packs files into `assets/*.js`; `strip.js`, `compact.js`, `classic.js` prepared the assets and loaders |
| `js/render3d.js` | Three.js scene, sky, lakes, camera, effects and the 2D overlay |
| `js/gfx.js` | Bloom, tone mapping, sky reflections, ground textures, grass, water, graphics quality |
| `js/aim.js` | Mouse aiming, crosshair, shot spread |
| `js/flight.js` | The space flight between planets |
| `js/game.js` | Simulation: input, planets, combat, AI, bosses, thieves, raids, swimming |
| `js/bonus.js` | Bonus boxes, roulette and timed bonuses |
| `js/kart.js` | Kart driving, drifting and shells |
| `js/grab.js` | Grabbing and throwing enemy weapons |
| `js/audio.js` | Sound effects (recorded in `assets/sounds.js`, and synthesised) and the music sequencer |
| `js/ui.js` | HUD, hotbar, arsenal, dialogue, star map, shop and modals |
| `js/avatar.js` | Avatar creation screen |
| `js/save.js` | localStorage save/load |
| `js/main.js` | Menu flow and boot |
