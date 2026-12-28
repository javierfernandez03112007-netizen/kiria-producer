# Cuece patio/suelo.webp: el ASFALTO de delante de la torre (x −8…8, z −5…11; 2048 px: 7,8 mm por punto): lo que multiplica al color ÷ 2,5 (manchas, aceite, rodadas, parches, grietas selladas, chicles)
# y patio/ruido.png, un ruido que casa por los bordes (r: grande · g: fino · b: rayas) para gastar la pintura.   python3 suelo.py   (de projects/bomberados_colchon/web/patio/hornear)
import numpy as np, os
from scipy.ndimage import gaussian_filter as G, map_coordinates
from PIL import Image, ImageDraw
D = os.path.dirname(os.path.abspath(__file__)) + '/../'; N = 2048; X0, Z0, L = -8., -5., 16.; PX = N / L; r = np.random.default_rng(7)
def ru(s, seed, a=1): q = np.random.default_rng(seed).standard_normal((N, N)); q = G(q, (s, s * a), mode='wrap'); return q / q.std()
def fb(s, seed, n=4): return sum(ru(max(s / 2 ** i, .5), seed + i) * .55 ** i for i in range(n)) / 1.2
sm = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
xs = X0 + (np.arange(N) + .5) / PX; x, z = np.meshgrid(xs, Z0 + (np.arange(N) + .5) / PX)
M = np.ones((N, N, 3))
def por(k, c): M[:] = M * (1 + k[..., None] * (np.array(c) - 1))          # k 0-1: hasta multiplicar por c
a = fb(110, 1); b = fb(34, 20); c = fb(9, 40); M *= (1 + .075 * a + .055 * b + .04 * c)[..., None]
por(sm(.4, 2.2, fb(60, 60) * .8 + .35 * c) * .5, (.80, .78, .74))                            # polvo y humedad vieja
def parche(x0, x1, z0, z1, k):                                                             # parche de asfalto más nuevo, con su corte sellado
    d = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(z0 - z, z - z1)) + .012 * c; por(sm(.012, -.012, d) * k, (.66, .66, .67)); por(np.exp(-(d / .018) ** 2) * .9, (.38, .37, .37))
parche(-3.9, -2.2, .9, 4.4, .8); parche(3.35, 7.6, 3.55, 5.0, .6)
def mancha(cx, cz, rr, seed, fuerza, col, borde=.5):
    d = np.hypot(x - cx, z - cz) / rr + .20 * fb(26, seed, 5) + .05 * c; k = 1 - sm(.82, 1.0, d); por(k * fuerza, col); por(np.exp(-((d - .93) / .05) ** 2) * fuerza * borde, col)
for i, (cx, cz, rr, f) in enumerate([(-1.25, 2.7, .42, .55), (3.4, 4.6, .55, .5), (.75, 4.35, .30, .5), (-3.6, 1.6, .7, .5), (3.6, 1.2, .8, .45), (-2.2, -6.3, .8, .55), (-4.2, -8.4, 1.0, .5), (.8, -6.0, .6, .5), (3.5, -5.6, .9, .5), (-6.3, -5.2, .9, .4)]): mancha(cx, cz, rr, 100 + i * 7, f, (.60, .60, .60))
for i, (cx, cz, rr, f) in enumerate([(.35, 3.72, .10, .8), (.52, 3.90, .045, .8), (3.45, 3.6, .15, .8), (2.7, 5.4, .13, .8), (-3.3, 3.1, .15, .8), (-3.0, -9.7, .28, .85), (-2.2, -10.2, .12, .8), (-4.6, -10.4, .2, .8), (-5.0, -7.2, .16, .7)]):      # aceite viejo: flojo (al 35 %) y con el borde deshecho en 5 cm: recortado y negro parecía la sombra de algo que no está
    d = np.hypot(x - cx, (z - cz) * 1.15) + .030 * fb(20, 300 + i * 5, 4); por((1 - sm(max(0, rr - .035), rr + .045, d)) * f * (.35 if cz > 0 else .7) * np.clip(.85 + .25 * c, .4, 1.2), (.30, .29, .28))
# agua que escurre de la torre
fila = sm(3.4, 3.0, x) * sm(-5.7, -5.3, x); por(fila * np.exp(-np.maximum(z, 0) / (.25 + .25 * sm(-1, 2, b))) * (z > -.2) * .5, (.62, .60, .56))
# rodadas: dos ruedas gemelas por lado; la goma marca solo a ratos
tac = .55 + .45 * np.sign(np.sin(x * 0 + (z * .9 + x * .25) * 70))
def rodada(f, w, k, seed):
    for lado in (-.98, .98):
        for g in (-.11, .11): d = np.abs(f + lado + g); por((1 - sm(w * .75, w, d)) * np.clip(.35 + .5 * fb(50, seed) + .3 * ru(1.2, seed + 9), 0, 1) * k * (.6 + .4 * tac), (.60, .59, .59))
rodada(x * .985 - .17 * (z - 3) + 1.35 - .012 * (z - 3) ** 2, .085, .62, 500); rodada(x * .93 + .35 * (z - 2.4) - 2.6, .085, .5, 520); rodada((z - 6.2) * 1.0 + .02 * x * x * .5, .085, .5, 540)
# arrastres y roces finos
im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
for i in range(150): p = np.array([r.uniform(0, N), r.uniform(0, N)]); an = r.uniform(0, 6.28); l = r.uniform(10, 90); d.line([tuple(p), tuple(p + l * np.array([np.cos(an), np.sin(an)]))], fill=int(r.uniform(60, 190)), width=1)
k = np.asarray(im) / 255.; por(k * .5 * (ru(3, 77) > -.2), (1.35, 1.34, 1.32))
# grietas
im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
for (px, pz, an, l) in [(3.2, 1.05, .5, 2.6), (-2.45, .9, -.5, 1.3), (4.1, 3.1, 2.6, 2.4), (-.9, 5.6, -.3, 3.2), (-5.5, 6.0, .4, 2.0), (-1.7, .5, 1.3, 2.4)]:
    p = np.array([px, pz]); s = .03
    for j in range(int(l / s)): an += r.normal(0, .22); q = p + s * np.array([np.cos(an), np.sin(an)]); d.line([tuple((p - [X0, Z0]) * PX), tuple((q - [X0, Z0]) * PX)], fill=int(210 * (1 - j * s / l) + 40), width=1); p = q
k = np.asarray(im) / 255.; por(G(k, 2.2) * 1.2, (.75, .74, .72)); por(np.clip(k, 0, 1), (.42, .41, .39))
# chicles y salpicaduras
for i in range(420): cx, cz, rr = r.uniform(-8, 8), r.uniform(-5, 11), r.uniform(.006, .021); i0, j0 = int((cx - X0) * PX), int((cz - Z0) * PX); w = 5; s = np.s_[max(0, j0 - w):j0 + w, max(0, i0 - w):i0 + w]; dd = np.hypot(x[s] - cx, z[s] - cz); M[s] *= (1 - (1 - sm(rr * .6, rr * 1.2, dd)) * r.uniform(.15, .5))[..., None]
# los bordes, a neutro
e = np.minimum(np.minimum(x - X0, X0 + L - x), np.minimum(z - Z0, Z0 + L - z)); k = sm(0, 1.0, e)[..., None]; M = 1 + (M - 1) * k
Image.fromarray((np.clip(M / 2.5, 0, 1) * 255 + .5).astype('uint8')).save(D + 'suelo.webp', quality=86, method=6)
N = 512; R = np.stack([np.clip(.5 + .19 * fb(24, 800, 5), 0, 1), np.clip(.5 + .22 * ru(1.1, 820), 0, 1), np.clip(.5 + .22 * (G(np.random.default_rng(5).standard_normal((N, N)), (.6, 14), mode='wrap') / .13), 0, 1)], -1); Image.fromarray((R * 255).astype('uint8')).save(D + 'ruido.png')
import sys
if len(sys.argv) > 1: Image.fromarray((np.clip(M * .2, 0, 1) ** .4545 * 255).astype('uint8')).resize((1400, 1400)).save(sys.argv[1])
