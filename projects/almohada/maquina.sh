#!/bin/bash
# Máquina de render de la almohada, para sesiones baratas: la sesión solo lanza esto en segundo plano y espera al final.
#   bash projects/almohada/maquina.sh RAMA "PLANO A B [COMMIT]" ["PLANO A B [COMMIT]" ...]
# Por cada rango (fotogramas A..B del vídeo, los dos incluidos): baja la escena de su rama al commit fijado, renderiza con el
# render_rango.sh de esa escena (si se corta lo relanza: salta los fotogramas hechos) y sube el trozo a RAMA en cuanto está
# (projects/almohada/chunks/<trozo>.mp4, lo recoge juntar.py). Calidad de siempre: 1080×1920, 32 muestras + OIDN.
# Acaba con «TERMINADO» si todo se subió, o con «FALLO ...».
set -u
RAMA=$1; shift
RAIZ=$(git rev-parse --show-toplevel)
log() { echo "[$(date -u +%H:%M:%S)] $*"; }
git -C "$RAIZ" checkout -q -B "$RAMA" || { log "FALLO rama $RAMA"; exit 1; }
mkdir -p "$RAIZ/projects/almohada/chunks"
for R in "$@"; do
  set -- $R; P=$1; A=$2; B=$3
  case $P in
    D|J) REF=alm-persona;  C=f3e6c76; SUB=persona;  ARG="$P $A $B"; CH=dj_${A}_${B}.mp4 ;;
    E|G) REF=alm-persona;  C=f3e6c76; SUB=persona;  ARG="$P $A $B"; CH=eg_${A}_${B}.mp4 ;;
    F)   REF=alm-anatomia; C=755cf1c; SUB=anatomia; ARG="F $A $B";  CH=f_${A}_${B}.mp4 ;;
    H)   REF=alm-h;        C=;        SUB=espuma;   ARG="$A $B";    CH=hi_${A}_${B}.mp4 ;;
    I)   REF=alm-i;        C=f4e3aa9; SUB=espuma;   ARG="$A $B";    CH=hi_${A}_${B}.mp4 ;;
    *)   log "FALLO plano $P"; exit 1 ;;
  esac
  C=${4:-$C}
  [ -n "$C" ] || { log "FALLO falta el commit de $P"; exit 1; }
  for i in 1 2 3 4; do git -C "$RAIZ" fetch -q origin "+refs/heads/$REF:refs/remotes/origin/$REF" && break; sleep $((5 * i)); done
  WT=/tmp/w_${REF}_$C
  [ -d "$WT" ] || git -C "$RAIZ" worktree add -q --detach "$WT" "$C" || { log "FALLO worktree $REF $C"; exit 1; }
  D=$WT/projects/almohada/blender/$SUB
  L=/tmp/render_${P}_${A}_${B}.log
  for t in 1 2 3 4 5; do
    [ -s "$D/chunks/$CH" ] && break
    log "render $P $A-$B ($REF $C), intento $t"
    (cd "$D" && ./render_rango.sh $ARG) >> "$L" 2>&1
    grep FOTOGRAMA "$L" | tail -1
  done
  [ -s "$D/chunks/$CH" ] || { log "FALLO $P $A-$B"; tail -5 "$L"; exit 1; }
  cp "$D/chunks/$CH" "$RAIZ/projects/almohada/chunks/$CH"
  git -C "$RAIZ" add -f "projects/almohada/chunks/$CH"
  git -C "$RAIZ" commit -q -m "render $P $A-$B ($CH)"
  ok=
  for i in 1 2 3 4 5; do git -C "$RAIZ" push -q -u origin "$RAMA" && { ok=1; break; }; sleep $((5 * i)); done
  [ -n "$ok" ] || { log "FALLO push $RAMA"; exit 1; }
  log "SUBIDO $CH a $RAMA"
done
log "TERMINADO"
