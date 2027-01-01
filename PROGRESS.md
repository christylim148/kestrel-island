# Kestrel Island progress

Build: `python3 build.py` joins `src/*` into `index.html`. Open `index.html` through any web server.

## State
All ten phases are built and playable. The whole island is one city with 14 districts (player request).

## Sound

All sound is recorded or composed: 149 short clips, 23 loops and 8 music tracks in `audio/`. `test/audio.mjs shots|loops` plays every one through the game; `python3 test/files.py` checks each file.
The robot voice that read subtitles aloud was removed, so spoken lines are text only.

## Tests (all in `test/`, run with node)
| Test | Checks | Last result |
|---|---|---|
| `loop.mjs keys` / `touch` | A bot plays the whole first shift | both finish, 0 errors |
| `types.mjs me1 me2 me3 units` | All 39 incident types, alone and with units | 39 of 39 both ways |
| `deep.mjs cases` | Cases solved from evidence only | 51 of 51 right person, 50 chargeable |
| `deep.mjs crews terror rating` | Crews, 6 operations with 3 endings, ratings | pass |
| `systems.mjs life craft events rooms` | Home, sleep, boat, helicopter, 10 events, 16 rooms | pass |
| `input.mjs` | 15 input release cases, save, export, import, old saves | pass |
| `screens.mjs w h mouse/touch` | 30 screens per size, overflow and tap size | 0 problems |
| `soak.mjs`, `bal.mjs`, `drift.mjs` | Island balance | see below |
| `drive.mjs` | 12 driving routes | pass |
| `cull.mjs quality '[[x,z],...]'` | Triangles in 8 directions, and that skipped things were never visible | at most 0.9% of pixels differ |
| `lo.mjs`, `cars.mjs` | Every car panel faces outward; pictures of 16 vehicles | pass, except one small coupe strip that is drawn on both sides, so it does not show |
| `tris.mjs`, `dist.mjs`, `mem.mjs` | Triangles, pictures, memory | see below |

## Known misses
- Triangles, worst of 8 directions at 6 busy spots, shadows included: high 1.61M (limit 1.6M), medium 565k (limit 600k), low 309k (limit 300k).
- Frame rate on a real iPad or graphics card has not been measured.
- With 65% solved plus help, crime settles at 30.5 a day (target 26-30). At 15% solved it is 49.1 (target 49-65).
- Left alone for 150 days, crime rises slowly from about 40 to 54 a day, mostly revenge by victims whose case was never solved.
- 20 of 26,856 sampled road points have ground above the road, 1 m at most.

## Differences from the spec
- The simulation uses up to 4 variable steps of at most 1/60 s a frame, not a strict fixed step with interpolation.
- The helicopter must land on open ground before you can get out. Roofs cannot be walked on.
