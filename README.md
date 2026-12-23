# Elder Front

A real-time strategy game of the Cthulhu Mythos, played in a browser. Raise a stronghold, spread your corruption, wake your god.
Unofficial fan project. TypeScript and Three.js.

## Play
```
npm install
npm run dev
```
Then open the address it prints. PC with mouse and keyboard.

Every push to `main` publishes the game to https://eclipsegs27.github.io/Elder-Front/ once GitHub Pages is on (Settings > Pages > Source: GitHub Actions).

## What is in it
- Four factions: Great Cthulhu, Crawling Chaos, Black Goat, Yellow Sign. Each has 7 creatures, one of them a Great Old servant, 9 buildings, 6 Spellbooks, 12 pieces of Forbidden Lore, 3 Omens and its own way to build.
- Two maps: Drowned Harbour (2 players) and Black Coast (4 players). Duel, free-for-all, two sides, siege.
- Computer players at three levels.
- Not in it yet: online play, Graphics levels, saved matches.

## How the factions differ
- **Great Cthulhu**: the tide rises every two minutes and doubles what its Gates pay. Creatures gather unseen below, then surface together. Its Heart must go deeper before it can raise Pits and Altars.
- **Crawling Chaos**: buildings are carried out by pilgrims and unfold where they stand. Acolytes dig hidden cells into enemy Gates and steal their Power. A High Priest can rob an enemy Reliquary.
- **Black Goat**: Gates grow richer the longer they are held. Dens age, and every Den hatches the same brood at once. Its god costs two Acolytes.
- **Yellow Sign**: paid for every death it watches, and never heals. Three Acts replace building levels. The King must stand by a Gate for the rite.

## Fighting
- Creatures hurt each other at about a third of their full strength (`RULES.hurt`), so fights last. Wards, Omens and blows on cultists keep their full strength, and creatures break buildings more slowly (`RULES.brick`).
- **The first dream**: ten seconds in, everyone picks scouts, Acolytes or Power.
- **Coming back, or not**: with no Gate the Heart gives a little Power. With no Gate and no Acolyte (or no Heart) for a minute, a side is banished.
- **Running home (K)**: the army runs to the nearest Gate of its side, faster than it walks, and takes no orders until it is there. Shots hurt runners less, claws hurt them more. The Undead never run.
- **Finishers**: a big creature kills a weakened small one in its own hand-made way. It can be hurt while it does, and an order, a stun or a heavy blow makes it let go.
- **Standing orders**: a building can keep summoning one creature and send it somewhere. It waits when Power is low.

- **Dread**: gods, giants and many deaths frighten small creatures. A broken nerve hits half as hard. High Priests calm those near, and can kill an Acolyte (I) to steady everyone and make them strike faster.

## Lore, giants, Gates
- **Forbidden Lore (L)**: comes slowly, from Gates and from every death on both sides; a leader's kills teach less. Three branches of four secrets, and in each middle pair one closes the other. What is learned shows on the creatures.
- **Great Old servants**: Father Dagon, the Haunter of the Dark, the Gnoph-Keh, the Dweller of Hali. One at a time, from two Spellbooks.
- **Waking early (O)**: an Awakening can be ended from half time. The god rises weaker and may fall asleep for good every ten seconds; Doom wakes it further.
- **Gate posts (P)**: two levels of walls, sight and a little Power. Heal and summon there.
- **The land**: rich Gates, barricades to break, watching idols, fog banks.
- **Warnings**: an Awakening darkens the sky, rings a bell and raises a pillar over the Altar. A great Omen shows its mark for 3.5 seconds first.

Omens grow stronger with the Spellbooks of their line, and once more when the god wakes.

## Keys
WASD or the screen edge moves the camera. F attack-move, J stop, H hold, K run home, the wheel goes from one creature to the whole map, Shift-click a summon card to keep it coming, Q trick, Y power, E hide or walk, U upgrade, T surface, R awaken, G Spellbooks, L Lore, P Gate post, O wake early, I steady, 0 whole army, F1 to F3 Omens. The full list is in the game under How to play.

## Layout
| Where | What |
|---|---|
| `src/sim/data.ts` | Every number: creatures, buildings, Spellbooks, Omens, rules. Tune here. |
| `src/sim/sim.ts` | The whole match, 20 steps a second. Takes commands, gives events. |
| `src/sim/ways.ts` | What makes each faction play differently: tide, reserve, cells, pilgrims, ripening, applause, Acts |
| `src/sim/lore.ts` | Forbidden Lore: what each piece costs and does |
| `src/sim/giants.ts` | Waking early, Gate posts, dread |
| `src/sim/tricks.ts`, `omens.ts` | Creature abilities and map powers |
| `src/sim/bot.ts` | Computer players. They send the same commands a person does. |
| `src/sim/map.ts`, `path.ts` | Maps and finding the way |
| `client/main.ts` | Menu, clock, mouse and keyboard |
| `client/hud.ts` | The match panels, laid out like Red Alert 3: map, supply bar, Power, tabs and cards down the right; selection bottom right; Omens on the left; Doom and Spellbooks bottom left |
| `tools/ui.py` | Makes each faction's own frames and the mouse pointers from the painted art |
| `client/view.ts` | Puts the match on screen |
| `client/table.ts` | The war table: the sea chart and the painted marks you see from high up |
| `client/finish.ts` | Hand-made finishers for the big creatures, posed over the living body |
| `client/gear.ts` | What Lore grows on bodies, buildings and Gates; Gate posts and barricades |
| `client/walk.ts` | Hand-made walks for every creature |
| `client/builds.ts` | Loads the building models, with simple stand-ins for any not made yet |
| `client/ground.ts` | Terrain, roads, cliffs, water, plants, corruption, fog of war |
| `client/env.ts` | Look of each map (light, colours) and loading of the land art |
| `client/mason.ts` | Houses, ships, ruins and bridges, built in code |
| `client/gltf.ts` | The one model loader |

## Building models
All 41 are in the game. 13 came from Tripo; the other 28 are sculpted in code by `tools/sculpt` and painted with the drawings in `art-source/buildings`.

To change a sculpted one:
1. Edit its function in `tools/sculpt` (`CC.py`, `BG.py`, `YS.py`, or `GATE.py`). 1 unit is 1% of the drawing's width, x right, y up, +z towards the viewer of the front drawing.
2. `python tools/sculpt/make.py -q BG-den` draws the shape over the art in `tools/sculpt/out`. Without `-q` it makes the painted `.glb` there, in about a minute and a half.
3. `node tools/buildings.mjs tools/sculpt/out BG-den` shrinks and lights it and saves it in `client/public/models/buildings`.

Gate posts, barricades, Lore growths and what upgrades put on creatures have no drawing. Their shapes are in `WALL.py` and `GEAR.py`, and `clay.py` paints them by material: pale on edges, dark in cracks, moss on top, light in veins. The materials are the list `M` in `clay.py`. `python tools/sculpt/clay.py [-q] WALL-GC GEAR-BG`, then `node tools/buildings.mjs tools/sculpt/out WALL-GC GEAR-BG`, which saves them in `client/public/models/pieces`.

Python needs numpy, scipy, numba, opencv-python-headless, scikit-image, trimesh, pillow, xatlas and fast-simplification.

To add one made elsewhere, save it as `<faction>-<kind>.glb` and run step 3 on its folder. If it faces the wrong way, set its angle in `TURN` in that script.

Kinds: heart, shrine, den, pit, reliquary, signature, altar, ward, eye.

## Checks
`npm run typecheck`, `npm test`, `npm run build`. `npm run balance` plays bot matches and prints one line for each. `npm run balance -- 2 20` plays 2 duels for each side of every pair and 20 four-player matches; add `0/4` to `3/4` to split it over four windows.

## Credits
- Music: "Incantation" by [Scott Buckley](https://www.scottbuckley.com.au), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Sound effects: recorded, listed with licences in `tools/sfx.md`.
- Land surfaces, rocks, plants and props: [Poly Haven](https://polyhaven.com), CC0. See `tools/env/README.md`.
- Creatures, art and effects come from the author's Cthulhu Wars fan project.
