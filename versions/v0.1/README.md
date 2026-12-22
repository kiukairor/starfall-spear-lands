# Spear Lands

A top-down browser game: create your hero, fight with a spear, conquer lands, unlock shops and collect better spears.

## Play

Open `index.html` in Chrome, Firefox, Edge or Safari. No install or build step needed.
Progress is saved in the browser automatically (every 15 s, on conquest, on purchase and when closing the tab).

## Controls

| Action | Key |
| --- | --- |
| Move | WASD / arrow keys |
| Aim | Mouse |
| Attack (spear thrust) | Left click (hold to keep attacking) |
| Dash (invulnerable) | Space / Shift |
| Switch weapon | Q, or 1-9 |
| Drink potion | H |
| Open shop | E (stand next to a shop) |
| Pause | Esc |

## How it works (v0.1)

- **Avatar**: choose a name, skin, hair style, hair colour and outfit colour. Your outfit colour is also the colour of your flags on conquered lands.
- **World**: a 3×3 map. Your Homestead (safe, with the Village Smith) is in the middle. The 8 lands around it go from Tier 1 to Tier 5.
- **Conquest**: kill enough enemies in a land (6 + 4 × tier) to conquer it. You get bonus gold, the land becomes safe, you heal while standing in it, and its **shop unlocks for free**.
- **Money**: enemies drop gold. Every owned land also pays passive income every 10 s.
- **Weapons**: 10 spears (Iron Spear, Swift Lance, Long Pike, Trident, Halberd, Bone Spear, Frost Spear, Flame Spear, Dragon Lance...). You get them by:
  - buying them in shops (each conquered land's shop sells a different spear),
  - random drops from enemies (better ones in harder lands),
  - kill milestones (10, 25, 50, 100... kills drop a new weapon).
- **Death**: you lose 25% of your gold and respawn at the Homestead. Lands and weapons are kept.

## Code layout

| File | Purpose |
| --- | --- |
| `js/data.js` | All balance data: weapons, enemies, zones, economy. Tweak numbers here. |
| `js/draw.js` | Canvas drawing for avatar, spears, enemies, scenery, shops |
| `js/avatar.js` | Avatar creation screen |
| `js/game.js` | Game loop, input, combat, AI, spawning, conquest, rendering |
| `js/ui.js` | HUD, shop, toasts, banners, modals, minimap |
| `js/save.js` | localStorage save/load |
| `js/main.js` | Menu flow and boot |

## Backlog ideas for the next iterations

- [ ] Boss fight to finish conquering each land
- [ ] Sound effects and music
- [ ] Spear upgrades (level up a spear you already own)
- [ ] Special attacks (charged throw, spin attack)
- [ ] Armor and shields as equipment slots
- [ ] More avatar options (face, accessories, starting class)
- [ ] Enemies trying to win back your lands (raids)
- [ ] Obstacles that block movement (trees, rocks, walls)
- [ ] Mobile / touch controls and gamepad support
- [ ] Online leaderboard
