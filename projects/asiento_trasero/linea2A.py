"""«Asiento trasero 2», con la respuesta A, «El túnel» · LÍNEA DE TIEMPO: todo dentro del coche en marcha. Una sola fuente para el túnel (web/), la pantalla (web/pantalla.js), el montaje (montar2A.py) y el sonido.
Uso: python3 linea2A.py [--prueba]   → out/linea2A.json. Sale de tiempos_cap2A.json (la voz); con --prueba, de unos tiempos aproximados para ir montando antes de tenerla."""
import json, math, os, sys
import numpy as np
RAIZ = os.path.dirname(os.path.abspath(__file__)); FPS = 30; T0 = .30; TIEMPOS = os.path.join(RAIZ, 'tiempos_cap2A.json'); LINEAS = [l.strip() for l in open(os.path.join(RAIZ, 'voz', 'cap2A_lineas.txt'), encoding='utf-8') if l.strip()]
from ajustar_voz import PAUSAS
PAUSA = {**PAUSAS['2A'], len(LINEAS): 0.}


def tiempos():
    if os.path.exists(TIEMPOS) and '--prueba' not in sys.argv: return json.load(open(TIEMPOS))
    o, t = [], 0.                                            # de prueba: a la velocidad de la voz de los otros capítulos
    for k, l in enumerate(LINEAS, 1):
        ws = l.split(); d = max(.42, len(l) / 17.4 + l.count('…') * .10); a = t; q = []; s = sum(len(w) + 1.5 for w in ws)
        for w in ws: e = a + d * (len(w) + 1.5) / s; q.append(dict(w=w, start=round(a, 3), end=round(e - .02, 3))); a = e
        o.append(dict(text=l, start=round(t, 3), end=round(t + d, 3), words=q)); t += d + PAUSA[k]
    return o


_L = tiempos(); S = [None] + [l['start'] + T0 for l in _L]; E = [None] + [l['end'] + T0 for l in _L]
def pal(k, raiz, fin=False):                                # cuándo empieza (o acaba) una palabra de la línea k
    for w in _L[k - 1]['words']:
        if raiz in w.get('w', w.get('word', '')).lower(): return w['end' if fin else 'start'] + T0
    raise KeyError((k, raiz))
fr = lambda t: round(t * FPS) / FPS

CLIC = fr(1.03)                                              # el broche (el primer segundo: el cinturón se cruza solo)
ACEL = S[3] + .30                                            # pisas: de 58 a 90
BOCA_T = fr(E[5] + .12)                                      # entras: deja de llover de golpe
PERL = 1.62; PARA = math.ceil((BOCA_T + .80 + .35) / PERL) * PERL - .35          # las limpias barren una vez en seco y se paran
L1, L2, L3 = pal(9, 'luz') + .10, pal(11, 'otra') + .16, pal(13, 'ercera') + .34          # las tres lámparas que nombra la voz
GIRA = S[30] - .10; DGIRA = max(2.0, S[31] + .85 - GIRA)     # el dibujo se levanta solo hasta verlo desde arriba
DENTRO = S[33] - .06                                         # «Va dentro»
PREG = fr(E[33] + .72); CIERRA = PREG + 3.75; FIN = CIERRA + .50
N = int(round(FIN * FPS)); T = np.arange(N) / FPS


def suave(x): x = np.clip(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10)
def giro(x): x = np.clip(x, 0, 1); return suave(x ** .72)
def pista(ini, movs, f=giro):
    v = np.full(N, float(ini))
    for t0, d, b in movs: k = f((T - t0) / d); v = np.where(T >= t0, (1 - k) * v[min(N - 1, max(0, int(t0 * FPS)))] + k * b, v)
    return v
def ruido(frec, semilla, oct=2):
    r = np.random.default_rng(semilla); y = np.zeros(N)
    for o in range(oct): f = frec * 2 ** o; p = r.uniform(-1, 1, int(90 * f) + 4); x = T * f; i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u); y += (p[i] * (1 - u) + p[i + 1] * u) / 2 ** o
    return y / 1.5
sube = lambda t0, t1, a=.14, b=.40: np.clip((T - t0) / a, 0, 1) * (1 - np.clip((T - t1) / b, 0, 1))


# ================================================================ la mirada
CARR, PANT, ESP, RELOJ = (2.0, -7.5), (29.3, -24.4), (43.9, 4.3), (-.4, -21.5); LIN, COC, PER = pal(21, 'neas'), pal(21, 'coches') - .22, pal(21, 'personas')
M = [(S[3] - .40, .44, PANT, 30), (S[3] + .08, max(1.2, S[4] - S[3] - .3), (29.6, -23.4), 17.), (S[4] - .10, .42, (-3.0, -16.0), 47), (S[4] + .34, .9, (-3.3, -16.6), 40),
     (S[5] - .55, .50, (.8, -2.6), 45), (S[5] + .02, 1.1, (.2, -1.6), 36.5), (BOCA_T - .34, .75, (2.6, -1.8), 63), (S[6] + .30, 1.0, (7.0, -1.0), 58),
     (S[7] - .42, .48, ESP, 47),
     (S[18] + .02, .50, PANT, 32), (S[19] + .16, 1.1, PANT, 21), (S[20] + .4, 1.6, (29.3, -24.2), 18.6),
     (LIN - .22, .50, (29.0, -24.6), 16.5), (COC - .16, .50, (28.1, -23.9), 15.5), (PER - .24, .55, (29.6, -24.3), 15.5), (S[22] - .10, 1.0, (29.7, -24.6), 17.6), (S[23] - .1, 1.3, (30.0, -24.75), 15.4), (S[25] - .12, 1.2, (29.6, -24.6), 16.6),
     (S[26] - .32, .42, (-6.4, -21.5), 31), (S[26] + .14, .8, (-7.6, -21.5), 22.), (S[27] - .28, .40, ESP, 47),
     (E[27] + .10, .46, PANT, 26), (S[28] + .25, .8, (29.4, -24.4), 18.6), (S[29] - .10, 1.0, (30.0, -24.7), 15.4),
     (GIRA, 1.2, (29.3, -24.4), 18.8), (S[32] - .15, 1.2, (29.3, -24.3), 17.4), (DENTRO - .10, .80, (29.6, -24.45), 16.9), (E[33] + .25, .8, (29.25, -24.55), 18.2), (PREG + 1.12, 2.9, (29.25, -24.5), 17.0)]
guin = pista(8.0, [(a, d, x[0]) for a, d, x, _ in M]); cab = pista(-6.0, [(a, d, x[1]) for a, d, x, _ in M]); fov = np.exp(pista(math.log(66), [(a, d, math.log(z)) for a, d, _, z in M]))
alab = pista(0., [(S[2], .6, .8), (S[3] - .4, .4, 0.), (BOCA_T - .1, .5, -.8), (BOCA_T + .5, .9, 0.)])
portal = pista(1., [(S[3] - .42, .38, 0.), (S[7] - .22, .92, 1.), (S[18] - .02, .36, 0.), (S[27] - .10, .58, 1.), (E[27] + .10, .32, 0.)], suave)
plano = pista(.30, [(.25, 1.0, .42), (1.45, 1.7, .95)], suave); ENC = [(.02, -.015, 58.), (.045, -.215, 37.)]; KE = [(.22, .85, (.028, -.05, 51.)), (CLIC - .12, .62, (-.075, -.200, 37.)), (CLIC + .55, 1.3, (-.050, -.195, 40.)), (S[2] - .62, 1.05, (-.035, .215, 38.))]          # el broche · y al decir «vas solo», correa arriba hasta el reposacabezas: un relámpago, y nadie
enx, eny, enf = (pista(ENC[0][k], [(a, d, q[k]) for a, d, q in KE], suave) for k in range(3)); enx, eny = enx + .0035 * ruido(.45, 31), eny + .0045 * ruido(.4, 33)          # antes del túnel: el asiento y la correa que se cruza (como en el capítulo 1)
qu = (1 - .75 * portal) * np.clip(fov / 70, .15, 1); guin = guin + (.55 * ruido(.35, 1) + .10 * ruido(2.1, 2)) * qu; cab = cab + (.35 * np.sin(2 * np.pi * T / 3.1) + .30 * ruido(.5, 3) + .10 * ruido(2.6, 4)) * qu; alab = alab + .35 * ruido(.3, 5) * qu
# en el túnel, la mirada DENTRO del espejo: una cámara en (−.07, 0, 1.31) que gira; (guiñada, cabeceo, fov) hacia cada cosa
CE = np.array([-.07, 0., 1.31])
def hacia(p): d = np.asarray(p, float) - CE; d /= np.linalg.norm(d); return math.degrees(math.atan2(-d[0], -d[1])) % 360, math.degrees(math.asin(d[2]))          # de 0 a 360: todo lo del espejo queda hacia atrás (90–270) y así, al pasar de 170 a 183, la mirada no da la vuelta larga
GOTAS, ASI, VENT, HUE, LUNE, CHICO, CRUZA = (-.33, .82, .74), (-.37, .97, .93), (-.660, .80, 1.150), (-.690, .735, 1.185), (.03, 2.2, 1.205), (-.25, 1.1, 1.17), (-.36, .97, 1.03)          # CHICO: lo que se ve en el espejo aún pequeño. Con cada «nadie», la mirada se acerca: el reposacabezas y luego la correa
PIE1, PIE2 = max(E[15] + .06, S[16] - .34), pal(16, 'dos') - .02          # dos pies que no se ven se apoyan en el cristal empañado: uno en el silencio, el otro al decir «dos»
EM = [(S[8] - .10, .85, ASI, 50.), (S[9] - .05, 1.1, (-.375, .97, .97), 47.), (S[10] - .14, .62, (-.365, 1.00, 1.075), 33.), (S[11] - .12, 1.05, (-.375, .93, .85), 36.), (S[12] - .12, .55, (-.375, .94, .90), 31.), (E[12] - .12, .98, VENT, 41.), (S[14] - .05, 1.5, (-.675, .770, 1.170), 35.), (PIE1 + .03, .42, (-.690, .795, 1.185), 29.), (PIE2 - .38, .60, (-.690, .728, 1.183), 33.), (S[17] - .15, S[18] - .56 - S[17], (-.690, .735, 1.185), 28.), (S[18] - .58, .66, CRUZA, 41.), (S[18] + .4, .1, LUNE, 27.), (S[27], 1.6, LUNE, 21.)]
eg = pista(hacia(GOTAS)[0], [(a, d, hacia(p)[0]) for a, d, p, _ in EM]); ec = pista(hacia(GOTAS)[1], [(a, d, hacia(p)[1]) for a, d, p, _ in EM]); ef = np.exp(pista(math.log(42.), [(S[7] + .2, 1.2, math.log(37.))] + [(a, d, math.log(z)) for a, d, _, z in EM]))
for _p, _a in ((PIE1, .20), (PIE2, .15)): _d = np.clip(T - _p, 0, None); ec = ec + _a * np.exp(-_d / .13) * np.sin(2 * np.pi * 7.5 * _d); eg = eg + .6 * _a * np.exp(-_d / .16) * np.sin(2 * np.pi * 6.1 * _d)          # el golpe en el cristal se nota en el espejo
eg = eg + .30 * ruido(.33, 21) * np.clip(ef / 50, .3, 1); ec = ec + (.24 * np.sin(2 * np.pi * T / 3.3) + .20 * ruido(.45, 23)) * np.clip(ef / 50, .3, 1)

# ================================================================ el coche y el camino
vel = 16.1 + 8.9 * suave((T - ACEL) / max(1.2, S[5] - .05 - ACEL)); s = 60 + np.cumsum(vel) / FPS; en_s = lambda t: float(np.interp(t, T, s)); BOCA = round(en_s(BOCA_T) + .6, 3)
desvio = pista(-.72, [(S[3], 2.4, -.10)], suave) + .05 * ruido(.4, 7); rumbo = np.degrees(np.gradient(desvio, T)) / vel; CURVAS = [(0, 95, 1 / 240), (BOCA - 185, BOCA - 80, -1 / 190)]
SR = np.arange(0, 2000, 1.); kap = sum(k * np.clip((SR - a) / 14, 0, 1) * np.clip((b - SR) / 14, 0, 1) for a, b, k in CURVAS); kcoche = np.interp(s, SR, kap); volante = np.degrees(np.gradient(rumbo, T)) * .014 + kcoche * 720 + .5 * ruido(.8, 8); volante = np.convolve(np.pad(volante, 4, 'edge'), np.ones(9) / 9, 'valid')
bache = .09 * ruido(3.2, 9, 3); coche_cab = bache + .05 * ruido(1.1, 11) - .35 * np.gradient(vel, T) / 6; coche_alab = -np.degrees(np.arctan(vel ** 2 * kcoche / 9.8)) * .10 + .12 * ruido(1.4, 12)
# lámparas: las tres de la voz, y las demás a su aire (cada 1,3–1,6 s); el metro en que están sale de cuándo te pasan por al lado
r_ = np.random.default_rng(12); t_l = [L1, L2, L3, L3 + 1.36]; t_l += [t_l[-1] + 1.42]
while t_l[0] - 1.42 > BOCA_T + .42: t_l.insert(0, t_l[0] - 1.42 - .06 * (len(t_l) % 2))
while t_l[-1] < FIN + 14: t_l.append(t_l[-1] + 1.46 + float(r_.uniform(-.10, .14)))
s_l = [en_s(t) if t < T[-1] else s[-1] + (t - T[-1]) * vel[-1] for t in t_l]; LAMP = [[round(x - .5, 2), 1.] for x in s_l]
CRUCE = COC + .30                                            # el otro coche: pasa a tu lado (en la pantalla y, de verdad, su luz)
cruce = np.exp(-((T - CRUCE) / .16) ** 2)

# ================================================================ lo demás
DIB_T = pal(20, 'dibuja') - .14; dib, dib2 = pista(0., [(DIB_T, 1.9, 1.)], lambda x: np.clip(x, 0, 1)), pista(0., [(pal(20, 'alrededor') - .75, 1.5, 1.)], lambda x: np.clip(x, 0, 1))          # la pantalla dibuja: primero el suelo y las líneas, luego las paredes
cinta = np.interp(T, [0, .30, .62, CLIC], [.40, .52, .76, 1.0]); cinta[T >= CLIC] = 1.; PRESP, RESP0 = 2.25, CLIC + .22; _r = np.clip((T - RESP0) / PRESP, 0, None) % 1; resp = np.where(T > RESP0, np.where(_r < .42, suave(_r / .42), 1 - suave((_r - .42) / .46)), 0.)          # la correa respira: sube y baja como si hubiera un pecho debajo
verde = np.clip((T - CLIC - .12) / .06, 0, 1) * (1 - np.clip((T - S[3] + .45) / .3, 0, 1)); uno, cero = np.ones(N), np.zeros(N)
elige = np.clip((T - (S[3] - .50)) / .20, 0, 1) * (1 - np.clip((T - S[4] + .02) / .30, 0, 1)); op_b = elige * (1 - np.clip((T - S[3] - .55) / .25, 0, 1)); brillo = -np.clip((T - (S[3] + .06)) / .10, 0, 1)          # la A se enciende y la B se apaga
parp = np.interp(T, [0, .12, .24], [.60, .85, 1.]); parp = np.where(T > CIERRA, np.interp(T, CIERRA + np.array([0, .16, .24, .44]), [1, .42, .50, 0.]), parp); borroso = np.interp(T, [0, .16, CIERRA - .05, CIERRA + .35], [.12, 0., 0., .30])
foco = pista(0., [(S[6] - .12, .35, .55), (S[7] - .45, .3, 0.)], suave)          # al dejar de llover, la vista se va un momento al cristal
preg = np.clip((T - PREG + .06) / .30, 0, 1); pA = np.clip((T - PREG - .42) / .20, 0, 1); pB = np.clip((T - PREG - .84) / .20, 0, 1); _u = T - PREG - 1.45; _p = (CIERRA - PREG - 1.45) / 4; pbr = np.where((_u >= 0) & (T < CIERRA), np.where((_u % (2 * _p)) < _p, -1., 1.) * np.clip(np.minimum(_u % _p, _p - _u % _p) / .10, 0, 1), 0.)
# la pantalla que dibuja lo que hay alrededor
v_lin, v_coc, v_per = sube(LIN - .06, COC - .06), sube(COC - .04, PER - .04), sube(PER - .06, S[23] + .5); orb = suave((T - GIRA) / DGIRA); den = np.clip((T - DENTRO) / .22, 0, 1); casi = np.clip((T - S[32] + .1) / .5, 0, 1); cerca = pista(0., [(S[22] - .1, 2.6, 1.), (S[28] - .3, .4, .4), (S[28] + .1, 1.6, 1.15)], suave)
ve_on = ((T >= S[4] - .21) & (T < PREG + .35) & (portal < .97)); fuera = (portal < .985) & (T < FIN) & ~((np.abs(guin - 29.3) < 3.2) & (fov < 25)); en_tunel = T >= BOCA_T; luneta = (portal > .02) & (T > S[27] - .5) & (T < S[28] + .3) | ((portal > .02) & (T >= S[7] - .6) & (T < S[18] + .6))
# gotas que caen de la nada, a la altura del pelo de alguien que no está: (cuándo se suelta, de qué punto)
_tg = [S[7] + .42, pal(7, 'dentro') + .36, S[8] - .30, S[8] + .34, S[8] + .86, S[9] - .10, S[9] + .74, S[10] + .10, S[11] - .22, S[11] + .46, S[12] - .05, S[12] + .40]; GOTA = [[round(float(t), 3), i] for t, i in zip(sorted(_tg), [0, 1, 0, 2, 1, 3, 0, 1, 2, 0, 3, 1])]; TCAE = .335
F = lambda t: int(round(t * FPS))
ELLA_BOCA = dict(s=BOCA - 2.2, u=-4.15, luz=.75, ve=.86, pasos=[[0, F(S[5] - .60), F(S[5] + .12)]])                    # junto a la boca, mientras los ojos vuelven a la carretera; pasa la limpia y ya no está
g0 = F(E[12] + .10); g1 = F(S[18] - .50); ELLA_ESP = [['r_a', g0, g0 + 5, g0 + 10, g0 + 17, .80, 1.], ['r_d', g1, g1 + 4, g1 + 12, g1 + 17, .85, .60]]          # a oscuras, entre la segunda y la tercera · al apartar la vista de las huellas: la mirada cruza por delante de ella y, al llegar, ya no está

if __name__ == '__main__':
    d = dict(fps=FPS, n=N, T0=T0, fin=FIN, corte=FIN, clic=CLIC, pie1=round(PIE1, 3), pie2=round(PIE2, 3), dib_t=round(DIB_T, 3), resp0=round(RESP0, 3), presp=PRESP, calla=0., S=S, E=E, curvas=CURVAS, pit0=0., rayos=[round(S[2] + .24, 3)], giro=0., preg_t=PREG, cierra=CIERRA, acel=ACEL, t_boca=BOCA_T, t_para=PARA, boca=BOCA, t_lamp=[round(t, 3) for t in t_l], lamparas=LAMP, l1=L1, l2=L2, l3=L3, gira=GIRA, dgira=DGIRA, dentro_t=DENTRO, lin_t=LIN, coc_t=COC, per_t=PER, cruce_t=CRUCE,
             ella_boca=ELLA_BOCA, gotas=GOTA, tcae=TCAE, chico=hacia(CHICO), ella_esp=ELLA_ESP, frases=[dict(text=l['text'], start=l['start'] + T0, end=l['end'] + T0, words=[dict(w=w.get('w', w.get('word')), start=w['start'] + T0, end=w['end'] + T0) for w in l['words']]) for l in _L],
             **{k: [round(float(x), 5) for x in v] for k, v in dict(guin=guin, cab=cab, fov=fov, alab=alab, portal=portal, plano=plano, s=s, desvio=desvio, rumbo=rumbo, volante=volante, coche_cab=coche_cab, coche_alab=coche_alab, banda=cero, pulso=cero, rojo=cero, verde=verde, radio=uno * 6, aviso=uno * 8, barras=cero, hund=uno, resp=resp, cinta=cinta, parp=parp, borroso=borroso, foco=foco,
                enx=enx, eny=eny, enf=enf, preg=elige, op_a=elige, op_b=op_b, brillo=brillo, vel=vel * 3.6, amb=cero, fuera=fuera, eg=eg, ec=ec, ef=ef, preg2=preg, pa=pA, pb=pB, pbr=pbr, v_lin=v_lin, v_coc=v_coc, v_per=v_per, orb=orb, den=den, casi=casi, cerca=cerca, ve_on=ve_on, luneta=luneta, tunel=en_tunel, cruce=cruce, dib=dib, dib2=dib2).items()})
    os.makedirs(os.path.join(RAIZ, 'out'), exist_ok=True); json.dump(d, open(os.path.join(RAIZ, 'out', os.environ.get('LINEA', 'linea2A.json')), 'w'))
    print(f'{FIN:.2f} s, {N} fotogramas · carretera en {int(fuera.sum())} · luneta en {int(luneta.sum())} · pantalla en {int(ve_on.sum())}'); print(f'clic {CLIC:.2f} pisas {ACEL:.2f} boca {BOCA_T:.2f} (s {BOCA:.0f}) limpias paran {PARA:.2f} lámparas {L1:.2f} {L2:.2f} {L3:.2f} gira {GIRA:.2f}+{DGIRA:.2f} dentro {DENTRO:.2f} pregunta {PREG:.2f} cierra {CIERRA:.2f}')
    for k in range(1, len(S)): i = int((S[k] + E[k]) / 2 * FPS); print(f'{k:2d} {S[k]:5.2f}–{E[k]:5.2f}  g {guin[i]:6.1f} c {cab[i]:6.1f} f {fov[i]:5.1f} p {portal[i]:.2f} v {vel[i] * 3.6:3.0f}  {_L[k - 1]["text"]}')
