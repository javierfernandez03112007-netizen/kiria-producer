#!/bin/bash
# FOTO PARA LA PORTADA con la cámara un poco más abierta y el cuadro más bajo, para que el titular no tape una cara ni lo que se lee en la escena.
# Uso: bomberados/plantillas/pregunta/foto_portada.sh projects/<p> [escala 0.90] [baja 32] [t 0.0834] → out/foto_portada.jpg      (escala < 1: todo más pequeño; baja: px de 1920 que baja el cuadro)
# Después, en video.json → "portada": { "foto": "out/foto_portada.jpg", … } y portada.py. Vale para las escenas con window.CAM_OVR (las de Bomberados desde diciembre). INI='window.SOLO="todo";' si hace falta.
cd "$(dirname "$0")/../../.." || exit 1
P=$1; O=$(mktemp -d); mkdir -p "$P/out"
JS="window.CAM_OVR = t => { const c = window.DBG.camVec(t), s = ${2:-0.90}, d = ${3:-32}, f = 2 * Math.atan(Math.tan(c[6] * Math.PI / 360) / s), F = 960 / Math.tan(f / 2), x = c[3] - c[0], y = c[4] - c[1], z = c[5] - c[2], h = Math.hypot(x, z), e = Math.atan2(y, h) + Math.atan(d / F); return [c[0], c[1], c[2], c[0] + x / h * 10 * Math.cos(e), c[1] + 10 * Math.sin(e), c[2] + z / h * 10 * Math.cos(e), f * 180 / Math.PI]; };"
PROJ=$P INI="window.SS=2;${INI}" node bomberados/plantillas/pregunta/laboratorio.mjs "$O" 1 "$(python3 -c 'import json,sys; print(json.dumps([{"n":"foto","t":float(sys.argv[1]),"js":sys.argv[2]}]))' "${4:-0.0834}" "$JS")" && mv "$O/foto.jpg" "$P/out/foto_portada.jpg" && echo "ok → $P/out/foto_portada.jpg"
