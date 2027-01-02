# Efectos de «¡Que se ahoga!… y el bombero, leyendo CÓMO SE NADA» (ficha de Adrián del MIÉRCOLES 30, vídeo 2: el anuncio «¿Todavía no has entrado a jugar?»).
# El sonido cuenta lo mismo que la imagen: un embalse al atardecer, uno que manotea y otro que pasa la página tan tranquilo; la punta del pie toca el agua (plip), y al final se tira de verdad. Lo del móvil pasa también en el agua: uno, dos… seis chapuzones. La vela de la oferta es lo más grande.
# compose.py ejecuta este archivo con sus funciones (WORDS, LINES, AUDIO, PROJ, Q, END, FPS, sfx, realce…) y llama a sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s).
# NINGÚN segundo a mano: tiempos_sfx.mjs ejecuta web/estado.js, camara.js, nado.js y las líneas de cada módulo que hacen falta, y de ahí salen T, S.TB, cada manotazo, cada brazada, cada chapuzón, cada clac de la ruleta y dónde cae todo en la imagen.
# Todo sintetizado (numpy y scipy), sin archivos ni música: el agua, burbuja a burbuja. Se trabaja EN EL NIVEL FINAL (LUFS momentáneos de lo que se oirá en el vídeo); al escribir se deshace lo que luego hará compose.py (volumen y los 8 dB de «realce»).
# El tiempo es CIRCULAR: lo que se escribe antes de 0 suena al final del vídeo y al revés, así que el último fotograma enlaza con el primero. Las notas (la app, los avisos, la oferta) están todas en do mayor.
# Para mirar: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json. Suelta: python3 bomberados/plantillas/pregunta/compose.py projects/bomberados_nadar --sfx  → out/sfx.wav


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
    tk = np.minimum(np.arange(len(CUR["lucha"])) * ESC["paso"], T.end)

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

    PISTAS = ("lago", "aire", "golpes", "tono", "medio", "vela", "libre")   # según cuánto cede cada una con la voz: las cuatro primeras, del todo; «medio» y «vela», poco; «libre» (los golpes que mandan un instante), casi nada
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

    def IR(seco, lejos, rebote, seed, d=0.9, tau=0.20, primeros=((0.0058, 0.16, 0.1), (0.021, 0.07, -0.5), (0.27, 0.050, -0.7), (0.43, 0.035, 0.75), (0.62, 0.018, -0.3))):   # al aire libre, sobre el agua: el rebote de la lámina, el del pantalán y, lejos, las laderas del embalse; lejos: 0 aquí … 1 al fondo
        t = seg(d)
        h = color(len(t), [(150, -12), (400, -2), (1200, 0), (3000, -6), (7000, -20)], seed) * (np.exp(-t / tau) * cl((t - 0.02) / 0.10))[:, None] * (0.0009 + 0.0060 * lejos) * rebote
        for q, a, pp in ((0.0, seco, 0),) + tuple(primeros):
            i = int(q * SR)
            a = a * (0.35 + 0.9 * lejos) if q > 0.1 else a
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
    A = N(ESC["app"])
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

    # ------------------------------------------------------------ EL AGUA
    def burbujas(d, k, ritmo, seed, f=(420, 3200), sube_=0.12, ancho=0.8):   # burbujas y gotas que caen: cada una suena a su tamaño (Minnaert), dura lo que le toca y sube un poco al cerrarse. k(u): cuántas en cada momento
        n, r = len(seg(d)), rnd(seed)
        y = np.zeros((n + SR // 2, 2))
        for i in range(r.poisson(ritmo * d) + 1):
            u = r.random()
            if r.random() < k(u):
                fk = f[0] * (f[1] / f[0]) ** r.random()
                am = 0.13 * fk / 3 + 0.0072 * (fk / 3) ** 1.5
                t = seg(min(0.4, 7 / am))
                g = np.sin(PI2 * np.cumsum(fk * (1 + sube_ * r.uniform(0.2, 2.4) * am * t)) / SR) * np.exp(-am * t) * cl(t / 0.0007) * min(5, r.pareto(1.8) + 0.25)
                j = int(u * n)
                y[j:j + len(g)] += pan(g, r.uniform(-ancho, ancho))
        return y / (np.sqrt((y ** 2).mean()) + 1e-12)

    def gota(f0, d=0.22, sube_=2.2):      # una gota sola: ¡plip!
        t = seg(d)
        return np.sin(PI2 * np.cumsum(f0 * (1 + sube_ * cl(t / 0.05) ** 1.5)) / SR) * np.exp(-t / 0.030) * cl(t / 0.0012) + 0.25 * np.sin(PI2 * np.cumsum(2.7 * f0 * (1 + 1.2 * cl(t / 0.03))) / SR) * np.exp(-t / 0.010) * cl(t / 0.0006)

    def chof(peso, seed, d=None):         # algo que cae al agua; peso: 0 una mano … 1 el cuerpo entero: la bofetada, el hueco que se abre, el agua que sube y la que vuelve a caer
        d = d or 0.40 + 1.15 * peso
        t = seg(d)
        n = len(t)
        y = color(n, [(250, -13), (700, -3), (1700, 0), (4200, -2), (9000, -9), (15000, -20)], seed, junto=0.4) * (cl(t / 0.0010) * (1.5 * np.exp(-t / (0.009 + 0.010 * peso)) + 0.60 * np.exp(-t / (0.050 + 0.12 * peso))))[:, None]
        y += color(n, [(90, -9), (220, 0), (520, -1), (1200, -7), (3000, -18)], seed + 1, junto=0.6) * (cl(t / 0.004) * np.exp(-t / (0.040 + 0.10 * peso)))[:, None] * (0.45 + 0.95 * peso)
        y += est(np.tanh(1.8 * np.sin(PI2 * np.cumsum((215 - 125 * peso) * (1 + 0.9 * np.exp(-t / 0.02))) / SR) * np.exp(-t / (0.028 + 0.07 * peso))) * cl(t / 0.001)) * (0.30 + 0.85 * peso)
        y += color(n, [(1200, -16), (3000, -3), (6000, 0), (11000, -5), (16000, -16)], seed + 2, junto=0.1) * (sm(0.015, 0.08 + 0.12 * peso, t) * np.exp(-np.maximum(0, t - 0.08) / (0.06 + 0.23 * peso)) * lento(n, 24, seed + 3, 0.55))[:, None] * (0.20 + 0.30 * peso)
        k0 = 0.10 + 0.10 * peso
        return y + burbujas(d, lambda u: cl(u / 0.03) * np.exp(-u / 0.42), 210 + 330 * peso, seed + 4, (330 - 120 * peso, 3400))[:n] * (np.exp(-t / (k0 + 0.24 * peso)) * cl((d - t) / 0.08))[:, None] * (0.42 + 0.12 * peso)

    def zambullida(seed):                 # el cuerpo entero: la bofetada, el hueco que se cierra (glup) y el chorro que vuelve a caer
        y = np.zeros((int(1.75 * SR), 2))
        pega_l(y, chof(0.55, seed), 0, 0.7)
        pega_l(y, chof(1.0, seed + 10), 0.055, 1.2)
        t = seg(0.24)
        pega_l(y, est(np.tanh(1.6 * np.sin(PI2 * np.cumsum(118 + 230 * cl(t / 0.20) ** 1.7) / SR)) * np.sin(np.pi * cl(t / 0.24)) ** 1.2), 0.20, 0.55)
        pega_l(y, chof(0.5, seed + 20), 0.62, 0.42)
        pega_l(y, burbujas(1.0, lambda u: (1 - u) ** 1.4, 300, seed + 30, (260, 4200))[:SR] * np.exp(-seg(1.0) / 0.42)[:, None], 0.55, 0.30)
        return y

    # ------------------------------------------------------------ LAS TABLAS del pantalán, la goma, la lona de la vela
    def tabla(seed, f=1.0, mojado=0.0):   # un pie en una tabla hueca, con el agua debajo
        r = rnd(seed)
        q = r.uniform(0.92, 1.10)
        t = seg(0.34)
        y = est(modos(0.34, [(112 * q, 1.0, 0.060), (205 * q, 0.95, 0.042), (348 * q, 0.7, 0.026), (610 * q, 0.42, 0.014), (1180 * q, 0.22, 0.006)], seed, 0.0010, 0.55 * f))
        y += color(len(t), [(150, -8), (420, 0), (1500, -4), (5000, -16)], seed + 1, junto=0.7) * (np.exp(-t / 0.014) * cl(t / 0.0008))[:, None] * 0.6
        if mojado:
            y += color(len(t), [(600, -10), (1700, 0), (4200, -2), (9000, -10)], seed + 2, junto=0.4) * (np.exp(-t / 0.018) * cl(t / 0.0004))[:, None] * mojado
        return y

    def cruje(d, seed, f0=70):            # la madera del pantalán, que se queja con la ola
        r, t = rnd(seed), seg(d)
        ph = np.cumsum(f0 * (1 + 0.35 * np.sin(np.pi * t / d) + 0.10 * lento(len(t), 5, seed, 1.0, False))) / SR
        pul = np.maximum(0, np.diff(np.floor(ph), prepend=0)) * r.uniform(0.4, 1.0, len(t))
        x = sg.fftconvolve(pul, modos(0.09, [(330, 1, 0.012), (610, 0.9, 0.009), (1040, 0.6, 0.006), (1850, 0.3, 0.004)], seed + 1, 0.0003))[:len(t)]
        return x * np.sin(np.pi * t / d) ** 1.3

    def goma(seed, f=1.0, d=0.15):        # el manguito que roza con el neopreno: ñic
        t = seg(d)
        fr = 780 * f * (1 + 0.55 * np.sin(np.pi * cl(t / d) ** 0.8)) * (1 + 0.02 * np.sin(PI2 * 90 * t))
        x = np.tanh(2.2 * np.sin(PI2 * np.cumsum(fr) / SR) + 0.8 * np.sin(PI2 * 2.01 * np.cumsum(fr) / SR + 0.7)) * (0.72 + 0.28 * np.sin(PI2 * 52 * t))
        return filtra(x, 600, 5200, 1) * np.sin(np.pi * cl(t / d) ** 0.6) ** 1.4

    def hoja(d, seed):                    # una hoja de papel que se pasa: el roce, el doblez y el golpecito al caer
        t = seg(d)
        u = t / d
        y = color(len(t), [(500, -16), (1500, -4), (3800, 0), (8000, -4), (14000, -14)], seed, junto=0.3) * (np.sin(np.pi * u ** 0.75) ** 1.2 * lento(len(t), 28, seed + 1, 0.7))[:, None]
        pega_l(y, chasca(0.10, lambda u: 1, 300, seed + 2, (1500, 6000), (0.0004, 0.0018), 0.2, 0.1)[:int(0.10 * SR)], 0.62 * d, 0.55)
        return y

    def panzada(d, seed):                 # la vela enorme que se hincha: ¡FLOP!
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

    # ============================================================ 1 · EL EMBALSE AL ATARDECER (todo periódico con el vídeo): la brisa, el agua que lame el pantalán, sus tablas, vencejos y algún mirlo
    alto = sm(1.8, 8.5, cam[:, 1])
    ras = 1 - 0.55 * alto                                                                              # desde arriba el agua se oye más lejos
    aire = color(NF, [(60, -20), (140, -7), (300, 0), (600, -1), (1200, -6), (2600, -14), (6000, -26)], 21, junto=0.25) * lento(NF, 0.5, 22, 0.35)[:, None]
    pista["lago"] += aire * al(dB(-42.0 + 6.0 * alto))[:, None]
    ola_ = np.zeros((NF, 2))              # tres vaivenes que nunca coinciden: cada ola, un lametón con su chapoteo
    for j, (per, fr, g) in enumerate(((2.15, 520, 1.0), (1.45, 850, 0.7), (3.3, 330, 0.9))):
        m = max(1, int(round(T.end / per)))
        k = np.abs(np.sin(np.pi * (m * ts / T.end + 0.31 * j + 0.05 * np.sin(PI2 * ts / T.end * 5 + j)))) ** 6
        ola_ += color(NF, [(fr * 0.35, -12), (fr, 0), (fr * 2.4, -3), (fr * 6, -14), (fr * 14, -28)], 23 + j, junto=0.15) * (k * lento(NF, 1.3, 26 + j, 0.5))[:, None] * g * np.array([[1.15 - 0.3 * j, 0.55 + 0.3 * j]])
    pista["lago"] += ola_ * al(dB(-35.5) * ras)[:, None]
    x = burbujas(T.end - 0.51, lambda u: 0.55 + 0.45 * np.sin(PI2 * 16 * u), 5.5, 29, (230, 1100), 0.16)        # los glups debajo de las tablas
    pega(pista["lago"], x * np.interp(np.arange(len(x)) / SR, tk, dB(-35.5) * ras)[:, None], 0.0)
    r = rnd(31)
    huecos = [(LINES[i]["end"], (LINES[i + 1]["start"] if i + 1 < len(LINES) else T.end)) for i in range(len(LINES))]
    for j, (a, b) in enumerate(huecos):    # la madera se queja en los silencios
        if j in (1, 3, 6, 9) or b - a > 0.6:
            d = r.uniform(0.35, 0.55)
            pega(pista["lago"], campo(pan(cruje(d, 33 + j, r.uniform(48, 74)), r.uniform(-0.6, 0.6)), 1, 0.3), a + 0.02, dB(-24) * en(ras, a))

    def pio(f, d, g, sube_=0.25, trino=0):
        t = seg(d)
        u = t / d
        fr = f * (1 + sube_ * np.sin(np.pi * u) - 0.12 * u + trino * 0.10 * np.sin(PI2 * 38 * t))
        return (np.sin(PI2 * np.cumsum(fr) / SR) + 0.18 * np.sin(PI2 * 2 * np.cumsum(fr) / SR)) * np.sin(np.pi * u ** 0.6) ** 1.3 * g
    paj = np.zeros((NF, 2))
    for j, (a, b) in enumerate(huecos):    # un mirlo, en la orilla de los pinos: aprovecha los silencios de la voz
        q, p = a + 0.05, (-0.7, 0.8)[j % 2]
        for f, d in ((2100, 0.11), (2650, 0.09), (2300, 0.13), (3050, 0.10))[j % 2:j % 2 + (2 if b - a < 0.6 else 4)]:
            pega(paj, pan(pio(f * r.uniform(0.95, 1.05), d, 0.95, r.uniform(-0.15, 0.2), j % 3 == 1), p), q)
            q += d + 0.035
    paj = sf.irfft(sf.rfft(paj, axis=0) * sf.rfft(IR(0.5, 1.0, 1.0, 45)[:NF], NF, axis=0), NF, axis=0)
    ven = np.zeros((NF, 2))
    for j in range(int(T.end * 0.8)):      # vencejos que beben al vuelo: un chillido fino que pasa
        d, q, p = r.uniform(0.35, 0.7), r.uniform(0, T.end), r.uniform(-0.8, 0.8)
        t = seg(d)
        x = np.sin(PI2 * np.cumsum(5200 * (1 - 0.10 * t / d) * (1 + 0.035 * np.sign(np.sin(PI2 * 46 * t)))) / SR) * (0.55 + 0.45 * np.sin(PI2 * 46 * t)) * np.sin(np.pi * t / d) ** 2
        pega(ven, pan(x, np.linspace(p, -p, len(t))), q, r.uniform(0.3, 1))
    pista["lago"] += paj / (np.abs(paj).max() + 1e-9) * dB(-24.0) + filtra(ven, None, 6500, 1) / (np.abs(ven).max() + 1e-9) * al(dB(-30 + 4 * alto))[:, None]
    # pegados al móvil, el embalse se queda un poco más lejos
    junto = sm(0.9, 0.35, np.array(MET["movil"]))
    pista["lago"] *= al(1 - 0.35 * junto)[:, None]
    # el aire que barre: la velocidad del dron de verdad (él no suena). En los dos vuelos grandes (hacia la orilla y al subir a pico), entero; en lo demás, a medias
    vel = np.linalg.norm(np.gradient(cam, ESC["paso"], axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 16, "wrap"), np.hanning(33) / 16, "same")[16:-16]
    k = cl(vel / 11) ** 0.8
    fuerte = sm(TB.vuela4, TB.vuela4 + 0.3, tk) * (1 - sm(TB.levanta + 0.2, TB.levanta + 0.6, tk)) + sm(TB.sube7, TB.sube7 + 0.4, tk) * (1 - sm(TB.boya[0], TB.boya[0] + 0.5, tk))
    x = barrido(T.end, al(300 * 2 ** (2.4 * k)), 0.85, 51) * lento(NF, 5, 52, 0.22)[:, None]
    pista["aire"] += x * al(dB(-49 + 19 * k + 6 * fuerte) * sm(0.05, 0.22, k))[:, None]
    suc.append(["el embalse: brisa, agua que lame el pantalán, tablas, vencejos, un mirlo", 0.0, -36, "lago"])

    # ============================================================ 2 · ¡QUE SE AHOGA!: cada manotazo cuando la mano da en el agua; y el revoltijo de debajo
    en_casa = lambda t: 1.0 if t < TB.agua or t > T.end - 0.01 else float(sm(TB.casa, TB.casa + 0.9, t))  # noqa: E731     al volver, los manotazos esperan a que se acabe la oferta
    x = suma(alarma() * 0.75, chof(0.72, 91) * 1.15, np.tanh(0.8 * zas(0.5, 97, 84, 0.08, 0.5)) * 0.6)
    put(campo(x @ np.diag([1.12, 0.88]), 1, 0.3), 0.0, -14.0, "libre", "fotograma 0: ¡se ahoga!, el manotazo y el golpe que alarma", corta=0.8, fo=0.35)
    lej = TB.agua - 0.02                   # desde que ÉL se tira, el hombre ya está lejos: chapotea al fondo
    for i, e in enumerate(ESC["manotazos"]):
        g = en_casa(e["t"]) if not lej < e["t"] < TB.cambio else 0.55
        if g < 0.05:
            continue
        x = chof(0.16 + 0.10 * rnd(700 + i).random(), 710 + 7 * (i % 9))
        put(campo(ladea(x, 0.8 * e["lado"]), 1, 0.15 + 0.35 * float(cl(e["m"] / 12))), e["t"], -22.5 + 2.0 * (e["t"] < TB.recita) + cerca(e["m"], 4.0, 0.8) + 20 * np.log10(max(0.05, e["k"] * g)), "medio" if e["t"] < TB.pasa else "golpes", "manotazos: la mano, en el agua" if i == 0 else None, fo=0.1)
    lu = np.array(CUR["lucha"], float) * np.where(tk < lej, 1.0, np.where(tk < TB.cambio, 0.35, sm(TB.casa, TB.casa + 0.9, tk)))
    x = color(NF, [(180, -9), (420, 0), (1100, -2), (2800, -5), (7000, -13)], 101, junto=0.4) * (lento(NF, 5.5, 102, 0.55) * al(lu))[:, None]
    pega(x, burbujas(T.end - 0.51, lambda u: float(np.interp(u * T.end, tk, lu)), 42, 103, (260, 1800)), 0.0, 0.45)
    pista["golpes"] += x * al(dB(-33.0) * dB(20 * 0.8 * np.log10(cl(4.0 / np.maximum(1, np.array(MET["hombre"])), 0.25, 1.35))))[:, None]

    # ============================================================ 3 · …Y EL BOMBERO, LEYENDO: pasa la página, tan tranquilo; a cada brazada en el aire, el manguito: ñic
    put(campo(hoja(0.46, 111), 1, 0.05), TB.pasa, -21.0, "medio", "pasa la página, tan tranquilo", fo=0.04)
    for i, e in enumerate(ESC["secas"]):
        g = en_casa(e["t"])
        if g > 0.05:
            put(campo(ladea(suma(est(goma(115 + i, 1.0 + 0.08 * (i % 2))), tela(0.34, 118 + i, 0.2, 0.7) * 0.25), 0.7 * e["lado"]), 1, 0.1), e["t"], -26.0 + cerca(e["m"], 4.5) + 20 * np.log10(g), "medio", "la brazada en el aire: ñic de manguito" if i == 0 else None, fo=0.05)
    put(campo(sello(121, 72), 1, 0.15), TB.veces, -22.0, "libre", "LEÍDO 12 VECES: sello", corta=0.45, fo=0.2)
    # al filo: el pie baja… un hilo que se tensa
    for i, e in enumerate(ESC["pasos"]):
        put(campo(ladea(suma(tabla(131 + 5 * i, e["f"]), tela(0.3, 133 + 5 * i, 0.3) * (0.6 if e.get("rodilla") else 0.2)), 0.7 * e["lado"]), 1, 0.2), e["t"], -25.0 + cerca(e["m"]) + 20 * np.log10(e["f"]), "golpes", ("un paso al filo", "la rodilla, en las tablas", "se pone de pie")[i])
    put(campo(sello(141, 60), 1, 0.15), TB.cero, -21.0, "libre", "EN EL AGUA · 0: sello, más grave", corta=0.45, fo=0.2)
    a, b = TB.baja + 0.25, TB.toca - 0.02
    d = b - a
    t = seg(d)
    u = t / d
    x = np.stack([sum(np.sin(PI2 * np.cumsum(hz(m) * (1 + 0.0594 * 2 * u ** 1.5) * (1 + 0.004 * np.sin(PI2 * (6 + 5 * u) * t + c))) / SR) / (j + 1) for j, m in enumerate((79, 84, 91))) for c in (0, 1.3)], 1) * ((0.15 + 0.85 * u ** 1.6) * (0.65 + 0.35 * np.sin(PI2 * np.cumsum(7 + 9 * u) / SR)))[:, None]
    put(x * cl((d - t) / 0.012)[:, None] * cl(t / 0.08)[:, None], a, -29.0, "tono", "el dedo gordo baja: un hilo que se tensa", fo=0.012)
    e = ESC["toca"]
    x = suma(est(gota(560)) * 1.2, pan(gota(830, 0.18), 0.3) * 0.5, chof(0.02, 145, 0.3) * 0.35)
    pega_l(x, pan(gota(1150, 0.16), -0.3), 0.115, 0.45)
    put(campo(ladea(x, 0.6 * e["lado"]), 1, 0.12), e["t"], -15.5, "libre", "toca el agua: ¡plip!", fo=0.1)
    # y el escalofrío: dientes, tacatacataca
    x = np.zeros((int(0.62 * SR), 2))
    for i in range(9):
        pega_l(x, pan(madera(84 - 0.35 * i, 0.12, 151 + i), (-1) ** i * 0.12), 0.047 * i, 1.0 - 0.075 * i)
    x += tela(0.62, 161, 0.1, 1.4, lambda u: (1 - u) * (0.5 + 0.5 * np.sin(PI2 * 8.1 * u) ** 2))[:len(x)] * 0.35
    put(campo(ladea(x, 0.6 * e["lado"]), 1, 0.1), e["t"] + 0.085, -20.5, "medio", "¡brrr!: el escalofrío", fo=0.1)

    # ============================================================ 4 · ¡NADIE APRENDE A NADAR LEYENDO!: le enseña la página… y el otro se queda quieto
    put(campo(hoja(0.30, 171), 1, 0.1), TB.ensena - 0.12, -24.5, "medio", "le enseña la página", fo=0.04)
    for i in range(2):                     # el índice en el papel: toc, toc
        put(campo(ladea(suma(est(madera(62, 0.10, 175 + i)) * 0.7, chasca(0.05, lambda u: 1, 300, 177 + i, (900, 3600), (0.0006, 0.002), 0.2, 0.1)[:int(0.10 * SR)] * 0.6), 0.5 * lado("el", TB.senala)), 1, 0.05), TB.senala + 0.02 + 0.165 * i, -24.0, "medio", "toc, toc: «aquí lo pone»" if i == 0 else None)
    put(campo(suma(sello(181, 64), marimba(60, 0.5, 0.8) * 0.5, marimba(67, 0.5, 0.8) * 0.4), 1, 0.2), TB.placa, -17.0, "libre", "LEER ≠ NADAR", corta=0.5, fo=0.2)
    e = min((b - a, a) for a, b in huecos[2:3])[1]                                                      # el silencio de después: una gota
    put(campo(pan(gota(690), 0.35), 1, 0.35), min(e + 0.07, TB.letras - 0.16), -21.0, "libre", "…plip")

    # ============================================================ 5 · ¿Y TÚ? Y LOS CINCO DE LA ORILLA
    put(campo(letra(191, 64), 1, 0.25), TB.letras, -20.5, "libre", "¿Y TÚ?", corta=0.55, fo=0.25)
    for i, e in enumerate(ESC["alza"]):    # levantan la vista, uno detrás de otro: el papel y una nota más
        put(campo(pan(suma(marimba((60, 64, 67, 72, 76)[i], 0.4, 0.8), hoja(0.22, 195 + 3 * i) * 0.10).mean(1), 0.8 * e["lado"]), 1, 0.15), e["t"], -24.0, "tono", "levantan la vista, uno detrás de otro" if i == 0 else None)
    put(campo(sello(211, 67), 1, 0.15), TB.orilla, -17.5, "libre", "DESDE LA ORILLA: sello", corta=0.45, fo=0.2)

    # ============================================================ 6 · EL RETO: ¡AL AGUA!
    d = TB.coge - TB.lanza
    t = seg(d)
    u = t / d
    x = barrido(d, 420 * 3.2 ** np.sin(np.pi * u ** 0.8), 0.7, 221) * (np.sin(np.pi * u ** 0.75) ** 0.8 * (0.55 + 0.45 * np.sin(PI2 * 2.3 * u) ** 2))[:, None]
    put(pan(x.mean(1), np.linspace(-0.1, 0.8 * ESC["coge"]["lado"], len(x))), TB.lanza, -20.5, "medio", "sale el aro, dando vueltas", fo=0.02)
    x = tela(0.72, 225, 0.0, 1.6, lambda u: 0.35 + 0.65 * np.sin(np.pi * u ** 0.7)) * (0.45 + 0.55 * np.abs(np.sin(np.pi * 9 * seg(0.72))) ** 2)[:, None]
    put(campo(ladea(x, 0.3), 1, 0.2), TB.libro + 0.10, -27.5, "medio", "el libro, por encima del hombro: las hojas al aire", fo=0.08)
    put(campo(ladea(suma(tabla(227, 0.8), hoja(0.2, 228) * 0.16), 0.3), 1, 0.3), TB.libro + 0.82, -26.0, "golpes", "…y cae en las tablas")
    x = suma(np.tanh(0.8 * zas(0.4, 231, 118, 0.055, 0.35)), modos(0.4, [(172, 1, 0.050), (305, 0.8, 0.034), (520, 0.5, 0.020), (1240, 0.35, 0.007)], 232, 0.0006, 1.2), tela(0.2, 233, 0.3, 1.0, lambda u: np.exp(-u / 0.25)) * 0.4)
    put(campo(ladea(x, 0.6 * ESC["coge"]["lado"]), 1, 0.2), TB.coge, -17.0, "libre", "lo coge al vuelo: ¡pum!", corta=0.4, fo=0.2)
    for i, e in enumerate(ESC["zancadas"]):
        put(campo(ladea(suma(tabla(241 + 4 * i, 1.4, 0.35), tela(0.2, 243 + 4 * i, 0.4, 1.0, lambda u: np.exp(-u / 0.4)) * 0.3), 0.7 * e["lado"]), 1, 0.2), e["t"], -20.5 + 20 * np.log10(e["f"]) + 0.8 * i, "medio" if i < 2 else "libre", "dos zancadas en las tablas" if i == 0 else None)
    d = TB.agua - TB.despega
    t = seg(d)
    u = t / d
    x = barrido(d, 380 * 2.6 ** np.sin(np.pi * u ** 0.9), 0.7, 255) * (np.sin(np.pi * u) ** 1.1)[:, None]
    f = 300 * 2.6 ** np.sin(np.pi * 0.5 * cl(u / 0.45)) * 0.42 ** (cl((u - 0.45) / 0.55) ** 1.4)
    x += est(np.sin(PI2 * np.cumsum(f) / SR) + 0.3 * np.sin(PI2 * 2 * np.cumsum(f) / SR)) * (np.sin(np.pi * u ** 0.8) ** 1.2)[:, None] * 0.55                                                  # sube… y baja: fiuuu
    put(x, TB.despega, -23.0, "medio", "vuela", fo=0.01)
    e = ESC["zambulle"]
    put(campo(ladea(suma(np.tanh(0.42 * zambullida(261)) * 1.4, np.tanh(0.8 * zas(0.7, 299, 72, 0.13, 0.4)) * 0.8), 0.45 * e["lado"]), 1, 0.35), e["t"], -11.5, "libre", "¡AL AGUA!: la zambullida", corta=1.6, fo=0.8)
    e = ESC["asoma"]
    put(campo(ladea(chof(0.30, 301), 0.6 * e["lado"]), 1, 0.2), e["t"] - 0.03, -23.5, "golpes", "asoma", fo=0.2)

    # ============================================================ 7 · LA APP: SOLO… UNO CONTRA UNO… O CONTRA CINCO MÁS (cada rival que entra en el móvil, uno que se tira de verdad)
    x = suma(acorde(((60, 0.5), (67, 0.5), (72, 0.7), (76, 0.6), (79, 0.5)), 1.0, 0.34, 0.8, 0.030, 341, 0.8, 5) * 0.8, campana(84, 1.0, 0.30, 0.4))
    pega_l(x, pan(campana(91, 0.9, 0.34, 0.4), 0.2), 0.11, 0.9)
    put(campo(x, 1, 0.1, rebote=0.6), TB.enciende, -24.0, "tono", "el móvil se enciende", fo=0.4)
    dedo = lambda s: suma(est(modos(0.10, [(1180, 1, 0.009), (2450, 0.7, 0.006), (4200, 0.35, 0.003), (420, 0.7, 0.012)], s, 0.0002, 0.7)), est(globito(520, 0.10)) * 0.35)  # noqa: E731
    put(dedo(351), A.empezar, -20.5, "libre", "toca EMPEZAR")
    for i, q in enumerate(A.pantallas):    # la nueva empuja a la anterior: entra por la derecha
        d = 0.30
        t = seg(d)
        x = barrido(d, 700 * 3.4 ** sm(0, 1, t / d), 0.65, 355 + i, 1) * np.sin(np.pi * t / d) ** 1.6
        put(pan(x, np.linspace(0.55, -0.25, len(x))), q, -25.0, "medio", "las pantallas se deslizan" if i == 0 else None, fo=0.03)
    put(campo(suma(marimba(60, 0.5, 0.9), marimba(72, 0.5, 0.7) * 0.6)), TB.solo + 0.10, -20.0, "tono", "SOLO: una nota", fo=0.2)
    put(dedo(371), A.tSolo, -22.0, "libre", "modo estudio: toca")
    put(suma(campana(79, 0.7, 0.16, 0.6), np.concatenate([np.zeros(int(0.07 * SR)), campana(84, 0.6, 0.20, 0.6)])), A.bSolo, -20.5, "tono", "¡correcto!", fo=0.3)
    nc_ = len(A.clacs)
    for i, q in enumerate(A.clacs):        # la ruleta frena, clac a clac, y se para
        put(pan(modos(0.05, [(1500, 1, 0.006), (2750, 0.7, 0.004), (760, 0.7, 0.008), (4600, 0.3, 0.002)], 381, 0.0002, 0.6), 0.05), q, -31.5 + 7.0 * (i / nc_) ** 2, "golpes", "la ruleta frena, clac a clac" if i == 0 else None)
    put(suma(est(modos(0.3, [(620, 1, 0.03), (1180, 0.8, 0.02), (2300, 0.5, 0.01)], 385, 0.0003, 1.0)), campana(76, 0.9, 0.22, 0.6), campana(88, 0.8, 0.16, 0.4) * 0.5), A.para, -20.0, "libre", "la ruleta se para: ¡tin!", fo=0.3)
    for i, (q, m) in enumerate(zip(A.jugadores, (67, 72, 74, 76, 79))):                               # entran uno a uno, subiendo
        put(campo(suma(marimba(m, 0.4, 0.9), marimba(m + 12, 0.4, 0.6) * 0.5, est(globito(hz(m) * 0.9)) * 0.5), 1, 0.08), q, (-22.0 if i == 0 else -21.0 + 0.4 * i), "tono", ("entra el rival", "entran los otros: suben de uno en uno", None, None, None)[i])
    for i, e in enumerate(ESC["saltos"]):  # y en el agua, de verdad: uno… y cuatro seguidos, cada uno más fuerte
        put(campo(tabla(391 + i, 1.2), 1, 0.4), e["salta"], -29.0, "golpes")
        put(campo(ladea(chof(0.62 + 0.06 * i, 401 + 9 * i), 0.7 * e["lado"]), 1, 0.35), e["t"], (-18.5, -18.0, -17.5, -17.0, -16.0)[i], "libre", ("salta el rival: ¡chof!", "y cuatro más: chof…", None, None, "…chof!")[i], corta=0.95, fo=0.5)
    x = suma(np.tanh(0.8 * zas(0.9, 391, 82, 0.11, 0.9)), acorde(((48, 0.8), (55, 0.7), (60, 0.9), (64, 0.7), (67, 0.8), (72, 0.9), (84, 0.4)), 1.0, 0.24, 1.3, 0.003, 392) * 0.7, est(chapon(60, 0.9, 393, 0.8, 0.35)) * 0.4)
    put(campo(x, 1, 0.25), TB.sube7, -15.5, "libre", "¡contra CINCO más!: el golpe de los seis", corta=0.9, fo=0.4)

    # ============================================================ 8 · ¿HASTA DÓNDE LLEGAS?: todos nadan. Cada mano que entra; los pies, debajo; y las boyas, subiendo
    for i, e in enumerate(ESC["brazadas"]):
        yo = e["i"] < 0
        put(campo(ladea(chof(0.10 if yo else 0.06, 451 + 5 * (i % 11), 0.42), 0.8 * e["lado"]), 1, 0.35), e["t"], (-23.0 if yo else -28.0) + cerca(e["m"], 7.0, 0.6), "golpes", "brazadas: cada mano que entra" if i == 0 else None, fo=0.12)
    na = sm(TB.asoma, TB.asoma + 0.5, tk) * (1 - sm(TB.llega - 0.1, TB.llega + 0.3, tk))
    k = 0.55 + 0.45 * np.sin(PI2 * ts / 0.155) ** 2
    pista["golpes"] += color(NF, [(200, -10), (480, 0), (1300, -1), (3200, -5), (8000, -14)], 501, junto=0.3) * (al(na * (0.6 + 0.4 * sm(TB.saltan, TB.sube7 + 0.5, tk))) * k * lento(NF, 4, 502, 0.35))[:, None] * dB(-33.5)
    for i, (e, m) in enumerate(zip(ESC["boyas"], (72, 76, 79))):                                       # una nota más alta en cada boya: do, mi, sol… (y do al llegar)
        x = suma(campana(m, 1.0, 0.30, 0.7), campana(m + 12, 0.8, 0.20, 0.5) * 0.5, marimba(m - 12, 0.5, 0.8) * 0.6, chof(0.05, 511 + i, 0.3) * 0.12)
        put(campo(x, 1, 0.2), e["t"], -18.0 + 0.4 * i, "libre", ("boya 1: ¡tin!", "boya 2, más arriba", "boya 3")[i], fo=0.4)
    x = np.zeros((int(1.5 * SR), 2))
    for i, (m, g) in enumerate(((72, 0.8), (76, 0.8), (79, 0.9), (84, 1.0), (88, 0.7))):
        pega_l(x, pan(campana(m, 1.1, 0.34, 0.8), (-1) ** i * 0.12 * i), 0.042 * i, g)
    x += acorde(((60, 0.5), (67, 0.5), (72, 0.5)), 1.5, 0.30, 1.0, 0.004, 405) * 0.35
    pega_l(x, chof(0.22, 521), 0.0, 0.40)
    put(campo(x, 1, 0.2), TB.llega, -16.5, "libre", "LLEGA: el hombre, a salvo", corta=1.2, fo=0.5)

    # ============================================================ 9 · ¿CON CUÁL EMPIEZAS?
    for i, (q, m) in enumerate(zip(TB.op, (60, 64, 67))):
        put(campo(suma(est(madera(m + 12, 0.3, 531 + i)) * 1.0, marimba(m, 0.5, 0.9), marimba(m + 12, 0.5, 0.9) * 0.7, np.tanh(0.8 * zas(0.35, 534 + i, 98, 0.05, 0.4)) * 0.45), 1, 0.15), q, -22.0 + 0.5 * i, "libre", ("1 · SOLO", "2 · 1 VS 1", "3 · BATTLE ROYALE")[i], fo=0.2)
    put(campo(pan(globito(330), -0.1)), TB.comenta, -17.5, "libre", "COMENTA: pop, pop")
    put(campo(pan(globito(470), 0.12)), TB.comenta + 0.095, -18.5, "libre")
    for i in range(5):                     # saludan: las manos, en el agua
        put(campo(pan(chof(0.04, 541 + 5 * i, 0.35).mean(1), (-0.6, 0.5, -0.2, 0.7, 0.1)[i]), 1, 0.3), TB.saludan + 0.12 + 0.31 * i, -28.0, "golpes", "saludan" if i == 0 else None)

    # ============================================================ 10 · LA VENTA: el velero. Se le oye venir: los cabos en el palo, el nailon; y la vela se hincha entera: ¡BOMBERADOS!
    ve = al(sm(26, 13, np.array(MET["barco"])) * sm(TB.comenta, TB.marca, tk) * (1 - sm(TB.casa + 0.2, TB.casa + 1.3, tk)))
    n = NF
    x = color(n, [(120, -6), (260, 0), (700, -2), (1800, -4), (4500, -9), (10000, -20)], 551, junto=0.35) * ((0.35 + 0.65 * np.abs(np.sin(np.pi * np.cumsum(3.1 + 1.3 * lento(n, 1.2, 552, 0.6, False)) / SR)) ** 3) * lento(n, 8, 553, 0.4) * ve)[:, None]
    pista["vela"] += x * dB(-32.0)
    suc.append(["la vela: nailon que respira", round(float(TB.marca), 4), -32, "vela"])
    q, j = TB.comenta + 0.25, 0
    while q < TB.casa + 0.6:               # los cabos contra el palo: tin… tin, tin
        put(campo(pan(modos(0.5, [(1870, 1, 0.07), (2960, 0.7, 0.05), (4480, 0.35, 0.03), (930, 0.3, 0.04)], 561 + j, 0.0006), 0.25 - 0.1 * (j % 4)), 1, 0.5), q, -34.0 + 4.0 * float(np.interp(q, ts, ve)), "tono", "los cabos, en el palo: tin" if j == 0 else None)
        q += (0.46, 0.21, 0.63, 0.37)[j % 4]
        j += 1
    a, b = TB.marca - 0.95, TB.marca
    d = b - a
    t = seg(d)
    u = t / d
    x = barrido(d, 260 * 6 ** (u ** 1.5), 0.75, 565) * (u ** 2.2 * (0.6 + 0.4 * np.abs(np.sin(np.pi * 6 * u ** 1.6))))[:, None]
    put(x * cl((d - t) / 0.006)[:, None], a, -22.0, "medio", "el viento la llena", fo=0.006)
    put(campo(panzada(0.8, 567), 1, 0.4), TB.marca, -17.0, "vela", "¡FLOP!: la vela, hinchada", fo=0.3)
    d = 2.2                                # ¡BOMBERADOS!: el acorde grande y alegre
    x = acorde(((48, 1.0), (55, 0.8), (60, 0.9), (64, 0.8), (67, 0.9), (72, 0.9), (76, 0.7), (79, 0.6), (84, 0.45), (88, 0.3)), d, 0.75, 1.5, 0.004, 465, 0.8, 11) * 0.8
    x += est(chapon(48, d, 466, 0.8, 0.8)) * 0.9 + np.tanh(0.8 * zas(d, 467, 74, 0.13, 0.8)) * 0.8
    for i, (m, a_) in enumerate(((79, 0.9), (84, 0.8), (88, 0.8), (91, 0.8), (96, 0.5))):
        pega_l(x, pan(campana(m, 1.7, 0.55), (-1) ** i * 0.17 * i), 0.004 * i, a_ * 0.9)
    put(campo(np.tanh(0.45 * x), 1, 0.5), TB.marca, -12.0, "libre", "¡BOMBERADOS!: el acorde grande", corta=d, fo=1.0)
    put(brillo(0.8, 469, 24), TB.marca + 0.12, -25.5, "tono", "brillo en BOMBERADOS")
    # la llama de la vela late dos veces en «adicción»: pum, pum (y se aviva)
    for i, (at, g) in enumerate(((0.0, -21.5), (0.30, -23.5))):
        x = est(zas(0.42, 471 + i, 56, 0.11, 0.25)) + 0.35 * barrido(0.42, 300 * 3 ** np.minimum(1, seg(0.42) / 0.16), 0.8, 473 + i) * (np.minimum(1, seg(0.42) / 0.05) * np.exp(-np.maximum(0, seg(0.42) - 0.05) / 0.09))[:, None]
        put(campo(x, 1, 0.2), T.adiccion + at, g, "golpes", "la llama late: pum, pum" if i == 0 else None, fo=0.1)
    # sube hacia el precio: el aire se tensa
    VP, VM = ESC["vela"]["precio"], ESC["vela"]["mes"]
    a, b = max(T.adiccion - 0.35, VP - 1.4), VP
    d = b - a
    t = seg(d)
    u = t / d
    x = acorde(((55, 0.8), (62, 0.8), (67, 0.8), (71, 0.7), (74, 0.6), (79, 0.5)), d, 9, 1.0, 0.05, 481) * (0.2 + 0.8 * u ** 1.6)[:, None]
    x += barrido(d, 500 * 12 ** (u ** 1.4), 0.6, 482) * (3.2 * u ** 3)[:, None]
    put(x * cl((d - t) / 0.012)[:, None], a, -25.0, "medio", "empuja hacia el precio", fo=0.012)
    # el faldón se desenrolla: 11,90 €
    put(tela(0.26, 485, 0.2, 0.8, lambda u: 0.3 + 0.7 * u) + 0.7 * barrido(0.26, 600 * 4 ** (seg(0.26) / 0.26), 0.6, 486), VP - 0.20, -22.0, "medio", "el faldón se desenrolla", fo=0.01)
    d = 1.9
    x = est(chapon(60, d, 491, 1.3, 0.9)) + est(chapon(48, d, 492, 0.9, 0.7)) * 0.7 + acorde(((48, 0.9), (60, 0.8), (67, 0.7), (72, 0.8), (76, 0.7), (79, 0.6), (84, 0.5)), d, 0.55, 1.6, 0.003, 493) * 0.55 + np.tanh(0.8 * zas(d, 494, 70, 0.15, 1.1)) * 1.1
    for i, (m, a_) in enumerate(((84, 0.8), (91, 0.9), (96, 0.9), (100, 0.7))):
        pega_l(x, pan(campana(m, 1.6, 0.5, 0.9), (-1) ** i * 0.2 * i), 0.003 * i, a_ * 0.8)
    pega_l(x, tiron(0.7, 496, 1.2), 0.0, 0.6)
    pega_l(x, brillo(0.5, 498, 18), 0.12, 0.22)
    put(campo(np.tanh(0.55 * x), 1, 0.45), VP, -11.5, "libre", "11,90 €: ¡GOLPE!", corta=d, fo=0.9)
    # AL MES: el último tramo del faldón, y la campana
    put(tela(0.22, 501, 0.1, 0.6, lambda u: 0.4 + 0.6 * u) + 0.7 * barrido(0.22, 700 * 4 ** (seg(0.22) / 0.22), 0.6, 502), VM - 0.18, -21.0, "medio", "el faldón baja del todo: zas", fo=0.01)
    d = 2.2
    x = est(chapon(60, d, 511, 1.6, 1.0)) * 0.6 + np.tanh(zas(d, 512, 84, 0.09, 0.9)) * 0.7
    for i, (m, a_, tau) in enumerate(((72, 0.8, 0.5), (79, 0.8, 0.6), (84, 1.0, 0.8), (88, 0.8, 0.8), (91, 0.85, 0.9), (96, 0.7, 0.9), (100, 0.45, 0.8), (103, 0.35, 0.7))):
        pega_l(x, pan(campana(m, d - 0.1, tau, 0.8), (-1) ** i * 0.09 * i), 0.004 * i, a_ * 0.42)
    pega_l(x, brillo(0.8, 514, 34), 0.10, 0.22)
    put(campo(np.tanh(x * 0.62), 1, 0.4), VM, -13.0, "libre", "AL MES: campana de oro", corta=2.0, fo=1.0)

    # ============================================================ 11 · ¡MÁNDASELO!: el avión de papel, y a casa: el otro sigue ahogándose
    d = 0.55
    t = seg(d)
    u = t / d
    x = barrido(d, 700 * 5 ** (u ** 0.8), 0.6, 521) * (np.sin(np.pi * u ** 0.55) ** 1.4)[:, None] * np.stack([cl(1.2 - 0.6 * u), cl(0.45 + 0.6 * u)], 1)
    pega_l(x, pan(chasca(0.09, lambda u: 1, 260, 523, (1800, 6500), (0.0004, 0.0016), 0.2, 0.1).mean(1)[: int(0.09 * SR)], -0.5), 0, 0.5)      # el papel, que cruje
    put(x, T.mandaselo - 0.02, -19.5, "medio", "¡mándaselo!: sale el avión de papel", fo=0.03)
    MO = ESC["rot"]["mojarse"]
    d = max(0.5, MO - TB.casa)
    t = seg(d)
    u = t / d
    x = barrido(d, 2300 * 0.35 ** u * (1 + 0.15 * np.sin(PI2 * 3 * u)), 0.5, 525, 1) * np.sin(np.pi * u ** 0.7) ** 1.3 * (0.75 + 0.25 * np.sin(PI2 * 21 * t))
    put(pan(x, np.linspace(-0.5, 0.6, len(x)) - 0.8 * cl(u - 0.6)), TB.casa, -23.5, "medio", "el avión vuela con el dron", fo=0.05)
    put(campo(suma(sello(533, 69), marimba(72, 0.4, 0.8) * 0.5), 1, 0.15), MO, -20.0, "libre", "AÚN SIN MOJARSE", corta=0.45, fo=0.2)


    # ============================================================ 13 · MEZCLA (en el nivel final)
    pista["lago"] *= dB(2.0 - 3.5 * sig)[:, None]                                                    # el embalse: hondo con la voz, vivo en sus huecos
    # los picos secos se redondean solos (saturación suave): igual de fuertes al oído, sin que el limitador hunda lo demás
    for k_, a_ in (("libre", 0.62), ("medio", 0.45), ("vela", 0.40), ("golpes", 0.35)):
        pista[k_] = a_ * np.tanh(pista[k_] / a_)
    # LA VOZ MANDA: cada 10 ms se comparan los efectos con la voz, en sonoridad y en su banda; lo que se acerca, cede
    f = np.fft.rfftfreq(NF, 1 / SR)
    suelo = sm(17, 30, f)[:, None]                                                                     # por debajo de 25 Hz nadie oye nada y se come el techo
    HB = (sm(220, 420, f) * (1 - sm(3600, 6000, f)))[:, None]
    bula = np.zeros(nc)                   # los golpes con permiso para pisar la voz un instante
    for q, d_, g in SECOS + [(0.0, 0.07, 11), (TB.pasa + 0.06, 0.22, 5), (TB.toca, 0.05, 6), (TB.placa, 0.04, 4), (TB.letras, 0.04, 4), (TB.coge, 0.05, 5), (TB.agua, 0.16, 9), (TB.sube7, 0.05, 6), (TB.llega, 0.06, 4), (TB.marca, 0.05, 4), (VP, 0.05, 8), (VM, 0.05, 5)] + [(e["t"], 0.05, 5) for e in ESC["saltos"]]:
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
    b9 = next((w["end"] for w in LINES[8]["words"]), T.marca + 0.8)
    k9 = sm(T.marca - 0.06, T.marca + 0.02, ts) * (1 - sm(b9 - 0.10, b9 + 0.15, ts))
    for k_, q in (("medio", -8.0), ("vela", -5.0), ("tono", -5.0), ("libre", -3.0)):
        pista[k_] *= dB(q * k9)[:, None]
    fondo = cede(sum(pista[k_] for k_ in ("golpes", "tono", "lago", "aire")), 10.5, 11.0, "lo seguido")
    med = cede(pista["medio"] + pista["vela"], 8.0, 9.5, "lo que pasa una vez", 1.0)
    lib = cede(pista["libre"], 6.0, 8.0, "lo que manda un instante", 0.8)
    y = cede(fondo + med + lib, 9.5, 12.0, "todo junto", 1.0)
    y *= dB(-5.0 * k9 - 4.0 * sm(T.mandaselo - 0.06, T.mandaselo + 0.02, ts) * (1 - sm(T.quien10 - 0.06, T.quien10 + 0.06, ts)) - 5.0 * sm(T.marca - 0.05, T.marca + 0.01, ts) * (1 - sm(TB.marca - 0.012, TB.marca - 0.002, ts)))[:, None]      # y la «B», limpia, hasta que cae el acorde

    # techo: con la voz encima no hay sitio; en los huecos, el efecto llega hasta arriba. Limitador con anticipación que mira el pico real (×4)
    def picos(x):
        z = sf.irfft(np.pad(sf.rfft(x, axis=0), ((0, 2 * NF - NF // 2), (0, 0))), 4 * NF, axis=0) * 4
        return np.maximum.reduceat(np.abs(z).max(1), np.arange(0, 4 * NF, 192))
    vp = np.maximum.reduceat(np.abs(voz), np.arange(0, NF, 48))
    vp = np.max([np.roll(vp, j) for j in range(-12, 13)], 0)
    techo = np.minimum(np.maximum(0.74 - vp, 0.26), 0.95 * SV * GAN * (1 - 0.6 * np.interp(np.arange(len(vp)) + 0.5, np.arange(len(env)), env)))
    # el AAC del vídeo se pasa del techo en los golpes más secos: en su primer instante se les deja menos sitio
    tq = np.arange(len(vp)) / 1000
    for q, cae in ((0.0, 1.0), (TB.agua, 1.5), (TB.sube7, 1.0), (TB.marca, 2.0), (VP, 1.5), (VM, 1.2)):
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
        for k_, x in dict(fondo=fondo, medio=med, libre=lib, lago=pista["lago"], aire=pista["aire"], vela=pista["vela"]).items():
            escribe(os.path.join(os.environ["PISTAS"], k_ + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
