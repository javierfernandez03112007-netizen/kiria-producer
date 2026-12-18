"""Versión «de diseño» de un estado ajustado: borde de atrás recto, alturas suavizadas (sin bultos) y simétricas a lo largo
del borde de atrás, sin la corrección fina (opcional) y con el hueco central marcado.
uso: python limpiar.py entrada.json salida.json  (env: SUAVE=1.0 rejilla, HOYO='y0,A,s,A2,s2', FINO=0/1, ATRAS_Y)"""
import sys, os, json
import numpy as np
from scipy import ndimage as ndi
import modelo3 as M, ajuste_m4 as A
e = json.load(open(sys.argv[1])); sal = sys.argv[2]
pl = np.array(e['planta'])
yb = float(os.environ.get('ATRAS_Y', np.mean(pl[7:10, 1])))
pl[7, 1] = pl[8, 1] = pl[9, 1] = yb                  # borde de atrás recto
pl[6, 1] = min(pl[6, 1], yb - 0.02)
e['planta'] = pl.tolist()
Hc = np.array(e['alturas']).reshape(len(M.AX), len(M.AY))
s = float(os.environ.get('SUAVE', 0.7))
if s > 0:
    # suavizar en la rejilla (reflejando en x = 0 para no romper la simetría)
    Hm = np.r_[Hc[:0:-1], Hc]
    Hm = ndi.gaussian_filter(Hm, s, mode='nearest')
    Hc = Hm[len(M.AX) - 1:]
# atrás: misma altura a lo largo del borde (media de las filas y ≥ 0.14), salvo el extremo
for j, y in enumerate(M.AY):
    if y >= 0.14:
        Hc[:-1, j] = Hc[:-1, j].mean()
e['alturas'] = Hc.ravel().tolist()
if os.environ.get('FINO', '0') == '0':
    e.pop('fino', None)
if os.environ.get('HOYO'):
    e['hoyo'] = [float(v) for v in os.environ['HOYO'].split(',')]
json.dump(e, open(sal, 'w'))
print(A.coste_estado(e, True))
