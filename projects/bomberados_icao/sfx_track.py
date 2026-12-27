# Efectos de «Piden un kilo» (el código ICAO; ficha de Adrián del miércoles 30, vídeo 1).
# compose.py ejecuta este archivo con sus funciones (_put, _tramo, _onset, _pitch, _t, sfx, realce, Q, END, WORDS, LINES, AUDIO, PROJ, REPO) y llama a
# sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s). NINGÚN segundo a mano: con node se EJECUTAN web/estado.js y web/camara.js (los mismos que
# pintan la escena): cues, TB, por dónde va el helicóptero, dónde está el dron, y cuánto arde cada fuego. Así, si se retoca la toma o el
# vuelo, el nivel, el brillo, el lado y el Doppler cambian solos. Sin node se leen al menos las fórmulas de TB (y avisa). Las duraciones de las letras salen de
# web/coreo.js (función lee: busca allí sus números; si cambian de forma, avisa y usa la copia de aquí): cada golpe de chapa cae cuando la letra da en su tope.
# Sintetizado: el helicóptero (palas golpe a golpe, dos rotores, turbina), el incendio, el cable y el hierro, el agua, el vapor, la emisora, la chapa y todo lo tonal,
# en do mayor: ICAO de abajo arriba es do-mi-sol-do; la tabla, una escala de 26; IKER, sol-do-mi-re (se queda colgado); «¿cómo te llamas?» lo repite sin resolver y el
# «75 €» lo resuelve en do. De archivo, por debajo (assets/sfx de otros vídeos de este repositorio): fuego, brasas, agua, vapor y trueno.
# Niveles: cada suceso se pide en LUFS momentáneos (put) y se mezcla en cinco pistas (heli, fuego, agua, aire, golpes). Con la voz (se mide su mp3) las cuatro primeras
# se apartan, sobre todo entre 300 y 4000 Hz; los golpes ceden un poco en esa banda. compose.py baja 8 dB los efectos en los tramos de «realce»: aquí se devuelve lo justo.
# Lo que suena seguido (rotor, rugido, aire) es periódico con la duración del vídeo: el último fotograma enlaza con el primero.
# Para mirar sin oído: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json (nombre, instante, nivel, pista).


def sfx_track(path):
    import re
    import shutil
    import unicodedata
    import wave
    SR = sfx.SR

    def rap(n):                           # el primer tamaño ≥ n con factores 2, 3 y 5 (la FFT va diez veces más deprisa)
        return min(q for a in range(12) for b in range(6) if (q := 3 ** a * 5 ** b * 2 ** max(0, int(np.ceil(np.log2(n / (3 ** a * 5 ** b)))))) >= n)
    N2 = rap(int((END + 1) * SR))
    L = (N2 + 0.5) / SR                  # para que int(L · SR) = N2
    FIN = int(END * 60) / 60             # aquí acaba el último fotograma: el vídeo vuelve a empezar
    ts = np.arange(N2) / SR
    PI2 = 2 * np.pi
    pista = {k: np.zeros((N2, 2)) for k in ("heli", "fuego", "agua", "aire", "golpes")}
    eco = {k: np.zeros((N2, 2)) for k in ("golpes", "valle")}    # lo que rebota: «golpes», en el cortado (corto); «valle», de monte en monte (largo)
    suc = []                             # los sucesos con nombre: [nombre, instante, LUFS, pista]
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731

    # ------------------------------------------------------------ los tiempos: se ejecutan estado.js y camara.js con node (a 200 Hz)
    class N(dict):
        __getattr__ = dict.__getitem__

    def nn(w):
        return "".join(ch for ch in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(ch) != "Mn" and ch.isalnum())

    def wt(line, word, k=1, dflt=None, fin=False):   # palabra k-ésima de una frase, −0,03 s como la escena; fin: donde acaba
        hits = [w for w in WORDS if w["line"] == line and nn(w["w"]) == nn(word)]
        return (hits[k - 1]["end"] if fin else hits[k - 1]["start"] - 0.03) if len(hits) >= k else dflt

    T = N({k: wt(v[2], v[0], v[1]) for k, v in Q["cues"].items()})
    falta = [k for k, v in T.items() if v is None]
    for k in falta:
        T[k] = min((w["start"] for w in WORDS if w["line"] == Q["cues"][k][2]), default=END) - 0.03
    if falta:
        print(f"sfx: cues sin palabra en tiempos.json (suenan al empezar su frase): {falta}")
    T["end"] = END
    fin_linea = [l["end"] for l in LINES]
    nk = int(L * 200) + 2
    tk = np.arange(nk) / 200
    JS = """
      import { readFileSync } from 'fs'; const W = process.argv[1], lee = f => JSON.parse(readFileSync(W + '/../' + f, 'utf8'));
      const E = await import('file://' + W + '/estado.js'), C = await import('file://' + W + '/camara.js');
      const T = E.tiemposDe(lee('tiempos.json'), lee('video.json')), S = E.makeEstado(T), V = (x, y, z) => ({ x, y, z }), K = C.keysCamara(T, S.TB, S, V), n = +process.argv[2], r = { TB: S.TB, cam: [], mira: [], heli: [], fuego: [], vapor: [] };
      for (let i = 0; i < n; i++) { const t = Math.min(i / 200, T.end), c = C.toma(K, t), h = S.heli(t); r.cam.push(c.p); r.mira.push(c.f); r.heli.push(h.pos); r.fuego.push([S.fuegoA(t), S.fuegoC(t), S.fuegoD(t)]); r.vapor.push(S.vapor(t)); }
      console.log(JSON.stringify(r));"""
    ESC = None
    nodos = [shutil.which("node")]
    try:
        import playwright
        nodos.append(os.path.join(os.path.dirname(playwright.__file__), "driver", "node"))           # el node que trae Playwright, si está
    except Exception:
        pass
    for q in filter(None, nodos):
        try:
            r = subprocess.run([q, "--input-type=module", "-e", JS, os.path.join(PROJ, "web"), str(nk)], capture_output=True, text=True, check=True, timeout=90)
            ESC = json.loads(r.stdout)
            break
        except Exception as e:
            print("sfx: no pude ejecutar la escena con", q, (getattr(e, "stderr", "") or str(e))[-300:])
    TB = N()
    if ESC:
        TB.update(ESC["TB"])
        P, MIRA, HE = (np.array(ESC[k], float) for k in ("cam", "mira", "heli"))
        s_fA, s_fC, s_fD = np.array(ESC["fuego"], float).T
        s_vapor = np.array(ESC["vapor"], float)
    else:
        print("sfx: SIN NODE: leo solo las fórmulas de TB; distancias y curvas, aproximadas")
        f = re.sub(r"//.*", "", open(os.path.join(PROJ, "web", "estado.js"), encoding="utf-8").read())
        for k, e in re.findall(r"(\w+): (T\.[^,}]+)", re.search(r"const TB = \{(.*?)\};", f, re.S).group(1)):
            TB[k] = float(eval(e, {"__builtins__": {}}, {"T": T}))
        ip = lambda K: np.stack([np.interp(tk, [q[0] for q in K], [q[1][i] for q in K]) for i in range(3)], 1)  # noqa: E731
        P = ip([(0, (9, 8, 21)), (TB.golpe, (3, 12, 9)), (T.heli, (1, 11, 6)), (T.una, (4.5, 3.3, 9)), (T.icao, (0.4, 10, 1.5)), (T.mas, (0, 23, 13)), (T.internacional2, (0, 26, 16)), (T.india, (5, 12, 21)), (END, (9, 8, 21))])
        HE = ip([(0, (-5, 13, -14)), (T.no, (-14.6, 10.4, -21.8)), (T.icao, (-3.5, 8, -52)), (T.organizacion, (72, 36, -104)), (T.elite + 1.2, (70, 34, -48)), (END, (-5, 13, -14))])
        MIRA = P + np.array([0, 0, -40.0])
        lin = lambda a, b: cl((tk - a) / (b - a))  # noqa: E731
        s_fA, s_fC, s_fD = 1 - lin(TB.golpe, TB.golpe + 1.1), 1 - 0.8 * lin(TB.golpe + 0.4, T.es), 1 - lin(TB.golpe, T.con + 0.6)
        s_vapor = lin(TB.golpe, TB.golpe + 0.5) * (1 - lin(T.con, T.es + 0.6))
    js = lambda f: re.sub(r"//.*", "", open(f, encoding="utf-8").read()) if os.path.exists(f) else ""  # noqa: E731
    COR, LET = js(os.path.join(PROJ, "web", "coreo.js")), js(os.path.join(PROJ, "web", "letras.js"))

    def lee(patron, dflt, donde=None):    # los números de la coreografía de las letras (lo que tarda cada una)
        m = re.search(patron, COR if donde is None else donde)
        if not m:
            print("sfx: no encuentro en coreo.js / letras.js", patron)
        return tuple(float(x) for x in m.groups()) if m else dflt
    KT, = lee(r"golpeK = ([\d.]+)", (0.56,), LET)                                                    # en qué parte de su alzado da la letra contra el tope
    P_ICAO = lee(r"TB\.icao \+ i \* ([\d.]+), ([\d.]+)", (0.09, 0.62))
    P_GIRA = (0.02, 0.06)                                                                            # la fila gira de una pieza (vuelca, en coreo.js): las cuatro se asientan casi a la vez
    P_SALE = lee(r"TW\[i\] - ([\d.]+) \+ j \* ([\d.]+), ([\d.]+)", (0.09, 0.026, 0.40))
    P_TABLA = lee(r"mx\(TB\.tabla \+ ([\d.]+), TB\.tablaFin - ([\d.]+), i / 25\)", (0.12, 0.40)) + lee(r"t0 \+ j \* [\d.]+, ([\d.]+)", (0.50,))
    P_BAJA = lee(r"T\.iker - ([\d.]+)", (0.42,)) + (0.008,)                                         # las dos columnas se tumban a la vez, de abajo arriba
    P_OTRA = lee(r"TB\.vuelve \+ ([\d.]+) \+ i \* ([\d.]+) \+ j \* [\d.]+, ([\d.]+)", (0.04, 0.018, 0.42))
    P_VUELA, = lee(r"k = pr\(t, z0, ([\d.]+)\)", (0.58,))
    P_TODO = lee(r"T\.todo - ([\d.]+) \+ n \* ([\d.]+), ([\d.]+)", (0.30, 0.022, 0.46))
    P_75 = lee(r"T\.precio - ([\d.]+) \+ n \* ([\d.]+), ([\d.]+)", (0.34, 0.07, 0.62))
    P_KILO = lee(r"TB\.abreK \+ ([\d.]+) \+ i \* ([\d.]+), ([\d.]+)", (0.26, 0.09, 0.30))
    P_CIERRA, = lee(r"f3 = T\.con - ([\d.]+)", (0.50,))
    q = lee(r"TB\.rompeK - ([\d.]+), ([\d.]+)", (0.26, 1.45))
    TIEMBLA = TB.rompeK - q[0]                                                                        # la K suelta empieza a temblar y…
    PARTE = TIEMBLA + q[1] * lee(r"smoothstep\(([\d.]+), [\d.]+, uK\) \* \(\(uK", (0.3,), LET)[0]           # …aquí se hace trizas
    P_LLEGA = lee(r"T\.no - ([\d.]+), ([\d.]+)", (0.16, 0.50))
    sube_i = lambda a, b, d: np.array([a + (b - a) * i / 25 + KT * d for i in range(26)])  # noqa: E731

    # ------------------------------------------------------------ las curvas que mandan en el sonido (a 200 Hz)
    al = lambda y: np.interp(ts, tk, y)  # noqa: E731    de 200 Hz a audio
    pr = lambda t, t0, d: cl((np.asarray(t, float) - t0) / d)  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)
    DER = np.cross(MIRA - P, [0, 1, 0])                                                              # la derecha del cuadro
    DER /= np.linalg.norm(DER, axis=1)[:, None]

    def donde(q):                         # metros de la cámara a un punto (fijo o que se mueve) y a qué lado cae (−1…1)
        v = np.asarray(q, float) - P
        d = np.linalg.norm(v, axis=1)
        return d, cl((v * DER).sum(1) / d * 1.5, -0.85, 0.85)
    vel = np.linalg.norm(np.gradient(P, 1 / 200, axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 20, "edge"), np.hanning(41) / 20, "same")[20:-20]
    d_he, p_he = donde(HE)
    en = lambda y, t: float(np.interp(t, tk, y))  # noqa: E731

    # ------------------------------------------------------------ ladrillos
    memo = {}

    def carga(n):                         # del proyecto; si no está copiado, de otros dos de este repositorio
        if n not in memo:
            for p in (PROJ, os.path.join(REPO, "projects", "bomberados_forestal"), os.path.join(REPO, "projects", "bomberados_alfabeto")):
                f = os.path.join(p, "assets", "sfx", n + ".mp3")
                if os.path.exists(f):
                    break
            raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", f, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
            memo[n] = _onset(np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64))
        return memo[n]

    def est(y):                           # a estéreo
        y = np.asarray(y, float)
        return y if y.ndim == 2 else np.repeat(y[:, None], 2, axis=1)

    def pan(y, p):                        # p: −1 izquierda … 1 derecha (número o curva), potencia constante
        a = (cl(np.asarray(p, float), -1, 1) + 1) * np.pi / 4
        return np.stack([y * np.cos(a), y * np.sin(a)], 1) * np.sqrt(2)

    def conv(x, h):                       # convolución rápida, por canales
        x, h = est(x), est(h)
        m = rap(len(x) + len(h))
        return np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(h, m, axis=0), m, axis=0)[:len(x) + len(h)]

    def color(d, pts, seed, ch=2, junto=0.0):   # ruido con el espectro pts = [(Hz, dB), …]; junto: parte común a los dos canales
        n, m = int(d * SR), rap(int(d * SR))
        f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 5)
        H = dB(np.interp(np.log2(f), np.log2([a for a, _ in pts]), [b for _, b in pts]))
        w = np.random.default_rng(seed).standard_normal((m, ch + (junto > 0)))
        if junto > 0:
            w = w[:, :ch] * np.sqrt(1 - junto) + w[:, ch:] * np.sqrt(junto)
        y = np.fft.irfft(np.fft.rfft(w, axis=0) * H[:, None], m, axis=0)[:n]
        return y / np.sqrt((y ** 2).mean())

    def lento(d, fmax, seed, k):          # vaivén al azar por debajo de fmax Hz: exp(k · ruido), media ≈ 1
        n = int(d * 200) + 2
        X = np.fft.rfft(np.random.default_rng(seed).standard_normal(n))
        X *= np.exp(-(np.fft.rfftfreq(n, 1 / 200) / fmax) ** 2)
        y = np.fft.irfft(X, n)
        return np.interp(np.arange(int(d * SR)) / SR, np.arange(n) / 200, np.exp(k * y / y.std() - k * k / 2))

    def barrido(d, fc, ancho, seed, ch=1, paso=0.5):   # ruido cuya banda se mueve: fc(t) en Hz (curva), ancho en octavas (si es estrecho, paso más fino)
        n = len(_t(d))
        m = rap(n)
        X = np.fft.rfft(np.random.default_rng(seed).standard_normal((m, ch)), axis=0)
        lf, lc, y = np.log2(np.maximum(np.fft.rfftfreq(m, 1 / SR), 5)), np.log2(np.broadcast_to(np.asarray(fc, float), (n,))), np.zeros((n, ch))
        for b in np.arange(6, 14, paso):
            g = np.exp(-((b - lc) / ancho) ** 2)
            if g.max() > 0.003:
                y += np.fft.irfft(X * (np.cos(np.pi * cl((lf - b) / (2 * paso), -0.5, 0.5)) * 2 ** (-b / 2))[:, None], m, axis=0)[:n] * g[:, None]
        y /= np.sqrt((y ** 2).mean()) + 1e-12
        return y if ch > 1 else y[:, 0]

    def chasca(d, ritmo, seed, f=(900, 7000), tau=(0.0006, 0.004), ancho=0.9, puro=0.6, pocos=1.9, k=None):   # chasquidos sueltos y en racimo, muchos flojos y pocos fuertes, repartidos en estéreo; k: curva 0–1 de cuántos suenan
        n, rng, y, golpes = int(d * SR), np.random.default_rng(seed), np.zeros((int(d * SR), 2)), []
        for _ in range(48):
            fk, tk_ = f[0] * (f[1] / f[0]) ** rng.random(), tau[0] * (tau[1] / tau[0]) ** rng.random()
            t = np.arange(int(8 * tk_ * SR) + 60) / SR
            w = np.exp(-t / tk_) * cl(t / 0.0008)
            q = (np.sin(PI2 * fk * t * (1 - 0.15 * t / t[-1])) * puro + rng.standard_normal(len(t)) * (1 - puro)) * w
            q -= w * q.sum() / w.sum()    # sin continua: nada retumba
            golpes.append(q / np.sqrt((q ** 2).sum()))
        m = max(1, rng.poisson(ritmo * d))
        p, r = rng.uniform(0, n, m), rng.random(m) < 0.4
        p[r] = p[rng.integers(0, m, r.sum())] + rng.exponential(0.02, r.sum()) * SR
        a, q, s = np.minimum(7, rng.pareto(pocos, m) + 0.3), (rng.uniform(-ancho, ancho, m) + 1) * np.pi / 4, rng.random(m)
        p = p.astype(int) % n
        if k is not None:
            a = a * (s < k[p])
        for i, j, a_, q_ in zip(p, rng.integers(0, 48, m), a, q):
            if a_ > 0:
                g = golpes[j][:n - i] * a_
                y[i:i + len(g), 0] += g * np.cos(q_)
                y[i:i + len(g), 1] += g * np.sin(q_)
        return y / (np.sqrt((y ** 2).mean()) + 1e-12)

    def granos(x, d, seed, g=(0.6, 1.3), xf=0.2):   # un ambiente corto hecho largo sin que se note que se repite: trozos al azar fundidos entre sí
        rng, k, y, i = np.random.default_rng(seed), int(xf * SR), np.zeros((int(d * SR) + 2 * SR, 2)), 0
        while i < d * SR:
            m = min(len(x), int(rng.uniform(*g) * SR))
            q = x[(j := rng.integers(0, len(x) - m + 1)):j + m].copy()
            q[:k] *= np.sin(np.linspace(0, np.pi / 2, k))[:, None]
            q[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None]
            y[i:i + m] += q[:len(y) - i]
            i += m - k
        y = y[:int(d * SR)]
        return y / np.sqrt((y ** 2).mean())

    def sonoridad(x):                     # LUFS momentáneos (el máximo en 0,4 s) de un sonido suelto: así todos se ajustan con la misma vara
        m, w = rap(len(x) + 4800), int(0.4 * SR)
        z = np.exp(-1j * PI2 * np.fft.rfftfreq(m, 1))
        K = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z ** 2) / (1 - 1.69065929318241 * z + 0.73248077421585 * z ** 2) * (1 - z) ** 2 / (1 - 1.99004745483398 * z + 0.99007225036621 * z ** 2)
        e = np.cumsum(np.concatenate([np.zeros(w), (np.fft.irfft(np.fft.rfft(x, m, axis=0) * K[:, None], m, axis=0) ** 2).sum(1), np.zeros(w)]))
        return -0.691 + 10 * np.log10((e[w:] - e[:-w]).max() / w + 1e-12)

    def put(x, t0, lu, dur=None, fi=0.004, fo=0.1, a="golpes", p=None, n=None, en=None, e=0.0):
        # un sonido corto a «lu» LUFS (momentáneos, él solo) que empieza en t0; p: dónde (−1…1); e: cuánto rebota en la calle; n: su nombre en sucesos.json y en: el instante de la escena que tiene que clavar
        x = carga(x) if isinstance(x, str) else est(x)
        x = _tramo(x if p is None else pan(x.mean(1), p), min(len(x) / SR, dur or 99), fi, fo)
        x = x * dB(lu - sonoridad(x))
        _put(pista[a], x, t0)
        if e > 0:
            _put(eco.get(a, eco["golpes"]), x * e, t0)
        if n:
            suc.append([n, float(t0 if en is None else en), float(lu), a])

    def capa(n, t0, lu, dur=0.3, pp=1.0, fo=0.08, corte=None, **k):   # un sonido de archivo colocado por su golpe más fuerte, no por su principio; corte = (Hz graves, Hz agudos)
        x = carga(n) if pp == 1 else _pitch(carga(n), pp)
        i = int(np.argmax(np.abs(x).max(1)))
        j = max(0, i - int(0.12 * SR))
        x = x[j:j + int(dur * SR)]
        if corte:
            x = filtra(x, *corte)
        put(x, t0 - (i - j) / SR, lu, None, 0.004, fo, **k)

    def filtra(x, a=None, b=None):        # quita lo que hay por debajo de «a» Hz y por encima de «b» Hz (una octava de caída suave)
        m = rap(len(x) + 2400)
        lf = np.log2(np.maximum(np.fft.rfftfreq(m, 1 / SR), 1))
        H = np.ones(len(lf))
        if a:
            H = H * sm(np.log2(a) - 1, np.log2(a), lf)
        if b:
            H = H * (1 - sm(np.log2(b), np.log2(b) + 1, lf))
        return np.fft.irfft(np.fft.rfft(x, m, axis=0) * (H[:, None] if x.ndim == 2 else H), m, axis=0)[:len(x)]

    def hazsitio(x, q):                   # baja «q» dB lo que hay entre 350 y 3400 Hz: para lo que cae justo encima de una palabra clave
        m = rap(len(x) + 2400)
        f = np.fft.rfftfreq(m, 1 / SR)
        return np.fft.irfft(np.fft.rfft(x, m, axis=0) * dB(-q * sm(230, 400, f) * (1 - sm(3000, 4400, f))).reshape([-1] + [1] * (x.ndim - 1)), m, axis=0)[:len(x)]

    def denso(x, k=1.6):                  # lo aprieta (saturación suave): suena igual de fuerte con menos pico, así no lo aplasta el limitador
        return np.tanh(k * x / np.abs(x).max())

    def modos(d, M, seed=0, at=0.0004):   # pieza rígida golpeada: parciales [(Hz, fuerza, segundos que tarda en apagarse), …]
        t, r = _t(d), np.random.default_rng(seed).uniform(0, 1.2, len(M))
        return sum(a * np.sin(PI2 * f * t + q) * np.exp(-t / u) for (f, a, u), q in zip(M, r) if f < 16000) * cl(t / at)

    def chas(d, tau, seed, sub=2):        # el chasquido del contacto: ruido sin graves que muere en tau
        w = np.random.default_rng(seed).standard_normal(int(d * SR))
        return (w - np.roll(w, sub)) * np.exp(-_t(d) / tau) * 0.7

    def campana(f, d=1.2, brillo=0.5, tau=0.3):    # campanita suave: parciales de barra con el ataque redondeado
        t = _t(d)
        return sum(a * np.sin(PI2 * f * m * t + m) * np.exp(-t / (d * tau / m ** 0.6)) for m, a in [(1, 1), (2.0, 0.28 * brillo), (2.76, 0.3 * brillo), (5.4, 0.16 * brillo)] if f * m < 15000) * cl(t / 0.004)

    def marimba(f, d=0.9, tau=0.26):      # lámina de madera: fundamental, cuarta parcial y décima; el golpe de la baqueta, blando
        t = _t(d)
        return (np.sin(PI2 * f * t) * np.exp(-t / tau) + 0.26 * np.sin(PI2 * 3.98 * f * t) * np.exp(-t / (0.22 * tau)) + 0.08 * np.sin(PI2 * 9.9 * f * t) * np.exp(-t / 0.02) + 0.30 * np.sin(PI2 * 0.5 * f * t) * np.exp(-t / 0.05)) * cl(t / 0.0015)

    def tono(d, f, tau, arm=(1, 0.25, 0.1)):   # tono de altura f (número o curva) que se apaga en tau
        t = _t(d)
        fa = np.cumsum(np.broadcast_to(np.asarray(f, float), t.shape)) / SR
        return sum(a * np.sin(PI2 * (i + 1) * fa) for i, a in enumerate(arm)) * np.exp(-t / tau) * cl(t / 0.004)

    def bom(d, f0, f1, tau, sat=2.2, baja=0.05):     # golpe grave con armónicos (para que se note también en el altavoz del móvil)
        t = _t(d)
        return np.tanh(sat * np.sin(PI2 * np.cumsum(f1 + (f0 - f1) * np.exp(-t / baja)) / SR) * np.exp(-t / tau) * cl(t / 0.004)) * np.exp(-t / tau)

    def pulsos(frec, IR, seed, var=0.25, temblor=0.0, k=1.0):   # «frec» golpecitos por segundo (curva a ritmo de audio), con fuerza k, que hacen sonar un cuerpo (su respuesta IR): motores y chirridos
        rng, n = np.random.default_rng(seed), len(frec)
        fa = np.cumsum(frec) / SR
        q = np.interp(np.arange(1, int(fa[-1]) + 1), fa, np.arange(n))
        q = np.clip(q + rng.normal(0, temblor * SR, len(q)), 0, n - 1).astype(int)
        tren = np.zeros(n)
        np.add.at(tren, q, 1 + var * rng.standard_normal(len(q)))
        return conv(tren * k, IR)[:n, 0]

    def fogonazo(t0, lu, seed, d=1.8, sube=0.07, bajo=0.7, soplo=0.62, claro=1.0, **k):   # algo grande prende de golpe: soplo, rugido grave que ondea, aire y un puñado de chasquidos
        t = _t(d)

    def bucle(x, xf=0.8):                 # un ambiente que acaba como empieza: el último «xf» funde con lo que habría sonado antes del primer fotograma
        k, f, y = int(xf * SR), int(FIN * SR), np.roll(x, -int(xf * SR), axis=0)
        u = (np.arange(k) / k)[:, None] * np.pi / 2
        y[f - k:f] = y[f - k:f] * np.cos(u) + x[:k] * np.sin(u)
        y[f:] = y[:len(y) - f]
        return y

    def chapa(f, d=0.7, tau=0.09, seed=0, cuerpo=0.5, golpe=0.35):   # una letra de chapa gruesa que da en su tope: parciales de plancha (no armónicos), un golpe sordo debajo y el contacto
        t = _t(d)
        y = modos(d, [(f, 1, tau), (f * 1.003, 0.5, tau * 1.1), (f * 1.59, 0.55, tau * 0.6), (f * 2.14, 0.5, tau * 0.5), (f * 2.83, 0.38, tau * 0.36), (f * 3.91, 0.3, tau * 0.25), (f * 5.6, 0.2, tau * 0.15), (f * 8.1, 0.12, tau * 0.1)], seed)
        return y + cuerpo * np.sin(PI2 * np.cumsum(118 + 90 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.045) * cl(t / 0.001) + golpe * chas(d, 0.0016, seed + 5, 1)

    def nota(f, d=1.0, tau=0.26, brillo=0.5):   # la voz de las letras: lámina de madera con un poco de chapa
        return marimba(f, d, tau) + 0.22 * brillo * campana(2 * f, d, 0.6, 0.3) + 0.10 * modos(d, [(f * 2.83, 1, 0.03), (f * 4.3, 0.7, 0.02)], int(f))

    def soplido(d, f0, f1, seed, forma=1.0, ancho=0.7):   # algo grande que pasa por el aire
        u = _t(d) / d
        return barrido(d, f0 * (f1 / f0) ** u, ancho, seed) * np.sin(np.pi * u ** forma) ** 1.4
    DO = 261.63
    MAY = [DO * 2 ** ((12 * (i // 7) + (0, 2, 4, 5, 7, 9, 11)[i % 7]) / 12) for i in range(26)]      # la escala de la tabla: do mayor, 26 pasos

    # ------------------------------------------------------------ 1 · EL HELICÓPTERO: dos rotores (13,6 golpes/s, cada pala suena dos veces: la de delante y la de detrás), turbina y aire
    fp = round(13.6 * FIN) / FIN                                                                     # un número entero de palas en todo el vídeo: enlaza
    PRE = 0.6                                                                                        # se fabrica con algo de antes (el sonido sale del helicóptero y tarda en llegar)
    n = N2 + int(PRE * SR)
    d = n / SR
    q = np.arange(n) / SR - PRE
    fase = fp * q
    t = _t(0.16)
    IR = sum(a * np.sin(PI2 * f * t + 0.9 * i) * np.exp(-t / u) for i, (f, a, u) in enumerate([(41, 0.8, 0.040), (68, 1.0, 0.032), (104, 1.0, 0.026), (152, 0.85, 0.020), (224, 0.6, 0.014), (330, 0.36, 0.010), (520, 0.22, 0.007)]))
    IR = IR + 0.20 * color(0.16, [(200, -30), (500, -5), (1000, 0), (2200, -4), (5000, -14), (9000, -30)], 7, 1)[:, 0] * np.exp(-t / 0.007) * cl(t / 0.002)
    fuerza = np.random.default_rng(5).normal(1, 0.13, 6)[np.floor(fase).astype(int) % 6]             # ninguna pala da igual que otra
    y = np.zeros(n)
    for desfase, a in ((0.0, 1.0), (0.41, 0.62)):                                                    # rotor de delante y de detrás, casi a contrapié: el «tacatá» de los grandes
        k = (fase + desfase) % 1
        tren = np.zeros(n)
        i = np.flatnonzero(np.diff(k, prepend=k[0]) < -0.5)
        tren[i] = fuerza[i]
        y += a * conv(tren, IR)[:n, 0]
    grave = y / y.std()
    corta = lambda des, c: np.exp(-(((fase + des + 0.5) % 1 - 0.5) / c) ** 2)  # noqa: E731
    pala = corta(-0.03, 0.10) + 0.6 * corta(0.38, 0.10)                                              # el aire que corta cada pala
    aire = color(d, [(180, -24), (400, -6), (800, 0), (1600, -3), (3200, -9), (6500, -18), (12000, -34)], 21, 1)[:, 0] * (0.16 + pala)
    aire /= aire.std()
    fino = color(d, [(1800, -30), (3800, -6), (6500, 0), (10000, -5), (15000, -18)], 22, 1)[:, 0] * (0.35 + 0.8 * pala)
    fino /= fino.std()
    v = 1 + 0.0025 * np.sin(PI2 * 0.7 * q) + 0.0018 * np.sin(PI2 * 1.9 * q)
    turb = sum(a * np.sin(PI2 * np.cumsum(f * v) / SR + i) for i, (f, a) in enumerate([(612, 0.5), (1224, 0.35), (2890, 0.5), (2934, 0.4), (5310, 0.3), (7760, 0.14)])) * (0.8 + 0.2 * np.cos(PI2 * fase))
    turb /= turb.std()
    lle = (ts - np.interp(ts, tk, d_he) / 343 + PRE) * SR                                            # cuándo salió lo que ahora se oye: de ahí sale el Doppler
    dop = lambda x: np.interp(lle, np.arange(n), x)  # noqa: E731
    dd = np.maximum(d_he, 12)
    lejania = lambda e: (32 / dd) ** e  # noqa: E731   lo agudo se pierde antes con la distancia
    ruge = sm(T.con - 0.42, T.con + 0.15, tk) * (1 - sm(T.es - 0.05, T.icao + 0.5, tk))              # «Con este ruido…»: el dron está debajo de las palas
    entra = 1 - 0.55 * sm(T.kilo2 - 0.1, T.ka, tk) * (1 - ruge)
    H1 = dop(grave) * al(lejania(0.85) * dB(-30 + 8.0 * ruge)) + dop(aire) * al(lejania(1.35) * dB(-37 + 15 * ruge) * entra) + dop(fino) * al(lejania(2.0) * dB(-45 + 14 * ruge)) + dop(turb) * al(lejania(1.6) * dB(-50.5 + 8 * ruge))
    pista["heli"] += pan(np.tanh(H1 / 0.30) * 0.30, al(p_he * 0.8))
    # el aire del rotor contra el micrófono, mientras el dron está al lado de Iker
    x = color(L, [(25, -10), (55, 0), (110, -3), (220, -12), (500, -26)], 23, junto=0.3) * (0.55 + 0.7 * dop(pala / pala.max()))[:, None] * lento(L, 5, 24, 0.35)[:, None]
    pista["heli"] += x * al(dB(-31) * ruge)[:, None]
    for i in np.flatnonzero((np.diff(ruge > 0.5, prepend=False)) & (ruge > 0.5))[:1]:
        suc.append(["el rotor encima (con este ruido…)", float(tk[i]), -22.0, "heli"])
    k = np.argmin(np.where((tk > T.es) & (tk < T.reves), np.abs(np.gradient(d_he, 1 / 200)), 1e9))
    # cruza por delante y se va hacia la ladera: soplido grande que se lo lleva
    d = 1.5
    q0 = T.es + 0.05
    y = soplido(d, 900, 210, 31, 0.8, 0.8) + 0.5 * soplido(d, 300, 90, 32, 0.8, 0.6)
    put(pan(y, np.linspace(en(p_he, q0), en(p_he, q0 + d), len(y))), q0, -25.5, d, 0.1, 0.4, "aire", n="el helicóptero cruza y se va")

    # ------------------------------------------------------------ 2 · EL INCENDIO: rugido de copas, crepitar y piñas que saltan; lo ahoga el agua
    def incendio(seed, cerca):            # «cerca» 0–1 (curva): más presencia y más chasquidos
        x = color(L, [(25, -24), (50, -5), (85, 0), (180, 0), (300, -5), (480, -13), (900, -34)], seed, junto=0.55) * lento(L, 1.1, seed + 1, 0.32)[:, None] * 0.66
        x += color(L, [(120, -34), (260, -5), (480, 0), (900, -5), (1600, -13), (3000, -25), (6000, -40)], seed + 2, junto=0.25) * (lento(L, 6, seed + 3, 0.42) * (0.25 + 0.27 * cerca))[:, None]
        x += color(L, [(1500, -40), (3500, -8), (7000, 0), (11000, -5), (16000, -20)], seed + 4) * (lento(L, 8, seed + 5, 0.5) * (0.04 + 0.05 * cerca))[:, None]
        x += chasca(L, 38, seed + 6, (1400, 8500)) * (0.10 + 0.17 * cerca)[:, None]
        x += chasca(L, 2.6, seed + 7, (420, 1900), (0.003, 0.012), 0.8, 0.75) * (0.06 + 0.16 * cerca)[:, None]   # las piñas: secas y huecas
        x += granos(carga("brasas"), L, seed + 8) * (0.07 + 0.12 * cerca)[:, None]
        return bucle(x + np.tanh(granos(_pitch(carga("fuego"), 0.72), L, seed + 9) / 2.5) * 2.5 * (0.24 + 0.18 * cerca)[:, None])
    SITA, SITC = (-22, -6, -16), (-40, -12, -80)
    for seed, sitio, s_, base, amp in ((41, SITA, s_fA, -29.0, 1.0), (47, SITC, s_fC, -35.0, 0.8)):
        d_, p_ = donde(sitio)
        x = incendio(seed, al(cl(1.3 - d_ / 60, 0.15, 1.0)))
        g = filtra(x, None, 260)                                                                     # al caerle el agua se apaga primero lo claro y queda un ronquido que muere
        x = (x - g) * al(s_ ** 1.7)[:, None] + g * al(s_ ** 0.9)[:, None]
        k = (38 / np.maximum(14, d_)) ** 0.75
        pista["fuego"] += (pan(x.sum(1) * 0.5, al(p_)) * 0.55 + x * 0.6 * amp) * al(dB(base) * k)[:, None]
    pista["fuego"] = np.tanh(pista["fuego"] / 0.22) * 0.22                                            # ningún chasquido sobresale

    # ------------------------------------------------------------ 3 · LA PESA QUE SE HACE AGUA: cable, hierro, ¡clanc!, caída, GOLPE, cascada y vapor
    FE = [(58, 0.7, 0.30), (97, 1, 0.26), (161, 0.95, 0.22), (243, 0.8, 0.17), (377, 0.55, 0.12), (561, 0.4, 0.09), (905, 0.28, 0.06), (1490, 0.2, 0.04), (2650, 0.14, 0.03), (4300, 0.10, 0.02)]   # una pieza de hierro de una tonelada

    def cruje(d, seed, f=(16, 46), k=None):   # hierro y cable que aguantan peso: se agarra y se suelta (cada tirón hace sonar la pieza)
        t = _t(d)
        fr = f[0] + (f[1] - f[0]) * cl(0.5 + 0.35 * np.sin(PI2 * 1.15 * t + seed) + 0.3 * np.sin(PI2 * 2.7 * t + 2 * seed))
        ir = modos(0.35, [(f_ * (1 + 0.013 * (seed % 5)), a, u * 0.35) for f_, a, u in FE], seed) + 0.25 * chas(0.35, 0.002, seed)
        y = pulsos(fr, ir, seed, 0.5, 0.004, 1.0 if k is None else k)
        fa = 1350 + 420 * np.sin(PI2 * 0.9 * t + seed) + 160 * np.sin(PI2 * 3.1 * t)                  # el chirrido del cable en la argolla
        ch = (np.sin(PI2 * np.cumsum(fa) / SR) + 0.6 * np.sin(PI2 * np.cumsum(2.02 * fa) / SR) + 0.35 * np.sin(PI2 * np.cumsum(3.05 * fa) / SR)) * cl(np.sin(PI2 * 1.15 * t + seed + 0.6) * 1.4) ** 2 * (0.5 + 0.5 * np.sin(PI2 * np.cumsum(fr * 1.5) / SR))
        return y / y.std() + 0.42 * ch / ch.std()
    d = TB.cae + 0.15
    t = _t(d)
    put(pan(cruje(d, 3) * (0.75 + 0.5 * sm(T.kilo + 0.3, TB.cae - 0.1, t)), -0.1), 0.0, -25.5, d, 0.002, 0.1, n="cruje el hierro colgado", e=0.4)
    # el gancho se abre: ¡CLANC! (grave y con el filo por arriba; el centro, para «caen»)
    d = 1.3
    x = 0.8 * modos(d, FE, 11) + bom(d, 150, 62, 0.12, 2.6) * 0.9 + chas(d, 0.0022, 12, 1) * 0.8 + 0.25 * modos(d, [(3300, 1, 0.05), (5200, 0.8, 0.035), (7900, 0.5, 0.02)], 13)
    _put(x, 0.5 * modos(0.5, FE, 14) + 0.4 * chas(0.5, 0.002, 15), 0.085)
    put(hazsitio(denso(x, 1.3), 5), TB.cae - 0.012, -16.5, d, 0.0005, 0.6, p=en(p_he, TB.cae) * 0.7, n="¡clanc!: se suelta", en=TB.cae, e=0.5)
    # se vuelve agua: el hierro se deshace en un borbotón
    d = 0.5
    t = _t(d)
    put(color(d, [(120, -20), (300, -4), (700, 0), (1500, -5), (4000, -10), (9000, -22)], 50, junto=0.4) * (np.sin(np.pi * (t / d) ** 0.6) ** 2)[:, None], TB.cae + 0.03, -26, d, 0.02, 0.2, "agua", n="el hierro se hace agua")
    # la caída: aire que baja de tono y crece hasta el golpe
    d = TB.golpe - TB.cae - 0.055
    t = _t(d)
    x = barrido(d, 3400 * (420 / 3400) ** (t / d) ** 1.2, 0.6, 51, 2) * (np.exp((t - d) / 0.42))[:, None]
    fs = 1750 * (360 / 1750) ** (t / d) ** 1.15
    x += pan(tono(d, fs * (1 + 0.006 * np.sin(PI2 * 6 * t)), 99, (1, 0.3, 0.12)) * np.exp((t - d) / 0.5) * 0.55, np.linspace(-0.1, -0.35, len(t)))
    x += est(np.tanh(2 * np.sin(PI2 * np.cumsum(52 + 70 * (t / d) ** 2) / SR)) * np.exp((t - d) / 0.20)) * 0.6
    put(x, TB.cae + 0.02, -20.5, d, 0.08, 0.010, n="silbido de la caída", en=TB.cae + 0.02)
    # EL GOLPE
    d = 2.2
    t = _t(d)
    q = TB.golpe
    x = est(1.25 * bom(d, 235, 58, 0.21, 3.4, 0.045) + 0.8 * bom(d, 128, 92, 0.17, 3.0, 0.09) + 0.55 * bom(d, 330, 164, 0.13, 2.4, 0.03))   # graves con armónicos entre 90 y 200 Hz: en el móvil se oye el golpe, no un hueco
    x += color(d, [(35, -14), (70, -2), (140, 0), (260, -3), (450, -10), (900, -28)], 52, junto=0.6) * (cl(t / 0.012) * np.exp(-t / 0.22) * lento(d, 9, 53, 0.35))[:, None] * 0.62
    x += color(d, [(250, -24), (500, -5), (1100, 0), (2400, -1), (5000, -3), (9000, -7), (15000, -16)], 54, junto=0.25) * (cl(t / 0.003) * (0.95 * np.exp(-t / 0.075) + 0.24 * np.exp(-t / 0.20)))[:, None] * 0.85   # la bofetada de tres toneladas de agua
    x += color(d, [(2500, -30), (5000, -4), (8500, 0), (13000, -4), (18000, -14)], 55) * (cl(t / 0.03) * np.exp(-t / 0.55))[:, None] * 0.16
    x += est(chas(d, 0.004, 56, 1)) * 0.5
    _put(x, x[:int(1.6 * SR)].copy(), 0.105, 0.95)                                                   # primero la punta de la columna; una décima después, el grueso (y ahí ya no manda el «realce» de «toneladas»)
    x = np.tanh(x * 1.1)
    put(x, q - 0.004, -5.5, d, 0.0005, 0.9, n="EL GOLPE: el agua rompe en las llamas", en=q, e=0.30)
    _put(eco["valle"], x * 0.10, q)
    capa("trueno", q + 0.03, -19, 1.6, 0.8, 0.9, (None, 300))
    # ramas que se parten y piñas que revientan con el agua encima
    d = 1.2
    t = _t(d)
    put(chasca(d, 60, 57, (300, 2600), (0.002, 0.012), 0.8, 0.5) * np.exp(-t / 0.35)[:, None], q + 0.05, -23, d, 0.002, 0.3, "agua", n="ramas que se parten")
    # la cascada: sigue cayendo lo que queda del cubo y chorrea por las copas
    k = np.where(tk < q, 0, np.exp(-np.maximum(0, tk - q - 0.75) / 0.42)) * cl((tk - q) / 0.03)
    x = color(L, [(150, -18), (320, -4), (700, 0), (1500, -3), (3500, -6), (8000, -11), (14000, -22)], 58, junto=0.2) * lento(L, 13, 59, 0.35)[:, None] + 0.7 * granos(carga("agua"), L, 60)
    pista["agua"] += x * (al(k) * dB(-30.5))[:, None]
    k = np.where(tk < q, 0, np.exp(-np.maximum(0, tk - q - 0.5) / 1.0)) * cl((tk - q - 0.1) / 0.4)
    pista["agua"] += chasca(L, 90, 61, (1200, 5200), (0.001, 0.005), 0.95, 0.85) * (al(k) * dB(-38))[:, None]   # el chorreo, gota a gota
    suc.append(["cascada", float(q + 0.03), -30.5, "agua"])
    # el vapor: estalla al tocar y se queda siseando mientras S.vapor lo pinta; las brasas chisporrotean y se callan
    d = 2.0
    t = _t(d)
    put(color(d, [(300, -28), (900, -10), (2200, -2), (4500, 0), (8000, -1), (12000, -5), (17000, -16)], 62, junto=0.15) * (cl(t / 0.12) ** 1.4 * np.exp(-np.maximum(0, t - 0.22) / 0.55) * lento(d, 9, 63, 0.25))[:, None], q + 0.06, -20.5, d, 0.01, 0.7, "agua", n="el vapor estalla")
    kv = s_vapor ** 1.3 * (0.34 + 0.66 * np.exp(-np.maximum(0, tk - T.error) / 1.6))
    x = color(L, [(600, -30), (1500, -14), (3400, -4), (6000, 0), (9500, -1), (13000, -6), (17000, -18)], 64) * lento(L, 2.2, 65, 0.35)[:, None] + granos(carga("vapor"), L, 66) * 0.5 + chasca(L, 30, 67, (2500, 9000)) * 0.35
    pista["agua"] += x * (al(kv) * dB(-32.5))[:, None]
    suc.append(["siseo de vapor", float(q + 0.5), -32.5, "agua"])

    # ------------------------------------------------------------ 4 · EL CUBO gotea (de T.error a la frase del ruido, cada vez más despacio) y la K se abre en KILO
    rg = np.random.default_rng(12)
    q, i = T.error + 0.1, 0
    while q < T.con - 0.1:
        f = rg.uniform(620, 1500)
        t = _t(0.16)
        y = np.sin(PI2 * np.cumsum(f * (1 + 1.1 * (t / 0.05) * np.exp(-t / 0.03))) / SR) * np.exp(-t / 0.022) * cl(t / 0.0015) + 0.12 * chas(0.16, 0.001, 70 + i)
        put(y, q, -34 + rg.uniform(-3, 2.5), None, 0.001, 0.04, p=en(p_he, q) * 0.7 + rg.uniform(-0.2, 0.2), n="gotea el cubo" if i == 0 else None, e=0.5)
        q += rg.uniform(0.10, 0.19) * (1 + 1.4 * (q - T.error) / max(0.5, T.con - T.error))
        i += 1
    q = TB.abreK                          # K → KILO: la K se despega del costado y las otras tres salen de detrás, una a una
    put(soplido(0.45, 420, 1700, 80, 0.9), q - 0.02, -27.5, 0.45, 0.03, 0.12, p=-0.1, n="la K se despega del costado")
    for i, f in enumerate((1, 1.26, 1.4983)):
        put(chapa(2 * DO * f, 0.6, 0.075, 81 + i, 0.55), q + P_KILO[0] + P_KILO[1] * (i + 1) + 0.4 * P_KILO[2], -22.5 + 0.8 * i, 0.6, 0.0005, 0.2, p=-0.2 + 0.25 * i, n="I, L, O: la K se abre en KILO" if i == 0 else None, e=0.45)
    q = T.con - P_CIERRA                  # y se recoge en su sitio
    put(soplido(0.4, 1500, 380, 85, 1.2), q, -28.5, 0.4, 0.03, 0.08, p=-0.1)
    put(chapa(DO * 1.4983, 0.6, 0.08, 86, 0.9), q + 0.42, -24, 0.6, 0.0005, 0.2, p=-0.1, n="KILO vuelve a ser la K del costado", e=0.45)

    # ------------------------------------------------------------ 5 · LA EMISORA: chasquido, pitido, ruido de radio con una voz detrás, la K que se rompe y KILO que llega
    def tubo(x):                          # por un altavoz de emisora: 450–3000 Hz, apretado
        return np.tanh(2.2 * filtra(filtra(x, 520, 2700), 520, 2700) / (np.abs(x).max() + 1e-9) * 1.6)

    def portadora(d, seed, silabas=(), corte=False):   # pulsar, pitido corto, siseo de canal y sílabas que no se entienden (t, dura, primer formante, segundo formante)
        t = _t(d)
        y = 0.13 * color(d, [(300, -20), (700, -4), (1500, 0), (2600, -2), (4000, -20)], seed, 1)[:, 0] * lento(d, 25, seed + 1, 0.5)
        for a, b, f1, f2 in silabas:
            w = cl((t - a) / 0.012) * cl((a + b - t) / 0.05)
            s = sum(np.sin(PI2 * np.cumsum(112 * h * (1 + 0.03 * np.sin(PI2 * 4 * t))) / SR + h) * (np.exp(-((112 * h - f1) / 130) ** 2) + 0.7 * np.exp(-((112 * h - f2) / 190) ** 2)) for h in range(3, 26))
            y += 0.42 * s * w + 0.5 * color(d, [(900, -20), (1800, 0), (3000, -3)], seed + 3, 1)[:, 0] * np.exp(-np.maximum(0, t - a + 0.05) / 0.02) * (t > a - 0.05)
        return tubo(y)
    clic = lambda seed, f=1900: modos(0.05, [(f, 1, 0.003), (f * 1.7, 0.7, 0.002), (f * 0.42, 0.6, 0.005)], seed) + 0.5 * chas(0.05, 0.0008, seed)  # noqa: E731
    pito = lambda d, f: np.sin(PI2 * f * _t(d)) * cl(_t(d) / 0.004) * cl((d - _t(d)) / 0.006)  # noqa: E731
    d_ik, p_ik = donde((1.1, 1.6, 4.7))

    def aprieta(q, lu, n, seed):          # pulsar: chasquido y pitido de «ya puedes hablar»
        put(clic(seed), q - 0.115, lu - 7, None, 0.0005, 0.02, p=en(p_ik, q))
        put(tubo(np.concatenate([pito(0.036, 1245), pito(0.05, 1661)])), q - 0.092, lu, None, 0.002, 0.004, p=en(p_ik, q), n=n)

    def suelta(q, lu, n, seed):           # soltar: cola de ruido, pitido de fin y chasquido
        put(tubo(color(0.11, [(400, -10), (1500, 0), (3000, -3)], seed, 1)[:, 0] * np.exp(-_t(0.11) / 0.05)), q, lu - 1, None, 0.001, 0.02, p=en(p_ik, q))
        put(tubo(pito(0.075, 1047)), q + 0.02, lu, None, 0.002, 0.006, p=en(p_ik, q), n=n)
        put(clic(seed + 1, 1500), q + 0.115, lu - 7, None, 0.0005, 0.02, p=en(p_ik, q))
    aprieta(TB.saleK, -26, "emisora: pitido (sale la K)", 90)
    d = PARTE - TB.saleK
    t = _t(d)
    y = portadora(d, 91, [(0.05, 0.20, 730, 1300)]) * (1 + 0.8 * (lento(d, 18, 95, 0.9) - 1) * cl(t / d))     # «ka», y el ruido se la va comiendo
    put(y, TB.saleK, -29.5, d, 0.004, 0.01, p=en(p_ik, TB.saleK), n="emisora: la K, sola")
    # la K se rompe: chapa fina que revienta y trozos que se lleva el viento (hacia la derecha, como VIENTO)
    d = PARTE - TIEMBLA                                                                              # antes tiembla y se le abren grietas
    t = _t(d)
    x = chasca(d, 45, 98, (1400, 5200), (0.001, 0.006), 0.4, 0.75) * ((t / d) ** 1.5)[:, None] + 0.5 * est(chapa(1730, d, 0.5, 99, 0, 0) * (0.5 + 0.5 * np.sin(PI2 * 41 * t)) * (t / d) ** 2 * np.exp(t / 0.5))
    put(x, TIEMBLA, -28, d, 0.02, 0.004, p=-0.1, n="la K tiembla y se agrieta")
    q = PARTE
    d = 0.9
    rg = np.random.default_rng(29)
    x = est(0.9 * chas(d, 0.006, 100, 1) + 0.8 * modos(d, [(1730, 1, 0.05), (2440, 0.9, 0.04), (3310, 0.8, 0.035), (4870, 0.6, 0.03), (6900, 0.4, 0.02), (410, 0.8, 0.03)], 101) + 0.8 * bom(d, 190, 85, 0.06))
    for i in range(34):
        u = rg.random() ** 1.3
        f = 2300 * 3.2 ** rg.random()
        _put(x, pan(modos(0.16, [(f, 1, 0.02), (f * 1.52, 0.6, 0.014), (f * 2.31, 0.4, 0.008)], i) + 0.3 * chas(0.16, 0.001, i), -0.3 + 1.1 * u), 0.012 + 0.62 * u, (0.55 - 0.35 * u) * (0.4 + 0.6 * rg.random()))
    put(x, q, -19.5, d, 0.0005, 0.25, n="la K se rompe", e=0.4)
    d = 0.95
    y = soplido(d, 700, 2900, 103, 0.55, 0.6)
    put(pan(y, np.linspace(-0.3, 0.85, len(y))), q + 0.03, -26.5, d, 0.02, 0.4, "aire", n="el viento se la lleva")
    d = 0.32
    put(tubo(color(d, [(400, -10), (1500, 0), (3000, -3)], 104, 1)[:, 0] * lento(d, 30, 105, 1.0) * (1 - _t(d) / d)), q + 0.04, -27, d, 0.002, 0.03, p=en(p_ik, q), n="emisora: solo ruido")
    # KILO entera: limpia
    aprieta(TB.saleKilo, -24.5, "emisora: pitido (sale KILO)", 110)
    d = TB.llegaKilo - TB.saleKilo + 0.12
    put(portadora(d, 111, [(0.10, 0.17, 330, 2100), (0.30, 0.24, 470, 900)]), TB.saleKilo, -29, d, 0.004, 0.03, p=en(p_ik, TB.saleKilo), n="emisora: KILO")
    d = P_LLEGA[1]
    y = soplido(d, 420, 1500, 112, 1.3)
    put(pan(y, np.linspace(en(p_ik, TB.saleKilo), en(p_he, TB.llegaKilo), len(y))), T.no - P_LLEGA[0], -26.5, d, 0.05, 0.05, "aire", n="KILO vuela al helicóptero")
    x = 0.8 * campana(4 * DO * 1.26, 1.4, 0.55, 0.34)
    _put(x, campana(4 * DO * 1.4983, 1.2, 0.6, 0.34), 0.085, 0.9)
    _put(x, campana(8 * DO, 1.0, 0.5, 0.3), 0.17, 0.75)
    q = T.no - P_LLEGA[0] + 0.86 * P_LLEGA[1]                                                        # cuando la palabra toca el morro (en el hueco de la voz)
    put(x, q, -20.5, 1.4, 0.001, 0.5, p=en(p_he, q) * 0.6, n="¡KILO llega!: ding", e=0.4)
    suelta(fin_linea[3] + 0.22, -25.5, "emisora: fin de la transmisión", 115)

    # ------------------------------------------------------------ 6 · LAS LETRAS GIGANTES
    paso, sube = P_ICAO[0], P_ICAO[1] * KT
    y = np.zeros(int((3 * paso + sube) * SR))
    for i in range(4):
        _put(y, soplido(sube, 160, 620, 120 + i, 1.5, 0.6) * (0.6 + 0.4 * np.abs(np.sin(PI2 * 17 * _t(sube)))), paso * i)
    put(y, TB.icao, -28, None, 0.02, 0.06, n="se levantan I C A O")
    for i, f in enumerate((0.5, 0.63, 0.75, 1)):                                                     # do, mi, sol, do graves: cada letra pesa
        q = TB.icao + paso * i + sube
        x = chapa(2 * DO * f, 1.3, 0.16, 130 + i, 1.3, 0.5) + 0.75 * bom(1.3, 190, 74 + 6 * i, 0.10, 2.6, 0.03)
        put(denso(x, 1.3), q, -19.0 + 0.5 * i, 1.2, 0.0005, 0.5, p=-0.45 + 0.3 * i, n=f"tope de la {'ICAO'[i]}", e=0.4)
        _put(eco["valle"], est(x) * 0.035, q)
        put(chapa(2 * DO * f, 0.5, 0.06, 135 + i, 0.8, 0.5), q + (1 - KT) * 0.58 * P_ICAO[1], -31, 0.5, 0.0005, 0.2, p=-0.45 + 0.3 * i)   # el rebote
    # la fila se tumba en columna: chapa que gira, y las cuatro se asientan casi a la vez
    d = TB.girado - TB.gira
    t = _t(d)
    put(pan(soplido(d, 260, 1100, 140, 1.2) + 0.35 * cruje(d, 6, (22, 60))[:len(t)] * np.sin(np.pi * t / d), np.linspace(-0.4, 0.4, len(t))), TB.gira, -24.5, d, 0.03, 0.08, n="la fila se tumba en columna")
    for i in range(4):
        put(chapa(DO * (1.5, 1.33, 1.125, 1)[i], 0.7, 0.10, 145 + i, 1.0, 0.4), TB.girado - P_GIRA[1] + P_GIRA[0] * i, -24 + 0.8 * i, 0.7, 0.0005, 0.25, p=0.3 - 0.2 * i, n="la columna se asienta" if i == 0 else None, e=0.4)
    for i, k in enumerate("OACI"):                                                                   # de abajo arriba: do, mi, sol, do
        f = 2 * DO * (1, 1.26, 1.4983, 2)[i]
        x = nota(f, 1.2, 0.30, 0.8) + 0.30 * chapa(f, 1.2, 0.10, 150 + i, 0.7)
        put(x, TB[k] + 0.02, -21 + 0.4 * i, 1.2, 0.001, 0.5, p=-0.3, n=f"{k}: sale su palabra", en=TB[k], e=0.45)
        d = P_SALE[1] * 13 + 0.1
        y = np.zeros(int((d + 0.1) * SR))
        for j in range((12, 8, 5, 13)[i] - 1):                                                       # y detrás, sus letras, una a una
            _put(y, chapa(2 * f * (1 + 0.012 * j), 0.1, 0.018, 160 + j, 0.25, 0.3), P_SALE[1] * j)
        put(pan(y, np.linspace(-0.3, 0.6, len(y))), TB[k] - P_SALE[0] + KT * P_SALE[2], -29, None, 0.002, 0.05)
    # LA TABLA: 26 golpecitos en ola, de la A a la Z (coreo.js dice cuándo), por una escala que sube
    q = sube_i(TB.tabla + P_TABLA[0], TB.tablaFin - P_TABLA[1], P_TABLA[2])
    y = np.zeros((int((q[-1] - q[0] + 1.3) * SR), 2))
    for i in range(26):
        g = nota(MAY[i], 0.9, 0.20 - 0.004 * i, 0.5) * (1.0 - 0.012 * i) + 0.32 * chapa(1.5 * MAY[i], 0.9, 0.045, 170 + i, 0.8, 0.5)
        _put(y, pan(g, -0.45 + (0.9 if i > 12 else 0) + 0.05 * (i % 3)), q[i] - q[0])
    put(np.tanh(y / 1.6), q[0], -21.5, None, 0.001, 0.6, n="la tabla: ALFA (golpe 1 de 26)", e=0.35)
    suc.append(["la tabla: ZULU (golpe 26)", float(q[-1]), -21.5, "golpes"])
    d = q[-1] - q[0] + 0.25
    put(soplido(d, 240, 900, 199, 1.4), q[0] - 0.25, -30, d, 0.1, 0.2, "aire", n="las 26 se levantan")
    x = chapa(DO, 1.2, 0.18, 201, 1.4, 0.4) + bom(1.2, 170, 65, 0.14) + 0.6 * nota(4 * DO, 1.2, 0.4)
    put(denso(x, 1.2), q[-1] + 0.05, -21, 1.2, 0.0005, 0.5, n="la tabla, completa", e=0.5)

    # ------------------------------------------------------------ 7 · LA OLA HASTA EL HORIZONTE: la misma escala, monte a monte, cada vez más lejos; y un acorde que se abre
    d_ola = T.internacional2 - TB.ola
    for m_ in range(5):
        a, dura = TB.ola + d_ola * m_ / 5, d_ola * (0.34 - 0.02 * m_)
        y = np.zeros((int((dura + 1.2) * SR), 2))
        for i in range(13):
            g = nota(MAY[2 * i] * (1 if m_ < 3 else 2 ** ((m_ - 2) / 12 * 0)), 0.8, 0.16, 0.4) + 0.25 * chapa(1.5 * MAY[2 * i], 0.8, 0.035, 210 + i, 0.6, 0.4)
            _put(y, pan(g, (-1) ** m_ * (-0.6 + 1.2 * i / 12) * (1 - 0.14 * m_)), dura * i / 12)
        y = filtra(y, 200 + 90 * m_, 9000 * 0.62 ** m_)                                              # el aire se come lo agudo
        put(np.tanh(y / 1.4), a, -22.5 - 2.0 * m_, None, 0.002, 0.6, p=None, n=f"la ola llega al monte {m_ + 1}", e=0.15)
        _put(eco["valle"], y / (np.abs(y).max() + 1e-9) * (0.022 + 0.012 * m_), a)
        put(bom(0.9, 150 - 12 * m_, 60, 0.12), a, -24 - 2 * m_, 0.9, 0.001, 0.4, p=(-1) ** m_ * 0.3)
    d = T.india - TB.ola + 0.5
    t = _t(d)
    k = sm(0, d_ola + 0.35, t) ** 1.2 * (1 - sm(d_ola + 0.75, d, t))
    x = np.zeros((len(t), 2))
    for i, (r, a) in enumerate(((0.5, 0.9), (1, 0.7), (1.4983, 0.75), (2, 0.6), (2.52, 0.5), (3.7755, 0.35), (4.4949, 0.32), (6, 0.22), (8, 0.18))):   # do con su séptima y su novena: abierto, sin cerrar
        abre = sm(i * 0.10 * d_ola, i * 0.10 * d_ola + 0.6, t)
        for lado in (-1, 1):
            f = DO * r * (1 + lado * 0.0021)
            s = sum(np.sin(PI2 * f * h * t + i + h + lado) / h ** 1.7 for h in range(1, 6) if f * h < 9000) * (1 + 0.15 * np.sin(PI2 * (0.31 + 0.07 * i) * t + i))
            x += pan(s, lado * (0.2 + 0.08 * i)) * (a * abre)[:, None]
    put(x * k[:, None], TB.ola, -22, d, 0.02, 0.4, "aire", n="el acorde se abre", e=0.0)
    kw = sm(T.codigo2, T.nivel, tk) * (1 - sm(T.internacional2 + 0.5, T.india + 0.3, tk))            # viento de altura
    x = barrido(L, 420 * lento(L, 0.7, 230, 0.35) * 1.3, 0.45, 231, 2) * lento(L, 1.0, 232, 0.3)[:, None] + 0.6 * color(L, [(40, -14), (90, 0), (200, -4), (500, -18)], 233, junto=0.2)
    pista["aire"] += x * al(dB(-34.5) * kw)[:, None]
    suc.append(["viento de altura", float(T.mas), -34.5, "aire"])

    # ------------------------------------------------------------ 8 · IKER = INDIA KILO ECHO ROMEO: sol, do, mi, re (se queda en el aire). «¿Cómo te llamas?»: el mismo motivo, sin resolver, y la emisora abierta
    q = T.iker - P_BAJA[0]                                                                           # antes, la tabla se tumba en ola, de la Z a la A: la escala baja, muy flojita
    d = 25 * P_BAJA[1] + 0.4
    y = np.zeros((int((d + 0.6) * SR), 2))
    for i in range(13):
        _put(y, pan(nota(MAY[24 - 2 * i], 0.5, 0.09, 0.3) + 0.3 * chapa(MAY[24 - 2 * i], 0.5, 0.03, 236 + i, 0.8, 0.4), 0.45 - 0.07 * i), 0.18 + 2 * i * P_BAJA[1])
    y[:int(d * SR)] += est(soplido(d, 1300, 260, 238, 0.9)) * 0.5
    put(y, q, -25, None, 0.01, 0.2, n="la tabla se tumba (de abajo arriba)", e=0.35)
    MOT = [1.4983, 2, 2.52, 2.2449]
    for i in range(4):
        q = TB[f"n{i + 1}"]
        x = nota(DO * 2 * MOT[i], 1.4, 0.34, 0.9) + 0.35 * campana(DO * 4 * MOT[i], 1.4, 0.4) + 0.3 * chapa(DO * MOT[i], 1.4, 0.09, 240 + i, 1.0, 0.5) + 0.35 * bom(1.4, 170, 82, 0.07)
        put(x, q + 0.07, -20 + 0.3 * i, 1.4, 0.001, 0.6, p=-0.3 + 0.12 * i, n=f"{('INDIA', 'KILO', 'ECHO', 'ROMEO')[i]} (nota {i + 1})", en=q, e=0.35)
    put(soplido(0.5, 900, 330, 250, 0.9), TB.vuelve, -28, 0.5, 0.05, 0.2, "aire", n="las cuatro se tumban")
    y = np.zeros((int((25 * P_OTRA[1] + 0.7) * SR), 2))
    for i in range(26):                                                                              # y las 26 otra vez en pie, de carrerilla
        _put(y, pan(nota(MAY[i], 0.5, 0.10, 0.3) + 0.35 * chapa(1.5 * MAY[i], 0.5, 0.03, 252 + i, 0.8, 0.5), -0.45 + (0.9 if i > 12 else 0)), P_OTRA[1] * i)
    put(np.tanh(y / 1.6), TB.vuelve + P_OTRA[0] + KT * P_OTRA[2], -26.5, None, 0.001, 0.3, n="la tabla, otra vez en pie", e=0.35)
    ll = wt(10, "llamas", 1, T.llamas + 0.77, True)
    for i, q in enumerate((T.como, 0.5 * (T.como + T.llamas) + 0.03, T.llamas + 0.03, T.llamas + 0.30)):
        x = campana(DO * 2 * MOT[i], 0.9, 0.35, 0.3) + 0.6 * marimba(DO * 2 * MOT[i], 0.9, 0.2)
        put(x, q, -24 + 0.6 * i, None, 0.001, 0.4, p=-0.35 + 0.22 * i, n="¿cómo te llamas?: el motivo, sin resolver" if i == 0 else None, e=0.7)
    d = T.elite - T.llamas - 0.35                                                                    # debajo, la dominante: pide respuesta
    t = _t(d)
    x = sum(pan(np.sin(PI2 * DO * r * t + i) + 0.3 * np.sin(PI2 * DO * 2 * r * 1.002 * t), (-1) ** i * 0.5) for i, r in enumerate((0.75, 1.1225, 1.3348, 1.8877)))
    put(x * (cl(t / 0.5) * cl((d - t) / 0.7))[:, None], T.llamas + 0.3, -29.5, d, 0.05, 0.1, "aire", n="acorde que espera respuesta")
    q = ll - 0.33                                                                                    # Iker ofrece la emisora: canal abierto (en el hueco de la voz) hasta «Comenta»
    aprieta(q + 0.05, -24, "emisora abierta: tu turno", 260)
    d = T.comenta - q + 0.05
    put(portadora(d, 261), q + 0.05, -29.5, d, 0.004, 0.03, p=0.2)
    suelta(fin_linea[9] + 0.04, -26, "emisora: corto", 265)

    # ------------------------------------------------------------ 9 · LA OFERTA: las letras vuelan y se ordenan; el 75 € cae con todo y resuelve el motivo
    d = P_VUELA + 0.3
    y = soplido(d, 300, 1700, 270, 1.1, 0.8) * (0.65 + 0.35 * np.abs(np.sin(PI2 * np.cumsum(9 + 16 * _t(d) / d) / SR)))   # chapas que giran en el aire
    put(pan(y, np.linspace(-0.6, 0.5, len(y))), TB.oferta, -22.5, d, 0.05, 0.2, "aire", n="las letras vuelan a la oferta")
    rg = np.random.default_rng(27)
    q0 = TB.oferta + 0.88 * P_VUELA
    y = np.zeros((int(0.8 * SR), 2))
    for i in range(13):                                                                              # ÉLITE BOMBEROS: trece letras que encajan casi a la vez
        _put(y, pan(chapa(2 * DO * (1, 1.26, 1.4983)[i % 3], 0.4, 0.04, 280 + i, 0.8, 0.6) * rg.uniform(0.6, 1), -0.7 + 1.4 * i / 12), 0.10 * rg.random())
    _put(y, est(1.6 * chapa(DO, 0.7, 0.14, 290, 1.3) + 1.1 * bom(0.7, 180, 70, 0.10) + 0.8 * nota(2 * DO * 1.4983, 0.7)), 0.09)
    put(np.tanh(y / 2), q0, -20, None, 0.001, 0.25, n="ÉLITE BOMBEROS: encajan de golpe", e=0.4)
    q0 = T.todo - P_TODO[0] + KT * P_TODO[2]
    y = np.zeros((int((14 * P_TODO[1] + 0.5) * SR), 2))
    for i in range(14):                                                                              # TODO EL TEMARIO: de izquierda a derecha, subiendo
        _put(y, pan(nota(MAY[4 + i], 0.4, 0.08, 0.4) + 0.5 * chapa(1.5 * MAY[4 + i], 0.4, 0.035, 300 + i, 0.8, 0.6), -0.7 + 1.4 * i / 13), P_TODO[1] * i)
    put(np.tanh(y / 1.5), q0, -23, None, 0.001, 0.25, n="TODO EL TEMARIO: se levanta", e=0.35)
    # el 75 €
    q = T.precio - P_75[0] + KT * P_75[2] + 0.008                                                     # el 7 da en su tope con la palabra; el 5 y el €, detrás
    d = 0.62
    t = _t(d)
    x = color(d, [(3000, -40), (5500, -6), (9000, 0), (14000, -4)], 330) * (np.exp((t - d) / 0.10) * cl((d - t) / 0.004))[:, None] + 0.5 * est(np.sin(PI2 * np.cumsum(62 * 2.6 ** (t / d)) / SR) * np.exp((t - d) / 0.13) * cl((d - t) / 0.006))
    put(x, q - d - 0.012, -26, d, 0.05, 0.002, n="coge aire antes del precio", en=q - d - 0.012)
    d = 1.9
    t = _t(d)
    x = est(1.0 * bom(d, 200, 65.4, 0.20, 3.0, 0.035) + 0.6 * chapa(DO, d, 0.16, 331, 0.9, 0.9) + 0.35 * chapa(2 * DO, d, 0.10, 332, 0, 0.9))
    for i in range(1, 3):
        _put(x, est(chapa(DO * (1, 1.26, 1.4983)[i], d - 0.2, 0.12, 334 + i, 1.2, 0.9)), P_75[1] * i, 0.5)
    for i, f in enumerate(MOT[:3] + [4]):                                                             # el motivo otra vez, deprisa… y ahora sí: do
        g = nota(DO * 2 * f, 1.4, 0.3 if i < 3 else 0.55, 1.0)
        _put(x, pan(g, -0.4 + 0.25 * i), 0.055 * i, 0.45 if i < 3 else 0.8)
    for i, (r, a, tau) in enumerate(((1, 0.42, 0.16), (2, 0.55, 0.22), (2.52, 0.42, 0.2), (2.9966, 0.42, 0.2), (4, 0.56, 0.45), (5.04, 0.42, 0.5), (5.993, 0.38, 0.5), (8, 0.40, 0.6))):   # do mayor; lo que se queda sonando es lo de arriba, que no estorba al «setenta y cinco»
        _put(x, pan(np.sin(PI2 * DO * r * t) * np.exp(-t / tau) * cl(t / 0.0015) + 0.25 * np.sin(PI2 * DO * r * 1.003 * t) * np.exp(-t / tau), (0, -0.3, 0.3, 0, -0.5, 0.5, 0.2, -0.2)[i]) * a * 0.5, 0)
    x += color(d, [(2500, -40), (5000, -8), (9000, 0), (14000, -1), (19000, -10)], 333) * (np.exp(-t / 0.15) * cl(t / 0.001))[:, None] * 0.5
    rg = np.random.default_rng(75)
    for i in range(26):                                                                              # destellos: el sol en la chapa
        u = (i - 7 + rg.random()) / 19
        f, k = 8 * DO * (1, 1.26, 1.4983, 2, 2.52, 2.9966)[i % 6 if i < 8 else min(5, int(6 * u))], _t(0.35)
        _put(x, pan(np.sin(PI2 * f * k) * np.exp(-k / rg.uniform(0.05, 0.12)) * cl(k / 0.002), rg.uniform(-0.95, 0.95) if i < 8 else 1.7 * u - 0.85), 0.012 * i if i < 8 else 0.21 + 0.5 * u, 0.16 * (1 - 0.4 * max(0, u)))
    put(np.tanh(x * 0.75), q, -10.5, d, 0.0005, 0.8, n="75 €: el golpe que resuelve", en=q, e=0.35)

    # ------------------------------------------------------------ 10 · «¡Mándaselo!», el dron y la vuelta a casa
    q = T.mandaselo
    d = 0.5
    y = soplido(d, 520, 3400, 340, 0.8, 0.65)
    put(pan(y, np.linspace(-0.2, 0.75, len(y))), q + 0.01, -25, d, 0.03, 0.12, "aire", n="¡Mándaselo!: sale volando", en=q)
    for i, (r, k) in enumerate(((1.4983, 0.10), (2, 0.20), (2.52, 0.30))):
        put(campana(4 * DO * r, 0.9, 0.6), q + k, -25 + i, 0.9, 0.002, 0.4, p=0.1 + 0.2 * i, n="¡Mándaselo!: tres campanitas" if i == 0 else None, e=0.5)
    d = FIN - T.quien                                                                                # vuelve cargado: el hierro cruje otra vez, cada vez más cerca, y enlaza con el primer fotograma
    t = _t(d)
    put(pan(cruje(d, 3) * (t / d) ** 1.6, -0.1), FIN - d, -28.0, d, 0.05, 0.003, n="vuelve la pesa: cruje el hierro", en=T.quien, e=0.4)
    # aire de monte, siempre debajo: así ningún hueco se queda en silencio de estudio
    pista["aire"] += bucle(color(L, [(60, -22), (140, -6), (300, 0), (700, -3), (1500, -10), (3500, -20), (9000, -36)], 349, junto=0.25) * lento(L, 0.6, 350, 0.3)[:, None]) * dB(-38)
    # la manguera de los bomberos: chorro lejano y constante hasta que cae el agua (TB.cierra), y otra vez al final (gente.js)
    k = np.maximum(1 - sm(TB["cierra"], TB["cierra"] + 0.9, tk), sm(T.precio + 0.15, T.mandaselo, tk))
    pista["agua"] += bucle(color(L, [(300, -24), (900, -7), (2200, 0), (4500, -1), (8000, -6), (14000, -20)], 352, junto=0.5) * lento(L, 6, 353, 0.12)[:, None]) * al(k * dB(-41))[:, None]
    # el aire del dron: sube y se aclara con la velocidad de la cámara, así que cuadra con cualquier retoque de la toma
    pista["aire"] += bucle(barrido(L, al(240 * 2 ** cl(vel / 9, 0, 2.6)), 0.75, 151, 2)) * al(dB(-39.5) * cl(0.25 + vel / 12, 0, 1.8) ** 1.5)[:, None]

    # ------------------------------------------------------------ 11 · MEZCLA
    # lo que rebota: el cortado devuelve el golpe (cuatro ecos cortos y un rastro) y los montes, de lejos y tarde
    d = 0.9
    t = _t(d)
    IR = np.random.default_rng(3).standard_normal((len(t), 2)) * (np.exp(-t / 0.16) * cl((t - 0.03) / 0.03))[:, None] * 0.014
    for q, a, p in ((0.052, 0.26, -0.6), (0.089, 0.22, 0.55), (0.131, 0.18, 0.05), (0.196, 0.12, -0.35)):
        IR[int(q * SR):int(q * SR) + 40] += pan(np.hanning(40) / 20 * a, p)
    pista["golpes"] += filtra(conv(eco["golpes"], IR)[:N2], 260, 3800)
    d = 2.6
    t = _t(d)
    IR = color(d, [(120, -8), (300, 0), (900, -4), (2000, -12), (4500, -28)], 4) * (np.exp(-t / 0.55) * cl((t - 0.18) / 0.25))[:, None] * 0.012
    for q, a, p in ((0.31, 0.30, 0.6), (0.52, 0.22, -0.7), (0.83, 0.16, 0.3), (1.21, 0.10, -0.4)):
        IR[int(q * SR):int(q * SR) + 160] += pan(np.hanning(160) / 80 * a, p)
    pista["aire"] += filtra(conv(eco["valle"], IR)[:N2], 90, 3000)
    # huecos: justo antes de un golpe grande todo lo que suena seguido se aparta un instante (así el golpe parece el doble)
    hueco = np.ones(len(tk))
    for q, a, d in ((TB.golpe, 0.85, 0.045), (T.precio + 0.015, 0.75, 0.06)):
        hueco *= 1 - a * sm(q - 2.2 * d, q - d, tk) * (1 - sm(q - 0.008, q + 0.004, tk))
    tapado = 1 - 0.55 * sm(TB.golpe - 0.01, TB.golpe + 0.02, tk) * (1 - sm(TB.golpe + 0.7, TB.golpe + 2.0, tk))   # y después el golpe tapa al rotor un momento
    # cuándo habla la voz (la de verdad, midiendo su mp3; si no está, las palabras de tiempos.json), a 100 Hz
    sp = np.zeros(N2 // 480 + 2)
    for wd in WORDS:
        sp[int(max(0, wd["start"] - 0.02) * 100):int((wd["end"] + 0.02) * 100)] = 1
    try:
        v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "quiet", "-i", AUDIO, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
        v = np.sqrt((v[:len(v) // 160 * 160].reshape(-1, 160).astype(float) ** 2).mean(1))
        ref = np.percentile(v, 95)
        if ref > 1e-3:
            sp[:] = 0
            sp[:len(v)] = cl((20 * np.log10(v / ref + 1e-9) + 32) / 14)[:len(sp)]
    except Exception:
        print("sfx: sin mp3 de la voz; los efectos se apartan según tiempos.json")
    sp = np.min([np.roll(np.max([np.roll(sp, j) for j in range(-10, 11)], 0), j) for j in range(-10, 11)], 0)   # las pausas de menos de 0,2 s no cuentan: si no, el fondo bombea
    sp = np.max([np.roll(sp, j) for j in range(-5, 8)], 0)                                            # se aparta un pelo antes y vuelve un pelo después
    libre = np.min([np.roll(1 - sp, j) for j in range(-12, 13)], 0)                                    # huecos largos de la voz
    suave = lambda y, k: np.convolve(np.pad(y, k, "edge"), np.hanning(2 * k + 1) / k, "same")[k:-k]  # noqa: E731
    cs = np.arange(len(sp)) / 100
    sp, libre = suave(sp, 7), suave(libre, 8)
    habla = np.interp(ts, cs, sp)                                                                    # la voz, sin retoques: para la guardia
    sp = sp * (0.45 + 0.55 * sm(0.12, 0.6, cs))
    k = sm(FIN - 0.6, FIN - 0.02, cs)
    sp = np.interp(ts, cs, sp * (1 - k) + sp[1] * k)                                                 # el último fotograma, igual de apartado que el primero: el nivel enlaza
    # el «realce» de compose.py (los efectos bajan 8 dB mientras la voz sube 3): a los golpes se les devuelve casi todo; a lo que suena seguido, lo justo
    rs, tm = realce(), np.arange(N2 // 48 + 2) / 1000
    env = np.minimum(1, sum((cl((tm - a) / 0.08) * cl((b - tm) / 0.08) for a, b in rs), np.zeros(len(tm))))
    quien_sube = dict(golpes=0.92, heli=0.62, fuego=0.55, agua=0.62, aire=0.45)
    vuelve = {k: np.interp(ts * 1000, np.arange(len(tm)), (1 - 0.6 * env) ** -g) for k, g in quien_sube.items()}
    f = np.fft.rfftfreq(N2, 1 / SR)
    H, suelo = (sm(240, 420, f) * (1 - sm(3400, 5200, f)))[:, None], sm(16, 36, f)[:, None]             # la banda de la voz; y nada por debajo de 28 Hz, que solo gasta techo
    yf, ym = np.zeros((N2, 2)), np.zeros((N2, 2))    # fuera y dentro de la banda de la voz
    CEDE = dict(golpes=(0.0, 0.28), heli=(0.30, 0.72), fuego=(0.5, 0.75), agua=(0.45, 0.76), aire=(0.45, 0.70))   # cuánto baja cada pista con la voz, fuera y dentro de esa banda
    for k, x in pista.items():
        fuera, dentro = CEDE[k]
        X = np.fft.rfft(x, axis=0) * suelo
        x, m = np.fft.irfft(X, N2, axis=0), np.fft.irfft(X * H, N2, axis=0)
        g = al(hueco * (tapado if k == "heli" else 1)) if k != "golpes" else 1
        g = g * vuelve[k] * cl((FIN + 0.003 - ts) / 0.004)
        x, m = (x - m) * (g * (1 - fuera * sp))[:, None], m * (g * (1 - dentro * sp))[:, None]
        yf += x
        ym += m
        pista[k] = x + m
    # LA VOZ MANDA: guardia que mide, cada 10 ms, la voz (como la deja compose.py) y los efectos; donde un efecto se le acerca demasiado, cede solo ese instante y sobre todo en su banda
    sv = Q.get("mezcla", {}).get("sfx", 0.35)
    try:
        v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "quiet", "-i", AUDIO, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
        v = np.pad(v, (0, max(0, N2 - len(v))))[:N2]
        z = np.exp(-1j * PI2 * np.fft.rfftfreq(N2, 1))
        KW = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z ** 2) / (1 - 1.69065929318241 * z + 0.73248077421585 * z ** 2) * (1 - z) ** 2 / (1 - 1.99004745483398 * z + 0.99007225036621 * z ** 2)
        w = np.hanning(12)[1:-1] / np.hanning(12).sum()
        cada = lambda x: np.convolve(np.add.reduceat((x ** 2).reshape(N2, -1).sum(1), np.arange(0, N2, 480)) / 480, w, "same") + 1e-12  # noqa: E731   energía cada 10 ms, alisada en 0,1 s
        filK = lambda x: np.fft.irfft(np.fft.rfft(x, axis=0) * KW.reshape([-1] + [1] * (x.ndim - 1)), N2, axis=0)  # noqa: E731
        vk = filK(v)
        ek = cada(vk)
        eb = cada(np.fft.irfft(np.fft.rfft(vk) * H[:, 0], N2))
        tc = np.arange(len(ek)) / 100
        ev = np.interp(tc, tm, env)
        gv, gs = (1 + 0.41 * ev) ** 2, (sv * (1 - 0.6 * ev)) ** 2
        tope = lambda e: suave(np.max([np.roll(e, j) for j in range(-11, 12)], 0), 6)  # noqa: E731   entre sílaba y sílaba, la voz sigue contando
        ek, eb = tope(ek) * gv, tope(eb) * gv
        cuando = np.interp(tc, ts, habla)
        libra = lambda q, d, f: sm(q - 0.03, q - 0.01, tc) * (1 - sm(q + d, q + d + f, tc))  # noqa: E731   los dos golpes del vídeo tienen bula un instante
        bg, bv, bp = libra(TB.golpe, 0.18, 0.28), libra(TB.golpe, 0.18, 0.36), libra(T.precio + 0.015, 0.14, 0.2)
        ya = np.fft.irfft(np.fft.rfft(yf, axis=0) * sm(1800, 2600, f)[:, None], N2, axis=0)            # lo de arriba (agua, vapor, brillo) aparte de los graves: la cola del golpe se va siseando, no de un tijeretazo
        yf -= ya
        cerca = 12.0 - 2.5 * np.interp(tc, tk, ruge) + 3.5 * sm(TB.golpe, T.y2, tc) * (1 - sm(fin_linea[1], fin_linea[1] + 0.2, tc))   # «Y no es un error» va floja y con la cola del golpe encima: más sitio
        for x, e, m, b in ((yf, ek, cerca - 24 * bg - 8 * bp, bg), (ya, ek, cerca + 1 - 16 * bv - 9 * bp, bv), (ym, eb, 11.0 - 20 * bg - 5 * bp, bg)):
            g = np.minimum(0, 10 * np.log10(e / (cada(filK(x)) * gs)) - m) * sm(0.25, 0.7, cuando)
            for i in range(1, len(g)):                                                               # baja deprisa y vuelve despacio (45 dB por segundo): si no, la cola de un golpe se hincha en cuanto calla la voz
                g[i] = min(g[i], g[i - 1] + 0.45 + 40 * max(b[i], bp[i]))
            g = suave(np.min([np.roll(g, j) for j in range(-3, 4)], 0), 4)
            x *= np.interp(ts, tc + 0.005, dB(np.maximum(g, -13)))[:, None]
            print(f"sfx: la voz manda: los efectos ceden {-g[cuando > 0.5].mean():.1f} dB de media, {-g.min():.1f} como mucho en t = {tc[g.argmin()]:.2f} s")
        yf += ya
    except subprocess.CalledProcessError:
        print("sfx: sin mp3 de la voz no hay guardia")
    y = yf + ym

    # techo: −8 dBTP con voz, −4,5 en sus huecos largos y, en el realce, lo que compose.py va a quitar. Limitador con anticipación (baja solo el golpe que se pasa) que mira el pico REAL de cada milisegundo (×4 por FFT)
    def picos(x):
        r = 0
        for c in x.T:
            Z = np.zeros(2 * len(c) + 1, complex)
            Z[:len(c) // 2 + 1] = np.fft.rfft(c)
            r = np.maximum(r, np.maximum.reduceat(np.abs(np.fft.irfft(Z, 4 * len(c))), np.arange(0, 4 * len(c), 192)) * 4)
        return r
    pk = picos(y)
    ms = np.arange(len(pk)) / 1000
    techo = -8.1 + 3.5 * np.interp(ms, cs, libre)
    techo += (-1.8 - techo) * sm(TB.golpe - 0.02, TB.golpe - 0.006, ms) * (1 - sm(TB.golpe + 0.30, TB.golpe + 0.5, ms))   # el golpe del vídeo tiene su propio techo
    techo = np.minimum(techo - 20 * np.log10(1 - 0.6 * np.interp(ms, tm, env)), -0.7)
    lim = np.zeros(len(pk))
    for _ in range(3):                    # la segunda y la tercera pasada rematan lo poco que se escapa
        g = np.minimum(0, techo - 20 * np.log10(np.maximum(pk, 1e-9)))
        g = np.min(np.stack([np.roll(g, j) for j in range(-6, 7)]), 0)
        g = np.convolve(np.pad(g, 30, "edge"), np.hanning(13) / np.hanning(13).sum(), "same")[30:-30]
        y *= np.interp(ts * 1000, np.arange(len(g)) + 0.5, dB(g))[:, None]
        lim += g
        pk = picos(y)
    print(f"sfx: pico real {20 * np.log10(pk.max()):.1f} dBTP en t = {pk.argmax() / 1000:.2f} s; limitador, como mucho {lim.min():.1f} dB en t = {lim.argmin() / 1000:.2f} s, y {int((lim < -1).sum())} ms por debajo de −1 dB")
    def escribe(nombre, x):
        with wave.open(nombre, "wb") as wv:
            wv.setnchannels(2)
            wv.setsampwidth(2)
            wv.setframerate(SR)
            wv.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    escribe(path, y)
    if os.environ.get("PISTAS"):
        for k, x in pista.items():
            escribe(os.path.join(os.environ["PISTAS"], k + ".wav"), x)
        json.dump(sorted(suc, key=lambda q: q[1]), open(os.path.join(os.environ["PISTAS"], "sucesos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
