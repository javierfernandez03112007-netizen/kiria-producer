"""Sonido de «El silencio está hecho de ruido»: la voz y un sonido que dé gusto por cada movimiento (engine/satisfactorio.py), con el ruido que se cancela DE VERDAD cuando las dos olas se juntan y un silencio total.
    /opt/vis/bin/python sonido.py [version]    → ../out/sonido.wav (y ../out/pistas/*.wav)
Las horas salen de blender/plan.py (las mismas que mueven la imagen) y el sitio de cada pieza de out/sitios.json (blender/sitios.py)."""
import json, math, os, subprocess, sys, time, wave, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../..'), os.path.join(R, '../blender')]
from engine.satisfactorio import *
from plan import *
O = os.path.join(R, '../out'); os.makedirs(O + '/pistas', exist_ok=True); NN = int(DUR * SR); T = np.arange(NN) / SR; SX = {k: v[0] for k, v in json.load(open(O + '/sitios.json')).items()}
E = {k: np.zeros((NN, 2)) for k in ('piezas', 'aire', 'ruido', 'voces', 'base')}; S_ = {}                  # S_: lo que cada pista manda a la sala (se convierte en eco una sola vez, al final)
def pon(pista, x, t, g=0., p=0., sala=.10, cola=.22):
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
def k(n, vel=78, d=1.2): return nota(KALIMBA, n, vel, d)
def ene(n, i): return ESCALA[max(0, min(len(ESCALA) - 1, i))]
# pieza → (material, tamaño)
DE = dict(punta=('silicona', 1.), rejilla=('fino', 1.15), casco=('plastico', .86), micro3=('circuito', 1.5), junta=('goma', 1.7), membrana=('membrana', 1.25), bobina=('cobre', 1.15), iman=('acero', .62), copa=('metal', .92), bateria=('lata', 1.), antena=('fino', .60), placa=('circuito', .85), chip=('cristal', 1.05),
          tactil=('membrana', 1.7), trasera=('plastico', .74), tapa=('metal', 1.45), iman1=('acero', .95), iman2=('acero', .85), pines=('fino', 1.35), ventana=('cristal', 1.4), guia=('plastico', 1.7), micro1=('circuito', 1.15))
GRANDES = {'casco', 'trasera', 'bateria', 'copa', 'placa'}


def piezas():
    P = pon
    # ---------- 0–3,5 el auricular se abre en torre, el ruido lo recorre y se cierra de golpe ----------
    P('aire', aire(.62, 700, 220, .15, 1.2), -.02, -17, -.2); P('piezas', toc(74, .06), .40, -15, -.2)
    for i, n in enumerate(TORRE):
        m, f = DE[n]; t = TIC[n]; x = SX[f'tic {n}']; P('piezas', suma((desliza(.05, 1.15, 1.7), 0, -13), (iman(m, 1.08 * f, .55), .022, 0)), t - .034, -13.5 if n in GRANDES else -14.5, x * 1.6); P('piezas', k(ene(n, 4 + i) if i < 14 else (93, 96)[i - 14], 74), t, -20 + .15 * i, x)
    P('aire', aire(1.5, 260, 900, .8, 1.3), .05, -27)
    P('piezas', clac_final(.72), CLAC['tapa'], -4.5); [P('piezas', iman(DE[n][0], 1.2 * DE[n][1], .4), CLAC[n] - .012, -15 + .35 * i, SX[f'clac {n}'] * 2) for i, n in enumerate(['trasera'] + CIERRE[:-1])]; P('aire', aire(.42, 420, 2400, .82, 1.8), 3.10, -16)
    [P('piezas', k(n, 84, 1.8), CLAC['tapa'] + .004, -17 - i, (-.3, .3, 0)[i]) for i, n in enumerate((65, 72, 81))]
    P('aire', aire(1.15, 240, 760, .5, 1.3), 3.95, -26)
    # ---------- 5–12,5 pieza por pieza ----------
    NO = dict(punta=65, rejilla=69, casco=72, micro3=74, junta=77, copa=67, iman=69, bobina=72, membrana=74, iman2=79, bateria=65, pines=69, ventana=72, guia=74, iman1=79, antena=81, chip=72, placa=74, tactil=77, tapa=81, trasera=77)
    for n, (t0, t1, t2) in CAE.items():
        m, f = DE[n]; xs, xc = SX[f'sale {n}'], SX[f'cae {n}']; g = -9.5 if n in GRANDES else -11.5
        if n == 'punta': P('piezas', pop(1., .8), t0 + .055, -8, xs)
        elif n in ('iman', 'bobina', 'membrana'): pass
        elif n == 'trasera': P('aire', aire(.5, 300, 900, .5), t0, -22, xs)
        else: P('piezas', suma((desliza(.13, .9 if n in GRANDES else 1.2, 1.6), 0, -9), (toca(m, 1.25 * f, 1.1), .105, -2)), t0 + .005, -15, xs)
        d = t2 - (t1 + .12 if t1 else t0 + .14); P('aire', aire(max(.3, d), 320, 1500 if n in GRANDES else 1900, .78, 1.5), t2 - max(.3, d) - .02, -25 if n not in GRANDES else -22, xc)
        if n == 'trasera': continue
        P('piezas', asienta(m, f, 0 if n in ('punta', 'junta', 'bateria', 'copa', 'membrana') else 2 if n in ('iman1', 'iman2', 'pines', 'rejilla', 'ventana') else 1), t2, g, xc); P('piezas', k(NO[n]), t2 + .002, -17.5, xc)
        if n in ('bateria', 'copa', 'casco', 'placa'): P('piezas', toc(96, .04), t2, -15, xc)
        if n == 'antena': P('piezas', toca('fino', .42, 1., .45), t2 + .004, -17, xc)
    for i, n in enumerate(ALT): m, f = DE[n]; P('piezas', suma((desliza(.06, 1.1, 1.6), 0, -10), (iman(m, 1.1 * f, .6), .03, 0)), 6.955 + .045 * i, -13, (-.25, -.08, .08, .25)[i]); P('piezas', k((67, 72, 74, 79)[i]), 6.985 + .045 * i, -19.5)
    P('piezas', toca('fino', .40, 1.1, .35), 9.80, -20, SX['cara antena']); P('piezas', suma((nota(CELESTA, 84, 70), 0, 0), (nota(CELESTA, 91, 60), .09, -3)), 11.30, -22, .1)
    P('piezas', clac_final(.95), CAE['trasera'][2], -8); [P('piezas', k(n, 82, 2.2), CAE['trasera'][2] + .012 * i, -14.5 - .5 * i, (-.5, -.2, .2, .5)[i]) for i, n in enumerate((65, 72, 77, 84))]
    P('piezas', rueda(1.1), 12.78, -15, -.25); P('piezas', rueda(.92), 13.03, -14, .25)                                                                                     # el círculo es un reloj: tic, tac
    P('aire', aire(.72, 900, 230, .22, 1.2), 13.04, -17); [P('piezas', gota(1050 * .94 ** i), 13.05 + .024 * i, -26 - .4 * i, .7 * math.sin(i)) for i in range(20)]
    # ---------- 13,6–18,5 el sonido entra por los agujeritos ----------
    for i, (t, h) in enumerate(GOTAS_): x = SX[f'agujero {h}'] * 1.3; n = (72, 74, 77, 79, 81)[h] - (12 if i > 9 and (i - 10) % 8 in (3, 6) else 0); g = 0 if i < 10 else -3.5 if (i - 10) % 4 else -1.5; P('piezas', suma((toca('acero', 1.15), 0, -8), (gota(760 + 95 * h), .006, 0)), t, -15 + g, x); P('piezas', nota(MARIMBA, n, 74, .9), t + .004, -20 + g, x)
    for i in range(6): P('piezas', toc(87.3 if i % 2 == 0 else 65.4, .07), 15.40 + .5 * i, -19)
    P('aire', aire(.55, 1200, 3000, .6, 1.4), 15.52, -23); [P('piezas', nota(CELESTA, n, 58, 1.4), 15.60 + .062 * i, -25, -.5 + .16 * i) for i, n in enumerate((77, 81, 84, 89, 91, 96, 98))]
    P('aire', aire(.46, 2400, 700, .3, 1.4), 17.92, -23); P('piezas', gota(1500), 18.36, -20)
    # ---------- 18,5–32,2 la ola ----------
    for i in range(VAR): j = VAR - 1 - i; t = 18.50 + .0135 * j; x = XV[i] / 10.5; P('piezas', nota(ARPA, AR[j], 66, 1.0), t, -24.5, x); P('piezas', toca('acero', 1. + .012 * j), t + .125, -25, x)
    for n, t, g in (('micro1', 19.05, -14), ('chip', 19.10, -15), ('copa', 19.22, -13)): m, f = DE[n]; P('piezas', asienta(m, f, 1), t, g, {'micro1': .7, 'chip': .22, 'copa': -.3}[n])
    P('piezas', asienta('madera', .8, 1), 19.33, -14, -.75)
    P('piezas', suma((nota(CELESTA, 89, 78), 0, 0), (nota(CELESTA, 96, 66), .08, -4)), 21.03, -16, .7); [P('piezas', gota(620 * 1.055 ** i), 21.32 + .1 * i, -24 + .2 * i, .7 - .03 * i) for i in range(16)]
    P('piezas', suma((gota(520), 0, 0), (asienta('madera', .9, 1), .20, -2)), 22.18, -15, -.75)
    P('aire', aire(.4, 260, 900, .7), 22.80, -24); P('piezas', asienta('lata', .8, 0), 23.17, -13); P('piezas', toc(98, .05), 23.17, -14)
    for i in range(1, 51): P('piezas', rueda(1.25 if i % 10 else .95), 23.70 + 2.85 * i / 50, -26.5 if i % 10 else -18, .10 if i % 10 else 0)
    for i in range(VAR): t = COPIA[i]; x = XV[i] / 10.5; y = -ONDA(XV[i], t) / AMP; n = ene(0, 9 + int(round(y * 5))); P('piezas', suma((desliza(.045, 1.3, 1.5), 0, -15), (iman('cobre', 1.45, .35), .025, 0)), t - .037, -16.5, x); P('piezas', k(n, 80), t, -15.5, x)
    P('piezas', con_nota(asienta('lata', 1.1), KALIMBA, 77, -8), 26.60, -15); P('aire', aire(.6, 800, 220, .3), 26.98, -23)
    [P('piezas', gota(900 * 1.05 ** i), 26.88 + .098 * i, -23, .2 - .05 * i) for i in range(10)]
    for i, t in enumerate((28.12, 28.50, 28.86)): P('piezas', altavoz((65.4, 65.4, 87.3)[i]), t, -6.5, -.3, .14); P('piezas', k((65, 65, 72)[i], 70), t + .004, -19, -.3); [P('piezas', toca('cobre', 1.5 + .05 * j), t + .10 + .035 * j, -29 - j, -.3 + .13 * j) for j in range(8)]
    for i in range(VAR): j = VAR - 1 - i; u = j / (VAR - 1); x = XV[i] / 9.5; P('piezas', iman('acero', .80 + .012 * j, .5), JUNTA[i] - .012, -15.5 + 2.5 * u, x); P('piezas', k(AR[min(j, 26)], 70 + int(20 * u), .9), JUNTA[i], -19 + 2 * u, x)              # la cremallera: 27 chasquidos en seis décimas
    P('piezas', clac_final(1.05), JUNTA[0] + .01, -10, -.5)
    for i in range(VAR):
        c = abs(i - VAR // 2) / (VAR // 2); P('piezas', gota(1350 - 500 * c), NADA[i] + .02, -26 - 9 * (1 - c), XV[i] / 10.5)
    # ---------- 32,9 silencio… y un alfiler ----------
    for (t, h), g in zip(ALFILER, (-14.5, -18, -21.5, -25)): P('piezas', suma((toca('fino', 1.12 + .06 * (1 - h), 1.2, .8), 0, 0), (toca('acero', 1.35), 0, -7)), t, g, -.12, .20, .36)
    [P('piezas', toca('fino', 1.5, .8, 2.), 33.36 + .034 * i, -30 - 2 * i, -.08, .2, .36) for i in range(4)]


def altavoz(f): t = q_(.42); return norm(np.sin(2 * np.pi * (f * t + 1.1 * (1 - np.exp(-t / .016)))) * np.exp(-t / .10) * np.minimum(1, t / .004) + .55 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .07) + .34 * np.sin(2 * np.pi * 4.02 * f * t) * np.exp(-t / .045) + .10 * fil(ruido(.42), 400, 2400) * np.exp(-t / .012))
def clac_final(f=1.):
    """El cierre que remata: aviso, golpe con cuerpo, y un pestillo diminuto detrás."""
    return norm(suma((toca('plastico', 1.5 * f, 1.2), 0, -8), (iman('plastico', .80 * f), .006, 0), (toca('lata', 1.1 * f), .010, -8), (toc(92 * f ** .5, .06), .010, -5), (toca('circuito', 1.3 * f), .047, -13)))
ALT = ['copa', 'iman', 'bobina', 'membrana']; GOTAS_ = [(13.63 + .115 * i, i) for i in range(5)] + [(14.62 + .10 * i, 4 - i) for i in range(5)] + [(15.40 + .125 * i, (0, 2, 4, 1, 3)[i % 5]) for i in range(23)]
AR = [41, 43, 45, 48, 50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89, 91, 93, 96, 98, 101, 103]
def ONDA(x, t): u = t - llega_ola(x); return 0. if u <= 0 else AMP * min(1, u / .8) ** .7 * math.sin(2 * math.pi * u * (19.8 / 7.4) / 7.3)          # la misma de escena.py


def segunda():
    """33,3–54: motor, voces, cascos, montaje y estuche."""
    P = pon
    P('aire', aire(.5, 260, 1300, .75), 33.14, -20); [P('piezas', nota(ARPA, AR[i], 60, 1.1), 33.34 + .010 * i, -24, XV[i] / 10.5) for i in range(VAR)]
    for i in range(VAR): j = VAR - 1 - i; P('piezas', iman('acero', .85 + .01 * j, .4), 34.74 + .46 * j / (VAR - 1) - .012, -19, XV[i] / 10.5); P('piezas', k(AR[j], 66, .8), 34.74 + .46 * j / (VAR - 1), -23, XV[i] / 10.5)
    P('aire', aire(.95, 320, 2100, .55, 1.5), 35.22, -13, .1); P('piezas', asienta('madera', .75, 1), 36.02, -14)
    for i, t in enumerate((37.46, 37.90, 38.34)): P('piezas', suma((desliza(.10, .9, 1.5), 0, -7), (toca('cobre', .9 - .05 * i), .10, 0), (toca('cobre', .8 - .05 * i), .17, -5)), t - .10, -15); P('piezas', nota(PIZZICATO, (70, 68, 66)[i], 72, .5), t, -19)          # casi… pero no: nota fuera de la escala
    for i in range(40): P('piezas', toca('cobre', 1.25 + .5 * rng.uniform()), 39.02 + .006 * i + .30 * rng.uniform(.93, 1.07), -23.5, .5 * math.cos(2 * math.pi * i / 40))
    for i, (t, n, x) in enumerate(zip(GENTE, (65, 72, 69, 77), (-.6, .6, -.3, .3))): P('piezas', suma((pop(1.2 + .12 * i, .1), 0, -3), (asienta('madera', .9 + .06 * i, 1), .06, 0)), t + .02, -13.5, x); P('piezas', k(n), t + .08, -17, x)
    P('aire', aire(.95, 900, 260, .45, 1.2), 39.95, -14); P('piezas', suma((toca('goma', .8), 0, 0), (toca('lata', .62), .004, -7), (toc(70, .07), 0, -2)), 40.68, -13); P('aire', np.stack([aire(.85, 240, 1700, .62, 1.4), aire(.85, 240, 1650, .62, 1.4)], 1), 41.10, -10.5, sala=0); P('piezas', toc(58, .09), CASCOS + .02, -10)
    for i, (t, x) in enumerate(zip(CALLA, (-.6, .6, -.3, .3))): P('piezas', suma((pop(.62 + .05 * i, .3), 0, 0), (toc(105 + 6 * i, .05), .055, -3)), t - .06, -14, x); [P('piezas', toca('madera', 2.1 + .3 * rng.uniform(), .7, 1.6), t + .006 * j, -29, x + .2 * math.cos(j)) for j in range(14)]; P('piezas', k((74, 72, 69, 67)[i], 66), t, -20, x)
    P('aire', aire(.42, 900, 240, .3), 44.78, -19); [P('piezas', gota(480 * 1.055 ** i), BROTA[n] + .05, -23, .8 * math.sin(math.radians(angulo(n)))) for i, n in enumerate(FUERA + DENTRO)]; P('aire', aire(.62, 260, 1500, .7), 45.42, -18); P('piezas', toca('plastico', 1.1), 45.47, -17)
    # ---------- 46–48,1 cada pieza vuelve a su sitio: 20 imanes, de grave a agudo, y se cierra en la nota de casa ----------
    for i, n in enumerate(VUELVE_ORDEN):
        m, f = DE[n]; t0, t2 = VUELVE[n]; x = SX[f'encaja {n}'] * 2.2; u = i / 19; P('piezas', gota(700 + 60 * i), t0 + .02, -28, SX[f'va {n}'])
        if n == 'tapa': P('piezas', clac_final(.80), t2 - .010, -5, x); [P('piezas', k(q, 90, 2.4), t2 + .010 * j, -13 - j, (-.5, -.2, .2, .5)[j]) for j, q in enumerate((65, 72, 77, 81))]; P('piezas', nota(CAMPANITAS, 89, 60, 2.), t2 + .03, -24)
        else: P('piezas', iman(m, (1.02 if n in GRANDES else 1.12) * f, 1. if n in GRANDES else .7), t2 - .012, -11.5 + 1.8 * u, x); P('piezas', k(AR[5 + i], 78 + int(14 * u), 1.0), t2, -17 + 2.5 * u, x)
    P('aire', aire(1.9, 260, 1500, .92, 1.6), 46.2, -23)
    # ---------- 48–49,3 dos ruidos, un silencio ----------
    [P('piezas', toca('acero', 1. + .008 * i), 48.0 + .009 * i, -27, math.sin(2 * math.pi * i / 40)) for i in range(40)]
    for i in range(ANILLO): u = i / (ANILLO - 1); x = math.sin(2 * math.pi * u); P('piezas', iman('acero', .85 + .3 * u, .4), CIERRA_ANILLO[i] - .012, -20 + 3 * u, x); P('piezas', k(AR[5 + int(17 * u)], 68, .5), CIERRA_ANILLO[i], -24 + 3 * u, x) if i % 2 == 0 else None
    P('piezas', clac_final(1.15), CIERRA_ANILLO[-1] + .004, -11)
    # ---------- 50,4–54 el estuche ----------
    P('aire', aire(.8, 230, 1000, .6), 50.36, -17); P('piezas', toc(82, .06), 51.12, -14); P('aire', aire(.40, 380, 1500, .85), 51.24, -19, .3); P('piezas', clac_final(.92), CAJA['cae'] - .012, -7, .3); P('piezas', iman('metal', .8, .6), CAJA['cae'] + .035, -17, .3); P('piezas', k(72), CAJA['cae'], -17, .3)
    P('aire', aire(.62, 300, 1300, .86, 1.7), 52.40, -17); P('piezas', clac_final(.62), CAJA['cierra'] - .012, -2.5); P('piezas', toc(64, .08), CAJA['cierra'], -8); [P('piezas', k(n, 84, 2.), CAJA['cierra'] + .006, -16 - i, (-.3, .3, 0)[i]) for i, n in enumerate((65, 72, 77))]
    P('piezas', suma((toca('plastico', 1.35), 0, 0), (desliza(.12, .8, 1.5), .01, -10)), 53.35, -13); P('aire', aire(.95, 280, 2100, .55, 1.4), 53.36, -13.5); P('piezas', pop(.72, .2), 53.44, -9, .2)


# ---------- ruidos que se cancelan ----------
def suave_(x, f): return sosfilt(butter(1, f / (SR / 2), 'low', output='sos'), x)
def lento(n, f, s): return norm(fil(np.random.default_rng(s).standard_normal(n + SR), f)[SR:]) if f else 0
def avion(d, silbido=(1750, 1750), zumbido=0., s=1):
    """Reactor: aire a presión, grave y ancho, con el silbido de las palas encima. Estéreo."""
    r = np.random.default_rng(s); n = int(d * SR); o = []
    for c in (0, 1): w = r.standard_normal(n); x = 1.0 * norm(fil(w, 70, 420)) + .62 * norm(fil(w, 420, 1500)) + .22 * norm(fil(w, 1500, 5200)); o.append(x * (1 + .16 * lento(n, 3, s + c)))
    f = np.geomspace(silbido[0], silbido[1], n) * (1 + .004 * lento(n, 2.5, s + 9)); ph = 2 * np.pi * np.cumsum(f) / SR; w = .055 * np.sin(ph) + .035 * np.sin(1.5 * ph + 1) + .022 * np.sin(2.02 * ph)
    if zumbido: p = 2 * np.pi * np.cumsum(f * zumbido / silbido[1]) / SR; w = w + sum(np.sin(h * p + h) / h ** .9 for h in range(1, 12)) * .055
    return norm(np.stack(o, 1) + w[:, None])
def cancela(x, K):
    """Suma la ola contraria: K(t) de 0 a 1. Primero se van los graves, luego los medios y al final el siseo, como en unos cascos de verdad."""
    B = [fil(x, 220), None, alto(x, 1400)]; B[1] = x - B[0] - B[2]; g = [np.clip(1 - 1.35 * K, 0, 1), np.clip(1.10 - 1.10 * K, 0, 1), np.clip(1.25 - 1.25 * K, 0, 1)]; return sum(b * (q ** 1.6)[:, None] for b, q in zip(B, g))
def ruidos():
    a = 18.55; b = 31.6; x = avion(b - a, (1500, 1420), s=3); t = a + np.arange(len(x)) / SR
    g = np.interp(t, [18.55, 18.95, 19.25, 19.62, 20.3, 20.8, 22.6, 23.0, 26.6, 27.2, 28.0, 29.2, 29.7, 30.4, 31.6], [-60, -21, -9, -8.5, -13, -18, -18, -22, -23, -20, -22, -20, -15, -13.5, -13.5]); K = np.interp(t, [30.42, 31.04], [0, 1]); pan = np.interp(t, [18.6, 19.3, 20.2, 27, 30, 31.6], [1., .7, .25, .15, .1, 0]); y = cancela(x, K) * db(g)[:, None]; y *= np.stack([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)], 1) * 1.3; pon('ruido', y, a, 0, sala=0)
    a = 33.24; b = 36.2; x = avion(b - a, (760, 1980), 104, 5); t = a + np.arange(len(x)) / SR; g = np.interp(t, [33.24, 33.55, 34.0, 34.7, 35.2, 35.35, 36.1, 36.2], [-60, -14, -11.5, -11.5, -11.5, -12, -40, -80]); K = .94 * np.interp(t, [34.74, 35.20], [0, 1]); pon('ruido', cancela(x, K) * db(g)[:, None], a, 0, sala=0)
    a = 47.98; b = 49.32; x = avion(b - a, (1300, 1500), s=7); t = a + np.arange(len(x)) / SR; g = np.interp(t, [47.98, 48.3, 48.9, 49.32], [-50, -17, -15, -15]); K = np.interp(t, [48.98, 49.28], [0, 1]); pon('ruido', cancela(x, K) * db(g)[:, None], a, 0, sala=0)
    # el gancho: el ruido recorre la torre de lado a lado
    a = 2.02; b = 3.20; r = np.random.default_rng(8); n = int((b - a) * SR); w = r.standard_normal(n); x = norm(fil(w, 260, 1500)) + .5 * norm(fil(w, 1500, 6000)); t = a + np.arange(n) / SR; e = np.interp(t, [2.02, 2.25, 2.85, 3.02, 3.20], [0, .35, 1, .75, 0]) * (.62 + .38 * np.sin(2 * np.pi * 7.5 * (t - 2.0))); p = np.sin(2 * np.pi * 2.0 * (t - 2.0)); pon('ruido', np.stack([x * e * (1 - .45 * p), x * e * (1 + .45 * p)], 1), a, -15, sala=0)


# ---------- voces inventadas (nadie dice nada: solo el dibujo de una voz) ----------
VOC = np.array([(730, 1090, 2440), (530, 1840, 2480), (390, 1990, 2550), (570, 840, 2410), (440, 1020, 2240), (640, 1190, 2390), (490, 1350, 1690)])
def murmullo(a, b, f0, s, vivo=1.):
    r = np.random.default_rng(s); n = int((b - a) * SR); t = a + np.arange(n) / SR; x = t * 6.5 + 100; j = np.floor(x).astype(int); u = x - j; j0 = j.min(); m = j.max() - j0 + 3; v = r.integers(0, len(VOC), m); A = r.uniform(.35, 1., m); A[r.uniform(size=m) < .13] = .04; w = np.clip((u - .22) / .5, 0, 1); w = w * w * (3 - 2 * w); i = j - j0
    F = VOC[v[i]] * (1 - w)[:, None] + VOC[v[i + 1]] * w[:, None]; F *= (f0 / 150) ** .22; am = (A[i] * (1 - w) + A[i + 1] * w) * (.30 + .70 * np.abs(np.cos(np.pi * u)) ** .7); an = f0 * (1 + .13 * vivo * lento(n, 2.2, s + 1) + .05 * np.sin(2 * np.pi * .7 * t + s)) * (1 + .006 * np.sin(2 * np.pi * 5.6 * t)); ph = 2 * np.pi * np.cumsum(an) / SR; o = np.zeros(n)
    for h in range(1, int(4200 / f0) + 1): f = h * an; o += np.sin(h * ph + .3 * h) * h ** -.55 * (np.exp(-((f - F[:, 0]) / 110) ** 2) + .62 * np.exp(-((f - F[:, 1]) / 150) ** 2) + .26 * np.exp(-((f - F[:, 2]) / 210) ** 2) + .018)
    c = np.exp(-(np.minimum(u, 1 - u) / .06) ** 2) * 0 + np.exp(-((u - .5) / .055) ** 2) * (r.uniform(size=m) < .45)[i]; return norm(o * am + .05 * fil(r.standard_normal(n), 2600, 7000) * c)
def voces():
    dentro = lambda t: np.interp(t, [41.45, 41.75], [0, 1])                                                                                                                         # los cascos ya están puestos: lo de fuera se oye sordo
    for i, a, b, f0, s, p, g in ((2, 35.55, 44.95, 150, 21, 0., -15.5), (0, 39.50, 43.70, 228, 22, -.62, -17.5), (1, 39.64, 43.98, 112, 23, .62, -16.5), (3, 39.78, 44.26, 262, 24, -.3, -20), (4, 39.92, 44.54, 188, 25, .3, -20)):
        x = murmullo(a, b, f0, s); t = a + np.arange(len(x)) / SR; fin = b if i != 2 else 44.95; e = np.clip((t - a) / .12, 0, 1) * np.clip((fin - t) / (.16 if i != 2 else .12), 0, 1); k_ = dentro(t); y = x * (1 - .75 * k_) + fil(x, 620) * k_ * .9 if i != 2 else x * (1 + .30 * np.interp(t, [42.2, 42.7], [0, 1]))
        gg = np.interp(t, [35.55, 36.0, 38.9, 39.3, 41.2, 41.7, 42.3, 44.2, 44.6], [0, 0, 0, -2, -2, -2, 0, 1, 2]) if i == 2 else 0.; pon('voces', y * e * db(gg), a, g, p, .10)


def base():
    """Un acorde quieto, casi imperceptible, para que no suene a hueco; se va antes del silencio y vuelve después."""
    K = 8; t = T[::K]; o = np.zeros((len(t), 2)); r = np.random.default_rng(4)                                  # todo por debajo de 1,5 kHz: se calcula a 6 kHz y se estira
    AC = [(0., (41, 48, 57, 64, 67)), (13.3, (38, 50, 57, 65, 69)), (19.0, (46, 53, 58, 62, 69)), (26.9, (43, 50, 58, 62, 65)), (35.6, (46, 53, 60, 62, 69)), (39.4, (38, 50, 57, 65, 72)), (45.6, (41, 48, 57, 64, 67)), (54., ())]
    for (a, N_), (b, _) in zip(AC, AC[1:]):
        z = slice(int(a * SR / K), int((b + 1.1) * SR / K)); u = t[z]; e = np.clip((u - a) / 1.1 + (a == 0), 0, 1) * np.clip((b + 1.1 - u) / 1.1 + (b == 54), 0, 1)
        for q, n in enumerate(N_):
            f = 440 * 2 ** ((n - 69) / 12); lfo = (1 + .3 * np.sin(2 * np.pi * (q + 3) / DUR * u + q)) / (1 + .3 * q)
            for c in (0, 1):
                for de in (-3.5, 4.): f_ = round(f * 2 ** (de * (1 if c else -1) / 1200) * DUR) / DUR; ph = r.uniform(0, 6); o[z, c] += e * lfo * (np.sin(2 * np.pi * f_ * u + ph) + .32 * np.sin(4 * np.pi * f_ * u + ph) + .10 * np.sin(6 * np.pi * f_ * u))
    o = np.stack([np.interp(T, t, o[:, c]) for c in (0, 1)], 1)
    E['base'] += norm(o) * db(np.interp(T, [0, 3.0, 3.3, 3.55, 4.2, 30.4, 31.0, 31.1, 35.3, 36.2, 48.9, 49.25, 49.3, 50.3, 51.2, 54.], [0, 0, -4, -8, 0, 0, -14, -90, -90, -2, -2, -30, -90, -90, 0, 0]))[:, None]


def voz():
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(R, '../assets/voz.mp3'), '-af', 'highpass=f=65', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout; x = np.frombuffer(x, np.float32).astype(float); o = np.zeros(NN); L = [0.] + [(b + a) / 2 for (_, b, _), (a, _, _) in zip(FRASES, FRASES[1:])] + [len(x) / SR]
    for q, (a, b, v) in enumerate(FRASES):
        a0, b0 = max(L[q], a - .06), min(L[q + 1], b + .16); y = x[int(a0 * SR):int(b0 * SR)].copy(); m = int(.008 * SR); y[:m] *= np.linspace(0, 1, m); m = int(.05 * SR); y[-m:] *= np.linspace(1, 0, m); u = np.sqrt(np.mean(y[np.abs(y) > .02] ** 2)); y *= (.12 / u) ** .75; i = int((v - (a - a0)) * SR); o[i:i + len(y)] += y[:NN - i]
    e = np.sqrt(np.maximum(fil(o ** 2, 7.), 0)); u = np.percentile(e[e > .01], 85); g = np.minimum(1, (u / np.maximum(e, 1e-4)) ** .35) * np.clip(1 + .22 * np.log2(np.maximum(u / np.maximum(e, u / 6), 1)), 1, 1.6); o = o * fil(g, 12.); o = np.tanh(o / u * .55) * u / .55; o = o / np.sqrt(np.mean(o[e > u * .35] ** 2)) * db(-15.6); return o + .10 * fil(o, 5000, 12000)


NIVEL = dict(piezas=4.0, aire=3.5, ruido=3.0, voces=-1.0, base=-25.)
def main():
    V = voz(); q0 = time.time(); [(f(), print(f.__name__, round(time.time() - q0, 1), end=' s · ', flush=True)) for f in (piezas, segunda, ruidos, voces, base, salas)]; print(); h = np.clip(fil(np.clip(np.sqrt(np.maximum(fil(V ** 2, 9.), 0)) / db(-20), 0, 1), 6.), 0, 1)[:, None]; d = lambda q: db(-q * h)
    hueco = lambda x, q: x - q * h * np.stack([fil(x[:, j], 700, 3400, 1) for j in (0, 1)], 1)                                                                                              # con voz, se apartan justo en la zona donde vive la voz
    P = dict(voz=np.stack([V, V], 1) * .86, piezas=hueco(E['piezas'], .18) * d(2.0), aire=hueco(E['aire'], .30) * d(3.5), ruido=hueco(E['ruido'], .45) * d(5.0), voces=hueco(E['voces'], .40) * d(6.0), base=E['base'] * d(2.)); P = {k_: x * db(NIVEL.get(k_, 0)) for k_, x in P.items()}
    calla = np.interp(T, [32.42, 32.46, 32.845, 32.85], [1, 0, 0, 1])[:, None]; P = {k_: x * calla for k_, x in P.items()}                                                                 # cero absoluto: ni una muestra encendida
    una = np.interp(T, [49.31, 49.37, 50.25, 50.40], [1, 0, 0, 1])[:, None]; P = {k_: x * (una if k_ != 'voz' else 1) for k_, x in P.items()}                                                     # «One silence»: solo la voz, ni las colas de los golpes
    for k_, x in P.items(): guarda(f'{O}/pistas/{k_}.wav', x)
    m = sum(P.values()); pk = np.abs(m).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in range(-240, 241, 48)]); red = np.minimum(1, .86 / np.maximum(e, 1e-6)); red = np.minimum(red, fil(red, 30.)).clip(.1, 1); m = m * red[:, None]; br = f'{O}/pistas/bruto.wav'; guarda(br, m)
    mide = lambda a: subprocess.run(['ffmpeg', '-hide_banner', '-i', a, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(mide(br).split('I:')[1].split('LUFS')[0]); fi = f'{O}/sonido.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', br, '-af', f'volume={-15 - I}dB,alimiter=limit=0.84:attack=1:release=50:level=false', '-ar', '48000', fi]); print('antes', I, '| final', ' '.join(mide(fi).split())[:200])
    q = lambda x, a, b: round(float(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9))); print('s: voz piezas aire ruido voces base'); print(' | '.join(f'{a}: ' + ' '.join(str(q(P[k_], a, a + 2)) for k_ in ('voz', 'piezas', 'aire', 'ruido', 'voces', 'base')) for a in range(0, 54, 2)))


if __name__ == '__main__': main()
