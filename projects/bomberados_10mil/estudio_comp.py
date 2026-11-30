# Pone a la persona grabada delante del estudio de bombero (capas de Cycles) sin que se note el corte:
#  - alfa de ISNet afinado con la pared conocida (la pared blanca limpia de cada clip) en la franja del borde;
#  - fondo = base + los tres focos rojos con parpadeo de fuego, desenfoque de cámara suave, halo de las luces y grano;
#  - la persona: luz cálida desde la izquierda, borde rojo del fuego que tiene detrás y «light wrap»;
#  - el sillón (real) un poco más oscuro y con el rojo asomando por el borde de arriba.
# Todo en el espacio de la ventana 4:5 de los fotogramas (1296×1620).
import numpy as np, cv2, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
SEG, CY = f"{OUT}/seg", f"{OUT}/cy"
W, H = 1296, 1620

def lin(x):  # sRGB 0..255 → lineal
    x = x / 255.0
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4).astype(np.float32)

def srgb(x):  # lineal → sRGB 0..255
    x = np.clip(x, 0, 1)
    return (np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055) * 255).astype(np.float32)

def hable(x):
    A, B, C, D, E, F = 0.15, 0.50, 0.10, 0.20, 0.02, 0.30
    f = lambda v: ((v * (A * v + C * B) + D * E) / (v * (A * v + B) + D * F)) - E / F
    return f(x) / f(np.float32(6.0))

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ el fondo
def gblur(x, sig, k=4):
    """Desenfoque grande hecho a 1/k de resolución (igual a la vista y mucho más rápido)."""
    h, w = x.shape[:2]
    y = cv2.resize(x, (w // k, h // k), interpolation=cv2.INTER_AREA)
    y = cv2.GaussianBlur(y, (0, 0), sig / k)
    return cv2.resize(y, (w, h), interpolation=cv2.INTER_LINEAR)

class Estudio:
    """Las capas del render ya preparadas (desenfoque de cámara y halo de las luces): por fotograma solo se suman."""
    def __init__(self, P):
        self.P = P
        ld = lambda n: np.load(f"{CY}/{n}.npy").astype(np.float32)[:, :, ::-1].copy()   # RGB → BGR como OpenCV
        base = cv2.GaussianBlur(ld("base") * P["base"], (0, 0), P["blur"])
        hi = np.clip(base - P["umbral_halo"], 0, None)
        self.base = base + gblur(hi, 14) * P["halo"] + gblur(hi, 40) * P["halo"] * 0.5
        self.reds = [cv2.GaussianBlur(ld(f"r{i}") * P["rojo"], (0, 0), P["blur"]) for i in range(3)]
        self.redblur = [gblur(r, 30) for r in self.reds]
        rng = np.random.default_rng(4)
        self.ph = rng.uniform(0, 2 * np.pi, (3, 4))
        self.walk = [np.cumsum(rng.normal(0, 1, 4000)) for _ in range(3)]

    def flicker(self, i, t):
        p = self.ph[i]
        v = (0.80 + 0.10 * np.sin(2 * np.pi * 1.1 * t + p[0]) + 0.06 * np.sin(2 * np.pi * 2.9 * t + p[1])
             + 0.04 * np.sin(2 * np.pi * 6.3 * t + p[2]) + 0.03 * np.sin(2 * np.pi * 11.0 * t + p[3]))
        k = t * 30.0; j = int(k) % 3990; f = k - int(k)
        wv = (self.walk[i][j] * (1 - f) + self.walk[i][j + 1] * f)
        wv = wv - np.mean(self.walk[i][max(0, j - 60):j + 60])
        return float(np.clip(v + 0.012 * wv, 0.55, 1.15))

    def frame(self, t):
        P = self.P
        w = [self.flicker(i, t) for i in range(3)]
        x = (self.base + sum(wi * r for wi, r in zip(w, self.reds))) * P["exp"]
        disp = hable(x * P["hable_exp"])
        redb = sum(wi * r for wi, r in zip(w, self.redblur))
        return disp.astype(np.float32), redb    # disp: 0..1 revelado; redb: la luz roja (lineal, desenfocada)

# ------------------------------------------------------------------ la persona
class Clip:
    def __init__(self, c):
        d = f"{SEG}/clip{c}"; self.d = d
        self.wall = np.load(f"{d}/wall.npy").astype(np.float32)
        self.B = cv2.imread(f"{d}/clean.png").astype(np.float32)
        self.n = len([f for f in os.listdir(d) if f.startswith("f") and f.endswith(".jpg")])
        # línea del sillón (primera fila sin pared en cada columna) para el rojo del borde
        self.line = np.argmax(self.wall < 0.5, axis=0).astype(np.float32)
        self.prev = None

    def load(self, i):
        I = cv2.imread(f"{self.d}/f{i:04d}.jpg").astype(np.float32)
        a0 = cv2.imread(f"{self.d}/a{i:04d}.png", 0).astype(np.float32) / 255
        return I, a0

def matte(I, a0, B, wall, prev=None, pelo=True):
    g = I / 255.0
    a = np.clip(cv2.ximgproc.guidedFilter(g, a0.astype(np.float32), 3, 4e-4), 0, 1)
    if prev is not None:                       # quita el parpadeo del borde sin arrastrar las manos
        dlt = np.abs(a - prev); a = np.where(dlt < 0.25, 0.65 * a + 0.35 * prev, a)
    band = ((a > 0.02) & (a < 0.98)).astype(np.uint8)
    band = cv2.dilate(band, np.ones((9, 9), np.uint8)).astype(bool) & (wall > 0.5)
    sure = (a > 0.97).astype(np.float32)
    num = gblur(I * sure[:, :, None], 7, 2); den = gblur(sure, 7, 2)[:, :, None]
    F = num / np.maximum(den, 1e-3)
    FB = F - B; d2 = (FB * FB).sum(2)
    akb = np.clip(((I - B) * FB).sum(2) / np.maximum(d2, 1.0), 0, 1)
    rel = np.clip((np.sqrt(d2) - 30) / 45, 0, 1) * np.clip(den[:, :, 0] * 4, 0, 1)
    tight = smooth(a, 0.15, 0.85)
    af = np.where(band, rel * akb + (1 - rel) * tight, tight).astype(np.float32)
    # el pelo: en la zona de arriba de la cabeza se recorta con la pared conocida (también por dentro de los rizos),
    # con el color del pelo sacado solo de lo que seguro no es pared
    ys, xs = np.nonzero(a > 0.5)
    hz = None
    if pelo and len(ys) > 500:
        top = ys.min(); sel = ys < top + 60
        x0, x1 = xs[sel].min() - 60, xs[sel].max() + 60
        zone = np.zeros_like(af); zone[max(0, top - 30):top + 150, max(0, x0):x1] = 1.0
        zone = cv2.GaussianBlur(zone, (0, 0), 12)
        dist = np.sqrt(((I - B) ** 2).sum(2))
        hair = ((a > 0.9) & (dist > 70)).astype(np.float32)
        nh = gblur(I * hair[:, :, None], 6, 2); dh = gblur(hair, 6, 2)[:, :, None]
        F2 = nh / np.maximum(dh, 1e-3)
        FB2 = F2 - B; d22 = (FB2 * FB2).sum(2)
        akb2 = np.clip(((I - B) * FB2).sum(2) / np.maximum(d22, 1.0), 0, 1)
        rel2 = np.clip((np.sqrt(d22) - 60) / 60, 0, 1) * np.clip(dh[:, :, 0] * 3, 0, 1)
        az = rel2 * akb2 + (1 - rel2) * af
        az = az * (1 - (1 - smooth(dist, 16, 48)))
        af = zone * np.minimum(af, az) + (1 - zone) * af
        F = F * (1 - zone[:, :, None]) + (zone[:, :, None] * (F2 * np.clip(dh * 3, 0, 1) + F * (1 - np.clip(dh * 3, 0, 1))))
        hz = zone
    return af, a, F, hz

def compose(clip, i, t, est, P):
    I, a0 = clip.load(i)
    a, araw, F, hz = matte(I, a0, clip.B, clip.wall, clip.prev)
    clip.prev = araw
    wall = clip.wall
    bgd, red = est.frame(t)                    # fondo revelado 0..1 y la luz roja lineal (sin revelar)
    bg = lin(bgd * 255)
    Il, Bl, Fl = lin(I), lin(clip.B), lin(np.clip(F, 0, 255))
    # 1) color de la persona sin la pared blanca mezclada en el borde
    s = smooth(a, 0.12, 0.65)
    if hz is not None: s = s * (1 - hz) + smooth(a, 0.55, 0.98) * hz          # en el pelo, el borde con el color del pelo
    s = s[:, :, None]
    Fh = np.clip((Il - (1 - a[:, :, None]) * Bl) / np.maximum(a[:, :, None], 0.04), 0, 1.5)
    Fp = Fh * s + Fl * (1 - s)
    # 2) la luz de la persona: cálida desde la izquierda (cara) y el rojo del fuego por el borde
    ys, xs = np.nonzero(a[: int(np.median(clip.line)) + 40] > 0.5)
    if len(xs) > 200:
        top = ys.min(); sel = ys < top + 320
        cx, cy = float(np.median(xs[sel])), float(top + 190)
    else:
        cx, cy = W / 2, 450
    X = np.arange(W, dtype=np.float32)[None, :]; Y = np.arange(H, dtype=np.float32)[:, None]
    lr = 1 + P["llave"] * np.tanh((cx - X) / 260.0)                       # más luz por la izquierda
    face = np.exp(-(((X - cx) / 260) ** 2 + ((Y - cy) / 330) ** 2))
    warm = np.stack([1 - P["calida"] * face, 1 + 0.15 * P["calida"] * face, 1 + P["calida"] * 0.9 * face], 2)   # BGR
    Fp = Fp * lr[:, :, None] * warm * P["exp_persona"]
    edge = np.clip(a - cv2.GaussianBlur(a, (0, 0), 5), 0, 1) * 2.2
    upper = smooth(-(Y - (np.median(clip.line) + 120)), -60, 60)            # el borde rojo, en la parte de arriba
    redmap = red * P["exp"] * P["hable_exp"]
    Fp = Fp + (edge * upper)[:, :, None] * redmap * P["borde_rojo"]
    wrap = (cv2.GaussianBlur(1 - a, (0, 0), 6) * a)[:, :, None]
    Fp = Fp + wrap * (gblur(bg, 10, 2) - Fp) * P["wrap"]
    # 3) la pared nueva detrás de la persona
    A = a[:, :, None]
    wallc = A * Fp + (1 - A) * bg
    # 4) lo que no es pared (sillón, suelo y la persona delante de él): original, el sillón más oscuro y con rojo arriba
    sofa = ((1 - a) * (1 - wall))[:, :, None]
    dl = Y - clip.line[None, :]
    glow = (np.exp(-np.clip(dl, 0, None) / 18.0) * (dl > -2))[:, :, None]
    redline = red[np.clip(clip.line.astype(int) - 25, 0, H - 1), np.arange(W)][None, :, :]
    other = Il * (1 - sofa) * (lr[:, :, None] * warm * P["exp_persona"]) + sofa * (Il * P["sillon"] + glow * redline * P["exp"] * P["hable_exp"] * P["rojo_sillon"])
    other = other + (edge * upper)[:, :, None] * redmap * P["borde_rojo"] * (1 - wall[:, :, None])
    Wm = wall[:, :, None]
    out = Wm * wallc + (1 - Wm) * other
    # 5) acabado: viñeta, un poco de contraste y grano (más en el fondo, que viene limpio del render)
    vig = 1 - P["vineta"] * (((X - W / 2) / (W / 2)) ** 2 + ((Y - H * 0.45) / (H / 2)) ** 2)
    out = out * np.clip(vig, 0.5, 1)[:, :, None]
    o = srgb(out)
    o = (o - 128) * P["contraste"] + 128
    rng = np.random.default_rng(int(t * 1000) + 7)
    n = rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)
    n = cv2.resize(n, (W, H), interpolation=cv2.INTER_LINEAR)
    o = o + n[:, :, None] * (P["grano"] + P["grano_fondo"] * (1 - A) * Wm)
    return np.clip(o, 0, 255).astype(np.uint8), a

P0 = dict(base=1.0, rojo=0.32, exp=1.0, blur=1.1, umbral_halo=0.9, halo=0.35, hable_exp=3.0, llave=0.06, calida=0.06,
          exp_persona=1.0, borde_rojo=0.55, wrap=0.22, sillon=0.8, rojo_sillon=0.35, vineta=0.16, contraste=1.04, grano=1.6, grano_fondo=1.6)
