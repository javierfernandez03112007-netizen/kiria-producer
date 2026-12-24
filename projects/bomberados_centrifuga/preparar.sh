#!/bin/bash
# Lo que no está en el repositorio y hace falta para renderizar: el kit de realismo (HDRI, texturas y objetos de Poly Haven,
# cuerpos de MakeHuman: en su cache/), el cielo del atardecer de este vídeo (Poly Haven, CC0) y three.js (web/node_modules, en .gitignore).
R="$(dirname "$0")/../../bomberados/plantillas/realismo"
bash "$R/preparar.sh" >/dev/null 2>&1 || bash "$R/preparar.sh" || { echo "no pude preparar el kit de realismo"; exit 1; }
H=belfast_sunset_puresky
for i in 1 2 3; do [ -s "$R/cache/ph/hdri/${H}_2k.hdr" ] && break; python3 "$R/fetch_assets.py" --hdri $H >/dev/null 2>&1; sleep $((2 ** i)); done
[ -s "$R/cache/ph/hdri/${H}_2k.hdr" ] || { echo "no pude bajar el cielo $H"; exit 1; }
cd "$(dirname "$0")/web" || exit 1
[ -f node_modules/three/build/three.module.js ] && exit 0
for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 >/dev/null 2>&1 && exit 0; sleep $((2 ** i)); done
echo "no pude instalar three"; exit 1
