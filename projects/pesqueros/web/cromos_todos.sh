#!/bin/bash
# bash web/cromos_todos.sh: monta los diez cromos con los retratos de out/4_barcos/limpios
cd "$(dirname "$0")/.."; printf '%s\n' "1 pesquero" "2 velero" "3 remolcador" "4 ferri" "5 buque_mercante" "6 yate" "7 investigacion" "8 transporte" "9 servicios_maritimos" "10 crucero" | xargs -P 4 -L1 sh -c 'node web/pagina.mjs web/cromo.html out/4_barcos/$(printf %02d $0)_$1.png 1080 1350 --datos "{\"id\":$0,\"img\":\"/out/4_barcos/limpios/$0.png\",\"sello\":\"FUNDADOR\"}"'
