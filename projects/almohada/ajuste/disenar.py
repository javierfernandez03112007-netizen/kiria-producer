"""Retoques de diseño sobre un estado (para acercar la forma a la foto a ojo, con la silueta controlada):
  ATRAS_H: sube la tapa de atrás (m) con una rampa en y;  ATRAS_Y: adelanta el borde de atrás (m, > 0 = hacia delante)
  LOBULO_H: suma a las alturas de los lóbulos delanteros;  HOYO: profundidad extra del hueco (m) y HOYO_S su radio
uso: python disenar.py entrada.json salida.json  (con variables de entorno)"""
import sys, os, json
import numpy as np
import modelo3 as M, ajuste_m4 as A
e = json.load(open(sys.argv[1])); sal = sys.argv[2]
g = lambda k, d=0.0: float(os.environ.get(k, d))
ah, ay, lh, hd, hs = g('ATRAS_H'), g('ATRAS_Y'), g('LOBULO_H'), g('HOYO'), g('HOYO_S', 0.05)
pl = np.array(e['planta'])
# borde de atrás: nodos con y > 0.10 se adelantan (más los del centro)
for i in range(len(pl)):
    if pl[i, 1] > 0.10:
        pl[i, 1] -= ay
e['planta'] = pl.tolist()
H = np.array(e['alturas']).reshape(len(M.AX), len(M.AY))
for j, y in enumerate(M.AY):
    w = np.clip((y - 0.02) / 0.12, 0, 1)            # 0 hasta y = 0.02, 1 desde y = 0.14
    H[:, j] += ah * w
    wl = np.clip((-y - 0.02) / 0.08, 0, 1)          # lóbulos: y ≤ −0.10
    H[:, j] += lh * wl * (np.array(M.AX) > 0.05)
e['alturas'] = H.ravel().tolist()
if hd:
    fino = np.array(e.get('fino'))
    ny, nx = fino.shape
    XX, YY = np.meshgrid(M.X0 + np.arange(nx) * 0.01, M.Y0 + np.arange(ny) * 0.01)
    fino = fino - hd * np.exp(-(XX ** 2 + (YY - 0.005) ** 2) / (2 * hs * hs))
    e['fino'] = fino.round(5).tolist()
json.dump(e, open(sal, 'w'))
print(A.coste_estado(e, True))
