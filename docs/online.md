# Playing with friends

Choose **Play with friends**, type a name, open a room, and send the link (or read out the six letters). Friends need no account. The host picks the kind of match and presses Begin. Computers fill the empty seats. A room holds up to four; a Duel turns into a Free-for-all when a third friend comes.

- **Dropped or reloaded?** The match waits 60 seconds. Open the link again to carry on where you were. After that a computer plays for you until you are back.
- **Late?** Open the link during a match and you take over a computer's seat, if there is one.
- **Pause:** Esc, Pause for everyone. Anyone can carry on.
- **Slow computer?** The match slows down for everyone instead of leaving one player behind.

## How it works

Every browser runs the whole match itself. The server (`server/worker.ts`, one Cloudflare Durable Object for each room) gathers orders, puts them in one order, and sends a turn ten times a second. The same orders give the same match, because `src/sim` always gives the same result from the same seed.

- `server/room.ts`: seats, the clock, waiting, stand-ins, rejoining. No sockets in it, so `test/room.test.ts` runs it directly.
- `src/net.ts`: the messages, and `clean`, which checks every order a browser sends and stamps it with that player's seat.
- `client/party.ts`: the connection. `follow` and `beat` in `client/main.ts` run the match from the turns.
- Browsers compare their matches every 5 seconds. One that differs rebuilds itself from the orders.
- Rejoining replays the match from the start, about 7 seconds for ten minutes.

Since every browser holds the whole match, someone who changes their own copy of the game could see through the fog. They cannot give orders for anyone else. Fine among friends; ranked play with strangers would need a server that runs the match.

Rooms live in memory. Publishing a new version, or a restart at Cloudflare, ends the matches being played.

## Hosting on Cloudflare, free plan

In the Cloudflare dashboard: Workers & Pages, Create application, Import a repository, choose `Elder-Front`, name it `elder-front` (it must match `wrangler.jsonc`), build command `npm run build`, deploy command `npx wrangler deploy`. After that every push to `main` updates the site. No file may be larger than 25 MiB; `music/table.ogg` is just under.

The menu shows Play with friends only where the server answers. The Claude link and GitHub Pages have no server, so there it is hidden.

## Trying it on one computer

`npm run build`, then `npm run online`, then open http://127.0.0.1:8787 in two windows.
