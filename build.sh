#!/bin/sh
# Bangun ulang app.js setelah mengubah main.js (naikkan angka ?v= di HTML bila file berubah).
: > app.js
for f in vendor/gsap.min.js vendor/SplitText.min.js vendor/ScrambleTextPlugin.min.js main.js; do
  cat "$f" >> app.js
  printf '\n;\n' >> app.js
done
