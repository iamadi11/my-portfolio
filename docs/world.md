# ADITYA.EXE: how `/` works

## Shape

```
src/content/site.ts ─┐                    ┌─ blood/site ──► public/b/index.html, resume/index.html
project-stories.ts  ─┴─ blood/build.mjs ──┤
game/world.json ────────(layout.mjs)──────┼─ blood/game ──► game.wasm
downloads ─► game/blender, *.mjs ─► assets┴─ esbuild game/src ──► home-*.js, world-*.js

In the browser
  index.html   everything, readable without scripts
  home.js      chooses a quality tier; loads the rest when someone wants it
  world.js     input ─► game.wasm (one step) ─► a frame of numbers ─► Three.js draws it
                                                                └─► opens the matching article as a panel
```

Next.js serves `public/b` through rewrites and hosts `/learn`, the API routes, sitemap, robots, manifest and
`llms.txt`.

## Who does what

**1. Blood** owns the game. `flight.blood`: free flight, drift, limits, banking. `trip.blood`: the opening, routes between
places that avoid the hole, arrival framing. `game.blood`: input, focus, opening and closing places, which signals have
been found, events, the quality governor. `machines.blood` and `queue.blood`: the state behind every exhibit. `lens.blood`:
light paths around the hole. `rocks.blood`: asteroid shapes, placing and drift. `blood/site`: both HTML pages.

**2. Three.js** draws, and decides nothing: models, materials, lights, the disc and lens shaders, bloom and tone mapping. It
is there because Blood's web GPU layer (0.0.26) has no depth buffer, index buffers, culling or mipmaps. TypeScript also
reads input devices, plays sound and manages focus and history, since the compiled core has no binding for those.

**3. Between them** is one block of WebAssembly memory. Each frame the page writes the input, calls `game_step`, and reads a
flat array of numbers: camera, focus, machine state, events. `game_lens` fills the light table when the distance to the
hole changes. `game/src/sim.ts` is the only file that knows the layout.

**4. Why this split:** rules live in one typed, tested place that runs without a browser; the renderer can be replaced
without touching them; Vercel needs no Blood toolchain because the output is committed.

**5. How much is Blood:** all movement, navigation, discovery, interaction and exhibit logic, and the physics of the lens.
None of the drawing, sound or browser plumbing. Small visual motion (blinking lamps, turning rings, drifting tugs) is
in the renderer.

## The black hole

`lens.blood` integrates light paths in the Schwarzschild metric for the visitor's distance and stores where each one
crosses the disc and where it leaves. The shader looks its pixel up in that table, so the shadow, the disc seen over and
under it, and the bent stars follow from the paths. Doppler and gravitational shift colour the disc. Simplified: the hole
does not spin, the disc is thin with animated noise for gas, and brightness is chosen by eye.

## Places

`game/world.json` lists every place and its zone; `layout.mjs` turns it into Blood and TypeScript constants.
`game/src/plans.ts` says which parts stand where, `sites.ts` draws them and moves the machines.

Fifty-three parts share one atlas and one material, so a whole site is a few draw calls. Two detail sets exist: the light one
loads first, the full one after the world has opened. Each copy uses the one its size on screen deserves.

Models are published gzipped (`.bin`) and unpacked in the browser, because Vercel does not list `.glb` among the files it
compresses. Decoded images are closed once the graphics card has them. Programs are built once, against the picture's own
target and a real reflection.

One key light: the disc. The cluster, the work lights and the visitor's lamp only lift the shadows, so sites are placed with
their lit side towards the visitor (`turn` in `game/world.json`). The moon base has no work lights and little fill, so its
shadows are hard. Everything within 130 m is drawn in full detail.
After the film curve one pass smooths stair steps (`SMOOTH` in `post.ts`).

## Tiers

Once the first picture is up `home.js` reads the GPU name, memory, cores and pointer type. High, balanced and low change
pixel ratio, texture size, shadows, antialiasing and rock counts; low keeps the light parts. No WebGL 2: no 3D button.
Software graphics: the button says so and the page stays a page. The Blood governor then lowers render scale while
frames stay slow and raises it again when they do not. Visitors can pick a tier in the menu.

A visit to `/` opens in the world by itself: a script in the head marks the page `to-world` before the first paint, the
long page stays hidden, and the flight starts when the world has loaded. A link to a part of the page (`/#projects`),
reduced motion, data saving, a 2G or 3G line or no WebGL 2 gives the page instead, and "Read as a page" always does.

## Distances and the story

Distances are shown in light-years. This is a storytelling scale, not a physical one. Light from N light-years away left N
years ago, so each career stop counts as as many light-years from the arrival station as years have passed since its first
role began, and flying outwards is flying back through the career. The dates are read from the page. Places without a date use
one fixed scale (`LIGHT_YEAR` in `world.ts`), so numbers for different places are not on one ruler.

A flight shows one line about where it goes (`TALES` in `world.ts`). A panel ends with the next place, also on `N`; after the
last one it leads to whatever is still unseen. During a jump the shader crowds the stars forward and shifts their colour, as
near light speed. All of this is in the TypeScript renderer; Blood flies the trip and says how fast it is.

## Panels, boards and traffic

A panel shows a few words; the rest of its article is in `<details class="more">`, which is open on the page. The
figures in a job's panel (`site/measures.blood`) are also what its results board plays, one at a time: the simulation
decides which and for how long (`next_result` in `machines.blood`). `DOCKS`, `BOARDS` and `TURNS` in `sites.ts` place the
visiting ships, the boards and the parts that turn. A ship starts its approach when a visitor comes near.

## Build

`npm run build:world` checks, lints and tests the Blood code, compiles it, bundles, renders the pages and writes
`blood/stamp.json`. `-- --quick` skips the checks. Vitest compares the stamp with the sources.

The assets are committed. Rebuild them by hand only when they change (sources: [assets.md](assets.md)):

```bash
blender -b --python-exit-code 1 -P game/blender/library.py -- <downloads> <work>/lib
node game/pack.mjs parts <work>/lib game/assets
blender -b --python-exit-code 1 -P game/blender/hub.py -- <work>/hub 2048 700
node game/pack.mjs hub <work>/hub game/assets
node game/maps.mjs <downloads>/ game/assets/
node game/sky/bake.mjs
```

The deck model and its two light maps must come from the same run: the unwrap packs differently every time.

## Backend (optional)

`api/contact` and `api/presence` answer only with a Redis store connected. No page uses them at present; email is the
way in.

| Env var | What for |
| --- | --- |
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) | Upstash for Redis (REST), set by Vercel when the store is connected |
| `REDIS_URL` (or `KV_URL`) | Any other Redis (TCP, e.g. Redis Cloud); REST wins when both exist |
| `INBOX_TOKEN` (≥ 16 chars) | Read the inbox: `curl -H "Authorization: Bearer $INBOX_TOKEN" https://<site>/api/contact` |
| `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` (optional) | Also email each message (Resend), default to `SITE.profile.email` |
