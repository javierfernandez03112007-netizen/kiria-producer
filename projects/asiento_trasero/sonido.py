"""«Asiento trasero» · capítulo 1: todo el sonido, hecho aquí (sin muestras de fuera), pegado a la línea de tiempo: lluvia dentro del coche, limpiaparabrisas,
aviso del cinturón que crece por encima de la radio y se calla de golpe, asiento que cruje, correa que se desliza, el CLIC y la música de tensión (propia).
    /opt/vis/bin/python sonido.py        → out/sonido.wav (voz incluida) y out/pistas/*.wav"""
import json, math, os, subprocess
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt
RAIZ = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(os.path.join(RAIZ, 'out', 'linea.json'))); SR = 48000; FPS, NF = D['fps'], D['n']; DUR = NF / FPS; N = int(DUR * SR); T = np.arange(N) / SR; rng = np.random.default_rng(309)
A = {k: np.interp(T * FPS, np.arange(NF), v) for k, v in D.items() if isinstance(v, list) and len(v) == NF}; S, E = [0] + D['S'][-29:], [0] + D['E'][-29:]; CLIC, CALLA, CORTE, PER, P0T = D['clic'], D['calla'], D['corte'], D['per'], D['pit0']
db = lambda x: 10 ** (x / 20)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo / (SR / 2), min(hi / (SR / 2), .999)], 'band', output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def ruido(n=N): return rng.standard_normal(n)
def pan(x, p): a = (p + 1) * math.pi / 4; return np.stack([x * math.cos(a), x * math.sin(a)], 1) * 1.2
def env(t, pts): return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
def poner(o, x, at, g=1., p=0.):
    i = int(round(at * SR)); x = pan(x, p) if x.ndim == 1 else x; a, b = max(0, i), min(len(o), i + len(x))
    if b > a: o[a:b] += x[a - i:b - i] * g
def reson(fs, taus, gs, n): t = np.arange(n) / SR; return sum(g * np.sin(2 * np.pi * f * t + 1.3 * i) * np.exp(-t / tau) for i, (f, tau, g) in enumerate(zip(fs, taus, gs)))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def cabina(x, mez=.35, sorda=5200., cola=.11):                # dentro de un coche: reflejos muy cortos y todo un poco tapado
    n = int(.32 * SR); t = np.arange(n) / SR; ir = np.zeros((n, 2))
    for c in (0, 1):
        for _ in range(26): d = rng.uniform(.002, .028); ir[int(d * SR), c] += rng.choice([-1, 1]) * math.exp(-d / .012) * .5
        ir[:, c] += lp(rng.standard_normal(n), 3800) * np.exp(-t / cola) * .045
    x = pan(x, 0) if x.ndim == 1 else x; w = np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1); y = x + w * mez; return np.stack([lp(y[:, c], sorda) for c in (0, 1)], 1)


# ---------------------------------------------------------------- lluvia y carretera
def lluvia():
    o = np.zeros((N, 2)); v = 1 + .12 * np.sin(T * .9) + .08 * np.sin(T * 2.3 + 1)
    for c in (0, 1): r = ruido(); o[:, c] += (bp(r, 260, 2400, 1) * .42 + bp(r, 2400, 7600, 1) * .22) * v
    for tasa, fs, tau, g, k in ((150, (900, 4200), .0032, .16, 7), (60, (340, 1300), .0075, .30, 6), (13, (170, 460), .017, .85, 5)):      # gotas en el cristal, en la chapa y goterones
        for _ in range(k):
            f = rng.uniform(*fs); n = int(tau * 7 * SR); ker = reson((f, f * 1.83), (tau, tau * .5), (1, .4), n); ker[:40] *= np.linspace(0, 1, 40); tr = np.zeros(N); m = int(tasa * DUR / k); tr[rng.integers(0, N, m)] = rng.exponential(1, m) * rng.choice([-1, 1], m); q = fftconvolve(tr, ker)[:N]; o += pan(q, rng.uniform(-.85, .85)) * g
    foco = 1 + .55 * np.clip(A['foco'], 0, 1); return o * foco[:, None] * .050


def rodar():
    o = np.zeros((N, 2)); vel = np.gradient(A['s']) * SR; vel = np.clip(lp(vel, 3), 4, 40) / 16.3
    for c in (0, 1): r = ruido(); o[:, c] = (lp(r, 95) * 1.5 + bp(r, 95, 340, 1) * .42 + bp(r, 1100, 3600, 1) * .055 * (1 + .3 * np.sin(T * 1.7))) * vel
    zum = sum(g * np.sin(2 * np.pi * np.cumsum(f * vel) / SR) for f, g in ((58, .5), (116, .28), (348, .035), (522, .02))); o += pan(zum * .10, 0)
    # banda sonora del arcén: los golpes de las ruedas (cada 30 cm) y el traqueteo del salpicadero
    ph = np.cumsum(np.gradient(A['s']) * SR / .30) / SR; pul = (np.maximum(0, np.sin(2 * np.pi * ph)) ** 6); b = A['banda'] ** .7; g = lp(pul - pul.mean(), 260) * 2.2 + bp(pul * (1 + .6 * ruido()), 280, 1500, 1) * .55; o += pan(g * b * (.62 - .22 * (T > .30)), .35); return o * .30


def limpia():
    o = np.zeros((N, 2)); med = PER_L / 2; k = 0; t0 = -FASE_L
    while t0 < DUR:
        n = int(med * SR); u = np.linspace(0, 1, n); a = np.sin(np.pi * u) ** 1.3; r = bp(ruido(n), 420, 2300, 1) * a * .55 + bp(ruido(n), 160, 420, 1) * a * .30; ch = bp(ruido(n), 1500 + 260 * (k % 2), 2050 + 260 * (k % 2), 2) * a ** 3 * .16
        poner(o, r + ch, t0, .60, -.25 if k % 2 else .25); g = reson((82, 143, 290), (.045, .030, .016), (1, .6, .35), int(.2 * SR)); poner(o, g, t0 - .012, .34, .3 if k % 2 else -.3); t0 += med; k += 1
    return cabina(o, .3, 4200) * .20


# ---------------------------------------------------------------- aviso y radio
def ding(f=988., d=.62, agrio=0.):
    n = int(d * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * f * t) * np.exp(-t / .19) + .38 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .10) + .20 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / .055) + .10 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / .02); x *= np.minimum(1, t / .0025); return np.tanh(x * (1 + 3.2 * agrio)) / np.tanh(1 + 3.2 * agrio)


def aviso():
    o = np.zeros((N, 2)); t = P0T
    while t < CALLA - .02:
        lv = np.interp(t * FPS, range(NF), D['aviso']); q = np.clip((lv - 8) / 26, 0, 1); x = ding(988, .62, q); poner(o, x, t, db(-20.5 + 9.5 * q ** .8), .18 * (1 - q)); t += PER
    i = int(CALLA * SR); o[i:] *= np.exp(-np.arange(N - i) / SR / .004)[:, None]; return cabina(o, .4, 7000)


NOTAS = 'E5 A5 C6|B5 A5 E5|F5 A5 D6|C6 B5 G#5|A5 C6 E6|D6 C6 A5|B5 G#5 E5|A5 - -'.replace('|', ' ').split(); BAJO = ['A3 C4 E4', 'A3 C4 E4', 'D3 F4 A4', 'E3 G#3 D4', 'A3 C4 E4', 'F3 A3 C4', 'E3 G#3 D4', 'A3 C4 E4']
def hz(n): s = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11); return 440 * 2 ** ((s[n[0]] + ('#' in n) + 12 * (int(n[-1]) + 1) - 69) / 12)


def radio():
    """Un vals viejo de caja de música (mío), por un altavoz pequeño y con la emisora yéndose."""
    o = np.zeros(N + SR * 4); neg = 60 / 92.; t = -.8; k = 0; w = 1 + .0035 * np.sin(np.arange(len(o)) / SR * 2 * np.pi * .55) + .0012 * np.sin(np.arange(len(o)) / SR * 2 * np.pi * 6.1)
    def toca(f, at, g, d):
        i = int(at * SR); n = int(d * SR)
        if i < 0 or i + n > len(o): return
        q = np.arange(n) / SR; fa = 2 * np.pi * np.cumsum(f * w[i:i + n]) / SR; o[i:i + n] += g * (np.sin(fa) * np.exp(-q / (d * .32)) + .32 * np.sin(2.0 * fa) * np.exp(-q / (d * .16)) + .16 * np.sin(4.1 * fa) * np.exp(-q / .07)) * np.minimum(1, q / .002)
    while t < DUR:
        m = NOTAS[k % len(NOTAS)]; b = BAJO[(k // 3) % 8].split(); toca(hz(b[k % 3]) * (1 if k % 3 else .5), t, .34 if k % 3 == 0 else .20, 1.1)
        if m != '-': toca(hz(m), t + rng.normal(0, .006), .42, 1.5)
        t += neg; k += 1
    x = bp(o[:N], 380, 3000, 2); x = np.tanh(x * 1.6) * .7; pierde = env(T, [(0, .10), (14, .16), (20, .10), (30, .22), (33, .5), (36, .85), (39, 1.)]) * (.65 + .35 * (lp(ruido(), 2.2) * 30 > 0)); es = bp(ruido(), 500, 4200, 1) * .34; cr = np.zeros(N); cr[rng.integers(0, N, int(DUR * 16))] = rng.exponential(1, int(DUR * 16)); cr = bp(cr, 900, 5000, 1) * 1.6
    x = x * (1 - .82 * np.clip(lp(pierde, 9), 0, 1)) + es * np.clip(pierde, 0, 1) + cr * .5; vol = db(-29 + 18.5 * np.clip((A['radio'] - 6) / 13, 0, 1)); vol *= env(T, [(0, 1), (24.2, 1), (26.4, .62), (39, .62)]); x = x * vol * (T < CALLA); i = int(CALLA * SR); x[i - 200:i] *= np.linspace(1, 0, 200); return cabina(pan(x, .10), .5, 5200) * 1.25


# ---------------------------------------------------------------- música de tensión
def cuerda(f, t0, t1, g=1., vib=.3, abre=1400.):
    n = int((t1 - t0) * SR); t = np.arange(n) / SR; o = np.zeros((n, 2)); f = np.broadcast_to(f, (n,)) if np.ndim(f) == 0 else f
    for i in range(7): de = 2 ** (rng.normal(0, 6.5) / 1200); ph = 2 * np.pi * np.cumsum(f * de * (1 + .0022 * vib * np.sin(2 * np.pi * rng.uniform(4.2, 5.8) * t + rng.uniform(0, 6)))) / SR + rng.uniform(0, 6); x = sum(np.sin(h * ph) / h ** 1.15 for h in range(1, 9)); o += pan(x, rng.uniform(-.8, .8))
    return np.stack([lp(o[:, c], abre) for c in (0, 1)], 1) * g / 7


def musica():
    o = np.zeros((N, 2))
    def pon(x, t0, pts): t = t0 + np.arange(len(x)) / SR; poner(o, x * env(t, pts)[:, None], t0)
    pon(cuerda(55., 0, CALLA, 1., .2, 420), 0, [(0, .0), (.2, .55), (3, .42), (S[5], .40), (S[6], .75), (S[7], .9), (S[8], .45), (S[11], .55), (S[15], .7), (S[17], 1.1), (S[19], 1.2), (CALLA - .3, 1.3), (CALLA, 1.3)]); pon(cuerda(82.4, 0, CALLA, .6, .2, 420), 0, [(0, 0), (S[5], 0), (S[7], .7), (S[9], .3), (S[15], .6), (S[18], 1.), (CALLA, 1.2)])
    f = 233.1 * 2 ** (np.linspace(0, 1, int((S[19] + 1.2 - S[15]) * SR)) ** 1.6 * 5 / 12); pon(cuerda(f, S[15], S[19] + 1.2, .5, 1.2, 2600), S[15], [(S[15], 0), (S[16], .16), (S[17] - 1.1, .34), (S[17], .62), (S[18], .5), (S[19], .85), (S[19] + .8, .15), (S[19] + 1.2, 0)]); pon(cuerda(f * 1.0595, S[15], S[19] + 1.2, .5, 1.4, 2600), S[15], [(S[15], 0), (S[16], .05), (S[17], .5), (S[18], .5), (S[19], .8), (S[19] + 1.2, 0)])
    # sale del altavoz de atrás: racimo agudo casi mudo mientras se desliza la correa, y silencio antes del clic
    t0, t1 = S[26] - 1.2, CLIC - .50; g = 1174.7 * 2 ** (np.linspace(0, 1, int((t1 - t0) * SR)) ** 1.8 * 3 / 12)
    for r, q in ((1., .16), (1.0595, .13), (1.122, .10)): pon(cuerda(g * r, t0, t1, q, 1.6, 4200), t0, [(t0, 0), (t0 + 1.5, .25), (t1 - .5, 1.), (t1 - .03, 1.1), (t1, 0)])
    pon(cuerda(41.2, t0, t1, .9, .2, 300), t0, [(t0, 0), (t0 + 2, .5), (t1 - .1, 1.1), (t1, 0)])
    # después del clic: abajo un trueno de cuerdas y arriba el racimo que sube hasta el corte
    a, b = CLIC + .75, CORTE; k = np.linspace(0, 1, int((b - a) * SR)); pon(cuerda(36.7, a, b, 1.5, .2, 380), a, [(a, 0), (a + 1.2, .8), (b - .5, 1.6), (b - .02, 2.6), (b, 0)])
    for r, q in ((1., .34), (1.0595, .30), (1.189, .24), (1.335, .20)): pon(cuerda(293.7 * r * 2 ** (k ** 2.6 * 14 / 12), a, b, q, 2.2, 5200), a, [(a, 0), (S[29] + .6, .20), (S[29] + 1.9, .75), (b - .4, 2.2), (b - .02, 3.4), (b, 0)])
    lat = np.zeros((N, 2)); t = CALLA + 1.0; p = 1.02                    # el corazón, cuando ya no se oye nada
    while t < CLIC - .75:
        for dt, g_ in ((0, 1.), (.17, .62)): n = int(.28 * SR); q = np.arange(n) / SR; poner(lat, np.sin(2 * np.pi * (46 * q + 34 * .045 * (1 - np.exp(-q / .045)))) * np.exp(-q / .075) * np.minimum(1, q / .004), t + dt, g_)
        t += p; p = max(.74, p * .965)
    return o * .125, lat * .30 * env(T, [(CALLA, .2), (S[25], .7), (S[28], 1.), (CLIC, 1.)])[:, None]


# ---------------------------------------------------------------- lo que pasa
def crujido(d, curva, res, seco=.010, g_=1.):
    n = int(d * SR); x = np.zeros(n); t = 0.
    while t < d: x[int(t * SR)] = rng.uniform(.4, 1.) * np.interp(t / d, [0, .15, .8, 1], [0, 1, .8, 0]); t += rng.uniform(.6, 1.45) / np.interp(t / d, *curva)
    m = int(.09 * SR); return fftconvolve(x, reson(res, [seco * r for r in (1.6, 1.2, .9, .6)], (1, .8, .5, .25), m))[:n] * g_


def sucesos():
    o = np.zeros((N, 2)); at = np.zeros((N, 2))                # at: lo que suena detrás a la derecha
    vg = np.abs(np.gradient(lp(A['guin'], 12))) * SR + np.abs(np.gradient(lp(A['cab'], 12))) * SR; m = np.clip(vg / 190, 0, 1) ** 1.25; o += pan(bp(ruido(), 180, 1300, 1) * m * .55 + bp(ruido(), 1800, 5200, 1) * m ** 2 * .16, 0)       # girar la cabeza
    vp = np.abs(np.gradient(lp(A['portal'], 9))) * SR; o += pan(bp(ruido(), 90, 620, 1) * np.clip(vp / 1.5, 0, 1) * .33, 0); n = int(1.5 * SR); q = np.arange(n) / SR
    for t0 in (S[6] - .25, S[15] - .25, S[26] - .1): x = np.sin(2 * np.pi * (58 * q - 13 * q ** 2 / 2)) * np.sin(np.pi * np.clip(q / 1.5, 0, 1)) ** 1.5; poner(o, x, t0, .15)
    for i in range(1, NF):                                    # la rueda del volumen: un clic por punto
        if int(round(D['radio'][i])) != int(round(D['radio'][i - 1])): poner(o, reson((1700, 3600), (.004, .002), (1, .6), 900), i / FPS, .10, .3)
    h0 = S[17] - 1.12; poner(at, crujido(1.15, ([0, .35, .7, 1], [16, 44, 27, 12]), (232, 410, 760, 1420), .011), h0, .30); poner(at, crujido(.8, ([0, .5, 1], [70, 120, 50]), (520, 980, 1750, 2900), .006), h0 + .18, .12); n = int(.8 * SR); q = np.arange(n) / SR; poner(at, lp(ruido(n), 170) * np.sin(np.pi * np.clip(q / .8, 0, 1)) ** 2 * 7, h0 + .22, .30); poner(at, crujido(.45, ([0, 1], [22, 9]), (260, 470, 820, 1500), .012), h0 + 2.7, .22)        # cuero y espuma
    poner(o, crujido(.42, ([0, .4, 1], [60, 95, 40]), (330, 620, 1150, 2100), .008), S[20] + .10, .20, -.2); poner(o, crujido(.30, ([0, 1], [70, 45]), (360, 690, 1240, 2300), .007), S[20] + .52, .15, .25)                           # las manos aprietan el volante
    v = np.clip(np.gradient(lp(A['cinta'], 14)) * SR, 0, None); v = v * ((T > S[26] - .9) & (T < CLIC)); vv = v / .21; L = np.cumsum(v) / SR * .95          # la correa: trama que raspa y el carrete que cuenta
    tr = (.5 + .5 * np.sin(2 * np.pi * 620 * L)) ** 2; ras = bp(ruido(), 900, 5200, 1) * (.35 + .9 * tr) * np.clip(vv, 0, 1.6) ** .9; ras *= 1 + .45 * lp(ruido(), 6) * 18; at += pan(ras * .19, 0); c = np.floor(L / .0115); j = np.nonzero(np.diff(c) > 0)[0]
    for i in j: poner(at, reson((1250, 2600, 4100), (.005, .003, .002), (1, .6, .4), 1100), i / SR, .13 * rng.uniform(.5, 1.))
    poner(at, reson((3100, 4700, 6900), (.05, .035, .02), (1, .7, .4), 9000), S[26] - .45, .06); poner(at, reson((2700, 5200, 7100), (.04, .03, .02), (1, .7, .4), 9000), S[27] + .35, .045)                                              # la lengüeta, que tintinea
    k = 26                                                    # truenos: lejos, después del destello
    for t0, g_, d in ((RAYOS[0] + 2.15, .50, 3.4), (RAYOS[1] + .85, .20, 1.9)): n = int(d * SR); q = np.arange(n) / SR; x = lp(ruido(n), 150) * 6 * np.interp(q, [0, .12, .5, 1.1, 1.6, d], [0, 1, .55, .85, .4, 0]) * (1 + .6 * lp(ruido(n), 5) * 20); poner(o, x, t0, g_ * .30)
    # el tercero, encima (la tormenta se ha ido acercando: 2,1 s · 0,85 s · 0,3 s): chasquido seco en el corte a negro y retumbo que se va bajo la cartela
    n = int(1.12 * SR); q = np.arange(n) / SR; ch = np.zeros(n); t = .0
    while t < .26: i = int(t * SR); m = int(.05 * SR); e = np.exp(-np.arange(min(m, n - i)) / SR / rng.uniform(.004, .016)); ch[i:i + len(e)] += rng.standard_normal(len(e)) * e * rng.uniform(.35, 1.) * math.exp(-t / .16); t += rng.exponential(.011)
    tr = bp(ch, 240, 6500, 1) * 1.15 + lp(ruido(n), 210) * 9 * np.interp(q, [0, .012, .16, .42, .7, 1.12], [0, 1.25, .8, .62, .30, 0]) * (1 + .5 * lp(ruido(n), 9) * 14) + np.sin(2 * np.pi * (34 * q + 48 * .10 * (1 - np.exp(-q / .10)))) * np.exp(-q / .30) * np.minimum(1, q / .004) * 1.3; poner(o, tr, CORTE - .012, .40)
    # respirar: la tuya, contenida; y al final otra, justo detrás
    def alien(d, f0, f1, g): n = int(d * SR); q = np.linspace(0, 1, n); return bp(ruido(n), f0, f1, 1) * np.sin(np.pi * q) ** 1.6 * g
    for t0, d, g in ((S[19] + .95, .75, .15), (S[21] - .15, 1.05, .10), (S[24] - .55, .9, .11), (S[24] + 1.15, 1.2, .09), (CLIC + .38, .42, .20)): poner(o, alien(d, 520, 2100, g), t0)
    poner(at, alien(1.15, 380, 1500, .30), CORTE - 1.22)
    at = cabina(np.stack([at.sum(1) * .30, at.sum(1) * .62], 1), .55, 5600)          # atrás a la derecha
    # el CLIC
    cl = np.zeros((int(.9 * SR), 2)); n = int(.25 * SR); b = lambda s: ruido(n) * np.exp(-np.arange(n) / SR / s); a_ = reson((1480, 2350, 3900, 6100), (.007, .006, .004, .003), (1, .8, .7, .4), n) * .55 + bp(b(.002), 1500, 9000, 1) * .8; z = reson((430, 2080, 2950, 4700, 7600), (.018, .012, .040, .010, .005), (1.1, 1., .55, .8, .5), n) + bp(b(.0032), 900, 11000, 1) * 1.5; poner(cl, a_, .0, .55); poner(cl, z, .034, 1.); poner(cl, reson((2950, 4420), (.085, .05), (1, .5), n), .05, .10)
    clic = np.zeros((N, 2)); poner(clic, cabina(cl, .5, 12000, .14), CLIC - .034, .62); n = int(1.6 * SR); q = np.arange(n) / SR; poner(clic, np.sin(2 * np.pi * (31 * q + 42 * .16 * (1 - np.exp(-q / .16)))) * np.exp(-q / .48) * np.minimum(1, q / .006), CLIC + .02, .62)
    for f, dt, g in ((659.3, .22, .15), (987.8, .40, .15)): poner(clic, ding(f, .8), CLIC + dt, g)                                                             # el coche, tan contento: «abrochado»
    poner(clic, ding(988, .7), CORTE + .52, .13); return o + at, clic


def zarpazo(d=.9, f0=620., ata=.004, cae=.24, sub=1.):
    """Racimo de cuerdas frotadas que entra de golpe, con un chasquido y un golpe grave debajo."""
    n = int(d * SR); q = np.arange(n) / SR; x = np.zeros((n, 2))
    for i in range(16): f = f0 * 2 ** (rng.uniform(0, 26) / 12); ph = 2 * np.pi * np.cumsum(f * (1 + .010 * np.sin(2 * np.pi * rng.uniform(5, 9) * q + rng.uniform(0, 6)))) / SR; x += pan(sum(np.sin(h * ph + i) / h ** .75 for h in range(1, 8)), rng.uniform(-.9, .9))
    x = x / 9 * (np.minimum(1, q / ata) * np.exp(-np.maximum(0, q - ata) / cae))[:, None]; r = bp(ruido(n), 1300, 8500, 1) * np.exp(-q / .030) * 1.1 + np.sin(2 * np.pi * (35 * q + 62 * .055 * (1 - np.exp(-q / .055)))) * np.exp(-q / .34) * np.minimum(1, q / .003) * 1.5 * sub; return x + pan(r, 0)


def lucia():
    """Todo lo que suena cuando aparece ella."""
    o = np.zeros((N, 2)); at = np.zeros((N, 2)); G = [g / FPS for g in D['golpes']]; al = lambda d, f0, f1: bp(ruido(int(d * SR)), f0, f1, 1) * np.sin(np.pi * np.linspace(0, 1, int(d * SR))) ** 1.6
    # en la carretera: todo sube del revés hasta el parpadeo… y se corta
    x = zarpazo(.31, 560, .004, .13, .4)[::-1]; poner(o, x, 0., .62); n = int(.5 * SR); q = np.arange(n) / SR; poner(o, np.sin(2 * np.pi * (38 * q + 40 * .05 * (1 - np.exp(-q / .05)))) * np.exp(-q / .13) * np.minimum(1, q / .004), .305, .55)
    poner(at, al(1.3, 420, 1700), S[13] + 1.0, .16)                                   # la cara en la pantalla: alguien respira
    poner(o, zarpazo(1.1, 640), R0 / FPS, .33); poner(o, zarpazo(.5, 980, .004, .10, .3), (R0 + 3) / FPS, .26)       # el relámpago que la enseña sentada
    for i, f in enumerate((1010, 1012, 1014, 1016)): poner(o, reson((1450 + 130 * i, 3100, 5200), (.006, .004, .002), (1, .7, .4), 1500), f / FPS, .17, .55)                          # las uñas en el respaldo
    # en el arcén: una nota que crece mientras te acercas, un golpe cuando te mira (1142) y, al pasar la escobilla (1166), nada
    n = int((ADIOS - 36.2) * SR); q = np.linspace(0, 1, n); tt = np.arange(n) / SR; poner(o, sum(np.sin(2 * np.pi * f * tt * (1 + .012 * q) + f) for f in (988, 1047, 1480, 1568)) * q ** 2.4 * (.75 + .25 * np.sin(2 * np.pi * 7.5 * tt)) * np.minimum(1, (1 - q) * n / SR / .006) * .25, 36.2, .15)
    poner(o, zarpazo(.75, 700, .006, .20, .7), 1142 / FPS, .22); m = int(.45 * SR); q = np.arange(m) / SR; poner(o, np.sin(2 * np.pi * (34 * q + 46 * .05 * (1 - np.exp(-q / .05)))) * np.exp(-q / .13) * np.minimum(1, q / .003), ADIOS, .40)
    poner(at, al(1.25, 380, 1500), 42.55, .20); n = int(1.3 * SR); q = np.linspace(0, 1, n); poner(o, sum(np.sin(2 * np.pi * f * np.arange(n) / SR + f) for f in (1318, 1397, 1976)) * np.sin(np.pi * q ** 1.5) ** 2 * .3, 42.45, .055)             # la cara en el parabrisas
    for t0, d, g in ((44.7, 1.35, .17), (46.75, 1.2, .16), (48.45, .45, .13)): poner(at, al(d, 300, 1250), t0, g)                      # en el espejo: respira mojado
    for t0 in (44.55, 45.62, 47.12, 48.28): n = int(.06 * SR); q = np.arange(n) / SR; poner(at, np.sin(2 * np.pi * (820 * q + 9000 * q * q)) * np.exp(-q / .014), t0, .11)          # y gotea
    poner(o, zarpazo(.55, 900, .004, .12, .5), (R1 + 3) / FPS, .15)
    t0 = CLIC + 4 / FPS                                       # levanta la cabeza: el cuello… y la cara
    for dt, g, f in ((0, .8, 1.), (.05, .5, 1.3), (.115, 1., .85), (.165, .6, 1.15)): poner(o, reson((520 * f, 1180 * f, 2350 * f, 4300 * f), (.011, .008, .005, .003), (1, .9, .7, .5), 2600) + bp(ruido(2600) * np.exp(-np.arange(2600) / SR / .0022), 900, 8000, 1) * 1.2, t0 + dt, .36 * g)
    poner(o, zarpazo(1.25, 520, .035, .34), t0 + .13, .44); poner(o, zarpazo(.7, 1040, .05, .22, .0), t0 + .17, .18)
    # el final: tres golpes de luz, cada uno más cerca, y entre uno y otro casi nada
    for k, (t0, g, f, d) in enumerate(((G[0], .40, 480, .45), (G[1], .58, 610, .45), (G[2], .85, 760, .62))): poner(o, zarpazo(d, f, .003, .16 if k < 2 else .9), t0, g); m = int(.05 * SR); poner(o, bp(ruido(m) * np.exp(-np.arange(m) / SR / .006), 700, 9000, 1) * np.sign(np.sin(2 * np.pi * 100 * np.arange(m) / SR)), t0, .5 * g)
    n = int((CORTE - G[2]) * SR); q = np.arange(n) / SR; u = q / q[-1]; f = 640 * 2 ** (u * 7 / 12) * (1 + .03 * lp(ruido(n), 30) * 6); ph = 2 * np.pi * np.cumsum(f) / SR; gl = sum(np.sin(h * ph) / h ** .5 for h in range(1, 14)) + ruido(n) * .8; x = bp(gl, 850, 1250, 2) * 1.2 + bp(gl, 1500, 2100, 2) + bp(gl, 2800, 3900, 2) * .8; x = np.tanh(x * 1.4) * np.minimum(1, q / .02) * (.6 + .4 * u); poner(o, x, G[2], .20, .1); poner(o, np.roll(x, 700), G[2], .14, -.5)           # chirrido con hechuras de garganta
    poner(at, al(.42, 500, 2300), G[0] + .10, .42); poner(at, al(.42, 500, 2600), G[1] + .08, .62)
    o[int(CORTE * SR):] *= np.exp(-np.arange(N - int(CORTE * SR)) / SR / .010)[:, None]; return o + cabina(np.stack([at.sum(1) * .30, at.sum(1) * .62], 1), .55, 5600)


ADIOS = 1166 / FPS                                            # el fotograma en que desaparece del arcén (web/carretera.js)
PER_L, FASE_L = 1.62, .35; R0, R1 = [round(t * FPS) for t in D['rayos']]; RAYOS = D.get('rayos', [S[17] + .62, S[27] + .30])


def voz():
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(RAIZ, 'assets', 'voz_cap1.mp3'), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout; x = np.frombuffer(x, np.float32).astype(float); y = np.zeros(N); i = int(D['T0'] * SR); x = x[:N - i]; y[i:i + len(x)] = x; return y


def main():
    v = voz(); ref = np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)); g = np.ones(N)
    for k in range(1, 30):
        a, b = int(S[k] * SR), int(E[k] * SR); r_ = np.sqrt(np.mean(v[a:b] ** 2)) + 1e-9; q = np.clip((20 * math.log10(ref / r_) - 3.2) * .85, -3., 11.); m = int(.5 * (S[k] + (E[k - 1] if k > 1 else 0)) * SR); g[m:] = db(q)
    v = v * db(20 * np.log10(np.maximum(1e-3, lp(g, 5)))); ev = np.sqrt(lp(v ** 2, 9).clip(0)); ev /= np.percentile(ev[ev > .01], 90); hab = np.clip(lp(np.clip(ev * 1.7, 0, 1), 6), 0, 1); v = v / np.sqrt(np.mean(v[np.abs(ev) > .25] ** 2)) * db(-18.5); v = np.tanh(v * 1.5) / 1.5; v2 = pan(v, 0) / 1.2 * 1.414
    amb = lluvia() * 1.60 + rodar() * 1.1; lim = limpia(); av = aviso(); ra = radio(); mu, lat = musica(); fx, clic = sucesos(); el = lucia(); G = [g / FPS for g in D['golpes']]; hueco = env(T, [(0, 1), (.30, 1), (.33, .5), (.60, 1), (G[0] + .16, 1), (G[0] + .20, .30), (G[1] - .01, .30), (G[1], 1), (G[1] + .16, 1), (G[1] + .20, .14), (G[2] - .01, .14), (G[2], 1), (DUR, 1)])[:, None]
    sil = env(T, [(0, 1), (CLIC - .62, 1), (CLIC - .42, .33), (CLIC + .25, .33), (CLIC + 1.2, .8), (CORTE - .05, 1.), (CORTE, .22), (DUR, .16)])[:, None]          # medio segundo de casi nada antes del clic
    tras = env(T, [(0, 1), (ADIOS - .01, 1), (ADIOS + .02, .55), (CALLA + .3, .62), (S[25] - .1, .62), (S[25] + .5, 1.75), (S[26] - .2, 1.6), (S[26] + .6, .85), (DUR, 1.)])[:, None]                 # al callarse el aviso todo se encoge; «solo la lluvia…» y sube
    d = lambda q: db(-q * hab)[:, None]; pistas = dict(ambiente=amb * sil * tras * hueco * d(5), limpia=lim * sil * tras * hueco * d(4), aviso=av * d(13.), radio=ra * d(9.), musica=mu * 1.2 * hueco * d(4), corazon=lat * d(6), sucesos=fx * d(8.) * env(T, [(0, 1), (CLIC - .30, 1), (CLIC - .2, .15), (CLIC + .2, 1.), (DUR, 1)])[:, None] * env(T, [(0, 1), (S[27] - .15, 1), (S[27], .62), (E[27], .62), (E[27] + .12, 1), (DUR, 1)])[:, None], clic=clic, ella=el * d(4.), voz=v2)
    fin = env(T, [(0, 0), (.03, 1), (DUR - .25, 1), (DUR, 0)])[:, None]; os.makedirs(os.path.join(RAIZ, 'out', 'pistas'), exist_ok=True); import wave
    def guarda(n, x):
        with wave.open(n, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    r = {k: 20 * math.log10(np.sqrt(np.mean(p[int(.3 * SR):int(38 * SR)] ** 2)) + 1e-9) for k, p in pistas.items()}; print({k: round(x, 1) for k, x in r.items()})
    mez = sum(pistas.values()) * fin; g = db(1.); mez = mez * g; pk = np.abs(mez).max(1); e = np.maximum.reduce([np.roll(pk, s) for s in (-96, -48, 0, 48, 96)]); red = np.minimum(1, .86 / np.maximum(e, 1e-6)); red = np.minimum(red, lp(red, 40)).clip(0, 1); mez = np.tanh(mez * red[:, None] / .93) * .93
    for k, p in pistas.items(): guarda(os.path.join(RAIZ, 'out', 'pistas', k + '.wav'), p)
    guarda(os.path.join(RAIZ, 'out', 'sonido_bruto.wav'), mez)
    q = subprocess.run(['ffmpeg', '-hide_banner', '-i', os.path.join(RAIZ, 'out', 'sonido_bruto.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; I = float(q.split('I:')[1].split('LUFS')[0]); print('bruto', I, 'LUFS'); G = -15 - I
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(RAIZ, 'out', 'sonido_bruto.wav'), '-af', f'volume={G}dB,alimiter=limit=0.70:attack=2:release=60:level=false', '-ar', '48000', os.path.join(RAIZ, 'out', 'sonido.wav')]); q = subprocess.run(['ffmpeg', '-hide_banner', '-i', os.path.join(RAIZ, 'out', 'sonido.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1]; print('final', ' '.join(q.split())[:260])


if __name__ == '__main__': main()
