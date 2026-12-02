// Chain Reactor rendering: one job — turn game state into DOM, nothing else.
import { multiplierForHeat } from './chain.js';

const $ = (id) => document.getElementById(id);

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function tileHTML(entry, isLatest) {
  const cls = ['chaintile'];
  if (isLatest) cls.push('latest');
  if (entry.hot) cls.push('hot');
  if (entry.fresh) cls.push('fresh');
  const pts = entry.points > 0 ? `<span class="pts">+${entry.points}</span>` : '';
  const mark = entry.overload ? ' ⚡' : entry.hot ? ' 🔥' : '';
  return `<span class="${cls.join(' ')}">${entry.word.toUpperCase()}${mark}${pts}</span>`;
}

export function render(game) {
  $('score').textContent = String(game.score);
  $('chainCount').textContent = String(Math.max(0, game.chain.length - 1));
  const t = $('timer');
  t.textContent = String(Math.ceil(game.timeLeft));
  t.classList.toggle('low', game.timeLeft <= 10);
  $('heatFill').style.width = `${Math.round(game.heat)}%`;
  $('multiplier').textContent = `x${multiplierForHeat(game.heat)}`;
  $('hotLetters').textContent = game.hotLetters.map((l) => l.toUpperCase()).join('  ');
  const need = game.requiredLetter();
  $('requiredLetter').textContent = need ? need.toUpperCase() : '?';
  const dots = ['○', '○', '○'];
  for (let i = 0; i < game.strikes; i += 1) dots[i] = '●';
  $('strikeDots').textContent = dots.join(' ');

  const list = $('chainList');
  if (game.chain.length === 0) {
    list.innerHTML = '<div class="chainempty">Your chain will grow here — one word feeding the next.</div>';
  } else {
    list.innerHTML = game.chain
      .map((entry, i) => tileHTML(entry, i === game.chain.length - 1))
      .join('');
    const last = list.lastElementChild;
    if (last) last.scrollIntoView({ block: 'nearest' });
  }
}

export function showFeedback(text, kind) {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${kind || ''}`;
}

export function showScreen(which, game) {
  $('titleScreen').classList.toggle('hidden', which !== SCREEN_TITLE);
  $('overScreen').classList.toggle('hidden', which !== SCREEN_OVER);
  if (which === SCREEN_OVER && game) {
    const s = game.summary();
    $('overReason').textContent = s.reason;
    $('finalScore').textContent = String(s.score);
    $('finalChain').textContent = String(s.longestChain);
    $('finalBest').textContent = s.bestWord ? `${s.bestWord.toUpperCase()} (+${s.bestPoints})` : '—';
    $('finalWords').textContent = `${s.wordsPlayed} words · ${s.accuracy}% accurate`;
  }
}
