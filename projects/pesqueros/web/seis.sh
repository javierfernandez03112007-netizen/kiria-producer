#!/bin/bash
# bash web/seis.sh <carpeta> <ancho> <alto> <ss> [regiones…]: saca las regiones, de tres en tres
C=$1; W=$2; H=$3; SS=$4; shift 4; R=${@:-central norte paraiso tormentas industrial desconocido}; mkdir -p "$C"; cd "$(dirname "$0")/.."
echo $R | tr ' ' '\n' | xargs -P 3 -I{} sh -c "node web/captura.mjs region $C/{}.png $W $H --ss $SS --datos '{\"region\":\"{}\"}' > $C/{}.log 2>&1 || echo FALLO {}"; grep -h -E "ERROR|NaN|FALLO|pageerror" $C/*.log | cut -c1-600
