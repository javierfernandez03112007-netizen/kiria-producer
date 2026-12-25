"""Enlaces de la versión 4: los momentos en que se pasa de una toma a otra SIN corte y hacen falta capas (Javi, 25-12: «que no haya cortes entre sesiones y que sea fluido»).

  Toque     el guante llega, le toca el dedo, salta una chispa grande y el guante se abre sobre su brazo          (n2 → n3)
  Estratos  despega y sale del plano; la cámara sube por las nubes y lo encuentra en la estratosfera, con la Tierra detrás; cae con él  (n11 → n12 → n13)

Cada enlace pinta el instante t (con decimales) en luz lineal y el fotograma es la media de muchos instantes, como una cámara. Lo llama seguido.py: S es ese módulo.
"""
import os
from functools import lru_cache

import cv2
import numpy as np

import capas
import luces
import mate
from hf import OUT

W, H, FPS = 1080, 1920, 24
LUT = (np.arange(256, dtype=np.float32) / 255) ** 2.2
VACIO = np.zeros((1, 1), np.float32)


def suave(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def entre(t, a, b):
    return float(np.clip((t - a) / (b - a), 0, 1))


def curva(t, puntos):
    """Interpolación lineal por puntos (t, valor)."""
    return float(np.interp(t, *zip(*puntos)))


def con_haz(im, px):
    """La imagen (lineal) con px de más por arriba: el haz de luz sigue, cada vez más ancho y más tenue, y se pierde."""
    f = cv2.blur(im[:10].mean(0, keepdims=True), (41, 1))
    d = np.arange(px, 0, -1, dtype=np.float32)
    r = np.empty((px, W, 3), np.float32)
    capas_ = [cv2.GaussianBlur(np.repeat(f, 3, 0), (0, 0), g)[1:2] for g in (12, 60, 140, 240)]
    k = np.interp(d, [0, 180, 520, 1100], [0, 1, 2, 3])
    for i in range(4):
        w = np.clip(1 - np.abs(k - i), 0, 1)[:, None, None]
        r = capas_[i] * w if i == 0 else r + capas_[i] * w
    return np.vstack([r * (np.exp(-d / 650) * suave(d[::-1] / 400))[:, None, None], im]).astype(np.float32)


class Enlace:
    f0 = f1 = 0
    chispas = ()

    def __init__(s, S):
        s.S, s.memo = S, {}
        s.pint = capas.Capas(list(s.chispas))

    def guarda(s, k, hace, n=6):
        if k not in s.memo:
            if len(s.memo) >= n:
                s.memo.pop(next(iter(s.memo)))
            s.memo[k] = hace()
        return s.memo[k]

    def muestras(s, f, E):
        return 8

    def rapido(s, f):
        return False

    def encima(s, f, E, w, h):
        """Lo que no se desenfoca (rayos): una vez por fotograma."""
        return None

    def tambien(s, f, E, imagenes):
        """Chispas de una toma que ya está debajo."""
        return []

    def cuadro(s, f, imagenes, E=1.0):
        s.im = imagenes
        S, w, h = s.S, int(round(W * E)), int(round(H * E))
        n = s.muestras(f, E) if E > .5 else max(1, s.muestras(f, E) // 2)
        R = .5 if E > .5 and s.rapido(f) else 1             # muy movido: a la mitad y con el doble de posiciones (no se nota y no deja rayas)
        n, a, b = (2 * n if R < 1 else n), int(round(w * R)), int(round(h * R))
        suma = np.zeros((b, a, 3), np.float32)
        for i in range(n):
            suma += np.minimum(s.pinta(f + S.OBT * ((i + .5) / n - .5), f, E * R, a, b), 1)
        suma /= n
        if R < 1:
            suma = np.maximum(0, cv2.resize(suma, (w, h), interpolation=cv2.INTER_CUBIC))
        e = s.encima(f, E, w, h)
        if e is not None:
            suma = suma + e * (1 - .6 * np.clip(suma, 0, 1))
        alto = suma.max(2, keepdims=True)                   # lo que pasa de blanco tiñe de blanco, como la película
        suma = np.where(alto > 1, suma + (alto - 1) * .35, suma)
        r = cv2.pow(np.clip(suma, 0, 1), 1 / 2.2) * 255
        r += np.random.default_rng(f).normal(0, .7, (h, w, 1)).astype(np.float32)
        a, b = (np.float64([[E, 0, 0], [0, E, 0]]) for _ in (0, 1))
        return capas.cierra(capas.brasas(np.clip(r, 0, 255), [(s.pint, f / FPS, a, b, 1.0), *s.tambien(f, E, imagenes)]))

    def lleva(s, im, m, w, h, k=1, borde=cv2.BORDER_CONSTANT, inter=cv2.INTER_LINEAR):
        return cv2.warpAffine(im, s.S.adapta(m, k, 0), (w, h), flags=inter, borderMode=borde)


# ---------------------------------------------------------------- el toque
class Toque(Enlace):
    """138–181. Capas: él (sin el guante delante), el guante y, desde el chispazo, el plano del brazo (n3) puesto exactamente encima del guante."""
    f0, f1, HIT, CAMBIO = 138, 192, 165, 170.4
    DEDO, PUNTA = np.float64([629, 669]), np.float64([486, 743])     # fotograma 120 de n2: el borde de su índice y la punta del índice del guante
    X, Y = 540, 985                                         # dónde se tocan, en la pantalla
    chispas = [('chispas', 165 / FPS, 540, 985, 230, 1.55, (0, -.35), 1.0), ('chispas', 165.6 / FPS, 540, 985, 90, 2.3, (0, -.2), 1.0), ('chispas', 168 / FPS, 540, 985, 120, 1.3, (-.4, .3), 1.0),
               ('chispas', 170.5 / FPS, 530, 1000, 150, 2.1, (-.3, .2), 1.0), ('chispas', 160 / FPS, 534, 990, 14, .7, (0, -.3), 1.0), ('chispas', 162.5 / FPS, 536, 990, 20, .8, (0, -.3), 1.0)]
    # trozos del guante (fotograma 120) y hacia dónde se abre cada uno: polígono, (vx, vy) en px/fotograma, giro en grados/fotograma, cuánto crece
    TROZOS = [([(370, 720), (500, 720), (500, 800), (458, 920), (380, 860), (365, 800)], (16, -30), 3.0, .020),
              ([(290, 700), (395, 700), (395, 800), (372, 860), (300, 860), (280, 790)], (4, -40), -2.2, .025),
              ([(205, 750), (290, 745), (300, 860), (225, 905), (200, 870)], (-14, -34), 2.4, .025),
              ([(130, 835), (225, 845), (230, 905), (200, 935), (135, 1040)], (-34, -20), -3.4, .02),
              ([(140, 1040), (200, 935), (300, 860), (372, 860), (380, 880), (330, 990), (250, 985)], (-20, -14), -1.6, .05),
              ([(330, 990), (380, 880), (460, 920), (470, 960), (420, 1010), (400, 1060)], (18, -8), 2.0, .04),
              ([(400, 1060), (420, 1010), (470, 955), (620, 940), (620, 1050), (540, 1080), (470, 1150), (400, 1180)], (36, 10), 4.2, .03),
              ([(-20, 1040), (140, 1040), (250, 985), (290, 1010), (130, 1200), (-20, 1300)], (-36, -8), -2.8, .06),
              ([(130, 1200), (290, 1010), (400, 1060), (400, 1180), (350, 1300), (180, 1220)], (10, 16), 1.4, .05),
              ([(-20, 1300), (130, 1200), (180, 1220), (180, 1330), (200, 1720), (-20, 1760)], (-26, 26), -2.0, .04),
              ([(180, 1330), (180, 1220), (350, 1300), (345, 1430), (260, 1740), (200, 1720)], (26, 30), 2.6, .05)]

    def __init__(s, S):
        super().__init__(S)
        s.D = os.path.join(OUT, 'toque')
        s.M = np.load(os.path.join(s.D, 'M.npy'))

    # --- fuentes
    def reloj(s, t):
        """Qué fotograma del clip toca (100–120)."""
        return curva(t, [(s.f0, 100), (152, 112.5), (165, 118.6), (172, 120)])

    def el(s, c):
        def hace():
            j = min(119, int(c))
            u, a = c - j, cv2.imread(os.path.join(s.D, 'el_%03d.png' % j))
            if u > .02:
                a = s.S.M2.medio(a, cv2.imread(os.path.join(s.D, 'el_%03d.png' % (j + 1))), u)
            lin = cv2.LUT(a, LUT)
            x, y = luces.rejilla(W, H, 1)
            mano = np.clip(1.45 - np.sqrt(((x - 672) / 190) ** 2 + ((y - 775) / 175) ** 2), 0, 1)[..., None]          # la mano, enfocada; él, un poco detrás del foco
            lejos = cv2.GaussianBlur(lin, (0, 0), 2.6)
            return lin, lejos, suave(mano).astype(np.float32)
        return s.guarda(('el', round(c, 2)), hace, 3)

    def guante(s, c):
        """El guante en el fotograma c: el más cercano, llevado a su sitio exacto. Multiplicado por su recorte."""
        j = int(round(min(120, c)))

        def hace():
            g = cv2.imread(os.path.join(s.D, 'guante_%03d.png' % j), -1)
            a = g[..., 3].astype(np.float32) / 255
            ch = cv2.LUT(cv2.imread(os.path.join(s.D, 'chorro_%03d.png' % j)), LUT)
            return np.dstack([cv2.LUT(g[..., :3], LUT) * a[..., None], a]), ch
        i = np.clip(c - 100, 0, 20)
        m = s.M[int(i)] + (s.M[min(20, int(i) + 1)] - s.M[int(i)]) * (i - int(i))         # del 120 a c
        return s.guarda(('gu', j), hace, 6), j, m

    # --- cámara
    def zoom(s, t):
        return float(np.exp(curva(t, [(0, 0), (1, 1)]) * 0 + np.interp(t, s.tz, s.lz)))

    tz = np.linspace(130, 185, 111)
    lz = None

    def camaras(s, t, f, E):
        """Matrices de la pantalla para él y para el guante en el instante t."""
        S = s.S
        if s.lz is None:                                    # arranca con la cámara del plano anterior y su velocidad, y acaba en 1,95
            u = np.clip((s.tz - s.f0) / (s.HIT - s.f0), 0, 1.3)
            s.lz = np.log(1.075) + (np.log(1.95) - np.log(1.075)) * np.where(u < 1, u ** 1.25, 1 + .10 * (1 - np.exp(-(u - 1) * 8)))
        z = s.zoom(t)
        sac = s.sacude(f)
        c0, z0, g0 = S.camara('d2', min(t, s.f0), np.zeros(2))
        # el dedo va de donde lo dejaba el plano anterior a su sitio en la pantalla
        q0 = np.float64([W / 2, H / 2]) + z0 * (s.DEDO - c0)
        e = suave(entre(t, s.f0, s.HIT - 3))
        q = q0 + (np.float64([s.X, s.Y]) - q0) * e
        el = S.matriz(z, 0, s.DEDO, q, t, sac, E)
        # el guante: al principio va pegado al plano (misma cámara); luego avanza hacia el dedo y se aleja un poco de nosotros
        c = s.reloj(t)
        (_, _), j, m = s.guante(c)
        u = entre(t, s.f0, s.HIT)
        av = 1 - (1 - u) ** 2.3 if u < 1 else 1.0
        av = av * .93 + .07 * suave(entre(t, 157, s.HIT - .4)) if u < 1 else 1.0
        zg = float(np.exp(np.log(z) + np.log(.735) * suave(u) ** .9))
        punta = m[:, :2] @ s.PUNTA + m[:, 2]                # dónde está la punta en el clip
        qa = q + z * (punta - s.DEDO)                       # donde la vería la cámara si no avanzara
        qg = qa + (q - qa) * av
        # fotograma guardado j → posición en c (m) → pantalla
        mj = s.M[j - 100]
        a = np.linalg.inv(np.vstack([mj, [0, 0, 1]]))
        g = np.vstack([S.matriz(zg, 0, punta, qg, t, sac, E), [0, 0, 1]]) @ np.vstack([m, [0, 0, 1]]) @ a
        return el, g[:2], q, qg

    def sacude(s, f):
        r = np.random.default_rng(31)
        d = r.uniform(-1, 1, (80, 2))
        k = f - s.HIT
        a = (26 * np.exp(-k / 2.4) if k >= 0 else 0) + (30 * np.exp(-(f - 171) / 2.2) if f >= 171 else 0) + (1.2 * entre(f, 150, 164) if k < 0 else 0)
        return d[int(f) % 80] * a

    def carga(s, t):
        """Luz del contacto: tiembla antes de tocar, estalla al tocar y vuelve a estallar cuando se abre el guante."""
        k = int(np.floor(t * 1.0))
        az = np.random.default_rng(900 + k).random()
        antes = .55 * entre(t, 150, 164) ** 1.5 * (.25 + .9 * az)
        if t < s.HIT - .1:
            return antes
        q = t - s.HIT
        return 1.5 * np.exp(-max(0, q - 1) / 1.6) + .55 + .30 * az + 3.0 * np.exp(-((t - s.CAMBIO) / .85) ** 2) - .8 * entre(t, 171, 177)

    # --- el brazo (n3), encima del guante
    MU0, CO0 = np.float64([765, 600]), np.float64([300, 1275])       # muñeca y codo en n3

    def brazo(s, t, f, E):
        S = s.S
        g = s.camaras(s.CAMBIO, int(s.CAMBIO), 1.0)[1]      # dónde estaba el guante al cambiar
        mu, co = (g[:, :2] @ np.float64(p) + g[:, 2] for p in ((330, 1020), (100, 1500)))
        z0 = .86
        an = np.arctan2(*(mu - co)[::-1]) - np.arctan2(*(s.MU0 - s.CO0)[::-1])
        # cámara final: la de la toma del brazo
        sac = s.sacude(f) + S.sacude('d3', f, t)
        c1, z1, g1 = S.camara('d3', t, S.sacude('d3', f, t))
        q1 = np.float64([W / 2, H / 2]) + z1 * S.rot(g1) @ (s.MU0 - c1)
        e = suave(entre(t, s.CAMBIO - .4, 181)) ** .8
        z = float(np.exp(np.log(z0) * (1 - e) + np.log(z1) * e))
        return S.matriz(z, an * (1 - e) + g1 * e, s.MU0, mu + (q1 - mu) * e, t, sac, E)

    def muestras(s, f, E):
        return 6 if f < 158 else 8 if f < 169 else 20 if f < 181 else 6

    def tambien(s, f, E, imagenes):
        if f < 180:
            return []
        o = s.S.OBT / 2
        return [imagenes('d3').brasas(f - 165, s.brazo(f - o, f, E), s.brazo(f + o, f, E), 1.0)]

    def pinta(s, t, f, E, w, h):
        X, Y = s.guarda(('xy', E), lambda: luces.rejilla(w, h, E), 9)
        I = s.carga(t)
        r = np.zeros((h, w, 3), np.float32)
        x, y = s.X, s.Y
        if t < s.CAMBIO + .5:
            el, gu, q, qg = s.camaras(t, f, E)
            x, y = q
            lin, lejos, mano = s.el(s.reloj(f))
            foco = suave(entre(t, 141, 158))
            a = s.lleva(lin, el, w, h, borde=cv2.BORDER_REPLICATE)
            if foco > .01:
                b, m = s.lleva(lejos, el, w, h, borde=cv2.BORDER_REPLICATE), s.lleva(mano, el, w, h)[..., None]
                a = a + (b - a) * ((1 - m) * foco)
            m = s.lleva(mano, el, w, h)                      # la mano, pegada a la chispa; él, medio metro detrás
            luz = (luces.bano(X, Y, x, y, 2.2, 260, .35, 420) * m + luces.bano(X, Y, x, y, 0, 1, .62, 520) * (1 - m)) * I
            r = a * (1 + luz[..., None] * np.float32([1.12, 1.0, .88]))
            (g, ch), j, _ = s.guante(s.reloj(t))
            abre = max(0.0, t - (s.HIT + 1.6))
            r += s.lleva(ch, gu, w, h)
            lg = 1 + (luces.bano(X, Y, x, y, 1.9, 230, .8, 420) * I)[..., None] * np.float32([1.12, 1.0, .88])
            if abre <= 0:
                q4 = s.lleva(g, gu, w, h)
                r = r * (1 - q4[..., 3:]) + q4[..., :3] * lg
            else:
                r = s.trozos(r, g, gu, abre, lg, w, h, E)
            sale = suave(entre(t, s.CAMBIO - .5, s.CAMBIO + .5))
            r = r * (1 - sale)
        if t >= s.CAMBIO - .5:
            m = s.brazo(t, f, E)
            im = s.guarda(('d3', f), lambda: cv2.LUT(s.im('d3')(f - 165), LUT))
            o = 1 - (1 - s.guarda('orla', s.borde_brazo, 9)) * (1 - suave(entre(t, 176, 181)))
            im = s.lleva(im, m, w, h) * cv2.warpAffine(o, s.S.adapta(m, .25, 0), (w, h), flags=cv2.INTER_LINEAR)[..., None]
            luz = luces.bano(X, Y, x, y, 1.6, 300, .8, 600) * max(0, I) * (1 - entre(t, 171, 176))
            r = r + im * suave(entre(t, s.CAMBIO - .5, s.CAMBIO + .5)) * (1 + luz[..., None] * np.float32([1.12, 1.0, .88]))
        # el destello
        if I > .02:
            k = I * (.55 if t < s.HIT - .1 else 1)
            r = r + luces.chispazo(X, Y, x, y, min(1.5, .75 * k), .45 + .62 * min(3.2, k), raya=min(1, .5 * k), velo=.5 + .5 * min(3, k), giro=.7 * int(f)) * (1 - .9 * entre(t, 171.5, 176))
        return r

    def borde_brazo(s):
        """Borde difuminado del plano del brazo; por arriba, solo donde está el haz (los dedos llegan casi al borde)."""
        o = s.S.orla((180, 1, 90, 200), 0)
        y, x = np.mgrid[0:H // 4, 0:W // 4].astype(np.float32) * 4 + 2
        return (o * (1 - (1 - suave(y / 420)) * (1 - suave((x - 560) / 160)))).astype(np.float32)

    def trozos(s, r, g, gu, d, lg, w, h, E):
        """El guante se abre en sus placas, que salen hacia los lados girando."""
        tr = s.guarda('trozos', lambda: s.corta(), 9)
        G = np.vstack([gu, [0, 0, 1]])
        m0 = np.vstack([s.M[20], [0, 0, 1]])
        for (mas, c), (_, v, gi, cr) in zip(tr, s.TROZOS):
            d2 = d + .10 * d * d
            z, an = 1 + cr * d2, np.radians(gi * d2)
            R = z * s.S.rot(an)
            T = np.eye(3)
            T[:2, :2], T[:2, 2] = R, c - R @ c + np.float64(v) * d2 * .62
            q4 = s.lleva(mas, (G @ T)[:2], w, h)
            r = r * (1 - q4[..., 3:]) + q4[..., :3] * lg
        return r

    def corta(s):
        g = s.guante(120.0)[0][0]
        o = []
        for p, *_ in s.TROZOS:
            m = np.zeros((H, W), np.uint8)
            cv2.fillPoly(m, [np.int32(p)], 255, cv2.LINE_AA)
            m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), .8)[..., None]
            q = g * m
            a = q[..., 3]
            c = np.float64([(a.sum(0) * np.arange(W)).sum(), (a.sum(1) * np.arange(H)).sum()]) / max(1, a.sum())
            o.append((q, c))
        return o

    def encima(s, f, E, w, h):
        """Los rayos: saltan entre los dos dedos, corren por la mano y por el guante, y siguen por el brazo cuando ya se está montando."""
        if f < 149 or f > 179:
            return None
        R, t = luces.Rayos(w, h, E, 4000 + f), float(f)
        rng = R.rng
        el, gu, q, qg = s.camaras(t, f, 1.0)
        L = lambda m, p: m[:, :2] @ np.float64(p) + m[:, 2]
        MANO = [(545, 806), (700, 700), (735, 760), (745, 880), (690, 800), (650, 760), (668, 720)]
        GUA = [(350, 735), (270, 780), (170, 860), (560, 975), (400, 930), (300, 1000), (230, 1080), (330, 1100), (150, 1180)]
        if f < s.HIT:
            k = entre(f, 148, 164)
            for _ in range(rng.poisson(.5 + 2.6 * k)):      # chispitas entre las dos puntas
                R.rayo(qg + rng.normal(0, 7, 2), q + rng.normal(0, 9, 2), .5 + .5 * k, 1.6 + 1.2 * k, 1.5, .22)
            if rng.random() < .75 * k:
                R.rayo(qg, L(gu, GUA[rng.integers(5)]), .45 * k, 1.5, 2, .16)
        elif t < s.CAMBIO + .5:
            v = 1.0 if f < s.HIT + 2 else .8
            for p in rng.permutation(len(MANO))[:5]:
                R.rayo(q, L(el, MANO[p]) + rng.normal(0, 14, 2), .95 * v, 3.4, 3.5, .17)
            for p in rng.permutation(len(GUA))[:6]:
                R.rayo(qg, L(gu, GUA[p]) + rng.normal(0, 14, 2), .95 * v, 3.4, 3.5, .17)
            for i in range(9 if f < s.HIT + 2 else 6):      # al aire, en estrella
                an, l = rng.uniform(-.45, np.pi + .75), rng.uniform(220, 620) * (1.15 if f < s.HIT + 2 else .8)          # hacia arriba, no: le cruzarían la cara
                R.rayo(q, q + l * np.float64([np.cos(an), np.sin(an)]), .85 * v, 3.0, 4, .15)
        else:
            m, v = s.brazo(t, f, 1.0), 1 - entre(f, 171, 180)
            J = [(832, 110), (760, 330), (765, 600), (640, 800), (520, 980), (420, 1120), (300, 1275)]
            for _ in range(int(round(5 * v)) + 1):
                i = rng.integers(0, len(J) - 2)
                R.rayo(L(m, J[i]) + rng.normal(0, 40, 2), L(m, J[i + rng.integers(1, 3)]) + rng.normal(0, 60, 2), .8 * v + .1, 2.6, 3, .2)
        return R.luz()


# ---------------------------------------------------------------- la estratosfera
class Estratos(Enlace):
    """845–1005. Él ya ha salido del plano: se queda la columna de polvo y luz; la cámara sube por ella, atraviesa las nubes y aparece la Tierra con el Sol a punto de salir (885); una estela cruza el horizonte, viene hacia
    nosotros y es él (≈ 903). Se queda flotando delante del planeta, gira, se lanza contra la cámara (≈ 977), y la cámara cae con él por las nubes hasta el plató, donde aterriza (1005)."""
    f0, f1 = 845, 1005
    SALE, ABRE, LLEGA, GIRA, PASA, CAE = 850, 885, 905, 945, 976.5, 992
    YH = 900
    chispas = [('ascuas', 846 / FPS, 853 / FPS, 26, 3)]
    SUELTA = [(18, 612, 415, 20, 66), (22, 606, 428, 26, 76), (26, 592, 452, 38, 90), (30, 585, 480, 50, 96), (33, 580, 486, 96, 96), (37, 576, 490, 130, 104), (41, 582, 495, 130, 104)]

    def __init__(s, S):
        super().__init__(S)
        D = os.path.join(OUT, 'vuelo')
        s.D = D
        s.T = np.load(os.path.join(D, 'T.npy'))

    # --- fuentes fijas (se cargan la primera vez que hacen falta)
    @lru_cache(None)
    def plano(s):
        return np.load(os.path.join(s.D, 'plano.npy')).astype(np.float32)

    @lru_cache(None)
    def telon(s, n):
        t = np.load(os.path.join(s.D, 'telon_%s.npy' % n)).astype(np.float32)
        t = cv2.GaussianBlur(t, (0, 0), 1.2 if n == 'lejos' else 4.5)
        q = np.zeros((200, *t.shape[1:]), np.float32)       # arriba y abajo se deshace
        g = suave(np.linspace(0, 1, 500, dtype=np.float32))[:, None, None]
        t[:500] *= g
        t[-500:] *= g[::-1]
        return np.vstack([q, t, q])

    @lru_cache(None)
    def tierra(s):
        import planeta
        return planeta.cielo().astype(np.float32)

    # --- él, separado del fondo: (color x recorte, recorte) y la luz que suma (chorros, halo)
    def reloj(s, t):
        """Qué fotograma del vuelo (n12) toca."""
        return curva(t, [(880, 0), (903, 3), (945, 26), (957, 43), (977, 71), (980, 72)])

    def mueve(s, c):
        """Afín del fotograma c del clip al fondo limpio."""
        k = min(71, int(c))
        return (s.T[k] + (s.T[k + 1] - s.T[k]) * (c - k))[:2]

    def hombre(s, c):
        def hace():
            v = s.S.clip('n12_p.mp4')
            j = min(71, int(c))
            u = c - j
            im = v[j] if u < .04 else s.S.M2.medio(v[j], v[j + 1], u)
            m = mate.lee('n12_p', j) if u < .5 else mate.lee('n12_p', j + 1)
            if u >= .04:
                a, b = (cv2.cvtColor((mate.lee('n12_p', i) * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR) for i in (j, j + 1))
                m = s.S.M2.medio(a, b, u)[..., 0].astype(np.float32) / 255
            lin = cv2.LUT(im, LUT)
            T = s.mueve(c)
            fon = cv2.warpAffine(s.plano(), T, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
            m = m[..., None]
            luz = (lin - fon) * (1 - m)
            if 18 <= c <= 41:                               # una llama suelta que se inventó la IA encima de su espalda: no se suma
                x, y, rx, ry = (float(np.interp(c, *zip(*[(p[0], p[i]) for p in s.SUELTA]))) for i in (1, 2, 3, 4))
                X, Y = luces.rejilla(W, H, 1)
                d = np.sqrt(((X - x) / rx) ** 2 + ((Y - y) / np.where(Y < y, 1.6 * ry, ry)) ** 2)
                luz = luz * (1 - np.clip((1.5 - d) / .6, 0, 1) * min(1, (c - 18) / 2, (41 - c) / 2))[..., None]
            return np.dstack([lin * m, m]).astype(np.float32), luz.astype(np.float32), T
        return s.guarda(('h', round(c, 2)), hace, 3)

    # --- movimiento
    def subida(s, t):
        """Lo que ha subido la cámara, en alturas de pantalla (0 en el plató; las nubes empiezan en 1,2 y acaban al abrirse)."""
        return s.tabla('sube', t, lambda x: np.interp(x, [845, 849, 853, 858, 864, 872, 880, 886, 893, 905], [0, 0, .03, .13, .22, .25, .21, .13, .04, 0]))

    def tabla(s, n, t, v):
        if n not in s.memo:
            x = np.arange(s.f0 - 2, s.f1 + 2, .05)
            s.memo[n] = x, np.cumsum(v(x)) * .05
        x, y = s.memo[n]
        return float(np.interp(t, x, y))

    def guarda(s, k, hace, n=6):
        if k not in s.memo:
            otros = [q for q in s.memo if isinstance(q, tuple) and q[0] == (k[0] if isinstance(k, tuple) else k)]
            if len(otros) >= n:
                s.memo.pop(otros[0])
            s.memo[k] = hace()
        return s.memo[k]

    def bajada(s, t):
        """Lo que falta para llegar al plató al caer, en alturas de pantalla: 0 al llegar."""
        v = lambda q: np.interp(q, [972, 976, 980, 985, 989, 993, 997, 1000], [0, .10, .30, .30, .24, .11, .03, 0])
        return s.tabla('baja', 1005, v) - s.tabla('baja', t, v)

    def muestras(s, f, E):
        if f < 849:
            return 3
        if f < 893:
            return 24
        if f < 905:
            return 12
        if f < 948:
            return 4
        return 8 if f < 972 else 24 if f < 998 else 8

    def rapido(s, f):
        return 856 <= f < 893 or 975 <= f < 996

    def pinta(s, t, f, E, w, h):
        S, k = s.S, s.S.sacude
        n0 = np.zeros(2)
        base = lambda z=1.04, dx=0, dy=0, sac=n0: S.matriz(z, 0, np.float64([W / 2, H / 2]), np.float64([W / 2 + dx, H / 2 + dy]), t, sac, E)
        r = np.zeros((h, w, 3), np.float32)
        if t < 981:
            r = s.arriba(t, f, E, w, h, base)
        if t > 973:
            r = s.abajo(t, f, E, w, h, base, r)
            if t < 982:
                r = s.pon(r, t, f, E, w, h, base)           # él, por delante de las nubes, hasta que nos pasa
        return r

    def arriba(s, t, f, E, w, h, base):
        S = s.S
        r = np.zeros((h, w, 3), np.float32)
        sub = s.subida(t)
        ab = s.subida(s.ABRE)
        if sub < 2.4:                                       # el plató: la columna de polvo y luz, que se queda abajo; el haz sigue hacia arriba
            im = s.guarda(('n11', f), lambda: con_haz(cv2.LUT(s.im('d11')(f - 765), LUT), 1500), 2)
            sac = S.sacude('d11', f, t)
            c, z, g = S.camara('d11', t, sac)
            m = S.matriz(z, g, c, np.float64([W / 2, H / 2 + sub * H]), t, sac, E)
            r += cv2.warpAffine(im, S.adapta(m, 1, 1500), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        # el cielo de arriba, que asoma cuando se acaba la nube
        ve = suave(entre(t, 879, 885.5))
        if ve > 0:
            est = .10 + .90 * float(1 - np.exp(-max(0, sub - ab + .9) * 1.5)) if t < 905 else 1.0         # las nubes de lejos se estiran hacia abajo según se gana altura
            est = est + (1 - est) * suave(entre(t, 893, 905))
            z = 1.04 + .05 * suave(entre(t, 885, 950)) + .06 * entre(t, 945, 977)
            am = .55 + .45 * suave(entre(t, 880, 940)) + .25 * suave(entre(t, 930, 972))          # amanece
            q = s.guarda(('cielo', round(am, 2)), lambda: s.fondo(am), 2)
            cae = s.bajada(970) - s.bajada(t) if t > 972 else 0           # la cámara se vuelca tras él: el planeta se va por arriba
            m = base(z, dy=-1.0 * H * cae)
            m = (np.vstack([m, [0, 0, 1]]) @ np.linalg.inv(np.vstack([s.mueve(s.reloj(f)), [0, 0, 1]])))[:2]          # el fondo se mueve como en el clip
            if est < .995:                                  # estirar solo de horizonte para abajo
                y0 = m[1, 1] * s.YH + m[1, 2]
                sup = s.lleva(q, m, w, h, borde=cv2.BORDER_REPLICATE)
                mi = m.copy()
                mi[1, 1] *= est
                mi[1, 2] = y0 - mi[1, 1] * s.YH
                inf = s.lleva(q, mi, w, h, borde=cv2.BORDER_REPLICATE)
                c = np.clip(np.arange(h, dtype=np.float32) - y0, 0, 1)[:, None, None]
                q = sup * (1 - c) + inf * c
            else:
                q = s.lleva(q, m, w, h, borde=cv2.BORDER_REPLICATE)
            r = r * (1 - ve) + q * ve
        # él
        if 887 <= t <= 973:
            r = s.pon(r, t, f, E, w, h, base)
        # atravesando las nubes: niebla que lo llena todo, y dos muros que pasan
        nie = suave(entre(sub, .5, 1.7)) * (1 - suave(entre(t, 878, 889))) * (.62 + .30 * np.sin(sub * 3.1 + 2.2))
        if nie > 0:
            y = (np.arange(h, dtype=np.float32) / h)[:, None, None]
            borde = suave((y - (1.5 * entre(t, 877, 890) - .35)) / .45)                            # al salir, la niebla se queda abajo
            lum = .22 + 1.5 * entre(sub, .8, ab) ** 2
            col = np.float32([.066, .035, .0195]) * lum
            luz = s.farol(t, E, w, h)
            r = r * (1 - nie * borde * .96) + (col + luz * .4) * (nie * borde)
        for n, v, ini, al in (('lejos', .62, .55, .80), ('cerca', 1.5, .75, .85)):
            y = (sub - ini) * v * H                         # lo que ha pasado ya del muro
            tl = s.telon(n)
            alto, fin = tl.shape[0] * 2, (ab + .22 - ini) * v * H             # la cima (fila 0) llega arriba del todo al abrirse
            for rep in range(3):
                y0 = y - fin + rep * (alto - 1000)          # el mismo muro otra vez debajo, solapado
                if y0 > H or y0 + alto < 0 or t > 905:
                    continue
                q = cv2.warpAffine(tl, np.float64([[2 * E, 0, 0], [0, 2 * E, y0 * E]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
                a = al * suave(entre(sub, ini, ini + .8))
                r = r * (1 - q[..., 3:] * a) + (q[..., :3] * (.55 + 1.5 * entre(sub, .8, ab) ** 2 + 5 * s.farol(t, E, w, h))) * a
        return r + s.farol(t, E, w, h) * .55

    def farol(s, t, E, w, h):
        """Su luz a través de la nube, por delante de la cámara."""
        g = (1 - entre(t, 872, 884)) * entre(t, 853, 860)
        if g <= 0:
            return np.zeros((1, 1, 3), np.float32)

        def hace():
            X, Y = luces.rejilla(w, h, E)
            d = np.hypot((X - 548) * 1.3, Y - 330)
            return (.55 * np.exp(-(d / 80) ** 2) + .20 * np.exp(-d / 240))[..., None].astype(np.float32) * np.float32([1.0, .78, .58])
        az = .9 + .1 * np.sin(t * 2.9)
        return s.guarda(('farol', w), hace, 2) * float(g * az)

    def fondo(s, am):
        import planeta
        c = s.tierra()
        p = s.plano()
        # el amanecer tiñe la bruma y las cimas cercanas al Sol
        return p * (1 + .5 * am) + c * am * (1 - np.clip(p, 0, 1)) + planeta.estrellas() * (1 - am) * .8 * (np.arange(H, dtype=np.float32)[:, None, None] < 820)

    # la estela y su llegada: (t, x, y, tamaño) del centro del pecho
    VIENE = [(886.5, 905, 1010, .012), (889, 880, 905, .017), (892, 815, 770, .028), (895, 730, 660, .055), (898, 650, 640, .13), (901, 585, 735, .36), (904, 556, 820, .78), (906.5, 548, 846, .98), (910, 545, 850, 1.0)]

    def sitio(s, t):
        from scipy.interpolate import PchipInterpolator
        if 'viene' not in s.memo:
            v = np.float64(s.VIENE)
            s.memo['viene'] = PchipInterpolator(v[:, 0], np.column_stack([v[:, 1], v[:, 2], np.log(v[:, 3])]))
        x, y, l = s.memo['viene'](np.clip(t, s.VIENE[0][0], s.VIENE[-1][0]))
        return x, y, float(np.exp(l))

    def pon(s, r, t, f, E, w, h, base):
        S = s.S
        cap, luz, T = s.hombre(s.reloj(f))
        x, y, e = s.sitio(t)
        PE = np.float64([545, 850])                         # el centro del pecho en el clip
        z = 1.04 + .07 * suave(entre(t, 903, 950)) + .06 * entre(t, 945, 977)
        # al final pasa rozando la cámara, por la derecha
        pasa = max(0.0, t - 970)
        z2 = float(np.exp(.050 * pasa ** 1.75))
        an = np.radians(-32 * (1 - suave(entre(t, 893, 905))))
        M0 = np.float64([W / 2, H / 2])
        q0 = M0 + z * (np.float64([x, y]) - M0)
        an2 = PE if not pasa else np.float64([640, 740])    # se agranda desde el casco
        if pasa:
            q0 = M0 + z * (an2 - M0) + np.float64([13, 6]) * pasa ** 1.95
        m = S.matriz(z * e * z2, an, an2, q0, t, np.zeros(2), E)
        if t < 904:                                         # todavía es una estela
            r = s.estela(r, t, E, w, h, base)
        g = min(1, e * 7)
        a = s.lleva(cap, m, w, h)
        if pasa > 0:                                        # desenfocado de tan cerca
            sg = min(30, 1.1 * pasa ** 1.6) * E
            a = cv2.GaussianBlur(a, (0, 0), sg) if sg > .5 else a
        l = s.lleva(luz, m, w, h) * suave(entre(e, .05, .4))
        l = np.maximum(l, np.minimum(l, 0) * suave(entre(e, .85, 1)))         # lo que el fondo tenía de más solo se resta cuando está en su sitio exacto
        r = np.maximum(r + l * (1 - pasa / 8 if pasa < 8 else 0), 0)
        r = r * (1 - a[..., 3:] * g) + a[..., :3] * g
        return r

    def estela(s, r, t, E, w, h, base):
        """El rastro de luz que deja al rodear el horizonte."""
        z = np.zeros((h, w), np.float32)
        ts = np.linspace(max(886.5, t - 7.5), t, 26)
        p = np.float64([(*s.sitio(q)[:2], s.sitio(q)[2]) for q in ts])
        c = np.zeros((h, w), np.uint8)
        for i in range(len(p) - 1):
            u = (i + 1) / len(p)
            cv2.line(c, tuple(np.int32(p[i, :2] * E * 32)), tuple(np.int32(p[i + 1, :2] * E * 32)), int(255 * u ** 1.8), max(1, int(round((1.2 + 46 * p[i, 2] * u) * E))), cv2.LINE_AA, 5)
        z = c.astype(np.float32) / 255 * (1 - entre(t, 897, 900.5))
        g = cv2.GaussianBlur(z, (0, 0), 7 * E) * 1.6 + cv2.GaussianBlur(z, (0, 0), 26 * E) * 1.4
        x, y, e = s.sitio(t)
        X, Y = s.guarda(('xy', w), lambda: luces.rejilla(w, h, E), 2)
        d = np.hypot(X - x, Y - y)
        cab = (3.0 * np.exp(-(d / (7 + 90 * e)) ** 2) + .5 * np.exp(-d / (26 + 230 * e))) * (1 - suave(entre(t, 898, 904)))
        return r + (z * 1.3 + cab)[..., None] * np.float32([1, .93, .85]) + g[..., None] * np.float32([1.0, .60, .34])

    # --- la caída
    def abajo(s, t, f, E, w, h, base, r):
        S = s.S
        fal = s.bajada(t)
        n = r * (1 - suave(entre(t, 978, 981)))
        # el plató, que sube desde abajo, y él, que cae desde arriba
        if fal < 1.6:
            lin = s.guarda(('n13', f), lambda: con_haz(cv2.LUT(s.im('d13')(f - S.TOMAS['d13']['ini']), LUT), 1500), 2)
            sac = S.sacude('d13', f, t)
            c, z, g = S.camara('d13', t, sac)
            m = S.matriz(z, g, c, np.float64([W / 2, H / 2 + fal * H]), t, sac, E)
            n = cv2.warpAffine(lin, S.adapta(m, 1, 1500), (w, h), flags=cv2.INTER_LINEAR if fal > .002 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
        ni = suave(entre(fal, .7, 1.7)) * suave(entre(t, 975, 979)) * .7
        if ni > 0:
            n = n * (1 - ni) + np.float32([.066, .035, .0195]) * (ni * (.2 + 1.1 * entre(fal, 1, 3.6) ** 1.5))
        for nom, v, hb, al in (('lejos', .7, .85, .8), ('cerca', 1.6, .5, .85)):
            tl = s.telon(nom)
            alto, y = tl.shape[0] * 2, H / 2 + (fal - hb) * v * H             # y: dónde está en pantalla la panza del muro
            if y > 0:
                q = cv2.warpAffine(tl, np.float64([[2 * E, 0, 0], [0, 2 * E, (y - alto) * E]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
                a = al * suave(entre(fal, .5, 1.1)) * suave(entre(t, 973.5, 978))
                n = n * (1 - q[..., 3:] * a) + q[..., :3] * (a * (.5 + 1.0 * entre(fal, 1, 3.6)))
        return n
