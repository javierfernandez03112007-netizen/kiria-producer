#!/bin/bash
# Render repartido de los planos A, B y C (planos_abc.py): fotogramas A..B-1 del vídeo a 30 fps (B no entra)
# → chunks/abc_A_B.mp4 (1080×1920, 30 fps, libx264 crf 14, yuv420p). A 0–91, B 91–190, C 190–272.
# Salta los fotogramas ya hechos (frames/abc/NNNN.png): se puede relanzar tras un reinicio. Funciona en una máquina limpia:
# instala bpy y ffmpeg, saca alm-persona y alm-anatomia (commits fijos) como worktrees en /tmp y baja las cachés.
#   ./render_rango.sh 0 18
#   PCT=25 SPP=8 ./render_rango.sh 88 89        (prueba rápida)
set -e
cd "$(dirname "$0")"
A=$1; B=$2
[ -n "$B" ] || { echo "uso: $0 A B   (fotogramas A..B-1)"; exit 1; }
PCT=${PCT:-100}; SPP=${SPP:-32}
PERSONA_COMMIT=${PERSONA_COMMIT:-ac0489b}
ANATOMIA_COMMIT=${ANATOMIA_COMMIT:-76cdcf4}
RAIZ=$(git rev-parse --show-toplevel)
WT=${WT:-/tmp}          # dónde van los worktrees de las otras ramas
# Blender como módulo (CONTRATO.md)
if [ ! -x /opt/bpy/bin/python ]; then
  command -v uv >/dev/null || pip install -q uv
  uv venv /opt/bpy --python 3.13 && uv pip install --python /opt/bpy/bin/python bpy==5.3.1 numpy scipy pillow scikit-image
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null)
# ramas de las otras máquinas, de solo lectura, en worktrees y en un commit fijo
rama() {   # rama carpeta commit
  for i in 1 2 3 4; do git -C "$RAIZ" fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1" && break || sleep $((2 ** i)); done
  if [ -d "$2" ]; then git -C "$2" checkout -q --detach "$3"; else git -C "$RAIZ" worktree add -q --detach "$2" "$3"; fi
}
rama alm-persona $WT/alm-persona "$PERSONA_COMMIT"
rama alm-anatomia $WT/alm-anatomia "$ANATOMIA_COMMIT"
export PERSONA=$WT/alm-persona/projects/almohada/blender/persona
export ANATOMIA=$WT/alm-anatomia/projects/almohada/blender/anatomia
# cachés: MakeHuman (la baja la persona), el cuerpo horneado que usa la anatomía y las mallas de BodyParts3D
/opt/bpy/bin/python -c "import sys; sys.path.insert(0, '$PERSONA'); import mh_blender; mh_blender.asegurar_cache()"
KP=$WT/alm-persona/bomberados/plantillas/realismo
KA=$WT/alm-anatomia/bomberados/plantillas/realismo
mkdir -p "$KA/cache"
[ -e "$KA/cache/mh" ] || ln -s "$KP/cache/mh" "$KA/cache/mh"
[ -f "$KA/cache/mh_hombre.json" ] || (cd "$KA" && /opt/bpy/bin/python bake_mh.py >/dev/null)
(cd "$ANATOMIA" && /opt/bpy/bin/python fetch_bp3d.py >/dev/null)
# render (los assets de Poly Haven se bajan solos a cache/)
/opt/bpy/bin/python render_rango.py "$A" "$B" "$PCT" "$SPP"
mkdir -p chunks
N=$((B - A))
ffmpeg -y -loglevel error -framerate 30 -start_number "$A" -i "frames/abc/%04d.png" -frames:v "$N" -r 30 \
  -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -vf "scale=1080:1920:flags=lanczos" "chunks/abc_${A}_${B}.mp4"
echo "LISTO chunks/abc_${A}_${B}.mp4"
