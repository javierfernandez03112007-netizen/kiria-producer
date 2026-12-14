#!/bin/bash
# Recoge los fotogramas sueltos de las ramas render-espacio-* (máquinas de ayuda) y mete en out/frames (o out/prev) los que falten.
# Solo acepta trozos hechos con el código bueno: desde el commit escrito en out/base (o out/base_prev), que se lee en cada vuelta (se puede
# cambiar sin parar el recolector). Cuando están todos, monta: el vídeo bueno (compose_espacio.py → out/nvidia_espacio.mp4) o la vista previa
# (FRAMES_DIR=out/prev FPS_IN=30 → out/prev.mp4).
#   setsid nohup ./fetch_all.sh > out/fetch.log 2>&1 &              (vídeo bueno: chunks/all_A_B, 60 fps)
#   PREV=1 setsid nohup ./fetch_all.sh > out/fetch_prev.log 2>&1 &  (vista previa: chunks/prev_A_B, 30 fps)
cd /home/user/kiria-producer/projects/nvidia_espacio
PFX=${PFX:-render-espacio}
if [ "${PREV:-0}" = "1" ]; then FPS=30; DIR=out/prev; TAG=prev; BASE=out/base_prev; DST=out/prev.mp4; else FPS=60; DIR=out/frames; TAG=all; BASE=out/base; DST=out/nvidia_espacio.mp4; fi
# N = FIN × FPS (FIN = fin de la voz + COLA, como en web/historia.js)
N=$(python3 -c "import json, re; d = json.load(open('tiempos.json')); c = float(re.search(r'const COLA = ([0-9.]+);', open('web/historia.js').read()).group(1)); print(int(round((d[-1]['end'] + c) * $FPS)))")
missing() { python3 -c "import os; print(sum(1 for i in range($N) if not os.path.exists('$DIR/f%05d.jpg'%i)))"; }
mkdir -p $DIR
while true; do
  git fetch -q origin "+refs/heads/$PFX-*:refs/remotes/origin/$PFX-*" 2>/dev/null
  for br in $(git branch -r --list "origin/$PFX-*"); do
    for d in $(git ls-tree --full-tree --name-only $br projects/nvidia_espacio/chunks/ 2>/dev/null | grep -E "${TAG}_[0-9]+_[0-9]+$"); do
      tag=$(basename $d); h=$(git rev-parse $br:$d 2>/dev/null); [ -f out/$tag.$h.done ] && continue
      base=$(cat $BASE 2>/dev/null); [ -n "$base" ] || continue
      if ! git merge-base --is-ancestor $base $br 2>/dev/null; then
        [ -f out/$tag.$h.viejo ] || { echo "$(date +%H:%M:%S) $br $tag: hecho con código anterior a ${base:0:8}, no vale"; touch out/$tag.$h.viejo; }
        continue
      fi
      rm -rf out/tmp_$tag && mkdir -p out/tmp_$tag && git -C /home/user/kiria-producer archive $br $d | tar -x -C out/tmp_$tag || continue
      k=0; for f in out/tmp_$tag/$d/f[0-9][0-9][0-9][0-9][0-9].jpg; do b=$(basename $f); [ -s "$f" ] || continue; if [ ! -f $DIR/$b ]; then mv $f $DIR/$b; k=$((k + 1)); fi; done
      rm -rf out/tmp_$tag; touch out/$tag.$h.done; echo "$(date +%H:%M:%S) $br $tag: $k fotogramas nuevos"
    done
  done
  m=$(missing); echo "$(date +%H:%M:%S) faltan $m de $N"
  [ "$m" = "0" ] && break
  sleep 30
done
touch out/TODO_LISTO_$TAG; echo "$(date +%H:%M:%S) están los $N fotogramas; monto"
if [ "$TAG" = "prev" ]; then
  FRAMES_DIR=$DIR FPS_IN=30 PRESET=veryfast python3 compose_espacio.py out/prev.mp4 > out/compose_prev.log 2>&1 && echo "$(date +%H:%M:%S) MONTADA out/prev.mp4" || echo "$(date +%H:%M:%S) ERROR al montar (ver out/compose_prev.log)"
else
  python3 compose_espacio.py > out/compose.log 2>&1 && echo "$(date +%H:%M:%S) MONTADO $DST" || echo "$(date +%H:%M:%S) ERROR al montar (ver out/compose.log)"
fi
