#!/bin/bash
# «Asiento trasero 2 · El túnel», de la voz al vídeo terminado (con las vistas del interior ya calculadas: blender/tunel.py, blender/ui3.py, blender/cojin.py y vaho.py).
#   bash hacer2A.sh voz.mp3    con la voz de Javi recién llegada: la copia, saca el tiempo de cada palabra, ajusta las pausas y monta todo
#   bash hacer2A.sh            con la voz ya preparada (tiempos_cap2A.json)
#   bash hacer2A.sh --ensayo   sin voz, con los tiempos de prueba (deja out/cap2A/ensayo.mp4)
# Si se corta: SEGUIR=1 delante de la misma orden (sin el mp3) y sigue con lo que falte, sin repetir lo ya calculado. Al acabar, bien o mal, escribe «FIN 0» o «FIN 1».
set -e; cd "$(dirname "$0")"; export PYTHONDONTWRITEBYTECODE=1; V=/opt/vis/bin/python; O=out/cap2A; L=$O/registro; mkdir -p $L; T0=$(date +%s)
paso() { echo "$(( $(date +%s) - T0 )) s · $1"; }; trap 'paso "FIN $?"' EXIT
if [ "$1" = --ensayo ]; then A=--prueba; M=--mudo; E=--ensayo
elif [ -n "$1" ] && [ -z "$SEGUIR" ]; then
  cp "$1" assets/voz_original_cap2A.mp3; ffmpeg -v error -y -i assets/voz_original_cap2A.mp3 -ac 1 -ar 16000 -af apad=pad_dur=4 $O/voz16.wav
  PARAKEET=/root/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 ENTRADA=$O/voz16.wav SALIDA=asr_cap2A.json python3 ../volante/asr_parakeet.py > $L/asr.txt 2>&1
  CAP=2A python3 ajustar_voz.py > $L/voz.txt; paso "voz: $(tail -1 $L/voz.txt)"; grep -E "repartidas|sin oír" $L/voz.txt || true
fi
[ -n "$SEGUIR" ] || python3 linea2A.py $A > $L/linea.txt; N=$(python3 -c "import json; print(json.load(open('out/linea2A.json'))['n'])"); paso "tiempos: $N fotogramas"
[ -n "$SEGUIR" ] || rm -rf $O/carretera $O/atras $O/pant $O/trozos; rm -f $O/trozos/*.mio $O/trozos/*.tmp.mp4; mkdir -p $O/carretera $O/atras $O/pant $O/trozos
[ -n "$SEGUIR" ] || { $V montar2A.py --cajas > $L/cajas.txt 2>&1 & $V montar2A.py --atras > $L/cajas_atras.txt 2>&1 & wait; }; paso "ventanas: $(tail -1 $L/cajas.txt) · $(tail -1 $L/cajas_atras.txt)"
export LINEA=linea2A.json          # cuatro cadenas a la vez, una por núcleo: cuando una acaba lo suyo ayuda a las otras (con --turno nadie repite un fotograma)
ruta() { TUNEL=1 CAJAS=cap2A/cajas.json node web/capturar.mjs $O/carretera --turno 0 $N >> $L/carretera_$1.txt 2>&1; }
luna() { TUNEL=1 ATRAS_=1 CAMPO=luneta CAJAS=cap2A/cajas_atras.json node web/capturar.mjs $O/atras --turno 0 $N >> $L/atras_$1.txt 2>&1; }
dibu() { PAGINA=pantalla.html CAMPO=ve_on CAJAS=cap2A/nada.json node web/capturar.mjs $O/pant --turno 0 $N >> $L/pant_$1.txt 2>&1; }
rm -f $L/carretera_*.txt $L/atras_*.txt $L/pant_*.txt; [ -n "$SEGUIR" ] || rm -f $O/sonido.wav
(ruta 0; luna 0) & (ruta 1; luna 1) & (luna 2; ruta 2) & (dibu 3; [ -f $O/sonido.wav ] || $V sonido2A.py $M > $L/sonido.txt 2>&1; ruta 3) & wait
paso "carretera $(ls $O/carretera | wc -l) · luneta $(ls $O/atras | wc -l) · dibujo $(ls $O/pant | wc -l) · sonido $(tail -1 $L/sonido.txt)"
for i in 0 1 2 3; do $V montar2A.py --trozos > $L/trozos_$i.txt 2>&1 & sleep 1; done; wait; paso "imagen: $(ls $O/trozos/*.mp4 | wc -l) trozos"
[ $(ls $O/trozos/?????.mp4 | wc -l) = $(( (N + 29) / 30 )) ] || { paso "FALTAN TROZOS: $(grep -h FALTA $L/trozos_*.txt | tail -1)"; exit 1; }
$V entrega2A.py $E > $L/entrega.txt 2>&1; paso "$(tail -1 $L/entrega.txt)"
