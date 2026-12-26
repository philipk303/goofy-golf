# Goofy Golf

A silly 3D mini golf game for phones, tablets and computers: 6 themed courses, 36 holes, turn-based multiplayer and a persistent leaderboard.

| Course | What you putt through |
| --- | --- |
| Wobbly World | coaster cars, a carousel of flinging animals, cotton candy and butter, an adjustable launch ramp, bubble archery, a Ferris wheel |
| Wizard's Whoopsie Lab | fire and hay, a shrinking potion, a freezing pond, a potion for each door, balloon choices, a dragon and a catapult |
| Snack Attack | bacon, a spinning donut, spaghetti tubes, a soup bowl, a sushi conveyor, a spiral cake |
| The Silly Sea | rubber ducks, a whale's blowhole, an octopus conductor, turtle taxis, a bath drain, a tipsy pirate ship |
| Space Oddballs | a UFO cow ride, planet pinball, a black hole, low-gravity frog leaps, a disco, a loop and a rocket |
| Monster Pajama Party | a snoring monster's breath, a playable piano, a sock-eating washer, ghost bowling, Frankenkitty, a toy train |

**Ways to play:** solo, online with friends (up to 6), or on the same device (2 to 6). Games with friends use golf order: everyone tees off, then the ball farthest from the hole plays next, and the best score on a hole tees off first on the next. Online, a golfer who times out goes behind the others for one round.

**On a computer:** arrow keys or A/D aim (Shift for fine), hold and release Space to putt, W/S tilt, +/- or the wheel zoom, Q/E and Z/C turn contraptions, 1/2/3 pick balloons, M map, H hint, Esc menu. The mouse works too. Arrow keys and Enter also work in every menu.

Closing or reloading the page mid-round is fine: the title screen offers to keep playing.

## Run it

```bash
npm ci
```

```bash
npm run dev
```

Open http://localhost:3000. To try it on a phone, use your computer's network address on the same Wi-Fi.

## Deploy on Render

1. Push your changes to GitHub.
2. Create a Postgres database and copy its connection string (see below).
3. [Open the Blueprint in Render](https://dashboard.render.com/blueprint/new?repo=https://github.com/philipk303/goofy-golf). You can also choose **New > Blueprint** and pick the repository. Paste the string when it asks for `DATABASE_URL`.

The table is created on first start. Check `/healthz`: it should say `"store":"postgres"` and `"db":true`.

**Which database?** Any Postgres works. Render's free Postgres expires after 30 days, so for a leaderboard that lasts use a paid Render database or a free tier elsewhere that does not expire, such as Neon. Without `DATABASE_URL`, scores go to a local file that Render wipes on every restart. Alternatively attach a paid Render disk and set `DATA_DIR` to its mount path.

**Free web plan:** the server sleeps when idle, so the first visit takes a while, and a restart ends online games in progress. Rooms live in memory, so run a single instance.

## How it works

- `src/courses/` hole layouts and scenery. A hole is plain data (floor shapes, movers, rides, zones) plus a `decor` function.
  - Strategy building blocks: `fx` on zones and `pickups` (sticky, slick, fire, tiny, frost, bubble), `needs` floors (ice), `burn` and `tiny` barriers, `fling` movers, and `knobs` the player sets before a putt (ramp angle, fan, balloon choice). `tip` is the in-game hint.
- `src/sim/` ball physics, with no rendering code, so it also runs in Node.
- `src/render/`, `src/game.js` Three.js scene, camera, input and shot replay.
- `src/match.js` turn and scoring rules, shared by the server and offline play.
- `server/` static files, rooms over WebSocket, leaderboard API.

Online, the player who is putting simulates the ball and everyone else watches the stream. Scores are sanity-checked on the server, but someone determined could still fake one.

## Checks

```bash
npm test
```

`npm run solve` has a bot finish every hole and report the fewest strokes it found. Run it after changing a layout. `test/e2e.mjs`, `test/shots.mjs` and `test/art.mjs` need Playwright.
