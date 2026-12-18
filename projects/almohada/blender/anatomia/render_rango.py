"""Renderiza los fotogramas A..B (del vídeo, 30 fps) del plano F en frames/f/NNNN.png, saltando los ya hechos.
    /opt/bpy/bin/python render_rango.py F 497 580 [pct=100] [spp=64]"""
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
cual, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
pct = int(sys.argv[4]) if len(sys.argv) > 4 else 100
spp = int(sys.argv[5]) if len(sys.argv) > 5 else 32
assert cual == 'F', 'solo el plano F (el corte del plano E lo renderiza la máquina de la persona con corte_lateral)'
out = os.path.join(AQUI, 'frames', 'f')
os.makedirs(out, exist_ok=True)
hecho = lambda f: os.path.exists(os.path.join(out, f'{f:04d}.png')) and os.path.getsize(os.path.join(out, f'{f:04d}.png')) > 1000
falta = [f for f in range(a, b + 1) if not hecho(f)]
print('RANGO', cual, a, b, 'faltan', len(falta), flush=True)
if falta:
    import bpy
    import planos_f as PF
    E = PF.montar_F(pct, spp)
    sc = bpy.context.scene
    sc.render.use_persistent_data = True        # no recompila la escena en cada fotograma
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '8'
    for f in falta:
        t = time.time()
        PF.plano('F', f, E)
        ruta = os.path.join(out, f'{f:04d}.png')
        sc.camera = E['cam']
        sc.render.filepath = ruta + '.tmp.png'
        bpy.ops.render.render(write_still=True)
        os.replace(ruta + '.tmp.png', ruta)          # nunca un fotograma a medias con su nombre bueno
        print('FOTOGRAMA', cual, f, round(time.time() - t, 1), 's', flush=True)
