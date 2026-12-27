"""«Asiento trasero 2 · El túnel» (la A) · todo el sonido, hecho aquí y pegado a la línea de tiempo (out/linea2A.json): lluvia que se corta en seco al entrar en el túnel, la escobilla que chirría en el cristal seco,
gotas que caen dentro del coche, un soplido por cada foco, los toques de la pantalla al dibujar, el detector de proximidad que no se aleja… y silencio para el susurro.
    /opt/vis/bin/python sonido2A.py [--mudo]      → out/cap2A/sonido.wav y out/cap2A/pistas/*.wav"""
import math, os, subprocess, sys, wave
os.environ.setdefault('LINEA', 'linea2A.json')
import numpy as np
from scipy.signal import fftconvolve
import sonido as Z, terror as X
from sonido import A, D, DUR, FPS, N, NF, SR, T, bp, cabina, crujido, cuerda, db, ding, env, hp, lp, pan, poner, reson, roce, ruido, zarpazo
RAIZ = Z.RAIZ; O = os.path.join(RAIZ, 'out', 'cap2A'); rng = np.random.default_rng(1203); S, E = [0] + D['S'][1:], [0] + D['E'][1:]; NL = len(S) - 1
CLIC, ACEL, BOCA, PARA, L1, L2, L3, GIRA, DG, DENTRO, LIN, COC, PER, CRUCE, PREG, CIERRA = [D[k] for k in ('clic', 'acel', 't_boca', 't_para', 'l1', 'l2', 'l3', 'gira', 'dgira', 'dentro_t', 'lin_t', 'coc_t', 'per_t', 'cruce_t', 'preg_t', 'cierra')]
ELLA0, ELLA1 = D['ella_boca']['pasos'][0][1] / FPS, D['ella_boca']['pasos'][0][2] / FPS; G1, G2 = [(g[1] / FPS, g[4] / FPS) for g in D['ella_esp']]          # las tres veces que se la intuye
TUN = env(T, [(0, 0), (BOCA - .05, 0), (BOCA + .20, 1), (DUR, 1)])                                                                                        # 0 = al raso, 1 = dentro del túnel
FOCOS = [float(np.interp(s, D['s'], np.arange(NF)) / FPS) for s, _ in D['lamparas'] if D['s'][0] < s < D['s'][-1] - .5]
q_ = lambda d: np.arange(int(d * SR)) / SR
eco = lambda x, c=2.4, m=.65, s=3000., g=140.: X.sala(x, c, m, sorda=s, grave=g)
def golpe_grave(f0=38, f1=60, tau=.16, d=.6, ata=.004): q = q_(d); return np.sin(2 * np.pi * (f0 * q + f1 * .055 * (1 - np.exp(-q / .055)))) * np.exp(-q / tau) * np.minimum(1, q / ata)
def soplo(d, f0, f1, k=1.6): n = int(d * SR); return bp(ruido(n), f0, f1, 1) * np.sin(np.pi * np.linspace(0, 1, n)) ** k
def gota(f=820., g=1.): q = q_(.09); return (np.sin(2 * np.pi * (f * q + 9000 * q * q)) * np.exp(-q / .016) + .35 * np.sin(2 * np.pi * (f * 1.9 * q + 14000 * q * q)) * np.exp(-q / .007)) * g
def pisada(k=1.):
    """Un pie mojado y descalzo que se apoya en el cristal: la puerta que lo acusa, el cristal, la palmada de la piel y el chirrido corto al asentarse."""
    o = np.zeros((int(1.1 * SR), 2)); n = int(.06 * SR); poner(o, golpe_grave(58 * k, 52, .085, .36, .002), 0, .55, .45); poner(o, reson((212 * k, 371 * k, 655 * k, 1130 * k), (.050, .032, .017, .010), (1, .6, .35, .25), int(.25 * SR)), .002, .50, .5); poner(o, bp(ruido(n), 480, 3600, 1) * np.exp(-np.arange(n) / SR / .012), 0, .80, .5)
    d = .19; q = q_(d); f = 1180 * k * 2 ** np.interp(q / d, [0, .35, 1], [0, .42, .10]); x = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (.6 + .4 * np.sin(2 * np.pi * 57 * q)) * np.sin(np.pi * q / d) ** .7; poner(o, bp(x, 850, 5200, 1), .085, .075, .5); return cabina(o, .5, 7500)
def cerradura(g=1.): o = np.zeros((int(.4 * SR), 2)); n = int(.25 * SR); poner(o, reson((310, 780, 1650, 3300), (.016, .010, .007, .004), (1, .9, .6, .4), n) + bp(ruido(n) * np.exp(-np.arange(n) / SR / .004), 700, 7000, 1) * .9, 0, g); poner(o, reson((190, 520, 1240), (.020, .012, .006), (1, .7, .4), n), .055, g * .8); return o


# ---------------------------------------------------------------- el aire de cada sitio
def lluvia():
    """Se corta en lo que tarda el techo en pasar la boca (dos décimas); detrás queda un resto que se aleja por el agujero."""
    x = Z.lluvia() * 1.60; fuera = env(T, [(0, 1), (BOCA - .03, 1), (BOCA + .16, 0), (DUR, 0)]); cola = env(T, [(0, 0), (BOCA, 0), (BOCA + .15, .34), (BOCA + .8, .10), (BOCA + 1.7, 0), (DUR, 0)]); so = np.stack([lp(x[:, c], 900) for c in (0, 1)], 1); return x * fuera[:, None] + so * cola[:, None]


def tunel():
    """El ruido de las ruedas vuelve de las paredes: hueco, ancho y con su nota. Cada foco, un soplido; y las juntas de la losa, de dos en dos."""
    o = np.zeros((N, 2))
    for c in (0, 1): r = ruido(); o[:, c] = (bp(r, 62, 190, 1) * .95 + bp(r, 190, 560, 1) * .34 + bp(r, 560, 1700, 1) * .075) * (1 + .13 * np.sin(T * 1.1 + c * 1.7))
    for f, g in ((87, 1.5), (131, 1.0), (196, .55), (262, .30)): h = bp(ruido(), f * .965, f * 1.035, 1); o += pan(h * g * (1 + .3 * np.sin(T * .53 + f)), .3 * math.sin(f))
    for t in FOCOS: poner(o, soplo(.62, 150, 1050, 2.2), t - .31, .55, .35)
    v = 25.; t = BOCA + .4
    while t < DUR: [poner(o, golpe_grave(52, 30, .030, .16, .002) + bp(ruido(int(.16 * SR)), 160, 520, 1) * np.exp(-q_(.16) / .018) * .5, t + dt, g) for dt, g in ((0, .34), (2.72 / v, .30))]; t += 14. / v
    return o * TUN[:, None] * .20


def motor():
    """Pisas: el motor sube y se queda; solo se oye mientras acelera."""
    vel = np.interp(T * FPS, np.arange(NF), D['vel']) / 58.; dv = np.clip(lp(np.gradient(vel) * SR, 2.5) / .22, 0, 1.2); ph = np.cumsum(vel ** 1.6) / SR; x = sum(g * np.sin(2 * np.pi * f * ph + f) for f, g in ((46, 1.), (69, .55), (92, .8), (138, .5), (184, .34), (276, .2), (368, .12))); x = np.tanh(x * (.8 + .5 * bp(ruido(), 18, 60, 1))) + bp(ruido(), 120, 700, 1) * .35; return cabina(pan(lp(x, 900) * dv, 0), .4, 2600) * .07


def limpias():
    """Con lluvia, un roce mojado; en cuanto el cristal se seca, chirría a saltitos, y se para."""
    o = np.zeros((N, 2)); med = Z.PER_L / 2; t0, k = -Z.FASE_L, 0
    while t0 < PARA - .15:
        n = int(med * SR); u = np.linspace(0, 1, n); a = np.sin(np.pi * u) ** 1.3; seco = np.clip((t0 + med * .5 - BOCA) / .3, 0, 1); poner(o, (bp(ruido(n), 420, 2300, 1) * a * .55 + bp(ruido(n), 160, 420, 1) * a * .30) * (1 - .6 * seco), t0, .60, -.25 if k % 2 else .25)
        if seco > 0:
            f = (690 + 330 * np.sin(np.pi * u) ** .7) * (1 + .02 * lp(ruido(n), 30) * 14); ph = 2 * np.pi * np.cumsum(f) / SR; salta = .35 + .65 * (np.sin(2 * np.pi * np.cumsum(31 + 16 * u) / SR) > -.2); x = sum(np.sin(h * ph) / h ** .8 for h in range(1, 7)) * lp(salta, 200) * a ** 1.5 + bp(ruido(n), 1200, 4200, 1) * a * .5; poner(o, x, t0, .30 * seco, -.25 if k % 2 else .25)
        poner(o, reson((82, 143, 290), (.045, .030, .016), (1, .6, .35), int(.2 * SR)), t0 - .012, .34, .3 if k % 2 else -.3); t0 += med; k += 1
    poner(o, reson((74, 131, 260), (.06, .04, .02), (1, .6, .35), int(.3 * SR)), PARA, .42, -.2); return cabina(o, .3, 4800) * .20


# ---------------------------------------------------------------- lo que pasa
def sucesos():
    o = np.zeros((N, 2)); vg = np.abs(np.gradient(lp(A['guin'], 12))) * SR + np.abs(np.gradient(lp(A['cab'], 12))) * SR; m = np.clip(vg / 200, 0, 1) ** 1.25; m[:2000] = 0; o += pan(bp(ruido(), 180, 1300, 1) * m * .50 + bp(ruido(), 1800, 5200, 1) * m ** 2 * .15, 0)          # la ropa y el aire al girar la cabeza
    vp = np.abs(np.gradient(lp(A['portal'], 9))) * SR; o += pan(bp(ruido(), 90, 620, 1) * np.clip(vp / 1.5, 0, 1) * .30, 0)                                                                                                      # entrar y salir del espejo
    cl = np.zeros((int(.9 * SR), 2)); n = int(.25 * SR); b = lambda s: ruido(n) * np.exp(-np.arange(n) / SR / s); z = reson((430, 2080, 2950, 4700, 7600), (.018, .012, .040, .010, .005), (1.1, 1., .55, .8, .5), n) + bp(b(.0032), 900, 11000, 1) * 1.5; poner(cl, reson((1480, 2350, 3900, 6100), (.007, .006, .004, .003), (1, .8, .7, .4), n) * .55, 0, .55); poner(cl, z, .034, 1.); poner(cl, reson((2950, 4420), (.085, .05), (1, .5), n), .05, .10); x = cabina(np.stack([cl.sum(1) * .34, cl.sum(1) * .66], 1), .5, 12000); poner(o, x, CLIC - .034, .52); poner(o, golpe_grave(31, 42, .34, 1.2), CLIC + .02, .40)          # EL CLIC, otra vez
    v = np.clip(np.gradient(lp(A['cinta'], 14)) * SR, 0, None) * (T < CLIC); L = np.cumsum(v) / SR * .95; tr = (.5 + .5 * np.sin(2 * np.pi * 620 * L)) ** 2; ras = bp(ruido(), 900, 5200, 1) * (.35 + .9 * tr) * np.clip(v / .21, 0, 1.6) ** .9; o += pan(ras * .16, .45)                                 # la correa que se desliza
    for t, d, c, g in ((D['resp0'] - .05, .80, ((0, .3, .7, 1), (14, 40, 26, 10)), .36), (D['resp0'] + D['presp'] - .05, .70, ((0, .4, 1), (16, 36, 12)), .22)): poner(o, cabina(pan(crujido(d, c, (232, 410, 760, 1420), .011) + .35 * crujido(d, c, (520, 980, 1750, 2900), .006), .45), .5, 6000), t, g)          # el cuero cruje cuando la correa se hincha
    for f, dt, g in ((659.3, 0, .15), (987.8, .16, .16)): poner(o, cabina(pan(ding(f, .7), .1), .4, 7000), S[3] + .10 + dt, g)                                                                                                    # se enciende la A
    poner(o, golpe_grave(30, 34, .22, 1.0, .012), BOCA - .02, .75); poner(o, soplo(.55, 70, 420, 1.2), BOCA - .20, .60)                                                                                                           # la presión en los oídos al cruzar la boca
    poner(o, pisada(1.), D['pie1'] - .012, .80); poner(o, pisada(.90), D['pie2'] - .012, .70); poner(o, cabina(pan(soplo(1.5, 300, 1250, 1.1), .6), .5, 5000), E[13] - .42, .17)          # dos pies en el cristal; y antes, un aliento que lo empaña
    for t0, d, g in ((E[6] + .10, .9, .12), (E[12] - .10, .8, .10), (S[18] + .35, .9, .13), (E[29] + .10, .8, .13)): poner(o, soplo(d, 520, 2100), t0, g)                                                                          # tu respiración
    return o


def goteo():
    """Lo que no puede ser: gotas dentro. Cada una, su «plic» en el cuero mojado, con un eco que no es de este coche."""
    o = np.zeros((N, 2)); f = (760., 980., 640., 1130.); encima = lambda t: any(S[k] - .03 < t < E[k] - .02 for k in range(1, NL + 1))          # la que cae mientras se habla, más floja
    for i, (t, p) in enumerate(D['gotas']):
        n = int(.12 * SR); q = np.arange(n) / SR; tap = lp(ruido(n), 420) * np.exp(-q / .010) * 1.5 + bp(ruido(n), 900, 5200, 1) * np.exp(-q / .005) * .5; x = gota(f[p] * rng.uniform(.94, 1.07)); x = np.concatenate([x, np.zeros(max(0, n - len(x)))])[:n] + tap * .55; poner(o, eco(x, 1.3, .42, 4200, 260), t + D['tcae'], (.62 if i < 4 else .46) * (.55 if i > 1 and encima(t + D['tcae']) else 1.), .42 if p != 2 else .15)
    t, k = L3 + .9, 0                                        # y sigue, más despacio, mientras miras la pantalla
    while t < S[20] - .2: poner(o, eco(gota(f[k % 4]), 1.3, .5, 3000, 260), t, .16, .5); t += rng.uniform(.9, 1.5); k += 1
    for t in (E[31] + .06, E[33] + .28, E[33] + .62): poner(o, eco(gota(f[0] * rng.uniform(.95, 1.05)), 1.5, .45, 4200, 260), t, .34, .5)
    return o


def focos():
    """Los tres que cuentas: el zumbido del sodio crece, pasa por encima y se va."""
    o = np.zeros((N, 2)); n = int(1.7 * SR); q = np.arange(n) / SR - .85; e = np.exp(-(q / .20) ** 2); zu = np.sin(2 * np.pi * 100 * q) * .5 + np.sin(2 * np.pi * 200 * q) * .30 + bp(np.sign(np.sin(2 * np.pi * 100 * q)), 700, 3400, 1) * .22
    for t, g in ((L1, .75), (L2, .85), (L3, 1.)): poner(o, (zu + bp(ruido(n), 200, 1200, 1) * .9) * e, t - .85, .34 * g, .25)
    for t, g in ((CRUCE, 1.), (CRUCE + .46, .8)):            # los dos coches que vienen de frente
        d = 1.3; m = int(d * SR); r = np.linspace(-1, 1, m); e = 1 / (1 + (r / .13) ** 2) ** .8; x = bp(ruido(m), 240, 1700, 1) * e + np.sin(2 * np.pi * np.cumsum(np.where(r < 0, 176., 138.) + 0 * r) / SR) * e * .35; w = np.stack([x * np.interp(r, [-1, 0, 1], [.75, 1., .95]), x * np.interp(r, [-1, 0, 1], [.75, .45, .25])], 1); poner(o, w, t - d / 2 + .12, .42 * g)
    return o


def pantalla():
    """Lo que hace la pantalla: cada cosa que dibuja, su toque; el parpadeo; el giro; el barrido que quita el techo; y el detector de proximidad."""
    o = np.zeros((N, 2)); tic = lambda f, d=.10: (np.sin(2 * np.pi * f * q_(d)) + .3 * np.sin(4 * np.pi * f * q_(d))) * np.exp(-q_(d) / .022) * np.minimum(1, q_(d) / .002)
    for t, f in ((LIN, 1046), (LIN + .09, 1175), (COC, 1175), (COC + .09, 1318), (PER, 1568), (PER + .10, 1760)): poner(o, tic(f), t, .20, .1)
    for t in (S[22] + .04, S[23], S[24], S[25]): poner(o, tic(1318), t, .15, .1)
    q = q_(1.7); poner(o, (np.sin(2 * np.pi * 784 * q) + .4 * np.sin(2 * np.pi * 1176 * q)) * np.exp(-q / .42) * np.minimum(1, q / .004), D['dib_t'], .13, .05); poner(o, soplo(1.9, 520, 2900, 1.3), D['dib_t'] + .02, .085, .05)          # el barrido que dibuja la carretera
    for i in range(7): poner(o, tic(880 * 2 ** (i / 12), .06), D['dib_t'] + 1.35 + .16 * i, .075, .1)                                               # y las paredes, una a una
    r = ruido(); k = int(SR / 5200); zu = np.repeat(r[::k], k)[:N]; por = np.repeat(rng.random(N // 1900 + 1), 1900)[:N] > .42; g = sum(np.clip(1 - np.abs(T - t) / d, 0, 1) for t, d in ((PER + .02, .18), (DENTRO + .06, .22))); o += pan((np.sin(2 * np.pi * 100 * T) * .25 + np.sign(np.sin(2 * np.pi * 50 * T)) * .12 + zu * .16) * g * por * .60, .1)
    pi = np.sin(2 * np.pi * 2090 * q_(.075)) * np.minimum(1, q_(.075) / .002) * np.minimum(1, (.075 - q_(.075)) / .004); t = S[25] + .12          # «justo detrás de ti»: a treinta centímetros, y ahí se queda
    while t < S[30] - .30: hueco = any(E[k_] - .02 < t < S[k_ + 1] - .02 for k_ in range(25, 29)); poner(o, pi, t, .17 if hueco or t < S[25] + 1.2 else .085, .1); t += .36
    n = int(DG * SR); u = np.linspace(0, 1, n); e = np.sin(np.pi * u) ** .8; f = 130 * 2 ** (u * u * (3 - 2 * u) * 19 / 12); ph = 2 * np.pi * np.cumsum(f) / SR; x = (np.sin(ph) + .5 * np.sin(2.01 * ph) + .22 * np.sin(4.02 * ph)) * .5 + bp(ruido(n), 500, 2600, 1) * .35 * (1 + .5 * np.sin(2 * np.pi * 11 * u * DG)); poner(o, x * e, GIRA, .17, .05)          # el dibujo gira solo
    for i in range(12): poner(o, tic(700 + 95 * i, .05), DENTRO + .02 + .042 * i, .10, .1)                                                          # el barrido, de atrás adelante
    for f, dt in ((740., .52), (698.5, .74)): poner(o, cabina(pan(ding(f, .8), .1), .4, 6000), DENTRO + dt, .13)
    return cabina(o, .5, 7500)


def ella():
    """Cuando se la intuye: aire frío, muy poco, del lado en que está."""
    o = np.zeros((N, 2)); poner(o, roce(.80, .42, .03), ELLA0 - .02, 1., .75); poner(o, zarpazo(.34, 520, .004, .13, .2)[::-1], G1[0] - .16, .30); poner(o, roce(.70, .50, .02), G1[0] - .06, 1., .5); poner(o, roce(.72, .48, .03), G2[0] - .06, 1., .7)
    at = np.zeros((N, 2)); poner(at, soplo(1.0, 330, 1300), E[33] + .06, .34); poner(at, soplo(.75, 300, 1150), PREG - .05, .26); poner(at, soplo(.6, 340, 1300), CIERRA - .06, .26); return o + cabina(np.stack([at.sum(1) * .40, at.sum(1) * .66], 1), .5, 6000)


def terror():
    """Los sonidos típicos del miedo, cada uno en su hueco y pegado a lo que pasa (once, como en el otro). Devuelve (lo que suena, los susurros aparte: esos se apartan más de la voz)."""
    o, su = np.zeros((N, 2)), np.zeros((N, 2))
    x = X.subida(.95, 293.7); poner(o, x, CLIC - .95, .20); poner(o, eco(X.bum(1.6), 1.6, .40, 900, 40), CLIC + .02, .26)                          # aspira… y el broche
    x = X.trueno(5.5, semilla=3); w = np.zeros((N, 2)); poner(w, x, D['rayos'][0] + .85, .38); o += w * (1 - .92 * TUN)[:, None]                         # truena después del relámpago y el túnel se lo traga
    poner(su, eco(X.susurro(.9, 5.6, 12), .9, .30, 5200), ELLA0 + .05, .26, .7)                                                                      # al pasar a su lado
    poner(o, X.viento(2.6, 330., semilla=9), BOCA + .02, .17)                                                                                         # el aire del túnel aúlla al entrar
    poner(o, eco(X.piano(65.4, 4.) + .8 * X.piano(69.3, 4.), 3., .40), E[10] + .02, .22)                                                              # «Nadie.» … dos teclas de abajo, pegadas
    poner(o, eco(X.bum(1.5), 1.8, .40, 900, 40), L3, .20)                                                                                              # la tercera luz, y el cristal que se empaña
    x = X.subida(.80, 349.2); poner(o, x, D['pie1'] - .80, .20); poner(o, eco(X.bum(), 2.4, .45, 900, 40), D['pie1'], .34); poner(o, eco(X.violines(1.05, 1864.), 1.6, .42), D['pie1'] + .02, .27)          # el primer pie, en el silencio
    poner(o, eco(X.unas(.62), 1.2, .35, 6000), E[16] + .02, .12, .45)                                                                                 # «dos huellas»: algo resbala por el cristal
    poner(o, eco(X.caja(X.VALS[:9], .34, 1.085, -34., 1.3), 1.5, .25, 5200, 300), E[17] + .02, .17)                                                   # descalzos: el vals de tu radio, en una caja de música que se queda sin cuerda
    poner(o, eco(X.piano(58.27, 3.) + .8 * X.piano(61.7, 3.), 2.6, .40), E[22] + .02, .22)                                                            # «dibuja a una.»
    poner(o, eco(X.bum(), 2.6, .5, 900, 40), S[25] - .02, .32); poner(su, eco(X.susurro(1.05, 5.4, 21), .8, .22, 6500), E[25] + .04, .28, .55)         # «justo detrás de ti.» y algo al oído
    x = X.subida(1.5, 261.6); poner(o, x, E[31] - 1.50, .22); poner(o, eco(X.bum(1.5), 1.8, .4, 800, 40), E[31], .22)                                  # desde arriba… y se calla todo
    poner(o, eco(X.bum(), 2.6, .5, 900, 40), E[33] + .04, .36); poner(o, eco(X.violines(1.3, 1864.), 2.2, .5), E[33] + .06, .26)                       # «Va dentro.»
    x = X.tarareo(['E4', 'A4', 'C5', 'B4', 'A4'], .50, 1.05, vib=.018); poner(o, eco(x, 1.8, .15, 3000), min(PREG + 1.15, CIERRA + .10 - 2.9), .16)   # y mientras decides, canturrea el vals
    return o, su


def musica():
    o = np.zeros((N, 2))
    def pon(f, a, b, g, pts, vib=.3, abre=1400.):
        if b - a < .3: return
        n = int((b - a) * SR); x = cuerda(np.broadcast_to(np.asarray(f, float), (n,)) if np.ndim(f) == 0 else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(f)), f), 0, (n + .5) / SR, g, vib, abre); poner(o, x[:n] * env(a + np.arange(len(x[:n])) / SR, pts)[:, None], a)
    sube = lambda a, st, e=1.7: a * 2 ** (np.linspace(0, 1, 200) ** e * st / 12)
    b = BOCA + .05                                           # hasta la boca, creciendo; y dentro, nada
    for f, g in ((55., 1.), (82.4, .6)): pon(f, 0, b, g, [(0, 0), (.2, .6), (CLIC, 1.0), (S[3], .7), (ACEL, .8), (S[5], 1.0), (b - .1, 1.6), (b, 0)], .2, 420)
    for r, g in ((1., .22), (1.0595, .19), (1.335, .12)): pon(sube(311.1 * r, 4), ACEL, b, g, [(ACEL, 0), (ACEL + 1.6, .35), (S[5], .7), (b - .05, 1.5), (b, 0)], 1.6, 3800)
    a, b = S[7] - .1, L3                                    # el goteo: casi nada; el espejo, subiendo hasta la tercera luz
    for f, g in ((41.2, .9), (61.7, .5)): pon(f, a, b, g, [(a, 0), (a + 1.4, .55), (S[8], .6), (L1, .9), (L2, 1.05), (b - .05, 1.45), (b, 0)], .2, 400)
    for r, g in ((1., .22), (1.0595, .20), (1.122, .14)): pon(sube(392. * r, 6), S[9] - .2, b, g, [(S[9] - .2, 0), (L1, .35), (L2, .7), (b - .06, 1.6), (b, 0)], 1.7, 4000)
    a, b = L3 + .1, S[18]
    for f, g in ((55., 1.0), (58.3, .60)): pon(f, a, b, g, [(a, 0), (a + .6, .8), (S[16], .9), (S[17], 1.1), (b - .1, .8), (b, 0)], .3, 380)
    pon(sube(587.3, 2), a, b, .15, [(a, 0), (a + 1.2, .6), (S[16], .8), (b - .2, 1.2), (b, 0)], 1.8, 4200)
    a, b = S[18] + .2, PER                                  # la pantalla: que se oiga lo que hace
    for f, g in ((41.2, .85), (82.4, .40)): pon(f, a, b, g, [(a, 0), (a + 1.6, .5), (S[20], .55), (S[21], .8), (b - .05, 1.2), (b, 0)], .2, 400)
    a, b = PER, S[25] - .04; pon(36.7, a, b, 1.2, [(a, 0), (a + .1, 1.2), (a + 1.2, .7), (S[24], .9), (b - .05, 1.3), (b, 0)], .2, 360); pon(sube(622.3, 1), a, b, .10, [(a, 0), (a + 1., .5), (b - .1, 1.2), (b, 0)], 1.6, 4000)
    a, b = S[25], GIRA
    for f, g in ((55., 1.1), (58.3, .8)): pon(f, a, b, g, [(a, 0), (a + .1, 1.), (S[28], .9), (b - .1, 1.4), (b, .9)], .4, 420)
    for r, g in ((1., .26), (1.0595, .24), (1.189, .18)): pon(sube(261.6 * r, 7, 1.9), a, b, g, [(a, 0), (S[26], .30), (S[28], .75), (b - .05, 1.4), (b, 1.2)], 2., 4600)
    a, b = GIRA, S[32] - .08; pon(36.7, a, b, 1.4, [(a, .8), (a + .3, 1.2), (b - .1, 1.5), (b, 0)], .2, 380)
    for r, g in ((1., .32), (1.0595, .30), (1.122, .24), (1.189, .20)): pon(sube(392. * r, 9, 1.6), a, b, g, [(a, .5), (a + .4, .8), (b - .06, 1.8), (b, 0)], 2.2, 5200)
    a, b = PREG - .35, CIERRA + .30                         # la pregunta, como en el capítulo 1
    for f, g in ((55., 1.4), (82.4, .75), (155.6, .40), (311.1, .22), (622.3, .13), (659.3, .11)): pon(f, a, b, g, [(a, 0), (a + .7, .7), (b - .8, 1.35), (b - .25, 1.6), (b, 0)], .5 if f < 200 else 1.6, 420 if f < 100 else 3600)
    lat = np.zeros((N, 2))
    def late(t, p, fin, r, tope, g):
        while t < fin:
            for dt, k in ((0, 1.), (.165, .62)): poner(lat, golpe_grave(46, 34, .075, .28), t + dt, k * g)
            t += p; p = max(tope, p * r)
    late(L3 + .75, 1.0, S[18], .97, .8, .9); late(S[25] + .60, .95, S[30], .97, .70, 1.); late(S[32] - .05, .92, PREG - .1, .96, .8, 1.15); late(PREG + .30, .86, CIERRA + .1, .925, .52, 1.35); return o * .125, lat * .30


def pregunta():
    """¿Qué hacemos? La campanita del coche. A: algo se mueve detrás (te giras). B: la pantalla que se apaga."""
    o = np.zeros((N, 2))
    for f, dt, g in ((784., 0, .17), (659.3, .42, .13), (554.4, .84, .14)): poner(o, cabina(pan(ding(f, .9), 0), .4, 7000), PREG + dt, g)
    b = A['pbr']; n = int(.55 * SR); u = np.linspace(0, 1, n); f = 900 * 2 ** (-u ** .6 * 3.4); apaga = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - u) ** 1.6 * np.minimum(1, u / .01)
    for t0 in np.nonzero(np.diff((b < -.5).astype(int)) == 1)[0] / SR: poner(o, cabina(pan(bp(ruido(int(.5 * SR)), 200, 1500, 1) * np.sin(np.pi * np.linspace(0, 1, int(.5 * SR))) ** 1.4 + .4 * crujido(.5, ([0, 1], [40, 18]), (260, 470, 820, 1500), .010), .4), .4, 6000), t0, .24)
    for t0 in np.nonzero(np.diff((b > .5).astype(int)) == 1)[0] / SR: poner(o, cabina(pan(apaga, .1), .4, 6000), t0, .16)
    return o


def voz():
    a = os.path.join(RAIZ, 'assets', 'voz_cap2A.mp3')
    if '--mudo' in sys.argv or '--prueba' in sys.argv or not os.path.exists(a): return np.zeros(N)
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', a, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout; x = np.frombuffer(x, np.float32).astype(float); y = np.zeros(N); i = int(D['T0'] * SR); x = x[:N - i]; y[i:i + len(x)] = x; return y


def main():
    v = voz(); hay = np.abs(v).max() > .01; LL = range(1, NL + 1)
    if hay:                                                  # cada frase a un volumen parecido (el susurro, un poco por debajo)
        ref = np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)); g = np.ones(N)
        for k in LL: a, b = int(S[k] * SR), int(E[k] * SR); r_ = np.sqrt(np.mean(v[a:b] ** 2)) + 1e-9; q = np.clip((20 * math.log10(ref / r_) - 1.6) * .92, -3., 13.) + {25: 1.2, 32: 2.6, 33: 3.2}.get(k, 0.); m = int(.5 * (S[k] + (E[k - 1] if k > 1 else 0)) * SR); g[m:] = db(q)
        v = v * db(20 * np.log10(np.maximum(1e-3, lp(g, 5)))); ev = np.sqrt(lp(v ** 2, 9).clip(0)); ev /= np.percentile(ev[ev > .01], 90); hab = np.clip(lp(np.clip(ev * 1.7, 0, 1), 6), 0, 1); v = v / np.sqrt(np.mean(v[np.abs(ev) > .25] ** 2)) * db(-16.6); v = np.tanh(v * 1.5) / 1.5; fra = lp(np.minimum(1, sum(((T > S[k] - .04) & (T < E[k] + .02)).astype(float) for k in LL)), 9).clip(0, 1); hab = np.maximum(hab, .88 * fra)          # los demás se apartan toda la frase, no solo en las sílabas
    else: hab = np.clip(lp(sum(((T > S[k]) & (T < E[k])).astype(float) for k in LL), 6), 0, 1)
    calma = env(T, [(0, 1), (BOCA, 1), (E[6], .95), (S[7], .72), (S[8], .72), (S[9], .9), (S[18], .9), (S[20], .8), (S[25], .85), (S[32] - .12, .95), (S[32] + .02, .42), (PREG - .2, .42), (PREG + .5, .55), (CIERRA, .5), (CIERRA + .42, .10), (DUR, .06)])[:, None]; mu, lat = musica(); te, su = terror(); d = lambda q: db(-q * hab)[:, None]
    pistas = dict(terror=te * d(6), susurros=su * d(9), lluvia=lluvia() * d(7), ruedas=Z.rodar() * calma * (1 - .25 * TUN)[:, None] * .60 * d(5), motor=motor() * d(5), tunel=tunel() * calma * d(5), limpia=limpias() * d(4), focos=focos() * d(5), pantalla=pantalla() * d(8), musica=mu * 1.05 * d(4), corazon=lat * d(6), sucesos=sucesos() * d(8), goteo=goteo() * d(4), ella=ella() * d(3), pregunta=pregunta(), voz=pan(v, 0) / 1.2 * 1.414)
    fin = env(T, [(0, 0), (.03, 1), (DUR - .25, 1), (DUR, 0)])[:, None]; os.makedirs(os.path.join(O, 'pistas'), exist_ok=True)
    def guarda(n, x):
        with wave.open(n, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print({k: round(20 * math.log10(np.sqrt(np.mean(p ** 2)) + 1e-9), 1) for k, p in pistas.items()}); mez = sum(pistas.values()) * fin * db(1.); pk = np.abs(mez).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in (-96, -48, 0, 48, 96)]); red = np.minimum(1, .86 / np.maximum(e, 1e-6)); red = np.minimum(red, lp(red, 40)).clip(0, 1); mez = np.tanh(mez * red[:, None] / .93) * .93
    for k, p in pistas.items(): guarda(os.path.join(O, 'pistas', k + '.wav'), p)
    br, fi = os.path.join(O, 'sonido_bruto.wav'), os.path.join(O, 'sonido.wav'); guarda(br, mez); mide = lambda a: subprocess.run(['ffmpeg', '-hide_banner', '-i', a, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(mide(br).split('I:')[1].split('LUFS')[0]); print('bruto', I, 'LUFS')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', br, '-af', f'volume={-15 - I}dB,alimiter=limit=0.70:attack=2:release=60:level=false', '-ar', '48000', fi]); print('final', ' '.join(mide(fi).split())[:260])


if __name__ == '__main__': main()
