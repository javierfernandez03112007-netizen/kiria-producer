"""Estado inicial del modelo v3 a partir de la nube 3D de la foto (cámara por simetría):
planta = contorno del borde inferior proyectado al suelo (y reflejado), alturas = lo más alto de la nube (y su reflejo) cerca de cada nodo."""
import sys, json
import numpy as np
from scipy import ndimage as ndi
from scipy.interpolate import splprep, splev
import camara, cam_simetria as S, modelo3 as M

e = json.load(open(sys.argv[1])); sal = sys.argv[2]
p = e['cam']
P, C, F, R, U = S.nube(p, e['zn'], e['zf'])
cls = S.ref[S.inner]
Q = np.r_[P, P * np.array([-1, 1, 1])]
# --- planta: rayos del borde inferior de la silueta (foto) cortados con el suelo z = 0
seg = np.load('seg4.npy'); obj = seg > 0
H0, W0 = obj.shape
cols = np.where(obj.any(0))[0]
pts = []
cx, cy = W0 / 2 + p.get('px', 0), H0 / 2 + p.get('py', 0)
for c in cols[::2]:
    r = np.where(obj[:, c])[0].max()
    d = F + ((c + 0.5 - cx) / p['f']) * R - ((r + 0.5 - cy) / p['f']) * U
    t = -C[2] / d[2]
    if t > 0:
        pts.append(C + t * d)
pts = np.array(pts)[:, :2]
print('borde inferior en el suelo: x', pts[:, 0].min().round(3), pts[:, 0].max().round(3), 'y', pts[:, 1].min().round(3), pts[:, 1].max().round(3))
np.save('planta_cs.npy', pts)
# planta inicial: la mitad derecha (x >= 0) con puntos de control a partir del borde delantero visible y de la nube por arriba
# delante: el borde inferior visible (y su reflejo) da y(x) delante; detrás: el límite trasero de la nube de la tapa
def frente(x):
    a = np.r_[pts, pts * [-1, 1]]
    m = np.abs(a[:, 0] - x) < 0.012
    return a[m, 1].min() if m.any() else None
top = Q[np.r_[cls, cls] == 1] if False else Q
def detras(x):
    m = np.abs(top[:, 0] - x) < 0.012
    return np.percentile(top[m, 1], 99) if m.any() else None
xs_f = [0.0, 0.07, 0.13, 0.20, 0.26]
pl = []
for x in xs_f:
    y = frente(x); pl.append([x, y if y is not None else -0.17])
xmax = np.percentile(np.abs(Q[:, 0]), 99.7)
pl.append([xmax, (pl[-1][1] + 0.0) / 2])
for x in [0.27, 0.20, 0.10, 0.0]:
    y = detras(x); pl.append([x, min(y, 0.20) if y is not None else 0.18])
pl[-1][0] = 0.0
pl = np.array(pl)
print('planta inicial', pl.round(3).tolist())
# --- alturas: máximo de z de la nube (con reflejo) en un radio de 2 cm de cada nodo; si no hay datos, vecinos
alt = []
for (x, y) in M.ALT_XY:
    m = (np.abs(np.abs(Q[:, 0]) - x) < 0.02) & (np.abs(Q[:, 1] - y) < 0.02)
    alt.append(np.percentile(Q[m, 2], 95) if m.sum() > 5 else np.nan)
alt = np.array(alt)
alt[np.isnan(alt)] = np.nanmedian(alt)
alt = np.clip(alt, 0.04, 0.17)
out = dict(cam=p, planta=pl.tolist(), alturas=alt.tolist(), radios=M.RAD_INI.tolist(), ks=1.0, inc=M.INC_INI.tolist(), kss=M.KS_INI.tolist())
json.dump(out, open(sal, 'w'), indent=1)
print('alturas', np.round(alt.reshape(len(M.AX), len(M.AY)), 3))
