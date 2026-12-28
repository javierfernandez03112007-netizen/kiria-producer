# Cuece patio/atras1.webp (x 0…24, z −25…−1; 1,2 cm por punto) y patio/atras2.webp (x −14…46, z −61…−1; 2,9 cm): el COLOR del patio de detrás visto desde el dron: asfalto viejo con parches y juntas selladas,
# la solera de hormigón con sus losas, el canalillo, las plazas, el paso de cebra, el helipuerto, las rodadas y las manchas. sRGB; la textura fina la pone patio.js.   python3 atras.py [carpeta para verlos]
# Todo se calcula en metros del mundo: los dos mapas casan.
import numpy as np, os, sys
from scipy.ndimage import gaussian_filter as G, map_coordinates
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)) + '/../'; TN = 512
TILE = [G(np.random.default_rng(90 + i).standard_normal((TN, TN)), 1.1, mode='wrap') for i in range(6)]; TILE = [t / t.std() for t in TILE]
sm = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
rn = np.random.default_rng(12)
def pinta(X0, Z0, L, N=2048):
    px = L / N; x, z = np.meshgrid(X0 + (np.arange(N) + .5) * px, Z0 + (np.arange(N) + .5) * px)
    def nz(s, i=0, a=0.4, ex=1.): c, e = np.cos(a), np.sin(a); return map_coordinates(TILE[i % 6], [((x * e + z * c) / s + 7.3 * i) % TN, ((x * c - z * e) / (s * ex) + 3.1 * i) % TN], order=1, mode='wrap')
    def fb(s, i=0, n=4): return sum((nz(s / 2 ** k, i + k, .4 + k) if s / 2 ** k > px * .7 else 0) * .55 ** k for k in range(n)) / 1.2
    a, b, c = fb(2.6, 0), fb(.8, 2), fb(.16, 4, 3); M = np.empty((N, N, 3)); M[:] = (.150, .147, .142); cov = lambda d: np.clip(.5 - d / px, 0, 1)          # d < 0: dentro
    def por(k, col): M[:] = M * (1 + k[..., None] * (np.array(col) - 1))
    def tapa(k, col): M[:] = M * (1 - k[..., None]) + k[..., None] * np.array(col)
    def rect(x0, x1, z0, z1): return np.maximum(np.maximum(x0 - x, x - x1), np.maximum(z0 - z, z - z1))
    def seg(ax, az, bx, bz): dx, dz = bx - ax, bz - az; t = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return np.hypot(x - ax - t * dx, z - az - t * dz)
    M *= (1 + .10 * a + .07 * b + .05 * c)[..., None]; por(sm(.3, 2.0, a * .8 + .5 * nz(7., 1)) * .55, (1.32, 1.30, 1.25)); por(sm(.6, 2.2, fb(1.7, 3)) * .4, (.74, .73, .73))                      # polvo claro y zonas gastadas
    # parches más nuevos, con el corte sellado, y las grietas selladas con betún
    for x0, x1, z0, z1, k in [(5.2, 6.7, -23.5, -13.6, .8), (12.6, 20.5, -28.6, -26.8, .7), (3.0, 7.2, -30.5, -28.2, .6), (20.8, 22.6, -33, -12, .7), (-9, -4, -24, -20, .7), (6.6, 9.4, -44, -36, .7), (27, 33, -30, -28.7, .7)]:
        d = rect(x0, x1, z0, z1) + .015 * c; por(cov(d) * k, (.60, .60, .62)); por(np.exp(-(d / .035) ** 2) * .85, (.35, .34, .34))
    for ax, az, an, l in [(9.5, -12.2, 2.9, 7), (7.4, -25.6, -.1, 12), (17, -24.4, 2.2, 6), (4.2, -20, 1.2, 9), (12.4, -30, .3, 8), (25, -26, 1.9, 9), (28, -18, .4, 9), (6, -47, .5, 9), (-6, -30, .2, 14), (1, -36, 1.0, 9)]:
        p = np.array([ax, az]); r2 = np.random.default_rng(int(abs(ax * 31 + az * 17)))
        for j in range(int(l / .55)):
            an += r2.normal(0, .33); q = p + .55 * np.array([np.cos(an), np.sin(an)]); i0, i1 = sorted((p[0], q[0])); j0, j1 = sorted((p[1], q[1])); u0, u1 = max(0, int((i0 - .2 - X0) / px)), min(N, int((i1 + .2 - X0) / px)); v0, v1 = max(0, int((j0 - .2 - Z0) / px)), min(N, int((j1 + .2 - Z0) / px))
            if u1 > u0 and v1 > v0: s = np.s_[v0:v1, u0:u1]; dd = np.hypot(*(lambda t: (x[s] - p[0] - t * (q - p)[0], z[s] - p[1] - t * (q - p)[1]))(np.clip(((x[s] - p[0]) * (q - p)[0] + (z[s] - p[1]) * (q - p)[1]) / .3025, 0, 1))); k = np.clip(.5 - (dd - .035 - .012 * b[s]) / px, 0, 1)[..., None] * .8; M[s] = M[s] * (1 - k) + k * np.array([.045, .044, .045])
            p = q
    # hormigón: la solera de detrás de la torre, la del helipuerto y la acera de la nave
    def losas(d, P, ox, oz, col):
        k = cov(d)[..., None]; ix, iz = np.floor((x - ox) / P), np.floor((z - oz) / P); h = np.sin(ix * 12.9 + iz * 78.2) * 43758.5; h -= np.floor(h); q = np.array(col) * (1 + .20 * (h - .5) + .07 * a + .06 * b + .05 * c)[..., None]
        dj = np.minimum(np.abs((x - ox + P / 2) % P - P / 2), np.abs((z - oz + P / 2) % P - P / 2)); q *= 1 - np.exp(-dj / .10)[..., None] * .22; q *= 1 - (np.clip(.5 - (dj - .012) / max(px, .02), 0, 1) * min(1, .024 / px + .2))[..., None] * .75; q *= 1 - (sm(.5, 2.0, fb(1.4, 1)) * .32)[..., None]; M[:] = M * (1 - k) + q * k; por(np.exp(-(d / .06) ** 2) * .6, (.45, .44, .43))
    losas(rect(-40, 15.2, -10.6, -3.7), 3.5, 1.0, -3.7, (.315, .300, .275)); losas(rect(13.2, 25.8, -45.8, -33.2), 3.15, 13.2, -45.8, (.34, .325, .30)); losas(rect(2, 40, -62, -47.4), 4.0, 10, -47.4, (.28, .27, .25))
    d = rect(-40, 15.2, -10.92, -10.62); tapa(cov(d), (.07, .07, .072)); por(cov(d) * (np.sin(x * 60) > 0) * (1 if px < .02 else 0), (2.6, 2.6, 2.6)); por(np.exp(-np.maximum(d, 0) / .25) * (d > 0) * .35, (.6, .58, .55))      # el canalillo, con su rejilla
    # agua que escurre hacia el canalillo y manchas
    por(sm(.7, 1.8, nz(.5, 3, 0., 1.) + .3 * b) * np.exp(-np.maximum(z + 10.6, 0) / 1.7) * (z > -10.6) * (x < 15.2) * .4, (.62, .60, .57))
    def mancha(cx, cz, r, f, col): d = np.hypot(x - cx, z - cz) / r + .22 * b + .08 * c; por((1 - sm(.6, 1.0, d)) * f, col)
    for cx, cz, r, f in [(10.9, -15.3, .5, .7), (10.6, -16.5, .3, .8), (15.1, -15.0, .55, .75), (14.8, -17, .25, .8), (19.3, -15.2, .5, .7), (19.0, -18.8, .8, .5), (23.4, -16, .5, .6), (8.6, -11.9, .35, .8), (12.9, -12.9, .5, .5), (6.0, -9.1, .35, .5), (9.9, -7.4, .9, .35), (12.6, -5.6, .4, .7), (5.4, -26, .6, .7), (18.3, -25.5, .7, .6), (30.1, -24, .6, .6), (4.0, -4.4, .6, .4)]: mancha(cx, cz, r, f, (.34, .33, .32))
    for cx, cz, r, f in [(10.8, -8.4, 1.8, .5), (12.6, -7.4, 1.1, .5), (7.0, -4.9, 1.2, .35), (3.5, -8.7, 1.5, .4), (16.8, -36, 1.6, .4)]: mancha(cx, cz, r, f, (.62, .62, .63))                                   # charcos ya secos de las prácticas
    # rodadas: dos pares de gemelas que salen de las plazas y giran hacia la izquierda y hacia la derecha; goma quemada en el carril
    def rod(f, k, w=.16):
        for l in (-1.0, 1.0): por((1 - sm(w * .7, w, np.abs(f + l))) * np.clip(.5 + .35 * b + .3 * nz(3., 5), 0, 1) * k, (.58, .57, .57))
    def arco(cx, cz, r, x0, x1, z0, z1, k): q = (sm(x0 - 1, x0, x) * sm(x1 + 1, x1, x) * sm(z0 - 1, z0, z) * sm(z1 + 1, z1, z)); rod(np.hypot(x - cx, z - cz) - r + 1e3 * (q < .001), k * q)
    for bx, s in [(10.8, -1), (15.0, -1), (15.0, 1), (19.2, 1)]: arco(bx + s * 6, -17.8, 6., min(bx, bx + s * 6) - 1.2, max(bx, bx + s * 6) + 1.2, -17.5, -10.95, .75)
    for bx in (10.8, 15.0, 19.2): rod(x - bx + 1e3 * ((z > -14) | (z < -23)), .55)
    rod(z + 12.1 + .25 * np.sin(x * .23), .55); rod(z + 25.6 + .3 * np.sin(x * .2 + 1), .6); rod(z + 47.6 + .2 * np.sin(x * .3), .5); rod((x - 27.6 + .3 * np.sin(z * .2)) + 1e3 * (z < -46), .5); arco(4.5, -36.5, 11.2, 5, 17, -46, -25, .7)
    for cx, cz, r in [(9.2, -26.6, 3.1), (10.0, -26.0, 3.6)]: por((1 - sm(.09, .15, np.abs(np.hypot(x - cx, z - cz) - r))) * np.clip(.3 + .6 * nz(1.6, 2), 0, 1) * .7, (.36, .36, .37))
    # ------------------------------------------------ PINTURA (d < 0: pintado). ga: cuánto se ha gastado
    ru = .5 + .075 * fb(.7, 1) + .10 * c + .12 * fb(.05, 3, 2) + .05 * a; BL, AM = (.70, .69, .65), (.62, .40, .055)
    def pin(d, col, ga=.42): tapa(cov(d) * sm(ga - .10, ga + .10, ru) * .92, np.array(col) * 1.)
    def ray(ax, az, bx, bz, w, col, ga=.42): dx, dz = bx - ax, bz - az; l = np.hypot(dx, dz); t = ((x - ax) * dx + (z - az) * dz) / l; n = np.abs((x - ax) * dz - (z - az) * dx) / l; pin(np.maximum(n - w / 2, np.maximum(-t, t - l)), col, ga)
    for i in range(6): ray(8.7 + 4.2 * i, -14.0, 8.7 + 4.2 * i, -23.4, .13, BL, .36)                                                                                      # plazas de los camiones
    ray(8.7, -23.4, 29.7, -23.4, .13, BL, .38)
    q = np.abs(((x + z) / 1.1) % 1 - .5) * 1.1 / 1.414 - .10; pin(np.maximum(rect(8.7, 21.3, -13.95, -13.0), q), AM, .40); [pin(np.abs(rect(8.7, 21.3, -13.95, -13.0)) - .06, AM, .38)]          # la banda de no aparcar, en amarillo
    for i in range(5): pin(rect(4.35 + .95 * i, 4.85 + .95 * i, -14.3, -11.3) + 1e3 * (4.35 + .95 * i > 8.3), BL, .40)                                                             # paso de cebra: de la torre a las plazas
    ray(-40, -4.05, 15.0, -4.05, .10, AM, .45); ray(-40, -27.6, 8, -27.6, .12, BL, .44)
    for i in range(12): ray(14.8 + 3 * i, -28.9, 16.3 + 3 * i, -28.9, .12, BL, .42)
    for cx, cz, s in [(24.4, -12.1, 1), (3.0, -25.7, -1), (22.4, -25.6, 1)]: pin(np.maximum(np.abs(z - cz) - .09, np.abs(x - cx) - 1.0), BL, .40); u = (x - cx) * s - 1.0; pin(np.maximum(np.abs(z - cz) - .34 * (1 - u / .9), np.maximum(-u, u - .9)), BL, .40)
    # el helipuerto: disco gris oscuro, aro blanco, aro amarillo y la H, limpia (recién repintada: desgaste suave, sin calvas). La H va girada hacia el dron (20°) y alargada a lo largo de su mirada, como las letras pintadas en la calzada: se ve de lado, a 19° del suelo, y tiene que leerse en el fotograma 0
    def lim(d, col, f=.96): tapa(cov(d) * f * (.80 + .20 * sm(.26, .46, ru)), np.array(col) * 1.)
    H = np.hypot(x - 19.5, z + 39.5); lim(H - 4.0, (.120, .138, .134), .90); lim(np.abs(H - 5.35) - .19, AM); lim(np.abs(H - 4.0) - .13, BL); hc, hs = np.cos(np.radians(20)), np.sin(np.radians(20)); dx, dz = np.abs((x - 19.5) * hc + (z + 39.5) * hs), np.abs((z + 39.5) * hc - (x - 19.5) * hs); lim(np.minimum(np.maximum(np.abs(dx - 1.12) - .33, dz - 2.55), np.maximum(dx - 1.12, dz - .48)), (.78, .77, .73))
    for i in range(5): ray(27.8, -35.4 - 2.7 * i, 33.0, -35.4 - 2.7 * i, .10, BL, .42)
    # chicles, gotas y grava suelta
    r3 = np.random.default_rng(4)
    for i in range(1500): cx, cz, rr = r3.uniform(-2, 26), r3.uniform(-46, -1), r3.uniform(.012, .05); i0, j0 = int((cx - X0) / px), int((cz - Z0) / px); w = int(.08 / px) + 1; s = np.s_[max(0, j0 - w):max(0, j0 + w), max(0, i0 - w):max(0, i0 + w)]; M[s] *= (1 - np.clip(.5 - (np.hypot(x[s] - cx, z[s] - cz) - rr) / px, 0, 1) * r3.uniform(.2, .6))[..., None]
    M = M * (1 + .10 * np.random.default_rng(1).standard_normal((N, N)) * min(1, .012 / px))[..., None]
    return (np.clip(M, 0, 1) ** (1 / 2.2) * 255 + .5).astype('uint8')
for n, q in (('atras1', (0., -25., 24.)), ('atras2', (-14., -61., 60.))):
    im = Image.fromarray(pinta(*q)); im.save(D + n + '.webp', quality=84, method=6)
    if len(sys.argv) > 1: im.resize((1100, 1100)).save(sys.argv[1] + '/' + n + '.jpg')
