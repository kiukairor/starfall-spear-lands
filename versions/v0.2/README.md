# Spear Lands

A 3D browser game: create your hero, fight with a spear, conquer 15 themed lands, unlock their shops,
and defend everything you gain from thieves and rival warlords, by day and by night.

## Play

Open `index.html` in Chrome, Firefox, Edge or Safari. No install or build step needed
(Three.js is bundled in `vendor/`). Progress is saved in the browser automatically.

## Controls

| Action | Key |
| --- | --- |
| Move | WASD / arrow keys (relative to the camera) |
| Attack (spear thrust) | **Space** (hold to keep attacking, with auto-aim on enemies in front) |
| Dash (invulnerable) | Shift |
| Change camera | C: Angled → Top-down → Behind the shoulder |
| Rotate camera | Z / X, or drag with the mouse |
| Zoom | Mouse wheel |
| Switch weapon | Q, or 1-9 |
| Drink potion | H |
| Open shop | E (stand next to a shop) |
| Pause | Esc |

In **behind-the-shoulder** view, A/D turn your hero and W/S walk forward/back.

## How it works (v0.2)

- **Avatar**: name, skin, body type, hair style and colour, eyes, beard, headgear, shirt, trousers and cape, with a rotatable 3D preview.
- **World**: a 4×4 island. The Homestead is safe, and around it are 15 lands from Tier 1 to Tier 6: meadow, forest, goblin camp,
  mushroom grove, pirate coast, bandit hideout, snowy peaks, swamp, jungle, desert, frozen lake, graveyard, knights' castle,
  fire mountain and dragon peak. Each land has its own scenery and weather (snow, embers, spores, leaves, sand), and hazards:
  lava burns you, water slows you.
- **Conquest**: kill 6 + 3 × tier enemies in a land to conquer it. Its shop unlocks for free, you heal there, and it pays income.
- **Day / night**: a 4-minute cycle. At night, zombies, ghosts, bats, werewolves, vampires and shadow thieves come out.
  They are tougher but drop 50% more gold, and they burn away at dawn. Your hero carries a lantern.
- **Thieves**:
  - Bandits, pirates and shadow thieves steal gold when they hit you and run. Kill them before they escape to get it back.
    The **Iron Purse** (Black Market) halves what they steal.
  - The **Master Thief** steals one of your spears and hides in their land (🗡 on the minimap). Hunt them down to recover it.
- **Raids**: rival warlords attack your lands every few minutes. Kill the warlord within 60 s or you lose the land and its shop.
- **Weapons**: 17 spears with effects (wide hits, poison, burn, slow, stun, lifesteal, day/night bonuses). You get them from shops,
  random drops, and kill milestones.
- **Death**: you lose 25% of your gold and respawn at the Homestead.

## Code layout

| File | Purpose |
| --- | --- |
| `js/data.js` | All balance data: weapons, enemies, themes, zones, economy, day/night, raids |
| `js/models.js` | 3D models from primitives: humanoids, animals, spears, shops, scenery |
| `js/render3d.js` | Three.js scene, lighting, day/night sky, weather, cameras, effects, overlay labels |
| `js/game.js` | Simulation: input, combat, AI, thieves, raids, spawning, conquest |
| `js/avatar.js` | Avatar creation screen with 3D preview |
| `js/ui.js` | HUD, minimap, shop, toasts, banners, modals |
| `js/save.js` | localStorage save/load (v0.1 saves still load) |
| `js/main.js` | Menu flow and boot |

## Backlog ideas

- [ ] Boss fight to finish conquering each land
- [ ] Sound effects and music
- [ ] Spear upgrades and special attacks (charged throw, spin)
- [ ] Armor and shields as equipment
- [ ] Hire guards to defend your lands from raids
- [ ] Gamepad and touch controls
- [ ] Performance: merge character meshes for low-end laptops
