"""Capas que se suman a los planos ya filmados, sin coste: chispas de metal, destello que ilumina la escena en cada choque, ascuas que flotan y la luz del rótulo.
Todo es luz sumada (como en cámara) y con desenfoque de movimiento; las posiciones van en píxeles del plano (1080×1920) y los tiempos en segundos del plano ya montado.

    ('chispas', t, x, y, cantidad, fuerza, (dx, dy), abanico)     fuerza ≈ 1 (plano cercano) · (dx, dy) hacia dónde salen · abanico 0 (chorro) … 1 (en todas direcciones)
    ('destello', t, x, y, radio, fuerza[, color BGR])             ilumina lo que ya se ve (multiplica) y suma un poco de resplandor
    ('ascuas', t0, t1, cantidad[, semilla])                       puntos encendidos que caen despacio por todo el cuadro
"""
import cv2
import numpy as np

W, H, FPS = 1080, 1920, 24
OBT = .5 / FPS                                              # obturador de 180°


class Chispas:
    def __init__(self, t, x, y, n, fuerza=1.0, hacia=(0, -.3), abanico=.8, semilla=0):
        g = np.random.default_rng(int(t * 1000) + int(x) * 7 + semilla)
        self.t, self.f = t, fuerza
        a0 = np.arctan2(hacia[1], hacia[0])
        ang = a0 + g.normal(0, .25 + 1.5 * abanico, n)
        v = np.clip(g.lognormal(np.log(1150), .62, n), 160, 4600) * fuerza
        self.p = np.stack([np.full(n, x) + g.normal(0, 9 * fuerza, n), np.full(n, y) + g.normal(0, 9 * fuerza, n)], 1)
        self.v = np.stack([np.cos(ang) * v, np.sin(ang) * v], 1)
        self.k = g.uniform(3.2, 8.0, n)                     # freno del aire
        self.vida = np.clip(g.exponential(.24, n) + .07, .07, .95)
        self.g = g.uniform(1500, 2900, n) * fuerza
        self.gr = np.where(g.random(n) < .16, 3, np.where(g.random(n) < .45, 2, 1))
        self.br = g.uniform(.55, 1.0, n)
        self.te = g.uniform(0, .035, n)                     # no salen todas en el mismo instante

    def donde(self, s):
        """Posición a los s segundos: velocidad que se frena + caída (también frenada)."""
        k = self.k
        e = 1 - np.exp(-k * s)
        x = self.p[:, 0] + self.v[:, 0] * e / k
        y = self.p[:, 1] + self.v[:, 1] * e / k + self.g / k * (s - e / k)
        return x, y

    def pinta(self, lienzo, t):
        s = t - self.t - self.te
        viva = (s + OBT > 0) & (s < self.vida)
        if not viva.any():
            return
        x0, y0 = self.donde(np.maximum(0, s - OBT / 2))
        x1, y1 = self.donde(np.maximum(0, s + OBT / 2))
        for i in np.flatnonzero(viva):
            u = max(0.0, s[i]) / self.vida[i]               # 0 recién nacida (blanca) → 1 apagándose (naranja oscuro)
            b = self.br[i] * (1 - u) ** .7
            c = (255 * b * max(.10, .92 - 1.15 * u), 255 * b * max(.32, 1 - .72 * u), 255 * b)
            cv2.line(lienzo, (int(x0[i] * 16), int(y0[i] * 16)), (int(x1[i] * 16), int(y1[i] * 16)), c, int(self.gr[i]), cv2.LINE_AA, 4)


class Ascuas:
    def __init__(self, t0, t1, n, semilla=5):
        g = np.random.default_rng(semilla)
        self.t0, self.t1, self.n = t0, t1, n
        self.x, self.y = g.uniform(0, W, n), g.uniform(-.1 * H, H, n)
        self.vx, self.vy = g.normal(0, 26, n), g.uniform(-46, 60, n)
        self.am, self.w, self.fa = g.uniform(6, 26, n), g.uniform(.6, 2.2, n), g.uniform(0, 6.28, n)
        self.r, self.b = g.choice([1, 1, 2, 2, 3], n), g.uniform(.25, .95, n)
        self.nace, self.vida = g.uniform(t0 - 1.2, t1, n), g.uniform(.9, 2.4, n)

    def pinta(self, lienzo, t):
        if not self.t0 <= t <= self.t1 + 1:
            return
        s = t - self.nace
        for i in np.flatnonzero((s > 0) & (s < self.vida)):
            u = s[i] / self.vida[i]
            b = self.b[i] * min(1, u * 6) * (1 - u) ** .8 * (.75 + .25 * np.sin(s[i] * 23 + self.fa[i])) * min(1, (t - self.t0) * 3)
            x = self.x[i] + self.vx[i] * s[i] + self.am[i] * np.sin(self.w[i] * s[i] + self.fa[i])
            y = self.y[i] + self.vy[i] * s[i]
            dx, dy = (self.vx[i] + self.am[i] * self.w[i] * np.cos(self.w[i] * s[i] + self.fa[i])) * OBT, self.vy[i] * OBT
            cv2.line(lienzo, (int((x - dx) * 16), int((y - dy) * 16)), (int((x + dx) * 16), int((y + dy) * 16)), (70 * b, 160 * b, 255 * b), int(self.r[i]), cv2.LINE_AA, 4)


_G = {}


def _bola(x, y, r):
    """Caída suave de la luz (a un cuarto de tamaño, que sobra)."""
    k = (round(x), round(y), round(r))
    if k not in _G:
        gx, gy = np.meshgrid(np.arange(0, W, 4, dtype=np.float32), np.arange(0, H, 4, dtype=np.float32))
        d2 = ((gx - x) ** 2 + (gy - y) ** 2) / (r * r)
        _G[k] = cv2.resize(np.exp(-d2 * 1.6) * .75 + .25 / (1 + 5 * d2), (W, H), interpolation=cv2.INTER_LINEAR)
    return _G[k]


class Capas:
    def __init__(self, lista):
        self.pint, self.dest = [], []
        for c in lista or ():
            if c[0] == 'chispas':
                self.pint.append(Chispas(*c[1:]))
            elif c[0] == 'ascuas':
                self.pint.append(Ascuas(*c[1:]))
            elif c[0] == 'destello':
                self.dest.append(c[1:])

    def __call__(self, im, t):
        """im uint8 → uint8 con las capas del instante t (segundos del plano montado)."""
        z = None
        for d in self.dest:
            t0, x, y, r, f = d[:5]
            col = np.float32(d[5] if len(d) > 5 else (.86, .95, 1.0))
            s = t - t0
            if -.5 / FPS <= s < .42:                        # sube en un fotograma y cae como una exponencial
                a = f * float(np.exp(-max(0, s) / .075))
                if a > .01:
                    z = im.astype(np.float32) if z is None else z
                    b = _bola(x, y, r)[..., None]
                    z = z * (1 + 1.9 * a * b * col) + 74 * a * b ** 2.2 * col
        lz = None
        for p in self.pint:
            if lz is None:
                lz = np.zeros((H, W, 3), np.uint8)
            p.pinta(lz, t)
        if lz is not None and lz.any():
            z = im.astype(np.float32) if z is None else z
            l = lz.astype(np.float32)
            q = cv2.resize(l, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
            halo = cv2.GaussianBlur(q, (0, 0), 1.6) * 1.1 + cv2.GaussianBlur(q, (0, 0), 7) * 1.5
            z = z + l * 1.15 + cv2.resize(halo, (W, H), interpolation=cv2.INTER_LINEAR)
        if z is None:
            return im
        alto = z.max(2, keepdims=True)                      # las luces altas se van a blanco sin cortarse de golpe
        z = np.where(alto > 235, z + (alto - 235) * .35, z)
        return np.clip(z, 0, 255).astype(np.uint8)
