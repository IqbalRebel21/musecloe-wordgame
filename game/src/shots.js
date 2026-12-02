// Screenshot scenes behind ?shot=title|play|end. Each one plays the real rules forward
// from a fresh round with a seeded random source, so the frame is what a real game
// looks like and the same URL always gives the same frame.
import { wordsStartingWith } from './words.js';

// Small deterministic PRNG so a scene always plays the same way.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a good next word: long, and ending on a letter with many follow-ups. */
function pickNext(game) {
  const need = game.requiredLetter();
  const options = wordsStartingWith(need, game.used);
  if (options.length === 0) return null;
  const scored = options.map((w) => {
    const followers = wordsStartingWith(w.slice(-1), game.used).length;
    return { w, score: w.length * 2 + Math.min(10, followers) };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].w;
}

function playWords(game, ui, count) {
  for (let i = 0; i < count; i += 1) {
    const word = pickNext(game);
    if (!word) break;
    const res = game.submit(word);
    if (res.ok) {
      ui.showFeedback(`+${res.points} — “${word.toUpperCase()}” feeds the reactor (x${res.multiplier}).`, 'good');
    } else break;
  }
  ui.render(game);
}

export function playShot(shot, game, ui) {
  const realRandom = Math.random;
  try {
    Math.random = mulberry32(20261203);
    if (shot === 'title') {
      ui.render(game);
      ui.showScreen('title');
      return;
    }
    ui.startRound();
    if (shot === 'play') {
      playWords(game, ui, 9);
      ui.showScreen('play');
      return;
    }
    if (shot === 'end') {
      playWords(game, ui, 6);
      // Three bad words on purpose: a real meltdown, so the end screen is genuine.
      for (let i = 0; i < 3; i += 1) game.submit('zzzqqq');
      ui.render(game);
      ui.showScreen('over', game);
      return;
    }
    ui.render(game);
    ui.showScreen('title');
  } finally {
    Math.random = realRandom;
  }
}
