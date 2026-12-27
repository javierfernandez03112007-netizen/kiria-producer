#!/bin/bash
# Recoge lo que han subido las máquinas ayudantes: bash junta.sh EPISODIO CARPETA_DE_TOMAS TOMA [TOMA …]. Cada toma vuelve a ser una carpeta de fotogramas .jpg numerados. Dice cuáles faltan y no acepta tomas dibujadas con otra versión de las escenas o de la voz.
cd "$(dirname "$0")"; EP=$1; S=$2; shift 2; mkdir -p $S; F=
for T in "$@"; do R=render-pes${EP#00}-$T; N=$(node -e "import('./web/ep${EP}_plan.js').then(m=>{const q=m.TOMAS.find(q=>q.k==='$T');console.log(q.a-q.de)})")
  [ "$(ls $S/$T 2>/dev/null | wc -l)" = "$N" ] && continue; git fetch -q --depth 1 origin "+refs/heads/$R:refs/remotes/origin/$R" 2>/dev/null || { F="$F $T"; continue; }
  git diff --quiet HEAD origin/$R -- voz/ep${EP}_tiempos.json web ':(exclude)web/*2d.js' ':(exclude)web/monta*' ':(exclude)web/lamina*' ':(exclude)web/*golpes.mjs' || { echo "$T: está dibujada con otra versión"; F="$F $T"; continue; }
  git show origin/$R:projects/pesqueros/trozos/$T.mp4 > $S/$T.mp4 2>/dev/null || { F="$F $T"; continue; }; mkdir -p $S/$T; ffmpeg -y -v error -i $S/$T.mp4 -start_number 0 -q:v 2 $S/$T/%05d.jpg && rm $S/$T.mp4; n=$(ls $S/$T | wc -l); [ $n = $N ] && echo "$T: $n" || { echo "$T: $n de $N"; F="$F $T"; }; done
[ -z "$F" ] && echo COMPLETO || echo "faltan:$F"
