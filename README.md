# Kestrel Island

A 3D open-world police game that runs in the browser, built with three.js. One island, 14 districts, 6,000 residents with their own lives, and crimes that have real causes.

- **Play:** open `index.html` through any web server, for example `npx serve`.
- **Controls:** keyboard and mouse, or touch. They are listed in the game under Pause, Controls and help.
- **Build:** the game is written in `src/` and joined into `index.html` with `python3 build.py`.
- **Story:** nine chapters with three endings, 16 people with their own stories, 36 history plaques, and a written life for each of the 6,000 residents, 600 of them with a personal story of their own. The text is in `src/24b-lore.js` and `stories/done`.
- **People:** photographed characters from the Microsoft Rocketbox library (MIT), refitted to the game. See [CREDITS-PEOPLE.md](CREDITS-PEOPLE.md).
- **Sound:** effects are recordings, music is composed, and speech is text to speech made ahead of time. Sources and licences are in [CREDITS-AUDIO.md](CREDITS-AUDIO.md). `tools/build_audio.py` shows how each clip was cut.
- **Tests and known limits:** see [PROGRESS.md](PROGRESS.md).
