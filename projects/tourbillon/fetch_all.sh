#!/bin/bash
# Recoge los fotogramas sueltos (chunks/all_A_B/f*.jpg) de las ramas render-tourbillon-* (máquinas de ayuda) y mete en out/frames los que falten.
# Solo acepta trozos hechos con el código bueno: el tramo del motor (fotogramas 1038–2754: entre 17,30 s y 45,9 s el coche no se ve,
# main.js → COCHE.visible) desde el commit escrito en out/base_motor; el resto (con el coche), desde el de out/base_coche, que se escribe
# cuando la forma del coche esté terminada (los dos se leen en cada vuelta: se pueden cambiar sin parar el recolector).
# Cuando están los N fotogramas escribe out/TODO_LISTO y monta el vídeo (compose_tourbillon.py → out/tourbillon.mp4).
# No toca los renders locales. Uso: setsid nohup ./fetch_all.sh > out/fetch.log 2>&1 &
cd /home/user/kiria-producer/projects/tourbillon
PFX=${PFX:-render-tourbillon}
N=$(python3 -c "import re; print(int(round(float(re.search(r'export const FIN = ([0-9.]+)', open('web/historia.js').read()).group(1)) * 60)))")
SIN_A=1038; SIN_B=2754
missing() { python3 -c "import os; print(sum(1 for i in range($N) if not os.path.exists('out/frames/f%05d.jpg'%i)))"; }
mkdir -p out/frames
while true; do
  git fetch -q origin "+refs/heads/$PFX-*:refs/remotes/origin/$PFX-*" 2>/dev/null
  for br in $(git branch -r --list "origin/$PFX-*"); do
    for d in $(git ls-tree --full-tree --name-only $br projects/tourbillon/chunks/ 2>/dev/null | grep -E 'all_[0-9]+_[0-9]+$'); do
      tag=$(basename $d); h=$(git rev-parse $br:$d 2>/dev/null); [ -f out/$tag.$h.done ] && continue
      ab=${tag#all_}; A=${ab%_*}; B=${ab#*_}
      if [ "$A" -ge $SIN_A ] && [ "$B" -le $SIN_B ]; then base=$(cat out/base_motor 2>/dev/null); else base=$(cat out/base_coche 2>/dev/null); fi
      [ -n "$base" ] || continue
      if ! git merge-base --is-ancestor $base $br 2>/dev/null; then
        [ -f out/$tag.$h.viejo ] || { echo "$(date +%H:%M:%S) $br $tag: hecho con código anterior a ${base:0:8}, no vale"; touch out/$tag.$h.viejo; }
        continue
      fi
      rm -rf out/tmp_$tag && mkdir -p out/tmp_$tag && git -C /home/user/kiria-producer archive $br $d | tar -x -C out/tmp_$tag || continue
      k=0; for f in out/tmp_$tag/$d/f[0-9][0-9][0-9][0-9][0-9].jpg; do b=$(basename $f); [ -s "$f" ] || continue; if [ ! -f out/frames/$b ]; then mv $f out/frames/$b; k=$((k + 1)); fi; done
      rm -rf out/tmp_$tag; touch out/$tag.$h.done; echo "$(date +%H:%M:%S) $br $tag: $k fotogramas nuevos"
    done
  done
  m=$(missing); echo "$(date +%H:%M:%S) faltan $m de $N"
  [ "$m" = "0" ] && break
  sleep 30
done
touch out/TODO_LISTO; echo "$(date +%H:%M:%S) están los $N fotogramas; monto el vídeo"
python3 compose_tourbillon.py > out/compose.log 2>&1 && echo "$(date +%H:%M:%S) MONTADO out/tourbillon.mp4" || echo "$(date +%H:%M:%S) ERROR al montar (ver out/compose.log)"
