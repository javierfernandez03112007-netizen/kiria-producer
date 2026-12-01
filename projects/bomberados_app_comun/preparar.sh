#!/bin/bash
# Lo que no está en el repositorio y hace falta para renderizar la serie «DÍA n/7» (anuncios de la app de Adrián):
# three.js (web/node_modules, en .gitignore) y los fotogramas de las grabaciones reales de la app (out/rec_*, 30 fps,
# de bomberados/app/). Lo llama el preparar.sh de cada proyecto bomberados_app_<x>.
cd "$(dirname "$0")" || exit 1
A=../../bomberados/app
ex() {   # ex <nombre> <archivo> <ancho> [filtros extra]
  [ -f out/rec_$1/r0030.jpg ] && return 0
  mkdir -p out/rec_$1 && ffmpeg -v error -y -i "$A/$2" -vf "fps=30,scale=$3:-2${4:+,$4}" -q:v 3 out/rec_$1/r%04d.jpg || exit 1
}
ex ruleta app_ruleta_1vs1_movil.mp4 600
ex ia app_ia_por_dentro_2026-11-03.mp4 600
ex estudio app_modo_estudio.mov 600
ex simu app_simulacro_examen_web.mov 900
ex grupo app_test_grupo_movil.mp4 600
cd web || exit 1
[ -f node_modules/three/build/three.module.js ] && exit 0
for i in 1 2 3; do npm install --no-save --no-package-lock --silent three@0.170.0 >/dev/null 2>&1 && exit 0; sleep $((2 ** i)); done
echo "no pude instalar three"; exit 1
