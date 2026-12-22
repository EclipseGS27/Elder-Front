# Elder Front

A real-time strategy game of the Cthulhu Mythos, played in a browser. Raise a stronghold, spread your corruption, wake your god.
Unofficial fan project. TypeScript and Three.js.

## Play
```
npm install
npm run dev
```
Then open the address it prints. PC with mouse and keyboard.

## What is in it
- Four factions: Great Cthulhu, Crawling Chaos, Black Goat, Yellow Sign. Each has 6 creatures, 9 buildings, 6 Spellbooks, 3 Omens and its own way to build.
- Two maps: Drowned Harbour (2 players) and Black Coast (4 players). Duel, free-for-all, two sides, siege.
- Computer players at three levels.
- Not in it yet: online play, Graphics levels, final building models, saved matches.

## Layout
| Where | What |
|---|---|
| `src/sim/data.ts` | Every number: creatures, buildings, Spellbooks, Omens, rules. Tune here. |
| `src/sim/sim.ts` | The whole match, 20 steps a second. Takes commands, gives events. |
| `src/sim/tricks.ts`, `omens.ts` | Creature abilities and map powers |
| `src/sim/bot.ts` | Computer players. They send the same commands a person does. |
| `src/sim/map.ts`, `path.ts` | Maps and finding the way |
| `client/main.ts` | Menu, clock, mouse and keyboard |
| `client/hud.ts` | Side panel, map, selection, Omens, Spellbooks |
| `client/view.ts` | Puts the match on screen |
| `client/walk.ts` | Hand-made walks for every creature |
| `client/builds.ts` | Loads the building models, with simple stand-ins for any not made yet |
| `client/ground.ts` | Terrain, corruption, water, fog |

## Adding a building model
1. Make the model from its `-main` picture in `art-source/buildings` and save it as `<faction>-<kind>.glb`, for example `BG-den.glb`.
2. Run `node tools/buildings.mjs <folder>`. It turns, shrinks and lights the model, saves it in `client/public/models/buildings` and updates `list.json`. The stand-in is replaced by itself.
3. If it faces the wrong way, set its angle in `TURN` in that script and run it again.

Done: all nine for Great Cthulhu, the other three Hearts, and the plain Gate. Still stand-ins: the other eight buildings each for Crawling Chaos, Black Goat and Yellow Sign, and the four faction Gates.

Kinds: heart, shrine, den, pit, reliquary, signature, altar, ward, eye.

## Checks
`npm run typecheck`, `npm test`, `npm run build`. `npm run balance` plays bot matches and prints who wins.

## Credits
- Music: "Incantation" by [Scott Buckley](https://www.scottbuckley.com.au), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Sound effects: recorded, listed with licences in `tools/sfx.md`.
- Creatures, art and effects come from the author's Cthulhu Wars fan project.
