#!/bin/bash
# Vista previa de «El programa de la Luna»: 30 fps, baja resolución (PR 0.4), 3 procesos → out/prev/f*.jpg (SKIP=1: salta los que ya existen)
cd "$(dirname "$0")"; N=${N:-$(python3 -c "import json; L=json.load(open('tiempos.json')); print(int((L[-1]['end'] + 1.2) * 30))")}; mkdir -p out/prev
for w in 0 1 2; do PR=${PR:-0.4} FPS=30 SKIP=1 timeout 30000 node web/capture.mjs out/prev --range 0 $N $w 3 > out/prev_w$w.log 2>&1 & sleep 4; done; wait
echo "faltan $(python3 -c "import os; print(sum(1 for i in range($N) if not os.path.exists('out/prev/f%05d.jpg'%i)))")"
