# Land art

Every ground surface, rock, cliff, tree, plant, statue, barrel, crate and street lamp comes from [Poly Haven](https://polyhaven.com), free for any use ([CC0](https://polyhaven.com/license)). Houses, ships, ruins and bridges are built in code by `client/mason.ts` and wear the same surfaces. The exact names are in `T` and `M` at the top of `get.py`.

To rebuild `client/public/env`, copy these scripts to an empty folder, make an `out` folder in it, and run there:
1. `python get.py` downloads the originals.
2. `python tex.py` makes each surface: colour, and slope with height.
3. `python flora.py`, then `python atlas.py`, draw the plants and pack them into one sheet.
4. `node scen.mjs` packs the rocks and props into `scenery.glb`. It needs the packages `tools/buildings.mjs` uses.
5. Copy `out` into `client/public/env`.
