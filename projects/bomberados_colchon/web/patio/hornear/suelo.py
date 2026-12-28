# Cuece patio/suelo.webp: lo que hace que el hormigón del patio no se repita (manchas de agua y aceite, rodadas, polvo, grietas, serrín de las botas), sobre x −8…8 y z −11…5 (2048 px: 7,8 mm por punto)
# y patio/ruido.png, un ruido que casa por los bordes (r: grande · g: fino · b: rayas) para gastar la pintura.   python3 suelo.py
# suelo: cada canal = lo que multiplica al color del hormigón ÷ 2,5 (lineal). Fuera de la zona, neutro (0,4)
import numpy as np, os
from scipy.ndimage import gaussian_filter as G, map_coordinates
from PIL import Image, ImageDraw
D = os.path.dirname(os.path.abspath(__file__)) + '/../'; N = 2048; X0, Z0, L = -8., -11., 16.; PX = N / L; r = np.random.default_rng(7)
def ru(s, seed, a=1): q = np.random.default_rng(seed).standard_normal((N, N)); q = G(q, (s, s * a), mode='wrap'); return q / q.std()
def fb(s, seed, n=4): return sum(ru(max(s / 2 ** i, .5), seed + i) * .55 ** i for i in range(n)) / 1.2
sm = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
xs = X0 + (np.arange(N) + .5) / PX; x, z = np.meshgrid(xs, Z0 + (np.arange(N) + .5) / PX)
M = np.ones((N, N, 3))
def por(k, c): M[:] = M * (1 + k[..., None] * (np.array(c) - 1))          # k 0-1: hasta multiplicar por c
# losas: cada una con su tono
JX, JZ, P = -2.45, 2.95, 3.3; ix = np.floor((x - JX) / P).astype(int); iz = np.floor((z - JZ) / P).astype(int); h = np.sin(ix * 12.9 + iz * 78.2) * 43758.5; h -= np.floor(h); M *= (1 + .20 * (h - .5))[..., None]
a = fb(110, 1); b = fb(34, 20); c = fb(9, 40); M *= (1 + .075 * a + .055 * b + .04 * c)[..., None]
por(sm(.4, 2.2, fb(60, 60) * .8 + .35 * c) * .5, (.80, .78, .74))                            # polvo y humedad vieja
dj = np.minimum(np.abs((x - JX + P / 2) % P - P / 2), np.abs((z - JZ + P / 2) % P - P / 2)); por(np.exp(-dj / .035) * (.45 + .25 * np.tanh(b)) , (.62, .60, .55)); por(np.exp(-dj / .22) * .28, (.80, .79, .76))
def mancha(cx, cz, rr, seed, fuerza, col, borde=.5):
    d = np.hypot(x - cx, z - cz) / rr + .20 * fb(26, seed, 5) + .05 * c; k = 1 - sm(.82, 1.0, d); por(k * fuerza, col); por(np.exp(-((d - .93) / .05) ** 2) * fuerza * borde, col)
for i, (cx, cz, rr, f) in enumerate([(-1.25, 2.7, .42, .55), (1.75, 2.6, .55, .5), (.95, 3.55, .30, .5), (-3.6, 1.6, .7, .5), (3.6, 1.2, .8, .45), (-2.2, -6.3, .8, .55), (-4.2, -8.4, 1.0, .5), (.8, -6.0, .6, .5), (3.5, -5.6, .9, .5), (-6.3, -5.2, .9, .4)]): mancha(cx, cz, rr, 100 + i * 7, f, (.60, .60, .60))
for i, (cx, cz, rr, f) in enumerate([(-.95, 3.72, .10, .8), (-.72, 3.80, .045, .8), (1.62, 1.72, .07, .6), (2.7, 3.2, .13, .8), (-3.3, 3.1, .15, .8), (-3.0, -9.7, .28, .85), (-2.2, -10.2, .12, .8), (-4.6, -10.4, .2, .8), (-5.0, -7.2, .16, .7)]): mancha(cx, cz, rr, 300 + i * 5, f, (.30, .29, .28), .0)
# agua que escurre de las salas, en su borde de delante y de detrás
fila = sm(10.4, 10.2, np.abs(x)); por(fila * np.exp(-np.maximum(z, 0) / (.10 + .10 * sm(-1, 2, b))) * (z > -.2) * .6, (.62, .60, .56)); por(fila * np.exp(-np.maximum(-3.9 - z, 0) / (.25 + .25 * sm(-1, 2, b))) * (z < -3.5) * .6, (.6, .59, .56))
# rodadas: dos ruedas gemelas por lado; la goma marca solo a ratos
tac = .55 + .45 * np.sign(np.sin(x * 0 + (z * .9 + x * .25) * 70))
def rodada(f, w, k, seed):
    for lado in (-.98, .98):
        for g in (-.11, .11): d = np.abs(f + lado + g); por((1 - sm(w * .75, w, d)) * np.clip(.35 + .5 * fb(50, seed) + .3 * ru(1.2, seed + 9), 0, 1) * k * (.6 + .4 * tac), (.60, .59, .59))
rodada(x * .985 - .17 * (z - 3) + 1.35 - .012 * (z - 3) ** 2, .085, .62, 500); rodada(x * .93 + .35 * (z - 2.4) - 2.6, .085, .5, 520); rodada((z + 11.0) * 1.0 + .02 * x * x * .5, .085, .7, 540)
rodada(x + 3.3 + .02 * (z + 8) ** 2, .085, .6, 560)
# arrastres y roces finos
im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
for i in range(150): p = np.array([r.uniform(0, N), r.uniform(0, N)]); an = r.uniform(0, 6.28); l = r.uniform(10, 90); d.line([tuple(p), tuple(p + l * np.array([np.cos(an), np.sin(an)]))], fill=int(r.uniform(60, 190)), width=1)
k = np.asarray(im) / 255.; por(k * .5 * (ru(3, 77) > -.2), (1.35, 1.34, 1.32))
# grietas
im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
for (px, pz, an, l) in [(.85, 2.05, .5, 1.5), (-2.45, .9, -.5, 1.3), (4.1, 3.1, 2.6, 2.4), (-5.7, -4.6, -.4, 2.6), (-2.4, -8.0, -1.9, 1.9), (1.4, -4.2, -1.3, 1.6)]:
    p = np.array([px, pz]); s = .03
    for j in range(int(l / s)): an += r.normal(0, .22); q = p + s * np.array([np.cos(an), np.sin(an)]); d.line([tuple((p - [X0, Z0]) * PX), tuple((q - [X0, Z0]) * PX)], fill=int(210 * (1 - j * s / l) + 40), width=1); p = q
k = np.asarray(im) / 255.; por(G(k, 2.2) * 1.2, (.75, .74, .72)); por(np.clip(k, 0, 1), (.42, .41, .39))
# chicles y salpicaduras
for i in range(420): cx, cz, rr = r.uniform(-8, 8), r.uniform(-11, 5), r.uniform(.006, .021); i0, j0 = int((cx - X0) * PX), int((cz - Z0) * PX); w = 5; s = np.s_[max(0, j0 - w):j0 + w, max(0, i0 - w):i0 + w]; dd = np.hypot(x[s] - cx, z[s] - cz); M[s] *= (1 - (1 - sm(rr * .6, rr * 1.2, dd)) * r.uniform(.15, .5))[..., None]
# EL SERRÍN que sacan las botas: polvo suelto delante de la puerta de su sala (x 0,1 a 1,9), y pisadas que se van borrando hacia la meta
grano = sm(.2, 1.6, ru(.9, 700)); zf = np.maximum(z, 0); dens = 1.5 * np.exp(-(zf / (.50 + .12 * a)) ** 1.2) * sm(-.15, .30, x) * sm(2.15, 1.6, x) * (.45 + .55 * np.exp(-((x - .55) / .55) ** 2)); dens += .95 * np.exp(-((x - .40 + .16 * zf) / .28) ** 2) * np.exp(-(zf / 1.15) ** 2); dens *= (z > -.12) * np.clip(.75 + .35 * b + .3 * c, .1, 1.5)
ser = np.clip(dens * (.42 + 1.1 * grano), 0, 1); hu = np.zeros((N, N))
def bota(cx, cz, an, k, izq):
    u = (x - cx) * np.cos(an) - (z - cz) * np.sin(an); v = (x - cx) * np.sin(an) + (z - cz) * np.cos(an); u = u * (1 if izq else -1); pl = (np.hypot((u - .004 * 1) / .050, (v - .055) / .088) < 1) | (np.hypot(u / .036, (v + .105) / .042) < 1) | ((np.abs(u) < .030) & (np.abs(v + .03) < .06) & (np.sin(v * 200) > .3)); return pl * (np.sin(v * 260 + np.abs(u) * 90) > -.45) * k
CAM = [([.42, .10], [.36, .55], [.40, .95], [.16, 1.35], [.0, 1.72]), ([.62, .12], [.74, .62], [.98, 1.15], [1.05, 1.75], [1.3, 2.4]), ([.30, .2], [.10, .75], [-.35, 1.2], [-.9, 1.5], [-1.5, 1.9]), ([.5, .15], [.45, .8], [.35, 1.5], [.42, 2.3], [.5, 3.2])]
for n, C in enumerate(CAM):
    C = np.array(C); s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
    for j, q in enumerate(np.arange(0, s[-1], .33)): p = np.array([np.interp(q, s, C[:, i]) for i in (0, 1)]); p2 = np.array([np.interp(q + .1, s, C[:, i]) for i in (0, 1)]); e = p2 - p; e /= np.hypot(*e) + 1e-9; an = np.arctan2(e[0], e[1]) + r.normal(0, .1); lado = 1 if j % 2 else -1; hu = np.maximum(hu, bota(p[0] + lado * .10 * e[1], p[1] - lado * .10 * e[0], an, 1.0 * np.exp(-q / 2.4), lado > 0))
ser = np.clip(ser + G(hu, .7) * np.clip(.75 + .25 * c + .5 * (grano - .3), 0, 1), 0, 1) * (z < 4.6); M = M * (1 - .92 * ser[..., None]) + .92 * ser[..., None] * np.array([1.75, 1.40, .90]) * (.85 + .3 * grano)[..., None]
# los bordes, a neutro
e = np.minimum(np.minimum(x - X0, X0 + L - x), np.minimum(z - Z0, Z0 + L - z)); k = sm(0, 1.0, e)[..., None]; M = 1 + (M - 1) * k
Image.fromarray((np.clip(M / 2.5, 0, 1) * 255 + .5).astype('uint8')).save(D + 'suelo.webp', quality=86, method=6)
N = 512; R = np.stack([np.clip(.5 + .19 * fb(24, 800, 5), 0, 1), np.clip(.5 + .22 * ru(1.1, 820), 0, 1), np.clip(.5 + .22 * (G(np.random.default_rng(5).standard_normal((N, N)), (.6, 14), mode='wrap') / .13), 0, 1)], -1); Image.fromarray((R * 255).astype('uint8')).save(D + 'ruido.png')
Image.fromarray((np.clip(M * .2, 0, 1) ** .4545 * 255).astype('uint8')).resize((1400, 1400)).save('/tmp/claude-0/-home-user-kiria-producer/ee500815-51d8-53ab-be32-bb2d2734b5d1/scratchpad/colchon/suelo_v.jpg')
