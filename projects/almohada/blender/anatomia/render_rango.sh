#!/bin/bash
# Render repartido del plano F (planos_f.py): fotogramas A..B del vídeo a 30 fps → chunks/f_A_B.mp4 (1080×1920, 30 fps,
# crf 14). Salta los fotogramas ya hechos (frames/f/NNNN.png): se puede relanzar tras un reinicio. Funciona en una
# máquina limpia: instala bpy y ffmpeg, baja las mallas de BodyParts3D y MakeHuman y las ramas alm-persona y alm-dormitorio
# (de solo lectura, en /tmp).
#   ./render_rango.sh F 497 580            (F: 16,56–19,36 s → fotogramas 497–580)
#   PCT=25 SPP=16 ./render_rango.sh F 554 554     (prueba rápida)
set -e
cd "$(dirname "$0")"
P=$1; A=$2; B=$3
[ -n "$B" ] || { echo "uso: $0 F A B"; exit 1; }
PCT=${PCT:-100}; SPP=${SPP:-32}
RAIZ=$(git rev-parse --show-toplevel)
if [ ! -x /opt/bpy/bin/python ]; then
  command -v uv >/dev/null || pip install -q uv
  uv venv /opt/bpy --python 3.13 && uv pip install --python /opt/bpy/bin/python bpy==5.3.1 numpy scipy pillow scikit-image
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null)
python3 fetch_bp3d.py                                                  # mallas de anatomía (caché)
ls "$RAIZ"/bomberados/plantillas/realismo/cache/mh_hombre.json >/dev/null 2>&1 || \
  (cd "$RAIZ"/bomberados/plantillas/realismo && python3 fetch_assets.py && python3 bake_mh.py)
rama() {   # rama carpeta
  for i in 1 2 3 4; do git -C "$RAIZ" fetch -q origin "$1" && break || sleep $((2 ** i)); done
  if [ -d "$2" ]; then git -C "$2" checkout -q --detach "origin/$1"; else git -C "$RAIZ" worktree add -q --detach "$2" "origin/$1"; fi
}
rama alm-persona /tmp/alm-persona
rama alm-dormitorio /tmp/alm-dormitorio
export PERSONA=/tmp/alm-persona/projects/almohada/blender/persona
export DORMITORIO=/tmp/alm-dormitorio/projects/almohada/blender/dormitorio
/opt/bpy/bin/python render_rango.py "$P" "$A" "$B" "$PCT" "$SPP"
mkdir -p chunks
N=$((B - A + 1))
ffmpeg -y -loglevel error -framerate 30 -start_number "$A" -i "frames/f/%04d.png" -frames:v "$N" -r 30 \
  -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -vf "scale=1080:1920:flags=lanczos" "chunks/f_${A}_${B}.mp4"
echo "LISTO chunks/f_${A}_${B}.mp4"
