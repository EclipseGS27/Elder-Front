# Elder Front: working notes

George's Cthulhu Mythos real-time strategy game, played in a browser. `README.md` has the layout.

## George's rules
- PC browser first. Never lower quality or change the design for phones.
- Finish the game first, then performance. It must end up running well on an RTX 3050 through Graphics levels, not by cutting quality for everyone.
- Never generate sound effects. Find recorded ones, check the licence, list them in `tools/sfx.md`.
- Don't use Tripo for animations. Animate by hand in code (`client/walk.ts`). Read `docs/animation-and-vfx.md` first.
- "Incantation" by Scott Buckley must stay credited in the menu and the README.
- Panels, buttons and frames use the painted art in `client/public/hud/ui`. No plain coloured boxes.
- Assets were copied from the Cthulhu Wars repo. Never move, change or delete anything there.
- Only start helper agents when George asks for them.
- Keep replies short and direct. No filler, no em dashes.

## How the game is built
- All rules live in `src/sim`. The screen only sends commands and asks what is legal (`why`, `fits`, `whyUnit`, `canCircle`, `whyRitual`, `whyOmen`).
- The match must stay repeatable for online play: same seed and commands, same result. In `src/sim` use only `+ - * /`, `sq` (never `**`) and `Math.sqrt`, floor, min, max, abs. No `Math.random`, `Math.sin`, `Math.hypot`, or clock. `check()` compares two matches.
- Sight updates four times a second, so something new can be unseen for a moment.
- Buildings are silent when off your corruption, or beyond six for each Gate.
- Other players' Elder Signs are hidden: show only how many.

## Online
- `docs/online.md` explains it. Every browser runs the whole match from the same orders; `server/room.ts` only orders them and keeps time. `src/net.ts` is what both sides say to each other.
- A new command needs a case in `clean` in `src/net.ts`, or it will not work online.
- The screen may read the match but never change it, or players drift apart.
- Every push to `main` ends matches being played online.

## Testing
- Run what you changed once: `npx vitest run`. Before merging: `npm run typecheck`, `npm test`, `npm run build`.
- After changing numbers, run `npm run balance`.
- For online changes: `npm run build`, `npm run online`, then open http://127.0.0.1:8787 in two browser windows.
- Look at anything on screen once in a real browser at 1280x720 or larger. `ef.game` in the console reaches the match.
- The cloud has no graphics card, so its frame rates mean nothing.
