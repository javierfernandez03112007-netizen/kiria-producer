#!/bin/bash
# Episodio 002, por pasos (la voz manda: todo lo demás se recoloca solo con voz/ep002_tiempos.json):
#   bash hacer_ep002.sh voz AUDIO.mp3        reconoce la voz, quita parones y deja los tiempos                     (≈ 1 min)
#   (commit y push; máquinas ayudantes: maquina.sh 002 COMMIT render-pes2-TOMA TOMA, una por toma)                  (≈ 3 min)
#   bash hacer_ep002.sh aqui TRABAJO NOMBRES.json   dibuja aquí las dos tomas con nombres (grada y octavo) y hace la música y los efectos   (≈ 5 min)
#   bash hacer_ep002.sh final TRABAJO [SALIDA.mp4]  recoge las tomas de las máquinas, monta los rótulos y saca el vídeo                      (≈ 4 min)
# NOMBRES.json (lista de seguidores) es privado: nunca en el repositorio ni en las máquinas ayudantes.
set -e; cd "$(dirname "$0")"; PY=/opt/vis/bin/python; export PYTHONDONTWRITEBYTECODE=1; P=$1; [ "$P" = voz ] || { T=$(mkdir -p "$2" && cd "$2" && pwd); export VOCES=$T/voces; mkdir -p $T/tomas $T/voces $T/fin; }
case $P in
voz) cp "$2" voz/ep002_original.mp3; PARAKEET=/root/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 ENTRADA=$PWD/voz/ep002_original.mp3 SALIDA=$PWD/voz/ep002_asr.json python3 ../carretera/asr_parakeet.py; python3 voz/ajustar.py 002; node web/ep002_golpes.mjs > /dev/null && echo "plan correcto";;
aqui) (for k in 0 1 2; do node web/rueda.mjs 002 $T/tomas --tomas grada,octavo --parte $k/3 --faltan 1 --nombres "$3" & done; wait) & ($PY sonido/ep002_musica.py $T/musica.wav && $PY sonido/ep002.py $T/mezcla.wav --musica $T/musica.wav --capas) & wait;;
final) O=${3:-out/6_episodio_002/pesqueros_al_poder_ep002.mp4}; mkdir -p "$(dirname "$O")"; [ -n "$ENSAYO" ] || bash junta.sh 002 $T/tomas $(node -e "import('./web/ep002_plan.js').then(m=>console.log(m.TOMAS.map(t=>t.k).filter(k=>!['grada','octavo'].includes(k)).join(' ')))") | tee $T/junta.log; [ -n "$ENSAYO" ] || grep -q COMPLETO $T/junta.log
  for k in 0 1 2; do node web/monta.mjs 002 ${ENSAYO:-$T/tomas} $T/fin/p$k.mp4 --final 1 --parte $k/3 > $T/fin/p$k.log 2>&1 & done; wait; tail -qn 1 $T/fin/p?.log; ! grep -q "ERRORES\|error" $T/fin/p?.log; [ -n "$ENSAYO" ] || ! grep -q prestados $T/fin/p?.log
  printf "file '%s'\n" $T/fin/p0.mp4 $T/fin/p1.mp4 $T/fin/p2.mp4 > $T/fin/l.txt; ffmpeg -y -v error -f concat -safe 0 -i $T/fin/l.txt -i $T/mezcla.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O"; ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -show_entries format=size -of csv=p=0 "$O";;
esac
