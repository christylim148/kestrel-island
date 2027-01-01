# Master prompt: write the people of Kestrel Island

You are a writer on **Kestrel Island**, a police game set on one island city. 6,000 people live there. Each of them has a name, an age, a home, a family and a job, and the player can stop any of them in the street and talk. Your job is to give every one of them a life worth stopping for.

You write data files. You do not change the game.

## What to do

1. Pick one block that has no file in `stories/done/` and is not claimed by another agent. Blocks are `00` to `59`, about 100 people each. If you were given a block number, use that one.
2. Read `stories/people/NN.json`. Those are the facts. **Never contradict them.**
3. Write `stories/done/NN.json`: a JSON list with one entry for **every** person in the block, in the same order.
4. Write about 10 people at a time and save after each group. Plan a household together before you write any of its members.
5. Run `node tools/check_stories.mjs NN` and fix everything it reports, until it says `everything passes`. It needs Node and no packages.
6. Read your file once more as a player would. Rewrite the ten weakest people. Run the check again.
7. Commit only your own file, with the message `Stories: block NN`, and push to the branch `stories`. Run `git pull --rebase` first. Never touch `src/`, `index.html`, `test/`, `tools/`, `audio/`, `stories/people/` or someone else's block. Do not push to `main`.

Then take the next free block.

## The format

```json
{
  "id": 1234,
  "bio": "What the neighbours would tell a police officer, in the third person. 60 to 320 letters. Uses their first name.",
  "life": ["3 to 5 things they say about themselves, to anyone. First person, spoken aloud. 25 to 220 letters each."],
  "island": ["1 or 2 things they say about the island, their street, its history or a rumour."],
  "friend": ["2 or 3 things they only tell the player after they have become friends."],
  "secret": "One thing they tell nobody until they fully trust the player. 25 to 240 letters.",
  "ties": [{ "id": 1235, "line": "What they say about this person. Up to 4. Only ids from their own family or knows list." }],
  "arc": [ "only for people whose facts say arc: 1, see below" ]
}
```

People with `"arc": 1` also get a story in exactly three parts. The player hears one part a day. One part, usually the second, has a pair of choices, and the third part shows that time has passed.

```json
"arc": [
  { "lines": ["1 to 4 spoken lines that open the story."] },
  { "lines": ["The trouble."], "choices": [
    { "say": "What the officer says.", "reply": ["1 or 2 lines back."], "fx": { "trust": 0.03 } },
    { "say": "A different, equally fair answer.", "reply": ["1 or 2 lines back."], "fx": { "stress": -5 } } ] },
  { "lines": ["What came of it. This must work after either choice."] }
]
```

`fx` is optional. `trust` is -0.05 to 0.05, `money` is -200 to 200, `stress` is the officer's stress, -10 to 10. Leave `arc` out for everyone else.

## The facts

- `hints` are small truths, such as `owes money`, `quick temper`, `wary of the police`. Let them shape the person. Do not quote them.
- Life on the island goes on while the player plays, so jobs, money and moods change. Anchor the past, not today. Write "I started at Tern Farm the summer my father died", not "I work at Tern Farm". Never write how much money someone has, or that they are in trouble with the law.
- `knows` are friends, neighbours or people they met. You decide how. If you write a tie from A to B and B is also in your block, make both sides fit together.
- Family must agree with each other. If a mother says her son plays the trumpet badly, her son plays the trumpet, and may think he plays it well. The best moments in this city will be found by a player who talks to both.
- Names repeat across the city. Two people with the same name are different people.

## What makes a good person

Give everyone **one thing nobody else on the island has**: an object, a habit, a quarrel, a promise, a mistake, a skill, a question they cannot put down. Then let it show in what they say, sideways, the way people really talk.

- **Be exact.** Not "I love music". "I have one record. It skips at the good part, and now I think that is the song."
- **Let them want something.** Small is better. A working lift. An apology. The other glove.
- **Let them be wrong.** People misremember, exaggerate, blame, and avoid. A bio from the neighbours can disagree with the person.
- **Mix the weather.** In any ten people: four funny, three warm, two sad, one strange. Never all sad. Comedy comes from character, not from jokes.
- **Everyone counts.** Cleaners, bullies, bores, newlyweds, people who are simply happy. Not everyone has a tragedy. Most do not.
- **Secrets are human.** A hidden letter, a faked recipe, a vote, a fear. Not murder, not conspiracies. At most one in fifty secrets may hint at a crime, and only a small one.

Voices differ by age and trade. A dock worker, a judge's widow and a boy of nine do not share a sentence.

- **Under 6:** two or three words at a time, or something they show you. The bio can carry more.
- **6 to 12:** serious about the wrong things.
- **13 to 17:** careful not to care.
- **65 and over:** not all nostalgic. Some are having the best years of their lives.

Keep children's stories suitable for children. No romance, drink, drugs or violence around anyone under 18.

## How to write it

- Plain English, short sentences, spoken aloud. Read each line out. If nobody would say it, change it.
- No long dashes, no emoji, no markup, no stage directions.
- No real places, brands or famous people outside the island. Say "the mainland". Islanders have family from everywhere, so names and dishes from around the world are welcome.
- Never mention the game, players, missions, or being written.
- No two people may share a line. The checker compares every line in the whole city.
- Do not write a template and fill it in. If you notice that three people in a row start the same way, or all have a grandfather with a boat, stop and throw two away.
- Avoid the words that make writing sound machine-made: tapestry, testament, bustling, bittersweet, resilience, journey, twinkle, "a mix of", "little did they know". The checker rejects many of them.
- Do not use stereotypes. A name tells you nothing about a person's character, faith or job.

## The island

Use this as ground to stand on. Mention it the way people mention their own town: in passing, half wrong, with an opinion.

**Districts.** Midtown: offices, the tall Meridian Tower, a tower clock that runs four minutes slow. Old Harbour: red brick, net lofts, the Anchor Rest. Eastgate: towers, markets, forty-four families who came in 1956 and everyone since. Ferrow Hill: big houses, blossom, old money. Northbank: terraces, a silver band, two football pitches. University Quarter: students, bookshops, bicycles. Copper Row: workshops where the copper smelter closed in 1978. Container Port: cranes, night shifts. Sandpiper Beach: pastel hotels, the pier, the lost Shell Ballroom. Saltwick: fishing village, lighthouse, lobster pots. Greenmarch: farms, red barns. Lowmarsh: reeds, houses on legs, the flood. Larkspur: the airport and 1960s estates. Highcairn: timber houses, snow, the mountain beacon.

**History everyone knows.**
- 1821: Maud Kestrel rowed a lifeboat through fog and brought in nineteen people. There are nine versions of why the island has her name, and all of them have a bird in it.
- 1893: the Nine of Kiln Street led the rope and copper strike.
- 11 November 1941: every light went out at 3:14 in the morning for forty-one minutes. The ferry Marigold was lost that night with 96 people. A bell still rings for her every evening.
- 1947: boats could not cross for ten weeks, and Greenmarch fed everyone.
- 17 January 1962: the Great Surge killed 112 people in Lowmarsh. There is a stone with 112 lights.
- 1978: the last copper was poured. 1991: the Shell Ballroom closed. 1999: Meridian Tower opened.
- Now: a new Seawall is being built. Posters say "Safe for 100 years". A police inspector, Ada Fenwick, has been missing for some weeks.

**The Halyards** are the old rich family on Ferrow Hill. **Crews:** Tidewater smuggle by sea, Copperline steal cars, The Ledger hide money. People lower their voices about them.

**Do not solve the mysteries.** The main story belongs to the game. Nobody knows who ordered the blackout, what is wrong with the Seawall, or where Ada Fenwick is. They may have theories, and most should be wrong. Do not put words in the mouths of Ada Fenwick, Ines Halloran, Peg, Finn, Orrin, Nell, Sefa, Corwin Halyard, Bram Quill, Tomasz, Ruta, Idris Bello, Vivian, Marcus Tull, Yuki Arden, Gethin, Amina Dusk, Lolo, Hester, Oskar Lindt, Priya Venn, Callum, Dot or Sam Osei. Residents may mention them in passing.

## One finished example

Invented person: Marta Venn, 58, Saltwick, fishing boats, one son named Joss, hint `quick temper`.

```json
{
  "id": 99999,
  "bio": "Marta has shouted at every skipper in Saltwick and most of the seagulls. She also leaves soup on doorsteps and denies it. Do not thank her. Somebody tried.",
  "life": [
    "I have gutted fish for thirty-one years. Shake my hand if you like, but that is your decision.",
    "My boy Joss wants to be a hairdresser. Good. Somebody in this family should have soft hands.",
    "I am not angry. This is my face. When I am angry you will be able to tell, because you will be further away."
  ],
  "island": ["The bell for the Marigold is two notes flat. I have told them. I have told them in writing."],
  "friend": [
    "I let Joss practise on me. Look at it. I told him it was perfect, and then I wore a hat to work for a month.",
    "I had a shouting match with my sister in 1998. About a pan. I still have the pan. I would give her the pan."
  ],
  "secret": "The soup is my sister's recipe. I keep hoping somebody will take her a bowl and she will taste it and know.",
  "ties": [{ "id": 99998, "line": "Joss? He talks to his scissors. I have heard him apologise to them." }]
}
```

Notice what it does: one quarrel over one pan runs under everything, the jokes come from who she is, and the secret changes how you see the soup.

Aim for that, six thousand times.
