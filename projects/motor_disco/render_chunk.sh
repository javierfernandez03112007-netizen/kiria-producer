#!/bin/bash
# Máquina de ayuda: renderiza los fotogramas A..B-1 de «El motor de 13 kilos» y los sube como JPG sueltos (sin recodificar: idénticos a los
# de la máquina principal) a la rama <PFX>-X (por defecto render-motor_disco).
#   bash projects/motor_disco/render_chunk.sh A B X [PFX]                 → vídeo bueno: 60 fps, PR 1 (1080 × 1920) → chunks/all_A_B/
#   PREV=1 bash projects/motor_disco/render_chunk.sh A B X [PFX]          → vista previa: 30 fps, PR 0,5 (540 × 960) → chunks/prev_A_B/
#   PREP=1 bash projects/motor_disco/render_chunk.sh                      → solo prepara la máquina (three.js, HDRI) y sale
# Desde la raíz del repo, en la rama claude/stoic-newton-ja94mt al día (git fetch origin claude/stoic-newton-ja94mt && git checkout -B
# claude/stoic-newton-ja94mt FETCH_HEAD).
set -u
cd "$(dirname "$0")"
# 1) el kit de realismo (no está en el repo): HDRI de Poly Haven y three.js r170 en su carpeta de pruebas (web/node_modules es un enlace a
#    ella). El estudio negro usa el HDRI studio_small_09, que baja el preparar.py del Tourbillon. Lo ya bajado no se vuelve a pedir.
bash ../../bomberados/plantillas/realismo/preparar.sh > /dev/null || { echo "ERROR: no se pudo preparar el kit de realismo"; exit 1; }
python3 ../tourbillon/preparar.py > /dev/null || { echo "ERROR: no se pudo bajar el HDRI del estudio"; exit 1; }
[ -e web/node_modules ] || ln -s ../../../bomberados/plantillas/realismo/prueba/web/node_modules web/node_modules
[ -e ../tourbillon/web/node_modules ] || ln -s ../../../bomberados/plantillas/realismo/prueba/web/node_modules ../tourbillon/web/node_modules
[ -f web/node_modules/three/build/three.module.js ] || { echo "ERROR: no se pudo instalar three.js"; exit 1; }
[ -f ../../bomberados/plantillas/realismo/cache/ph/hdri/studio_small_09_2k.hdr ] || { echo "ERROR: falta el HDRI studio_small_09"; exit 1; }
[ "${PREP:-0}" = "1" ] && { echo "PREPARADA (three.js y HDRI al día)"; exit 0; }
A=$1; B=$2; X=$3; PFX=${4:-render-motor_disco}
if [ "${PREV:-0}" = "1" ]; then FPS=30; PR=0.5; OUT=out/prev; TAG=prev; else FPS=60; PR=1; OUT=out/frames; TAG=all; fi
mkdir -p $OUT chunks
# si la escena ha cambiado desde el último render de esta máquina, los fotogramas viejos no valen (SKIP=1 los daría por buenos): la escena
# es web/ + tiempos.json + el V16 del Tourbillon (lo usa la báscula)
SRC=$(cd ../.. && echo "$(git rev-parse HEAD:projects/motor_disco/web) $(git rev-parse HEAD:projects/motor_disco/tiempos.json) $(git rev-parse HEAD:projects/tourbillon/web)")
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
git add -f projects/motor_disco/$F
git commit -qm "Motor de 13 kilos: trozo $TAG $A-$B renderizado (máquina de ayuda $X)"
for i in 1 2 3 4 5; do git push -q -f -u origin $PFX-$X && break; sleep $((2 ** i)); done
echo "SUBIDO $PFX-$X $F ($(du -sh projects/motor_disco/$F | cut -f1))"
