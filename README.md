# Chain Reactor

[![Word Game](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/IqbalRebel21/musecloe-wordgame/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/IqbalRebel21/musecloe-wordgame/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Chain Reactor** is a word-chain arcade game: build one long chain of words where
each word starts with the last letter of the word before it, and every word feeds a
reactor. Heat rises with each word and lifts your score multiplier to x5 — but heat
cools every second, so you have to keep chaining fast. End a word on a hot letter
for +50% points; a 7+ letter word triggers OVERLOAD for double points. Three wrong
words melt the reactor down. 90 seconds on the clock, +4s per good word.

## How to play

1. The chain starts with a random word. Your word must start with its last letter.
2. Real words only, no repeats. Wrong word = 1 strike; 3 strikes ends the round.
3. Longer chains and hotter reactor = bigger multiplier (up to x5).
4. No word left for a letter? The reactor hands you a fresh start word.

Type a word and press **Enter** (or click FEED). **Esc** starts a new round.

## Play it

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# open http://localhost:8080
```

No install, no network, keyboard and mouse.

## Files

- `game/index.html` — page shell, rules and screens
- `game/app.css` — reactor theme
- `game/src/words.js` — the word list (common English words, written for this game)
- `game/src/chain.js` — pure game rules: chain, heat, scoring, strikes, timer
- `game/src/render.js` — DOM rendering
- `game/src/main.js` — input, timer loop, sounds
- `game/src/shots.js` — scripted scenes for screenshots (`?shot=title|play|end`)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged
