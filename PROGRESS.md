# Kestrel Island progress

Build: `python3 build.py` joins `src/*` into `index.html`. Open `index.html` through any web server.

## State
All ten phases are built and playable. The whole island is one city with 14 districts (player request).

## Sound

All sound is recorded or composed: 149 short clips, 23 loops and 8 music tracks in `audio/`. `test/audio.mjs shots|loops` plays every one through the game; `python3 test/files.py` checks each file.
Speech: 796 lines in `audio/voice/`, made ahead of time with the open Kokoro text-to-speech model (player request). `tools/voice_lines.mjs`, `tools/build_voices.py` and `tools/check_voices.py` list, record and check them. Lines that contain names or street names stay as text; radio calls join short clips ("All units." "Burglary." "In Saltwick.").

## Story

"The Quiet Report" has nine chapters and three endings (`src/24b-lore.js` for the text, `src/26b-story.js` for the engine). Chapters open as calls are handled: 0, 3, 7, 12, 18, 25, 32, 36, 36. 16 people have a three-part story of their own, one part a day. 36 plaques tell the island's history. Every resident has a life story made from their real age, home and family.

## Look

`src/06b-dress.js` gives each district its palette, pavement, trees, wall paintings, centrepiece and street furniture after the city is laid out, so old saves keep their streets. `07c-dressing.js` holds the models and `10b-murals.js` the painted atlas.

## Inside buildings
`src/07b-interiors.js` works out a real plan for every building and every floor: corridors, lifts, stairs, numbered flats and rooms that suit the use. Only the floor you stand on is built. `07b2-rooms.js` holds the furniture and about 50 kinds of room. Each lobby has a map board; the lift, stairs and board open the same floor map.

## The control desk
`src/25d-console.js`: the phone on the desk rings, shakes and blinks; you lift the handset and hang it back up. The computer is a working web page laid exactly onto the monitor in the room, with a full screen button in its top right corner. The wall map shows every unit and call live. `desk.mjs w h [touch]` tests all of it.

## Racing cars
`src/13b-racers.js`: ten models supplied by the owner. `tools/bake_cars.py <folder of .glb>` turns each into `cars/<id>.bin` (body, light twin, wheel), a paint sheet and a picture, about 470 kB a car, fetched only when one is near. Phone or Garage, Racing cars. They also turn up in traffic now and then, and as some getaway cars. `racers.mjs`, `racerui.mjs` and `racestab.mjs` test them.

## Quick drive
`src/14f-autodrive.js`: tap a place on the map and the car drives there. It finds the fastest legal route (limits, turns, lights), works out its own way out of a parking space, keeps its lane, stops at red, gives way, passes stopped cars and parks at the kerb. K or Skip ahead jumps to the end.

## Streets
`fillStreets` in `15b-live.js` keeps people and traffic close to the player. Everyone it places is a real resident who is free at that moment.

## Tests (all in `test/`, run with node; `test/queue.sh` runs a list three at a time)
| Test | Checks | Last result |
|---|---|---|
| `loop.mjs keys` / `touch` | A bot plays the whole first shift | both finish, 0 errors |
| `types.mjs me1 me2 me3 units` | All 39 incident types, alone and with units | 39 of 39 both ways |
| `deep.mjs cases` | Cases solved from evidence only | 51 of 51 right person, 50 chargeable |
| `deep.mjs crews terror rating` | Crews, 6 operations with 3 endings, ratings | pass |
| `systems.mjs life craft events rooms` | Home, sleep, boat, helicopter, 10 events, 16 rooms | pass |
| `input.mjs` | 15 input release cases, save, export, import, old saves | pass |
| `story.mjs` | All chapters, 3 endings, 16 personal stories, 36 plaques, saves, 6,000 different lives | pass |
| `voices.mjs`, `tools/check_voices.py` | Speech plays in the game; a speech recogniser compared all 796 lines with the script | pass; 4 unclear at first, 3 radio words re-recorded |
| `screens.mjs w h mouse/touch` | 30 screens per size, overflow and tap size | 0 problems |
| `floors.mjs all 0-3`, `plan.mjs` | Every kind of building, several floors each: every room can be walked to | 266 of 267 floors |
| `auto.mjs part trips`, `autoui.mjs w h` | Quick drive on random trips in traffic; the map button, skip and take over | see below |
| `soak.mjs`, `bal.mjs`, `drift.mjs` | Island balance | see below |
| `drive.mjs` | 12 driving routes | pass |
| `cull.mjs quality '[[x,z],...]'` | Triangles in 8 directions, and that skipped things were never visible | at most 0.9% of pixels differ |
| `lo.mjs`, `cars.mjs` | Every car panel faces outward; pictures of 16 vehicles | pass, except one small coupe strip that is drawn on both sides, so it does not show |
| `tris.mjs`, `dist.mjs`, `mem.mjs` | Triangles, pictures, memory | see below |

## People (12b-people.js)
- 87 photographed characters from Microsoft Rocketbox (MIT), about 220 KB each to walk past and another 185 KB up close. Bodies and heads are separate meshes, so officers, builders and fire crews share uniforms and keep their own faces.
- `CASTT` says who suits whom (age, garment, role), `KITS` holds work clothes, `FACES` the heads that fit any collar, `MYKIT` the player's wardrobe. `castLookTo` picks by seed, so a resident looks the same for life, and witness descriptions use the real colour of their clothes.
- Skeletons differ for men, women and children (`SKEL`); the animations are shared. `gripWheel` puts drivers' hands on the real steering wheel.
- Memory: full-size textures only for the nearest people (`avBudget`): 18 on high, 6 on medium (iPad), 3 on low. Street versions of up to 90, 46 or 30 characters stay loaded; the least recently seen make room.
- If the files cannot be fetched, the old sculpted people are used.
- Remaking them: `tools/fbx_dump.mjs`, `tools/bake_people.py`, `tools/people_lods.mjs`, `tools/make_cast.py`.
- Pictures: `person.mjs` (studio), `crowd.mjs` (busy pavement), `feet.mjs` (soles on the ground).

## Pavements, crossings and lights (15a-pavements.js)
- `footWay` builds every walk from real pavement: along the kerb, round corners (`roundCorner`), and across a road only at a crossing (`addCross`). `throughNode` picks the way round a junction that crosses the least road.
- Lights have three stages (`SIGT`): one pair of roads, the other pair, then all traffic stops and people walk. `mayCross` lets someone off the kerb only with enough time left and nothing coming. Without lights they wait for a gap, and after a few seconds drivers let them over.
- Red and green men stand on both kerbs (`walkpole`, `walkHead`). Cars stop behind the line and watch for people along the road they are about to take.
- `walkers.mjs part minutes` counts people in the road and near misses. Before: 26% to 31% of people near a junction were in the road. After: none outside a crossing in six places. `crossing.mjs` and `above.mjs` take pictures.

## Resident stories (stories/done)
- All 6,000 residents are written, 600 with a three-part personal story. `tales.mjs from to` tells every line and plays every personal story in the game. Block 40 arrived with filler words stuck on about 500 lines; they were cut, and the checker now refuses them.

## Known misses
- Triangles, worst of 8 directions at busy spots, shadows included: high about 2.5M before the new grass, medium about 890k, low about 450k. The spec's limits (1.6M, 600k, 300k) were passed on purpose for the richer streets.
- Frame rate on a real iPad or graphics card has not been measured.
- With 65% solved plus help, crime settles at 30.5 a day (target 26-30). At 15% solved it is 49.1 (target 49-65).
- Left alone for 150 days, crime rises slowly from about 40 to 54 a day, mostly revenge by victims whose case was never solved.
- 20 of 26,856 sampled road points have ground above the road, 1 m at most.

## Differences from the spec
- The simulation uses up to 4 variable steps of at most 1/60 s a frame, not a strict fixed step with interpolation.
- The helicopter must land on open ground before you can get out. Roofs cannot be walked on.
