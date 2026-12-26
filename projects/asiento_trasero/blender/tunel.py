"""Capítulo 2 (con la A), dentro del túnel: las mismas vistas del coche con la luz de una lámpara de la pared en 16 sitios a lo largo del camino (cada sitio, un grupo de luz L00…L15).
Al montar se funde de uno al siguiente y la franja de luz recorre el interior como cuando pasas de verdad por debajo.
    /opt/bpy/bin/python blender/tunel.py VISTA escala muestras [todo]     → out/cap2A/vistas/VISTA/{L00…L15}.npy (con «todo», también las luces de siempre), alfa.npy, cam.json, vidrio.npy
VISTA: dentro (el espejo: asiento hundido y cinturón puesto) · cristal (el espejo, vuelto hacia la ventanilla de atrás) · luneta (el espejo, hacia el cristal de atrás) · general · volante · pantalla · retrovisor"""
import json, math, os, sys, time
import bpy, numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import escena as E
FASES = [-17., -11.5, -8., -5.6, -4., -2.8, -1.9, -1.1, -.3, .5, 1.3, 2.2, 3.3, 4.8, 7., 11.]   # y del centro de la lámpara: el coche mira a −Y, así que va de delante (−) a detrás (+)
LAMP = [f'L{i:02d}' for i in range(len(FASES))]; BASE = list(E.GRUPOS); E.GRUPOS = BASE + LAMP
PARED, ALTO = -3.15, 2.95                                       # pared de la derecha y altura del tubo
E.VISTAS['cristal'] = dict(tipo='persp', loc=Vector((-0.07, 0.0, 1.31)), a=Vector((-0.735, 0.80, 1.075)), fov=50, res=(1300, 1700), spp=48, ocultar=['RearviewMirror', 'CeilingConsole'])
E.VISTAS['luneta'] = dict(tipo='persp', loc=Vector((-0.07, 0.0, 1.31)), a=Vector((-0.12, 2.2, 1.09)), fov=52, res=(1300, 1700), spp=48, ocultar=['RearviewMirror', 'CeilingConsole'])       # el espejo, puesto como debe: la luneta entera (el túnel que se queda atrás lo pone web/)


def lamparas():
    for n, y in zip(LAMP, FASES):
        x, z = PARED + .16, ALTO; E.luz_malla('LuzTubo' + n, [(x, y - 1.6, z - .13), (x, y + 1.6, z - .13), (x + .10, y + 1.6, z + .07), (x + .10, y - 1.6, z + .07)], [(0, 1, 2, 3)], E.gauss({'k': 30., 1: (y, 9.)}), n)
        E.luz_malla('LuzPared' + n, [(PARED, y - 8, 0), (PARED, y + 8, 0), (PARED, y + 8, 4.8), (PARED, y - 8, 4.8)], [(0, 1, 2, 3)], E.gauss({'k': 1.1, 1: (y, 2.7), 2: (ALTO - .2, 1.25)}), n)       # la pared que ilumina
        E.luz_malla('LuzSuelo' + n, [(PARED, y - 8, .02), (3.5, y - 8, .02), (3.5, y + 8, .02), (PARED, y + 8, .02)], [(0, 1, 2, 3)], E.gauss({'k': .16, 0: (PARED + .8, 2.6), 1: (y, 3.0)}), n)          # y el asfalto


def vidrio(v, d, paso=3):
    """Por dónde corta cada píxel la ventanilla de atrás a la derecha: (y, z) del coche; lo que tapa algo, vacío."""
    W, H = v['res']; W, H = W // paso, H // paso; f = Vector(E.direccion(v['guin'], v['cab'])); r = f.cross(Vector((0, 0, 1))).normalized(); u = r.cross(f); h = math.tan(math.radians(v['fov'] / 2)); dg = bpy.context.evaluated_depsgraph_get(); s = bpy.context.scene; M = np.full((H, W, 2), np.nan, np.float32); nom = {}
    for i in range(H):
        for j in range(W):
            q = (f + r * ((j + .5) / W * 2 - 1) * h * W / H + u * (1 - (i + .5) / H * 2) * h).normalized(); o = v['loc'].copy()
            for _ in range(6):
                ok, p, _n, _i, ob, _m = s.ray_cast(dg, o, q)
                if not ok: break
                nom[ob.name.split('.')[0]] = nom.get(ob.name.split('.')[0], 0) + 1
                if ob.name.startswith('RearDoorGlass'): M[i, j] = p.y, p.z; break
                if ob.visible_camera and not ob.name.startswith('Luz'): break
                o = p + q * 1e-4
    np.save(os.path.join(d, 'vidrio.npy'), M); print('vidrio', int(np.isfinite(M[..., 0]).sum()), 'puntos', np.nanmin(M, (0, 1)) if np.isfinite(M).any() else '', np.nanmax(M, (0, 1)) if np.isfinite(M).any() else '', sorted(nom.items(), key=lambda q: -q[1])[:8], flush=True)


if __name__ == '__main__':
    n, esc, spp = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]); todo = 'todo' in sys.argv; t0 = time.time(); v = dict(E.VISTAS[n]); d = os.path.join(E.P, 'out', 'cap2A', os.environ.get('SAL', 'vistas'), n); os.makedirs(d, exist_ok=True)
    if n in ('dentro', 'cristal', 'luneta'):
        import atras as A
        D = A.Detras(); D.A.hundir(1.); D.cinta(1.); s = D.s
    else: s, _ = E.montar()
    if n == 'luneta': bpy.data.objects['LuzPiloto'].visible_camera = False          # por la luneta se ve lo de fuera: queda transparente
    lamparas(); A_ = sys.modules.get('atras') or __import__('atras'); A_.ocultar(v)
    if 'solo' in v:
        for ob in bpy.data.objects:
            if ob.type == 'MESH' and not any(ob.name.startswith(k) for k in v['solo']) and not ob.name.startswith('Luz'): ob.is_holdout = True
    t = A_.lote(v, s, d, esc, spp, grupos=E.GRUPOS if todo else LAMP, rapido=not todo); print(f'TÚNEL {n}: {t:.0f} s ({time.time() - t0:.0f} con la preparación)', flush=True)
    if n in ('dentro', 'cristal'): vidrio(v, d)
