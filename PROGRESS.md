# Kestrel Island progress

Build: `python3 build.py` joins `src/*.js`, `src/head.html`, `src/style.css`, `src/body.html` into `index.html`.
Pictures: `./shot.sh prefix quality views.json`. World check: `node test/map.mjs`, `node test/dbg.mjs`.

## Phase 1: First Shift (in progress)
- Done: config, utils, island terrain, roads, buildings, props, streaming, materials, sky, weather visuals, trees, post effects
- In progress: whole island becomes one continuous city (player request)
- To do: people, vehicles, physics, input, UI, save, audio, first loop

## Known bugs
- Terrain pokes above the road at about 0.5% of sampled points
- Some pavements look like plain concrete, not slabs
