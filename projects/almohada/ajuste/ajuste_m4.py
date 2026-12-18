"""Ajuste v4 (CMA-ES): cámara (con centro óptico libre) + modelo v3 a la foto LIMPIA:
silueta + costura (seg4) + sombreado + PROFUNDIDAD relativa (Depth Anything V2) + gradiente de profundidad.
uso: python ajuste_m4.py etapa entrada.json salida.json [iteraciones] [sigma0]
  etapa 1: sólo cámara; 2: cámara + planta; 3: todo"""
import sys, json, time
import numpy as np
import cma
from multiprocessing import Pool
import camara, modelo3 as modelo2

ESC = 0.25
CAM = ['tx', 'ty', 'tz', 'az', 'el', 'd', 'roll', 'f', 'px', 'py']
CAM_SC = np.array([0.02, 0.02, 0.02, 4, 4, 0.2, 3, 200, 20, 20])
NC = len(CAM)
NP = len(modelo2.PLANTA_INI)
import os as _os
PESOS = dict(cos=float(_os.environ.get('COS', 0.6)), som=float(_os.environ.get('SOM', 0.25)), prof=float(_os.environ.get('PROF', 0.35)), grad=float(_os.environ.get('GRAD', 0.25)))


def empaquetar(e):
    pl = np.array(e['planta'])
    v = [e['cam'].get(k, 0.0) for k in CAM]
    v += [pl[0, 1]] + pl[1:-1].ravel().tolist() + [pl[-1, 1]]
    v += list(e['alturas']) + list(e['radios']) + [e['ks']]
    v += list(e.get('inc', modelo2.INC_INI)) + list(e.get('kss', modelo2.KS_INI * e['ks']))
    return np.array(v, float)


def desempaquetar(v):
    i = 0
    cam = dict(zip(CAM, v[i:i + NC])); i += NC
    pl = np.zeros((NP, 2)); pl[0] = [0, v[i]]; i += 1
    pl[1:-1] = v[i:i + 2 * (NP - 2)].reshape(-1, 2); i += 2 * (NP - 2)
    pl[-1] = [0, v[i]]; i += 1
    na = len(modelo2.ALT_INI); alt = v[i:i + na]; i += na
    nr = len(modelo2.RAD_INI); rad = v[i:i + nr]; i += nr
    ks = v[i]; i += 1
    inc = v[i:i + NP]; i += NP
    kss = v[i:i + NP]; i += NP
    d = dict(cam={k: float(x) for k, x in cam.items()}, planta=pl.tolist(), alturas=alt.tolist(), radios=rad.tolist(), ks=float(ks),
                inc=inc.tolist(), kss=kss.tolist())
    if FINO is not None:
        d['fino'] = FINO
    return d


def escalas():
    s = list(CAM_SC) + [0.02] + [0.02] * (2 * (NP - 2)) + [0.02]
    s += [0.008] * len(modelo2.ALT_INI) + [0.008] * len(modelo2.RAD_INI) + [0.15]
    s += [0.12] * NP + [0.2] * NP
    return np.array(s)


FINO = None
REF = None
def cargar_ref():
    global REF
    from PIL import Image
    from scipy import ndimage as ndi
    seg = np.load('seg4.npy')
    h, w = int(round(camara.H0 * ESC)), int(round(camara.W0 * ESC))
    yy = np.minimum(((np.arange(h) + 0.5) / ESC).astype(int), camara.H0 - 1)
    xx = np.minimum(((np.arange(w) + 0.5) / ESC).astype(int), camara.W0 - 1)
    ref = seg[yy][:, xx]
    peso = np.load('peso2.npy')[yy][:, xx].astype(float)
    peso[: int(200 * ESC)] = 0; peso[int(1000 * ESC):] = 0
    Y, X = np.meshgrid(yy, xx, indexing='ij')
    peso[(X > 860) & (Y < 470)] *= 0.3            # extremo derecho borroso (resplandor de la foto)
    obj = ref > 0
    # costura: no contar a 2 px (análisis) del borde de la silueta de la foto
    pcos = peso * ndi.binary_erosion(obj, iterations=2)
    lum = np.asarray(Image.open('foto_limpia.png').convert('L')).astype(float) / 255
    lum = ndi.gaussian_filter(lum, 6)[yy][:, xx]
    interior = ndi.binary_erosion(ref == 1, iterations=3) & (peso > 0.5)
    prof = ndi.gaussian_filter(np.load('profl_770.npy'), 2.0)[yy][:, xx]
    pin = ndi.binary_erosion(obj, iterations=2) & (peso > 0.4)
    REF = (ref, peso, pcos, lum, interior, prof, pin)


def modelo_de(e, g=0.003):
    return modelo2.Modelo(planta=e['planta'], alturas=e['alturas'], radios=e['radios'], ks=e['ks'], g=g, inc=e.get('inc'), kss=e.get('kss'), fino=e.get('fino'), hoyo=e.get('hoyo'))


def coste_estado(e, detalle=False, devolver=False):
    if REF is None:
        cargar_ref()
    ref, peso, pcos, lum, interior, prof, pin = REF
    p = e['cam']
    if p['d'] < 0.4 or p['f'] < 400:
        return 9.0
    try:
        m = modelo_de(e)
    except Exception:
        return 9.0
    C, D = camara.rayos(p, ESC)
    t = camara.trazar(m.sdf, C, D, modelo2.CAJA, pasos=80, k=0.65)
    hit = np.isfinite(t)
    lab = np.zeros(t.shape, np.uint8)
    P = C + D[hit] * t[hit][:, None]
    lab[hit] = np.where(m.es_blanco(P[:, 0], P[:, 1], P[:, 2]), 1, 2)
    obj_r = ref > 0
    sw = peso.sum()
    sil = (peso * (hit != obj_r)).sum() / sw
    ambos = hit & obj_r
    cos = (pcos * (ambos & ((lab == 1) != (ref == 1)))).sum() / pcos.sum()
    # profundidad: disparidad de la foto ≈ α / z + β
    _, F, _, _ = camara.base_camara(p)
    z = np.full(t.shape, np.inf); z[hit] = t[hit] * (D[hit] @ F)
    usa = pin & hit
    prof_c = grad_c = 1.0
    if usa.sum() > 300:
        wz = np.zeros(t.shape); wz[hit] = 1 / z[hit]
        A = np.stack([wz[usa], np.ones(usa.sum())], 1)
        (al, be), *_ = np.linalg.lstsq(A, prof[usa], rcond=None)
        if al > 0:
            pred = al * wz + be
            v = prof[usa].var()
            r = prof[usa] - pred[usa]
            prof_c = float(np.mean(np.minimum(r * r, 0.1 * v)) / v)
            # gradientes (diferencias finitas) donde ambos vecinos valen
            gx = usa[:, 1:] & usa[:, :-1]; gy = usa[1:] & usa[:-1]
            rx = (prof[:, 1:] - prof[:, :-1]) - (pred[:, 1:] - pred[:, :-1])
            ry = (prof[1:] - prof[:-1]) - (pred[1:] - pred[:-1])
            px_ = (prof[:, 1:] - prof[:, :-1])[gx]; py_ = (prof[1:] - prof[:-1])[gy]
            vg = np.mean(np.r_[px_, py_] ** 2)
            rr = np.r_[rx[gx], ry[gy]] ** 2
            grad_c = float(np.mean(np.minimum(rr, 4 * vg)) / vg)
    # regularización
    c = m.contorno
    W = c[:, 0].max() - c[:, 0].min(); Dp = c[:, 1].max() - c[:, 1].min()
    dentro = m.D < -0.01
    hmax = m.H[dentro].max() if dentro.any() else 0.3
    reg = 0.002 * ((W - 0.62) / 0.01) ** 2 + 0.0005 * ((Dp - 0.37) / 0.02) ** 2 + 0.002 * (max(hmax - 0.20, 0) / 0.005) ** 2
    reg += 0.003 * (p['roll'] / 3) ** 2 + 0.002 * ((p.get('px', 0) / 60) ** 2 + (p.get('py', 0) / 60) ** 2)
    Hc = np.array(e['alturas']).reshape(len(modelo2.AX), len(modelo2.AY))
    d2x = Hc[2:] - 2 * Hc[1:-1] + Hc[:-2]; d2y = Hc[:, 2:] - 2 * Hc[:, 1:-1] + Hc[:, :-2]
    d2x0 = 2 * Hc[1] - 2 * Hc[0]
    reg += 0.002 * (np.sum((d2x / 0.01) ** 2) + np.sum((d2y / 0.01) ** 2) + np.sum((d2x0 / 0.01) ** 2)) / Hc.size
    som = 1.0
    usar = interior & (lab == 1)
    if usar.sum() > 200:
        Pq = C + D[usar] * t[usar][:, None]
        n = camara.normales(m.sdf, Pq)
        x, y, zz = n[:, 0], n[:, 1], n[:, 2]
        Bm = np.stack([np.ones_like(x), x, y, zz, x * y, y * zz, 3 * zz * zz - 1, x * zz, x * x - y * y], 1)
        L = lum[usar]
        cc, *_ = np.linalg.lstsq(Bm, L, rcond=None)
        r = L - Bm @ cc
        som = float(np.mean(np.minimum(r * r, 0.02)) / np.var(L))
    total = sil + PESOS['cos'] * cos + PESOS['som'] * som + PESOS['prof'] * prof_c + PESOS['grad'] * grad_c + reg
    if devolver:
        return lab, z
    if detalle:
        return dict(total=round(total, 5), silueta=round(sil, 5), costura=round(cos, 5), sombra=round(som, 4), prof=round(prof_c, 4),
                    grad=round(grad_c, 4), reg=round(reg, 5), W=round(W, 3), D=round(Dp, 3), hmax=round(hmax, 3))
    return total


V0 = None; SC = None; LIBRES = None
def coste_x(x):
    v = V0.copy(); v[LIBRES] = V0[LIBRES] + x * SC[LIBRES]
    return coste_estado(desempaquetar(v))


def init_pool(v0, sc, libres):
    global V0, SC, LIBRES
    V0, SC, LIBRES = v0, sc, libres
    cargar_ref()


if __name__ == '__main__':
    etapa = int(sys.argv[1]); ent = sys.argv[2]; sal = sys.argv[3]
    iters = int(sys.argv[4]) if len(sys.argv) > 4 else 300
    e = json.load(open(ent))
    FINO = e.get('fino')          # la corrección fina del relieve se conserva tal cual
    v0 = empaquetar(e); sc = escalas()
    n = len(v0)
    libres = np.ones(n, bool)
    if etapa == 1:
        libres[NC:] = False
    elif etapa == 2:
        libres[NC + 18:] = False
    elif etapa == 4:          # sólo la forma (cámara fija)
        libres[:NC] = False
    elif etapa in (5, 6, 7):  # bloques con la cámara fija: 5 planta, 6 alturas, 7 radios + inclinación + costura
        libres[:] = False
        na, nr = len(modelo2.ALT_INI), len(modelo2.RAD_INI)
        if etapa == 5:
            libres[NC:NC + 18] = True
        elif etapa == 6:
            libres[NC + 18:NC + 18 + na] = True
        else:
            libres[NC + 18 + na:NC + 18 + na + nr] = True
            libres[NC + 18 + na + nr + 1:] = True
    i_ks = NC + 18 + len(modelo2.ALT_INI) + len(modelo2.RAD_INI)
    libres[i_ks] = False
    libres = np.where(libres)[0]
    print('parámetros libres', len(libres), flush=True)
    init_pool(v0, sc, libres)
    print('coste inicial', coste_estado(e, True), flush=True)
    es = cma.CMAEvolutionStrategy(np.zeros(len(libres)), float(sys.argv[5]) if len(sys.argv) > 5 else 0.6,
                                  dict(popsize=int(_os.environ.get('POP', 24)), bounds=[-4, 4], verbose=-9, seed=int(time.time()) % 1000))
    t0 = time.time()
    import os
    with Pool(int(os.environ.get("NPROC", 4)), initializer=init_pool, initargs=(v0, sc, libres)) as pool:
        it = 0
        while not es.stop() and it < iters:
            X = es.ask()
            f = pool.map(coste_x, X)
            es.tell(X, f)
            it += 1
            if it % 10 == 0:
                print(it, round(min(f), 5), round(es.result.fbest, 5), 'sigma', round(es.sigma, 3), round(time.time() - t0), 's', flush=True)
                v = v0.copy(); v[libres] = v0[libres] + es.result.xbest * sc[libres]
                json.dump(desempaquetar(v), open(sal, 'w'), indent=1)
    v = v0.copy(); v[libres] = v0[libres] + es.result.xbest * sc[libres]
    best = desempaquetar(v)
    json.dump(best, open(sal, 'w'), indent=1)
    print('final', coste_estado(best, True), flush=True)
