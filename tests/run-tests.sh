#!/bin/sh
# Uji gameplay Chain Reactor (headless, Node): salin logika asli game ke .mjs lalu jalankan.
# Jalankan dari root repo: sh tests/run-tests.sh
set -e
cd "$(dirname "$0")"
cp ../game/src/words.js ./words.mjs
sed 's#./words.js#./words.mjs#' ../game/src/chain.js > ./chain.mjs
node ./test-gameplay.mjs
