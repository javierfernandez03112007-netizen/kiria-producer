#!/bin/bash
# Render bueno de «El Bugatti Tourbillon por dentro» en esta máquina: 60 fps, 1080 × 1920 (PR 1), 3 procesos → out/frames/f*.jpg (SKIP=1: salta los que ya existen;
# tras un cambio, borrar a mano los fotogramas del tramo que cambia y volver a lanzar).
#   bash render_final.sh            (todo: los N fotogramas; N = FIN × 60, de web/historia.js (marcas.py))
#   A=0 B=600 bash render_final.sh  (solo un tramo, para repartir el resto con las máquinas de ayuda si Javi lo aprueba)
cd "$(dirname "$0")"; N=${N:-$(python3 -c "import re; print(int(round(float(re.search(r'export const FIN = ([0-9.]+)', open('web/historia.js').read()).group(1)) * 60)))")}; A=${A:-0}; B=${B:-$N}; mkdir -p out/frames
for w in 0 1 2; do PR=1 FPS=60 SKIP=1 timeout 40000 node web/capture.mjs out/frames --range $A $B $w 3 > out/final_w$w.log 2>&1 & sleep 5; done; wait
echo "faltan $(python3 -c "import os; print(sum(1 for i in range($A, $B) if not os.path.exists('out/frames/f%05d.jpg'%i)))") en $A–$B"
