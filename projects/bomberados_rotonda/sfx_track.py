# Efectos de «¡Arde una CASA… y los bomberos, dando VUELTAS a la rotonda!» (anuncio de BOMBERADOS, ficha de Adrián del VIERNES 1, vídeo 2: ¿estás estudiando o simplemente estás leyendo?).
# El sonido cuenta lo mismo que la imagen: una sirena que da vueltas y no llega, una casa que arde a la vista de todos, una pantalla que se apaga… y, en la terraza, leer es una canción facilísima (do, mi, sol) hasta que se cierra el libro: ¡PUM!, y no queda NADA (un reloj).
# Después se falla (mec: el camión, por la calle cortada, pita marcha atrás), se corrige y se sale de la rotonda con el acorde grande. La oferta es lo más grande.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js y sitios.js: de ahí salen T, S.TB, lo que corre y acelera el camión (motor y frenos), el fuego, el agua, cada tramo de la lona y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos ni música. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero. Las notas están todas en do mayor.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_rotonda --sfx  → out/sfx.wav
import json
import os
import subprocess

import numpy as np


def sfx_track(path):
    import shutil
    import wave
    from scipy import signal as sg
    from scipy import fft as sf
    SR = sfx.SR
    PI2 = 2 * np.pi

    # ------------------------------------------------------------ los tiempos, de la escena
    class N(dict):
        __getattr__ = dict.__getitem__
    nodos = [shutil.which("node")]
    try:
        import playwright
        nodos.append(os.path.join(os.path.dirname(playwright.__file__), "driver", "node"))
    except Exception:
        pass
    ESC, fallo = None, "no hay node"
    for q in filter(None, nodos):
        try:
            ESC = json.loads(subprocess.run([q, os.path.join(PROJ, "tiempos_sfx.mjs")], capture_output=True, text=True, check=True, timeout=90).stdout)
            break
        except Exception as e:
            fallo = (getattr(e, "stderr", "") or str(e))[-400:]
    if ESC is None:
        raise RuntimeError("sfx: no pude ejecutar tiempos_sfx.mjs: " + fallo)
    for a in ESC["avisos"]:
        print("sfx: aviso:", a)
    T, TB, CUR, LADO, MET = N(ESC["T"]), N(ESC["TB"]), ESC["curvas"], ESC["lado"], ESC["metros"]
    NF = int(round(T.end * SR))           # muestras hasta el último fotograma: aquí el vídeo vuelve a empezar
    N2 = int((END + 1) * SR)
    ts = np.arange(NF) / SR
    tk = np.minimum(np.arange(len(CUR["lona"])) * ESC["paso"], T.end)

    # ------------------------------------------------------------ ladrillos
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731
    hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)  # noqa: E731
    seg = lambda d: np.arange(max(8, int(round(d * SR)))) / SR  # noqa: E731
    al = lambda y: np.interp(ts, tk, np.asarray(y, float))  # noqa: E731    de la escena (200 Hz) a audio
    rnd = lambda s: np.random.default_rng(int(s))  # noqa: E731
    en = lambda y, t: float(np.interp(t % T.end, tk, np.asarray(y, float)))  # noqa: E731
    lado = lambda k, t: en(LADO[k], t)  # noqa: E731
    metros = lambda k, t: en(MET[k], t)  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / max(1e-6, b - a))
        return k * k * (3 - 2 * k)

    def est(y):
        y = np.asarray(y, float)
        return y if y.ndim == 2 else np.repeat(y[:, None], 2, axis=1)

    def pan(y, p):                        # −1 izquierda … 1 derecha (número o curva)
        y = y.mean(1) if np.ndim(y) == 2 else y
        a = (cl(np.asarray(p, float), -1, 1) + 1) * np.pi / 4
        return np.stack([y * np.cos(a), y * np.sin(a)], 1) * np.sqrt(2)

    def color(n, pts, seed, ch=2, junto=0.0):   # ruido PERIÓDICO de n muestras con el espectro pts = [(Hz, dB)…]; junto: parte común a los dos canales. RMS 1
        n = int(n)
        m = sf.next_fast_len(n) if n != NF else n
        f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 5)
        H = dB(np.interp(np.log2(f), np.log2([a for a, _ in pts]), [b for _, b in pts]))
        w = rnd(seed).standard_normal((m, ch + (junto > 0)))
        if junto > 0:
            w = w[:, :ch] * np.sqrt(1 - junto) + w[:, ch:] * np.sqrt(junto)
        y = sf.irfft(sf.rfft(w, axis=0) * H[:, None], m, axis=0)[:n]
        y /= np.sqrt((y ** 2).mean()) + 1e-12
        return y if ch > 1 else y[:, 0]

    def lento(n, fmax, seed, k=1.0, expo=True):   # vaivén al azar, periódico, por debajo de fmax Hz. expo: exp(k·ruido) de media ≈ 1; si no, ruido de desviación k
        m = max(8, int(n / SR * 200))
        X = np.fft.rfft(rnd(seed).standard_normal(m)) * np.exp(-(np.fft.rfftfreq(m, 1 / 200) / fmax) ** 2)
        X[0] = 0
        y = np.fft.irfft(X, m)
        y = np.interp(np.arange(int(n)) * (m / n), np.arange(m + 1), np.append(y, y[0]) / (y.std() + 1e-12))
        return np.exp(k * y - k * k / 2) if expo else k * y

    def barrido(d, fc, ancho, seed, ch=2):   # ruido cuya banda se mueve: fc en Hz (curva), ancho en octavas
        n = len(seg(d)) if d < T.end - 1e-3 else NF
        m = sf.next_fast_len(n) if n != NF else n
        X = sf.rfft(rnd(seed).standard_normal((m, ch)), axis=0)
        lf, lc = np.log2(np.maximum(np.fft.rfftfreq(m, 1 / SR), 5)), np.log2(np.broadcast_to(np.asarray(fc, float), (n,)))
        y = np.zeros((n, ch))
        for b in np.arange(5, 14.2, 0.5):
            g = np.exp(-((b - lc) / ancho) ** 2)
            if g.max() > 0.003:
                y += sf.irfft(X * (np.cos(np.pi * cl(lf - b, -0.5, 0.5)) * 2 ** (-b / 2))[:, None], m, axis=0)[:n] * g[:, None]
        y /= np.sqrt((y ** 2).mean()) + 1e-12
        return y if ch > 1 else y[:, 0]

    def filtra(x, lo=None, hi=None, orden=2):
        for f, k in ((lo, "high"), (hi, "low")):
            if f:
                x = sg.sosfilt(sg.butter(orden, f, k, fs=SR, output="sos"), x, axis=0)
        return x

    def modos(d, L, seed=0, ataque=0.0006, golpe=0.0):   # algo duro golpeado: L = [(Hz, amplitud, caída en s)…]; cada modo, un par casi igual que bate
        t, r = seg(d), rnd(seed)
        y = np.zeros(len(t))
        for f, a, tau in L:
            if f < 19000:
                df = f * r.uniform(0.0008, 0.0022)
                y += a * np.exp(-t / tau) * (np.sin(PI2 * f * t + r.uniform(0, 0.6)) + 0.45 * np.sin(PI2 * (f + df) * t + r.uniform(0, 6)))
        y *= cl(t / ataque)
        if golpe:
            y += golpe * r.standard_normal(len(t)) * np.exp(-t / 0.0022) * cl(t / 0.0003)
        return y

    def chasca(d, k, ritmo, seed, f=(900, 6000), tau=(0.0006, 0.004), ancho=0.9, puro=0.5):   # chasquidos sueltos (tierra, piedrecitas, chispas): k(u) 0–1, cuántos suenan en cada momento
        n, r = len(seg(d)), rnd(seed)
        y = np.zeros((n + SR // 2, 2))
        for i in range(r.poisson(ritmo * d) + 1):
            u = r.random()
            if r.random() < k(u):
                fk, tq = f[0] * (f[1] / f[0]) ** r.random(), tau[0] * (tau[1] / tau[0]) ** r.random()
                t = seg(min(0.45, 9 * tq))
                g = (puro * np.sin(PI2 * fk * t) + (1 - puro) * r.standard_normal(len(t))) * np.exp(-t / tq) * cl(t / 0.0004) * min(6, r.pareto(1.9) + 0.3)
                j = int(u * n)
                y[j:j + len(g)] += pan(g, r.uniform(-ancho, ancho))
        return y / (np.sqrt((y ** 2).mean()) + 1e-12)

    KB = [([1.53512485958697, -2.69169619940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]), ([1, -2, 1], [1, -1.99004745483398, 0.99007225036621])]    # filtro K (BS.1770): sonoridad como la oye una persona
    filK = lambda x: sg.lfilter(*KB[1], sg.lfilter(*KB[0], x, axis=0), axis=0)  # noqa: E731

    def lufs(x, v=0.4):                   # LUFS momentáneos: el máximo en ventanas de v segundos
        e = (filK(np.pad(est(x), ((0, int(v * SR)), (0, 0)))) ** 2).sum(1)
        c = np.concatenate([[0], np.cumsum(e)])
        w = int(v * SR)
        return -0.691 + 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12)

    PISTAS = ("calle", "aire", "golpes", "tono", "medio", "lona", "libre")   # según cuánto cede cada una con la voz: las cuatro primeras, del todo; «medio» y «lona», poco; «libre» (los golpes que mandan un instante), casi nada
    pista = {k: np.zeros((NF, 2)) for k in PISTAS}
    suc, SECOS = [], []                    # lo que suena, para mirarlo · los golpes secos: a cada uno se le deja asomar sobre la voz unas centésimas

    def pega(b, x, at, g=1.0):            # suma x en b, en el instante at, dando la vuelta al final
        x, s = est(x), int(round(at * SR))
        while len(x):
            i = s % NF
            k = min(len(x), NF - i)
            b[i:i + k] += x[:k] * g
            x, s = x[k:], s + k

    def pega_l(b, x, at, g=1.0):          # suma sin dar la vuelta
        s = int(round(at * SR))
        if s < len(b):
            x = est(x)[:len(b) - s]
            b[s:s + len(x)] += x * g

    def suma(*xs):                        # suma sonidos de distinta duración
        xs = [est(x) for x in xs]
        y = np.zeros((max(len(x) for x in xs), 2))
        for x in xs:
            y[:len(x)] += x
        return y

    def put(x, at, lu, p, n=None, corta=None, fo=0.05):   # un suceso a su sonoridad (LUFS momentáneos); corta: dura como mucho eso
        x = est(x).copy()
        if corta:
            x = x[:int(corta * SR)]
        k = min(len(x), max(2, int(fo * SR)))
        x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
        x *= dB(lu - lufs(x))
        pega(pista[p], x, at)
        if p == "libre":
            SECOS.append((at, 0.03, 4))
        if n:
            e = np.abs(x[:int(0.25 * SR)]).max(1)                                                      # lo que tarda en arrancar (ms): para comprobar que cada golpe cae en su sitio
            suc.append([n, round(float(at) % T.end, 4), round(float(lu), 1), p, round(1000 * int(np.argmax(e > 0.35 * e.max())) / SR, 1)])
        return x

    def IR(seco, lejos, rebote, seed, d=0.9, tau=0.20, primeros=((0.0058, 0.16, 0.1), (0.021, 0.07, -0.5), (0.27, 0.050, -0.7), (0.43, 0.035, 0.75), (0.62, 0.018, -0.3))):   # al aire libre: el rebote del suelo, el del pretil y, lejos, las laderas del valle; lejos: 0 aquí … 1 al fondo
        t = seg(d)
        h = color(len(t), [(150, -12), (400, -2), (1200, 0), (3000, -6), (7000, -20)], seed) * (np.exp(-t / tau) * cl((t - 0.02) / 0.10))[:, None] * (0.0009 + 0.0060 * lejos) * rebote
        for q, a, pp in ((0.0, seco, 0),) + tuple(primeros):
            i = int(q * SR)
            a = a * (0.35 + 0.9 * lejos) if q > 0.1 else a
            h[i:i + (8 if q else 1)] += pan(np.hanning(10)[1:-1] / 4.5 * a * rebote, pp) if q else pan(np.ones(1) * a, 0)
        return h

    # ------------------------------------------------------------ cuándo habla la voz (se mide la de verdad, como la deja compose.py)
    SV, GAN = Q.get("mezcla", {}).get("sfx", 0.35), float(dB(Q.get("mezcla", {}).get("ganancia", 0.0)))
    tm = np.arange(NF // 48 + 1) / 1000
    env = np.minimum(1, sum((cl((tm - a) / 0.08) * cl((b - tm) / 0.08) for a, b in realce()), np.zeros(len(tm))))
    voz = np.zeros(0)
    if os.path.exists(AUDIO):
        r = subprocess.run(["ffmpeg", "-v", "quiet", "-i", AUDIO, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
        voz = np.frombuffer(r.stdout, np.float32).astype(float)
    voz = np.pad(voz, (0, max(0, NF - len(voz))))[:NF] * GAN * (1 + 0.41 * np.interp(ts, tm, env))
    if np.abs(voz).max() < 1e-3:
        print("sfx: sin voz (o en silencio): los efectos se apartan según tiempos.json")
        for w in WORDS:
            voz += ((ts > w["start"]) & (ts < w["end"] - 0.02)) * (np.sin(PI2 * 220 * ts) + 0.8 * np.sin(PI2 * 700 * ts) + 0.3 * np.sin(PI2 * 2300 * ts))
        voz *= dB(-13.5) * GAN / (np.sqrt((filK(voz)[np.abs(voz) > 0] ** 2).mean() * 2) + 1e-9) * np.interp(ts, tm, 1 + 0.41 * env)      # ≈ como quedará la de verdad
    H10 = SR // 100                       # todo lo que mide, cada 10 ms
    nc = NF // H10
    tc = (np.arange(nc) + 0.5) / 100
    gau = lambda y, k: np.convolve(np.pad(y, 3 * k, "wrap"), np.exp(-0.5 * (np.arange(-3 * k, 3 * k + 1) / k) ** 2) / np.exp(-0.5 * (np.arange(-3 * k, 3 * k + 1) / k) ** 2).sum(), "same")[3 * k:-3 * k]  # noqa: E731
    cada = lambda x, k=3: gau((est(x)[:nc * H10] ** 2).sum(1).reshape(nc, H10).mean(1), k) + 1e-13  # noqa: E731
    cerr = lambda y, a, b: np.max([np.roll(y, j) for j in range(-a, b + 1)], 0)  # noqa: E731   se adelanta a, se queda b (centésimas)
    BANDA = sg.butter(2, (300, 4200), "band", fs=SR, output="sos")
    vk, vb = cada(filK(voz)), cada(sg.sosfilt(BANDA, voz))
    ek, eb = cerr(vk, 6, 14), cerr(vb, 6, 14)                                                         # sonoridad de la voz: entre sílaba y sílaba sigue contando
    lv = 10 * np.log10(ek)
    p90 = np.percentile(lv, 90)
    habla = gau(cl((lv - (p90 - 24)) / 8), 4)                                                         # 0–1
    ek, eb = (np.maximum(e, np.percentile(e, 88) * 10 ** -0.9) for e in (ek, eb))                       # en las sílabas flojas y en los finales de frase no hace falta esconderse más: si no, el fondo bombea
    sigue = gau(-cerr(-cerr(habla, 22, 22), 22, 22), 7)                                               # sin contar las pausas de menos de 0,45 s
    sig = np.interp(ts, tc, sigue, period=T.end)

    # ============================================================ LOS OBJETOS: de qué está hecho cada sonido
    cam = np.array(ESC["cam"], float)
    cerca = lambda m, d0=4.5, k=0.7: float(20 * k * np.log10(cl(d0 / max(m, 1.0), 0.25, 1.35)))  # noqa: E731     más lejos, más flojo (dB)
    campana = lambda m, d=1.2, tau=0.4, br=0.5: modos(d, [(hz(m), 1, tau), (hz(m) * 2.0, 0.35, tau * 0.6), (hz(m) * 2.76, 0.28 * br, tau * 0.35), (hz(m) * 5.4, 0.12 * br, tau * 0.15)], int(m * 7), 0.0008, 0.18 * br)  # noqa: E731
    marimba = lambda m, d=0.7, br=0.5: modos(d, [(hz(m), 1, 0.17), (hz(m) * 3.93, 0.30 * br, 0.05), (hz(m) * 9.2, 0.10 * br, 0.018)], int(m * 10), 0.0010, 0.12 * br)  # noqa: E731
    madera = lambda m, d=0.4, seed=1: modos(d, [(hz(m), 1, 0.050), (hz(m) * 2.72, 0.55, 0.028), (hz(m) * 5.1, 0.30, 0.012), (hz(m) * 8.3, 0.12, 0.005)], seed, 0.0004, 0.9)  # noqa: E731     un bloque de madera hueco

    def globito(f0, d=0.16):              # pop de burbuja
        t = seg(d)
        return np.sin(PI2 * np.cumsum(f0 * (1 + 1.5 * cl(t / 0.11) ** 1.6)) / SR) * np.exp(-t / 0.045) * cl(t / 0.003)

    def zas(d, seed, f0=62, tau=0.16, brillo=1.0):   # golpe grave que también se oye en un móvil: subgrave, cuerpo saturado y chasquido
        t = seg(d)
        s = np.sin(PI2 * np.cumsum(f0 * (1 + 1.9 * np.exp(-t / 0.018))) / SR) * np.exp(-t / tau) * cl(t / 0.0008)
        c = np.sin(PI2 * np.cumsum(f0 * 2.1 * (1 + 1.1 * np.exp(-t / 0.03))) / SR) * np.exp(-t / (tau * 0.55)) + 0.6 * np.sin(PI2 * np.cumsum(f0 * 3.7 * (1 + 0.8 * np.exp(-t / 0.02))) / SR + 1) * np.exp(-t / (tau * 0.4))
        y = est(0.55 * s + 0.5 * np.tanh(3 * s) + 1.1 * np.tanh(1.5 * c))
        y += color(len(t), [(80, -8), (200, 0), (700, -3), (2500, -8), (8000, -16)], seed, junto=0.6) * (np.exp(-t / 0.035) * cl(t / 0.0006))[:, None] * 0.9
        return y + color(len(t), [(500, -14), (1800, -2), (5000, 0), (12000, -6)], seed + 1, junto=0.4) * (np.exp(-t / 0.006) + 0.12 * np.exp(-t / 0.05))[:, None] * 1.7 * brillo * cl(t / 0.0002)[:, None]

    def tela(d, seed, grave=0.0, nervio=1.0, forma=None):   # tela que roza y se sacude; forma(u): cómo va de fuerte
        n = len(seg(d))
        u = np.arange(n) / n
        x = color(n, [(180, -16 + 14 * grave), (500, -5 + 4 * grave), (1300, 0), (3200, -2 - 5 * grave), (7000, -9 - 7 * grave), (13000, -24)], seed, junto=0.5)
        return x * (lento(n, 17, seed + 1, 0.75 * nervio) * (forma(u) if forma else np.sin(np.pi * u ** 0.7) ** 1.2))[:, None]

    def tiron(d, seed, peso=1.0):         # la tela que llega a tope: un latigazo seco, el bofetón y el temblor que se queda
        t = seg(d)
        y = color(len(t), [(300, -12), (900, -2), (2500, 0), (6000, -4), (12000, -12)], seed, junto=0.5) * ((np.exp(-t / 0.007) + 0.35 * np.exp(-t / 0.045)) * cl(t / 0.0003))[:, None] * 1.5
        y += color(len(t), [(70, -6), (150, 0), (420, -1), (1100, -7), (3000, -14)], seed + 1, junto=0.7) * (np.exp(-t / (0.040 + 0.03 * peso)) * cl(t / 0.0010))[:, None] * 1.3 * peso
        y += tela(d, seed + 2, 0.4)[:len(t)] * (np.exp(-t / 0.13) * (0.5 + 0.5 * np.sin(PI2 * (3.3 * t) * 4) ** 2))[:, None] * 0.5
        return y

    def rayo(d, f0, f1, seed):            # un trazo de rotulador grueso: ¡zis!
        t = seg(d)
        return barrido(d, f0 * (f1 / f0) ** (t / d), 0.55, seed, 1) * (cl(t / 0.0015) * (1 - cl(t / d) ** 2))

    def acorde(ms, d, tau, br=1.0, ataque=0.012, seed=0, ancho=0.7, partes=9):   # cada nota, dos osciladores casi iguales a los dos lados; se oscurecen al apagarse
        t = seg(d)
        r = rnd(seed)
        y = np.zeros((len(t), 2))
        for i, (m, a) in enumerate(ms):
            for s in (-1, 1):
                f = float(hz(m)) * (1 + s * 0.0014)
                x = sum(np.sin(PI2 * f * j * t + r.uniform(0, 6)) / j ** 1.05 * np.exp(-t * (j - 1) / (tau * 3.2 * br)) for j in range(1, partes) if f * j < 12000)
                y += pan(x * a, s * ancho * (0.35 + 0.65 * i / len(ms)))
        return y * (np.exp(-t / tau) * cl(t / ataque))[:, None]

    def brillo(d, seed, n, m0=96, sube_=19):   # campanillas que corren de lado a lado
        x, r = np.zeros((int((d + 0.6) * SR), 2)), rnd(seed)
        esc = [0, 4, 7, 12, 16, 19]
        for i in range(n):
            u = (i + r.random()) / n
            m = m0 + esc[int(u * 5.99)] * sube_ / 19
            pega_l(x, pan(modos(0.5, [(hz(m), 1, r.uniform(0.05, 0.16)), (hz(m + 12), 0.3, 0.05)], i + seed, 0.0015), 1.7 * u - 0.85), u * d, r.uniform(0.3, 1) * (1 - 0.5 * u))
        return x

    def chapon(m, d, seed, br=1.0, tau=0.8):   # algo enorme de metal que se planta: suena a do, no a bomba
        f = float(hz(m))
        L = [(f * k_, a_, tau * q) for k_, a_, q in ((0.5, 0.9, 0.35), (1, 1.0, 0.6), (1.4983, 0.5, 0.5), (2, 0.8, 0.7), (2.52, 0.45, 0.6), (2.9966, 0.5, 0.6), (4.02, 0.5 * br, 0.6), (5.07, 0.4 * br, 0.5), (6.93, 0.3 * br, 0.4), (9.1, 0.22 * br, 0.3), (12.4, 0.15 * br, 0.22))]
        t = seg(d)
        return modos(d, L, seed, 0.0006, 0.8) * 0.5 + 0.9 * np.sin(PI2 * np.cumsum(float(hz(m - 12)) * (1 + 1.3 * np.exp(-t / 0.022))) / SR) * np.exp(-t / 0.16) * cl(t / 0.001)

    # ------------------------------------------------------------ LA LONA
    def panzada(d, seed):                 # la lona enorme que llega a tope: ¡FLOP!
        t = seg(d)
        y = tiron(d, seed, 1.3)
        y += color(len(t), [(60, -6), (110, 0), (240, -1), (600, -8), (1800, -18)], seed + 7, junto=0.6) * (cl(t / 0.012) * np.exp(-t / 0.13))[:, None] * 1.5
        return y + est(np.sin(PI2 * np.cumsum(78 * (1 + 0.8 * np.exp(-t / 0.05))) / SR) * np.exp(-t / 0.16) * cl(t / 0.004)) * 0.8

    # las letras grandes y las placas, y el golpe que alarma
    letra = lambda s, m: suma(np.tanh(0.8 * zas(0.5, s, 90, 0.08, 0.7)), marimba(m, 0.5, 1.0) * 0.8, marimba(m + 7, 0.5, 1.0) * 0.5, marimba(m + 12, 0.5, 1.0) * 0.4)  # noqa: E731
    sello = lambda s, m=67: suma(np.tanh(0.8 * zas(0.45, s, 96, 0.07, 0.5)), est(madera(m, 0.3, s + 1)) * 1.3, est(madera(m - 12, 0.3, s + 2)) * 1.0)  # noqa: E731

    def alarma():                         # una quinta que no casa, grave y seca
        x = np.tanh(0.8 * zas(0.8, 221, 70, 0.12, 0.7)) * 1.2
        t = seg(0.8)
        for f, a in ((233.1, 1.0), (329.6, 0.8), (466.2, 0.5), (698.5, 0.25)):
            x += est(np.tanh(2 * np.sin(PI2 * f * (1 - 0.05 * t) * t)) * a * 0.42 * np.exp(-t / 0.11) * cl(t / 0.002))
        return x + est(modos(0.8, [(932, 1, 0.045), (1319, 0.9, 0.035), (1980, 0.6, 0.02), (3100, 0.35, 0.010)], 223, 0.0003, 0.8)) * 0.75
    ladea = lambda x, p: est(x) @ np.diag([1 - 0.6 * max(0, p), 1 + 0.6 * min(0, p)])  # noqa: E731

    CALLE_ = ((0.0055, 0.20, 0.1), (0.0135, 0.13, -0.3), (0.031, 0.07, 0.5), (0.142, 0.060, -0.7), (0.205, 0.036, 0.7), (0.33, 0.018, -0.3))      # el suelo, la fachada y los bloques de enfrente

    def cam_(x, lejos=0.2, seco=1.0, seed=5):
        return sg.fftconvolve(est(x), IR(seco, lejos, 1.0, seed, 1.1, 0.22, CALLE_), axes=0)

    def roce(d, seed, f0=900, f1=2600, forma=None):   # cuerda que corre por el hormigón: cuanto más deprisa, más aguda; y los granitos que salta
        t = seg(d)
        u = t / d
        k = forma(u) if forma else np.sin(np.pi * u ** 0.8)
        y = barrido(d, f0 * (f1 / f0) ** cl(k), 0.75, seed) * (cl(k) ** 0.9 * lento(len(t), 30, seed + 1, 0.4))[:, None]
        pega_l(y, chasca(d, lambda v: float(np.interp(v, u, cl(k))), 170, seed + 2, (1300, 5200), (0.0004, 0.0018), 0.3, 0.25)[:len(t)], 0, 0.35)
        return y * cl((d - t) / 0.004)[:, None]

    def apagon(d=0.95):                    # el motor se queda sin corriente: el zumbido cae y se acaba
        t = seg(d)
        f = 100 * (0.20 + 0.80 * np.exp(-t / 0.30))
        ph = PI2 * np.cumsum(f) / SR
        y = sum(a_ * np.sin(k_ * ph + 0.4 * k_) for k_, a_ in ((1, 1.0), (2, 0.9), (3, 0.6), (4, 0.55), (6, 0.35), (8, 0.25), (11, 0.12)))
        return est(np.tanh(1.3 * y) * np.exp(-t / 0.36) * cl(t / 0.004)) + barrido(d, 900 * 0.25 ** (t / d), 0.7, 311) * (np.exp(-t / 0.28) * 0.5)[:, None]

    def pip(f, d=0.085):                   # pi
        t = seg(d)
        return est(np.tanh(1.6 * np.sin(PI2 * f * t)) * cl(t / 0.003) * cl((d - t) / 0.006))

    # ------------------------------------------------------------ EL CAMIÓN Y LA CALLE: la bocina de aire, los frenos, el diésel; el dedo en una pantalla, el libro
    def bocina(d, seed, notas=(55, 59, 62), br=1.0):   # la bocina de aire del camión: tres trompetas en sol mayor (es la dominante: pide seguir)
        t, r = seg(d), rnd(seed)
        y = np.zeros((len(t), 2))
        for i, m in enumerate(notas):
            f = float(hz(m)) * (1 - 0.035 * np.exp(-t / 0.030)) * (1 + 0.0018 * np.sin(PI2 * 31 * t + i))
            ph = PI2 * np.cumsum(f) / SR
            x = sum(np.sin(j * ph + r.uniform(0, 6)) * np.exp(-((np.log2(f.mean() * j) - 9.6) / 1.5) ** 2) for j in range(1, 20))
            y += pan(np.tanh(0.9 * x), (-0.3, 0.05, 0.35)[i % 3])
        y += barrido(d, 2600, 0.9, seed + 1) * 0.10
        return filtra(y * (cl(t / 0.018) * cl((d - t) / 0.06))[:, None], 130, 3800 * br, 1)

    def aire(d, seed, f=3200):             # los frenos de aire que sueltan: ¡pshhh!
        t = seg(d)
        return color(len(t), [(400, -22), (1200, -8), (f, 0), (7000, -3), (12000, -12)], seed, junto=0.5) * (cl(t / 0.004) * (np.exp(-t / (0.16 * d)) + 0.35 * np.exp(-t / (0.5 * d))) * cl((d - t) / 0.03))[:, None]

    def frenazo(d, seed):                  # las ruedas grandes que frenan: un quejido ronco que baja, no un coche de película
        t = seg(d)
        u = t / d
        fr = 690 * (1 - 0.26 * u) * (1 + 0.012 * np.sin(PI2 * 9 * t) + 0.006 * lento(len(t), 18, seed, 1.0, False))
        ph = PI2 * np.cumsum(fr) / SR
        x = np.tanh(1.6 * (np.sin(ph) + 0.55 * np.sin(1.503 * ph + 1) + 0.35 * np.sin(2.01 * ph + 2)))
        y = filtra(est(x), 380, 3000, 1) * (np.sin(np.pi * cl(u) ** 0.55) ** 1.3 * (0.75 + 0.25 * lento(len(t), 14, seed + 1, 0.5)))[:, None] * 0.55
        return y + color(len(t), [(200, -10), (600, -2), (1500, 0), (3800, -6), (9000, -18)], seed + 2, junto=0.5) * (np.sin(np.pi * u ** 0.6) * 0.8)[:, None]

    def diesel():                          # seis cilindros y cuatro tiempos: tres explosiones por vuelta. Las revoluciones salen de lo que corre y acelera el camión en la escena
        t = seg(0.12)
        ir = sum(a * np.sin(PI2 * f * t + 0.7 * i) * np.exp(-t / u) for i, (f, a, u) in enumerate([(47, 1.0, 0.034), (88, 0.9, 0.028), (134, 0.75, 0.022), (212, 0.62, 0.014), (330, 0.45, 0.010), (540, 0.34, 0.0065), (860, 0.26, 0.0045)]))
        ir += 0.30 * color(len(t), [(300, -30), (900, -6), (1700, 0), (3000, -3), (5000, -16), (9000, -34)], 7, 1) * np.exp(-t / 0.0035)      # el picado del gasoil
        V, AC = np.abs(np.array(CUR["vel"])), np.array(CUR["ac"])
        rpm = 640 + 620 * cl(V / 6.5) ** 0.8 + 210 * cl(AC / 3.0) - 60 * cl(-AC / 3.0) + 260 * cl(AC / 3.0) * cl(1 - V / 5)
        rpm = np.convolve(np.pad(rpm, 60, "wrap"), np.hanning(121) / 60, "same")[60:-60]
        fr = al(rpm) / 20
        fr *= max(1, round(fr.sum() / SR)) / (fr.sum() / SR)                                          # un número entero de explosiones: el final enlaza con el principio
        fa = np.cumsum(fr) / SR
        q = np.interp(np.arange(0.5, int(round(fa[-1]))), fa, np.arange(NF))
        r_ = rnd(9)
        q = np.clip(q + r_.normal(0, 0.0004 * SR, len(q)), 0, NF - 1).astype(int)
        tren = np.zeros(NF)
        np.add.at(tren, q, r_.normal(1, 0.16, 6)[np.arange(len(q)) % 6] * (1 + 0.08 * r_.standard_normal(len(q))))
        h = np.zeros(NF)
        h[:len(ir)] = ir
        y = sf.irfft(sf.rfft(tren) * sf.rfft(h), NF)
        gas = al(0.35 + 0.65 * cl((rpm - 640) / 900))
        y = y / (y.std() + 1e-12) * gas + color(NF, [(80, -14), (300, 0), (900, -5), (3000, -20), (8000, -36)], 11, 1) * (0.10 + 0.40 * (gas - 0.35))
        return filtra(np.tanh(y / 2.4) * 2.4, 55, None, 1)

    def tecla(seed, br=1.0):               # un dedo en una pantalla: toc
        return suma(est(modos(0.10, [(1180, 1, 0.009), (2450, 0.7 * br, 0.006), (4200, 0.35 * br, 0.003), (420, 0.7, 0.012)], seed, 0.0002, 0.7)), est(globito(520, 0.10)) * 0.30)

    def manotazo(seed):                    # y a manotazos: ¡plas!, plástico
        return suma(est(modos(0.3, [(210, 1, 0.030), (395, 0.9, 0.022), (720, 0.6, 0.014), (1480, 0.4, 0.007)], seed, 0.0005, 0.8)), np.tanh(0.8 * zas(0.3, seed + 1, 110, 0.05, 0.7)) * 0.8,
                    color(SR // 5, [(300, -6), (900, 0), (2200, -2), (6000, -10)], seed + 2, junto=0.7) * (np.exp(-seg(0.2) / 0.009) * cl(seg(0.2) / 0.0005))[:, None] * 0.9)

    def mec(f=(185, 233), d=0.15):         # no: mec
        t = seg(d)
        return filtra(est(sum(np.sign(np.sin(PI2 * k_ * t)) for k_ in f) * cl(t / 0.004) * cl((d - t) / 0.012)), 160, 2600, 2)

    def hoja(d, seed):                     # una página que se pasa: el papel que se dobla, corre y cae
        t = seg(d)
        u = t / d
        y = barrido(d, 1500 * (1 + 1.1 * np.sin(np.pi * u) ** 2), 0.9, seed) * (np.sin(np.pi * u ** 0.8) ** 0.9 * lento(len(t), 26, seed + 1, 0.55))[:, None]
        pega_l(y, chasca(d, lambda v: np.sin(np.pi * v), 120, seed + 2, (1800, 6500), (0.0003, 0.0014), 0.3, 0.1)[:len(t)], 0, 0.35)
        return y

    def portazo(seed):                     # el libro gordo que se cierra de golpe: ¡PUM!, con su bofetada de aire
        t = seg(0.7)
        y = np.tanh(1.1 * zas(0.7, seed, 82, 0.12, 0.8)) * 1.2
        y += color(len(t), [(90, -4), (180, 0), (420, -1), (1100, -5), (3000, -12), (8000, -22)], seed + 1, junto=0.7) * ((1.5 * np.exp(-t / 0.016) + 0.35 * np.exp(-t / 0.09)) * cl(t / 0.0006))[:, None] * 1.5
        pega_l(y, hoja(0.16, seed + 2), 0.02, 0.35)
        return y

    def silbido(d, seed, f0, f1):          # dos dedos en la boca: fiuu
        t = seg(d)
        u = t / d
        f = (f0 + (f1 - f0) * np.sin(np.pi * u) ** 0.8) * (1 + 0.004 * np.sin(PI2 * 24 * t))
        return est(np.sin(PI2 * np.cumsum(f) / SR) * np.sin(np.pi * u ** 0.7) ** 0.7) + barrido(d, f, 0.35, seed) * (np.sin(np.pi * u) ** 1.0)[:, None] * 0.25

    LIB, APP = N(ESC["libro"]), N(ESC["app"])
    suave = lambda y, s: np.convolve(np.pad(np.asarray(y, float), int(s * 200), "wrap"), np.hanning(2 * int(s * 200) + 1) / int(s * 200), "same")[int(s * 200):-int(s * 200)]  # noqa: E731     (a 200 Hz)
    FIN = TB.cambio                        # desde aquí el dron vuelve: se oye otra vez todo lo del principio
    nada_ = sm(TB.blanco - 0.02, TB.blanco + 0.25, tk) * (1 - sm(TB.aparta - 0.15, TB.aparta + 0.5, tk))     # «¿cuánto recuerdas?»: la mente en blanco; la calle se aparta
    oferta = sm(TB.cae9 - 0.2, TB.cae9 + 0.4, tk) * (1 - sm(FIN - 0.1, FIN + 1.4, tk))                       # en la oferta, lo de abajo está fuera de cuadro
    calla = 1 - 0.86 * nada_ - 0.80 * oferta
    dentro = sm(TB.monta - 0.15, TB.monta + 0.12, tk) * (1 - sm(TB.suelta - 0.05, TB.suelta + 0.35, tk))      # dentro de la cabina: la calle, por el cristal
    lejano = lambda k, d0, a, b, e=1.0: cl(d0 / np.maximum(1.0, suave(MET[k], 0.1)), a, b) ** e  # noqa: E731

    def por_cristal(x, k_=None):           # dentro de la cabina se oye lo de fuera sin agudos
        k_ = al(dentro if k_ is None else k_)[:, None]
        return x * (1 - k_) + filtra(x, None, 900, 1) * k_ * 0.75

    # ============================================================ 1 · LA PLAZA, DE DÍA (todo periódico con el vídeo): el rumor de la ciudad, coches lejos, gorriones, el aire
    pista["calle"] += color(NF, [(40, -3), (80, 0), (160, -3), (400, -9), (1100, -15), (2800, -22), (7000, -36)], 21, junto=0.35) * (lento(NF, 0.5, 23, 0.25) * dB(-38.0))[:, None]
    pista["calle"] += color(NF, [(90, -14), (200, -3), (480, 0), (1100, -5), (2400, -13), (6000, -26)], 24, junto=0.25) * (lento(NF, 0.42, 22, 0.40) * dB(-44.0))[:, None]
    r = rnd(33)
    for j in range(max(3, int(T.end / 5))):
        d, q = r.uniform(2.2, 3.4), r.uniform(0, T.end)
        u = seg(d) / d
        pega(pista["calle"], barrido(d, 420 * (1 + 0.5 * np.sin(np.pi * u)), 1.1, 300 + j) * (np.sin(np.pi * u) ** 2.2)[:, None] @ np.diag([1, 0.7] if j % 2 else [0.7, 1]), q, dB(-42.0))
    def gorrion(r, tipo):
        d = r.uniform(0.055, 0.10)
        t = seg(d)
        u = t / d
        f0 = r.uniform(3000, 3900)
        if tipo == 0:                      # chip: sube de golpe y cae
            f = f0 * (0.86 + 0.42 * np.exp(-((u - 0.28) / 0.22) ** 2) - 0.10 * u)
        elif tipo == 1:                    # cheep: dos jorobas
            f = f0 * (0.92 + 0.26 * np.exp(-((u - 0.2) / 0.13) ** 2) + 0.17 * np.exp(-((u - 0.68) / 0.15) ** 2))
        else:                              # chrrr: trino áspero
            f = f0 * (0.95 + 0.09 * np.sin(PI2 * 78 * t) + 0.12 * (1 - u))
        ph = PI2 * np.cumsum(f * (1 + 0.004 * r.standard_normal(len(t)))) / SR
        return (np.sin(ph) + 0.32 * np.sin(2 * ph + 0.7) + 0.10 * np.sin(3 * ph) + 0.05 * r.standard_normal(len(t))) * np.sin(np.pi * u ** 0.75) ** 0.8
    ave, r = np.zeros((NF, 2)), rnd(41)
    for j in range(int(T.end * 1.6)):       # donde más se oyen: en la terraza, con ella
        q, p_ = r.uniform(0, T.end), r.uniform(-0.9, 0.9)
        g = 0.35 + 0.65 * float(sm(TB.suelta + 0.5, TB.suelta + 1.5, q) * (1 - sm(TB.frena, TB.frena + 1, q)))
        for i in range(r.integers(1, 4)):
            pega(ave, pan(gorrion(r, int(r.integers(0, 3))), p_), q + i * r.uniform(0.12, 0.2), g * r.uniform(0.3, 1))
    ave = sf.irfft(sf.rfft(ave, axis=0) * sf.rfft(IR(0.4, 1.0, 1.0, 45, 1.1, 0.26, CALLE_)[:NF], NF, axis=0), NF, axis=0)
    pista["calle"] += ave / (np.abs(ave).max() + 1e-9) * dB(-29.0)
    pista["calle"] = por_cristal(pista["calle"]) * al(calla)[:, None]
    vel = np.linalg.norm(np.gradient(cam, ESC["paso"], axis=0), axis=1)                                     # el aire que barre: la velocidad del dron de verdad (él no suena)
    vel = np.convolve(np.pad(vel, 16, "wrap"), np.hanning(33) / 16, "same")[16:-16]
    k = cl(vel / 14) ** 0.8
    pista["aire"] += barrido(T.end, al(260 * 2 ** (2.3 * k)), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None] * al(dB(-52 + 18 * k) * sm(0.05, 0.20, k))[:, None]
    suc.append(["la plaza: ciudad, coches, gorriones", 0.0, -36, "calle"])

    # ============================================================ 2 · EL FUEGO (cada ventana, a su lado y a su distancia), EL CAMIÓN (motor y sirena) Y EL AGUA
    def incendio(seed, cerca):
        x = color(NF, [(25, -26), (55, -5), (95, 0), (190, 0), (300, -5), (480, -14), (900, -38)], seed, junto=0.55) * lento(NF, 1.1, seed + 1, 0.32)[:, None] * 0.62
        x += color(NF, [(120, -34), (260, -5), (480, 0), (900, -5), (1600, -13), (3000, -25), (6000, -40)], seed + 2, junto=0.25) * (lento(NF, 6, seed + 3, 0.42) * (0.27 + 0.27 * cerca))[:, None]
        x += color(NF, [(1500, -40), (3500, -8), (7000, 0), (11000, -5), (16000, -20)], seed + 4) * (lento(NF, 8, seed + 5, 0.5) * (0.04 + 0.05 * cerca))[:, None]
        y = np.zeros((NF, 2))
        pega(y, chasca(T.end - 0.51, lambda u: 1, 34, seed + 6, (1400, 8500)), 0.0, 0.17)
        pega(y, chasca(T.end - 0.51, lambda u: 1, 3, seed + 7, (500, 2600), (0.002, 0.009), 0.7), 0.0, 0.12)
        return x + np.tanh(y / 1.2) * 1.2 * (0.5 + 0.9 * cerca)[:, None]
    fk = np.array(CUR["fuego"])
    for seed, k_ in ((61, "fuegoI"), (71, "fuegoD")):
        x = incendio(seed, al(cl(1.3 - np.array(MET[k_]) / 16, 0.05, 1)))
        pista["golpes"] += pan(por_cristal(x), al(suave(0.75 * np.array(LADO[k_]), 0.15))) * al(dB(-28.5) * np.sqrt(np.maximum(0, fk)) * lejano(k_, 7.0, 0.15, 1.25, 0.85) * calla)[:, None]
    suc.append(["la casa que arde, dos ventanas", 0.0, -27, "golpes"])
    die = pan(diesel(), al(suave(0.75 * np.array(LADO["camion"]), 0.15)))
    salto = 1 - np.exp(-((tk - FIN) / 0.30) ** 2)                                                        # el cambio de tiempo, fuera de cuadro: que no se note en el motor
    pista["golpes"] += (die * (1 - 0.35 * al(dentro))[:, None] + filtra(die, None, 170, 1) * (0.6 * al(dentro))[:, None]) * al(dB(-28.0) * lejano("camion", 6.0, 0.13, 1.25, 0.75) * salto * (1 - 0.8 * nada_) * (1 - 0.65 * oferta))[:, None]
    suc.append(["el camión: seis cilindros, según corre", 0.0, -29, "golpes"])
    # la sirena: dos tonos (ni, no). Va con el reloj del cuento, así que al volver al principio cae en el mismo sitio; sube y baja un pelo según se acerca o se aleja
    c0, c1 = FIN - T.end, TB.llega - 0.15
    nS = int(round((c1 - c0) * SR))
    cS = c0 + np.arange(nS) / SR
    f = np.where(np.floor(cS / 0.54) % 2 < 1, 435.0, 580.0)
    f = np.convolve(np.pad(f, 240, "edge"), np.hanning(481) / 240, "same")[240:-240]
    dv = suave(np.gradient(suave(MET["sirena"], 0.1), ESC["paso"]), 0.15)
    f = f * (1 - cl(np.interp(cS % T.end, tk, dv) / 343, -0.025, 0.025))
    ph = PI2 * np.cumsum(f) / SR
    sir = np.tanh(1.5 * (np.sin(ph) + 0.25 * np.sin(2 * ph + 0.5) + 0.35 * np.sin(3 * ph + 1)))
    sir = filtra(est(sir), 380, 2400, 1) * (sm(c0, c0 + 1.6, cS) * (1 - sm(c1 - 0.45, c1, cS)))[:, None]
    X = np.zeros((NF, 2))
    pega(X, sir, c0)
    X = sf.irfft(sf.rfft(X, axis=0) * sf.rfft(np.pad(IR(0.55, 0.8, 1.0, 47, 1.1, 0.30, CALLE_), ((0, NF), (0, 0)))[:NF], NF, axis=0), NF, axis=0)
    X = pan(por_cristal(X), al(suave(0.7 * np.array(LADO["sirena"]), 0.2)))
    gancho = 1 - sm(2.6, 4.0, tk) + sm(T.end - 1.2, T.end, tk)
    pista["calle"] += X * al(dB(-35.5 + 3.5 * gancho - 4.0 * dentro) * lejano("sirena", 12.0, 0.30, 1.1, 0.6) * (1 - nada_))[:, None]
    suc.append(["la sirena: ni, no, ni, no…", 0.0, -33, "calle"])
    ag, va_, mc = np.array(CUR["agua"]), np.array(CUR["vapor"]), np.array(MET["canon"])
    x = color(NF, [(150, -40), (600, -20), (1500, -9), (3000, -3), (5500, 0), (9000, -2), (13000, -8)], 81) * (0.8 * lento(NF, 5, 82, 0.13))[:, None] + color(NF, [(60, -26), (130, -8), (250, 0), (450, -1), (800, -5), (1600, -13), (4000, -28)], 83, junto=0.3) * (0.55 * lento(NF, 3, 84, 0.22))[:, None]
    fuera = 1 - 0.9 * sm(TB.cae9 - 0.1, TB.cae9 + 0.5, tk)
    pista["medio"] += x * al(dB(-25.5) * ag * np.clip(12.0 / np.maximum(4, mc), 0.3, 1.2) ** 0.7 * fuera)[:, None]
    x = color(NF, [(900, -26), (2200, -8), (4800, 0), (9000, -3), (14000, -12)], 87, junto=0.1) * lento(NF, 4, 88, 0.35)[:, None]
    pista["medio"] += x * al(dB(-29.0) * va_ * fuera)[:, None]

    # ============================================================ 3 · ¡ARDE UNA CASA… Y LOS BOMBEROS, DANDO VUELTAS!: la bocina del camión, la llamarada, la sábana que sacude el vecino
    t = seg(0.95)
    x = suma(alarma() * 0.60, np.tanh(0.8 * zas(0.7, 97, 70, 0.12, 0.5)) * 0.8, bocina(0.50, 91) * 0.75, barrido(0.95, 340 * (1 + 1.4 * np.sin(np.pi * cl(t / 0.5)) ** 2), 0.8, 98) * (cl(t / 0.05) * np.exp(-t / 0.28))[:, None] * 0.9)
    put(cam_(x, 0.3), 0.0, -14.0, "libre", "fotograma 0: la bocina, la llamarada y el golpe que alarma", corta=0.9, fo=0.4)
    for i, e in enumerate(ESC["sabana"]):
        put(cam_(ladea(suma(tiron(0.30, 101 + 7 * (i % 9), 0.7), tela(0.34, 103 + 5 * (i % 7), 0.35, 1.0) * 0.8), 0.6 * e["lado"]), 0.12), e["t"], -25.0 + cerca(e["m"], 4.5, 1.0) + 20 * np.log10(e["k"]), "golpes", "la sábana: flap, flap" if i == 0 else None, fo=0.1)
    put(cam_(suma(est(madera(67, 0.3, 111)) * 1.1, marimba(79, 0.6, 0.9), est(modos(0.3, [(2300, 1, 0.012), (3700, 0.6, 0.008)], 113, 0.0003, 0.9)) * 0.4), 0.15), T.vueltas - 0.02, -19.0, "libre", "VUELTA 8: el contador salta", corta=0.45, fo=0.2)
    put(cam_(bocina(0.24, 115), 0.6, 0.7), T.a1 + 0.02, -25.5, "medio", "y el camión, lejos: meec", fo=0.06)
    d = TB.monta - TB.baja + 0.1
    u = seg(d) / d
    put(cam_(barrido(d, 1500 * 0.22 ** u, 0.75, 121) * (np.sin(np.pi * u ** 1.2) ** 1.1)[:, None], 0.2), TB.baja, -22.0, "medio", "el dron cae de la azotea a la cabina", fo=0.08)

    # ============================================================ 4 · SE LES HA APAGADO EL GPS: la pantalla se va, el dedo, el mec y los manotazos
    put(cam_(suma(apagon(0.7), est(modos(0.2, [(1900, 1, 0.010), (3200, 0.6, 0.006)], 131, 0.0003, 0.6)) * 0.35), 0.05), TB.apaga, -18.5, "libre", "el GPS se apaga: piuuu…", corta=0.6, fo=0.3)
    for i, e in enumerate(ESC["dedos"]):
        put(cam_(tecla(135 + i), 0.05), e["t"], -22.5, "medio", "toca la pantalla: toc, toc" if i == 0 else None, fo=0.02)
    put(cam_(mec(), 0.08), TB.toca + 0.06, -20.0, "libre", "GPS: mec", fo=0.02)
    for i, e in enumerate(ESC["manotazos"]):
        put(cam_(ladea(manotazo(141 + 4 * i), 0.5 * e["lado"]), 0.08), e["t"], -20.0 + i, "medio", "a manotazos: ¡plas, plas!" if i == 0 else None, fo=0.1)

    # ============================================================ 5 · CIEN VECES… MIRANDO LA PANTALLA: el contador corre; la casa pasa por detrás y ni la ven
    n_ = 9
    a, b = TB.cien - 0.30, TB.veces
    for i in range(n_):
        u = i / (n_ - 1)
        put(cam_(suma(est(madera(72 + 1.4 * i, 0.15, 151 + i)) * 0.9, marimba(72 + 12 * u, 0.25, 0.8) * 0.5), 0.06), a + (b - a) * u ** 0.85, -27.5 + 3.5 * u, "tono", "cien veces: el contador corre" if i == 0 else None, corta=0.14, fo=0.05)
    put(cam_(sello(163, 64), 0.1), TB.veces, -18.5, "libre", "100 VECES: sello", corta=0.45, fo=0.2)
    d = TB.suelta - TB.pasa + 0.35
    u = seg(d) / d
    put(cam_(barrido(d, 380 * (1 + 1.5 * np.sin(np.pi * u) ** 2), 0.8, 165) * (np.sin(np.pi * u ** 0.9) ** 1.4)[:, None] @ np.diag([0.8, 1.0]), 0.2), TB.pasa - 0.30, -21.5, "medio", "la casa que arde, detrás: fuuum", fo=0.1)
    put(cam_(suma(sello(167, 55), np.tanh(zas(0.5, 168, 58, 0.13, 0.4)) * 0.7, marimba(75, 0.5, 0.9) * 0.6), 0.15), TB.pasa - 0.05, -17.5, "libre", "¡ERA AQUÍ!", corta=0.5, fo=0.25)
    put(cam_(suma(marimba(72, 0.5, 0.9), marimba(60, 0.6, 0.8) * 0.7), 0.15), TB.pasa + 0.19, -21.0, "tono", "y se la pasan de largo: oh, oh", fo=0.2)

    # ============================================================ 6 · LA TERRAZA: LEES · SUBRAYAS · REPASAS… y te suena todo
    d = TB.llega4 - TB.suelta
    u = seg(d) / d
    put(cam_(barrido(d, 1100 * 0.38 ** u, 0.7, 171) * (np.sin(np.pi * u ** 0.8) ** 1.2)[:, None], 0.2), TB.suelta, -25.0, "medio", "suelta el camión y baja a la terraza", fo=0.1)
    for i, (q, m) in enumerate(((TB.lee, 72), (TB.subr, 76), (TB.repa, 79))):
        put(cam_(suma(marimba(m, 0.5, 0.9), est(globito(430 + 90 * i)) * 0.5, campana(m + 12, 0.5, 0.16, 0.4) * 0.25), 0.12), q, -19.5, "tono", "lees, subrayas, repasas: do, mi, sol" if i == 0 else None, fo=0.2)
    a, b = LIB["raya"]
    put(cam_(rayo(b - a, 900, 2100, 181), 0.05), a, -24.5, "medio", "el rotulador: ziiis", fo=0.05)
    a, b = LIB["pasa"]
    put(cam_(hoja(b - a, 183), 0.08), a, -22.5, "medio", "pasa la página", fo=0.05)
    x = np.zeros((int(1.5 * SR), 2))
    for i, m in enumerate((72, 76, 79, 84, 88)):
        pega_l(x, pan(campana(m, 1.0, 0.30, 0.5), 0.15 * (i - 2)), 0.085 * i, 0.8)
        pega_l(x, marimba(m, 0.4, 0.8), 0.085 * i, 0.6)
    put(cam_(x, 0.2), TB.reco, -19.0, "tono", "te suena todo: un arpegio contento", corta=1.3, fo=0.7)
    put(cam_(suma(campana(84, 0.9, 0.3, 0.6), campana(91, 0.8, 0.25, 0.5) * 0.7), 0.2), TB.todo, -22.0, "tono", fo=0.4)

    # ============================================================ 7 · CIERRA EL LIBRO… Y EN BLANCO: el golpe, el vacío y un reloj
    put(cam_(portazo(191), 0.25), LIB["pum"], -14.0, "libre", "el libro, de golpe: ¡PUM!", corta=0.8, fo=0.4)
    d = 0.75
    u = seg(d) / d
    put(cam_(barrido(d, 2400 * 0.10 ** (u ** 0.8), 0.6, 195) * (np.sin(np.pi * u ** 0.6) ** 1.2)[:, None] + est(np.sin(PI2 * np.cumsum(620 * 0.22 ** (u ** 0.7)) / SR) * np.sin(np.pi * u ** 0.5) ** 1.2) * 0.35, 0.25), TB.blanco - 0.02, -20.5, "medio", "la mente, en blanco: se vacía", fo=0.1)
    q, i = TB.blanco + 0.62, 0
    while q < TB.aparta - 0.12:
        put(cam_(suma(est(madera(84 if i % 2 else 89, 0.2, 197 + i)), est(modos(0.1, [(2900, 1, 0.006), (4300, 0.6, 0.004)], 199 + i, 0.0002, 0.6)) * 0.35), 0.35), q, -23.5, "medio", "un reloj: tic, tac" if i == 0 else None, corta=0.18, fo=0.06)
        q, i = q + 0.34, i + 1
    put(cam_(suma(sello(205, 52), marimba(51, 0.5, 0.7) * 0.5), 0.2), TB.blanco + 0.10, -20.5, "libre", "EN BLANCO", corta=0.45, fo=0.2)

    # ============================================================ 8 · NO TE LIMITES A LEER: fuera el libro. OBLÍGATE A RECORDAR: se enciende el móvil
    a, b = LIB["aparta"]
    put(cam_(roce(b - a + 0.05, 211, 420, 1100), 0.08), a, -21.5, "medio", "aparta el libro", fo=0.05)
    put(cam_(suma(rayo(0.09, 1500, 700, 213), mec((196, 233), 0.11) * 0.35), 0.08), T.leer - 0.02, -19.5, "libre", "LEER: zis…", corta=0.16, fo=0.03)
    put(cam_(suma(rayo(0.10, 1700, 800, 214), sello(215, 52) * 0.8), 0.08), T.leer + 0.09, -19.5, "libre", "…zas", corta=0.35, fo=0.15)
    x = np.zeros((int(1.2 * SR), 2))
    for i, (m, q) in enumerate(((79, 0.0), (84, 0.075), (91, 0.15))):
        pega_l(x, pan(campana(m, 0.9, 0.26, 0.6), 0.12 * (i - 1)), q, 0.8)
    put(cam_(suma(x, pan(globito(560), 0) * 0.4), 0.12), APP["enciende"], -20.0, "tono", "el móvil se enciende: ti-li-lin", corta=0.9, fo=0.5)
    put(cam_(suma(sello(221, 67), marimba(79, 0.6, 0.9) * 0.7, campana(84, 0.8, 0.24, 0.5) * 0.5), 0.15), T.recordar - 0.04, -18.0, "libre", "RECORDAR: ✓", corta=0.6, fo=0.3)

    # ============================================================ 9 · QUE TE PREGUNTEN: fallas (y el camión, por la calle cortada)… corriges… ¡y encuentras la SALIDA!
    for i, q in enumerate(APP["opciones"]):
        put(cam_(suma(est(globito(380 + 70 * i)), marimba((72, 74, 76, 79)[i], 0.3, 0.7) * 0.5), 0.06), q, -23.5, "tono", "cuatro opciones: pop, pop, pop, pop" if i == 0 else None, corta=0.16, fo=0.04)
    d = TB.para - TB.frena
    put(cam_(ladea(frenazo(d + 0.05, 231), 0.4 * lado("camion", TB.frena + 0.6)), 0.45, 0.8), TB.frena, -23.0, "medio", "el camión frena: ñiiic", fo=0.12)
    put(cam_(ladea(aire(0.55, 233), 0.4 * lado("camion", TB.para)), 0.4, 0.8), TB.para + 0.02, -23.5, "medio", "y suelta el aire: pshhh", fo=0.1)
    put(cam_(tecla(235, 1.2), 0.05), APP["toca"], -20.0, "libre", "el dedo: toc", corta=0.1, fo=0.03)
    for i, q in enumerate((0.0, 0.16)):
        put(cam_(mec((175, 220), 0.13 if i == 0 else 0.19), 0.1), APP["mal"] + q, -17.5 - i, "libre", "fallas: mec, mec" if i == 0 else None, fo=0.02)
    for i, e in enumerate(ESC["pitidos"]):
        put(cam_(ladea(pip(1046, 0.16), 0.5 * e["lado"]), 0.35, 0.8), e["t"], -25.5, "medio", "marcha atrás: pi, pi, pi" if i == 0 else None, fo=0.02)
    x = suma(rayo(0.20, 1000, 2400, 241) * 0.8, pan(marimba(76, 0.5, 0.9), -0.1))
    pega_l(x := np.pad(x, ((0, SR // 2), (0, 0))), suma(marimba(81, 0.6, 0.9), campana(88, 0.6, 0.2, 0.4) * 0.3), 0.14, 1.0)
    put(cam_(x, 0.1), APP["corr"], -19.0, "tono", "corriges: ris, ¡tin!", corta=0.8, fo=0.4)
    d = 0.9
    u = seg(d) / d
    put(cam_(barrido(d, 260 * 3.2 ** (u ** 0.8), 0.7, 245) * (np.sin(np.pi * u ** 0.9) ** 1.2)[:, None], 0.25), TB.sale - 0.25, -23.5, "medio", "y el camión arranca", fo=0.1)
    x = acorde(((55, 0.9), (60, 0.9), (64, 0.8), (67, 0.9), (72, 0.9), (76, 0.7)), 1.5, 0.45, 1.4, 0.006, 251) * 0.7 + np.tanh(0.8 * zas(1.5, 252, 82, 0.11, 0.8)) * 0.8
    for i, m in enumerate((79, 84, 88, 91)):
        pega_l(x, pan(campana(m, 1.3, 0.42, 0.6), 0.16 * (-1) ** i * i), 0.055 * i, 0.75)
    put(cam_(np.tanh(0.6 * x), 0.4), TB.bien - 0.02, -14.0, "libre", "¡SALIDA!: el acorde que sube", corta=1.3, fo=0.7)
    put(cam_(bocina(0.20, 255), 0.5, 0.8), TB.bien + 0.42, -24.5, "medio", "y la bocina, contenta: mec…", fo=0.05)
    put(cam_(bocina(0.30, 256), 0.5, 0.8), TB.bien + 0.68, -24.5, "medio", "…meeec", fo=0.08)
    d = TB.calles - TB.alza
    u = seg(d) / d
    put(cam_(barrido(d, 420 * 3.0 ** np.sin(np.pi * u * 0.8), 0.75, 259) * (np.sin(np.pi * u) ** 1.2)[:, None], 0.2), TB.alza, -23.5, "medio", "el dron alza el vuelo detrás del camión", fo=0.1)

    # ============================================================ 10 · ¿CUÁNTAS CALLES TE SABES TÚ SIN GPS?: la placa sin nombre, las letras, y el agua, que por fin llega
    put(cam_(suma(est(modos(0.6, [(523, 1, 0.10), (1310, 0.6, 0.05), (2790, 0.35, 0.02)], 261, 0.0004, 0.9)), est(madera(60, 0.3, 262)) * 0.8), 0.2), TB.calles, -19.0, "libre", "la placa de la calle: ¡clonc!", corta=0.5, fo=0.25)
    put(cam_(letra(265, 67), 0.15), T.sin - 0.02, -18.0, "libre", "¿SIN GPS?", corta=0.45, fo=0.2)
    for i, (m, q) in enumerate(((67, 0.0), (71, 0.0), (74, 0.15), (79, 0.15))):                              # un acorde que se queda en el aire
        put(cam_(suma(campana(m, 1.2, 0.45, 0.5), marimba(m, 0.6, 0.8) * 0.7), 0.2), T.gps8 + q, -22.0, "tono", "la pregunta, en el aire" if i == 0 else None, fo=0.6)
    put(cam_(suma(tiron(0.4, 271, 1.1), barrido(0.4, 500 * 5 ** (seg(0.4) / 0.4), 0.8, 272) * np.exp(-seg(0.4) / 0.12)[:, None]), 0.25), TB.agua, -21.0, "medio", "el cañón: ¡fsss!", fo=0.15)
    put(cam_(suma(color(SR // 2, [(300, -10), (900, -2), (2600, 0), (6000, -3), (12000, -12)], 275, junto=0.3) * (cl(seg(0.5) / 0.01) * np.exp(-seg(0.5) / 0.14))[:, None], np.tanh(0.7 * zas(0.5, 276, 60, 0.12, 0.3)) * 0.6), 0.3), TB.da, -20.5, "medio", "el agua llega a la ventana: ¡chsss!", fo=0.15)
    put(cam_(ladea(aire(0.5, 279), 0.3), 0.3, 0.8), TB.llega + 0.05, -25.5, "medio", "el camión se para en la puerta", fo=0.1)
    put(cam_(pan(globito(330), -0.1), 0.1), TB.comenta, -17.5, "libre", "COMENTA: pop, pop")
    put(cam_(pan(globito(470), 0.12), 0.1), TB.comenta + 0.095, -18.5, "libre")
    d = 0.9
    t = seg(d)
    put(cam_(color(len(t), [(500, -18), (1500, -4), (3500, 0), (8000, -6), (14000, -16)], 281, junto=0.3) * (cl(t / 0.08) * np.exp(-t / 0.28))[:, None], 0.3), TB.fuera - 0.05, -24.0, "medio", "y se apaga", fo=0.2)

    # ============================================================ 11 · LA VENTA: se suelta el rollo y la lona cae a tramos: ¡BOMBERADOS! · la frase · 11,90 € · AL MES
    t = seg(0.30)
    x = suma(barrido(0.30, 700 * 4.5 ** (t / 0.30), 0.6, 441) * (np.sin(np.pi * (t / 0.30) ** 0.8) ** 1.1)[:, None], est(modos(0.12, [(340, 1, 0.014), (900, 0.7, 0.008), (2300, 0.4, 0.004)], 403, 0.0003, 1.0)))
    put(cam_(x, 0.25), TB.cae9 - 0.06, -19.5, "medio", "se suelta el rollo: ¡rrris!", fo=0.1)
    LO, LV = ESC["lona"], np.gradient(np.array(CUR["lona"]), ESC["paso"]) * ESC["alto"]                   # metros por segundo que cae la lona
    LV = np.convolve(np.pad(np.maximum(0, LV) * (tk < TB.vuelve), 6, "wrap"), np.hanning(13) / 6, "same")[6:-6]
    v = al(cl(LV / 14) ** 0.7)
    x = color(NF, [(90, -7), (190, 0), (480, -1), (1300, -3), (3600, -6), (9000, -17)], 451, junto=0.45) * ((0.45 + 0.55 * np.abs(np.sin(np.pi * np.cumsum(7 + 9 * v) / SR))) * lento(NF, 12, 452, 0.35) * v)[:, None]
    pista["lona"] += x * dB(-20.5)
    suc.append(["la lona cae: a tramos", round(float(TB.cae9), 4), -21, "lona"])
    for i, (q, g) in enumerate(((LO["marca"], -17.0), (LO["lema"], -22.0), (LO["linea2"], -22.0), (LO["precio"], -20.0), (LO["mes"], -21.0))):      # y cada tramo llega a tope: ¡flop!
        put(cam_(panzada(0.8, 461 + 9 * i) if i in (0, 3) else tiron(0.6, 461 + 9 * i, 1.2), 0.4), q, g, "lona", "cada tramo llega a tope: ¡flop!" if i == 0 else None, fo=0.3)
    VB, VP, VM = LO["marca"], LO["precio"], LO["mes"]
    d = 2.2                                # ¡BOMBERADOS!: el acorde grande y alegre
    x = acorde(((48, 1.0), (55, 0.8), (60, 0.9), (64, 0.8), (67, 0.9), (72, 0.9), (76, 0.7), (79, 0.6), (84, 0.45), (88, 0.3)), d, 0.75, 1.5, 0.004, 465, 0.8, 11) * 0.8
    x += est(chapon(48, d, 466, 0.8, 0.8)) * 0.9 + np.tanh(0.8 * zas(d, 467, 74, 0.13, 0.8)) * 0.8
    for i, (m, a_) in enumerate(((79, 0.9), (84, 0.8), (88, 0.8), (91, 0.8), (96, 0.5))):
        pega_l(x, pan(campana(m, 1.7, 0.55), (-1) ** i * 0.17 * i), 0.004 * i, a_ * 0.9)
    put(cam_(np.tanh(0.45 * x), 0.5), VB, -12.0, "libre", "¡BOMBERADOS!: el acorde grande", corta=d, fo=1.0)
    put(brillo(0.8, 469, 24), VB + 0.12, -25.5, "tono", "brillo en BOMBERADOS")
    for i, (q, m) in enumerate(((LO["lema"], 67), (LO["linea2"], 72))):                                # las dos líneas de la frase: una nota cada una
        put(cam_(suma(marimba(m, 0.6, 0.8), marimba(m + 7, 0.6, 0.7) * 0.6), 0.2), q, -22.5, "tono", "la frase, línea a línea" if i == 0 else None, fo=0.2)
    a, b = max(T.adiccion - 0.35, VP - 1.4), VP      # sube hacia el precio: el aire se tensa
    d = b - a
    t = seg(d)
    u = t / d
    x = acorde(((55, 0.8), (62, 0.8), (67, 0.8), (71, 0.7), (74, 0.6), (79, 0.5)), d, 9, 1.0, 0.05, 481) * (0.2 + 0.8 * u ** 1.6)[:, None]
    x += barrido(d, 500 * 12 ** (u ** 1.4), 0.6, 482) * (3.2 * u ** 3)[:, None]
    put(x * cl((d - t) / 0.012)[:, None], a, -28.5, "medio", "empuja hacia el precio", fo=0.012)      # (a −25 tapaba «adicción. Por» en el altavoz de un móvil)
    d = 1.9
    x = est(chapon(60, d, 491, 1.3, 0.9)) + est(chapon(48, d, 492, 0.9, 0.7)) * 0.7 + acorde(((48, 0.9), (60, 0.8), (67, 0.7), (72, 0.8), (76, 0.7), (79, 0.6), (84, 0.5)), d, 0.55, 1.6, 0.003, 493) * 0.55 + np.tanh(0.8 * zas(d, 494, 70, 0.15, 1.1)) * 1.1
    for i, (m, a_) in enumerate(((84, 0.8), (91, 0.9), (96, 0.9), (100, 0.7))):
        pega_l(x, pan(campana(m, 1.6, 0.5, 0.9), (-1) ** i * 0.2 * i), 0.003 * i, a_ * 0.8)
    pega_l(x, brillo(0.5, 498, 18), 0.12, 0.22)
    put(cam_(np.tanh(0.55 * x), 0.45), VP, -11.5, "libre", "11,90 €: ¡GOLPE!", corta=d, fo=0.9)
    d = 2.2                                # AL MES: el último tramo, y la campana
    x = est(chapon(60, d, 511, 1.6, 1.0)) * 0.6 + np.tanh(zas(d, 512, 84, 0.09, 0.9)) * 0.7
    for i, (m, a_, tau) in enumerate(((72, 0.8, 0.5), (79, 0.8, 0.6), (84, 1.0, 0.8), (88, 0.8, 0.8), (91, 0.85, 0.9), (96, 0.7, 0.9), (100, 0.45, 0.8), (103, 0.35, 0.7))):
        pega_l(x, pan(campana(m, d - 0.1, tau, 0.8), (-1) ** i * 0.09 * i), 0.004 * i, a_ * 0.42)
    pega_l(x, brillo(0.8, 514, 34), 0.10, 0.22)
    put(cam_(np.tanh(x * 0.62), 0.4), VM, -13.0, "libre", "AL MES: campana de oro", corta=2.0, fo=1.0)
    ve = al(sm(LO["mes"] - 0.2, LO["mes"] + 0.3, tk) * (1 - sm(TB.vuelve + 0.3, TB.vuelve + 1.2, tk)))   # desenrollada del todo, respira con el viento
    x = color(NF, [(120, -6), (260, 0), (700, -2), (1800, -4), (4500, -9), (10000, -20)], 551, junto=0.35) * ((0.35 + 0.65 * np.abs(np.sin(np.pi * np.cumsum(2.6 + 1.1 * lento(NF, 1.2, 552, 0.6, False)) / SR)) ** 3) * lento(NF, 8, 553, 0.4) * ve)[:, None]
    pista["lona"] += x * dB(-33.0)

    # ============================================================ 12 · ¡MÁNDASELO!: sale como un mensaje y vuela, de papel, hasta la rotonda. Y el camión sigue dando vueltas
    d = 0.55
    t = seg(d)
    u = t / d
    x = barrido(d, 700 * 5 ** (u ** 0.8), 0.6, 521) * (np.sin(np.pi * u ** 0.55) ** 1.4)[:, None] * np.stack([cl(1.2 - 0.6 * u), cl(0.45 + 0.6 * u)], 1)
    f = 520 * 2.4 ** (u ** 0.7)
    x += est(np.sin(PI2 * np.cumsum(f) / SR) + 0.3 * np.sin(PI2 * 2 * np.cumsum(f) / SR)) * (np.sin(np.pi * u ** 0.6) ** 1.6)[:, None] * 0.45
    put(x, T.mandaselo - 0.02, -19.5, "medio", "¡mándaselo!: fiuuu", fo=0.03)
    d = 1.1
    t = seg(d)
    u = t / d
    put(cam_(barrido(d, 240 * 4.5 ** np.sin(np.pi * u * 0.75), 0.8, 531) * (np.sin(np.pi * u ** 0.9) ** 1.2)[:, None], 0.2), TB.vuelve, -26.0, "medio", "el dron vuelve a la rotonda", fo=0.05)
    va, vb_ = ESC["avion"]
    u = seg(vb_ - va) / (vb_ - va)
    put(cam_(barrido(vb_ - va, 1500 * (1 + 0.25 * np.sin(PI2 * 2.2 * u)), 0.5, 541) * (np.sin(np.pi * u) ** 0.8 * (0.6 + 0.4 * np.sin(PI2 * 7 * u)))[:, None], 0.15), va, -30.0, "medio", "el avión de papel", fo=0.05)
    put(cam_(bocina(0.18, 561), 0.5, 0.8), T.rotondas + 0.42, -25.0, "medio", "y la bocina, otra vez: mec…", fo=0.05)
    put(cam_(bocina(0.34, 562), 0.5, 0.8), T.rotondas + 0.67, -24.0, "medio", "…meeec", fo=0.1)
    for i, m in enumerate((60, 67)):       # y las dos señales del principio, otra vez
        put(cam_(suma(est(madera(m, 0.25, 571 + i)), marimba(m, 0.4, 0.8) * 0.6), 0.1), T.end - 0.30 + 0.05 * i, -22.0, "tono", "¡AQUÍÍÍ!, VUELTA 7" if i == 0 else None, fo=0.1)

    # ============================================================ 13 · MEZCLA (en el nivel final)
    pista["calle"] *= dB(2.0 - 3.5 * sig)[:, None]                                                   # la calle: honda con la voz, viva en sus huecos
    # los picos secos se redondean solos (saturación suave): igual de fuertes al oído, sin que el limitador hunda lo demás
    for k_, a_ in (("libre", 0.62), ("medio", 0.45), ("lona", 0.40), ("golpes", 0.35)):
        pista[k_] = a_ * np.tanh(pista[k_] / a_)
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]
    bula = np.zeros(nc)                   # los golpes con permiso para pisar la voz un instante
    for q, d_, g in SECOS + [(0.0, 0.07, 11), (T.vueltas, 0.04, 4), (TB.apaga, 0.08, 5), (TB.toca + 0.06, 0.05, 5), (TB.veces, 0.04, 4), (TB.pasa - 0.03, 0.06, 6), (LIB["pum"], 0.09, 10), (TB.blanco + 0.10, 0.04, 3), (T.leer + 0.09, 0.05, 4), (T.recordar, 0.05, 4), (APP["mal"], 0.06, 6), (TB.bien, 0.07, 7), (TB.calles, 0.05, 4), (T.sin, 0.04, 4), (TB.da, 0.06, 4), (TB.cae9, 0.12, 4), (VB, 0.05, 4), (VP, 0.05, 8), (VM, 0.05, 5)]:
        z = (tc - q + T.end / 2) % T.end - T.end / 2
        bula = np.maximum(bula, g * sm(-0.05, -0.02, z) * (1 - sm(d_, d_ + 0.09, z)))

    def cede(x, m, mb, mira, vuelve=0.35, k_=(None, None, None), sua=4, bu=1.0):   # m y mb: cuántos dB por debajo de la voz (en total y en su banda)
        Ek, Eb, hay = (a_ if a_ is not None else b_ for a_, b_ in zip(k_, (ek, eb, sm(0.2, 0.75, habla))))
        X = sf.rfft(x, axis=0) * suelo
        x, b = sf.irfft(X, NF, axis=0), sf.irfft(X * HB, NF, axis=0)
        x = x - b
        ga = np.minimum(0, np.minimum(0, 10 * np.log10(Ek / cada(filK(x + b))) - m) * hay + bula * bu)
        gb = np.minimum(0, np.minimum(ga, np.minimum(0, 10 * np.log10(Eb / cada(b)) - mb) * hay + bula * bu))
        out = []
        for y, g in ((x, ga), (b, gb)):
            g = np.tile(g, 2)
            for i in range(1, 2 * nc):    # cede deprisa, vuelve despacio (dB por centésima); dos vueltas: el final sabe lo que pasa al principio
                g[i] = min(g[i], g[i - 1] + vuelve + bula[i % nc])
            g = gau(np.maximum(g[nc:], -18), sua)
            out.append(y * dB(np.interp(ts, tc, g, period=T.end))[:, None])
        print(f"sfx: {mira} cede {-ga[habla > 0.6].mean():.1f} dB de media con la voz ({-ga.min():.1f} como mucho, en {tc[ga.argmin()]:.2f} s)")
        return out[0] + out[1]
    # LA MARCA se tiene que entender hasta en un móvil: mientras dice «¡Bomberados!», lo demás se aparta (en el vídeo de la CGP, transcribiendo la mezcla sin graves, se oía «pomperados»)
    b8 = next((w["end"] for w in LINES[8]["words"]), T.marca + 0.8)
    k8 = sm(T.marca - 0.06, T.marca + 0.02, ts) * (1 - sm(b8 - 0.10, b8 + 0.15, ts))
    for k_, q in (("medio", -8.0), ("lona", -5.0), ("tono", -5.0), ("libre", -3.0)):
        pista[k_] *= dB(q * k8)[:, None]
    fondo = cede(sum(pista[k_] for k_ in ("golpes", "tono", "calle", "aire")), 10.5, 11.0, "lo seguido")
    med = cede(pista["medio"] + pista["lona"], 8.0, 9.5, "lo que pasa una vez", 1.0)
    lib = cede(pista["libre"], 6.0, 8.0, "lo que manda un instante", 0.8)
    y = cede(fondo + med + lib, 9.5, 12.0, "todo junto", 1.0)
    y *= dB(-5.0 * k8 - 4.0 * sm(T.mandaselo - 0.06, T.mandaselo + 0.02, ts) * (1 - sm(T.quien10 - 0.06, T.quien10 + 0.06, ts)) - 5.0 * sm(T.marca - 0.05, T.marca + 0.01, ts) * (1 - sm(VB - 0.012, VB - 0.002, ts)))[:, None]      # y la «B», limpia, hasta que cae el acorde

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.74 - vp, 0.26), 0.95 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    # el AAC del vídeo se pasa del techo en los golpes más secos: en su primer instante se les deja menos sitio
    tq = np.arange(len(vp)) / 1000
    for q, cae in ((0.0, 1.2), (LIB["pum"], 1.5), (TB.bien, 1.0), (VB, 2.0), (VP, 1.5), (VM, 1.2)):
        techo = techo * dB(-cae * sm(q - 0.012, q - 0.004, tq) * (1 - sm(q + 0.05, q + 0.12, tq)))
    for _ in range(3):
        pk = picos(y)
        g = np.minimum(1, techo[:len(pk)] / np.maximum(pk, 1e-9))
        g = np.min([np.roll(g, j) for j in range(-4, 5)], 0)
        g = np.convolve(np.pad(g, 8, "wrap"), np.hanning(9) / 4, "same")[8:-8]
        if _ == 0:
            print(f"sfx: limitador, como mucho {20 * np.log10(g.min()):.1f} dB en {g.argmin() / 1000:.2f} s; más de 3 dB durante {(g < 0.708).sum()} ms")
        y *= np.interp(ts * 1000, np.arange(len(g)) + 0.5, g, period=len(g))[:, None]

    # ------------------------------------------------------------ se deshace lo que hará compose.py y se escribe; después del último fotograma, otra vez el principio
    salida = 1 / (SV * GAN * (1 - 0.6 * np.interp(ts, tm, env)))

    def escribe(nombre, x):
        x = x * salida[:, None]
        x = np.concatenate([x, x[:N2 - NF]])
        x[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]
        if np.abs(x).max() > 1:
            print(f"sfx: {os.path.basename(nombre)}: {(np.abs(x) > 1).sum()} muestras por encima de 1 (recorte), pico {np.abs(x).max():.2f}")
        with wave.open(nombre, "wb") as wv:
            wv.setnchannels(2)
            wv.setsampwidth(2)
            wv.setframerate(SR)
            wv.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    escribe(path, y)
    if os.environ.get("PISTAS"):
        os.makedirs(os.environ["PISTAS"], exist_ok=True)
        for k_, x in dict(fondo=fondo, medio=med, libre=lib, calle=pista["calle"], aire=pista["aire"], lona=pista["lona"]).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
