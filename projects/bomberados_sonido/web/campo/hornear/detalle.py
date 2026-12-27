# LOS DETALLES del suelo, sacados de las texturas escaneadas (tierra, hierba…) y con las labores encima. Dos libros: fino.webp (8 capas de 512², 9 m cada una) y medio.webp (6 capas de 1024², 132 m). Son factores: 128 = sin cambio (color ÷ 2)
import numpy as np, cv2, os
D = os.path.dirname(os.path.abspath(__file__)); O = D + '/..'; C = D + '/../../../../../bomberados/plantillas/realismo/cache/ph/tex/'; rng = np.random.default_rng(3)
def t(n, k=1, N=512):                                              # escaneada, repetida k veces, sin su color medio ni manchas grandes: solo el grano
    i = cv2.imread(C + n + '/diff.jpg').astype(np.float32) / 255; i = i ** 2.2; m = cv2.resize(np.tile(cv2.resize(i, (8, 8), interpolation=cv2.INTER_AREA), (3, 3, 1)), (3072, 3072), interpolation=cv2.INTER_CUBIC)[1024:2048, 1024:2048]; i = i / m; s = int(N / k); i = cv2.resize(i, (s, s), interpolation=cv2.INTER_AREA); i = np.tile(i, (k + 1, k + 1, 1))[:N, :N]; return i
def ru(N, a, b, sd):                                               # ruido que se repite, a × b celdas
    g = np.random.default_rng(sd).random((b, a), np.float32); g = np.pad(g, 4, mode='wrap'); q = cv2.resize(g, ((a + 8) * N // a, (b + 8) * N // b), interpolation=cv2.INTER_CUBIC); u, v = 4 * N // a, 4 * N // b; return (q[v:v + N, u:u + N] - .5) * 2
def sm(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def guarda(L, f):
    L = [np.clip((np.clip(x / x.mean((0, 1)), .12, 3.2) if n else x) ** (1 / 2.2) * .5 / .5 / 1.7, 0, 1) for n, x in L]; cv2.imwrite(O + '/' + f, (np.vstack(L) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
g3 = lambda x: np.repeat(x[..., None], 3, 2); N = 512; y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N              # u (x) = a lo largo de las hileras; v (y) = de una a otra. OJO: BGR
w = lambda *a: np.array(a[::-1], np.float32)
# 0 cereal: espigas en hileras muy juntas, en matas claras y sombras
e = 1 + .34 * ru(N, 64, 128, 1) + .20 * ru(N, 128, 256, 2) + .16 * ru(N, 32, 20, 3) + .10 * np.sin(y * 2 * np.pi * 52 + 1.5 * ru(N, 16, 16, 4)); trigo = g3(e) ** 1.5 * (1 + g3(sm(.5, 1, ru(N, 90, 90, 5))) * w(.05, .12, -.05))
# 1 rastrojo: hileras de cañas cortadas cada 0,17 m, paja suelta y tierra
h = .5 + .5 * np.cos(y * 2 * np.pi * 52 + .9 * ru(N, 20, 12, 6)); ras = g3(.45 + .85 * h * (.6 + .8 * ru(N, 200, 60, 7)) + .22 * ru(N, 128, 128, 61)) * t('hierba_seca', 3) ** 1.5 * (1 + .18 * g3(ru(N, 40, 40, 8))); ras = ras * (1 - g3(sm(.55, .8, ru(N, 26, 12, 9))) * .42)
# 2 barbecho: caballones cada 0,75 m, terrones
h = .5 + .5 * np.cos(y * 2 * np.pi * 12 + .8 * ru(N, 14, 12, 10)); bar = g3(.55 + .75 * h ** .8 + .22 * ru(N, 90, 90, 11) + .16 * ru(N, 170, 170, 12)) * t('tierra_seca', 3) ** 1.35
# 3 verde: hileras cada 0,75 m, hojas y calle de tierra
h = .5 + .5 * np.cos(y * 2 * np.pi * 12 + 1.1 * ru(N, 24, 12, 13)); k = sm(.30, .62, h + .30 * ru(N, 60, 60, 14)); hoja = g3(.80 + .5 * ru(N, 110, 110, 15) + .3 * ru(N, 200, 200, 16)) * w(.80, 1.05, .72); ver = hoja * g3(k) + (g3(1 - k)) * w(1.25, .92, .85) * .82 * t('tierra', 3)
# 4 tierra entre cepas y olivos: rejas finas, algo de hierba
h = .5 + .5 * np.cos(y * 2 * np.pi * 20 + 1.2 * ru(N, 16, 14, 17)); tie = g3(.78 + .36 * h + .14 * ru(N, 60, 60, 18)) * t('tierra_seca', 2) ** 1.1
# 5 hierba seca de linde: matas y sombras
k = ru(N, 20, 20, 19) + .8 * ru(N, 48, 48, 20) + .5 * ru(N, 120, 120, 21); hie = g3(np.exp(.30 * k)) * t('suelo_matas', 2) ** .9 * (1 + g3(sm(.4, 1.4, k)) * w(-.12, .06, -.2))
# 6 camino: tierra clara apisonada con piedrecillas
cam = t('grava', 3) ** .75 * g3(1 + .10 * ru(N, 24, 10, 22))
# 7 asfalto viejo
asf = t('asfalto', 2) ** .8 * g3(1 + .10 * ru(N, 10, 40, 23))
guarda([(1, q) for q in (trigo, ras, bar, ver, tie, hie, cam, asf)], 'fino.webp')
N = 1024; y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; M = 132
def rod(paso, off=0.0, an=.42, via=1.0): d = np.abs(np.mod(y * M / paso + off, 1) - .5) * paso; return sm(an * .5 + .13, an * .5 - .1, np.abs(d - via) + .06 * ru(N, 64, 64, 30))
# 0 cereal: rodadas del tractor cada 22 m, encamado por el viento, mosqueado
en = sm(.42, .75, ru(N, 9, 14, 31) + .55 * ru(N, 24, 40, 32) + .3 * ru(N, 70, 90, 33)); a0 = (1 + .07 * ru(N, 14, 24, 34) + .07 * ru(N, 40, 90, 35) + .07 * ru(N, 160, 256, 36) + .15 * en) * (1 - .50 * rod(22)); c0 = g3(a0) * (1 - g3(rod(22)) * w(-.02, .02, .10))
# 1 rastrojo: pasadas de la cosechadora (6,6 m) con su cordón de paja y sus dos ruedas
d = np.abs(np.mod(y * M / 6.6, 1) - .5) * 6.6 + .22 * ru(N, 50, 20, 37); p = np.where(np.mod(np.floor(y * M / 6.6), 2) > 0, 1, -1); a1 = 1 + .03 * p + .19 * sm(.95, .30, d) * (.75 + .55 * ru(N, 200, 40, 38) + .35 * ru(N, 24, 20, 60)) - .13 * sm(.32, .12, np.abs(d - 1.45)) + .06 * ru(N, 60, 60, 39) + .10 * ru(N, 200, 256, 40) + .08 * ru(N, 100, 100, 62)
# 2 barbecho: pasadas de 4,4 m, un surco hondo entre una y otra
d = np.abs(np.mod(y * M / 4.4, 1) - .5) * 4.4; a2 = 1 + .16 * ru(N, 5, 30, 41) * .5 + .10 * ru(N, 24, 120, 42) + .10 * ru(N, 120, 240, 43) - .26 * sm(.32, .08, d + .05 * ru(N, 64, 64, 44)) + .11 * sm(.7, .35, np.abs(d - .5))
# 3 verde: surcos y rodadas de regar
a3 = (1 + .07 * ru(N, 10, 60, 45) + .09 * ru(N, 60, 160, 46) + .08 * ru(N, 200, 256, 47)) ; c3 = g3(a3 * (1 - .22 * rod(16.5))) * (1 + g3(rod(16.5)) * w(.35, .05, .1))
# 4 tierra de viña y olivar
a4 = 1 + .09 * ru(N, 8, 44, 48) + .08 * ru(N, 60, 180, 49) + .08 * ru(N, 200, 256, 50) - .10 * rod(8.5, 0, .5, .9)
# 5 hierbas
k = ru(N, 24, 24, 51) + .8 * ru(N, 64, 64, 52) + .8 * ru(N, 170, 170, 53); a5 = g3(np.exp(.20 * k)) * (1 + g3(sm(.3, 1.6, k)) * w(-.18, .0, -.18))
guarda([(1, q) for q in (c0, g3(a1), g3(a2), c3, g3(a4), a5)], 'medio.webp')
