"""Cámara por SIMETRÍA a partir de la profundidad relativa: la nube visible (profundidad → 3D) reflejada en el plano x = 0
no puede quedar delante de lo visible ni caer en el fondo; la base (borde inferior) en z = 0; medidas aproximadas.
uso: python cam_simetria.py entrada_cam.json salida.json [iters]"""
import sys, json, time
import numpy as np
import cma
from scipy import ndimage as ndi
import camara

ESC = 0.25
import os as _os0
_PF = _os0.environ.get('PROF_NPY')          # otra profundidad (p. ej. Depth Pro, en metros → disparidad 1/z)
FIJA_F = float(_os0.environ.get('FIJA_F', 0))
seg = np.load('seg4.npy'); prof = ndi.gaussian_filter((1.0 / np.load(_PF)) if _PF else np.load('profl_770.npy'), 2.0)
h, w = int(round(camara.H0 * ESC)), int(round(camara.W0 * ESC))
yy = np.minimum(((np.arange(h) + 0.5) / ESC).astype(int), camara.H0 - 1)
xx = np.minimum(((np.arange(w) + 0.5) / ESC).astype(int), camara.W0 - 1)
ref = seg[yy][:, xx]; dmap = prof[yy][:, xx]
obj = ref > 0
inner = ndi.binary_erosion(obj, iterations=2)
peso = np.load('peso2.npy')[yy][:, xx]
VV, UU = np.mgrid[0:h, 0:w]
u = (UU[inner] + 0.5) / ESC; v = (VV[inner] + 0.5) / ESC; dd = dmap[inner]
# borde inferior: el píxel más bajo del objeto en cada columna (en el interior erosionado)
base_idx = []
cols = np.where(inner.any(0))[0]
lin = -np.ones((h, w), int); lin[inner] = np.arange(inner.sum())
for c in cols:
    r = np.where(inner[:, c])[0].max()
    base_idx.append(lin[r, c])
base_idx = np.array(base_idx)
d1, d99 = np.percentile(dd, 1), np.percentile(dd, 99.5)
CAM = ['tx', 'ty', 'tz', 'az', 'el', 'd', 'roll', 'f', 'px', 'py']
SC = np.array([0.02, 0.02, 0.02, 4, 4, 0.2, 3, 300, 30, 30, 0.1, 0.1])


def nube(p, zn, zf):
    """puntos 3D (mundo) de los píxeles del objeto según la cámara y la escala de profundidad"""
    C, F, R, U = camara.base_camara(p)
    al = (1 / zn - 1 / zf) / (d99 - d1); be = 1 / zf - al * d1
    wv = al * dd + be
    if np.any(wv <= 0.05):
        return None
    z = 1 / wv
    cx, cy = camara.W0 / 2 + p.get('px', 0), camara.H0 / 2 + p.get('py', 0)
    Dc = F[None] + ((u - cx) / p['f'])[:, None] * R[None] - ((v - cy) / p['f'])[:, None] * U[None]   # z = 1 a lo largo de F
    return C + Dc * z[:, None], C, F, R, U


def coste(x, detalle=False):
    p = dict(zip(CAM, x[:10])); zn, zf = x[10], x[11]
    if FIJA_F:
        p['f'] = FIJA_F
    if p['f'] < 500 or p['d'] < 0.5 or not (0.3 < zn < zf - 0.05):
        return 9.0
    r = nube(p, zn, zf)
    if r is None:
        return 9.0
    P, C, F, R, U = r
    # reflejo en x = 0
    Q = P * np.array([-1, 1, 1])
    X = Q - C
    zq = X @ F
    ok = zq > 0.1
    cx, cy = camara.W0 / 2 + p.get('px', 0), camara.H0 / 2 + p.get('py', 0)
    uq = cx + p['f'] * (X @ R) / zq; vq = cy - p['f'] * (X @ U) / zq
    iu = np.floor(uq * ESC).astype(int); iv = np.floor(vq * ESC).astype(int)
    dentro = ok & (iu >= 0) & (iu < w) & (iv >= 0) & (iv < h)
    n = len(Q)
    fuera = (~dentro).sum()        # se sale de la foto: cuenta como fondo
    iu2, iv2 = iu[dentro], iv[dentro]
    en_obj = obj[iv2, iu2]
    fondo = (~en_obj).sum() + fuera
    # profundidad visible en ese píxel
    zv = np.full(len(iu2), np.inf)
    m = inner[iv2, iu2]
    zvis = np.full((h, w), np.inf); zvis[inner] = (P - C) @ F
    zv[m] = zvis[iv2[m], iu2[m]]
    zr = zq[dentro]
    tol = 0.012
    delante = (zr < zv - tol) & m
    junto = (np.abs(zr - zv) < tol) & m
    viol = (fondo + delante.sum()) / n
    apoyo = junto.sum() / n
    # base en z = 0 y nada bajo el suelo
    zb = P[base_idx, 2]
    base = np.mean(np.minimum(np.abs(zb) / 0.01, 5) ** 2) * 0.02
    bajo = np.mean(np.maximum(-P[:, 2] - 0.005, 0) / 0.01) * 0.2
    W = np.percentile(P[:, 0], 99.5) - np.percentile(P[:, 0], 0.5)
    Wsim = 2 * max(abs(np.percentile(P[:, 0], 0.5)), abs(np.percentile(P[:, 0], 99.5)))
    Hm = np.percentile(P[:, 2], 99.5)
    Dy = np.percentile(P[:, 1], 99.5) - np.percentile(P[:, 1], 0.5)
    import os as _o
    DMAX = float(_o.environ.get('DMAX', 9)); HMAX = float(_o.environ.get('HMAX', 0.16))
    med = 0.002 * ((Wsim - 0.62) / 0.01) ** 2 + 0.002 * (max(Hm - HMAX, 0) / 0.01) ** 2 + 0.002 * (max(0.10 - Hm, 0) / 0.01) ** 2
    med += 0.004 * (max(Dy - DMAX, 0) / 0.01) ** 2
    rollp = 0.003 * (p['roll'] / 3) ** 2 + 0.002 * ((p['px'] / 60) ** 2 + (p['py'] / 60) ** 2)
    tot = viol - 0.5 * apoyo + base + bajo + med + rollp
    if detalle:
        return dict(total=round(tot, 4), viol=round(viol, 4), fondo=round(fondo / n, 4), delante=round(delante.sum() / n, 4), apoyo=round(apoyo, 4),
                    base=round(base, 4), bajo=round(bajo, 4), med=round(med, 4), W=round(W, 3), Wsim=round(Wsim, 3), H=round(Hm, 3), Dy=round(Dy, 3))
    return tot


if __name__ == '__main__':
    e = json.load(open(sys.argv[1])); sal = sys.argv[2]; iters = int(sys.argv[3]) if len(sys.argv) > 3 else 400
    p0 = e['cam'] if 'cam' in e else e
    zc = np.linalg.norm(camara.base_camara(p0)[0] - np.array([p0['tx'], p0['ty'], p0['tz']]))
    x0 = np.array([p0.get(k, 0.0) for k in CAM] + [e.get('zn', zc - 0.3), e.get('zf', zc + 0.25)])
    print('inicial', coste(x0, True), flush=True)
    best = None
    for semilla in range(int(sys.argv[4]) if len(sys.argv) > 4 else 3):
        es = cma.CMAEvolutionStrategy(np.zeros(12), 0.8, dict(popsize=32, bounds=[-6, 6], verbose=-9, seed=semilla + 1))
        it = 0
        while not es.stop() and it < iters:
            X = es.ask(); f = [coste(x0 + xx * SC) for xx in X]; es.tell(X, f); it += 1
        xb = x0 + es.result.xbest * SC
        print('semilla', semilla, coste(xb, True), flush=True)
        if best is None or es.result.fbest < best[0]:
            best = (es.result.fbest, xb)
    xb = best[1]
    out = dict(cam={k: float(v) for k, v in zip(CAM, xb[:10])}, zn=float(xb[10]), zf=float(xb[11]))
    json.dump(out, open(sal, 'w'), indent=1)
    print('final', coste(xb, True), out['cam'], flush=True)
