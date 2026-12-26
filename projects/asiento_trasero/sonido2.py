"""«Asiento trasero 2» · todo el sonido, hecho aquí y pegado a la línea de tiempo (out/linea2.json): el coche frena, los intermitentes, bajarse a la lluvia, las puertas, el goteo, la mano en el cuero empapado, el portazo,
la pantalla detrás del cristal, el detector de proximidad que se acelera cuando dibuja a dos… y silencio para el susurro.
    /opt/vis/bin/python sonido2.py [--mudo]      → out/cap2/sonido.wav y out/cap2/pistas/*.wav"""
import math, os, subprocess, sys, wave
os.environ.setdefault('LINEA', 'linea2.json')
import numpy as np
from scipy.signal import fftconvolve
import sonido as Z, terror as X
from sonido import A, D, DUR, FPS, N, NF, SR, T, bp, cabina, crujido, cuerda, db, ding, env, hp, lp, pan, poner, reson, roce, ruido, zarpazo
RAIZ = Z.RAIZ; O = os.path.join(RAIZ, 'out', 'cap2'); rng = np.random.default_rng(312); S, E = [0] + D['S'][-26:], [0] + D['E'][-26:]; FU = (T > D['sale']).astype(float)                  # 0 = dentro del coche, 1 = fuera
CLIC, FRENA, PARADO, SALE, ASI, TOCA, ALF, RETRO, HUE, CIERRA_P, GOLPE, VEN, PASO, GLITCH, DOS, VUELTA, ELLA, PREG, CIERRA = [D[k] for k in ('clic', 'frena', 'parado', 'sale', 'asi', 'toca', 'alf', 'retro', 'hue', 'cierra_p', 'golpe', 'ven', 'paso_t', 'glitch_t', 'dos_t', 'vuelta', 'ella', 'preg_t', 'cierra')]
T_ELLA = D['ambar0'] + math.ceil((ELLA - .45 - D['ambar0']) * 1.45) / 1.45; ABRE = next(i for i, x in enumerate(D['p_td']) if x > .01) / FPS; CONT = TOCA + .86                    # empieza a abrirse la puerta de atrás · la mano toca el cuero
q_ = lambda d: np.arange(int(d * SR)) / SR
def golpe_grave(f0=38, f1=60, tau=.16, d=.6, ata=.004): q = q_(d); return np.sin(2 * np.pi * (f0 * q + f1 * .055 * (1 - np.exp(-q / .055)))) * np.exp(-q / tau) * np.minimum(1, q / ata)
def soplo(d, f0, f1, k=1.6): n = int(d * SR); return bp(ruido(n), f0, f1, 1) * np.sin(np.pi * np.linspace(0, 1, n)) ** k
def granos(tasa, fs, tau, g, k, lado=.85, mod=None):          # muchas gotas a la vez, cada una con su nota y su sitio
    o = np.zeros((N, 2))
    for _ in range(k):
        f = rng.uniform(*fs); n = int(tau * 7 * SR); ker = reson((f, f * 1.83), (tau, tau * .5), (1, .4), n); ker[:40] *= np.linspace(0, 1, 40); tr = np.zeros(N); m = int(tasa * DUR / k); tr[rng.integers(0, N, m)] = rng.exponential(1, m) * rng.choice([-1, 1], m); q = fftconvolve(tr, ker)[:N]; o += pan(q if mod is None else q * mod, rng.uniform(-lado, lado)) * g
    return o


# ---------------------------------------------------------------- el aire de cada sitio
def lluvia_fuera():
    """De pie bajo la lluvia: el asfalto que hierve alrededor, los árboles detrás, la chapa del coche delante y los goterones en la capucha."""
    o = np.zeros((N, 2)); v = 1 + .10 * np.sin(T * .7) + .07 * np.sin(T * 1.9 + 1)
    for c in (0, 1): r = ruido(); o[:, c] = (bp(r, 420, 2600, 1) * .36 + bp(r, 2600, 11000, 1) * .34) * v
    vi = lp(ruido(), .35) * 160; o += np.stack([bp(ruido(), 120, 520, 1) * np.clip(.5 + vi, .1, 1.3), bp(ruido(), 120, 520, 1) * np.clip(.5 - vi * .6, .1, 1.3)], 1) * .30          # aire entre los pinos
    o += granos(240, (1800, 6500), .0022, .13, 8) + granos(70, (420, 1500), .0065, .22, 6) + granos(15, (150, 380), .013, .55, 4, .5)
    return o * .062


def dentro():                                                # el coche que frena y se para
    vel = np.interp(T * FPS, np.arange(NF), D['vel']) / 58.; o = np.zeros((N, 2))
    for c in (0, 1): r = ruido(); o[:, c] = (lp(r, 95) * 1.5 + bp(r, 95, 340, 1) * .42 + bp(r, 1100, 3600, 1) * .055) * vel ** 1.15
    fr = env(T, [(0, 0), (FRENA, 0), (FRENA + .30, 1), (PARADO - .10, .85), (PARADO + .03, 0), (DUR, 0)]); hz = 1500 + 260 * np.sin(T * 9); chi = np.sin(2 * np.pi * np.cumsum(hz) / SR) * .02 + bp(ruido(), 1300, 2100, 2) * .10; o += pan(chi * fr ** 2 * (T > PARADO - .55), -.2) + pan(bp(ruido(), 60, 210, 1) * fr * .85, 0)
    poner(o, golpe_grave(30, 26, .12, .5), PARADO, .55); poner(o, crujido(.30, ([0, 1], [38, 14]), (210, 380, 690, 1300), .012), PARADO + .02, .22)                    # se clava, y la suspensión vuelve
    return o * .30


def limpias():
    o = np.zeros((N, 2)); med = Z.PER_L / 2; t0, k = -.20, 0
    while t0 < SALE:
        n = int(med * SR); u = np.linspace(0, 1, n); a = np.sin(np.pi * u) ** 1.3; poner(o, bp(ruido(n), 420, 2300, 1) * a * .55 + bp(ruido(n), 160, 420, 1) * a * .30, t0, .60, -.25 if k % 2 else .25); poner(o, reson((82, 143, 290), (.045, .030, .016), (1, .6, .35), int(.2 * SR)), t0 - .012, .34, .3 if k % 2 else -.3); t0 += med; k += 1
    return cabina(o, .3, 4200) * .20


def intermitentes():
    """El relé de las luces de emergencia: dentro, al lado; desde fuera, apagado; con la puerta abierta, a medias."""
    o = np.zeros((N, 2)); b = np.array(D['amb']); fo = lambda t: float(t > SALE); pu = lambda t: float(np.interp(t * FPS, range(NF), D['p_td']))
    for i in range(1, NF):
        s = 1 if b[i] > .5 >= b[i - 1] else -1 if b[i] <= .5 < b[i - 1] else 0
        if s and i / FPS < CIERRA + .2:
            t = i / FPS; f = 1. if s > 0 else .80; x = reson((1250 * f, 2300 * f, 3900 * f, 380 * f), (.006, .004, .003, .010), (1, .7, .4, .6), int(.05 * SR)); fu = fo(t); x = lp(x, 9000 * (1 - fu) + fu * (1500 + 3200 * pu(t))); poner(o, x, t, (.34 * (1 - fu) + fu * (.17 + .11 * pu(t))) * (1.25 if VUELTA < t < PREG else 1.), .15)
    return cabina(o, .5, 8000)


# ---------------------------------------------------------------- lo que pasa
def cerradura(g=1.): o = np.zeros((int(.4 * SR), 2)); n = int(.25 * SR); poner(o, reson((310, 780, 1650, 3300), (.016, .010, .007, .004), (1, .9, .6, .4), n) + bp(ruido(n) * np.exp(-np.arange(n) / SR / .004), 700, 7000, 1) * .9, 0, g); poner(o, reson((190, 520, 1240), (.020, .012, .006), (1, .7, .4), n), .055, g * .8); return o
def puerta_abre(d=.75): n = int(d * SR); g = bp(ruido(n), 240, 1500, 1) * env(np.linspace(0, 1, n), [(0, 0), (.06, 1), (.22, .30), (1, 0)]) * .55; return pan(g, 0) + pan(crujido(d, ([0, .3, 1], [26, 44, 10]), (185, 340, 610, 1150), .015) * .30, .1)          # la goma que se despega y la bisagra
def paso_agua(g=1.): n = int(.30 * SR); q = np.arange(n) / SR; return lp(ruido(n), 260) * np.exp(-q / .030) * 3.2 * g + bp(ruido(n), 900, 7200, 1) * (np.exp(-q / .055) * np.minimum(1, q / .006)) * .55 * g + bp(ruido(n), 500, 2200, 1) * np.exp(-np.abs(q - .11) / .035) * .22 * g
def gota(f=820., g=1.): q = q_(.07); return np.sin(2 * np.pi * (f * q + 9000 * q * q)) * np.exp(-q / .014) * g
def sucesos():
    o = np.zeros((N, 2)); gu, ca = np.where(FU > .5, A['g2'], A['guin']), np.where(FU > .5, A['c2'], A['cab']); dq = lambda x: np.abs(np.gradient(lp(np.unwrap(np.radians(x)) * 180 / np.pi, 12))) * SR; m = np.clip((dq(gu) + dq(ca)) / 210, 0, 1) ** 1.25; m[:2000] = 0; o += pan(bp(ruido(), 180, 1300, 1) * m * .50 + bp(ruido(), 1800, 5200, 1) * m ** 2 * .15, 0)          # la ropa y el aire al moverte
    cl = np.zeros((int(.9 * SR), 2)); n = int(.25 * SR); b = lambda s: ruido(n) * np.exp(-np.arange(n) / SR / s); z = reson((430, 2080, 2950, 4700, 7600), (.018, .012, .040, .010, .005), (1.1, 1., .55, .8, .5), n) + bp(b(.0032), 900, 11000, 1) * 1.5; poner(cl, reson((1480, 2350, 3900, 6100), (.007, .006, .004, .003), (1, .8, .7, .4), n) * .55, 0, .55); poner(cl, z, .034, 1.); poner(cl, reson((2950, 4420), (.085, .05), (1, .5), n), .05, .10); x = cabina(np.stack([cl.sum(1) * .34, cl.sum(1) * .66], 1), .5, 12000); poner(o, x, CLIC - .034, .52); poner(o, golpe_grave(31, 42, .34, 1.2), CLIC + .02, .40)          # EL CLIC, otra vez
    # la respuesta en la pantalla y bajarse
    for f, dt, g in ((659.3, 0, .15), (987.8, .16, .16)): poner(o, cabina(pan(ding(f, .7), .1), .4, 7000), S[3] - .02 + dt, g)
    poner(o, cerradura(), SALE - .10, .62, ); poner(o, puerta_abre(.6), SALE - .02, .50); pasos = [SALE + .62 + .40 * k for k in range(8) if SALE + .62 + .40 * k < ABRE - .12]
    for k, t in enumerate(pasos): poner(o, paso_agua(rng.uniform(.85, 1.1)), t, .34, -.25 if k % 2 else .25)
    poner(o, cerradura(1.1), ABRE - .16, .75); poner(o, puerta_abre(.95), ABRE - .02, .85); poner(o, golpe_grave(44, 20, .06, .3), ABRE + .78, .30)                # el tope de la bisagra
    for t in (ALF - .42, HUE - .55, HUE - .20, VEN - .62, VEN - .26): poner(o, paso_agua(rng.uniform(.6, .9)), t, .26, rng.uniform(-.3, .3))
    # la correa tirante: cruje al respirar, y un tirón cuando lo dices
    for t in (ASI + 1.1, ASI + 2.7): poner(o, crujido(.5, ([0, 1], [20, 9]), (520, 930, 1700, 2900), .007), t, .10, .1)
    poner(o, crujido(.42, ([0, .3, 1], [90, 60, 14]), (430, 820, 1500, 2700), .009), S[9] + .02, .34, .1); poner(o, reson((2700, 5200, 7100), (.04, .03, .02), (1, .7, .4), 9000), S[9] + .05, .05)
    # la mano en el cuero empapado: roce, agua que sale entre los dedos y se despega
    q = q_(1.); n = len(q); ap = (bp(ruido(n), 300, 1500, 2) * (.6 + .9 * np.maximum(0, np.sin(2 * np.pi * (17 * q + 9 * q * q)))) * env(q, [(0, 0), (.03, 1), (.35, .55), (.62, 0), (1, 0)]) + lp(ruido(n), 190) * 6 * env(q, [(0, 0), (.02, 1), (.12, .2), (.3, 0), (1, 0)])); poner(o, ap, CONT, .62); poner(o, crujido(.5, ([0, 1], [34, 12]), (232, 410, 760, 1420), .010), CONT + .05, .26)
    for k in range(9): poner(o, gota(rng.uniform(620, 1250), rng.uniform(.5, 1.)), CONT + .30 + .13 * k + rng.uniform(0, .07), .13, rng.uniform(-.4, .4))
    poner(o, bp(ruido(int(.2 * SR)), 500, 3000, 1) * np.exp(-q_(.2) / .03), CONT + .62, .45)
    # el goteo del canto de la puerta mientras está abierta, y las gotas del asiento
    t = ABRE + .9
    while t < CIERRA_P: poner(o, gota(rng.uniform(700, 1500), 1.), t, .055, rng.uniform(-.7, .7)); t += rng.exponential(.16)
    # EL PORTAZO
    n = int(.9 * SR); q = np.arange(n) / SR; x = lp(ruido(n), 240) * np.exp(-q / .055) * 7.5 + golpe_grave(41, 74, .13, .9)[:n] * 1.7 + reson((118, 205, 342, 610), (.075, .050, .030, .018), (1, .8, .5, .3), n) * 1.1 + bp(ruido(n), 700, 6000, 1) * np.exp(-q / .012) * 1.2; poner(o, np.tanh(x * .8), GOLPE - .012, .88); poner(o, cerradura(1.), GOLPE - .02, .70); poner(o, reson((900, 1720, 2600), (.09, .06, .04), (1, .6, .4), int(.5 * SR)) * (1 + .5 * np.sin(2 * np.pi * 31 * q_(.5))), GOLPE + .01, .10)          # y el cristal, que tiembla
    # das un paso
    for t, g in ((PASO + .18, 1.), (PASO + .60, .85)): poner(o, paso_agua(g), t, .50, .2 if t < PASO + .4 else -.2)
    for t0, d, g in ((S[7] + .30, .9, .15), (S[11] + .75, .8, .13), (S[20] + .5, 1.0, .16), (E[25] + .15, .55, .22)): poner(o, soplo(d, 520, 2100), t0, g)        # tu respiración
    return o


def pantalla():
    """Lo que hace la pantalla, oído a través del cristal: cada cosa que dibuja, su toque; el parpadeo; y el detector de proximidad."""
    o = np.zeros((N, 2)); tic = lambda f, d=.10: np.sin(2 * np.pi * f * q_(d)) * np.exp(-q_(d) / .022) * np.minimum(1, q_(d) / .002)
    for t, f in ((D['arb'], 880), (D['arb'] + .10, 988), (D['lin'], 1046), (D['lin'] + .10, 1175), (D['gente'], 1318), (S[19] + .25, 1318), (S[20], 1568)): poner(o, tic(f), t, .24, .1)
    for t in (S[22] + .10, S[22] + .52): poner(o, tic(1318), t, .26, .1)
    g = np.interp(T * FPS, np.arange(NF), D['glitch']); r = ruido(); k = int(SR / 5200); zu = np.repeat(r[::k], k)[:N]; por = (np.repeat(rng.random(N // 1900 + 1), 1900)[:N] > .42); o += pan((np.sin(2 * np.pi * 100 * T) * .25 + np.sign(np.sin(2 * np.pi * 50 * T)) * .12 + zu * .16) * np.clip(g, 0, 1) * por * .55, .1)
    t, p = DOS + .06, .46                                    # «Dibuja a dos.» · pi · pi · pi · pi, cada vez más cerca
    while t < min(VUELTA + .45, S[26] - .10): x = np.sin(2 * np.pi * 2090 * q_(.07)) * np.minimum(1, q_(.07) / .002) * np.minimum(1, (.07 - q_(.07)) / .004); poner(o, x, t, .20, .1); t += p; p = max(.085, p * .80)
    y = np.stack([lp(o[:, c], 2600) for c in (0, 1)], 1); return cabina(y, .7, 3400) * 1.5


def ella():
    """Cuando se la intuye: aire frío, muy poco, del lado en que está."""
    o = np.zeros((N, 2)); t0 = SALE + 69 / FPS; poner(o, roce(.80, .40, .03), t0 - .05, 1., .75); poner(o, roce(.62, .46, .02), GOLPE - .12, 1., -.75); poner(o, zarpazo(.34, 520, .004, .13, .3)[::-1], GOLPE - .36, .30)
    at = np.zeros((N, 2)); poner(at, roce(1.5, .52, .03), ELLA - .55); poner(at, soplo(.95, 330, 1300), ELLA + .12, .30); poner(at, soplo(.7, 300, 1150), PREG - .30, .26)
    for k in range(5): poner(at, gota(rng.uniform(560, 900), 1.), VUELTA + .35 + .34 * k, .09)               # gotea… detrás de ti
    return o + cabina(np.stack([at.sum(1) * .62, at.sum(1) * .40], 1), .5, 6000)


def terror():
    """Los sonidos típicos del miedo (Javi, 26-12: «de vez en cuando, algo que dé intriga»): once en todo el vídeo, cada uno en su hueco y pegado a lo que pasa. Devuelve (lo que suena, los susurros aparte: esos se apartan más de la voz)."""
    o, su = np.zeros((N, 2)), np.zeros((N, 2)); eco = lambda x, c=2.4, m=.65, s=3000., g=140.: X.sala(x, c, m, sorda=s, grave=g)
    x = X.subida(.95, 293.7); poner(o, x, CLIC - .95, .20); poner(o, eco(X.bum(1.6), 1.6, .40, 900, 40), CLIC + .02, .26)               # aspira… y el broche
    poner(o, X.viento(ABRE - SALE + .6, 430.), SALE + .10, .15); poner(o, X.trueno(5.5, semilla=3), SALE + .85, .34)                      # rodeas el coche: aúlla el viento y truena lejos
    d = max(.9, S[7] - .04 - ABRE); poner(o, eco(X.chirrido(d, quejido=1.5), .9, .25), ABRE - .02, .30)          # la puerta de atrás, sin aceite; se calla justo antes de «Nadie»
    poner(o, eco(X.piano(65.4, 4.) + .8 * X.piano(69.3, 4.), 3., .40), E[7] + .04, .24)                             # «Nadie.» … dos teclas de abajo, pegadas
    poner(o, eco(X.caja(X.VALS[:9], .34, 1.085, -34., 1.3), 1.5, .25, 5200, 300), E[12] - .05, .17)                 # los pies descalzos: el vals que sonaba en tu radio, en una caja de música que se queda sin cuerda
    x = X.subida(.92, 392.); poner(o, x, GOLPE - .92, .24); poner(o, eco(X.violines(1.25, 1864.), 1.8, .45), GOLPE + .015, .38)          # el portazo, y ella
    poner(o, eco(X.piano(58.27, 3.) + .8 * X.piano(61.7, 3.), 2.6, .40), E[18] + .02, .20); poner(o, eco(X.bum(), 2.6, .5, 900, 40), S[20] - .02, .32)      # «las personas.» · «Eres tú.»
    x = paso_agua(1.); poner(o, eco(np.concatenate([x, np.zeros(2000)]), .7, .30, 2600), E[22] + .16, .34)          # tú ya te has parado… y suena otro paso, detrás
    x = X.subida(1.7, 261.6); poner(o, x, DOS - 1.70, .24); poner(o, eco(X.bum(), 2.4, .4, 900, 40), DOS, .32); poner(o, eco(X.violines(1.5, 1864.), 2.2, .5), max(DOS + .10, E[25] - .10), .42)      # «Dibuja a dos.»: la palabra se oye y los violines contestan
    poner(su, eco(X.susurro(1.05, 5.4, 21), .8, .22, 6500), E[26] + .06, .30, .55)                                   # justo detrás, al oído: algo que no se entiende
    x = X.tarareo(['E4', 'A4', 'C5', 'B4', 'A4'], .50, 1.05, vib=.018); poner(o, eco(x, 1.8, .15, 3000), min(PREG + 1.15, CIERRA + .10 - 2.9), .16)          # y mientras decides, canturrea el vals
    return o, su


def musica():
    o = np.zeros((N, 2))
    def pon(f, a, b, g, pts, vib=.3, abre=1400.):
        n = int((b - a) * SR); x = cuerda(np.broadcast_to(np.asarray(f, float), (n,)) if np.ndim(f) == 0 else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(f)), f), 0, (n + .5) / SR, g, vib, abre); poner(o, x[:n] * env(a + np.arange(len(x[:n])) / SR, pts)[:, None], a)
    pon(55., 0, SALE + .5, 1., [(0, 0), (.2, .6), (CLIC, 1.0), (S[3], .7), (PARADO, 1.2), (SALE + .4, 0)], .2, 420); pon(82.4, 0, SALE + .5, .6, [(0, 0), (CLIC + .1, .8), (S[3], .4), (PARADO, 1.), (SALE + .4, 0)], .2, 420)
    sube = lambda a, st, e=1.7: a * 2 ** (np.linspace(0, 1, 200) ** e * st / 12)
    a, b = SALE + .5, S[7] - .10                             # rodeas el coche… y al decir «Nadie», nada
    for f, g in ((41.2, 1.1), (61.7, .7)): pon(f, a, b, g, [(a, 0), (a + 1., .7), (b - .1, 1.35), (b, 0)], .2, 400)
    for r, g in ((1., .26), (1.0595, .22), (1.335, .14)): pon(sube(311.1 * r, 4), a + .6, b, g, [(a + .6, 0), (a + 2.4, .35), (b - .4, 1.2), (b - .02, 1.5), (b, 0)], 1.6, 3800)
    a, b = S[8] - .2, TOCA + .85                             # la correa y la mano
    for f, g in ((55., .9), (58.3, .55)): pon(f, a, b, g, [(a, 0), (a + 1.2, .5), (S[9], .95), (S[10], .6), (b - .05, 1.15), (b, 0)], .3, 380)
    pon(sube(587.3, 2), S[9] - .3, b, .16, [(S[9] - .3, 0), (S[9] + .6, .6), (S[10], .5), (b - .05, 1.3), (b, 0)], 1.8, 4200)
    a, b = ALF - .2, CIERRA_P + .60                          # las huellas
    for f, g in ((49., 1.), (73.4, .55), (77.8, .35)): pon(f, a, b, g, [(a, 0), (a + 1.2, .6), (S[13], .75), (S[14], .95), (b - .05, 1.4), (b, 0)], .3, 420)
    for r, g in ((1., .22), (1.0595, .20), (1.122, .14)): pon(sube(392. * r, 5), S[13], b, g, [(S[13], 0), (S[14], .45), (HUE + .8, .85), (b - .1, 1.6), (b, 0)], 1.7, 4000)
    a, b = GOLPE + 1.1, S[20] - .12                          # la pantalla: casi nada, que se oiga lo que hace
    for f, g in ((41.2, .85), (82.4, .40)): pon(f, a, b, g, [(a, 0), (a + 1.6, .5), (S[18], .6), (S[19], .9), (b - .05, 1.25), (b, 0)], .2, 400)
    a, b = S[20] + .05, GLITCH; pon(36.7, a, b, 1.2, [(a, 0), (a + .1, 1.2), (a + 1.2, .6), (S[21], .6), (b - .1, 1.1), (b, 0)], .2, 360); pon(622.3, a, b, .10, [(a, 0), (a + 1., .5), (b - .1, 1.1), (b, 0)], 1.6, 4000)
    a, b = GLITCH, S[25] - .05
    for f, g in ((55., 1.1), (58.3, .8)): pon(f, a, b, g, [(a, 0), (a + .5, .5), (b - .1, 1.5), (b, 0)], .4, 420)
    for r, g in ((1., .30), (1.0595, .28), (1.189, .22)): pon(sube(261.6 * r, 9, 2.2), a, b, g, [(a, 0), (a + .8, .30), (b - .4, 1.2), (b - .02, 1.9), (b, 0)], 2., 4800)
    a, b = DOS, VUELTA + .5; pon(36.7, a, b, 1.5, [(a, 0), (a + .06, 1.3), (b - .2, 1.3), (b, 0)], .2, 380)
    for r, g in ((1., .34), (1.0595, .32), (1.122, .26), (1.189, .22)): pon(sube(440. * r, 7, 1.5), a, b, g, [(a, 0), (a + .05, .9), (b - .1, 1.7), (b, 0)], 2.2, 5200)
    a, b = PREG - .35, CIERRA + .30                         # la pregunta, como en el capítulo 1
    for f, g in ((55., 1.4), (82.4, .75), (155.6, .40), (311.1, .22), (622.3, .13), (659.3, .11)): pon(f, a, b, g, [(a, 0), (a + .7, .7), (b - .8, 1.35), (b - .25, 1.6), (b, 0)], .5 if f < 200 else 1.6, 420 if f < 100 else 3600)
    poner(o, golpe_grave(34, 48, .5, 1.6), S[20] + .02, 2.6); poner(o, zarpazo(.8, 480, .004, .20, 1.), DOS - .01, 1.5)
    lat = np.zeros((N, 2))
    def late(t, p, fin, r, tope, g):
        while t < fin:
            for dt, k in ((0, 1.), (.165, .62)): poner(lat, golpe_grave(46, 34, .075, .28), t + dt, k * g)
            t += p; p = max(tope, p * r)
    late(S[20] + .55, 1.0, GLITCH, .97, .8, 1.); late(VUELTA + .62, .92, PREG - .1, .96, .8, 1.15); late(PREG + .30, .86, CIERRA + .1, .925, .52, 1.35); return o * .125, lat * .30


def pregunta():
    """¿Qué hacemos? La campanita del coche, oída desde fuera; A: alguien respira detrás. B: el seguro de la puerta."""
    o = np.zeros((N, 2))
    for f, dt, g in ((784., 0, .19), (659.3, .42, .14), (554.4, .84, .15)): x = pan(ding(f, .9), 0); poner(o, cabina(np.stack([lp(x[:, c], 3200) for c in (0, 1)], 1), .6, 4200), PREG + dt, g)
    b = A['pbr']
    for t0 in np.nonzero(np.diff((b < -.5).astype(int)) == 1)[0] / SR: poner(o, cabina(pan(soplo(.55, 340, 1400), .5), .4, 6000), t0, .20)
    for t0 in np.nonzero(np.diff((b > .5).astype(int)) == 1)[0] / SR: poner(o, cerradura(1.), t0, .30)
    return o


def voz():
    a = os.path.join(RAIZ, 'assets', 'voz_cap2.mp3')
    if '--mudo' in sys.argv or not os.path.exists(a): return np.zeros(N)
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', a, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout; x = np.frombuffer(x, np.float32).astype(float); y = np.zeros(N); i = int(D['T0'] * SR); x = x[:N - i]; y[i:i + len(x)] = x; return y


def main():
    v = voz(); hay = np.abs(v).max() > .01
    if hay:                                                  # cada frase a un volumen parecido (el susurro, un poco por debajo)
        ref = np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)); g = np.ones(N)
        for k in range(1, 27): a, b = int(S[k] * SR), int(E[k] * SR); r_ = np.sqrt(np.mean(v[a:b] ** 2)) + 1e-9; q = np.clip((20 * math.log10(ref / r_) - 1.6) * .92, -3., 13.) + {20: 2., 25: 3.2}.get(k, 0.); m = int(.5 * (S[k] + (E[k - 1] if k > 1 else 0)) * SR); g[m:] = db(q)
        v = v * db(20 * np.log10(np.maximum(1e-3, lp(g, 5)))); ev = np.sqrt(lp(v ** 2, 9).clip(0)); ev /= np.percentile(ev[ev > .01], 90); hab = np.clip(lp(np.clip(ev * 1.7, 0, 1), 6), 0, 1); v = v / np.sqrt(np.mean(v[np.abs(ev) > .25] ** 2)) * db(-16.6); v = np.tanh(v * 1.5) / 1.5; fra = lp(np.minimum(1, sum(((T > S[k] - .04) & (T < E[k] + .02)).astype(float) for k in range(1, 27))), 9).clip(0, 1); hab = np.maximum(hab, .88 * fra)          # los demás se apartan toda la frase, no solo en las sílabas
    else: hab = np.clip(lp(sum(((T > S[k]) & (T < E[k])).astype(float) for k in range(1, 27)), 6), 0, 1)
    fu = lp(np.interp(T, [0, SALE - .05, SALE + .22, DUR], [0, 0, 1, 1]), 12).clip(0, 1); resg = env(T, [(0, 0), (ABRE + .8, 0), (ASI, 1), (TOCA + 2.4, 1), (HUE, .3), (HUE + .3, 0), (DUR, 0)])          # dentro o fuera; y con la cabeza metida por la puerta, la lluvia queda detrás
    llf = lluvia_fuera(); so = np.stack([lp(llf[:, c], 2600) for c in (0, 1)], 1); llf = llf * (1 - .45 * resg)[:, None] * (1 - .4 * resg[:, None]) + so * (.35 * resg)[:, None]; amb = (Z.lluvia() * 1.60) * (1 - fu)[:, None] + llf * 3.1 * fu[:, None]; mu, lat = musica()
    calma = env(T, [(0, 1), (S[7] - .14, 1), (S[7] - .04, .40), (E[7] + .1, .42), (S[8], .9), (GOLPE - .02, 1.), (GOLPE + .10, .55), (GOLPE + 1.3, 1.), (S[20] - .15, .9), (S[20] - .05, .45), (S[20] + .9, .8), (VUELTA + .40, .9), (VUELTA + .52, .34), (PREG - .2, .34), (PREG + .5, .45), (CIERRA, .42), (CIERRA + .42, .08), (DUR, .05)])[:, None]
    te, su = terror(); d = lambda q: db(-q * hab)[:, None]; pistas = dict(terror=te * d(6), susurros=su * d(9), ambiente=amb * calma * d(7), coche=dentro() * (1 - fu)[:, None] * 1.1 * d(5), limpia=limpias() * (1 - fu)[:, None] * d(4), rele=intermitentes() * d(7) * env(T, [(0, 1), (CIERRA, 1), (CIERRA + .3, 0), (DUR, 0)])[:, None], pantalla=pantalla() * d(9), musica=mu * 1.05 * d(4), corazon=lat * d(6), sucesos=sucesos() * d(9.5), ella=ella() * d(3) * env(T, [(0, 1), (S[26] - .05, 1), (S[26] + .15, .36), (E[26] - .05, .36), (E[26] + .10, 1), (DUR, 1)])[:, None], pregunta=pregunta(), voz=pan(v, 0) / 1.2 * 1.414)
    fin = env(T, [(0, 0), (.03, 1), (DUR - .25, 1), (DUR, 0)])[:, None]; os.makedirs(os.path.join(O, 'pistas'), exist_ok=True)
    def guarda(n, x):
        with wave.open(n, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    print({k: round(20 * math.log10(np.sqrt(np.mean(p ** 2)) + 1e-9), 1) for k, p in pistas.items()}); mez = sum(pistas.values()) * fin * db(1.); pk = np.abs(mez).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in (-96, -48, 0, 48, 96)]); red = np.minimum(1, .86 / np.maximum(e, 1e-6)); red = np.minimum(red, lp(red, 40)).clip(0, 1); mez = np.tanh(mez * red[:, None] / .93) * .93
    for k, p in pistas.items(): guarda(os.path.join(O, 'pistas', k + '.wav'), p)
    br, fi = os.path.join(O, 'sonido_bruto.wav'), os.path.join(O, 'sonido.wav'); guarda(br, mez); mide = lambda a: subprocess.run(['ffmpeg', '-hide_banner', '-i', a, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(mide(br).split('I:')[1].split('LUFS')[0]); print('bruto', I, 'LUFS')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', br, '-af', f'volume={-15 - I}dB,alimiter=limit=0.70:attack=2:release=60:level=false', '-ar', '48000', fi]); print('final', ' '.join(mide(fi).split())[:260])


if __name__ == '__main__': main()
