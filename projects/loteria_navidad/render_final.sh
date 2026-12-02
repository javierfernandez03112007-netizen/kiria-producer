#!/bin/bash
# Render bueno de «Lotería de Navidad» en esta máquina: 60 fps, 1080 × 1920 (PR 1), 3 procesos → out/frames/f*.jpg (SKIP=1: salta los que ya existen;
# tras un cambio, borrar a mano los fotogramas del tramo que cambia y volver a lanzar)
cd "$(dirname "$0")"; N=${N:-2927}; mkdir -p out/frames
for w in 0 1 2; do PR=1 FPS=60 SKIP=1 timeout 30000 node web/capture.mjs out/frames --range 0 $N $w 3 > out/final_w$w.log 2>&1 & sleep 5; done; wait
echo "faltan $(python3 -c "import os; print(sum(1 for i in range($N) if not os.path.exists('out/frames/f%05d.jpg'%i)))")"
