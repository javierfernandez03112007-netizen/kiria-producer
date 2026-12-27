#!/bin/bash
# Máquina ayudante de Pesqueros, para sesiones baratas: la sesión solo lanza esto en segundo plano y espera al final.
#   bash projects/pesqueros/maquina.sh EPISODIO COMMIT RAMA TOMA [TOMA ...]     (ej.: 002 abc1234 render-pes2-thor thor)
# Por cada toma: dibuja todos sus fotogramas a 1080×1920 (4 procesos), los guarda en un vídeo casi sin pérdida y lo sube a RAMA
# (projects/pesqueros/trozos/<toma>.mp4; lo recoge junta.sh). Acaba con «TERMINADO» o con «FALLO …».
# Las tomas con nombres de seguidores (grada, octavo) NO se dibujan aquí: esa lista no sale de la máquina principal.
set -u; EP=$1; C=$2; RAMA=$3; shift 3; RAIZ=$(git rev-parse --show-toplevel); log() { echo "[$(date -u +%H:%M:%S)] $*"; }
for T in "$@"; do case $T in grada|octavo) log "FALLO $T lleva nombres de seguidores"; exit 1;; esac; done
for i in 1 2 3 4; do git -C "$RAIZ" cat-file -e "$C^{commit}" 2>/dev/null && break; git -C "$RAIZ" fetch -q origin claude/stoic-newton-ja94mt && break; sleep $((4 * i)); done
git -C "$RAIZ" checkout -q -B "$RAMA" "$C" || { log "FALLO rama $RAMA"; exit 1; }
[ -d "$RAIZ/projects/carretera/web/node_modules/three" ] || (cd "$RAIZ/projects/carretera/web" && npm install --no-audit --no-fund --silent) || { log "FALLO npm"; exit 1; }
cd "$RAIZ/projects/pesqueros"; mkdir -p trozos; W=/tmp/pes$EP; mkdir -p $W
for T in "$@"; do
  N=$(node -e "import('./web/ep${EP}_plan.js').then(m=>{const q=m.TOMAS.find(q=>q.k==='$T');console.log(q.a-q.de)})"); log "dibuja $T: $N fotogramas"
  for t in 1 2 3; do for k in 0 1 2 3; do node web/rueda.mjs $EP $W --tomas $T --parte $k/4 --faltan 1 > $W/$T.$k.log 2>&1 & done; wait; [ "$(ls $W/$T 2>/dev/null | wc -l)" = "$N" ] && break; log "intento $t: $(ls $W/$T 2>/dev/null | wc -l) de $N"; done
  [ "$(ls $W/$T 2>/dev/null | wc -l)" = "$N" ] && ! grep -q "ERRORES\|FALLO\|pageerror" $W/$T.?.log || { log "FALLO $T"; tail -n 3 $W/$T.?.log | cut -c1-600; exit 1; }
  ffmpeg -y -v error -framerate 30 -i $W/$T/%05d.jpg -c:v libx264 -preset fast -tune animation -crf 9 -pix_fmt yuvj444p -g 30 trozos/$T.mp4 || { log "FALLO vídeo $T"; exit 1; }
  git -C "$RAIZ" add -f projects/pesqueros/trozos/$T.mp4; git -C "$RAIZ" commit -q -m "render pesqueros $EP $T"; ok=
  for i in 1 2 3 4 5; do git -C "$RAIZ" push -q -f -u origin "$RAMA" && { ok=1; break; }; sleep $((4 * i)); done; [ -n "$ok" ] || { log "FALLO push $RAMA"; exit 1; }
  log "SUBIDO $T.mp4 ($(du -h trozos/$T.mp4 | cut -f1)) a $RAMA"
done
log "TERMINADO"
