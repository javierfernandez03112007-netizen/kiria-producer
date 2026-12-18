"""Ajuste del modelo v3 DIRECTAMENTE a la nube 3D de la foto (cámara fija por simetría, profundidad calibrada):
  - la superficie del modelo pasa por los puntos visibles (y, con menos peso, por su reflejo);
  - blanco/gris de cada punto = costura del modelo;
  - espacio libre: los rayos del fondo junto a la silueta no pueden atravesar el modelo.
uso: python ajuste_nube.py estado_ini.json cam_simetria.json salida.json [iters]"""
import sys, json, time, os
import numpy as np
import cma
from multiprocessing import Pool
from scipy import ndimage as ndi
import camara, cam_simetria as S, modelo3 as M, ajuste_m4 as A

NC = A.NC
DATOS = None
def preparar(cs):
    global DATOS
    p = cs['cam']
    P, C, F, R, U = S.nube(p, cs['zn'], cs['zf'])
    cls = S.ref[S.inner]
    rng = np.random.default_rng(0)
    i = rng.choice(len(P), min(len(P), 14000), replace=False)
    P, cls = P[i], cls[i]
    Q = P * np.array([-1, 1, 1])
    # espacio libre: píxeles de fondo a menos de 30 px (análisis 0.25 → 7.5) de la silueta
    obj = S.obj
    cerca = ndi.binary_dilation(obj, iterations=8) & ~ndi.binary_dilation(obj, iterations=1)
    vv, uu = np.where(cerca)
    u = (uu + 0.5) / S.ESC; v = (vv + 0.5) / S.ESC
    cx, cy = camara.W0 / 2 + p.get('px', 0), camara.H0 / 2 + p.get('py', 0)
    D = F[None] + ((u - cx) / p['f'])[:, None] * R[None] - ((v - cy) / p['f'])[:, None] * U[None]
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    zc = np.linalg.norm(C)
    ts = np.linspace(zc - 0.6, zc + 0.6, 24)
    L = (C[None, None] + D[:, None] * ts[None, :, None]).reshape(-1, 3)
    caja = (L[:, 0] > -0.4) & (L[:, 0] < 0.4) & (L[:, 1] > -0.32) & (L[:, 1] < 0.3) & (L[:, 2] > 0.003) & (L[:, 2] < 0.22)
    L = L[caja]
    L = L[rng.choice(len(L), min(len(L), 12000), replace=False)]
    # cobertura: rayos de los píxeles del objeto en una franja de 6 px (análisis) junto al borde
    franja = obj & ~ndi.binary_erosion(obj, iterations=6)
    vv, uu = np.where(franja)
    k = rng.choice(len(vv), min(len(vv), 2500), replace=False)
    vv, uu = vv[k], uu[k]
    u = (uu + 0.5) / S.ESC; v = (vv + 0.5) / S.ESC
    D2 = F[None] + ((u - cx) / p['f'])[:, None] * R[None] - ((v - cy) / p['f'])[:, None] * U[None]
    D2 /= np.linalg.norm(D2, axis=1, keepdims=True)
    ts2 = np.linspace(zc - 0.7, zc + 0.5, 48)
    K = C[None, None] + D2[:, None] * ts2[None, :, None]
    DATOS = (P, cls, Q, L, K)


def modelo_de(e, g=0.003):
    return M.Modelo(planta=e['planta'], alturas=e['alturas'], radios=e['radios'], ks=e['ks'], g=g, inc=e.get('inc'), kss=e.get('kss'), fino=e.get('fino'), hoyo=e.get('hoyo'))


def coste_estado(e, detalle=False):
    P, cls, Q, L, K = DATOS
    try:
        m = modelo_de(e)
    except Exception:
        return 9.0
    c2 = 0.02 ** 2
    sp = m.sdf(P[:, 0], P[:, 1], P[:, 2])
    sq = m.sdf(Q[:, 0], Q[:, 1], Q[:, 2])
    sl = m.sdf(L[:, 0], L[:, 1], L[:, 2])
    Kf = K.reshape(-1, 3)
    sk = m.sdf(Kf[:, 0], Kf[:, 1], Kf[:, 2]).reshape(K.shape[:2]).min(1)
    cubre = np.mean(np.minimum(np.maximum(sk, 0) ** 2, c2)) / c2
    sup = np.mean(np.minimum(sp ** 2, c2)) / c2
    ref = np.mean(np.minimum(np.maximum(-sq, 0) ** 2 + 0.3 * np.maximum(sq, 0) ** 2, c2)) / c2   # el reflejo: sobre todo no puede quedar dentro... ni lejos
    libre = np.mean(np.minimum(np.maximum(-sl, 0) ** 2, c2)) / c2
    bl = m.es_blanco(P[:, 0], P[:, 1], P[:, 2])
    cos = np.mean(bl != (cls == 1))
    # regularización (la de ajuste_m4 sin cámara)
    c = m.contorno
    W = c[:, 0].max() - c[:, 0].min(); Dp = c[:, 1].max() - c[:, 1].min()
    dentro = m.D < -0.01
    hmax = m.H[dentro].max() if dentro.any() else 0.3
    reg = 0.002 * ((W - 0.62) / 0.01) ** 2 + 0.0005 * ((Dp - 0.37) / 0.02) ** 2 + 0.002 * (max(hmax - 0.20, 0) / 0.005) ** 2
    Hc = np.array(e['alturas']).reshape(len(M.AX), len(M.AY))
    d2x = Hc[2:] - 2 * Hc[1:-1] + Hc[:-2]; d2y = Hc[:, 2:] - 2 * Hc[:, 1:-1] + Hc[:, :-2]
    d2x0 = 2 * Hc[1] - 2 * Hc[0]
    reg += 0.002 * (np.sum((d2x / 0.01) ** 2) + np.sum((d2y / 0.01) ** 2) + np.sum((d2x0 / 0.01) ** 2)) / Hc.size
    # la tapa nunca por debajo de 4 cm (el fondo del hueco)
    Hin = m.H[m.D < -0.005]
    suelo = np.mean(np.maximum(0.04 - Hin, 0) / 0.01) * 0.5
    tot = sup + 0.3 * ref + 2.0 * libre + 1.5 * cubre + 0.6 * cos + reg + suelo
    if detalle:
        return dict(total=round(tot, 5), sup=round(sup, 4), ref=round(ref, 4), libre=round(libre, 4), cubre=round(cubre, 4), cos=round(cos, 4), reg=round(reg, 4), suelo=round(suelo, 4),
                    W=round(W, 3), D=round(Dp, 3), hmax=round(hmax, 3))
    return tot


V0 = SC = LIBRES = None
def coste_x(x):
    v = V0.copy(); v[LIBRES] = V0[LIBRES] + x * SC[LIBRES]
    return coste_estado(A.desempaquetar(v))


def init_pool(v0, sc, libres, cs):
    global V0, SC, LIBRES
    V0, SC, LIBRES = v0, sc, libres
    preparar(cs)


if __name__ == '__main__':
    e = json.load(open(sys.argv[1])); cs = json.load(open(sys.argv[2])); sal = sys.argv[3]
    iters = int(sys.argv[4]) if len(sys.argv) > 4 else 400
    e['cam'] = cs['cam']
    preparar(cs)
    v0 = A.empaquetar(e); sc = A.escalas()
    libres = np.ones(len(v0), bool); libres[:NC] = False
    i_ks = NC + 18 + len(M.ALT_INI) + len(M.RAD_INI); libres[i_ks] = False
    libres = np.where(libres)[0]
    print('libres', len(libres), 'inicial', coste_estado(e, True), flush=True)
    es = cma.CMAEvolutionStrategy(np.zeros(len(libres)), float(sys.argv[5]) if len(sys.argv) > 5 else 0.6,
                                  dict(popsize=int(os.environ.get('POP', 28)), bounds=[-4, 4], verbose=-9, seed=7))
    t0 = time.time()
    with Pool(4, initializer=init_pool, initargs=(v0, sc, libres, cs)) as pool:
        it = 0
        while not es.stop() and it < iters:
            X = es.ask(); f = pool.map(coste_x, X); es.tell(X, f); it += 1
            if it % 25 == 0:
                print(it, round(min(f), 5), round(es.result.fbest, 5), 'sigma', round(es.sigma, 3), round(time.time() - t0), 's', flush=True)
                v = v0.copy(); v[libres] = v0[libres] + es.result.xbest * sc[libres]
                json.dump(A.desempaquetar(v), open(sal, 'w'), indent=1)
    v = v0.copy(); v[libres] = v0[libres] + es.result.xbest * sc[libres]
    best = A.desempaquetar(v)
    json.dump(best, open(sal, 'w'), indent=1)
    print('final', coste_estado(best, True), flush=True)
