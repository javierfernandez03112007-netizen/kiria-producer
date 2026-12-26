#!/bin/bash
# bash web/fotos_ep1.sh: imágenes base del episodio 001 y del cartel (1080×1920, sin texto) en out/5_episodio_001/base
cd "$(dirname "$0")/.."; O=out/5_episodio_001/base; mkdir -p $O
cat <<'L' | xargs -P 3 -L1 sh -c 'node web/captura.mjs $1 out/5_episodio_001/base/$0.png ${4:-1080} ${5:-1920} --ss 2 --t ${3:-1.5} --datos "$2" | grep -E "ERROR|FALLO|CON" && echo "$0 MAL"; true'
01_la_gota gota {\"R\":17}
02_se_pinta_el_puerto gota {\"R\":88,\"corona\":0} 2.2
03_seis_mares mapa {\"ids\":[],\"e\":1.3,\"tinta\":1.9,\"papel\":[560,900,560]}
09_puerto_vacio vacio {}
10_la_primera_sin_pintar primera {}
11_el_faro farol {}
12_la_niebla niebla {}
13_huye_de_la_niebla niebla {\"flota\":[[1,-1.0,31,-1.05,0.5]],\"cam\":[-2,5.2,66,0,17.5,-20,50]}
cartel cartel {}
cartel_ancho cartel {\"cam\":[-1,9.5,134,2.5,10.2,0,34]} 1.5 1920 1080
cartel_cuadrado cartel {\"cam\":[-1,9.5,134,2.5,26.8,0,48.7]} 1.5 1080 900
L
