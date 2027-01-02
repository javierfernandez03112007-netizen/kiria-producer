"""Fotogramas intermedios EXACTOS para vídeos en 3D: se dibujan pocos (engine/blender/vectores.py) y aquí salen todos, con menos grano y con desenfoque de movimiento de verdad.
No es inteligencia artificial ni «adivinar»: cada píxel sabe dónde estaba y dónde estará porque lo dice la escena; solo hay que llevarlo a su sitio (engine/intermedios.c).
    S = Toma({f: ruta.pel, …});  S.foto(t)  → luz lineal RGB del instante t (en fotogramas, vale 12.25);  S.final(t, obturador=.5) → con desenfoque;  S.falta(a, b) → cuánto se equivoca entre dos dibujados"""
import ctypes, json, os, struct, subprocess, zlib
import cv2, numpy as np
from functools import lru_cache
from engine.revelado import mayor
_D = os.path.dirname(os.path.abspath(__file__)); _so = os.path.join('/tmp', 'intermedios_%d.so' % int(os.path.getmtime(_D + '/intermedios.c')))
if not os.path.exists(_so): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', _so + '.%d' % os.getpid(), _D + '/intermedios.c', '-lm'], check=True); os.replace(_so + '.%d' % os.getpid(), _so)
_C = ctypes.CDLL(_so); _p = lambda a: a.ctypes.data_as(ctypes.c_void_p)


def lee(ruta, solo=None):
    """.pel → (meta, {'c': (3,h,w), 'z': (h,w), 'v': (4,h,w)}) en 16 bits."""
    b = open(ruta, 'rb').read(); assert b[:4] == b'PEL1', ruta; n = struct.unpack_from('<I', b, 4)[0]; J = json.loads(b[8:8 + n]); i = 8 + n; R = {}
    for k, forma, tipo, l in J['capas']:
        if solo is None or k in solo:
            q = np.frombuffer(zlib.decompress(b[i:i + l]), np.uint8); m = q.size // 2; z = q[:m].astype(np.uint16) | (q[m:].astype(np.uint16) << 8); d = ((z >> 1) ^ (0 - (z & 1)).astype(np.uint16)).reshape(forma); R[k] = np.cumsum(d, -1, dtype=np.uint16).view(np.dtype(tipo))
        i += l
    return J['meta'], R


def lineal(a): return np.maximum(np.exp2(a * 16 - 8) - 1 / 256, 0).astype(np.float32)
def log(x): return np.clip((np.log2(np.maximum(x, 0) + 1 / 256) + 8) / 16, 0, 1).astype(np.float32)


def _luces(z, v, c):
    """Los materiales que suman luz (ojos, bombillas, resplandores) dan una distancia falsa, demasiado cerca. Donde hay luz fuerte, la distancia pasa a ser la de lo que tiene alrededor y se mueve igual."""
    h, w = z.shape; m = cv2.dilate((mayor(c) > .587).astype(np.uint8), np.ones((41, 41), np.uint8)); y, x = np.nonzero(m)          # .587 en logaritmo = 2,6 en luz lineal
    if not len(y): return z
    n = len(y); Zs = np.full((24, n), np.nan, np.float32); a, b = v[0][y, x], v[1][y, x]; tol = 1.2 + .06 * np.hypot(a, b)
    for i, (r, g) in enumerate((r, g) for r in (18, 32, 50) for g in range(8)):
        Y, X = np.clip(y + round(r * np.sin(g * np.pi / 4)), 0, h - 1), np.clip(x + round(r * np.cos(g * np.pi / 4)), 0, w - 1); Zs[i] = np.where(np.hypot(v[0][Y, X] - a, v[1][Y, X] - b) < tol, z[Y, X], np.nan)
    k = (~np.isnan(Zs)).sum(0); q = np.sort(Zs, 0)[np.maximum((k * .7).astype(int) - (k > 0), 0), np.arange(n)]; z = z.copy(); z[y, x] = np.where(k >= 4, np.fmax(z[y, x], q), z[y, x]); return z


def _sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def _cede(z, otro): return 1 - _sm(.03, .10, (z - otro) / np.maximum(otro, .05))          # 1 = está igual de cerca o más; 0 = el otro ve algo por delante


def _roza(v, z, h, lentes=None):
    """Movimiento de cada píxel D(u) = v1·u + v2·u² a partir de dónde estaba hace h fotogramas y dónde estará dentro de h. En los vuelos, lo que pasa rozando la cámara la cruza antes de h y su «después» sale disparado (o del revés):
    ahí se usa la ley exacta del que avanza recto, D(u) = r·x/(1−x) con x = a·u, sacando el avance de la cámara de los píxeles que sí son de fiar (sin esto, el cañón de matrículas del vídeo de la DGT salía hecho pelo)."""
    b, d = v[:2], v[2:]; V1, V2 = (d - b) / (2 * h), (d + b) / (2 * h * h)
    if not lentes: return np.concatenate([V1, V2])
    H, W = z.shape; f = lentes[1][0] / 36 * max(H, W); y, x = np.ogrid[:H, :W]; ca = f / np.sqrt(f * f + (x - W / 2) ** 2 + (y - H / 2) ** 2); hz = np.maximum(z * ca, 1e-4)
    nb, nd = np.hypot(*b) + 1e-6, np.hypot(*d) + 1e-6; p = -(b * d).sum(0); R = np.where(nd > nb, p / nb ** 2, nd ** 2 / np.where(np.abs(p) < 1e-6, 1e-6, p)); X = (R - 1) / np.where(np.abs(R + 1) < 1e-3, 1e-3, R + 1); recto = np.abs(p) / (nb * nd)
    g = (slice(None, None, 5),) * 2; fia = (np.minimum(nb, nd)[g] > 3) & (recto[g] > .97) & (R[g] > .35) & (R[g] < 2.8) & (np.abs(R[g] - 1) > .02) & (np.maximum(nb, nd)[g] < 1500)
    if fia.sum() < 300: return np.concatenate([V1, V2])
    q = (X * hz)[g][fia] / h; A = float(np.median(q))                                     # lo que avanza la cámara en cada fotograma (unidades de la escena)
    if np.mean(np.abs(q - A) < .35 * abs(A)) < .45: return np.concatenate([V1, V2])        # no es un vuelo recto: se queda como estaba
    P = np.clip(A * h / hz, -2.4, 2.4); tope = np.abs(v).max(0) > 2040; mal = (np.abs(P) > .20) & (np.where(P > 0, nb, nd) > 1.5) & np.where(tope, recto > .6, (recto > .93) & (np.abs(X - P) < .45 * np.abs(P) + .05))
    k = np.where(P > 0, -b * (1 + P), d * (1 - P)) / h; return np.concatenate([np.where(mal, k, V1), np.where(mal, k * P / h, V2)]).astype(np.float32)


def _calma(v, z, c):
    """Lo desenfocado llega con el movimiento revuelto: cada píxel dice al azar el del objeto borroso o el de lo que hay detrás, y el intermedio sale con los bordes desmigados. Donde el movimiento cambia casi en cada píxel
    (en horizontal Y en vertical; una chispa o un muelle nítidos solo cambian en sus dos orillas) se usa la media de alrededor, que es justo la mezcla que se ve en la imagen."""
    vel = np.maximum(np.hypot(v[0], v[1]), 0); u = .35 + .04 * vel; dx, dy = np.zeros(z.shape, np.float32), np.zeros(z.shape, np.float32); g = np.abs(np.diff(v[:2], axis=2)).max(0) > u[:, 1:]; dx[:, 1:] = g; g = np.abs(np.diff(v[:2], axis=1)).max(0) > u[1:]; dy[1:] = g
    n = np.minimum(cv2.blur(dx, (15, 15)), cv2.blur(dy, (15, 15))); l = c.max(-1); fino = cv2.blur((np.abs(l - cv2.blur(l, (5, 5))) > .010).astype(np.float32), (11, 11)); w = np.maximum(_sm(.26, .42, n), _sm(.05, .16, n) * (1 - _sm(.05, .25, fino)))
    if w.max() < .02: return v, z
    w = cv2.blur(w.astype(np.float32), (9, 9)); s = lambda x: cv2.blur(cv2.blur(x, (13, 13)), (13, 13)); return np.stack([x * (1 - w) + s(x) * w for x in v]), z * (1 - w) + s(z) * w


class Toma:
    def __init__(s, F, radio=2): s.radio = radio; s.F = dict(F); s.L = sorted(s.F); s._m = {}; s._s = {}; s.recorta = True; s.calma = True
    def abre(s, f):
        if f not in s._m:
            if len(s._m) > 7: s._m.pop(next(iter(s._m)))
            m, R = lee(s.F[f]); v = R['v'].astype(np.float32) / 16; h = m['H']; z = R['z'].astype(np.float32) / 65535; H, W = z.shape; a, b, e = m.get('niebla', (6, 45, 1)); z = (a + b * z ** e).astype(np.float32); v = np.ascontiguousarray(_roza(v, z, h, m.get('lentes')))
            C = np.ascontiguousarray((R['c'].astype(np.float32) / 4095).transpose(1, 2, 0)); vc, zc = _calma(v, z, C) if s.calma else (v, z); zm = cv2.medianBlur(zc.astype(np.float32), 3); v = np.ascontiguousarray(np.stack([cv2.medianBlur(x.astype(np.float32), 3) for x in vc])); zm = np.ascontiguousarray(_luces(zm, v[:2], C), np.float32); zo, vo = np.empty_like(z), np.empty_like(v); _C.delante(_p(zm), _p(v), W, H, 4, s.radio, _p(zo), _p(vo))
            s._m[f] = dict(c=C, z=zo, v1=np.ascontiguousarray(vo[:2]), v2=np.ascontiguousarray(vo[2:]))
        return s._m[f]
    def sigue(s, f, g):
        """1 donde lo que se ve en f también está en g (allí donde lo lleva su movimiento, o tapado por algo más cercano); 0 si en g se ve más lejos: un resplandor por una rendija, algo que se apaga."""
        if (f, g) not in s._s:
            if len(s._s) > 9: s._s.pop(next(iter(s._s)))
            q, o, u = s.abre(f), s.abre(g), np.float32(g - f); H, W = q['z'].shape; x, y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); D = q['v1'] * u + q['v2'] * u * u; z = cv2.remap(o['z'], x + D[0], y + D[1], cv2.INTER_NEAREST, borderValue=0); d = (z - q['z'])[::6, ::6][z[::6, ::6] > 0]; e = q['z'] + (float(np.median(d)) if d.size else 0); s._s[f, g] = np.where((z > 0) & (z - e > .06 * np.maximum(e, .05)), 0, 1).astype(np.float32)
        return s._s[f, g]
    def lleva(s, f, t, vel=False, lado=2.6, otro=None):
        """El fotograma dibujado f, visto en el instante t: (color en logaritmo, válido, distancia[, velocidad]). otro: el dibujado del otro lado, para descartar lo que allí ya no está."""
        q = s.abre(f); u = np.float32(t - f); H, W = q['z'].shape; D = np.ascontiguousarray(q['v1'] * u + q['v2'] * u * u); bx, by, zb = (np.empty((H, W), np.float32) for _ in range(3)); ok = np.empty((H, W), np.uint8)
        if abs(u) < 1e-6: c, k, z = q['c'], np.ones((H, W), np.float32), q['z']; bx = by = None
        else:
            _C.lleva(_p(D[0]), _p(D[1]), _p(q['z']), W, H, ctypes.c_float(lado), _p(bx), _p(by), _p(zb), _p(ok)); c = np.empty((H, W, 3), np.float32); _C.toma(_p(q['c']), W, H, 3, _p(bx), _p(by), _p(c)); k, z = ok * (.02 + .98 * _sm(0, 48, np.minimum(np.minimum(bx, by), np.minimum(W - 1 - bx, H - 1 - by)))).astype(np.float32), zb      # cerca de la orilla del cuadro manda el otro fotograma
            if otro is not None: k = k * cv2.remap(s.sigue(f, otro), bx, by, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
        if not vel: return c, k, z
        v = q['v1'] + 2 * q['v2'] * u; return c, k, z, v if bx is None else np.stack([cv2.remap(x, bx, by, cv2.INTER_LINEAR) for x in v])
    def lados(s, t, n):
        """Los n dibujados a cada lado de t (y el propio t si está dibujado)."""
        i = np.searchsorted(s.L, t); d = i < len(s.L) and s.L[i] == t; return s.L[max(0, i - n):i], [t] if d else [], s.L[i + d:i + d + n]
    def foto(s, t, n=2, vel=False):
        """Color (logaritmo) en el instante t. n=1: solo los dos vecinos; n=2: además junta otros dos para quitar grano, allí donde coinciden."""
        A, C, B = s.lados(t, n); V = None
        if C:
            q = s.abre(t); E, usados = q['c'], [t]; V = q['v1'] if vel else None; Z = q['z']; g = np.mean([x for x in ((t - A[-1]) if A else 0, (B[0] - t) if B else 0) if x] or [4]); P = {}
            if vel:                                          # lo que en el fotograma de al lado ya no está (luz por una rendija) pasa detrás de lo que lo rodea, para que el desenfoque no lo pinte encima
                mal = np.zeros(Z.shape, bool)
                for f in A[-1:] + B[:1]: mal |= (s.sigue(t, f) == 0) if abs(f - t) <= 4 else False
                m = np.hypot(V[0], V[1]); mal &= m < .6 * cv2.dilate(m, np.ones((41, 41), np.uint8))          # solo lo quieto junto a algo que pasa deprisa
                if mal.any(): Z = np.where(mal, 1.05 * cv2.morphologyEx(Z, cv2.MORPH_CLOSE, np.ones((41, 41), np.uint8)), Z).astype(np.float32)
        else:
            P = {}; S = ([A[-1]] if A else []) + ([B[0]] if B else []); g = (B[0] - A[-1]) if len(S) == 2 else 4; num = den = nv = 0; G = [s.lleva(f, t, vel, otro=S[1 - i] if len(S) == 2 else None) for i, f in enumerate(S)]
            for i, (f, r) in enumerate(zip(S, G)):
                w, k = 1., r[1]
                if len(S) == 2: o = G[1 - i]; w = abs(S[1 - i] - t) / g; k = cv2.blur(cv2.erode(k, np.ones((3, 3), np.uint8)), (5, 5)) * cv2.blur(np.where(o[1] > 0, _cede(r[2], o[2]), 1).astype(np.float32), (3, 3))
                P[f] = (r[0], k); k = (w * k + 1e-4 * w)[..., None]; num = num + r[0] * k; den = den + k; nv = nv + r[3] * k[None, ..., 0] if vel else 0
            E = num / den; usados = S; V = nv / den[None, ..., 0] if vel else None; Z = np.minimum(*[r[2] + 99 * (r[1] == 0) for r in G]) if len(S) == 2 else G[0][2]
        if n > 1:
            num, den = E * .35, np.full(E.shape[:2] + (1,), .35, np.float32); e5 = cv2.blur(E, (5, 5))
            for f in (A + C + B):
                if f in P: c, k = P[f]
                elif f == t: c, k = E, np.ones(E.shape[:2], np.float32)
                else: r = s.lleva(f, t); c, k = r[0], cv2.blur(cv2.erode(r[1], np.ones((3, 3), np.uint8)), (5, 5)) * _cede(r[2], Z) * _cede(Z, r[2])
                d = mayor(cv2.blur(c, (5, 5)) - e5, True); w = (np.exp(-.5 * ((f - t) / (.9 * g)) ** 2) * k * np.exp(-(d / .014) ** 2))[..., None].astype(np.float32); num = num + c * w; den = den + w
            E = num / den
        return (E, V, Z) if vel else E
    def final(s, t, obturador=.5, paso=2., tope=26, tope_chico=72):
        """Fotograma terminado (luz lineal RGB) con el desenfoque de una cámara: la imagen ya limpia del instante t se lleva a varios momentos mientras el obturador está abierto, y se hace la media."""
        E, v, z = s.foto(t, 2, True); m = np.hypot(v[0], v[1]); largo, chico = (float(q) * obturador for q in np.percentile(m, (99.7, 99.975))); K = int(min(tope, max(1, np.ceil(largo / paso)))); K = max(K, int(min(tope_chico, np.ceil(chico / (3 * paso)))))          # chico: bolitas y virutas que van muy deprisa (con pocos instantes dejan una línea de puntos)
        if K == 1: return lineal(E)
        h, w = m.shape; q = cv2.blur(E, (5, 5)); q = np.abs(q - np.median(q[::16, ::16].reshape(-1, 3), 0)).max(-1) > .006; ys, xs = np.flatnonzero(q.any(1)), np.flatnonzero(q.any(0))          # fondo liso: moverlo no cambia nada, así que solo se trabaja en el rectángulo donde hay algo
        if s.recorta and len(ys) and (ys[-1] - ys[0]) * (xs[-1] - xs[0]) < .8 * h * w:
            g = int(m.max() * obturador / 2) + 14; a, b, c, d = max(0, ys[0] - g), min(h, ys[-1] + g + 1), max(0, xs[0] - g), min(w, xs[-1] + g + 1); T = lineal(E)
            if (b - a) * (d - c) < .85 * h * w: T[a:b, c:d] = s._mueve(E[a:b, c:d], v[:, a:b, c:d], z[a:b, c:d], m[a:b, c:d], K, max(largo, chico), obturador, paso); return T
        return s._mueve(E, v, z, m, K, max(largo, chico), obturador, paso)
    def _mueve(s, E, v, z, m, K, largo, obturador, paso):
        h, w = m.shape; X = 0; E, z = np.ascontiguousarray(E, np.float32), np.ascontiguousarray(z, np.float32); v = np.ascontiguousarray(v, np.float32); bx, by, zb = (np.empty((h, w), np.float32) for _ in range(3)); ok = np.empty((h, w), np.uint8); c = np.empty_like(E)
        une = largo / K > paso * .55; vv = np.ascontiguousarray(np.stack([v[0] * m, v[1] * m, m], -1), np.float32); q = np.empty_like(vv); Q = 0
        for k in range(K):
            D = v * np.float32(obturador * ((k + .5) / K - .5))
            if K % 2 and k == K // 2: X = X + lineal(E); Q = Q + vv; continue
            _C.lleva(_p(D[0].copy()), _p(D[1].copy()), _p(z), w, h, ctypes.c_float(6.), _p(bx), _p(by), _p(zb), _p(ok)); _C.toma(_p(E), w, h, 3, _p(bx), _p(by), _p(c)); X = X + lineal(c)
            if une: _C.toma(_p(vv), w, h, 3, _p(bx), _p(by), _p(q)); Q = Q + q
        X = X / K
        if une:                          # entre instante e instante se une en la dirección de lo que HA PASADO por ese píxel (con la de lo que hay ahora, alrededor de lo rápido quedaban ecos en escalera)
            x, y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); Q = cv2.blur(Q, (7, 7)); u = Q[..., :2] / np.maximum(Q[..., 2:], 1e-3) * np.float32(obturador / K)
            X = sum(cv2.remap(X, x + u[..., 0] * j, y + u[..., 1] * j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for j in (-.75, -.5, -.25, 0, .25, .5, .75)) / 7
        return X.astype(np.float32)
    def falta(s, a, b):
        """Desacuerdo (0–1, en pantalla) entre lo que dicen los dos dibujados a y b del instante de en medio; alto = hay que dibujarlo."""
        from engine.revelado import agx
        t = (a + b) / 2; P, Q = s.lleva(a, t, otro=b), s.lleva(b, t, otro=a); f = lambda c: cv2.blur(agx(lineal(c), .9).astype(np.float32), (5, 5)); d = np.abs(f(P[0]) - f(Q[0])).max(-1); p, q = P[1] > 0, Q[1] > 0; k = p * 1. + q; j = np.minimum(_cede(P[2], Q[2]), _cede(Q[2], P[2])); d = np.where(k > 1.5, d * (.4 + .6 * j), np.where(k > .5, d * .35, np.maximum(d, .15))); x = np.sort(d.ravel())
        return dict(top=float(x[-len(x) // 200:].mean()), media=float(x.mean()), huecos=float((k < .5).mean()), vel=max(float(np.percentile(np.hypot(*(s.abre(f)['v1'])), 95)) for f in (a, b)))
