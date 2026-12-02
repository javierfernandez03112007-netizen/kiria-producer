#!/bin/bash
# Deja listo el kit de realismo (lo que pesa no está en el repo): assets CC0 de Poly Haven y MakeHuman en cache/,
# cuerpos horneados (cache/mh_*.json) y three.js en la escena de prueba. Se puede llamar desde el preparar.sh
# de cada proyecto: bash bomberados/plantillas/realismo/preparar.sh
set -e
cd "$(dirname "$0")"
python3 fetch_assets.py "$@"
ls cache/mh_hombre.json cache/mh_mujer.json cache/mh_hombre_ancho.json cache/mh_hombre_alto.json >/dev/null 2>&1 || python3 bake_mh.py
cd prueba/web
[ -f node_modules/three/build/three.module.js ] && exit 0
for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 >/dev/null 2>&1 && exit 0; sleep $((2 ** i)); done
echo "no pude instalar three"; exit 1
