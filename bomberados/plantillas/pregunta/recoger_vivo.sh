#!/bin/bash
# SESIÓN PRINCIPAL: guarda los trozos de UN commit según van llegando (cada máquina pisa su rama con el siguiente encargo) hasta cubrir los
# fotogramas [A, B), y los pasa a out/frames. Al acabar dice LISTO. Lánzalo en segundo plano justo después de mandar los encargos.
# Uso: bash bomberados/plantillas/pregunta/recoger_vivo.sh projects/<p> <commit> <A> <B> [carpeta de trozos] [segundos como mucho]
cd "$(dirname "$0")/../../.." || exit 1
P=$1; NAME=$(basename "$P"); REV=${2:0:7}; A=$3; B=$4; D=${5:-$(mktemp -d)}; MAX=${6:-3000}; mkdir -p "$D" "$P/out/frames"; t0=$SECONDS
while [ $((SECONDS - t0)) -lt "$MAX" ]; do
  timeout 100 git fetch -q origin '+refs/heads/render-bomberados-m*:refs/remotes/origin/render-bomberados-m*' 2>/dev/null
  for r in $(git for-each-ref --format='%(refname)' 'refs/remotes/origin/render-bomberados-m*'); do
    case "$(git log -1 --format=%s "$r" 2>/dev/null)" in *rev=$REV*) ;; *) continue ;; esac
    for f in $(git ls-tree --name-only "$r" "trozos/$NAME/" | grep '\.mp4$'); do
      b=$(basename "$f"); [ -f "$D/$b" ] || { git cat-file blob "$r:$f" > "$D/$b.tmp" && mv "$D/$b.tmp" "$D/$b" && echo "$(date -u +%H:%M:%S) ${r##*-} $b"; }
    done
  done
  python3 - "$D" "$A" "$B" <<'PY' && { L=1; break; }
import os, re, sys
c = set()
for f in os.listdir(sys.argv[1]):
    m = re.search(r"_(\d+)_(\d+)\.mp4$", f)
    if m:
        c |= set(range(int(m[1]), int(m[2])))
sys.exit(0 if set(range(int(sys.argv[2]), int(sys.argv[3]))) <= c else 1)
PY
  sleep 8
done
[ -n "$L" ] || { echo "SIN ACABAR"; ls "$D"; exit 1; }
for f in "$D"/*.mp4; do a=$(basename "$f" .mp4 | awk -F_ '{print $(NF-1)}'); echo "$a $f"; done | sort -n |
  xargs -P 4 -L 1 sh -c 'ffmpeg -v error -y -i "$2" -start_number "$1" -q:v 2 "$0/out/frames/f%05d.jpg"' "$P"
echo "LISTO $(date -u +%H:%M:%S) $(ls "$P/out/frames" | wc -l) fotogramas"
