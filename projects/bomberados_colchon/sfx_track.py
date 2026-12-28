# Efectos de «¡Sale el primero… y se deja a la víctima dentro!» (el colchón; ficha de Adrián del LUNES 28, vídeo 2: el anuncio «Ponte a prueba»).
# El sonido cuenta lo mismo que la imagen: un patio de parque al atardecer, uno que llega el primero… con un colchón; lo de SIEMPRE suena igual en la sala y en el móvil, lo de HOY también, y el fallo es el mismo fallo. La lona de la oferta es lo más grande.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js y las líneas de cada módulo que hacen falta, y de ahí salen T, S.TB, cada pisada, cada clac de la ruleta, cada parada de la lona y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos ni música. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero. Las notas (la app, los avisos, la oferta) están todas en do mayor.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_colchon --sfx  → out/sfx.wav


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

    PISTAS = ("patio", "aire", "golpes", "tono", "medio", "lona", "libre")   # según cuánto cede cada una con la voz: las cuatro primeras, del todo; «medio» y «lona», poco; «libre» (los golpes que mandan un instante), casi nada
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

    def IR(seco, lejos, rebote, seed, d=0.9, tau=0.17, primeros=((0.0043, 0.18, 0.1), (0.026, 0.15, -0.5), (0.047, 0.13, 0.55), (0.083, 0.06, -0.7))):   # el patio: el suelo, los paneles de las salas, la torre de ladrillo, y un rastro corto; lejos: 0 aquí … 1 al fondo
        t = seg(d)
        h = color(len(t), [(150, -14), (400, -2), (1200, 0), (3000, -4), (7000, -16)], seed) * (np.exp(-t / tau) * cl((t - 0.015) / 0.05))[:, None] * (0.0022 + 0.011 * lejos) * rebote
        for q, a, pp in ((0.0, seco, 0),) + tuple(primeros):
            i = int(q * SR)
            h[i:i + (8 if q else 1)] += pan(np.hanning(10)[1:-1] / 4.5 * a * rebote, pp) if q else pan(np.ones(1) * a, 0)
        return h

    def campo(x, seco=1.0, lejos=0.0, seed=5, rebote=1.0):
        return sg.fftconvolve(est(x), IR(seco, lejos, rebote, seed), axes=0)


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
    A, R_, LO = N(ESC["app"]), N(ESC["rot"]), N(ESC["lona"])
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

    def bota(seed, s="patio", f=1.0):     # una bota de intervención: en hormigón, tacón y suela; en serrín, sorda y crujiente
        r = rnd(seed)
        q = r.uniform(0.90, 1.12)
        if s == "serrin":
            t = seg(0.24)
            y = color(len(t), [(90, -4), (200, 0), (480, -2), (1100, -9), (4000, -22)], seed, junto=0.8) * (np.exp(-t / 0.026) * cl(t / 0.0012))[:, None] * 1.1
            y += est(np.sin(PI2 * np.cumsum(165 * q * (1 + 0.9 * np.exp(-t / 0.010))) / SR) * np.exp(-t / 0.030) * cl(t / 0.0008)) * 0.9
            return y + chasca(0.24, lambda u: 1.0 if u < 0.05 else np.exp(-(u - 0.05) / 0.32), 420, seed + 1, (1300, 6800), (0.0005, 0.0024), 0.35, 0.10)[:len(t)] * (cl(t / 0.0015) * np.exp(-t / 0.060))[:, None] * 0.75
        t = seg(0.30)
        y = modos(0.30, [(196 * q, 0.9, 0.024), (410 * q, 1.0, 0.016), (890 * q, 0.75, 0.009), (1720 * q, 0.45, 0.005), (3100 * q, 0.22, 0.003)], seed, 0.0004, 1.3 * f)
        i = int((0.058 + 0.012 * r.random()) * SR)                                                     # la puntera, un pelo después
        y[i:] += 0.42 * modos(0.30, [(250 * q, 0.8, 0.018), (610 * q, 0.9, 0.010), (1350 * q, 0.5, 0.005)], seed + 1, 0.0012, 0.7)[:-i]
        y = est(y) + color(len(t), [(200, -10), (700, 0), (2600, -2), (7000, -12)], seed + 2, junto=0.7) * (np.exp(-t / 0.012) * cl(t / 0.0005))[:, None] * 0.7
        return y + chasca(0.30, lambda u: np.exp(-u / 0.25), 130 if s == "patio" else 380, seed + 3, (1800, 7500), (0.0004, 0.0018), 0.3, 0.15)[:len(t)] * (0.16 if s == "patio" else 0.42) * cl(t / 0.002)[:, None]

    def muelles(d, seed, f0=265, k=1.0):  # los muelles del colchón: boi-oi-oing
        t = seg(d)
        v = np.sin(PI2 * np.cumsum(8.5 + 7 * t / d) / SR) * np.exp(-t / (0.42 * d))
        ph = PI2 * np.cumsum(f0 * (1 + 0.16 * v + 0.30 * np.exp(-t / 0.03))) / SR
        y = sum(a * np.sin(j * ph + 0.9 * np.sin(1.5 * ph) * v + j) for j, a in ((1, 1.0), (2, 0.65), (3.01, 0.42), (4.98, 0.24), (7.03, 0.12))) * (0.55 + 0.45 * np.abs(v / (np.abs(v).max() + 1e-9))) * np.exp(-t / (0.33 * d)) * cl(t / 0.004)
        return pan(y, 0) * k + 0.30 * pan(modos(d, [(1340, 1, 0.10), (1810, 0.8, 0.08), (2690, 0.6, 0.05), (3920, 0.3, 0.03)], seed, 0.001), 0.2)

    def plof(d, seed, muelle=0.35):       # un colchón que da en el suelo: blando, ancho, con el aire que echa
        t = seg(d)
        y = color(len(t), [(60, -7), (130, -1), (300, 0), (650, -3), (1500, -9), (4500, -18)], seed, junto=0.7) * (np.exp(-t / 0.050) * cl(t / 0.0011))[:, None] * 1.5
        y += est(np.tanh(2 * np.sin(PI2 * np.cumsum(128 * (1 + 1.0 * np.exp(-t / 0.018))) / SR) * np.exp(-t / 0.055)) * cl(t / 0.0008)) * 0.9
        y += color(len(t), [(500, -10), (1400, 0), (3600, -3), (9000, -14)], seed + 1, junto=0.3) * (np.exp(-t / 0.011) * cl(t / 0.0004) + 0.30 * np.sin(np.pi * cl((t - 0.02) / 0.20)) ** 1.5)[:, None] * 0.8
        if muelle:
            pega_l(y, muelles(d - 0.03, seed + 2), 0.022, muelle)
        return y

    def meec(fs, d, seed, br=1.0):        # el fallo: un zumbador de concurso, grave y sucio, que se cae
        t = seg(d)
        f = np.interp(t, np.linspace(0, d, len(fs)), fs)
        ph = np.cumsum(f) / SR
        x = np.tanh(2.6 * np.sin(PI2 * ph) + 1.5 * np.sin(PI2 * 2.004 * ph + 0.5)) + 0.7 * np.tanh(3 * np.sin(PI2 * 1.0595 * ph))
        return filtra(x, 240, 3400 * br, 1) * cl(t / 0.004) * cl((d - t) / 0.05)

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

    # LO DE SIEMPRE y LO DE HOY: los dos sonidos que se repiten, iguales, en la sala y en el móvil
    siempre = lambda: suma(campana(76, 0.9, 0.26, 0.5), pan(campana(83, 0.9, 0.22, 0.4), -0.3) * 0.55)  # noqa: E731       dorado y soñador
    hoy = lambda: suma(marimba(72, 0.5, 0.9), marimba(84, 0.5, 0.6) * 0.5, est(madera(72, 0.3, 77)) * 0.5)  # noqa: E731     aquí y ahora: toc de madera

    # ============================================================ 1 · EL PATIO AL ATARDECER (todo periódico con el vídeo): se abre al subir el dron y se cierra al bajar
    alto = sm(1.6, 8.5, cam[:, 1])
    aire = color(NF, [(60, -20), (140, -7), (300, 0), (600, -1), (1200, -6), (2600, -14), (6000, -26)], 21, junto=0.25) * lento(NF, 0.5, 22, 0.35)[:, None]
    hojas = color(NF, [(900, -30), (2000, -8), (3800, 0), (6500, -3), (10000, -12), (16000, -28)], 23, junto=0.1) * lento(NF, 0.5, 24, 0.7)[:, None]
    pista["patio"] += aire * al(dB(-39.5 + 5.0 * alto))[:, None] + hojas * al(dB(-47 + 6.0 * alto))[:, None]
    # PÁJAROS lejanos: gorriones que riñen, un mirlo que canta su frase y, arriba, vencejos
    paj = np.zeros((NF, 2))
    huecos = [(LINES[i]["end"], (LINES[i + 1]["start"] if i + 1 < len(LINES) else T.end)) for i in range(len(LINES))]
    r = rnd(31)

    def pio(f, d, g, sube_=0.25, trino=0):
        t = seg(d)
        u = t / d
        fr = f * (1 + sube_ * np.sin(np.pi * u) - 0.12 * u + trino * 0.10 * np.sin(PI2 * 38 * t))
        return (np.sin(PI2 * np.cumsum(fr) / SR) + 0.18 * np.sin(PI2 * 2 * np.cumsum(fr) / SR)) * np.sin(np.pi * u ** 0.6) ** 1.3 * g
    q = 0.35
    while q < T.end - 0.2:
        p, f, g = r.uniform(-0.95, 0.95), r.uniform(3300, 4700), r.uniform(0.25, 0.7)
        for j in range(r.integers(1, 4)):
            pega(paj, pan(pio(f * r.uniform(0.94, 1.06), r.uniform(0.045, 0.085), g, r.uniform(0.1, 0.35)), p), q + j * r.uniform(0.11, 0.17))
        q += r.uniform(0.55, 1.5)
    for j, (a, b) in enumerate(huecos):    # el mirlo aprovecha los silencios de la voz
        q, p = a + 0.05, (-0.7, 0.8)[j % 2]
        for f, d in ((2100, 0.11), (2650, 0.09), (2300, 0.13), (3050, 0.10))[j % 2:j % 2 + (2 if b - a < 0.6 else 4)]:
            pega(paj, pan(pio(f * r.uniform(0.95, 1.05), d, 0.95, r.uniform(-0.15, 0.2), j % 3 == 1), p), q)
            q += d + 0.035
    paj = sf.irfft(sf.rfft(paj, axis=0) * sf.rfft(IR(0.6, 1.0, 1.0, 45)[:NF], NF, axis=0), NF, axis=0)
    ven = np.zeros((NF, 2))
    for j in range(int(T.end * 0.9)):      # vencejos: un chillido fino que pasa
        d, q, p = r.uniform(0.35, 0.7), r.uniform(0, T.end), r.uniform(-0.8, 0.8)
        t = seg(d)
        x = np.sin(PI2 * np.cumsum(5200 * (1 - 0.10 * t / d) * (1 + 0.035 * np.sign(np.sin(PI2 * 46 * t)))) / SR) * (0.55 + 0.45 * np.sin(PI2 * 46 * t)) * np.sin(np.pi * t / d) ** 2
        pega(ven, pan(x, np.linspace(p, -p, len(t))), q, r.uniform(0.3, 1))
    pista["patio"] += paj / (np.abs(paj).max() + 1e-9) * al(dB(-22.0 - 1.5 * alto))[:, None] + filtra(ven, None, 6500, 1) / (np.abs(ven).max() + 1e-9) * al(dB(-27) * alto)[:, None]
    # detrás del arcón, pegados al móvil, el patio se queda un poco más lejos
    junto = sm(0.9, 0.35, np.array(MET["movil"]))
    pista["patio"] *= al(1 - 0.35 * junto)[:, None]
    # el aire que barre: la velocidad del dron de verdad (él no suena). Al salir volando hacia atrás, entero; en lo demás, a medias
    vel = np.linalg.norm(np.gradient(cam, ESC["paso"], axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 16, "wrap"), np.hanning(33) / 16, "same")[16:-16]
    k = cl(vel / 11) ** 0.8
    fuerte = sm(TB.levanta, TB.levanta + 0.4, tk) * (1 - sm(T.en7, T.en7 + 0.4, tk))
    x = barrido(T.end, al(300 * 2 ** (2.4 * k)), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None]
    pista["aire"] += x * al(dB(-49 + 19 * k + 7 * fuerte) * sm(0.05, 0.22, k))[:, None]
    suc.append(["el patio: aire, hojas, gorriones, un mirlo, vencejos arriba", 0.0, -36, "patio"])

    # ============================================================ 2 · LLEGA EL PRIMERO… y se la deja dentro
    x = suma(np.tanh(0.8 * zas(0.55, 91, 88, 0.075, 0.6)), bota(92, "patio", 1.6) * 1.5, tela(0.34, 93, 0.3, 1.0, lambda u: np.exp(-u / 0.35)) * 0.55)
    put(campo(x, 1, 0.3), 0.0, -14.5, "libre", "fotograma 0: el pisotón de llegada, con el colchón en brazos", corta=0.7, fo=0.3)
    put(pan(tela(0.30, 95, 0.0, 1.1), -0.3), ESC["crono"] - 0.05, -25.5, "medio", "la tela, al subir el puño: «¡vamos!»")
    for i, q in enumerate(ESC["agita"]):   # y lo agita: un roce de manga en cada sacudida
        put(pan(tela(0.24, 96 + i, 0.1, 0.8), -0.35), q - 0.10, -27.0 - 0.8 * i, "medio")
    # el cronómetro: corre mientras corre él (al final del vídeo) y se para con el puño arriba
    paro = ESC["crono"]
    tic = lambda a, g: pan(modos(0.06, [(2350 * a, 1, 0.006), (3900 * a, 0.7, 0.004), (1180 * a, 0.5, 0.007), (6400, 0.25, 0.002)], 205, 0.0002, 0.5), 0.15) * g  # noqa: E731
    x = suma(tic(0.80, 1.0), np.concatenate([np.zeros((int(0.034 * SR), 2)), tic(1.05, 0.7)]), pan(modos(0.3, [(3140, 1, 0.055), (4710, 0.4, 0.03)], 206, 0.0006), 0.15) * 0.55)
    put(campo(x, 1, 0.1), paro, -21.5, "libre", "el cronómetro, que para: clic")
    j = 1
    while paro - 0.2 * j > TB.sale2 - T.end - 0.9:
        put(campo(tic((1.0, 0.86)[j % 2], 1), 1, 0.1), paro - 0.2 * j, -28.5 - 0.55 * j, "medio", "el cronómetro corre" if j == 1 else None)
        j += 1
    # la chapa «1.º»
    chapa = lambda q=1.0, d=1.0, tau=1.0: modos(d, [(1568 * q, 1, 0.20 * tau), (2349 * q, 0.75, 0.16 * tau), (3951 * q, 0.55, 0.10 * tau), (5587 * q, 0.30, 0.05 * tau), (784 * q, 0.35, 0.08 * tau)], 211, 0.0003, 0.8)  # noqa: E731
    put(campo(suma(pan(chapa(), -0.35), est(madera(67, 0.2, 212)) * 0.4)), TB.primero, -19.0, "tono", "la chapa: ¡1.º!", fo=0.3)
    # SIGUE DENTRO: un golpe seco y grave que alarma (una quinta que no casa), igual al final
    def alarma():
        x = np.tanh(0.8 * zas(0.8, 221, 70, 0.12, 0.7)) * 1.2
        t = seg(0.8)
        for f, a in ((233.1, 1.0), (329.6, 0.8), (466.2, 0.5), (698.5, 0.25)):
            x += est(np.tanh(2 * np.sin(PI2 * f * (1 - 0.05 * t) * t)) * a * 0.42 * np.exp(-t / 0.11) * cl(t / 0.002))
        return x + est(modos(0.8, [(932, 1, 0.045), (1319, 0.9, 0.035), (1980, 0.6, 0.02), (3100, 0.35, 0.010)], 223, 0.0003, 0.8)) * 0.75
    p = lado("maniqui", TB.dentro)
    put(campo(alarma() @ np.diag([1 - 0.35 * p, 1 + 0.35 * p]), 1, 0.35), TB.dentro, -15.0, "libre", "SIGUE DENTRO: golpe que alarma", corta=0.8, fo=0.35)

    # ============================================================ 3 · ¡HA RESCATADO UN COLCHÓN! (el gag)
    put(suma(tela(0.28, 231, 0.5, 1.2, lambda u: np.exp(-u / 0.30)), color(int(0.1 * SR), [(120, -3), (300, 0), (900, -5), (3000, -14)], 232, junto=0.8) * np.exp(-seg(0.1) / 0.018)[:, None] * 1.2), TB.coge, -21.5, "golpes", "lo agarra por el canto")
    for i, q in enumerate(ESC["cinchas"]):  # dos cinchas de goma: ¡tuin! ¡tuin!
        t = seg(0.34)
        ph = PI2 * np.cumsum((620, 780)[i] * (1 + 0.55 * np.exp(-t / 0.016) + 0.05 * np.sin(PI2 * 24 * t))) / SR
        x = (np.sin(ph) + 0.6 * np.sin(2 * ph + 1) + 0.35 * np.sin(3.02 * ph)) * np.exp(-t / 0.060) * cl(t / 0.0006) + 0.8 * modos(0.34, [(1750, 1, 0.010), (2900, 0.8, 0.007), (4600, 0.5, 0.004)], 235 + i, 0.0002, 1.4)
        put(campo(pan(x, (-0.5, 0.5)[i]), 1, 0.15), q, -20.0, "libre", "las cinchas saltan: ¡tuin, tuin!" if i == 0 else None, fo=0.1)
    d = TB.abierto - TB.abre
    t = seg(d)
    u = t / d
    fl = np.cumsum(7 + 26 * u ** 1.6) / SR                                                             # las vueltas del rollo: cada vez más deprisa
    x = barrido(d, 480 * 5.5 ** u, 0.75, 241) * ((0.25 + 0.75 * np.abs(np.sin(np.pi * fl)) ** 2.5) * (0.30 + 0.70 * u ** 1.2))[:, None]
    f = 250 * 3.3 ** (u ** 1.3)
    x += est((np.sin(PI2 * np.cumsum(f) / SR) + 0.35 * np.sin(PI2 * 2 * np.cumsum(f) / SR)) * (0.25 + 0.75 * u) * (0.7 + 0.3 * np.sin(PI2 * fl))) * 0.85      # y un silbato de émbolo que sube: fluuuUP
    put(x * cl((d - t) / 0.006)[:, None] * cl(t / 0.02)[:, None], TB.abre, -20.0, "medio", "se desenrolla: ¡fluuup!", fo=0.006)
    put(campo(plof(1.05, 245, 0.62), 1, 0.25), TB.abierto, -15.5, "libre", "da en el suelo: ¡plof!… boi-oi-oing", corta=1.05, fo=0.3)
    # lo tira a un lado y cae
    sue = ESC["suelta"]
    d = TB.cae - TB.tira
    x = tela(d, 251, 0.6, 1.0, lambda u: 0.35 + 0.65 * np.sin(np.pi * u ** 0.8)) + 0.8 * barrido(d, 420 * 2.2 ** np.sin(np.pi * seg(d) / d), 0.7, 252) * (np.sin(np.pi * seg(d) / d) ** 1.5)[:, None]
    put(pan(x.mean(1), np.linspace(-0.05, lado("colchon", TB.cae), len(x))), TB.tira, -24.5, "medio", "lo tira: fum", fo=0.04)
    p = lado("colchon", TB.cae)
    put(campo(plof(0.8, 255, 0.30) @ np.diag([1 - 0.45 * p, 1 + 0.45 * p]), 1, 0.35), TB.cae, -19.0, "libre", "cae: ¡plof!", corta=0.8, fo=0.3)
    # las gafas cegadas: goma contra la cara
    def goma(seed, f=1.0):
        t = seg(0.16)
        return modos(0.16, [(430 * f, 1, 0.016), (780 * f, 0.9, 0.011), (1650 * f, 0.7, 0.006), (2900 * f, 0.4, 0.004)], seed, 0.0003, 1.5) + 0.7 * np.sin(PI2 * np.cumsum(250 * f * (1 + 1.4 * np.exp(-t / 0.008))) / SR) * np.exp(-t / 0.022)
    put(campo(pan(goma(261), 0.5 * lado("novato", ESC["gafas"])), 1, 0.15), ESC["gafas"], -20.5, "libre", "las gafas cegadas: clac de goma")

    # ============================================================ 4 · LOS PASOS, todos los de verdad: en hormigón, delante de la puerta y en serrín
    def pasos(L, lu, nombre, pi="golpes", ropa=0.0, seed=300):
        for i, e in enumerate(L):
            x = suma(bota(seed + i, e["s"], e["f"]) * (1.0 if e["s"] != "serrin" else 1.15), tela(0.22, seed + 50 + i, 0.5, 1.0, lambda u: np.exp(-u / 0.4)) * ropa)
            p = 0.75 * e["lado"]
            put(campo(x @ np.diag([1 - 0.6 * max(0, p), 1 + 0.6 * min(0, p)]), 1, 0.2), e["t"], lu + cerca(e["m"]) + 20 * np.log10(e["f"]), pi, nombre if i == 0 else None)
    pasos([e for e in ESC["ciegas"] if e["t"] < TB.entra], -26.5, "va a la puerta")
    pasos([e for e in ESC["ciegas"] if e["t"] >= TB.entra], -22.5, "pasos a ciegas por la senda", "golpes", 0.15, 330)
    pasos(ESC["trote"], -23.0, "sale al trote", "golpes", 0.2, 360)
    pasos(ESC["ella"], -25.5, "llega ella", seed=390)
    pasos(ESC["compas"], -29.0, "llegan los otros cuatro", seed=400)
    pasos(ESC["carrera"], -23.5, "la carrera con el rollo en brazos", "medio", 0.55, 430)

    # ============================================================ 5 · DESDE ARRIBA: lo de siempre… y hoy, no
    lin = np.array(CUR["linea"], float)                                                                # la línea dorada: un trazo que corre y un toquecito por galón, cada uno más agudo
    v = np.gradient(lin, ESC["paso"])
    a, b = TB.tira + 0.30, TB.esquina + 0.05
    x = color(NF, [(900, -14), (2400, -2), (4200, 0), (7500, -8), (12000, -20)], 271, junto=0.4) * al(v / (v.max() + 1e-9))[:, None] ** 0.7
    pista["golpes"] += x * dB(-39)
    for i, m in enumerate((60, 62, 64, 67, 69, 72, 74, 76, 79)):
        q = float(np.interp((i + 0.6) / 9.2, lin[(tk >= a) & (tk <= b)], tk[(tk >= a) & (tk <= b)]))
        put(campo(pan(marimba(m + 12, 0.35, 0.8), 0.25 - 0.06 * i), 1, 0.2), q, -29.5, "tono", "la línea dorada se dibuja" if i == 0 else None)
    put(campo(siempre(), 1, 0.5), TB.aqui, -21.5, "tono", "SIEMPRE AQUÍ: aparece el fantasma", fo=0.4)
    f0, t = [round(float(hz(m)) * T.end) / T.end for m in (76, 83, 88)], ts                             # y mientras está, brilla
    x = np.stack([sum(np.sin(PI2 * f * t + i + c) * (0.6 + 0.4 * np.sin(PI2 * round((3 + i) * T.end) / T.end * t + 2 * c)) / (1 + i) for i, f in enumerate(f0)) for c in (0, 1)], 1)
    pista["tono"] += x * al(CUR["fantasma"])[:, None] * dB(-41)
    put(campo(hoy(), 1, 0.2), TB.hoy, -20.5, "tono", "HOY, AQUÍ: toc", fo=0.2)
    p = lado("esquina", TB.hoyno)                                                                      # ✗: dos trazos y se deshace en polvo
    put(campo(suma(pan(rayo(0.085, 1100, 3600, 281), p), est(madera(48, 0.25, 282)) * 0.9), 1, 0.2), TB.hoyno, -18.5, "libre", "¡no!: la ✗ (un trazo…")
    put(campo(suma(pan(rayo(0.10, 1500, 4600, 283), p), est(madera(45, 0.25, 284)) * 0.9), 1, 0.2), TB.hoyno + 0.075, -18.0, "libre", "…y otro)")
    d = 0.75
    x = chasca(d, lambda u: (1 - u) ** 1.3, 330, 285, (2600, 9000), (0.0006, 0.006), 0.7, 0.75)
    for i in range(12):
        pega_l(x, pan(campana(100 - 2 * i + (i % 3), 0.35, 0.07, 0.3), rnd(i + 286).uniform(-0.6, 0.6)), 0.03 + 0.045 * i, 1.1 * 0.88 ** i)
    put(campo(x, 1, 0.5), TB.hoyno + 0.06, -25.0, "medio", "el fantasma se deshace en polvo", fo=0.4)
    # la placa SE SABÍA EL SITIO: un sello
    sello = lambda s: suma(np.tanh(0.8 * zas(0.45, s, 96, 0.07, 0.5)), est(madera(67, 0.3, s + 1)) * 1.3, est(madera(55, 0.3, s + 2)) * 1.0)  # noqa: E731
    put(campo(sello(291), 1, 0.2), TB.plato, -18.0, "libre", "placa: SE SABÍA EL SITIO", corta=0.5, fo=0.2)
    for i, (e, m) in enumerate(zip(ESC["capsulas"], (67, 64, 60))):                                    # tres cápsulas que caen al camino, cada una más baja
        put(pan(rayo(0.17, 2600, 900, 295 + i), 0.5 * e["lado"]), e["t"] - 0.17, -29, "medio")
        put(campo(suma(est(madera(m + 12, 0.4, 297 + i)) * 1.3, marimba(m, 0.5, 0.8) * 0.8, marimba(m + 12, 0.5, 0.9) * 0.6, bota(298 + i, "serrin") * 0.5), 1, 0.15), e["t"], -18.5, "libre", ("cápsula: mismos TEST", "cápsula: mismos TEMAS", "cápsula: misma RUTINA")[i], fo=0.2)
    e = ESC["rodilla"]
    put(campo(suma(bota(311, "serrin") * 1.2, tela(0.3, 312, 0.6) * 0.5), 1, 0.2), e["t"], -23.5, "golpes", "rodilla en el serrín")
    for i, e in enumerate(ESC["palmadas"]):                                                           # busca al maniquí y los brazos se cierran en el aire: el roce de la manga y el guante contra nada
        put(campo(suma(tela(0.24, 315 + i, 0.5), pan(rayo(0.12, 1500, 700, 317 + i), 0) * 0.35), 1, 0.3), e["t"] - 0.08, -25.0, "medio", "busca: nadie" if i == 0 else None)
    put(campo(suma(np.concatenate([meec((196, 196), 0.13, 321), np.zeros(int(0.035 * SR)), meec((147, 138, 104), 0.42, 322)]), np.tanh(zas(0.4, 323, 80, 0.09, 0.3)) * 0.5), 1, 0.2), TB.falsa, -16.5, "libre", "FALSA SEGURIDAD: error grave", fo=0.15)
    put(tela(0.26, 325, 0.3), TB.encoge, -26.5, "medio", "se encoge de hombros")

    # ============================================================ 6 · PONTE A PRUEBA
    put(campo(suma(pan(goma(331, 1.25), 0.5 * lado("novato", ESC["gafasNo"])), tela(0.32, 332, 0.3) * 0.35), 1, 0.2), ESC["gafasNo"], -21.0, "libre", "gafas arriba")
    letra = lambda s, m: suma(np.tanh(0.8 * zas(0.5, s, 90, 0.08, 0.7)), marimba(m, 0.5, 1.0) * 0.8, marimba(m + 7, 0.5, 1.0) * 0.5, marimba(m + 12, 0.5, 1.0) * 0.4)  # noqa: E731     letras grandes que se plantan
    put(campo(letra(335, 60), 1, 0.25), TB.ponte, -17.5, "libre", "PONTE A…", corta=0.5, fo=0.2)
    put(campo(letra(337, 67), 1, 0.25), R_.ponte2, -16.5, "libre", "…PRUEBA", corta=0.55, fo=0.25)
    # el móvil se enciende: limpio, de cristal
    x = suma(acorde(((60, 0.5), (67, 0.5), (72, 0.7), (76, 0.6), (79, 0.5)), 1.0, 0.34, 0.8, 0.030, 341, 0.8, 5) * 0.8, campana(84, 1.0, 0.30, 0.4))
    pega_l(x, pan(campana(91, 0.9, 0.34, 0.4), 0.2), 0.11, 0.9)
    put(campo(x, 1, 0.1, rebote=0.6), TB.enciende, -20.5, "tono", "el móvil se enciende", fo=0.4)

    # ============================================================ 7 · LA APP: toques, pantallas que se deslizan, botas en las cajas
    dedo = lambda s: suma(est(modos(0.10, [(1180, 1, 0.009), (2450, 0.7, 0.006), (4200, 0.35, 0.003), (420, 0.7, 0.012)], s, 0.0002, 0.7)), est(globito(520, 0.10)) * 0.35)  # noqa: E731
    put(dedo(351), A.empezar, -20.5, "libre", "toca EMPEZAR")
    put(suma(campana(72, 0.4, 0.09, 0.4), np.concatenate([np.zeros(int(0.06 * SR)), campana(79, 0.4, 0.12, 0.4)])), A.empezar + 0.03, -24.5, "tono")
    for i, q in enumerate(A.pantallas):                                                               # la nueva empuja a la anterior: entra por la derecha
        d = 0.30
        t = seg(d)
        x = barrido(d, 700 * 3.4 ** sm(0, 1, t / d), 0.65, 355 + i, 1) * np.sin(np.pi * t / d) ** 1.6
        put(pan(x, np.linspace(0.55, -0.25, len(x))), q, -25.0, "medio", "las pantallas se deslizan" if i == 0 else None, fo=0.03)
        put(est(marimba(72 + (0, 2, 4, 7, 9)[i % 5], 0.3, 0.6)), q + 0.26, -29.0, "tono")
    caja = lambda s, q: suma(est(modos(0.5, [(158 * q, 1, 0.065), (287 * q, 1.0, 0.050), (468 * q, 0.8, 0.032), (802 * q, 0.55, 0.018), (1490 * q, 0.35, 0.008), (2700 * q, 0.2, 0.004)], s, 0.0004, 1.2)), bota(s + 1, "patio") * 0.5)  # noqa: E731     una bota en una caja de plástico hueca
    for k_, si, q, nom in (("llegaNov", "cajaN", 1.0, "su bota, en la caja"), ("llegaVet", "cajaV", 0.84, "la de ella, enfrente: 1 contra 1")):
        p = lado(si, TB[k_])
        put(campo(caja(361 if q == 1 else 365, q) @ np.diag([1 - 0.5 * max(0, p), 1 + 0.5 * min(0, p)]), 1, 0.2), TB[k_], -18.0, "libre", nom, fo=0.2)
    put(dedo(371), A.tSolo, -22.5, "libre", "modo estudio: toca")
    put(suma(campana(79, 0.7, 0.16, 0.6), np.concatenate([np.zeros(int(0.07 * SR)), campana(84, 0.6, 0.20, 0.6)])), A.bSolo, -20.5, "tono", "¡correcto! (estudio)", fo=0.3)
    # la ruleta frena, clac a clac, y se para
    nc_ = len(A.clacs)
    for i, q in enumerate(A.clacs):
        put(pan(modos(0.05, [(1500, 1, 0.006), (2750, 0.7, 0.004), (760, 0.7, 0.008), (4600, 0.3, 0.002)], 381, 0.0002, 0.6), 0.05), q, -31.5 + 7.0 * (i / nc_) ** 2, "golpes", "la ruleta frena, clac a clac" if i == 0 else None)
    put(suma(est(modos(0.3, [(620, 1, 0.03), (1180, 0.8, 0.02), (2300, 0.5, 0.01)], 385, 0.0003, 1.0)), campana(76, 0.9, 0.22, 0.6), campana(88, 0.8, 0.16, 0.4) * 0.5), A.para, -19.5, "libre", "la ruleta se para: ¡tin!", fo=0.3)
    for i, (q, m) in enumerate(zip(A.jugadores, (67, 72, 74, 76, 79))):                               # entran uno a uno, subiendo
        put(campo(suma(marimba(m, 0.4, 0.9), marimba(m + 12, 0.4, 0.6) * 0.5, est(globito(hz(m) * 0.9)) * 0.5), 1, 0.08), q, (-23.5 if i == 0 else -21.5 + 0.4 * i), "tono", ("entra el rival", "entran los otros: suben de uno en uno", None, None, None)[i])
    x = suma(np.tanh(0.8 * zas(0.9, 391, 82, 0.11, 0.9)), acorde(((48, 0.8), (55, 0.7), (60, 0.9), (64, 0.7), (67, 0.8), (72, 0.9), (84, 0.4)), 1.0, 0.24, 1.3, 0.003, 392) * 0.7, est(chapon(60, 0.9, 393, 0.8, 0.35)) * 0.4)
    put(campo(x, 1, 0.25), TB.cinco, -15.5, "libre", "¡contra cinco más!: el golpe de los seis", corta=0.9, fo=0.4)
    # 8 · acierta…
    put(dedo(401), TB.toque1, -20.5, "libre", "pregunta 1: toca la C")
    x = np.zeros((int(1.5 * SR), 2))
    for i, (m, g) in enumerate(((72, 0.8), (76, 0.8), (79, 0.9), (84, 1.0), (88, 0.7))):
        pega_l(x, pan(campana(m, 1.1, 0.34, 0.8), (-1) ** i * 0.12 * i), 0.052 * i, g)
    x += acorde(((60, 0.5), (67, 0.5), (72, 0.5)), 1.5, 0.30, 1.0, 0.004, 405) * 0.35
    pega_l(x, brillo(0.5, 407, 14), 0.20, 0.25)
    put(campo(x, 1, 0.15), TB.bien, -16.5, "libre", "¡ACIERTO!: lo dominas", corta=1.2, fo=0.5)
    put(tela(0.20, 409, 0.2), TB.bien + 0.05, -29, "medio", "«¡toma!»: el puño")
    # … y falla: toca donde estaba SIEMPRE
    put(campo(siempre(), 1, 0.15), TB.siempre2, -21.5, "tono", "el aro dorado: suena a SIEMPRE", fo=0.4)
    put(dedo(411), TB.toque2, -20.5, "libre", "pregunta 2: toca la C")
    put(campo(suma(np.concatenate([meec((233, 233), 0.12, 415, 1.2), np.zeros(int(0.03 * SR)), meec((175, 165, 123), 0.40, 416, 1.2)]), np.tanh(zas(0.35, 417, 88, 0.08, 0.3)) * 0.4), 1, 0.12), TB.mal, -15.5, "libre", "FALLO: el mismo error", fo=0.12)
    put(campo(suma(hoy(), np.concatenate([np.zeros(int(0.085 * SR)), campana(79, 0.7, 0.24, 0.6)])), 1, 0.12), TB.sitio, -18.5, "tono", "se enciende la buena: suena a HOY", fo=0.3)

    # ============================================================ 9 · ¿A QUIÉN RETARÍAS?
    q = ESC["senalan"]                                                                                 # seis brazos a la vez: el aire del gesto y un latigazo de ropa
    put(barrido(0.16, 500 * 4 ** (seg(0.16) / 0.16), 0.7, 421) * ((seg(0.16) / 0.16) ** 1.8)[:, None], q - 0.16, -25, "medio", fo=0.004)
    x = np.zeros((int(0.6 * SR), 2))
    for i, (dq, p) in enumerate(((0, -0.6), (0.002, 0.5), (0.006, -0.15), (0.012, 0.2), (0.021, -0.35), (0.030, 0.65))):
        pega_l(x, pan(tiron(0.35, 425 + 3 * i, 0.6).mean(1), p), dq, (1, 0.9, 0.7, 0.6, 0.5, 0.45)[i])
    put(campo(x, 1, 0.2), q, -17.5, "libre", "LOS SEIS NOS SEÑALAN: ropa a la vez", corta=0.6, fo=0.3)
    put(campo(letra(445, 64), 1, 0.25), max(R_.l1, q + 0.012), -20.5, "libre", "¿A QUIÉN…", corta=0.5, fo=0.2)
    put(campo(letra(447, 71), 1, 0.25), R_.l2, -17.5, "libre", "…RETARÍAS?", corta=0.55, fo=0.25)
    put(campo(pan(globito(330), -0.1)), R_.comenta, -17.5, "libre", "COMENTA: pop, pop")
    put(campo(pan(globito(470), 0.12)), R_.comenta + 0.095, -18.5, "libre")

    # ============================================================ 10 · LA VENTA: la lona cae por la torre
    h = np.array(CUR["lona"], float)
    v = np.abs(np.gradient(h, ESC["paso"])) * LO.alto * (tk > TB.cae10 - 0.05) * (tk < T.end - 1.0)       # metros de tela por segundo
    v = np.convolve(v, np.hanning(9) / 4, "same") / (v.max() + 1e-9)
    n = NF
    x = color(n, [(120, -5), (260, 0), (700, -2), (1800, -4), (4500, -9), (10000, -20)], 451, junto=0.35)
    flap = np.cumsum(al(9 + 13 * v)) / SR                                                              # la tela que aletea mientras baja: más deprisa cuanto más corre
    x *= (al(v ** 0.75) * (0.40 + 0.60 * np.abs(np.sin(np.pi * flap)) ** 3) * lento(n, 9, 452, 0.35))[:, None]
    x += barrido(T.end, al(350 * 2 ** (2.2 * v)), 0.8, 453) * al(v ** 1.2)[:, None] * 0.6
    x[: int((TB.cae10 - 0.1) * SR)] = 0
    pista["lona"] += x * dB(-16.5 - lufs(x)) * dB(-7.0 * sm(T.marca + 0.45, T.marca + 0.70, ts) * (1 - sm(TB.precio - 0.10, TB.precio + 0.05, ts)))[:, None]
    suc.append(["la lona cae: tela gigante", round(float(TB.cae10), 4), -16.5, "lona"])
    suelta_ = lambda s: suma(est(modos(0.25, [(690, 1, 0.022), (1240, 0.9, 0.018), (2280, 0.7, 0.012), (3900, 0.4, 0.007)], s, 0.0002, 1.4)), tela(0.25, s + 1, 0.2, 1.0, lambda u: np.exp(-u / 0.25)) * 0.5)  # noqa: E731     el cabo que se suelta de su mosquetón
    put(campo(suelta_(461), 1, 0.4), TB.cae10, -19.5, "libre", "se suelta la lona")
    put(campo(tiron(0.7, 463, 1.2), 1, 0.5), LO.paradas[0], -17.0, "libre", "primer tirón", fo=0.3)
    # ¡BOMBERADOS!: el acorde grande y alegre
    d = 2.2
    x = acorde(((48, 1.0), (55, 0.8), (60, 0.9), (64, 0.8), (67, 0.9), (72, 0.9), (76, 0.7), (79, 0.6), (84, 0.45), (88, 0.3)), d, 0.75, 1.5, 0.004, 465, 0.8, 11) * 0.8
    x += est(chapon(48, d, 466, 0.8, 0.8)) * 0.9 + np.tanh(0.8 * zas(d, 467, 74, 0.13, 0.8)) * 0.8
    for i, (m, a_) in enumerate(((79, 0.9), (84, 0.8), (88, 0.8), (91, 0.8), (96, 0.5))):
        pega_l(x, pan(campana(m, 1.7, 0.55), (-1) ** i * 0.17 * i), 0.004 * i, a_ * 0.9)
    put(campo(np.tanh(0.45 * x), 1, 0.5), TB.marca, -12.0, "libre", "¡BOMBERADOS!: el acorde grande", corta=d, fo=1.0)
    put(brillo(0.8, 469, 24), TB.marca + 0.12, -25.5, "tono", "brillo en BOMBERADOS")
    # LA APP PARA OPOSITAR A BOMBERO: se suelta otro tramo, y para
    put(campo(suma(suelta_(471), campana(76, 1.0, 0.30), pan(campana(79, 1.0, 0.30), -0.4) * 0.8), 1, 0.4), TB.lema, -26.0, "libre", "otro tramo: la app para opositar", fo=0.35)
    put(campo(suma(tiron(0.6, 473, 1.0), est(chapon(55, 0.6, 474, 0.6, 0.25)) * 0.4), 1, 0.5), LO.paradas[1], -23.0, "libre", "segundo tirón", fo=0.3)
    put(campo(suma(suelta_(475), campana(79, 0.9, 0.28), pan(campana(84, 0.9, 0.26), 0.35) * 0.7), 1, 0.4), TB.linea2 - 0.40, -26.5, "libre", "y otro: a bombero", fo=0.35)
    put(campo(suma(tiron(0.6, 477, 1.0), est(chapon(57, 0.6, 478, 0.6, 0.25)) * 0.4), 1, 0.5), LO.paradas[2], -23.0, "libre", "tercer tirón", fo=0.3)
    # sube hacia el precio: el aire se tensa y las letras vuelan por encima de la azotea
    a, b = max(T.adiccion - 0.35, LO.golpe - 1.4), LO.golpe
    d = b - a
    t = seg(d)
    u = t / d
    x = acorde(((55, 0.8), (62, 0.8), (67, 0.8), (71, 0.7), (74, 0.6), (79, 0.5)), d, 9, 1.0, 0.05, 481) * (0.2 + 0.8 * u ** 1.6)[:, None]
    x += barrido(d, 500 * 12 ** (u ** 1.4), 0.6, 482) * (3.2 * u ** 3)[:, None]
    put(x * cl((d - t) / 0.012)[:, None], a, -25.0, "medio", "empuja hacia el precio", fo=0.012)
    put(campo(suelta_(484), 1, 0.4), TB.precio, -27.0, "libre", "último tramo: se suelta")
    # 11,90 €: letras de metal que golpean la lona
    d = 1.9
    x = est(chapon(60, d, 491, 1.3, 0.9)) + est(chapon(48, d, 492, 0.9, 0.7)) * 0.7 + acorde(((48, 0.9), (60, 0.8), (67, 0.7), (72, 0.8), (76, 0.7), (79, 0.6), (84, 0.5)), d, 0.55, 1.6, 0.003, 493) * 0.55 + np.tanh(0.8 * zas(d, 494, 70, 0.15, 1.1)) * 1.1
    for i, (m, a_) in enumerate(((84, 0.8), (91, 0.9), (96, 0.9), (100, 0.7))):
        pega_l(x, pan(campana(m, 1.6, 0.5, 0.9), (-1) ** i * 0.2 * i), 0.003 * i, a_ * 0.8)
    pega_l(x, tiron(0.7, 496, 1.2), max(0.0, LO.llega - LO.golpe), 0.7)
    pega_l(x, brillo(0.5, 498, 18), 0.12, 0.22)
    put(campo(np.tanh(0.55 * x), 1, 0.45), LO.golpe, -11.5, "libre", "11,90 €: ¡GOLPE!", corta=d, fo=0.9)
    # AL MES: el faldón se desenrolla (0,26 s) y la campana
    put(tela(0.26, 501, 0.1, 0.6, lambda u: 0.4 + 0.6 * u) + 0.7 * barrido(0.26, 700 * 4 ** (seg(0.26) / 0.26), 0.6, 502), TB.mes - 0.03, -21.0, "medio", "el faldón baja: zas", fo=0.01)
    d = 2.2
    x = est(chapon(60, d, 511, 1.6, 1.0)) * 0.6 + np.tanh(zas(d, 512, 84, 0.09, 0.9)) * 0.7
    for i, (m, a_, tau) in enumerate(((72, 0.8, 0.5), (79, 0.8, 0.6), (84, 1.0, 0.8), (88, 0.8, 0.8), (91, 0.85, 0.9), (96, 0.7, 0.9), (100, 0.45, 0.8), (103, 0.35, 0.7))):
        pega_l(x, pan(campana(m, d - 0.1, tau, 0.8), (-1) ** i * 0.09 * i), 0.004 * i, a_ * 0.42)
    pega_l(x, brillo(0.8, 514, 34), 0.10, 0.22)
    put(campo(np.tanh(x * 0.62), 1, 0.4), TB.mes, -13.0, "libre", "AL MES: campana de oro", corta=2.0, fo=1.0)

    # ============================================================ 11 · ¡MÁNDASELO!: el avión de papel, y a casa
    d = 0.55
    t = seg(d)
    u = t / d
    x = barrido(d, 700 * 5 ** (u ** 0.8), 0.6, 521) * (np.sin(np.pi * u ** 0.55) ** 1.4)[:, None] * np.stack([cl(1.2 - 0.6 * u), cl(0.45 + 0.6 * u)], 1)
    pega_l(x, pan(chasca(0.09, lambda u: 1, 260, 523, (1800, 6500), (0.0004, 0.0016), 0.2, 0.1).mean(1)[: int(0.09 * SR)], -0.5), 0, 0.5)      # el papel, que cruje
    put(x, T.mandaselo - 0.02, -19.5, "medio", "¡mándaselo!: sale el avión de papel", fo=0.03)
    d = max(0.5, R_.avion1 - TB.casa)
    t = seg(d)
    u = t / d
    x = barrido(d, 2300 * 0.35 ** u * (1 + 0.15 * np.sin(PI2 * 3 * u)), 0.5, 525, 1) * np.sin(np.pi * u ** 0.7) ** 1.3 * (0.75 + 0.25 * np.sin(PI2 * 21 * t))
    put(pan(x, np.linspace(-0.5, 0.6, len(x)) - 0.8 * cl(u - 0.6)), TB.casa, -23.5, "medio", "el avión baja con el dron", fo=0.05)
    p = 0.7 * lado("novato", TB.corre)
    put(campo(pan(tela(0.45, 531, 0.6, 1.2, lambda u: np.exp(-u / 0.45)).mean(1) + 0.8 * np.pad(plof(0.4, 532, 0)[:, 0], (0, int(0.05 * SR))), p), 1, 0.4), TB.corre, -21.5, "golpes", "coge el rollo de la esquina", fo=0.1)
    p = 0.7 * lado("novato", R_.etiqueta)                                                              # le llega el avión y le sale la etiqueta: un toquecito de madera, más flojo que el precio
    put(campo(suma(pan(madera(69, 0.3, 535), p) * 1.2, marimba(72, 0.4, 0.8) * 0.7, marimba(79, 0.4, 0.8) * 0.4), 1, 0.2), R_.etiqueta, -22.0, "medio", "SE LO SABE TODO", fo=0.2)
    # y la cápsula SIGUE DENTRO vuelve a entrar: el mismo golpe, para enlazar
    p = lado("maniqui", R_.dentro2)
    put(campo(alarma() @ np.diag([1 - 0.35 * p, 1 + 0.35 * p]), 1, 0.35), R_.dentro2, -20.0, "libre", "SIGUE DENTRO, otra vez", corta=0.6, fo=0.3)


    # ============================================================ 13 · MEZCLA (en el nivel final)
    pista["patio"] *= dB(2.0 - 3.5 * sig)[:, None]                                                    # el patio: hondo con la voz, vivo en sus huecos
    # los picos secos se redondean solos (saturación suave): igual de fuertes al oído, sin que el limitador hunda lo demás
    for k_, a_ in (("libre", 0.62), ("medio", 0.45), ("lona", 0.40), ("golpes", 0.35)):
        pista[k_] = a_ * np.tanh(pista[k_] / a_)
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]
    bula = np.zeros(nc)                   # los golpes con permiso para pisar la voz un instante
    for q, d_, g in SECOS + [(0.0, 0.07, 11), (TB.primero, 0.03, 4), (TB.dentro, 0.05, 9), (ESC["cinchas"][0], 0.03, 4), (TB.abierto, 0.06, 7), (TB.cae, 0.04, 4), (TB.hoyno, 0.05, 4), (TB.falsa, 0.12, 8), (TB.cinco, 0.05, 6), (TB.bien, 0.06, 5), (TB.mal, 0.12, 8),
                     (ESC["senalan"], 0.04, 5), (TB.marca, 0.05, 4), (LO.golpe, 0.05, 8), (TB.mes, 0.05, 5)]:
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
    b10 = next((w["end"] for w in LINES[9]["words"]), T.marca + 0.8)
    k10 = sm(T.marca - 0.06, T.marca + 0.02, ts) * (1 - sm(b10 - 0.10, b10 + 0.15, ts))
    for k_, q in (("medio", -8.0), ("lona", -5.0), ("tono", -5.0), ("libre", -3.0)):
        pista[k_] *= dB(q * k10)[:, None]
    fondo = cede(sum(pista[k_] for k_ in ("golpes", "tono", "patio", "aire")), 10.5, 11.0, "lo seguido")
    med = cede(pista["medio"] + pista["lona"], 8.0, 9.5, "lo que pasa una vez", 1.0)
    lib = cede(pista["libre"], 6.0, 8.0, "lo que manda un instante", 0.8)
    y = cede(fondo + med + lib, 9.5, 12.0, "todo junto", 1.0)
    y *= dB(-5.0 * k10 - 4.0 * sm(T.mandaselo - 0.06, T.mandaselo + 0.02, ts) * (1 - sm(T.quien11 - 0.06, T.quien11 + 0.06, ts)) - 5.0 * sm(T.marca - 0.05, T.marca + 0.01, ts) * (1 - sm(TB.marca - 0.012, TB.marca - 0.002, ts)))[:, None]      # y la «B», limpia, hasta que cae el acorde

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.74 - vp, 0.26), 0.95 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    # el AAC del vídeo se pasa del techo en los golpes más secos: en su primer instante se les deja menos sitio
    tq = np.arange(len(vp)) / 1000
    for q, cae in ((0.0, 1.0), (TB.dentro, 1.0), (TB.abierto, 1.0), (TB.cinco, 1.0), (TB.marca, 2.0), (LO.golpe, 1.5), (TB.mes, 1.2)):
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
        for k_, x in dict(fondo=fondo, medio=med, libre=lib, patio=pista["patio"], aire=pista["aire"], lona=pista["lona"]).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
