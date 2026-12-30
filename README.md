# Portfolio of Aditya Raj

One page at `/` that reads as a normal portfolio and opens as **ADITYA.EXE**, a small space exploration game around
a black hole that holds the same articles. `/resume` is a printable résumé and `/learn` is a course on system design.

- Game, black hole physics and pages: [Blood](https://github.com/anomalyco/blood), in `blood/`
- Rendering: Three.js, in `game/src`; asset scripts in `game/blender`, `game/sky` and `game/*.mjs`
- Course, APIs and hosting: Next.js, in `src/`

How it fits together: [docs/world.md](docs/world.md). Look: [docs/game-direction.md](docs/game-direction.md).
Licences: [docs/assets.md](docs/assets.md).

## Develop

```bash
npm install
npm run dev
```

The built pages in `public/b` are committed, so this needs no Blood toolchain. After changing `blood/`, `game/` or
`src/content/site.ts`, rebuild them (needs Blood 0.0.26, and LLVM and LLD from Homebrew on a Mac):

```bash
npm run build:world
```

## Test

- `npm test`: unit and model tests, and a check that `public/b` matches its sources
- `npm run test:browser`: pages, 3D world and course against a running production build
  ([details](tests/browser/README.md))

## Production

```bash
npm run build
npm run start
```

Vercel builds the same way.
