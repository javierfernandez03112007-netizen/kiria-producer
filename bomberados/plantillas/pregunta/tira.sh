#!/bin/bash
# Fotogramas sueltos de la escena repartidos entre 3 navegadores a la vez, y su hoja de contactos (27 fotogramas a PR 0.35 ≈ 1 min).
# Uso: PROJ=projects/<p> [NAV=3] bash bomberados/plantillas/pregunta/tira.sh <carpeta> <salida.jpg> <PR> <columnas> <ancho> t1 t2 t3 …
#   La carpeta se BORRA al empezar: que sea una de pruebas. Los errores de la página salen al final.
T=$(cd "$(dirname "$0")" && pwd); D=$1; O=$2; PR=$3; C=$4; W=$5; shift 5; cd "$T/../../.." || exit 1
[ -n "$PROJ" ] && [ -d "$PROJ/web" ] || { echo "falta PROJ=projects/<p>"; exit 1; }
case "$D" in ""|/|.|..|projects*|*/projects/*) echo "la carpeta de salida tiene que ser una de pruebas, fuera de projects/"; exit 1;; esac
rm -rf "$D"; mkdir -p "$D"; N=${NAV:-3}
for ((k = 0; k < N; k++)); do
  L=""; i=0; for t in "$@"; do ((i % N == k)) && L="$L,{\"n\":\"$(printf '%06.3f' "$t")\",\"t\":$t}"; i=$((i + 1)); done
  [ -n "$L" ] && timeout 280 node "$T/laboratorio.mjs" "$D" "$PR" "[${L:1}]" > "$D/log$k.txt" 2>&1 &
done; wait
grep -h "\[page\]\|rror" "$D"/log*.txt | sort | uniq -c | head
python3 "$T/hoja.py" "$D" "$O" "$C" "$W"
