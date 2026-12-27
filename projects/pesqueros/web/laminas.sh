#!/bin/bash
# bash web/laminas.sh: vuelve a sacar las láminas de la serie (portadas, presentación, colores, personajes, destacados y letrero) en out/1_identidad
cd "$(dirname "$0")/.."; O=out/1_identidad; mkdir -p $O/destacados
f() { node web/pagina.mjs web/lamina.html $O/$1.png $2 $3 --datos "$4" $5 $6; }
f portada_de_la_serie 1080 1920 '{"l":"portada_serie"}'; f presentacion_4x5 1080 1350 '{"l":"presentacion"}'; f presentacion_16x9 1920 1080 '{"l":"presentacion_ancha"}'; f portada_episodio_001 1080 1920 '{"l":"portada_episodio"}'
f miniatura_episodio_001 1080 1920 '{"l":"portada_episodio","t":["10 SEGUIDORES","= 1 BARCO"],"f":"/out/5_episodio_001/base/13_huye_de_la_niebla.png","y":400,"an":862,"em":0}'   # la parte 3:4 del centro (y 240–1680) es la que se ve en el perfil
f miniatura_episodio_002 1080 1920 '{"l":"portada_episodio","ep":2,"t":["ELIGE","TU BARCO"],"f":"/out/6_episodio_002/base/salto_0.png","y":400,"an":862,"em":0}'   # base: fotograma 0 de la toma «salto» del 002, bajado 190 px (el cielo de arriba se estira)
f colores_y_letras 1080 1350 '{"l":"identidad"}'; f personajes 1080 1350 '{"l":"reparto"}'; f letrero 1600 660 '{"l":"letrero"}' --claro 1
n=1; for k in Barcos Mapa Episodios Votos Reglas Tripulación; do f destacados/${n}_$(echo $k | tr 'A-ZÁÉÍÓÚáéíóú' 'a-zaeiouaeiou') 1080 1920 "{\"l\":\"destacado\",\"k\":\"$k\"}"; n=$((n+1)); done
