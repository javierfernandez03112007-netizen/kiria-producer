#!/bin/bash
# Máquina de dibujo de «El peluche», para sesiones baratas: la sesión solo lanza esto en segundo plano y espera al final.
#   bash projects/peluche/maquina.sh COMMIT RAMA "ESCENA DE A" ["ESCENA DE A" …]        (fotogramas DE..A, sin contar A)
# Dibuja cada tramo (Blender, 720×1280), lo guarda en dos vídeos casi sin pérdida (luz en 10 bits y distancia) y lo sube a RAMA
# (projects/peluche/trozos/<escena>_<de>_<a>.mkv y …_n.mkv). Acaba con «TERMINADO» o con «FALLO …».
set -u; C=$1; RAMA=$2; shift 2; RAIZ=$(git rev-parse --show-toplevel); log() { echo "[$(date -u +%H:%M:%S)] $*"; }; M=${M:-12}; COLOR="scale=out_color_matrix=bt709:out_range=full:flags=accurate_rnd+full_chroma_int"; MARCAS="-color_range pc -colorspace bt709 -color_primaries bt709 -color_trc bt709"; W=${W:-720}; H=${H:-1280}
for i in 1 2 3 4; do git -C "$RAIZ" cat-file -e "$C^{commit}" 2>/dev/null && break; git -C "$RAIZ" fetch -q origin claude/stoic-newton-ja94mt && break; sleep $((4 * i)); done
[ "${LOCAL:-0}" = 1 ] || git -C "$RAIZ" checkout -q -B "$RAMA" "$C" || { log "FALLO rama $RAMA"; exit 1; }
if ! /opt/bpy/bin/python -c "import bpy" 2>/dev/null; then
  command -v uv >/dev/null || pip install -q uv; for i in 1 2 3; do uv venv -q --clear /opt/bpy --python 3.13 && uv pip install -q --python /opt/bpy/bin/python bpy==5.3.1 numpy && break; sleep 5; done
fi
command -v ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null 2>&1); /opt/bpy/bin/python -c "import bpy, numpy" 2>/dev/null || { log "FALLO Blender"; exit 1; }
cd "$RAIZ/projects/peluche"; mkdir -p trozos
for R in "$@"; do
  set -- $R; E=$1; A=$2; B=$3; N=$((B - A)); D=/tmp/pel_$E; mkdir -p "$D"; T=${E}_${A}_${B}; log "dibuja $E $A-$B ($N fotogramas)"
  for t in 1 2 3 4; do
    (cd blender && /opt/bpy/bin/python dibuja.py $E "$D" --de $A --a $B --w $W --h $H --m $M --mov 1) > "/tmp/$T.log" 2>&1; [ "$(tail -n 1 /tmp/$T.log)" = TERMINADO ] && break; log "intento $t: $(ls $D/*_n.png 2>/dev/null | wc -l) fotogramas"; f=$(ls $D/*.png 2>/dev/null | grep -v _n | tail -n 1); [ -n "$f" ] && rm -f "$f"
  done
  [ "$(tail -n 1 /tmp/$T.log)" = TERMINADO ] || { log "FALLO $T"; tail -n 5 /tmp/$T.log | cut -c1-500; exit 1; }
  ffmpeg -y -v error -framerate 30 -start_number $A -i "$D/%05d.png" -frames:v $N -vf "$COLOR,format=yuv444p10le" $MARCAS -c:v libx265 -preset medium -x265-params log-level=error:range=full:colormatrix=bt709 -crf ${CRF:-7} trozos/$T.mkv && ffmpeg -y -v error -framerate 30 -start_number $A -i "$D/%05d_n.png" -frames:v $N -vf "scale=360:640:out_range=full,format=gray10le" -color_range pc -c:v libx265 -preset medium -x265-params log-level=error:range=full -crf 12 trozos/${T}_n.mkv || { log "FALLO vídeo $T"; exit 1; }
  n=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 trozos/$T.mkv); [ "${n%,}" = "$N" ] || { log "FALLO cuenta $T: $n de $N"; exit 1; }
  [ "${LOCAL:-0}" = 1 ] && { log "HECHO $T $(du -ch trozos/$T*.mkv | tail -n 1 | cut -f1)"; continue; }
  git -C "$RAIZ" add -f projects/peluche/trozos/$T.mkv projects/peluche/trozos/${T}_n.mkv; git -C "$RAIZ" commit -q -m "render peluche $T"; ok=
  for i in 1 2 3 4 5; do git -C "$RAIZ" push -q -f -u origin "$RAMA" && { ok=1; break; }; sleep $((5 * i)); done; [ -n "$ok" ] || { log "FALLO push $RAMA"; exit 1; }
  log "SUBIDO $T ($(du -ch trozos/$T*.mkv | tail -n 1 | cut -f1)) a $RAMA"; rm -rf "$D"
done
log "TERMINADO"; echo TERMINADO
