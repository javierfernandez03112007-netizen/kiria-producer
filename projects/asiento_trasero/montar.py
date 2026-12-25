"""«Asiento trasero» · MONTAJE: carretera (web/) + interior (Blender, cada luz por separado) + pantallas + espejo → fotogramas 1080×1920.
La cámara son los ojos: no cambia de sitio, solo gira. Cada vista del interior se calculó una vez; aquí se gira la mirada, se encienden y apagan las luces
y se abre el «portal» del retrovisor (el marco crece y lo de dentro casi no: acabas dentro del espejo sin ningún corte).
Uso: python3 montar.py --fotos 1.0 8.8 … | --tramo proceso procesos [ini fin]      VISTAS=out/bajo para probar con las vistas pequeñas"""
import json, math, os, subprocess, sys, time
from types import SimpleNamespace
import cv2
import numpy as np

RAIZ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, RAIZ)
import pantallas as PT
import tinta
cv2.setNumThreads(1)
W, H = 1080, 1920; D = json.load(open(os.path.join(RAIZ, 'out', 'linea.json'))); FPS, N = D['fps'], D['n']; A = {k: np.array(v, np.float64) for k, v in D.items() if isinstance(v, list) and len(v) == N}
DV = os.path.join(RAIZ, os.environ.get('VISTAS', 'out/vistas')); DC = os.path.join(RAIZ, os.environ.get('CARRETERA', 'out/carretera')); GR = ['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto', 'botones', 'aviso']
OJO = np.array([.38, -.02, 1.24]); rad = np.radians
def en(k, f): x = min(N - 1.001, max(0, f)); i = int(x); return A[k][i] * (1 - (x - i)) + A[k][i + 1] * (x - i)
def suave(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)


def base(g, c, r):                                         # derecha, arriba, delante (espacio del coche)
    g, c, r = rad(g), rad(c), rad(r); f = np.array([-math.sin(g) * math.cos(c), -math.cos(g) * math.cos(c), math.sin(c)]); d0 = np.array([-math.cos(g), math.sin(g), 0.]); a0 = np.cross(d0, f)
    return np.stack([d0 * math.cos(r) + a0 * math.sin(r), a0 * math.cos(r) - d0 * math.sin(r), f])


PX = 4                                                     # los mapas se calculan en una rejilla cada 4 px y se amplían
_gx, _gy = np.meshgrid((np.arange(0, W + PX, PX) + .0) , (np.arange(0, H + PX, PX) + .0))


def rayos(B, fov):                                         # dirección de cada nudo de la rejilla (sin normalizar)
    k = math.tan(rad(fov) / 2); x = (_gx + .5 - W / 2) / (H / 2) * k; y = -(_gy + .5 - H / 2) / (H / 2) * k
    return x[..., None] * B[0] + y[..., None] * B[1] + B[2]


def ampliar(m):                                            # rejilla → mapa entero
    return cv2.warpAffine(m.astype(np.float32), np.array([[1 / PX, 0, 0], [0, 1 / PX, 0]], np.float64), (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


SOMBRA = .74                                              # tu propio respaldo queda a la sombra de tu cabeza (que en la escena no está)
REF = .22                                                  # cuánto queda del reflejo de las pantallas en el parabrisas (un cristal de verdad lleva tratamiento), y sin pasar nunca de un velo tenue
class Vista:
    def __init__(s, nombre, dir_=None):
        d = os.path.join(dir_ or DV, nombre); s.c = json.load(open(os.path.join(d, 'cam.json'))); s.W, s.H = s.c['W'], s.c['H']; s.G = {g: np.load(os.path.join(d, g + '.npy'), mmap_mode='r') for g in GR}
        s.M = {m: np.load(os.path.join(d, m + '.npy')).astype(np.float32) for m in ('alfa', 'm_espejo', 'm_pantalla', 'm_cuadro')}; s.pers = s.c['tipo'] == 'persp'
        if s.pers: s.B = base(s.c['guin'], s.c['cab'], 0); s.k = s.H / 2 / math.tan(rad(s.c['fov']) / 2)
        s.ult = s.som = None; s.op = ((s.M['alfa'] - .35) / .5).clip(0, 1); y, x = np.nonzero(s.op < .999); s.vid = (x.min(), y.min(), x.max() + 1, y.max() + 1) if len(x) and nombre in ('general', 'pantalla', 'retrovisor', 'lado') else (0, 0, 0, 0)      # cristal: da ≈ 0,23
        if nombre in ('general', 'pantalla', 'retrovisor'): s.limar()
        if nombre == 'dentro': s.motas()
        if nombre == 'lado' and os.path.exists(os.path.join(d, 'distancia.npy')): z = np.load(os.path.join(d, 'distancia.npy')); z = cv2.GaussianBlur((z < .62).astype(np.float32), (0, 0), 1.6); s.som = 1 - SOMBRA * cv2.resize(z, (s.W, s.H), interpolation=cv2.INTER_LINEAR)
    def motas(s):
        """Quita los puntitos sueltos (12 píxeles o menos, cuatro veces más claros que lo de alrededor) que deja el cálculo con pocas muestras."""
        for g in ('piloto', 'pantalla', 'cuadro', 'fuera', 'cielo'):
            x = np.array(s.G[g], np.float32); y = x.max(2); m = cv2.medianBlur(y, 5); n, l, e, _ = cv2.connectedComponentsWithStats((y > m * 4 + np.percentile(y, 99) * .05).astype(np.uint8)); k = np.isin(l, [i for i in range(1, n) if e[i, 4] <= 12])
            if k.any(): k = cv2.dilate(k.astype(np.uint8), np.ones((3, 3))) > 0; x[k] = np.dstack([cv2.medianBlur(x[..., c], 5) for c in range(3)])[k]; s.G[g] = x
    def limar(s):
        """Quita dos piquitos del marco de la pantalla (triángulos sueltos del modelo): pone encima el fondo de alrededor."""
        G = None
        for pol in PICOS:
            mx, my = s.mapa(pol)
            if not np.isfinite(mx).all() or mx.min() < 3 or my.min() < 3 or mx.max() > s.W - 4 or my.max() > s.H - 4: continue
            if G is None: G = np.array(s.G['pantalla'])
            x0, y0 = int(mx.min()) - 8, int(my.min()) - 8; x1, y1 = min(s.W, int(mx.max()) + 10), min(s.H, int(my.max()) + 10); x0, y0 = max(0, x0), max(0, y0); m = np.zeros(((y1 - y0) * 8, (x1 - x0) * 8), np.uint8)
            cv2.fillPoly(m, [np.int32(np.stack([(mx + .5 - x0) * 8, (my + .5 - y0) * 8], 1))], 255); m = cv2.resize(m, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255; z = G[y0:y1, x0:x1].astype(np.float32); an = (cv2.dilate(m[..., 0], np.ones((9, 9))) > .05) & (m[..., 0] < .02); q = z[an]; q = q[q.max(1) <= np.percentile(q.max(1), 45)]
            G[y0:y1, x0:x1] = z * (1 - m) + np.median(q, 0) * m
        if G is not None: s.G['pantalla'] = G
    def mapa(s, d):                                        # dirección → píxel de esta vista
        if s.pers:
            z = d @ s.B[2]; q = np.where(z > .05, z, np.nan); return s.W / 2 + (d @ s.B[0]) / q * s.k - .5, s.H / 2 - (d @ s.B[1]) / q * s.k - .5
        g = np.degrees(np.arctan2(-d[..., 0], -d[..., 1])); g = np.where(g < -100, g + 360, g); c = np.degrees(np.arctan2(d[..., 2], np.hypot(d[..., 0], d[..., 1]))); (g0, g1), (c0, c1) = s.c['guin'], s.c['cab']
        return (g - g0) / (g1 - g0) * s.W - .5, (c1 - c) / (c1 - c0) * s.H - .5
    def recorte(s, mx, my, m=4):
        ok = np.isfinite(mx) & (mx > -40) & (mx < s.W + 40) & (my > -40) & (my < s.H + 40)
        if ok.sum() < 6: return None
        x0, x1 = int(max(0, mx[ok].min() - m)), int(min(s.W, mx[ok].max() + m + 2)); y0, y1 = int(max(0, my[ok].min() - m)), int(min(s.H, my[ok].max() + m + 2)); return (x0, y0, x1, y1) if x1 - x0 > 4 and y1 - y0 > 4 else None
    def mezcla(s, w, r):                                   # suma de luces en el recorte (se guarda la última: varios pasos del mismo fotograma usan la misma)
        q = s.ult
        if q and q[0] is w and q[1][0] <= r[0] and q[1][1] <= r[1] and q[1][2] >= r[2] and q[1][3] >= r[3]: return q[2][r[1] - q[1][1]:r[3] - q[1][1], r[0] - q[1][0]:r[2] - q[1][0]]
        if HOLGURA[0]: h = HOLGURA[0]; r0 = r; r = (max(0, r[0] - h), max(0, r[1] - h), min(s.W, r[2] + h), min(s.H, r[3] + h))
        x0, y0, x1, y1 = r; o = np.zeros((y1 - y0, x1 - x0, 3), np.float32); X0, Y0, X1, Y1 = max(x0, s.vid[0]), max(y0, s.vid[1]), min(x1, s.vid[2]), min(y1, s.vid[3])
        for g in GR:
            c = np.asarray(w[g], np.float32)
            if c.max() > 1e-6:
                q = s.G[g][y0:y1, x0:x1].astype(np.float32) * c
                if g in ('cuadro', 'pantalla') and X1 > X0 and Y1 > Y0:          # lo que las pantallas reflejan en el parabrisas
                    z = q[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; al = s.op[Y0:Y1, X0:X1]; mx = cv2.max(cv2.max(z[..., 0], z[..., 1]), z[..., 2]); z *= (al + (1 - al) * REF / (1 + mx * (REF / .022)))[..., None]
                o += q
        if s.som is not None: o *= s.som[y0:y1, x0:x1, None]
        s.ult = (w, r, o); return s.mezcla(w, r0) if HOLGURA[0] else o


def _picos():
    c = json.load(open(os.path.join(DV, 'pantalla', 'cam.json'))); B = base(c['guin'], c['cab'], 0); k = c['H'] / 2 / math.tan(rad(c['fov']) / 2); o = []
    for pol in ([(686, 422.5), (683.5, 416.5), (688, 411), (709, 400), (716, 402), (714, 409)], [(319.5, 1102.5), (337.5, 1106.5), (339, 1128), (333, 1143), (322, 1130)]):
        p = np.array(pol, float); d = B[2] + B[0] * ((p[:, 0] + .5 - c['W'] / 2) / k)[:, None] - B[1] * ((p[:, 1] + .5 - c['H'] / 2) / k)[:, None]; o.append(d / np.linalg.norm(d, axis=1, keepdims=True))
    return o
PICOS = _picos()
HOLGURA = [0]                                              # con la cabeza girando se mezcla un poco más de vista de una vez
V = {}
def vista(n):
    if n not in V: V[n] = Vista(n)
    return V[n]


def pasar(im, mx, my, r, inter=cv2.INTER_LINEAR, borde=cv2.BORDER_REPLICATE):
    return cv2.remap(im, np.nan_to_num(mx - r[0], nan=-1e4), np.nan_to_num(my - r[1], nan=-1e4), inter, borderMode=borde)


# ---------------------------------------------------------------- luces de cada instante (ya en brillo de imagen: 0,18 = gris medio)
RAYOS = D.get('rayos', []); PARPADEO = [1., .62, .10, .80, .46, .26, .15, .08, .04, .02]
def rayo(f):                                               # relámpago: dos golpes de luz en siete fotogramas
    y = 0.
    for t0 in RAYOS:
        j = f - round(t0 * FPS)
        if 0 <= j < len(PARPADEO) - 1: i = int(j); y = max(y, PARPADEO[i] * (1 - (j - i)) + PARPADEO[i + 1] * (j - i))
    t0, g = D.get('rayo_fin', [1e9, [0]]); j = f - round(t0 * FPS)
    if 0 <= j <= len(g) - 1: i = min(int(j), len(g) - 2); y = max(y, g[i] * (1 - (j - i)) + g[i + 1] * (j - i))
    return y


def luces(f):
    t = f / FPS; p, al, ve = en('pulso', f), en('rojo', f), en('verde', f); vela = .5 + .5 * math.sin(t * 7.3) * math.sin(t * 3.1); off = 1 - al
    ba = en('barras', f); ry = rayo(f); g = en('guin', f)
    esp = max(en('portal', f), .55 * max(0., 1 - abs(g - 43.9) / 9)); atr = suave((g - 62) / 40); ad = 1 + 2.1 * esp + 2.4 * atr; amb = 1 + (7.5 + 4.0 * off) * esp + 9. * atr          # al mirar al espejo o hacia atrás, los ojos se hacen a la oscuridad
    pant = (np.array([.9, 1.25, 1.75]) * (1.0 + .5 * ba) + off * np.array([.7, 1.0, 1.5])) * amb + (al * (np.array([1.1, .16, .12]) + p * np.array([26., 3.2, 2.4])) + ve * np.array([1.2, 9.5, 4.2]) * (1 + 1.6 * math.exp(-max(0, t - D['clic'] - .12) * 5))) * ad
    cua = np.array([.80, 1.10, 1.55]) * amb + al * p * np.array([1.1, .08, .06]) * ad; fue = np.array([1.75, 1.95, 2.2]) * (.92 + .16 * vela) * (1 + (amb - 1) * .55) + ry * np.array([44., 55., 74.]); cie = np.array([.05, .08, .14]) * (1 + 1.6 * esp) + ry * np.array([2.3, 3.1, 4.4])
    ap = en('apagon', f); pant, cua = pant * ap, cua * ap
    return dict(pantalla=pant, cuadro=cua, fuera=fue, cielo=cie, piloto=np.array([5.2, .30, .20]) * (.94 + .12 * vela), botones=np.array([8., 7.2, 6.2]), aviso=al * p * np.array([46., 2.6, 1.5]), rayo=ry)


# ---------------------------------------------------------------- lluvia en la luneta (roja por las luces de atrás)
class Luneta:
    def __init__(s, w=900, h=700):
        r = np.random.default_rng(5); s.w, s.h = w, h; n = 1000; s.x, s.y, s.r, s.f = r.uniform(0, w, n), r.uniform(0, h, n), 2.6 + 8.5 * r.random(n) ** 2.6, r.random(n); s.vel = np.where(r.random(n) < .10, r.uniform(20, 70, n), r.uniform(0, 1.2, n)); s.ve = r.uniform(1.1, 1.7, n)
    def img(s, t):
        a = np.zeros((s.h, s.w), np.float32); b = np.zeros_like(a)
        for i in range(len(s.x)):
            y = (s.y[i] + s.vel[i] * t * (1 + .6 * math.sin(t * 1.3 + i))) % s.h; r = s.r[i]; x = s.x[i] + (2 * math.sin(y * .05 + i) if s.vel[i] > 2 else 0); c = (int(x * 16), int(y * 16)); e = (int(r * 16), int(r * s.ve[i] * 16))
            cv2.ellipse(a, c, e, 0, 0, 360, .62, -1, cv2.LINE_AA, 4); cv2.ellipse(b, (c[0], c[1] + int(r * 6)), (int(e[0] * .62), int(e[1] * .42)), 0, 0, 360, 1., -1, cv2.LINE_AA, 4); cv2.ellipse(b, (c[0], c[1] - int(r * 8)), (int(e[0] * .22), int(e[1] * .16)), 0, 0, 360, .55, -1, cv2.LINE_AA, 4)
            if s.vel[i] > 2: cv2.line(a, (c[0], c[1]), (c[0], c[1] - int(r * 16 * 7)), .22, max(1, int(r * .9)), cv2.LINE_AA, 4)
        return cv2.GaussianBlur(a, (0, 0), .8), cv2.GaussianBlur(b, (0, 0), 1.0)
LUN = Luneta()


# ---------------------------------------------------------------- dentro del espejo: el asiento de atrás (del revés, como en un espejo)
def dentro_mapa(f, qx, qy, p):
    """qx, qy: tangentes de cada píxel respecto al centro del espejo → tangentes dentro de la vista «dentro» (ya del revés)."""
    x0, y0, fv = en('enx', f), en('eny', f), en('enf', f); kp = math.tan(rad(fv) / 2) / math.tan(rad(FOV_P) / 2); k0 = 1.75; k = k0 * (kp / k0) ** p
    q = p * p * (3 - 2 * p); return qx * k + x0 * q + .055 * (1 - q), qy * k + y0 * q + .205 * (1 - q)
FOV_P = 6.0                                                         # a esta apertura el cristal del espejo llena la pantalla del móvil


DA = os.path.join(RAIZ, os.environ.get('ATRAS', 'out/atras'))


class Trozo:
    """Un estado calculado aparte (asiento a medio hundir, correa…): sus luces y dónde cae dentro de la vista «dentro»."""
    def __init__(s, d, grupos=GR, guarda=False):
        s.c = json.load(open(os.path.join(d, 'cam.json'))); s.G = {g: np.load(os.path.join(d, g + '.npy'), mmap_mode=None if guarda else 'r') for g in grupos if os.path.exists(os.path.join(d, g + '.npy'))}; s.h, s.w = next(iter(s.G.values())).shape[:2]; b = s.c.get('borde') or (0, 1, 0, 1); W_, H_ = s.c['W'], s.c['H']; s.x0, s.y1 = int(b[0] * W_), H_ - int(b[3] * H_); s.W, s.H = W_, H_; s.d = d
    def luz(s, w): return sum(v.astype(np.float32) * np.asarray(w[g], np.float32) for g, v in s.G.items() if max(w[g]) > 1e-6)
    def alfa(s): return np.load(os.path.join(s.d, 'alfa.npy')).astype(np.float32)
    def sitio(s, v): e = v.W / s.W; return s.x0 * e, s.y1 * e, e


def encajar(q, tr, v, borde=cv2.BORDER_CONSTANT, inter=cv2.INTER_CUBIC):      # trozo → rectángulo de la vista
    x, y, e = tr.sitio(v); X0, Y0, X1, Y1 = int(max(0, math.floor(x))), int(max(0, math.floor(y))), int(min(v.W, math.ceil(x + tr.w * e))), int(min(v.H, math.ceil(y + tr.h * e))); M = np.array([[1 / e, 0, (X0 + .5 - x) / e - .5], [0, 1 / e, (Y0 + .5 - y) / e - .5]]); return cv2.warpAffine(q, M, (X1 - X0, Y1 - Y0), flags=inter | cv2.WARP_INVERSE_MAP, borderMode=borde), (X0, Y0, X1, Y1)


class Asiento:
    def __init__(s):
        e = lambda *p: os.path.exists(os.path.join(*p, 'cam.json')); s.h = Trozo(os.path.join(DV, 'dentro_h')) if e(DV, 'dentro_h') else None; s.c = Trozo(os.path.join(DV, 'dentro_c')) if e(DV, 'dentro_c') else None; s.l = Trozo(os.path.join(DV, 'dentro_l')) if e(DV, 'dentro_l') else None
        dh = os.path.join(DA, 'hund'); s.E = [Trozo(os.path.join(dh, n), guarda=True) for n in sorted(os.listdir(dh)) if e(dh, n)] if os.path.isdir(dh) else []; s.fs = [t.c['f'] for t in s.E]; dc = os.path.join(DA, 'cinta'); K = []
        for n in (sorted(os.listdir(dc)) if os.path.isdir(dc) else []):
            if n.isdigit() and os.path.exists(os.path.join(dc, n, 'alfa.npy')): K.append((json.load(open(os.path.join(dc, n, 'cam.json')))['k'], os.path.join(dc, n)))
        K.sort(); s.K = [k for k, _ in K]; s.dk = [d for _, d in K]; s.cache = {}; s.flu = {}
    def pintar(s, f, w, im, v, H_, K_, ella=False):
        """Sobre el asiento vacío ya iluminado (im) pone el hundimiento que toca."""
        if H_ <= .004 or s.h is None: return
        q, r = encajar(s.h.luz(w), s.h, v, cv2.BORDER_REPLICATE)
        if ella and s.l is not None: q = encajar(s.l.luz(w), s.l, v, cv2.BORDER_REPLICATE)[0]
        elif K_ > .02 and s.c is not None: m = suave((K_ - .25) / .75); q = q * (1 - m) + encajar(s.c.luz(w), s.c, v, cv2.BORDER_REPLICATE)[0] * m
        X0, Y0, X1, Y1 = r; o = im[Y0:Y1, X0:X1]
        if H_ < .996 and s.E:                               # a medias: forma de los estados pequeños + detalle fino de los dos extremos
            n = s.E[0]; u = float(np.interp(f, [s.fs[0] - (s.fs[1] - s.fs[0])] + s.fs + [s.fs[-1] + (s.fs[1] - s.fs[0])], range(len(s.fs) + 2))); i = int(min(len(s.fs), max(0, math.floor(u)))); u -= i; ba = lambda z: encajar(z, n, v, cv2.BORDER_REPLICATE, cv2.INTER_LINEAR)[0]
            tam = (n.w, n.h); peq = lambda z: cv2.resize(z, tam, interpolation=cv2.INTER_AREA); lo0, lo1 = peq(o), peq(q); est = lambda j: lo0 if j == 0 else lo1 if j == len(s.fs) + 1 else s.E[j - 1].luz(w); m_ = est(i) * (1 - u) + est(i + 1) * u; aj = lambda z: cv2.resize(z, (o.shape[1], o.shape[0]), interpolation=cv2.INTER_LINEAR); q = aj(m_) + (o - aj(lo0)) * (1 - H_) + (q - aj(lo1)) * H_
        h_, w_ = o.shape[:2]; y, x = np.ogrid[:h_, :w_]; B = max(6, w_ * .02); a = np.clip(np.minimum(np.minimum(x + (X0 == 0) * B, w_ - 1 - x), np.minimum(y, h_ - 1 - y + (Y1 >= v.H) * B)) / B, 0, 1)[..., None].astype(np.float32); im[Y0:Y1, X0:X1] = o * (1 - a) + q.clip(0) * a
    def _trozo(s, i):
        if i not in s.cache:
            if len(s.cache) > 6: s.cache.pop(next(iter(s.cache)))
            s.cache[i] = Trozo(s.dk[i], guarda=True); s.cache[i].a = s.cache[i].alfa()
        return s.cache[i]
    def correa(s, w, im, v, K_, luz=None):
        """La correa (y su lengüeta) en el punto k de su recorrido; entre dos estados calculados se mueve con el flujo de la imagen."""
        if not s.K: return
        j = int(np.searchsorted(s.K, K_)); j = min(len(s.K) - 1, max(0, j)); i = max(0, j - 1); u = 0. if s.K[j] - s.K[i] < 1e-6 else (K_ - s.K[i]) / (s.K[j] - s.K[i]); u = float(min(1., max(0., u)))
        def lienzo(n): t = s._trozo(n); return encajar(np.dstack([t.luz(w), t.a]), t, v)
        if u < .03 or u > .97 or i == j: q, r = lienzo(i if u < .5 else j)
        else:
            (qa, ra), (qb, rb) = lienzo(i), lienzo(j); r = (min(ra[0], rb[0]), min(ra[1], rb[1]), max(ra[2], rb[2]), max(ra[3], rb[3])); n = lambda z, r_: cv2.copyMakeBorder(z, r_[1] - r[1], r[3] - r_[3], r_[0] - r[0], r[2] - r_[2], cv2.BORDER_CONSTANT, value=0) if z.ndim == 2 else np.dstack([cv2.copyMakeBorder(z[..., c], r_[1] - r[1], r[3] - r_[3], r_[0] - r[0], r[2] - r_[2], cv2.BORDER_CONSTANT, value=0) for c in range(z.shape[2])]); qa, qb = n(qa, ra), n(qb, rb)
            if (i, j) not in s.flu:
                g = lambda z: (np.clip(z[..., 3] * .45 + .55 * np.clip(z[..., :3].mean(2) / (np.percentile(z[..., :3].mean(2)[z[..., 3] > .5], 97) + 1e-6), 0, 1), 0, 1) * 255).astype(np.uint8); D_ = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); s.flu.clear(); s.flu[i, j] = (D_.calc(g(qa), g(qb), None), D_.calc(g(qb), g(qa), None))
            fa, fb = s.flu[i, j]; yy, xx = np.mgrid[0:qa.shape[0], 0:qa.shape[1]].astype(np.float32); A_ = cv2.remap(qa, xx - u * fa[..., 0], yy - u * fa[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); B_ = cv2.remap(qb, xx - (1 - u) * fb[..., 0], yy - (1 - u) * fb[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); q = A_ * (1 - u) + B_ * u; mm = np.clip((cv2.GaussianBlur(np.abs(A_[..., 3] - B_[..., 3]), (0, 0), 2.) - .10) / .15, 0, 1)[..., None]; q = q * (1 - mm) + (qa if u < .5 else qb) * mm          # donde el flujo no casa, el estado más cercano (nada de transparencias)
        X0, Y0, X1, Y1 = r; al = np.clip(q[..., 3:], 0, 1); im[Y0:Y1, X0:X1] = im[Y0:Y1, X0:X1] * (1 - al) + q[..., :3].clip(0) * (1. if luz is None else luz[Y0:Y1, X0:X1])
_AS = []
def atras():
    if not _AS: _AS.append(Asiento())
    return _AS[0]


_CR = {}
def cristales(v):
    """Qué trozos de la vista «dentro» son cristal (luneta y ventanilla; máscara de blender/atras.py ventana) y cuánta luz roja de los pilotos hay detrás."""
    if v.W not in _CR:
        m = np.load(os.path.join(DV, 'dentro', 'ventana.npy')).astype(np.float32).reshape(v.H, v.W); m[int(v.H * .4):] = 0; p = v.G['piloto'][..., 0].astype(np.float32) * m; s_ = v.W * .03; p = cv2.GaussianBlur(p, (0, 0), s_) / np.maximum(cv2.GaussianBlur(m, (0, 0), s_), .05); _CR[v.W] = (m[..., None], p)
    return _CR[v.W]


_VD = {}
def vin_dentro(v, p, ry):
    if v.W not in _VD: y, x = np.mgrid[0:v.H, 0:v.W].astype(np.float32); _VD[v.W] = np.clip(np.hypot((x / v.W - .53) / .50, (y / v.H - .52) / .56), 0, 1.5)[..., None] ** 2
    return 1 - _VD[v.W] * .46 * p * (1 - .7 * min(1, ry))


COJIN = float(os.environ.get('COJIN', 1.35)); CORREA_LUZ = .6; _CO = {}
def luz_cojin(v, p, ry):
    """El cojín es lo que hay que ver (liso, hundido, con el cinturón encima): un poco más de luz ahí, sin borde que se note."""
    if v.W not in _CO: y, x = np.mgrid[0:v.H, 0:v.W].astype(np.float32); r = np.hypot((x / v.W - .49) / .52, (y / v.H - .84) / .235); m = np.clip(1.25 - r, 0, 1); _CO[v.W] = (m * m * (3 - 2 * m))[..., None]
    return 1 + _CO[v.W] * COJIN * p * (1 - .75 * min(1, ry))


# ---------------------------------------------------------------- LUCÍA: en qué fotogramas sale y con qué dibujo (todos en out/lucia, de blender/lucia.py + tinta.py)
LU = os.path.join(RAIZ, 'out', 'lucia'); R_ = [round(t * FPS) for t in RAYOS]; GOL = D.get('golpes') or [N, N, N]; _DI = {}; _RF = {}
def ss_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def dibujo(n):
    if n not in _DI:
        while len(_DI) > 4: _DI.pop(next(iter(_DI)))
        _DI[n] = tinta.Dibujo(os.path.join(LU, n))
    return _DI[n]
ESTADOS = sorted(int(n) for n in (os.listdir(os.path.join(LU, 'espejo')) if os.path.isdir(os.path.join(LU, 'espejo')) else []) if n.isdigit() and os.path.exists(os.path.join(LU, 'espejo', n, 'dibujo.npz')))
def en_espejo(f):
    """Sentada detrás: (dibujo, punto k del cinturón que lleva en la mano) o nada."""
    j = f - R_[0]
    if j in (0, 1): return 'r_a', 0.                        # primer golpe del relámpago: hay alguien, con la cabeza baja
    if 3 <= j <= 5: return 'r_b', 0.                        # segundo: te está mirando. Y a oscuras otra vez, nadie
    j = f - R_[1]
    if 3 <= j <= 6: return 'r_c', D['cinta'][R_[1] + 3]
    e = [n for n in ESTADOS if n <= f]; return (f'espejo/{e[-1]:05d}', D['cinta'][min(e[-1], N - 1)]) if e and en('portal', f) > .005 else None
def en_vivo(f):
    """Vista con tus propios ojos: los dedos detrás del asiento de al lado y la cara del final."""
    if 1003 <= f <= 1026: return ['d0', 'd1', 'd2', 'd3', 'd4', 'd0'][min(5, max(0, (f - 1008) // 2))], 1.7
    a, b, c = GOL
    if f < a - 10: return None
    return ('f0' if f < a + 3 else 'f1' if f < b else 'f2' if f < b + 3 else 'f3' if f < c else ['f4', 'f5', 'f6', 'f7', 'f8', 'f6', 'f8', 'f7'][min(7, (f - c) // 2)]), 1.12
def pintada(f):
    """Su dibujo con la luz de este fotograma; en la cara del final, de la barbilla para abajo, oscuridad."""
    q = en_vivo(f)
    if q is None or not os.path.exists(os.path.join(LU, q[0], 'dibujo.npz')): return None
    t = dibujo(q[0]); L = t.pintar(luces(f), tela=(.10, .12, .17) if 'dist' in t.c else (.40, .50, .68)); L[..., :3] *= q[1]          # en el final, el camisón casi negro: solo la cara
    if 'dist' in t.c: B = base(t.c['guin'], t.c['cab'], 0); d = base(t.c['g'], t.c['c'], 0)[2]; k = t.H / 2 / math.tan(rad(t.c['fov']) / 2); R = .118 / t.c['dist'] * k; y = (np.arange(t.h) + t.y1 - (t.H / 2 - d @ B[1] / (d @ B[2]) * k)) / R; m = np.clip((y - .95) / .95, 0, 1); L[..., :3] *= (1 - .93 * m * m * (3 - 2 * m))[:, None, None].astype(np.float32)
    return t, L
def capa_viva(t, L, B, fov):                                # dibujo calculado desde tus ojos → este fotograma
    Bc = base(t.c['guin'], t.c['cab'], 0); k = t.H / 2 / math.tan(rad(t.c['fov']) / 2); d = rayos(B, fov); z = d @ Bc[2]; mx = np.where(z > .05, t.W / 2 + (d @ Bc[0]) / z * k - .5 - t.x0, -1e4); my = np.where(z > .05, t.H / 2 - (d @ Bc[1]) / z * k - .5 - t.y1, -1e4); return cv2.remap(L, ampliar(mx), ampliar(my), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
def figura(f, B, fov):
    """El primer segundo: de pie en mitad de la carretera, con los faros encima. RGB (luz de imagen) y alfa."""
    n = 'p0' if f < 4 else 'p1'; t = dibujo(n)
    if n not in _RF: L = t.pintar(dict(pantalla=np.zeros(3), cuadro=np.zeros(3), fuera=np.array([1., 1.02, 1.06]), cielo=np.zeros(3), piloto=np.zeros(3)), tela=None); L[..., :3] /= np.percentile(L[..., :3][t.a > .5], 97); _RF[n] = L
    L = _RF[n]; di = 7.4 - .533 * f; Bc = base(t.c['guin'], t.c['cab'], 0); lo = np.array(t.c['loc']); k = t.H / 2 / math.tan(rad(t.c['fov']) / 2); d = rayos(B, fov); s = np.where(d[..., 1] < -.05, (-di - OJO[1]) / np.minimum(d[..., 1], -.05), np.nan); X, Z = OJO[0] + d[..., 0] * s, OJO[2] + d[..., 2] * s
    def toma(z_): P = np.stack([-.355 - (X - .30), np.full(X.shape, 1.0), z_ - .41], -1) - lo; w_ = P @ Bc[2]; return cv2.remap(L, ampliar(np.nan_to_num(t.W / 2 + P @ Bc[0] / w_ * k - .5 - t.x0, nan=-1e4)), ampliar(np.nan_to_num(t.H / 2 - P @ Bc[1] / w_ * k - .5 - t.y1, nan=-1e4)), cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT)
    q = toma(Z); r = cv2.GaussianBlur(toma(-Z), (0, 0), sigmaX=2.5, sigmaY=9) * (ampliar(np.nan_to_num(Z, nan=1.)) < 0)[..., None]; q[..., :3] += r[..., :3] * .16; return cv2.GaussianBlur(q, (0, 0), .9)
def cara_cristal(alto):
    """Su cara sola, gris fría, para los reflejos (pantalla y parabrisas): lo negro del pelo no se refleja."""
    if alto not in _RF: t = dibujo('retrato'); L = t.pintar(dict(pantalla=np.array([.8, 1.0, 1.25]), cuadro=np.zeros(3), fuera=np.array([.3, .36, .45]), cielo=np.zeros(3), piloto=np.zeros(3)))[..., :3]; L = L[int(t.h * .04):int(t.h * .64), int(t.w * .20):int(t.w * .82)]; L = L / np.percentile(L, 97); h, w = L.shape[:2]; L = cv2.resize(L, (int(w * alto / h), alto), interpolation=cv2.INTER_AREA if alto < h else cv2.INTER_CUBIC); y, x = np.mgrid[-1:1:L.shape[0] * 1j, -1:1:L.shape[1] * 1j]; _RF[alto] = (L * np.clip((1.05 - np.hypot(x, y)) / .45, 0, 1)[..., None]).astype(np.float32).clip(0, 1.6)
    return _RF[alto]
def _sube(f, a, b, c, d): return suave((f - a) / max(1, b - a)) * (1 - suave((f - c) / max(1, d - c)))
def en_pantalla(ui, f):
    """En el cristal de la pantalla del coche, entre pitido y pitido, hay una cara reflejada."""
    for a, b, c, d, cx, cy, al, k in ((698, 716, 740, 748, 850, 690, 800, .115), (1512, 1522, 1546, 1552, 740, 640, 1080, .125)):
        r = _sube(f, a, b, c, d) * k * (1 - .75 * en('pulso', f))
        if r > .001: q = cara_cristal(al); ui = ui.copy(); h, w = q.shape[:2]; y0, x0 = cy - h // 2, cx - w // 2; H0, W0 = ui.shape[:2]; a0, b0, a1, b1 = max(0, y0), max(0, x0), min(H0, y0 + h), min(W0, x0 + w); ui[a0:a1, b0:b1] += q[a0 - y0:a1 - y0, b0 - x0:b1 - x0] * r
    return ui
def en_parabrisas(f, B, fov):
    """«Solo la lluvia…»: su cara en el cristal, detrás de las gotas."""
    r = _sube(f, 1274, 1292, 1300, 1310) * .20
    if r < .001: return None
    q = cara_cristal(900); h, w = q.shape[:2]; Bc = base(-3.5, 5.2, 0); k = h / .36; d = rayos(B, fov); z = d @ Bc[2]; return cv2.remap(q, ampliar(w / 2 + (d @ Bc[0]) / z * k), ampliar(h / 2 - (d @ Bc[1]) / z * k), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * r


def dentro_img(f, w):
    v = vista('dentro'); win, lum = cristales(v); gan = 1.45 + .90 * suave(en('portal', f) * 1.15); wv, w = w, {k: (z * (gan if k != 'cielo' or w['rayo'] < .01 else 1.) if isinstance(z, np.ndarray) else z) for k, z in w.items()}; w['fuera'] = w['fuera'] - w['rayo'] * np.array([44., 55., 74.]) * (gan - 1); im = v.mezcla(w, (0, 0, v.W, v.H)); H_, K_ = en('hund', f), en('cinta', f); ella = en_espejo(f)
    if ella and not os.path.exists(os.path.join(LU, ella[0], 'dibujo.npz')): ella = None
    if ella: K_ = ella[1]
    atras().pintar(f, w, im, v, H_, K_, bool(ella))
    im *= vin_dentro(v, en('portal', f), w['rayo']) * (luz_cojin(v, en('portal', f), w['rayo']) if not ella else 1.)
    a, b = LUN.img(f / FPS); a, b = (cv2.resize(z, (v.W, v.H), interpolation=cv2.INTER_LINEAR) for z in (a, b)); g = np.clip(lum, 0, 1); luz = g ** 1.15 * (.86 - .60 * a) + b * (.12 + g) * 1.25                          # la luneta: lluvia roja por los pilotos
    im = im * (1 - win) + win * (luz[..., None] * np.array([.55, .030, .018], np.float32) * (wv['piloto'][0] / 5.2) + np.array([.0016, .0022, .0034], np.float32) * (1 - .5 * a + b)[..., None])
    if w['rayo'] > .01: im += win * (.38 - .26 * a + .8 * b)[..., None] * np.array([1.25, 1.55, 2.1], np.float32) * w['rayo']          # el relámpago, detrás de las gotas
    atras().correa(w, im, v, K_, 1 + (luz_cojin(v, en('portal', f), w['rayo']) - 1) * CORREA_LUZ)
    if ella:
        t = dibujo(ella[0]); ry = min(1., float(w['rayo'])); L = t.pintar({k: z * (1 - .72 * ry) if k in ('pantalla', 'cuadro', 'piloto') else z for k, z in w.items()}, tela=tuple(np.array([.40, .50, .68]) * (1 - ry) + np.array([.74, .80, .92]) * ry)); L[..., :3] *= 1 + (.38 if ella[0][0] == 'e' else 0.) * (1 - ry) * (1 - en('verde', f)); L = cv2.copyMakeBorder(L, 0, max(0, t.H - t.y1 - t.h), 0, 0, cv2.BORDER_REPLICATE)          # hasta el borde de abajo
        L, (X0, Y0, X1, Y1) = encajar(L, SimpleNamespace(w=t.w, h=L.shape[0], sitio=t.sitio), v); a = np.clip(L[..., 3:], 0, 1); im[Y0:Y1, X0:X1] = im[Y0:Y1, X0:X1] * (1 - a) + L[..., :3].clip(0) * vin_dentro(v, en('portal', f), w['rayo'])[Y0:Y1, X0:X1]
    return im


CEN_ESP = np.array([.0025, -.4121, 1.2798]) - OJO
P_SCR = np.array([(.0574, -.7619, .9639), (-.0968, -.7493, .9606), (-.0877, -.6862, .7797), (.0665, -.6989, .7830)]) - OJO
P_CUA = np.array([(.5464, -.9019, 1.0864), (.2131, -.9166, 1.0777), (.2223, -.8065, .7626), (.5557, -.7918, .7713)]) - OJO
_n = np.array([0, .72, -.69]) / math.hypot(.72, .69); _a2 = np.cross(_n, [1., 0, 0]); _cl = np.array([-.005, -.4125, 1.3245]) + _n * .0016; P_LEN = np.array([_cl + np.array([sx * .0154, 0, 0]) + _a2 * sy * .0098 for sx, sy in ((1, -1), (-1, -1), (-1, 1), (1, 1))]) - OJO
VOL_C = np.array([.3857, -.5579, .8429]) - OJO; VOL_N = np.array([0, .9643, .2648])


def pegar(B, fov, esq, im):                                 # textura en perspectiva
    k = H / 2 / math.tan(rad(fov) / 2); z = esq @ B[2]
    if (z < .05).any(): return None
    p = np.stack([W / 2 + (esq @ B[0]) / z * k, H / 2 - (esq @ B[1]) / z * k], 1)
    if p[:, 0].max() < 0 or p[:, 0].min() > W or p[:, 1].max() < 0 or p[:, 1].min() > H: return None
    h, w = im.shape[:2]; e = np.linalg.norm(p[1] - p[0]) / w
    while e < .55 and min(im.shape[:2]) > 60: im = cv2.pyrDown(im); e *= 2
    h, w = im.shape[:2]; M = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(p)); return cv2.warpPerspective(im, M, (W, H), flags=cv2.INTER_LINEAR)


ESPERA = [None]                                            # con --trozos: out/cajas.json, para esperar a los fotogramas de carretera que aún se están calculando
def carretera(f):
    a = os.path.join(DC, f'{f:05d}.png')
    while ESPERA[0] and ESPERA[0][f] and not os.path.exists(a): time.sleep(1)
    im = cv2.imread(a) if os.path.exists(a) else None
    if im is None: return None
    x = im[..., ::-1].astype(np.float32) / 255; return cv2.resize(2e-3 * np.exp(x * math.log(2.5e5)) - 2e-3, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 400)


def estela(im, dx, dy):
    L = math.hypot(dx, dy)
    if L < 2: return im
    n = int(math.ceil(L / 2)) + 1; k = np.zeros(((2 * n + 1) * 8, (2 * n + 1) * 8), np.uint8); m = (n + .5) * 8; cv2.line(k, (int(m - dx * 4), int(m - dy * 4)), (int(m + dx * 4), int(m + dy * 4)), 255, 8, cv2.LINE_AA); k = cv2.resize(k.astype(np.float32), (2 * n + 1, 2 * n + 1), interpolation=cv2.INTER_AREA)
    return cv2.filter2D(im, -1, k / k.sum(), borderType=cv2.BORDER_REPLICATE)


def componer(f):
    """Un fotograma en luz lineal."""
    w = luces(f); g, c, r, fov, p = (en(k, f) for k in ('guin', 'cab', 'alab', 'fov', 'portal'))
    ce = CEN_ESP / np.linalg.norm(CEN_ESP); ge, cc = math.degrees(math.atan2(-ce[0], -ce[1])), math.degrees(math.asin(ce[2]))
    if p > 0: q = suave(p); g, c, r, fov = g + (ge - g) * q, c + (cc - c) * q, r * (1 - q), math.exp(math.log(fov) + (math.log(FOV_P) - math.log(fov)) * p)
    if f >= GOL[2]: j = f - GOL[2]; z_ = np.random.default_rng(900 + f).uniform(-1, 1, 3); g, c, r, fov = g + 1.1 * z_[0], c + .9 * z_[1], r + 1.8 * z_[2], fov - 5.5 * suave(j / 14)          # el grito: tiembla y se te echa encima
    v0 = abs(en('guin', f + .5) - en('guin', f)) + abs(en('cab', f + .5) - en('cab', f)); K = int(np.clip(math.ceil(v0 / fov * H / 8), 1, 9)) if p < .02 else 1      # subfotogramas si la cabeza gira deprisa
    HOLGURA[0] = 0 if K == 1 else 110; im = np.zeros((H, W, 3), np.float32); out_a = np.zeros((H, W), np.float32); me = np.zeros((H, W), np.float32); ms = np.zeros_like(me); mc = np.zeros_like(me); vol = np.zeros((H, W, 4), np.float32); sc = np.zeros_like(im); chica = None
    ui = PT.central(en('pulso', f), en('rojo', f), en('verde', f), en('barras', f), round(en('radio', f)), en('aviso', f)); cu = PT.cuadro(en('pulso', f), en('rojo', f)); ui = en_pantalla(ui, f); viva = pintada(f); ap = en('apagon', f)
    for k in range(K):
        u = f + (k + .5) / K * .5 if K > 1 else f; gg, ccab, rr = (g, c, r) if K == 1 else (en('guin', u), en('cab', u), en('alab', u)); B = base(gg, ccab, rr); d = rayos(B, fov)
        usa = [n for n, ok in (('general', gg < 104), ('lado', gg > 52), ('pantalla', fov < 52 and abs(gg - 29.3) < 14 and p < .02), ('retrovisor', fov < 52 and abs(gg - ge) < 12)) if ok]
        capa = np.zeros((H, W, 7), np.float32); peso = np.zeros((H, W), np.float32)
        for n in usa:
            v = vista(n); mx, my = v.mapa(d); rc = v.recorte(mx, my)
            if rc is None: continue
            mx, my = ampliar(np.nan_to_num(mx, nan=-1e4)), ampliar(np.nan_to_num(my, nan=-1e4)); col = pasar(v.mezcla(w, rc), mx, my, rc); m = pasar(np.dstack([v.M[z][rc[1]:rc[3], rc[0]:rc[2]] for z in ('alfa', 'm_espejo', 'm_pantalla', 'm_cuadro')]), mx, my, rc)
            bo = np.minimum(np.minimum(mx, v.W - 1 - mx), np.minimum(my, v.H - 1 - my)); ff = max(6., v.W * .03); a = np.clip(bo / ff, 0, 1) if n != 'general' else (np.clip(bo / 2 + 1, 0, 1)); a = a * a * (3 - 2 * a); capa = capa * (1 - a[..., None]) + np.dstack([col, m]) * a[..., None]
        im += capa[..., :3] / K; out_a += capa[..., 3] / K; me += capa[..., 4] / K; ms += capa[..., 5] / K; mc += capa[..., 6] / K
        if viva: q = capa_viva(*viva, B, fov); q[..., 3:] = np.clip(q[..., 3:], 0, 1); chica = q / K if chica is None else chica + q / K
        if p < .985:                                        # el testigo del techo: cristal negro con su dibujo
            q = pegar(B, fov, P_LEN, PT.testigo(en('pulso', f), en('rojo', f)))
            if q is not None: im = im * (1 - q[..., 3:] / K) + q[..., :3] * 1.5 / K
        if p < .5:
            for esq, tex, mk, br in ((P_SCR, ui, 5, 1.25), (P_CUA, cu, 6, .95)):
                q = pegar(B, fov, esq, tex)
                if q is not None: sc += q * capa[..., mk:mk + 1] * br * ap / K
            # el volante, que gira en su plano
            v = vista('volante'); de = rad(-en('volante', u)); n_ = VOL_N; Kx = np.array([[0, -n_[2], n_[1]], [n_[2], 0, -n_[0]], [-n_[1], n_[0], 0]]); R = np.eye(3) + math.sin(-de) * Kx + (1 - math.cos(de)) * Kx @ Kx; Mh = R + np.outer(VOL_C - R @ VOL_C, n_) / (n_ @ VOL_C)
            mx, my = v.mapa(d @ Mh.T); rc = v.recorte(mx, my)
            if rc is not None:
                mx, my = ampliar(np.nan_to_num(mx, nan=-1e4)), ampliar(np.nan_to_num(my, nan=-1e4)); q = np.dstack([v.mezcla(w, rc), v.M['alfa'][rc[1]:rc[3], rc[0]:rc[2]]]); vol += pasar(q, mx, my, rc, borde=cv2.BORDER_CONSTANT) / K
    B = base(g, c, r); im += sc
    if me.max() > .02:                                      # el cristal del retrovisor
        d = rayos(B, fov); Be = base(ge, cc, 0); z = d @ Be[2]; qx, qy = (d @ Be[0]) / z, (d @ Be[1]) / z; tx, ty = dentro_mapa(f, qx, qy, p); v = vista('dentro'); D_ = dentro_img(f, w)
        mx, my = ampliar(v.W / 2 - tx * v.k - .5), ampliar(v.H / 2 - ty * v.k - .5); q = cv2.remap(D_, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); ref = .84 + .16 * p; m_ = me[..., None] if p < .97 else np.maximum(me[..., None], (p - .97) / .03); im = im * (1 - m_) + q.clip(0) * m_ * ref
    ext = carretera(f) if out_a.min() < .98 and p < .985 else None
    desen = 0.
    if ext is not None:
        ex = .235 * np.array([.96, 1.0, 1.06], np.float32); ext = ext * ex
        if f <= 10: q = figura(f, B, fov); a_ = np.clip(q[..., 3:], 0, 1); ext = ext * (1 - a_) + q[..., :3].clip(0) * 1.05
        q = en_parabrisas(f, B, fov); ext = ext if q is None else ext + q; im += ext * (1 - np.clip(out_a, 0, 1))[..., None]
    foc = en('foco', f)
    if vol[..., 3].max() > .01: im = im * (1 - vol[..., 3:]) + vol[..., :3]
    if chica is not None:
        if f >= GOL[0]:                                     # los golpes de luz son para ella: el coche se va quedando atrás, más oscuro y desenfocado cuanto más cerca está
            n_ = 0 if f < GOL[1] else 1 if f < GOL[2] else 2; o_, s_ = (.62, .40, .24)[n_], (2.6, 5., 11.)[n_]; im = (cv2.GaussianBlur(im, (0, 0), s_) if s_ else im) * o_ * (1 - .85 * ss_(880, 1480, np.arange(H)))[:, None, None].astype(np.float32)
        im = im * (1 - chica[..., 3:]) + chica[..., :3].clip(0)
    if K > 1:                                               # la estela, seguida: rellena el hueco entre un paso y el siguiente
        q = H / 2 / math.tan(rad(fov) / 2) / K; im = estela(im, -rad(en('guin', f + .5) - en('guin', f)) * math.cos(rad(c)) * q, rad(en('cab', f + .5) - en('cab', f)) * q)
    return im, dict(alfa=out_a, vol=vol[..., 3], fov=fov, p=p)


# ---------------------------------------------------------------- acabado: florecido, desenfoque de sueño, párpados, tono, viñeta y grano
def acabado(im, f, info):
    t = f / FPS; b = en('borroso', f)
    if b > .01: s = 26 * b; q = cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); im = cv2.resize(cv2.GaussianBlur(q, (0, 0), s / 4 + .3), (W, H), interpolation=cv2.INTER_CUBIC).clip(0) * min(1, b * 3) + im * (1 - min(1, b * 3))
    q = cv2.resize(np.minimum(im, 14), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); fl = cv2.GaussianBlur(q, (0, 0), 3) * .5 + cv2.GaussianBlur(q, (0, 0), 11) * .32 + cv2.GaussianBlur(cv2.resize(q, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 11).repeat(4, 0).repeat(4, 1)[:q.shape[0], :q.shape[1]] * .18 if q.shape[0] % 4 == 0 else cv2.GaussianBlur(q, (0, 0), 11)
    im = im * .90 + cv2.resize(fl, (W, H), interpolation=cv2.INTER_LINEAR) * .16
    L = im @ np.array([.25, .60, .15], np.float32); im = L[..., None] + (im - L[..., None]) * 1.02; im = im * np.array([.985, 1.0, 1.03], np.float32) + np.array([.0004, .0007, .0011], np.float32)
    yy, xx = _vin(); im = im * xx[..., None]
    a_, b_, c_, d_, e_ = 2.51, .03, 2.43, .59, .14; y = np.clip(im * (a_ * im + b_) / (im * (c_ * im + d_) + e_), 0, 1) ** (1 / 2.2)
    pa = en('parp', f)
    if pa < .995:                                           # párpados: dos arcos de sombra roja muy oscura
        ap = pa * 1.25; x = (np.arange(W) - W / 2) / (W / 2); curva = 1 - .34 * x ** 2; Y = np.abs((np.arange(H)[:, None] - H * .50) / (H / 2)); lim = ap * curva[None]; m = np.clip((lim - Y) / (.10 + .12 * pa) + .5, 0, 1); m = m * m * (3 - 2 * m); y = y * m[..., None] + (1 - m[..., None]) * np.array([.030, .006, .005], np.float32)
    r = np.random.default_rng(1000 + f); gr = cv2.GaussianBlur(r.standard_normal((H // 2 + 1, W // 2 + 1)).astype(np.float32), (0, 0), .7); gr = cv2.resize(gr, (W, H), interpolation=cv2.INTER_LINEAR) * 1.5 + r.standard_normal((H, W)).astype(np.float32) * .55
    lu = y.mean(2); return np.clip(y + (gr * (.010 + .012 * np.sqrt(np.clip(lu, 0, 1)) * (1 - lu)))[..., None], 0, 1)


_VI = []
def _vin():
    if not _VI: y, x = np.mgrid[0:H, 0:W].astype(np.float32); q = np.hypot((x - W / 2) / (W * .78), (y - H / 2) / (H * .66)); _VI.append((None, 1 - .42 * np.clip(q, 0, 1.4) ** 2.4))
    return _VI[0]


def foto(f):
    im, info = componer(f); return (acabado(im, f, info)[..., ::-1] * 255 + .5).astype(np.uint8)


def caja(f):
    """Recuadro (0…1, desde arriba a la izquierda) donde se ve la carretera por los cristales en este fotograma: fuera de él no hace falta calcularla."""
    ce = CEN_ESP / np.linalg.norm(CEN_ESP); ge, cc = math.degrees(math.atan2(-ce[0], -ce[1])), math.degrees(math.asin(ce[2])); r_ = None
    for u in (f, f + .25, f + .5):
        g, c, r, fov, p = (en(k, u) for k in ('guin', 'cab', 'alab', 'fov', 'portal'))
        if p > 0: q = suave(p); g, c, r, fov = g + (ge - g) * q, c + (cc - c) * q, r * (1 - q), math.exp(math.log(fov) + (math.log(FOV_P) - math.log(fov)) * p)
        d = rayos(base(g, c, r), fov)[::2, ::2]; a = np.zeros(d.shape[:2], np.float32)
        def mira(v, dd, m='alfa'):
            mx, my = v.mapa(dd); ok = np.isfinite(mx) & (mx >= 0) & (mx < v.W) & (my >= 0) & (my < v.H); o = np.full(mx.shape, -1., np.float32); o[ok] = v.M[m][my[ok].astype(int), mx[ok].astype(int)]; return o
        for n in ('general', 'lado'):
            if (n == 'general' and g < 104) or (n == 'lado' and g > 52): q = mira(vista(n), d); a = np.where(q >= 0, q, a)
        if p < .5:
            de = rad(-en('volante', u)); n_ = VOL_N; Kx = np.array([[0, -n_[2], n_[1]], [n_[2], 0, -n_[0]], [-n_[1], n_[0], 0]]); R = np.eye(3) + math.sin(-de) * Kx + (1 - math.cos(de)) * Kx @ Kx; Mh = R + np.outer(VOL_C - R @ VOL_C, n_) / (n_ @ VOL_C); q = mira(vista('volante'), d @ Mh.T); a = np.maximum(a, q)
        y, x = np.nonzero(a < .97)
        if len(x) > 3: h, w = a.shape; b = [x.min() / (w - 1), y.min() / (h - 1), x.max() / (w - 1), y.max() / (h - 1)]; r_ = b if r_ is None else [min(r_[0], b[0]), min(r_[1], b[1]), max(r_[2], b[2]), max(r_[3], b[3])]
    if r_ is None: return None
    m = .022 + .03 * en('foco', f); return [round(max(0., r_[0] - m * 1.6), 4), round(max(0., r_[1] - m), 4), round(min(1., r_[2] + m * 1.6), 4), round(min(1., r_[3] + m), 4)]


def tramo(dest, i0, i1):
    """Del fotograma i0 al i1−1 → un trozo de vídeo casi sin pérdida (los subtítulos y el sonido se ponen al final, en entrega.py)."""
    ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '9', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-threads', '1', dest + '.tmp.mp4'], stdin=subprocess.PIPE)
    for f in range(i0, i1): ff.stdin.write(foto(f).tobytes())
    ff.stdin.close()
    if ff.wait() == 0: os.replace(dest + '.tmp.mp4', dest)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--cajas':                                   # out/cajas.json para web/ (dónde se ve la carretera)
        q = [caja(f) if D['fuera'][f] else None for f in range(N)]; json.dump(q, open(os.path.join(RAIZ, 'out', 'cajas.json'), 'w')); v = [x for x in q if x]; print(len(v), 'con carretera de', sum(D['fuera']), '· parte media de la imagen:', round(sum((x[2] - x[0]) * (x[3] - x[1]) for x in v) / len(v), 3))
    if a[0] == '--trozos':                                  # --trozos [ini fin]: coge el siguiente trozo libre de 30 fotogramas hasta acabar (se lanzan varios a la vez)
        ESPERA[0] = json.load(open(os.path.join(RAIZ, 'out', 'cajas.json'))); d = os.path.join(RAIZ, 'out', 'trozos'); os.makedirs(d, exist_ok=True); FC = int(round(D['corte'] * FPS)); i0, i1 = (int(a[1]), int(a[2])) if len(a) > 2 else (0, FC)
        for i in range(i0 - i0 % 30, i1, 30):
            n = os.path.join(d, f'{i:05d}.mp4'); c = n + '.mio'
            if os.path.exists(n): continue
            try: os.close(os.open(c, os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
            t0 = time.time(); tramo(n, i, min(i + 30, FC)); os.remove(c); print(f'TROZO {i} {time.time() - t0:.0f} s', flush=True)
    if a[0] == '--fotos':
        d = os.path.join(RAIZ, 'out', 'fotos'); os.makedirs(d, exist_ok=True)
        for t in a[1:]:
            t0 = time.time(); f = int(round(float(t) * FPS)); cv2.imwrite(os.path.join(d, f'{f:05d}.jpg'), foto(f), [1, 93]); print(t, f, f'{time.time() - t0:.1f} s', flush=True)
