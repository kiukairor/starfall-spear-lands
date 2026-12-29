# Tools for the look tests

They drive the two scenes with a browser that has no screen, and save pictures. They need Node and Playwright (`npm i playwright`, then `npx playwright install chromium`).

Start a server in `look-tests` first: `python3 -m http.server 8124`. Pictures go to the system's temp folder, or to `OUT=some/folder`. Use `BASE=http://...` for another address.

| Command | What it does |
|---|---|
| `node laps.mjs` | Five ways of driving, without pictures, in a few seconds: who finishes, how fast, walls, crashes |
| `node robot.js good 180,620,1900 960 540` | A robot drives Tokyo; pictures at these metres. `-3` means 3 seconds into the ending. Drivers: `good`, `plain`, `none`, `wall` |
| `node win.js`, `node lose.js` | Win, lose and play again, in every order |
| `PG=tokyo node levels.js 0,1,2,3` | The four picture levels: brightness, black parts, errors (`PG=duel` for the duel) |
| `node play-tokyo.js desk` or `touch` | Real keys or real taps; reports errors and requests to other sites |
| `node play-duel.js desk` or `touch` | The same for the duel |
| `node play-limoges.js walk street` (or `hall`, `station`, `republique`, `beaubreuil`) | A robot walks and runs to the goal, then goes wildly into everything |
| `node play-limoges.js places`, `desk hall`, `touch station` | Changes places again and again; real keys; real taps |
| `node walls-limoges.js street hall ...` | Runs into everything one can reach and looks with rays if anything was crossed; also draws the map of the place. `OFF=1` switches the walls off, to see that the test works |
| `node museum-limoges.js play` | Plays the first story: cup, voice, door, five questions, fall |
| `node museum-limoges.js leave` | Leaves in the middle of the story, again and again |
| `node china-limoges.js play` / `river` / `fail` / `fail fight` | Plays China: hides from the guards, carries the cup, fights, sails; or drops it, gets caught, loses, leaves |
| `node testing-limoges.js` | Testing mode: goes through China and the school without having to win, and lists lines without a voice |
| `node voices-limoges.js` | Listens if the voices are heard and if the mouths follow |
| `node weapons-limoges.js china school` | Measures if a weapon enters the body of its owner |
| `node tokyo-limoges.js case` / `case aria` / `race` | Plays Tokyo: the garage, all clues, the case file; with `aria` you always believe her; `race` goes into the race and out again |
| `node tower-limoges.js` / `fight` / `roof` | Climbs the tower to the flight; with `fight` the robot really fights |
| `node camera-limoges.js republique` | Only walking keys: the camera must come behind the hero by itself; V shows the place from above |
| `node --experimental-default-type=module pocket-test.mjs` | A robot plays the little console game: every level must be possible |
| `node tower-limoges.js ship` | The cabin of the Lumen, the console, the gold |
| `node pad-limoges.js` | A pretended controller and a trackpad: camera, walking, fights, pause |
| `python3 make/voices.py MODEL` | Records new or changed lines |
| `python3 make/hear.py WHISPER` | A speech recogniser listens to every line and shows which ones it did not understand |
| `node japan-limoges.js nagasaki` / `school` / `school lose` | Plays Japan: the gold, the training, all fights, the key, the gate |
| `node home-limoges.js` | Walks to the grandparents' door, goes in, rests, goes out |
| `PG=limoges AT=hall node levels.js 0,1,2,3` | Picture levels in one place |
| `PG=duel node look.js '[{"n":"a","js":"run(1.5)"}]' 1280 720` | Any picture you want. With `?test` the page has `window.dbg` (called `D` here) |

These run without a graphics card, so they say nothing about real speed or sound. Test those on a real computer.

`make/` holds the pages that made `tokyo/data/cars.json`, `people.json`, `signs.webp`, `screens.webp` and the bodies of the duel. To run them again you must put the sources beside them (`three/`, `npm/`, `car/CarConcept.glb`, `game/*.glb`, unpacked from `assets/`) and serve that folder on port 8123. They are kept mainly to show how it was done.
