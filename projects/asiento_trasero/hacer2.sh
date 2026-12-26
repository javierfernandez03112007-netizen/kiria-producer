#!/bin/bash
# «Asiento trasero 2», de la voz al vídeo terminado (≈ 18 min en esta máquina, con las vistas y los movimientos ya calculados).
#   bash hacer2.sh voz.mp3    con la voz de Javi recién llegada: la copia, saca el tiempo de cada palabra, ajusta las pausas y monta todo
#   bash hacer2.sh            con la voz ya preparada (tiempos_cap2.json)
#   bash hacer2.sh --ensayo   sin voz, con los tiempos de prueba
set -e; cd "$(dirname "$0")"; export PYTHONDONTWRITEBYTECODE=1; V=/opt/vis/bin/python; O=out/cap2; L=$O/registro; mkdir -p $L; T0=$(date +%s)
paso() { echo "$(( $(date +%s) - T0 )) s · $1"; }
if [ "$1" = --ensayo ]; then A=--prueba; M=--mudo
elif [ -n "$1" ]; then
  cp "$1" assets/voz_original_cap2.mp3; ffmpeg -v error -y -i assets/voz_original_cap2.mp3 -ac 1 -ar 16000 -af apad=pad_dur=4 $O/voz16.wav
  PARAKEET=/root/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 ENTRADA=$O/voz16.wav SALIDA=asr_cap2.json python3 ../volante/asr_parakeet.py > $L/asr.txt 2>&1
  CAP=2 python3 ajustar_voz.py > $L/voz.txt; paso "voz: $(tail -1 $L/voz.txt)"; grep -E "repartidas|sin oír" $L/voz.txt || true
fi
python3 linea2.py $A > $L/linea.txt; N=$(python3 -c "import json; print(json.load(open('out/linea2.json'))['n'])"); paso "tiempos: $N fotogramas"
rm -rf $O/carretera $O/trozos; mkdir -p $O/carretera $O/trozos
LINEA=linea2.json CARRETERA=$O/carretera $V montar.py --cajas > $L/cajas.txt 2>&1; paso "ventanas del primer tramo"
$V sonido2.py $M > $L/sonido.txt 2>&1 & S=$!
for i in 0 1 2; do LINEA=linea2.json CAJAS=cap2/cajas.json node web/capturar.mjs $O/carretera --turno 0 $N > $L/carretera_$i.txt 2>&1 & done; wait $S; paso "sonido: $(tail -1 $L/sonido.txt | cut -c1-120)"; wait; paso "carretera: $(ls $O/carretera/*.png | wc -l) fotogramas"
for i in 0 1 2 3; do $V montar2.py --trozos > $L/trozos_$i.txt 2>&1 & sleep 1; done; wait; paso "imagen: $(ls $O/trozos/*.mp4 | wc -l) trozos"
$V entrega2.py > $L/entrega.txt 2>&1; paso "$(tail -1 $L/entrega.txt)"
