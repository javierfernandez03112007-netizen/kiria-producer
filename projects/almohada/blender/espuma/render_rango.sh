#!/bin/bash
# Render repartido del plano I (planos_i.py): fotogramas A..B del vídeo a 30 fps (832–984), A y B incluidos.
# → frames/i/NNNN.png y chunks/hi_A_B.mp4 (1080×1920, 30 fps, libx264 crf 14 preset slow yuv420p).
# 32 muestras + OIDN. Salta los fotogramas ya hechos: se puede relanzar tras un reinicio.
# No simula nada: las telas (funda, lavadora) y la mano salen de sim/ (las mismas en todas las máquinas).
# Funciona en una máquina limpia: instala bpy 5.3.1 en /opt/bpy con uv si falta, y ffmpeg.
#   ./render_rango.sh 832 855
#   W=540 H=960 SPP=16 ./render_rango.sh 900 900       (prueba rápida; no mezclar esos fotogramas con los buenos)
set -e
cd "$(dirname "$0")"
A=$1; B=$2
[ -n "$B" ] || { echo "uso: $0 A B   (832–984)"; exit 1; }
[ "$A" -ge 832 ] && [ "$B" -le 984 ] && [ "$A" -le "$B" ] || { echo "rango fuera del plano I (832–984)"; exit 1; }
export W=${W:-1080} H=${H:-1920} SPP=${SPP:-32}
# Blender como módulo (../CONTRATO.md)
if [ ! -x /opt/bpy/bin/python ] || ! /opt/bpy/bin/python -c "import bpy, scipy, skimage" 2>/dev/null; then
  command -v uv >/dev/null || pip install -q uv
  [ -x /opt/bpy/bin/python ] || uv venv /opt/bpy --python 3.13
  uv pip install --python /opt/bpy/bin/python bpy==5.3.1 numpy scipy pillow scikit-image
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null)
# la forma definitiva y las simulaciones van en la rama; comprobar que están
for f in ../forma_ajustada.json sim/mano.npz; do [ -f "$f" ] || { echo "falta $f"; exit 1; }; done
ls sim/funda_*.npy sim/lavadora_*.npy >/dev/null || { echo "faltan las simulaciones en sim/"; exit 1; }
export FORMA=$(pwd)/../forma_ajustada.json SIM=$(pwd)/sim
/opt/bpy/bin/python planos_i.py render "$A" "$B" frames/i
mkdir -p chunks
N=$((B - A + 1))
ffmpeg -y -loglevel error -framerate 30 -start_number "$A" -i "frames/i/%04d.png" -frames:v "$N" -r 30 \
  -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -vf "scale=1080:1920:flags=lanczos" "chunks/hi_${A}_${B}.mp4"
echo "LISTO chunks/hi_${A}_${B}.mp4"
