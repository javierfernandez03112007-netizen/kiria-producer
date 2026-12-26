#!/bin/bash
# bash web/suelto.sh <salida.png> <ancho> <alto> '<datos json sin llaves>': barco recortado, con fondo transparente
O=$1; W=$2; H=$3; D=$4; cd "$(dirname "$0")/.."; for q in "n [0,0,0]" "b [1,1,1]"; do set -- $q; node web/captura.mjs suelto "$O.$1.png" $W $H --ss 2 --datos "{$D,\"fondo\":$2}" | grep -E "ERROR|FALLO" & done; wait; /opt/vis/bin/python web/recorte.py "$O.n.png" "$O.b.png" "$O"; rm -f "$O.n.png" "$O.b.png"
