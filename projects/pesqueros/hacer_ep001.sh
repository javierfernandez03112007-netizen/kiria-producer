#!/bin/bash
# Episodio 001 entero: bash hacer_ep001.sh <carpeta de trabajo> [solo]   («solo» = sin volver a dibujar las tomas 3D, que tardan ≈ 18 min; el resto, ≈ 5 min)
# Deja out/5_episodio_001/pesqueros_al_poder_ep001.mp4. Las tomas salen de web/ep001.js, las letras y los pasos de web/ep001_2d.js, el sonido de sonido/ep001.py y la voz de voz/ep001.mp3.
set -e; cd "$(dirname "$0")"; T=$(mkdir -p "$1" && cd "$1" && pwd); PY=/opt/vis/bin/python; export PYTHONDONTWRITEBYTECODE=1 VOCES=$T/voces; mkdir -p $T/tomas/logo $T/voces $T/fin out/5_episodio_001
[ -f $T/mapaP.jpg ] || bash web/gigante.sh $T
if [ "$2" != solo ]; then for k in 0 1 2; do node web/rueda.mjs 001 $T/tomas --parte $k/3 --faltan 1 & done; wait; fi
if [ ! -f $T/tomas/logo/00533.jpg ]; then mkdir -p $T/logo; for k in 0 1 2; do node web/pagina.mjs web/cortinilla.html $T/logo 1080 1920 --video $((k*25)) $((k*25+25)) 30 --ext .jpg --calidad 96 --datos '{"cae":0.80,"l1":0.93,"l2":1.63,"cinta":1.86,"lema":"EPISODIO 001","brillo":1.95}' & done; wait; for f in $T/logo/*.jpg; do n=$(basename $f .jpg); cp $f $T/tomas/logo/$(printf %05d $((10#$n+459))).jpg; done; fi
$PY sonido/ep001_musica.py $T/musica.wav; $PY sonido/ep001.py $T/mezcla.wav --musica $T/musica.wav
for k in 0 1 2; do node web/monta.mjs 001 $T/tomas $T/fin/p$k.mp4 --mapa $T --parte $k/3 & done; wait
printf "file '%s'\n" $T/fin/p0.mp4 $T/fin/p1.mp4 $T/fin/p2.mp4 > $T/fin/l.txt
ffmpeg -y -v error -f concat -safe 0 -i $T/fin/l.txt -i $T/mezcla.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 22 -maxrate 10M -bufsize 20M -tune animation -profile:v high -pix_fmt yuv420p -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart out/5_episodio_001/pesqueros_al_poder_ep001.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -show_entries format=size -of csv=p=0 out/5_episodio_001/pesqueros_al_poder_ep001.mp4
