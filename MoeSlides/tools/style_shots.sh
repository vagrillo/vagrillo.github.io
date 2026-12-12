#!/usr/bin/env bash
# Rigenera le immagini del riferimento di stile (assets/style) dal laboratorio 3D.
#
#     python3 serve.py 8123            # in un'altra finestra
#     tools/style_shots.sh 8123
#
# Ogni vista viene disegnata una sola volta, a risoluzione piena (1280×720).
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="http://localhost:${1:-8123}"

for name in lineup materials emblems world hall timeline; do
  echo -n "$name… "
  python3 tools/shot.py "$BASE/lab.html?still&ratio=1&view=$name" "assets/style/$name.png" \
    --w 1280 --h 720 --wait 16 --timeout 300 > /tmp/moe_style_shot.log 2>&1 \
    || { echo "fallito"; cat /tmp/moe_style_shot.log; exit 1; }
  if grep -qE "pageerror|\[error\]|\[http (4|5)" /tmp/moe_style_shot.log; then
    echo "errori in console"; cat /tmp/moe_style_shot.log; exit 1
  fi
  echo "ok"
done
