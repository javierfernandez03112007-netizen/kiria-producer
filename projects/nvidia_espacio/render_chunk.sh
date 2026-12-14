#!/bin/bash
# Máquina de ayuda: renderiza los fotogramas A..B-1 de «IA en el espacio» y los sube como JPG sueltos (sin recodificar: idénticos a los de la
# máquina principal) a la rama <PFX>-X (por defecto render-espacio).
#   bash projects/nvidia_espacio/render_chunk.sh A B X [PFX]          → vídeo bueno: 60 fps, PR 1 (1080 × 1920) → chunks/all_A_B/
#   PREV=1 bash projects/nvidia_espacio/render_chunk.sh A B X [PFX]   → vista previa: 30 fps, PR 0,5 (540 × 960) → chunks/prev_A_B/
#   PREP=1 bash projects/nvidia_espacio/render_chunk.sh               → solo prepara la máquina (three.js) y sale
# Desde la raíz del repo, en la rama claude/stoic-newton-ja94mt al día (git fetch origin claude/stoic-newton-ja94mt && git checkout -B
# claude/stoic-newton-ja94mt FETCH_HEAD). La escena solo necesita three.js r170 (las texturas de la Tierra y las letras están en el repo).
set -u
cd "$(dirname "$0")"
KIT=../../bomberados/plantillas/realismo/prueba/web
if [ ! -f $KIT/node_modules/three/build/three.module.js ]; then
  mkdir -p $KIT && (cd $KIT && for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 > /dev/null 2>&1 && break; sleep $((2 ** i)); done)
fi
[ -e web/node_modules ] || ln -s ../../../bomberados/plantillas/realismo/prueba/web/node_modules web/node_modules
[ -f web/node_modules/three/build/three.module.js ] || { echo "ERROR: no se pudo instalar three.js"; exit 1; }
[ "${PREP:-0}" = "1" ] && { echo "PREPARADA (three.js al día)"; exit 0; }
A=$1; B=$2; X=$3; PFX=${4:-render-espacio}
if [ "${PREV:-0}" = "1" ]; then FPS=30; PR=0.5; OUT=out/prev; TAG=prev; else FPS=60; PR=1; OUT=out/frames; TAG=all; fi
mkdir -p $OUT chunks
# si la escena ha cambiado desde el último render de esta máquina, los fotogramas viejos no valen (SKIP=1 los daría por buenos)
SRC=$(cd ../.. && echo "$(git rev-parse HEAD:projects/nvidia_espacio/web) $(git rev-parse HEAD:projects/nvidia_espacio/tiempos.json)")
if [ "$(cat $OUT/.src 2>/dev/null)" != "$SRC" ]; then find $OUT -name 'f*.jpg' -delete; echo "$SRC" > $OUT/.src; echo "escena nueva: borro los fotogramas viejos"; fi
for attempt in 1 2 3 4; do
  for w in 0 1 2; do PR=$PR FPS=$FPS SKIP=1 timeout 30000 node web/capture.mjs $OUT --range $A $B $w 3 > out/w$w.log 2>&1 & sleep 5; done
  wait
  miss=$(python3 -c "import os; print(sum(1 for i in range($A, $B) if not os.path.exists('$OUT/f%05d.jpg'%i)))")
  echo "$(date +%H:%M) intento $attempt: faltan $miss"
  [ "$miss" = "0" ] && break
done
[ "$miss" = "0" ] || { echo "ERROR: faltan $miss fotogramas"; tail -5 out/w0.log; exit 1; }
F=chunks/${TAG}_${A}_${B}; rm -rf chunks/all_* chunks/prev_*; mkdir -p $F
python3 -c "
import shutil
for i in range($A, $B):
    shutil.copy('$OUT/f%05d.jpg' % i, '$F/f%05d.jpg' % i)"
cd ../..
git checkout -q -B $PFX-$X
git add -f projects/nvidia_espacio/$F
git commit -qm "IA en el espacio: trozo $TAG $A-$B renderizado (máquina de ayuda $X)"
for i in 1 2 3 4 5; do git push -q -f -u origin $PFX-$X && break; sleep $((2 ** i)); done
echo "SUBIDO $PFX-$X $F ($(du -sh projects/nvidia_espacio/$F | cut -f1))"
