// Headless gameplay test v2 for Chain Reactor (SETELAH perbaikan).
// Mengimpor logika game ASLI (chain.js + words.js) — tanpa DOM.
import { ChainReactor, multiplierForHeat, ROUND_SECONDS, TIME_BONUS_SECONDS, MAX_STRIKES, MIN_WORD, OVERLOAD_LENGTH } from './chain.mjs';
import { WORDS, WORD_SET, isWord, wordsStartingWith, randomWord } from './words.mjs';

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) { pass++; }
  else { fail++; failures.push(`${name} :: ${detail}`); console.log(`  FAIL: ${name} ${detail}`); }
}
function section(t) { console.log(`\n== ${t} ==`); }

// ---------- 1. Kamus (setelah bersih) ----------
section('1. Kamus');
check('jumlah kata = 1927', WORDS.length === 1927, `dapat ${WORDS.length}`);
check('tanpa duplikat', WORD_SET.size === WORDS.length, `set ${WORD_SET.size} vs array ${WORDS.length}`);
check('semua 3-8 huruf', WORDS.every((w) => w.length >= 3 && w.length <= 8), 'ada di luar 3-8');
check('semua huruf a-z kecil', WORDS.every((w) => /^[a-z]+$/.test(w)), 'ada karakter aneh');
const firstLetters = new Set(WORDS.map((w) => w[0]));
const missingFirst = [...'abcdefghijklmnopqrstuvwxyz'].filter((l) => !firstLetters.has(l));
check('semua huruf awal a-z ada kata', missingFirst.length === 0, `huruf awal kosong: ${missingFirst.join(',')}`);
check('kata 2 huruf sudah tidak ada', !WORDS.includes('of') && !WORDS.includes('to') && !WORDS.includes('it'), '');
check('kata >8 huruf sudah tidak ada', !WORDS.includes('understand') && !WORDS.includes('condition'), '');
check('isWord("hello") true', isWord('hello') === true, '');
check('isWord("zzzqqq") false', isWord('zzzqqq') === false, '');
check('isWord menolak <3 huruf', isWord('ab') === false, '');
check('isWord menolak >12 huruf', isWord('abcdefghijklm') === false, '');
check('wordsStartingWith konsisten', wordsStartingWith('q', new Set()).every((w) => w[0] === 'q' && isWord(w)), '');
check('setiap kata di kamus bisa di-submit (panjang valid)', WORDS.every((w) => w.length >= MIN_WORD), '');

// ---------- 2. Multiplier ----------
section('2. Multiplier heat -> x1..x5');
const multCases = [[0,1],[1,1],[24,1],[25,2],[49,2],[50,3],[74,3],[75,4],[99,4],[100,5],[150,5],[-5,1]];
for (const [h, m] of multCases) check(`heat ${h} -> x${m}`, multiplierForHeat(h) === m, `dapat x${multiplierForHeat(h)}`);

// ---------- 3. Aturan chain ----------
section('3. Aturan chain');
{
  const g = new ChainReactor();
  const first = g.start();
  check('start() kembalikan kata awal', typeof first === 'string' && isWord(first), `first=${first}`);
  check('kata awal 3+ huruf (bukan kata 2 huruf)', first.length >= 3, `first=${first}`);
  check('requiredLetter = huruf akhir kata awal', g.requiredLetter() === first.slice(-1), '');
  check('chain awal berisi 1 kata (seed)', g.chain.length === 1 && g.chain[0].fresh === true, '');
  check('waktu awal 90', g.timeLeft === ROUND_SECONDS, `dapat ${g.timeLeft}`);
  check('strikes awal 0', g.strikes === 0, '');
  check('heat awal 0', g.heat === 0, '');
  check('3 hot letters unik', new Set(g.hotLetters).size === 3, `${g.hotLetters}`);
  check('bonus waktu = 1 detik', TIME_BONUS_SECONDS === 1, `dapat ${TIME_BONUS_SECONDS}`);
  const need = g.requiredLetter();
  const good = wordsStartingWith(need, g.used)[0];
  const r1 = g.submit(good);
  check('kata benar diterima', r1.ok === true && r1.word === good, JSON.stringify(r1));
  check('skor bertambah', g.score === r1.points, '');
  check('waktu +2 (cap 90)', g.timeLeft === Math.min(ROUND_SECONDS, ROUND_SECONDS + TIME_BONUS_SECONDS), `dapat ${g.timeLeft}`);
  check('heat naik 6+len(+15 hot)', g.heat === Math.min(100, 0 + 6 + good.length + (r1.hot ? 15 : 0)), `heat=${g.heat}`);
  check('chainRun = 1 setelah 1 kata', g.chainRun === 1, `chainRun=${g.chainRun}`);
  check('requiredLetter pindah ke huruf akhir kata baru', g.requiredLetter() === good.slice(-1), '');
  const wrongLetter = 'qwertyuiopasdfghjklzxcvbnm'.split('').find((l) => l !== g.requiredLetter());
  const badWord = wordsStartingWith(wrongLetter, g.used)[0];
  const r2 = g.submit(badWord);
  check('huruf awal salah -> strike', r2.ok === false && g.strikes === 1, JSON.stringify(r2));
  const r3 = g.submit('ab');
  check('kata <3 huruf -> strike', r3.ok === false && g.strikes === 2, JSON.stringify(r3));
  const r4 = g.submit(good);
  check('kata sudah dipakai -> strike', r4.ok === false && g.strikes === 3, JSON.stringify(r4));
  check('3 strike -> meltdown, over', g.over === true && /Meltdown/.test(g.overReason), g.overReason);
  const attBefore = g.attempts;
  const r5 = g.submit('test');
  check('submit setelah over ditolak tanpa strike baru', r5.ok === false && g.strikes === 3 && g.attempts === attBefore, JSON.stringify(r5));
  const g2 = new ChainReactor();
  g2.start();
  const need2 = g2.requiredLetter();
  const w2 = wordsStartingWith(need2, g2.used)[0];
  const r6 = g2.submit('  ' + w2.toUpperCase() + '  ');
  check('huruf besar + spasi diterima', r6.ok === true && r6.word === w2, JSON.stringify(r6));
  const g3 = new ChainReactor();
  g3.start();
  const need3 = g3.requiredLetter();
  const fake = need3 + 'zzqq';
  const r7 = g3.submit(fake);
  check('kata bukan di kamus -> strike', r7.ok === false && g3.strikes === 1, JSON.stringify(r7));
}

// ---------- 4. Skor: hot & overload ----------
section('4. Skor: hot & overload');
{
  const g = new ChainReactor();
  g.start();
  const need = g.requiredLetter();
  const cands = wordsStartingWith(need, g.used);
  const hotCand = cands.find((w) => w.length < OVERLOAD_LENGTH) || cands[0];
  g.hotLetters = [...new Set([hotCand.slice(-1), 'q', 'z'])];
  while (g.hotLetters.length < 3) g.hotLetters.push('a');
  const r = g.submit(hotCand);
  check('hot letter -> +50%', r.ok && r.hot === true && r.points === Math.round(hotCand.length * 10 * 1 * 1.5), `poin=${r.points} len=${hotCand.length}`);
  const g2 = new ChainReactor();
  g2.start();
  const need2 = g2.requiredLetter();
  const long = wordsStartingWith(need2, g2.used).find((w) => w.length >= OVERLOAD_LENGTH);
  if (long) {
    g2.hotLetters = ['q', 'z', 'j'];
    const r2 = g2.submit(long);
    check('kata 7+ huruf -> overload x2', r2.ok && r2.overload === true && r2.points === long.length * 10 * 1 * 2, `poin=${r2.points} len=${long.length}`);
  } else console.log('  info: tidak ada kata 7+ huruf untuk huruf awal ini, lewati');
}

// ---------- 5. Heat ----------
section('5. Heat: naik ke x5, dingin 2.2/dtk');
{
  const g = new ChainReactor();
  g.start();
  let steps = 0;
  while (g.heat < 100 && steps < 40 && !g.over) {
    const need = g.requiredLetter();
    const opts = wordsStartingWith(need, g.used);
    if (opts.length === 0) break;
    const w = opts.sort((a, b) => b.length - a.length)[0];
    g.submit(w);
    steps++;
  }
  check('heat bisa mencapai 100 (x5)', g.heat === 100, `heat=${g.heat} langkah=${steps}`);
  check('multiplier x5 di heat 100', multiplierForHeat(g.heat) === 5, '');
  const hBefore = g.heat;
  g.tick(10);
  check('heat dingin 2.2/dtk', Math.abs(g.heat - Math.max(0, hBefore - 22)) < 1e-9, `heat=${g.heat}`);
  g.heat = 1;
  g.tick(10);
  check('heat tidak di bawah 0', g.heat === 0, `heat=${g.heat}`);
  const g2 = new ChainReactor();
  g2.start();
  g2.heat = 10;
  g2.submit('ab');
  check('strike kurangi heat 20 (floor 0)', g2.heat === 0, `heat=${g2.heat}`);
}

// ---------- 6. Timer ----------
section('6. Timer');
{
  const g = new ChainReactor();
  g.start();
  g.tick(1.5);
  check('tick kurangi waktu', Math.abs(g.timeLeft - 88.5) < 1e-9, `timeLeft=${g.timeLeft}`);
  g.tick(88.5);
  check('waktu habis -> over', g.over === true && /cold/.test(g.overReason), g.overReason);
  const tBefore = g.timeLeft;
  g.tick(5);
  check('tick setelah over tidak mengubah waktu', g.timeLeft === tBefore, '');
  const g2 = new ChainReactor();
  g2.start();
  g2.timeLeft = 89;
  const need = g2.requiredLetter();
  const w = wordsStartingWith(need, g2.used)[0];
  g2.submit(w);
  check('bonus waktu cap 90 (bukan 99)', g2.timeLeft === 90, `timeLeft=${g2.timeLeft}`);
}

// ---------- 7. Dead end -> fresh start (deterministik) ----------
section('7. Dead end -> fresh start');
{
  const g = new ChainReactor();
  g.start();
  // Paksa keadaan: chain berakhiran 'b' (cab), semua kata x sudah dipakai.
  g.chain = [{ word: 'cab', points: 0, fresh: true }];
  g.used = new Set(['cab', 'xenon', 'xray']);
  g.chainRun = 0;
  const r = g.submit('box'); // 'box' valid, berakhiran x, tidak ada kata x tersisa
  check('kata berakhiran x diterima', r.ok === true, JSON.stringify(r));
  check('fresh start diberikan saat dead end', r.freshStart !== null && isWord(r.freshStart), `freshStart=${r.freshStart}`);
  check('fresh word 3+ huruf', r.freshStart && r.freshStart.length >= 3, `freshStart=${r.freshStart}`);
  check('fresh word masuk chain', g.chain[g.chain.length - 1].word === r.freshStart, '');
  check('requiredLetter = huruf akhir fresh word', g.requiredLetter() === r.freshStart.slice(-1), '');
  check('chainRun reset ke 0 setelah fresh start', g.chainRun === 0, `chainRun=${g.chainRun}`);
  check('longestChain tidak mengembang oleh fresh word', g.longestChain === 1, `longestChain=${g.longestChain}`);
}

// ---------- 8. Restart ----------
section('8. Restart');
{
  const g = new ChainReactor();
  g.start();
  const need = g.requiredLetter();
  const w = wordsStartingWith(need, g.used)[0];
  g.submit(w);
  g.submit('ab'); g.submit('ab'); g.submit('ab');
  check('sebelum restart: over', g.over === true, '');
  const first2 = g.start();
  check('restart reset skor 0', g.score === 0, '');
  check('restart reset strikes 0', g.strikes === 0, '');
  check('restart reset heat 0', g.heat === 0, '');
  check('restart reset waktu 90', g.timeLeft === 90, '');
  check('restart reset chainRun 0', g.chainRun === 0, '');
  check('restart chain baru 1 kata', g.chain.length === 1, '');
  check('restart tidak over', g.over === false && g.started === true, '');
  check('restart kata awal valid 3+ huruf', isWord(first2) && first2.length >= 3, `first=${first2}`);
}

// ---------- 9. Summary ----------
section('9. Summary');
{
  const g = new ChainReactor();
  g.start();
  const s0 = g.summary();
  check('summary awal accuracy 100 (0 attempt)', s0.accuracy === 100, '');
  const need = g.requiredLetter();
  const w = wordsStartingWith(need, g.used)[0];
  g.submit(w);
  g.submit('ab');
  const s = g.summary();
  check('summary wordsPlayed 1', s.wordsPlayed === 1, '');
  check('summary correct 1', s.correct === 1, '');
  check('summary attempts 2', s.attempts === 2, '');
  check('summary accuracy 50', s.accuracy === 50, `accuracy=${s.accuracy}`);
  check('summary bestWord benar', s.bestWord === w && s.bestPoints > 0, '');
  check('summary longestChain 1 (= kata pemain, bukan tile)', s.longestChain === 1, `longestChain=${s.longestChain}`);
}

// ---------- 10. Autopilot ----------
section('10. Autopilot');
{
  function mulberry32(seed) {
    let a = seed;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pickNext(game, rnd) {
    const need = game.requiredLetter();
    const options = wordsStartingWith(need, game.used);
    if (options.length === 0) return null;
    const scored = options.map((w) => ({ w, score: w.length * 2 + Math.min(10, wordsStartingWith(w.slice(-1), game.used).length) }));
    scored.sort((a, b) => b.score - a.score || rnd() - 0.5);
    return scored[0].w;
  }
  function playRound(seed, thinkSeconds, maxIter) {
    const rnd = mulberry32(seed);
    const realRandom = Math.random;
    Math.random = rnd;
    try {
      const g = new ChainReactor();
      g.start();
      let guard = 0, freshStarts = 0, submitErrors = 0;
      while (!g.over && guard < maxIter) {
        guard++;
        g.tick(thinkSeconds);
        if (g.over) break;
        const w = pickNext(g, rnd);
        if (!w) break;
        const res = g.submit(w);
        if (!res.ok) { submitErrors++; break; }
        if (res.freshStart) freshStarts++;
      }
      return { g, guard, freshStarts, submitErrors };
    } finally { Math.random = realRandom; }
  }

  // 10a. Kecepatan manusia (2.5 dtk/kata): ronde HARUS berakhir karena waktu habis.
  let timeouts = 0, meltdowns = 0, totalScore = 0, maxScore = 0, totalWords = 0, maxWords = 0, errors = 0, totalFresh = 0, badLongest = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const { g, submitErrors, freshStarts } = playRound(seed, 2.5, 10000);
    totalFresh += freshStarts;
    if (submitErrors > 0) errors++;
    if (g.strikes !== 0) { errors++; console.log(`  ronde ${seed}: strike padahal bot hanya kirim kata valid (strikes=${g.strikes})`); }
    if (!g.over) { errors++; console.log(`  ronde ${seed}: tidak berakhir padahal kecepatan manusia`); }
    if (/cold/.test(g.overReason)) timeouts++;
    if (/Meltdown/.test(g.overReason)) meltdowns++;
    totalScore += g.score; maxScore = Math.max(maxScore, g.score);
    totalWords += g.wordsPlayed; maxWords = Math.max(maxWords, g.wordsPlayed);
    if (g.summary().longestChain > g.wordsPlayed) { badLongest++; console.log(`  ronde ${seed}: longestChain ${g.summary().longestChain} > wordsPlayed ${g.wordsPlayed}`); }
  }
  console.log(`  info manusia-pace: 200 ronde | timeout ${timeouts} | meltdown ${meltdowns} | skor rata-rata ${(totalScore / 200).toFixed(0)} | skor maks ${maxScore} | kata/ronde ${(totalWords / 200).toFixed(1)} | kata maks ${maxWords} | fresh starts ${totalFresh}`);
  check('200 ronde kecepatan manusia selesai tanpa error', errors === 0, `errors=${errors}`);
  check('ronde kecepatan manusia berakhir karena waktu habis', timeouts === 200, `timeouts=${timeouts}`);
  check('bot kecepatan manusia dapat skor > 0', maxScore > 0, `maxScore=${maxScore}`);
  check('kata/ronde wajar (10-90)', totalWords / 200 >= 10 && totalWords / 200 <= 90, `rata-rata=${(totalWords / 200).toFixed(1)}`);
  check('longestChain tidak pernah melebihi kata dimainkan', badLongest === 0, `bad=${badLongest}`);

  // 10b. Kecepatan mesin (0.35 dtk/kata): tidak boleh error/strike; ronde boleh masih jalan.
  let fastErrors = 0, fastStrikes = 0, fastScore = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const { g, submitErrors } = playRound(seed, 0.35, 3000);
    if (submitErrors > 0) fastErrors++;
    if (g.strikes !== 0) fastStrikes++;
    fastScore += g.score;
  }
  console.log(`  info mesin-pace: 50 ronde x 3000 iterasi | submit error ${fastErrors} | strike ${fastStrikes} | skor rata-rata ${(fastScore / 50).toFixed(0)}`);
  check('50 ronde kecepatan mesin tanpa submit error', fastErrors === 0, `errors=${fastErrors}`);
  check('bot mesin tidak pernah strike (semua kata valid)', fastStrikes === 0, `strikes=${fastStrikes}`);
}

// ---------- 11. Tanpa input ----------
section('11. Tanpa input (idle) harus kalah skor 0');
{
  const g = new ChainReactor();
  g.start();
  let t = 0;
  while (!g.over && t < 200) { g.tick(0.5); t += 0.5; }
  check('idle -> over karena waktu habis', g.over === true && /cold/.test(g.overReason), g.overReason);
  check('idle -> skor 0', g.score === 0, `score=${g.score}`);
  check('idle -> 0 kata', g.wordsPlayed === 0, '');
  check('idle -> waktu habis < 100 dtk simulasi', t <= 100, `t=${t}`);
}

console.log(`\n================ HASIL: ${pass} lolos, ${fail} gagal ================`);
if (failures.length) { console.log('DAFTAR GAGAL:'); failures.forEach((f) => console.log(' - ' + f)); }
process.exit(fail ? 1 : 0);
