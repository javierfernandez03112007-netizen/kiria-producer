"""Corrección fina del relieve de la tapa a partir de la nube 3D de la foto (rejilla de 1 cm, simétrica).
uso: python relieve.py estado.json cam_simetria.json salida.json [fuerza=1.0]"""
import sys, json
import numpy as np
from scipy import ndimage as ndi
import cam_simetria as S, modelo3 as M, ajuste_m4 as A

e = json.load(open(sys.argv[1])); cs = json.load(open(sys.argv[2])); sal = sys.argv[3]
fuerza = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
e2 = dict(e); e2.pop('fino', None)
m = A.modelo_de(e2, g=0.01)
P, C, F, R, U = S.nube(cs['cam'], cs['zn'], cs['zf'])
cls = S.ref[S.inner]
x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
dpl = m._muestra(m.D, x, y)
usa = (cls == 1) & (dpl < -0.02)
nx, ny = m.nx, m.ny
ix = np.round((x - M.X0) / 0.01).astype(int); iy = np.round((y - M.Y0) / 0.01).astype(int)
ok = usa & (ix >= 0) & (ix < nx) & (iy >= 0) & (iy < ny)
ztop = np.full((ny, nx), np.nan); cnt = np.zeros((ny, nx))
from collections import defaultdict
cel = defaultdict(list)
for a, b, c in zip(iy[ok], ix[ok], z[ok]):
    cel[(a, b)].append(c)
for (a, b), v in cel.items():
    if len(v) >= 3:
        ztop[a, b] = np.percentile(v, 75); cnt[a, b] = len(v)
H = m.H
r = np.where(np.isfinite(ztop), ztop - H, 0.0)
w = np.isfinite(ztop).astype(float)
# simetría: la rejilla va de X0 a X1 (simétrica respecto a x = 0): reflejar columnas
r = r + r[:, ::-1]; w = w + w[:, ::-1]
rs = ndi.gaussian_filter(r, 1.5); ws = ndi.gaussian_filter(w, 1.5)
corr = np.where(ws > 0.05, rs / np.maximum(ws, 1e-6), 0.0)
corr *= np.clip(ws / 0.3, 0, 1)                       # se apaga lejos de los datos
corr = np.clip(corr, -0.035, 0.035) * fuerza
corr *= (m.D < 0.005)                                  # sólo dentro de la planta
print('celdas con datos', int(np.isfinite(ztop).sum()), 'corrección media', round(float(np.abs(corr[m.D < -0.02]).mean()), 4), 'máx', round(float(np.abs(corr).max()), 4))
e['fino'] = corr.round(5).tolist()
json.dump(e, open(sal, 'w'))
