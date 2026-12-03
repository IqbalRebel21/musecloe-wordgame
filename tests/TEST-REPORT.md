# Laporan Uji Gameplay — Chain Reactor (4 Des 2026)

Uji headless atas logika game asli (`game/src/chain.js` + `game/src/words.js`),
bukan sekadar cek kit. Jalankan ulang: `sh tests/run-tests.sh` dari root repo.

## Ronde 1 — sebelum perbaikan (74 lolos, 2 gagal)

**Bug nyata 1 — Kamus berisi kata yang tidak bisa di-submit.**
Kamus 1.954 kata ternyata berisi 13 kata 2 huruf (`if it my no of oh on or so to
up us we`) dan 14 kata 9–10 huruf (`condition difficult disappear essential
guarantee instrument permanent president represent transform translate transport
understand vegetable`), padahal `submit()` menolak kata <3 huruf dan komentar
kamus bilang "3-8 letters". Akibatnya: autopilot (dan `randomWord()` untuk kata
awal / fresh start) bisa memilih kata 2 huruf lalu kena strike "Too short".

**Bug nyata 2 — Timer tidak pernah habis untuk pemain yang bisa.**
Bonus waktu +4 dtk/kata, sementara satu kata dimainkan dalam ~0,35–2,5 dtk:
waktu naik ke cap 99 dan menetap. Autopilot 200 ronde: rata-rata 466 kata/ronde,
skor rata-rata 156.853, **0 ronde berakhir karena waktu habis** — kondisi kalah
"waktu habis" praktis tidak tercapai, skor mengembang tanpa batas.

**Bug kecil 3 — Statistik chain mengembang saat fresh start.**
`longestChain` dihitung dari `chain.length - 1`, padahal chain berisi kata seed
dan kata fresh-start (bukan kata pemain). Setelah dead-end, LONGEST CHAIN di
layar akhir membesar 1 per fresh start tanpa kata dimainkan.

**Bug kecil 4 — Submit setelah game over.**
Mengetik + Enter setelah layar game-over menampilkan "The round is over.
Strike 3/3." (membingungkan; state tidak rusak, tapi feedback salah).

## Perbaikan (commit ini)

1. `game/src/words.js` — hapus 27 kata di luar 3–8 huruf. Kamus kini 1.927 kata,
   semua bisa di-submit, semua huruf awal a–z tetap terwakili.
2. `game/src/chain.js` — `TIME_BONUS_SECONDS` 4 → 1; cap waktu 99 → 90
   (`ROUND_SECONDS`). Bonus +1 dtk membuat timer benar-benar berkurang untuk
   semua kecepatan manusia (ambang habis: 1 dtk/kata — tidak ada manusia yang
   main secepat itu sambil berpikir).
3. `game/src/chain.js` + `game/src/render.js` — tambah `chainRun` (kata pemain
   dalam satu run chain); `longestChain` = max `chainRun`; HUD CHAIN memakai
   `chainRun`; `chainRun` di-reset saat fresh start.
4. `game/src/main.js` — `submitWord()` langsung return kalau `game.over`.
5. `game/index.html` + `README.md` — teks "+4s per good word" → "+1s".

## Ronde 2 — setelah perbaikan (91–92 lolos, 0 gagal)

- Kamus: 1.927 kata, semua 3–8 huruf, tanpa duplikat.
- Multiplier: batas heat x1–x5 benar (0/25/50/75/100).
- Aturan chain: huruf awal salah / terlalu pendek / duplikat / bukan kata kamus
  → strike; 3 strike → meltdown; submit setelah over ditolak tanpa strike baru;
  huruf besar + spasi diterima.
- Skor: hot +50%, overload (7+ huruf) x2, heat naik ke 100 (x5), dingin 2,2/dtk.
- Timer: tick mengurangi waktu; waktu habis → over; bonus cap 90.
- Dead end (uji deterministik): fresh start diberikan, kata 3+ huruf, `chainRun`
  reset, `longestChain` tidak mengembang.
- Restart: semua state reset (skor/strike/heat/waktu/chain).
- Autopilot kecepatan manusia (2,5 dtk/kata), 200 ronde: **200/200 berakhir
  karena waktu habis**, 59 kata/ronde, skor rata-rata 29.868 (maks 38.920),
  0 strike, 0 error, `longestChain` tidak pernah melebihi kata dimainkan.
- Autopilot kecepatan mesin (0,35 dtk/kata), 50 ronde × 3000 iterasi:
  0 submit error, 0 strike.
- Tanpa input: kalah karena waktu habis, skor 0 (game tidak bisa dimenangkan
  tanpa main).

## Verifikasi lain (4 Des 2026)

- Semua modul JS lolos `node --check`.
- `serve.ts` menyajikan `/`, `src/*.js`, `app.css` (semua HTTP 200).
- `MAKEFUN_OUTPUT_DIR=/tmp/wg-out node main.ts` → exit 0, `dossier.json` valid.
- Kit check 14/14 lolos pada submit pertama (3 Des) — cek ulang wajib setelah
  commit baru ini di-upload (lihat catatan di bawah).

## Catatan submit ulang

Perubahan ini BELUM di GitHub (hanya commit lokal). Untuk submit ulang sebelum
deadline entri **7 Des 2026 03.00 WIB**: upload file yang berubah lewat browser
(`README.md`, `game/index.html`, `game/src/chain.js`, `game/src/main.js`,
`game/src/render.js`, `game/src/words.js`, `tests/`), lalu jalankan kit check
dengan commit baru sampai 0 failed, buat bundle baru, dan submit ulang.
