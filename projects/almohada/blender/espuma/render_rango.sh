#!/bin/bash
# Render repartido del plano H (planos_h.py) → frames/h/NNNN.png y chunks/hi_A_B.mp4; fotogramas A..B del vídeo a 30 fps,
# A y B incluidos (682–831). 1080×1920, 30 fps, libx264 crf 14 preset slow yuv420p. 32 muestras + OIDN.
# Salta los fotogramas ya hechos: se puede relanzar tras un reinicio. Cada fotograma sale igual en cualquier máquina.
# Funciona en una máquina limpia: instala bpy 5.3.1 en /opt/bpy (uv), ffmpeg, y baja la mano de alm-persona en /tmp.
#   ./render_rango.sh 682 705
#   PCT=25 SPP=8 ./render_rango.sh 765 765        (prueba rápida)
set -e
cd "$(dirname "$0")"
A=$1; B=$2
[ -n "$B" ] || { echo "uso: $0 A B   (682–831)"; exit 1; }
[ "$A" -ge 682 ] && [ "$B" -le 831 ] && [ "$A" -le "$B" ] || { echo "rango fuera del plano H (682–831)"; exit 1; }
export PCT=${PCT:-100} SPP=${SPP:-32} W=1080 H=1920
RAIZ=$(git rev-parse --show-toplevel)
# Blender como módulo (../CONTRATO.md)
if [ ! -x /opt/bpy/bin/python ]; then
  command -v uv >/dev/null || pip install -q uv
  uv venv /opt/bpy --python 3.13 && uv pip install --python /opt/bpy/bin/python bpy==5.3.1 numpy scipy pillow scikit-image
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null)
# la mano: persona.mano_derecha() de alm-persona (solo lectura, en un worktree)
rama() {   # rama carpeta
  for i in 1 2 3 4; do git -C "$RAIZ" fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1" && break || sleep $((2 ** i)); done
  git -C "$RAIZ" rev-parse -q --verify "origin/$1" >/dev/null || return 1
  if [ -d "$2" ]; then git -C "$2" fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1" || true; git -C "$2" checkout -q --detach "${3:-origin/$1}"
  else git -C "$RAIZ" worktree prune; git -C "$RAIZ" worktree add -q --detach "$2" "${3:-origin/$1}"; fi
}
# commit fijo de alm-persona: la misma mano en todas las máquinas
rama alm-persona /tmp/alm-persona 3055b58e
export PERSONA=/tmp/alm-persona/projects/almohada/blender/persona
/opt/bpy/bin/python planos_h.py "$A" "$B" frames/h
mkdir -p chunks
N=$((B - A + 1))
ffmpeg -y -loglevel error -framerate 30 -start_number "$A" -i "frames/h/%04d.png" -frames:v "$N" -r 30 \
  -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -vf "scale=1080:1920:flags=lanczos" "chunks/hi_${A}_${B}.mp4"
echo "LISTO chunks/hi_${A}_${B}.mp4"
