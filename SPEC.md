# KESTREL ISLAND — Master Build Prompt

You are building KESTREL ISLAND, a realistic 3D open-world police game in one HTML file. This document is the full spec. It is too big for one response, so build it in the 10 phases in section 20.

## 0. How to work

1. Save this document as `SPEC.md`. Create `PROGRESS.md` and log what is done, what is stubbed and known bugs.
2. Build **exactly one phase per response**. Test it, fix it, deliver it, then stop and tell me to say "continue".
3. At the start of every phase, re-read `SPEC.md`, `PROGRESS.md` and the relevant parts of the game file.
4. Every phase must end **playable**, with no placeholder buttons and no dead menus. Hide features that are not built yet.
5. Edit in place with small, targeted changes. Never rewrite the whole file to add a feature, and never drop a working feature.
6. If I change something mid-build, update `SPEC.md` too, so later phases do not undo it.
7. If something here cannot hit the frame rate, build the closest version that can, and tell me what you changed. Do not fake it silently.
8. Never claim something was tested unless you actually ran it.

## 1. The game

I am a police officer on a huge island that never stops running. 6,000 people live there. Each has a home, a job, money, hunger, a mood and people they know. Farms and boats supply food, shops sell it, factories hire and fire, and prices move. Almost all of it happens in the background whether or not I am looking.

I can sit at the emergency desk and answer the phone, send other officers, or stand up, get in a car and go myself. I can patrol, chase, investigate, raid, and stop a terrorist cell before it strikes.

**Core loop:** answer or spot trouble, decide who goes, handle it, build the case, earn rank and budget, then use them to make the island safer.

**The original mechanic, THE THREAD:** no crime is spawned from nothing. Every crime is committed by a real simulated resident for a real simulated reason. After solving a case I can open its Thread and follow the causes backwards, for example:

> Shop robbery ← Dara Venn was broke ← lost her job ← Copper Row Works closed ← the port stopped for six days ← the storm

I can act on any link: arrest the person, help them, or fix the cause. The island then really changes.

**No time limit, anywhere.** No mission countdowns, no "mission failed", no final day, no game over. Situations change because the world moves, and if I miss something it happens and life carries on with the consequences. If I am badly hurt I wake up in hospital and the world has moved on.

**Tone:** grounded and believable, about a 13+ rating. No gore, no sexual content, no torture. Being good at the job includes talking people down.

## 2. Hard rules

- **3D and realistic.** Real-world proportions, physically based materials, believable light, weather and movement. Not cartoon, low-poly, voxel or toy-like, and no neon arcade look.
- One self-contained `index.html`. No build step needed to play it. It must work on any static host.
- three.js pinned to `0.160.0` from `https://cdn.jsdelivr.net/npm/`, using an import map. Addons come from the same version. No other required library.
- No backend, no accounts, no online services. Single-player.
- Playable on PC (keyboard and mouse), iPad (touch only) and tablet with a keyboard.
- No emoji anywhere. Icons are SVG or canvas.
- Every balance number lives in one `CONFIG` object with a comment. No magic numbers in the code.
- Everything is original: place names, brands, vehicles, logos, uniforms. Do not copy names, maps, characters or UI from any existing game.
- **Crime is never linked to looks.** Skin tone, name, accent, gender, faith and origin must never feed crime odds, suspicion, AI behaviour or hints. Only circumstances do.

### File order

Start the script with an index comment, then keep these sections in order, each marked `// ===== NAME =====`:

`CONFIG, UTILS + SEEDED RNG, STATE, SAVE, INPUT, WORLD GEN, STREAMING, ROADS + NAV, RENDER, MATERIALS, SKY + WEATHER, CHARACTERS, VEHICLES, PHYSICS, POPULATION SIM, ECONOMY, CRIME, DISPATCH, POLICE AI, FORCE + CUSTODY, EVIDENCE + CASES, CREWS, COUNTER-TERROR, CAREER, UI, AUDIO, DEBUG, BOOT`

## 3. Making it look real

Aim for a believable late-afternoon photo of a real island city. Lighting, scale, materials and motion matter more than polygon count.

**Light:** ACES filmic tone mapping, sRGB output, physical sun and sky, environment reflections regenerated from the sky as the time changes. Cascaded sun shadows (3 cascades on PC, 2 on iPad). At night: warm street lamps, lit windows, headlights and blue emergency lights that spill onto nearby walls and wet roads. Pool real lights (max 12 on PC, 6 on iPad) and use emissive plus fake glow for the rest.

**Materials:** `MeshStandardMaterial` or `MeshPhysicalMaterial` with colour, normal and roughness detail generated at load. Needed: worn asphalt with cracks and patches, painted road lines, concrete, brick, render, corrugated metal, glass, car paint with clearcoat, rubber, denim, cotton, leather, skin, bark, sand, rock, grass, water. Break up tiling with large-scale variation, dirt near the ground and streaks under ledges. Nothing should look like flat plastic.

**Buildings:** real floor heights (3 m homes, 4.5 m ground-floor shops), window recesses, frames, doors, signs, balconies, gutters, air-con units, roof clutter and fire escapes. Use interior parallax on windows so rooms seem to exist. Kerbs, drains, bins, benches, cables, bus stops, bollards and parked cars make streets feel used.

**People:** the hardest part, so spend real effort here. About 1.60 to 1.95 m tall, realistic head-to-body ratio (roughly 1:7.5), skinned skeleton, separate head, hair, hands and layered clothes. Varied faces, ages, body shapes, skin tones, hair and outfits. Eyes blink and look at things. Blended animation for idle, walk, jog, sprint, turn, sit, talk, use phone, drive, surrender, kneel, cuffed walk, stumble and fall. Foot planting so feet do not slide.

**Nature:** instanced grass with wind near the camera, layered trees with billboards far away, a shoreline with foam, reflective water with depth colour.

**Post effects:** PC gets ambient occlusion, gentle bloom, colour grading and anti-aliasing. iPad gets grading, light bloom and MSAA only. No heavy film grain, no constant lens flare.

**Optional model slot:** build an `ASSETS` registry. Everything has a version made in code, so the game always works. If I provide `.glb` models or photo textures that I have the right to use, embed them and swap them in by name. Tell me at the end of Phase 1 which five models would improve realism the most.

**Be honest:** a single browser file will not match a big studio game, and true ray tracing will not run well on an iPad. Get as close as you can and never label something "ray traced" if it is not.

## 4. Performance budgets

| | PC High | iPad / Medium | Low |
|---|---|---|---|
| Target FPS | 60 | 60, never under 30 | 30+ |
| Draw calls | 500 | 220 | 140 |
| Triangles | 1.6M | 600k | 300k |
| Full 3D people | 60 | 28 | 16 |
| Moving vehicles | 40 | 18 | 10 |
| View distance | 2,500 m | 1,300 m | 700 m |
| Pixel ratio cap | 2 | 1.5 | 1 |

- Fixed 60 Hz simulation with an accumulator, at most 4 catch-up steps, and interpolated rendering.
- The world streams in 256 m chunks. Merge static meshes per chunk and material, instance props, use 3 levels of detail plus a far skyline. No single frame may spend more than 4 ms on streaming.
- The background simulation is time-sliced on the main thread, max 2 ms per frame. Do not depend on Web Workers, since some hosts block them.
- Dynamic resolution between 0.7 and 1.0 when frame time runs high.
- Pool objects. No allocation in per-frame code. Dispose of GPU resources when a chunk unloads.
- F3 opens a debug panel: FPS, frame ms, draw calls, triangles, memory, active people, sim ms. On touch, tap the version number five times.

## 5. Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move / steer | WASD | Left joystick |
| Look | Mouse (pointer lock) | Drag right side |
| Sprint | Shift | Push joystick to edge |
| Jump / vault | Space | Button |
| Crouch | C | Button |
| Interact, enter vehicle | E | Context button |
| Talk / command suspect | Q (hold for wheel) | Button (hold for wheel) |
| Aim / use item | Right mouse / left mouse | Aim toggle / use button |
| Item wheel | Tab | Hold item button |
| Radio and units | R | Radio button |
| Phone, map, cases | T, M, J | HUD buttons |
| Accelerate / brake | W / S | Pedals |
| Handbrake | Space | Button |
| Siren / lights | F / G | Buttons |
| Camera first/third person | V | Button |
| Pause | Esc | Button |

- Use pointer events only. `touch-action: none` on the play area. Targets at least 44 px. Respect safe areas.
- Hybrid mode: when a hardware key is pressed on a touch device, hide the joystick but keep drag-to-look and tap-to-use.
- **Stuck input fix, required.** One `releaseAllInputs()` function clears every joystick, button, key and pointer. Call it on `pointerup`, `pointercancel`, `lostpointercapture`, `blur`, `visibilitychange`, `pagehide`, rotation, resize, pause, every menu or overlay opening or closing, entering or leaving a vehicle, cutscenes and phone calls. Test every one of these.
- Settings: sensitivity, invert Y, left-handed layout, button size, aim assist (touch default on), camera shake, field of view.

## 6. The island

8,192 × 8,192 m map centred on 0,0, with about 38 km² of land and sea all around. X is east, Z is south. Same seed, same island. Driving coast to coast takes 4 to 5 real minutes at speed. The whole island is reachable with no loading screens.

| District | Centre (x, z) | People | Character |
|---|---|---|---|
| Midtown | 0, 300 | 900 | Glass offices, banks, Police HQ, Meridian Tower |
| Old Harbour | 900, 1100 | 620 | Brick warehouses, markets, bars, ferry terminal |
| Eastgate | 1700, 200 | 980 | Tower blocks, courtyards, corner shops |
| Ferrow Hill | -900, -500 | 320 | Large houses, gates, private security |
| Northbank | -200, -1400 | 760 | Suburbs, schools, parks |
| University Quarter | -1100, 700 | 560 | Campus, cafes, clinics, the main hospital |
| Copper Row | 2200, 1300 | 240 | Factories, rail yard, power station |
| Container Port | 2500, 2100 | 60 | Cranes, container maze, customs |
| Sandpiper Beach | -600, 2100 | 440 | Hotels, pier, promenade |
| Saltwick | -2600, 1700 | 360 | Fishing village, small harbour |
| Greenmarch | -2300, -200 | 280 | Farms, grain stores, straight country roads |
| Lowmarsh | 1500, -1500 | 200 | Wetland, scrapyards, hidden tracks |
| Larkspur | 2400, -2200 | 160 | Airport and motels |
| Highcairn | -1500, -2300 | 120 | Mountain pass, reservoir, ranger station |

Build hills up to 520 m at Highcairn, one river, two bridges, a ring motorway, main roads, side streets, alleys, a rail line, footpaths and a coast road. Roads form a graph with lanes, speed limits, junctions, traffic lights and parking. Four police stations: Midtown HQ, Old Harbour, Eastgate, Saltwick.

**Interiors:** every shop, bank, station, hospital and venue can be entered. Homes can be entered when invited, with a warrant, or when someone is in danger. Use at least 14 room templates with varied furniture and layouts, loaded as the door opens in under 0.4 s.

## 7. Time, weather and events

- 1 game minute = 2 real seconds, so a day is 48 real minutes. When nothing urgent involves me, I can speed time up ×4 or sleep. Speed drops to normal if I get a priority call.
- Weather: clear, cloudy, rain, fog, storm, heatwave. It changes gradually and matters. Wet grip is ×0.75, fog cuts witness range by half, storms stop boats and port deliveries.
- Island events, each with real effects: festival, football match, harvest, ferry strike, power cut, factory closure, storm, heatwave, hotel season, protest march. Average one every 3 game days, never two big ones together.
- Peaceful protest is legal. My job there is safety, not shutting it down.

## 8. The background simulation

### 8.1 Residents

6,000 persistent residents stored as typed arrays: 850 children, 600 retired, 4,550 working age. Each has a name, age, home, workplace, wage factor, money, debt, hunger, energy, temper, trust in police, grudges, nerve, crew membership, vehicle, record, schedule, and 3 to 8 relationships.

Three levels of detail, with the same person in all three:

| Tier | Where | What runs |
|---|---|---|
| Near | Within about 120 m, up to the people budget | Full body, animation, senses, conversation |
| Middle | Within 500 m | Simple figure following real paths |
| Far | Everywhere else | One update per 10 game minutes, about 5 residents per frame |

Promotion and demotion must never be visible, and must never change who someone is, what they carry, or where they were going. If I follow anyone, they really go to work, eat, shop and go home.

### 8.2 Tested starting values

I ran these in a headless test of 6,000 residents over many game days. Start here.

| Value | Number |
|---|---|
| Hunger lost per hour | 5 awake, 2 asleep (scale 0 to 100) |
| Meal restores | 32, eats when under 68 |
| Base meal price | $8 |
| Average day's wage | $120 × sector factor × personal factor (0.75 to 1.35) |
| Income tax | 18% |
| Rent per day | $26. Unpaid rent becomes debt |
| Pension / unemployment support / child support | $75 / $50 / $22 per day |
| Free food bank | 300 meals a day, for people under 35 hunger who cannot pay |
| Surprise bill | 1.2% chance a day, $150 to $900 |
| Debt relief | At $1,800 debt, reset to $720 |
| Spending | 22% of savings above $300, daily |
| Hiring | 35% of matching vacancies filled per day |

**Food:** farms make 9,000 meals a day, boats 3,000. Imports = `min(14000, 6000 × (price / 8)^1.6)`. Demand is about 18,000 a day. Target stock is 4 days, maximum 7.
Target price = `8 × clamp((targetStock / stock)^0.5, 0.6, 3)`. Each day the price moves 35% of the way to its target. Food must physically travel by boat or truck, so blocked roads and stolen trucks matter.

**Employers** (4,262 jobs, about 6% unemployment):

| Sector | Sites × staff | Wage factor |
|---|---|---|
| Farms | 14 × 25 | 0.95 |
| Fishing | 10 × 12 | 0.95 |
| Food plants | 8 × 25 | 1.00 |
| Shops and markets | 90 × 5 | 0.85 |
| Cafes, diners, bars | 70 × 6 | 0.80 |
| Port and logistics | 6 × 60 | 1.15 |
| Factories | 10 × 45 | 1.05 |
| Construction | 12 × 20 | 1.10 |
| Offices and banks | 30 × 18 | 1.35 |
| Power and water | 3 × 30 | 1.20 |
| Hospital and clinics | 4 × 60 | 1.25 |
| Schools | 7 × 20 | 1.10 |
| Police stations | 4 × 23 | 1.15 |
| Fire and rescue | 3 × 20 | 1.10 |
| Council | 2 × 50 | 1.10 |
| Transport | 10 × 23 | 0.95 |
| Hotels | 12 × 15 | 0.85 |

Private businesses start with 6 days of payroll in cash. Five days in the red closes them and staff really lose their jobs. After at least 12 days, a closed site has a 12% chance per day to reopen. Fuel, power, materials and medicine use the same stock-and-price idea with their own values.

### 8.3 Why crimes happen

Once per game hour, for each adult who is free:

```
hunger  = 45 × max(0, (35 - hunger) / 35)
money   = 26 if under 3 meals of cash, +12 if unemployed, +20 × min(1, debt / 1500)
temper  = personal temper (0 to 30, mostly low) + grudge (0 to 35, fades 15% a day)
crew    = 42 if in a criminal crew
nerve   = 0 to 28. +9 each time they get away with it, 0 when caught, fades 4% a day

pressure = hunger + money + temper + crew + nerve - 20 × trust - 25 × patrolPresence
chance   = 0.0048 × exp((pressure - 45) / 14) × timeOfDay
timeOfDay = 1.7 from 20:00 to 03:00, 0.5 from 03:00 to 07:00, otherwise 1. Retired people × 0.3
```

The biggest cause picks the type of crime. The person then plans it, travels there, does it and leaves, using the real world.

- `trust` and `patrolPresence` run 0 to 1. Trust starts between 0.4 and 0.75 and drifts to 0.55 by 2% of the gap per day.
- A solved case gives its victim +0.04 trust. An unsolved one gives -0.06, and serious unsolved crimes leave a grudge of 14.
- Average patrol presence is 0.3. It is a limited resource: more officers in one district means fewer elsewhere.

### 8.4 Results to match

| Situation | Crimes per day in my test |
|---|---|
| First 5 days | about 22 |
| Settled, 40% of crimes solved | 34 to 46 |
| Only 15% solved | 49 to 65 |
| 65% solved, minor offenders helped | 26 to 30 |
| 40% solved, more patrols (0.5) | 24 to 33 |
| Six-day storm (no boats or imports, farms at half) | Food about $12, then food theft jumps from 0 to about 48 a day for around 10 days, then fades |
| All factories close for 5 to 6 weeks | Unemployment 6% to 16%, money crime rises, then recovers after they reopen |

Add a headless `runSoak(days, policy)` in DEBUG that prints this table. If you add systems that move these results, retune CONFIG until they fit again. On top of crimes, add about 24 non-crime calls a day, so the desk gets roughly one call per real minute.

### 8.5 A constant island

When I come back after closing the game, run the time I was away through the Far simulation, up to 3 game days, behind a short "While you were off duty" report: crimes, arrests, prices, openings, closures and news. A setting turns this off.

**Island Monitor** (at HQ, and in the phone at higher ranks): live map with layers for food, prices, jobs, trust, patrols, crime and power, plus graphs over time. Tap any resident I legitimately know about to see what the police know, not everything the game knows.

## 9. The emergency desk

A real desk in a real control room, with a ringing phone, a map wall and a radio. I can walk up and sit down any time I am on duty.

**A call:** I pick up. The caller speaks in subtitles, with optional browser speech. What they know comes from what truly happened and what they could see, so they can be wrong, scared or lying. I choose questions:

- Where are you? What happened? Is anyone hurt? Any weapons? Can you describe them? Which way did they go? Are you safe?

Each question takes a few seconds and the world carries on meanwhile. Then I set the type and priority, and pick a response:

1. **Send units:** choose who, how many, and lights or quiet.
2. **Take it myself:** I stand up and go, with no loading screen and no teleport.
3. **Give advice, pass to ambulance or fire, or close it.**

Calls I ignore are taken by AI dispatchers at average skill, so the island keeps working.

| Priority | Meaning | Examples |
|---|---|---|
| 1 | Life at risk | Armed robbery, crash with injuries, hostage |
| 2 | Serious, happening now | Burglary in progress, fight, dangerous driver |
| 3 | Needs an officer | Past theft, vandalism, suspicious van |
| 4 | Low | Noise, lost property, advice |

Include tricky calls: misdials, pranks, people who cannot talk freely, repeat callers with a real pattern, two callers describing one event differently, and one call that connects to a bigger case.

I am scored on correct location, right priority, right response, useful questions and care for the caller. Show the breakdown afterwards.

## 10. Types of work

At least 26 incident types. Each needs its own cause, behaviour, evidence and ending.

- **Money and food:** shoplifting, pickpocketing, burglary, shop robbery, bank robbery, truck theft, car theft, fraud, scams, illegal fishing.
- **Temper:** fights, vandalism, arson, neighbour disputes, dangerous driving, threats.
- **Crews:** smuggling, protection rackets, stolen car trade, counterfeit goods, warehouse break-ins, witness intimidation.
- **Not crimes:** crashes, missing people, welfare checks, medical emergencies, boat rescue, lost hikers, animals on roads, crowd safety, power cut traffic control.
- **Traffic:** speeding, red lights, unsafe vehicles, drink driving checks.

I can also just notice things: a broken window, someone running, a van parked in the wrong place for two days.

## 11. Meeting suspects

I always have options: talk, call backup, follow quietly, block exits, chase or use force. Suspects may give up, talk, run, hide, drive off, fight or take a hostage. They tire, use alleys, change clothes and go to people they know.

**Compliance** (0 to 100), re-rolled after each clear command:

```
45 + 15 calm command (or +6 shouted) + 10 per extra officer (max 3) + 12 robot partner
+ 14 exits blocked + 14 taser aimed + 18 firearm aimed + 12 exhausted
+ 30 × (trust - 0.5) - 0.35 × desperation - 15 if armed - 8 if crew member
```

At 65 or more they surrender. From 40 to 64 they hesitate or stall. Under 40 they run or fight. For reference: a lone shoplifter scores about 53, the same person tired and cornered 79, an armed robber facing me alone 24, and that robber calmly surrounded by four officers 77.

**Wanted level is on them, not me.** Suspects carry 1 to 5 stars, which decide what I may authorise:

| Stars | Allowed |
|---|---|
| 1 | Foot chase, stop and talk |
| 2 | Car pursuit, 2 extra units |
| 3 | Roadblocks, spike strips, robot tracking |
| 4 | Helicopter, armed units |
| 5 | Tactical team, district lockdown |

When I lose sight, the search area grows from their last known position at their real speed. Witnesses, cameras and phone reports shrink it. The suspect truly is somewhere in the world; never teleport them.

**Tools**

| Tool | Effect | Range | Notes |
|---|---|---|---|
| Handcuffs | Arrest | 1.5 m | Needs surrender or a takedown |
| Pepper spray | Dazed 6 s | 4 m | Blows back in wind |
| Taser | Down 5 s | 8 m | 2 shots |
| Baton | 18 damage | 1.8 m | |
| Beanbag gun | 25 damage, knockdown | 25 m | From rank 3 |
| Pistol | 30 damage | 50 m | 15 rounds |
| Carbine | 26 damage | 150 m | Armed units |
| Smoke / flash | Blocks sight / stuns 4 s | 20 m throw | Tactical only |

People have 100 health, vests add 50. Limb hits slow people down. Deadly force is only justified against an immediate threat to life. Every use of force creates a report. Unjustified force, stops without a reason and wrongful arrests lower trust and open an Internal Affairs review, which can suspend, demote or restrict me. Body-camera footage uses what really happened.

**After an arrest** I choose: charge, caution, or refer to help (food, work, debt or counselling support). In my test, helping minor offenders cut crime more over time than jailing everyone. Sentences by severity (levels 0 to 3) are 1, 2, 4 and 9 game days. Chance of each level: food 90/10/0/0%, money 55/30/12/3%, temper 60/32/8/0%, crew 0/35/45/20%. People come back out, remember me, and may change or not.

## 12. Vehicles

| Vehicle | Top speed | 0-100 km/h | Health |
|---|---|---|---|
| Patrol car | 210 km/h | 6.8 s | 1,000 |
| Unmarked car | 225 km/h | 6.0 s | 900 |
| Patrol SUV | 185 km/h | 8.2 s | 1,300 |
| Motorbike | 230 km/h | 4.2 s | 450 |
| Tactical van | 145 km/h | 13 s | 2,800 |
| Patrol boat | 85 km/h | n/a | 1,400 |
| Helicopter | 240 km/h | n/a | 1,200 |

Also 12 civilian vehicles, plus buses, trucks, ambulances and fire engines. Cars need weight, suspension, tyre grip, body roll, skids, visible damage, glass, lights, indicators, seats, fuel and good engine sound. Provide an "assisted" and a "realistic" handling setting.

Traffic obeys lanes, lights and limits, pulls over for sirens, reacts to crashes, and carries real residents to real places. Pursuits support roadblocks, spike strips, safe spin-out nudges, helicopter spotlight and calling it off when the public is at risk. Traffic stops include plate checks, documents and conversation.

## 13. Detective work

Every crime writes a hidden `CrimeRecord`: who, why, when, route, tools, vehicle, items taken, who saw it, which cameras covered it and what was left behind. **All evidence comes from that record. Never invent clues at random.**

| Evidence | Weight |
|---|---|
| DNA | 0.40 |
| Clear camera footage | 0.35 |
| Stolen item found | 0.35 |
| Fingerprints | 0.30 |
| Vehicle plate | 0.25 |
| Phone location | 0.18 |
| Reliable witness | 0.15 |
| Partial footage | 0.12 |
| Motive | 0.12 |
| Confession, checked against facts | 0.45 |

Case strength = `100 × (1 - product of (1 - weight))`. I need 45 to charge. Chance of conviction = `clamp(1 / (1 + exp(-(strength - 62) / 8)), 0.05, 0.97)`. Clear footage plus the stolen item gives 58 and a 37% chance; adding fingerprints raises it to 70 and about 74%.

- **Crime scene:** walk it, photograph, collect, tape off. Rain and time damage evidence.
- **Interviews:** residents know only what they really saw. Reliability depends on distance, light, stress and trust. Suspects lie in ways that evidence can contradict. Threats give false confessions that collapse in court.
- **Case board:** pin people, places and evidence, draw links, see contradictions, name a suspect. The game never confirms I am right before court.
- **Surveillance:** follow, stake out, request phone or camera records, get warrants with enough evidence.
- **The Thread** opens after a case closes. Show it as a clean chain of real events from the simulation log. Each link offers real actions where they make sense: extra patrols, a food delivery, a job scheme, a business inspection, a crew investigation.

## 14. Criminal crews

Three crews with bosses, lieutenants, members, money, territory, vehicles, stash houses and rivalries: **Tidewater** (smuggling by sea), **Copperline** (cars and warehouses), **The Ledger** (fraud and corruption). They start with 82 members in total and recruit from people who are broke and distrust the police.

They run real operations inside the economy, adapt to my patrols, bribe, threaten witnesses and replace arrested leaders. Taking one down is a long case: small arrests, informants, surveillance, financial records, raids. A crew left alone grows. A crew destroyed leaves a gap that another may fill.

## 15. Counter-terrorism

A fictional extremist cell, **Null Hour**, wants to switch the island off. Its beliefs are invented. Never connect it, or any threat, to a real religion, country, ethnicity, party or group.

At most one cell is active. The first forms after day 3. It moves through stages of about 0.8 game days each, and every stage leaves real traces I can find:

| Stage | Example traces |
|---|---|
| Recruit | Someone cuts off friends, unusual meetings |
| Fund | Odd transfers, a string of robberies |
| Acquire | Stolen uniforms, a stolen truck, missing keycards |
| Scout | The same van near one building, filming entrances |
| Move | A rented warehouse goes quiet, phones switch off |
| Strike | The operation begins |

Intelligence arrives as tips, patrol notes and case links, some of it wrong. I must decide: watch longer, arrest early with weak evidence, protect a target, or raid.

**Operations:** hostages in Meridian Tower, ferry takeover, power station blackout, port seizure, airport siege, bank siege. I can lead from the command vehicle or go in with the team.

- **Plan:** floor plan, cameras, entry points, up to 3 teams of 4, tools, sniper watch, go signal.
- **Negotiate:** talk, stall, trade, build trust, learn numbers and positions.
- **Enter:** stack, breach, clear, check corners, identify before firing, secure, rescue.
- **Devices:** an abstract circuit logic puzzle with 3 mistakes allowed and no countdown. Never show or describe real construction, chemicals or methods.

There is no fail screen. A blackout really cuts power, closes shops, spoils food and changes the island for days.

## 16. Officers, command and career

92 officers with names, skills, stress, relationships and shifts, about 30 on duty at once. They patrol, answer calls, make mistakes, get hurt and improve. I can order units by radio, wheel or map: patrol, respond, surround, search, block, follow, hold, stand down.

**My partner, UNIT-9:** a police robot with a chrome body, a CRT-screen face with pixel expressions, and a hover base with a coloured ring. Render it in the same realistic materials as everything else: brushed metal, scratches, reflections, a glowing screen. It scans evidence, tracks scent and heat, translates, carries kit and lights dark places. Its face shows how it reads a situation. If I attach my robot sprites, match them closely. A setting lets me patrol without it.

**Service Rating** starts at 1000 and measures skill honestly:

```
expected = 1 / (1 + 10^((difficulty - rating) / 400))
rating  += K × (result - expected)      K = max(16, 48 - 0.4 × calls handled)
```

`result` runs from 0 to 1 across safety, correct decisions, evidence, public trust and efficiency. Difficulty runs from 700 (parking) to 2200 (siege). Calls more than 300 below my rating can never raise it, so easy tickets cannot be farmed.

| Rank | Rating | Unlocks |
|---|---|---|
| Constable | 0 | Patrol, traffic, desk |
| Senior Constable | 1050 | Unmarked car, detective cases |
| Sergeant | 1200 | Command 4 units, boat, beanbag gun |
| Inspector | 1350 | Tactical team, warrants, crew cases |
| Superintendent | 1500 | Helicopter, district budgets, island-wide operations |
| Chief | 1650 | Full budget, policy, staffing |

Each rank also needs a minimum number of varied cases: 10, 25, 50, 90, 150. No work is taken away at higher ranks; the Chief can still answer the phone or walk a beat.

As Chief I set patrol levels, training, equipment, community work and priorities. Budget is limited, and results show up in the simulation weeks later.

## 17. My own life

Light, never a chore. Food, energy and stress affect stamina, aim steadiness and conversation options, but never kill me. I eat at real places at real prices, earn real wages ($140 a day as Constable, rising to $420 as Chief), rent or buy a home, own a car, choose clothes, and make friends who have their own lives. Off duty I can fish, swim, drive, watch the match or do nothing. If I catch a crime off duty, I can call it in or step in.

## 18. Interface and sound

**Look:** a clean, modern police system. Slim, quiet and readable, like real in-car software, with frosted dark panels, one blue accent, amber for warnings and red only for danger. Support light and dark modes. The HUD fades when not needed. Text at least 14 px.

**HUD:** minimap, radio subtitles, current task, partner status, tool, stamina and health only when changing.

**Screens:** title with a live view of the island, save slots, control room, phone, map, radio, case board, Thread view, custody desk, garage, locker, Island Monitor, career, news, settings, help.

**First shift tutorial:** learn by doing one small case. Skippable.

**Sound** is made with Web Audio: engines by RPM, tyres by surface, sirens with distance and echo off buildings, footsteps, weather, sea, crowds, birds, radio chatter with a filter, phone tones, doors, and different room acoustics. Subtle adaptive music for calm, chase, investigation and siege. Separate volume sliders. Unlock audio on the first tap.

**Accessibility:** subtitles, text size, colour-blind safe markers, reduced motion, hold or toggle options, flashing-light reduction for sirens.

## 19. Saving

- IndexedDB with 3 slots plus autosave every 60 seconds, after key events, and when the page is hidden. Settings go in `localStorage`. Wrap all storage in try/catch and warn me if saving fails.
- Save the seed plus changes, not the whole world: residents, relationships, businesses, prices, open crimes, cases, evidence, crews, cells, officers, vehicles, weather, time and my position.
- Version number and migrations, so updates never break old saves.
- Export and import a save as a file. Reset needs a confirmation.

## 20. Build phases

Every phase must also pass the checks in section 21.

**Phase 1: First Shift.** Full island terrain, coast, roads and district massing. Midtown and Old Harbour at real detail. Realistic lighting, sky, day and night. One high-quality officer, varied pedestrians, walking and driving, patrol car, streaming, all three control modes, save, settings, quality presets. One full loop: the desk phone rings, I answer, drive there, chase a shoplifter on foot, talk or cuff, return to the station, get paid.
- [ ] I can drive across the whole island with no loading screen or holes in the ground
- [ ] The complete loop works on keyboard and on touch
- [ ] Screenshots at noon, sunset, night and street level look realistic, not toy-like

**Phase 2: The Living Island.** 6,000 residents, homes, jobs, hunger, food chain, prices, businesses, three detail tiers, traffic with real people, catch-up time, Island Monitor, `runSoak`.
- [ ] I can follow any resident for a full day and it makes sense
- [ ] A 120-day soak is stable and food supply keeps up
- [ ] Forcing a six-day storm raises food prices as in section 8.4

**Phase 3: Crime and Calls.** Crime from causes, CrimeRecords, the full desk, 14 incident types, AI dispatchers and officers, radio orders, UNIT-9.
- [ ] Every criminal existed before their crime and has a reason in the log
- [ ] Soak results match the table in section 8.4
- [ ] "Take it myself" and "Send units" both resolve every incident type

**Phase 4: Pursuit and Force.** Compliance, wanted stars, search areas, vehicle chases, damage, traffic stops, tools, custody, charge or caution or help, Internal Affairs.
- [ ] Suspects lost in a chase can still be found where they really went
- [ ] Wrongful force has consequences, and talking works as a real option

**Phase 5: Detective.** Evidence, scenes, interviews, case board, warrants, court, the Thread and its actions. Bring the total to 26 incident types.
- [ ] 20 random cases can each be solved from evidence alone
- [ ] Every Thread shows true causes from the simulation

**Phase 6: Whole Island Detail.** All 14 districts at full quality, 14+ interiors, all weather, sea, boats, helicopter, island events.
- [ ] Every district is recognisable from one screenshot
- [ ] Frame budgets hold in the busiest spot of each district

**Phase 7: Crews.** Three crews, territories, operations, informants, surveillance, raids, adaptation.
- [ ] A crew ignored for 30 days grows, and one targeted for 30 days shrinks

**Phase 8: Counter-Terror.** Null Hour stages, intelligence, planning, negotiation, tactical team, all six operations, aftermath.
- [ ] A cell can be stopped at every stage
- [ ] Each operation can end by negotiation, by raid, or badly, and the island continues in all three

**Phase 9: Career and Life.** Ranks, rating, budgets, Chief policies, officer stories, home life, news.
- [ ] Simulated weak, average, expert and fast-improving players reach sensible ratings
- [ ] Repeating easy tickets cannot raise rank

**Phase 10: Polish.** Realism pass on people, faces, animation, materials, light and sound. Tutorial, accessibility, balance, memory and performance. Fix everything in `PROGRESS.md`.
- [ ] 2 hours of continuous play with no memory growth problem, no crash and no stuck state

## 21. Checks for every phase

- [ ] Script syntax check passes and there are zero console errors
- [ ] Opened and played in a real browser at 1280 × 800, 820 × 1180 and 1180 × 820
- [ ] Screenshots inspected for clipping, floating objects, flat lighting, overlapping or cut-off UI
- [ ] Every input release case in section 5 tested, with no stuck joystick or button
- [ ] Save, reload and continue works, including a save from the previous phase
- [ ] Budgets in section 4 measured and reported with real numbers. Say so if the real iPad frame rate could not be tested
- [ ] Nothing earlier is broken
- [ ] No emoji, no real brands, no dead buttons

After each phase, report briefly: what was added, how to try it, what you measured, what is still weak, and "say continue for Phase N".

---
## Changes from the player after the spec

- "DO ALL": build all phases unattended, without stopping for "continue" (overrides section 0 rule 2 and the one-phase rule).
- Do not ask questions or permission while they are away.
- three.js, with great care over assets. Quality first, no time limit; apply the quality-check standard.
- Run long tasks (tests, soaks, renders) in the background while coding.
- **The whole island is one city.** Districts touch each other and fill all the land between the centres in section 6, each with its own character. Only the Highcairn mountain, the river, parks, the Greenmarch farm core and the Lowmarsh wetland stay open. This replaces the empty countryside between districts.
