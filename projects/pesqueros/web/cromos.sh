#!/bin/bash
# bash web/cromos.sh <carpeta> <ancho> <alto> <ss> [números de barco…]: retrato de cada barco delante de su puerto base, de cuatro en cuatro
C=$1; W=$2; H=$3; SS=$4; shift 4; R=${@:-1 2 3 4 5 6 7 8 9 10}; mkdir -p "$C"; cd "$(dirname "$0")/.."
echo $R | tr ' ' '\n' | xargs -P 4 -I{} sh -c "node web/captura.mjs retrato $C/{}.png $W $H --ss $SS --datos '{\"id\":{}}' > $C/{}.log 2>&1 || echo FALLO {}"; grep -h -E "ERROR|NaN|FALLO|pageerror|Error" $C/*.log | cut -c1-600
