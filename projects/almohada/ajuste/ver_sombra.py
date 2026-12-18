"""Sombreado: luminancia de la foto (tela, suavizada) | la que explica el modelo (armónicos esféricos) | residuo."""
import sys, json
import numpy as np
from PIL import Image
import camara, ajuste_m4 as A, modelo3 as M
e = json.load(open(sys.argv[1])); sal = sys.argv[2]
A.cargar_ref(); ref, peso, pcos, lum, interior, prof, pin = A.REF
m = A.modelo_de(e, g=0.003); p = e['cam']
C, D = camara.rayos(p, A.ESC)
t = camara.trazar(m.sdf, C, D, M.CAJA, pasos=80, k=0.65)
hit = np.isfinite(t)
usar = interior & hit
Pq = C + D[usar] * t[usar][:, None]
n = camara.normales(m.sdf, Pq)
x, y, z = n[:, 0], n[:, 1], n[:, 2]
Bm = np.stack([np.ones_like(x), x, y, z, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y], 1)
L = lum[usar]
cc, *_ = np.linalg.lstsq(Bm, L, rcond=None)
pred = np.full(lum.shape, np.nan); pred[usar] = Bm @ cc
foto = np.full(lum.shape, np.nan); foto[usar] = L
res = foto - pred
print('som', round(float(np.mean(np.minimum((L - Bm @ cc) ** 2, 0.02)) / np.var(L)), 4), 'luz', cc.round(3))
lo, hi = np.nanpercentile(foto, 2), np.nanpercentile(foto, 98)
def g(a):
    v = np.clip((a - lo) / (hi - lo), 0, 1) * 255
    o = np.stack([v] * 3, -1); o[~np.isfinite(a)] = [25, 30, 60]; return o
r = np.nan_to_num(res) / (hi - lo)
d = np.stack([np.clip(128 + r * 400, 0, 255), np.full(r.shape, 128.0), np.clip(128 - r * 400, 0, 255)], -1); d[~usar] = [25, 30, 60]
c = (int(100 * A.ESC), int(225 * A.ESC), int(1175 * A.ESC), int(1050 * A.ESC))
pan = [a[c[1]:c[3], c[0]:c[2]] for a in (g(foto), g(pred), d)]
o = np.concatenate([pan[0], np.full((pan[0].shape[0], 4, 3), 255.0), pan[1], np.full((pan[0].shape[0], 4, 3), 255.0), pan[2]], 1)
Image.fromarray(o.astype(np.uint8)).resize((o.shape[1] * 2, o.shape[0] * 2), Image.NEAREST).save(sal)
