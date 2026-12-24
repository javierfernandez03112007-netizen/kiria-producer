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


def raya(lienzo, x0, y0, x1, y1, color, grueso):
    """Una chispa en un lienzo del doble de tamaño: la cabeza viva y la cola a menos."""
    g, q = max(1, int(round(grueso))), 32
    a, m, b = (int(x0 * q), int(y0 * q)), (int((x0 + x1) / 2 * q), int((y0 + y1) / 2 * q)), (int(x1 * q), int(y1 * q))
    if abs(b[0] - a[0]) + abs(b[1] - a[1]) > 10 * q:
        cv2.line(lienzo, a, m, tuple(.42 * v for v in color), max(1, g - 1), cv2.LINE_AA, 5)
        a = m
    cv2.line(lienzo, a, b, color, g, cv2.LINE_AA, 5)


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

    def tramos(self, t):
        """Lo que recorre cada chispa con el obturador abierto: (x0, y0, x1, y1, color, grueso) en píxeles de la toma."""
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
            yield x0[i], y0[i], x1[i], y1[i], c, self.gr[i]


class Ascuas:
    def __init__(self, t0, t1, n, semilla=5):
        g = np.random.default_rng(semilla)
        self.t0, self.t1, self.n = t0, t1, n
        self.x, self.y = g.uniform(0, W, n), g.uniform(-.1 * H, H, n)
        self.vx, self.vy = g.normal(0, 26, n), g.uniform(-46, 60, n)
        self.am, self.w, self.fa = g.uniform(6, 26, n), g.uniform(.6, 2.2, n), g.uniform(0, 6.28, n)
        self.r, self.b = g.choice([1, 1, 2, 2, 3], n), g.uniform(.25, .95, n)
        self.nace, self.vida = g.uniform(t0 - 1.2, t1, n), g.uniform(.9, 2.4, n)

    def tramos(self, t):
        if not self.t0 <= t <= self.t1 + 1:
            return
        s = t - self.nace
        for i in np.flatnonzero((s > 0) & (s < self.vida)):
            u = s[i] / self.vida[i]
            b = self.b[i] * min(1, u * 6) * (1 - u) ** .8 * (.75 + .25 * np.sin(s[i] * 23 + self.fa[i])) * min(1, (t - self.t0) * 3)
            x = self.x[i] + self.vx[i] * s[i] + self.am[i] * np.sin(self.w[i] * s[i] + self.fa[i])
            y = self.y[i] + self.vy[i] * s[i]
            dx, dy = (self.vx[i] + self.am[i] * self.w[i] * np.cos(self.w[i] * s[i] + self.fa[i])) * OBT, self.vy[i] * OBT
            yield x - dx, y - dy, x + dx, y + dy, (70 * b, 160 * b, 255 * b), self.r[i]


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
        """im uint8 → uint8 con las capas del instante t (segundos del plano montado) y la cámara quieta (versión 2)."""
        z = self.luces(im, t)
        l = np.eye(2, 3)
        return cierra(brasas(z.astype(np.float32), [(self, t, l, l, 1.0)]))

    def luces(self, im, t):
        """Solo los destellos. im puede venir al doble de tamaño."""
        sm, sr = 0.0, 0.0
        for d in self.dest:
            t0, x, y, r, f = d[:5]
            col = np.float32(d[5] if len(d) > 5 else (.86, .95, 1.0))
            s = t - t0
            if -.5 / FPS <= s < .42:                        # sube en un fotograma y cae como una exponencial
                a = f * float(np.exp(-max(0, s) / .075))
                if a > .01:
                    b = _bola(x, y, r)[..., None]
                    sm, sr = sm + a * b * col, sr + a * b ** 2.2 * col
        if np.isscalar(sm):
            return im
        a, b = (1 + 1.5 * sm / (1 + .75 * sm)).astype(np.float32), (60 * sr / (1 + .5 * sr)).astype(np.float32)          # varios destellos a la vez se suman con tope: la cara no se quema
        if im.shape[0] != H:
            a, b = (cv2.resize(v, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_LINEAR) for v in (a, b))
        return cierra(im * a + b)


def cierra(z):
    alto = z.max(2, keepdims=True)                          # las luces altas se van a blanco sin cortarse de golpe
    return np.clip(np.where(alto > 235, z + (alto - 235) * .35, z), 0, 255).astype(np.uint8)


def brasas(z, lista):
    """Chispas y ascuas, dibujadas ya en la pantalla: cada una va de donde la ve la cámara al abrir el obturador a donde la ve al cerrarlo (si se dibujan en la toma y luego se mueve la cámara, salen ladrillos).
    z = fotograma en float32 (0–255) · lista = (capas de la toma, segundo, afín toma → pantalla al abrir, al cerrar, cuánto pesa la toma)."""
    h, w = z.shape[:2]
    lz = None
    for capa, t, a, b, peso in lista:
        esc = float(np.hypot(a[0, 0], a[1, 0]))
        g = 2 * (w / W) * max(1.0, esc * W / w) ** .35      # más cerca, un poco más gruesas
        for p in capa.pint:
            for x0, y0, x1, y1, color, gr in p.tramos(t):
                if lz is None:
                    lz = np.zeros((h * 2, w * 2, 3), np.uint8)
                q = 2 * (a[:, 0] * x0 + a[:, 1] * y0 + a[:, 2]), 2 * (b[:, 0] * x1 + b[:, 1] * y1 + b[:, 2])
                if max(np.abs(q[0]).max(), np.abs(q[1]).max()) < 9000:
                    largo = float(np.hypot(*(q[1] - q[0])))
                    luz = peso * min(1.0, (70 / max(1.0, largo)) ** .35)          # si la cámara la arrastra mucho, su luz se reparte
                    raya(lz, *q[0], *q[1], tuple(luz * v for v in color), gr * g)
    if lz is None:
        return z
    l = cv2.resize(lz, (w, h), interpolation=cv2.INTER_AREA)
    q = cv2.resize(l, (max(1, w // 4), max(1, h // 4)), interpolation=cv2.INTER_AREA).astype(np.float32)
    halo = cv2.GaussianBlur(q, (0, 0), 1.6 * w / W + .3) * 1.1 + cv2.GaussianBlur(q, (0, 0), 7 * w / W + .3) * 1.5
    return z + l.astype(np.float32) * 1.15 + cv2.resize(halo, (w, h), interpolation=cv2.INTER_LINEAR)


class Rafaga:
    """Estela de velocidad: desenfoque radial hacia el punto de fuga (x, y), que crece entre los fotogramas f0 y f1."""
    def __init__(self, x, y, f0, f1, fuerza=.10, base=0.0):
        self.a = (x, y, f0, f1, fuerza, base)

    def __call__(self, im, k):
        x, y, f0, f1, fu, ba = self.a
        s = ba + (fu - ba) * float(np.clip((k - f0) / max(1, f1 - f0), 0, 1)) ** 2
        if s < .004:
            return im
        r = im
        for d in (s / 2, s / 4, s / 8, s / 16):             # cuatro pasadas = 16 copias
            q = cv2.warpAffine(r, np.float32([[1 + d, 0, -x * d], [0, 1 + d, -y * d]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            r = cv2.addWeighted(r, .5, q, .5, 0)
        return r


class Rotulo:
    """El rótulo ya encendido late una vez al completarse (fotograma f) y se queda con un poco más de luz alrededor. (x0, y0, x1, y1) = caja de las letras."""
    def __init__(self, f, x0, y0, x1, y1, fuerza=1.0):
        self.f, self.c, self.fu = f, (x0, y0, x1, y1), fuerza

    def __call__(self, im, k):
        s = (k - self.f) / FPS
        if s < -.12:
            return im
        a = self.fu * (float(np.interp(s, [-.12, 0], [0, 1])) if s < 0 else .34 + .66 * float(np.exp(-s / .28)))
        x0, y0, x1, y1 = self.c
        z = np.zeros((H // 4, W // 4, 3), np.float32)
        q = cv2.resize(im, (W // 4, H // 4), interpolation=cv2.INTER_AREA).astype(np.float32)
        z[y0 // 4:y1 // 4, x0 // 4:x1 // 4] = np.maximum(0, q[y0 // 4:y1 // 4, x0 // 4:x1 // 4] - 120)
        halo = cv2.GaussianBlur(z, (0, 0), 3) * .55 + cv2.GaussianBlur(z, (0, 0), 13) * 1.0 + cv2.GaussianBlur(z, (0, 0), 42) * 1.3
        return np.clip(im + cv2.resize(halo, (W, H), interpolation=cv2.INTER_LINEAR) * a * np.float32((1.06, 1.0, .96)), 0, 255).astype(np.uint8)


class Borra:
    """Quita una luz suelta que se inventó la IA sobre un fondo liso: rellena la elipse con lo que la rodea. puntos = (fotograma, x, y, radio x, radio y, cuánto 0–1 si no es del todo), y entre ellos
    se interpola; se pueden dar varias listas, una por luz."""
    def __init__(self, *listas):
        self.l = [np.float32([tuple(p) + (1,) * (6 - len(p)) for p in puntos]) for puntos in listas]

    def __call__(self, im, k):
        for p in self.l:
            if p[0, 0] <= k <= p[-1, 0]:
                im = self.una(im, k, *(float(np.interp(k, p[:, 0], p[:, i])) for i in range(1, 6)))
        return im

    @staticmethod
    def una(im, k, x, y, rx, ry, q0):
        x0, x1, y0, y1 = (int(v) for v in (max(0, x - 2.2 * rx), min(im.shape[1], x + 2.2 * rx), max(0, y - 2.6 * ry), min(im.shape[0], y + 1.7 * ry)))
        z = im[y0:y1, x0:x1]
        h, w = z.shape[:2]
        gx, gy = np.meshgrid(np.arange(w, dtype=np.float32) + x0, np.arange(h, dtype=np.float32) + y0)
        d = np.sqrt(((gx - x) / rx) ** 2 + ((gy - y) / np.where(gy < y, 1.55 * ry, ry)) ** 2)        # por arriba hay cielo de sobra; por abajo, la mano
        q = cv2.resize(z, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
        m = (cv2.resize(d, (q.shape[1], q.shape[0])) < 1.12).astype(np.uint8) * 255
        r = cv2.resize(cv2.GaussianBlur(cv2.inpaint(q, m, 5, cv2.INPAINT_TELEA), (0, 0), 1.2), (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)
        r += np.random.default_rng(int(k)).normal(0, 1.1, (h, w, 1)).astype(np.float32)
        a = q0 * np.clip((1.12 - d) / .45, 0, 1)[..., None]
        s = im.copy()
        s[y0:y1, x0:x1] = np.clip(z * (1 - a) + r * a, 0, 255).astype(np.uint8)
        return s


class Chorro:
    """Une una llama que se quedó suelta con la mano de la que sale, mientras se apaga. puntos = (fotograma, x e y de la mano, x e y de la punta de la llama, grosor, fuerza)."""
    def __init__(self, puntos):
        self.p = np.float32(puntos)

    def __call__(self, im, k):
        if not self.p[0, 0] <= k <= self.p[-1, 0]:
            return im
        x0, y0, x1, y1, g, f = (float(np.interp(k, self.p[:, 0], self.p[:, i])) for i in range(1, 7))
        m = int(6 * g)
        xa, xb, ya, yb = max(0, int(min(x0, x1)) - m), min(im.shape[1], int(max(x0, x1)) + m), max(0, int(y0) - m), min(im.shape[0], int(y1) + m)
        gx, gy = np.meshgrid(np.arange(xa, xb, dtype=np.float32), np.arange(ya, yb, dtype=np.float32))
        l = max(1.0, float(np.hypot(x1 - x0, y1 - y0)))
        s = ((gx - x0) * (x1 - x0) + (gy - y0) * (y1 - y0)) / l ** 2                                     # 0 en la mano, 1 en la llama
        d = np.abs((gx - x0) * (y1 - y0) - (gy - y0) * (x1 - x0)) / l
        q = np.clip(s, 0, 1.25)
        h = np.hypot(gx - x0 - q * (x1 - x0), gy - y0 - q * (y1 - y0))                                   # el halo, redondo en las puntas
        fin = np.clip(s / .06 + .5, 0, 1) * np.clip((1.45 - s) / .45, 0, 1)
        a = g * (.62 + .38 * np.clip(s, 0, 1))                                                            # nace fina en la palma y se ensancha
        luz = f * (1.15 * fin * np.exp(-(d / a) ** 2) + .30 * np.exp(-(h / (2.2 * a)) ** 2) + .06 * np.exp(-(h / (2.6 * g)) ** 2))
        c = 1 - np.exp(-luz[..., None] * np.float32([2.6, 1.9, 1.35]))                                   # azul en el borde, blanco en el centro
        r = im.copy()
        z = r[ya:yb, xa:xb].astype(np.float32)
        r[ya:yb, xa:xb] = np.clip(255 - (255 - z) * (1 - c), 0, 255).astype(np.uint8)
        return r
