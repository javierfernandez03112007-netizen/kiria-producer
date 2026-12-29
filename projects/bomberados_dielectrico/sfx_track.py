# Efectos de «Se sube a una banqueta» (material dieléctrico; ficha de Adrián del DOMINGO 3, vídeo 1).
# EL ZUMBIDO es el protagonista: 50 y 100 Hz con sus armónicos (los que se oyen en un móvil) y un crepitar en la mano del hombre. Está desde el fotograma 0, crece cuando el dron se acerca al cable y se calla en DOS sitios, que son el vídeo entero:
#   cuando la corriente no encuentra salida por la banqueta (TB.muere: un hueco corto, solo la plaza, y el ✓) y cuando sale el último fusible (TB.sale[0]: se acaba de verdad, y vuelven los pájaros). Vuelve con las farolas del portazo y con las puertas que se abren.
# «¡FUERA!» (TB.suelta) es el golpe más grande de la primera mitad; el PORTAZO (TB.golpe), el de la segunda. El chiste de la 8: 25 toques que suben hasta «voltios»… y, después de un respiro, UNO.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js y lo que hace falta de rotulos.js y bloques.js, y de ahí salen T, S.TB, las curvas (S.corriente, S.farola, S.puertas…), los pasos, cada bloque y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos y sin voces. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero. Todo está AFINADO A LA RED: el zumbido (100 Hz) es el sol; la música y la sintonía de la marca van en sol.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_dielectrico --sfx  → out/sfx.wav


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
            ESC = json.loads(subprocess.run([q, os.path.join(PROJ, "tiempos_sfx.mjs"), os.path.join(PROJ, "tiempos.json")], capture_output=True, text=True, check=True, timeout=90).stdout)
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
    tk = np.minimum(np.arange(len(CUR["cable"])) * ESC["paso"], T.end)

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

    PISTAS = ("plaza", "aire", "red", "golpes", "tono", "musica", "medio", "libre")   # según cuánto cede cada una con la voz: «medio» poco; «libre» (lo que manda un instante) casi nada; «red», el zumbido, tiene su propia cuenta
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

    def IR(seco, lejos, rebote, seed, d=0.9, tau=0.17, primeros=((0.0043, 0.18, 0.1), (0.026, 0.15, -0.5), (0.047, 0.13, 0.55), (0.083, 0.06, -0.7))):   # la placita: las losas, la fachada de la caseta, la casa de al lado, y un rastro corto; lejos: 0 aquí … 1 al fondo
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
    cerca = lambda m, d0=5.0, k=0.7: float(20 * k * np.log10(cl(d0 / max(m, 1.0), 0.25, 1.35)))  # noqa: E731     más lejos, más flojo (dB)
    campana = lambda m, d=1.2, tau=0.4, br=0.5: modos(d, [(hz(m), 1, tau), (hz(m) * 2.0, 0.35, tau * 0.6), (hz(m) * 2.76, 0.28 * br, tau * 0.35), (hz(m) * 5.4, 0.12 * br, tau * 0.15)], int(m * 7), 0.0008, 0.18 * br)  # noqa: E731
    marimba = lambda m, d=0.7, br=0.5: modos(d, [(hz(m), 1, 0.17), (hz(m) * 3.93, 0.30 * br, 0.05), (hz(m) * 9.2, 0.10 * br, 0.018)], int(m * 10), 0.0010, 0.12 * br)  # noqa: E731
    madera = lambda m, d=0.4, seed=1: modos(d, [(hz(m), 1, 0.050), (hz(m) * 2.72, 0.55, 0.028), (hz(m) * 5.1, 0.30, 0.012), (hz(m) * 8.3, 0.12, 0.005)], seed, 0.0004, 0.9)  # noqa: E731     un bloque de madera hueco
    abre = lambda x, p, k=0.6: est(x) @ np.diag([1 - k * max(0.0, float(p)), 1 + k * min(0.0, float(p))])  # noqa: E731     un sonido estéreo, movido a su lado
    luego = lambda x, d: np.concatenate([np.zeros((int(d * SR), 2)), est(x)])  # noqa: E731     el mismo sonido, d segundos después
    R_ = N(ESC["rot"])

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

    def clac(seed, gr=1.0):               # el portafusible que sale de sus mordazas: roza, ¡CLAC! metálico y la porcelana detrás
        r = rnd(seed)
        t = seg(0.5)
        L = [(612, 0.55, 0.030), (948, 0.9, 0.038), (1435, 1.0, 0.034), (2130, 0.85, 0.030), (3070, 0.75, 0.024), (4420, 0.5, 0.018), (6350, 0.3, 0.011), (8900, 0.16, 0.007)]
        y = modos(0.5, [(f * gr, a * r.uniform(0.85, 1.15), tau) for f, a, tau in L], seed, 0.00015, 2.0)
        y += 1.3 * np.sin(PI2 * np.cumsum(205 * gr * (1 + 0.8 * np.exp(-t / 0.006))) / SR) * np.exp(-t / 0.028) * cl(t / 0.0004)
        i = int(0.030 * SR)                                                                           # la segunda mordaza suelta un pelo después
        y[i:] += 0.42 * modos(0.5, [(f * gr * 1.09, a, tau * 0.7) for f, a, tau in L], seed + 1, 0.0002, 1.2)[:-i]
        return np.tanh(0.8 * y)

    def bajo(m, d=0.36, br=0.6):          # una cuerda grave y corta, con armónicos para el móvil
        t = seg(d)
        f = float(hz(m))
        return np.tanh(1.3 * sum(np.sin(PI2 * f * j * t + 0.3 * j) / j ** 0.8 * np.exp(-t * (2.2 + j * 2.6 / br) / 0.36) for j in range(1, 9))) * cl(t / 0.006) ** 2 * cl((d - t) / 0.05)

    def notita(m, d=0.40, br=0.7):        # punteo de sintetizador
        t = seg(d)
        f = float(hz(m))
        return sum(np.sin(PI2 * f * j * t) / j ** 1.3 * np.exp(-t * (6 + 5 * j / br)) for j in range(1, 6)) * cl(t / 0.003) * cl((d - t) / 0.05)

    def tablero(seed, f=1.0, peso=1.0):   # LA BANQUETA: una caja hueca de fibra con patas de goma. ¡Toc!
        t = seg(0.45)
        y = modos(0.45, [(171 * f, 1.0, 0.060), (322 * f, 1.0, 0.052), (548 * f, 0.95, 0.036), (905 * f, 0.7, 0.020), (1480 * f, 0.40, 0.010), (2500 * f, 0.18, 0.005)], seed, 0.0004, 1.2)
        y += 0.9 * peso * np.sin(PI2 * np.cumsum(112 * f * (1 + 1.1 * np.exp(-t / 0.010))) / SR) * np.exp(-t / 0.050) * cl(t / 0.0008)
        return est(y) + color(len(t), [(150, -6), (450, 0), (1500, -4), (5000, -14)], seed + 1, junto=0.8) * (np.exp(-t / 0.014) * cl(t / 0.0006))[:, None] * 0.8 * peso

    def en_goma(seed, f=1.0):             # una bota en la alfombra: sorda y blanda, con un chirrido de nada
        t = seg(0.22)
        y = color(len(t), [(90, -5), (190, 0), (430, -1), (1000, -7), (3500, -18)], seed, junto=0.8) * (np.exp(-t / 0.024) * cl(t / 0.0014))[:, None] * 1.1
        return y + est(modos(0.22, [(262 * f, 0.8, 0.022), (520 * f, 0.6, 0.012), (1100 * f, 0.3, 0.005)], seed + 1, 0.001, 0.4)) * 0.7

    def chirria(d, f0, f1, seed):         # goma que se agarra y resbala
        t = seg(d)
        u = t / d
        f = f0 * (f1 / f0) ** u * (1 + 0.05 * lento(len(t), 34, seed, 1, False))
        x = np.tanh(3 * (2 * ((np.cumsum(f) / SR) % 1) - 1)) * (0.35 + 0.65 * (np.sin(PI2 * np.cumsum(44 + 38 * u) / SR + 1) > 0.1))
        return filtra(x, 550, 4600) * np.sin(np.pi * u) ** 1.1

    def fibra(d, seed, f=1150):           # la pértiga que roza: un tubo hueco de fibra de vidrio
        t = seg(d)
        x = barrido(d, f * 2 ** (0.5 * np.sin(np.pi * t / d)), 0.5, seed, 1) * lento(len(t), 26, seed + 1, 0.5)
        x += 0.8 * filtra(rnd(seed + 2).standard_normal(len(t)), 330, 420, 1) * 3
        return x * np.sin(np.pi * t / d) ** 0.8

    def arco(d, seed, k=1.0, tau=None):   # un arco eléctrico: chasca y se queda rasgando a golpes de red. ¡Bzzzt!
        t = seg(d)
        r = rnd(seed)
        red_ = np.abs(np.sin(PI2 * 50 * t + r.uniform(0, 3)))
        cae = np.exp(-t / (tau or 0.4 * d))
        y = filtra(r.standard_normal(len(t)), 1300, 9500, 1) * red_ ** 5 * lento(len(t), 45, seed + 1, 0.8) * cae * 1.5
        y += filtra(np.tanh(4 * np.sin(PI2 * 100 * t) + 3 * np.sin(PI2 * 300 * t + 1) + 2 * np.sin(PI2 * 700 * t)), 260, 4200) * red_ ** 2 * cae * 0.8
        y += k * filtra(r.standard_normal(len(t)), 1100, 12000, 1) * np.exp(-t / 0.0028) * cl(t / 0.0004) * 3.2
        y += k * np.sin(PI2 * np.cumsum(620 * (1 + 1.0 * np.exp(-t / 0.004))) / SR) * np.exp(-t / 0.012) * 1.2
        return 1.5 * np.tanh(y * cl((d - t) / 0.02) * cl(t / 0.0005) / 1.5)

    CH = [(94, 0.9, 0.15), (146, 1.0, 0.15), (231, 1.0, 0.13), (377, 0.9, 0.11), (604, 0.8, 0.085), (961, 0.65, 0.06), (1530, 0.5, 0.04), (2480, 0.3, 0.02), (3900, 0.18, 0.012)]
    chapa = lambda d, seed, f=1.0, k=1.0: modos(d, [(a * f, b, c * k) for a, b, c in CH], seed, 0.0005, 1.3)  # noqa: E731     una hoja de chapa de metro y pico
    placa = lambda m, seed: suma(madera(m, 0.3, seed), en_goma(seed + 1) * 0.35, marimba(m + 12, 0.35, 0.3) * 0.35)  # noqa: E731     el sello de LO AISLANTE (los rótulos naranjas): madera y goma; cada uno, un poco más arriba

    def uuum(m, d, tau):                  # una farola que se apaga: su nota se cae
        t = seg(d)
        ph = PI2 * np.cumsum(float(hz(m)) * (0.34 ** ((t / d) ** 0.75))) / SR
        y = np.tanh(1.5 * sum(a * np.sin(j * ph + j) for j, a in ((1, 1.0), (2, 0.8), (3, 0.5), (4, 0.4), (5, 0.2), (6, 0.22), (8, 0.14)))) * np.exp(-t / tau) * (0.25 * cl(t / 0.012) + 0.75 * sm(0.03, 0.13, t))
        return y + 0.5 * np.sin(PI2 * np.cumsum(float(hz(m)) * 0.5 * 0.5 ** (t / d)) / SR) * np.exp(-t / 0.22) * cl(t / 0.004)

    # ============================================================ 1 · LA PLACITA A ÚLTIMA HORA (todo periódico con el vídeo): aire, hojas, el pueblo lejos y pájaros, que con el zumbido casi no cantan
    suave = lambda y, k: np.convolve(np.pad(np.asarray(y, float), k, "wrap"), np.hanning(2 * k + 1) / np.hanning(2 * k + 1).sum(), "same")[k:-k]  # noqa: E731
    apagado = sm(TB.sale[0], TB.sale[0] + 0.06, tk) * (1 - sm(TB.golpe - 0.05, TB.golpe + 0.10, tk))      # 1: sin corriente ni farolas. Es el alivio
    hueco = sm(TB.muere - 0.01, TB.muere + 0.05, tk) * (1 - sm(TB.muere + 0.36, TB.muere + 0.95, tk))      # 1: la corriente, ahogada en la banqueta
    calma = np.maximum(suave(apagado, 30), 0.9 * hueco)
    aire = color(NF, [(60, -20), (140, -7), (300, 0), (600, -1), (1200, -6), (2600, -14), (6000, -26)], 21, junto=0.25) * lento(NF, 0.5, 22, 0.35)[:, None]
    hojas = color(NF, [(900, -30), (2000, -8), (3800, 0), (6500, -3), (10000, -12), (16000, -28)], 23, junto=0.1) * lento(NF, 0.5, 24, 0.7)[:, None]
    lejos = color(NF, [(60, -8), (120, 0), (260, -2), (500, -9), (1100, -22), (3000, -44)], 25, junto=0.5) * lento(NF, 0.25, 26, 0.5)[:, None]
    pista["plaza"] += (aire * dB(-41) + hojas * dB(-45) + lejos * dB(-44)) * al(1 + 0.5 * calma)[:, None]
    paj, r = np.zeros((NF, 2)), rnd(33)

    def pio(f, d, g, sube_=0.25, trino=0):
        t = seg(d)
        u = t / d
        fr = f * (1 + sube_ * np.sin(np.pi * u) - 0.12 * u + trino * 0.10 * np.sin(PI2 * 38 * t))
        return (np.sin(PI2 * np.cumsum(fr) / SR) + 0.18 * np.sin(PI2 * 2 * np.cumsum(fr) / SR)) * np.sin(np.pi * u ** 0.6) ** 1.3 * g
    q = 0.45
    while q < T.end - 0.2:                 # gorriones en los árboles de detrás
        p, f, g = r.uniform(-0.95, 0.95), r.uniform(3300, 4700), r.uniform(0.25, 0.6)
        for j in range(r.integers(1, 4)):
            pega(paj, pan(pio(f * r.uniform(0.94, 1.06), r.uniform(0.045, 0.085), g, r.uniform(0.1, 0.35)), p), q + j * r.uniform(0.11, 0.17))
        q += r.uniform(0.6, 1.5) * (0.6 if en(calma, q) > 0.5 else 1.0)
    paj = sf.irfft(sf.rfft(paj, axis=0) * sf.rfft(IR(0.6, 1.0, 1.0, 45)[:NF], NF, axis=0), NF, axis=0)
    pista["plaza"] += paj / (np.abs(paj).max() + 1e-9) * al(dB(-33.0 + 10.0 * calma))[:, None]

    def mirlo(q, notas, lu, p, n=None):    # el mirlo que se atreve a cantar cuando se calla la red
        x = np.zeros((int(0.9 * SR), 2))
        for i, (f, d, tr) in enumerate(notas):
            pega_l(x, pio(f, d, 1, 0.12 * (-1) ** i, tr), sum(a[1] + 0.035 for a in notas[:i]))
        put(campo(pan(x[:, 0], p), 0.7, 1.0), q, lu, "tono", n, fo=0.2)
    mirlo(TB.muere + 0.10, ((2650, 0.10, 0), (3100, 0.08, 0)), -31.0, 0.55, "en el hueco, un pájaro")
    mirlo(TB.sale[0] + 0.16, ((2300, 0.11, 0), (2050, 0.12, 0), (2700, 0.09, 1), (2480, 0.12, 0)), -25.5, -0.45, "vuelven los pájaros")
    mirlo(max(TB.caeUno + 0.22, ESC["uno"]["t"] + 0.30), ((2480, 0.10, 0), (2120, 0.13, 1), (2700, 0.08, 0)), -27.5, 0.5)
    suc.append(["la placita: aire, hojas, pueblo lejos, pájaros", 0.0, -38, "plaza"])
    # el dron no suena: solo el aire, con su velocidad de verdad
    vel = suave(np.linalg.norm(np.gradient(cam, ESC["paso"], axis=0), axis=1), 16)
    k = cl(vel / 9) ** 0.8
    pista["aire"] += barrido(T.end, al(300 * 2 ** (2.2 * k)), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None] * al(dB(-50 + 20 * k) * sm(0.06, 0.25, k))[:, None]

    # ============================================================ 2 · EL ZUMBIDO
    v50 = round(50 * T.end) / T.end                                                                   # ≈ 50 Hz, con un número entero de vueltas en el vídeo: sin costura
    onda = lambda L, s: sum(a * np.sin(PI2 * v50 * k_ * ts + rnd(s + k_).uniform(0, 6)) for k_, a in L)  # noqa: E731
    vaiven = lambda h: np.sin(PI2 * round(h * T.end) / T.end * ts)  # noqa: E731
    late = 1 + 0.10 * vaiven(0.9) + 0.07 * vaiven(2.3) + 0.05 * vaiven(7.1)
    zum = onda(((1, 0.55), (2, 1.0), (4, 0.95), (6, 0.70), (8, 0.62), (10, 0.45), (12, 0.50), (14, 0.30), (16, 0.28), (20, 0.20), (24, 0.16), (28, 0.09), (36, 0.06)), 61)
    zum = np.tanh(0.75 * zum * late) + 0.16 * vaiven(149.2) * late + 0.14 * vaiven(423.7) * late          # y dos notas que no casan: algo va mal
    zum += 0.10 * filtra(rnd(62).standard_normal(NF), 2200, 8000) * np.abs(np.sin(PI2 * v50 * ts)) ** 8 * 3 * late      # la corona: un siseo a golpes de red
    zum /= np.sqrt((zum ** 2).mean())
    # mientras pasa por el cuerpo: los armónicos impares de 50 (áspero, sucio) y el temblor de sus músculos, ≈ 11 Hz
    tiembla = 1 + 0.34 * vaiven(11.3) * (0.7 + 0.3 * vaiven(1.7)) + 0.16 * vaiven(13.9)
    sucio = np.tanh(0.9 * onda(((3, 0.7), (5, 0.8), (7, 0.8), (9, 0.75), (11, 0.6), (13, 0.55), (17, 0.4), (19, 0.35), (23, 0.25), (27, 0.2)), 71) * tiembla)
    sucio /= np.sqrt((sucio ** 2).mean())
    dist = lambda k_, d0, e=1.0, a=0.0, b=1.8: cl(d0 / np.maximum(np.array(MET[k_]), 0.5), a, b) ** e  # noqa: E731
    fuera = np.array(CUR["puertas"], float)                                                           # con las puertas cerradas se queda detrás de la chapa
    detras = sm(0.0, 1.0, (tk - TB.dentro) / 0.8) * (1 - cl(fuera / 0.3))
    cable = suave(np.array(CUR["cable"]) * fuera ** 0.6, 3) * (1 - hueco)
    cuerpo = suave(np.array(CUR["cuerpo"]) * fuera ** 0.6, 3) * (1 - hueco)
    tir = np.array(CUR["tiron"])
    near = dist("mano", 4.3, 1.25)
    p = 0.8 * al(LADO["mano"])
    pista["red"] += pan(zum, p) * al(dB(-26.5) * near * cable * (1 + 0.35 * tir))[:, None]
    pista["red"] += pan(sucio, p) * al(dB(-29.5) * near * cuerpo * (1 + 0.9 * tir))[:, None]
    pista["red"] += pan(filtra(zum, None, 420, 2), 0) * al(dB(-31.0) * detras)[:, None]
    suc.append(["el zumbido", 0.0, -23, "red"])
    # el crepitar de la mano: chispas sueltas, siempre en lo alto de cada media onda
    r, x = rnd(75), np.zeros(NF)
    fz = np.maximum(cuerpo * (0.42 + 0.9 * tir), 0)
    for i in range(int(T.end * 100)):
        q = (i + 0.5 + r.normal(0, 0.05)) / (2 * v50)
        if r.random() < 0.62 * en(fz, q) * (0.45 + 1.1 * r.random()):
            t = seg(r.uniform(0.0015, 0.008))
            g = r.standard_normal(len(t)) * np.exp(-t / (t[-1] / 3)) * min(4.0, r.pareto(1.8) + 0.35)
            j = int(q * SR) % NF
            m = min(len(g), NF - j)
            x[j:j + m] += g[:m]
    x = filtra(x, 1300, 9000, 1)
    x = 5 * np.tanh(x / (np.sqrt((x[: int(TB.toca * SR)] ** 2).mean()) + 1e-9) / 5)                    # sin picos sueltos: si no, el limitador hunde lo demás
    pista["red"] += pan(x, p) * al(dB(-32.0) * near)[:, None]
    # LAS TRES FAROLAS: cada una, una nota del acorde de la plaza (sol, si, re). Se van con su fusible y vuelven con el portazo
    FAR = (55, 59, 62)
    for i, m in enumerate(FAR):
        f0 = round(float(hz(m)) * T.end) / T.end
        x = sum(a * np.sin(PI2 * j * f0 * ts + j * i) for j, a in ((1, 1.0), (2, 0.6), (3, 0.3), (4, 0.2), (6, 0.08))) * (1 + 0.10 * vaiven(3.1 + i))
        pista["red"] += pan(x, 0.7 * al(LADO[f"farola{i}"])) * al(dB(-46.0) * suave(np.array(CUR[f"farola{i}"]), 1) * (1 - hueco) * dist(f"farola{i}", 9.0) * (1 + 0.9 * sm(TB.golpe, TB.golpe + 0.3, tk) * (1 - sm(TB.abren, TB.abren + 0.5, tk))))[:, None]
    # EN CASA: la lavadora que da vueltas y el mismo zumbido, más pequeño, en un cuarto
    casa = sm(TB.uno + 0.5, TB.ventana + 0.6, tk) * (1 - sm(TB.vuelve - 0.1, TB.vuelve + 0.35, tk)) * dist("lavadora", 4.6, 2.0, 0, 1.2)
    p = 0.8 * al(LADO["lavadora"])
    chico = filtra(zum + 0.7 * sucio, 170, 1500, 1)
    chico /= np.sqrt((chico ** 2).mean())
    pista["red"] += pan(chico, p) * al(dB(-31.5) * casa)[:, None]
    a, b, q, i = TB.ventana - 0.5, TB.vuelve + 0.4, TB.ventana - 0.5, 0
    x = np.zeros((int((b - a + 0.8) * SR), 2))
    while q < b:                           # el tambor: la ropa que sube y cae, cloc… cloc
        g = en(casa, q)
        t = seg(0.5)
        y = modos(0.5, [(118, 1.0, 0.07), (236, 1.0, 0.06), (410, 0.7, 0.04), (735, 0.35, 0.02)], 410 + i, 0.004, 0.2) + 0.5 * filtra(rnd(440 + i).standard_normal(len(t)), 350, 1700) * np.exp(-((t - 0.13) / 0.07) ** 2)
        pega_l(x, pan(y, 0.8 * lado("lavadora", q)), q - a, g * (1.0 if i % 2 == 0 else 0.7))
        q, i = q + 0.37, i + 1
    put(campo(x, 1, 0.3), a, -27.5, "medio", "la lavadora: el tambor", fo=0.3)
    suc.append(["en casa: el mismo zumbido, más pequeño", round(float(TB.ventana + 0.3), 3), -28, "red"])

    # ============================================================ LOS PASOS (tiempos_sfx.mjs, pasosDe)
    def pasos(L, lu, nombre, pi="golpes", ropa=0.0, seed=300):
        for i, e in enumerate(L):
            x = suma(en_goma(seed + 7 * i) if e["s"] == "goma" else bota(seed + 7 * i, 1.15 if e["corre"] else 0.9), tela(0.24, seed + 60 + i, 0.4, 1.0, lambda u: np.exp(-u / 0.4)) * ropa * e["corre"])
            put(campo(abre(x, 0.9 * e["lado"], 0.75), 1, 0.2), e["t"], lu + cerca(e["m"], 4.5) + 20 * np.log10(e["f"]), pi, nombre if i == 0 else None)
    PS = ESC["pasos"]
    pasos([e for e in PS["vet"] if e["t"] < TB.cambioE - 0.9], -19.5, "la carrera de ella, por la izquierda", "medio", 0.6, 300)
    pasos([e for e in PS["vet"] if e["t"] >= TB.cambioE - 0.9], -26.0, "ella: a la alfombra, y un pasito por fusible", "golpes", 0.0, 340)
    pasos(PS["compa"], -19.5, "la carrera del tercero, por la derecha", "medio", 0.5, 380)
    pasos([e for e in PS["nov"] if e["t"] < TB.seVa - 1.5], -24.0, "el joven entra con la cizalla", "golpes", 0.2, 420)
    pasos([e for e in PS["nov"] if e["t"] >= TB.seVa - 1.5], -23.0, "el joven vuelve con la banqueta", "golpes", 0.3, 460)
    pasos(PS["victima"], -22.5, "los pasos torpes de él", "golpes", 0.0, 500)

    # ============================================================ 3 · FRASE 1: el arco, los tirones y ¡a la banqueta!
    pm = 0.8 * lado("mano", 0)
    x = suma(pan(arco(0.75, 101, 1.0, 0.16), pm), abre(np.tanh(0.7 * zas(0.5, 103, 98, 0.09, 0.5)) * 0.8, pm))
    x = x * cl(np.arange(len(x)) / SR / 0.0015)[:, None]                                               # sin escalón en el enlace
    put(campo(x, 1, 0.25), 0.0, -12.5, "libre", "fotograma 0: el arco en la mano", corta=0.75, fo=0.4)
    for i, q in enumerate(TB.tirones):     # tira, y no se abre: el cable da en su grapa y el arco crepita
        pp = 0.8 * lado("mano", q)
        put(pan(tela(0.30, 111 + 3 * i, 0.4, 1.0, lambda u: np.exp(-((u - 0.35) / 0.22) ** 2)).mean(1), pp), q - 0.04, -25.0, "medio")
        x = suma(pan(modos(0.35, [(430, 1.0, 0.030), (905, 1.0, 0.034), (1640, 0.8, 0.024), (2870, 0.5, 0.014), (4300, 0.25, 0.007)], 117 + i, 0.0003, 1.4), pp), pan(arco(0.40, 121 + i, 0.5, 0.15), pp) * 0.55)
        put(campo(x, 1, 0.2), q + 0.14, -19.0 + i, "libre", ("un tirón: el cable, en la grapa", "otro, y no se suelta")[i], corta=0.45, fo=0.15)
    for i, e in enumerate(ESC["golpecitos"]):
        put(campo(abre(tablero(131 + 3 * i, 1.06, 0.4), 0.8 * e["lado"]), 1, 0.12), e["t"], -23.5 + cerca(e["m"]), "medio", "prueba la banqueta con la bota: toc, toc" if i == 0 else None)
    pp = 0.8 * lado("banqueta", TB.sube)
    d = max(0.3, TB.planta - TB.sube)
    put(abre(tela(d, 141, 0.5, 0.9, lambda u: np.sin(np.pi * u ** 0.8)), pp), TB.sube, -25.5, "medio", "se impulsa")
    put(pan(chirria(0.16, 620, 900, 143), pp), TB.sube + 0.05, -28.0, "medio")
    x = suma(tablero(145, 1.0, 1.3), luego(tablero(148, 1.05, 1.0), 0.034) * 0.75, luego(tela(0.25, 151, 0.5, 1.0, lambda u: np.exp(-u / 0.3)), 0.05) * 0.3)
    put(campo(abre(x, pp, 0.5), 1, 0.3), TB.planta, -13.5, "libre", "¡TOC!: los dos pies, encima de la banqueta", corta=0.6, fo=0.25)

    # ============================================================ 4 · FRASE 2: no pueden cortar la luz
    pp = lado("vet", TB.frena)
    put(campo(pan(chirria(0.24, 900, 560, 161), 0.9 * pp) + abre(tela(0.24, 163, 0.5, 1.0), pp) * 0.4, 1, 0.2), TB.frena - 0.17, -21.5, "medio", "frenazo: la suela en la losa")
    for i, q in enumerate(TB.busca):       # la maneta asoma, y la retira deprisa: no lo puede tocar
        pp = 0.8 * lado("vet", q)
        x = suma(barrido(0.20, 900 * 2.4 ** (seg(0.20) / 0.20) * (1 + 0.5 * i), 0.5, 171 + i) * (np.sin(np.pi * seg(0.20) / 0.20) ** 1.3)[:, None] * 0.8, luego(modos(0.12, [(760, 1, 0.014), (1480, 0.8, 0.009), (2600, 0.4, 0.005)], 175 + i, 0.0004, 0.8), 0.13))
        put(campo(abre(x, pp), 1, 0.12), q - 0.02, -23.0, "medio", ("busca hueco por debajo del brazo", "y por encima")[i])
        put(abre(tela(0.16, 181 + i, 0.2, 0.8), pp), q + 0.24, -27.0, "medio")
    put(abre(suma(tela(0.40, 185, 0.6, 0.7), luego(marimba(50, 0.4, 0.2), 0.06) * 0.7), 0.8 * lado("vet", TB.rinde)), TB.rinde, -26.0, "medio", "baja la maneta: no hay hueco")
    fallo_ = lambda s, d=0.26: suma(meec((196, 185, 147), d, s, 1.1), madera(43, 0.25, s + 1) * 0.6)  # noqa: E731
    put(campo(fallo_(191), 1, 0.12), R_.xLuz, -21.5, "libre", "NO PUEDEN CORTAR: ✗", corta=0.28, fo=0.08)
    for j, i in enumerate((2, 1, 0)):      # los tres fusibles, dibujados a través de él: tres notas (las de las farolas)
        put(campo(pan(suma(marimba(FAR[i] + 12, 0.5, 0.7), campana(FAR[i] + 24, 0.4, 0.09, 0.4) * 0.3), 0.8 * lado(f"fus{i}", TB.tapa)), 1, 0.15), TB.tapa + 0.09 * j, -22.0, "tono", "los tres fusibles, detrás de él" if j == 0 else None)
    put(campo(est(madera(62, 0.3, 197)), 1, 0.12), R_.fusibles, -25.5, "tono", "LOS FUSIBLES")
    put(campo(abre(suma(en_goma(201, 0.8), luego(en_goma(203, 0.7), 0.12) * 0.5, luego(tela(0.3, 205, 0.9), 0.05) * 0.4), -0.6), 1, 0.3), TB.rollo[0] + 0.55 * (TB.rollo[1] - TB.rollo[0]), -31.0, "golpes", "deja el rollo en el suelo")

    # ============================================================ 5 · FRASE 3: si lo agarra… los dos
    pp = 0.8 * lado("compa", TB.sujeta)
    x = suma(tiron(0.40, 211, 0.9), color(int(0.12 * SR), [(110, -4), (240, 0), (700, -5), (2500, -13)], 214, junto=0.8) * np.exp(-seg(0.12) / 0.022)[:, None] * 1.3, luego(tela(0.35, 215, 0.3, 1.2, lambda u: np.exp(-u / 0.3)), 0.03) * 0.7)
    put(campo(abre(x, pp), 1, 0.2), TB.sujeta, -15.0, "libre", "¡NO!: el agarrón", corta=0.45, fo=0.2)
    put(campo(fallo_(217, 0.30), 1, 0.12), R_.noToques + 0.10, -18.5, "libre", "NO LO TOQUES: ✗", corta=0.32, fo=0.08)

    def siseo(a, b, k, f, sitio, seed, lu, nombre):   # LA DISCONTINUA: aire que se rasga a trocitos; f(p): por dónde va, en Hz
        d = b - a
        t = seg(d)
        p = np.interp(a + t, tk, np.array(CUR[k]))
        rayas = 0.25 + 0.75 * sm(0.30, 0.62, 0.5 + 0.5 * np.sin(PI2 * np.cumsum(13 + 9 * p) / SR))
        ph = PI2 * np.cumsum(f(p)) / SR
        x = barrido(d, 3.2 * f(p), 0.40, seed, 1) * (0.35 + 0.65 * np.abs(np.sin(PI2 * 50 * t)) ** 3) + 0.40 * np.tanh(1.6 * np.sin(ph) + 0.8 * np.sin(2.01 * ph))
        put(campo(pan(x * rayas * cl(t / 0.04) * cl((d - t) / 0.012), 0.8 * np.interp(a + t, tk, np.array(LADO[sitio]))), 1, 0.12), a, lu, "medio", nombre, fo=0.05)
    # sube por el brazo hasta el hombro y baja por el cuerpo hasta el suelo
    siseo(TB.linea[0], TB.linea[1], "compa", lambda p: 330 * 2 ** np.interp(p, (0, 0.38, 1), (0.0, 1.25, -0.9)), "compa", 221, -20.5, "lo que podría pasar: por el brazo y hasta el suelo")
    for q, m, s, n in ((R_.uno, 67, "hombre", "«1»"), (R_.dos, 70, "compa", "«2»: por los dos")):
        put(campo(pan(suma(marimba(m, 0.6, 0.8), marimba(m - 12, 0.6, 0.4) * 0.6, madera(m, 0.3, 225) * 0.4), 0.6 * lado(s, q)), 1, 0.15), q, -19.0, "libre", n, corta=0.5, fo=0.2)
    pp = 0.8 * lado("compa", TB.palmas)
    put(campo(abre(suma(tiron(0.30, 231, 0.35), luego(bota(233, 0.8), 0.13) * 0.5), pp), 1, 0.15), TB.palmas, -21.0, "medio", "retira la mano de golpe")

    # ============================================================ 6 · FRASE 4: LA BANQUETA LE CORTA EL PASO
    put(pan(fibra(0.34, 241).astype(float), 0.8 * lado("nov", TB.bajaPertiga[0])), TB.bajaPertiga[0] + 0.05, -31.0, "golpes", "coge la pértiga (no se ve)")
    put(campo(placa(55, 243), 1, 0.12), T.banqueta4 - 0.04, -24.0, "tono", "BANQUETA AISLANTE")
    siseo(TB.lineaN[0], TB.lineaN[1], "joven", lambda p: 560 * 2 ** (-1.5 * p), "nov", 245, -21.5, "la discontinua baja por el joven")
    pp = 0.8 * lado("banqueta", TB.muere)
    for i, (q, m) in enumerate(zip(TB.patas, (62, 65, 61, 66))):      # tantea las cuatro patas: ninguna nota casa con la anterior
        x = suma(marimba(m, 0.35, 0.9), pan(arco(0.14, 251 + i, 0.35, 0.04), 0) * 0.45, est(madera(m - 12, 0.2, 255 + i)) * 0.5)
        put(campo(abre(x, pp + 0.35 * (-1, 1, -1, 1)[i]), 1, 0.1), q, -19.5 + 0.4 * i, "libre", "tantea las patas: una, dos, tres, cuatro" if i == 0 else None, corta=0.22, fo=0.10)
    t = seg(0.11)
    x = barrido(0.11, 1500 * 0.12 ** (t / 0.11), 0.6, 261, 1) * (1 - t / 0.11) ** 0.7 + 0.9 * np.sin(PI2 * np.cumsum(420 * 0.16 ** (t / 0.11)) / SR) * (1 - t / 0.11)
    put(pan(x, pp), TB.muere - 0.03, -20.0, "libre", "se ahoga: y SILENCIO", fo=0.02)
    q = max(R_.bien + 0.12, TB.muere + 0.30)
    x = suma(marimba(74, 0.5, 0.9), luego(suma(campana(79, 0.9, 0.24, 0.6), marimba(79, 0.6, 0.8), campana(91, 0.6, 0.10, 0.3) * 0.4), 0.075))
    put(campo(abre(x, 0.5 * pp), 1, 0.2), q, -17.0, "libre", "✓ NO PASA", corta=0.8, fo=0.4)

    # ============================================================ 7 · FRASE 5: guantes, pértiga… ¡Y FUERA!
    pp = 0.8 * lado("nov", T.guantes)
    put(campo(placa(59, 271), 1, 0.12), R_.guantes, -24.0, "tono", "GUANTES DIELÉCTRICOS")
    put(campo(pan(chirria(0.20, 520, 780, 273), pp), 1, 0.08), ESC["aprieta"][0]["t"] - 0.10, -23.0, "medio", "la goma de los guantes aprieta el tubo")
    put(campo(pan(chirria(0.13, 760, 600, 275), pp), 1, 0.08), ESC["aprieta"][1]["t"] - 0.07, -25.0, "medio")
    put(campo(placa(62, 277), 1, 0.12), R_.pertiga, -24.0, "tono", "PÉRTIGA AISLANTE")
    d = TB.gancho[1] - TB.gancho[0]
    put(campo(pan(fibra(d, 281), 0.8 * lado("gancho", TB.gancho[0])), 1, 0.12), TB.gancho[0], -22.0, "medio", "la pértiga entra: roza la fibra")
    pp = 0.8 * lado("gancho", TB.gancho[1])
    x = suma(modos(0.25, [(290, 1, 0.028), (560, 0.9, 0.020), (1120, 0.6, 0.011), (2100, 0.3, 0.005)], 285, 0.0008, 0.7), tela(0.28, 287, 0.5, 1.0, lambda u: np.exp(-u / 0.3)) * 0.8)
    put(campo(abre(x, pp), 1, 0.15), TB.gancho[1], -19.0, "libre", "el gancho abraza la cintura", corta=0.35, fo=0.15)
    d = max(0.12, TB.suelta - TB.gancho[1] - 0.12)      # se tensa todo: la fibra cruje y el aire se encoge
    t = seg(d)
    x = barrido(d, 420 * 6 ** ((t / d) ** 1.5), 0.6, 291, 1) * (0.1 + 0.9 * (t / d) ** 2) + 0.7 * chirria(d, 260, 430, 292) * (t / d)
    put(pan(x * cl((d - t) / 0.006), pp), TB.suelta - d, -21.0, "medio", "tira: todo se tensa", fo=0.006)
    # LA MANO SE ABRE: el arco que se parte, el latigazo y el golpe grande
    pp = 0.6 * lado("mano", TB.suelta)
    x = np.tanh(0.75 * zas(1.1, 301, 66, 0.20, 1.2)) * 1.25
    x += color(len(x), [(90, -4), (200, 0), (600, -2), (1800, -5), (5000, -9)], 303, junto=0.5) * (np.exp(-seg(1.1) / 0.075) * cl(seg(1.1) / 0.0008))[:, None] * 0.8
    pega_l(x, pan(arco(0.55, 305, 1.6, 0.10), pp), 0.0, 1.25)
    pega_l(x, tiron(0.6, 307, 1.3), 0.018, 0.75)
    for i, (m, a_) in enumerate(((43, 1.0), (50, 0.7), (55, 0.8), (62, 0.5))):      # y un sol que se abre debajo: fuera de peligro
        pega_l(x, est(bajo(m, 0.8, 1.6)), 0.004, 0.35 * a_)
    put(campo(np.tanh(1.1 * x), 1, 0.45), TB.suelta, -7.5, "libre", "¡FUERA!: la mano se abre", corta=1.0, fo=0.6)
    pp = 0.8 * lado("hombre", TB.recibe)
    x = suma(color(int(0.25 * SR), [(80, -4), (170, 0), (420, -2), (1100, -10), (3000, -20)], 311, junto=0.8) * np.exp(-seg(0.25) / 0.040)[:, None] * 1.3, tela(0.45, 313, 0.6, 1.0, lambda u: np.exp(-u / 0.4)), luego(bota(315, 0.8), 0.09) * 0.4)
    put(campo(abre(x, pp), 1, 0.2), TB.recibe, -19.5, "libre", "lo recogen en brazos", corta=0.5, fo=0.2)

    # ============================================================ 8 · FRASE 6: LA PINZA. Aún pasa corriente
    put(campo(suma(marimba(67, 0.4, 0.6), est(madera(55, 0.3, 321)) * 0.6), 1, 0.12), R_.pinza, -23.5, "tono", "PINZA AMPERIMÉTRICA")
    t = seg(0.30)
    x = suma(tela(0.30, 325, 1.0, 0.8, lambda u: u ** 0.7 * (1 - u) ** 0.3) * 0.8 + barrido(0.30, 260 * 3 ** (t / 0.30), 0.7, 327) * (t / 0.30)[:, None] * 0.6, luego(suma(en_goma(329, 0.9), color(int(0.10 * SR), [(200, -3), (600, 0), (1800, -4), (5000, -14)], 331, junto=0.6) * np.exp(-seg(0.10) / 0.016)[:, None]), 0.29) * 1.4)
    put(campo(abre(x, 0.8 * lado("alfombra", TB.alfombra)), 1, 0.2), TB.alfombra - 0.29, -22.0, "medio", "la alfombra de goma se extiende: ¡plaf!")
    e = ESC["gatillo"]
    put(campo(pan(modos(0.12, [(1180, 1, 0.010), (2240, 0.8, 0.007), (3900, 0.4, 0.004)], 335, 0.0003, 0.8), e["lado"]), 1, 0.08), e["t"], -25.0, "golpes", "el gatillo de la pinza")
    pp = 0.8 * lado("mano", TB.cierra)
    x = suma(modos(0.25, [(640, 1, 0.022), (1310, 1.0, 0.018), (2450, 0.8, 0.011), (4200, 0.4, 0.006)], 337, 0.0002, 1.6), luego(modos(0.2, [(700, 1, 0.014), (1500, 0.8, 0.010)], 338, 0.0003, 0.9), 0.022) * 0.5)
    put(campo(pan(x, pp), 1, 0.12), TB.cierra, -14.5, "libre", "la mordaza: ¡clac!", corta=0.3, fo=0.1)
    d = 0.60                               # la cifra sube: tictictic, y dos pitidos
    amp = np.array(CUR["amp"]) / 18.6
    x, q, i = np.zeros((int(0.9 * SR), 2)), 0.0, 0
    while q < d:
        v = en(amp, TB.amp + q)
        pega_l(x, modos(0.08, [(hz(67 + 19 * v), 1, 0.016), (hz(79 + 19 * v), 0.4, 0.008)], 341 + i, 0.0006, 0.25), q, 0.55 + 0.45 * v)
        q, i = q + 0.048, i + 1
    put(campo(abre(x, pp), 1, 0.08), TB.amp, -22.0, "medio", "la cifra sube a 18,6 A")
    t = seg(0.075)
    pit = suma(*[luego(np.tanh(2.0 * np.sin(PI2 * hz(87) * t) + 0.5 * np.sin(PI2 * hz(94) * t)) * cl(t / 0.003) * cl((0.075 - t) / 0.008), 0.125 * j) for j in range(2)])
    put(campo(abre(pit, pp), 1, 0.1), max(TB.amp + 0.62, TB.niega - 0.08), -15.0, "libre", "pi-pi: ¡aún pasa!", corta=0.30, fo=0.03)

    # ============================================================ 9 · FRASE 7: LOS TRES FUSIBLES
    pp = 0.7 * lado("vet", TB.abre)
    put(campo(abre(suma(modos(0.15, [(900, 1, 0.014), (1900, 0.8, 0.009), (3300, 0.4, 0.005)], 351, 0.0003, 1.0), luego(tela(0.35, 353, 0.4), 0.05) * 0.7), pp), 1, 0.12), TB.abre, -24.0, "medio", "suelta la pinza")
    put(campo(abre(suma(modos(0.2, [(1640, 0.8, 0.020), (2520, 1.0, 0.022), (3900, 0.6, 0.012)], 355, 0.0002, 0.8), luego(modos(0.2, [(1640, 0.8, 0.020), (2520, 1.0, 0.022), (3900, 0.6, 0.012)], 356, 0.0002, 0.8) * 0.7, 0.06)), pp), 1, 0.1), TB.abre + 0.55 * (TB.vaFusible[1] - TB.abre), -26.0, "golpes", "la maneta, del cinturón")
    put(campo(placa(64, 361), 1, 0.12), T.alfombra - 0.05, -24.0, "tono", "ALFOMBRA AISLANTE")
    put(campo(placa(67, 363), 1, 0.12), T.saca - 0.01, -24.5, "tono", "EXTRACTOR DE FUSIBLES")
    for j, i in enumerate((2, 1, 0)):
        q, gr, pp = TB.sale[i], (1.0, 0.90, 0.80)[j], 0.7 * lado(f"fus{i}", TB.sale[i])
        e = ESC["muerde"][i]
        put(campo(pan(modos(0.15, [(820 * gr, 1, 0.014), (1560 * gr, 0.9, 0.010), (2900 * gr, 0.5, 0.006), (380, 0.5, 0.016)], 371 + j, 0.0003, 1.0), 0.8 * e["lado"]), 1, 0.12), e["t"], -23.0, "medio", "la maneta muerde" if j == 0 else None)
        x = suma(pan(clac(381, gr), pp), pan(arco(0.12, 385 + j, 0.6, 0.02), pp) * 0.5)
        if j == 2:                         # el último: con él se para todo
            x = suma(x, np.tanh(0.8 * zas(0.7, 391, 58, 0.17, 0.4)) * 0.75, pan(clac(395, 0.62), pp) * 0.7)
        put(campo(x, 1, 0.30), q, (-15.5, -15.0, -12.0)[j], "libre", ("¡CLAC!: el primero", "¡CLAC!: el segundo", "¡CLAC!: el tercero, y SE PARA TODO")[j], corta=0.5 if j < 2 else 0.7, fo=0.2 if j < 2 else 0.35)
        put(campo(pan(uuum(FAR[i], 0.52 + 0.08 * j, 0.22 + 0.03 * j), 0.8 * lado(f"farola{i}", q)), 1, 0.6), q + 0.02, (-20.5, -19.5, -18.0)[j], "medio", ("una farola menos: uuum", "otra", "la última, la más grave")[j], fo=0.3)
        e = ESC["caen"][i]                 # porcelana en la goma: sorda, y medio bote
        x = suma(filtra(modos(0.2, [(430, 1, 0.022), (820, 0.9, 0.015), (1530, 0.5, 0.009)], 401 + j, 0.001, 0.8), None, 2600), en_goma(405 + j) * 0.7)
        put(campo(abre(suma(x, luego(x * 0.3, 0.085)), 0.8 * e["lado"]), 1, 0.12), e["t"], -24.0, "golpes", "cae en la alfombra" if j == 0 else None)

    # ============================================================ 10 · FRASE 8: LA TRAMPA. 25 contra 1
    x = suma(marimba(67, 0.4, 0.9), luego(suma(marimba(61, 0.7, 0.9), madera(49, 0.4, 501) * 0.6), 0.12))
    put(campo(x, 1, 0.2), R_.trampa, -21.0, "libre", "TRAMPA DE EXAMEN: tolón", corta=0.6, fo=0.25)
    put(campo(placa(59, 503), 1, 0.12), T.cizalla - 0.03, -24.5, "tono", "CIZALLA AISLANTE")
    pp = 0.8 * lado("mano", TB.corta)
    put(pan(chirria(0.16, 420, 640, 505), pp), TB.corta - 0.17, -27.0, "medio", "las cuchillas aprietan")
    x = suma(modos(0.45, [(780, 0.8, 0.045), (1690, 1.0, 0.060), (2740, 0.9, 0.050), (4380, 0.6, 0.030), (6900, 0.3, 0.014)], 507, 0.0002, 2.0), est(modos(0.3, [(210, 1, 0.030), (460, 0.9, 0.020), (910, 0.6, 0.012)], 509, 0.0005, 0.8)) * 0.9, luego(madera(50, 0.3, 511), 0.035) * 0.7)
    put(campo(pan(x.mean(1), pp), 1, 0.2), TB.corta, -14.5, "libre", "¡CHAC!: el tajo", corta=0.4, fo=0.2)
    put(campo(pan(modos(0.2, [(320, 1, 0.02), (640, 0.8, 0.014), (1500, 0.3, 0.006)], 513, 0.001, 0.5), pp), 1, 0.12), TB.corta + 0.16, -27.0, "golpes", "la punta del cable, contra la chapa")
    ESCALA = [50 + 12 * (g // 7) + (0, 2, 4, 5, 7, 9, 10)[g % 7] for g in range(25)]                    # de re a sol, tres octavas y media más arriba: en sol mayor, acaba en su sitio
    toc = lambda m, s, k=1.0: suma(madera(m, 0.22, s), en_goma(s + 1) * 0.30 * k, marimba(m + 12, 0.25, 0.4) * 0.30)  # noqa: E731
    for i, e in enumerate(ESC["bloques"]):
        u = i / 24
        x = toc(ESCALA[i], 521 + i, 1 - u)
        if i == 24:                        # arriba del todo, con «voltios»
            x = suma(x, campana(91, 0.9, 0.22, 0.8), campana(98, 0.8, 0.14, 0.5) * 0.4, marimba(79, 0.6, 0.8) * 0.7)
        put(campo(abre(x, 0.8 * e["lado"]), 1, 0.15 + 0.2 * u), e["t"], (-20.5 + 2.5 * u + cerca(e["m"], 5.5)) if i < 24 else -15.0, "libre", "25 bloques: el primero" if i == 0 else "el 25, por encima del tejado" if i == 24 else None, corta=0.20 if i < 24 else 0.8, fo=0.08 if i < 24 else 0.5)
    put(abre(suma(tela(0.40, 561, 0.4, 0.9), luego(modos(0.12, [(1180, 1, 0.012), (2050, 0.6, 0.008)], 563, 0.0004, 0.6), 0.30) * 0.3), 0.7 * lado("vet", TB.gira)), TB.gira + 0.06, -27.0, "medio", "ella se vuelve con la maneta en alto")
    put(campo(placa(55, 565), 1, 0.12), R_.extractor, -25.5, "tono", "EXTRACTOR DE FUSIBLES, otra vez")
    e = ESC["uno"]                         # UNO. Solo, seco, el mismo toc que el primero de la columna
    x = suma(toc(50, 521, 1.0), tablero(567, 1.25, 0.5) * 0.35)
    put(pan(filtra(x, 120, None, 1).mean(1), 0.6 * e["lado"]), e["t"], -17.5, "libre", "UN bloque: toc", corta=0.16, fo=0.06)

    # ============================================================ 11 · FRASE 9: LA PREGUNTA
    pp = 0.8 * lado("lavadora", TB.helada)
    put(campo(pan(tela(0.22, 571, 0.2, 0.9, lambda u: np.exp(-u / 0.3)).mean(1), pp + 0.1), 1, 0.2), TB.helada - 0.04, -25.0, "medio", "ella se queda helada")
    for i, q in enumerate(ESC["pregunta"]):
        x = suma(madera((55, 59, 62)[i % 3], 0.4, 581 + i), marimba((67, 71, 74)[i % 3], 0.5, 0.7) * 0.8)
        put(campo(x, 1, 0.2), q["t"], (-22.0, -21.5, -19.0)[i % 3], "libre", q["w"], corta=0.5, fo=0.2)
    put(campo(pan(globito(330), -0.1)), T.comenta - 0.03, -18.0, "libre", "COMENTA: pop, pop")
    put(campo(pan(globito(470), 0.12)), T.comenta + 0.065, -19.0, "libre")

    # ============================================================ 12 · FRASE 10: EL PORTAZO, las farolas y LA MARCA
    d = TB.golpe - TB.cierran
    t = seg(d)
    u = t / d
    x = chirria(d * 0.8, 210, 330, 601) * 0.5
    y = barrido(d, 180 * 9 ** (u ** 1.8), 0.75, 603) * (0.08 + 0.92 * u ** 2.6)[:, None]
    y[:len(x)] += est(x) * 0.35
    put(y * cl((d - t) / 0.008)[:, None], TB.cierran, -18.5, "medio", "las dos hojas vienen: aire y goznes", fo=0.008)
    t = seg(0.9)
    x = suma(pan(chapa(0.9, 611, 1.0), -0.35), pan(chapa(0.9, 613, 1.07), 0.35) * 0.9, np.tanh(0.8 * zas(0.9, 615, 60, 0.15, 1.0)) * 1.3)
    x += color(len(x), [(100, -4), (260, 0), (800, -2), (2400, -4), (7000, -11)], 617, junto=0.4) * (np.exp(-seg(len(x) / SR)[:len(x)] / 0.040) * cl(seg(len(x) / SR)[:len(x)] / 0.0005))[:, None] * 1.3
    for j, g in ((0.075, 0.42), (0.145, 0.20)):      # y tiembla en su marco
        pega_l(x, chapa(0.4, 619 + int(100 * j), 1.12, 0.5), j, g)
    put(campo(np.tanh(0.9 * x), 1, 0.5), TB.golpe, -12.0, "libre", "¡EL PORTAZO!", corta=0.50, fo=0.34)      # cae 0,03 s antes de «¡Bomberados!»: seco y corto, que se entienda la marca
    for i, m in enumerate(FAR):            # una por una, las farolas: el contactor y su nota
        q = TB.golpe + 0.03 + 0.05 * i
        x = suma(clac(631 + i, 1.05) * 0.4, campana(m + 24, 0.9, 0.20, 0.7), marimba(m + 12, 0.5, 0.6) * 0.5)
        put(campo(abre(x, 0.8 * lado(f"farola{i}", q)), 1, 0.4), q + 0.06, -21.0 + i, "tono", "vuelven las farolas, una por una" if i == 0 else None, fo=0.3)
    # ¡BOMBERADOS!: el acorde grande de la marca, en el sol del zumbido
    d = 2.2
    x = acorde(((43, 1.0), (50, 0.8), (55, 0.9), (59, 0.8), (62, 0.9), (67, 0.9), (71, 0.7), (74, 0.6), (79, 0.45), (83, 0.3)), d, 0.75, 1.5, 0.004, 715, 0.8, 11) * 0.8 + est(chapon(43, d, 716, 0.8, 0.8)) * 0.7
    for i, (m, a_) in enumerate(((74, 0.9), (79, 0.8), (83, 0.8), (86, 0.8), (91, 0.5))):
        pega_l(x, pan(campana(m, 1.7, 0.55), (-1) ** i * 0.17 * i), 0.004 * i, a_ * 0.9)
    put(campo(np.tanh(0.45 * x), 1, 0.5), TB.marca, -13.5, "libre", "¡BOMBERADOS!: el acorde grande", corta=d, fo=1.0)
    put(brillo(0.8, 719, 24, 91), TB.marca + 0.12, -25.5, "tono", "brillo en BOMBERADOS")
    put(campo(suma(campana(71, 1.0, 0.30), pan(campana(74, 1.0, 0.30), -0.4) * 0.8, pan(campana(83, 0.8, 0.2), 0.4) * 0.4), 1, 0.4), TB.lema, -22.5, "tono", "la app para opositar a bombero", fo=0.35)
    a, b = max(T.adiccion - 0.35, TB.precio - 1.4), TB.precio                                          # sube hacia el precio
    d = b - a
    t = seg(d)
    u = t / d
    x = acorde(((50, 0.8), (57, 0.8), (62, 0.8), (66, 0.7), (69, 0.6), (74, 0.5)), d, 9, 1.0, 0.05, 731) * (0.2 + 0.8 * u ** 1.6)[:, None]
    x += barrido(d, 500 * 12 ** (u ** 1.4), 0.6, 732) * (3.2 * u ** 3)[:, None]
    put(x * cl((d - t) / 0.012)[:, None], a, -24.0, "medio", "empuja hacia el precio", fo=0.012)
    d = 1.9                                # 11,90 €: cae con peso
    x = est(chapon(55, d, 751, 1.3, 0.9)) + est(chapon(43, d, 752, 0.9, 0.7)) * 0.7 + acorde(((43, 0.9), (55, 0.8), (62, 0.7), (67, 0.8), (71, 0.7), (74, 0.6), (79, 0.5)), d, 0.55, 1.6, 0.003, 753) * 0.55 + np.tanh(0.8 * zas(d, 754, 70, 0.15, 1.1)) * 1.1
    for i, (m, a_) in enumerate(((79, 0.8), (86, 0.9), (91, 0.9), (95, 0.7))):
        pega_l(x, pan(campana(m, 1.6, 0.5, 0.9), (-1) ** i * 0.2 * i), 0.003 * i, a_ * 0.8)
    pega_l(x, chapa(0.5, 757, 1.05, 0.6), 0.0, 0.5)
    pega_l(x, brillo(0.5, 758, 18, 91), 0.12, 0.22)
    put(campo(np.tanh(0.55 * x), 1, 0.45), TB.precio, -12.0, "libre", "11,90 €: ¡GOLPE!", corta=d, fo=0.9)
    d = 2.2                                # AL MES: la campana
    x = est(chapon(55, d, 763, 1.6, 1.0)) * 0.6 + np.tanh(zas(d, 764, 84, 0.09, 0.9)) * 0.6
    for i, (m, a_, tau) in enumerate(((67, 0.8, 0.5), (74, 0.8, 0.6), (79, 1.0, 0.8), (83, 0.8, 0.8), (86, 0.85, 0.9), (91, 0.7, 0.9), (95, 0.45, 0.8), (98, 0.35, 0.7))):
        pega_l(x, pan(campana(m, d - 0.1, tau, 0.8), (-1) ** i * 0.09 * i), 0.004 * i, a_ * 0.42)
    pega_l(x, brillo(0.8, 766, 34, 91), 0.10, 0.22)
    put(campo(np.tanh(x * 0.62), 1, 0.4), TB.mes, -13.0, "libre", "AL MES: campana de oro", corta=2.0, fo=1.0)

    # ============================================================ 13 · FRASE 11: ¡MÁNDASELO!… y vuelve a empezar
    a, b = R_.avion
    d = max(0.5, b - a)
    t = seg(d)
    u = t / d
    x = barrido(d, 700 * 4.5 ** np.sin(np.pi * u ** 0.6), 0.55, 771, 1) * (np.sin(np.pi * u ** 0.45) ** 1.3) * (0.78 + 0.22 * np.sin(PI2 * 19 * t))
    x = pan(x, np.interp(u, (0, 0.4, 1), (-0.45, -0.6, 0.8 * lado("hombre", b))))
    pega_l(x, chasca(0.09, lambda u: 1, 260, 773, (1800, 6500), (0.0004, 0.0016), 0.2, 0.1)[: int(0.09 * SR)] * 0.5, 0)
    put(x, a, -20.5, "medio", "¡mándaselo!: el avión de papel", fo=0.05)
    pp = 0.8 * lado("nov", TB.saluda)
    put(campo(abre(suma(tela(0.35, 781, 0.4, 1.0), luego(tablero(783, 1.08, 0.3), 0.20) * 0.5), pp), 1, 0.12), TB.saluda + 0.08, -23.0, "medio", "nos enseña la banqueta")
    e = ESC["visera"]
    put(campo(pan(modos(0.14, [(640, 1, 0.016), (1380, 0.8, 0.010), (2700, 0.4, 0.005)], 787, 0.0004, 0.9), 0.8 * e["lado"]), 1, 0.12), e["t"], -25.0, "medio", "se baja la pantalla del casco")
    # las puertas se abren de golpe y el zumbido sale a la calle
    d = max(0.3, TB.abiertas - TB.abren)
    t = seg(d)
    x = suma(pan(chapa(0.5, 791, 1.1, 0.5), 0) * 0.9, modos(0.25, [(1250, 1, 0.018), (2100, 0.8, 0.013), (3600, 0.5, 0.007), (480, 0.9, 0.022)], 793, 0.0002, 1.6) * 0.8)
    put(campo(x, 1, 0.3), TB.abren, -16.5, "libre", "¡las puertas!: la cerradura salta", corta=0.4, fo=0.2)
    put(barrido(d, 1300 * 0.22 ** (t / d), 0.7, 795) * (np.exp(-t / (0.45 * d)) * cl(t / 0.02))[:, None], TB.abren + 0.01, -21.0, "medio", "el aire de las dos hojas", fo=0.05)
    for i, pp in enumerate((-0.55, 0.55)):
        put(campo(pan(chapa(0.6, 797 + i, 1.0 + 0.07 * i, 0.8), pp), 1, 0.4), TB.abiertas + 0.030 * i, -19.0 - 1.5 * i, "libre", "y dan en la fachada" if i == 0 else None, corta=0.45, fo=0.25)
    pp = 0.8 * lado("mano", TB.vuelveE)
    put(campo(suma(pan(arco(0.70, 801, 0.9, 0.22), pp), np.tanh(0.8 * zas(0.6, 803, 62, 0.15, 0.2)) * 0.6), 1, 0.25), TB.vuelveE + 0.06, -17.0, "libre", "otra vez pegado al cable", corta=0.7, fo=0.4)
    pp = 0.8 * lado("banqueta", TB.pon)
    put(campo(abre(suma(tablero(811, 1.05, 0.9), luego(tablero(814, 1.12, 0.5), 0.030) * 0.5, en_goma(817) * 0.5), pp), 1, 0.25), TB.pon, -19.5, "libre", "planta la banqueta: ¡toc!", corta=0.45, fo=0.2)
    put(campo(abre(suma(tablero(821, 1.0, 1.0), bota(823, 0.8) * 0.4), pp), 1, 0.25), TB.pie, -19.5, "libre", "y la bota encima", corta=0.45, fo=0.2)
    d = T.end - R_.final                   # entran los dos rótulos y el arco coge aire: su chasquido es el del fotograma 0
    t = seg(d)
    put(pan(filtra(rnd(831).standard_normal(len(t)), 1500, 9000, 1) * np.abs(np.sin(PI2 * 50 * t)) ** 4 * (t / d) ** 2 * cl((d - t) / 0.003), 0.8 * lado("mano", T.end - 0.05)), R_.final, -24.0, "medio", "el arco coge aire… y vuelve a empezar", fo=0.003)

    # ============================================================ 14 · EL CUERPO MUSICAL: muy poco, y siempre debajo del zumbido. En la 4 y en la 8, nada: allí mandan el silencio y los bloques
    mus = pista["musica"]

    def nota(x, at, lu, p=0.0):
        x = pan(x, p) if x.ndim == 1 else x
        pega(mus, x * dB(lu - lufs(x)), at)

    def rejilla(a, b, paso):              # golpes de a hasta b, ajustados para que b caiga justo en uno
        n = max(1, int(round((b - a) / paso)))
        return [a + (b - a) * i / n for i in range(n)], (b - a) / n
    G, h = rejilla(0.0, TB.toca, 0.47)     # un corazón grave, a dos golpes; cada frase, un poco más arriba
    for i, q in enumerate(G):
        for dq, g in ((0, 0), (0.17, -3.5)):
            nota(bajo(43 if q < TB.frena else 44 if i % 4 == 3 else 43, 0.30, 0.6), q + dq, -28.5 + 2.5 * i / len(G) + g)
    q = T.end - h
    while q > TB.abiertas - 0.05:          # el final es el mismo latido, que ya viene
        for dq, g in ((0, 0), (0.17, -3.5)):
            nota(bajo(43, 0.30, 0.6), q + dq, -28.5 + g)
        q -= h
    G, h = rejilla(R_.guantes, TB.suelta, 0.36)      # de los guantes al tirón, cada vez más juntos y más arriba
    for i, q in enumerate(G):
        u = i / len(G)
        nota(bajo((43, 43, 46, 48, 49, 50)[min(5, int(6 * u))], 0.28, 0.7 + 0.5 * u), q, -27.5 + 4 * u)
        nota(bajo(43, 0.22, 0.5), q + h / 2, -31.0 + 4 * u)
    G, h = rejilla(TB.abre, TB.sale[2], 0.44)        # hacia los fusibles
    for i, q in enumerate(G):
        nota(bajo(43, 0.30, 0.5), q, -29.0 + 2 * i / len(G))
    for a, m in ((TB.sale[2], 41), (TB.sale[1], 39)):
        nota(bajo(m, 0.36, 0.7), a + 0.31, -27.0)
    a, b = TB.ventana + 0.45, TB.cierran + 0.1       # la pregunta: el mismo corazón
    G, h = rejilla(a, b, 0.52)
    for i, q in enumerate(G):
        for dq, g in ((0, 0), (0.17, -3.5)):
            nota(bajo(43, 0.30, 0.5), q + dq, -28.5 + 2 * i / len(G) + g)
    # frase 10: SOL MAYOR. La marca, el lema, el empujón y el precio caen en su sitio de la rejilla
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
            t = seg(0.05)
            if i:
                nota(pan(filtra(r.standard_normal(len(t)), 6500, 13000, 1) * np.exp(-t / (0.014 if i % 2 else 0.007)), 0.35), q, lu - 13)
        d = b - a + 0.12
        t = seg(d)
        nota(acorde([(m, 0.8) for m in ac], d, 9, 0.35, 0.10, int(a * 10), 0.8, 5) * cl((d - t) / 0.12)[:, None], a, lu - 5)
    for i in range(4):
        compas(tr[i], tr[i + 1], *ACO[i], -27.0 + 0.4 * i)
    compas(TB.precio, TB.mes, 43, (67, 71, 74, 79), -26.0)
    compas(TB.mes, TB.seVa, 43, (71, 74, 79, 83), -26.5)
    compas(TB.seVa, TB.abren, 48, (67, 72, 76, 79), -27.0)      # y se queda en el aire: las puertas se abren

    # ============================================================ 15 · MEZCLA (en el nivel final)
    pista["plaza"] *= dB(2.0 - 3.0 * sig)[:, None]
    # los picos secos se redondean solos (saturación suave): igual de fuertes al oído, sin que el limitador hunda lo demás
    for k_, a_ in (("libre", 0.62), ("medio", 0.45), ("golpes", 0.35)):
        pista[k_] = a_ * np.tanh(pista[k_] / a_)
    # el hueco de la 4 es de verdad: la música y la goma también se callan
    pista["musica"] *= al(1 - hueco)[:, None]
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]
    bula = np.zeros(nc)                   # los golpes con permiso para pisar la voz un instante
    BL_ = ESC["bloques"]
    MANDAN = [(0.0, 0.12, 10), (TB.planta, 0.07, 10), (TB.sujeta, 0.07, 8), (TB.suelta, 0.12, 15), (TB.cierra, 0.05, 9), (max(TB.amp + 0.62, TB.niega - 0.08), 0.20, 8), (TB.sale[2], 0.04, 6), (TB.sale[1], 0.04, 6), (TB.sale[0], 0.07, 8), (TB.corta, 0.05, 6), (BL_[24]["t"], 0.08, 8), (ESC["uno"]["t"], 0.06, 9),
                              (TB.golpe, 0.14, 16), (TB.precio, 0.06, 9), (TB.mes, 0.06, 8), (TB.abren, 0.05, 6), (TB.pon, 0.04, 5)]
    hondo = np.zeros(nc)                  # y en esos golpes el zumbido, la música y la plaza se encogen un instante: así asoman también en un móvil
    for q, d_, g in SECOS + MANDAN:
        z = (tc - q + T.end / 2) % T.end - T.end / 2
        bula = np.maximum(bula, g * sm(-0.05, -0.02, z) * (1 - sm(d_, d_ + 0.09, z)))
        if g > 4:
            hondo = np.maximum(hondo, 5.0 * sm(-0.03, 0.0, z) * (1 - sm(d_ + 0.04, d_ + 0.30, z)))
    for k_ in ("red", "musica", "plaza"):
        pista[k_] *= dB(-np.interp(ts, tc, hondo, period=T.end))[:, None]

    def cede(x, m, mb, mira, vuelve=0.35, sua=4, bu=1.0):   # m y mb: cuántos dB por debajo de la voz (en total y en su banda)
        hay = sm(0.2, 0.75, habla)
        X = sf.rfft(x, axis=0) * suelo
        x, b = sf.irfft(X, NF, axis=0), sf.irfft(X * HB, NF, axis=0)
        x = x - b
        ga = np.minimum(0, np.minimum(0, 10 * np.log10(ek / cada(filK(x + b))) - m) * hay + bula * bu)
        gb = np.minimum(0, np.minimum(ga, np.minimum(0, 10 * np.log10(eb / cada(b)) - mb) * hay + bula * bu))
        out = []
        for y, g in ((x, ga), (b, gb)):
            g = np.tile(g, 2)
            for i in range(1, 2 * nc):    # cede deprisa, vuelve despacio (dB por centésima); dos vueltas: el final sabe lo que pasa al principio
                g[i] = min(g[i], g[i - 1] + vuelve + bula[i % nc])
            g = gau(np.maximum(g[nc:], -18), sua)
            out.append(y * dB(np.interp(ts, tc, g, period=T.end))[:, None])
        print(f"sfx: {mira} cede {-ga[habla > 0.6].mean():.1f} dB de media con la voz ({-ga.min():.1f} como mucho, en {tc[ga.argmin()]:.2f} s)")
        return out[0] + out[1]
    # LA MARCA se tiene que entender hasta en un móvil: mientras dice «¡Bomberados!», lo demás se aparta; el portazo, no: es él quien la trae
    b10 = next((w["end"] for w in LINES[9]["words"]), T.marca + 0.8)
    trae = 1 - sm(TB.golpe - 0.01, TB.golpe, ts) * (1 - sm(TB.golpe + 0.13, TB.golpe + 0.24, ts))
    k10 = sm(T.marca - 0.06, T.marca + 0.02, ts) * (1 - sm(b10 - 0.10, b10 + 0.15, ts)) * trae
    for k_, q in (("medio", -8.0), ("tono", -4.0), ("musica", -4.0), ("libre", -3.0)):
        pista[k_] *= dB(q * k10)[:, None]
    fondo = cede(sum(pista[k_] for k_ in ("golpes", "tono", "plaza", "aire")), 10.5, 11.0, "lo seguido")
    zumba = cede(pista["red"], 9.0, 10.0, "el zumbido", 0.25)
    music = cede(pista["musica"], 13.0, 13.5, "la música", 0.25)
    med = cede(pista["medio"], 8.0, 9.5, "lo que pasa una vez", 1.0)
    lib = cede(pista["libre"], 6.0, 8.0, "lo que manda un instante", 0.8)
    y = cede(fondo + zumba + music + med + lib, 9.0, 11.5, "todo junto", 1.0)
    y *= dB(-5.0 * k10 - 4.0 * sm(T.mandaselo - 0.06, T.mandaselo + 0.02, ts) * (1 - sm(T.quien11 - 0.06, T.quien11 + 0.06, ts)))[:, None]

    # en el altavoz de un móvil se perdía «pértiga» bajo el roce de la fibra (oir_movil.py): mientras se dice, los efectos ceden 10 dB más; y 5 en «Comenta», que acaba muy suave
    for n_, w_, k_ in ((5, "pértiga", 10.0), (9, "Comenta.", 5.0)):
        for q in LINES[n_ - 1]["words"]:
            if q["w"] == w_:
                y *= dB(-k_ * sm(q["start"] - 0.05, q["start"] + 0.01, ts) * (1 - sm(q["end"], q["end"] + 0.08, ts)))[:, None]

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.74 - vp, 0.26), 0.86 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    for q, d_, k_ in ((0.0, 0.10, 0.34), (TB.planta, 0.08, 0.34), (TB.suelta, 0.12, 0.50), (TB.golpe, 0.16, 0.55)):      # los dos golpes grandes (y los dos primeros) mandan un instante, aunque la voz esté encima
        z = (np.arange(len(vp)) / 1000 - q + T.end / 2) % T.end - T.end / 2
        techo = np.maximum(techo, np.minimum(k_ * sm(-0.012, -0.004, z) * (1 - sm(d_, d_ + 0.12, z)), 0.86 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env))))
    # el AAC del vídeo se pasa del techo en los golpes más secos: en su primer instante se les deja menos sitio
    tq = np.arange(len(vp)) / 1000
    for q, cae in ((0.0, 1.5), (TB.planta, 1.0), (TB.suelta, 1.0), (TB.sale[2], 1.0), (TB.sale[1], 1.0), (TB.sale[0], 1.5), (TB.corta, 1.5), (TB.golpe, 1.0), (TB.precio, 1.5), (TB.mes, 1.2)):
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
        for k_, x in dict(fondo=fondo, zumbido=zumba, musica=music, medio=med, libre=lib, plaza=pista["plaza"], todo=y).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
