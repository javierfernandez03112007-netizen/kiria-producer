"""Tercera versión del vídeo: UNA SOLA TOMA (Javi, 24-12: «algo igual pero sin cortes y sin caras exageradas mías»). No gasta: usa los clips ya pagados.

    /opt/vis/bin/python seguido.py [SALIDA=armadura4] [--sin-musica]
    /opt/vis/bin/python seguido.py --tira F0 F1 PASO OUT.jpg [F0 F1 PASO OUT.jpg …]        solo mirar: esos fotogramas en pequeño, sin montar nada
    /opt/vis/bin/python seguido.py --exporta  y luego  /opt/mus/bin/python nitido.py        rehace al doble de tamaño lo que la cámara mira muy de cerca (≈ 7 s por fotograma)

Idea: todos los planos son él sobre negro con luz desde arriba, así que caben en un mismo espacio. Una cámara virtual lo recorre sin parar y pasa de uno a otro de tres maneras:
  · zoom anidado: un plano está DENTRO del siguiente (las botas de cerca dentro del cuerpo entero, la cara dentro de la visera); se alinean por un punto y una escala comunes.
  · mapa: los planos están uno al lado del otro en lo negro y la cámara barre de uno a otro (alrededor de él, de la cintura a los pies, hacia el cielo).
  · a través: la cámara entra en lo oscuro (la visera, el pecho) y sale en otro sitio.
El desenfoque es el de una cámara de verdad: cada fotograma promedia muchas posiciones de la cámara, en luz lineal. Los planos y las uniones están en planos3.py, en fotogramas del vídeo.
"""
import hashlib
import json
import os
import subprocess
import sys
from functools import lru_cache
from multiprocessing import Pool

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator

import capas
import dentro
import montaje as M1
import montaje2 as M2
import piezas
from hf import OUT
from monta import mezcla_final, sonido

W, H, FPS = 1080, 1920, 24
MED = np.float64([W / 2, H / 2])
OBT = .62                                                   # obturador: parte del fotograma que está abierto (0,5 = cine clásico)
AQUI = os.path.dirname(os.path.abspath(__file__))
LUT = (np.arange(256, dtype=np.float32) / 255) ** 2.2

TOMAS, ORDEN, UNIONES, SILBIDOS = {}, [], [], []


def toma(n, clip, ini, fin, tramos, cam, son=(), golpes=(), capas=(), extra=(), desde=0, vibra=None):
    """ini, fin = fotogramas del vídeo. tramos = (a, b, n, flujo) en fotogramas del clip; el primero empieza en k = desde. cam = (k, x, y, aumento[, giro en grados]). Lo demás, como en planos2.py (k = 0 en ini)."""
    TOMAS[n] = dict(clip=clip, ini=ini, fin=fin, tramos=[tuple(t) + (False,) * (4 - len(t)) for t in tramos], cam=[tuple(c) + (0,) * (5 - len(c)) for c in cam], son=list(son), golpes=list(golpes),
                    capas=list(capas), extra=list(extra), desde=desde, vibra=vibra)
    ORDEN.append(n)


def union(a, b, f0, f1, pa, pb, s, giro=0, p=2.4, curva='s', bomba=0, orden='mapa', wa=None, wb=None, borde=(160, 160), luz=None, blanco=None, silueta=None, techo=(0, 0), telon=None, cortejo=None):
    """De la toma a a la b entre los fotogramas f0 y f1. El punto pa de a y el pb de b son el mismo sitio; un píxel de b mide s píxeles de a; giro = grados que hay que girar b para que case con a.
    p = brusquedad del movimiento; bomba = octavas de aumento de más a mitad de camino; wa/wb = tramo (0–1) en que se apaga a / se enciende b; luz = ganancia por fotograma; blanco = luz sumada.
    borde = px de borde difuminado de cada una: un número o (izquierda, arriba, derecha, abajo), y cada lado puede ser (desde, ancho) para que acabe antes de su borde.
    silueta = (0 o 1, caja x0 y0 x1 y1): esa toma (la de arriba) va recortada por su figura y del resto solo cuentan las luces, para que no se vea su rectángulo negro.
    techo = px que se alarga cada una por arriba (el haz de luz sigue subiendo en vez de cortarse).
    telon = (f0, f1, aumento[, pieza, giro]): una placa del traje pasa pegada al objetivo entre esos fotogramas y tapa el cambio (la del pecho, o una de piezas.py).
    cortejo = (semilla, cuántas): piezas sueltas que cruzan por delante mientras la cámara le da la vuelta, cada una a su distancia."""
    UNIONES.append(dict(a=a, b=b, f0=f0, f1=f1, pa=pa, pb=pb, s=s, giro=giro, p=p, curva=curva, bomba=bomba, orden=orden, wa=wa, wb=wb, borde=borde, luz=luz, blanco=blanco, silueta=silueta, techo=techo, telon=telon, cortejo=cortejo))


ENLACES = []                                                # versión 4: tramos con capas propias (enlaces.py), que mandan sobre tomas y uniones
V = 3 if 'armadura3' in sys.argv else 4                     # qué versión del vídeo se monta
CODIGO_PLANOS = open(os.path.join(AQUI, 'planos%d.py' % V)).read()
exec(CODIGO_PLANOS)
FIN = TOMAS[ORDEN[-1]]['fin']


# ---------- imagen de cada toma ----------
@lru_cache(2)                                               # cada clip ocupa ≈ 600 MB y hay cuatro procesos
def clip(f):
    return M2.lee_clip(f)


@lru_cache(None)
def indices(n):
    """Posición en el clip (con decimales) de cada k, y si hay que crear fotogramas intermedios."""
    p, x, fl = TOMAS[n], [], []
    for a, b, m, flujo in p['tramos']:
        x += [a + (b - a) * i / m for i in range(m)]
        fl += [flujo] * m
    return np.float64(x), fl, (p['tramos'][0][1] - p['tramos'][0][0]) / p['tramos'][0][2], (p['tramos'][-1][1] - p['tramos'][-1][0]) / p['tramos'][-1][2]


class Imagen:
    """Los fotogramas de una toma, con sus arreglos, chispas y destellos ya puestos; también antes de empezar y después de acabar (sigue el clip o aguanta)."""
    def __init__(self, n):
        self.n, self.p = n, TOMAS[n]
        self.pinta = capas.Capas(self.p['capas'])
        self.extra = [getattr(capas, e[0])(*e[1:]) for e in self.p['extra']]
        self.memo = {}

    def __call__(self, k):
        if k not in self.memo:
            if len(self.memo) > 2:
                self.memo.pop(next(iter(self.memo)))
            im = self.arreglada(k)
            self.memo[k] = self.pinta.luces(im, k / FPS) if k >= 0 else im
        return self.memo[k]

    def arreglada(self, k):
        im = self.fuente(k)
        for e in self.extra:
            im = e(im, k)
        return im

    def brasas(self, k, a, b, peso):
        """Lo que necesita capas.brasas para pintar las chispas de esta toma en la pantalla."""
        return self.pinta, k / FPS, a, b, peso

    def fina(self, k):
        """El doble de grande, si nitido.py ya la ha hecho para este fotograma (planos en los que la cámara se acerca mucho); si no, None."""
        v = finas().get((self.n, k)) or self.lenta(k)
        if v is None:
            return None
        x0, y0, g = v
        g = cv2.imread(g) if isinstance(g, str) else g
        base = self.fuente(k)
        r = cv2.resize(base, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        m = np.zeros(g.shape[:2], np.float32)
        m[24:-24, 24:-24] = 1
        m = cv2.GaussianBlur(m, (0, 0), 9)[..., None]
        z = r[y0 * 2:y0 * 2 + g.shape[0], x0 * 2:x0 * 2 + g.shape[1]]
        z[:] = (z * (1 - m) + g * m + .5).astype(np.uint8)
        e = self.arreglada(k)
        d = e.astype(np.int16) - base
        if d.any():
            r = np.clip(r + cv2.resize(d, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR), 0, 255).astype(np.uint8)
        return self.pinta.luces(r, k / FPS) if k >= 0 else r

    def fuente(self, k):
        p = self.p
        if p['clip'] == 'dentro':
            v = interior(p['fin'] - p['ini'])
            return v[min(len(v) - 1, max(0, k))]
        v = clip(p['clip'])
        x, fl, pa, pb = indices(self.n)
        i = k - p['desde']
        if 0 <= i < len(x):
            c, flujo = x[i], fl[i]
        else:
            c, flujo = (x[0] + pa * i, False) if i < 0 else (x[-1] + pb * (i - len(x) + 1), False)
        c = min(len(v) - 1.0, max(0.0, c))
        j = int(np.floor(c + 1e-6))
        u = float(c - j)
        if flujo and .12 < u < .88 and j + 1 < len(v):
            return M2.medio(v[j], v[j + 1], u)
        return v[min(len(v) - 1, int(round(c)))]


    def lenta(self, k):
        """Lo mismo a cámara muy lenta: se rehicieron los fotogramas del clip y aquí salen los de en medio."""
        i = k - self.p['desde']
        x = indices(self.n)[0] if self.p['clip'] != 'dentro' else []
        if not 0 <= i < len(x):
            return None
        j, n = int(x[i] + 1e-6), '@' + self.p['clip'].split('_')[0]
        u, a, b = float(x[i] - j), finas().get((n, j)), finas().get((n, j + 1))
        if a is None or u > .03 and b is None:
            return None
        g = cv2.imread(a[2])
        return a[0], a[1], M2.medio(g, cv2.imread(b[2]), u) if u > .03 else g


SR = os.path.join(OUT, 'sr')


@lru_cache(1)
def finas():
    """Lo que ha dejado nitido.py: {(toma, k): (x0, y0, fichero)}. El nombre lleva de qué fotograma del clip sale, así que si cambia el ritmo no se usa lo viejo."""
    r = {}
    for v in os.listdir(SR) if os.path.isdir(SR) else []:
        if v.endswith('_x2.png'):
            n, k, c, x0, y0, _ = v.split('_')
            if n[0] == '@' or n in TOMAS and marca(n, int(k)) == c:
                r[n, int(k)] = int(x0), int(y0), os.path.join(SR, v)
    return r


def marca(n, k):
    x, _, pa, pb = indices(n)
    i = k - TOMAS[n]['desde']
    return '%s%06d' % (TOMAS[n]['clip'].split('_')[0], round(100 * (x[i] if 0 <= i < len(x) else x[0] + pa * i if i < 0 else x[-1] + pb * (i - len(x) + 1))))


def exporta(margen=28):
    """Deja en SR/base el recorte que ve la cámara en cada fotograma tranquilo y muy ampliado, para que nitido.py lo rehaga al doble. Solo lo que dice CERCA: metal, nunca su cara."""
    os.makedirs(os.path.join(SR, 'base'), exist_ok=True)
    im, hechos = Almacen(), finas()
    for cl, fs, (x0, y0, x1, y1) in CERCA_CLIP:
        for j in fs:
            n = '@' + cl.split('_')[0]
            if (n, j) not in hechos:
                cv2.imwrite(os.path.join(SR, 'base', '%s_%d_c_%d_%d_.png' % (n, j, x0, y0)), clip(cl)[j][y0:y1, x0:x1])
    for f in range(FIN):
        ab, un, _ = disposicion(f, f, 1.0)
        m2 = {n: m for n, m, _ in disposicion(f + .5, f, 1.0)[0]}
        for n, m, peso in ab:
            k = f - TOMAS[n]['ini']
            if peso < .5 or n not in CERCA or not CERCA[n][0] <= k <= CERCA[n][1] or (n, k) in hechos:
                continue
            inv, esq = cv2.invertAffineTransform(m), np.float64([[0, 0, 1], [W, 0, 1], [0, H, 1], [W, H, 1]]).T
            if n in m2 and np.abs(m2[n] @ np.vstack([inv @ esq, np.ones(4)]) - esq[:2]).max() > 34:
                continue                                    # demasiado movido: no se vería
            q = inv @ esq
            x0, y0 = (max(0, int(v) - margen) // 4 * 4 for v in q.min(1))
            x1, y1 = min(W, int(q[0].max()) + margen), min(H, int(q[1].max()) + margen)
            if x1 - x0 < 200 or y1 - y0 < 200:
                continue
            cv2.imwrite(os.path.join(SR, 'base', '%s_%d_%s_%d_%d_.png' % (n, k, marca(n, k), x0, y0)), im(n).fuente(k)[y0:y1, x0:x1])


@lru_cache(1)
def red():
    import onnxruntime as ort
    o = ort.SessionOptions()
    o.intra_op_num_threads = 1
    return ort.InferenceSession('/root/models/seg/u2net_human_seg.onnx', o, providers=['CPUExecutionProvider'])


def figura(im, caja):
    """Máscara (0–1) de la persona dentro de la caja, con el borde pegado a la imagen."""
    x0, y0, x1, y1 = caja
    r = im[y0:y1, x0:x1]
    e = cv2.resize(r, (320, 320), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32)
    e = (e / max(1, e.max()) - [.485, .456, .406]) / [.229, .224, .225]
    d = red().run(None, {red().get_inputs()[0].name: e.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    d = cv2.resize((d - d.min()) / max(1e-6, d.max() - d.min()), (x1 - x0, y1 - y0), interpolation=cv2.INTER_CUBIC)
    m = np.zeros(im.shape[:2], np.float32)
    m[y0:y1, x0:x1] = suave((d - .25) / .5)
    return cv2.GaussianBlur(m, (0, 0), 3)


@lru_cache(1)
def interior(n):
    return [im.copy() for im in dentro.cuadros_dentro(n / FPS)]


# ---------- cámara ----------
def rot(g):
    return np.float64([[np.cos(g), -np.sin(g)], [np.sin(g), np.cos(g)]])


def mano(t):
    """Cámara en mano muy suave, igual en todo el vídeo: es lo que lo une. Devuelve desplazamiento, giro y aumento."""
    s = t / FPS
    o = lambda a, b, c, f: .55 * np.sin(a * s + f) + .30 * np.sin(b * s + 2.1 * f + 1) + .15 * np.sin(c * s + 3.3 * f + 2)
    return np.float64([6.5 * o(1.3, 2.9, 5.3, .4), 5.5 * o(1.1, 2.5, 4.9, 1.9)]), np.radians(.22) * o(.9, 2.1, 4.1, 3.1), .004 * o(.8, 1.7, 3.7, .9)


@lru_cache(None)
def _sacudidas(n):
    """Por fotograma: desplazamiento de los golpes de una toma."""
    p, rng, o = TOMAS[n], np.random.default_rng(7), {}
    for k in range(0, p['fin'] - p['ini'] + 40):
        a = sum(px * np.exp(-(k - g) / FPS / .07) for g, px in p['golpes'] if 0 <= k - g < 10)
        o[k] = np.float64([rng.uniform(-1, 1) * a, rng.uniform(-.4, 1) * a]) if a > .2 else np.zeros(2)
    return o


def sacude(n, f, t):
    p = TOMAS[n]
    d = _sacudidas(n).get(f - p['ini'], np.zeros(2)).copy()
    if p['vibra'] and p['ini'] - 12 <= t <= p['fin']:
        s, b = t / FPS, np.interp(t - p['ini'], [-12, 0, p['fin'] - p['ini']], [0, *p['vibra']])
        d += b * np.float64([.62 * np.sin(39 * s) + .38 * np.sin(61 * s + 1), .62 * np.sin(33 * s + 2) + .38 * np.sin(55 * s)])
    return d


@lru_cache(None)
def _curvas(n):
    c = np.float64(TOMAS[n]['cam'])
    if len(c) == 1:
        c = np.vstack([c, c + [[1, 0, 0, 0, 0]]])
    return c[0, 0], c[-1, 0], PchipInterpolator(c[:, 0], np.column_stack([c[:, 1], c[:, 2], np.log(c[:, 3]), np.radians(c[:, 4])]))


def camara(n, t, sac):
    """Cámara de una toma en el instante t (fotogramas del vídeo): centro, aumento y giro; siempre con margen para la mano y las sacudidas."""
    k0, k1, f = _curvas(n)
    x, y, lz, g = f(np.clip(t - TOMAS[n]['ini'], k0, k1))
    d, dg, dz = mano(t)
    m = np.abs(d) + np.abs(sac)
    cg, sg = abs(np.cos(g + dg)), abs(np.sin(g + dg))
    z = max(np.exp(lz), (W * cg + H * sg + 2 * m[0]) / W / (1 + dz), (H * cg + W * sg + 2 * m[1]) / H / (1 + dz))
    ze = z * (1 + dz)
    hx, hy = (W * cg + H * sg + 2 * m[0]) / 2 / ze, (H * cg + W * sg + 2 * m[1]) / 2 / ze
    return np.float64([np.clip(x, hx, W - hx) if hx * 2 < W else W / 2, np.clip(y, hy, H - hy) if hy * 2 < H else H / 2]), z, g


def matriz(z, g, ancla, q, t, sac, E):
    """Afín de los píxeles de una toma a la pantalla: el ancla cae en q; encima, la mano y las sacudidas."""
    d, dg, dz = mano(t)
    q = MED + (1 + dz) * rot(dg) @ (q - MED) + d + sac
    r = z * (1 + dz) * rot(g + dg)
    return np.column_stack([r, q - r @ ancla]) * E


def ritmo(u, p, curva):
    if curva == 'entra':
        return u ** p
    if curva == 'sale':
        return 1 - (1 - u) ** p
    return u ** p / (u ** p + (1 - u) ** p)


def suave(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def disposicion(t, f, E):
    """Qué se ve en el instante t: [(toma, matriz, peso)], y la unión en curso (o None) con su avance."""
    un = next((j for j in UNIONES if j['f0'] < t < j['f1']), None)
    if un is None:
        n = next((n for n in ORDEN if TOMAS[n]['ini'] <= f < TOMAS[n]['fin']), ORDEN[-1])
        for j in UNIONES:                                   # fuera de la unión ya manda la toma que corresponde, aunque el cambio nominal caiga en otro sitio
            n = j['b'] if n == j['a'] and t >= j['f1'] else j['a'] if n == j['b'] and t <= j['f0'] else n
        s = sacude(n, f, t)
        c, z, g = camara(n, t, s)
        return [(n, matriz(z, g, c, MED, t, s, E), 1.0)], None, 0
    a, b, u = un['a'], un['b'], (t - un['f0']) / (un['f1'] - un['f0'])
    s = sacude(a, f, t) + sacude(b, f, t)
    (ca, za, ga), (cb, zb, gb) = camara(a, t, s), camara(b, t, s)
    pa, pb, phi, e = np.float64(un['pa']), np.float64(un['pb']), np.radians(un['giro']), ritmo(u, un['p'], un['curva'])
    qa, qb = MED + za * rot(ga) @ (pa - ca), MED + zb * rot(gb) @ (pb - cb)
    lz = (1 - e) * np.log(za) + e * np.log(zb / un['s']) + un['bomba'] * np.log(2) * np.sin(np.pi * u) ** 2
    g, q = (1 - e) * ga + e * (gb - phi), (1 - e) * qa + e * qb
    wa = 1 - suave((u - un['wa'][0]) / (un['wa'][1] - un['wa'][0])) if un['wa'] else 1.0
    wb = suave((u - un['wb'][0]) / (un['wb'][1] - un['wb'][0])) if un['wb'] else 1.0
    return [(a, matriz(np.exp(lz), g, pa, q, t, s, E), wa), (b, matriz(np.exp(lz) * un['s'], g + phi, pb, q, t, s, E), wb)], un, u


# ---------- dibujo ----------
@lru_cache(32)
def orla(borde, techo):
    """Máscara de bordes difuminados, a un cuarto de tamaño (con el techo añadido arriba)."""
    y, x = np.mgrid[0:(H + techo) // 4, 0:W // 4].astype(np.float32) * 4 + 2
    o = np.ones_like(x)
    lados = borde if isinstance(borde, tuple) else (borde,) * 4
    for d, l in zip((x, y, W - x, H + techo - y), lados):
        ini, an = l if isinstance(l, tuple) else (0, l)
        o = np.minimum(o, suave((d - ini) / max(an, 1)))
    return o.astype(np.float32)


def nitidez(im, fuerza):
    return np.clip(im.astype(np.float32) * (1 + fuerza) - cv2.GaussianBlur(im, (0, 0), 1.6).astype(np.float32) * fuerza, 0, 255).astype(np.uint8) if fuerza > .02 else im


PLACA = [(420, 728), (440, 731), (470, 722), (466, 706), (480, 703), (497, 706), (520, 722), (545, 740), (560, 762), (590, 772), (602, 800), (620, 832), (645, 862), (669, 898), (668, 922), (612, 968), (598, 974), (545, 1036),
         (535, 1038), (510, 1020), (475, 1005), (436, 988), (368, 956), (392, 870), (388, 845), (392, 800), (405, 760)]


@lru_cache(1)
def placa():
    """La placa del pecho, recortada de su plano: color en luz lineal ya multiplicado por su máscara, y máscara. Desenfocada, porque pasa pegada al objetivo."""
    x0, y0, x1, y1, z = 340, 680, 700, 1064, 3
    im = cv2.resize(clip('n8_p.mp4')[8][y0:y1, x0:x1], None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)
    m = np.zeros(im.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.int32((np.float32(PLACA) - (x0, y0)) * z)], 255, cv2.LINE_AA)
    m = cv2.erode(m, np.ones((5, 5), np.uint8)).astype(np.float32) / 255
    r = np.dstack([cv2.LUT(im, LUT) * m[..., None], m])
    return cv2.GaussianBlur(r, (0, 0), 5)


def adapta(m, k, techo):
    """La matriz de los píxeles de la toma, para una imagen k veces mayor y con un techo de esos px añadido arriba."""
    r = m[:, :2] / k
    return np.column_stack([r, m[:, 2] + m[:, :2] @ np.float64([.5 / k - .5, .5 / k - .5 - techo])])


def con_techo(im, px):
    """Alarga la imagen por arriba: la luz sigue creciendo cada vez menos (sin escalón donde se pega) y luego se apaga."""
    f, g = (cv2.blur(im[a:b].mean(0, keepdims=True), (31, 1)) for a, b in ((0, 6), (24, 30)))
    y = np.arange(px, 0, -1, dtype=np.float32)[:, None, None]
    sube = np.maximum(f - g, 0) / 24 * 70 * (1 - np.exp(-y / 70))
    return np.vstack([(f + sube) * suave(np.linspace(0, 1, px, dtype=np.float32))[:, None, None], im]).astype(im.dtype)


def fogonazo(b, t, w, h):
    """Luz de golpe: una lista (fotograma, cuánta) blanquea todo el cuadro; dict(x, y, r, t=lista) es un estallido en un punto, que deja negras las esquinas."""
    if not isinstance(b, dict):
        return float(np.interp(t, *zip(*b)))
    a = float(np.interp(t, *zip(*b['t'])))
    if a < .002:
        return 0.0
    k = (w, h, b['x'], b['y'], b['r'])
    if k not in _FOGO:
        gx, gy = np.meshgrid((np.arange(w, dtype=np.float32) + .5) * W / w - b['x'], (np.arange(h, dtype=np.float32) + .5) * H / h - b['y'])
        d = np.sqrt(gx ** 2 + gy ** 2) / b['r']
        _FOGO[k] = ((np.exp(-d ** 2) + .09 * np.exp(-d * .8))[..., None] * np.float32([.80, .92, 1.0])).astype(np.float32)
    return _FOGO[k] * a


_FOGO = {}


def cuadro(f, imagenes, E=1.0):
    """El fotograma f del vídeo."""
    for l in ENLACES:
        if l.memo and not l.f0 <= f < l.f1:
            l.memo.clear()                                  # sus capas pesan mucho
        if l.f0 <= f < l.f1:
            return l.cuadro(f, imagenes, E)
    ab, un, _ = disposicion(f, f, E)
    p0, p1 = disposicion(f - OBT / 2, f, E)[0], disposicion(f + OBT / 2, f, E)[0]
    w, h, mov = int(round(W * E)), int(round(H * E)), 0.0
    pant = np.float64([[0, 0, 1], [w, 0, 1], [0, h, 1], [w, h, 1], [w / 2, h / 2, 1]]).T
    for n, m, peso in p0:
        for n2, m2, peso2 in p1:
            if n == n2 and max(peso, peso2) > .02:          # cuánto se mueve la imagen EN PANTALLA mientras el obturador está abierto
                mov = max(mov, float(np.abs(m2 @ np.vstack([cv2.invertAffineTransform(m) @ pant, np.ones(5)]) - pant[:2]).max()) / E)
    if un and un['cortejo']:
        mov = max(mov, 420)
    elif un and un['telon'] and un['telon'][0] - 1 < f < un['telon'][1] + 1:
        mov = max(mov, 200)
    fino = {n: imagenes(n).fina(f - TOMAS[n]['ini']) for n, _, peso in ab if peso > .02} if E > .5 and mov < 60 else {}
    zoom = max(np.hypot(m[0, 0], m[1, 0]) / E for _, m, peso in ab if peso > .3) if any(p[2] > .3 for p in ab) else 1.0
    fu = 0 if any(v is not None for v in fino.values()) or E <= .5 else .35 * np.clip((zoom - 1.08) / .10, 0, 1) * np.clip(1 - mov / 14, 0, 1)
    tapa = un and un['telon'] and un['telon'][0] - 1 < f < un['telon'][1] + 1          # con la placa delante no se ven
    chis = [] if tapa else [imagenes(n).brasas(f - TOMAS[n]['ini'], m, m2, peso) for n, m, peso in p0 for n2, m2, _ in p1 if n == n2 and peso > .02 and f >= TOMAS[n]['ini']]
    if mov < 5 and un is None:
        n, m, _ = ab[0]
        im, k = (imagenes(n)(f - TOMAS[n]['ini']), 1) if fino.get(n) is None else (fino[n], 2)
        r = nitidez(cv2.warpAffine(im, adapta(m, k, 0), (w, h), flags=cv2.INTER_CUBIC if E > .5 else cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), fu)
        return capas.cierra(capas.brasas(r.astype(np.float32), chis))
    R = .5 if E > .5 and mov > 60 else 1.0                  # muy movido: a media resolución y con el doble de posiciones; no se nota y no deja rayas
    w, h = int(round(w * R)), int(round(h * R))
    S = int(np.clip(np.ceil(mov * R / (5 if E > .5 else 14)), 1, 52))
    suma, lin, fig = np.zeros((h, w, 3), np.float32), {}, None
    for i in range(S):
        t = f + OBT * ((i + .5) / S - .5)
        ab, un, u = disposicion(t, f, E * R)
        c = []
        for j, (n, m, peso) in enumerate(ab):
            te = un['techo'][j] if un else 0
            fuera = suave((1 - u if j else u) / .22)        # la que sale empieza a borde entero; la que entra lo recupera al llegar
            if peso < .004:
                c.append(None)
                continue
            if (n, te) not in lin:
                im, k = (imagenes(n)(f - TOMAS[n]['ini']), 1) if fino.get(n) is None or te else (fino[n], 2)
                if R < 1:
                    im, k = cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), .5
                im = cv2.LUT(im, LUT)
                lin[n, te] = (con_techo(im, int(te * k)) if te else im), k
            im, k = lin[n, te]
            im = cv2.warpAffine(im, adapta(m, k, te), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE if un is None else cv2.BORDER_CONSTANT)
            if un is None:
                c.append((im, None))
                continue
            o = orla(un['borde'][j], te)
            o = cv2.warpAffine(1 - (1 - o) * fuera if fuera < 1 else o, adapta(m, .25, te), (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
            if un['silueta'] and un['silueta'][0] == j:
                if fig is None:
                    fig = figura(imagenes(n)(f - TOMAS[n]['ini']), un['silueta'][1])
                c.append((im, o * peso, cv2.warpAffine(fig, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * o * peso))
                continue
            c.append((im, o * peso))
        if un is None:
            suma += c[0][0]
            continue
        r = mezcla(c, un, t, w, h, E * R)
        if un['luz']:
            r = r * float(np.interp(t, *zip(*un['luz'])))
        if un['blanco']:
            r = r + fogonazo(un['blanco'], t, w, h)
        suma += np.minimum(r, 1)                            # lo quemado se queda en blanco también al promediar
    suma /= S
    if S > 1:                                               # y entre cada dos posiciones, siete más: el mismo movimiento aplicado a lo ya sumado (sin esto, las chispas finas salen a rayas)
        a, b = (max(disposicion(f + d, f, E * R)[0], key=lambda v: v[2]) for d in (0, OBT / S / 2))
        if a[0] == b[0]:
            for q in (1, .5, .25):
                T = np.vstack([a[1] + (b[1] - a[1]) * q, [0, 0, 1]]) @ np.vstack([cv2.invertAffineTransform(a[1]), [0, 0, 1]])
                suma = .5 * suma + .5 * cv2.warpAffine(suma, T[:2], (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    if R < 1:
        suma = cv2.resize(suma, (int(round(W * E)), int(round(H * E))), interpolation=cv2.INTER_CUBIC)
    r = cv2.pow(np.clip(suma, 0, 1), 1 / 2.2) * 255
    if E > .5:
        r += np.random.default_rng(f).normal(0, .7, (*r.shape[:2], 1)).astype(np.float32)
    r = nitidez(np.clip(r + .5, 0, 255).astype(np.uint8), fu)
    return capas.cierra(capas.brasas(r.astype(np.float32), chis)) if chis else r


def mezcla(c, un, t, w, h, E):
    A, B = c
    if un['telon'] and A and B:                             # la placa cruza de derecha a izquierda; detrás de ella ya es la otra toma
        f0, f1, z, pl, gi = (*un['telon'], None, -24)[:5] if len(un['telon']) < 5 else un['telon']
        u = (t - f0) / (f1 - f0)
        xc, m = (1.0 - u) * 2.6 - .8, piezas.borrosa(pl, 3.2) if pl else placa()
        x = np.linspace(0, 1, w, dtype=np.float32)
        b = suave((x - xc) / .12 + .5)[None, :, None]
        r = A[0] * A[1][..., None] * (1 - b) + B[0] * B[1][..., None] * b
        if un['cortejo']:
            r = cortejo(r, un, t, E)
        if -.05 < u < 1.05:
            q = rot(np.radians(gi + 30 * u)) * z * E / (1 if pl else 3)
            r = piezas.pon(r, m, np.column_stack([q, np.float64([xc * W, H * (.50 + .05 * u)]) * E - q @ np.float64([m.shape[1] / 2, m.shape[0] / 2])]), .8)
        return r
    if A is None or B is None:
        im, o = (A or B or (np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.float32)))[:2]
        return im * o[..., None]
    if un['orden'] == 'mapa':
        return (A[0] * A[1][..., None] + B[0] * B[1][..., None]) / np.maximum(A[1] + B[1], 1)[..., None]
    X, Y = (A, B) if un['orden'] == 'A' else (B, A)
    if len(X) == 3:                                         # la figura tapa; del resto, solo las luces
        return X[0] * X[2][..., None] + np.maximum(X[0] * X[1][..., None], Y[0] * Y[1][..., None]) * (1 - X[2])[..., None]
    return X[0] * X[1][..., None] + Y[0] * (Y[1] * (1 - X[1]))[..., None]


@lru_cache(None)
def _cortejo(semilla, n, cambio, f0, f1):
    """Quién pasa: (instante en que cruza el centro, tamaño, altura, giro inicial, giro por fotograma, pieza), de lejos a cerca."""
    r, nombres = np.random.default_rng(semilla), list(piezas.SITIOS)
    ts = f0 + (f1 - f0) * (np.arange(n) + r.uniform(.1, .9, n)) / n
    s = np.sort(np.exp(r.uniform(np.log(.42), np.log(2.3), n)))
    al = (np.arange(n) * .618 + r.random()) % 1             # alturas repartidas; antes del cambio, nunca por delante de su cara
    return [(float(a), float(b), float(.06 + .88 * c if a > cambio else .50 + .46 * c), r.uniform(-180, 180), r.choice((-1, 1)) * r.uniform(1.5, 6), nombres[r.integers(4)]) for a, b, c in zip(r.permutation(ts), s, al)]


def cortejo(r, un, t, E):
    for tc, s, y, g, dg, n in _cortejo(*un['cortejo'], un['telon'][1], un['f0'], un['f1']):
        v = ritmo_cortejo(un, t) - ritmo_cortejo(un, tc)     # lo que ha girado la cámara desde que la pieza estaba en el centro
        x = W / 2 - v * (W * (.75 + 1.15 * s))
        if not -.6 * W * s - 200 < x < W + .6 * W * s + 200:
            continue
        m = piezas.borrosa(n, 1.0 if s < .8 else 2.2 if s < 1.4 else 4.5)
        q = rot(np.radians(g + dg * (t - tc))) * s * E
        r = piezas.pon(r, m, np.column_stack([q, np.float64([x, y * H + 30 * s * v]) * E - q @ np.float64([m.shape[1] / 2, m.shape[0] / 2])]), .75)
    return r


def ritmo_cortejo(un, t):
    """Vueltas de cámara (en anchos de pantalla a media distancia): despacio al principio y al final, deprisa en medio."""
    u = np.clip((t - un['f0']) / (un['f1'] - un['f0']), -.4, 1.4)
    return 2.2 * (u + np.sin(2 * np.pi * (np.clip(u, 0, 1) - .5)) / (2 * np.pi) * .9)


class Almacen(dict):
    def __call__(self, n):
        if n not in self:
            if len(self) > 1:
                self.pop(next(iter(self)))
            self[n] = Imagen(n)
        return self[n]


# ---------- trozos y montaje ----------
def trozos(paso=26):
    """El vídeo se parte por fotogramas tranquilos (fuera de uniones y enlaces, o entre dos), en trozos parecidos para repartir."""
    ocupado = [(u['f0'], u['f1']) for u in UNIONES] + [(l.f0, l.f1) for l in ENLACES]
    libres = [f for f in range(1, FIN) if not any(a - 1 < f < b + 1 for a, b in ocupado)] + [l.f0 for l in ENLACES] + [l.f1 for l in ENLACES]
    lim = [0]
    while FIN - lim[-1] > 1.6 * paso:
        c = [f for f in libres if lim[-1] + .5 * paso < f < FIN - .5 * paso]
        m = lim[-1] + paso
        d = [f for l in ENLACES if l.f0 < m < l.f1 for f in [m]]                                      # dentro de un enlace largo se puede partir donde sea: cada fotograma se pinta solo
        lim.append(min(c + d, key=lambda f: abs(f - m)))
    return list(zip(lim, lim[1:] + [FIN]))


def _codigo(x):
    import inspect
    return inspect.getsource(x)


def firma(a, b):
    """Resumen de todo lo que cambia cómo se ve un trozo: si no cambia, no se vuelve a hacer."""
    ns = [n for n in ORDEN if TOMAS[n]['ini'] < b + 30 and TOMAS[n]['fin'] > a - 30]
    cl = [os.path.getmtime(os.path.join(OUT, TOMAS[n]['clip'] if TOMAS[n]['clip'] != 'dentro' else 'c11_fin.png')) for n in ns]
    vis = [{k: v for k, v in TOMAS[n].items() if k != 'son'} for n in ns]
    cod = open(os.path.abspath(__file__)).read()
    cod = cod[cod.index('# ---------- imagen'):cod.index('# ---------- trozos')] + open(capas.__file__).read()
    if any(e[0] == 'Tormenta' for n in ns for e in TOMAS[n]['extra']):
        cod += _clase_planos('Tormenta')
    if any(u['cortejo'] for u in UNIONES if u['f0'] < b and u['f1'] > a):
        cod += open(piezas.__file__).read()
    for l in ENLACES:
        if l.f0 < b and l.f1 > a:                           # el código de ese enlace y las capas de las que tira
            import enlaces
            import luces
            cod += _codigo(type(l)) + _codigo(enlaces.Enlace) + open(luces.__file__).read()
            for d in ('toque', 'vuelo'):
                if d == type(l).__name__.lower() or d == 'vuelo' and type(l).__name__ == 'Estratos':
                    cod += str(sorted((v, os.path.getmtime(os.path.join(OUT, d, v))) for v in os.listdir(os.path.join(OUT, d))))
    fin = sorted(v[2] for (n, k), v in finas().items() if n in ns and a - 2 <= TOMAS[n]['ini'] + k < b + 2 or n[0] == '@' and any(TOMAS[m]['clip'].startswith(n[1:] + '_') for m in ns))
    return hashlib.sha1(json.dumps([a, b, vis, cl, fin, [u for u in UNIONES if u['f0'] < b and u['f1'] > a], OBT, cod]).encode()).hexdigest()[:12]


def _clase_planos(n):
    i = CODIGO_PLANOS.index('class %s:' % n)
    return CODIGO_PLANOS[i:CODIGO_PLANOS.index('capas.%s = %s' % (n, n), i)]


def trozo(ab):
    a, b = ab
    sal = os.path.join(OUT, 'seg_%04d_%s.mp4' % (a, firma(a, b)))
    if os.path.exists(sal):
        return sal
    cv2.setNumThreads(1)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
                            '-g', str(FPS), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', sal + '.tmp.mp4'], stdin=subprocess.PIPE)
    im = Almacen()
    for f in range(a, b):
        enc.stdin.write(cuadro(f, im).tobytes())
    enc.stdin.close()
    if enc.wait():
        raise SystemExit('ffmpeg falló en el trozo %d' % a)
    for v in os.listdir(OUT):
        if v.startswith('seg_%04d_' % a) and not v.endswith('.tmp.mp4'):
            os.remove(os.path.join(OUT, v))
    os.rename(sal + '.tmp.mp4', sal)
    print('trozo %d–%d' % (a, b), flush=True)
    return sal


def retrasa(s):
    """Lo que en la versión 2 iba después de cerrarse el casco, ahora va ESPERA fotogramas más tarde."""
    return s + ESPERA / FPS if s > 27 else s


def haz(sal, musica=True):
    M2.SUYO = M2.SUYO.replace('_2.mp3', '_4.mp3')
    M2.SUBE, M2.ARCO = (([retrasa(v) for v in q[0]], q[1]) for q in (M2.SUBE, M2.ARCO))
    ts = trozos()
    with Pool(4) as pool:
        hechos = dict(zip(sorted(ts, key=lambda t: t[0] - t[1]), pool.map(trozo, sorted(ts, key=lambda t: t[0] - t[1]), chunksize=1)))
    tmp = os.path.join(OUT, 'seguido_tmp')
    open(tmp + '.txt', 'w').write(''.join("file '%s'\n" % os.path.abspath(hechos[t]) for t in ts))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', tmp + '.txt', '-c', 'copy', tmp + '.mp4'], check=True)
    son = [((TOMAS[n]['ini'] + e[0]) / FPS, *e[1:]) for n in ORDEN for e in TOMAS[n]['son']] + [(e[0] / FPS, *e[1:]) for e in SILBIDOS]
    if musica:
        son = [(e[0], e[1], e[2] + M1.CEDE.get(e[1].split('/')[1], M1.CEDE_TODO), *e[3:]) for e in son]
    dur = FIN / FPS
    x = sonido(sorted(son), dur, [('', 0, dur, 1.0, None)], sala=('v1_b.mp4', 0.0, 0.42, -12 if musica else -6))
    if musica:
        x = M2.con_musica(x, dur)
    x.astype(np.float32).tofile(tmp + '.f32')
    return mezcla_final(tmp, sal, dur)


def _mini(ff):
    cv2.setNumThreads(1)
    if not hasattr(_mini, 'im'):
        _mini.im = Almacen()
    r = {f: cv2.putText(np.ascontiguousarray(cuadro(f, _mini.im, _mini.E)), str(f), (4, 15), 0, .45, (120, 255, 120), 1) for f in ff}
    return r


def tiras(salidas, cols=14, E=.17):
    """salidas = [(imagen, f0, f1, paso)]: fotogramas en pequeño, para mirar las uniones en segundos. Todas a la vez, con cuatro procesos."""
    _mini.E = E
    fs = [list(range(a, b + 1, p)) for _, a, b, p in salidas]
    tr = [f[i:i + 11] for f in fs for i in range(0, len(f), 11)]
    r = {}
    with Pool(4) as pool:
        for d in pool.imap(_mini, tr, chunksize=1):
            r.update(d)
    for (out, *_), f in zip(salidas, fs):
        ims = [r[i] for i in f]
        while len(ims) % cols:
            ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(out, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]))


if __name__ == '__main__':
    if '--tira' in sys.argv:                                # --tira F0 F1 PASO OUT.jpg [F0 F1 PASO OUT.jpg …]
        a = sys.argv[sys.argv.index('--tira') + 1:]
        tiras([(a[i + 3], int(a[i]), int(a[i + 1]), int(a[i + 2])) for i in range(0, len(a), 4)])
    elif '--exporta' in sys.argv:
        exporta()
    else:
        haz(next((a for a in sys.argv[1:] if not a.startswith('--')), 'armadura4'), '--sin-musica' not in sys.argv)
