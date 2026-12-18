"""Cámara de la foto del cliente y trazador de rayos (sphere tracing) de una SDF en numpy."""
import numpy as np

W0, H0 = 1246, 1191           # tamaño de la foto


def base_camara(p):
    """p: dict con tx, ty, tz, az (grados, 0 = de frente, + hacia la izquierda), el (grados), d (m), roll (grados), f (px a tamaño completo)."""
    T = np.array([p['tx'], p['ty'], p['tz']])
    az, el = np.radians(p['az']), np.radians(p['el'])
    C = T + p['d'] * np.array([-np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)])
    F = T - C; F /= np.linalg.norm(F)
    R = np.cross(F, [0, 0, 1.0]); R /= np.linalg.norm(R)
    U = np.cross(R, F)
    ro = np.radians(p.get('roll', 0.0))
    R, U = R * np.cos(ro) + U * np.sin(ro), -R * np.sin(ro) + U * np.cos(ro)
    return C, F, R, U


def proyectar(p, P, cx=None, cy=None):
    C, F, R, U = base_camara(p)
    cx = W0 / 2 + p.get('px', 0.0) if cx is None else cx
    cy = H0 / 2 + p.get('py', 0.0) if cy is None else cy
    X = np.asarray(P) - C
    z = X @ F
    return np.stack([cx + p['f'] * (X @ R) / z, cy - p['f'] * (X @ U) / z], -1)


def rayos(p, escala=0.4):
    """Direcciones de los rayos de cada píxel (a la escala dada)."""
    C, F, R, U = base_camara(p)
    w, h = int(round(W0 * escala)), int(round(H0 * escala))
    cx, cy = W0 / 2 + p.get('px', 0.0), H0 / 2 + p.get('py', 0.0)
    u = (np.arange(w) + 0.5) / escala
    v = (np.arange(h) + 0.5) / escala
    uu, vv = np.meshgrid(u, v)
    D = F[None, None, :] + ((uu - cx) / p['f'])[..., None] * R + (-(vv - cy) / p['f'])[..., None] * U
    D /= np.linalg.norm(D, axis=-1, keepdims=True)
    return C, D


def trazar(sdf, C, D, caja, pasos=90, k=0.75, eps=4e-4):
    """Sphere tracing. caja = (min xyz, max xyz) para empezar cerca. Devuelve t (inf si no toca)."""
    sh = D.shape[:-1]
    Df = D.reshape(-1, 3)
    lo, hi = np.array(caja[0]), np.array(caja[1])
    with np.errstate(divide='ignore', invalid='ignore'):
        t1 = (lo - C) / Df; t2 = (hi - C) / Df
    tmin = np.nanmax(np.minimum(t1, t2), 1); tmax = np.nanmin(np.maximum(t1, t2), 1)
    vivo = tmax > np.maximum(tmin, 0)
    t = np.where(vivo, np.maximum(tmin, 0), np.inf)
    idx = np.where(vivo)[0]
    tt = t[idx]; dd = Df[idx]
    hit = np.zeros(len(idx), bool)
    act = np.ones(len(idx), bool)
    for _ in range(pasos):
        a = np.where(act)[0]
        if len(a) == 0:
            break
        P = C + dd[a] * tt[a, None]
        s = sdf(P[:, 0], P[:, 1], P[:, 2])
        hit[a[s < eps]] = True
        tt[a] += np.maximum(s, eps * 0.5) * k
        fuera = tt[a] > tmax[idx[a]]
        act[a[(s < eps) | fuera]] = False
    tt[~hit] = np.inf
    t[idx] = tt
    return t.reshape(sh)


def normales(sdf, P, e=1.5e-3):
    n = np.stack([sdf(P[:, 0] + e, P[:, 1], P[:, 2]) - sdf(P[:, 0] - e, P[:, 1], P[:, 2]),
                  sdf(P[:, 0], P[:, 1] + e, P[:, 2]) - sdf(P[:, 0], P[:, 1] - e, P[:, 2]),
                  sdf(P[:, 0], P[:, 1], P[:, 2] + e) - sdf(P[:, 0], P[:, 1], P[:, 2] - e)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
