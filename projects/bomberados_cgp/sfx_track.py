# Efectos de «¡Abajo cortan la luz… y arriba revientan las bombillas!» (el neutro en la CGP; ficha de Adrián del SÁBADO 2, vídeo 1).
# El sonido cuenta lo mismo que la imagen: mal quitado el neutro, la red se desmadra y todo revienta; bien quitado (R, S, T y el último, el neutro)… no pasa NADA.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js y rotulos.js (los que pintan la escena) y de ahí salen T, S.TB, cada bombilla, cada losa, cada letra y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero.
# Todo está AFINADO A LA RED: el zumbido de la luz (100 Hz) es el sol, y la música va en sol: miedo en menor, y mayor cuando vuelve la luz.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_cgp --sfx  → out/sfx.wav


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
    tk = np.minimum(np.arange(len(CUR["sin"])) * ESC["paso"], T.end)
    fin = lambda i: LINES[i - 1]["end"]  # noqa: E731

    # ------------------------------------------------------------ ladrillos
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731
    hz = lambda m: 100 * 2 ** ((np.asarray(m, float) - 43) / 12)  # noqa: E731    afinado a la red: sol2 (43) = 100 Hz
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

    PISTAS = ("calle", "red", "traca", "golpes", "tono", "musica", "medio", "libre", "fijo")   # según cuánto cede cada una con la voz: «medio» poco; «traca» se cuela entre las sílabas; «libre» (los golpes que mandan un instante) casi nada; «fijo», nada
    pista = {k: np.zeros((NF, 2)) for k in PISTAS}
    suc = []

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
        if n:
            suc.append([n, round(float(at) % T.end, 4), round(float(lu), 1), p])
        return x

    def IR(seco, lejos, rebote, seed, d=1.1, tau=0.24, primeros=((0.0043, 0.20, 0.1), (0.041, 0.20, 0.6), (0.058, 0.16, -0.65), (0.112, 0.09, 0.8), (0.171, 0.06, -0.8))):   # la calle: suelo, dos fachadas que devuelven el golpe y un rastro corto; lejos: 0 aquí … 1 al fondo
        t = seg(d)
        h = color(len(t), [(150, -14), (400, -2), (1200, 0), (3000, -4), (7000, -16)], seed) * (np.exp(-t / tau) * cl((t - 0.015) / 0.05))[:, None] * (0.0022 + 0.011 * lejos) * rebote
        for q, a, pp in ((0.0, seco, 0),) + tuple(primeros):
            i = int(q * SR)
            h[i:i + (8 if q else 1)] += pan(np.hanning(10)[1:-1] / 4.5 * a * rebote, pp) if q else pan(np.ones(1) * a, 0)
        return h

    def campo(x, seco=1.0, lejos=0.0, seed=5, rebote=1.0):
        return sg.fftconvolve(est(x), IR(seco, lejos, rebote, seed), axes=0)

    def salon(x, k=1.0):                  # dentro del piso: paredes cerca, muebles
        return sg.fftconvolve(est(x), IR(1.0, 0.8, k, 6, 0.5, 0.085, ((0.0043, 0.26, 0.4), (0.0091, 0.22, -0.5), (0.0142, 0.16, 0.7), (0.0197, 0.12, -0.7))), axes=0)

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
            voz += 0.17 * ((ts > w["start"]) & (ts < w["end"] - 0.02)) * (np.sin(PI2 * 220 * ts) + 0.8 * np.sin(PI2 * 700 * ts) + 0.3 * np.sin(PI2 * 2300 * ts)) * np.interp(ts, tm, 1 + 0.41 * env)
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
    sk, sb = cerr(vk, 2, 3), cerr(vb, 2, 3)                                                           # la misma voz, sílaba a sílaba: para la traca
    silaba = gau(cl((10 * np.log10(sk) - (p90 - 20)) / 10), 2)
    sk, sb = (np.maximum(e, np.percentile(e, 88) * 10 ** -0.9) for e in (sk, sb))
    sigue = gau(-cerr(-cerr(habla, 22, 22), 22, 22), 7)                                               # sin contar las pausas de menos de 0,45 s
    sig = np.interp(ts, tc, sigue, period=T.end)

    # ============================================================ 1 · LA CALLE AL ANOCHECER (todo periódico con el vídeo)
    sin = np.array(CUR["sin"], float)
    cercaA = cl(14.5 / np.maximum(np.array(MET["casaA"]), 6), 0, 1.4) * (1 - sm(TB.pum + 0.05, TB.pum + 0.45, tk) * (1 - sm(TB.casa, TB.casa + 1.2, tk)))      # cuánto se oye la casa A: al cruzar la placita, nada
    lio = sin * cl(cercaA)                                                                            # 1: la casa A, desmadrada, delante
    calma = 1 - 0.88 * np.convolve(np.pad(lio, 60, "wrap"), np.hanning(121) / 60, "same")[60:-60]
    aire = color(NF, [(50, -24), (110, -9), (220, -1), (420, 0), (900, -6), (1800, -14), (4000, -22), (9000, -34)], 21, junto=0.25) * lento(NF, 0.5, 22, 0.35)[:, None]
    hojas = color(NF, [(900, -40), (2200, -10), (4200, 0), (7000, -2), (11000, -10), (16000, -26)], 23, junto=0.1) * (lento(NF, 0.5, 24, 0.7))[:, None]
    ciudad = color(NF, [(60, -8), (120, 0), (260, -2), (500, -9), (1100, -22), (3000, -44)], 25, junto=0.5) * lento(NF, 0.25, 26, 0.5)[:, None]          # coches lejos, detrás de las casas
    pista["calle"] += aire * dB(-45) + hojas * dB(-55) + ciudad * dB(-43)
    # GRILLOS: cada uno en su sitio, con su nota y su paso (un número entero de cantos en todo el vídeo: sin costura)
    gri = np.zeros((NF, 2))
    for i, (f0, per, p, g) in enumerate(((4310, 0.52, -0.75, 1.0), (4720, 0.44, 0.55, 0.75), (4480, 0.61, 0.95, 0.5), (4980, 0.49, -0.25, 0.32), (4150, 0.70, 0.2, 0.28))):
        r, nn = rnd(40 + i), int(round(T.end / per))
        t = seg(0.10)
        for j in range(nn):
            x = sum(np.sin(PI2 * f0 * t) * np.exp(-((t - 0.012 - 0.0265 * q) / 0.0062) ** 2) * (0.7, 0.9, 1.0)[q] for q in range(3))
            if r.random() < 0.86:
                pega(gri, pan(x * (1 + 0.10 * np.sin(PI2 * 2 * f0 * t)), p), (j + 0.4 * r.random() * 0.25) * T.end / nn, g * r.uniform(0.7, 1))
    gri = sf.irfft(sf.rfft(gri, axis=0) * sf.rfft(IR(1, 0.7, 1, 45)[:NF], NF, axis=0), NF, axis=0)
    canta = calma ** 3 * (0.55 + 0.45 * sm(TB.examen, TB.examen + 0.9, tk)) * (1 - 0.6 * sm(TB.cgp - 0.3, TB.cgp + 0.3, tk) * (1 - sm(TB.pulso1 + 0.6, T.volver, tk))) * (1 - 0.85 * sm(TB.vuelve, TB.marca, tk))
    pista["calle"] += gri / np.abs(gri).max() * dB(-27) * al(canta)[:, None]
    pista["calle"] *= al(0.45 + 0.55 * calma)[:, None]
    # el dron: el aire en la cara, con su velocidad de verdad
    P = np.array(ESC["cam"], float)
    vel = np.linalg.norm(np.gradient(P, ESC["paso"], axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 16, "edge"), np.hanning(33) / 16, "same")[16:-16]
    k = cl(vel / 26) ** 0.75
    x = barrido(T.end, al(230 * 2 ** (2.6 * k)), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None]
    pista["calle"] += x * al(dB(-51 + 25 * k) * sm(0.03, 0.14, k))[:, None]
    suc.append(["la calle: aire, grillos, ciudad lejos", 0.0, -40, "calle"])

    # ============================================================ 2 · LA RED DESMADRADA (casa A): 100 Hz y sus armónicos, que laten con la luz floja
    f1 = round(100 * T.end) / T.end                                                                   # ≈ 100 Hz, con un número entero de vueltas en el vídeo
    fl = al((np.array(CUR["floja"]) - 128) / 16)                                                      # −1 … 1 mientras tiembla la columna del centro
    late = 1 + al(sin) * (0.42 * cl(fl, -1, 1) + 0.12 * np.sin(PI2 * round(7.3 * T.end) / T.end * ts))
    zum = np.zeros(NF)
    r = rnd(61)
    for k_, a in ((1, 0.9), (2, 1.0), (3, 0.62), (4, 0.55), (5, 0.30), (6, 0.46), (7, 0.18), (8, 0.26), (10, 0.22), (12, 0.20), (14, 0.10), (16, 0.14), (18, 0.10), (22, 0.08), (26, 0.06), (32, 0.045)):
        zum += a * np.sin(PI2 * k_ * f1 * ts + r.uniform(0, 6))
    zum = np.tanh(0.9 * zum * late) + 0.30 * np.sin(PI2 * round(149.2 * T.end) / T.end * ts) * late            # y una quinta que no casa: algo va mal
    zum += 0.10 * filtra(rnd(62).standard_normal(NF), 2500, 9000) * np.abs(np.sin(PI2 * f1 / 2 * ts)) ** 8 * 3 * late     # la corona: un siseo a golpes de red
    zum /= np.sqrt((zum ** 2).mean())
    ab = al(np.maximum(1e-3, lio))
    # dentro del salón manda la lámpara: el zumbido de la calle se queda fuera
    dentro = sm(T.sin3 + 0.1, T.piso, ts) * (1 - sm(TB.examen, T.examen, ts))
    pista["red"] += pan(zum, 0.35 * al(LADO["casaA"])) * (dB(-30.0) * ab ** 1.3 * (1 - 0.65 * dentro) * (ts < T.examen + 1) + dB(-26.0) * ab ** 1.3 * (ts > TB.casa))[:, None] * (1 + 0.5 * al(CUR["fogonazo"]))[:, None]
    # el arranque: al sacar el neutro la red coge aire (lo pone el sonido de la frase 10) y aquí ya está arriba
    suc.append(["zumbido de red desmadrado", 0.0, -28, "red"])

    # ============================================================ 3 · LAS BOMBILLAS QUE REVIENTAN: cada una, un «¡pac!» distinto
    def pac(seed, gordo=0.0):             # el arco que chasca, el vidrio fino que se parte y el vacío que se cierra
        r = rnd(seed)
        t = seg(0.42)
        y = np.zeros((len(t), 2))
        k = np.exp(-t / r.uniform(0.0016, 0.0038)) * cl(t / 0.00012)
        y += est(filtra(r.standard_normal(len(t)), r.uniform(900, 2200), r.uniform(9000, 15000), 1) * k * 2.6)                # el chasquido
        i = seg(0.0011)
        y[:len(i)] += est(np.where(i < 0.0005, 1.0, -0.7) * r.uniform(1.2, 2.0))                      # el frente: seco
        f0 = r.uniform(520, 980) * (1 - 0.3 * gordo)
        y += est(np.sin(PI2 * np.cumsum(f0 * (1 + 0.9 * np.exp(-t / 0.004))) / SR) * np.exp(-t / r.uniform(0.007, 0.014)) * r.uniform(0.8, 1.4))      # el «pac»: la ampolla
        f0 = r.uniform(190, 300) * (1 - 0.35 * gordo)
        y += est(np.sin(PI2 * np.cumsum(f0 * (1 + 0.8 * np.exp(-t / 0.008))) / SR) * np.exp(-t / (r.uniform(0.012, 0.022) * (1 + gordo))) * (0.75 + 0.9 * gordo) * cl(t / 0.0006))
        for j in range(r.integers(6, 13) + int(10 * gordo)):                                          # los vidrios
            q = abs(r.normal(0, 0.028 + 0.05 * gordo)) + 0.0008
            f = 2600 * (12500 / 2600) ** r.random()
            pega_l(y, pan(modos(0.16, [(f, 1, r.uniform(0.006, 0.030)), (f * r.uniform(1.35, 1.8), 0.5, 0.010)], r.integers(1 << 30), 0.0002, 0.25), r.uniform(-0.45, 0.45)), q, r.uniform(0.08, 0.30))
        b = filtra(r.standard_normal(len(t)), 2200, 11000, 1) * (np.abs(np.sin(PI2 * 100 * t + r.uniform(0, 3))) ** 5) * np.exp(-t / r.uniform(0.03, 0.075)) * cl((t - 0.004) / 0.004)      # la chispa que se queda: bzzt
        y += est(b * r.uniform(0.35, 0.8))
        return 1.4 * np.tanh(y / 1.4)

    def cristalitos(seed, n=5):           # caen a la acera y botan
        r = rnd(seed)
        y = np.zeros((int(0.6 * SR), 2))
        for j in range(n):
            f, q, g, h = 3000 * (9800 / 3000) ** r.random(), r.uniform(0, 0.16), r.uniform(0.35, 1), r.uniform(0.05, 0.10)
            p = r.uniform(-0.3, 0.3)
            for _ in range(r.integers(2, 5)):
                pega_l(y, pan(modos(0.12, [(f, 1, r.uniform(0.008, 0.028)), (f * 1.58, 0.45, 0.009), (f * 2.41, 0.22, 0.005)], r.integers(1 << 30), 0.0002, 0.30), p), q, g)
                q, g, h = q + h, g * 0.52, h * 0.66
        return y
    EST_ = ESC["estallidos"]
    ini = min((e for e in EST_), key=lambda e: (e["t"] % T.end) if e["t"] < 1 else 99)                 # la primera del vídeo: el golpe del fotograma 0
    baja = lambda y: 0.70 * np.sqrt(2 * y / 9.8)  # noqa: E731   lo que tardan en llegar a la acera los trozos (salen despedidos hacia abajo)
    # a la vez que la tercera frase ya no caen a la acera: el dron está arriba, dentro del salón
    tra, llu = np.zeros((NF, 2)), np.zeros((NF, 2))
    for i, e in enumerate(EST_):
        r = rnd(700 + i)
        cerca = 13.5 / max(3.8, e["m"])
        lu = -21.0 + 20 * np.log10(cerca) * 0.75 + r.uniform(-2.2, 1.8)
        x = pac(700 + 7 * i, 0.9 if e is ini else 0.15 * r.random())
        x = x[:, ::-1] if r.random() < 0.5 else x
        x = x @ np.diag([np.cos((e["lado"] + 1) * np.pi / 4), np.sin((e["lado"] + 1) * np.pi / 4)]) * np.sqrt(2)
        if e is ini:
            lu = max(lu, -16.5)
        pega(tra, x * dB(lu - lufs(x)), e["t"])
        y = cristalitos(1700 + i, 3 + int(3 * r.random()))
        y = y @ np.diag([1 - 0.7 * max(0, e["lado"]), 1 + 0.7 * min(0, e["lado"])])
        if not (T.sin3 < e["t"] < T.end * 0.5):
            pega(llu, y * dB(-32.5 + 4 * r.random() - lufs(y)), e["t"] + baja(e["y"]))
        if i % 9 == 0:
            suc.append([f"traca: col {e['c']} planta {e['f']}", e["t"], round(lu, 1), "traca"])
    H = sf.rfft(IR(1.0, 0.35, 1.0, 71)[:NF], NF, axis=0)
    pista["traca"] += sf.irfft(sf.rfft(tra, axis=0) * H, NF, axis=0) + sf.irfft(sf.rfft(llu, axis=0) * H, NF, axis=0)
    # el chisporroteo: sale de las bombillas rotas y late con el fogonazo que ilumina la calle
    r = rnd(75)
    x = np.zeros((NF, 2))
    fo = al(CUR["fogonazo"])
    for i in range(int(T.end * 150)):
        q = r.uniform(0, T.end)
        g = (0.30 * en(lio, q) + 0.70 * en(CUR["fogonazo"], q)) * (1 - 0.8 * en(np.array(CUR["piso"]) > 231, q)) * (1 - 0.7 * float(np.interp(q, ts, dentro)))
        if r.random() < g:
            t = seg(r.uniform(0.002, 0.012))
            pega(x, pan(r.standard_normal(len(t)) * np.exp(-t / (t[-1] / 3)), r.uniform(-0.8, 0.8)), q, min(5, r.pareto(1.8) + 0.3))
    x = filtra(x, 1800, 12000, 1)
    pista["traca"] += x / (np.sqrt((x[: int(TB.revienta * SR)] ** 2).mean()) + 1e-9) * dB(-40)

    # EL GORDO: revientan
    def zas(d, seed, f0=62, tau=0.16, brillo=1.0):   # golpe grave que también se oye en un móvil: subgrave, cuerpo saturado y chasquido
        t = seg(d)
        s = np.sin(PI2 * np.cumsum(f0 * (1 + 1.9 * np.exp(-t / 0.018))) / SR) * np.exp(-t / tau) * cl(t / 0.0008)
        c = np.sin(PI2 * np.cumsum(f0 * 2.1 * (1 + 1.1 * np.exp(-t / 0.03))) / SR) * np.exp(-t / (tau * 0.55)) + 0.6 * np.sin(PI2 * np.cumsum(f0 * 3.7 * (1 + 0.8 * np.exp(-t / 0.02))) / SR + 1) * np.exp(-t / (tau * 0.4))
        y = est(0.55 * s + 0.5 * np.tanh(3 * s) + 1.1 * np.tanh(1.5 * c))
        y += color(len(t), [(80, -8), (200, 0), (700, -3), (2500, -8), (8000, -16)], seed, junto=0.6) * (np.exp(-t / 0.035) * cl(t / 0.0006))[:, None] * 0.9
        return y + color(len(t), [(500, -14), (1800, -2), (5000, 0), (12000, -6)], seed + 1, junto=0.4) * (np.exp(-t / 0.006) + 0.12 * np.exp(-t / 0.05))[:, None] * 1.7 * brillo * cl(t / 0.0002)[:, None]
    x = np.tanh(0.7 * zas(0.9, 81, 74, 0.13)) / 0.7
    pega_l(x, pac(83, 1.0), 0.0, 1.0)
    for j in range(5):
        pega_l(x, pac(84 + j, 0.4), 0.012 + 0.021 * j, 0.55)
    put(campo(x, 1, 0.5), TB.revienta, -12.5, "libre", "¡REVIENTAN!: la gorda", corta=1.0, fo=0.4)
    # el primer fotograma tiene que pegar
    put(campo(np.tanh(0.7 * zas(0.6, 91, 84, 0.10)), 1, 0.4), ini["t"], -13.5, "libre", "fotograma 0: golpe", corta=0.7, fo=0.3)

    # los vecinos: gente de verdad, lejos (cuerdas vocales y tres resonancias de la boca)
    VOC = dict(a=((760, 1), (1250, 0.55), (2600, 0.22), (3500, 0.12)), e=((490, 1), (1850, 0.5), (2550, 0.28), (3500, 0.12)), o=((520, 1), (900, 0.6), (2500, 0.12), (3400, 0.06)), i=((330, 1), (2250, 0.4), (2950, 0.3), (3600, 0.12)))

    def grito(r, v, d, f0, v2=None, aspero=0.25):    # una voz: sube, se sostiene y cae; v → v2: cambia de vocal a mitad
        t = seg(d)
        u = t / d
        f = f0 * (0.84 + 0.30 * np.sin(np.pi * cl(u * 1.15) ** 0.6) - 0.10 * u) * (1 + 0.012 * lento(len(t), 6, r.integers(1 << 30), 1, False) + 0.012 * np.sin(PI2 * r.uniform(4.5, 6) * t))
        ph = np.cumsum(f) / SR + r.random()
        s = 2 * (ph % 1) - 1
        s = np.diff(s, prepend=s[0]) * 0.2 + s * 0.5 + aspero * r.standard_normal(len(t)) * (0.4 + 0.6 * (ph % 1))
        s *= 1 + 0.35 * lento(len(t), 22, r.integers(1 << 30), 1, False).clip(-1.5, 1.5) * aspero * 2
        sal = np.zeros(len(t))
        for V_, w in ((v, 1 - sm(0.25, 0.5, u) if v2 else np.ones(len(t))), (v2, sm(0.25, 0.5, u))):
            if V_:
                esc = 1.0 + (f0 > 190) * 0.15
                sal += w * sum(a * sg.sosfilt(sg.butter(1, (fm * esc * 0.93, fm * esc * 1.07), "band", fs=SR, output="sos"), s) for fm, a in VOC[V_])
        return sal * cl(t / 0.05) * (1 - sm(0.62, 1.0, u))

    def gente(d, seed, n, vocales, dur, reparto=0.5):
        r, y = rnd(seed), np.zeros((int((d + 0.4) * SR), 2))
        for i in range(n):
            v = vocales[i % len(vocales)]
            f0 = r.uniform(118, 190) if i % 2 else r.uniform(215, 340)
            x = grito(r, v[0], r.uniform(*dur), f0, v[1] if len(v) > 1 else None)
            pega_l(y, pan(x / (np.abs(x).max() + 1e-9), r.uniform(-0.85, 0.85)), 0 if i == 0 else r.uniform(0, max(0.02, d - dur[0]) * reparto), r.uniform(0.45, 1))
        return y
    put(filtra(campo(gente(0.9, 95, 3, ("a", "oe", "a"), (0.35, 0.6)), 0.5, 1.0), 260, 3800), TB.revienta + 0.24, -28, "medio", "vecinos: ¡aah!", fo=0.3)
    put(zas(0.5, 97, 50, 0.16, 0.15), TB.pieza, -25, "tono", "¿qué he hecho?", fo=0.2)

    # ============================================================ 4 · EL PISO: la tele y la lámpara, de 230 a 400… ¡PUM!
    a, b = T.sin3 + 0.12, TB.pum
    d = b - a
    t = seg(d)
    tt = a + t
    v = np.interp(tt, tk, CUR["piso"]) / 230
    v = np.where(tt > TB.v400, 400 / 230, v)
    cer = cl(4.2 / np.interp(tt, tk, MET["piso"]), 0, 1.2)
    ph = PI2 * np.cumsum(200 * v) / SR                                                                # la lámpara canta a dos veces la red… y sube con los voltios: de sol a casi mi
    sube = (v - 1) / 0.74
    tem = 1 + (0.10 + 0.40 * sube) * np.sin(PI2 * np.cumsum(7 + 24 * sube ** 1.5) / SR)
    x = sum(am * (0.25 + 0.75 * sube) ** (0.12 * k_) * np.sin(k_ * ph + k_ * 0.7) for k_, am in ((1, 1.0), (2, 0.75), (3, 0.55), (4, 0.42), (5, 0.30), (6, 0.25), (8, 0.18), (11, 0.12), (15, 0.08)))
    x = np.tanh(x * (0.6 + 0.8 * sube)) * tem
    x += 0.22 * sube ** 2 * np.sin(13.02 * ph + 2 * np.sin(PI2 * 31 * t))                               # el filamento, que chilla
    x += 0.35 * sube ** 1.5 * filtra(rnd(101).standard_normal(len(t)), 3000, 11000) * np.abs(np.sin(ph / 2)) ** 6
    x *= dB(-14 + 14 * sube ** 0.8) * cer ** 1.1 * cl(t / 0.3)
    k = int(0.003 * SR)
    x[-k:] *= np.linspace(1, 0, k)
    put(salon(pan(x, np.interp(tt, tk, LADO["piso"])), 0.8)[:len(t)], a, -19.0, "red", "la lámpara: 230 … 400", fo=0.003)
    # la tele: alguien habla en un altavoz pequeño; con los voltios se acelera, chirría y se muere
    r = rnd(105)
    y = np.zeros(len(t) + SR // 2)
    q = 0.0
    while q < d - 0.05:
        ds = r.uniform(0.09, 0.17)
        pega_1 = grito(r, "aeoi"[r.integers(0, 4)], ds + 0.05, 130 * r.uniform(0.88, 1.15), None, 0.12)
        i = int(q * SR)
        y[i:i + len(pega_1)] += pega_1[:len(y) - i] * r.uniform(0.5, 1)
        q += ds + (r.uniform(0.12, 0.25) if r.random() < 0.16 else 0.01)
    y = filtra(y[:len(t)], 450, 3400, 2)
    y = y / (np.abs(y).max() + 1e-9)
    y = y * (1 - sm(0.35, 0.9, sube)) + np.tanh(6 * y) * 0.5 * sm(0.2, 0.7, sube) + 0.35 * sm(0.45, 1, sube) * filtra(rnd(106).standard_normal(len(t)), 900, 5000) * (np.sin(PI2 * 37 * t) > 0.2)
    put(salon(pan(y * cer ** 1.2 * cl(t / 0.4), cl(np.interp(tt, tk, LADO["piso"]) - 0.45, -0.9, 0.9)), 1.2)[:len(t)], a, -32.5, "red", "la tele", fo=0.003)

    # ¡PUM! El golpe más grande del vídeo
    t = seg(1.5)
    x = zas(1.5, 111, 46, 0.30, 1.3)
    x += color(len(t), [(60, -8), (130, 0), (320, -1), (900, -6), (2600, -10), (7000, -13)], 112, junto=0.5) * (np.exp(-t / 0.09) * cl(t / 0.001))[:, None] * 0.9
    pega_l(x, pac(113, 1.0), 0, 2.2)
    r = rnd(114)
    for j in range(70):                                                                               # la pantalla de vidrio, hecha añicos por el salón
        q = 0.004 + abs(r.normal(0, 0.09)) + 0.10 * r.random() ** 3
        f = 1700 * (11500 / 1700) ** r.random()
        pega_l(x, pan(modos(0.3, [(f, 1, r.uniform(0.012, 0.07)), (f * r.uniform(1.4, 1.7), 0.5, 0.02), (f * 2.4, 0.25, 0.01)], 2000 + j, 0.0002, 0.4), r.uniform(-0.9, 0.9)), q, r.uniform(0.10, 0.42) * np.exp(-q / 0.16))
    x = np.tanh(0.55 * x) / 0.55 * (0.10 + 0.90 * np.exp(-np.maximum(0, t - 0.10) / 0.13))[:, None]
    put(salon(x, 1.3), TB.pum, -8.0, "libre", "¡PUM!: la lámpara", corta=1.1, fo=0.6)
    # los oídos se quedan tocados: un pitidito, y un trozo de vidrio que rueda por el suelo
    vuel0 = max(TB.pum + 0.60, T.pregunta4 - 0.08)
    vuel1 = vuel0 + 0.40
    d = vuel1 - TB.pum + 0.35
    t = seg(d)
    x = (np.sin(PI2 * hz(103.02) * t) + 0.5 * np.sin(PI2 * hz(103.10) * t)) * sm(0.03, 0.16, t) * np.exp(-np.maximum(0, t - 0.3) / 0.30)
    put(est(x), TB.pum, -33.5, "libre", "pitidito en los oídos", fo=0.2)
    d = 0.62
    x = np.zeros((int((d + 0.3) * SR), 2))
    q, i = 0.0, 0
    r = rnd(121)
    while q < d:                                                                                      # rueda de canto: toquecitos cada vez más juntos… y se tumba
        u = q / d
        f = 2350 * (1 + 0.05 * np.sin(i * 2.4))
        g = (0.55 + 0.45 * np.sin(i * 1.31)) * (1 - 0.55 * u) + 0.12
        pega_l(x, pan(modos(0.14, [(f, 1, 0.024), (f * 1.62, 0.6, 0.016), (f * 2.75, 0.3, 0.008), (f * 4.1, 0.15, 0.005)], 2100 + i, 0.0003, 0.18), -0.15 + 0.75 * u), q, g)
        q += (0.088 * (1 - u) ** 0.8 + 0.017) * r.uniform(0.9, 1.1)
        i += 1
    put(salon(x, 1.0), TB.pum + 0.27, -29.5, "libre", "un trozo de vidrio rueda", fo=0.2)

    # ============================================================ 5 · LA CASA B, BIEN: tres CLAC y tres columnas que se apagan
    COL = (("qR", 62, 0, "R"), ("qS", 59, 1, "S"), ("qT", 55, 2, "T"))                                # cada columna de pisos es una nota del acorde de la casa: re, si, sol. Cada una que sale, más grave
    vida = np.zeros((NF, 2))
    entra = sm(TB.examen + 0.05, T.primero4 + 0.1, ts)                                                # al acercarse: neveras, lámparas, una casa viva
    for k_, m, c, _ in COL:
        f0 = round(float(hz(m)) * T.end) / T.end
        x = sum(am * np.sin(PI2 * j * f0 * ts + j * c) for j, am in ((1, 1.0), (2, 0.55), (3, 0.24), (4, 0.16), (6, 0.07))) * (1 + 0.10 * np.sin(PI2 * (3.1 + c) * ts))
        x *= entra * (1 - sm(TB[k_], TB[k_] + 0.012, ts)) * (ts < TB.vuelve)
        vida += pan(x, 0.75 * al(LADO["col" + str(c)]))
    pista["red"] += vida * dB(-36.5)
    suc.append(["la casa B, viva", round(float(TB.examen), 3), -31, "red"])

    def clac(seed, gr=1.0):               # el portafusible que sale de sus mordazas: roza, ¡CLAC! metálico y la porcelana detrás
        r = rnd(seed)
        t = seg(0.5)
        L = [(612, 0.55, 0.030), (948, 0.9, 0.038), (1435, 1.0, 0.034), (2130, 0.85, 0.030), (3070, 0.75, 0.024), (4420, 0.5, 0.018), (6350, 0.3, 0.011), (8900, 0.16, 0.007)]
        y = modos(0.5, [(f * gr, a * r.uniform(0.85, 1.15), tau) for f, a, tau in L], seed, 0.00015, 2.0)
        y += 1.3 * np.sin(PI2 * np.cumsum(205 * gr * (1 + 0.8 * np.exp(-t / 0.006))) / SR) * np.exp(-t / 0.028) * cl(t / 0.0004)
        i = int(0.030 * SR)                                                                           # la segunda mordaza suelta un pelo después
        y[i:] += 0.42 * modos(0.5, [(f * gr * 1.09, a, tau * 0.7) for f, a, tau in L], seed + 1, 0.0002, 1.2)[:-i]
        return np.tanh(0.8 * y)

    for i, (k_, m, c, let) in enumerate(COL):
        gr = (1.0, 0.94, 0.885)[i]
        x = campo(pan(clac(131, gr), 0.6 * lado("cajaB", TB[k_])), 1.0, 0.25)
        put(x, TB[k_], -15.5, "libre", f"¡CLAC! {let}", corta=0.5, fo=0.2)
        # la pieza cae en la bolsa (la suelta 0,275 s después del tirón y toca fondo a los 0,425): porcelana contra porcelana, ahogada por la lona
        toc = filtra(modos(0.2, [(390, 1, 0.020), (720, 0.8, 0.014), (1310, 0.5, 0.009), (2240, 0.25, 0.006)], 151 + i, 0.0012, 0.9), None, 2600)
        put(campo(pan(toc, 0.5 * lado("cajaB", TB[k_] + 0.42)), 1, 0.12), TB[k_] + 0.425, -26.0, "golpes", "cae en la bolsa" if i == 0 else None)
        # la columna se apaga: «uuum» que cae una octava y pico
        d = 0.62 + 0.14 * i
        t = seg(d)
        f = float(hz(m)) * (0.34 ** ((t / d) ** 0.75))
        ph = PI2 * np.cumsum(f) / SR
        y = np.tanh(1.5 * sum(a * np.sin(j * ph + j) for j, a in ((1, 1.0), (2, 0.8), (3, 0.5), (4, 0.4), (5, 0.2), (6, 0.22), (8, 0.14)))) * np.exp(-t / (0.30 + 0.09 * i)) * (0.25 * cl(t / 0.012) + 0.75 * sm(0.03, 0.13, t))
        y += 0.5 * np.sin(PI2 * np.cumsum(float(hz(m)) * 0.5 * 0.5 ** (t / d)) / SR) * np.exp(-t / 0.22) * cl(t / 0.004)
        put(campo(pan(y, 0.8 * lado("col" + str(c), TB[k_])), 1, 0.6), TB[k_] + 0.008, (-21.5, -20.5, -18.0)[i], "medio", f"la columna {let} se apaga: uuum", fo=0.3)

    # ============================================================ 6 · EL NEUTRO, EL ÚLTIMO: un clic… y NADA
    t = seg(0.12)
    x = modos(0.12, [(1780, 1, 0.009), (2950, 0.7, 0.006), (5200, 0.35, 0.004), (640, 0.5, 0.012)], 141, 0.0002, 0.7)
    put(campo(pan(x, 0.5 * lado("cajaB", TB.qN)), 1, 0.1, rebote=0.5), TB.qN, -27.5, "libre", "clic: el neutro. Y NADA")

    # ============================================================ 7 · LA CAJA DE FRENTE
    marimba = lambda m, d=0.7, br=0.5: modos(d, [(hz(m), 1, 0.17), (hz(m) * 3.93, 0.30 * br, 0.05), (hz(m) * 9.2, 0.10 * br, 0.018)], int(m * 10), 0.0012, 0.10 * br)  # noqa: E731
    campana = lambda m, d=1.2, tau=0.4, br=0.5: modos(d, [(hz(m), 1, tau), (hz(m) * 2.0, 0.35, tau * 0.6), (hz(m) * 2.76, 0.28 * br, tau * 0.35), (hz(m) * 5.4, 0.12 * br, tau * 0.15)], int(m * 7), 0.0008, 0.18 * br)  # noqa: E731
    put(campo(pan(marimba(50, 0.6, 0.3) + 0.7 * marimba(62, 0.6, 0.4), 0)), TB.cgp, -25.5, "tono", "CGP")
    x = suma(campana(86, 1.3, 0.42, 0.7), pan(campana(98, 1.1, 0.22, 0.4), -0.5) * 0.35)
    put(campo(x @ np.diag([1.15, 0.75])), TB.izq, -20.5, "tono", "N, a la izquierda: toque limpio", fo=0.4)
    for i, (m, l) in enumerate(((67, "R"), (69, "S"), (71, "T"))):
        put(campo(pan(marimba(m, 0.5, 0.5) + 0.3 * marimba(m + 12, 0.5, 0.5), 0.12 + 0.2 * i)), TB.fases6 + 0.085 * i, -22.5, "tono", "las fases: tres notas" if i == 0 else None)
    # (fases6 va detrás del N: así las cuenta la voz)

    # ============================================================ 8 · EL PULSO AZUL, la cremallera de losas y la caseta
    a, b = TB.pulso0, TB.pulso1
    d = b - a
    t = seg(d)
    tt = a + t
    p = np.interp(tt, tk, np.maximum(0, CUR["pulso"]))
    di = cl(4.5 / np.interp(tt, tk, MET["pulso"]), 0.4, 1.6)
    f = hz(55 + 19 * p)                                                                               # sube de sol a re mientras corre
    ph = PI2 * np.cumsum(f) / SR
    x = sum(0.8 ** j * np.sin(j * ph + 0.6 * np.sin(PI2 * 100 * t) * j + j) for j in range(1, 9)) * (0.55 + 0.45 * np.abs(np.sin(PI2 * 50 * t)))
    x = np.tanh(0.8 * x) * 0.9
    y = barrido(d, 900 * 4.2 ** p, 0.55, 151, 1) * (0.4 + 0.6 * np.abs(np.sin(PI2 * 50 * t)) ** 4)      # la corriente: aire que se rasga a golpes de red
    cre = chasca(d, lambda u: 0.8, 90, 152, (2500, 9000), (0.0005, 0.003), 0.4, 0.1)[:len(t)].mean(1)
    z = pan((x * 0.8 + y * 1.0 + cre * 0.45) * di * cl(t / 0.05) * cl((d - t) / 0.01) * (0.65 + 0.35 * p), np.interp(tt, tk, LADO["pulso"]))
    put(campo(z, 1, 0.15)[:len(t) + int(0.4 * SR)], a, -23.0, "medio", "el pulso corre por el cable", fo=0.4)
    put(campo(pan(pac(155, 0.2)[:, 0], lado("pulso", a))), a, -25, "golpes", "sale del hueco del neutro")

    def losa(seed):                       # piedra contra piedra, hueca, con su arenilla
        r = rnd(seed)
        q = r.uniform(0.86, 1.18)
        t = seg(0.16)
        y = modos(0.16, [(212 * q, 0.9, 0.018), (430 * q, 1.0, 0.014), (815 * q, 0.9, 0.010), (1390 * q, 0.75, 0.007), (2280 * q, 0.5, 0.004), (3600 * q, 0.28, 0.003)], seed, 0.0003, 0.9)
        return y + 0.35 * filtra(r.standard_normal(len(t)), 1500, 7000, 1) * np.exp(-((t - 0.03) / 0.022) ** 2)
    x = np.zeros((int((d + 1.2) * SR), 2))
    for i, l in enumerate(ESC["losas"]):
        pega_l(x, pan(losa(160 + i), l["lado"]), l["t"] - a, cl(4.4 / l["m"], 0.5, 1.4) * rnd(i).uniform(0.7, 1))
    if ESC["losas"]:
        put(campo(x, 1, 0.2)[:len(x)], a, -19.5, "golpes", f"cremallera de {len(ESC['losas'])} losas", fo=0.3)
        put(chasca(d + 0.3, lambda u: 0.3 + 0.7 * u * (u < 0.9), 160, 171, (900, 5200), (0.0006, 0.003), 0.8, 0.2), a + 0.15, -33, "golpes", fo=0.3)
    # las puertas de la caseta: el resbalón, los goznes y las dos hojas en su tope
    pu = np.array(CUR["puertas"])
    p1 = tk[np.argmax((tk > TB.puertas) & (pu > 0.985))] if pu.max() > 0.985 else TB.puertas + 0.38
    CH = [(118, 0.8, 0.16), (243, 1.0, 0.15), (377, 0.8, 0.13), (604, 0.8, 0.10), (961, 0.6, 0.08), (1530, 0.5, 0.05), (2480, 0.3, 0.03), (3900, 0.18, 0.018)]
    put(campo(pan(modos(0.2, [(1250, 1, 0.012), (2100, 0.8, 0.010), (3600, 0.5, 0.006), (420, 0.7, 0.016)], 181, 0.0002, 1.0), lado("ct", TB.puertas) * 0.6)), TB.puertas, -23, "golpes", "puertas: el resbalón")
    d = p1 - TB.puertas
    t = seg(d)
    u = t / d
    f = 330 * (1 + 0.55 * np.sin(np.pi * u) + 0.03 * lento(len(t), 30, 182, 1, False))
    x = np.tanh(3 * (2 * ((np.cumsum(f) / SR) % 1) - 1)) * (0.5 + 0.5 * np.sin(PI2 * np.cumsum(38 + 30 * u) / SR) > 0.35)
    x = filtra(x, 500, 4200) * np.sin(np.pi * u) ** 1.2
    put(campo(pan(x, lado("ct", TB.puertas) * 0.6)), TB.puertas, -31, "golpes", "los goznes", fo=0.03)
    for i, pp in enumerate((-0.3, 0.3)):
        put(campo(pan(modos(0.8, [(f_ * (1 + 0.07 * i), a_, tau) for f_, a_, tau in CH], 185 + i, 0.0006, 1.1), pp), 1, 0.4), p1 + 0.028 * i, -20.5 - 2 * i, "golpes", "las dos hojas, en su tope" if i == 0 else None, fo=0.3)
    # el transformador ronronea
    x = sum(a_ * np.sin(PI2 * k_ * f1 * ts + k_ * 1.7) for k_, a_ in ((0.5, 0.35), (1, 1.0), (2, 0.8), (3, 0.42), (4, 0.34), (5, 0.12), (6, 0.18), (8, 0.08), (10, 0.05))) * (1 + 0.12 * np.sin(PI2 * 1.7 * ts))
    g = al(np.array(CUR["puertas"]) * cl(6.0 / np.array(MET["ct"]), 0, 1.3) ** 1.5) * (ts < TB.marca + 0.3)
    pista["red"] += pan(x, 0.6 * al(LADO["ct"])) * (g * dB(-31.5))[:, None]
    suc.append(["ronronea el transformador", round(float(TB.puertas), 3), -30, "red"])

    def acorde(ms, d, tau, br=1.0, ataque=0.012, seed=0, ancho=0.7, partes=9):   # cuerdas de luz: cada nota, dos osciladores casi iguales a los dos lados; se oscurecen al apagarse
        t = seg(d)
        r = rnd(seed)
        y = np.zeros((len(t), 2))
        for i, (m, a) in enumerate(ms):
            for s in (-1, 1):
                f = float(hz(m)) * (1 + s * 0.0014)
                x = sum(np.sin(PI2 * f * j * t + r.uniform(0, 6)) / j ** 1.05 * np.exp(-t * (j - 1) / (tau * 3.2 * br)) for j in range(1, partes) if f * j < 12000)
                y += pan(x * a, s * ancho * (0.35 + 0.65 * i / len(ms)))
        return y * (np.exp(-t / tau) * cl(t / ataque))[:, None]

    def brillo(d, seed, n, m0=103, sube_=14):   # campanillas que corren de lado a lado
        x, r = np.zeros((int((d + 0.6) * SR), 2)), rnd(seed)
        esc = [0, 4, 7, 12, 16, 19]
        for i in range(n):
            u = (i + r.random()) / n
            m = m0 + esc[int(u * 5.99)] * sube_ / 19
            pega_l(x, pan(modos(0.5, [(hz(m), 1, r.uniform(0.05, 0.16)), (hz(m + 12), 0.3, 0.05)], i + seed, 0.0015), 1.7 * u - 0.85), u * d, r.uniform(0.3, 1) * (1 - 0.5 * u))
        return x
    # AQUÍ NACE: se enciende el borne
    x = acorde(((55, 0.7), (62, 0.7), (67, 0.8), (71, 0.7), (74, 0.6), (81, 0.35)), 1.5, 0.55, 1.0, 0.006, 191)
    for i, (m, a_) in enumerate(((79, 0.9), (83, 0.7), (86, 0.8), (91, 0.7), (93, 0.35))):
        pega_l(x, pan(campana(m, 1.3, 0.45), (-1) ** i * 0.14 * i), 0.016 * i, a_ * 1.3)
    put(campo(x, 1, 0.5), TB.estrella, -17.5, "medio", "AQUÍ NACE: acorde luminoso", corta=1.6, fo=0.8)

    # ============================================================ 9 · LA PREGUNTA: tics todos IGUALES (ni una pista)
    def globito(f0, d=0.16):
        t = seg(d)
        return np.sin(PI2 * np.cumsum(f0 * (1 + 1.5 * cl(t / 0.11) ** 1.6)) / SR) * np.exp(-t / 0.045) * cl(t / 0.003)
    x = campo(pan(modos(0.2, [(hz(74), 1, 0.030), (hz(74) * 2.76, 0.4, 0.012), (hz(86), 0.4, 0.02)], 201, 0.0006, 0.25), 0))
    for i in range(4):
        put(x, TB.letras8 + ESC["letra8"] * i, -30, "tono", "salen las cuatro letras" if i == 0 else None)
    t = seg(0.10)
    tic = modos(0.10, [(2350, 1, 0.007), (3900, 0.6, 0.005), (1180, 0.7, 0.010), (6400, 0.25, 0.003)], 205, 0.0002, 0.5)
    tic = campo(pan(tic, 0), 1, 0.1, rebote=0.6)
    for i, q in enumerate(ESC["saltos"]):
        put(tic, q, -31.0, "fijo", "tic: laten las cuatro letras a la vez (todos iguales)" if i == 0 else None)
    x = globito(330) * 1.0
    put(campo(pan(x, -0.1)), TB.comenta, -21.5, "tono", "COMENTA: pop")
    put(campo(pan(globito(470), 0.12)), TB.comenta + 0.095, -22.5, "tono")

    # ============================================================ 10 · LA VENTA: vuelve la luz
    pl = ESC["plantas"] + [TB.tejado]
    for i, (q, m) in enumerate(zip(pl, (67, 71, 74, 79, 83))):                                         # planta a planta: clac de contactor, y la nota de esa planta
        x = acorde(((m - 12, 0.6), (m, 1.0), (m + 7 if i not in (1, 4) else m + 8, 0.35)), 0.9, 0.24, 1.2, 0.003, 211 + i, 0.5)
        x += pan(campana(m + 12, 0.9, 0.22, 0.8), -0.4 + 0.2 * i) * 0.9
        pega_l(x, clac(215 + i, 0.8), 0, 0.35)
        x += est(0.6 * np.sin(PI2 * np.cumsum(110 * (1 + 0.7 * np.exp(-seg(0.9) / 0.01))) / SR) * np.exp(-seg(0.9) / 0.05))
        put(campo(x, 1, 0.3), q, -19.0 + 0.9 * i, "medio", ("planta %d" % (i + 1)) if i < 4 else "la azotea", fo=0.4)
    d = TB.marca - TB.vuelve + 0.06
    t = seg(d)
    u = t / d
    put(barrido(d, 260 * 16 ** u, 0.7, 221) * (0.15 + u ** 2)[:, None], TB.vuelve - 0.06, -22, "medio", "la luz sube por la fachada", fo=0.03)

    # los vecinos lo celebran
    def palmas(d, seed, n):
        r, y = rnd(seed), np.zeros((int((d + 0.2) * SR), 2))
        for i in range(n):
            f, w, p, g, q = r.uniform(820, 1900), r.uniform(3.9, 5.3), r.uniform(-0.9, 0.9), r.uniform(0.4, 1), r.uniform(0.0, 0.35)
            while q < d:
                t = seg(0.05)
                x = filtra(r.standard_normal(len(t)), f * 0.7, f * 1.8, 1) * (np.exp(-t / 0.0065) + 0.5 * np.exp(-((t - 0.009) / 0.002) ** 2)) * cl(t / 0.0004)
                pega_l(y, pan(x, p), q, g * r.uniform(0.7, 1) * (1 - 0.8 * sm(0.45, 1, q / d)))
                q += 1 / w * r.uniform(0.9, 1.12)
        return y
    ini9, fin9 = ESC["plantas"][0] + 0.10, T.adiccion
    d = max(1.6, fin9 - ini9)
    x = gente(1.9, 231, 15, ("eo", "e", "ie", "o", "a", "e"), (0.7, 1.5), 0.75)
    put(filtra(campo(x, 0.55, 1.0), 230, 5200), ini9, -21.5, "medio", "los vecinos lo celebran: ¡eeeh!", fo=0.8)
    put(filtra(campo(palmas(d, 233, 13), 0.6, 1.0), 300, 7500), ini9 + 0.12, -25.0, "medio", "aplausos", fo=1.0)

    # los tubos del letrero arrancan letra a letra: chisporroteo de neón que sigue su parpadeo, y una nota de cristal por letra
    r = rnd(241)
    for i, l in enumerate(ESC["letras"]):
        g = np.array(l["tubo"])
        t = seg(len(g) * ESC["paso"])
        g = np.interp(t, (np.arange(len(g)) + 0.5) * ESC["paso"], g)
        sal = np.abs(np.diff(g, prepend=0)) > 1e-3
        chi = filtra(r.standard_normal(len(t)), 2000, 9500, 1) * np.abs(np.sin(PI2 * 100 * t)) ** 3 * g * np.exp(-t / 0.10)
        bz = np.tanh(3 * np.sin(PI2 * 200 * t) + 2 * np.sin(PI2 * 600 * t + 1)) * g * np.exp(-t / 0.14) * 0.35
        gol = np.convolve(sal * 1.0, np.exp(-seg(0.004) / 0.0008), "full")[:len(t)] * r.standard_normal(len(t)) * 0.15
        m = (79, 81, 83, 86, 88, 91, 93, 95, 98, 103)[i % 10]
        x = np.zeros((int(0.6 * SR), 2))
        pega_l(x, pan((chi + bz + gol) * 1.0, -0.65 + 1.3 * i / 9), 0)
        pega_l(x, pan(campana(m, 0.55, 0.12, 0.8), -0.65 + 1.3 * i / 9), 0, 0.55)
        put(campo(x, 1, 0.2), l["t"], -24.5, "tono", "neón: B-O-M-B-E-R-A-D-O-S" if i == 0 else None)
    x = filtra(np.tanh(2.5 * np.sin(PI2 * f1 * ts) + 1.6 * np.sin(PI2 * 3 * f1 * ts + 1)), 180, 3800) * al(CUR["marca"]) * (1 - sm(TB.casa, TB.casa + 0.8, ts))
    pista["red"] += pan(x, 0.0) * dB(-47)

    def chapon(m, d, seed, br=1.0, tau=0.8):   # algo enorme que se planta: grave que suena a sol, no a bomba
        f = float(hz(m))
        L = [(f * k_, a_, tau * q) for k_, a_, q in ((0.5, 0.9, 0.35), (1, 1.0, 0.6), (1.4983, 0.5, 0.5), (2, 0.8, 0.7), (2.52, 0.45, 0.6), (2.9966, 0.5, 0.6), (4.02, 0.5 * br, 0.6), (5.07, 0.4 * br, 0.5), (6.93, 0.3 * br, 0.4), (9.1, 0.22 * br, 0.3), (12.4, 0.15 * br, 0.22))]
        t = seg(d)
        return modos(d, L, seed, 0.0006, 0.8) * 0.5 + 0.9 * np.sin(PI2 * np.cumsum(float(hz(m - 12)) * (1 + 1.3 * np.exp(-t / 0.022))) / SR) * np.exp(-t / 0.16) * cl(t / 0.001)

    # ¡BOMBERADOS!: el acorde grande y alegre
    d = 2.6
    x = acorde(((43, 1.1), (50, 0.7), (55, 0.9), (59, 0.8), (62, 0.8), (67, 0.9), (71, 0.8), (74, 0.65), (79, 0.5), (83, 0.35)), d, 0.85, 1.5, 0.004, 251, 0.8, 11) * 0.8
    x += est(chapon(43, d, 252, 0.8, 0.9)) * 1.0
    x += color(len(x), [(80, -6), (160, 0), (500, -3), (2000, -7), (7000, -10)], 253, junto=0.4) * (np.exp(-seg(d) / 0.03) * cl(seg(d) / 0.0006))[:, None] * 0.7
    for i, (m, a_) in enumerate(((79, 0.9), (83, 0.7), (86, 0.8), (91, 0.9), (95, 0.5))):
        pega_l(x, pan(campana(m, 1.8, 0.6), (-1) ** i * 0.17 * i), 0.004 * i, a_)
    put(campo(np.tanh(0.45 * x), 1, 0.5), TB.marca, -12.0, "libre", "¡BOMBERADOS!: el acorde grande", corta=d, fo=1.2)
    put(brillo(0.9, 255, 28), TB.marca + 0.12, -25, "tono", "brillo en BOMBERADOS")
    # el lema: un toque
    x = suma(campana(76, 1.2, 0.35), pan(campana(79, 1.2, 0.35), -0.4) * 0.8, pan(campana(88, 1.0, 0.25), 0.4) * 0.5)
    put(campo(x, 1, 0.3), TB.lema, -22.5, "tono", "la app para opositar: toque", fo=0.4)
    # el precio se ceba: en cada cifra, el tic del cebador, un zumbido corto y una nota; suben de una en una hasta el golpe
    for i, (t0, _) in enumerate(ESC["amagos"]):
        t = seg(0.34)
        g = np.where(t < 0.05, 1.0, np.where(t < 0.09, 0.12, np.where(t < 0.15, 0.75, np.where(t < 0.20, 0.08, 0.5 * np.exp(-(t - 0.20) / 0.05)))))
        x = filtra(r.standard_normal(len(t)), 2000, 9500, 1) * np.abs(np.sin(PI2 * 100 * t)) ** 3 * g + np.tanh(3 * np.sin(PI2 * 200 * t) + 2 * np.sin(PI2 * 600 * t + 1)) * g * 0.35
        c = campana((74, 76, 79, 81, 83, 86)[i % 6], 0.34, 0.12, 0.4)
        m = min(len(x), len(c))
        x[:m] += 1.1 * c[:m]
        put(campo(pan(x, -0.5 + 0.2 * i), 1, 0.2), t0, -31 + 1.0 * i, "tono", "las cifras del precio prenden de una en una" if i == 0 else None)
    # sube hacia el precio
    a, b = max(T.adiccion - 0.35, TB.precio - 1.3), TB.precio
    d = b - a
    t = seg(d)
    u = t / d
    x = acorde(((50, 0.8), (57, 0.8), (62, 0.8), (66, 0.7), (69, 0.6), (74, 0.5)), d, 9, 1.0, 0.05, 259) * (0.2 + 0.8 * u ** 1.6)[:, None]
    x += barrido(d, 500 * 12 ** (u ** 1.4), 0.6, 260) * (3.2 * u ** 3)[:, None]
    put(x * cl((d - t) / 0.012)[:, None], a, -23, "medio", "empuja hacia el precio", fo=0.012)
    # 11,90 €
    x = est(chapon(55, 1.7, 261, 1.1, 0.8)) + acorde(((43, 0.9), (55, 0.8), (62, 0.7), (67, 0.8), (71, 0.7), (74, 0.6), (79, 0.5)), 1.7, 0.55, 1.6, 0.003, 262) * 0.55
    for i, (m, a_) in enumerate(((86, 0.8), (91, 1.0), (95, 0.8), (98, 0.8))):
        pega_l(x, pan(campana(m, 1.5, 0.5, 0.9), (-1) ** i * 0.2 * i), 0.003 * i, a_ * 0.8)
    pega_l(x, brillo(0.5, 265, 18, 105, 14), 0.03, 0.22)
    put(campo(np.tanh(0.6 * x), 1, 0.4), TB.precio, -13.0, "libre", "11,90 €: golpe brillante", corta=1.8, fo=0.9)
    # AL MES: la campana de oro
    d = 2.4
    x = est(chapon(55, d, 271, 1.6, 1.2)) * 0.6
    for i, (m, a_, tau) in enumerate(((67, 0.8, 0.5), (74, 0.7, 0.6), (79, 1.0, 0.8), (83, 0.8, 0.8), (86, 0.85, 0.9), (91, 0.8, 1.0), (95, 0.55, 0.9), (98, 0.45, 0.8), (103, 0.3, 0.7))):
        pega_l(x, pan(campana(m, d - 0.1, tau, 0.8), (-1) ** i * 0.09 * i), 0.004 * i, a_ * 0.42)
    pega_l(x, brillo(0.9, 275, 40, 103, 19), 0.05, 0.22)
    put(campo(np.tanh(x * 0.62), 1, 0.4), TB.mes, -12.5, "libre", "AL MES: campana de oro", corta=2.1, fo=1.2)
    put(filtra(campo(suma(gente(1.1, 277, 9, ("e", "eo", "a"), (0.5, 0.9), 0.6), palmas(1.3, 278, 9) * 0.6), 0.5, 1.0), 230, 5200), TB.mes + 0.12, -26.5, "medio", "otra vez los vecinos", fo=0.6)

    # ============================================================ 11 · VUELTA A CASA: el avión de papel, la chispa por la guirnalda y el neutro que NO había que sacar primero
    d = 0.60
    t = seg(d)
    u = t / d
    x = barrido(d, 520 * 7 ** (u ** 0.8), 0.7, 281) * (np.sin(np.pi * u ** 0.6) ** 1.4)[:, None] * np.stack([cl(1.2 - 0.8 * u), cl(0.45 + 0.75 * u)], 1)
    put(x, T.mandaselo - 0.02, -24, "medio", "¡mándaselo!: el avión", fo=0.03)
    put(x[::-1] * np.linspace(1, 0.4, len(x))[:, None], T.contigo + 0.02, -29, "medio", "el avión se va", fo=0.05)
    a, b = TB.cruza0, TB.cruza1
    d = b - a
    t = seg(d)
    tt = a + t
    p = cl(np.interp(tt, tk, CUR["cruza"]))
    pp = np.interp(tt, tk, LADO["cruza"])
    di = cl(11 / np.interp(tt, tk, MET["cruza"]), 0.5, 1.6)
    x = filtra(rnd(285).standard_normal(len(t)), 2600, 11000, 1) * (0.35 + 0.65 * np.abs(np.sin(PI2 * 50 * t)) ** 6) * lento(len(t), 14, 286, 0.5)
    x += 0.9 * chasca(d, lambda u: 0.9, 120, 287, (2200, 9500), (0.0004, 0.003), 0.1, 0.1)[:len(t)].mean(1)
    f = hz(67 + 14 * p)
    x += 0.35 * np.sin(PI2 * np.cumsum(f) / SR) * (0.5 + 0.5 * np.abs(np.sin(PI2 * 50 * t)))
    put(campo(pan(x * di * cl(t / 0.04) * (0.5 + 0.5 * p), pp), 1, 0.2)[:len(t) + 4800], a, -25.5, "medio", "la chispa corre por la guirnalda", fo=0.1)
    n = ESC["bombillasCruza"]
    for i in range(n):                                                                                # un toquecito de vidrio en cada bombilla que pasa
        q = a + (i + 0.5) / n * d
        put(campo(pan(modos(0.2, [(hz(91 + (0, 4, 7)[i % 3] + 12 * (i >= n / 2) - 12), 1, 0.022), (hz(103 + (0, 4, 7)[i % 3]), 0.4, 0.010)], 290 + i, 0.0006, 0.2), np.interp(q, tk, LADO["cruza"]))), q, -31 + 3 * i / n, "tono")
    # el tirón: el mismo ¡CLAC!, y debajo algo que se tuerce
    x = est(clac(131, 1.0))
    put(campo(pan(clac(131, 1.0), 0.6 * lado("cajaA", TB.tirada)), 1, 0.25), TB.tirada, -14.0, "libre", "¡CLAC!: saca el neutro… el primero", corta=0.5, fo=0.2)
    d = 1.5
    t = seg(d)
    x = sum(a_ * np.tanh(1.6 * np.sin(PI2 * np.cumsum(float(hz(m)) * (1 + 0.030 * np.exp(-t / 0.2) * s)) / SR + m)) for m, a_, s in ((43, 1.0, 1), (49, 0.75, -1), (55, 0.6, 1), (56, 0.4, 1), (61, 0.35, -1), (67, 0.2, 1)))
    y = est(x * (0.35 + 0.65 * sm(0, 0.30, t)) * np.exp(-np.maximum(0, t - 0.28) / 0.35) * cl(t / 0.004)) * 0.8 + zas(d, 301, 48, 0.22, 0.1) * 0.8
    put(campo(y, 1, 0.5), TB.tirada + 0.006, -15.5, "medio", "mal augurio", fo=0.6)
    d = 0.42                                                                                          # y la red coge aire antes de la primera traca
    t = seg(d)
    u = t / d
    q1 = min((e["t"] for e in EST_ if e["t"] > T.end * 0.8), default=T.end - 0.58)
    put(barrido(d, 300 * 14 ** u, 0.6, 305) * ((u ** 2.2) * (0.5 + 0.5 * np.abs(np.sin(PI2 * 50 * t))) * cl((d - t) / 0.004))[:, None], q1 - d, -22, "medio", "la red se dispara", fo=0.004)

    # ============================================================ 12 · EL CUERPO MUSICAL: poco, moderno y por debajo de todo
    def bajo(m, d=0.36, br=0.6):          # una cuerda grave y corta, con armónicos para el móvil
        t = seg(d)
        f = float(hz(m))
        return np.tanh(1.3 * sum(np.sin(PI2 * f * j * t + 0.3 * j) / j ** 0.8 * np.exp(-t * (2.2 + j * 2.6 / br) / 0.36) for j in range(1, 9))) * cl(t / 0.006) ** 2 * cl((d - t) / 0.05)

    def notita(m, d=0.40, br=0.7):        # punteo de sintetizador
        t = seg(d)
        f = float(hz(m))
        return sum(np.sin(PI2 * f * j * t) / j ** 1.3 * np.exp(-t * (6 + 5 * j / br)) for j in range(1, 6)) * cl(t / 0.003) * cl((d - t) / 0.05)
    mus = pista["musica"]

    def nota(x, at, lu, p=0.0):
        x = pan(x, p) if x.ndim == 1 else x
        pega(mus, x * dB(lu - lufs(x)), at)

    def rejilla(a, b, paso):              # golpes de a hasta b, ajustados para que b caiga justo en uno
        n = max(1, int(round((b - a) / paso)))
        return [a + (b - a) * i / n for i in range(n)], (b - a) / n
    # frases 1 y 2 (y el final, que es lo mismo): corcheas graves en sol menor, con un la bemol que araña
    g1, h1_ = rejilla(0, T.sin3, 0.23)
    for i, q in enumerate(g1):
        nota(bajo((43, 43, 44, 43, 43, 43, 46, 43)[i % 8], 0.30, 0.7), q, -30.5 + (1.5 if i % 4 == 0 else 0))
    q, i = T.end - h1_, -1
    while q > q1 - 0.02:
        nota(bajo((43, 43, 44, 43, 43, 43, 46, 43)[i % 8], 0.30, 0.7), q, -30.5 + (1.5 if i % 4 == 0 else 0))
        q, i = q - h1_, i - 1
    # frase 3: el pulso se acelera y sube con los voltios, hasta el ¡PUM!
    q, i = T.sin3, 0
    while q < TB.pum - 0.05:
        u = (q - T.sin3) / (TB.pum - T.sin3)
        k = sm(TB.sube - 0.1, TB.v400, q)
        nota(bajo(43 + round(8 * float(k)), 0.26, 0.6 + 0.8 * float(k)), q, -30 + 6 * float(k))
        q, i = q + 0.25 * (1 - 0.62 * float(k)), i + 1
    # frase 4: alivio. Un acorde abierto que respira, con las tres notas de la casa; cada ¡CLAC! se lleva una
    a = max(vuel0, T.pregunta4)
    for k_, m, c, _ in COL:
        d = TB[k_] - a + 0.05
        t = seg(d)
        for mm, g in ((m, -32.0), (m + 12, -36.0)):
            f = float(hz(mm))
            x = (np.sin(PI2 * f * 1.0013 * t) + 0.30 * np.sin(PI2 * 2 * f * t)), (np.sin(PI2 * f * 0.9987 * t + 1) + 0.30 * np.sin(PI2 * 2 * f * t + 1))
            nota(np.stack(x, 1) * (sm(0, 0.9, t) * cl((d - t) / 0.05) * (1 + 0.15 * np.sin(PI2 * 0.7 * t)))[:, None], a, g)
    # frase 5: NADA. Frases 6 y 7: vuelve la curiosidad, punteada, y corre con el pulso azul
    g6, h6 = rejilla(TB.cgp, TB.pulso0, 0.27)
    for i, q in enumerate(g6):
        nota(notita((55, 62, 67, 62)[i % 4], 0.4, 0.5), q, -34, 0.3 * (-1) ** i)
    g7, h7 = rejilla(TB.pulso0, TB.estrella, 0.125)
    for i, q in enumerate(g7):
        u = i / len(g7)
        nota(notita((55, 62, 67, 71, 74, 71, 67, 62)[i % 8] + (12 if u > 0.55 else 0), 0.3, 0.7), q, -33 + 3 * u, 0.4 * (-1) ** i)
        if i % 2 == 0:
            nota(bajo((43, 43, 48, 50)[int(u * 3.99)], 0.24, 0.6), q, -30.5 + 1.5 * u)
    # frase 8: un latido grave; la tensión floja del concurso
    a, b = T.y8 + 0.2, TB.vuelve - 0.05
    g8, h8 = rejilla(a, b, 0.52)
    for i, q in enumerate(g8):
        u = i / max(1, len(g8) - 1)
        for dq, g in ((0, 0), (0.17, -4)):
            nota(bajo(43, 0.30, 0.45), q + dq * h8 / 0.52, -30 + 2 * u + g)
    d = b - a
    t = seg(d)
    x = sum(a_ * np.sin(PI2 * float(hz(m)) * t + m) for m, a_ in ((55, 1.0), (62, 0.7), (63, 0.5), (74, 0.25))) * sm(0, 0.8, t) * cl((d - t) / 0.06) * (0.6 + 0.4 * t / d)
    nota(est(x), a, -34)
    # frase 9: SOL MAYOR. La marca, el lema, el empujón y el precio caen en su sitio de la rejilla
    ACO = ((43, (67, 71, 74, 79)), (40, (67, 71, 76, 79)), (48, (67, 72, 76, 79)), (50, (66, 69, 74, 78)))        # sol, mi menor, do, re
    tr = [TB.marca, TB.lema, 0, 0, TB.precio]
    tr[2], tr[3] = tr[1] + (tr[4] - tr[1]) * 0.42, tr[1] + (tr[4] - tr[1]) * 0.74
    r = rnd(321)

    def compas(a, b, ba, ac, lu, paso=0.23):
        G, h = rejilla(a, b, paso)
        for i, q in enumerate(G):
            if i % 2 == 0:
                nota(bajo(ba, 0.36, 0.9), q, lu + (1.5 if i == 0 else 0))
            nota(notita(ac[(i * 2 + i // 4) % 4] + (12 if i % 4 == 3 else 0), 0.45, 1.2), q, lu - 4.5, 0.55 * (-1) ** i)
            t = seg(0.05)                                                                             # un huevo de arena: el aire del ritmo
            if i:
                nota(pan(filtra(r.standard_normal(len(t)), 6500, 13000, 1) * np.exp(-t / (0.014 if i % 2 else 0.007)), 0.35), q, lu - 13)
        d = b - a + 0.12
        t = seg(d)
        nota(acorde([(m, 0.8) for m in ac], d, 9, 0.35, 0.10, int(a * 10), 0.8, 5) * cl((d - t) / 0.12)[:, None], a, lu - 5)
    for i in range(4):
        compas(tr[i], tr[i + 1], *ACO[i], -25.5 + 0.4 * i)
    compas(TB.precio, TB.mes, 43, (67, 71, 74, 79), -24.5)
    compas(TB.mes, TB.casa + 0.02, 43, (71, 74, 79, 83), -25.0)
    # frase 10: baja con el dron, se va torciendo hacia el principio
    G, h = rejilla(TB.casa + 0.02, TB.tirada, 0.23)
    for i, q in enumerate(G):
        u = i / len(G)
        ba = (48, 46, 44)[min(2, int(u * 3))]
        if i % 2 == 0:
            nota(bajo(ba, 0.32, 0.8 - 0.2 * u), q, -26.5)
        nota(notita(ba + (19, 24, 27, 24)[i % 4] + (0 if u < 0.6 else 1 * (i % 2)), 0.35, 1.0 - 0.5 * u), q, -31.5, 0.5 * (-1) ** i)

    # ============================================================ 13 · MEZCLA (en el nivel final)
    # el fondo: hondo con la voz, vivo en sus huecos
    pista["calle"] *= dB(1.0 - 3.0 * sig)[:, None]
    # tras el ¡PUM!, los oídos se cierran: lo de fuera llega sordo hasta que habla la voz
    sordo = (sm(TB.pum + 0.03, TB.pum + 0.09, ts) * (1 - sm(vuel0, vuel1, ts)))[:, None]
    for k_ in ("calle", "red", "traca", "musica"):
        pista[k_] = pista[k_] * (1 - sordo) + filtra(pista[k_], None, 620, 2) * sordo * dB(-24.0 if k_ == "traca" else -8.0)
    # los picos de vidrio y de arco se redondean solos (saturación suave): igual de fuertes al oído, sin que el limitador hunda lo demás
    for k_, a_ in (("traca", 0.30), ("libre", 0.62), ("medio", 0.45), ("golpes", 0.35)):
        pista[k_] = a_ * np.tanh(pista[k_] / a_)
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]
    bula = np.zeros(nc)                   # los golpes con permiso para pisar la voz un instante
    for q, d_, g in [(q, 0.02, 5) for q in pl if q < T.marca - 0.02] + [(ini["t"], 0.05, 9), (TB.revienta, 0.05, 8), (TB.pum, 0.10, 13), (TB.qR, 0.03, 5), (TB.qS, 0.03, 5), (TB.qT, 0.03, 5), (TB.marca, 0.05, 4), (TB.precio, 0.04, 7), (TB.mes, 0.06, 5)]:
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
    # LA MARCA se tiene que entender hasta en un móvil: mientras dice «¡Bomberados!», las plantas, los vecinos y el neón se apartan (comprobado transcribiendo la mezcla sin graves: se oía «pomperados»)
    b9 = next((w["end"] for w in LINES[8]["words"]), T.marca + 0.8)
    k9 = sm(T.marca - 0.06, T.marca + 0.02, ts) * (1 - sm(b9 - 0.10, b9 + 0.15, ts))
    for k_, q in (("medio", -8.0), ("tono", -5.0), ("musica", -4.0), ("libre", -3.0)):
        pista[k_] *= dB(q * k9)[:, None]
    fondo = cede(sum(pista[k_] for k_ in ("golpes", "tono", "red", "calle")), 10.5, 11.0, "lo seguido")
    music = cede(pista["musica"], 13.0, 13.5, "la música", 0.25)
    traca = cede(pista["traca"], 5.0, 7.0, "la traca", 2.5, (sk, sb, sm(0.2, 0.8, silaba)), 1)
    med = cede(pista["medio"], 8.0, 9.5, "lo que pasa una vez", 1.0)
    lib = cede(pista["libre"], 6.0, 8.0, "lo que manda un instante", 0.8)
    y = cede(fondo + music + traca + med + lib, 10.0, 12.5, "todo junto", 1.0) + pista["fijo"]
    y *= dB(-8.0 * k9 - 5.0 * sm(T.mandaselo - 0.06, T.mandaselo + 0.02, ts) * (1 - sm(T.quien - 0.06, T.quien + 0.06, ts)) - 7.0 * sm(T.marca - 0.05, T.marca + 0.01, ts) * (1 - sm(TB.marca - 0.012, TB.marca - 0.002, ts)))[:, None]      # y la «B», limpia, hasta que cae el acorde

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.74 - vp, 0.26), 0.95 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    # el AAC del vídeo se pasa del techo en los golpes más secos: en su primer instante se les deja menos sitio
    tq = np.arange(len(vp)) / 1000
    for q, cae in ((TB.marca, 2.0), (TB.pum, 2.4), (TB.precio, 1.2), (TB.mes, 1.2), (TB.revienta, 1.2), (ini["t"], 1.0), (TB.tirada, 2.0)):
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
        for k_, x in dict(fondo=fondo, musica=music, traca=traca, medio=med, libre=lib, fijo=pista["fijo"], calle=pista["calle"], red=pista["red"]).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
