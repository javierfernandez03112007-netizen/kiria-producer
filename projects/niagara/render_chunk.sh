#!/bin/bash
# Máquina de ayuda: renderiza los fotogramas A..B-1 de «La central del Niágara» (60 fps, 1080 × 1920) y los sube como JPG sueltos
# (chunks/all_A_B/f*.jpg, sin recodificar: idénticos a los de la máquina principal) a la rama <PFX>-X (por defecto render-nia).
#   bash projects/niagara/render_chunk.sh A B X [PFX]
#   PREP=1 bash projects/niagara/render_chunk.sh       → solo prepara la máquina (three.js y texturas/HDRI de Poly Haven) y sale
# Desde la raíz del repo, en la rama claude/stoic-newton-ja94mt al día (git fetch origin claude/stoic-newton-ja94mt && git checkout -B
# claude/stoic-newton-ja94mt FETCH_HEAD).
set -u
cd "$(dirname "$0")"
# 1) three.js r170 (web/node_modules no se sube al repo: aquí es un enlace a la carpeta de pruebas del kit de realismo)
if [ ! -f web/node_modules/three/build/three.module.js ]; then
  K=../../bomberados/plantillas/realismo/prueba/web
  mkdir -p $K && (cd $K && npm install --no-save --silent three@0.170.0 >/dev/null 2>&1)
  rm -rf web/node_modules; ln -s ../../../bomberados/plantillas/realismo/prueba/web/node_modules web/node_modules
fi
[ -f web/node_modules/three/build/three.module.js ] || { echo "ERROR: no se pudo instalar three.js"; exit 1; }
# 2) HDRI y texturas (caché en bomberados/plantillas/realismo/cache/, fuera del repo; lo ya bajado no se vuelve a pedir)
python3 ../../bomberados/plantillas/realismo/fetch_assets.py > /dev/null && python3 preparar.py || { echo "ERROR: faltan assets"; exit 1; }
[ "${PREP:-0}" = "1" ] && { echo "PREPARADA (three.js y assets al día)"; exit 0; }
A=$1; B=$2; X=$3; PFX=${4:-render-nia}
mkdir -p out/frames chunks
# si la escena ha cambiado desde el último render de esta máquina, los fotogramas viejos no valen (SKIP=1 los daría por buenos)
SRC=$(git rev-parse HEAD:projects/niagara/web 2>/dev/null)
if [ "$(cat out/frames/.src 2>/dev/null)" != "$SRC" ]; then find out/frames -name 'f*.jpg' -delete; echo "$SRC" > out/frames/.src; echo "escena nueva: borro los fotogramas viejos"; fi
for attempt in 1 2 3 4; do
  for w in 0 1 2; do PR=1 FPS=60 SKIP=1 timeout 30000 node web/capture.mjs out/frames --range $A $B $w 3 > out/w$w.log 2>&1 & sleep 5; done
  wait
  miss=$(python3 -c "import os; print(sum(1 for i in range($A, $B) if not os.path.exists('out/frames/f%05d.jpg'%i)))")
  echo "$(date +%H:%M) intento $attempt: faltan $miss"
  [ "$miss" = "0" ] && break
done
[ "$miss" = "0" ] || { echo "ERROR: faltan $miss fotogramas"; tail -5 out/w0.log; exit 1; }
F=chunks/all_${A}_${B}; rm -rf chunks/all_*; mkdir -p $F
python3 -c "
import shutil
for i in range($A, $B):
    shutil.copy('out/frames/f%05d.jpg' % i, '$F/f%05d.jpg' % i)"
cd ../..
git checkout -q -B $PFX-$X
git add -f projects/niagara/$F
git commit -qm "La central del Niágara: trozo $A-$B renderizado (máquina de ayuda $X)"
for i in 1 2 3 4 5; do git push -q -f -u origin $PFX-$X && break; sleep $((2 ** i)); done
echo "SUBIDO $PFX-$X $F ($(du -sh projects/niagara/$F | cut -f1))"
