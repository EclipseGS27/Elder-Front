# Elder Front

A real-time strategy game of the Cthulhu Mythos, played in a browser. Raise a stronghold, spread your corruption, wake your god.
Unofficial fan project. TypeScript and Three.js.

## Play
```
npm install
npm run dev
```
Then open the address it prints. PC with mouse and keyboard.

`docs/online.md` covers playing with friends and putting the game on Cloudflare. GitHub Pages (Settings > Pages > Source: GitHub Actions) can publish it too, but only for matches against the computer.

## What is in it
- Four factions: Great Cthulhu, Crawling Chaos, Black Goat, Yellow Sign. Each has 7 creatures, one of them a Great Old servant, 7 buildings, 10 secrets, 3 Omens and its own way to play. Black Goat is the easiest to learn.
- Two maps: Drowned Harbour (2 players) and Black Coast (4 players). Duel, free-for-all, two sides, siege.
- Computer players at three levels. Easy leaves you alone for eight minutes and then sends small groups.
- A guided start: the line at the top always gives the next step, the card to click glows, and an arrow points at the place it means.
- Your side looks after itself: creatures use their tricks at good moments, idle Acolytes go back to work, and chanters hide from danger.
- Play with friends: 2 to 4 players by link or code, computers in the empty seats, rejoin after a drop.
- Graphics levels (Auto, High, Medium, Low) in the menu and the pause screen.
- Not in it yet: saved matches.

## How the factions differ
- **Great Cthulhu**: the tide rises every two minutes and doubles what its Gates pay. Its army gathers unseen below and surfaces together (T).
- **Crawling Chaos**: pilgrims carry its buildings anywhere. Acolytes dig hidden cells into enemy Gates and steal their Power (Q).
- **Black Goat**: Gates grow richer the longer they are held, and one click hatches a monster at every Den.
- **Yellow Sign**: paid for every death it watches, and never heals. Its buildings get up and walk.

## Playing
- **Build**: click a card, click the ground. Seven buildings: Heart, Shrine (cultists), Den (monsters), Pit (big ones), one of the faction's own, Altar (the god), Ward stone (guards and sees what hides). A Pit needs a Den, an Altar needs a Pit. Nothing has levels.
- **Summon**: one click on a card. The creature finds its own place beside its building; Acolytes appear beside the Gate that is shortest of hands. Right-click the card to cancel.
- **Right-click** the ground and fighters go there, fighting what they meet. Double right-click sends them past it. Acolytes only walk.
- **Attack an area** (F, or the crossed swords): click a place and your army clears everything round it. Choose whom they go for first: anyone, cultists, small, big, flyers or buildings.
- **Learn to play** on the menu is a short staged match that teaches all of it.

## Fighting
- Creatures hurt each other at about a third of their full strength (`RULES.hurt`), so fights last. Wards, Omens and blows on cultists keep their full strength, and creatures break buildings more slowly (`RULES.brick`).
- **Coming back, or not**: with no Gate the Heart gives a little Power. With no Gate and no Acolyte (or no Heart) for a minute, a side is banished.
- **Running home (K)**: the army runs to the nearest Gate of its side, and takes no orders until it is there. The Undead never run.
- **Finishers**: a big creature kills a weakened small one in its own hand-made way. It can be hurt while it does, and an order, a stun or a heavy blow makes it let go.
- **Standing orders**: a building can keep summoning one creature and send it somewhere. Click the creature on the building's panel.

## Winning
- Hold most of the Gates to gain Doom. First to 120 wins. Everything about Doom is on the screen; nothing is hidden.
- **Secrets**: Gates and battles bring them, and losing teaches too. Each time you choose one of three, picked from what helps you now. The 1st, 2nd and 4th each open an Omen, the 3rd your giant, the 5th your god.
- **Great Old servants**: Father Dagon, the Haunter of the Dark, the Gnoph-Keh, the Dweller of Hali. One at a time.
- **Waking a god (R)**: the same for everyone. Five secrets, an Altar, Power, and four Acolytes chanting for 90 seconds. It gives 10 Doom.

## The ground
- **Rich Gates**, with a gold dot on the map, pay half as much again.
- **Warnings**: an Awakening darkens the sky, rings a bell and raises a pillar over the Altar. A great Omen shows its mark for 3.5 seconds first.


## Keys
Left drag selects, right-click does the rest, WASD or the screen edge moves the camera, K runs home, F attacks an area. Also: M walk without fighting, Q trick, R wake your god, T surface (Great Cthulhu), F1 to F3 Omens, 0 whole army, Ctrl and a number for groups, Space last alarm, Delete tear down.

## Layout
| Where | What |
|---|---|
| `src/sim/data.ts` | Every number: creatures, buildings, Omens, rules. Tune here. |
| `src/sim/sim.ts` | The whole match, 20 steps a second. Takes commands, gives events. |
| `src/sim/ways.ts` | What makes each faction play differently: tide, cells, pilgrims, ripening, applause, where creatures appear, and what your side does by itself |
| `src/sim/lore.ts` | Secrets: what they are and how they are offered |
| `src/sim/giants.ts` | Giants and gods |
| `src/sim/facts.ts` | What the screen says about the match: time to victory, what a blow is worth, what an order will do. Read only |
| `src/sim/lesson.ts` | Learn to play |
| `src/sim/tricks.ts`, `omens.ts` | Creature abilities and map powers |
| `src/sim/bot.ts` | Computer players. They send the same commands a person does. |
| `src/sim/map.ts`, `path.ts` | Maps and finding the way |
| `client/main.ts` | Menu, clock, mouse and keyboard |
| `client/record.ts` | Remembers the match so the last page can say what decided it |
| `client/hud.ts` | The match panels, laid out like Red Alert 3: map, supply bar, Power, tabs and cards down the right; selection bottom right; Omens on the left; Doom and secrets bottom left; and the hint line |
| `tools/ui.py` | Makes each faction's own frames and the mouse pointers from the painted art |
| `client/view.ts` | Puts the match on screen |
| `client/table.ts` | The war table: the sea chart and the painted marks you see from high up |
| `client/finish.ts` | Hand-made finishers for the big creatures, posed over the living body |
| `client/gear.ts` | What secrets grow on bodies, buildings and Gates |
| `client/walk.ts` | Hand-made walks for every creature |
| `client/builds.ts` | Loads the building models, with simple stand-ins for any not made yet |
| `client/ground.ts` | Terrain, roads, cliffs, water, plants, corruption, fog of war |
| `client/env.ts` | Look of each map (light, colours) and loading of the land art |
| `client/mason.ts` | Houses, ships, ruins and bridges, built in code |
| `client/gltf.ts` | The one model loader |

## Building models
All 41 are made. 13 came from Tripo; the other 28 are sculpted in code by `tools/sculpt` and painted with the drawings in `art-source/buildings`.

To change a sculpted one:
1. Edit its function in `tools/sculpt` (`CC.py`, `BG.py`, `YS.py`, or `GATE.py`). 1 unit is 1% of the drawing's width, x right, y up, +z towards the viewer of the front drawing.
2. `python tools/sculpt/make.py -q BG-den` draws the shape over the art in `tools/sculpt/out`. Without `-q` it makes the painted `.glb` there, in about a minute and a half.
3. `node tools/buildings.mjs tools/sculpt/out BG-den` shrinks and lights it and saves it in `client/public/models/buildings`.

Secret growths and what secrets put on creatures have no drawing. Their shapes are in `WALL.py` and `GEAR.py`, and `clay.py` paints them by material: pale on edges, dark in cracks, moss on top, light in veins. The materials are the list `M` in `clay.py`. `python tools/sculpt/clay.py [-q] WALL-GC GEAR-BG`, then `node tools/buildings.mjs tools/sculpt/out WALL-GC GEAR-BG`, which saves them in `client/public/models/pieces`.

Python needs numpy, scipy, numba, opencv-python-headless, scikit-image, trimesh, pillow, xatlas and fast-simplification.

To add one made elsewhere, save it as `<faction>-<kind>.glb` and run step 3 on its folder. If it faces the wrong way, set its angle in `TURN` in that script.

Kinds: heart, shrine, den, pit, signature, altar, ward. Two more rise by themselves: an `eye` behind every Gate that is held, and a `reliquary` beside every Heart, brighter with each secret. Held Gates also get a wall (the tall one at starting Gates), and barricades stand where bridges begin.

## Checks
`npm run walk` sends groups across the maps and prints who arrives. `npm run typecheck`, `npm test`, `npm run build`. `npm run balance` plays bot matches and prints one line for each. `npm run balance -- 2 20` plays 2 duels for each side of every pair and 20 four-player matches; add `0/4` to `3/4` to split it over four windows.

## Credits
- Music: "Incantation" by [Scott Buckley](https://www.scottbuckley.com.au), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Sound effects: recorded, listed with licences in `tools/sfx.md`.
- Land surfaces, rocks, plants and props: [Poly Haven](https://polyhaven.com), CC0. See `tools/env/README.md`.
- Creatures, art and effects come from the author's Cthulhu Wars fan project.
