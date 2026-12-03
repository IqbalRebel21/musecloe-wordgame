// Chain Reactor rules: pure game logic, no DOM. A round is a word chain where each
// word must start with the last letter of the word before it. Valid words feed the
// reactor (heat = score multiplier, but heat cools every second), wrong words strike.
import { isWord, randomWord, wordsStartingWith } from './words.mjs';

export const ROUND_SECONDS = 90;
export const TIME_BONUS_SECONDS = 1;
export const MAX_STRIKES = 3;
export const MIN_WORD = 3;
export const OVERLOAD_LENGTH = 7;
export const HEAT_PER_WORD = 6;
export const HEAT_COOL_PER_SECOND = 2.2;
export const HEAT_HOT_BONUS = 15;

/** Heat 0-100 maps to a score multiplier of x1..x5. */
export function multiplierForHeat(heat) {
  return 1 + Math.floor(Math.min(100, Math.max(0, heat)) / 25);
}

function pickHotLetters() {
  const letters = 'abcdefghijklmnoprstuvwxyz'.split('');
  const hot = new Set();
  while (hot.size < 3) hot.add(letters[Math.floor(Math.random() * letters.length)]);
  return [...hot];
}

export class ChainReactor {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.chain = [];
    this.used = new Set();
    this.strikes = 0;
    this.heat = 0;
    this.timeLeft = ROUND_SECONDS;
    this.hotLetters = pickHotLetters();
    this.over = false;
    this.overReason = '';
    this.bestWord = '';
    this.bestPoints = 0;
    this.longestChain = 0;
    this.chainRun = 0;
    this.wordsPlayed = 0;
    this.correct = 0;
    this.attempts = 0;
    this.started = false;
  }

  start() {
    this.reset();
    const first = randomWord();
    this.chain.push({ word: first, points: 0, fresh: true });
    this.used.add(first);
    this.started = true;
    return first;
  }

  requiredLetter() {
    if (this.chain.length === 0) return null;
    return this.chain[this.chain.length - 1].word.slice(-1);
  }

  /** Advance the clock and cool the reactor. Call once per frame with dt seconds. */
  tick(dt) {
    if (!this.started || this.over) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.heat = Math.max(0, this.heat - HEAT_COOL_PER_SECOND * dt);
    if (this.timeLeft <= 0) this.endRound('Time ran out — the reactor went cold.');
  }

  /**
   * Feed a word to the reactor.
   * Returns { ok, reason?, word?, points?, hot?, overload?, freshStart? }.
   */
  submit(raw) {
    if (!this.started || this.over) return { ok: false, reason: 'The round is over.' };
    this.attempts += 1;
    const word = String(raw || '').trim().toLowerCase();
    const need = this.requiredLetter();
    const strike = (reason) => {
      this.strikes += 1;
      this.heat = Math.max(0, this.heat - 20);
      if (this.strikes >= MAX_STRIKES) this.endRound('Meltdown — three strikes.');
      return { ok: false, reason, strikes: this.strikes };
    };
    if (word.length < MIN_WORD) return strike(`Too short — words need ${MIN_WORD}+ letters.`);
    if (need && word[0] !== need) return strike(`Must start with “${need.toUpperCase()}”.`);
    if (this.used.has(word)) return strike(`“${word.toUpperCase()}” is already in the chain.`);
    if (!isWord(word)) return strike(`“${word.toUpperCase()}” is not in the word list.`);

    const mult = multiplierForHeat(this.heat);
    const hot = this.hotLetters.includes(word.slice(-1));
    const overload = word.length >= OVERLOAD_LENGTH;
    let points = word.length * 10 * mult;
    if (hot) points = Math.round(points * 1.5);
    if (overload) points *= 2;
    this.score += points;
    this.chain.push({ word, points, hot, overload });
    this.used.add(word);
    this.wordsPlayed += 1;
    this.correct += 1;
    this.chainRun += 1;
    this.longestChain = Math.max(this.longestChain, this.chainRun);
    if (points > this.bestPoints) { this.bestPoints = points; this.bestWord = word; }
    this.heat = Math.min(100, this.heat + HEAT_PER_WORD + word.length + (hot ? HEAT_HOT_BONUS : 0));
    this.timeLeft = Math.min(ROUND_SECONDS, this.timeLeft + TIME_BONUS_SECONDS);

    // Dead end: no unused word starts with the letter this word ends on.
    const next = word.slice(-1);
    let freshStart = null;
    if (wordsStartingWith(next, this.used).length === 0) {
      freshStart = randomWord();
      while (this.used.has(freshStart)) freshStart = randomWord();
      this.chain.push({ word: freshStart, points: 0, fresh: true });
      this.used.add(freshStart);
      this.chainRun = 0;
    }
    return { ok: true, word, points, hot, overload, freshStart, multiplier: mult };
  }

  endRound(reason) {
    this.over = true;
    this.overReason = reason;
  }

  summary() {
    return {
      score: this.score,
      longestChain: this.longestChain,
      bestWord: this.bestWord,
      bestPoints: this.bestPoints,
      wordsPlayed: this.wordsPlayed,
      correct: this.correct,
      attempts: this.attempts,
      accuracy: this.attempts === 0 ? 100 : Math.round((this.correct / this.attempts) * 100),
      reason: this.overReason,
    };
  }
}
