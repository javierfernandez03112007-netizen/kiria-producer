"""Sonido de «El hacker de la DGT»: la voz, un sonido para cada cosa que se mueve (chapas, prensas, pestillos, cajones, teclas: grabaciones de verdad de engine/sonidos) y la música (musica.py).
    /opt/vis/bin/python sonido.py            → ../out/sonido.wav (y ../out/pistas/*.wav)
Las horas salen de blender/plan.py (las mismas que mueven la imagen) y de out/horas.json (blender/horas.py: lo que sale de un sorteo)."""
import json, math, os, subprocess, sys, time, wave, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../..'), os.path.join(R, '../blender')]
from engine.satisfactorio import *
from plan import *
O = os.path.join(R, '../out'); os.makedirs(O + '/pistas', exist_ok=True); NN = int(DUR * SR); T = np.arange(NN) / SR; H = json.load(open(O + '/horas.json')); az = np.random.default_rng(41)
E = {k: np.zeros((NN, 2)) for k in ('golpes', 'piezas', 'enjambre', 'aire')}; S_ = {}                         # S_: lo que cada pista manda a la sala (se convierte en eco una sola vez, al final)
def pon(pista, x, t, g=0., p=0., sala=.12, cola=.22):
    """Sonido x en el segundo t (de vídeo) con g dB; lo que pasa del final entra por el principio (bucle)."""
    x = (situa(x, p) if x.ndim == 1 else x) * db(g); i = int(round(t * SR)); i += NN * (i < 0)
    for o, q in ((E[pista], 1.), (S_.setdefault((pista, cola), np.zeros((NN, 2))), sala)):
        if not q: continue
        m = min(len(x), NN - i); o[i:i + m] += x[:m] * q
        if m < len(x) and t > DUR - 4: r = min(len(x) - m, NN); o[:r] += x[m:m + r] * q
def salas():
    for (pista, cola), x in S_.items():
        h = eco(cola)
        for c in (0, 1): w = fftconvolve(x[:, c], h[:, c]); E[pista][:, c] += w[:NN]; E[pista][:len(w) - NN, c] += w[NN:]
canon, puertas = RELOJ['canon'].inv, RELOJ['puertas'].inv


# ---------- sonidos de este vídeo ----------
def env(t, P): return np.interp(t, [a for a, _ in P], [b for _, b in P])
def zambombazo(f0=92., f1=36., tau=.20, d=.8): t = q_(d); return norm(np.sin(2 * np.pi * (f1 * t + (f0 - f1) * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t / tau) * np.minimum(1, t / .0015))
def prensazo(f=1., grave=1.):
    """La prensa: hierro contra hierro con una chapa en medio, el suelo que tiembla y el soplo del aceite. Cae en 0,012 s. (CLAP: «prensa de estampar» 0,48; con el grave calculado alto sonaba a bombo, 0,20.)"""
    s = fil(ruido(.5), 2200, 9000) * np.exp(-q_(.5) / .05); return norm(suma((grab('golpe', .62 * f), 0, 0), (grab('metal', .72 * f), 0, -1), (grab('metal', .60 * f), .004, -3), (grab('carcasa', .58 * f), 0, -2), (grab('lata', .66 * f), .002, -3), (grab('lata', .52 * f), .009, -7), (grab('pestillo', .5 * f), 0, -5), (norm(s), .012, -19), (zambombazo(84 * f, 36 * f ** .5, .13, .6), .012, -8 + 20 * math.log10(max(.05, grave)))))
def chapazo(f=1., grave=1.):
    """Una matrícula que cae y se clava: chapa seca, su rebote y el tope. (CLAP 0,52.)"""
    return norm(suma((grab('metal', .82 * f), 0, 0), (grab('lata', .86 * f), 0, -3), (grab('golpe', .88 * f), 0, -4), (grab('metal', 1.05 * f), .007, -7), (grab('lata', 1.2 * f), .055, -15), (grab('tic', .9), .062, -19), (zambombazo(82 * f ** .5, 44 * f ** .5, .09, .4), .012, -17 + 20 * math.log10(max(.05, grave)))))
def sisea(d=1.1, tau=.30, a=3600, b=9500):
    """Letras al rojo que se enfrían: siseo que chisporrotea."""
    n = int(d * SR); t = q_(d)[:n]; x = fil(ruido(d), a, b)[:n]; c = np.abs(fil(az.standard_normal(n), 42)); return norm(x * (.35 + c / c.max()) * np.exp(-t / tau) * np.minimum(1, t / .01))
def chasca(d, ritmo, fuerza, tono=(1900, 7200), junta=.6):
    """Chispas y arcos eléctricos: chasquidos cortísimos en ráfagas."""
    n = int(d * SR); y = np.zeros(n + 1500); t = 0.; ab, hasta = True, .03; u = np.arange(1400) / SR
    while t < d:
        if t > hasta: ab = not ab; hasta = t + (az.uniform(.02, .09) if ab else az.uniform(.008, .05) * (1 - junta) * 2)
        t += az.uniform(.6, 1.5) / max(8., float(ritmo(t)))
        if not ab or t >= d: continue
        c = az.normal(0, 1, 1400) * np.exp(-u / az.uniform(.00012, .0007)) + sum(.9 * np.sin(2 * np.pi * az.uniform(*tono) * u + az.uniform(0, 6)) * np.exp(-u / az.uniform(.0004, .0022)) for _ in range(3)); i = int(t * SR); y[i:i + 1400] += c * float(fuerza(t)) * math.exp(az.normal(0, .55))
    return norm(y[:n])
def hidraulica(d=.4, sube=True, f=1.):
    """Émbolo: aceite a presión que empuja, con el motor debajo."""
    n = int(d * SR); u = np.linspace(0, 1, n); t = np.arange(n) / SR; e = np.sin(np.pi * np.clip(u, 0, 1) ** (.45 if sube else 1.9)) ** .7; fr = (900 + 1500 * (u if sube else 1 - u)) * f; C = np.geomspace(500 * f, 3800 * f, 5); x = sum(fil(ruido(d)[:n], c * .7, c * 1.4) * np.exp(-(np.log2(fr / c) / .6) ** 2) for c in C); m = sum(np.sin(2 * np.pi * np.cumsum((78 + 42 * (u if sube else 1 - u)) * k * f) / SR + k) / k for k in (1, 2, 3, 5)); return norm(norm(x) + .42 * norm(m)) * e
def zumba(d, P, A=None, n=9, sem=1, aspero=24., corte=2600.):
    """Motor de dron / enjambre: n voces de diente de sierra, cada una con su tono y su aleteo, que cruzan de lado a lado. P = [(t, Hz)…], A = [(t, fuerza)…]."""
    N = int(d * SR); K = 2; t = np.arange(N // K) * K / SR; r = np.random.default_rng(sem); o = np.zeros((len(t), 2)); f0 = env(t, P)
    for k in range(n):
        v = 1 + r.uniform(-.13, .13); lf = 1 + .020 * np.sin(2 * np.pi * r.uniform(.3, 1.1) * t + r.uniform(0, 6)) + .006 * np.sin(2 * np.pi * r.uniform(5, 9) * t); ph = 2 * np.pi * np.cumsum(f0 * v * lf) * K / SR; x = np.zeros(len(t)); m = int(min(16, corte / (f0.mean() * v)))
        for h_ in range(1, m + 1): x += np.sin(h_ * ph + r.uniform(0, 6)) / h_ ** .85 * np.exp(-h_ * f0 * v / corte)
        x *= .62 + .38 * np.sin(2 * np.pi * r.uniform(.8, 1.25) * aspero * t + r.uniform(0, 6)); p = np.sin(2 * np.pi * r.uniform(.15, .5) * t + r.uniform(0, 6)) * .9; o += x[:, None] * np.stack([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)], 1)
    o = np.stack([np.interp(np.arange(N) / SR, t, o[:, c]) for c in (0, 1)], 1); o = alto(o, 110); o /= np.sqrt((o ** 2).mean()) * 5.; return o * (env(np.arange(N) / SR, A)[:, None] if A else 1.)
def ventila(d, a, b, cae=True, g=-16):
    """Los ventiladores de una sala de máquinas que se paran (o arrancan): soplo de aspas que cambia de tono y de fuerza."""
    n = int(d * SR); t = np.arange(n) / SR; u = t / d; f = (b + (a - b) * np.exp(-u * 3.2)) if cae else (a + (b - a) * (1 - np.exp(-u * 3.4))); ph = 2 * np.pi * np.cumsum(f) / SR; x = az.standard_normal(n); y = norm(sum(fil(x, c * .72, c * 1.4) * np.exp(-np.maximum(0, np.log2(c / (f * 3.2))) * 1.6) * (c / 300) ** -.25 for c in np.geomspace(90, 4200, 9))) * (.72 + .28 * np.sin(ph / 3))
    tono = norm(sum(np.sin(k * ph + k) * q for k, q in ((1, 1.), (2, .5), (3, .35), (5, .15)))); e = ((1 - u) ** 1.1 if cae else np.sin(np.pi * np.clip(u, 0, 1) ** .5) ** .8) * np.minimum(1, t / .006); return norm((norm(y) + tono * db(g)) * e)
def apaga(d=.9): return ventila(d, 430., 40.)
def nace(d=1.): return ventila(d, 60., 300., False)
def mal(f=1., d=.19):
    """No abre: el zumbador de un portero automático (una lengüeta de metal que tiembla en su caja), nada de pitidos de videojuego."""
    n = int(d * SR); t = q_(d)[:n]; y = np.zeros(n + 900); k = 0.; u = np.arange(700) / SR
    while k < d - .01: i = int(k * SR); y[i:i + 700] += az.uniform(.6, 1.) * sum(a * np.sin(2 * np.pi * h_ * f * u + az.uniform(0, .6)) * np.exp(-u / q) for h_, a, q in ((420, 1., .0035), (980, .8, .0022), (1710, .5, .0015), (2900, .35, .0009))); k += (1 / 104) / f * az.uniform(.94, 1.06)
    e = np.minimum(1, t / .006) * np.clip((d - t) / .02, 0, 1); return norm(norm(y[:n]) * e + .25 * norm(fil(ruido(d)[:n], 600, 3000)) * e)
def sirena(d, P):
    """Alarma de nave: bocina áspera que gira (1,25 vueltas por segundo), como el faro rojo."""
    t = q_(d); g = 2 * np.pi * 1.25 * t; f = 415 * (1 + .085 * np.cos(g)); ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(k * ph) / k ** .7 for k in range(1, 15)); x = np.tanh(fil(x, 300, 2900) * .9); a = .30 + .70 * (.5 + .5 * np.cos(g)) ** 1.5; p = .6 * np.sin(g); x = x * a * env(t, P); return np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)], 1)
def lejana(d):
    """Sirena de coche, muy lejos: dos tonos y mucha calle por medio."""
    t = q_(d); f = np.where((t % 1.1) < .55, 435., 580.); f = fil(np.r_[f[:1].repeat(2000), f], 30.)[2000:]; x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .4 * np.sin(4 * np.pi * np.cumsum(f) / SR) + .2 * np.sin(6 * np.pi * np.cumsum(f) / SR); return norm(fil(x, 350, 1500))
def papel(d=.10, f=1.): n = int(d * SR); u = np.linspace(0, 1, n); x = fil(ruido(d)[:n], 1400 * f, 7600) * np.sin(np.pi * u ** .55) ** 1.4 * (.5 + .5 * np.abs(np.sin(2 * np.pi * (26 + 20 * u) * u * d * 2))); return norm(x)
def tecla(f=1.): return norm(suma((grab('plastico', .80 * f), 0, 0), (grab('carcasa', .92 * f), .001, -1), (grab('golpe', 1.05 * f), 0, -7), (grab('pestillo', 1.1 * f), .003, -5), (zambombazo(120, 62, .04, .2), .012, -14), (grab('tic', 1.), .075, -14)))
def chispazo(): t = q_(.5); return norm(suma((chasca(.5, lambda x: 380 * math.exp(-x / .10) + 20, lambda x: math.exp(-x / .11), junta=.85), 0, 0), (norm(fil(ruido(.5), 900, 9000) * np.exp(-t / .020)), 0, -4), (zambombazo(140, 50, .09, .4), 0, -5)))
def soplo(d, a, b, x0=.6, k=1.5): return aire(d, a, b, x0, k)


def gancho():
    P = pon
    # ---------- 0–2,1 la prensa baja (empieza en el final del vídeo), golpea y se levanta; las letras se enfrían; el dron sale entre los sellos ----------
    P('aire', hidraulica(.36, False), DUR - .26, -14); P('golpes', prensazo(1., 1.25), GOLPE - .012, -1.5, sala=.20, cola=.5); P('golpes', grab('metal', .42, .0008), GOLPE + .004, -13, -.35); P('golpes', grab('metal', .50, .0008), GOLPE + .018, -14, .35)
    P('piezas', chasca(.9, lambda x: 330 * math.exp(-x / .16) + 26, lambda x: math.exp(-x / .26)), GOLPE + .004, -13.5, .15); P('piezas', sisea(1.25, .34), GOLPE + .05, -20); P('aire', hidraulica(.44, True), .16, -15, -.1); P('piezas', grab('pestillo', .62), .56, -14, .2); P('piezas', grab('golpe', .8), .57, -16)
    P('aire', soplo(.95, 220, 1700, .72, 1.5), 1.22, -14); P('aire', soplo(.34, 500, 3000, .5, 1.6), 1.78, -14, .3); P('piezas', grab('metal', .9), 1.86, -24, -.5)
    # ---------- 2,1–5,2 el cañón: miles de matrículas que se dan la vuelta como un panel de estación ----------
    t = 2.06
    while t < 4.30:
        d = 74 * min(1, (t - 1.96) / .35) * (1 if t < 3.2 else .55 if t < 3.9 else .25); t += az.exponential(1 / max(8, d)); k = ('rueda', 'circuito', 'fino', 'carcasa', 'circuito', 'lata')[int(az.integers(6))]; P('piezas', grab(k, az.uniform(1.0, 1.7), .0008)[:int(.10 * SR)], t, az.uniform(-27, -18.5), az.choice([-1, 1]) * az.uniform(.35, .95), .06)
    P('aire', soplo(1.15, 240, 1300, .45, 1.2), 2.05, -15.5, -.4); P('aire', soplo(1.0, 260, 1500, .5, 1.2), 2.85, -16, .4)
    for i in range(54): u = i / 53; P('piezas', grab(('circuito', 'lata', 'carcasa', 'fino', 'circuito')[i % 5], 1.0 + .35 * u, .0008)[:int(.12 * SR)], canon(T_DGT) + .30 * u + az.uniform(0, .10), -19 + az.uniform(-3, 2), -.85 + 1.7 * u, .08)                                     # el muro escribe DGT de izquierda a derecha
    P('golpes', chapazo(.72), canon(T_DGT) + .36, -10, sala=.2, cola=.5)
    P('enjambre', zumba(1.95, [(0, 210), (.45, 236), (.80, 168), (1.95, 178)], [(0, 0), (.30, .35), (.52, 1.), (.95, .62), (1.25, .75), (1.38, .25), (1.95, 0)], 13, 2), canon(T_ENJ) - .46, -11); [P('aire', soplo(.26, 700, 3400, .45, 1.7), 4.06 + .11 * i, -18, (-.8, .7, -.4, .8, -.7, .5)[i]) for i in range(6)]
    # ---------- 5,2 revienta el muro; 5,7 se queda a oscuras; una matrícula en blanco, sola, con el cursor latiendo ----------
    q = canon(T_ROMPE); P('golpes', suma((prensazo(.82, 1.3), 0, 0), (norm(fil(ruido(.7), 200, 5200) * np.exp(-q_(.7) / .11)), .012, -7)), q - .012, -2.5, sala=.28, cola=.9)
    for i in range(70): t = q + .01 + az.exponential(.26); P('piezas', toca(('metal', 'lata', 'fino', 'acero', 'metal')[i % 5], az.uniform(.7, 1.5), 1., 1.3), t, -15 - 15 * (t - q) + az.uniform(-5, 1), az.uniform(-.95, .95), .14, .5) if t < 6.6 else None
    P('golpes', apaga(1.0), canon(T_OSC) - .32, -12); P('piezas', grab('pestillo', .55), canon(T_OSC) - .02, -13); P('piezas', grab('pestillo', .8), 6.32, -17, .25); P('piezas', grab('metal', 1.25), 6.34, -26, .2)
    for k in range(4): a = canon(6.55 + .62 * k); P('piezas', suma((grab('tic', .8), 0, 0), (grab('rueda', .72), 0, -5)), a - .012, -16.5 if a < 8.6 else -60, 0, .22, .5)
    P('aire', soplo(.62, 260, 2600, .62, 1.6), 8.34, -14); P('piezas', suma((cuerpo('metal', .55, 1., .6), 0, 0), (grab('metal', .8, .0008), 0, -4)), canon(T_AGUJ) - .01, -19)


def ciudad():
    P = pon; C = H['ciudad']
    # ---------- 8,9–11,2 se encienden las calles de la placa, una detrás de otra ----------
    P('golpes', nace(2.2), T_LUZ - .02, -19)
    for i in range(15): u = i / 14; t = T_LUZ + .01 + 1.35 * u ** 1.25; P('piezas', suma((grab('pestillo', .70 + .30 * u), 0, 0), (grab('golpe', .9), 0, -5), (grab('tic', 1.1), .004, -9)), t - .012, -12 - 6.5 * u, (-1) ** i * (.15 + .7 * u), .20, .5)
    P('aire', soplo(1.7, 260, 1250, .55, 1.2), 9.05, -17, .2); P('aire', soplo(.55, 320, 1700, .7, 1.4), 10.62, -18)
    # ---------- PASO 1; se abre la tapa; sale la IA jefe y va encendiendo a las demás ----------
    P('aire', soplo(.20, 500, 2200, .85, 1.7), T_P1 - .19, -15); P('golpes', chapazo(.80, 1.2), T_P1 - .012, -4, sala=.2, cola=.5); P('piezas', sisea(.8, .22), T_P1 + .03, -23)
    P('piezas', suma((grab('pestillo', .7), 0, 0), (grab('carcasa', .7), .002, -2)), T_ABRE - .07, -10); [P('piezas', desliza(.46, .55, 1.35), T_ABRE - .01 + .012 * i, -12.5, s * .5) for i, s in enumerate((-1, 1))]; P('piezas', suma((grab('golpe', .75), 0, 0), (grab('carcasa', .75), 0, -3)), T_ABRE + .46, -11)
    P('enjambre', zumba(3.5, [(0, 58), (.62, 88), (1.3, 92), (3.0, 118), (3.5, 190)], [(0, 0), (.25, .7), (.7, 1.), (1.3, .75), (2.9, .9), (3.15, 1.1), (3.5, 0)], 5, 5, 17., 1500.), T_ABRE + .04, -12)
    for i, t in enumerate(C['nace']): u = i / (len(C['nace']) - 1); P('piezas', suma((grab('circuito', .85 + .85 * u, .0008), 0, 0), (chasca(.06, lambda x: 500, lambda x: math.exp(-x / .015)), 0, -7), (grab('bola', 1.0 + .7 * u, .0008), 0, -9)), t, -13.5 - 2. * u + (1.5 if i % 4 == 0 else 0), max(-.9, min(.9, C['x'][i] * 1.1)), .10)
    P('enjambre', zumba(2.3, [(0, 190), (1.6, 226), (2.0, 300), (2.3, 380)], [(0, 0), (.5, .22), (1.5, .8), (1.86, 1.), (2.12, .7), (2.3, 0)], 14, 7), T_REPARTE + .05, -14)
    P('aire', soplo(.62, 360, 3600, .80, 1.7), T_SALE - .05, -10.5); [P('aire', soplo(.16, 900, 4200, .6, 1.6), T_SALE + .03 + .03 * i, -21, math.sin(i * 2.1) * .8) for i in range(9)]


def puertas_():
    P = pon; G = [puertas(t) for t in (16.02, 16.38, 16.74)]
    P('aire', soplo(.36, 3200, 420, .2, 1.3), 15.08, -14); P('aire', soplo(.2, 500, 2200, .85, 1.7), 15.43 - .19, -16); P('golpes', chapazo(.84, 1.2), 15.43 - .012, -4.5, sala=.22, cola=.5); P('piezas', sisea(.7, .2), 15.46, -24)
    P('enjambre', zumba(2.7, [(0, 260), (.6, 205), (2.0, 214), (2.7, 150)], [(0, .1), (.35, .8), (.8, .55), (2.2, .6), (2.7, 0)], 16, 9), 15.30, -12.5); P('aire', soplo(1.1, 300, 1500, .5, 1.3), 15.55, -16)
    L = np.array(H['puertas']['llega']); L = np.array([puertas(t) for t in L]); L = np.sort(L[(L > 15.5) & (L < G[0] - .03)]); [P('piezas', grab('tic', az.uniform(.9, 1.3), .0008), t, -24, az.uniform(-.9, .9), .1) for t in L[::max(1, len(L) // 26)]]
    for j, g in enumerate(G):                                                                                # todas las manivelas a la vez: cien pestillos en tres centésimas
        for i in range(34): P('piezas', grab(('pestillo', 'carcasa', 'metal', 'pestillo')[i % 4], az.uniform(.62, 1.25), .0008), g + .034 + abs(az.normal(0, .012)), -19.5 + az.uniform(-4, 2), az.uniform(-1, 1), .22, .5)
        P('golpes', suma((prensazo(1.25, .8), 0, 0), (grab('pestillo', .6), 0, -2)), g + .034 - .012, -8.5 + j, 0, .28, .9); P('piezas', mal(1. - .06 * j), g + .07, -22, 0, .2, .5)
    P('aire', soplo(.52, 300, 2900, .72, 1.6), 17.74, -12.5); P('piezas', suma((cuerpo('cobre', .42, 1., .5), 0, 0), (grab('cobre', .7, .0008), 0, -3)), 18.06, -18)


def cerradura():
    P = pon; PX = np.linspace(4, 36, 6)
    P('aire', soplo(.20, 500, 2200, .85, 1.7), T_P3 - .19, -17); P('golpes', chapazo(.88, 1.1), T_P3 - .012, -5, sala=.2, cola=.5); P('piezas', sisea(.6, .18), T_P3 + .03, -25)
    def mete(a, b, n, g, f=1.):
        """La llave entra: los dientes levantan los pernos uno tras otro."""
        for i in range(n): u = (i + .5) / n; t = a + (b - a) * u ** .8; P('piezas', suma((grab('pestillo', (1.05 + .35 * u) * f, .0008), 0, 0), (grab('cobre', (1.2 + .3 * u) * f, .0008), 0, -5)), t, g + 2.5 * u, -.35 + .5 * u, .12)
        P('piezas', desliza(max(.05, b - a), 1.25 * f, .8), a, g - 5, -.2)
    def tope(t, f=1., g=-7.5, error=True):
        P('golpes', suma((grab('cobre', .62 * f), 0, 0), (grab('golpe', .85 * f), 0, -2), (grab('pestillo', .6 * f), 0, -1), (grab('metal', .8 * f), 0, -5), (zambombazo(88, 46, .07, .3), .012, -16)), t - .012, g, .05, .16)
        if error: P('piezas', mal(f), t + .05, g - 13, 0, .1)
    def talla(a, b, g=-16): d = b - a; P('piezas', chasca(d, lambda x: 300, lambda x: .8 + .2 * math.sin(40 * x), (2600, 8200), .9) * np.minimum(1, np.minimum(q_(d)[:int(d * SR)] / .05, (d - q_(d)[:int(d * SR)]) / .05)), a, g, -.25); n = int(d * SR); u = np.linspace(0, 1, n); P('piezas', norm(np.sin(2 * np.pi * np.cumsum(1450 + 500 * u + 120 * np.sin(2 * np.pi * 31 * u * d)) / SR) * np.sin(np.pi * u) ** .5 * (.6 + .4 * az.standard_normal(n).clip(-1, 1))), a, g - 13, -.25)
    a, b, s, f = IN[0]; mete(a, b, 9, -15); tope(b, .92, -5.5)
    # la IA lee el error: el lector pasa y canta cada perno que no encaja
    n = int(1.48 * SR); u = np.linspace(0, 1, n); P('piezas', norm((np.sin(2 * np.pi * np.cumsum(300 + 420 * u) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(604 + 842 * u) / SR)) * np.sin(np.pi * u) ** .5 * (.7 + .3 * np.sin(2 * np.pi * 22 * u * 1.48))), 20.32, -27); P('aire', soplo(1.48, 500, 1700, .6, 1.1), 20.32, -21)
    for i, x in enumerate((.18, .32, .46, .60, .74, .87)): P('piezas', suma((grab('tic', 1.2), 0, 0), (norm(np.sin(2 * np.pi * (620 + 70 * i) * q_(.07)) * np.exp(-q_(.07) / .018)), .012, -8)), 20.32 + 1.48 * x, -15.5, -.5 + 1.1 * x, .15)
    # lo corrige: sale y los láseres la vuelven a tallar; repite
    P('piezas', desliza(.26, .9, 1.4), s, -14, -.2); talla(s + .12, f, -14.5); a, b, s, f = IN[1]; mete(a, b, 8, -14, 1.05); tope(b, 1.0, -6.5); P('piezas', desliza(.2, 1., 1.4), s, -15, -.2); talla(s + .08, f, -15)
    P('piezas', desliza(.42, .6, .75), 23.72, -15, .2); P('piezas', iman('metal', .8, 1.4), 24.13, -9.5, .1)
    # veintisiete acciones: cada número que salta, un clic; cada vez más seguidos y más agudos
    cl = T_27 + (FIN27 - .14 - T_27) * (1 - (1 - np.linspace(0, 1, 27)) ** 1.75)
    for i, t in enumerate(cl): u = i / 26; P('piezas', suma((grab('rueda', .78 + .62 * u, .0008), 0, 0), (grab('circuito', .9 + .5 * u, .0008), 0, -3), (bajo('circuito', .8 + .5 * u), 0, -14)), t, -8.5 - 1.5 * u, .15, .12)
    for k, (a, b, s, f) in enumerate(IN[2:-1]): u = k / 7; mete(a, b, max(2, 5 - k // 2), -19 - 2 * u, 1.05 + .25 * u); tope(b, 1.05 + .3 * u, -12 - 2 * u, k < 3)
    mete(IN[-1][0], IN[-1][1], 5, -14, 1.3); P('golpes', clac(.9, 1.5), FIN27 - .012, -5, 0, .18); P('piezas', iman('cristal', .8, 1.2), FIN27 + .005, -13); P('piezas', desliza(.3, 1.3, 1.5), FIN27 - .02, -20)
    P('aire', soplo(.9, 300, 1300, .5, 1.3), 26.5, -18, -.3); P('aire', soplo(.2, 500, 2200, .85, 1.7), T_23 - .19, -17); P('golpes', chapazo(1.05), T_23 - .012, -6, .1, .2, .5); P('aire', soplo(.8, 900, 260, .35, 1.3), 27.95, -18, .2)
    P('aire', soplo(.2, 500, 2200, .85, 1.7), T_P4 - .19, -17); P('golpes', chapazo(.92, 1.2), T_P4 - .012, -4.5, 0, .2, .5); P('piezas', sisea(.6, .18), T_P4 + .03, -25)
    # cede: gira, y la puerta se abre
    for i in range(7): P('piezas', grab('pestillo', .9 + .06 * i, .0008), T_GIRA - .02 + .024 * i, -12 + .5 * i, -.3 + .1 * i, .14)
    P('golpes', suma((clac(.62, 2.), 0, 0), (grab('metal', .55), 0, -4), (prensazo(.9, 1.2), 0, -4)), T_GIRA + .15 - .012, -3.5, 0, .3, .9); P('aire', soplo(.5, 300, 3300, .7, 1.5), 30.16, -11.5); P('golpes', nace(.7), 30.2, -20)


def chat():
    P = pon; P('aire', soplo(.5, 1900, 330, .15, 1.3), 30.52, -13); P('golpes', fil(np.repeat(norm(sum(np.sin(2 * np.pi * 100 * k * q_(1.5) + k) / k ** .7 for k in range(1, 12)) * np.sin(np.pi * q_(1.5) / 1.5) ** .6)[:, None], 2, 1), 1800), 30.60, -27)
    [P('aire', soplo(.13, 700, 2400, .5, 1.5), 30.60 + .055 * i, -21, (-1) ** i * .8) for i in range(5)]                                                              # los marcos del pasillo pasan de largo
    for i in range(18): P('piezas', suma((grab('plastico', az.uniform(1.25, 1.6), .0008), 0, 0), (grab('tic', az.uniform(1., 1.3), .0008), 0, -5)), T_ESCRIBE + .42 * (i + az.uniform(-.3, .3)) / 18, -13.5 + az.uniform(-2, 1.5), -.4 + .8 * ((i * 2 % 18) / 18), .12)
    P('enjambre', zumba(1.75, [(0, 200), (.6, 222), (1.1, 236), (1.45, 330), (1.75, 300)], [(0, 0), (.45, .7), (.9, .6), (1.3, 1.), (1.75, 0)], 14, 12), 30.82, -12)
    [P('piezas', suma((grab('pestillo', az.uniform(.62, .85)), 0, 0), (grab('golpe', .9), 0, -5)), T_CERROJO - .012 + .009 * i, -11.5, -.7 + 1.4 * i / 8, .2, .5) for i in range(9)]
    P('golpes', suma((clac(.6, 1.6), 0, 0), (norm(fil(ruido(.35), 500, 5200) * np.exp(-q_(.35) / .07)), .012, -10)), T_ESCOT - .012, -6, -.1, .25, .9); P('piezas', desliza(.36, .5, 1.3), T_ESCOT, -13, -.3); P('aire', soplo(.62, 320, 3800, .72, 1.5), 31.86, -11); [P('aire', soplo(.15, 900, 4300, .6, 1.6), 32.0 + .028 * i, -21, math.sin(i * 2.3) * .8) for i in range(9)]


def archivo():
    P = pon; A = H['archivo']; P('aire', soplo(.20, 500, 2200, .85, 1.7), T_P5 - .19, -16); P('golpes', chapazo(.84, 1.2), T_P5 - .012, -4.5, 0, .22, .5); P('piezas', sisea(.6, .18), T_P5 + .03, -25)
    def cerca(y, t): return max(0., 1 - abs(y - float(np.interp(t, [32.5, 33.15, 33.9, 34.7, 35.04, 35.42], [-20, 6, 56, 77, 113, 186])) - 22) / 90)
    for t, l, y in zip(A['abre'], A['lado'], A['y']):                                                     # ciento treinta y dos cajones: una cremallera de chapa
        k = cerca(y, t); P('piezas', suma((grab('rueda', az.uniform(.75, 1.1), .0008), 0, 0), (grab('carcasa', az.uniform(.85, 1.2), .0008), .002, -4), (grab('roce', 1.5)[:int(.16 * SR)], 0, -9)), t, -20 + 5 * k, l * az.uniform(.45, .9), .12); P('piezas', papel(.09, az.uniform(.8, 1.3)), t + .12, -29 + 5 * k, l * .6, .05)
        P('piezas', suma((grab('carcasa', az.uniform(.7, .95), .0008), 0, 0), (grab('lata', az.uniform(.8, 1.1), .0008), 0, -7)), t + .95, -23.5 + 5 * cerca(y, t + .95), l * az.uniform(.45, .9), .14)
    for t, l, y in zip(A['abre2'], A['lado2'], A['y2']): k = cerca(y, t); P('piezas', grab(('rueda', 'carcasa')[int(l > 0)], az.uniform(.8, 1.2), .0008), t, -27 + 8 * k, l * .8, .14)
    for i in range(40): u = (i + .5) / 40; P('piezas', papel(.11, .8 + .5 * u), 33.12 + .74 * u, -26 + 5 * u, math.sin(i * 1.9) * .8, .06)                                # las copias vuelan y forman «+100»
    P('enjambre', zumba(3.0, [(0, 206), (1.2, 232), (2.2, 224), (2.7, 320), (3.0, 280)], [(0, 0), (.3, .8), (1.3, .5), (2.1, .55), (2.55, 1.), (3.0, 0)], 13, 15), 32.55, -14)
    P('golpes', suma((clac(.74, 1.8), 0, 0), (grab('cristal', .8), 0, -6), (norm(papel(.16, .8)), .01, -8)), T_CIEN - .012, -5.5, 0, .22, .5); P('aire', soplo(.9, 360, 2600, .74, 1.4), 34.58, -12)
    n = int(.95 * SR); u = np.linspace(0, 1, n); x = fil(ruido(.95)[:n], 1500, 7000) * np.sin(np.pi * u ** .8) * (.45 + .55 * np.abs(np.sin(2 * np.pi * (15 + 16 * u) * u * .95)) ** 1.5); P('piezas', norm(x), 34.64, -20)
    # los días del contador: doce vueltas de paleta
    D_ = T_DIAS0 + (T_ALARMA - .06 - T_DIAS0) * (1 - (1 - np.linspace(0, 1, 12)) ** 1.5); [P('piezas', suma((grab('rueda', .66 + .02 * i, .0008), 0, 0), (grab('carcasa', .95, .0008), 0, -3), (grab('lata', .9, .0008), 0, -6)), t, -8.5 + .15 * i, 0, .2, .5) for i, t in enumerate(D_)]
    # la alarma: arranca fuerte, se aparta para la voz y se muere cuando baja la palanca
    P('golpes', suma((prensazo(1.1, .9), 0, 0), (grab('pestillo', .55), 0, -3)), T_ALARMA - .012, -8, 0, .25, .9); d = T_PALANCA - T_ALARMA + .02; P('golpes', sirena(d, [(0, 1), (.45, .9), (.7, .42), (2.1, .36), (2.45, .6), (d - .01, .62), (d, 0)]), T_ALARMA, -12.5, 0, .30, .9)
    P('golpes', chapazo(.95), T_DIAS - .012, -7, 0, .2, .5); P('aire', soplo(1.0, 300, 1500, .5, 1.3), 37.58, -14.5, .3)
    P('piezas', desliza(.12, .6, .8), T_PALANCA - .12, -14); P('golpes', suma((clac(.52, 2.2), 0, 0), (grab('metal', .5), 0, -2), (prensazo(.8, 1.3), 0, -3)), T_PALANCA - .012, -2.5, 0, .32, .9); P('golpes', chispazo(), T_PALANCA - .004, -8.5, .1, .2, .5); P('piezas', chasca(.45, lambda x: 180 * math.exp(-x / .15) + 12, lambda x: math.exp(-x / .18)), T_PALANCA + .1, -17, .2)
    P('golpes', apaga(1.05), T_PALANCA + .02, -8, 0, .2, .9); [P('golpes', suma((grab('pestillo', .50 + .012 * j), 0, 0), (grab('golpe', .62), 0, -1), (zambombazo(74, 40, .10, .4), .012, -3)), T_PALANCA + .09 + .072 * j - .012, -17 + 1.25 * j, .12 * (-1) ** j, .35, .9) for j in range(9)]


def coches():
    P = pon; C = H['coches']; n = int(3.1 * SR); t = np.arange(n) / SR; v = fil(ruido(3.1), 180, 900); v = norm(v) * env(t, [(0, 0), (.25, .5), (.9, 1.), (1.5, .55), (2.2, .28), (3.1, 0)]) * (1 + .3 * np.sin(2 * np.pi * .9 * t)); P('aire', np.stack([v, np.roll(v, 900)], 1), 39.86, -15); P('aire', soplo(1.5, 240, 1500, .62, 1.3), 39.95, -12.5, -.3); P('aire', soplo(.5, 420, 1500, .6, 1.5), 40.95, -17, .3)
    P('golpes', nace(.5), 39.84, -24); P('piezas', suma((grab('pestillo', .55), 0, 0), (grab('golpe', .7), 0, -3)), 39.86, -14, 0, .3, .9); P('piezas', iman('metal', .9, 1.2), 41.50, -15, 0, .2, .5)
    k = 0
    while 41.9 + .62 * k < T_Y - .1: P('piezas', suma((grab('tic', .78), 0, 0), (grab('rueda', .70), 0, -4), (bajo('plastico', .7), .012, -8)), 41.9 + .62 * k - .012, -15.5 + .7 * k, 0, .24, .5); k += 1                 # el cursor late como un reloj
    for t, x in zip(C['copia'], C['x']): P('piezas', papel(.16, az.uniform(.7, 1.1)), t + .10, -23, x / 30, .08); P('piezas', grab('blando', az.uniform(1.1, 1.5), .0008), t + .46, -22, x / 30, .12)
    P('enjambre', zumba(3.3, [(0, 250), (.55, 176), (2.0, 184), (2.9, 214), (3.3, 260)], [(0, 0), (.28, .9), (.7, .42), (2.0, .45), (2.75, .8), (3.05, .9), (3.3, 0)], 12, 18), 42.80, -15); P('aire', soplo(.9, 300, 1200, .5, 1.3), 43.15, -18); P('aire', soplo(1.1, 280, 1300, .6, 1.3), 44.05, -18, -.2)
    for t, f in ((T_Y, .95), (T_O, .84)): P('golpes', tecla(f), t - .012, -2.5, -.06 if f > .9 else .1, .26, .9); P('golpes', grab('metal', .9 * f), t - .008, -11); P('piezas', chasca(.35, lambda x: 300 * math.exp(-x / .08) + 15, lambda x: math.exp(-x / .11)), t + .004, -17); P('piezas', sisea(.5, .14), t + .02, -25)
    P('aire', soplo(.36, 420, 4200, .84, 1.7), 45.86, -11)


def ip():
    P = pon; P('aire', soplo(.6, 3600, 360, .12, 1.3), 46.12, -14); P('aire', hidraulica(.34, False), T_IP - .33, -12.5); P('golpes', prensazo(.94, 1.3), T_IP - .012, -2, 0, .22, .5); P('golpes', grab('metal', .44, .0008), T_IP + .006, -13, -.3); P('piezas', chasca(.8, lambda x: 320 * math.exp(-x / .15) + 24, lambda x: math.exp(-x / .24)), T_IP + .004, -14.5, .1); P('piezas', sisea(1., .3), T_IP + .05, -22); P('aire', hidraulica(.42, True), T_IP + .07, -17)
    P('piezas', desliza(.22, .8, .75), T_ENCH - .22, -14, .15); P('golpes', suma((clac(1.15, 1.1), 0, 0), (grab('pestillo', 1.0), 0, -2), (grab('plastico', .8), 0, -4)), T_ENCH - .012, -4.5, .15, .16); P('piezas', chispazo(), T_ENCH + .004, -16, .15)
    # la luz corre por el cable: paquetes cada vez más deprisa
    t = T_ENCH + .10; i = 0
    while t < 50.62: u = (t - T_ENCH) / 2.6; f = 420 * 2 ** (1.25 * u); d = .050; x = norm(np.sin(2 * np.pi * np.cumsum(np.linspace(f * 1.7, f, int(d * SR))) / SR) * np.exp(-q_(d)[:int(d * SR)] / .012)); P('piezas', suma((x, 0, -3), (grab('tic', 1.1 + .6 * u, .0008), 0, -3)), t, -20 - 2 * u, math.sin(i * 1.3) * .55, .16); t += .111 - .035 * u; i += 1
    P('aire', soplo(1.25, 300, 2100, .70, 1.3), 48.15, -13.5)


def calle():
    P = pon; P('aire', soplo(1.0, 420, 1800, .45, 1.2), 49.0, -14, -.2); P('aire', soplo(1.0, 360, 1500, .5, 1.3), 49.75, -15, .2)
    for i, t in enumerate((49.10, 49.17, 49.26, 49.42, 49.62, 49.84, 50.06)): P('piezas', suma((grab('pestillo', .62 + .03 * i), 0, 0), (grab('golpe', .8), 0, -3), (grab('cristal', .7), .006, -12)), t - .012, -15 + .8 * i, (-1) ** i * .55, .28, .9); P('aire', soplo(.18, 600, 2400, .5, 1.7), t + .10 + .05 * i, -21, (-1) ** i * .8) if i > 2 else None
    x = lejana(1.9); e = np.sin(np.pi * np.linspace(0, 1, len(x))) ** .7; P('golpes', x * e, 50.02, -27, .5, .5, .9); P('piezas', suma((grab('pestillo', .8), 0, 0), (grab('tic', .9), .05, -7)), 50.60, -14, .15, .25, .5)
    P('aire', soplo(.20, 500, 2200, .85, 1.7), T_CASA - .19, -15); P('golpes', suma((chapazo(.80, 1.5), 0, 0), (grab('madera', .5), 0, 0), (grab('madera', .62), .004, -3), (prensazo(.86, 1.3), 0, -3)), T_CASA - .012, -2.5, 0, .28, .9); P('piezas', sisea(.5, .16), T_CASA + .03, -25); P('aire', soplo(.36, 360, 3000, .66, 1.6), 51.02, -12); P('piezas', suma((cuerpo('cobre', .6, 1., .6), 0, 0), (grab('cobre', .9, .0008), 0, -3)), 51.24, -20)


def movil():
    P = pon; t = q_(.24); vib = norm(np.sign(np.sin(2 * np.pi * 168 * t)) * .5 + np.sin(2 * np.pi * 168 * t)) * np.minimum(1, np.minimum(t / .01, (.24 - t) / .02))
    P('piezas', fil(vib, 1100), T_SMS, -14, 0, .14); P('piezas', grab('metal', 1.1, .0008), T_SMS + .01, -24); aviso = suma((nota(VIBRAFONO, 88, 84, .9), 0, 0), (nota(CELESTA, 88, 70, .9), 0, -6), (nota(VIBRAFONO, 95, 88, 1.1), .105, 0), (nota(CELESTA, 95, 74, 1.1), .105, -6)); P('piezas', aviso, T_SMS + .03, -11.5, 0, .2, .5); P('piezas', pop(.9, .2), T_SMS, -14)
    P('piezas', suma((vib[:int(.10 * SR)], 0, 0)), T_SMS + .36, -20); P('aire', soplo(.55, 300, 1100, .5, 1.3), 51.75, -20)
    P('aire', hidraulica(.34, False), T_FALSO - .33, -13); P('golpes', prensazo(.98, 1.2), T_FALSO - .012, -2, 0, .2, .5); P('golpes', grab('metal', .46, .0008), T_FALSO + .006, -14, .3); P('piezas', sisea(.9, .26), T_FALSO + .05, -22); P('aire', hidraulica(.42, True), T_FALSO + .08, -17); P('piezas', chasca(.6, lambda x: 300 * math.exp(-x / .12) + 20, lambda x: math.exp(-x / .2)), T_FALSO + .004, -16); P('aire', soplo(.6, 280, 1000, .5, 1.3), 53.7, -20, -.2)
    P('piezas', desliza(.20, .9, 1.5), T_TACHA, -9.5, 0, .12); P('piezas', chasca(.42, lambda x: 320 if x < .2 else 60, lambda x: 1 if x < .2 else math.exp(-(x - .2) / .07), (2400, 8000), .9), T_TACHA, -14, .1); P('piezas', sisea(.6, .2), T_TACHA + .03, -21); P('piezas', suma((grab('pestillo', .8), 0, 0), (grab('golpe', .9), 0, -4)), T_TACHA + .19, -13)
    for t_, p in ((T_MAMA, -.5), (T_PAPA, .5)): P('aire', soplo(.17, 500, 1900, .85, 1.7), t_ - .16, -19, p); P('piezas', suma((grab('cristal', .78), 0, 0), (grab('carcasa', .80), 0, -1), (grab('golpe', .95), 0, -4), (zambombazo(96, 58, .06, .3), .012, -6)), t_ - .012, -6.5, p, .16)
    for t_, p in ((T_LLEGA, -.45), (T_LLEGA + .10, .45)): P('piezas', pop(1.15 if p < 0 else 1.3, .25), t_ - .055, -8.5, p, .12)
    for t_, p, n in ((T_VISTO, -.45, 89), (T_VISTO + .09, .45, 93)): P('piezas', suma((grab('tic', 1.15), 0, 0), (grab('tic', 1.35), .035, -3), (nota(CELESTA, n, 70, .7), .012, -13)), t_ - .012, -12.5, p, .14)
    for t_, p, f in ((T_NOMBRE, -.45, 1.22), (T_NOMBRE + .10, .45, 1.32)): P('golpes', chapazo(f, .8), t_ - .012, -7.5, p, .16)
    P('piezas', desliza(.22, .8, .8), T_BARRE, -11, .1); P('piezas', suma((grab('carcasa', .9), 0, 0), (grab('cristal', .9), .03, -4), (grab('carcasa', 1.1), .07, -5)), T_BARRE + .05, -12, .5); P('piezas', iman('metal', .74, 1.4), T_BARRE + .19, -8.5)


def voz():
    w = wave.open(O + '/voz/voz.wav'); c = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float).reshape(-1, c).mean(1) / 32768; assert w.getframerate() == SR; o = np.zeros(NN); m = min(len(x), NN); o[:m] = alto(x[:m], 65)
    e = np.sqrt(np.maximum(fil(o ** 2, 7.), 0)); u = np.percentile(e[e > .01], 85); g = np.minimum(1, (u / np.maximum(e, 1e-4)) ** .35) * np.clip(1 + .22 * np.log2(np.maximum(u / np.maximum(e, u / 6), 1)), 1, 1.6); o = o * fil(g, 12.); o = np.tanh(o / u * .55) * u / .55; o = o / np.sqrt(np.mean(o[e > u * .35] ** 2)) * db(-15.6); return o + .10 * fil(o, 5000, 12000)


NIVEL = dict(golpes=1.0, piezas=2.0, enjambre=-3.0, aire=0.0, musica=float(os.environ.get('MUSICA', -4.5)))
def main():
    V = voz(); q0 = time.time(); [(f(), print(f.__name__, round(time.time() - q0, 1), end=' s · ', flush=True)) for f in (gancho, ciudad, puertas_, cerradura, chat, archivo, coches, ip, calle, movil, salas)]; print()
    w = wave.open(O + '/musica.wav'); M = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float).reshape(-1, 2) / 32768; M = np.r_[M, np.zeros((max(0, NN - len(M)), 2))][:NN]
    h = np.clip(fil(np.clip(np.sqrt(np.maximum(fil(V ** 2, 9.), 0)) / db(-20), 0, 1), 6.), 0, 1)[:, None]; d = lambda q: db(-q * h); hueco = lambda x, q: x - q * h * np.stack([fil(x[:, j], 700, 3400, 1) for j in (0, 1)], 1)          # con voz, se apartan justo en la zona donde vive la voz
    G = np.abs(E['golpes']).max(1); G = np.clip(fil(np.sqrt(np.maximum(fil(G ** 2, 14.), 0)), 10.) / db(-14), 0, 1)[:, None]                                                    # y la música, con cada golpe
    P = dict(voz=np.stack([V, V], 1) * .86, golpes=hueco(E['golpes'], .30) * d(1.5), piezas=hueco(E['piezas'], .25) * d(2.5), enjambre=hueco(E['enjambre'], .45) * d(5.0), aire=hueco(E['aire'], .40) * d(4.0), musica=hueco(M, .50) * d(5.0) * db(-4. * G)); P = {k_: x * db(NIVEL.get(k_, 0)) for k_, x in P.items()}
    for k_, x in P.items(): guarda(f'{O}/pistas/{k_}.wav', x)
    m = sum(P.values()); pk = np.abs(m).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in range(-240, 241, 48)]); red = np.minimum(1, .86 / np.maximum(e, 1e-6)); red = np.minimum(red, fil(np.r_[red[-9600:], red], 30.)[9600:]).clip(.1, 1); m = m * red[:, None]; br = f'{O}/pistas/bruto.wav'; guarda(br, m); print('recorte máximo', round(float(20 * np.log10(red.min())), 1), 'dB en', [(round(i / 10, 1), round(float(20 * np.log10(red[i * 4800:(i + 1) * 4800].min())), 1)) for i in range(int(DUR * 10)) if red[i * 4800:(i + 1) * 4800].min() < .5], {k_: (round(float(20 * np.log10(np.abs(x).max() + 1e-9)), 1), round(int(np.abs(x).max(1).argmax()) / SR, 2)) for k_, x in P.items()})
    mide = lambda a: subprocess.run(['ffmpeg', '-hide_banner', '-i', a, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(mide(br).split('I:')[1].split('LUFS')[0]); fi = f'{O}/sonido.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', br, '-af', f'volume={-15 - I}dB,alimiter=limit=0.84:attack=1:release=50:level=false', '-ar', '48000', fi]); print('antes', I, '| final', ' '.join(mide(fi).split())[:200])
    q = lambda x, a, b: round(float(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9))); K_ = ('voz', 'golpes', 'piezas', 'enjambre', 'aire', 'musica'); print('s:', ' '.join(K_)); print(' | '.join(f'{a}: ' + ' '.join(str(q(P[k_], a, a + 2)) for k_ in K_) for a in range(0, 57, 2)))


if __name__ == '__main__': main()
