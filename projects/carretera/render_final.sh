#!/bin/bash
# Render bueno de «La carretera que carga» en esta máquina: 60 fps, 1080 × 1920 (PR 1), P procesos (4 por defecto) → out/frames/f*.jpg
# (SKIP=1: salta los que ya existen; tras un cambio de la escena, borrar a mano los fotogramas del tramo que cambia y volver a lanzar).
#   bash render_final.sh            (todo: los N fotogramas; N = FIN × 60, FIN = fin de la última frase de tiempos.json + 1 s de cola)
#   A=0 B=800 bash render_final.sh  (solo un tramo, para repartir el resto con las máquinas de ayuda si Javi lo aprueba)
cd "$(dirname "$0")"
N=${N:-$(python3 -c "import json; d=json.load(open('tiempos.json')); print(int(round((d[-1]['end'] + 1.0) * 60)))")}
A=${A:-0}; B=${B:-$N}; P=${P:-4}; mkdir -p out/frames
for ((w = 0; w < P; w++)); do PR=1 FPS=60 SKIP=1 timeout 40000 node web/capture.mjs out/frames --range $A $B $w $P > out/final_w$w.log 2>&1 & sleep 5; done; wait
echo "faltan $(python3 -c "import os; print(sum(1 for i in range($A, $B) if not os.path.exists('out/frames/f%05d.jpg'%i)))") en $A–$B"
