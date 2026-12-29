#!/bin/bash
# Lo que no está en el repositorio y hace falta para renderizar: el kit de realismo (HDRI, texturas y objetos de Poly Haven,
# cuerpos de MakeHuman: en su cache/) y three.js (web/node_modules, en .gitignore).
R="$(dirname "$0")/../../bomberados/plantillas/realismo"
H=qwantani_late_afternoon_puresky                  # el cielo de última hora de la tarde (Poly Haven, CC0): da la luz del sol bajo
bash "$R/preparar.sh" --hdri $H >/dev/null 2>&1 || bash "$R/preparar.sh" --hdri $H || { echo "no pude preparar el kit de realismo"; exit 1; }
[ -s "$R/cache/ph/hdri/${H}_2k.hdr" ] || { echo "falta el cielo $H"; exit 1; }
cd "$(dirname "$0")/web" || exit 1
[ -f node_modules/three/build/three.module.js ] && exit 0
for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 >/dev/null 2>&1 && exit 0; sleep $((2 ** i)); done
echo "no pude instalar three"; exit 1
