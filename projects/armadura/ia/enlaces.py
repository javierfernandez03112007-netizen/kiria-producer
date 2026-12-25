"""Enlaces de la versión 4: los momentos en que se pasa de una toma a otra SIN corte y hacen falta capas (Javi, 25-12: «que no haya cortes entre sesiones y que sea fluido»).

  Toque     el guante llega, le toca el dedo, salta una chispa grande y el guante se abre sobre su brazo          (n2 → n3)
  Baja      baja el brazo ya puesto y es el que le cuelga en la toma siguiente                                      (n3 → n6)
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


def rellena(im, falta):
    """Rellena lo que falta (0–1) con lo de alrededor, de lo grueso a lo fino: sirve para lo liso y lo borroso."""
    p = [(im * (1 - falta)[..., None], 1 - falta)]
    while min(p[-1][1].shape) > 4:
        p.append(tuple(cv2.pyrDown(q) for q in p[-1]))
    r = p[-1][0] / np.maximum(p[-1][1], 1e-4)[..., None]
    for c, m in reversed(p[:-1]):
        r = cv2.pyrUp(r, dstsize=(c.shape[1], c.shape[0]))
        a = np.clip(m, 0, 1)[..., None]
        r = r * (1 - a) + c / np.maximum(m, 1e-4)[..., None] * a
    return r


def alisa(im, falta, n=900):
    """Rellena una zona pequeña con la piel más lisa que une su borde (Laplace): solo mira lo que tiene pegado."""
    y, x = np.where(falta)
    a, b, c, d = max(0, y.min() - 2), y.max() + 3, max(0, x.min() - 2), x.max() + 3
    r, m = im[a:b, c:d].copy(), falta[a:b, c:d]
    r[m] = np.median(r[cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~m], 0)
    k = np.float32([[0, .25, 0], [.25, 0, .25], [0, .25, 0]])
    for _ in range(n):
        r[m] = cv2.filter2D(r, -1, k, borderType=cv2.BORDER_REPLICATE)[m]
    im = im.copy()
    im[a:b, c:d] = r
    return im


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

    def figura(s, f, E, w, h):
        """Alguien que va en su propia capa, a tamaño completo aunque el fondo vaya muy movido: (color x recorte, recorte, luz que suma) o None."""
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
        e = s.figura(f, E, w, h)
        if e is not None:
            suma = (suma + e[2]) * (1 - e[1]) + e[0]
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
    TROZOS = [([(370, 720), (500, 720), (500, 800), (458, 920), (380, 860), (365, 800)], (-12, -32), -3.0, .020),
              ([(290, 700), (395, 700), (395, 800), (372, 860), (300, 860), (280, 790)], (-11, -42), -2.2, .025),
              ([(205, 750), (290, 745), (300, 860), (225, 905), (200, 870)], (-25, -32), 2.4, .025),
              ([(130, 835), (225, 845), (230, 905), (200, 935), (135, 1040)], (-42, -15), -3.4, .02),
              ([(140, 1040), (200, 935), (300, 860), (372, 860), (380, 880), (330, 990), (250, 985)], (-20, -14), -1.6, .05),
              ([(330, 990), (380, 880), (460, 920), (470, 960), (420, 1010), (400, 1060)], (26, 2), 2.0, .03),
              ([(400, 1060), (420, 1010), (470, 955), (620, 940), (620, 1050), (540, 1080), (470, 1150), (400, 1180)], (36, 10), 4.2, .03),
              ([(-20, 1040), (140, 1040), (250, 985), (290, 1010), (130, 1200), (-20, 1300)], (-36, -8), -2.8, .06),
              ([(130, 1200), (290, 1010), (400, 1060), (400, 1180), (350, 1300), (180, 1220)], (27, 27), 1.4, .035),
              ([(-20, 1300), (130, 1200), (180, 1220), (180, 1330), (200, 1720), (-20, 1760)], (-26, 26), -2.0, .04),
              ([(180, 1330), (180, 1220), (350, 1300), (345, 1430), (260, 1740), (200, 1720)], (31, 36), 2.6, .04)]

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
        if t < s.CAMBIO - .5:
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
        elif t < s.FUERA:
            r = s.detras(t, f, E, w, h, X, Y, I)
        if t >= s.CAMBIO - .5:
            m = s.brazo(t, f, E)
            im = s.guarda(('d3', f), lambda: cv2.LUT(s.im('d3')(f - 165), LUT))
            o = 1 - (1 - s.guarda('orla', s.borde_brazo, 9)) * (1 - suave(entre(t, 176, 181)))
            im = s.lleva(im, m, w, h) * cv2.warpAffine(o, s.S.adapta(m, .25, 0), (w, h), flags=cv2.INTER_LINEAR)[..., None]
            luz = luces.bano(X, Y, x, y, 1.6, 300, .8, 600) * max(0, I) * (1 - entre(t, 171, 176))
            im = im * suave(entre(t, s.CAMBIO - .5, s.CAMBIO + .5)) * (1 + luz[..., None] * np.float32([1.12, 1.0, .88]))
            if t < s.FUERA:                                 # el brazo tapa lo que tiene detrás, y las placas del guante pasan por delante
                r = r * (1 - np.clip(im.max(2) * 8, 0, 1)[..., None]) + im
                r = s.saltan(r, t, f, E, w, h, X, Y, I)
            else:
                r = r + im
        # el destello
        if I > .02:
            k = I * (.55 if t < s.HIT - .1 else 1)
            r = r + luces.chispazo(X, Y, x, y, min(1.5, .75 * k), .45 + .62 * min(3.2, k), raya=min(1, .5 * k), velo=.5 + .5 * min(3, k), giro=.7 * int(f)) * (1 - .9 * entre(t, 171.5, 176))
        return r

    FUERA = 177.6                                           # ya no queda nada del plano anterior

    def bajada(s, t, f):
        """Cuánto se ha movido la cámara (en la pantalla) desde el guante hacia el brazo."""
        a, b = (s.brazo(u, f, 1.0) for u in (s.CAMBIO - .5, t))
        return (b[:, :2] - a[:, :2]) @ s.MU0 + b[:, 2] - a[:, 2]

    def detras(s, t, f, E, w, h, X, Y, I):
        """Él no desaparece con el destello: la cámara baja al brazo y él se queda detrás, sale por arriba, cada vez más desenfocado y más a oscuras."""
        _, gu, q, _ = s.camaras(t, f, E)
        d = s.bajada(t, f)
        m = s.S.matriz(s.zoom(t) * (1 + .30 * suave(entre(t, s.CAMBIO, s.FUERA))), 0, s.DEDO, q + .9 * d, t, s.sacude(f), E)

        def hace():
            lejos = cv2.resize(s.el(s.reloj(f))[1], (W // 4, H // 4), interpolation=cv2.INTER_AREA)
            g = 22 * suave(entre(f, 169, 176)) / 4
            y = (np.arange(H // 4, dtype=np.float32) * 4 + 2)[:, None, None]
            return (cv2.GaussianBlur(lejos, (0, 0), g) if g > .3 else lejos), np.repeat(1 - suave((y - 600) / 110), W // 4, 1).astype(np.float32)
        im, cara = s.guarda(('detras', f), hace, 4)
        im, cara = s.lleva(im, m, w, h, .25, cv2.BORDER_REPLICATE), s.lleva(cara, m, w, h, .25, cv2.BORDER_REPLICATE)
        lento, pronto = 1 - suave(entre(t, s.CAMBIO, s.FUERA)), 1 - suave(entre(t, s.CAMBIO - .5, s.CAMBIO + 1.4))        # su mano y su brazo de antes se van con el destello
        r = im * (cara * lento + (1 - cara) * pronto)[..., None]
        r = r * (1 + (luces.bano(X, Y, s.X, s.Y, 0, 1, .62, 520) * I)[..., None] * np.float32([1.12, 1.0, .88]))
        if pronto > 0:
            (_, ch), _, _ = s.guante(s.reloj(t))
            r += s.lleva(ch, gu, w, h) * pronto
        return r

    def saltan(s, r, t, f, E, w, h, X, Y, I):
        """Las placas del guante salen disparadas hacia la cámara y dejan ver el brazo que hay debajo."""
        v = max(0.0, t - s.CAMBIO)
        op = 1 - suave(entre(v, 1.6, 5.2))
        if op <= 0:
            return r
        _, gu, _, _ = s.camaras(t, f, E)
        gu = gu.copy()
        gu[:, 2] += s.bajada(t, f) * E
        (g, _), _, _ = s.guante(s.reloj(t))
        lg = (1 + (luces.bano(X, Y, s.X, s.Y, 1.9, 230, .8, 420) * I)[..., None] * np.float32([1.12, 1.0, .88]))
        return s.trozos(r, g, gu, t - (s.HIT + 1.6) + 6.2 * (v / 4) ** 1.5, lg, w, h, E, op, 7 * entre(f, 170, 174))

    def borde_brazo(s):
        """Borde difuminado del plano del brazo; por arriba, solo donde está el haz (los dedos llegan casi al borde)."""
        o = s.S.orla((180, 1, 90, 200), 0)
        y, x = np.mgrid[0:H // 4, 0:W // 4].astype(np.float32) * 4 + 2
        return (o * (1 - (1 - suave(y / 420)) * (1 - suave((x - 560) / 160)))).astype(np.float32)

    def trozos(s, r, g, gu, d, lg, w, h, E, op=1.0, foco=0):
        """El guante se abre en sus placas, que salen hacia los lados girando (op = cuánto se ven; foco = desenfoque de lo que ya está muy cerca)."""
        tr, k = s.guarda('trozos', lambda: s.corta(), 9), 1
        if foco > 0:
            tr, k = s.guarda(('trozos', foco), lambda: [(cv2.GaussianBlur(cv2.resize(p, (W // 2, H // 2), interpolation=cv2.INTER_AREA), (0, 0), foco / 2), c) for p, c in tr], 9), .5
        G = np.vstack([gu, [0, 0, 1]])
        m0 = np.vstack([s.M[20], [0, 0, 1]])
        for (mas, c), (_, v, gi, cr) in zip(tr, s.TROZOS):
            d2 = d + .10 * d * d
            z, an = 1 + cr * d2, np.radians(gi * d2)
            R = z * s.S.rot(an)
            T = np.eye(3)
            T[:2, :2], T[:2, 2] = R, c - R @ c + np.float64(v) * d2 * .62
            q4 = s.lleva(mas, (G @ T)[:2], w, h, k) * op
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


# ---------------------------------------------------------------- el brazo baja
class Baja(Enlace):
    """211–228. Con el puño ya cerrado, baja el brazo (n3) mientras la cámara se aparta: gira por el codo y acaba siendo, exactamente, el guantelete que le cuelga al lado en la toma siguiente (n6). Él aparece alrededor
    y la cámara corre hacia el otro brazo, donde ya le están llegando las piezas (225)."""
    f0, f1 = 211, 229
    CODO3, MU3 = np.float64([180, 1350]), np.float64([765, 540])           # codo y muñeca en n3
    CODO6, MU6 = np.float64([870, 1290]), np.float64([945, 1605])           # los mismos, colgando, en n6
    HUECO = [(770, 1130), (985, 1130), (1090, 1260), (1090, 1930), (770, 1930), (735, 1560), (725, 1330)]

    def muestras(s, f, E):
        return 6 if f < 212 else (44 if E > .5 else 20) if f < 223 else 20 if f < 226 else 5

    def hueco(s):
        m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [np.int32(s.HUECO)], 255)
        return cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 16)[..., None]

    def tambien(s, f, E, imagenes):
        if f < 225:
            return []
        o = s.S.OBT / 2
        return [imagenes('d6').brasas(f - 225, s.lado(f - o, f, E), s.lado(f + o, f, E), 1.0)]

    def lado(s, t, f, E, M=False):
        """Matriz de n6 a la pantalla: primero el lado del guantelete; luego corre hacia el otro brazo."""
        S = s.S
        sac = S.sacude('d6', f, t) if f >= 225 else np.zeros(2)
        c1, z1, g1 = S.camara('d6', max(t, 225), sac)
        e = suave(entre(t, 217.5, 226.5))
        z0 = float(np.exp(curva(t, [(211, np.log(2.55)), (222, np.log(2.0))])))
        c0 = np.float64([815, 1372 + 300 * (1 - suave(entre(t, 211.5, 219)))])                       # la otra mano entra por arriba, no aparece
        c = c0 * (1 - e) + c1 * e
        z = float(np.exp(np.log(z0) * (1 - e) + np.log(z1) * e))
        return S.matriz(z, g1 * e, c, np.float64([W / 2, H / 2]), t, sac, E)

    def pinta(s, t, f, E, w, h):
        S = s.S
        B = s.lado(t, f, E)
        k = f - 225
        im6 = s.guarda(('n6', f), lambda: cv2.LUT(s.im('d6')(max(k, 0) if k >= 0 else k), LUT), 3)
        ya = suave(entre(t, 220.4, 222.6))                  # el brazo que baja y el que cuelga, ya superpuestos
        if ya < 1:
            im6 = im6 * (1 - s.guarda('hueco', s.hueco) * (1 - ya))
        r = s.lleva(im6, B, w, h) * suave(entre(t, 212.5, 218.5))
        if ya >= 1:
            return r
        # el brazo
        def hace():
            lin = cv2.LUT(s.im('d3')(f - 165), LUT)
            c = S.indices('d3')[0]
            m = mate.lee('n3_p', int(np.clip(round(c[min(len(c) - 1, f - 165)]), 60, 72)))[..., None]
            peq = lambda z: cv2.resize(z, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
            g = np.clip(cv2.dilate(peq(m[..., 0]), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) * 1.6, 0, 1)
            fondo = cv2.resize(cv2.GaussianBlur(rellena(peq(lin), g), (0, 0), 8), (W, H), interpolation=cv2.INTER_LINEAR)          # el haz de luz de detrás, sin el hueco del brazo
            g = cv2.resize(cv2.GaussianBlur(g, (0, 0), 7), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
            g = np.clip((g - .35) / .6, 0, 1)
            return np.dstack([lin * m, m]).astype(np.float32), (lin * (1 - g) + fondo * g).astype(np.float32)
        cap, fondo = s.guarda(('n3', f), hace, 2)
        c3, z3, g3 = S.camara('d3', min(t, 225), np.zeros(2))
        A0 = S.matriz(z3, g3, c3, np.float64([W / 2, H / 2]), t, np.zeros(2), E)
        d3, d6 = s.MU3 - s.CODO3, s.MU6 - s.CODO6
        an, es = np.arctan2(d6[1], d6[0]) - np.arctan2(d3[1], d3[0]), np.hypot(*d6) / np.hypot(*d3)
        L = lambda m, p: m[:, :2] @ p + m[:, 2]
        u = entre(t, 211.2, 221.6)
        e = suave(u) ** 1.15
        q0, q1 = L(A0, s.CODO3), L(B, s.CODO6)
        q = q0 + (q1 - q0) * e
        z0, z1 = np.hypot(A0[0, 0], A0[1, 0]), np.hypot(B[0, 0], B[1, 0]) * es
        z = float(np.exp(np.log(z0) * (1 - e) + np.log(z1) * e))
        g0, g1 = np.arctan2(A0[1, 0], A0[0, 0]), np.arctan2(B[1, 0], B[0, 0]) + an
        R = z * S.rot(g0 + (g1 - g0) * e)
        m = np.column_stack([R, q - R @ s.CODO3])
        r = r + s.lleva(fondo, A0, w, h) * (1 - suave(entre(t, 211.5, 216.5)))
        a = s.lleva(cap, m, w, h) * (1 - ya)
        return r * (1 - a[..., 3:]) + a[..., :3]


# ---------------------------------------------------------------- la estratosfera
class Estratos(Enlace):
    """845–1005. Él ya ha salido del plano: se queda la columna de polvo y luz; la cámara sube por ella, atraviesa las nubes y aparece la Tierra con el Sol a punto de salir (885); una estela cruza el horizonte, viene hacia
    nosotros y es él (≈ 903). Se queda flotando delante del planeta, gira, se lanza contra la cámara (≈ 977), y la cámara cae con él por las nubes hasta el plató, donde aterriza (1005)."""
    f0, f1 = 845, 1005
    SALE, ABRE, LLEGA, GIRA, PASA, CAE = 850, 885, 905, 945, 976.5, 992
    YH = 900
    chispas = [('ascuas', 846 / FPS, 853 / FPS, 26, 3)]
    SUELTA = [(18, 612, 415, 20, 50), (22, 606, 428, 24, 60), (26, 592, 452, 32, 66), (30, 585, 480, 38, 68), (33, 580, 486, 50, 70), (37, 576, 488, 66, 70), (40, 578, 488, 66, 70)]

    # lo que el recorte pierde en el giro (brazo, manos y piernas movidas): fotograma del clip → contornos, en px del clip (x, y, x, y…)
    FALTA = {
        20: [(919, 875, 932, 962, 936, 1050, 939, 1125, 935, 1175, 920, 1209, 902, 1205, 892, 1175, 875, 1200, 854, 1188, 855, 1138, 865, 1094, 875, 1069, 862, 1025, 831, 1006, 806, 988, 862, 912)],
        21: [(905, 875, 932, 925, 944, 988, 948, 1050, 948, 1106, 942, 1162, 932, 1212, 919, 1262, 900, 1262, 886, 1222, 868, 1259, 844, 1265, 844, 1225, 859, 1169, 869, 1119, 865, 1081, 840, 1062, 810, 1038, 805, 1006, 855,
            938)],
        22: [(879, 880, 919, 921, 941, 972, 948, 1025, 944, 1069, 938, 1119, 922, 1181, 911, 1238, 899, 1285, 884, 1315, 871, 1345, 852, 1348, 849, 1328, 835, 1338, 815, 1332, 821, 1290, 844, 1248, 859, 1202, 864, 1162, 854,
            1128, 826, 1106, 798, 1078, 782, 1031, 798, 988, 835, 906)],
        23: [(931, 1025, 930, 1081, 925, 1128, 918, 1169, 901, 1219, 886, 1265, 872, 1315, 854, 1352, 836, 1379, 821, 1369, 812, 1348, 799, 1378, 779, 1372, 784, 1338, 809, 1298, 824, 1252, 832, 1210, 826, 1175, 804, 1156,
            782, 1128, 778, 1098, 815, 1050), (226, 1179, 208, 1222, 170, 1258, 145, 1298, 138, 1335, 145, 1365, 170, 1368, 201, 1348, 226, 1354, 226, 1398, 248, 1412, 276, 1405, 305, 1375, 335, 1338, 372, 1300, 401, 1272,
            401, 1172)],
        24: [(874, 940, 902, 981, 921, 1019, 932, 1055, 929, 1100, 918, 1134, 918, 1178, 908, 1221, 885, 1260, 871, 1305, 866, 1342, 855, 1384, 832, 1408, 806, 1438, 782, 1464, 768, 1452, 782, 1422, 770, 1428, 754, 1418, 764,
            1390, 789, 1359, 809, 1321, 819, 1280, 809, 1252, 785, 1228, 772, 1190, 760, 1159, 752, 1121, 740, 1065, 789, 996), (249, 1222, 230, 1272, 249, 1310, 224, 1360, 202, 1398, 205, 1429, 230, 1432, 261, 1410, 286,
            1372, 318, 1329, 349, 1291, 368, 1248, 368, 1160, 268, 1179)],
        25: [(892, 1015, 910, 1050, 918, 1096, 911, 1142, 895, 1178, 892, 1215, 881, 1259, 870, 1300, 846, 1335, 832, 1366, 809, 1404, 784, 1446, 755, 1480, 725, 1502, 706, 1495, 716, 1468, 744, 1428, 764, 1384, 779, 1342,
            786, 1302, 779, 1262, 755, 1238, 744, 1200, 732, 1171, 725, 1142, 728, 1084, 812, 1052), (181, 1189, 144, 1226, 94, 1276, 62, 1320, 58, 1358, 75, 1378, 112, 1370, 144, 1364, 162, 1389, 148, 1426, 160, 1450, 194,
            1450, 231, 1426, 269, 1389, 306, 1345, 344, 1330, 388, 1332, 431, 1314, 500, 1282, 550, 1239, 525, 1208, 362, 1145, 300, 1145, 250, 1158)],
        26: [(882, 1165, 865, 1205, 858, 1252, 854, 1292, 848, 1330, 832, 1366, 812, 1404, 788, 1441, 762, 1484, 738, 1522, 704, 1555, 681, 1555, 681, 1528, 704, 1490, 719, 1452, 731, 1415, 739, 1378, 744, 1338, 732, 1296,
            712, 1268, 702, 1228, 692, 1196, 692, 1138, 792, 1115), (160, 1176, 122, 1220, 60, 1270, 22, 1308, 8, 1351, 22, 1376, 60, 1376, 110, 1382, 108, 1420, 98, 1451, 129, 1460, 172, 1432, 222, 1389, 260, 1351, 298,
            1339, 329, 1326, 360, 1322, 435, 1270, 422, 1220, 348, 1139, 235, 1151)],
        27: [(850, 1209, 830, 1255, 824, 1296, 818, 1334, 810, 1361, 788, 1401, 758, 1444, 720, 1496, 688, 1541, 655, 1585, 628, 1608, 604, 1605, 606, 1580, 631, 1545, 654, 1498, 674, 1452, 694, 1412, 706, 1371, 711, 1330,
            704, 1305, 688, 1275, 675, 1240, 682, 1190, 760, 1152), (226, 1264, 195, 1301, 145, 1332, 95, 1364, 64, 1401, 58, 1439, 76, 1460, 114, 1458, 158, 1426, 201, 1389, 226, 1351, 270, 1339, 332, 1332, 332, 1295, 282,
            1258)],
        28: [(765, 1346, 749, 1415, 720, 1466, 686, 1511, 648, 1555, 610, 1599, 580, 1624, 554, 1618, 564, 1588, 595, 1546, 624, 1502, 645, 1452, 664, 1402, 659, 1378, 690, 1302), (199, 1282, 168, 1314, 105, 1339, 55, 1364,
            18, 1395, 1, 1426, 1, 1470, 30, 1464, 80, 1439, 130, 1408, 180, 1376, 230, 1351, 280, 1345, 318, 1326, 255, 1295)],
        29: [(194, 1261, 150, 1268, 88, 1261, 25, 1286, 0, 1311, 0, 1392, 50, 1392, 112, 1374, 162, 1349, 212, 1342, 262, 1324, 288, 1311, 225, 1292), (593, 1227, 556, 1310, 563, 1386, 577, 1421, 532, 1477, 472, 1532, 486,
            1577, 445, 1595, 410, 1650, 407, 1671, 452, 1668, 493, 1629, 542, 1577, 604, 1539, 681, 1477, 702, 1407, 618, 1268)],
        30: [(91, 1068, 60, 1124, 22, 1168, 0, 1186, 0, 1355, 60, 1330, 110, 1305, 160, 1299, 222, 1292, 285, 1268, 360, 1242, 310, 1218, 254, 1168, 248, 1118, 266, 1086, 185, 1068), (532, 1268, 495, 1317, 499, 1386, 529,
            1421, 485, 1470, 432, 1504, 418, 1560, 363, 1585, 293, 1588, 296, 1602, 356, 1604, 310, 1660, 310, 1677, 349, 1674, 404, 1636, 453, 1588, 495, 1546, 571, 1504, 620, 1435, 613, 1268)],
        31: [(45, 1130, 8, 1168, 0, 1192, 0, 1261, 58, 1255, 108, 1242, 158, 1249, 208, 1242, 264, 1230, 276, 1205, 251, 1118, 208, 1080, 108, 1080), (489, 1224, 475, 1289, 441, 1317, 443, 1372, 475, 1386, 427, 1456, 399,
            1491, 357, 1518, 302, 1574, 253, 1595, 218, 1588, 221, 1604, 267, 1609, 232, 1650, 216, 1671, 232, 1682, 281, 1664, 329, 1622, 378, 1581, 427, 1539, 496, 1498, 545, 1456, 579, 1407, 628, 1386, 566, 1310)],
        32: [(452, 1268, 421, 1310, 382, 1359, 393, 1382, 421, 1386, 366, 1428, 338, 1463, 296, 1491, 254, 1539, 206, 1577, 160, 1588, 160, 1650, 206, 1629, 268, 1588, 324, 1549, 379, 1525, 435, 1498, 484, 1463, 518, 1424,
            574, 1386, 518, 1310), (170, 1580, 130, 1620, 100, 1650, 105, 1665, 140, 1660, 180, 1640)],
        33: [(341, 1381, 324, 1399, 285, 1436, 243, 1471, 195, 1520, 160, 1548, 160, 1582, 216, 1554, 271, 1531, 327, 1510, 368, 1496, 403, 1464, 438, 1427, 459, 1409, 410, 1360), (170, 1540, 110, 1575, 50, 1595, 0, 1605, 0,
            1650, 40, 1635, 100, 1600, 170, 1575)],
        34: [(259, 1374, 217, 1404, 160, 1457, 160, 1520, 217, 1513, 272, 1506, 321, 1471, 370, 1443, 418, 1422, 404, 1374, 321, 1353), (175, 1400, 130, 1430, 105, 1455, 110, 1480, 175, 1515)],
        35: [(177, 1339, 160, 1353, 160, 1471, 218, 1464, 267, 1443, 302, 1427, 281, 1381, 232, 1353), (175, 1400, 120, 1410, 60, 1425, 60, 1445, 120, 1460, 175, 1470)],
        52: [(302, 1507, 309, 1542, 336, 1584, 371, 1625, 441, 1660, 552, 1674, 600, 1667, 566, 1625, 524, 1584, 489, 1528, 471, 1500, 399, 1486)],
        53: [(310, 1479, 241, 1493, 243, 1535, 268, 1577, 310, 1625, 393, 1660, 477, 1681, 553, 1713, 504, 1674, 470, 1632, 460, 1604, 484, 1577, 449, 1528, 421, 1493, 418, 1424, 407, 1375, 382, 1354, 352, 1452)],
        55: [(125, 1470, 105, 1526, 117, 1609, 167, 1707, 222, 1759, 328, 1759, 319, 1665, 300, 1582, 278, 1498, 300, 1387, 222, 1359)],
        57: [(0, 1318, 0, 1759, 72, 1759, 114, 1665, 142, 1554, 183, 1457, 169, 1387, 128, 1318)],
    }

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
    def vista(s):
        return np.load(os.path.join(s.D, 'vista.npy')).astype(np.float32)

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

    def recorte(s, j):
        """El recorte del fotograma j del clip, con los trozos movidos que la red no vio."""
        m = mate.lee('n12_p', j)
        if j in s.FALTA:
            z = np.zeros((H, W), np.uint8)
            for p in s.FALTA[j]:
                cv2.fillPoly(z, [np.int32(p).reshape(-1, 2)], 255)
            m = np.maximum(m, cv2.GaussianBlur(z, (0, 0), 5).astype(np.float32) / 255)
        return m

    def hombre(s, c):
        def hace():
            v = s.S.clip('n12_p.mp4')
            j = min(71, int(c))
            u = c - j
            im = v[j] if u < .04 else s.S.M2.medio(v[j], v[j + 1], u)
            m = s.recorte(j)
            if u >= .04:
                a, b = (cv2.cvtColor((s.recorte(i) * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR) for i in (j, j + 1))
                m = s.S.M2.medio(a, b, u)[..., 0].astype(np.float32) / 255
            lin = cv2.LUT(im, LUT)
            T = s.mueve(c)
            fon = cv2.warpAffine(s.plano(), T, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
            m = m[..., None]
            luz = (lin - fon) * (1 - m)
            if 18 <= c < 40:                                # una llama suelta que se inventó la IA encima de su espalda: no se suma (luego se funde con los chorros)
                x, y, rx, ry = (float(np.interp(c, *zip(*[(p[0], p[i]) for p in s.SUELTA]))) for i in (1, 2, 3, 4))
                X, Y = luces.rejilla(W, H, 1)
                d = np.sqrt(((X - x) / rx) ** 2 + ((Y - y) / np.where(Y < y, 1.5 * ry, ry)) ** 2)
                q = (np.clip((1.5 - d) / .5, 0, 1) * min(1, (c - 18) / 2, (40 - c) / 2)).astype(np.float32)
                peq = lambda z: cv2.resize(z, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
                cie = cv2.resize(alisa(peq(luz.astype(np.float32)), peq(d.astype(np.float32)) < 1.5), (W, H), interpolation=cv2.INTER_LINEAR)
                luz = luz + (np.minimum(luz, cie) - luz) * q[..., None]                              # solo quita luz, nunca pone
            # lo que va con él (chorros y halo) y lo que es del cielo del clip, que entra despacio
            peq = lambda z: cv2.resize(z, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
            z = cv2.GaussianBlur(np.maximum(cv2.dilate(peq(m[..., 0]), np.ones((13, 13), np.uint8)), np.clip(peq(luz.max(2)) / .05 - .4, 0, 1)), (0, 0), 5)
            suyo = cv2.resize(np.clip(z * 1.5, 0, 1), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
            luz = np.dstack([luz, suyo])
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

    TOCA = 996.5                                            # los pies tocan el suelo
    # él, mientras la cámara le alcanza cayendo: (t, dx, dy, tamaño, giro) respecto a donde aterriza
    ALCANZA = [(979, 95, 1720, 1.62, -12), (981.5, 60, 900, 1.38, -9), (984.5, 24, 250, 1.17, -4.5), (988, 6, 40, 1.05, -1.4), (992.5, 0, 0, 1.0, 0), (996.5, 0, 0, 1.0, 0)]

    def bajada(s, t):
        """Lo que falta para llegar al plató al caer, en alturas de pantalla: 0 al llegar, con un pequeño rebote de la cámara."""
        if t >= s.TOCA:
            return -.0145 * np.exp(-(t - s.TOCA) / 2.6) * np.sin((t - s.TOCA) * .85)
        v = lambda q: np.interp(q, [971, 975, 979, 985, 990, 994, 996.5, 996.6], [0, .08, .27, .30, .27, .19, .13, 0])
        return s.tabla('baja', s.TOCA, v) - s.tabla('baja', t, v)

    def cayendo(s, f):
        """Su capa en el aterrizaje (n13): (color x recorte, recorte), la luz de sus chorros y la que deja en el suelo."""
        def hace():
            k = f - s.S.TOMAS['d13']['ini']
            x = s.S.indices('d13')[0]
            lin = cv2.LUT(s.im('d13')(k), LUT)
            m = mate.lee('n13_p', int(round(x[k])))[..., None]
            luz = np.maximum(0, lin - s.plato()) * (1 - m)
            y = (np.arange(H, dtype=np.float32) + .5)[:, None, None]
            corte = float(np.interp(x[k], [0, 13, 15, 18], [1400, 1400, 1350, 1330]))                 # por encima, sus chorros, que van con él; por debajo, polvo y reflejos, que son del suelo
            su = suave((y - corte) / 130)
            ch = np.maximum(0, luz - .006) * (1 - suave((y - corte + 110) / 260)) * suave((y - 760) / 160) * (1 - suave(entre(x[k], 13.5, 16)))                # los apaga justo antes de tocar
            peq = lambda z: cv2.resize(z, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
            hueco = cv2.dilate(peq(m[..., 0]), np.ones((9, 9), np.uint8))                              # el polvo no lleva el hueco de sus piernas
            llena = cv2.resize(rellena(peq(luz), np.clip(hueco * 2, 0, 1)), (W, H), interpolation=cv2.INTER_LINEAR)
            g = cv2.resize(np.clip(hueco * 2, 0, 1), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
            return np.dstack([lin * m, m]).astype(np.float32), ch, (luz * (1 - g) + llena * g) * su
        return s.guarda(('cae', f), hace, 2)

    @lru_cache(None)
    def plato(s):
        return np.load(os.path.join(s.D, 'plato.npy')).astype(np.float32)

    def figura(s, f, E, w, h):
        if not 979 <= f < 997:
            return None
        from scipy.interpolate import PchipInterpolator
        S, n = s.S, 24 if f < 985 else 10
        p = np.float64(s.ALCANZA)
        g = s.guarda('alcanza', lambda: PchipInterpolator(p[:, 0], np.column_stack([p[:, 1:3], np.log(p[:, 3]), np.radians(p[:, 4])])))
        cap, luz, _ = s.cayendo(f)
        a, l = np.zeros((h, w, 4), np.float32), np.zeros((h, w, 3), np.float32)
        PE = np.float64([540, 1080])
        for i in range(n):
            t = f + S.OBT * ((i + .5) / n - .5)
            if t >= s.TOCA:                                 # ya en el suelo: va en la propia toma
                continue
            sac = S.sacude('d13', f, t)
            c, z, gi = S.camara('d13', t, sac)
            dx, dy, e, an = g(np.clip(t, p[0, 0], p[-1, 0]))
            q = np.float64([W / 2, H / 2]) + z * S.rot(gi) @ (PE - c) + np.float64([dx, dy])
            m = S.matriz(z * np.exp(e), gi + an, PE, q, t, sac, E)
            a += s.lleva(cap, m, w, h, inter=cv2.INTER_CUBIC if f > 985 and E > .5 else cv2.INTER_LINEAR)
            l += s.lleva(luz, m, w, h)
        azul = 1 - suave(entre(f, 985, 993))                # entre las nubes le da una luz más azul y más baja
        return np.maximum(0, a[..., :3]) / n * (1 - azul * np.float32([.02, .22, .34])), np.clip(a[..., 3:] / n, 0, 1), l / n

    def muestras(s, f, E):
        if f < 849:
            return 3
        if f < 893:
            return 24
        if f < 912:
            return 16 if f < 908 else 8
        if f < 948:
            return 4
        return 8 if f < 970 else 26 if f < 997 else 8

    def rapido(s, f):
        return 856 <= f < 893 or 975 <= f < 997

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
            cl = suave(entre(f, 905.5, 930)) * (1 - suave(entre(f, 970, 977)))                            # cuánto manda el fondo del propio clip (ver pon)
            q = s.guarda(('cielo', round(am, 2), round(cl, 2)), lambda: s.fondo(am, cl), 2)
            cae = s.bajada(970) - s.bajada(t) if t > 970 else 0           # la cámara se vuelca tras él: el planeta se va por arriba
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
                q = s.lleva(q, m, w, h, borde=cv2.BORDER_REFLECT_101)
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
        if t < 912:
            gan = .55 + 1.5 * entre(sub, .8, ab) ** 2 + 5 * s.farol(t, E, w, h)
            for n, v, ini, al in (('lejos', .45, .45, .82), ('cerca', 1.2, .70, .80)):
                a = al * suave(entre(sub, ini, ini + .8)) * (1 - suave(entre(t, 891, 911)))
                if a > 0:                                   # la cima llega arriba del todo al abrirse; luego se hunde y quedan las nubes del planeta
                    r = s.muro(r, n, (sub - ab - .22) * v * H + 700 * suave(entre(t, 888, 911)), False, a, gan, E, w, h)
        return r + s.farol(t, E, w, h) * .55

    def muro(s, r, nom, y, abajo, a, gan, E, w, h):
        """Un muro de nubes, repetido hacia abajo (y = su cima en la pantalla) o hacia arriba (abajo = True: y = su panza)."""
        tl = s.telon(nom)
        alto = tl.shape[0] * 2
        for rep in range(5):
            y0 = y - alto - rep * (alto - 1000) if abajo else y + rep * (alto - 1000)
            if y0 > H or y0 + alto < 0:
                continue
            q = cv2.warpAffine(tl, np.float64([[2 * E, 0, 0], [0, 2 * E, y0 * E]]), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
            r = r * (1 - q[..., 3:] * a) + (q[..., :3] * gan) * a
        return r

    def encima(s, f, E, w, h):
        """Cristales de hielo que pasan a toda velocidad."""
        if 857 <= f < 890:
            v, y, g = (s.subida(f + .5) - s.subida(f - .5)), s.subida(f), suave(entre(f, 857, 864)) * (1 - suave(entre(f, 882, 890)))
        elif 978 <= f < 996:
            v, y, g = (s.bajada(f + .5) - s.bajada(f - .5)), s.bajada(f), suave(entre(f, 979, 983)) * (1 - suave(entre(f, 985, 990)))
        else:
            return None
        r = np.random.default_rng(77)
        c = np.zeros((h, w), np.uint8)
        for _ in range(70):
            x, y0, p, l = r.uniform(-40, W + 40), r.uniform(0, 1.7), r.uniform(.45, 1.9), r.uniform(.25, 1)
            ym = ((y0 + y * p * .8) % 1.7 - .35) * H
            la = abs(v) * p * .8 * H * s.S.OBT / 2 + 2
            cv2.line(c, (int(x * E * 16), int((ym - la) * E * 16)), (int(x * E * 16), int((ym + la) * E * 16)), int(255 * l * min(1, 110 / la) * min(1, .4 + .5 * p)), max(1, int(round((.8 + 1.5 * p) * E))), cv2.LINE_AA, 4)
        c = cv2.GaussianBlur(c.astype(np.float32) / 255, (0, 0), max(.4, .8 * E))
        c = cv2.blur(c, (1, max(1, int(60 * E)) | 1))
        return (c * g * (.10 if E > .5 else .05))[..., None] * np.float32([1.0, .80, .66])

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

    def fondo(s, am, cl):
        import planeta
        c = s.tierra()
        p = s.plano() if cl > .995 else s.vista() * (1 - cl) + s.plano() * cl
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
        # al final pasa rozando la cámara, por debajo
        pasa = max(0.0, t - 970)
        z2 = float(np.exp(.050 * pasa ** 1.75))
        an = np.radians(-32 * (1 - suave(entre(t, 893, 905))) - 1.1 * pasa)
        M0 = np.float64([W / 2, H / 2])
        an2 = PE if not pasa else np.float64([640, 740])    # se agranda desde el casco
        q0 = M0 + z * (np.float64([x, y]) + an2 - PE - M0) + np.float64([70, 560]) * (z2 - 1)
        m = S.matriz(z * e * z2, an, an2, q0, t, np.zeros(2), E)
        if t < 904:                                         # todavía es una estela
            r = s.estela(r, t, E, w, h, base)
        g = min(1, e * 7)
        a = s.lleva(cap, m, w, h)
        if pasa > 0:                                        # desenfocado de tan cerca
            sg = min(30, 1.1 * pasa ** 1.6) * E
            a = cv2.GaussianBlur(a, (0, 0), sg) if sg > .5 else a
        l = s.lleva(luz, m, w, h)
        l, su = l[..., :3], l[..., 3:]
        cl = suave(entre(t, 905.5, 930))                    # las nubes del clip, más definidas que las del fondo limpio: entran poco a poco
        l = l * (su + (1 - su) * cl) * suave(entre(e, .05, .4))
        l = np.maximum(l, np.minimum(l, 0) * max(cl, suave(entre(t, 903, 912))))         # lo que el fondo tenía de más solo se resta cuando está en su sitio exacto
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
        """El fondo: las nubes y luego el plató, que suben. Él va aparte (figura), hasta que toca el suelo."""
        S = s.S
        fal = s.bajada(t)
        n = r * (1 - suave(entre(t, 978, 981)))
        if fal < 1.8:
            k = f - S.TOMAS['d13']['ini']
            sac = S.sacude('d13', f, t)
            c, z, g = S.camara('d13', t, sac)
            m = S.adapta(S.matriz(z, g, c, np.float64([W / 2, H / 2 + fal * H]), t, sac, E), 1, 1500)
            if t < s.TOCA:
                q = s.guarda('plato_haz', lambda: con_haz(s.plato(), 1500))
                n = cv2.warpAffine(q, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
                if fal < .6:                                # la luz de sus chorros en el suelo
                    n = n + s.lleva(s.cayendo(f)[2], S.matriz(z, g, c, np.float64([W / 2, H / 2 + fal * H]), t, sac, E), w, h) * suave(entre(-fal, -.6, -.05))
            else:
                q = s.guarda(('n13', f), lambda: con_haz(cv2.LUT(s.im('d13')(k), LUT), 1500), 2)
                n = cv2.warpAffine(q, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        ni = suave(entre(fal, .7, 1.7)) * suave(entre(t, 975, 979)) * .7
        if ni > 0:
            n = n * (1 - ni) + np.float32([.066, .035, .0195]) * (ni * (.2 + 1.1 * entre(fal, 1, 3.6) ** 1.5))
        for nom, v, hb, al in (('lejos', .45, 1.15, .82), ('cerca', 1.2, .9, .80)):
            a = al * suave(entre(fal, .75, 1.35)) * suave(entre(t, 973.5, 978))
            if a > 0:                                       # la panza del muro queda por encima al llegar
                n = s.muro(n, nom, H / 2 + (fal - hb) * v * H, True, a, .5 + 1.0 * entre(fal, 1, 3.6), E, w, h)
        return n
