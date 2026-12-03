// Chain Reactor wiring: input, timer loop, sounds, and the ?shot= scenes.
import { ChainReactor } from './chain.js';
import { render, showFeedback, showScreen, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { playShot } from './shots.js';

const game = new ChainReactor();
const input = document.getElementById('wordInput');
let soundOn = true;
let audio = null;
let lastTick = 0;

function beep(freq, ms, type = 'sine', gain = 0.06) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch { /* sound is optional */ }
}

function startRound() {
  const first = game.start();
  render(game);
  showScreen(SCREEN_PLAY);
  showFeedback(`Chain starts with “${first.toUpperCase()}” — your word must start with “${first.slice(-1).toUpperCase()}”.`, '');
  input.value = '';
  input.focus();
  lastTick = performance.now();
}

function submitWord() {
  if (game.over) return;
  const raw = input.value;
  if (!raw.trim()) return;
  const res = game.submit(raw);
  input.value = '';
  if (res.ok) {
    let msg = `+${res.points} — “${res.word.toUpperCase()}” feeds the reactor (x${res.multiplier}).`;
    let kind = 'good';
    if (res.overload) { msg += ' OVERLOAD! Double points.'; kind = 'hot'; beep(880, 120, 'square'); }
    else if (res.hot) { msg += ' Hot letter! +50%.'; kind = 'hot'; beep(660, 90, 'triangle'); }
    else beep(520, 60);
    if (res.freshStart) msg += ` Dead end on “${res.word.slice(-1).toUpperCase()}” — fresh start: “${res.freshStart.toUpperCase()}”.`;
    showFeedback(msg, kind);
  } else {
    showFeedback(`${res.reason} Strike ${game.strikes}/3.`, 'bad');
    beep(160, 160, 'sawtooth');
  }
  render(game);
  if (game.over) showScreen(SCREEN_OVER, game);
  input.focus();
}

function loop(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (game.started && !game.over && document.getElementById('overScreen').classList.contains('hidden')) {
    game.tick(dt);
    render(game);
    if (game.over) showScreen(SCREEN_OVER, game);
  }
  requestAnimationFrame(loop);
}

document.getElementById('submitBtn').addEventListener('click', submitWord);
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitWord();
});
document.getElementById('startBtn').addEventListener('click', startRound);
document.getElementById('againBtn').addEventListener('click', startRound);
document.getElementById('restartBtn').addEventListener('click', startRound);
document.getElementById('howBtn').addEventListener('click', () => showScreen(SCREEN_TITLE));
document.getElementById('muteBtn').addEventListener('click', (e) => {
  soundOn = !soundOn;
  e.currentTarget.textContent = soundOn ? '♪ SOUND ON' : '♪ SOUND OFF';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') startRound();
});

// Screenshot scenes (?shot=title|play|end) play the real rules forward from a fresh
// round with a scripted word list, so each frame is what a real game looks like.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  playShot(shot, game, { render, showFeedback, showScreen, startRound, submitWord, input });
} else {
  render(game);
  showScreen(SCREEN_TITLE);
  showFeedback('Feed the reactor a word to begin.', '');
}
requestAnimationFrame(loop);

// Exposed for the screenshot driver and for tests.
window.__chainReactor = { game, startRound, submitWord, input };
