#!/bin/bash
# bash web/gigante.sh <carpeta>: el mapa gigante. Deja en <carpeta> mapaP*.jpg (pintado, sin barcos) y mapaB*.jpg (a tinta sobre papel), que usa el montaje de los episodios,
# y en web/fondos/mapa.jpg el de 420 barcos que usa web/mapa.html (≈ 40 s cada mosaico con tres procesos).
set -e; cd "$(dirname "$0")/.."; T=$(mkdir -p "$1" && cd "$1" && pwd); PY=/opt/vis/bin/python; mkdir -p web/fondos out/2_mapa
mosaico() { mkdir -p $T/$1; for k in 0 1 2; do node web/captura.mjs mapa $T/$1/m.png 1080 1920 --ss 1.25 --trozos 4x4 --parte $k/3 --datos "$2" & done; wait; }
mosaico mapaP '{"ids":[],"e":1.3,"tinta":1.9}'; $PY web/junta_mapa.py $T/mapaP $T/mapaP
mosaico mapaB '{"ids":[],"e":1.3,"tinta":1.9,"papel":[560,900,-50]}'; $PY web/junta_mapa.py $T/mapaB $T/mapaB --papel $T/mapaP_2.jpg
if [ ! -f web/fondos/mapa.jpg ]; then mosaico mapa4 '{"barcos":420,"e":1.3,"tinta":1.9}'; $PY web/junta_mapa.py $T/mapa4 $T/mapa4; cp $T/mapa4.jpg web/fondos/mapa.jpg; fi
node web/pagina.mjs web/mapa.html out/2_mapa/mapa_gigante.jpg 1080 1920 --escala 4 --calidad 92; node web/pagina.mjs web/mapa.html out/2_mapa/mapa_movil.jpg 1080 1920 --calidad 94
