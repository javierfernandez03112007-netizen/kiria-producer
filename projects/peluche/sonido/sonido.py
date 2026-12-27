"""Sonido de «El peluche»: voz del juguete (altavoz pequeño dentro de la tela), narrador, efectos hechos con números, música propia y mezcla a −15 LUFS.
    /opt/vis/bin/python sonido.py    → ../out/sonido.wav (y ../out/pistas/*.wav)"""
import os, sys, math, subprocess, wave, json, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../blender'), os.path.join(R, '../../asiento_trasero'), os.path.join(R, '../../pesqueros/sonido'), R]
import terror as Z; from musica import musica
from plan import VOCES, DUR, N as TN, P as TP
SR = 48000; N = int(DUR * SR); T = np.arange(N) / SR; O = os.path.join(R, '../out'); os.makedirs(O + '/pistas', exist_ok=True); rng = np.random.default_rng(5); db = lambda x: 10 ** (np.asarray(x) / 20); q_, fil, alto, norm, lados = Z.q_, Z.fil, Z.alto, Z.norm, Z.lados
ruido = lambda d: rng.standard_normal(int(d * SR))
def env(n, a=.004, s=.05): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.clip((n / SR - t) / s, 0, 1)
def tono(f, d, tau=None): f = np.full(int(d * SR), float(f)) if np.isscalar(f) else f; t = np.arange(len(f)) / SR; x = np.sin(2 * np.pi * np.cumsum(f) / SR); return x * (np.exp(-t / tau) if tau else 1)
def rampa(a, b, d, k=1.): return a * (b / a) ** (np.linspace(0, 1, int(d * SR)) ** k)
def modos(F, D_, G, d): t = q_(d); return sum(g * np.sin(2 * np.pi * f * t + i) * np.exp(-t / a) for i, (f, a, g) in enumerate(zip(F, D_, G)))
def sopla(d, a, b, k=1.5, x0=.5): u = np.linspace(0, 1, int(d * SR)); e = np.where(u < x0, u / x0, (1 - u) / (1 - x0)) ** k; f = np.interp(u, [0, x0, 1], [a, b, a * 1.2]); x = ruido(d); L = [fil(x, c * .7, c * 1.5) for c in np.geomspace(min(a, b), max(a, b), 5)]; C = np.geomspace(min(a, b), max(a, b), 5); W = np.stack([np.exp(-(np.log2(f / c) / .5) ** 2) for c in C]); return norm((np.stack(L) * W).sum(0) * e)
# ---------- efectos ----------
def servo(d, a=170, b=430, sem=1): f = rampa(a, b, d * .45, .7); f = np.r_[f, rampa(b, a * 1.1, d - d * .45, 1.4)]; f = f[:int(d * SR)]; ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(h * ph + h) / h ** .7 * (1. if h in (6, 7, 12) else .35) for h in range(1, 15)); return norm(fil(x + .5 * fil(ruido(len(f) / SR), 1800, 6000)[:len(f)], 350, 7000) * env(len(f), .012, .05))
def filo(d=.7, k=1.): x = modos([2130, 3275, 4710, 6120, 8340, 9900], [.32, .26, .20, .15, .10, .08], [.7, 1, .8, .6, .4, .3], d); r = fil(ruido(d), 3800, 11000) * np.interp(q_(d), [0, .02, .13, .17, d], [0, .5, 1, .02, 0]); return norm(np.r_[np.zeros(int(.10 * SR)), x[:-int(.10 * SR)]] * .55 * k + r * .75)
def clac(f=1., d=.12): return norm(modos([620 * f, 1480 * f, 2900 * f, 5200 * f], [.018, .010, .006, .003], [1, .8, .6, .4], d) + fil(ruido(d), 1500, 9000) * np.exp(-q_(d) / .004) * .9)
def parpado(): x = np.zeros(int(.2 * SR)); a, b = clac(1.25, .1), clac(.8, .12); x[:len(a)] += a * .6; i = int(.045 * SR); x[i:i + len(b)] += b; return norm(x)
def tela_(d): return norm(fil(ruido(d), 300, 2600) * np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** 1.2 * (1 + .6 * Z.lento(int(d * SR), 14)).clip(0))
def crema(d=.62): t = q_(d); f = np.interp(t / d, [0, .3, .8, 1], [70, 150, 210, 120]); ph = np.cumsum(f) / SR; k = np.nonzero(np.diff(np.floor(ph)) > 0)[0]; x = np.zeros(len(t)); x[k] = rng.uniform(.6, 1, len(k)); q = q_(.012); ir = modos([2400, 3600, 5300, 7400], [.0022, .0018, .0014, .001], [1, 1, .8, .6], .012); return norm(np.convolve(x, ir)[:len(t)] * np.interp(t / d, [0, .1, .9, 1], [.3, .8, 1, .7]) + fil(ruido(d), 2500, 8000) * .07)
def papel(d, k=1.): n = int(d * SR); x = fil(ruido(d), 1400, 9000) * (.25 + np.clip(Z.lento(n, 22), 0, 3)) ; c = np.zeros(n); i = rng.integers(0, n - 200, int(60 * d)); c[i] = rng.uniform(-1, 1, len(i)); return norm((x * .35 + alto(np.convolve(c, np.exp(-np.arange(200) / 22.))[:n], 1200) * 1.4) * np.sin(np.pi * np.linspace(0, 1, n)) ** .7)
def lapiz(d): t = q_(d); return norm(fil(ruido(d), 2300, 7800) * np.abs(np.sin(np.pi * (7.5 * t + .3 * np.sin(5 * t)))) ** .8 * env(len(t), .01, .03) + .25 * fil(ruido(d), 300, 900) * np.abs(np.sin(np.pi * 7.5 * t)))
def sello(): d = .4; t = q_(d); return norm(np.sin(2 * np.pi * (74 * t + 5.5 * (1 - np.exp(-t / .03)))) * np.exp(-t / .085) + .7 * modos([310, 690, 1420, 2350], [.03, .02, .012, .006], [1, .8, .5, .3], d) + .35 * fil(ruido(d), 900, 6000) * np.exp(-t / .012))
def neon(): x = np.zeros(int(1.0 * SR)); t = q_(1.0); z = norm(sum(np.sin(2 * np.pi * 100 * h * t + h) / h ** .5 for h in (1, 2, 3, 5, 6, 8, 11, 14)) + .3 * fil(ruido(1.), 3000, 9000)); e = np.zeros(len(t)); [e.__setitem__(slice(int(f / 30 * SR), int((f + 1) / 30 * SR)), 1.) for f in (0, 1, 4, 5, 7)]; e = np.maximum(e, (t > .27) * .38); e = np.convolve(e, np.ones(60) / 60, 'same'); c = np.zeros(len(t)); [c.__setitem__(int(f / 30 * SR), 1.) for f in (0, 4, 7, 8.2)]; return norm(z * e * .6 + np.convolve(c, alto(rng.standard_normal(600) * np.exp(-np.arange(600) / 90.), 2000))[:len(t)] * .5)
def pitido(n=3, f=2050): x = np.zeros(int(.5 * SR)); t = q_(.055); b = np.sign(np.sin(2 * np.pi * f * t)) * env(len(t), .002, .004); [x.__setitem__(slice(int(i * .095 * SR), int(i * .095 * SR) + len(b)), b) for i in range(n)]; return norm(fil(x, 900, 7500))
def persiana(d=.68): n = int(d * SR); t = q_(d); k = np.nonzero(np.diff(np.floor(np.cumsum(np.interp(t / d, [0, .2, 1], [14, 34, 26])) / SR)) > 0)[0]; x = np.zeros(n); x[k] = rng.uniform(.5, 1, len(k)); ir = modos([180, 410, 860, 1500, 2700], [.030, .022, .014, .009, .005], [1, 1, .8, .6, .4], .12); return norm(np.convolve(x, ir)[:n] + fil(ruido(d), 200, 1400) * .5 * np.sin(np.pi * t / d) ** .5)
def rayo(d=.3): n = int(d * SR); x = np.zeros(n); i = np.sort(rng.integers(0, n - 400, int(70 * d))); x[i] = rng.uniform(-1, 1, len(i)); return norm(alto(np.convolve(x, rng.standard_normal(400) * np.exp(-np.arange(400) / 40.))[:n], 1500) * np.exp(-q_(d) / (d * .5)))
def apaga(d=.42): return norm(fil(sum(np.sin(h * 2 * np.pi * np.cumsum(rampa(420, 34, d, .8)) / SR) / h for h in (1, 2, 3, 5)), 60, 3500) * np.interp(q_(d) / d, [0, .03, .7, 1], [0, 1, .7, 0]))
def enciende(d=.5): x = fil(sum(np.sin(h * 2 * np.pi * np.cumsum(rampa(55, 58, d)) / SR + h) / h ** .45 for h in range(1, 26)), 45, 5200) * np.exp(-q_(d) / (d * .6)) * env(int(d * SR), .002, .1); return norm(np.tanh(x * .9))
def timbre(d=.5): t = q_(d); g = np.abs(np.sin(np.pi * 21 * t)) ** .25; x = sum(modos([a, a * 2.76, a * 5.4], [.5, .3, .16], [1, .7, .4], d) for a in (1480, 1755)); k = np.zeros(len(t)); k[(np.arange(int(d * 21)) / 21 * SR).astype(int)] = 1; return norm(np.convolve(k, x[:int(.2 * SR)])[:len(t)] * env(len(t), .002, .06))
def zumba(d, f=108): t = q_(d); return norm(sum(np.sin(2 * np.pi * f * h * (1 + .002 * h) * t + h) / h ** 1.1 * (1 + .3 * np.sin(2 * np.pi * (.7 + .3 * h) * t)) for h in (1, 2, 3, 4, 6, 8)) + .12 * fil(ruido(d), 2500, 7000)) * np.interp(t / d, [0, .15, .8, 1], [0, 1, .8, 0])
def cascabel(n=8, per=.306): x = np.zeros(int((n * per + .4) * SR)); m = [modos([a, a * 1.31, a * 1.72], [.09, .07, .05], [1, .8, .6], .3) for a in (5200, 5900, 6700, 7400)]; [x.__setitem__(slice(int(i * per * SR), int(i * per * SR) + len(m[0])), x[int(i * per * SR):int(i * per * SR) + len(m[0])] + sum(np.roll(a, int(rng.uniform(0, .012) * SR)) for a in m) * (1. if i % 2 == 0 else .55)) for i in range(n)]; return norm(x)
def rasca(d=.56): return Z.chirrido(d, ((0, 60), (.2, 105), (.5, 130), (.8, 112), (1, 70)), bajo=170., cae=.6, quejido=.12, semilla=9)
def plink(f): return norm(modos([f, f * 2.76, f * 5.4], [.22, .10, .05], [1, .4, .2], .5))
def respira(d=3.3): t = q_(d); return norm(fil(ruido(d), 320, 1700) * np.maximum(np.sin(np.pi * np.clip(t / 1.35, 0, 1)) ** 2, .7 * np.sin(np.pi * np.clip((t - 1.5) / 1.3, 0, 1)) ** 2))


E = {k: np.zeros((N, 2)) for k in ('peluche', 'ambiente', 'golpes', 'objetos')}
def pon(pista, x, t, g, p=0., sala=0., cola=1.2):
    x = lados(x, p) if x.ndim == 1 else x
    if sala: x = Z.sala(x, cola, sala, .008, 4200., 180.)
    i = int(t * SR); x = x[max(0, -i):]; i = max(0, i); o = E[pista]; m = min(len(x), N - i); o[i:i + m] += x[:m] * db(g)
    if m < len(x) and i > N * .9: r = min(len(x) - m, N); o[:r] += x[m:m + r] * db(g)                                             # la cola del final entra por el principio: bucle


def efectos():
    from escenas_t import PAPELES, VENTANAS
    p = pon
    # 1 gancho
    p('peluche', zumba(1.0), -.25, -17, -.2); p('peluche', servo(.36, 210, 620), .03, -11, -.1); p('objetos', sopla(.42, 500, 3400, 1.4, .7), .0, -11); p('golpes', Z.bum(1.6, 38, 90), .31, -7); p('objetos', filo(.9), .24, -15, .2, .35)
    for i, t in enumerate((.88, 1.60, 2.24, 2.80, 3.36)): p('objetos', filo(.6, .8), t - .08, -16 - .3 * i, (-.4, .4, -.2, .5, 0)[i], .2); p('peluche', clac(.9), t + .02, -14); p('peluche', servo(.2, 160, 300), t, -22)
    p('objetos', filo(.5, 1.), 3.58, -10, 0, .3); p('peluche', parpado(), 3.95, -8); p('golpes', Z.bum(1.0, 44, 60), 4.02, -13)
    # 2 cama
    p('peluche', servo(.2, 240, 480), 4.42, -18); p('peluche', plink(1318), 4.47, -20, -.3); p('peluche', plink(1318 * 1.5), 4.58, -20, .3); p('peluche', parpado(), 5.84, -17); p('peluche', parpado(), 7.26, -20); [p('ambiente', respira(), t, -23, .45) for t in (6.0, 9.3 - .0)]
    p('peluche', servo(.45, 140, 260), 7.7, -21); p('peluche', zumba(2.2), 7.7, -20, .2); p('peluche', servo(.4, 150, 300), 8.82, -20); p('objetos', plink(2093), 9.30, -20, .4, .3); p('objetos', plink(3136), 9.42, -22, .5, .3); p('golpes', Z.subida(.75, 300), 9.25, -13); p('golpes', Z.bum(1.2, 42, 70), 9.98, -14)
    # 3 casita
    p('objetos', clac(1.1), 10.02, -12, -.2, .25); p('objetos', Z.chirrido(1.05, bajo=420., semilla=6), 11.32, -19, 0, .3); p('objetos', clac(.6, .2), 12.30, -17, -.7); p('objetos', clac(.65, .2), 12.36, -17, .7)
    for i in range(9): p('objetos', plink(660 * 2 ** ((0, 3, 7, 10, 12, 15, 19, 22, 24)[i] / 12)), 12.10 + .092 * i, -17, -.6 + .15 * i, .25)
    p('objetos', sopla(.6, 400, 2200, 1.3, .7), 12.92, -13); [p('objetos', filo(.45, .7), 13.36 + .13 * i, -21, -.3 + .12 * i) for i in range(6)]; p('objetos', sopla(.4, 600, 1800), 14.25, -20); [p('objetos', modos([2900 + 300 * i, 5100 + 200 * i, 7700], [.10, .06, .03], [1, .6, .3], .3), 14.52 + .09 * i, -24, .1 * i) for i in range(3)]
    p('objetos', sopla(.4, 500, 2600), 15.38, -14); p('objetos', filo(.8, .6), 15.62, -19, .2, .3); p('objetos', persiana(), 16.70, -13, .4, .2); p('objetos', clac(.5, .25), 17.36, -16, .4, .25); p('peluche', servo(.3, 180, 360), 17.05, -20, .3); p('peluche', parpado(), 17.51, -18, .2); p('objetos', sopla(.55, 300, 1700, 1.3, .8), 17.65, -13)
    # 4 costura y nube
    p('objetos', tela_(.6), 18.15, -17); p('objetos', sopla(1.2, 300, 1300, 1.4), 18.95, -17); p('peluche', servo(1.2, 120, 210), 18.98, -23); p('peluche', plink(988), 18.44, -21); p('peluche', plink(1318), 18.52, -21)
    p('objetos', crema(), 20.24, -10, 0, .15); p('objetos', tela_(.5), 20.6, -19); p('objetos', clac(1.3), 21.10, -14); p('objetos', sopla(.75, 500, 2500, 1.2, .4), 21.15, -15, -.3); p('objetos', papel(.7), 21.25, -23, -.5)
    for i in range(5): p('peluche', plink(740 + 0 * i), 22.72 + .206 * i, -25 + .6 * i, 0, .3)
    p('peluche', rayo(.3), 23.55, -18); p('peluche', rayo(.25), 23.78, -17); p('objetos', sopla(1.5, 350, 3000, 1.3, .85), 23.95, -14); p('peluche', norm(tono(rampa(320, 1500, 1.4), 1.4) * env(int(1.4 * SR), .2, .1)), 23.95, -27); p('golpes', Z.trueno(3.0, 700., ramas=1), 25.28, -16); [p('ambiente', rayo(.22), 25.45 + i * .17, -24, rng.uniform(-.7, .7)) for i in range(8)]; p('objetos', neon(), 26.70, -15, 0, .15)
    # 5 normas
    p('objetos', papel(.5), 27.12, -13); p('objetos', sopla(.4, 500, 2000), 27.15, -17); p('objetos', papel(1.3), 27.6, -21); [p('objetos', lapiz(.5), 28.94 + .27 * i, -21, (-.3, .3)[i % 2]) for i in range(4)]
    for i, t in enumerate((30.42, 30.80, 31.20, 31.58)): p('golpes', sello(), t, -7.5, (-.25, .25)[i % 2], .12)
    p('peluche', plink(1046), 33.40, -15, -.2, .2); p('peluche', plink(1568), 33.53, -15, .2, .2); p('peluche', servo(.3, 160, 280), 33.46, -23); p('peluche', servo(.3, 160, 280), 33.94, -24); p('objetos', papel(.5), 34.08, -14); p('objetos', sopla(.5, 400, 2200), 34.1, -15)
    # 6 mesa
    p('objetos', papel(.4), 34.62, -18); p('objetos', clac(.7), 35.52, -17, 0, .3); p('ambiente', Z.susurros(5.6, 5, 7), 35.4, -21); p('ambiente', Z.susurros(3.2, 5, 9), 40.9, -17); p('golpes', Z.bum(1.4, 40, 60), 36.95, -13); p('objetos', Z.chirrido(.9, bajo=500., semilla=12), 37.0, -25, .2, .3)
    t = 35.6
    while t < 44.1: p('objetos', clac(2.1, .05), t, -21 + min(7, (t - 35.6) * .8), (-.15, .15)[int(t * 10) % 2]); t += np.interp(t, [35.6, 38, 40, 44], [.5, .33, .22, .11])
    for i, t in enumerate((37.97, 39.09, 39.98)): p('objetos', pitido(), t, -14 + i); p('golpes', Z.bum(1.3, 40, 80), t - .01, -9 + 1.2 * i)
    for t, x in PAPELES: p('objetos', norm(fil(ruido(.07), 900, 6500) * np.exp(-q_(.07) / .013) + .5 * modos([240, 520], [.012, .008], [1, .6], .07)), t, -19 + min(5, max(0, t - 39) * 1.0), np.clip(x / 3, -.8, .8))
    p('golpes', Z.subida(1.1, 280), 43.05, -12); p('peluche', apaga(), 44.12, -9); p('golpes', enciende(.75), 44.70, -8); p('golpes', Z.bum(1.8, 34, 90), 44.71, -5.5); p('golpes', Z.violines(.75, 1108., -3), 44.71, -18); p('peluche', servo(.25, 300, 700), 44.74, -15); p('peluche', apaga(.25), 45.32, -13)
    # 7 tienda
    p('objetos', clac(1.4), 45.53, -13, -.4, .4); p('objetos', rayo(.15), 45.58, -20, .4); p('objetos', clac(1.2), 45.70, -14, .3, .4); p('ambiente', zumba(1.3, 120), 45.6, -25); p('objetos', sopla(.7, 300, 3200, 1.2, .35), 46.24, -7); p('golpes', Z.bum(1.2, 40, 90), 46.30, -7); [p('objetos', clac(.45 + .05 * i, .2), 46.33 + .045 * i, -15, -.6 + .3 * i) for i in range(5)]; p('objetos', clac(.5, .3), 46.92, -9, 0, .4)
    # 8 calle
    p('ambiente', Z.viento(3.9, 430.), 46.95, -21); p('peluche', plink(1318), 47.07, -19, 0, .3); p('peluche', parpado(), 47.43, -19); esc = [0, 3, 7, 8, 12, 15, 19]
    for t, x in VENTANAS: p('peluche', plink(440 * 2 ** (esc[int(rng.integers(7))] / 12)), t + .18, -25, np.clip(x / 26, -.9, .9), .3)
    p('objetos', sopla(.75, 300, 2400, 1.4, .85), 49.82, -12)
    # 9 regalo
    p('ambiente', cascabel(5), 50.46, -25, .3, .3); [p('golpes', norm(modos([120, 260, 540], [.05, .03, .02], [1, .7, .4], .3)), t, -13) for t in (51.40, 51.70)]; p('objetos', papel(.4), 51.42, -20); p('objetos', papel(.5), 51.78, -14); p('objetos', sopla(.4, 400, 1500), 51.78, -17); p('peluche', servo(.32, 180, 420), 51.86, -16); p('peluche', plink(1318), 52.20, -17, 0, .3); p('golpes', Z.bum(1.0, 42, 60), 52.1, -13); p('peluche', parpado(), 52.53, -18); p('objetos', clac(.5, .3), 52.95, -10, 0, .4); p('peluche', apaga(.3), 52.94, -17)
    # 10 silla
    p('peluche', servo(.2, 240, 480), 53.32, -18); p('ambiente', respira(), 53.9, -24, .5); p('objetos', rasca(), 54.86, -9, -.3, .2); p('objetos', clac(.42, .3), 55.42, -9, -.1, .2)
    t = 55.5
    while t < 57.0: p('objetos', clac(2.2, .05), t, -14 + 4 * (56.0 < t), -.1); t += .24 if t < 56.0 else .045
    p('objetos', timbre(.27), 56.98, -13, -.1, .15); p('objetos', sopla(.7, 300, 1500, 1.4), 57.2, -17); p('peluche', zumba(2.2), 57.0, -17); p('peluche', servo(1.0, 130, 230), 57.2, -20); p('golpes', Z.bum(1.2, 40, 60), 57.70, -11); p('objetos', filo(.9, .7), 57.62, -21, .2, .3); p('ambiente', respira(), 57.4, -24, .5)


def lee(f, af=''):
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(R, '../assets', f), '-af', 'aresample=48000' + af, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout; return np.frombuffer(x, np.float32).astype(float)


def voces():
    k = 1.12; j = lee('voz2_original.mp3', f',asetrate={int(48000 * k)},aresample=48000,atempo={1 / k:.5f}'); n = lee('voz_original.mp3', ',highpass=f=70')
    y = fil(j, 260, 6800, 3); y = y + .9 * fil(y, 900, 1500) + .7 * fil(y, 2500, 3600); y = y / np.sqrt(np.mean(y[np.abs(y) > .01] ** 2)) * .22; y = np.tanh(y * 2.0) / 2.0; c = int(.0045 * SR); y[c:] += .22 * y[:-c]; h = int(.011 * SR); y[h:] -= .12 * y[:-h]                 # cajita de plástico
    s = np.round(y * 60) / 60; y = .86 * y + .14 * fil(s, 400, 7000); j = y
    A = dict(P=j, N=n); V = dict(P=np.zeros(N), N=np.zeros(N))
    for v, a, b, t0 in VOCES:
        x = A[v][int(a * SR):int(b * SR)].copy(); m = min(len(x), 240); x[:m] *= np.linspace(0, 1, m); x[-m:] *= np.linspace(1, 0, m); i = int(t0 * SR); x = x[:N - i]; V[v][i:i + len(x)] += x
    for v, o in (('N', -16.2), ('P', -15.2)):
        x = V[v]; e = np.sqrt(np.maximum(fil(x ** 2, 7.), 0)); u = np.percentile(e[e > .01], 85); g = np.minimum(1, (u / np.maximum(e, 1e-4)) ** .35) * np.clip(1 + .22 * np.log2(np.maximum(u / np.maximum(e, u / 6), 1)), 1, 1.7); x = x * fil(g, 12.); x = np.tanh(x / u * .55) * u / .55; V[v] = x / np.sqrt(np.mean(x[e > u * .35] ** 2)) * db(o)
    V['N'] = V['N'] + .10 * fil(V['N'], 5000, 12000); return V


def guarda(f, x):
    with wave.open(f, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def main():
    V = voces(); efectos(); mu = musica()[:N]; hab = {v: np.clip(fil(np.clip(np.sqrt(np.maximum(fil(V[v] ** 2, 9.), 0)) / db(-20), 0, 1), 5.), 0, 1)[:, None] for v in V}; h = np.maximum(hab['N'], hab['P']); d = lambda q: db(-q * h)
    P = dict(voz_n=lados(V['N'], 0), voz_p=Z.sala(lados(V['P'], 0), .5, .16, .004, 5200., 300.)[:N], musica=mu * db(-3.5 - 3.5 * np.interp(T, [37, 39, 44.1, 44.2, 46.9, 47.2, 52.9, 53.2], [0, 1, 1, 0, 0, 1.9, 1.5, 0]))[:, None] * d(7.5), peluche=E['peluche'] * d(2.5), ambiente=E['ambiente'] * d(4), golpes=E['golpes'] * d(3.0), objetos=E['objetos'] * d(5.0))
    for k, x in P.items(): guarda(f'{O}/pistas/{k}.wav', x)
    m = sum(P.values()); pk = np.abs(m).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in range(-240, 241, 48)]); red = np.minimum(1, .84 / np.maximum(e, 1e-6)); red = np.minimum(red, fil(red, 30.)).clip(.1, 1); m = m * red[:, None]; br = f'{O}/pistas/bruto.wav'; guarda(br, m)
    mide = lambda a: subprocess.run(['ffmpeg', '-hide_banner', '-i', a, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(mide(br).split('I:')[1].split('LUFS')[0]); fi = f'{O}/sonido.wav'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', br, '-af', f'volume={-15 - I}dB,alimiter=limit=0.80:attack=2:release=60:level=false', '-ar', '48000', fi]); print('final', ' '.join(mide(fi).split())[:230])
    q = lambda x, a, b: round(float(20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1); print('s   voz  resto'); [print(a, q(P['voz_n'] + P['voz_p'], a, a + 2), q(sum(v for k, v in P.items() if not k.startswith('voz')), a, a + 2), end=' | ') for a in range(0, 58, 2)]; print()


if __name__ == '__main__': main()
