# Efectos de «¡No te bajes, bombero, que te falta un piso para salvarla!» (ficha de Adrián del MARTES 29, vídeo 2: el anuncio de fin de año).
# El sonido cuenta el mismo chiste que la imagen: los pisos son una ESCALA de cuatro notas, SOL · LA · SI · DO. Al bajar se apagan 3-2-1 (si, la, sol), él los vuelve a encender 1-2-3 (sol, la, si: los mismos tres tonos al revés); con los ✔ suenan por tercera vez, cada una al final de una escalerita de peldaños dorados… y se queda en el SI, que pide a gritos la que falta.
# El 4 en rojo es ese SI con un FA que no casa; cuando ella le agarra, el 4 en verde da el DO: la escala, resuelta. Y al final, con «LE FALTA 1 PISO», otra vez el SI colgando: el vídeo vuelve a empezar.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js y las líneas de cada módulo que hacen falta, y de ahí salen T, S.TB, cada bota en su peldaño, cada pisada, cada clac de la ruleta, cada parada de la lona y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos ni música. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_2027 --sfx  → out/sfx.wav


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
    A, R_, LO, PA, EL = N(ESC["app"]), N(ESC["rot"]), N(ESC["lona"]), N(ESC["pancarta"]), N(ESC["ella"])
    cerca = lambda m, d0=5.0, k=0.7: float(20 * k * np.log10(cl(d0 / max(m, 1.0), 0.25, 1.35)))  # noqa: E731     más lejos, más flojo (dB)
    campana = lambda m, d=1.2, tau=0.4, br=0.5: modos(d, [(hz(m), 1, tau), (hz(m) * 2.0, 0.35, tau * 0.6), (hz(m) * 2.76, 0.28 * br, tau * 0.35), (hz(m) * 5.4, 0.12 * br, tau * 0.15)], int(m * 7), 0.0008, 0.18 * br)  # noqa: E731
    marimba = lambda m, d=0.7, br=0.5: modos(d, [(hz(m), 1, 0.17), (hz(m) * 3.93, 0.30 * br, 0.05), (hz(m) * 9.2, 0.10 * br, 0.018)], int(m * 10), 0.0010, 0.12 * br)  # noqa: E731
    madera = lambda m, d=0.4, seed=1: modos(d, [(hz(m), 1, 0.050), (hz(m) * 2.72, 0.55, 0.028), (hz(m) * 5.1, 0.30, 0.012), (hz(m) * 8.3, 0.12, 0.005)], seed, 0.0004, 0.9)  # noqa: E731     un bloque de madera hueco
    abre = lambda x, p, k=0.6: est(x) @ np.diag([1 - k * max(0.0, float(p)), 1 + k * min(0.0, float(p))])  # noqa: E731     un sonido estéreo, movido a su lado
    luego = lambda x, d: np.concatenate([np.zeros((int(d * SR), 2)), est(x)])  # noqa: E731     el mismo sonido, d segundos después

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

    def bota(seed, f=1.0):                # una bota de intervención en el asfalto: tacón, suela y arenilla
        r = rnd(seed)
        q = r.uniform(0.90, 1.12)
        t = seg(0.30)
        y = modos(0.30, [(196 * q, 0.9, 0.024), (410 * q, 1.0, 0.016), (890 * q, 0.75, 0.009), (1720 * q, 0.45, 0.005), (3100 * q, 0.22, 0.003)], seed, 0.0004, 1.3 * f)
        i = int((0.058 + 0.012 * r.random()) * SR)                                                     # la puntera, un pelo después
        y[i:] += 0.42 * modos(0.30, [(250 * q, 0.8, 0.018), (610 * q, 0.9, 0.010), (1350 * q, 0.5, 0.005)], seed + 1, 0.0012, 0.7)[:-i]
        y = est(y) + color(len(t), [(200, -10), (700, 0), (2600, -2), (7000, -12)], seed + 2, junto=0.7) * (np.exp(-t / 0.012) * cl(t / 0.0005))[:, None] * 0.7
        return y + chasca(0.30, lambda u: np.exp(-u / 0.25), 170, seed + 3, (1800, 7500), (0.0004, 0.0018), 0.3, 0.15)[:len(t)] * 0.20 * cl(t / 0.002)[:, None]

    def peldano(seed, f=1.0):             # la bota en un peldaño de aluminio HUECO: el tubo canta (clinc), la goma lo apaga, y el tramo entero de la escala tiembla un poco
        r = rnd(seed)
        q = r.uniform(0.95, 1.06)
        t = seg(0.55)
        y = modos(0.55, [(512 * q, 0.55, 0.050), (1130 * q, 1.0, 0.085), (1890 * q, 0.95, 0.100), (2760 * q, 0.75, 0.070), (3980 * q, 0.50, 0.045), (5900 * q, 0.22, 0.022)], seed, 0.0003, 0.9 * f)
        y = est(y) + color(len(t), [(110, -8), (230, 0), (520, -2), (1300, -10), (4000, -20)], seed + 1, junto=0.8) * (np.exp(-t / 0.022) * cl(t / 0.0009))[:, None] * 0.9 * f      # la suela
        i = int((0.040 + 0.012 * r.random()) * SR)                                                     # el tacón que encaja, un pelo después
        y[i:] += est(modos(0.55, [(1210 * q, 0.8, 0.045), (2050 * q, 0.7, 0.05), (3300 * q, 0.4, 0.03)], seed + 2, 0.0005, 0.5))[:-i] * 0.30
        temb = modos(0.55, [(238, 1, 0.11), (371, 0.8, 0.09), (694, 0.5, 0.07)], seed + 3, 0.004)      # las barandas
        return y + pan(temb * (0.6 + 0.4 * np.sin(PI2 * 27 * t)), -0.2) * 0.16

    def guante(seed):                     # el guante de cuero que agarra el tubo de la baranda
        t = seg(0.16)
        y = color(len(t), [(200, -7), (520, 0), (1500, -3), (4000, -13)], seed, junto=0.7) * (np.exp(-t / 0.013) * cl(t / 0.0012))[:, None]
        return y + est(modos(0.16, [(820, 0.6, 0.022), (1490, 0.5, 0.018), (2600, 0.3, 0.010)], seed + 1, 0.0006)) * 0.35

    def mosqueton(seed, abre_=True):      # el mosquetón de acero: el gatillo (clic-clac) y su roce en el tubo
        q = rnd(seed).uniform(0.96, 1.05)
        L = [(2140 * q, 0.8, 0.026), (3420 * q, 1.0, 0.032), (5120 * q, 0.7, 0.020), (7600 * q, 0.35, 0.010)]
        y = est(modos(0.30, L, seed, 0.0002, 0.8))
        return suma(y * 0.6, luego(est(modos(0.24, [(f * 0.93, a, u) for f, a, u in L], seed + 1, 0.0002, 1.1)), 0.052)) if abre_ else y

    def arnes(d, seed, n=5):              # el arnés: cinchas que rozan y anillas que tintinean
        r = rnd(seed)
        y = tela(d, seed, 0.35, 0.9, lambda u: np.exp(-u / 0.45) * cl(u / 0.03)) * 0.75
        for i in range(n):
            f = r.uniform(2500, 5200)
            pega_l(y, pan(modos(0.14, [(f, 1, 0.018), (f * 1.53, 0.6, 0.012), (f * 2.2, 0.3, 0.007)], seed + i, 0.0003, 0.3), r.uniform(-0.4, 0.4)), d * r.random() ** 1.6 * 0.7, r.uniform(0.25, 0.8))
        return y

    def cuadro(seed, f=1.0):              # el CLAC de un cuadro eléctrico: el contactor (dos golpes en 14 ms) y la chapa del armario
        L = [(520 * f, 0.8, 0.020), (1240 * f, 1.0, 0.013), (2350 * f, 0.9, 0.009), (3900 * f, 0.6, 0.006), (6400 * f, 0.25, 0.003)]
        y = suma(modos(0.30, L, seed, 0.0002, 1.8), luego(modos(0.28, [(a * 0.9, b, c) for a, b, c in L], seed + 1, 0.0002, 1.3), 0.014) * 0.6)
        return suma(y, modos(0.30, [(178, 1.0, 0.045), (262, 0.8, 0.050), (431, 0.7, 0.040), (706, 0.4, 0.028)], seed + 2, 0.0006) * 0.55)

    NOTA = (0, 67, 69, 71, 72)            # LOS PISOS: 1 sol · 2 la · 3 si · 4 do

    def piso(i, sentido, d=0.42, tau=0.13):   # la voz de un letrero. sentido −1: se apaga (la nota se cae) · 1: se enciende (sube hasta su nota) · 0: sostenida
        t = seg(d)
        s = -7 * cl((t - 0.085) / 0.30) ** 1.4 if sentido < 0 else -5 * (1 - cl(t / 0.045)) ** 2 if sentido > 0 else 0 * t
        ph = PI2 * np.cumsum(float(hz(NOTA[i] + 12)) * 2 ** (s / 12)) / SR
        y = sum(a * np.sin(j * ph + 0.4 * j) * np.exp(-t * (0.75 + 0.25 * j) / tau) for j, a in ((0.5, 0.45), (1, 1.0), (2, 0.55), (3, 0.34), (4, 0.16)))
        return pan(y * cl(t / 0.004) * cl((d - t) / 0.03), 0)

    def pum(d, seed, k=1.0):              # un cañón de confeti: aire comprimido por un tubo de cartón. Seco: ni pólvora ni bomba
        t = seg(d)
        y = color(len(t), [(90, -8), (200, 0), (600, -1), (1700, -3), (4200, -7), (10000, -18)], seed, junto=0.8) * ((np.exp(-t / 0.011) + 0.10 * np.exp(-t / 0.07)) * cl(t / 0.0006))[:, None] * 1.6
        y += est(np.tanh(1.6 * modos(d, [(176, 1.0, 0.040), (521, 0.9, 0.026), (868, 0.6, 0.016), (1215, 0.4, 0.010)], seed + 1, 0.0008))) * 0.9 * k
        return y + color(len(t), [(1200, -12), (3000, -1), (6000, 0), (12000, -8)], seed + 2, junto=0.4) * (np.exp(-t / 0.055) * cl((t - 0.004) / 0.012))[:, None] * 0.34      # el aire que se escapa

    def papelitos(d, seed, ritmo=150):    # los papelitos que revolotean
        x = chasca(d, lambda u: cl(u / 0.10) * (1 - u) ** 1.4, ritmo, seed, (2200, 8500), (0.0007, 0.0040), 0.95, 0.10)
        return x * 0.8 + color(len(x), [(1500, -16), (3500, -2), (6500, 0), (11000, -10)], seed + 1, junto=0.1) * (lento(len(x), 14, seed + 2, 0.8) * np.linspace(1, 0, len(x)) ** 1.6 * cl(np.arange(len(x)) / SR / 0.08))[:, None] * 0.35

    def casco_(seed):                     # la palmada en el casco: cáscara hueca y guante
        t = seg(0.35)
        y = modos(0.35, [(392, 0.7, 0.040), (742, 1.0, 0.034), (1290, 0.9, 0.022), (2080, 0.7, 0.013), (3350, 0.4, 0.007)], seed, 0.0004, 1.2)
        return est(y) + color(len(t), [(300, -8), (900, 0), (2400, -2), (6000, -11)], seed + 1, junto=0.7) * (np.exp(-t / 0.010) * cl(t / 0.0005))[:, None] * 1.2

    # ============================================================ 1 · EL PATIO A ÚLTIMA HORA (todo periódico con el vídeo). Lo que manda es la ALTURA del dron: arriba, viento y vencejos; abajo, el patio
    alto = sm(1.6, 13.5, cam[:, 1])
    aire = color(NF, [(60, -20), (140, -7), (300, 0), (600, -1), (1200, -6), (2600, -14), (6000, -26)], 21, junto=0.25) * lento(NF, 0.5, 22, 0.35)[:, None]
    pista["patio"] += aire * al(dB(-39.0 + 3.0 * alto))[:, None]
    # el viento de arriba, en la celosía de la escala: a rachas, y con la voz que cambia
    rac = lento(NF, 0.7, 25, 0.55)
    x = barrido(T.end, 620 * 2 ** cl(lento(NF, 0.45, 26, 0.5, False), -1.1, 1.3), 0.55, 27) * rac[:, None] + 0.35 * barrido(T.end, 1900 * 2 ** cl(lento(NF, 0.6, 28, 0.3, False), -0.7, 0.7), 0.35, 29) * (rac ** 1.6)[:, None]
    pista["patio"] += x * al(dB(-34.5) * alto ** 1.5 + dB(-56))[:, None]
    hojas = color(NF, [(900, -30), (2000, -8), (3800, 0), (6500, -3), (10000, -12), (16000, -28)], 23, junto=0.1) * lento(NF, 0.5, 24, 0.7)[:, None]
    pista["patio"] += hojas * al(dB(-44.5 + 0.5 * alto))[:, None]
    # PÁJAROS lejanos: gorriones que riñen (abajo), un mirlo que canta en los silencios de la voz y vencejos (arriba)
    paj = np.zeros((NF, 2))
    huecos = [(LINES[i]["end"], (LINES[i + 1]["start"] if i + 1 < len(LINES) else T.end)) for i in range(len(LINES))]
    r = rnd(33)

    def pio(f, d, g, sube_=0.25, trino=0):
        t = seg(d)
        u = t / d
        fr = f * (1 + sube_ * np.sin(np.pi * u) - 0.12 * u + trino * 0.10 * np.sin(PI2 * 38 * t))
        return (np.sin(PI2 * np.cumsum(fr) / SR) + 0.18 * np.sin(PI2 * 2 * np.cumsum(fr) / SR)) * np.sin(np.pi * u ** 0.6) ** 1.3 * g
    q = 0.45
    while q < T.end - 0.2:
        p, f, g = r.uniform(-0.95, 0.95), r.uniform(3300, 4700), r.uniform(0.25, 0.7)
        for j in range(r.integers(1, 4)):
            pega(paj, pan(pio(f * r.uniform(0.94, 1.06), r.uniform(0.045, 0.085), g, r.uniform(0.1, 0.35)), p), q + j * r.uniform(0.11, 0.17))
        q += r.uniform(0.6, 1.6)
    for j, (a, b) in enumerate(huecos):
        q, p = a + 0.05, (-0.7, 0.8)[j % 2]
        for f, d in ((2300, 0.11), (2050, 0.12), (2700, 0.09), (2480, 0.12))[j % 2:j % 2 + (2 if b - a < 0.6 else 4)]:
            pega(paj, pan(pio(f * r.uniform(0.95, 1.05), d, 0.95, r.uniform(-0.15, 0.2), j % 3 == 1), p), q)
            q += d + 0.035
    paj = sf.irfft(sf.rfft(paj, axis=0) * sf.rfft(IR(0.6, 1.0, 1.0, 45)[:NF], NF, axis=0), NF, axis=0)
    ven = np.zeros((NF, 2))
    for j in range(int(T.end * 0.9)):      # un chillido fino que pasa
        d, q, p = r.uniform(0.35, 0.7), r.uniform(0, T.end), r.uniform(-0.8, 0.8)
        t = seg(d)
        x = np.sin(PI2 * np.cumsum(5200 * (1 - 0.10 * t / d) * (1 + 0.035 * np.sign(np.sin(PI2 * 46 * t)))) / SR) * (0.55 + 0.45 * np.sin(PI2 * 46 * t)) * np.sin(np.pi * t / d) ** 2
        pega(ven, pan(x, np.linspace(p, -p, len(t))), q, r.uniform(0.3, 1))
    pista["patio"] += paj / (np.abs(paj).max() + 1e-9) * al(dB(-23.0 - 5.0 * alto))[:, None] + filtra(ven, None, 6500, 1) / (np.abs(ven).max() + 1e-9) * al(dB(-28) * alto)[:, None]
    junto = sm(1.6, 0.5, np.array(MET["movil"]))                                                       # pegados al móvil, el patio se queda un poco más lejos
    pista["patio"] *= al(1 - 0.35 * junto)[:, None]
    # el aire que barre: la velocidad del dron de verdad (él no suena). Entero cuando se deja caer por la fachada, cuando sube y cuando vuelve a la ventana; en lo demás, a medias
    vel = np.linalg.norm(np.gradient(cam, ESC["paso"], axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 16, "wrap"), np.hanning(33) / 16, "same")[16:-16]
    k = cl(vel / 11) ** 0.8
    tramo = lambda a, b, c, d: sm(a, b, tk) * (1 - sm(c, d, tk))  # noqa: E731
    fuerte = np.maximum.reduce([tramo(T.llega, T.llega + 0.4, TB.apaga[1], TB.apaga[1] + 0.6), tramo(TB.sube, TB.sube + 0.2, TB.agarra - 0.3, TB.agarra), 0.7 * tramo(TB.casa, TB.casa + 0.2, R_.llega, T.end)])
    baja_ = np.gradient(cam[:, 1], ESC["paso"])                                                        # cayendo, el aire se oscurece; subiendo, se abre
    x = barrido(T.end, al(320 * 2 ** (2.2 * k + 0.05 * cl(np.convolve(np.pad(baja_, 16, "wrap"), np.hanning(33) / 16, "same")[16:-16], -10, 10))), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None]
    pista["aire"] += x * al(dB(-48 + 18 * k + 6 * fuerte) * sm(0.05, 0.22, k))[:, None]
    suc.append(["el patio: aire, viento en la escala (más, cuanto más alto), gorriones, un mirlo, vencejos", 0.0, -36, "patio"])

    # ============================================================ 2 · ¡NO TE BAJES!: clinc, clinc, clinc… peldaño a peldaño, y ella
    for i, e in enumerate(ESC["baja"]):    # cada bota en su peldaño; en el primero, más: es lo primero que pasa en el vídeo
        x = suma(peldano(61 + 5 * i, 1.0), arnes(0.30, 300 + 9 * i, 3 if e["deprisa"] else 5) * 0.16)
        put(campo(abre(x, e["lado"]), 1, 0.12), e["t"], (-15.5 if i == 0 else -18.0) + cerca(e["m"], 6.5), "libre", "clinc: la bota, en el peldaño de abajo" if i == 0 else None, corta=0.55, fo=0.2)
    for i, e in enumerate(ESC["saca"]):    # la goma que se despega del peldaño de arriba, y la ropa
        put(pan(suma(modos(0.10, [(1420, 1, 0.012), (2350, 0.6, 0.008)], 120 + i, 0.001, 0.8) * 0.5, tela(0.26, 125 + i, 0.4, 0.8) * 0.8), e["lado"]), e["t"], -26.5 + cerca(e["m"], 6.5), "medio", "despega la bota" if i == 0 else None)
    for i, e in enumerate(ESC["manos"]):   # las manos por la baranda; con la derecha viaja el mosquetón
        put(campo(pan(guante(140 + 2 * i), e["lado"]), 1, 0.1), e["t"], -25.5 + cerca(e["m"], 6.5), "golpes", "el guante, en la baranda" if i == 0 else None)
        if e["mosqueton"]:
            put(campo(pan(mosqueton(160 + 2 * i), e["lado"]), 1, 0.15), e["t"] - 0.05, -23.0 + cerca(e["m"], 6.5), "medio", "el mosquetón, con la mano" if i == 0 else None, fo=0.1)
    for i, e in enumerate(EL.manotazos):   # ella: la mano que se cierra en el aire (guante contra guante) y la manga que tira
        x = suma(tela(0.26, 180 + i, 0.2, 1.1, lambda u: np.exp(-u / 0.30) * cl(u / 0.10)), luego(color(int(0.08 * SR), [(300, -6), (900, 0), (2600, -3), (6000, -12)], 185 + i, junto=0.7) * np.exp(-seg(0.08) / 0.012)[:, None] * 1.5, 0.07))
        put(pan(x, e["lado"]), e["t"] - 0.09, -23.5 - 0.5 * i, "medio", "ella: la mano se le cierra en el aire" if i == 0 else None)
    put(campo(suma(globito(420) * 0.7, est(madera(71, 0.2, 191)) * 0.6), 1, 0.1), TB.hueco, -23.0, "tono", "LE FALTA 1 PISO: el rótulo pega un bote")
    for e, n_ in ((EL.senala, "ella señala el 4: la manga"), (EL.pecho, "y a mí, ¿qué?: el guante en el peto"), (EL.abre, "abre los brazos")):
        put(pan(suma(tela(0.30, 195, 0.3, 1.0, lambda u: np.exp(-u / 0.4)), luego(color(int(0.09 * SR), [(140, -3), (320, 0), (900, -6), (3000, -14)], 196, junto=0.8) * np.exp(-seg(0.09) / 0.016)[:, None], 0.02)), e["lado"]), e["t"] - 0.03, -25.5, "medio", n_)
    p = LADO["novato"]
    for j in range(2):                     # «adiós, adiós»: la manga
        put(pan(tela(0.22, 200 + j, 0.1, 0.7), en(p, TB.adios + 0.2 * j)), TB.adios + 0.04 + j / 2.6, -27.0, "medio", "él dice adiós con la mano" if j == 0 else None)
    # ella, rendida: la palma del guante en el alféizar de hormigón
    palma = lambda s: suma(color(int(0.25 * SR), [(110, -5), (260, 0), (700, -1), (2000, -4), (6000, -13)], s, junto=0.7) * (np.exp(-seg(0.25) / 0.014) * cl(seg(0.25) / 0.0006))[:, None] * 1.4, est(modos(0.25, [(310, 0.7, 0.022), (690, 0.6, 0.013)], s + 1, 0.0006)) * 0.6, tela(0.25, s + 2, 0.3, 0.8, lambda u: np.exp(-u / 0.35)) * 0.4)  # noqa: E731
    put(campo(pan(palma(205), EL.alfeizar["lado"]), 1, 0.3), EL.alfeizar["t"], -20.0, "libre", "ella: palmada en el alféizar", fo=0.1)

    # ============================================================ 3 · 2027: el cañón de confeti y la cuenta atrás, 3 · 2 · 1
    letra = lambda s, m, k=0.8: suma(np.tanh(0.8 * zas(0.5, s, 90, 0.08, 0.7)), marimba(m, 0.5, 1.0) * k, marimba(m + 7, 0.5, 1.0) * 0.6 * k, marimba(m + 12, 0.5, 1.0) * 0.5 * k)  # noqa: E731     letras grandes que se plantan
    e = ESC["canon"]
    put(campo(abre(pum(0.5, 211), 0.7 * e["lado"]), 1, 0.45), e["t"], -15.5, "libre", "el cañón de confeti: pum", corta=0.5, fo=0.2)
    x = papelitos(2.2, 214)
    put(x, e["t"] + 0.05, -26.0, "medio", "los papelitos suben y revolotean", fo=0.6)
    e, x = ESC["canon2"], pum(0.5, 211)    # el segundo disparo, sin ninguna gana: el mismo pum, más lento, y el aire que se le escapa
    x = np.stack([np.interp(np.arange(int(len(x) * 1.28)) / 1.28, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    x = suma(x, luego(barrido(0.42, 2300 * 0.32 ** (seg(0.42) / 0.42), 0.6, 217) * (np.exp(-seg(0.42) / 0.16) * cl(seg(0.42) / 0.03) * (1 + 0.5 * np.sin(PI2 * 31 * seg(0.42))))[:, None] * 0.55, 0.03))
    put(campo(abre(x, 0.7 * e["lado"]), 1, 0.45), e["t"], -22.0, "libre", "el cañón, otra vez y flojo: puf", corta=0.6, fo=0.25)
    put(papelitos(0.8, 218, 40), e["t"] + 0.08, -33.0, "medio", fo=0.4)
    for i in (3, 2, 1):                    # se apagan: clac… y la nota se cae
        e = ESC["letreros"][i - 1]["apaga"]
        put(campo(abre(suma(cuadro(220 + 4 * i, 1.0 - 0.04 * (3 - i)) * 0.95, piso(i, -1, 0.42, 0.15) * 0.85), e["lado"]), 1, 0.3), e["t"], -15.0, "libre", f"se apaga el {i}: clac y el tono que se cae", corta=0.55, fo=0.15)

    # ============================================================ 4 · ¡PLANTA CERO!
    d = TB.aterriza - ESC["salta"]         # cae: aire y ropa que se abre, cada vez más cerca. Sin silbidos
    t = seg(d)
    u = t / d
    x = barrido(d, 260 * 3.2 ** u, 0.8, 231) * (u ** 1.7)[:, None] + color(len(t), [(200, -8), (600, 0), (1800, -3), (5000, -11)], 232, junto=0.3) * ((0.35 + 0.65 * np.abs(np.sin(np.pi * np.cumsum(11 + 13 * u) / SR)) ** 2) * u ** 1.2)[:, None] * 0.75
    put(abre(x * cl((d - t) / 0.012)[:, None], lado("novato", TB.aterriza - 0.1)), ESC["salta"], -20.5, "medio", "cae: el aire y la chaqueta", fo=0.012)
    x = suma(np.tanh(0.8 * zas(0.6, 235, 78, 0.10, 0.6)), bota(236, 1.6) * 1.5, luego(bota(240, 1.4) * 1.2, 0.013), luego(arnes(0.5, 244, 9) * 0.55, 0.02), tela(0.40, 246, 0.5, 1.0, lambda u: np.exp(-u / 0.28)) * 0.7)
    put(campo(abre(x, 0.6 * lado("cero", TB.aterriza)), 1, 0.35), TB.aterriza, -13.5, "libre", "¡PLANTA CERO!: las dos botas, a la vez, en el 0", corta=0.8, fo=0.35)
    put(campo(suma(campana(77, 1.0, 0.30, 0.7), est(madera(65, 0.2, 251)) * 0.5), 1, 0.15), TB.planta0, -20.5, "tono", "PLANTA 0: el timbre de un ascensor, sordo", fo=0.4)
    for i, e in enumerate(ESC["sacude"]):  # se sacude las manos: guante con guante
        x = color(int(0.16 * SR), [(260, -8), (800, 0), (2300, -1), (5500, -8), (11000, -20)], 255 + i, junto=0.6)
        t = seg(0.16)[:len(x)]
        put(campo(pan((x * (0.45 * np.exp(-t / 0.045) + np.exp(-t / 0.010))[:, None] * cl(t / 0.001)[:, None]).mean(1), 0.6 * e["lado"] - 0.12 * (-1) ** i), 1, 0.2), e["t"], -22.0 - 0.6 * i, "medio", "se sacude las manos: hecho" if i == 0 else None)

    # ============================================================ 5 · SUS OBJETIVOS: los mismos tres tonos, al revés
    for i, e in enumerate(ESC["pieCero"]):
        put(campo(pan(bota(261 + 4 * i, 0.7).mean(1), 0.6 * e["lado"]), 1, 0.2), e["t"], -27.0, "golpes", "gira los pies" if i == 0 else None)
    put(pan(tela(0.30, 280, 0.2, 1.0, lambda u: np.exp(-((u - 0.45) / 0.22) ** 2)), 0.6 * ESC["senala"]["lado"]), ESC["senala"]["t"] - 0.14, -25.0, "medio", "señala la torre")
    for i in (1, 2, 3):                    # se encienden: clac, dos chispazos del tubo y la nota que sube
        e = ESC["letreros"][i - 1]["enciende"]
        x = suma(cuadro(290 + 4 * i, 1.10) * 0.8, luego(modos(0.08, [(3900, 1, 0.004), (6100, 0.6, 0.003)], 305 + i, 0.0002, 1.0) * 0.4, 0.045), luego(modos(0.08, [(4300, 1, 0.004), (6600, 0.6, 0.003)], 309 + i, 0.0002, 1.0) * 0.3, 0.072), luego(piso(i, 1, 0.50, 0.19), 0.006))
        put(campo(abre(x, e["lado"]), 1, 0.3), e["t"], -15.0, "libre", f"se enciende el {i}: clac y el mismo tono, hacia arriba", corta=0.62, fo=0.2)

    # ============================================================ 6 · ¡AJÁ!: con cada ✔, una escalerita de peldaños dorados que sube y cae en su nota: SOL, LA, SI… y ahí se queda. Falta una
    visto = lambda m, s: suma(campana(m, 0.8, 0.20, 0.9), est(madera(m - 12, 0.2, s)) * 0.6, luego(campana(m + 12, 0.6, 0.12, 0.5) * 0.45, 0.045))  # noqa: E731
    tubo = lambda m, s: modos(0.30, [(hz(m), 1, 0.060), (hz(m) * 2.32, 0.75, 0.045), (hz(m) * 4.1, 0.40, 0.025), (hz(m) * 6.3, 0.18, 0.012)], s, 0.0004, 0.45)  # noqa: E731     un peldaño que se enciende: tubo de metal, afinado

    def escalerita(L, m, lu, nombre, seed):   # L: [(instante, lado)…], cada peldaño un poco más arriba y más fuerte; acaba justo debajo de la nota m
        a = L[0][0]
        x = np.zeros((int((L[-1][0] - a + 0.4) * SR), 2))
        for j, (q, p) in enumerate(L):
            pega_l(x, pan(tubo(m + 12 - (7, 5, 4, 2, 1)[j + 5 - len(L)], seed + j), p), q - a, 0.55 + 0.45 * j / len(L))
        put(campo(x, 1, 0.25), a, lu, "libre", nombre, fo=0.2)
    for i in (1, 2, 3):
        e = ESC["letreros"][i - 1]["check"]
        escalerita([(q["t"], 0.8 * q["lado"]) for q in ESC["oro"][i - 1][:-1]], NOTA[i] + 12, -20.5 + 0.7 * i, f"los peldaños del {i}, en dorado: suben", 311 + 7 * i)
        put(campo(suma(pan(visto(NOTA[i] + 12, 320 + i), 0.8 * e["lado"]), pan(tubo(NOTA[i] + 24, 317 + i), 0.8 * ESC["oro"][i - 1][-1]["lado"]) * 0.5), 1, 0.25), e["t"], -15.0, "libre", f"✔ en el {i} y su fantasma: " + ("", "sol", "la", "si")[i], corta=0.6, fo=0.25)
    # el acorde del tercero es el que pide el DO (sol con séptima): no se resuelve hasta que el 4 se pone verde
    x = acorde(((55, 0.35), (62, 0.45), (65, 0.5), (71, 0.8), (77, 0.6), (83, 0.6)), 1.4, 0.42, 0.9, 0.045, 331, 0.8, 6) * 0.8
    put(campo(abre(x, 0.7 * ESC["fantasmas"][2]["lado"]), 1, 0.4), TB.fantasma, -20.5, "tono", "los tres, en dorado: el acorde que se queda pidiendo el cuarto", fo=0.6)
    redondo = lambda f: round(f * T.end) / T.end  # noqa: E731     un número entero de vueltas en todo el vídeo
    for i, m in ((1, 79), (2, 81), (3, 83)):   # mientras están, brillan: cada uno con su nota
        f = redondo(float(hz(m)))
        x = np.stack([sum(np.sin(PI2 * redondo(f * k_) * ts + i + c + k_) * (0.6 + 0.4 * np.sin(PI2 * redondo(3 + i) * ts + 2 * c)) / k_ for k_ in (1, 2)) for c in (0, 1)], 1)
        pista["tono"] += x * al(CUR[f"fan{i}"])[:, None] * dB(-47)
    d = TB.casco - TB.check[3]             # y el SI, colgado en el aire… hasta la palmada en el casco
    t = seg(d)
    x = sum(a_ * np.sin(PI2 * float(hz(83 + k_)) * t + 0.012 * 60 * np.sin(PI2 * 5.2 * t) * cl(t / 0.5) + k_) for k_, a_ in ((0, 1), (12, 0.5), (19, 0.22), (24, 0.12))) * cl((t - 0.10) / 0.25) * (0.75 + 0.25 * t / d) * cl((d - t) / 0.006)
    put(campo(pan(x, 0.6 * ESC["fantasmas"][2]["lado"]), 1, 0.3), TB.check[3], -31.0, "tono", "el SI se queda colgado", fo=0.006)
    put(campo(suma(marimba(79, 0.4, 0.8) * 0.7, marimba(83, 0.4, 0.8), est(globito(520)) * 0.4), 1, 0.1), R_.subidos, -21.5, "tono", "YA SUBIDOS: otra vez el si")
    for i, e in enumerate(ESC["claro"]):   # los cinco abren los brazos: «¡claro!»
        put(pan(tiron(0.30, 340 + 3 * i, 0.4).mean(1) * 0.6 + tela(0.30, 356 + i, 0.3, 1.0, lambda u: np.exp(-u / 0.35)).mean(1), e["lado"]), e["t"], -25.0 + cerca(e["m"]), "medio", "los cinco: «¡claro!» (ropa)" if i == 0 else None)
    e = ESC["casco"]
    put(campo(abre(np.tanh(casco_(365)), 0.7 * e["lado"]), 1, 0.25), e["t"], -15.5, "libre", "¡ay!: la palmada en el casco", corta=0.5, fo=0.2)

    # ============================================================ 7 · TÚ TAMPOCO: nos señala, viene andando y el móvil se enciende
    put(campo(abre(tiron(0.40, 371, 0.6), ESC["tu"]["lado"]), 1, 0.2), ESC["tu"]["t"], -19.0, "libre", "nos señala: latigazo de manga", corta=0.4, fo=0.2)

    def pasos(L, lu, nombre, pi="golpes", ropa=0.0, seed=300):
        for i, e in enumerate(L):
            x = suma(bota(seed + 4 * i, e["f"]), tela(0.22, seed + 150 + i, 0.5, 1.0, lambda u: np.exp(-u / 0.4)) * ropa)
            put(campo(abre(x, 0.8 * e["lado"]), 1, 0.2), e["t"], lu + cerca(e["m"]) + 20 * np.log10(e["f"]), pi, nombre if i == 0 else None)
    pasos(ESC["anda"], -22.5, "sale del 0 y viene hacia el arcón", "medio", 0.30, 380)
    # por el suelo quedan papelitos: crujen al pisarlos
    for i, e in enumerate(ESC["anda"][:3]):
        put(chasca(0.16, lambda u: 1 - u, 160, 410 + i, (2600, 8000), (0.0005, 0.002), 0.3, 0.1), e["t"], -31, "golpes")
    put(campo(letra(415, 67, 0.7), 1, 0.2), TB.mejor, -21.5, "libre", "NO SOLO MÁS:", corta=0.4, fo=0.2)
    put(campo(letra(418, 71), 1, 0.25), R_.mejor2, -18.5, "libre", "MEJOR", corta=0.5, fo=0.25)
    x = suma(acorde(((55, 0.4), (62, 0.5), (67, 0.7), (74, 0.6), (79, 0.5)), 1.0, 0.32, 0.8, 0.025, 421, 0.8, 5) * 0.8, campana(86, 1.0, 0.28, 0.4), luego(pan(campana(91, 0.9, 0.32, 0.4), 0.2) * 0.9, 0.10))
    put(campo(x, 1, 0.1, rebote=0.6), A.enciende, -19.5, "tono", "el móvil se enciende", fo=0.4)
    put(modos(0.10, [(1650, 1, 0.006), (3100, 0.6, 0.004)], 425, 0.0002, 0.6), A.enciende - 0.012, -27, "golpes")

    # ============================================================ 8 · LA APP: toques, pantallas que se deslizan, botas en las cajas
    dedo = lambda s: suma(est(modos(0.10, [(1180, 1, 0.009), (2450, 0.7, 0.006), (4200, 0.35, 0.003), (420, 0.7, 0.012)], s, 0.0002, 0.7)), est(globito(520, 0.10)) * 0.35)  # noqa: E731
    caja = lambda s, q: suma(est(modos(0.5, [(158 * q, 1, 0.065), (287 * q, 1.0, 0.050), (468 * q, 0.8, 0.032), (802 * q, 0.55, 0.018), (1490 * q, 0.35, 0.008), (2700 * q, 0.2, 0.004)], s, 0.0004, 1.2)), bota(s + 1) * 0.5)  # noqa: E731     una bota en una caja de plástico hueca
    for k_, q, lu, nom in (("cajaN", 1.0, -19.5, "su bota, en la caja"), ("cajaR", 0.84, -16.5, "la del rival, en la de enfrente: 1 contra 1")):
        e = ESC[k_]
        put(campo(abre(caja(431 if q == 1 else 435, q), 0.9 * e["lado"], 0.55), 1, 0.2), e["t"], lu, "libre", nom, fo=0.2)
    pasos([e for e in ESC["compas"] if e["i"] == 0], -25.0, "llega el rival", "golpes", 0.15, 440)
    pasos([e for e in ESC["compas"] if e["i"]], -26.0, "llegan los otros cuatro", "golpes", 0.1, 470)
    put(dedo(531), A.empezar, -20.5, "libre", "toca EMPEZAR")
    put(suma(campana(74, 0.4, 0.09, 0.4), luego(campana(79, 0.4, 0.12, 0.4), 0.06)), A.empezar + 0.03, -24.5, "tono")
    for i, q in enumerate(A.pantallas):    # la nueva empuja a la anterior: entra por la derecha
        d = 0.30
        t = seg(d)
        x = barrido(d, 700 * 3.4 ** sm(0, 1, t / d), 0.65, 535 + i, 1) * np.sin(np.pi * t / d) ** 1.6
        put(pan(x, np.linspace(0.55, -0.25, len(x))), q, -25.0, "medio", "las pantallas se deslizan" if i == 0 else None, fo=0.03)
    for i, q in enumerate(A.placas):       # SOLO · 1 CONTRA 1 · 1 CONTRA 5: la placa gira como una tarjeta y encaja
        x = suma(barrido(0.13, 1500 * 2.6 ** (seg(0.13) / 0.13), 0.5, 555 + i) * (np.sin(np.pi * seg(0.13) / 0.13) ** 1.5)[:, None] * 0.35, luego(est(modos(0.10, [(1650, 1, 0.007), (2900, 0.6, 0.004), (900, 0.7, 0.010)], 558 + i, 0.0002, 0.8)) * 0.8, 0.10), luego(marimba((67, 71, 74)[i], 0.35, 0.9), 0.10))
        put(campo(x, 1, 0.08), q, -24.0, "tono", ("placa: SOLO", "placa: 1 CONTRA 1", "placa: 1 CONTRA 5")[i], fo=0.1)
    put(dedo(541), A.tSolo, -22.0, "libre", "modo estudio: toca")
    put(suma(campana(79, 0.7, 0.16, 0.6), luego(campana(86, 0.6, 0.20, 0.6), 0.07)), A.bSolo, -20.5, "tono", "¡correcto! (estudio)", fo=0.3)
    nc_ = len(A.clacs)
    for i, q in enumerate(A.clacs):
        put(pan(modos(0.05, [(1500, 1, 0.006), (2750, 0.7, 0.004), (760, 0.7, 0.008), (4600, 0.3, 0.002)], 545, 0.0002, 0.6), 0.05), q, -31.5 + 7.0 * (i / nc_) ** 2, "golpes", "la ruleta frena, clac a clac" if i == 0 else None)
    put(suma(est(modos(0.3, [(620, 1, 0.03), (1180, 0.8, 0.02), (2300, 0.5, 0.01)], 547, 0.0003, 1.0)), campana(79, 0.9, 0.18, 0.6), campana(91, 0.8, 0.12, 0.4) * 0.5), A.para, -21.5, "tono", "la ruleta se para: ¡tin!", fo=0.3)
    for i, (q, m) in enumerate(zip(A.jugadores, (62, 67, 69, 71, 74))):                               # entran uno a uno, subiendo
        put(campo(suma(marimba(m + 12, 0.4, 0.9), marimba(m + 24, 0.4, 0.6) * 0.4, est(globito(hz(m) * 0.9)) * 0.5), 1, 0.08), q, (-23.5 if i == 0 else -21.5 + 0.4 * i), "tono", ("entra el rival", "entran los otros: suben de uno en uno", None, None, None)[i])
    x = suma(np.tanh(0.8 * zas(0.8, 551, 82, 0.10, 0.9)), acorde(((43, 0.7), (55, 0.7), (62, 0.8), (67, 0.9), (71, 0.6), (74, 0.8), (79, 0.7)), 0.8, 0.20, 1.3, 0.003, 552) * 0.7, est(chapon(67, 0.8, 553, 0.8, 0.3)) * 0.4)
    put(campo(x, 1, 0.25), TB.cinco, -16.0, "libre", "¡contra cinco más!: el golpe de los seis", corta=0.8, fo=0.35)
    # … y falla
    put(dedo(561), TB.toque, -19.5, "libre", "toca la C, sin pensar")
    put(campo(suma(meec((233, 233), 0.12, 565, 1.2), luego(meec((175, 165, 123), 0.34, 566, 1.2), 0.15), np.tanh(zas(0.35, 567, 88, 0.08, 0.3)) * 0.4), 1, 0.12), TB.mal, -15.0, "libre", "✗: FALLAS AQUÍ", corta=0.5, fo=0.12)
    put(campo(suma(marimba(79, 0.5, 0.9), luego(campana(86, 0.7, 0.20, 0.6), 0.07), est(madera(67, 0.3, 571)) * 0.5), 1, 0.12), TB.buena, -19.0, "tono", "la buena, en verde", fo=0.3)
    put(pan(tela(0.30, 573, 0.3), -0.4), TB.buena + 0.16, -27.0, "medio", "«¡ah, claro!»")

    # ============================================================ 9 · ESE ES EL PISO QUE TE FALTA: el dron sube por la fachada y la escala vuelve a sonar, 1 · 2 · 3…
    for i in (1, 2, 3):
        e = ESC["letreros"][i - 1]["pasa"]
        put(campo(pan(suma(campana(NOTA[i] + 12, 0.7, 0.20, 0.7), piso(i, 0, 0.35, 0.12) * 0.55), 0.8 * e["lado"]), 1, 0.25), e["t"], -21.0 + 0.7 * i, "libre", f"pasa el {i} ✔", corta=0.5, fo=0.2)
    e, d = ESC["rojo4"], 0.40              # el 4, en ROJO: el si que se queda colgado, con un fa que no casa, y el cuadro que zumba
    t = seg(d)
    y4 = sum(np.tanh(2.2 * np.sin(PI2 * float(hz(m)) * t + i)) * a for i, (m, a) in enumerate(((71, 0.7), (77, 0.7), (65, 0.4)))) * np.exp(-t / 0.13) * (0.6 + 0.4 * np.sign(np.sin(PI2 * 25 * t))) * cl(t / 0.003)
    put(campo(abre(suma(cuadro(581, 0.92) * 0.9, filtra(y4, 300, 3600, 1) * 0.8), e["lado"]), 1, 0.25), e["t"], -17.0, "libre", "el 4, en ROJO: la nota que no casa", corta=0.45, fo=0.12)
    put(campo(suma(est(madera(59, 0.25, 585)) * 0.7, marimba(65, 0.35, 0.9) * 0.6, marimba(71, 0.35, 0.9)), 1, 0.12), R_.tusFallos, -22.0, "libre", "TUS FALLOS", corta=0.35, fo=0.12)
    for i, e in enumerate(ESC["sube"]):    # y él llega: los dos últimos peldaños
        put(campo(abre(suma(peldano(591 + 5 * i, 1.1), arnes(0.3, 601 + 9 * i, 4) * 0.2), e["lado"]), 1, 0.12), e["t"], -18.0 + cerca(e["m"], 6.5), "libre", "él sube: clinc, clinc" if i == 0 else None, corta=0.5, fo=0.2)
    e = ESC["gancho"]
    put(campo(pan(mosqueton(621), e["lado"]), 1, 0.15), e["t"], -25.5, "medio", "el mosquetón, arriba")
    # ¡TE TENGO!: guante con manga, el tirón… y el DO que faltaba
    p = lado("agarre", TB.agarra)
    x = suma(color(int(0.4 * SR), [(120, -5), (280, 0), (800, 0), (2300, -3), (6000, -11)], 625, junto=0.7) * (np.exp(-seg(0.4) / 0.016) * cl(seg(0.4) / 0.0006))[:, None] * 1.7, np.tanh(zas(0.3, 626, 120, 0.05, 0.4)) * 0.45, luego(arnes(0.38, 628, 7) * 0.65, 0.03), tela(0.35, 638, 0.4, 1.0, lambda u: np.exp(-u / 0.30)) * 0.7)
    put(campo(abre(x, p), 1, 0.15), TB.agarra, -18.0, "libre", "¡TE TENGO!: guante con manga", corta=0.4, fo=0.2)
    e, d = ESC["verde4"], 1.7
    escalerita([(e["t"] - q, 0.5 * lado("agarre", e["t"])) for q in (0.27, 0.215, 0.16, 0.105, 0.05)], NOTA[4] + 12, -24.5, "la escalerita, la cuarta vez: ahora sí llega", 635)
    x = suma(cuadro(641, 1.15) * 0.7, luego(piso(4, 1, 0.7, 0.26) * 1.25, 0.004), acorde(((48, 0.5), (55, 0.45), (60, 0.6), (64, 0.55), (67, 0.6), (72, 0.8), (76, 0.5), (84, 0.45)), d, 0.42, 1.2, 0.006, 643, 0.8, 8) * 0.55)
    for i, (m, g) in enumerate(((84, 1.7), (88, 0.40), (91, 0.35), (96, 0.9))):
        pega_l(x, pan(campana(m, 1.4, 0.38, 0.8), (-1) ** i * 0.15 * i), 0.018 * i, g * 0.8)
    pega_l(x, visto(96, 646) * 0.7, ESC["check4"]["t"] - e["t"], 1.0)
    pega_l(x, brillo(0.5, 648, 14), 0.16, 0.20)
    put(campo(abre(x, 0.6 * e["lado"]), 1, 0.35), e["t"], -12.5, "libre", "el 4, en VERDE: el cuarto tono, el que faltaba", corta=1.3, fo=0.8)
    # LA PANCARTA: el cordón, la tela que se desenrolla y el tablón que da en la pared
    put(campo(pan(suma(modos(0.12, [(980, 1, 0.012), (1900, 0.8, 0.009), (3300, 0.5, 0.005)], 651, 0.0003, 1.2), tela(0.18, 652, 0.1) * 0.5), EL.cordon["lado"]), 1, 0.2), EL.cordon["t"], -21.0, "libre", "ella tira del cordón")
    d = PA.llega - PA.cae
    t = seg(d)
    u = t / d
    x = color(len(t), [(150, -5), (380, 0), (1100, -1), (3000, -5), (8000, -15)], 655, junto=0.4) * ((0.4 + 0.6 * np.abs(np.sin(np.pi * np.cumsum(8 + 26 * u) / SR)) ** 2) * u ** 0.8)[:, None]
    p = 0.8 * lado("pancarta", PA.llega)
    put(abre(x, p), PA.cae, -20.0, "medio", "cae la pancarta: la tela se desenrolla", fo=0.008)
    tablon = lambda s, g=1.0: suma(est(modos(0.4, [(172, 1.0, 0.050), (318, 1.0, 0.040), (655, 0.7, 0.022), (1240, 0.5, 0.011), (2400, 0.3, 0.005)], s, 0.0005, 1.2)), color(int(0.4 * SR), [(100, -4), (240, 0), (700, -4), (2500, -11)], s + 1, junto=0.7) * (np.exp(-seg(0.4) / 0.020) * cl(seg(0.4) / 0.0008))[:, None] * 0.8, tiron(0.4, s + 2, 0.8) * 0.55 * g)  # noqa: E731
    put(campo(abre(tablon(661), p), 1, 0.35), PA.llega, -17.0, "libre", "2027 · UN AÑO MÁS CERCA: el tablón, en la pared", corta=0.5, fo=0.2)
    for i, q in enumerate(PA.botes):
        put(campo(abre(tablon(671 + 4 * i, 0.4), p), 1, 0.3), q, -22.0 - 4.0 * i, "golpes", "y bota" if i == 0 else None)

    # ============================================================ 10 · ¿QUÉ PROPÓSITO REPITES?
    for i, q in enumerate(ESC["pregunta"]):   # palabra a palabra, en letras grandes: cada una, un toque; REPITES, más; y ENERO? sube, que es una pregunta
        x = letra(681 + 3 * i, 79 if q["w"] == "ENERO?" else (67, 72, 76, 74)[i % 4], 0.9 if q["w"] == "REPITES" else 0.6)
        put(campo(x, 1, 0.2), q["t"], -22.5 if q["w"] == "REPITES" else -26.5, "libre", q["w"], corta=0.4, fo=0.2)
    put(campo(pan(palma(686), EL.suelta["lado"]), 1, 0.2), EL.suelta["t"], -25.0, "golpes", "ella apoya la mano en el alféizar")
    for i, (q, f, p) in enumerate(((TB.bocas[0], 520, lado("novato", TB.bocas[0])), (TB.bocas[1], 640, lado("ella", TB.bocas[1])))):
        put(campo(pan(globito(f), p)), q, -20.0, "libre", ("¿EL GIMNASIO?: pop", "¿EL INGLÉS?: pop")[i])
    put(campo(pan(globito(560), -0.1)), TB.comenta, -17.5, "libre", "COMENTA: pop, pop")
    put(campo(pan(globito(760), 0.12)), TB.comenta + 0.095, -18.5, "libre")

    # ============================================================ 11 · LA VENTA: la lona cae por la torre
    h = np.array(CUR["lona"], float)
    v = np.abs(np.gradient(h, ESC["paso"])) * LO.alto * (tk > TB.cae10 - 0.05)                          # metros de tela por segundo; en «casa» se recoge de un tirón
    v = np.convolve(v, np.hanning(9) / 4, "same") / (v[tk < TB.casa].max() + 1e-9)
    x = color(NF, [(120, -5), (260, 0), (700, -2), (1800, -4), (4500, -9), (10000, -20)], 701, junto=0.35)
    flap = np.cumsum(al(9 + 13 * v)) / SR                                                              # la tela que aletea mientras baja: más deprisa cuanto más corre
    x *= (al(v ** 0.75) * (0.40 + 0.60 * np.abs(np.sin(np.pi * flap)) ** 3) * lento(NF, 9, 702, 0.35))[:, None]
    x += barrido(T.end, al(350 * 2 ** (2.2 * cl(v, 0, 1.4))), 0.8, 703) * al(v ** 1.2)[:, None] * 0.6
    x[: int((TB.cae10 - 0.1) * SR)] = 0
    pista["lona"] += x * dB(-16.5 - lufs(x)) * dB(-7.0 * sm(T.marca + 0.45, T.marca + 0.70, ts) * (1 - sm(TB.precio - 0.10, TB.precio + 0.05, ts)) - 4.0 * sm(TB.casa - 0.1, TB.casa, ts))[:, None]
    suc.append(["la lona cae: tela gigante", round(float(TB.cae10), 4), -16.5, "lona"])
    suelta_ = lambda s: suma(est(modos(0.25, [(690, 1, 0.022), (1240, 0.9, 0.018), (2280, 0.7, 0.012), (3900, 0.4, 0.007)], s, 0.0002, 1.4)), tela(0.25, s + 1, 0.2, 1.0, lambda u: np.exp(-u / 0.25)) * 0.5)  # noqa: E731     el cabo que se suelta de su mosquetón
    put(campo(abre(suelta_(711), 0.7 * lado("lona", TB.cae10)), 1, 0.4), TB.cae10, -19.5, "libre", "se suelta la lona")
    put(campo(tiron(0.7, 713, 1.2), 1, 0.5), LO.paradas[0], -17.0, "libre", "primer tirón", fo=0.3)
    # ¡BOMBERADOS!: el acorde grande y alegre
    d = 2.2
    x = acorde(((48, 1.0), (55, 0.8), (60, 0.9), (64, 0.8), (67, 0.9), (72, 0.9), (76, 0.7), (79, 0.6), (84, 0.45), (88, 0.3)), d, 0.75, 1.5, 0.004, 715, 0.8, 11) * 0.8
    x += est(chapon(48, d, 716, 0.8, 0.8)) * 0.9 + np.tanh(0.8 * zas(d, 717, 74, 0.13, 0.8)) * 0.8
    for i, (m, a_) in enumerate(((79, 0.9), (84, 0.8), (88, 0.8), (91, 0.8), (96, 0.5))):
        pega_l(x, pan(campana(m, 1.7, 0.55), (-1) ** i * 0.17 * i), 0.004 * i, a_ * 0.9)
    put(campo(np.tanh(0.45 * x), 1, 0.5), TB.marca, -12.0, "libre", "¡BOMBERADOS!: el acorde grande", corta=d, fo=1.0)
    put(brillo(0.8, 719, 24), TB.marca + 0.12, -25.5, "tono", "brillo en BOMBERADOS")
    put(campo(suma(suelta_(721), campana(76, 1.0, 0.30), pan(campana(79, 1.0, 0.30), -0.4) * 0.8), 1, 0.4), TB.lema, -26.0, "libre", "otro tramo: la app para opositar", fo=0.35)
    put(campo(suma(tiron(0.6, 723, 1.0), est(chapon(55, 0.6, 724, 0.6, 0.25)) * 0.4), 1, 0.5), LO.paradas[1], -23.0, "libre", "segundo tirón", fo=0.3)
    put(campo(suma(suelta_(725), campana(79, 0.9, 0.28), pan(campana(84, 0.9, 0.26), 0.35) * 0.7), 1, 0.4), LO.tramo2, -26.5, "libre", "y otro: a bombero", fo=0.35)
    put(campo(suma(tiron(0.6, 727, 1.0), est(chapon(57, 0.6, 728, 0.6, 0.25)) * 0.4), 1, 0.5), LO.paradas[2], -23.0, "libre", "tercer tirón", fo=0.3)
    # EL DE LA CUERDA: cuelga debajo del rollo, enganchado al móvil. Teclea sin parar; cada acierto, un clin; el rollo le va dando en el casco; y al final se deja caer
    CO = N(ESC["colgado"])
    r, q = rnd(801), T.marca + 0.70
    while q < CO.mira:            # los pulgares, en el cristal
        g = r.uniform(0.92, 1.10)
        put(pan(modos(0.06, [(1420 * g, 1, 0.005), (2650 * g, 0.7, 0.0035), (4300 * g, 0.35, 0.002), (520 * g, 0.5, 0.007)], int(q * 1000), 0.0002, 0.7), lado("colgado", q) + r.choice((-0.06, 0.06))), q, -42.0 + r.uniform(-2, 2), "golpes")
        q += r.choice((0.075, 0.09, 0.11, 0.16), p=(0.3, 0.35, 0.25, 0.1))
    suc.append(["el de la cuerda: teclea con los pulgares", round(T.marca + 0.70, 4), -42, "golpes"])
    for i, q in enumerate(CO.aciertos):    # do, re, mi, sol, la… cada ✔, un escalón: no puede parar
        m = (84, 86, 88, 91, 93, 96, 98, 100)[min(i, 7)]
        put(campo(pan(suma(campana(m, 0.45, 0.10, 0.7), luego(campana(m + 12, 0.35, 0.06, 0.4) * 0.5, 0.04)), lado("colgado", q)), 1, 0.12), q, -27.5, "tono", f"clin: acierto {i + 1}", fo=0.15)
    hueco_ = lambda s, f: suma(est(modos(0.30, [(560 * f, 1.0, 0.045), (1080 * f, 1.0, 0.034), (1790 * f, 0.75, 0.020), (2850 * f, 0.45, 0.010), (4300 * f, 0.2, 0.005)], s, 0.0005, 0.9)), tela(0.16, s + 1, 0.4, 0.6, lambda u: np.exp(-u / 0.25)) * 0.25)  # noqa: E731     el rollo de tela en el casco: hueco
    for i, q in enumerate(CO.topes):       # toc… y el bote
        put(campo(pan(suma(hueco_(811 + 3 * i, 1.0), luego(hueco_(812 + 3 * i, 1.10) * 0.42, 0.095), luego(hueco_(813 + 3 * i, 1.16) * 0.16, 0.165)), lado("colgado", q)), 1, 0.15), q, (-19.0, -19.5, -19.0)[i % 3], "libre", f"el rollo le da en el casco: toc ({i + 1})", fo=0.1)
    # levanta la vista, abre el descensor y se deja caer: la cuerda corre cada vez más deprisa… y se va hacia abajo
    put(campo(pan(suma(mosqueton(821), arnes(0.25, 823, 4) * 0.5), lado("colgado", CO.mira)), 1, 0.15), CO.cuerda[0] - 0.13, -24.0, "medio", "abre el descensor", fo=0.1)
    a, d = CO.cuerda[0], CO.cuerda[1] + 0.12 - CO.cuerda[0]                                                # hasta que sale por abajo, y un poco más
    t = seg(d)
    u = t / d
    k = sm(0, 0.62, u) * (1 - 0.30 * sm(0.62, 1.0, u))                                                 # lo deprisa que corre, como se oye (al alejarse, el tono cae)
    ph = np.cumsum(150 + 330 * k) / SR
    x = sum(np.sin(PI2 * j * ph + 0.7 * j) / j ** 0.55 for j in range(1, 13)) * 0.30                     # el zumbido: la trenza que pasa por el metal
    x = filtra(x, 320, 5200, 1) * lento(len(t), 22, 826, 0.30)
    x = x / np.sqrt((x ** 2).mean()) * 0.55 + barrido(d, 900 * 3.4 ** k, 0.55, 827, 1)
    x = x * cl(t / 0.03) * (0.45 + 0.55 * sm(0, 0.40, u)) * (1 - sm(0.55, 1.0, u)) ** 1.3
    put(campo(pan(x, lado("colgado", a)), 1, 0.25), a, -20.0, "medio", "se deja caer: la cuerda corre por el descensor", fo=0.02)
    # sube hacia el precio: el aire se tensa y las letras vuelan por encima de la azotea
    a, b = max(T.adiccion - 0.35, LO.golpe - 1.4), LO.golpe
    d = b - a
    t = seg(d)
    u = t / d
    x = acorde(((55, 0.8), (62, 0.8), (67, 0.8), (71, 0.7), (74, 0.6), (79, 0.5)), d, 9, 1.0, 0.05, 731) * (0.2 + 0.8 * u ** 1.6)[:, None]
    x += barrido(d, 500 * 12 ** (u ** 1.4), 0.6, 732) * (3.2 * u ** 3)[:, None]
    put(x * cl((d - t) / 0.012)[:, None], a, -25.0, "medio", "empuja hacia el precio", fo=0.012)
    put(campo(suelta_(734), 1, 0.4), TB.precio, -27.0, "libre", "último tramo: se suelta")
    for i, q in enumerate(LO.confeti):     # dos disparos de confeti, uno por cada lado
        put(campo(suma(pan(pum(0.4, 735 + 5 * i, 0.6).mean(1), -0.7), pan(pum(0.4, 737 + 5 * i, 0.6).mean(1), 0.7)), 1, 0.3), q, -24.0, "medio", "confeti por los dos lados" if i == 0 else None)
    put(papelitos(1.6, 746, 130), LO.confeti[0] + 0.05, -28.0, "medio", fo=0.5)
    # 11,90 €: letras de metal que golpean la lona
    d = 1.9
    x = est(chapon(60, d, 751, 1.3, 0.9)) + est(chapon(48, d, 752, 0.9, 0.7)) * 0.7 + acorde(((48, 0.9), (60, 0.8), (67, 0.7), (72, 0.8), (76, 0.7), (79, 0.6), (84, 0.5)), d, 0.55, 1.6, 0.003, 753) * 0.55 + np.tanh(0.8 * zas(d, 754, 70, 0.15, 1.1)) * 1.1
    for i, (m, a_) in enumerate(((84, 0.8), (91, 0.9), (96, 0.9), (100, 0.7))):
        pega_l(x, pan(campana(m, 1.6, 0.5, 0.9), (-1) ** i * 0.2 * i), 0.003 * i, a_ * 0.8)
    pega_l(x, tiron(0.7, 756, 1.2), max(0.0, LO.llega - LO.golpe), 0.7)
    pega_l(x, brillo(0.5, 758, 18), 0.12, 0.22)
    put(campo(np.tanh(0.55 * x), 1, 0.45), LO.golpe, -11.5, "libre", "11,90 €: ¡GOLPE!", corta=d, fo=0.9)
    # AL MES: el faldón se desenrolla (0,26 s) y la campana
    put(tela(0.26, 761, 0.1, 0.6, lambda u: 0.4 + 0.6 * u) + 0.7 * barrido(0.26, 700 * 4 ** (seg(0.26) / 0.26), 0.6, 762), TB.mes - 0.03, -21.0, "medio", "el faldón baja: zas", fo=0.01)
    if LO.enlace:                          # y el de ENLACE EN LA BIO, de lado a lado, un instante después
        x = suma(barrido(0.20, 1100 * 2.6 ** (seg(0.20) / 0.20), 0.55, 768) * (seg(0.20) / 0.20)[:, None] ** 0.8 * 0.6, luego(tiron(0.25, 769, 0.5), 0.19))
        put(campo(x, 1, 0.3), LO.enlace, -23.0, "medio", "ENLACE EN LA BIO: otro faldón", fo=0.1)
    d = 2.2
    x = est(chapon(60, d, 763, 1.6, 1.0)) * 0.6 + np.tanh(zas(d, 764, 84, 0.09, 0.9)) * 0.7
    for i, (m, a_, tau) in enumerate(((72, 0.8, 0.5), (79, 0.8, 0.6), (84, 1.0, 0.8), (88, 0.8, 0.8), (91, 0.85, 0.9), (96, 0.7, 0.9), (100, 0.45, 0.8), (103, 0.35, 0.7))):
        pega_l(x, pan(campana(m, d - 0.1, tau, 0.8), (-1) ** i * 0.09 * i), 0.004 * i, a_ * 0.42)
    pega_l(x, brillo(0.8, 766, 34), 0.10, 0.22)
    put(campo(np.tanh(x * 0.62), 1, 0.4), TB.mes, -13.0, "libre", "AL MES: campana de oro", corta=2.0, fo=1.0)

    # ============================================================ 12 · ¡MÁNDASELO!: el avión de papel… y otra vez arriba, donde empezó
    d = 0.55
    t = seg(d)
    u = t / d
    x = barrido(d, 700 * 5 ** (u ** 0.8), 0.6, 771) * (np.sin(np.pi * u ** 0.55) ** 1.4)[:, None] 
    pega_l(x, pan(chasca(0.09, lambda u: 1, 260, 773, (1800, 6500), (0.0004, 0.0016), 0.2, 0.1).mean(1)[: int(0.09 * SR)], -0.1), 0, 0.5)      # el papel, que cruje; sale de abajo, del centro: de donde está quien mira
    put(x, T.mandaselo - 0.02, -19.5, "medio", "¡mándaselo!: sale el avión de papel", fo=0.03)
    put(campo(suma(tiron(0.4, 775, 0.9), est(modos(0.25, [(690, 1, 0.02), (1240, 0.8, 0.015), (2280, 0.5, 0.01)], 776, 0.0003, 1.0)) * 0.6), 1, 0.4), TB.casa, -22.5, "libre", "la lona se recoge de un tirón", corta=0.35, fo=0.15)
    p = 0.8 * lado("lona", LO.recoge)
    put(campo(abre(modos(0.5, [(205, 0.8, 0.07), (388, 1.0, 0.09), (760, 0.8, 0.07), (1330, 0.6, 0.045), (2310, 0.35, 0.02)], 778, 0.0006, 0.8), p), 1, 0.5), LO.recoge, -22.0, "medio", "y el tubo hace tope arriba", fo=0.2)
    d = max(0.5, R_.llega - TB.casa)
    t = seg(d)
    u = t / d
    x = barrido(d, 2300 * 0.35 ** u * (1 + 0.15 * np.sin(PI2 * 3 * u)), 0.5, 781, 1) * np.sin(np.pi * u ** 0.7) ** 1.3 * (0.75 + 0.25 * np.sin(PI2 * 21 * t))
    put(pan(x, np.interp(u, (0, 0.35, 1), (-0.1, -0.3, lado("novato", R_.llega)))), TB.casa, -23.5, "medio", "el avión vuela hasta él", fo=0.05)
    p = lado("novato", R_.llega)
    put(campo(suma(pan(globito(480), p) * 0.8, pan(madera(69, 0.3, 785), p) * 0.8, pan(np.tanh(chasca(0.08, lambda u: 1, 260, 786, (1800, 6500), (0.0004, 0.0016), 0.1, 0.1).mean(1) * 0.5), p) * 0.35), 1, 0.15), R_.llega, -23.0, "libre", "EL QUE CADA AÑO SE BAJA: pop", fo=0.2)
    for i, e in enumerate(EL.ven):         # ella lo anima: «ven, ven» (la manga)
        put(pan(tela(0.34, 791 + i, 0.2, 0.9), e["lado"]), e["t"] - 0.15, -24.5, "medio", "ella: «ven, ven»" if i == 0 else None)
    for i, e in enumerate(ESC["tantea"]):  # «…se baja»: la bota se descuelga, tantea el aire y vuelve a su peldaño
        x = suma(modos(0.10, [(1420, 1, 0.012), (2350, 0.6, 0.008)], 787, 0.001, 0.8) * 0.5, tela(0.40, 788, 0.4, 0.8) * 0.8) if i == 0 else suma(peldano(789, 0.6), arnes(0.25, 790, 3) * 0.15)
        put(campo(pan(x, e["lado"]), 1, 0.12), e["t"], (-24.5, -21.5)[i], ("medio", "libre")[i], ("tantea con la bota el peldaño de abajo", "y la vuelve a subir: clinc")[i], corta=0.45, fo=0.2)
    # «LE FALTA 1 PISO»: el sello, y el SI de la 3 que se queda colgando. La bota ya va al peldaño de abajo: el clinc es lo primero que se oye al volver a empezar
    put(campo(suma(np.tanh(0.8 * zas(0.45, 795, 96, 0.07, 0.5)) * 0.8, est(madera(71, 0.3, 796)) * 1.0, piso(3, 0, 0.45, 0.17) * 0.55), 1, 0.2), R_.falta2, -18.5, "libre", "LE FALTA 1 PISO: el si, sin resolver", corta=0.45, fo=0.2)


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
    LT = ESC["letreros"]
    for q, d_, g in SECOS + [(ESC["baja"][0]["t"], 0.06, 9), (ESC["baja"][1]["t"], 0.04, 4), (ESC["canon"]["t"], 0.06, 7)] + [(e["apaga"]["t"], 0.07, 7) for e in LT] + [(e["enciende"]["t"], 0.07, 7) for e in LT] + [(e["check"]["t"], 0.08, 7) for e in LT] + [(TB.aterriza, 0.06, 8), (ESC["casco"]["t"], 0.05, 8), (ESC["cajaR"]["t"], 0.04, 5), (TB.cinco, 0.05, 6), (TB.mal, 0.12, 8), (ESC["rojo4"]["t"], 0.07, 6),
                     (TB.agarra, 0.04, 4), (ESC["verde4"]["t"], 0.16, 10), (PA.llega, 0.05, 7), (TB.marca, 0.05, 4), (LO.golpe, 0.05, 8), (TB.mes, 0.05, 5)]:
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
    for q, cae in [(e["t"], 2.0) for e in ESC["baja"][1:]] + [(e["apaga"]["t"], 1.0) for e in LT] + [(e["enciende"]["t"], 1.0) for e in LT] + [(ESC["baja"][0]["t"], 3.5), (ESC["canon"]["t"], 1.5), (TB.aterriza, 2.0), (ESC["casco"]["t"], 1.5), (TB.cinco, 1.0), (TB.agarra, 1.0), (PA.llega, 1.0), (ESC["verde4"]["t"], 1.0), (TB.marca, 2.0), (LO.golpe, 1.5), (TB.mes, 1.2)]:
        techo = techo * dB(-cae * sm(q - 0.012, q - 0.004, tq) * (1 - sm(q + 0.08, q + 0.16, tq)))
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
    # el AAC del montaje mete a veces, en un golpe seco pegado a una sílaba, un pico que no está en la mezcla (hasta 3 dB, y cambia con cualquier cosa). Con la voz de verdad se prueba aquí mismo: se codifica como en compose.py y, donde se pase de −1,2 dBTP, los efectos ceden un poco
    if os.path.exists(AUDIO) and "audio_filter" in globals():
        import tempfile
        with tempfile.TemporaryDirectory() as td:
            m4a = os.path.join(td, "m.m4a")
            for vuelta in range(7):
                try:
                    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=black:s=16x16", "-i", AUDIO, "-i", path, "-filter_complex", audio_filter(), "-map", "[a]", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", f"{T.end:.3f}", m4a], check=True)  # noqa: F821
                    z = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", m4a, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
                except Exception as e:
                    print("sfx: no pude probar el AAC:", str(e)[:200])
                    break
                p4 = np.abs(sg.resample_poly(z, 4, 1, axis=0)).max(1)
                malos, peor = [], 20 * np.log10(p4.max() + 1e-9)
                while p4.max() > dB(-1.2) and len(malos) < 12:
                    i = int(p4.argmax())
                    malos.append(i / 4 / SR)
                    p4[max(0, i - SR // 2):i + SR // 2] = 0
                print(f"sfx: pico real de la mezcla en AAC, {peor:.1f} dBTP" + (f"; se cede en {', '.join(f'{q:.2f}' for q in malos)} s" if malos and vuelta < 6 else ""))
                if not malos or vuelta == 6:
                    break
                for q in malos:
                    y = y * dB(-1.0 * sm(q - 0.10, q - 0.05, ts) * (1 - sm(q + 0.06, q + 0.14, ts)))[:, None]
                escribe(path, y)
    if os.environ.get("PISTAS"):
        os.makedirs(os.environ["PISTAS"], exist_ok=True)
        for k_, x in dict(fondo=fondo, medio=med, libre=lib, patio=pista["patio"], aire=pista["aire"], lona=pista["lona"]).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
