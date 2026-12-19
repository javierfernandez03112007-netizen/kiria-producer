#!/bin/bash
# Render repartido de los planos E y G (planos_eg.py) → chunks/eg_A_B.mp4, y D y J (planos_dj.py) → chunks/dj_A_B.mp4;
# fotogramas A..B del vídeo a 30 fps, A y B incluidos
# (1080×1920, 30 fps, crf 14). Salta los fotogramas ya hechos (frames/eg_<plano>/NNNN.png): se puede relanzar tras un
# reinicio. Funciona en una máquina limpia: instala bpy, baja las ramas alm-dormitorio (y alm-espuma si existe) en /tmp.
#   ./render_rango.sh E 374 496          (E: 374–496, G: 581–681, D: 272–373, J: 985–1094)
#   PCT=25 SPP=16 ./render_rango.sh G 656 656     (prueba rápida)
set -e
cd "$(dirname "$0")"
P=$1; A=$2; B=$3
[ -n "$B" ] || { echo "uso: $0 E|G|D|J A B"; exit 1; }
case "$P" in E|G) GR=eg;; D|J) GR=dj;; *) echo "plano: E, G, D o J"; exit 1;; esac
PCT=${PCT:-100}; SPP=${SPP:-32}
RAIZ=$(git rev-parse --show-toplevel)
# Blender como módulo (CONTRATO.md)
if [ ! -x /opt/bpy/bin/python ]; then
  command -v uv >/dev/null || pip install -q uv
  uv venv /opt/bpy --python 3.13 && uv pip install --python /opt/bpy/bin/python bpy==5.3.1 numpy scipy pillow scikit-image
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null)
# ramas de las otras máquinas, de solo lectura, en worktrees
rama() {   # rama carpeta
  for i in 1 2 3 4; do git -C "$RAIZ" fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1" && break || sleep $((2 ** i)); done
  git -C "$RAIZ" rev-parse -q --verify "origin/$1" >/dev/null || return 1
  if [ -d "$2" ]; then git -C "$2" fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1"; git -C "$2" checkout -q --detach "origin/$1"; else git -C "$RAIZ" worktree add -q --detach "$2" "origin/$1"; fi
}
rama alm-dormitorio /tmp/alm-dormitorio
rama alm-espuma /tmp/alm-espuma 2>/dev/null || echo "alm-espuma no disponible: hundimiento propio"
# anatomía del corte lateral de E (desde «contorno»): alm-anatomia 755cf1c, con sus mallas y el cuerpo del kit
if [ "$P" = E ] && [ "$B" -ge 441 ]; then
  for i in 1 2 3 4; do git -C "$RAIZ" fetch -q origin "+refs/heads/alm-anatomia:refs/remotes/origin/alm-anatomia" && break || sleep $((2 ** i)); done
  [ -d /tmp/alm-anatomia ] || git -C "$RAIZ" worktree add -q --detach /tmp/alm-anatomia 755cf1c
  (cd /tmp/alm-anatomia/projects/almohada/blender/anatomia && python3 fetch_bp3d.py)
  K=/tmp/alm-anatomia/bomberados/plantillas/realismo
  ls "$K"/cache/mh_hombre.json >/dev/null 2>&1 || (cd "$K" && python3 fetch_assets.py && python3 bake_mh.py)
  export ANATOMIA=/tmp/alm-anatomia/projects/almohada/blender/anatomia
fi
export DORMITORIO=/tmp/alm-dormitorio/projects/almohada/blender/dormitorio
export ESPUMA=/tmp/alm-espuma/projects/almohada/blender/espuma
/opt/bpy/bin/python render_rango.py "$P" "$A" "$B" "$PCT" "$SPP"
mkdir -p chunks
N=$((B - A + 1))
ffmpeg -y -loglevel error -framerate 30 -start_number "$A" -i "frames/${GR}_${P}/%04d.png" -frames:v "$N" -r 30 \
  -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -vf "scale=1080:1920:flags=lanczos" "chunks/${GR}_${A}_${B}.mp4"
echo "LISTO chunks/${GR}_${A}_${B}.mp4"
