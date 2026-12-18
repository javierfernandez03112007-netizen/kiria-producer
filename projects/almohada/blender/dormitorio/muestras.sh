#!/bin/bash
# Muestras del dormitorio a 540×960 (pct 50). uso: ./muestras.sh [muestras=128]
cd "$(dirname "$0")"
S=${1:-128}
P=/opt/bpy/bin/python
mkdir -p muestras
$P muestra.py noche  provisional CAM_MUESTRA muestras/luz_noche.jpg  50 $S 0 0
$P muestra.py manana provisional CAM_MUESTRA muestras/luz_manana.jpg 50 $S 0 0
$P muestra.py manana alta   CAM_ALMOHADA muestras/almohada_alta.jpg 50 $S 0 0
$P muestra.py manana blanda CAM_ALMOHADA muestras/almohada_blanda_suelta.jpg 50 $S 0 0
$P muestra.py manana blanda CAM_ALMOHADA muestras/almohada_blanda_hundida.jpg 50 $S 1 0
# encuadres de los planos con el maniquí provisional
$P muestra.py noche  alta   CAM_A muestras/plano_A_maniqui.jpg 50 64 0.6 1
$P muestra.py noche  blanda CAM_B muestras/plano_B_maniqui.jpg 50 64 1 1
$P muestra.py manana provisional CAM_C muestras/plano_C_maniqui.jpg 50 64 0 1
$P muestra.py noche  provisional CAM_J muestras/plano_J_maniqui.jpg 50 64 0 1
