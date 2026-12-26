"""/opt/vis/bin/python sonido/ep001.py <salida.wav> [--musica musica.wav] : voz de Javi + música + efectos del episodio 001, cada golpe en el instante de la imagen. −15 LUFS.
Los efectos son del mar hechos con números (orquesta.py y aquí) o de la biblioteca del canal (projects/*/assets/sfx)."""
import json, os, subprocess, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from orquesta import *
from ep001_musica import SALTO, HUECO, MARES, FIN
AQ = os.path.dirname(os.path.abspath(__file__)); BIB = os.path.join(AQ, '..', '..'); R = np.random.default_rng
LATIDO = [26.98 + i * .0335 for i in range(38)]; TIKTOK = [30.15 + i * .046 for i in range(40)]; N = int(FIN * SR); E = np.zeros((N, 2))


def lee(ruta):
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).astype(float); return a


CAJON = {}
def bib(k, t, g=1., v=1., p=0., corta=None, fin=.08):
    """efecto de la biblioteca «video/nombre»; v = velocidad (más agudo), p = lado, corta = segundos"""
    if k not in CAJON:
        a, b = k.split('/'); x = lee(f'{BIB}/{a}/assets/sfx/{b}.mp3'); m = np.abs(x).max(); i = np.argmax(np.abs(x).max(1) > m * .06); CAJON[k] = x[max(0, i - 48):] / m
    x = CAJON[k]
    if v != 1: q = np.arange(0, len(x) - 1, v); x = np.stack([np.interp(q, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    if corta: x = x[:int(corta * SR)].copy(); m = min(len(x), int(fin * SR)); x[-m:] *= np.linspace(1, 0, m)[:, None]
    pon(E, x * np.array([1 - max(0, p) * .6, 1 + min(0, p) * .6]), t, g)


def rr(dur): n = int(dur * SR); return n, np.arange(n) / SR
def tono(f0, f1, dur, g=1., curva=1., p=0.):
    n, t = rr(dur); f = f0 * (f1 / f0) ** ((t / dur) ** curva); return est(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(t / .008, 0, 1) * np.clip((dur - t) / .03, 0, 1) * g, p)
def silba(f0, f1, dur, g=1.):
    """silbato de émbolo: algo cae"""
    n, t = rr(dur); f = f0 * (f1 / f0) ** (t / dur) * (1 + .008 * np.sin(2 * np.pi * 7 * t)); a = np.sin(2 * np.pi * np.cumsum(f) / SR) + .18 * np.sin(4 * np.pi * np.cumsum(f) / SR); r = filtra(R(3).normal(0, 1, n), 'band', (900, 4000)) * .10; return est((a + r) * np.clip(t / .02, 0, 1) * np.clip((dur - t) / .04, 0, 1) * g)
def trueno(sem, dur=1.5, g=1.):
    n, t = rr(dur); r = R(sem); x = r.normal(0, 1, (n, 2)); y = filtra(x, 'band', (1200, 9000)) * (np.exp(-t * 26) * (1 + .9 * np.sign(np.sin(2 * np.pi * 31 * t + sem))))[:, None] * .9; am = np.interp(t, np.linspace(0, dur, 24), r.uniform(.25, 1, 24)) * np.exp(-t * 2.4); y += filtra(x, 'low', 170) * am[:, None] * 5.5 + filtra(x, 'band', (170, 700)) * (am * np.exp(-t * 2))[:, None] * 1.5; return y * g
def lluvia(dur, sem=5, g=1.):
    n, t = rr(dur); x = R(sem).normal(0, 1, (n, 2)); return (filtra(x, 'band', (2500, 11000)) * .5 + filtra(x, 'band', (500, 2500)) * .35) * (np.clip(t / .12, 0, 1) * np.clip((dur - t) / .15, 0, 1))[:, None] * g
def viento(dur, sem=6, g=1., f=(300, 900)):
    n, t = rr(dur); x = R(sem).normal(0, 1, (n, 2)); a = filtra(x, 'band', f, 1); b = filtra(x, 'band', (f[1], f[1] * 1.35), 2); m = .5 + .5 * np.sin(2 * np.pi * .55 * t + sem); return (a * .6 + b * m[:, None] * 1.6) * (np.sin(np.pi * np.clip(t / dur, 0, 1)) ** .7)[:, None] * g
def campana(f=880, dur=1.6, g=1., p=0.):
    n, t = rr(dur); return est(sum(a * np.sin(2 * np.pi * f * q * t) * np.exp(-t * d) for q, a, d in ((1, 1, 2.4), (2.0, .6, 3.2), (2.76, .5, 4), (5.4, .3, 7), (8.9, .16, 12), (.5, .25, 2))) * np.clip(t / .002, 0, 1) * g * .4, p)
def yunque(f=640, g=1., p=0.):
    n, t = rr(.7); return est((sum(a * np.sin(2 * np.pi * f * q * t) * np.exp(-t * d) for q, a, d in ((1, .8, 9), (2.41, .8, 11), (3.87, .6, 14), (6.13, .5, 18), (9.2, .35, 26))) + filtra(R(8).normal(0, 1, n), 'high', 3000) * np.exp(-t * 90) * .8) * g * .35, p)
def vapor(dur=.7, g=1., sem=9, p=0.):
    n, t = rr(dur); return est(filtra(R(sem).normal(0, 1, n), 'high', 3200) * np.clip(t / .02, 0, 1) * np.exp(-t * 3.2 / dur) * g * .5, p)
def hoja(sem, g=1., p=0.):
    """pasa una hoja grande"""
    n, t = rr(.24); r = R(sem); f = np.clip(t / .13, 0, 1) ** 2 * np.clip((.24 - t) / .10, 0, 1); x = filtra(r.normal(0, 1, n), 'band', (900, 7500)) * f * (1 + .7 * np.sin(2 * np.pi * (28 + 60 * t) * t)); y = est(x * g * .55, p); pon(y, est(filtra(r.normal(0, 1, 2400), 'band', (300, 3000)) * np.exp(-np.arange(2400) / 380) * g * .9, p), .135); return y
def golpe(f=62, dur=.5, g=1., clac=1.):
    """golpe grave con cuerpo (sello, tablón, salto)"""
    n, t = rr(dur); x = np.sin(2 * np.pi * np.cumsum(f * (1 + 2.4 * np.exp(-t * 32))) / SR) * np.exp(-t * 9) * 1.2; x += filtra(R(11).normal(0, 1, n), 'band', (250, 2600)) * np.exp(-t * 48) * .9 * clac; return est(x * g)
def gru(dur, f=58, g=1., sem=12):
    """ronquido de la Niebla"""
    n, t = rr(dur); fr = f * (1 + .10 * np.sin(2 * np.pi * 1.1 * t)); s_ = 2 * ((np.cumsum(fr) / SR) % 1) - 1; am = .55 + .45 * np.sin(2 * np.pi * 23 * t + 2 * np.sin(2 * np.pi * 2.3 * t)); x = filtra(s_ * am, 'low', 420) + filtra(R(sem).normal(0, 1, n), 'band', (90, 420)) * am * .6; return est(x * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** .6 * g)
def trago(g=1.):
    """¡glup!"""
    y = np.zeros((int(.5 * SR), 2)); pon(y, tono(210, 520, .10, 1., 2.), 0); pon(y, tono(620, 170, .16, 1.1, .7), .12); pon(y, golpe(70, .3, .7, .1), .13); return y * g
def soplo(g=1.):
    n, t = rr(.38); return est(filtra(R(14).normal(0, 1, n), 'band', (400, 3800)) * np.clip(t / .03, 0, 1) * np.exp(-t * 11) * g)
def gentio(dur, sem, g=1.):
    """¡eeeeh! de mucha gente: vocales con formantes, cada garganta a su altura"""
    n, t = rr(dur); r = R(sem); y = np.zeros((n, 2))
    for i in range(16):
        f0 = r.uniform(170, 420); d = r.uniform(0, .10); f = f0 * (1 + .22 * np.sin(np.pi * np.clip((t - d) / dur, 0, 1) ** .7)) * (1 + .012 * np.sin(2 * np.pi * r.uniform(4, 7) * t)); s_ = 2 * ((np.cumsum(f) / SR + r.uniform()) % 1) - 1; k = r.uniform(.9, 1.15); v = filtra(s_, 'band', (430 * k, 720 * k)) + .8 * filtra(s_, 'band', (1650 * k, 2350 * k)) + .25 * filtra(s_, 'band', (2600 * k, 3300 * k)); y += est(v * np.clip((t - d) / .07, 0, 1) * np.clip((dur - t) / (dur * .55), 0, 1) ** 1.2, r.uniform(-.8, .8)) * .10
    return y * g
def foca(g=1., p=0., v=1.):
    y = np.zeros((int(.62 * SR), 2))
    for d in (0, .27):
        n, t = rr(.20); f = 330 * v * (1 + .25 * np.sin(np.pi * t / .2)); s_ = 2 * ((np.cumsum(f) / SR) % 1) - 1; pon(y, est(filtra(s_ * (.6 + .4 * np.sign(np.sin(2 * np.pi * 47 * t))), 'band', (380, 2100)) * np.sin(np.pi * t / .2) ** .5 * g, p), d)
    return y
def delfin(g=1., p=0.):
    y = np.zeros((int(.5 * SR), 2)); [pon(y, tono(2300 + 300 * i, 4300 - 200 * i, .07, .5 * g, 1.4, p), i * .085) for i in range(4)]; return y
def magia(g=1., sem=4, d=.8): return brillo(d, sem) * g
def tecla(sem, g=1.):
    n, t = rr(.05); return est((filtra(R(sem).normal(0, 1, n), 'band', (1500, 7000)) * np.exp(-t * 160) + .4 * np.sin(2 * np.pi * (900 + 40 * (sem % 5)) * t) * np.exp(-t * 120)) * g)
def alreves(x): return x[::-1].copy()


def efectos():
    e = lambda x, t, g=1.: pon(E, x, t, g)
    # la gota y el pueblo que se pinta
    e(silba(1500, 520, .35), .0, .20); e(tono(420, 1250, .09, 1., 1.6), .35, .55); e(chof(1.5, 2), .37, .95)
    for i in range(20): e(burbuja(R(i).uniform(420, 1500), .05, R(i + 9).uniform(-.8, .8)), .62 + i * .052, .16)
    e(tono(300, 900, .18, 1., 1.3), .70, .16); e(chof(.5, 5), 1.40, .22); e(ola(1.6, 11, .8), 1.45, .55); e(magia(1., 4, 1.0), 1.75, .75); e(gaviota(3, 3, 1., .5), 2.12, .22)
    # nubes → mapa
    e(ola(.75, 21, 1.2), 2.62, 1.0); e(ola(2.3, 22, .7), 3.10, .75)
    for i, t in enumerate(MARES): e(burbuja(480 * 2 ** (i / 5), .07, -.6 + i * .24), t - .01, .42); bib('economia/pop', t, .16, 1 + i * .07)
    # los seis mares
    for i, t in enumerate((5.92, 7.14, 8.20, 9.76, 11.10, 12.76, 15.28, 17.54, 34.62, 37.44)): e(ola(.62, 30 + i, 1.25), t - .20, 1.05)
    e(campana(880, 1.2), 6.12, .34); e(campana(880, 1.0), 6.36, .24); e(gaviota(31, 3, 1., -.4), 6.42, .26); e(gaviota(33, 2, 1.12, .6), 6.86, .18)
    e(viento(1.3, 6, 1., (500, 1300)), 7.18, .30); e(foca(1., .3), 7.58, .42); e(foca(1., -.5, 1.25), 7.98, .26); bib('gta6/raja', 7.42, .18, 1.2)
    e(delfin(1., .5), 8.56, .30); e(delfin(1., .1), 8.82, .24); e(chof(.6, 41), 8.92, .22); e(tono(500, 980, .26, 1., 1.), 8.62, .10); e(tono(980, 420, .20), 8.92, .08)
    e(lluvia(1.40), 9.82, .20)
    for i, t in enumerate((9.86, 10.40, 10.94)): e(trueno(51 + i, 1.4), t, .62 - .06 * i)
    for i in (1, 2.5, 4): e(yunque(640 if i != 4 else 760, 1., -.4 + i * .2), 11.22 + i * .277, .34)
    e(vapor(.7, 1., 9, .4), 11.52, .30); bib('robo_banco/puerta', 11.45, .20, .9, corta=1.2, fin=.3); e(sirena(.5, 98), 12.18, .30)
    e(viento(2.4, 16, 1., (180, 520)), 12.95, .50); e(gaviota(61, 2, 1., -.6), 13.16, .24); e(tono(180, 1500, .40, 1., 1.8), 14.02, .16); bib('lanzamiento/estallido', 14.40, .26, 1.1); e(tono(1300, 520, .34, 1., .6), 14.62, .16); e(gaviota(63, 2, .52, .4), 14.86, .42)
    # logotipo
    e(chof(1.4, 2), 16.09, .85); e(gaviota(9, 2, 1.1, .6), 16.55, .16); e(magia(1., 4, .5), 17.22, .7); e(sirena(.42), 17.20, .40)
    for i in range(16): e(burbuja(520 + 60 * i, .05, -.6 + i * .08), (16.23 + i * .048) if i < 9 else (16.93 + (i - 9) * .048), .22)
    # nadie: viento, las algas ruedan, Bocata mira
    e(viento(2.5, 26, 1., (260, 760)), 17.62, .72)
    for i in range(7): e(est(filtra(R(70 + i).normal(0, 1, 3600), 'band', (900, 4200)) * np.hanning(3600), .8 - i * .27), 18.02 + i * .27, .20)
    e(gaviota(9, 1, .82), 19.34, .34); bib('tapas/letrero', 18.82, .10, 1.3, corta=.3)
    # Nora
    for i in range(4): e(tecla(80 + i, 1.), 20.09 + i * .289, .22)
    bib('magisterio/whoosh', 21.10, .30, 1.1); e(golpe(60, .5, 1., .6), 21.88, .42)
    # nace un barco: diez golpes de cubierta que suben, y fiesta
    for i, t in enumerate(SALTO): e(golpe(78 + 5 * i, .22, 1., 1.), t, .30); e(burbuja(420 * 2 ** (i / 9), .05, -.5 + i * .1), t - .02, .16)
    for i in range(4): bib('lanzamiento/estallido' if i % 2 == 0 else 'tapas/etiqueta', 23.88 + i * .11, .26, 1.1 + i * .1, -.6 + i * .4)
    e(gentio(1.5, 5), 23.92, 1.15); e(sirena(.55, 130.8), 24.05, .55); e(chof(.8, 71), 23.92, .30); e(gentio(1.1, 7), 25.42, .55); e(ola(1.4, 72, .6), 24.6, .35)
    # el faro: corazones que suben, fogonazo, dos barcos
    e(ola(.5, 73, 1.), 26.12, .40); e(tono(320, 1150, .26, 1., 1.2), 26.30, .13)
    for i, t in enumerate(LATIDO[::2]): e(burbuja(620 * 2 ** (i / 12), .045, R(i).uniform(-.7, .7)), t, .17)
    e(alreves(chof(.6, 3)) * .5, 27.80, .20); bib('gafas/rayo', 28.33, .30); e(magia(1., 14, .9), 28.36, 1.); e(golpe(52, .7, 1., .2), 28.36, .50); e(sirena(.24, 164.8), 28.93, .42); e(sirena(.30, 196), 29.25, .42); e(ola(1.1, 74, .7), 28.62, .60)
    # la Niebla
    e(ola(.7, 75, .4), 29.28, .85); e(gru(1.25), 29.68, .55); e(viento(3.7, 36, 1., (140, 420)), 29.7, .55)
    for i, t in enumerate(TIKTOK[::3]): e(burbuja(560 - i * 14, .05, R(i + 40).uniform(-.8, .8)), t, .15)
    e(gru(.8, 72), 31.55, .40); e(alreves(ola(.9, 76, .9)), 32.30, .80); bib('robo_banco/vuelve', 32.42, .30, .8); e(trago(), 32.95, .62); e(trago(.8), 33.18, .16)
    e(campana(1760, .8), 33.40, .07); e(soplo(), 34.27, .30)
    # doña Cuentas: libro, cinco hojas, sello
    e(golpe(88, .4, 1., 1.3), 35.0, .36)
    for i in range(5): e(hoja(90 + i, 1., .3 - i * .12), 35.10 + i * .20, .62)
    e(golpe(46, .9, 1., 1.6), 36.80, 1.05); bib('gafas/duelo', 36.80, .34, .9); bib('tapas/letrero', 36.82, .22, .9, corta=.5)
    # los diez sitios y la pasarela
    for i, t in enumerate(HUECO): e(burbuja(430 * 2 ** (i / 9), .06, -.5 + i * .1), t, .30)
    e(tono(760, 260, .22, 1., .8), 39.40, .10); e(golpe(74, .5, 1., 1.6), 39.62, .62); bib('tapas/letrero', 39.62, .34, .95, corta=.7); e(tono(420, 900, .10), 39.80, .12); e(magia(1., 24, .5), 39.72, .55); e(gaviota(83, 2, 1.05, .6), 39.92, .18)
    # el nombre: nubes, cinta, comentario, corazones, sello
    e(ola(.62, 84, 1.2), 40.10, .85); bib('magisterio/giro', 40.60, .26); e(hoja(97), 40.62, .30); e(burbuja(620, .08), 42.36, .34); e(tono(520, 880, .12), 42.38, .08); bib('magisterio/whoosh', 42.84, .20, 1.2)
    for i in range(7): e(tecla(100 + i, 1.), 43.02 + i * .062, .30)
    bib('avion/giro', 43.50, .32, 1.15); e(tono(700, 1250, .09), 43.52, .10)
    for i, d in enumerate((0., .16, .30)): e(burbuja(520 + 120 * i, .07, -.4 + i * .4), 43.86 + d, .34); bib('economia/pop', 43.86 + d, .14, 1 + i * .1)
    for i in range(24): e(burbuja(560 * 2 ** (i / 13), .045, R(i + 60).uniform(-.6, .6)), 44.28 + i * .036, .17)
    bib('magisterio/whoosh', 45.06, .30, 1.15); e(burbuja(740, .08), 45.30, .36); e(magia(1., 34, .5), 45.32, .6); e(golpe(50, .8, 1., 1.6), 46.37, 1.0); bib('gafas/duelo', 46.37, .30); e(gentio(1., 15), 46.40, .85); e(sirena(.4), 46.40, .35)
    # y todo vuelve a la gota
    e(ola(.6, 85, 1.2), 46.60, .75); x = chof(.60, 2); e(alreves(x), 46.92, .85); e(tono(380, 1500, .54, 1., 1.6), 46.97, .16)
    return filtra(sala(E, 1.2, .10, 8), 'high', 30)


def nivel(x):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(r.rsplit('I:', 1)[1].split('LUFS')[0]), float(r.rsplit('Peak:', 1)[1].split('dBFS')[0])


def palabras(antes=.05, tras=.10):
    """1 mientras se oye una palabra (con los tiempos de la voz), 0 en los huecos: la música y los golpes se apartan de cada palabra, también de las flojas del final de frase"""
    o = np.zeros(N)
    for p in json.load(open(os.path.join(AQ, '..', 'voz', 'ep001_tiempos.json')))['palabras']: o[int(max(0, p['a'] - antes) * SR):int((p['b'] + tras) * SR)] = 1
    w = np.hanning(int(.09 * SR)); return np.clip(fftconvolve(o, w / w.sum(), 'same'), 0, 1)


def nivela(v, tecle=-19., razon=.55):
    """la voz, más pareja: sube las palabras flojas y contiene las fuertes (sin tocar su velocidad ni su tono)"""
    w = int(.12 * SR); p = 10 * np.log10(fftconvolve(v.mean(1) ** 2, np.hanning(w) / np.hanning(w).sum(), 'same').clip(1e-9)); g = np.where(p > -46, (tecle - p) * razon, 0); g = np.clip(g, -5, 7) * np.clip((p + 50) / 8, 0, 1); k = np.hanning(int(.08 * SR)); return v * (10 ** (fftconvolve(g, k / k.sum(), 'same') / 20))[:, None]


# cuánto pesa la música en cada tramo (dB), de menos a más; los silencios también cuentan
ARCO = [(0, 0), (.9, 4), (2.8, 4), (3.0, 1), (12.8, 1), (13, 5), (14.9, 5), (15.4, 1), (16.05, 3), (17.55, 3), (17.75, 6), (19.8, 6), (20, 5), (21.1, 4), (21.86, 3), (22.3, 0), (23.86, 2), (25, 3), (26.3, 3), (26.45, 7), (28.2, 6), (28.36, 2), (29.5, 1.5), (30, 2), (33.1, 1), (33.3, -2), (34.6, -2), (34.75, 3), (36.7, 3), (36.82, 2), (37.5, 3), (37.6, 5), (39.6, 5), (39.7, 2), (40.4, 2), (40.6, 6), (42.5, 6), (43.7, 3), (45.5, 1.5), (46.3, 1.5), (46.37, 2.5), (47.6, 2)]
if __name__ == '__main__':
    if '--musica' in sys.argv: M = lee(sys.argv[sys.argv.index('--musica') + 1])
    else:
        from ep001_musica import musica; M = musica()
    z = np.zeros((N, 2)); n = min(N, len(M)); z[:n] = M[:n]; M = z; t = np.arange(N) / SR; M *= (10 ** (np.interp(t, *zip(*ARCO)) / 20))[:, None]; F = efectos()
    v = lee(os.path.join(AQ, '..', 'voz', 'ep001.mp3')); V = np.zeros((N, 2)); V[:min(N, len(v))] = v[:N]; V = nivela(V * 10 ** ((-16 - nivel(V)[0]) / 20)); V *= 10 ** ((-16 - nivel(V)[0]) / 20); h = palabras()[:, None]
    M *= 10 ** ((-17.5 - nivel(M)[0]) / 20); F *= 10 ** ((-19.5 - nivel(F)[0]) / 20)
    # la voz manda: por debajo de ella la música cede entera y, en la zona de las palabras, algo más
    med = filtra(M, 'band', (900, 4800), 1); M = (M - med * h * .55) * 10 ** (-9.0 * h / 20); F = F * 10 ** (-8.0 * h / 20)
    y = V * 1.04 + M + F
    for _ in range(3): y = limita(y * 10 ** ((-15 - nivel(y)[0]) / 20), .84)
    y[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))[:, None]; guarda(sys.argv[1], y); print('LUFS y pico', nivel(y))
    if '--capas' in sys.argv:
        for k, x in (('v', V), ('m', M), ('f', F)): guarda(sys.argv[1][:-4] + f'_{k}.wav', limita(x, .9))
