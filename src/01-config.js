// ===== CONFIG =====
// Every balance number lives here. Units are in the comments.
const VERSION = '1.0.0';
const CONFIG = {
  seed: 4721,                     // default island seed; same seed, same island
  time: {
    realSecPerGameMin: 2,         // 1 game minute = 2 real seconds
    fast: 4,                      // speed-up factor when nothing urgent is happening
    sleepFactor: 60,              // speed while asleep
    startHour: 14.2,              // first shift starts mid-afternoon
  },
  quality: {                      // section 4 budgets
    high:   { fps:60, people:60, mid:170, cars:40, view:2500, dpr:2,   cascades:3, shadowFar:380, msaa:4, stars:7000, hiCars:11, dress:1.6, mural:4096, lod:0.85, shadow:2048, lights:12, detail:190, floors:3, sh:2, texSize:512, trees:84000, treeNear:52, grass:26000, grassR:30, ao:true,  bloom:true, farStep:4 },
    medium: { fps:60, people:28, mid:70,  cars:24, view:1100, dpr:1.5, cascades:2, shadowFar:190, msaa:4, stars:2600, hiCars:3, dress:0.32, mural:2048, lod:0.45, shadow:1024, lights:6,  detail:54,  floors:1, sh:1, texSize:256, trees:26000,  treeNear:17, grass:5200,  grassR:16, ao:false, bloom:true, farStep:8 },
    low:    { fps:30, people:16, mid:34,  cars:14, view:700,  dpr:1,   cascades:1, shadowFar:110, msaa:0, stars:2600, hiCars:2, dress:0.14, mural:2048, lod:0.45, shadow:1024, lights:3,  detail:32,  floors:0, sh:0, texSize:256, trees:9000,  treeNear:7, grass:0,     grassR:0,  ao:false, bloom:false, farStep:8  },
  },
  render: { near:0.12, dynMin:0.7, dynMax:1.0, slowMs:19, fastMs:14, propR:190, propRShadow:60 },
  sim: {
    hz:60, maxSteps:4,            // fixed step simulation
    budgetMs:2,                   // max background simulation time per frame
    streamMs:4,                   // max streaming time per frame
    farStepMin:10,                // far residents update every 10 game minutes
    nearR:120, midR:500,          // detail tier distances, metres
    awayDaysMax:3,                // catch-up limit, game days
  },
  player: {
    height:1.80, radius:0.32,
    walk:1.65, jog:3.6, sprint:6.6, crouch:1.1,   // m/s
    accel:14, jump:4.3, gravity:9.81, vault:1.15,
    stamina:100, drain:9, regen:14,               // per second
    health:100, vest:50, regenHealth:0.6,         // slow recovery per second when safe
    camDist:3.1, camHeight:1.58, camSide:0.45, fov:62,
    hospitalHours:9,                              // time lost when badly hurt
  },
  island: { size:8192, grid:8, chunk:256, sea:0, scale:1.245 },
  districts: [ // id, name, centre x z, people, radius, street angle, grid spacing x z, style
    { id:0,  name:'Midtown',            x:0,     z:300,   pop:900, r:440, ang:0.06,  gx:104, gz:84, style:'office',  char:'Glass offices and banks' },
    { id:1,  name:'Old Harbour',        x:900,   z:1100,  pop:620, r:345, ang:-0.22, gx:82,  gz:66, style:'brick',   char:'Brick warehouses and bars' },
    { id:2,  name:'Eastgate',           x:1700,  z:200,   pop:980, r:440, ang:0.18,  gx:112, gz:100,style:'towers',  char:'Tower blocks and corner shops' },
    { id:3,  name:'Ferrow Hill',        x:-900,  z:-500,  pop:320, r:340, ang:0.35,  gx:118, gz:104,style:'villas',  char:'Large houses behind gates' },
    { id:4,  name:'Northbank',          x:-200,  z:-1400, pop:760, r:460, ang:-0.12, gx:112, gz:74, style:'suburb',  char:'Suburbs, schools and parks' },
    { id:5,  name:'University Quarter', x:-1100, z:700,   pop:560, r:355, ang:0.12,  gx:96,  gz:88, style:'campus',  char:'Campus, cafes and the hospital' },
    { id:6,  name:'Copper Row',         x:2200,  z:1300,  pop:240, r:370, ang:-0.08, gx:138, gz:112,style:'factory', char:'Factories and the power station' },
    { id:7,  name:'Container Port',     x:2500,  z:2100,  pop:60,  r:300, ang:0.78,  gx:150, gz:120,style:'port',    char:'Cranes and container stacks' },
    { id:8,  name:'Sandpiper Beach',    x:-600,  z:2100,  pop:440, r:350, ang:0.05,  gx:104, gz:70, style:'resort',  char:'Hotels, pier and promenade' },
    { id:9,  name:'Saltwick',           x:-2600, z:1700,  pop:360, r:300, ang:0.5,   gx:74,  gz:62, style:'fishing', char:'Fishing village' },
    { id:10, name:'Greenmarch',         x:-2300, z:-200,  pop:280, r:400, ang:0.0,   gx:112, gz:94, style:'farm',    char:'Farms and grain stores' },
    { id:11, name:'Lowmarsh',           x:1500,  z:-1500, pop:200, r:330, ang:-0.3,  gx:92,  gz:80, style:'marsh',   char:'Wetland and scrapyards' },
    { id:12, name:'Larkspur',           x:2400,  z:-2200, pop:160, r:330, ang:0.1,   gx:140, gz:110,style:'airport', char:'Airport and motels' },
    { id:13, name:'Highcairn',          x:-1500, z:-2300, pop:120, r:250, ang:0.25,  gx:110, gz:92, style:'mountain',char:'Mountain pass and reservoir' },
  ],
  roads: { // half width of carriageway, footpath width, speed limit m/s, lanes each way
    motorway: { hw:11,  walk:0,   v:31, lanes:2 },
    main:     { hw:6.6, walk:3.4, v:15, lanes:2 },
    street:   { hw:4.7, walk:2.5, v:11, lanes:1 },
    country:  { hw:3.9, walk:0,   v:22, lanes:1 },
    track:    { hw:2.6, walk:0,   v:9,  lanes:1 },
  },
  pop: {
    n:6000, children:850, retired:600,
    hungerAwake:5, hungerSleep:2,      // hunger lost per hour
    mealRestore:32, eatUnder:68, mealPrice:8,
    wage:120, wageMin:0.75, wageMax:1.35, tax:0.18,
    rent:26, pension:75, dole:50, childSupport:22,
    foodBankMeals:300, foodBankHunger:35,
    utilities:2,                     // power and fuel per adult per day at normal prices
    billChance:0.012, billMin:150, billMax:900,
    debtCap:1800, debtReset:720,
    spendRate:0.22, spendAbove:300,    // of savings above this, daily
    spendAboveJobless:40,         // people out of work run their savings down to this
    hireRate:0.35,
    trustMin:0.4, trustMax:0.75, trustHome:0.55, trustDrift:0.02,
    walkSpeed:1.38, driveSpeed:12.5,   // m/s, used for trip lengths
    walkMax:260,                       // walk if a trip is shorter than this, metres
    carOwn:0.52,
  },
  food: {
    farms:9000, boats:3000, importMax:14000, importBase:6000, importExp:1.6,
    targetDays:4, maxDays:7, priceExp:0.5, priceLo:0.6, priceHi:3, priceStep:0.35, demand:18000,
    scarceDays:2, scarceMin:0.26,  // below this much stock some shelves are empty
  },
  goods: { // same stock-and-price idea for other goods: daily use, daily supply, base price
    fuel:     { use:4200, supply:4400, base:1.7, exp:0.45 },
    power:    { use:9000, supply:9300, base:0.2, exp:0.6 },
    materials:{ use:2600, supply:2700, base:42,  exp:0.4 },
    medicine: { use:900,  supply:930,  base:14,  exp:0.5 },
  },
  sectors: [ // name, sites, staff per site, wage factor, private business, opening hours
    { k:'farm',    n:'Farm',              sites:14, staff:25, wage:0.95, priv:1, open:[5.5,15.5] },
    { k:'fishing', n:'Fishing boat',      sites:10, staff:12, wage:0.95, priv:1, open:[4.5,13.5] },
    { k:'plant',   n:'Food plant',        sites:8,  staff:25, wage:1.00, priv:1, open:[6,16] },
    { k:'shop',    n:'Shop',              sites:90, staff:5,  wage:0.85, priv:1, open:[7.5,21] },
    { k:'cafe',    n:'Cafe or bar',       sites:70, staff:6,  wage:0.80, priv:1, open:[7,23.5] },
    { k:'port',    n:'Port and logistics',sites:6,  staff:60, wage:1.15, priv:1, open:[6,18] },
    { k:'factory', n:'Factory',           sites:10, staff:45, wage:1.05, priv:1, open:[7,17] },
    { k:'build',   n:'Construction',      sites:12, staff:20, wage:1.10, priv:1, open:[7,16] },
    { k:'office',  n:'Office or bank',    sites:30, staff:18, wage:1.35, priv:1, open:[8.5,17.5] },
    { k:'power',   n:'Power and water',   sites:3,  staff:30, wage:1.20, priv:0, open:[0,24] },
    { k:'hospital',n:'Hospital or clinic',sites:4,  staff:60, wage:1.25, priv:0, open:[0,24] },
    { k:'school',  n:'School',            sites:7,  staff:20, wage:1.10, priv:0, open:[7.5,16] },
    { k:'police',  n:'Police station',    sites:4,  staff:23, wage:1.15, priv:0, open:[0,24] },
    { k:'fire',    n:'Fire and rescue',   sites:3,  staff:20, wage:1.10, priv:0, open:[0,24] },
    { k:'council', n:'Council',           sites:2,  staff:50, wage:1.10, priv:0, open:[8.5,17] },
    { k:'transport',n:'Transport depot',  sites:10, staff:23, wage:0.95, priv:0, open:[5,22] },
    { k:'hotel',   n:'Hotel',             sites:12, staff:15, wage:0.85, priv:1, open:[0,24] },
  ],
  biz: { cashDays:6, redDays:5, reopenAfter:12, reopenChance:0.12, noise:0.16, margin:1.17 },
  crime: { // section 8.3
    hungerUrge:2.6,               // hungry people act sooner
    hungerFirst:2.2,              // hunger outranks other motives when choosing the crime
    cool:0.5, coolCrew:3.4, coolFood:0.6,   // game days someone lies low after a crime
    temperPow:8.5,                // higher means calmer people
    base:0.0048, k:14, mid:45,
    hunger:45, hungerAt:35, broke:26, brokeMeals:3, jobless:12, debt:20, debtAt:1500,
    grudgeMax:35, grudgeFade:0.15, crew:42, nerveMax:36, nerveGain:18, nerveFade:0.08,
    trust:20, patrol:25, patrolAvg:0.3,
    night:1.7, dawn:0.5, retired:0.3,
    solvedTrust:0.04, unsolvedTrust:-0.06, grudgeAdd:14,
    solveBase:0.40,               // clear-up rate of the AI force before my work
    otherCalls:24,                // non-crime calls a day
    memory:14,                    // game days before an unsolved case goes cold
  },
  sentence: { // chance of level 0..3 by cause; days served by level
    food:[0.90,0.10,0,0], money:[0.55,0.30,0.12,0.03], temper:[0.60,0.32,0.08,0], crew:[0,0.35,0.45,0.20],
    days:[1,2,4,9],
  },
  comply: { base:45, calm:15, shout:6, officer:10, officerMax:3, robot:12, blocked:14, taser:14, gun:18, tired:12,
            trust:30, desperate:0.35, armed:15, crew:8, yes:65, stall:40 },
  tools: { // damage, range m, capacity, minimum rank index
    cuffs:  { n:'Handcuffs',    dmg:0,  range:1.9, cap:0,  rank:0 },
    spray:  { n:'Pepper spray', dmg:0,  range:4,   cap:6,  rank:0, stun:6 },
    taser:  { n:'Taser',        dmg:0,  range:8,   cap:2,  rank:0, stun:5 },
    baton:  { n:'Baton',        dmg:18, range:1.9, cap:0,  rank:0 },
    beanbag:{ n:'Beanbag gun',  dmg:25, range:25,  cap:6,  rank:2, stun:3 },
    pistol: { n:'Pistol',       dmg:30, range:50,  cap:15, rank:0 },
    carbine:{ n:'Carbine',      dmg:26, range:150, cap:30, rank:3 },
    flash:  { n:'Flash device', dmg:0,  range:20,  cap:2,  rank:3, stun:4 },
    torch:  { n:'Torch',        dmg:0,  range:0,   cap:0,  rank:0 },
  },
  evidence: { dna:0.40, camera:0.35, item:0.35, prints:0.30, plate:0.25, phone:0.18, witness:0.15, partial:0.12, motive:0.12, confession:0.45,
              charge:45, mid:62, k:8, lo:0.05, hi:0.97, rainDecay:0.05, decay:0.012 }, // decay per game hour
  rating: { start:1000, scale:400, kMin:16, kMax:48, kFall:0.4, farm:300,
            diff:{ parking:700, traffic:850, minor:950, standard:1100, serious:1350, chase:1450, crew:1650, siege:2200 } },
  ranks: [
    { n:'Constable',         rating:0,    cases:0,   kinds:0,  pay:140, unlock:'Patrol, traffic and the desk' },
    { n:'Senior Constable',  rating:1050, cases:10,  kinds:4,  pay:180, unlock:'Unmarked car and detective cases' },
    { n:'Sergeant',          rating:1200, cases:25,  kinds:7,  pay:230, unlock:'Command four units, patrol boat, beanbag gun' },
    { n:'Inspector',         rating:1350, cases:50,  kinds:10, pay:290, unlock:'Tactical team, warrants, crew cases' },
    { n:'Superintendent',    rating:1500, cases:90,  kinds:14, pay:350, unlock:'Helicopter, district budgets' },
    { n:'Chief',             rating:1650, cases:150, kinds:18, pay:420, unlock:'Full budget, policy and staffing' },
  ],
  wantedNeeds: ['', 'Foot chase, stop and talk','Car pursuit, two extra units','Roadblocks, spike strips, robot tracking','Helicopter, armed units','Tactical team, district lockdown'],
  crews: [
    { k:'tidewater',  n:'Tidewater',  trade:'Smuggling by sea',        home:[1,9,7],  members:30, colour:'#3f8f9c' },
    { k:'copperline', n:'Copperline', trade:'Cars and warehouses',     home:[6,2,11], members:30, colour:'#b8763a' },
    { k:'ledger',     n:'The Ledger', trade:'Fraud and corruption',    home:[0,3,8],  members:22, colour:'#8b84b8' },
  ],
  crewSim: { sizeBase:36, sizeTerr:7, // most members a crew can hold: base + per district held
    opChance:0.09, recruitBase:0.13, income:85, upkeep:46, heatFade:0.92, takeover:0.1, territoryStep:0.03 },
  terror: { firstDay:3, stageDays:0.8, startChance:0.10, cooldown:12, members:[7,11], leadChance:0.5, falseLead:0.25, mistakes:3 },
  force: { n:92, duty:30, stress:0.12, budgetDay:26000, patrolCost:7000, trainCost:3200, kitCost:2600, communityCost:3400 },
  weather: { // chance weight, wet grip, witness range, wind m/s, cloud
    clear:    { w:34, grip:1,    see:1,    wind:3,  cloud:0.18, rain:0,   fog:0.00008 },
    cloudy:   { w:28, grip:1,    see:0.95, wind:5,  cloud:0.62, rain:0,   fog:0.00013 },
    rain:     { w:18, grip:0.75, see:0.75, wind:7,  cloud:0.88, rain:0.7, fog:0.00035 },
    fog:      { w:7,  grip:0.92, see:0.5,  wind:1,  cloud:0.70, rain:0,   fog:0.0042 },
    storm:    { w:6,  grip:0.75, see:0.55, wind:17, cloud:1.0,  rain:1,   fog:0.0007 },
    heatwave: { w:7,  grip:1,    see:1,    wind:1.5,cloud:0.05, rain:0,   fog:0.00016 },
  },
  events: { every:3, list:['festival','match','harvest','ferrystrike','powercut','closure','storm','heatwave','season','march'] },
  life: { hungerPerHour:3.4, energyPerHour:4.2, stressPerCall:4, rentRoom:30, homePrice:14000, carPrice:5200 },
  audio: { master:0.8, sfx:0.9, music:0.45, voice:0.9, ambience:0.7 },
  save: { slots:3, every:60, version:3 },
};
const DAY = 1440; // game minutes in a day
