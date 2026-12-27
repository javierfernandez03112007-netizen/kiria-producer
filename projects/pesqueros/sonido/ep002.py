"""/opt/vis/bin/python sonido/ep002.py <salida.wav> --musica musica.wav [--capas] : voz de Javi + música + efectos del episodio 002, cada golpe en el instante de la imagen (web/ep002_golpes.mjs). −15 LUFS.
Los efectos son del mar hechos con números (orquesta.py, ep001.py y aquí) o de la biblioteca del canal (projects/*/assets/sfx). Si aún no hay voz (voz/ep002.mp3), sale la mezcla sin ella."""
import sys
import ep001 as uno
from ep001 import *
from partitura import instantes
I = instantes('002'); C, Q, FIN = I['C'], I['Q'], I['FIN']; N = int(FIN * SR); E = uno.E = np.zeros((N, 2)); EP = '002'; uno.N = N   # «bib» y «pon» escriben en E


def spray(dur, sem, g=1., p=0.):
    n, t = rr(dur); x = filtra(R(sem).normal(0, 1, n), 'high', 4200) * np.clip(t / .015, 0, 1) * np.clip((dur - t) / .03, 0, 1) * (1 + .25 * np.sin(2 * np.pi * 9 * t)); return est(x * g * .30, p)
def bolita(g=1., p=0.):
    """la bolita del bote de pintura"""
    y = np.zeros((int(.34 * SR), 2))
    for i, d in enumerate((0, .085, .17)): n, t = rr(.05); pon(y, est((np.sin(2 * np.pi * (2300 + 260 * i) * t) + .5 * np.sin(2 * np.pi * 4100 * t)) * np.exp(-t * 130) * g * .5, p), d)
    return y
def sonar(f=1180, g=1., p=0.):
    n, t = rr(1.5); a = np.sin(2 * np.pi * f * t) * np.exp(-t * 4.2) * np.clip(t / .004, 0, 1); y = est(a * g * .4, p); pon(y, est(a[:int(1.1 * SR)] * g * .14, -p), .33); return y
def crujido(sem=21, g=1.):
    """madera que se parte"""
    r = R(sem); y = np.zeros((int(.5 * SR), 2))
    for _ in range(16):
        n, t = rr(.04); pon(y, est(filtra(r.normal(0, 1, n), 'band', (500, 5200)) * np.exp(-t * r.uniform(90, 220)), r.uniform(-.5, .5)), r.uniform(0, .26) ** 1.3, r.uniform(.4, 1.1) * g)
    pon(y, golpe(120, .25, .8 * g, 1.3), 0); return y
def bocado(g=1.):
    """los dientes se cierran: aire, clac y eco de cueva"""
    y = np.zeros((int(.7 * SR), 2)); pon(y, alreves(ola(.24, 31, 1.2)), 0, .7 * g); pon(y, golpe(92, .4, 1.1 * g, 1.8), .20); pon(y, yunque(1250, .22 * g), .20); pon(y, yunque(1430, .16 * g), .225); return y
def rugido(dur, g=1., f=72, sem=33):
    n, t = rr(dur); fr = f * (1 + .5 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2); s_ = 2 * ((np.cumsum(fr) / SR) % 1) - 1; am = .5 + .5 * np.sin(2 * np.pi * 31 * t + 3 * np.sin(2 * np.pi * 3.1 * t)); r_ = filtra(R(sem).normal(0, 1, n), 'band', (120, 1500)); return est((filtra(s_ * am, 'low', 900) * 1.2 + r_ * am * .9) * np.clip(t / .06, 0, 1) * np.clip((dur - t) / (dur * .5), 0, 1) ** 1.3 * g)
def motor(dur, f0, f1, g=1., p=0.):
    """fueraborda pequeño: explosiones a ritmo, con aire y algo de agua"""
    n, t = rr(dur); f = f0 + (f1 - f0) * np.clip(t / (dur * .5), 0, 1); fa = np.cumsum(f) / SR; s_ = (2 * (fa % 1) - 1) + .6 * (2 * ((fa * .5 + .2) % 1) - 1); x = filtra(s_, 'band', (90, 1500)) * (1 + .18 * np.sin(2 * np.pi * 13 * t)) + filtra(R(6).normal(0, 1, n), 'band', (700, 3800)) * .35; return est(x * np.clip(t / .08, 0, 1) * np.clip((dur - t) / .18, 0, 1) * g * .5, p)
def ventolera(dur, g=1., sem=50): n, t = rr(dur); x = R(sem).normal(0, 1, (n, 2)); f = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4; return (filtra(x, 'band', (250, 1200)) + filtra(x, 'band', (1200, 5200)) * .5) * f[:, None] * g


def efectos():
    e = lambda x, t, g=1.: pon(E, x, t, g); q = Q
    # 0 · los siete barcos saltan y caen
    e(rugido(.75, 1., 84), .02, .36); e(ola(1.5, 11, 1.1), .0, .75); e(gaviota(3, 3, 1., .5), .62, .18)
    for t, g, s_ in ((.46, .55, 2), (.60, .45, 3), (.74, .85, 4), (.86, .45, 5), (.98, .5, 6), (1.10, .4, 7), (1.32, .55, 8)): e(chof(.8, s_), t, g * .75)
    e(sirena(.35, 130.8), .50, .22)
    # pasos entre planos
    for i, k in enumerate(('cartel', 'grada', 'nacen', 'salada', 'seismares', 'tiburon', 'octavo', 'final')): e(ola(.62, 30 + i, 1.25), C[k] - .24, 1.0)
    for k in ('puerto', 'titanic'): e(bocado(), C[k] - .20, .95)
    e(tono(320, 1150, .26, 1., 1.2), C['likes'] - .10, .13); e(ola(.4, 73, 1.), C['likes'] - .12, .35); e(trueno(71, 1.2), C['thor'] - .10, .70); e(magia(1., 4, .5), C['sunny'] - .08, .55); e(tono(300, 1250, .32, 1., 1.2), C['sunny'] - .10, .12); e(vapor(.7, 1., 9), C['mareastrum'] - .22, .55); e(ola(.7, 75, .5), C['niebla'] - .24, .85)
    # 1 · MAR VACÍO: mar en calma, algo se acerca… ¡ñam!
    a, T = C['cartel'], q['cartel']['vacio'] + .02; e(ola(1.6, 41, .5), a + .1, .30); e(gaviota(9, 2, .82), a + .30, .30); e(viento(1.6, 26, 1., (260, 760)), a + .1, .30); e(alreves(ola(.7, 42, .9)), T - .72, .55); e(chof(1.2, 43), T - .28, .75); e(bocado(), T - .20, .9); e(crujido(), T + .02, .55); e(gaviota(12, 3, 1.25, .3), T + .14, .38); e(rugido(.4, 1., 60), T + .10, .22)
    # 2 · el puerto
    a, L = C['puerto'], q['puerto']['llegado']; e(sirena(.5, 98), a + .22, .34); e(gentio(1.5, 5), a + .35, .85); e(sirena(.35, 164.8), a + .75, .26); [bib('lanzamiento/estallido' if i % 2 == 0 else 'tapas/etiqueta', L - .05 + i * .10, .24, 1.1 + i * .1, -.6 + i * .4) for i in range(4)]; e(gentio(1., 7), L, .8)
    # 3 · 47 y 5
    for i, t in enumerate(I['LLEGA'][:47]): e(burbuja(330 * 2 ** (i / 17), .05, R(i).uniform(-.7, .7)), t - .02, .24); (i % 4 == 0) and e(golpe(150 + 3 * i, .09, 1., 1.), t, .16)
    for i, t in enumerate(I['LLEGA'][47:]): e(golpe(120 + 14 * i, .16, 1., 1.2), t, .34); bib('economia/pop', t, .20, 1 + i * .08)
    g = q['grada']; e(alreves(ola(.5, 44, 1.)), g['n52'] - .46, .45); e(golpe(56, .7, 1., .8), g['n52'] - .02, .75); e(magia(1., 14, .7), g['n52'], .7); e(gentio(1.5, 15), g['hab'] - .1, 1.15); bib('lanzamiento/estallido', g['n52'], .28, 1.05)
    # 4 · diez al agua, cinco barcos fuera
    for i, t in enumerate(I['BRINCO']): e(tono(300 + 34 * i, 760 + 60 * i, .13, 1., 1.3, -.5 + i * .1), t, .09); e(chof(.35, 80 + i), t + .70, .20)
    for i, t in enumerate(I['NACE']): e(chof(1.1, 45 + i), t, .95 if i in (0, 4) else .62); e(sirena(.28, 110 * 2 ** ([0, 5, 7, 9, 12][i] / 12)), t + .10, .34); e(alreves(ola(.4, 60 + i, .8)), t - .38, .40)
    e(gentio(1.1, 5), I['NACE'][0] + .15, .6)
    # 5 · corazones, faro, dos barcos
    for i, t in enumerate(I['LATE'][::3]): e(burbuja(520 * 2 ** (i / 26), .045, R(i).uniform(-.7, .7)), t, .20)
    T = q['likes']['dos'] - .10; e(alreves(ola(.6, 3, .9)), T - .56, .4); bib('gafas/rayo', T - .03, .30); e(magia(1., 14, .9), T, 1.); e(golpe(52, .7, 1., .2), T, .55); e(sirena(.55, 82.4), T + .30, .60); e(sirena(.24, 196), T + .92, .36); e(ola(1.6, 74, .7), T + .3, .6); e(golpe(70, .3, 1., 1.), T + .62, .3); e(golpe(84, .3, 1., 1.), q['likes']['siete'] - .06, .4); e(gentio(.9, 17), q['likes']['siete'], .6)
    # 6 · Thor
    a, b = C['thor'], C['sunny']; g = q['thor']; TO, TR = g['olas'] + .10, g['trueno'] + .02; e(lluvia(b - a + .1), a, .20); e(viento(b - a, 61, 1., (240, 800)), a, .32); e(sirena(.55, 73.4), g['thor'] - .05, .42); e(yunque(520, 1.), g['thor'], .34); e(trueno(52, 1.2), g['thor'] + .9, .28); e(alreves(ola(1.1, 62, .7)), TO - 1.05, .75); e(chof(1.4, 63), TO - .06, 1.0); e(ventolera(1.0), TO + .1, .45); bib('gafas/rayo', TR - .03, .40, .9); e(trueno(53, 1.9), TR, 1.25); e(yunque(410, 1.), TR, .65); e(golpe(44, .8, 1., .8), TR, .7)
    # 7 · Thousand Sunny
    g = q['sunny']; e(ola(1.3, 64, .9), C['sunny'] + .15, .7); e(magia(1., 4, .9), g['nombre'], .8); e(gaviota(31, 3, 1., -.4), g['nombre'] + .4, .26); e(gentio(.8, 19), g['alegre'], .45)
    for t, p in ((g['alegre'] - .30, -.5), (g['alegre'] - .05, .5), (g['busca'] - .05, -.6), (g['busca'] + .30, .6)): e(delfin(1., p), t + .15, .22); e(chof(.5, 41), t + .82, .20)
    e(brillo(.5, 9), g['busca'] + .25, .6); e(campana(1568, .9), g['busca'] + .35, .12)
    # 8 · Agua Salada
    g = q['salada']; a = C['salada']; e(ola(1.8, 65, .8), a + .2, .45); e(gaviota(33, 2, 1.12, .6), a + .5, .22); e(sirena(.22, 196), g['nombre'] - .1, .26); e(ola(1.7, 66, .8), g['nombre'] + .3, .40)
    for t, p in ((g['rumbo'] + .15, .3), (g['rumbo'] + .45, .7), (g['paraiso'] + .1, -.3)): e(delfin(1., p), t + .1, .24); e(chof(.5, 41), t + .85, .18)
    e(trueno(54, 1.3), g['rumbo'] + .8, .10)
    # 9 · Seis Mares
    g = q['seismares']; a, b = C['seismares'], C['tiburon']; T = g['cubierto'] - .05; n_, t_ = rr(b - a); e(est(filtra(R(67).normal(0, 1, n_), 'low', 260) * np.clip(t_ / .1, 0, 1) * np.clip((b - a - t_) / .15, 0, 1) * .8), a, .55)
    for i in range(26): e(burbuja(R(i).uniform(260, 900), R(i + 5).uniform(.05, .11), R(i + 9).uniform(-.8, .8)), a + .1 + i * (b - a - .3) / 26 + R(i + 40).uniform(0, .08), .22)
    for t in (a + .35, a + 1.6): e(sonar(1180, 1., -.3), t, .42)
    e(bolita(1., -.2), T - .42, .5)
    for i in range(4): e(spray(.26, 90 + i, 1., -.6 + i * .4), T + i * .27, .75)
    e(bolita(1., .3), T + .62, .3); e(magia(1., 24, .5), T + .9, .5)
    # 10 · el Tiburón
    g = q['tiburon']; a = C['tiburon']; TG, TM = g['guerra'] - .12, g['tib']; e(chof(.5, 68), a + .05, .28); e(ola(1.5, 69, .6), a + .1, .38); e(tono(900, 1700, .16, 1., 1.), g['acerca'] + .42, .12); e(gaviota(35, 2, 1.3, -.4), g['acerca'] + .5, .24); e(alreves(ola(.8, 70, 1.)), TG - .78, .75); e(chof(1.5, 71), TG, 1.1); e(rugido(1.0, 1., 64), TG + .05, .62); e(sirena(.3, 110), TG + .55, .22); e(sirena(.3, 110), TG + .95, .18)
    for i in range(3): e(golpe(170, .10, 1., 1.6), TG + .35 + i * .22, .30)
    e(rugido(.6, 1., 78), TM - .15, .7); e(trago(), TM + .52, .45)
    # 11 · el Titanic
    g = q['titanic']; TS, TC = g['sirena'] - .04, g['es'] - .10; e(viento(1.2, 16, 1., (500, 1300)), C['titanic'] + .1, .24); e(sirena(1.05, 65.4), TS, 1.15); e(sirena(1.05, 98), TS, .55); e(vapor(1.2, 1., 9, .2), TS, .40); e(sirena(.55, 65.4), TC + .28, .50); e(ola(1.4, 72, .8), TC, .7); [e(tono(700 + 120 * i, 1300 + 90 * i, .09, 1., 1.2, .3), TC + .30 + i * .13, .16) for i in range(4)]; [e(chof(.3, 85 + i), TC + .42 + i * .2, .22) for i in range(4)]
    # 12 · Mareastrum
    g = q['mareastrum']; a = C['mareastrum']; TN, TP, TV = g['nombre'] + .10, g['pequeno'] - .15, g['valiente']; e(sirena(.35, 65.4), a + .05, .35); e(motor(.75, 60, 105), TN - .72, .42); e(ventolera(.7, 1., 51), TN - .60, .35); e(chof(1.2, 73), TN + .04, .9); e(motor(1.1, 70, 52), TN + .35, .20); e(magia(1., 34, .4), g['voraz'], .4); e(tono(500, 900, .12, 1.), TP + .1, .10); e(ola(2.0, 74, .9), TP + .1, 1.0); e(motor(1.0, 64, 118), TV - .55, .45); e(chof(1., 75), TV + .10, .6); e(gentio(1., 21), TV + .12, .75)
    # 13 · la Niebla
    g = q['niebla']; a = C['niebla']; ND, TI, TM = g['dos'], g['ig'] + .10, g['mas'] - .30; e(gru(1.4), a + .15, .5); e(viento(TI - a, 36, 1., (140, 420)), a + .1, .5)
    for i, t in enumerate(I['TIK'][::3]): e(burbuja(600 - i * 13, .05, R(i + 40).uniform(-.8, .8)), t, .17)
    e(rugido(1.2, 1., 48, 34), g['niebla'], .55); e(alreves(ola(1.1, 76, .9)), ND - 1.05, .8); bib('robo_banco/vuelve', ND - .5, .28, .8); e(trago(), ND - .02, .62); e(trago(.8), ND + .20, .45); e(golpe(46, .6, 1., .3), ND + .1, .45)
    for i, t in enumerate(I['INS'][::2]): e(burbuja(460 * 2 ** (i / 18), .05, R(i + 60).uniform(-.8, .8)), t, .26)
    e(ventolera(1.2, 1., 52), TM - .9, .55); e(soplo(), TM - .5, .35); e(silba(1250, 560, .30), TM - .30, .14); e(silba(1450, 640, .30), TM - .04, .14); e(chof(.9, 77), TM, .75); e(chof(.9, 78), TM + .24, .75); e(sirena(.3, 146.8), TM + .10, .30); e(sirena(.3, 196), TM + .34, .30); e(gentio(1., 23), TM + .10, .85)
    # 14 · faltan ocho
    for i, t in enumerate(I['SUBEN']): e(golpe(84 + 6 * i, .2, 1., 1.), t, .30); e(burbuja(440 * 2 ** (i / 8), .05, -.4 + i * .1), t - .02, .18)
    T = q['octavo']['nace']; e(magia(1., 14, .8), T, .95); e(chof(.8, 79), T + .42, .4); e(sirena(.4, 130.8), T + .05, .42); e(gentio(1.1, 25), T + .05, .9); bib('lanzamiento/estallido', T, .30, 1.1); e(golpe(74, .5, 1., 1.6), T + .42, .5)
    # 15 · ¿cuál es tu barco favorito?
    g = q['final']; [(e(burbuja(420 * 2 ** (i / 6), .07, -.6 + i * .2), t, .34), bib('economia/pop', t, .14, 1 + i * .06)) for i, t in enumerate(I['SALE'])]; e(gaviota(31, 3, 1., .4), g['fav'] - .4, .18); bib('magisterio/whoosh', g['com'] - .08, .28, 1.15)
    for i in range(12): e(tecla(100 + i, 1.), g['com'] - .04 + i * .042, .30)
    e(golpe(110, .25, 1., 1.2), g['com'] + .46, .30); e(tono(620, 990, .10), g['com'] + .46, .10); bib('magisterio/whoosh', g['sig'] - .08, .20, 1.3); bib('avion/giro', g['sig'] + .24, .34, 1.15); e(magia(1., 34, .5), g['sig'] + .28, .7); e(tono(700, 1250, .09), g['sig'] + .26, .10); e(gentio(.8, 27), g['sig'] + .3, .5)
    T = g['sube']; h = FIN - T; e(alreves(ola(h + .3, 81, 1.)), T - .3, 1.1); e(ventolera(h, 1., 53), T, .6); e(sirena(.5, 98), T + .05, .35); e(tono(180, 900, h, 1., 1.7), T, .10); e(rugido(.5, 1., 84), FIN - .45, .30)
    return filtra(sala(E, 1.2, .10, 8), 'high', 30)


def palabras(antes=.05, tras=.10):
    o = np.zeros(N)
    for p in json.load(open(os.path.join(AQ, '..', 'voz', f'ep{EP}_tiempos.json')))['palabras']: o[int(max(0, p['a'] - antes) * SR):int((p['b'] + tras) * SR)] = 1
    w = np.hanning(int(.09 * SR)); return np.clip(fftconvolve(o, w / w.sum(), 'same'), 0, 1)


# cuánto pesa la música en cada toma (dB)
ARCO = dict(salto=3.5, cartel=3, puerto=2, grada=1.5, nacen=1.5, likes=4, thor=2, sunny=2, salada=2, seismares=3.5, tiburon=2.5, titanic=3, mareastrum=2, niebla=2, octavo=2, final=2.5)
if __name__ == '__main__':
    M = lee(sys.argv[sys.argv.index('--musica') + 1]); z = np.zeros((N, 2)); k = min(N, len(M)); z[:k] = M[:k]; M = z; t = np.arange(N) / SR; P = []
    for k in C: P += [(C[k] + .12, ARCO[k])] + ([(list(C.values())[list(C).index(k) + 1] - .12, ARCO[k])] if k != 'final' else [(FIN, 4)])
    M *= (10 ** (np.interp(t, *zip(*P)) / 20))[:, None]; F = efectos(); voz = os.path.join(AQ, '..', 'voz', f'ep{EP}.mp3'); V = np.zeros((N, 2)); h = palabras()[:, None]
    if os.path.exists(voz): v = lee(voz); V[:min(N, len(v))] = v[:N]; V = nivela(V * 10 ** ((-16 - nivel(V)[0]) / 20)); V *= 10 ** ((-16 - nivel(V)[0]) / 20)
    else: print('AVISO: todavía sin voz')
    M *= 10 ** ((-17.5 - nivel(M)[0]) / 20); F *= 10 ** ((-19.5 - nivel(F)[0]) / 20); med = filtra(M, 'band', (900, 4800), 1); M = (M - med * h * .55) * 10 ** (-9.0 * h / 20); F = F * 10 ** (-8.0 * h / 20); y = V * 1.04 + M + F
    for _ in range(3): y = limita(y * 10 ** ((-15 - nivel(y)[0]) / 20), .84)
    y[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))[:, None]; guarda(sys.argv[1], y); print('LUFS y pico', nivel(y), 'dura', round(len(y) / SR, 2))
    if '--capas' in sys.argv:
        for k, x in (('v', V), ('m', M), ('f', F)): guarda(sys.argv[1][:-4] + f'_{k}.wav', limita(x, .9))
