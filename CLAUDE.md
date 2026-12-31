# Starfall: read this first

**The game has a new direction, decided by the author.** Modern, realistic, like a film of today. A normal teenager from London, eleven parallel Earths, real places. It replaces the farmer, the spear and the old painted, ancient look of v0.28.

**Begin with the handover of 31 December 2026. It says where the game is, what comes next, and why the old style must not come back:**

@docs/START-HERE.md

If you worked on this game before, **your notes, summaries and memory of the old look and story are out of date.** These two pages win over your notes, and over every other page and every comment in the code:

@docs/ART-DIRECTION.md

@docs/NEW-STORY.md

Where the work stands, what was decided, known problems and lessons:

@docs/HANDOFF.md

## Before you touch a picture

1. Open the four reference pictures: `docs/pictures/look-samurai-1.jpg`, `look-samurai-2.jpg`, `look-tokyo-1.jpg`, `look-tokyo-2.jpg`. Really look at them.
2. Run the game: `python3 -m http.server` in `look-tests`, then `/limoges/` (the whole story, menu "Places"), and the two first samples `/duel/` and `/tokyo/`.
3. Every new or changed place is put side by side with these pictures. If it does not look like the same film, it is not done.

`/duel/` and `/tokyo/` are the first samples of the look, approved by the author. **The game itself is `look-tests/limoges/`:** the whole story can be played there. The page in the root (`index.html`, `js/`) is still the old v0.28: do not build there.

## Old and new

| Where | What it is now |
|---|---|
| `docs/NEW-STORY.md`, `docs/ART-DIRECTION.md`, `look-tests/` | **The direction. Follow these** |
| `docs/STORY.md`, `docs/ABOUT.md`, `README.md`, pictures of the old worlds | v0.28, the last game of the old direction. History, not a guide |
| `js/paint.js` and the watercolour, old paint, wet ink and engraving effects | The old look. Do not use them in new places, do not extend them |
| The engine, fights, driving, voices, the Lumen, today's Limoges, the toy world, creatures, football, kart races | Kept. Reuse them, in the new look |

## How we work

- The name is **Starfall**. "Spear Lands" goes away.
- The laptop comes first, the phone second.
- One place at a time. Show pictures, wait for the author's yes, then go on.
- **A preview every 2 hours of work**, finished or not: a small private page the author can open and judge for look and feel. One page per place, updated at the same link. Say what is new and what to judge. More work may already be done behind it; the author can still change the direction.
- Do not bring an old look back, and do not mix the two in one place. If a rule stops you, ask the author.
- More than one agent works here. Each works on its own branch, pulls before starting, and never force-pushes a branch of someone else. **Start from `wouahhh`**: since 31 December 2026 it holds everything of the new direction (`claude/new-story` was merged into it). Merge into `wouahhh` only when the author says yes.
- Keep `docs/NEW-STORY.md`, `docs/ART-DIRECTION.md` and `docs/HANDOFF.md` true: when the author decides something new, write it there in the same commit.
