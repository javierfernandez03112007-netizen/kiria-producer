"""Revelado: de la imagen «en crudo» (logaritmo, engine/blender/plato.py) a la final. Resplandor, niebla por distancia,
destello de cine, mapeo tonal (AgX), viñeta y grano. Todo con numpy y OpenCV.
   python3 engine/revelado.py crudo.png salida.jpg [ancho alto]"""
import ctypes, subprocess, sys, os, numpy as np, cv2


def _compila():
    """engine/revelado.c (una vez por versión); sin compilador se sigue con numpy, que da lo mismo y tarda diez veces más."""
    c = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'revelado.c'); so = '/tmp/revelado_%d.so' % int(os.path.getmtime(c))
    try:
        if not os.path.exists(so): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so + '.%d' % os.getpid(), c, '-lmvec', '-lm'], check=True, capture_output=True); os.replace(so + '.%d' % os.getpid(), so)
        return ctypes.CDLL(so)
    except (OSError, subprocess.CalledProcessError): return None


_C = _compila(); _p = lambda a: a.ctypes.data_as(ctypes.c_void_p)
def mayor(x, abs=False):
    """El mayor de los tres canales de cada píxel (de |x| si abs)."""
    if _C is None: return (np.abs(x) if abs else x).max(-1)
    x = np.ascontiguousarray(x, np.float32); y = np.empty(x.shape[:-1], np.float32); _C.mayor(_p(x), ctypes.c_long(y.size), int(abs), _p(y)); return y


def abre(ruta):
    a = cv2.imread(ruta, cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32) / 65535; n = cv2.imread(ruta[:-4] + '_n.png', cv2.IMREAD_UNCHANGED); return lineal(a), (None if n is None else n.astype(np.float32) / 65535)


def lineal(a): return np.maximum(np.exp2(a * 16 - 8) - 1 / 256, 0).astype(np.float32)


_I = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]], np.float32)
_O = np.array([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]], np.float32)


def agx(x, expo=0., contraste=1.12, sat=1.18):
    """Mapeo tonal AgX (los brillos se van a blanco sin quemarse de golpe); devuelve sRGB 0–1."""
    if _C is not None: x = np.ascontiguousarray(x, np.float32); y = np.empty_like(x); f = ctypes.c_float; _C.agx(_p(x), ctypes.c_long(x.size // 3), f(2 ** expo), _p(_I), _p(_O), f(contraste), f(sat), _p(y)); return y
    h = x.shape; v = np.maximum(x.reshape(-1, 3) * 2 ** expo, 1e-10) @ _I.T; v = np.clip((np.log2(v) + 12.47393) / 16.5, 0, 1); w = v * v; q = w * w
    v = 15.5 * q * w - 40.14 * q * v + 31.96 * q - 6.868 * w * v + .4298 * w + .1191 * v - .00232
    l = (v @ np.array([.2126, .7152, .0722], np.float32))[:, None]; v = np.maximum(v, 0) ** contraste; l = (v @ np.array([.2126, .7152, .0722], np.float32))[:, None]; v = l + sat * (v - l)
    return np.clip(v @ _O.T, 0, 1).reshape(h)


def resplandor(x, f=.10, umbral=1.0, R=(4, 12, 34, 90), escala=1.):
    """Halo de los brillos (como el objetivo de una cámara)."""
    l = mayor(x)[..., None]; b = x * np.clip((l - umbral) / np.maximum(l, 1e-6), 0, 1); b = np.minimum(b, 24); s = 0; h, w = x.shape[:2]
    for i, r in enumerate(R):
        r = r * escala; k = max(1, int(r / 4)); q = cv2.resize(b, (max(8, w // k), max(8, h // k)), interpolation=cv2.INTER_AREA) if k > 1 else b
        q = cv2.GaussianBlur(q, (0, 0), r / k); s = s + (cv2.resize(q, (w, h), interpolation=cv2.INTER_LINEAR) if k > 1 else q) * (1, .8, .6, .5)[i % 4]
    return x + f * s


def destello(x, f=.05, umbral=2.5, largo=.42, col=(1., .55, .22), escala=1.):
    """Raya horizontal de objetivo de cine (anamórfico) sobre las luces fuertes."""
    h, w = x.shape[:2]; l = mayor(x); b = np.clip(l - umbral, 0, 12); q = cv2.resize(b, (w // 4, h // 4), interpolation=cv2.INTER_AREA); r = 0
    n = max(3, int(12 * escala)) | 1; g = cv2.dilate(cv2.blur((q > .3).astype(np.float32), (1, n)), np.ones((n, n), np.uint8)); q = q * cv2.GaussianBlur(np.clip(1.5 - 1.6 * g, .05, 1), (0, 0), 3 * escala)      # una luz gorda haría una franja recta en vez de una raya fina
    for s, a in ((.04, 1.), (.12, .55), (largo, .35)): r = r + a * cv2.GaussianBlur(q, (0, 0), sigmaX=max(1, w / 4 * s), sigmaY=1.1 * escala)
    return x + f * cv2.resize(r, (w, h), interpolation=cv2.INTER_LINEAR)[..., None] * np.array(col, np.float32)


def niebla(x, n, col=(.010, .016, .032), f=1., cae=1.): return x * (1 - f * (n[..., None] ** cae) * .85) + np.array(col, np.float32) * f * n[..., None] ** cae


def vineta(x, f=.38):
    h, w = x.shape[:2]; X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); d = np.sqrt((X * .95) ** 2 + (Y * .82) ** 2); return x * (1 - f * np.clip((d - .55) / .75, 0, 1) ** 1.6)[..., None].astype(np.float32)


def grano(y, f=.018, semilla=0):
    h, w = y.shape[:2]; r = np.random.default_rng(semilla); g = r.normal(0, 1, (h // 2 + 1, w // 2 + 1)).astype(np.float32); g = cv2.resize(cv2.GaussianBlur(g, (0, 0), .6), (w, h), interpolation=cv2.INTER_CUBIC)
    l = y.mean(2, keepdims=True); return np.clip(y + f * g[..., None] * (1.15 - l), 0, 1)


def amplia(y, w, h, nitidez=.35):
    if y.shape[1] != w: y = cv2.resize(y, (w, h), interpolation=cv2.INTER_LANCZOS4)
    return np.clip(y + nitidez * (y - cv2.GaussianBlur(y, (0, 0), 1.3)), 0, 1)


def revela(ruta, w=None, h=None, expo=.6, sem=0, **k):
    x, n = abre(ruta); e = x.shape[1] / 1080
    if n is not None and k.get('niebla', 0): x = niebla(x, n, f=k['niebla'])
    x = destello(resplandor(x, k.get('halo', .10), escala=e), k.get('raya', .05), escala=e); y = agx(vineta(x), expo); y = amplia(y, w or x.shape[1], h or x.shape[0]); return grano(y, k.get('grano', .016), sem)


if __name__ == '__main__':
    a = sys.argv; w, h = (int(a[3]), int(a[4])) if len(a) > 4 else (None, None); cv2.imwrite(a[2], (revela(a[1], w, h) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 94])
