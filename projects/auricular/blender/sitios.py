"""Dónde está cada pieza en la pantalla cuando suena (−1 izquierda … 1 derecha): lo usa el sonido para que cada golpe salga de su sitio.  /opt/bpy/bin/python sitios.py → ../out/sitios.json"""
import json; from escena import *
limpio(); O = monta(); R = {}
def x_(P, t): p, q, _, _, d, fov = cam(t); v = q.inverted() @ (P - p); return [round(max(-1.4, min(1.4, v.x / (-v.z * math.tan(math.radians(fov) / 2)))), 3), round(-v.z, 1)]
def mide(n, t): pon(O, t); bpy.context.view_layer.update(); return x_(O['Z'][n].o.matrix_world.translation, t)
for n in TORRE: R[f'tic {n}'] = mide(n, TIC[n] + .1); R[f'clac {n}'] = mide(n, CLAC[n])
for n, (a, b, c) in CAE.items():
    R[f'sale {n}'] = mide(n, a + .05); R[f'cae {n}'] = mide(n, c)
    if b: R[f'cara {n}'] = mide(n, b)
for n, (a, b) in VUELVE.items(): R[f'va {n}'] = mide(n, a + .05); R[f'encaja {n}'] = mide(n, b)
for i in range(5): R[f'agujero {i}'] = x_(Ve((HOY[i][0], -HOY[i][1], -HOY[i][2])), 15.5)
json.dump(R, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../out/sitios.json'), 'w')); print(len(R), 'sitios', {k: v for k, v in list(R.items())[:4]})
