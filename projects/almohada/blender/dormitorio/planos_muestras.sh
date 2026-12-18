#!/bin/bash
# Fotogramas clave de los planos A, B y C a 540×960 (48 muestras) y un fotograma de cada escena a 1080×1920 (64 muestras).
cd "$(dirname "$0")"
P=/opt/bpy/bin/python
mkdir -p muestras/planos
$P planos_abc.py AB 20,62,75,88,120,139,163,180 muestras/planos/plano 50 48
$P planos_abc.py C 195,225,250,268 muestras/planos/plano 50 48
mkdir -p prueba/full
$P planos_abc.py AB 88 prueba/full/plano 100 64
$P planos_abc.py C 268 prueba/full/plano 100 64
