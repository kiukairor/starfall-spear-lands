# Quick tests

These are the tools that were used every day for the chapters in `limoges/`. They need Node and Playwright (see `../README.md`). Start a server in `look-tests` first: `python3 -m http.server 8124`. Pictures are saved next to the scripts: do not commit them.

| Command | What it does |
|---|---|
| `FAST=1 TALK=1 MAX=80000 node film.js PLACE pre 8 12` | The robot plays a place from its beginning to the next place, prints every line and every error, and takes up to 12 pictures, one every 8 seconds of play (`PICK=1,2,3` gives the answers) |
| `node vw.js PLACE pre "[[x,y,z, tx,ty,tz, fov],...]"` | Free views of a place |
| `node openall.js PLACE PLACE` | Opens places (at most three) and counts errors and broken bones |
| `node heroall.js HERO PREFIX PLACE PLACE` | The same with a chosen hero (`g00` = girl, skin 0, style 0; `b40` = boy, darkest skin; `-` = nobody has chosen), and one small picture of the hero in each place |
| `node heroview.js PLACE HERO PREFIX [who]` | Two pictures of the hero (or of `tonton`) from the front, whole and close. `SIDE=1` adds one from the side |
| `node herochoose.js PREFIX` | The chooser "Who are you?" with real keys and the mouse, also badly. Four pictures, and what is kept in the browser. `SAME=1`: Enter at once, nothing must be stored |
| `node racevoice.js [HERO] [seconds]` | From the garage into the Tokyo race with real keys: which voice files are fetched, how many lines are really played, errors of the console. `HERO` `g10` = a girl, `-` = nobody has chosen. `HUD=1` prints what the race page shows |
| `node duels.js PLACE fight N` | Five simple players with human reaction times fight one fight N times each: who wins, how long, how many lives are left. After every change of `fight.js` |
| `node fightrun.js PLACE pre 0 1` | Plays to a fight and fights it |
| `node keys.js 8124 0 9` | La Réunion with real keys. The robot walks where the makers think; **this one walks where a player might walk, and it found the walls that the robot never found.** Copy the idea for other places |
| `node museum3.js good` | The museum from its first line to China, with real keys, for the machine of Voss (scene 3). Other players: `slow idle away bump mash far skip skip2 off` |
| `node goal-yanis.js late` | The goal game against Yanis in the village with a real E key: `mash` presses all the time, `late` waits for the best moment after every save, `near` shoots badly first. Says GOAL or NO GOAL |
| `node past-mafate.js wait` | Mafate, walking past the two of Voss with real keys: `wait` (waits for their backs), `now` (walks at once), `mid` (down the middle), `run`. Says PAST or CAUGHT; `TOP=1` takes the pictures from above |
| `node canoe.js 20` | The canoe with a player who sees everything a third of a second late |
| `node tourlaps.mjs [room ...]` | Drives the races of the toy world without pictures, in seconds, with three kinds of drivers: places, falls, whether somebody gets stuck |
| `node tourrace.js ROOM pre 50` | One whole race in the browser: every line, every error, what is thrown, whether music runs, and pictures |
| `python3 grid.py out.png 3 a.png b.png ...` | Many pictures on one sheet, to look at them at once |
| `LV=1 node look2-shot.js 8124 look=new street pre '["title","front"]' 960 540` | The look pilot (`look2.js`): the same cameras with `look=old` and `look=new`. `AB=bold,near,contact` adds the same picture with one part of the new look switched off |
| `node look2-key.js 8124` | The switch "Look: new / old" with a real key L and a real click: same place after the reload, nothing during a fight or in a text field |
| `node look2-motion.js 8124 street pre` | The new look in motion: blur while the camera turns, the hand-held sway, draw calls of eight pictures in a row at three picture levels (old and new), and walking from a pilot place into other places and back |
| `node look2-guard.js 8124 shader street pre` | Breaks one shader of the new look on purpose (`throw`: its drawing): the page must load again by itself with the old look. That is the guard for phones that cannot do the new look |

Run every new chapter with `film.js`, then look at the pictures from close: hands, feet, faces, what stands in front of the camera.
