#!/bin/bash
# Prueba rápida de una escena:  bash prueba.sh ESCENA NOMBRE t1,t2,… [columnas] [ancho alto muestras]
S=/tmp/claude-0/s/680080819533/scratchpad/dgt; cd "$(dirname "$0")/blender"; rm -f $S/$2_*.png
timeout 112 /opt/bpy/bin/python mira.py $1 $S/$2 $3 ${5:-540} ${6:-960} ${7:-6} 2>&1 | grep -E " s$|rror|Trace|File|montado|\^" | grep -v CUEW | tail -24
ls $S/$2_*.png >/dev/null 2>&1 && cd .. && /opt/vis/bin/python ve.py $S/$2.jpg ${4:-4} $S/$2_*.png
