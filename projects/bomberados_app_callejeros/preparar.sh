#!/bin/bash
# el kit de realismo (HDRI, texturas, objetos y cuerpos de Poly Haven / MakeHuman) y three.js 0.170 en web/node_modules
bash "$(dirname "$0")/../../bomberados/plantillas/realismo/preparar.sh" >/dev/null 2>&1 || bash "$(dirname "$0")/../../bomberados/plantillas/realismo/preparar.sh" || { echo "no pude preparar el kit de realismo"; exit 1; }
cd "$(dirname "$0")/web" || exit 1
[ -f node_modules/three/build/three.module.js ] && exit 0
for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 >/dev/null 2>&1 && exit 0; sleep $((2 ** i)); done
echo "no pude instalar three"; exit 1
