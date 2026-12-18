"""Renderiza los fotogramas A..B (del vídeo, 30 fps) del plano E o G en frames/eg_<plano>/NNNN.png, saltando los hechos.
    /opt/bpy/bin/python render_rango.py E 374 496 [pct=100] [spp=64]"""
import os, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
cual, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
pct = int(sys.argv[4]) if len(sys.argv) > 4 else 100
spp = int(sys.argv[5]) if len(sys.argv) > 5 else 64
out = os.path.join(AQUI, 'frames', 'eg_' + cual)
os.makedirs(out, exist_ok=True)
falta = [f for f in range(a, b + 1)
         if not (os.path.exists(os.path.join(out, f'{f:04d}.png')) and os.path.getsize(os.path.join(out, f'{f:04d}.png')) > 1000)]
print('RANGO', cual, a, b, 'faltan', len(falta), flush=True)
if falta:
    import bpy
    import planos_eg as G
    import dormitorio as D
    E = G.montar(cual, pct, spp)
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '8'
    for f in falta:
        t = time.time()
        G.plano(cual, f, E)
        ruta = os.path.join(out, f'{f:04d}.png')
        sc.camera = E['cam']
        sc.render.filepath = ruta + '.tmp.png'
        bpy.ops.render.render(write_still=True)
        os.replace(ruta + '.tmp.png', ruta)          # nunca un fotograma a medias con su nombre bueno
        print('FOTOGRAMA', cual, f, round(time.time() - t, 1), 's', flush=True)
