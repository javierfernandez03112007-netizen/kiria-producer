"""Render repartido de los planos A, B y C (planos_abc.py): fotogramas A..B-1 del vídeo (30 fps) en frames/abc/NNNN.png.
Salta los ya hechos. uso: /opt/bpy/bin/python render_rango.py A B [pct=100] [spp=32]"""
import os, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import bpy
import planos_abc as PA
import dormitorio as D

A, B = int(sys.argv[1]), int(sys.argv[2])
pct = int(sys.argv[3]) if len(sys.argv) > 3 else 100
spp = int(sys.argv[4]) if len(sys.argv) > 4 else 32
OUT = os.path.join(AQUI, 'frames', 'abc')
os.makedirs(OUT, exist_ok=True)
fC = int(round(PA.T['C0'] * PA.FPS))          # primer fotograma de C (190)
hechos = lambda f: os.path.exists(os.path.join(OUT, f'{f:04d}.png'))
for cual, fs in (('AB', [f for f in range(A, B) if f < fC]), ('C', [f for f in range(A, B) if f >= fC])):
    fs = [f for f in fs if not hechos(f)]
    if not fs:
        continue
    E = PA.montar(cual, pct, spp)
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.color_depth = '8'
    for f in fs:
        nombre = 'C' if cual == 'C' else ('A' if f / PA.FPS < PA.T['B0'] else 'B')
        PA.plano(nombre, f, E)
        t = time.time()
        tmp = os.path.join(OUT, f'{f:04d}_tmp.png')
        D.render(tmp, E['cam'])
        os.replace(tmp, os.path.join(OUT, f'{f:04d}.png'))
        print('FOTOGRAMA', f, nombre, round(time.time() - t, 1), 's', flush=True)
