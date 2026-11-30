#!/bin/bash
# Lo que no está en el repositorio y hace falta para renderizar: three.js (web/node_modules) y las PIEZAS recortadas de la
# grabación real de la app (out/app: ruleta, centro, botón, pregunta, opciones, INCORRECTO, la buena, Justificar, fuente
# y la pantalla del móvil con la foto de la cuenta y el nombre del rival tapados). Las saca recortes.py de
# bomberados/app/app_ruleta_1vs1_movil.mp4.
cd "$(dirname "$0")" || exit 1
[ -f out/app/pantalla_vacia.png ] || python3 recortes.py || exit 1
cd web || exit 1
[ -f node_modules/three/build/three.module.js ] && exit 0
for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 >/dev/null 2>&1 && exit 0; sleep $((2 ** i)); done
echo "no pude instalar three"; exit 1
