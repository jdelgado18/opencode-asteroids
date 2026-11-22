# AGENTS.md

## Setup & verification
- Static, dependency-free game: no `package.json`, bundler, build step, tests, lint, or CI. Verify by opening `index.html` in a browser, or `npx serve .` at `http://localhost:3000`. Don't introduce a build system or test harness.

## Wiring
- `index.html` inlines all CSS and loads `game.js` as a plain classic `<script>` (no `type="module"`). All state and classes are global to `game.js`; adding `import`/`export` breaks loading.
- Canvas dimensions are duplicated in `index.html` (`<canvas width="800" height="600">`) and `game.js` (`W`, `H`). Change both together.
- Input is keyed by `KeyboardEvent.code` (`'Space'`, `'ArrowUp'`), not `e.key`. One-shot actions use `pressed(code)`, which consumes the edge flag.

## Domain quirks
- Asteroid `size` runs counter to intuition: `RADII`/`SPEEDS`/`POINTS` are indexed by size where `3` = large (20 pts) and `1` = small (100 pts); index `0` is unused, and `split()` decrements size.
- `game.js` es la fuente de verdad. El README debe reflejar las características realmente implementadas.
- UI strings and code comments are in Spanish; keep new ones consistent.
