# Efectos de «¡Ya ha explotado!» (la velocidad del sonido; ficha de Adrián del viernes 1, vídeo 1). Aquí el sonido es el protagonista: una explosión que NO se oye, un bombero que silba, y el ¡BUM! seis segundos después.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js y web/camara.js (los que pintan la escena) y de ahí salen T, S.TB, S.notas y las curvas. Todo sintetizado (numpy y scipy), sin archivos.
# Se trabaja EN EL NIVEL FINAL: los LUFS de cada suceso son los que se oirán en el vídeo; al escribir se deshace lo que luego hará compose.py (volumen de la mezcla y los 8 dB que quita en «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero (ambiente, silbido y ecos).
# Todo lo tonal va en sol mayor, el tono de la tonadilla que silba (S.notas: re-sol-si-la…).
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_sonido --sfx  → out/sfx.wav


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
    T, TB, NOTAS, CUR = N(ESC["T"]), N(ESC["TB"]), ESC["notas"], ESC["curvas"]
    NF = int(round(T.end * SR))           # muestras hasta el último fotograma: aquí el vídeo vuelve a empezar
    N2 = int((END + 1) * SR)
    ts = np.arange(NF) / SR
    tk = np.minimum(np.arange(len(CUR["temblor"])) * ESC["paso"], T.end)
    fin = lambda i: LINES[i - 1]["end"]  # noqa: E731

    # ------------------------------------------------------------ ladrillos
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731
    hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)  # noqa: E731
    seg = lambda d: np.arange(int(round(d * SR))) / SR  # noqa: E731
    al = lambda y: np.interp(ts, tk, y)  # noqa: E731    de la escena (200 Hz) a audio
    rnd = lambda s: np.random.default_rng(s)  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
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
        n = int(round(d * SR))
        m = sf.next_fast_len(n)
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

    def chasca(d, k, ritmo, seed, f=(900, 6000), tau=(0.0006, 0.004), ancho=0.9, puro=0.5):   # chasquidos sueltos (tierra, piedrecitas, cristalitos): k(u) 0–1, cuántos suenan en cada momento
        n, r = int(d * SR), rnd(seed)
        y = np.zeros((n + SR // 2, 2))
        for i in range(r.poisson(ritmo * d)):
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

    PISTAS = ("aire", "agua", "pajaros", "silbido", "golpes", "tono", "medio", "libre", "fijo")   # según cuánto cede cada una con la voz: «medio» (rebobinados, caída) poco; «libre» (los golpes que mandan un instante) casi nada; «fijo», nada
    pista = {k: np.zeros((NF, 2)) for k in PISTAS}
    suc = []

    def pega(b, x, at, g=1.0):            # suma x en b, en el instante at, dando la vuelta al final
        x, s = est(x), int(round(at * SR))
        while len(x):
            i = s % NF
            k = min(len(x), NF - i)
            b[i:i + k] += x[:k] * g
            x, s = x[k:], s + k

    def put(x, at, lu, p, n=None, corta=None, fo=0.05):   # un suceso a su sonoridad (LUFS momentáneos); corta: dura como mucho eso
        x = est(x).copy()
        if corta:
            x = x[:int(corta * SR)]
        k = min(len(x), int(fo * SR))
        x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
        x *= dB(lu - lufs(x))
        pega(pista[p], x, at)
        if n:
            suc.append([n, round(float(at), 3), lu, p])
        return x

    def campo(x, seco=1.0, lejos=0.0, seed=5, rebote=1.0):   # el aire libre: suelo, costado del camión y un rastro corto y apagado; lejos: 0 aquí … 1 a cientos de metros
        d = 0.9
        t = seg(d)
        IR = color(len(t), [(150, -14), (400, -2), (1200, 0), (3000, -5), (7000, -22)], seed) * (np.exp(-t / 0.17) * cl((t - 0.02) / 0.05))[:, None] * (0.0022 + 0.011 * lejos) * rebote
        for q, a, pp in ((0.0, seco, 0), (0.0043, 0.20, 0.1), (0.0236, 0.15, 0.55), (0.031, 0.08, -0.4), (0.19, 0.030, -0.7), (0.37, 0.022, 0.8)):
            i = int(q * SR)
            IR[i:i + (8 if q else 1)] += pan(np.hanning(10)[1:-1] / 4.5 * a * rebote, pp) if q else pan(np.ones(1) * a, pp)
        return sg.fftconvolve(est(x), IR, axes=0)

    # ------------------------------------------------------------ la cámara: a qué distancia está de él y a qué velocidad vuela
    if ESC["cam"]:
        P = np.array(ESC["cam"], float)[:, :3]
        dist = np.linalg.norm(P - [0, 1.6, -0.5], axis=1)
        vel = np.linalg.norm(np.gradient(P, ESC["paso"], axis=0), axis=1)
        vel = np.convolve(np.pad(vel, 16, "edge"), np.hanning(33) / 16, "same")[16:-16]
    else:
        print("sfx: sin camara.js; el dron, a ojo:", ESC.get("aviso"))
        dist = 6 + 550 * sm(TB.sube + 0.5, TB.barre, tk) * (1 - sm(TB.reb1, TB.fin1, tk))
        vel = np.abs(np.gradient(dist, ESC["paso"]))
    cerca = cl(6.2 / np.maximum(dist, 4), 0, 1.25)                                                    # 1 a su lado … casi 0 a 400 m
    cercaA = al(cerca)

    # ------------------------------------------------------------ cuándo habla la voz (se mide la de verdad, como la deja compose.py)
    SV, GAN = Q.get("mezcla", {}).get("sfx", 0.35), float(dB(Q.get("mezcla", {}).get("ganancia", 0.0)))
    tm = np.arange(NF // 48 + 1) / 1000
    env = np.minimum(1, sum((cl((tm - a) / 0.08) * cl((b - tm) / 0.08) for a, b in realce()), np.zeros(len(tm))))
    r = subprocess.run(["ffmpeg", "-v", "quiet", "-i", AUDIO, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    voz = np.frombuffer(r.stdout, np.float32).astype(float)
    voz = np.pad(voz, (0, max(0, NF - len(voz))))[:NF] * GAN * (1 + 0.41 * np.interp(ts, tm, env))
    if np.abs(voz).max() < 1e-3:
        print("sfx: sin voz (o en silencio): los efectos se apartan según tiempos.json")
        for w in WORDS:
            voz += 0.13 * ((ts > w["start"]) & (ts < w["end"])) * np.sin(PI2 * 700 * ts)
    H10 = SR // 100                       # todo lo que mide, cada 10 ms
    nc = NF // H10
    tc = (np.arange(nc) + 0.5) / 100
    gau = lambda y, k: np.convolve(np.pad(y, 3 * k, "wrap"), np.exp(-0.5 * (np.arange(-3 * k, 3 * k + 1) / k) ** 2) / np.exp(-0.5 * (np.arange(-3 * k, 3 * k + 1) / k) ** 2).sum(), "same")[3 * k:-3 * k]  # noqa: E731
    cada = lambda x: gau((est(x)[:nc * H10] ** 2).sum(1).reshape(nc, H10).mean(1), 3) + 1e-13  # noqa: E731
    cerr = lambda y, a, b: np.max([np.roll(y, j) for j in range(-a, b + 1)], 0)  # noqa: E731   se adelanta a, se queda b (centésimas)
    BANDA = sg.butter(2, (300, 4200), "band", fs=SR, output="sos")
    ek = cerr(cada(filK(voz)), 6, 14)                                                                 # sonoridad de la voz: entre sílaba y sílaba sigue contando
    eb = cerr(cada(sg.sosfilt(BANDA, voz)), 6, 14)
    lv = 10 * np.log10(ek)
    habla = gau(cl((lv - (np.percentile(lv, 90) - 24)) / 8), 4)                                       # 0–1
    ek, eb = (np.maximum(e, np.percentile(e, 88) * 10 ** -0.9) for e in (ek, eb))                       # en las sílabas flojas y en los finales de frase no hace falta esconderse más: si no, el fondo bombea
    sigue = gau(-cerr(-cerr(habla, 22, 22), 22, 22), 7)                                               # igual, sin contar las pausas de menos de 0,45 s (si no, el fondo bombea)
    hab, sig = (lambda y: np.interp(ts, tc, y, period=T.end))(habla), np.interp(ts, tc, sigue, period=T.end)

    # ============================================================ 1 · EL CAMPO EN CALMA (todo periódico con el vídeo)
    # cuándo hay calma: del principio al ¡bum!; al rebobinar vuelve; en el vacío no hay nada; en la pregunta, después del susto, casi no hay pájaros
    lentoM = cl(sm(TB.flash3 - 0.1, TB.flash3 + 0.3, ts) * (1 - sm(TB.reb3, TB.fin3, ts)) + sm(TB.flash4 - 0.1, TB.flash4 + 0.3, ts) * (1 - sm(TB.llega4, TB.cae, ts)))    # 1: a cámara lenta, el mundo contiene el aliento
    brisa = color(NF, [(50, -26), (110, -9), (220, -1), (420, 0), (900, -5), (1800, -12), (4000, -20), (9000, -34)], 21, junto=0.25) * lento(NF, 0.55, 22, 0.40)[:, None]
    hierba = color(NF, [(900, -40), (2200, -10), (4200, 0), (7000, -2), (11000, -10), (16000, -26)], 23, junto=0.1) * (lento(NF, 0.55, 22, 0.75) * lento(NF, 6, 24, 0.22))[:, None]
    base = 1 - 0.55 * lentoM
    pista["aire"] += (brisa * dB(-41.5) + hierba * (dB(-50) * cl(0.25 + cercaA))[:, None]) * base[:, None]

    # el agua que llena el camión: un hilo que cae en una cisterna medio llena. Cientos de burbujas (cada una, un tono que sube y se apaga) y un fondo de chorrito
    r = rnd(31)
    agua = color(NF, [(250, -30), (500, -8), (900, -2), (1700, 0), (3200, -5), (6000, -14), (12000, -30)], 32, junto=0.4) * lento(NF, 9, 33, 0.35)[:, None] * 0.30
    for i in range(int(T.end * 34)):
        f0, tau = 420 * (3300 / 420) ** (r.random() ** 1.25), 0
        tau = 0.9 * 13 / f0 * r.uniform(0.7, 1.4)
        t = seg(min(0.16, 6 * tau))
        x = np.sin(PI2 * f0 * (t + r.uniform(0.6, 2.4) * t * t)) * np.exp(-t / tau) * cl(t / 0.0015)
        pega(agua, pan(x, 0.0 + r.uniform(-0.5, 0.5)), r.uniform(0, T.end), min(4, r.pareto(1.8) + 0.25) * (500 / f0) ** 0.25 * 0.9)
    agua = 0.75 * agua + 0.5 * sg.sosfilt(sg.butter(1, (330, 720), "band", fs=SR, output="sos"), agua, axis=0)      # la cisterna resuena
    agua /= np.sqrt((agua ** 2).mean())
    pista["agua"] += pan(agua.mean(1), -0.55) * 0.75 * (dB(-43.0) * cercaA ** 1.3 * base)[:, None] + agua * 0.4 * (dB(-43.0) * cercaA ** 1.3 * base)[:, None]

    # PÁJAROS. Gorriones: «chip», «chirrip»: un silbo ronco de 60–110 ms que sube y baja, con armónicos. La perdiz roja, lejos: «chuc, chuc, chuc-chucarr»
    def gorrion(r, tipo):
        d = r.uniform(0.055, 0.10)
        t = seg(d)
        u = t / d
        f0 = r.uniform(3000, 3900)
        if tipo == 0:                     # chip: sube de golpe y cae
            f = f0 * (0.86 + 0.42 * np.exp(-((u - 0.28) / 0.22) ** 2) - 0.10 * u)
        elif tipo == 1:                   # cheep: dos jorobas
            f = f0 * (0.92 + 0.26 * np.exp(-((u - 0.2) / 0.13) ** 2) + 0.17 * np.exp(-((u - 0.68) / 0.15) ** 2))
        else:                             # chrrr: trino áspero
            f = f0 * (0.95 + 0.09 * np.sin(PI2 * 78 * t) + 0.12 * (1 - u))
        ph = PI2 * np.cumsum(f * (1 + 0.004 * r.standard_normal(len(t)))) / SR
        y = np.sin(ph) + 0.32 * np.sin(2 * ph + 0.7) + 0.10 * np.sin(3 * ph) + 0.05 * r.standard_normal(len(t))
        return y * np.sin(np.pi * u ** 0.75) ** 0.8

    def perdiz(r):                        # una llamada entera (≈ 1,9 s)
        y = np.zeros(int(2.4 * SR))
        q = 0.0
        for i, (dt, fuerte) in enumerate(((0.21, 0.5), (0.20, 0.6), (0.19, 0.75), (0.17, 0.85), (0.115, 1.0), (0.25, 1.0), (0.115, 0.95), (0.25, 0.9), (0.115, 0.8), (0.3, 0.7))):
            largo = i in (5, 7, 9)
            d = 0.135 if largo else 0.062
            t = seg(d)
            u = t / d
            f = (930 if largo else 760) * (0.9 + 0.22 * np.sin(np.pi * u ** 0.8)) * r.uniform(0.985, 1.015)
            ph = PI2 * np.cumsum(f) / SR
            x = sum(a * np.sin(k * ph + k) for k, a in ((1, 0.6), (2, 1.0), (3, 0.75), (4, 0.4), (5, 0.18))) * (1 + 0.55 * np.sin(PI2 * 96 * t)) * np.sin(np.pi * u) ** 0.6
            j = int(q * SR)
            y[j:j + len(x)] += x * fuerte
            q += dt
        return filtra(y, 500, 3600)
    calma = [(-2.6, TB.bum - 0.12, 1.0), (TB.fin1 + 0.1, TB.flash3, 0.8), (TB.fin3 + 0.1, TB.flash4, 0.5)]                                # dónde cantan (lo de antes de 0 es el final del vídeo)
    r = rnd(41)
    ave = np.zeros((NF, 2))
    voces = [(-0.75, 0.6, 1.0), (0.62, 1.0, 1.06), (0.2, 0.33, 0.93), (0.92, 0.5, 1.13)]              # cuatro gorriones: dónde está cada uno, cuánto se oye y su tono
    for a, b, g in calma:
        q = a + r.uniform(0.05, 0.3)
        while q < b - 0.1:
            p, cu, tono = voces[r.integers(0, 4)]
            for j in range(r.integers(1, 5)):
                if q < b - 0.1:
                    x = gorrion(r, r.integers(0, 3))
                    x = np.interp(np.arange(0, len(x) - 1, tono), np.arange(len(x)), x)
                    pega(ave, pan(x, p), q, g * cu * r.uniform(0.55, 1))
                q += r.uniform(0.13, 0.24)
            q += r.exponential(0.26) + 0.04
    ave = campo(ave, 1.0, 0.25, 42)
    x = np.zeros((NF, 2))
    pega(x, ave, 0)
    pista["pajaros"] += x / np.abs(x).max() * dB(-18.5)
    for at, lu in ((T.camino - 1.35, -36.0), (T.end - 1.35, -37.0)):                                   # la perdiz, lejísimos, en los respiros
        put(campo(pan(perdiz(rnd(43)), 0.75), 0.35, 1.0, 44), at, lu, "pajaros", "perdiz, lejos")

    # ============================================================ 2 · ÉL SILBA
    # una línea de tiempo recta (de −3 s a 11 s); lo de antes de 0 cae al final del vídeo: la melodía no se corta en la unión
    A0, A1, CR = -3.0, TB.noto2 + 0.6, 1000
    c = np.arange(int((A1 - A0) * CR)) / CR + A0                                                       # 1 kHz: boca y pulmones no van más deprisa
    M = sorted([[a - (T.end if a > TB.golpe else 0), d, m] for a, d, m in NOTAS])
    r = rnd(51)
    midi, amp, sop, pufs = np.full(len(c), float(M[0][2])), np.zeros(len(c)), np.zeros(len(c)), []
    for i, (a, d, m) in enumerate(M):
        ant, sig_ = M[i - 1] if i else None, M[i + 1] if i + 1 < len(M) else None
        suelto = ant is None or a - (ant[0] + ant[1]) > 0.10                                          # viene de un respiro
        picado = suelto or ant[2] == m or (i % 5 == 3)                                                # «tu»: con la lengua; si no, ligado
        b = a + d
        cierra = sig_ is None or sig_[0] - b > 0.10
        m_ = m + r.normal(0, 0.075) + (0.05 if m >= 95 else -0.03)                                    # las agudas, un pelo altas; las graves, un pelo bajas
        k = c >= a - 0.045
        if suelto:
            midi[k] = m_ - 1.5 * np.exp(-(c[k] - a + 0.045) / 0.034)                                  # entra desde abajo
        else:
            W = 0.030 + 0.004 * abs(m - ant[2]) + r.uniform(0, 0.012)                                 # resbala hasta la nota y se pasa un poco
            u = (c[k] - a - 0.004) / W
            q = 1 / (1 + np.exp(-4.2 * u))
            midi[k] = midi[k] * (1 - q) + (m_ + 0.16 * np.sign(m - ant[2]) * np.exp(-np.maximum(0, u) * 1.1)) * q
        e = c - a
        dentro = (e >= -0.05) & (c < b + 0.12)
        fz = dB(r.normal(0, 1.0) + (1.3 if d > 0.35 else 0) + (0.8 if m >= 95 else 0) - (1.0 if m <= 88 else 0))
        w = sm(-0.012, 0.030 if picado else 0.045, e) * (1 - sm(b - (0.055 if cierra else 0.0), b + (0.035 if cierra else 0.03), c))   # sopla hasta el final; al cerrar, se apaga
        w = w * (0.86 + 0.14 * np.sin(np.pi * cl(e / d)) ** 0.7) * fz
        amp = np.where(dentro, np.maximum(amp, w), amp)
        if picado and not suelto:
            h = np.exp(-((e + 0.006) / 0.013) ** 2)
            amp *= 1 - 0.93 * h                                                                       # la lengua corta el aire un instante
        elif not suelto:
            amp *= 1 - 0.30 * np.exp(-(e / 0.018) ** 2)
        if picado:
            pufs.append((a, 1.0 if suelto else 0.7))
        vib = sm(0.13, 0.42, e) * (e < d + 0.05) * (0.36 if d > 0.35 else 0.10)                        # el vibrato crece en las largas
        ph = PI2 * (5.1 * np.maximum(0, e) + 0.9 * np.maximum(0, e) ** 2) + r.uniform(0, 1)
        midi += np.where(dentro, vib * np.sin(ph), 0)
        amp *= np.where(dentro, 1 + 0.55 * vib * np.sin(ph + 1.1), 1)
        if cierra:
            midi -= np.where((c > b - 0.05) & (c < b + 0.12), 0.9 * cl((c - b + 0.05) / 0.1) ** 1.5, 0)      # se cae al soltar
    oido = np.interp(c, tk, np.array(CUR["temblor"]), left=0)
    midi += 0.45 * np.exp(-((c - TB.noto1 - 0.07) / 0.05) ** 2) * np.sin(PI2 * 9 * (c - TB.noto1))     # el secreto: al temblarle la mano, la nota le hace un gallito
    lp = lambda f, s: sg.sosfiltfilt(sg.butter(2, f, "low", fs=CR, output="sos"), rnd(s).standard_normal(len(c)))  # noqa: E731
    der, tem, pul = lp(2.2, 52), lp(18, 53), lp(38, 54)
    midi += 0.055 * der / der.std() + 0.028 * tem / tem.std()                                          # nadie afina como una máquina
    amp *= 1 + 0.045 * pul / pul.std() + 0.06 * der / der.std()
    # el aire que se acaba: antes del ¡bum! no: ahí va a pleno pulmón. En TB.noto2 deja de silbar: la nota se le deshincha
    q = sm(TB.noto2 - 0.05, TB.noto2 + 0.11, c)
    midi -= 2.6 * q
    amp *= 1 - q
    amp *= c < TB.bum + (c > TB.fin1 - 0.3) * 99                                                       # el ¡bum! se la corta a media nota
    tw = np.arange(int((A1 - A0) * SR)) / SR + A0
    f = hz(np.interp(tw, c, midi))
    a_ = np.interp(tw, c, amp)
    ph = PI2 * np.cumsum(f) / SR
    zb = lambda bw, s: (lambda z: z / z.std())(sg.sosfilt(sg.butter(2, bw, "low", fs=SR, output="sos"), rnd(s).standard_normal(len(tw))))  # noqa: E731
    aire_n = lambda bw, s: zb(bw, s) * np.cos(ph) + zb(bw, s + 1) * np.sin(ph)  # noqa: E731    ruido pegado a la nota: el aire que pasa por el mismo agujero de los labios
    x = a_ * (np.sin(ph) + 0.030 * np.sin(2 * ph + 0.5) + 0.010 * np.sin(3 * ph + 1.3) + 0.004 * np.sin(4 * ph))
    x += a_ ** 0.8 * (0.036 * aire_n(45, 55) + 0.045 * aire_n(260, 57) + 0.022 * aire_n(900, 59))
    so = np.interp(tw, c, np.convolve(amp, np.hanning(45) / 22, "same"))
    ban = lambda lo, hi, s: (lambda z: z / z.std())(sg.sosfilt(sg.butter(2, (lo, hi), "band", fs=SR, output="sos"), rnd(s).standard_normal(len(tw))))  # noqa: E731
    x += so * (0.016 * ban(2500, 9000, 61) + 0.010 * ban(700, 2400, 62))                               # el soplido
    for a, g in pufs:                                                                                 # el «tu» de cada ataque
        i = int((a - 0.014 - A0) * SR)
        if i > 0 and not (TB.bum <= a < TB.fin1 - 0.2):
            t = seg(0.045)
            y = rnd(int(a * 1000) + 9000).standard_normal(len(t)) * np.exp(-t / 0.009) * cl(t / 0.0015)
            x[i:i + len(t)] += filtra(y, 1300, 6500, 1) * 0.085 * g
    for (a, d, _), (b, _, _) in zip(M, M[1:]):                                                         # coge aire en los respiros
        h = b - a - d
        if 0.17 < h < 1.2 and b < TB.bum:
            dd = min(0.24, h * 0.85)
            t = seg(dd)
            i = int((b - 0.05 - dd - A0) * SR)
            y = barrido(dd, 1100 * 2.1 ** (t / dd), 0.7, int(abs(b) * 100) + 70, 1) * np.sin(np.pi * (t / dd) ** 1.3) ** 1.2
            x[i:i + len(t)] += y * 0.030
    corte = (tw < TB.bum) | (tw > TB.fin1 - 0.3)
    x *= corte
    i = int((TB.bum - A0) * SR)
    x[i - 96:i] *= np.linspace(1, 0, 96)                                                               # 2 ms: sin chasquido, pero de cuajo
    lejano = np.interp(tw, np.concatenate([tk - T.end, tk]), np.concatenate([cerca, cerca])) ** 0.45    # el dron se aparta: un poco menos
    y = campo(pan(x * lejano, -0.16), 1.0, 0.18, 63, 0.5)
    y += np.pad(filtra(campo(pan(x * 0.022, 0.5), 0.2, 0.7, 64), 700, 2300), ((int(0.62 * SR), 0), (0, 0)))[:len(y)]    # un eco del campo, casi nada
    pega(pista["silbido"], y * dB(-17.5), A0)
    suc.append(["silba", 0.0, -20.0, "silbido"])

    # ============================================================ 3 · LA TUBERÍA
    ACERO = [(212, 0.35, 0.10), (398, 0.8, 0.16), (631, 0.6, 0.20), (1012, 1.0, 0.22), (1571, 0.75, 0.20), (2247, 0.62, 0.17), (3068, 0.45, 0.13), (4205, 0.33, 0.09), (5630, 0.2, 0.06), (7400, 0.12, 0.04)]    # tubo de acero DN 200, lleno de agua: parciales que no casan entre sí

    def traqueteo(d, seed, fuerza=1.0):   # la abrazadera y las bridas castañetean al ritmo con el que tiembla en la imagen (S.vibra: 15,3 y 23,7 Hz)
        n = int(d * SR)
        y, r = np.zeros((n + SR // 2, 2)), rnd(seed)
        t = seg(d)
        tem_ = np.exp(-t / 0.30 / (0.6 + 0.4 * fuerza)) * cl(t / 0.012)
        zum = sum(a * np.sin(PI2 * f * t + i) for i, (f, a) in enumerate(((96, 1.0), (192.7, 0.8), (287, 0.55), (398, 0.5), (631, 0.35), (1012, 0.18))))
        y[:n] += pan(zum * tem_ * (0.62 + 0.38 * np.sin(PI2 * 15.3 * t)) * 0.55, 0.15)
        for w in (15.3 * 2, 23.7):
            q = 0.004
            while q < d:
                g = np.interp(q, t, tem_) * r.uniform(0.5, 1.0)
                if g > 0.02:
                    k = [(f * r.uniform(0.985, 1.015) * 1.35, a * r.uniform(0.4, 1), tau * 0.28) for f, a, tau in ACERO[2:]]
                    x = modos(0.12, k, r.integers(1 << 30), golpe=0.5)
                    pega_l(y, pan(x, 0.15 + r.uniform(-0.12, 0.12)), q, 0.42 * g ** 1.3)
                q += 1 / w * r.uniform(0.9, 1.1)
        return y

    def pega_l(b, x, at, g=1.0):          # suma sin dar la vuelta
        s = int(at * SR)
        x = est(x)[:len(b) - s]
        b[s:s + len(x)] += x * g
    put(campo(traqueteo(0.9, 71, 0.5)), TB.noto1, -36.5, "tono", "el secreto: la tubería zumba")
    put(chasca(0.5, lambda u: np.exp(-u * 3), 30, 72, (1400, 5200), (0.002, 0.007), 0.4, 0.95), TB.noto1 + 0.03, -46, "agua", "gotas que saltan")
    # ella corre hacia él por la hierba y le da dos toques en el hombro
    for i, q in enumerate((3.45, 3.776, 4.097, 4.423, 4.747, 4.99, 5.274, 5.54, 5.66)):                 # las pisadas de web/companera.js (sus instantes exactos)
        t = seg(0.16)
        x = color(len(t), [(60, -12), (130, -2), (400, -3), (1500, -8), (4000, -9), (9000, -24)], 80 + i, junto=0.6) * (np.exp(-((t - 0.02) / 0.016) ** 2) + 0.35 * np.exp(-t / 0.05) * cl(t / 0.03))[:, None]
        x += est(0.9 * np.sin(PI2 * (88 - 200 * t) * t) * np.exp(-t / 0.03) * cl(t / 0.003))
        put(pan(x.mean(1), 0.6 - 0.055 * i), q, -42 + (1.1 * i if i < 7 else 0.5), "golpes", "ella corre" if i == 0 else None)
    for i, q in enumerate((5.48, 5.75)):                                                               # los dos toques en el hombro (web/companera.js)
        t = seg(0.12)
        x = np.sin(PI2 * (150 - 380 * t) * t) * np.exp(-t / 0.022) * cl(t / 0.001) + 0.5 * filtra(rnd(90 + i).standard_normal(len(t)), 300, 2600) * np.exp(-t / 0.014) * cl(t / 0.001)
        put(campo(pan(x, 0.1)), q, -29.5 + i, "golpes", "dos toques en el hombro" if i == 0 else None)

    # ============================================================ 4 · EL ¡BUM!
    def trueno(d, seed, f1=520, f2=90, tau=1.3, bultos=1.0):   # el rodar: ruido grave que se oscurece y viene a oleadas
        t = seg(d)
        n = len(t)
        y = barrido(d, f2 + (f1 - f2) * np.exp(-t / 0.55), 1.0, seed) * 0.8 + color(n, [(22, -16), (38, -3), (60, 0), (110, -1), (190, -5), (330, -13), (700, -30)], seed + 1, junto=0.6)
        ola = np.zeros(n)
        r = rnd(seed + 2)
        for i in range(int(d * 3.2)):
            q = r.uniform(0, d)
            ola += r.uniform(0.4, 1.2) * np.exp(-((t - q) / r.uniform(0.09, 0.26)) ** 2)
        return y * (np.exp(-t / tau) * (0.45 + bultos * ola))[:, None]

    def bum(d=4.6, seed=100, corto=False):
        t = seg(d)
        r = rnd(seed)
        fs = 30 + 25 * np.exp(-t / 0.28) + 95 * np.exp(-t / 0.018)                                     # el subgrave: 55 → 30 Hz, con un latigazo al principio
        sub = np.sin(PI2 * np.cumsum(fs) / SR) * np.exp(-t / (0.34 if corto else 0.72)) * cl(t / 0.0012)
        grueso = np.tanh(3.2 * sub)                                                                    # saturado: salen los armónicos (90–250 Hz), lo único que da un móvil
        cuerpo = np.sin(PI2 * np.cumsum(104 + 120 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.17) + 0.7 * np.sin(PI2 * np.cumsum(158 + 150 * np.exp(-t / 0.04)) / SR + 1) * np.exp(-t / 0.12) + 0.45 * np.sin(PI2 * 236 * t + 2) * np.exp(-t / 0.085)
        y = est((0.66 * sub + 0.50 * grueso) * (0.35 + 0.65 * sm(0.004, 0.022, t)) + 1.30 * np.tanh(1.6 * cuerpo) * (0.55 + 0.45 * sm(0.002, 0.012, t)) * cl(t / 0.0008))    # primero el CRAC y, 15 ms después, el BUM
        y += color(len(t), [(60, -10), (110, 0), (260, 0), (600, -7), (1400, -17), (4000, -32)], seed + 1, junto=0.6) * (np.exp(-t / 0.16) * cl(t / 0.002))[:, None] * 0.75        # la onda de presión
        if not corto:
            y += color(len(t), [(400, -16), (1200, -3), (3000, 0), (7000, -2), (14000, -9)], seed + 2, junto=0.35) * (np.exp(-t / 0.012) + 0.30 * np.exp(-t / 0.06) + 0.06 * np.exp(-t / 0.3))[:, None] * 2.6      # el chasquido
            k = seg(0.0022)
            y[:len(k)] += est(np.where(k < 0.0011, 1 - k / 0.0011 * 0.4, -0.75) * 3.2)                 # el frente: un escalón seco
        return y, t
    y, t = bum()
    y += trueno(4.6, 110, 620, 80, 1.15, 0.9) * (0.40 * sm(0.03, 0.22, t))[:, None]
    y = np.tanh(y * 0.62) / 0.62
    y *= ((1 - sm(3.4, 4.6, t)) * (0.30 + 0.70 * np.exp(-np.maximum(0, t - 0.03) / 0.15)))[:, None]          # pega y se va: si no, es un ladrillo
    cola = y.copy()
    seco = 1 - sm(0.36, 0.64, t)
    # el golpe va por «libre» (hueco sin voz); la cola pasa a «golpes», que se aparta cuando entra la frase 3
    g = dB(-8.2 - lufs(y[:int(0.6 * SR)]))
    pega(pista["libre"], y * seco[:, None] * g, TB.bum)
    pega(pista["golpes"], cola * (1 - seco)[:, None] * g, TB.bum)
    suc.append(["¡BUM!", TB.bum, -8.2, "libre"])
    # dos ecos de las sierras, cada vez más oscuros y blandos: el mismo golpe, desparramado por la ladera
    for q, lu, f, s, p in ((1.1, -19.0, 620, 111, 0.6), (1.9, -22.0, 400, 112, -0.65)):
        e = filtra(bum(1.8, 120 + s, True)[0], 45, f, 1)
        k = seg(0.34)
        bl = np.exp(-k / 0.09) * cl(k / 0.025) * rnd(s).standard_normal(len(k))
        e = sg.fftconvolve(e, est(bl / np.sqrt((bl ** 2).sum())), axes=0) + trueno(2.14, s, f, 70, 0.5)[:int(1.8 * SR) + len(k) - 1] * 0.5
        put(e * [1 - 0.4 * p, 1 + 0.4 * p], TB.bum + q, lu, "medio", "eco de la sierra", fo=0.8)
    # lo que tiembla después: la tubería, el casco, la chapa del camión, la tierra que cae y los pájaros que salen volando
    put(campo(traqueteo(1.1, 131)), TB.bum + 0.05, -24, "golpes", "tiembla la tubería")
    casco = np.zeros((int(0.9 * SR), 2))
    for q, g in ((0, 1), (0.075, 0.5), (0.13, 0.65), (0.21, 0.3), (0.26, 0.35), (0.36, 0.18), (0.43, 0.12)):
        pega_l(casco, pan(modos(0.4, [(1840, 1, 0.035), (2710, 0.8, 0.045), (4120, 0.6, 0.03), (6050, 0.35, 0.02)], 132, golpe=0.35), -0.3), q, g)
    put(campo(casco), TB.bum + 0.16, -25, "golpes", "tintinea el casco")
    t = seg(0.9)
    x = filtra(np.sign(np.sin(PI2 * 41 * t)) * 0.3 + rnd(133).standard_normal(len(t)), 260, 1500) * (0.5 + 0.5 * np.sin(PI2 * 41 * t)) ** 2 * np.exp(-t / 0.22) * cl(t / 0.02)
    put(pan(x, -0.8), TB.bum + 0.04, -26, "golpes", "la chapa del camión")
    put(chasca(1.5, lambda u: np.exp(-u * 2.6) * cl(u / 0.06), 260, 134, (500, 5200), (0.0008, 0.004), 0.95, 0.25), TB.bum + 0.14, -26, "golpes", "llueve tierra")
    x = np.zeros((int(2.0 * SR), 2))
    for j in range(9):                                                                                # aletazos: cada pájaro, soplos a 13–19 Hz que se alejan
        r = rnd(140 + j)
        q, w, p0, p1 = r.uniform(0.18, 0.55), r.uniform(13, 19), r.uniform(-0.8, 0.8), r.choice([-1, 1])
        for i in range(r.integers(9, 18)):
            k = seg(0.04)
            y_ = filtra(r.standard_normal(len(k)), 450, 3200, 1) * np.sin(np.pi * k / 0.04) ** 2
            pega_l(x, pan(y_, cl(p0 + (p1 - p0) * i / 18, -1, 1)), q + i / w, np.exp(-i / 7))
        for i in range(r.integers(1, 4)):
            pega_l(x, pan(gorrion(r, 2) * 0.5, cl(p0 + 0.3 * p1, -1, 1)), q + 0.11 * i + 0.02, 0.6 * np.exp(-i / 3))
    put(campo(x), TB.bum + 0.02, -26, "golpes", "salen volando los pájaros")

    # ============================================================ 5 · EL VIENTO EN EL DRON (con la velocidad de verdad de la cámara) y los seis anillos
    v = vel * (np.array(tk) < TB.cae) + np.minimum(vel, 12) * (tk >= TB.golpe)
    k = cl(v / 130) ** 0.55
    fc = al(170 * 2 ** (3.1 * k))
    x = barrido(NF / SR, fc, 0.85, 151) * lento(NF, 5, 152, 0.22)[:, None]
    pista["aire"] += x * al(dB(-46 + 27 * k) * sm(0.02, 0.10, k))[:, None]
    d = 0.75
    t = seg(d)
    x = barrido(d, 240 * 11 ** ((t / d) ** 0.8), 0.7, 153) * (np.sin(np.pi * (t / d) ** 0.7) ** 1.5)[:, None]
    put(x, TB.sube, -21, "aire", "el dron sale disparado")
    # seis golpecitos afinados, uno por anillo: S.marcas pasa por 1…6 repartido por igual
    marimba = lambda m, d=0.7, br=0.5: modos(d, [(hz(m), 1, 0.17), (hz(m) * 3.93, 0.30 * br, 0.05), (hz(m) * 9.2, 0.10 * br, 0.018)], int(m * 10), 0.0012, 0.10 * br)  # noqa: E731
    mm = np.array(CUR["marcas"])
    for i, m in enumerate((67, 71, 74, 79, 83, 86)):
        q = tk[np.argmax((mm >= i + 1 - 1e-3) & (tk < TB.reb1))] if mm.max() > 5.9 else TB.barre + (i + 1) / 6 * (TB.barre2 - TB.barre)
        t = seg(0.7)
        x = pan(marimba(m) + 0.5 * marimba(m + 12, br=1.0), 0.0) + est(0.55 * np.sin(PI2 * (72 + 50 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.07) * cl(t / 0.001))
        put(campo(x, 1.0, 0.3), q, -24.5 + 0.6 * i, "tono", f"anillo {i + 1}")

    # ============================================================ 6 · LA MANO LO NOTA; EL ACERO; EL VIDRIO
    put(campo(traqueteo(1.0, 161)), TB.noto2, -19.5, "tono", "la tubería traquetea en su mano")

    def pulso(d, m0, m1, seed, vidrio=False):   # algo tenso que corre hacia nosotros: sube de tono, tiembla cada vez más deprisa y se acerca
        t = seg(d)
        u = t / d
        f = hz(m0 + (m1 - m0) * u ** 1.25)
        ph = PI2 * np.cumsum(f * (1 + 0.0016 * np.sin(PI2 * 5.5 * t))) / SR
        cre = 0.24 + 0.76 * u ** 1.7
        if vidrio:                        # copa frotada: casi senoidal, con el roce del dedo húmedo
            bat = 1 + 0.16 * np.sin(PI2 * np.cumsum(5 + 7 * u) / SR)
            y = np.sin(ph) + 0.55 * np.sin(1.0035 * ph + 1) + 0.24 * np.sin(2.32 * ph) + 0.11 * np.sin(4.25 * ph)
            y = y * bat + 0.12 * sg.sosfilt(sg.butter(2, (1800, 7000), "band", fs=SR, output="sos"), rnd(seed).standard_normal(len(t))) * (0.5 + 0.5 * np.sin(PI2 * np.cumsum(18 + 30 * u) / SR))
        else:                             # cable de acero: armónicos estirados que se abren
            y = sum((0.9 ** k) * np.sin(k * np.sqrt(1 + 0.0016 * k * k) * ph + k) * sm(0, 1, 0.35 + 1.5 * u - 0.09 * k) for k in range(1, 13)) * 0.6
            y *= 1 + 0.45 * u * np.sin(PI2 * np.cumsum(9 + 34 * u ** 2) / SR)
            y += 0.55 * barrido(d, 700 * 6 ** u, 0.35, seed, 1) * u
        p = 0.5 * (1 - u)
        return pan(y * cre * cl(t / 0.03) * cl((d - t) / 0.004), p)
    d = TB.llega3 - TB.flash3
    put(pulso(d, 43, 67, 171), TB.flash3, -23.0, "tono", "el pulso corre por el acero", fo=0.004)
    x = modos(1.9, [(f * 1.18, a, tau * 3.0) for f, a, tau in ACERO], 172, 0.0004, 1.1) + 0.6 * modos(1.9, [(171, 1, 0.09), (92, 0.8, 0.07)], 173)
    put(campo(pan(np.tanh(x * 0.8), 0.12), 1.0, 0.5), TB.llega3, -17.0, "libre", "¡TANG!: acero")
    # el acero se vuelve vidrio: cristalitos que corren de la mano hacia allá
    d = TB.vidrio2 - TB.vidrio + 0.25
    x = np.zeros((int((d + 0.6) * SR), 2))
    r = rnd(181)
    for i in range(46):
        u = r.random() ** 0.8
        m = 98 + 24 * u + r.choice([0, 2, 5, 7, 9]) - 5
        pega_l(x, pan(modos(0.35, [(hz(m), 1, r.uniform(0.02, 0.09)), (hz(m) * 2.32, 0.4, 0.02)], i + 200, 0.0005, 0.12), 0.1 + 0.8 * u * r.choice([-1, 1])), u * d, r.uniform(0.25, 1) * (1 - 0.6 * u))
    put(campo(x), TB.vidrio, -25, "tono", "el acero se vuelve vidrio")
    d = TB.llega4 - TB.flash4
    put(pulso(d, 74, 91, 191, True), TB.flash4, -25, "tono", "el pulso corre por el vidrio", fo=0.004)
    fv = hz(98)
    x = modos(1.9, [(fv, 1, 0.55), (fv * 2.32, 0.62, 0.34), (fv * 4.25, 0.36, 0.18), (fv * 6.63, 0.18, 0.09), (fv * 0.5, 0.10, 0.2)], 192, 0.0005, 0.35)
    put(campo(pan(x, 0.12), 1.0, 0.4), TB.llega4, -20.5, "libre", "¡TIN!: vidrio")

    # ============================================================ 7 · EL MUNDO SE CAE… Y NADA
    d = TB.vacio - TB.cae
    t = seg(d)
    u = t / d
    x = barrido(d, 1500 * (70 / 1500) ** (u ** 0.9), 0.8, 201) * (0.25 + 0.75 * u ** 1.5)[:, None]
    f = 392 * (24 / 392) ** (u ** 1.25)                                                               # el disco que se para: el acorde del mundo cae a plomo
    x += est(sum(a * np.sin(k * PI2 * np.cumsum(f) / SR + k) for k, a in ((1, 0.8), (1.4983, 0.5), (2, 0.45), (2.52, 0.3), (0.5, 0.7))) * 0.75 * (0.4 + 0.6 * u))
    x += trueno(d, 202, 300, 60, 9)[:len(t)] * (0.7 * u ** 2)[:, None]
    put(x * cl(t / 0.03)[:, None], TB.cae, -15.0, "medio", "el mundo se cae", fo=0.012)
    suc.append(["SILENCIO ABSOLUTO", TB.vacio, -120, "—"])
    # vuelve de golpe: aspira y pega
    d = TB.golpe - TB.vuelve
    t = seg(d)
    u = t / d
    x = barrido(d, 160 * 22 ** (u ** 1.4), 0.8, 203) * (0.02 + u ** 2.6)[:, None] + bum(d + 0.1, 204, True)[0][:len(t)][::-1] * (0.55 * u ** 1.5)[:, None]
    put(x * cl((d - t) / 0.004)[:, None], TB.vuelve, -15.0, "libre", "el mundo vuelve: aspira", fo=0.004)
    y, t = bum(1.4, 205, True)
    y += color(len(t), [(150, -8), (500, 0), (2000, -3), (6000, -9), (12000, -20)], 206, junto=0.4) * (np.exp(-t / 0.03) + 0.12 * np.exp(-t / 0.18))[:, None] * 0.9
    put(np.tanh(y * 0.8) * (np.exp(-t / 0.22) * 0.95 + 0.05 * np.exp(-t / 0.6))[:, None], TB.golpe, -13.0, "libre", "el golpe del mundo al volver", corta=0.9, fo=0.4)

    # ============================================================ 8 · LA PREGUNTA
    def tic(agudo, seed):                 # escape de cronómetro: dos chasquiditos de metal
        y = np.zeros(int(0.09 * SR))
        for q, g in ((0, 1), (0.011, 0.45)):
            x = modos(0.05, [(3150 if agudo else 2500, 1, 0.006), (5200 if agudo else 4300, 0.7, 0.004), (8300, 0.35, 0.003), (1150, 0.5, 0.007)], seed, 0.0002, 0.7)
            i = int(q * SR)
            y[i:i + len(x)] += x[:len(y) - i] * g
        return y
    t = seg(0.12)
    x = modos(0.12, [(1900, 1, 0.008), (3300, 0.8, 0.006), (610, 0.8, 0.012)], 211, 0.0002, 1.4)
    put(pan(x, -0.05), TB.flash5, -29, "libre", "clic del cronómetro (fogonazo mudo)")
    dt = (TB.bum5 - TB.flash5) / 6
    for i in range(6):
        put(pan(tic(i % 2 == 0, 212 + i % 2), 0.12 * (-1) ** i), TB.flash5 + (i + (0.45 if i == 0 else 0)) * dt, -35.5 + 0.5 * i, "tono", "seis segundos: seis tictacs" if i == 0 else None)
    y, t = bum(1.0, 221, True)
    put(filtra(y, None, 210, 2) * (np.exp(-t / 0.35))[:, None], TB.bum5, -17.5, "libre", "el ¡bum! corto, debajo de la voz", fo=0.4)
    for i, m in enumerate((79, 83, 86)):
        x = marimba(m, 0.8, 0.8) + 0.35 * modos(0.8, [(hz(m + 12), 1, 0.12)], 222 + i)
        put(campo(pan(x, -0.25 + 0.25 * i)), TB.opciones + 0.07 * i, -26, "tono", "salen las tres respuestas" if i == 0 else None)
    a, b = T.distancia - 0.25, T.comenta
    d = b - a
    t = seg(d)
    u = np.maximum(0, t - 0.05) % 0.5                                                                  # un latido grave por segundo de reloj partido en dos, no un zumbido (49 Hz seguidos suenan a enchufe)
    x = np.sin(PI2 * hz(31) * t) + 0.8 * np.sin(PI2 * hz(43) * t + 0.4) + 0.45 * np.sin(PI2 * hz(50) * t + 1) + 0.30 * np.sin(PI2 * hz(51) * t + 2) + 0.16 * np.sin(PI2 * hz(62) * t)
    x = est(np.tanh(1.3 * x) * (0.10 + 0.90 * np.exp(-u / 0.13) * cl(u / 0.012)))
    put(x * (sm(0, 0.8, t) * (0.5 + 0.5 * t / d) * (1 - sm(d - 0.12, d, t)))[:, None], a, -29, "tono", "tensión floja")
    q, i = a + 0.05, 0
    while q < b - 0.1:                                                                                # el reloj, sin pisar los toques de A, B y C
        if min(abs(q - z) for z in (T.a8, T.b8, T.c8)) > 0.09:
            put(pan(tic(i % 2 == 0, 212 + i % 2), 0.3 * (-1) ** i), q, -41, "tono", "tictac" if i == 0 else None)
        q, i = q + 0.25, i + 1
    x = campo(pan(modos(0.35, [(hz(74), 1, 0.05), (hz(74) * 2.76, 0.4, 0.02), (hz(86), 0.5, 0.035)], 231, 0.0006, 0.35), 0))
    for k in ("a8", "b8", "c8"):                                                                      # iguales entre sí: el sonido no da la respuesta
        put(x, T[k], -26.0, "fijo", "toque en " + k[0].upper())
    for i, (f0, q) in enumerate(((330, 0), (470, 0.095))):
        t = seg(0.16)
        x = np.sin(PI2 * np.cumsum(f0 * (1 + 1.5 * (t / 0.11) ** 1.6)) / SR) * np.exp(-t / 0.045) * cl(t / 0.003)
        put(campo(pan(x, -0.1 + 0.2 * i)), T.comenta + q, -23.5, "tono", "comenta: globito" if i == 0 else None)

    # ============================================================ 9 · LAS LETRAS GIGANTES (ninguna explosión: tierra, acero y oro)
    def tierra(d, seed, f=1.0):           # el suelo que se abre: ronquido, crujidos y terrones
        t = seg(d)
        y = color(len(t), [(28, -10), (48, 0), (95, 0), (180, -5), (420, -14), (1200, -26)], seed, junto=0.6) * (lento(len(t), 17, seed + 1, 0.55))[:, None]
        y += chasca(d, lambda u: 0.4 + 0.6 * u, 190 * f, seed + 2, (180, 2600), (0.002, 0.012), 0.9, 0.15)[:len(t)] * 0.45
        return y

    def chapon(m, d, seed, brillo=1.0, tau=0.8):   # una chapa enorme que se planta: grave que suena a sol, no a bomba
        f = hz(m)
        L = [(f * k, a, tau * q) for k, a, q in ((0.5, 0.9, 0.35), (1, 1.0, 0.6), (1.4983, 0.5, 0.5), (2, 0.8, 0.7), (2.52, 0.45, 0.6), (2.9966, 0.5, 0.6), (4.02, 0.5 * brillo, 0.6), (5.07, 0.4 * brillo, 0.5), (6.93, 0.3 * brillo, 0.4), (9.1, 0.22 * brillo, 0.3), (12.4, 0.15 * brillo, 0.22))]
        t = seg(d)
        return modos(d, L, seed, 0.0006, 0.8) * 0.5 + 0.9 * np.sin(PI2 * np.cumsum(hz(m - 12) * (1 + 1.3 * np.exp(-t / 0.022))) / SR) * np.exp(-t / 0.16) * cl(t / 0.001)

    def brillo(d, seed, n, m0=103, sube_=14):   # el sol en el metal: campanillas que corren de lado a lado
        x, r = np.zeros((int((d + 0.6) * SR), 2)), rnd(seed)
        esc = [0, 4, 7, 12, 16, 19]
        for i in range(n):
            u = (i + r.random()) / n
            m = m0 + esc[int(u * 5.99)] * sube_ / 19
            pega_l(x, pan(modos(0.5, [(hz(m), 1, r.uniform(0.05, 0.16)), (hz(m + 12), 0.3, 0.05)], i + seed, 0.0015), 1.7 * u - 0.85), u * d, r.uniform(0.3, 1) * (1 - 0.5 * u))
        return x
    a = max(fin(8) - 0.05, TB.marca - 0.30)
    d = TB.marca + 0.62 - a
    t = seg(d)
    put(tierra(d, 301) * (sm(0, TB.marca - a, t) ** 1.5 * (1 - 0.8 * sm(TB.marca - a + 0.05, d, t)))[:, None], a, -21, "golpes", "la tierra se abre")
    d = 2.4
    t = seg(d)
    x = est(chapon(43, d, 302, 1.0, 1.1)) + campo(pan(chapon(55, d, 303, 1.0, 0.7), 0.15))[:len(t)] * 0.55
    x += color(len(t), [(70, -6), (140, 0), (400, -3), (1500, -10), (5000, -16)], 304, junto=0.4) * (np.exp(-t / 0.045) * cl(t / 0.001))[:, None] * 0.8
    put(np.tanh(x * 0.8), TB.marca, -11.0, "libre", "BOMBERADOS: el golpe enorme", corta=d, fo=1.0)
    put(brillo(0.8, 305, 26), TB.marca + 0.10, -25, "tono", "brillo en BOMBERADOS")
    put(chasca(1.4, lambda u: np.exp(-u * 2.4), 200, 306, (250, 3600), (0.001, 0.007), 0.95, 0.2), TB.marca + 0.16, -27, "golpes", "terrones que caen")

    def planta(t0, d_sale, m, lu, seed, nombre, br):   # un renglón: ruge la tierra al salir y suena cuando se clava (0,42 de su recorrido, donde letras.js lo hace temblar)
        dd = 0.42 * d_sale
        t = seg(dd + 0.35)
        put(tierra(dd + 0.35, seed, 0.8) * (sm(0, dd, t) * (1 - sm(dd, dd + 0.35, t)))[:, None], t0, lu - 9, "golpes")
        return t0 + dd
    q = planta(T.que9 - 0.05, 0.5, 50, -20, 311, "lema", 0.7)
    put(campo(est(chapon(50, 1.3, 312, 0.6, 0.45))), q, -20.5, "libre", "la app para opositar: se clava", fo=0.6)
    a, b = T.adiccion - 1.1, TB.precio + 0.21                                                          # un acorde que se abre y empuja hacia el precio
    t = seg(b - a)
    u = t / t[-1]
    x = est(sum(np.sin(PI2 * hz(m) * k * t * (1 + 0.0012 * j) + 2.1 * j + k) / k * cl(1.6 * u + 0.5 - 0.16 * k) for m in (43, 50, 55, 59, 62) for j in (-1, 1) for k in range(1, 7)))
    x += barrido(b - a, 300 * 14 ** (u ** 1.5), 0.6, 319) * (4.0 * u ** 3)[:, None]
    put(x * (sm(0, 0.5, u) * (0.25 + 0.75 * u ** 2) * cl((t[-1] - t) / 0.02))[:, None], a, -24, "tono", "un acorde empuja hacia el precio", fo=0.02)
    q = planta(TB.precio, 0.5, 55, -17, 321, "precio", 1.0)
    x = est(chapon(55, 1.6, 322, 1.2, 0.8))
    put(campo(x), q, -16.5, "libre", "11,90 €: se clava", fo=0.7)
    q = planta(TB.mes, 0.42, 67, -13, 331, "mes", 1.3)
    d = 2.6
    t = seg(d)
    x = est(chapon(55, d, 332, 1.6, 1.3)) * 0.6
    for i, (m, a, tau) in enumerate(((67, 0.8, 0.5), (74, 0.7, 0.6), (79, 1.0, 0.8), (83, 0.8, 0.8), (86, 0.85, 0.9), (91, 0.8, 1.0), (95, 0.55, 0.9), (98, 0.45, 0.8), (103, 0.3, 0.7))):      # la campana de oro: sol mayor entero
        pega_l(x, pan(modos(d - 0.1, [(hz(m), 1, tau), (hz(m) * 2.76, 0.28, tau * 0.35), (hz(m) * 5.4, 0.12, tau * 0.15)], 340 + i, 0.0006, 0.25), (-1) ** i * 0.09 * i), 0.004 * i, a * 0.42)
    pega_l(x, brillo(0.9, 335, 40, 103, 19), 0.05, 0.22)
    pega_l(x, brillo(0.7, 336, 26, 108, 14), 0.75, 0.12)
    put(campo(np.tanh(x * 0.62)), q, -11.5, "libre", "¡CLANG! de oro: 11,90 € AL MES", corta=2.2, fo=1.2)

    # los tres, a lo suyo con el móvil mientras las letras revientan detrás: toquecitos en la pantalla (los del conductor, a la vez que su dedo: CLIC en web/conductor.js), el «¡tilín!» de la respuesta acertada y el avión que sale
    for i, u in enumerate((0.95, 1.55, 1.95, 2.30, 2.95, 3.35, 3.95, 4.40)):
        t = seg(0.05)
        x = modos(0.05, [(2100 + 90 * (i % 3), 1, 0.004), (3900, 0.5, 0.0025)], 350 + i, 0.0004, 0.5) + 0.5 * np.sin(PI2 * 420 * t) * np.exp(-t / 0.006) * cl(t / 0.0006)
        put(pan(x, -0.55), TB.movil + u, -38.5, "golpes", "toques en la pantalla" if i == 0 else None)
    for i, u in enumerate((28.046, 28.266, 28.696, 29.476, 29.646, 30.156, 30.596, 30.746, 31.385)):   # los de ella (TOQUES en web/companera.js): uñas más ligeras, a la derecha
        t = seg(0.04)
        x = modos(0.04, [(2700 + 110 * (i % 3), 1, 0.003), (4700, 0.5, 0.002)], 370 + i, 0.0004, 0.5) + 0.35 * np.sin(PI2 * 520 * t) * np.exp(-t / 0.005) * cl(t / 0.0006)
        put(pan(x, 0.5), u, -39.5, "golpes", "toques de ella" if i == 0 else None)
    for i, u in enumerate((28.146, 28.546, 28.946, 29.806, 30.146, 30.546, 30.886, 31.36)):   # y los de él (web/heroe.js), con el guante puesto: más sordos, en el centro
        t = seg(0.05)
        x = modos(0.05, [(1500 + 80 * (i % 3), 1, 0.004), (2600, 0.35, 0.002)], 390 + i, 0.0006, 0.4) + 0.7 * np.sin(PI2 * 300 * t) * np.exp(-t / 0.008) * cl(t / 0.0008)
        put(pan(x, -0.1), u, -40, "golpes", "toques de él" if i == 0 else None)
    x = np.zeros((int(0.9 * SR), 2))
    for i, (m, a) in enumerate(((91, 0.8), (98, 1.0))):
        pega_l(x, pan(modos(0.7, [(hz(m), 1, 0.16), (hz(m + 12), 0.35, 0.09), (hz(m) * 2.76, 0.10, 0.03)], 360 + i, 0.002), 0.45), 0.085 * i, a)
    put(x, TB.acierto, -26.0, "tono", "¡tilín!: respuesta acertada")
    d = 0.62
    t = seg(d)
    u = t / d
    x = barrido(d, 520 * 9 ** (u ** 0.8), 0.8, 365) * (np.sin(np.pi * u ** 0.55) ** 1.4)[:, None] + est(0.16 * np.sin(PI2 * np.cumsum(620 * 2.4 ** u) / SR) * np.exp(-t / 0.10) * cl(t / 0.002))
    put(x * np.stack([cl(1.15 - 0.6 * u), cl(0.55 + 0.6 * u)], 1), TB.envia, -21.5, "medio", "el avión sale del móvil", fo=0.03)
    put(x[::-1] * np.linspace(1, 0.4, len(x))[:, None], T.contigo + 0.04, -28.0, "medio", "el avión se va volando", fo=0.05)

    # ============================================================ 10 · LOS REBOBINADOS: lo que acaba de sonar, hacia atrás y deprisa, y un trago de aire que termina en seco
    todo = sum(pista[k] for k in ("golpes", "tono", "medio", "libre", "aire", "silbido"))

    def rebobina(a, b, antes, lu, seed, n):
        d = b - a
        t = seg(d)
        u = t / d
        k0, k1 = int(max(TB.golpe + 0.05 if a > TB.golpe else 0, a - antes) * SR), int(a * SR)
        src = todo[k0:k1][::-1]
        niv = np.sqrt(sg.fftconvolve((src ** 2).mean(1), np.hanning(9600) / 4800, "same").clip(1e-9))
        src = src / (niv[:, None] + 0.15 * niv.max())                                                 # todo al mismo nivel: que se oiga la cinta entera
        pos = (3 * u ** 2 - 2 * u ** 3) * (len(src) - 2)                                               # arranca, vuela y frena
        x = np.stack([np.interp(pos, np.arange(len(src)), src[:, c]) for c in (0, 1)], 1)
        x = filtra(x, 180, 7500)
        x /= np.sqrt((x ** 2).mean()) + 1e-9
        tra = barrido(d, 260 * 13 ** (u ** 1.3), 0.6, seed) * (0.25 + 0.75 * u ** 1.8)[:, None]
        cin = filtra(np.sin(PI2 * np.cumsum(500 * 3.2 ** np.sin(np.pi * u) * (1 + 0.10 * np.sin(PI2 * 21 * t))) / SR), 400) * np.sin(np.pi * u)     # el chillido de la cinta
        y = (0.55 * x + 1.0 * tra + est(0.10 * cin)) * (cl(t / 0.03) * cl((d - t) / 0.005) * (0.6 + 0.4 * u))[:, None]
        put(y, a, lu, "medio", n, fo=0.005)
        k = seg(0.08)
        put(est(np.sin(PI2 * (170 - 500 * k) * k) * np.exp(-k / 0.018) * cl(k / 0.001) + 0.3 * filtra(rnd(seed + 1).standard_normal(len(k)), 800, 5000) * np.exp(-k / 0.005)), b, lu - 9, "medio")
    rebobina(TB.reb1, TB.fin1, 3.0, -18.0, 401, "rebobina 1")
    rebobina(TB.reb2, TB.fin2, 1.2, -18.5, 403, "rebobina 2")
    rebobina(TB.reb3, TB.fin3, 1.6, -18.5, 405, "rebobina 3")
    rebobina(TB.casa, TB.fin5, 4.6, -19.5, 407, "rebobina hasta el principio")
    d = 0.6
    t = seg(d)
    put(tierra(d, 409) * (np.sin(np.pi * t / d) ** 0.8)[:, None], TB.casa, -28, "golpes", "las letras se hunden")

    # ============================================================ 11 · MEZCLA (en el nivel final)
    # el volumen de lo seguido: hondo con la voz, vivo en sus huecos. El silbido, siempre oíble
    calla = 1 - sm(TB.bum - 0.002, TB.bum, ts) * (1 - sm(TB.bum + 0.9, TB.bum + 2.2, ts)) * 0.6           # tras el ¡bum! los oídos tardan en volver
    pista["silbido"] *= dB(-11.5 * sig)[:, None]
    for k, (con, sin) in dict(aire=(-3.5, 1.5), agua=(-3.0, 1.0), pajaros=(-6.0, 0.0)).items():
        pista[k] *= (dB(sin + (con - sin) * sig) * calla)[:, None]
    # tras el ¡bum! no queda un pájaro hasta que se rebobina
    pista["pajaros"] *= (1 - sm(TB.bum - 0.002, TB.bum + 0.004, ts) * (1 - sm(TB.fin1 - 0.05, TB.fin1 + 0.05, ts)))[:, None]
    # EL DATO DEL AIRE: en un móvil (nada por debajo de 380 Hz) el viento del dron y las seis notas de los anillos tapaban «va a 340» (comprobado transcribiendo la mezcla sin graves): ahí se apartan más
    k340 = sm(T.n340 - 0.32, T.n340 - 0.14, ts) * (1 - sm(T.segundo + 0.32, T.segundo + 0.55, ts))
    pista["aire"] *= dB(-9.0 * k340)[:, None]
    pista["tono"] *= dB(-6.5 * k340)[:, None]
    pista["medio"] *= dB(-5.0 * k340)[:, None]
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede. «libre» tiene más manga ancha y solo un instante
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]

    bula = np.zeros(nc)                   # los tres golpes con permiso para pisar la voz un instante: el del mundo al volver, el de BOMBERADOS y el oro
    for q, d_, g in ((TB.golpe, 0.04, 9), (TB.marca, 0.10, 12), (TB.mes + 0.42 * 0.42, 0.12, 6)):
        bula = np.maximum(bula, g * sm(q - 0.05, q - 0.02, tc) * (1 - sm(q + d_, q + d_ + 0.14, tc)))

    def cede(x, m, mb, mira, vuelve=0.35):             # m y mb: cuántos dB por debajo de la voz (en total y en su banda)
        X = sf.rfft(x, axis=0) * suelo
        x, b = sf.irfft(X, NF, axis=0), sf.irfft(X * HB, NF, axis=0)
        x = x - b
        hay = sm(0.2, 0.75, habla)
        ga = np.minimum(0, 10 * np.log10(ek / cada(filK(x + b))) - m) * hay
        ga = np.minimum(0, ga + bula)
        gb = np.minimum(ga, (np.minimum(0, 10 * np.log10(eb / cada(b)) - mb)) * hay + bula)
        gb = np.minimum(0, gb)
        out = []
        for y, g in ((x, ga), (b, gb)):
            g = g.copy()
            for i in range(1, nc):        # cede deprisa, vuelve despacio (dB por centésima)
                g[i] = min(g[i], g[i - 1] + vuelve + bula[i])
            g = gau(np.maximum(g, -18), 4)
            out.append(y * dB(np.interp(ts, tc, g))[:, None])
        print(f"sfx: {mira} cede {-ga[habla > 0.6].mean():.1f} dB de media con la voz ({-ga.min():.1f} como mucho, en {tc[ga.argmin()]:.2f} s)")
        return out[0] + out[1]
    mov = cede(sum(pista[k] for k in ("golpes", "tono", "aire", "agua", "pajaros")), 11.0, 11.5, "lo seguido")
    med = cede(pista["medio"], 7.5, 8.5, "rebobinados, ecos y caída", 1.2)
    lib = cede(pista["libre"], 6.5, 8.5, "lo que manda un instante")
    y = mov + med + lib + pista["fijo"] + sf.irfft(sf.rfft(pista["silbido"], axis=0) * suelo, NF, axis=0)

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.76 - vp, 0.27), 0.95 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    # el AAC del vídeo se pasa del techo en los golpes más secos (le salen picos que en la mezcla no están): en su primer instante se les deja menos sitio
    tk = np.arange(len(vp)) / 1000
    for q, cae in ((TB.marca, 3.4), (TB.bum, 3.2), (TB.golpe, 1.0)):
        techo = techo * dB(-cae * sm(q - 0.012, q - 0.004, tk) * (1 - sm(q + 0.05, q + 0.12, tk)))
    # el silencio del vacío, ceros de verdad: se cierra en 10 ms y se abre de golpe en TB.vuelve
    nada = (1 - sm(TB.vacio - 0.012, TB.vacio, ts)) + (ts >= TB.vuelve) * cl((ts - TB.vuelve) / 0.02)
    nada[(ts >= TB.vacio) & (ts < TB.vuelve)] = 0
    y *= nada[:, None]
    for _ in range(3):
        pk = picos(y)
        g = np.minimum(1, techo[:len(pk)] / np.maximum(pk, 1e-9))
        g = np.min([np.roll(g, j) for j in range(-4, 5)], 0)
        g = np.convolve(np.pad(g, 8, "wrap"), np.hanning(9) / 4, "same")[8:-8]
        if _ == 0:
            print(f"sfx: limitador, como mucho {20 * np.log10(g.min()):.1f} dB en {g.argmin() / 1000:.2f} s")
        y *= np.interp(ts * 1000, np.arange(len(g)) + 0.5, g, period=len(g))[:, None]

    # ------------------------------------------------------------ se deshace lo que hará compose.py y se escribe; después del último fotograma, otra vez el principio
    salida = 1 / (SV * GAN * (1 - 0.6 * np.interp(ts, tm, env)))

    def escribe(nombre, x, g=1.0):
        x = x * (salida * g if np.ndim(g) == 0 else g)[:, None]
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
        for k, x in pista.items():
            escribe(os.path.join(os.environ["PISTAS"], k + ".wav"), x * nada[:, None])
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
