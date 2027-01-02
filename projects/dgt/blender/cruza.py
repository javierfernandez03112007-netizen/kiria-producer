"""¿Se atraviesa algo? (Javi: «que las figuras no se atraviesen entre sí»).  /opt/bpy/bin/python cruza.py ESCENA [paso .1] [de a]
No hay que decirle las piezas: lo que se mueve igual durante toda la escena es UNA pieza; lo que no se mueve, otra («quieto»). Las estelas, chispas y haces de luz no cuentan. SIN=prefijos que no se miran; SALTA=quieto para no comparar con el decorado (escenas con miles de puertas)."""
import os, sys, time; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../engine/blender')]; from escenas import *; from cruces import cruces, resumen; import bpy, numpy as np
e = sys.argv[1]; p = float(sys.argv[2]) if len(sys.argv) > 2 else .1; a, b = (float(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else TOMAS[e]; t0 = time.time(); limpio(); monta, pon = escena(e); O = monta(); T = np.arange(a + .001, b, p)
SIN = tuple(q for q in os.environ.get('SIN', '').split(',') if q); obs = [o for o in bpy.data.objects if o.type == 'MESH' and 'deforma' not in o and o.visible_shadow and not (SIN and o.name.startswith(SIN))]; firma = {o: [] for o in obs}; cero = {}
for i in sorted(set(np.linspace(0, len(T) - 1, 16).astype(int))):
    pon(O, float(T[i])); bpy.context.view_layer.update()
    for o in obs:
        M = np.array(o.matrix_world); k = not o.hide_render; firma[o].append(k)
        if abs(np.linalg.det(M[:3, :3])) < 1e-12: firma[o].append(None); continue
        if o not in cero: cero[o] = np.linalg.inv(M)
        firma[o].append(tuple(np.round(M @ cero[o], 3).ravel() + 0.) if k else None)
G = {}
for o in obs:
    if any(firma[o][::2]) and len(o.data.polygons): G.setdefault(tuple(firma[o]), []).append(o)
F = {}
for s, L in G.items():
    q = len({x for x in s[1::2] if x is not None}) <= 1 and all(s[::2]); n = 'quieto' if q else L[0].name; F[n] = F.get(n, []) + L
print(e, len(obs), 'mallas →', len(F), 'piezas; montado', round(time.time() - t0), 's', flush=True); resumen(cruces(F, lambda t: pon(O, t), [float(t) for t in T], reposo=None, salta=tuple(q for q in os.environ.get('SALTA', '').split(',') if q))); print('mirado', e, round(a, 2), round(b, 2), len(T), 'instantes', round(time.time() - t0), 's', flush=True)
