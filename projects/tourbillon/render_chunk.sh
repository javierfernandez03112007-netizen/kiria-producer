#!/bin/bash
# Máquina de ayuda: renderiza los fotogramas A..B-1 de «El Bugatti Tourbillon por dentro» (60 fps, 1080 × 1920) y los sube como JPG sueltos
# (chunks/all_A_B/f*.jpg, sin recodificar: idénticos a los de la máquina principal) a la rama <PFX>-X (por defecto render-tourbillon).
#   bash projects/tourbillon/render_chunk.sh A B X [PFX]
#   PREP=1 bash projects/tourbillon/render_chunk.sh       → solo prepara la máquina (three.js y texturas/HDRI de Poly Haven) y sale
# Desde la raíz del repo, en la rama claude/stoic-newton-ja94mt al día (git fetch origin claude/stoic-newton-ja94mt && git checkout -B
# claude/stoic-newton-ja94mt FETCH_HEAD).
set -u
cd "$(dirname "$0")"
# 1) el kit de realismo (no está en el repo): HDRI y texturas de Poly Haven, cuerpos de MakeHuman horneados (cache/mh_*.json) y three.js r170
#    en su carpeta de pruebas (web/node_modules es un enlace a ella). Lo ya bajado no se vuelve a pedir.
bash ../../bomberados/plantillas/realismo/preparar.sh > /dev/null || { echo "ERROR: no se pudo preparar el kit de realismo"; exit 1; }
[ -e web/node_modules ] || ln -s ../../../bomberados/plantillas/realismo/prueba/web/node_modules web/node_modules
[ -f web/node_modules/three/build/three.module.js ] || { echo "ERROR: no se pudo instalar three.js"; exit 1; }
# 2) lo que el Tourbillon usa además del kit: HDRI del estudio y texturas de las piezas
python3 preparar.py > /dev/null || { echo "ERROR: faltan assets del Tourbillon"; exit 1; }
[ "${PREP:-0}" = "1" ] && { echo "PREPARADA (three.js y assets al día)"; exit 0; }
A=$1; B=$2; X=$3; PFX=${4:-render-tourbillon}
mkdir -p out/frames chunks
# si la escena ha cambiado desde el último render de esta máquina, los fotogramas viejos no valen (SKIP=1 los daría por buenos)
SRC=$(git rev-parse HEAD:projects/tourbillon/web 2>/dev/null)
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
git add -f projects/tourbillon/$F
git commit -qm "Tourbillon: trozo $A-$B renderizado (máquina de ayuda $X)"
for i in 1 2 3 4 5; do git push -q -f -u origin $PFX-$X && break; sleep $((2 ** i)); done
echo "SUBIDO $PFX-$X $F ($(du -sh projects/tourbillon/$F | cut -f1))"
