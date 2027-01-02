# Efectos de «¡Se ata los cordones… y la cuerda, SIN ATAR!» (ficha de Adrián del LUNES 4, vídeo 1: qué es un nudo y sus partes).
# El sonido cuenta lo mismo que la imagen: lo alto de una presa al atardecer, un tirón a los cordones y, al lado, metros y metros de cuerda que se van al vacío… hasta que un guante clava la punta: ¡PLAS!, y silencio. Las cuatro formas son cuatro notas que suben (chicote, seno, gaza, coca: do, mi, sol, do);
# y el firme, lo más largo, la nota más grave: la cuerda canta mientras se baja por ella, cada vez más honda. La oferta es lo más grande.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js y las líneas de cada módulo que hacen falta, y lee la misma simulación de la cuerda que se ve: de ahí salen T, S.TB, cuántos metros por segundo caen, la velocidad de la punta, los pasos de ella, cada tramo de la lona y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos ni música. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero. Las notas están todas en do mayor.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_nudos --sfx  → out/sfx.wav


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

    PISTAS = ("valle", "aire", "golpes", "tono", "medio", "lona", "libre")   # según cuánto cede cada una con la voz: las cuatro primeras, del todo; «medio» y «lona», poco; «libre» (los golpes que mandan un instante), casi nada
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

    # ------------------------------------------------------------ LA CUERDA: cómo suena al doblarse, al correr por el hormigón, tensa como una cuerda de contrabajo
    def fibra(d, seed, f0=80, sube_=0.35, br=1.0):   # nailon que se dobla o se aprieta: tirones cortísimos, uno detrás de otro (ñiec)
        r, t = rnd(seed), seg(d)
        ph = np.cumsum(np.interp(t / d, [0, 1], [1, 1 + sube_]) * f0 * (1 + 0.10 * lento(len(t), 7, seed, 1.0, False))) / SR
        pul = np.maximum(0, np.diff(np.floor(ph), prepend=0)) * r.uniform(0.35, 1.0, len(t))
        x = sg.fftconvolve(pul, modos(0.06, [(640, 0.8, 0.008), (1180, 1, 0.006), (2150, 0.7 * br, 0.004), (3600, 0.4 * br, 0.0025)], seed + 1, 0.0002))[:len(t)]
        y = est(x) + color(len(t), [(700, -14), (1700, -2), (4200, 0), (9000, -10)], seed + 2, junto=0.5) * (lento(len(t), 24, seed + 3, 0.6))[:, None] * 0.05 * np.abs(x).max()
        return y * (np.sin(np.pi * cl(t / d) ** 0.75) ** 1.2)[:, None]

    def roce(d, seed, f0=900, f1=2600, forma=None):   # cuerda que corre por el hormigón: cuanto más deprisa, más aguda; y los granitos que salta
        t = seg(d)
        u = t / d
        k = forma(u) if forma else np.sin(np.pi * u ** 0.8)
        y = barrido(d, f0 * (f1 / f0) ** cl(k), 0.75, seed) * (cl(k) ** 0.9 * lento(len(t), 30, seed + 1, 0.4))[:, None]
        pega_l(y, chasca(d, lambda v: float(np.interp(v, u, cl(k))), 170, seed + 2, (1300, 5200), (0.0004, 0.0018), 0.3, 0.25)[:len(t)], 0, 0.35)
        return y * cl((d - t) / 0.004)[:, None]

    def pulsada(m, d, seed, br=1.0, tau=0.9):   # una cuerda larguísima, tensa, que se suelta: dooong (los armónicos altos se apagan antes, y arranca un pelín alta)
        t, r = seg(d), rnd(seed)
        f = float(hz(m)) * (1 + 0.018 * np.exp(-t / 0.05))
        y = np.zeros((len(t), 2))
        for s in (-1, 1):
            x = np.zeros(len(t))
            for j in range(1, 22):
                if float(hz(m)) * j < 9000:
                    x += np.sin(np.pi * j * 0.21) / j ** 0.85 * np.sin(PI2 * np.cumsum(f * j * np.sqrt(1 + 0.00012 * j * j) * (1 + s * 0.0011)) / SR + r.uniform(0, 6)) * np.exp(-t / (tau / (1 + 0.16 * (j - 1) / br)))
            y += pan(x, 0.45 * s)
        y += est(modos(d, [(float(hz(m)) * 6.3, 0.5, 0.012), (1400, 0.35 * br, 0.006)], seed, 0.0004, 0.5)) * 0.8
        return y * cl(t / 0.0015)[:, None]

    # ------------------------------------------------------------ EL HORMIGÓN: una bota, un guante que lo golpea, una piedrecita que cae al vacío
    def bota(seed, peso=1.0, arena=1.0):
        r = rnd(seed)
        q, t = r.uniform(0.92, 1.10), seg(0.26)
        y = est(np.tanh(1.4 * np.sin(PI2 * np.cumsum(96 * q * (1 + 1.2 * np.exp(-t / 0.012))) / SR) * np.exp(-t / 0.032)) * cl(t / 0.0008)) * 0.9 * peso
        y += color(len(t), [(140, -6), (320, 0), (800, -3), (2400, -9), (7000, -18)], seed + 1, junto=0.7) * (np.exp(-t / 0.013) * cl(t / 0.0006))[:, None] * 0.9
        return y + color(len(t), [(1200, -12), (2800, -1), (5200, 0), (10000, -9)], seed + 2, junto=0.4) * ((0.55 * np.exp(-t / 0.008) + 0.30 * sm(0.03, 0.07, t) * np.exp(-np.maximum(0, t - 0.07) / 0.035)) * cl(t / 0.0004))[:, None] * arena

    def manotada(seed):                   # el guante contra el suelo: ¡PLAS!
        t = seg(0.6)
        y = np.tanh(0.9 * zas(0.6, seed, 88, 0.085, 1.0)) * 1.0
        y += color(len(t), [(300, -8), (750, 0), (1500, -1), (3200, -4), (8000, -13)], seed + 3, junto=0.65) * ((1.5 * np.exp(-t / 0.0065) + 0.4 * np.exp(-t / 0.038)) * cl(t / 0.0003))[:, None] * 1.5
        pega_l(y, chasca(0.35, lambda u: (1 - u) ** 2, 260, seed + 5, (1600, 6200), (0.0004, 0.0020), 0.7, 0.2), 0.02, 0.22)      # la arenilla que salta
        return y

    def china(seed, f=1.0):               # una piedrecita
        return modos(0.12, [(2350 * f, 1, 0.006), (4100 * f, 0.7, 0.004), (1300 * f, 0.5, 0.007), (6300 * f, 0.3, 0.002)], seed, 0.0002, 0.7)

    # ------------------------------------------------------------ EL MOSQUETÓN: aluminio
    def alu(seed, f=1.0, d=0.5, tau=1.0):
        return modos(d, [(2140 * f, 1, 0.075 * tau), (3370 * f, 0.8, 0.060 * tau), (5230 * f, 0.65, 0.040 * tau), (7680 * f, 0.4, 0.022 * tau), (9900 * f, 0.25, 0.012 * tau), (980 * f, 0.35, 0.020 * tau)], seed, 0.0003, 0.8)

    def clac():                           # se abre (tic), entra la gaza, se cierra: ¡CLAC!, y se queda sonando
        x = np.zeros((int(1.1 * SR), 2))
        pega_l(x, est(alu(601, 1.22, 0.2, 0.35)), 0.0, 0.30)
        pega_l(x, est(alu(602, 1.0, 1.0, 1.5)), 0.055, 1.0)
        pega_l(x, est(alu(603, 0.87, 0.9, 1.2)), 0.061, 0.7)
        pega_l(x, np.tanh(0.8 * zas(0.5, 604, 104, 0.06, 0.9)), 0.055, 0.85)
        pega_l(x, est(modos(0.2, [(420, 1, 0.018), (760, 0.7, 0.012)], 606, 0.0003, 0.9)), 0.055, 0.6)
        return x

    def lazada(seed, d=0.12, br=1.0):     # el cordón que pasa y se aprieta: ¡zis!
        t = seg(d)
        return barrido(d, 2300 * 2.1 ** (t / d), 0.55, seed) * (cl(t / 0.006) * (1 - cl(t / d) ** 2.2) * (0.8 + 0.2 * np.sin(PI2 * 120 * t)))[:, None] * br

    LEJOS_ = ((0.0052, 0.16, 0.1), (0.019, 0.07, -0.5), (0.56, 0.075, -0.75), (0.83, 0.050, 0.7), (1.12, 0.022, -0.3))      # arriba, al aire: el suelo, el pretil y, medio segundo después, la ladera de enfrente
    PARED_ = ((0.0062, 0.34, 0.45), (0.0130, 0.17, 0.25), (0.021, 0.08, 0.5), (0.52, 0.060, -0.8), (0.79, 0.032, -0.2))       # abajo, pegados a la pared

    def cam_(x, lejos=0.2, seco=1.0, seed=5, pared=False, eco=1.0):
        pr = tuple((q, a * (eco if q > 0.1 else 1), p) for q, a, p in (PARED_ if pared else LEJOS_))
        return sg.fftconvolve(est(x), IR(seco, lejos, 1.0, seed, 1.35, 0.24, pr), axes=0)

    # ============================================================ 1 · ARRIBA, EN LA CORONACIÓN (todo periódico con el vídeo): el viento con sus rachas, el vacío que resuena abajo, el lago que lame por detrás, aviones comunes en la pared y, lejos, un águila
    y_ = cam[:, 1]
    arriba = sm(-6, 0.2, y_)                                                                             # 1 en la coronación … 0 en la pared
    racha = lento(NF, 0.42, 22, 0.50)
    aire = color(NF, [(50, -18), (110, -6), (230, 0), (480, -1), (1000, -6), (2300, -14), (6000, -27)], 21, junto=0.25) * racha[:, None]
    silba = barrido(T.end, 520 * racha ** 0.35 * (1 + 0.05 * lento(NF, 1.1, 23, 1.0, False)), 0.18, 24) * (cl(racha - 0.55, 0, 2.2) ** 1.3)[:, None]          # el que silba en la barandilla
    pista["valle"] += (aire + 0.16 * silba) * al(dB(-41.0 + 4.5 * arriba))[:, None]
    hondo = color(NF, [(45, -9), (95, -1), (190, 0), (420, -4), (1100, -11), (2800, -19), (7000, -34)], 25, junto=0.35) * lento(NF, 0.8, 26, 0.22)[:, None]
    pista["valle"] += hondo * al(dB(-45.0 + 5.0 * (1 - arriba)))[:, None]                               # el río y el desagüe, 110 m más abajo: un rumor que crece al bajar
    ola_ = np.zeros((NF, 2))              # el lago, detrás
    for j, (per, fr, g) in enumerate(((2.4, 560, 1.0), (1.7, 900, 0.6))):
        m = max(1, int(round(T.end / per)))
        k = np.abs(np.sin(np.pi * (m * ts / T.end + 0.31 * j + 0.05 * np.sin(PI2 * ts / T.end * 5 + j)))) ** 6
        ola_ += color(NF, [(fr * 0.35, -12), (fr, 0), (fr * 2.4, -4), (fr * 6, -16), (fr * 14, -30)], 28 + j, junto=0.15) * (k * lento(NF, 1.3, 30 + j, 0.5))[:, None] * g * np.array([[0.45, 1.25]])
    pista["valle"] += ola_ * al(dB(-43.0) * arriba)[:, None]
    r = rnd(33)
    huecos = [(LINES[i]["end"], (LINES[i + 1]["start"] if i + 1 < len(LINES) else T.end)) for i in range(len(LINES))]
    avi = np.zeros((NF, 2))
    for j in range(int(T.end * 1.1)):      # aviones comunes, que anidan debajo de la coronación: prrit, prit
        q, p = r.uniform(0, T.end), r.uniform(-0.9, 0.9)
        for i in range(r.integers(1, 4)):
            d = r.uniform(0.045, 0.085)
            t = seg(d)
            u = t / d
            fr = r.uniform(3300, 4300) * (1 + 0.22 * np.sin(np.pi * u) + 0.10 * np.sign(np.sin(PI2 * 95 * t)))
            pega(avi, pan(np.sin(PI2 * np.cumsum(fr) / SR) * np.sin(np.pi * u) ** 1.2, p), q + i * r.uniform(0.09, 0.13), r.uniform(0.25, 1))
    agu = np.zeros((NF, 2))
    for j, (a, b) in enumerate(huecos):    # el águila aprovecha un par de silencios: kiiiiia
        if j in (0, 4, 8):
            d = 0.62 if j < 8 else 0.85
            t = seg(d)
            u = t / d
            fr = (2650, 2500, 2750)[j // 4] * (1 + 0.10 * sm(0, 0.10, u) - 0.30 * u ** 1.6 + 0.012 * np.sin(PI2 * 34 * t))
            pega(agu, pan((np.sin(PI2 * np.cumsum(fr) / SR) + 0.35 * np.sin(PI2 * 2 * np.cumsum(fr) / SR) + 0.12 * np.sin(PI2 * 3 * np.cumsum(fr) / SR)) * np.sin(np.pi * u ** 0.45) ** 1.1, (-0.55, 0.3, -0.35)[j // 4]), a + 0.03)
    paj = sf.irfft(sf.rfft(avi * 0.32 + agu, axis=0) * sf.rfft(IR(0.35, 1.0, 1.0, 45, 1.35, 0.30, LEJOS_)[:NF], NF, axis=0), NF, axis=0)
    pista["valle"] += filtra(paj, None, 6000, 1) / (np.abs(paj).max() + 1e-9) * dB(-24.5)
    # el aire que barre: la velocidad del dron de verdad (él no suena). En la bajada y en la subida, entero, y con las juntas de la pared, que pasan de dos en dos metros: fup… fup, fup, fup
    vel = np.linalg.norm(np.gradient(cam, ESC["paso"], axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 16, "wrap"), np.hanning(33) / 16, "same")[16:-16]
    k = cl(vel / 19) ** 0.8
    baja_ = sm(TB.asoma, TB.asoma + 0.3, tk) * (1 - sm(TB.llega, TB.llega + 0.5, tk)) + 0.55 * sm(TB.vuelve, TB.vuelve + 0.4, tk) * (1 - sm(T.end - 0.7, T.end - 0.1, tk))
    junta = 0.5 + 0.5 * np.cos(PI2 * y_ / 2.0)
    x = barrido(T.end, al(260 * 2 ** (2.5 * k) * (1 + 0.35 * junta * baja_)), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None]
    pista["aire"] += x * al(dB(-52 + 17 * k + 6 * baja_ - 7 * sm(TB.vuelve - 0.1, TB.vuelve + 0.3, tk)) * (1 + 1.1 * baja_ * junta ** 4) * sm(0.05, 0.20, k))[:, None]
    suc.append(["la presa: viento con rachas, el vacío, el lago detrás, aviones, un águila", 0.0, -36, "valle"])

    # ============================================================ 2 · SE ATA LOS CORDONES… Y LA CUERDA, SIN ATAR
    t = seg(0.95)
    x = suma(alarma() * 0.75, np.tanh(0.8 * zas(0.7, 97, 70, 0.12, 0.5)) * 0.8, barrido(0.95, 520 * 0.32 ** (t / 0.95), 0.6, 98) * (cl(t / 0.03) * np.exp(-t / 0.30))[:, None] * 0.8)
    put(cam_(x, 0.3), 0.0, -14.0, "libre", "fotograma 0: el vacío y el golpe que alarma", corta=0.9, fo=0.4)
    for i, (at, g) in enumerate(((-1.02, -29), (-0.70, -28), (-0.36, -27))):                              # antes de volver a empezar ya está con los cordones
        put(cam_(ladea(lazada(105 + i, 0.13), (-0.2, 0.3, -0.1)[i]), 0.1), at, g, "medio", "los cordones: zis (antes del 0)" if i == 0 else None, fo=0.03)
    x = np.zeros((int(0.5 * SR), 2))
    pega_l(x, pan(lazada(111, 0.13).mean(1), -0.35), 0.0, 1.0)
    pega_l(x, pan(lazada(112, 0.13).mean(1), 0.45), 0.012, 1.0)
    pega_l(x, est(fibra(0.16, 113, 120, 0.8, 0.6)), 0.03, 2.2)
    pega_l(x, est(modos(0.12, [(310, 1, 0.014), (640, 0.7, 0.010), (1500, 0.4, 0.005)], 114, 0.0004, 1.0)), 0.118, 0.9)
    put(cam_(x, 0.1), TB.tiron - 0.10, -19.5, "medio", "el tirón a los cordones: ¡zis!", fo=0.05)
    for i, m in enumerate((79, 84)):       # …y tan orgulloso: ta, tá
        put(cam_(marimba(m, 0.5, 0.8), 0.1), TB.orgullo + 0.02 + 0.11 * i, -23.5 + i, "tono", "tan orgulloso: ta-tá" if i == 0 else None)
    x = suma(sello(121, 57), alarma() * 0.55, est(np.sin(PI2 * np.cumsum(196 * 0.72 ** (seg(0.5) / 0.5)) / SR) * np.exp(-seg(0.5) / 0.14) * cl(seg(0.5) / 0.004)) * 0.5)
    put(cam_(x, 0.2), T.sin, -16.0, "libre", "SIN ATAR: el golpe, más grave", corta=0.55, fo=0.25)

    # ============================================================ 3 · LE FALTA UN NUDO: el del pecho, bien; el de los seguros, no está. Y ella lo ve
    put(cam_(fibra(0.30, 131, 74, 0.2), 0.05), T.une - 0.02, -25.5, "medio", "el nudo del pecho, apretado", fo=0.05)
    put(cam_(suma(est(madera(72, 0.3, 133)) * 0.9, campana(79, 0.8, 0.24, 0.5), campana(84, 0.7, 0.20, 0.4) * 0.6), 0.1), T.bombero, -20.0, "tono", "bombero + cuerda: ¡bien!", fo=0.3)
    a, b = T.cuerda2 - 0.05, T.seguros - 0.05
    put(cam_(pan(roce(b - a, 135, 500, 1100, lambda u: 0.55 * np.sin(np.pi * u) ** 0.6).mean(1), np.linspace(-0.1, 0.2, len(seg(b - a)))), 0.05), a, -32.0, "medio", "el dron recorre la cuerda", fo=0.1)
    q = lado("seguro", T.seguros)
    for i, (at, g) in enumerate(((0.0, 0), (0.17, -4), (0.31, -8), (0.43, -12))):                        # el mosquetón, abierto y vacío: tin… tin, tin
        put(cam_(pan(alu(141 + i, 1.05 + 0.03 * i, 0.4, 0.8), 0.7 * q), 0.15), T.seguros - 0.26 + at, -26.0 + g, "tono", "el mosquetón, vacío: tin" if i == 0 else None)
    x = suma(sello(145, 55), est(modos(0.4, [(233, 1, 0.07), (247, 0.9, 0.07), (466, 0.5, 0.04)], 146, 0.001, 0.2)) * 0.7)
    put(cam_(x, 0.15), T.seguros + 0.06, -18.5, "libre", "…sin nudo: falta uno", corta=0.45, fo=0.2)
    for i, m in enumerate((76, 83)):       # ella lo ve: ¿¡eh!?
        put(cam_(marimba(m, 0.4, 0.9), 0.35), TB.ve + 0.06 + 0.085 * i, -24.0 + i, "tono", "ella lo ve" if i == 0 else None)
    for i, e in enumerate(ESC["pasos"]):   # y corre: las botas en el hormigón, cada vez más cerca, y los mosquetones de su arnés
        x = bota(151 + 5 * i, 1.0, 0.9)
        pega_l(x, est(alu(153 + 5 * i, 1.15 + 0.1 * (i % 3), 0.18, 0.4)), 0.012, 0.16 + 0.10 * (i % 2))
        put(cam_(ladea(x, 0.7 * e["lado"]), 0.15 + 0.35 * float(cl(e["m"] / 12))), e["t"], -20.0 + cerca(e["m"], 3.2, 0.9), "golpes", "ella corre: las botas" if i == 0 else None, fo=0.05)
    e = ESC["desliza"]
    put(cam_(ladea(roce(e["b"] - e["a"], 195, 600, 1500, lambda u: np.sin(np.pi * u ** 0.6) ** 0.8), 0.6 * e["lado"]), 0.1), e["a"], -22.5, "golpes", "se tira de rodillas", fo=0.02)

    # ============================================================ 4 · ¡SE ESCAPA LA PUNTA!: la bota empuja el montón, metros de cuerda al vacío, la punta detrás, cada vez más deprisa… y ¡PLAS!
    put(cam_(ladea(suma(tela(0.30, 201, 0.4, 0.9), bota(203, 0.5, 1.4) * 0.7), 0.6 * lado("monton", TB.empuja)), 0.1), TB.empuja - 0.17, -23.0, "medio", "la bota empuja el montón", fo=0.05)
    co, pu = al(np.array(CUR["corre"])), al(np.array(CUR["vPunta"]))
    lb = al(np.array(LADO["borde"]))
    k = cl(co / 18) ** 0.75
    x = barrido(T.end, 620 * 2 ** (1.5 * k), 0.85, 205, 1) * lento(NF, 22, 206, 0.45)
    pista["medio"] += pan(x, 0.7 * lb) * (k * dB(-21.0))[:, None]                                       # la cuerda que se va: fssss
    kk = np.array(CUR["corre"])
    a, b = TB.empuja, TB.clava
    x = chasca(b - a, lambda u: float(cl(np.interp(a + u * (b - a), tk, kk) / 13)) ** 0.7, 95, 207, (130, 620), (0.006, 0.022), 0.5, 0.75)      # las vueltas, golpeando el canto: flop, flop, flop
    put(cam_(ladea(x[:int((b - a) * SR)], 0.6 * lado("borde", TB.cae + 0.1)), 0.2), a, -22.0, "medio", "las vueltas caen: flop, flop, flop", fo=0.02)
    k = cl(pu / 3.3)
    x = barrido(T.end, 1250 * 2 ** (1.6 * k), 0.6, 209, 1) * lento(NF, 34, 210, 0.35)
    pista["medio"] += pan(x, 0.8 * al(np.array(LADO["punta"]))) * (k ** 1.2 * dB(-20.5))[:, None]        # la punta, reptando por el hormigón
    suc.append(["la punta repta, cada vez más deprisa", round(float(TB.punta), 4), -21, "medio"])
    d = TB.clava - TB.punta
    t = seg(d)
    u = t / d
    x = np.stack([sum(np.sin(PI2 * np.cumsum(hz(m) * (1 + 0.0594 * 3 * u ** 1.4) * (1 + 0.004 * np.sin(PI2 * (6 + 7 * u) * t + c))) / SR) / (j + 1) for j, m in enumerate((76, 81, 88))) for c in (0, 1.3)], 1) * ((0.15 + 0.85 * u ** 1.5) * (0.6 + 0.4 * np.sin(PI2 * np.cumsum(9 + 12 * u) / SR)))[:, None]
    put(x * cl((d - t) / 0.006)[:, None] * cl(t / 0.05)[:, None], TB.punta, -26.0, "tono", "se tensa: ¡que se va!", fo=0.006)
    e = ESC["clava"]
    put(cam_(ladea(manotada(211), 0.4 * e["lado"]), 0.35, eco=1.8), e["t"], -11.5, "libre", "¡PLAS!: el guante la clava", corta=1.3, fo=0.5)
    put(cam_(pulsada(40, 0.7, 213, 0.6, 0.22), 0.1), e["t"] + 0.012, -22.0, "golpes", "la cuerda, de golpe tensa", fo=0.2)
    for i, (at, g, f) in enumerate(((0.12, -27, 1.0), (0.235, -29, 1.1), (0.33, -31, 0.95), (0.56, -34, 1.05), (0.88, -37, 1.0))):      # una piedrecita sigue sola, abajo: tic… tic… …tic
        put(cam_(pan(china(217 + i, f), -0.35 - 0.05 * i), 0.3 + 0.17 * i, eco=2.0), e["t"] + at, g, "tono", "una piedrecita cae al vacío" if i == 0 else None)
    d = 0.24                               # glups
    t = seg(d)
    u = t / d
    x = np.sin(PI2 * np.cumsum(np.interp(u, [0, 0.30, 0.55, 1], [230, 105, 120, 390])) / SR) * np.sin(np.pi * u ** 0.8) ** 0.9 * (1 - 0.75 * np.exp(-((u - 0.45) / 0.09) ** 2))
    put(cam_(pan(np.tanh(1.8 * x), 0.8 * lado("el", TB.glups)), 0.05), TB.glups + 0.08, -20.5, "medio", "glups", fo=0.03)

    # ============================================================ 5 · CHICOTE, SENO, GAZA, COCA: cuatro formas y cuatro notas que suben (do, mi, sol, do); entre una y otra, la cuerda que se dobla
    a, b = TB.levanta, TB.arriba
    d = max(0.2, b - a)
    x = barrido(d, 420 * 2.6 ** (seg(d) / d), 0.7, 231) * (np.sin(np.pi * (seg(d) / d) ** 1.2) ** 1.2)[:, None]
    put(cam_(x, 0.05), a, -27.0, "medio", "sube la punta, a la vista", fo=0.05)
    NOM = ((ESC["rot"]["chicote"], 72, "CHICOTE: do"), (ESC["rot"]["seno"], 76, "SENO: mi"), (ESC["rot"]["gaza"], 79, "GAZA: sol"), (ESC["rot"]["coca"], 84, "COCA: do alto"))
    for i, (q, m, n_) in enumerate(NOM):
        x = suma(sello(241 + 7 * i, m - 5), marimba(m, 0.6, 1.0) * 1.0, marimba(m - 12, 0.5, 0.8) * 0.6, campana(m + 12, 0.8, 0.22, 0.5) * 0.45)
        put(cam_(x, 0.12), q, -17.5 + 0.3 * i, "libre", n_, corta=0.6, fo=0.3)
    fib = lambda a, b, s, f0, su, g, n_: put(cam_(ladea(fibra(max(0.12, b - a), s, f0, su), 0.5 * lado("formas", 0.5 * (a + b))), 0.05), a, g, "medio", n_, fo=0.03)  # noqa: E731
    fib(TB.u0 + 0.04, TB.u1 - 0.03, 271, 46, 0.5, -24.0, "se dobla en U: ñiiic")
    fib(TB.g0 + 0.02, TB.g1 - 0.03, 273, 62, 0.6, -24.0, "se cierra: la gaza")
    d = max(0.15, 0.55 * (TB.g1 - TB.g0))
    put(cam_(roce(d, 275, 900, 1900), 0.05), TB.g1 - d - 0.02, -26.5, "medio", None, fo=0.02)
    fib(TB.c0 + 0.05, TB.c1 - 0.02, 277, 52, 2.2, -21.5, "se retuerce: ñiiiieeec")
    a, b = TB.c1 + 0.05, TB.ocho
    x = suma(roce(max(0.16, b - a), 281, 900, 3000, lambda u: u ** 1.3), fibra(max(0.16, b - a), 283, 110, 1.4) * 1.2)
    pega_l(x, est(modos(0.14, [(210, 1, 0.018), (430, 0.7, 0.012), (1200, 0.4, 0.005)], 285, 0.0005, 1.0)), max(0.0, b - a - 0.012), 1.3)
    put(cam_(x, 0.05), a, -21.5, "medio", "aprieta el ocho", fo=0.02)
    e = ESC["clac"]
    put(cam_(ladea(clac(), 0.4 * e["lado"]), 0.35, eco=2.2), e["t"] - 0.055, -13.0, "libre", "¡CLAC!: el mosquetón", corta=1.4, fo=0.6)
    x = acorde(((60, 0.6), (67, 0.7), (72, 0.8), (76, 0.7), (79, 0.6), (84, 0.5)), 1.1, 0.32, 1.1, 0.004, 291)
    put(cam_(x, 0.3), e["t"] + 0.01, -19.5, "tono", "asegurado", fo=0.5)

    # ============================================================ 6 · …Y TODO LO DEMÁS, LO LARGO: por encima del borde y cuerda abajo. La cuerda, tensa, canta: cuanto más larga, más grave. FIRME
    d = 0.75
    t = seg(d)
    u = t / d
    x = barrido(d, 300 * 4.2 ** np.sin(np.pi * u ** 1.1), 0.75, 301) * (np.sin(np.pi * u ** 0.85) ** 1.3)[:, None]
    put(cam_(x, 0.2), TB.asoma + 0.08, -21.0, "medio", "por encima del borde: el estómago", fo=0.05)
    canta = np.zeros(NF)                   # la frecuencia sale de la altura del dron: de sol (392 Hz), arriba, a sol dos octavas más abajo
    f = al(392 * 2 ** (-2.0 * cl(-y_ / 24.0)))
    ph = PI2 * np.cumsum(f * (1 + 0.004 * lento(NF, 4, 303, 1.0, False))) / SR
    for j in range(1, 9):
        canta += np.sin(j * ph + 0.7 * j) / j ** 1.15 * (1 + 0.25 * lento(NF, 9, 305 + j, 1.0, False))
    g_ = al((sm(TB.asoma + 0.25, TB.asoma + 0.9, tk) * (1 - sm(T.firme - 0.02, T.firme + 0.10, tk)) + 0.55 * sm(TB.vuelve + 0.45, TB.vuelve + 1.1, tk) * (1 - sm(T.end - 1.1, T.end - 0.3, tk))))
    pista["tono"] += np.stack([canta, np.roll(canta, int(0.0007 * SR))], 1) * (g_ * dB(-33.0) * (0.8 + 0.2 * np.sin(PI2 * 5.5 * ts)))[:, None]
    suc.append(["la cuerda canta: cuanto más larga, más grave", round(float(TB.asoma + 0.3), 4), -27, "tono"])
    x = suma(pulsada(43, 1.7, 311, 1.0, 0.9), pulsada(31, 1.7, 312, 0.7, 0.9) * 0.8, np.tanh(0.8 * zas(0.7, 313, 66, 0.12, 0.4)) * 0.6, sello(315, 55) * 0.5)
    put(cam_(x, 0.35, pared=True, eco=1.6), T.firme, -14.0, "libre", "FIRME: ¡dooong!, lo más largo y lo más grave", corta=1.7, fo=0.9)
    for i, (at, f_) in enumerate(((-0.10, 0.8), (0.09, 0.55))):      # las botas de él, en la pared
        put(cam_(ladea(bota(321 + 4 * i, f_, 0.6), 0.6 * lado("el", TB.llega)), 0.1, pared=True), TB.llega + at, -25.0 - 2 * i, "golpes", "sus botas, en la pared" if i == 0 else None)
    r = rnd(333)
    q = TB.llega + 0.45
    while q < TB.tira - 0.2:
        put(cam_(pan(fibra(r.uniform(0.22, 0.38), int(q * 97), r.uniform(34, 52), r.uniform(-0.2, 0.3), 0.5), 0.5 * lado("el", q)), 0.1, pared=True), q, -31.0, "golpes", "cuelga: el arnés se queja" if q < TB.llega + 0.5 else None, fo=0.06)
        q += r.uniform(0.75, 1.15)

    # ============================================================ 7 · UNIR… Y SUJETAR
    R_ = ESC["rot"]
    x = np.zeros((int(0.7 * SR), 2))       # dos notas, una por cada lado, que se juntan en el centro
    pega_l(x, pan(marimba(67, 0.4, 0.9), -0.8), 0.0, 0.8)
    pega_l(x, pan(marimba(76, 0.4, 0.9), 0.8), 0.07, 0.8)
    pega_l(x, suma(sello(341, 60), marimba(72, 0.5, 1.0) * 0.9, marimba(67, 0.5, 0.8) * 0.5, marimba(76, 0.5, 0.8) * 0.5), 0.16, 1.0)
    put(cam_(x, 0.12, pared=True), R_["unir"] - 0.16, -17.5, "libre", "UNIR: dos notas que se juntan", corta=0.75, fo=0.3)
    put(cam_(fibra(0.30, 343, 84, 0.7), 0.05, pared=True), TB.une - 0.16, -24.5, "medio", "el nudo que las une", fo=0.04)
    for i, e in enumerate(ESC["palmadas"]):    # y al rollo, unas palmadas: pom, pom, pom
        x = tiron(0.35, 351 + 6 * i, 1.2) * 0.4 + est(np.sin(PI2 * np.cumsum(92 * (1 + 0.7 * np.exp(-seg(0.35) / 0.02))) / SR) * np.exp(-seg(0.35) / 0.05) * cl(seg(0.35) / 0.002)) * 1.1
        put(cam_(ladea(x, 0.6 * e["lado"]), 0.1, pared=True), e["t"], -21.5 - 1.2 * i, "golpes" if i else "medio", "palmadas en el rollo: pom, pom" if i == 0 else None, fo=0.06)
    put(cam_(suma(sello(371, 62), marimba(74, 0.5, 0.9) * 0.7, marimba(79, 0.5, 0.9) * 0.6), 0.12, pared=True), R_["sujetar"] + 0.05, -17.5, "libre", "SUJETAR", corta=0.5, fo=0.25)

    # ============================================================ 8 · ¿Y LA PUNTA DE TUS CORDONES?
    d = max(0.35, TB.vela - TB.botas)
    t = seg(d)
    u = t / d
    x = barrido(d, 340 * 2.4 ** np.sin(np.pi * u ** 0.9), 0.7, 381) * (np.sin(np.pi * u ** 0.8) ** 1.2)[:, None]
    put(cam_(x, 0.05, pared=True), TB.botas - 0.08, -25.5, "medio", "saca la bota al vacío", fo=0.05)
    for i, e in enumerate(ESC["mece"]):    # el cordón se mece, y la puntita da en la bota: tic… tac
        put(cam_(pan(modos(0.09, [(3150 * (1.0, 0.86)[i % 2], 1, 0.007), (5400, 0.5, 0.004), (1500, 0.5, 0.008)], 385 + i, 0.0002, 0.5), 0.7 * e["lado"]), 0.05, pared=True), e["t"], -25.0, "tono", "la puntita del cordón: tic… tac" if i == 0 else None)
    x = suma(campana(88, 0.9, 0.26, 0.5), np.concatenate([np.zeros(int(0.07 * SR)), campana(91, 0.8, 0.24, 0.4)]))
    put(cam_(x, 0.15, pared=True), TB.vela + 0.02, -22.5, "tono", "…esta: ¡tin, tin!", fo=0.3)
    put(cam_(letra(391, 64), 0.25, pared=True), TB.preg, -16.0, "libre", "¿CÓMO SE LLAMA?", corta=0.55, fo=0.25)
    put(cam_(pan(globito(330), -0.1), 0.1, pared=True), TB.comenta, -17.5, "libre", "COMENTA: pop, pop")
    put(cam_(pan(globito(470), 0.12), 0.1, pared=True), TB.comenta + 0.095, -18.5, "libre")

    # ============================================================ 9 · LA VENTA: tira del cabo, se sueltan las vueltas una a una y la lona cae a tramos: ¡BOMBERADOS! · la frase · 11,90 € · AL MES
    a, b = TB.comenta + 0.22, TB.tira
    if b - a > 0.12:
        put(cam_(fibra(b - a, 401, 60, 1.6), 0.1, pared=True), a, -25.0, "medio", "tira del cabo: se tensa", fo=0.01)
    ns = len(ESC["sueltas"])
    x = np.zeros((int(0.6 * SR), 2))
    for i, e in enumerate(ESC["sueltas"]):
        pega_l(x, pan(suma(est(modos(0.10, [(340 * 1.06 ** i, 1, 0.012), (900 * 1.05 ** i, 0.7, 0.007), (2300, 0.4, 0.003)], 403 + i, 0.0003, 1.0)), tela(0.09, 421 + i, 0.1, 0.6, lambda u: np.exp(-u / 0.3)) * 0.5).mean(1), e["lado"]), e["t"] - ESC["sueltas"][0]["t"], 0.6 + 0.4 * i / ns)
    t = seg(0.30)
    pega_l(x, barrido(0.30, 700 * 4.5 ** (t / 0.30), 0.6, 441) * (np.sin(np.pi * (t / 0.30) ** 0.8) ** 1.1)[:, None], 0.0, 0.7)
    put(cam_(x, 0.25, pared=True), ESC["sueltas"][0]["t"], -18.5, "medio", "el nudo se suelta: ¡rrris!", fo=0.1)
    LO, LV = ESC["lona"], np.gradient(np.array(CUR["lona"]), ESC["paso"]) * ESC["alto"]                   # metros por segundo que cae la lona
    LV = np.convolve(np.pad(np.maximum(0, LV) * (tk < TB.vuelve), 6, "wrap"), np.hanning(13) / 6, "same")[6:-6]
    v = al(cl(LV / 14) ** 0.7)
    x = color(NF, [(90, -7), (190, 0), (480, -1), (1300, -3), (3600, -6), (9000, -17)], 451, junto=0.45) * ((0.45 + 0.55 * np.abs(np.sin(np.pi * np.cumsum(7 + 9 * v) / SR))) * lento(NF, 12, 452, 0.35) * v)[:, None]
    pista["lona"] += x * dB(-20.5)
    suc.append(["la lona cae: a tramos", round(float(TB.cae8), 4), -21, "lona"])
    for i, (q, g) in enumerate(((LO["marca"], -17.0), (LO["lema"], -22.0), (LO["linea2"], -22.0), (LO["precio"], -20.0), (LO["mes"], -21.0))):      # y cada tramo llega a tope: ¡flop!
        put(cam_(panzada(0.8, 461 + 9 * i) if i in (0, 3) else tiron(0.6, 461 + 9 * i, 1.2), 0.4, pared=True), q, g, "lona", "cada tramo llega a tope: ¡flop!" if i == 0 else None, fo=0.3)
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

    # ============================================================ 10 · ¡MÁNDASELO!: sale como un mensaje; el dron da la vuelta a la lona y sube por la cuerda, que ahora canta hacia arriba; y arriba, otra vez los cordones
    d = 0.55
    t = seg(d)
    u = t / d
    x = barrido(d, 700 * 5 ** (u ** 0.8), 0.6, 521) * (np.sin(np.pi * u ** 0.55) ** 1.4)[:, None] * np.stack([cl(1.2 - 0.6 * u), cl(0.45 + 0.6 * u)], 1)
    f = 520 * 2.4 ** (u ** 0.7)
    x += est(np.sin(PI2 * np.cumsum(f) / SR) + 0.3 * np.sin(PI2 * 2 * np.cumsum(f) / SR)) * (np.sin(np.pi * u ** 0.6) ** 1.6)[:, None] * 0.45
    put(x, T.mandaselo - 0.02, -19.5, "medio", "¡mándaselo!: fiuuu", fo=0.03)
    d = 0.9
    t = seg(d)
    u = t / d
    x = barrido(d, 240 * 4.5 ** (u ** 0.9), 0.8, 531) * (np.sin(np.pi * u ** 0.9) ** 1.2)[:, None]
    put(cam_(x, 0.2), TB.vuelve, -26.5, "medio", "da la vuelta a la lona y sube", fo=0.05)

    # ============================================================ 11 · MEZCLA (en el nivel final)
    pista["valle"] *= dB(2.0 - 3.5 * sig)[:, None]                                                   # la presa: honda con la voz, viva en sus huecos
    z = (ts - TB.clava + T.end / 2) % T.end - T.end / 2                                              # y en cuanto el guante la clava, medio segundo sin nada: hasta el viento se calla
    for k_ in ("valle", "aire", "medio"):
        pista[k_] *= (1 - (0.75 if k_ != "medio" else 0.45) * sm(-0.02, 0.01, z) * (1 - sm(0.22 if k_ != "medio" else 0.05, 0.65 if k_ != "medio" else 0.12, z)))[:, None]
    # los picos secos se redondean solos (saturación suave): igual de fuertes al oído, sin que el limitador hunda lo demás
    for k_, a_ in (("libre", 0.62), ("medio", 0.45), ("lona", 0.40), ("golpes", 0.35)):
        pista[k_] = a_ * np.tanh(pista[k_] / a_)
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]
    bula = np.zeros(nc)                   # los golpes con permiso para pisar la voz un instante
    for q, d_, g in SECOS + [(0.0, 0.07, 11), (TB.tiron, 0.08, 5), (T.sin, 0.05, 6), (TB.cae, 0.22, 4), (TB.clava, 0.16, 11), (TB.clac, 0.10, 9), (T.firme, 0.08, 6), (TB.preg, 0.04, 4), (ESC["sueltas"][0]["t"], 0.15, 5), (VB, 0.05, 4), (VP, 0.05, 8), (VM, 0.05, 5)] + [(q_, 0.04, 4) for q_, _, _ in NOM]:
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
    b8 = next((w["end"] for w in LINES[7]["words"]), T.marca + 0.8)
    k8 = sm(T.marca - 0.06, T.marca + 0.02, ts) * (1 - sm(b8 - 0.10, b8 + 0.15, ts))
    for k_, q in (("medio", -8.0), ("lona", -5.0), ("tono", -5.0), ("libre", -3.0)):
        pista[k_] *= dB(q * k8)[:, None]
    fondo = cede(sum(pista[k_] for k_ in ("golpes", "tono", "valle", "aire")), 10.5, 11.0, "lo seguido")
    med = cede(pista["medio"] + pista["lona"], 8.0, 9.5, "lo que pasa una vez", 1.0)
    lib = cede(pista["libre"], 6.0, 8.0, "lo que manda un instante", 0.8)
    y = cede(fondo + med + lib, 9.5, 12.0, "todo junto", 1.0)
    y *= dB(-5.0 * k8 - 4.0 * sm(T.mandaselo - 0.06, T.mandaselo + 0.02, ts) * (1 - sm(T.quien9 - 0.06, T.quien9 + 0.06, ts)) - 5.0 * sm(T.marca - 0.05, T.marca + 0.01, ts) * (1 - sm(VB - 0.012, VB - 0.002, ts)))[:, None]      # y la «B», limpia, hasta que cae el acorde

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.74 - vp, 0.26), 0.95 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    # el AAC del vídeo se pasa del techo en los golpes más secos: en su primer instante se les deja menos sitio
    tq = np.arange(len(vp)) / 1000
    for q, cae in ((0.0, 1.0), (TB.clava, 1.5), (TB.clac, 1.0), (VB, 2.0), (VP, 1.5), (VM, 1.2)):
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
        for k_, x in dict(fondo=fondo, medio=med, libre=lib, valle=pista["valle"], aire=pista["aire"], lona=pista["lona"]).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
