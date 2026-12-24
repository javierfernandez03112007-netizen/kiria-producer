#!/bin/bash
# Vista previa en movimiento (270×480, 15 fps, pocas muestras) repartida en N procesos: out/previa/fNNNNN.jpg
# uso: bash previa.sh [N=4] [paso=2]
cd "$(dirname "$0")"
N=${1:-4}; PASO=${2:-2}; TOT=1350
mkdir -p out/previa
for k in $(seq 0 $((N-1))); do
  A=$((k*TOT/N)); B=$(((k+1)*TOT/N))
  A=$(( (A+PASO-1)/PASO*PASO ))
  HILOS=$(( $(nproc) / N > 0 ? $(nproc) / N : 1 )) nohup /opt/bpy/bin/python blender/anim.py out/previa $A $B 25 6 $PASO 15000 > out/previa_$k.log 2>&1 &
done
wait
echo TERMINADO
