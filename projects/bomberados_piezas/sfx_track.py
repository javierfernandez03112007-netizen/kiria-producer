# Efectos de «Faltan tres piezas» (reducción, adaptador y bifurcación; ficha de Adrián del martes 29, y la venta del temario Élite).
# compose.py ejecuta este archivo con sus funciones (_put, _tramo, _onset, _pitch, _t, sfx, realce, Q, END, WORDS, AUDIO, PROJ, REPO) y llama a
# sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s). NINGÚN segundo a mano: las cues salen de video.json + tiempos.json y de la escena se
# LEEN los sucesos (web/estado.js: «const TB = {…};» y las líneas «TB.x = …;»), las duraciones de sus curvas, la toma (web/camara.js, líneas «k(…);»: el nivel
# de cada cosa sigue a su distancia a la cámara, y el aire del dron, a su velocidad) y los sitios (web/sitios.js). Si algo falta o cambia de forma, avisa y usa
# la copia de aquí. Una cue sin su palabra suena al empezar su frase, con aviso.
# Sintetizado: los dos fuegos, el diésel del camión (explosión a explosión: sube de vueltas con el maneral), la bomba, la sirena, los racores (roce, garra que
# muerde y CLAC), la ola de agua por la línea, los chorros, el vapor, las palmas, los tirones, la columna que se llena, el cerrojo, el rollo del mupi y todo lo
# tonal, en do mayor: las tres piezas suenan DO, MI, SOL; la ola repite DO, MI, SOL al pasar por ellas y los chorros son el DO de arriba; el precio, el acorde.
# De archivo, por debajo (assets/sfx del proyecto o, si no están, de bomberados_turbobomba y bomberados_tetraedro): cristales, fuego, brasas, vapor, ciudad, barra y cepo.
# Niveles: cada suceso se pide en LUFS momentáneos (put) y se mezcla en cuatro pistas (fuego, agua, calle, golpes); con la voz (la de verdad: se mide su mp3)
# las tres primeras bajan a la mitad, y más entre 300 y 4000 Hz; los golpes solo ceden un poco en esa banda. compose.py baja 8 dB los efectos en los tramos de
# «realce»: aquí se les devuelve casi todo. Pico real ≤ −8 dBTP con voz (−4,7 en los CLACS y el cerrojo) y ≤ −4,6 en los huecos largos; en el realce, hasta −0,7.
# Para mirar sin oído: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json (nombre, instante, nivel, pista).


def sfx_track(path):
    import re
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
    pista = {k: np.zeros((N2, 2)) for k in ("fuego", "agua", "calle", "golpes")}
    eco = {k: np.zeros((N2, 2)) for k in ("golpes", "calle")}    # lo que rebota en la fachada y en el camión: lo de los vecinos se aparta de la voz con la calle; todo lo demás va con los golpes
    suc = []                             # los sucesos con nombre: [nombre, instante, LUFS, pista]
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731

    # ------------------------------------------------------------ los tiempos: cues, TB (web/estado.js), cámara (web/camara.js) y sitios (web/sitios.js)
    class N(dict):
        __getattr__ = dict.__getitem__

    def nn(w):
        return "".join(ch for ch in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(ch) != "Mn" and ch.isalnum())

    def wt(line, word, k=1, dflt=None):   # palabra k-ésima de una frase, −0,03 s como la escena
        hits = [w for w in WORDS if w["line"] == line and nn(w["w"]) == nn(word)]
        return hits[k - 1]["start"] - 0.03 if len(hits) >= k else dflt
    fin = lambda n: max((w["end"] for w in WORDS if w["line"] == n), default=END)  # noqa: E731   el final de la frase n

    T = N({k: wt(v[2], v[0], v[1]) for k, v in Q["cues"].items()})
    falta = [k for k, v in T.items() if v is None]
    for k in falta:
        T[k] = min((w["start"] for w in WORDS if w["line"] == Q["cues"][k][2]), default=END) - 0.03
    if falta:
        print(f"sfx: cues sin palabra en tiempos.json (suenan al empezar su frase): {falta}")
    T["end"] = END

    def js(nombre):                       # un archivo de la escena, sin comentarios (vacío si no está)
        f = os.path.join(PROJ, "web", nombre)
        return re.sub(r"//.*", "", open(f, encoding="utf-8").read()) if os.path.exists(f) else ""

    def trozos(s):                        # parte por las comas de fuera (no las de dentro de un paréntesis)
        r, n, i = [], 0, 0
        for j, ch in enumerate(s + ","):
            n += (ch in "([{") - (ch in ")]}")
            if ch == "," and n == 0:
                r.append(s[i:j])
                i = j + 1
        return r
    TB = N(b1=T.reduccion + 0.04, b2=T.adaptador + 0.04, a3=T.una + 0.04, b3=T.dos2 + 0.04, b3d=T.dos2 + 0.13, choca1=T.noeng + 0.03, choca2=T.enganchan + 0.16, nombre3=T.bifurcacion - 0.02,
           abre=T.agua + 0.06, cierra=T.manguera - 0.05, tiron1=T.nosuelta + 0.05, tiron2=T.suelta + 0.1, cartel=T.elite - 0.2, clava=T.precio + 0.08)
    TB.update(a1=TB.b1 - 0.72, a2=TB.b2 - 0.72)
    TB.update(coge1=TB.a1 - 0.68, coge2=TB.a2 - 0.68, coge3=TB.a3 - 0.66, h1=TB.abre + 0.28, h2=TB.abre + 0.48, h3=TB.abre + 0.66, lanza=TB.abre + 0.90)
    TB.update(chorro=TB.lanza + 0.04, corta=T.pero2 + 0.12)
    TB.update(apaga=max(TB.chorro + 0.16, T.apagados - 0.34))
    EST, SIT, GES = js("estado.js"), js("sitios.js"), js("gestos.js")
    cuenta = lambda e: float(eval(e.replace("Math.", ""), {"__builtins__": {}}, {**TB, "T": T, "TB": TB, "max": max, "min": min, "mx": lambda a, b, k: a + (b - a) * k}))  # noqa: E731   una fórmula de la escena
    try:
        blq = re.search(r"const TB = \{(.*?)\};", EST, re.S)
        for q in trozos(blq.group(1)):    # primero el objeto…
            if ":" in q:
                TB[q.split(":", 1)[0].strip()] = cuenta(q.split(":", 1)[1])
        for k, e in re.findall(r"\bTB\.(\w+) = ([^;=][^;]*);", EST[blq.end():]):   # …y luego lo que se le añade, en orden
            TB[k] = cuenta(e)
    except Exception as e:
        print("sfx: no pude leer los sucesos de web/estado.js, uso las fórmulas copiadas:", e)

    def num(patron, dflt, donde=EST):     # números sueltos de la escena (lo que duran sus curvas)
        m = re.search(patron, donde, re.S)
        r, n = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", " ".join(m.groups()))] if m else [], np.size(dflt)
        if len(r) < n:
            print("sfx: no encuentro en la escena", patron)
            r = np.ravel(dflt)
        return np.array(r[:n], float) if np.ndim(dflt) else float(r[0])
    CAM = []
    try:
        for ln in re.findall(r"^\s*k\((.*)\);", js("camara.js"), re.M):
            eval(f"k({ln})", {"__builtins__": {}}, {"T": T, "TB": TB, "P": lambda n: 0, "FU": 0, "RAC": 0, "MU": 0, "VE": 0, "max": max, "min": min, "k": lambda t, p, *_: CAM.append((float(t), np.array(p, float)))})
        CAM.sort(key=lambda q: q[0])
        assert len(CAM) > 8
    except Exception as e:
        print("sfx: no pude leer la toma de web/camara.js, uso una resumida:", e)
        CAM = [(t, np.array(p, float)) for t, p in [(-0.6, (-1.9, 13.4, 39.8)), (T.tres, (-0.8, 9.2, 33.8)), (T.sin + 0.45, (0.2, 5, 29)), (T.primer + 0.45, (0.8, 0.92, 24)), (T.reduccion, (0, 0.56, 23.5)), (T.segundo + 0.3, (2, 1.7, 21.1)),
               (T.adaptador, (-0.4, 0.55, 19.2)), (T.dos, (0.75, 3.4, 21)), (T.bifurcacion, (0.1, 1.4, 16)), (T.puestas, (-0.1, 4.3, 22.6)), (T.agua + 1, (-0.2, 9.9, 33.3)), (T.apagados + 0.1, (-1.2, 10.5, 34.3)), (T.vertical, (0.1, 5.5, 25.9)),
               (T.arriba, (0.7, 2.1, 17.5)), (T.racor2, (0.36, 1.6, 16.2)), (T.vacias, (1.7, 7.8, 29.8)), (T.comenta + 0.35, (2.1, 8.4, 31.2)), (T.todo, (7.35, 2.1, 21.4)), (T.euros + 0.3, (6.7, 1.8, 20.4)), (T.contigo, (4, 6.6, 27.4)), (END + 0.25, (0.4, 10.6, 35.4))]]
    xyz = lambda n, d: num(rf"\b{n} = \{{ (x: .*?z: -?[\d.]+)", d, SIT)  # noqa: E731
    PISO, CONT = xyz("VENTANA", (1.7, 8.25, 0)), xyz("CONTENEDOR", (2.1, 0, 5.75))
    PANEL = num(r"\bPALANCA = \{ p: \[([^\]]+)\]", (-2.9, 1.28, 21.5), SIT)
    LANZA = [num(rf"\b{n}: \{{ p: \[([^\]]+)\]", d, SIT) for n, d in (("balcon", (-1.72, 7.95, 1.02)), ("calle", (4.72, 1.02, 8.5)))]
    MOTOR = PANEL + np.array([-1.3, 0, 4.5])                                                         # el motor va en la cabina, delante del panel
    d_bomba, d_corta = num(r"S\.bomba = .*?TB\.abre - 0\.06, ([\d.]+)", 0.42), num(r"S\.chorro = .*?TB\.corta, ([\d.]+)", 0.36)
    d_llave, d_cartel = num(r"S\.llaveD = .*?TB\.cierra, ([\d.]+)", 0.42), num(r"S\.cartel = .*?TB\.cartel, ([\d.]+)", 0.6)
    d_col = max(0.55, T.arriba + 0.3 - T.llena)
    d_tira = [num(rf"p\(TB\.tiron{i}, ([\d.]+)", d) for i, d in ((1, 0.34), (2, 0.62))]              # cada tirón sube hasta u = 0,5^(1/0,6) y ahí se para en seco
    abc = T.cual - 0.05 + num(r"S\.letra = .*?(\{ a: [\d.]+, b: [\d.]+, c: [\d.]+)", (0, 0.08, 0.16))

    def claves(n, lado, dflt):            # cuándo se mueve cada punta (web/gestos.js: «1: { a: a1 … A: [[t, [x, y, z]], …], B: … }»)
        try:
            s = GES[GES.index(f"{n}: {{ a: a{n}"):]
            s, k, j = s[s.index(f"{lado}: [[") + 3:], 0, 0
            for j, ch in enumerate(s):
                k += (ch == "[") - (ch == "]")
                if k == 0:
                    break
            return [cuenta(trozos(q.strip()[1:-1])[0]) for q in trozos(s[1:j])]
        except Exception as e:
            print("sfx: no pude leer los gestos de web/gestos.js, uso los copiados:", e)
            return dflt
    A1, B1 = claves(1, "A", [T.gorda - 0.2, T.gorda + 0.2, T.fina - 0.05, T.fina + 0.2]), claves(1, "B", [T.otra - 0.32, T.otra + 0.08, T.fina - 0.05, T.fina + 0.2])
    A2, B2 = claves(2, "A", [T.igual - 0.2, T.gordas - 0.12]), claves(2, "B", [T.igual - 0.12, T.gordas - 0.06])

    def tres(patron, dflt, donde):        # los tres instantes de un «{ 1: …, 2: …, 3: … }» de la escena (en el orden de las piezas, estén como estén escritos)
        try:
            r = dict(q.split(":", 1) for q in trozos(re.search(patron + r"\{([^{}]*)\}", donde).group(1)))
            return [cuenta(e) for _, e in sorted((int(k), e) for k, e in r.items())][:3]
        except Exception:
            print("sfx: no encuentro en la escena", patron)
            return dflt
    posada = tres(r"posada: ", [T.sin + 0.75, T.sin + 0.95, T.sin + 1.05], GES)
    LIN, ROT = js("linea.js"), js("rotulos.js")
    enfila = sorted(tres(r"const pop = ", [T.las - 0.02, 0.5 * (T.las + T.puestas), T.puestas - 0.03], ROT))   # «Las · tres · puestas»: saltan los tres ✔, de izquierda a derecha
    q = num(r"function bloquea\(t\).*?T\.bloquea - ([\d.]+).*?toque\(t, t0 \+ ([\d.]+)", (0.03, 0.15), ROT)
    cerrojo = T.bloquea - q[0] + q[1] - 0.02                                                         # las cuñas de «BLOQUEADO» se cierran sobre el racor (y la voz deja ahí el hueco de la «qu»)
    q = num(r"palanca\(.*?TB\.lanza - ([\d.]+, [\d.]+)\)", (0.3, 0.24), LIN)
    abren = (TB.lanza - q[0], TB.lanza - q[0] + 0.85 * q[1])                                          # las palancas de las dos lanzas: cuándo se sueltan y cuándo dan en su tope
    q = num(r"palanca\(.*?TB\.corta - ([\d.]+, [\d.]+)\)", (0.04, 0.34), LIN)
    cierran = TB.corta - q[0] + 0.85 * q[1]
    PALMAS = num(r"palmas\(t, ([\d.]+, [\d.]+)\)", (3.1, 0.2), js("vecinos.js"))                     # palmadas por segundo y fase del vecino que aplaude
    d_tope = num(r"golpe\(t - TB\.cartel - ([\d.]+)\)", 0.5, js("mupi.js"))                          # cuándo da el cartel en su tope

    # ------------------------------------------------------------ las curvas de estado.js que mandan en el sonido (a 200 Hz)
    tk = np.arange(int(L * 200) + 2) / 200
    al = lambda y: np.interp(ts, tk, y)  # noqa: E731    de 200 Hz a audio
    pr = lambda t, t0, d: cl((np.asarray(t, float) - t0) / d)  # noqa: E731
    eO = lambda x: 1 - (1 - cl(x)) ** 3  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def e3(x):
        x = cl(x)
        return np.where(x < 0.5, 4 * x ** 3, 1 - (2 - 2 * x) ** 3 / 2)

    def hermite(K, t):                    # une las claves [t, valor] como la escena (la cámara y el frente del agua van con la misma curva)
        kt, kp = np.array([q[0] for q in K], float), np.array([q[1] for q in K], float).reshape(len(K), -1)
        n = len(kt)
        a, b = np.maximum(0, np.arange(n) - 1), np.minimum(n - 1, np.arange(n) + 1)
        sl = (kp[b] - kp[a]) / (kt[b] - kt[a])[:, None]
        i = np.clip(np.searchsorted(kt, t, "right") - 1, 0, n - 2)
        h = (kt[i + 1] - kt[i])[:, None]
        u = cl((t - kt[i])[:, None] / h)
        return kp[i] * (2 * u ** 3 - 3 * u ** 2 + 1) + sl[i] * h * (u ** 3 - 2 * u ** 2 + u) + kp[i + 1] * (3 * u ** 2 - 2 * u ** 3) + sl[i + 1] * h * (u ** 3 - u ** 2)

    def tarda(y, sube, baja):             # lo mismo, pero con pereza (un motor no cambia de vueltas de golpe)
        r = np.array(y, float)
        for i in range(1, len(r)):
            r[i] = r[i - 1] + (y[i] - r[i - 1]) * (1 - np.exp(-1 / 200 / (sube if y[i] > r[i - 1] else baja)))
        return r
    s_frente = lambda t: cl(hermite([(TB.abre + 0.08, 0), (TB.h1, 1), (TB.h2, 2), (TB.h3, 3), (TB.lanza, 4)], np.atleast_1d(t))[:, 0], 0, 4)  # noqa: E731
    s_bomba = e3(pr(tk, TB.abre - 0.06, d_bomba)) * (1 - e3(pr(tk, TB.cierra - 0.1, 0.5)))
    s_chorro = lambda t: eO(pr(t, TB.chorro, 0.3)) * (1 - e3(pr(t, TB.corta, d_corta)))  # noqa: E731
    s_fV, s_fC = 1 - sm(TB.apaga, T.apagados + 0.32, tk), 1 - sm(TB.apaga - 0.06, T.apagados + 0.26, tk)
    s_vapor = sm(TB.chorro + 0.28, T.apagados + 0.35, tk) * (1 - 0.72 * sm(T.manguera, T.presion, tk)) * (1 - 0.6 * sm(T.con, T.elite, tk))
    vueltas = tarda(s_bomba, 0.30, 0.55)                                                             # 0 al ralentí, 1 dando presión
    P = hermite(CAM, tk)
    lejos = lambda q: np.sqrt(((P - np.asarray(q, float)) ** 2).sum(1))  # noqa: E731   metros de la cámara a un punto
    d_piso, d_cont, d_motor = lejos(PISO), lejos(CONT), lejos(MOTOR)
    d_boca = 0.5 * (lejos(LANZA[0]) + lejos(LANZA[1]))
    vel = np.linalg.norm(np.gradient(P, 1 / 200, axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 20, "edge"), np.hanning(41) / 20, "same")[20:-20]

    # ------------------------------------------------------------ ladrillos
    memo = {}

    def carga(n):                         # del proyecto; si no está copiado, de los dos vídeos de donde sale
        if n not in memo:
            for p in (PROJ, os.path.join(REPO, "projects", "bomberados_turbobomba"), os.path.join(REPO, "projects", "bomberados_tetraedro")):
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
        ond = 1 + (lento(d, 9, seed, 0.5) - 1) * cl((t - 0.12) / 0.2)
        x = est(bom(d, 160, 60, 0.26)) * bajo
        en = lambda q: (cl(t / sube) ** 1.5 * np.exp(-np.maximum(0, t - sube) / q) * ond)[:, None]  # noqa: E731
        x += color(d, [(30, -20), (70, -3), (150, 0), (260, -2), (420, -12), (800, -32)], seed + 1, junto=0.5) * en(0.42)
        x += color(d, [(150, -26), (300, -3), (520, 0), (900, -5), (1600, -14), (3200, -30)], seed + 4, junto=0.4) * en(0.13) * soplo   # el soplo: fuerte y breve, deja sitio a la voz
        x += color(d, [(400, -40), (2500, -14), (5000, 0), (9000, 0), (15000, -8)], seed + 2, junto=0.1) * (cl(t / (sube * 1.4)) * np.exp(-t / 0.26) * ond)[:, None] * 0.16 * claro
        x += chasca(d, 150, seed + 3, (1500, 8000)) * (cl(t / 0.12) * np.exp(-t / 0.6))[:, None] * 0.24 * claro
        r = 2.1 * np.sqrt((x[:int(0.4 * SR)] ** 2).mean())
        put(np.tanh(x / r), t0, lu, d, 0.002, 0.5, **k)

    # ------------------------------------------------------------ 1 · LOS DOS FUEGOS (el piso y el contenedor): rugido y crepitar según la distancia; en «¡Apagados!» se ahogan
    def incendio(seed, cerca):            # rugido que ondea por bandas + crepitar; «cerca» 0–1 (curva): más presencia y más chasquidos
        x = color(L, [(25, -26), (55, -5), (95, 0), (190, 0), (300, -5), (480, -14), (900, -38)], seed, junto=0.55) * lento(L, 1.1, seed + 1, 0.32)[:, None] * 0.62
        x += color(L, [(120, -34), (260, -5), (480, 0), (900, -5), (1600, -13), (3000, -25), (6000, -40)], seed + 2, junto=0.25) * (lento(L, 6, seed + 3, 0.42) * (0.27 + 0.27 * cerca))[:, None]
        x += color(L, [(1500, -40), (3500, -8), (7000, 0), (11000, -5), (16000, -20)], seed + 4) * (lento(L, 8, seed + 5, 0.5) * (0.04 + 0.05 * cerca))[:, None]
        x += chasca(L, 34, seed + 6, (1400, 8500)) * (0.10 + 0.17 * cerca)[:, None]
        x += chasca(L, 1.7, seed + 7, (500, 2600), (0.002, 0.009), 0.7) * (0.04 + 0.12 * cerca)[:, None]
        x += granos(carga("brasas"), L, seed + 8) * (0.07 + 0.12 * cerca)[:, None]
        return x + np.tanh(granos(_pitch(carga("fuego"), 0.85), L, seed + 9) / 2.5) * 2.5 * (0.24 + 0.18 * cerca)[:, None]
    gancho = 1 - sm(0.5, 1.7, tk)
    for seed, d_, s_, luz, base, pp in ((41, d_piso, s_fV, 34, -32.2, 0.12), (47, d_cont, s_fC, 20, -35.2, 0.3)):
        x = incendio(seed, al(cl(1.25 - d_ / luz + 0.9 * gancho, 0.15, 1.2)))
        g = filtra(x, None, 260)                                                                     # al caerle el agua se apaga primero lo claro y queda un ronquido que muere
        x = (x - g) * al(s_ ** 1.7)[:, None] + g * al(s_ ** 0.9)[:, None]
        k = (24 / np.maximum(9, d_)) ** 0.62 * (1 + 1.18 * gancho)
        pista["fuego"] += pan(x[:, 0] + x[:, 1], pp) * (dB(base - 4) * al(k))[:, None] + x * (dB(base) * al(k))[:, None] * 0.75
    pista["fuego"] *= cl(ts / 0.02)[:, None]                                                         # ya arde en el primer fotograma
    pista["fuego"] = np.tanh(pista["fuego"] / 0.22) * 0.22                                            # ningún chasquido sobresale
    # el gancho: LLAMARADA que revienta el cristal y, lo que tarda en caer de la segunda planta, los trozos contra la acera
    fogonazo(0.0, -16.5, 60, 1.5, 0.016, 0.9, 0.28, n="gancho: la llamarada revienta", e=0.25)
    put(bom(0.8, 190, 46, 0.17, 3.0, 0.035), 0.0, -18.5, 0.8, 0.001, 0.3)
    put(filtra(carga("cristales"), 2600) * (np.exp(-np.arange(len(carga("cristales"))) / SR / 0.30))[:, None], 0.0, -21, 1.0, 0.001, 0.3, n="gancho: estallan los cristales", e=0.4)
    rg, cae = np.random.default_rng(19), np.sqrt(2 * (PISO[1] - 0.85) / 9.81)
    y = np.zeros((int(1.3 * SR), 2))
    for i in range(26):
        q, f = cae * (0.02 + 0.55 * rg.random() ** 1.7), 2600 * 3.6 ** rg.random()
        _put(y, pan(modos(0.16, [(f, 1, 0.022), (f * 1.52, 0.6, 0.014), (f * 2.31, 0.4, 0.008)], i) + 0.5 * chas(0.16, 0.0012, i), 0.15 + rg.uniform(-0.6, 0.6)) * (0.25 + 0.75 * rg.random() ** 2), q)
    put(y, cae, -31, 1.3, 0.002, 0.3, n="gancho: los trozos llegan a la acera", e=0.5)
    # «dos fuegos»: contesta uno y luego el otro
    fogonazo(T.dos + 0.02, -27.5, 90, 0.9, 0.05, 0.5, 0.30, 0.6, p=-0.35, n="llamea el piso (dos)")
    fogonazo(T.fuegos + 0.02, -26.5, 96, 0.9, 0.07, 0.7, 0.22, 0.4, p=0.45, n="llamea el contenedor (fuegos)")     # sin agudos: no pisa la efe

    # ------------------------------------------------------------ 2 · LA CALLE: diésel del camión, bomba, una sirena que se va, rumor
    t = _t(0.12)
    IR = sum(a * np.sin(PI2 * f * t + 0.7 * i) * np.exp(-t / u) for i, (f, a, u) in enumerate([(47, 1.0, 0.034), (88, 0.9, 0.028), (134, 0.75, 0.022), (212, 0.62, 0.014), (330, 0.45, 0.010), (540, 0.34, 0.0065), (860, 0.26, 0.0045)]))
    IR += 0.30 * color(0.12, [(300, -30), (900, -6), (1700, 0), (3000, -3), (5000, -16), (9000, -34)], 7, 1)[:, 0] * np.exp(-t / 0.0035)   # el picado del gasoil
    frec = al(654 + 1308 * vueltas) / 20                                                             # rpm → seis cilindros y cuatro tiempos: tres explosiones por vuelta (de do a sol: el motor acelerado va afinado con el resto)
    cil = np.random.default_rng(8).normal(1, 0.16, 6)[np.floor(np.cumsum(frec) / SR).astype(int) % 6]  # ninguno suena igual que otro: así cojea un ralentí de verdad
    die = pulsos(frec, IR, 9, 0.10, 0.0004, cil)
    die = die / die[:SR * 5].std() * al(1 + 0.5 * vueltas) + color(L, [(80, -14), (300, 0), (900, -5), (3000, -20), (8000, -36)], 11, 1)[:, 0] * al(0.10 + 0.42 * vueltas)
    f0 = al(98 + 294 * vueltas)                                                                      # el silbido del rodete, que sube con las vueltas
    sil = tono(L, f0 * (1 + 0.004 * np.sin(PI2 * 5.3 * ts)), 1e9, (1, 0.55, 0.4, 0.12, 0.10, 0.05)) * al(vueltas ** 1.5)
    cerca_m = al((9 / np.maximum(4, d_motor)) ** 0.7)
    pista["calle"] += pan((die * dB(-37) + sil * dB(-35.5)) * cerca_m * cl(ts / 0.03), -0.45)
    pista["calle"] += color(L, [(40, -20), (90, -5), (200, 0), (500, -4), (1200, -12), (3000, -25), (8000, -42)], 13, junto=0.3) * (lento(L, 0.4, 14, 0.25) * al(dB(-42.5 + 3 * sm(TB.corta, TB.corta + 1.5, tk))))[:, None]
    pista["calle"] += filtra(granos(carga("ciudad"), L, 15, (1.0, 2.2), 0.5), 250, 5000) * al(dB(-48 + 4 * sm(TB.corta, TB.corta + 1.5, tk)))[:, None]
    d = 2.1
    t = _t(d)
    x = filtra(tono(d, 1010 * 2 ** (-0.62 * sm(0.05, 1.9, t)), 9, (1, 0.5, 0.32, 0.16, 0.08)), None, 1500) * (cl(t / 0.02) * (1 - sm(0.55, 2.0, t)))
    y = est(x) * np.array([1.0, 0.55])
    for q, g in ((0.13, (0.35, 0.6)), (0.29, (0.4, 0.2)), (0.47, (0.12, 0.25))):
        k = int(q * SR)
        y[k:] += x[:-k, None] * np.array(g)
    put(y, 0.0, -30.5, d, 0.01, 0.2, "calle", n="sirena lejana (se va antes de 2 s)")

    # ------------------------------------------------------------ 3 · LOS RACORES: tocar, chocar y el CLAC
    ARO = {70: [(1180, 0.9, 0.013), (1730, 0.8, 0.011), (2460, 0.75, 0.030), (3390, 0.5, 0.022), (4870, 0.42, 0.020), (7010, 0.33, 0.016), (9900, 0.2, 0.010)],   # cómo suena cada racor de aluminio: cuanto más fino, más agudo
           45: [(1390, 0.8, 0.012), (2080, 0.8, 0.010), (3120, 0.55, 0.018), (4520, 0.7, 0.030), (6350, 0.42, 0.018), (8900, 0.3, 0.014), (12800, 0.16, 0.008)],
           25: [(1900, 0.75, 0.010), (2950, 0.7, 0.010), (4300, 0.5, 0.016), (6100, 0.5, 0.020), (7800, 0.6, 0.026), (10900, 0.3, 0.012)]}
    CUERPO = {70: (236, 126, 0.052), 45: (272, 146, 0.044), 25: (318, 178, 0.034)}
    DO = 523.25                           # las tres piezas cantan do, mi, sol

    def toque(f, tau=0.045, cuerpo=0.0, d=0.35):   # un toque seco en metal, afinado en f
        return modos(d, [(f, 1, tau), (f * 2.41, 0.5, tau * 0.55), (f * 4.07, 0.3, tau * 0.3), (f * 6.2, 0.15, tau * 0.2), (cuerpo or 200, 0.8 if cuerpo else 0, 0.022)], int(f)) + 0.30 * chas(d, 0.0009, int(f))

    def tela(d, seed):                    # lona de manguera que roza el guante y el asfalto
        t = _t(d)
        return color(d, [(200, -26), (700, -9), (1800, -1), (4000, 0), (7500, -4), (13000, -16)], seed) * (np.sin(np.pi * cl(t / d)) ** 0.7 * lento(d, 16, seed + 1, 0.7))[:, None]

    def levanta(K, aro, lu, p, n, seed):  # levantar una punta (del primer gesto al segundo): el racor raspa el asfalto, la lona roza el guante y, al quedarse quieto, el aro tintinea
        d = max(0.2, K[1] - K[0])
        x = tela(d + 0.1, seed)[:, 0]
        t = _t(0.14)
        r = color(0.14, [(700, -22), (1600, -6), (3200, 0), (6000, -3), (11000, -14)], seed + 5, 1)[:, 0] * (np.sin(np.pi * t / 0.14) ** 0.8 * (0.35 + 0.65 * np.abs(np.sin(PI2 * np.cumsum(38 + 160 * t) / SR))))
        _put(x, r + 0.5 * modos(0.14, ARO[aro], seed) * np.random.default_rng(seed).random(len(t)), 0.02, 1.1)
        _put(x, 0.8 * modos(0.09, [(f, a, 0.012) for f, a, _ in ARO[aro][1:5]], seed + 1), d - 0.02)
        put(x, K[0], lu, None, 0.01, 0.06, p=p, n=n)

    def clac(q, aro, n, lu, nota=None, fuerte=True, p=0.0, giro=0.1, seed=0, grave=0.5):
        # UN CUARTO DE VUELTA: las bocas se tocan, las garras rozan (giro: lo que tarda), la uña muerde y… CLAC en «q» clavado: chasquido, aro de aluminio, cuerpo y, si es el bueno, grave y nota
        pre, d = giro + 0.03, giro + 0.45
        t = _t(d) - pre
        i, x = int(round(pre * SR)), np.zeros(len(t))
        u = cl((t + giro) / giro)
        roce = color(d, [(900, -26), (1800, -8), (3000, 0), (6000, -1), (9000, -7), (15000, -20)], 300 + seed, 1)[:, 0]
        x += 0.16 * roce * u ** 1.1 * (t < 0) * cl(-t / 0.002) * (0.45 + 0.55 * np.abs(np.sin(PI2 * np.cumsum(34 + 60 * u) / SR)) ** 0.7)   # la garra raspa la rampa, cada vez más apretada
        k = modos(0.06, [(330, 1, 0.010), (610, 0.6, 0.007), (1500, 0.3, 0.003)], seed)                # la goma de las dos bocas
        _put(x, 0.30 * k, pre - giro)
        k = modos(0.05, [(2900, 0.8, 0.003), (4700, 0.7, 0.0025), (1600, 0.5, 0.004)], seed + 1) + 0.4 * chas(0.05, 0.0007, seed)
        _put(x, 0.34 * k, pre - 0.043)                                                               # la uña
        m = d - pre
        tt = _t(m)
        g = chas(m, 0.0011, 40 + seed, 1) * 1.3 + modos(m, ARO[aro], seed + 2) * 0.95 + modos(m, [(430, 0.8, 0.016), (565, 0.7, 0.014), (770, 0.7, 0.012), (1120, 0.9, 0.011), (1610, 0.8, 0.009)], seed + 3) * 0.50
        g += 0.85 * color(m, [(500, -30), (1100, -6), (2200, 0), (4500, -1), (8000, -7), (14000, -20)], 60 + seed, 1)[:, 0] * np.exp(-tt / 0.0065) * cl(tt / 0.0004)   # el mordisco: ruido corto y ancho
        f0, f1, tau = CUERPO[aro]
        g[:len(tt)] += 0.72 * np.tanh(2.0 * np.sin(PI2 * np.cumsum(f1 + (f0 - f1) * np.exp(-tt / 0.018)) / SR) * np.exp(-tt / tau)) * np.exp(-tt / tau) * cl(tt / 0.0007)
        if fuerte:
            g += grave * np.sin(PI2 * np.cumsum(57 + 40 * np.exp(-tt / 0.025)) / SR) * np.exp(-tt / 0.062) * cl(tt / 0.003)
        r = int(0.0215 * SR)                                                                         # el segundo diente: por eso suena «cla-ck»
        g[r:] += 0.30 * (chas(m, 0.0009, 50 + seed, 1) + modos(m, [(f * 1.07, a, b * 0.7) for f, a, b in ARO[aro]], seed + 4))[:len(g) - r]
        g += 0.05 * modos(m, [(ARO[aro][-3][0], 1, 0.10), (ARO[aro][-4][0] * 1.01, 0.8, 0.13)], seed + 5)   # y el aluminio se queda cantando un pelo
        x[i:i + len(g)] += np.tanh(g[:len(x) - i] * 1.6) * 0.75
        put(x, q - pre, lu, None, 0.004, 0.12, p=p, n=n, en=q, e=0.40 if fuerte else 0.28)
        capa("barra", q, lu - 5, 0.24, 1.0 + 0.12 * (45 - min(aro, 45)) / 20, corte=(700, None), p=p)    # una barra de verdad que encaja, por debajo
        if nota:
            put(marimba(nota) + 0.32 * campana(2 * nota, 0.9, 0.5, 0.3), q, lu - 7, 0.9, 0.001, 0.35, p=p, e=0.5)

    def choque(q, lu, n, seed, resbala=False):   # dos racores que no son pareja: metal contra metal, sordo, desafinado y sin remate
        d = 0.32
        x = modos(d, [(187, 1, 0.036), (264, 0.95, 0.030), (377, 0.6, 0.020), (571, 0.5, 0.014), (926, 0.65, 0.010), (1553, 0.75, 0.008), (2410, 0.7, 0.006), (3470, 0.4, 0.005)], seed) + 0.6 * chas(d, 0.0016, seed, 3)
        x += 0.6 * bom(d, 170, 98, 0.036, 1.8)
        k = 0.42 * modos(0.2, [(198, 1, 0.02), (281, 0.9, 0.018), (420, 0.5, 0.012), (1330, 0.5, 0.005)], seed + 1)     # rebota
        _put(x, k, 0.062)
        put(denso(filtra(x, None, 4500)), q, lu, d, 0.0005, 0.1, n=n, e=0.25)
        if resbala:                       # y al girarla para probar, resbala
            t = _t(0.17)
            put(barrido(0.17, 3300 * (1500 / 3300) ** (t / 0.17), 0.6, seed + 3) * np.exp(-t / 0.07) * (0.5 + 0.5 * np.sin(PI2 * 64 * t)) * cl(t / 0.01), q + 0.018, lu - 9, 0.17, 0.004, 0.05)

    # «tres»: 1, 2, 3 — do, mi, sol en seco: la melodía que luego van a ir completando los CLACS
    paso = cl(0.6 * (T.piezas - T.tres), 0.12, 0.2)
    for i, r in enumerate((1, 1.26, 1.4983)):
        put(toque(2 * DO * r, 0.040, 240), T.tres + 0.02 + i * paso, -25, 0.3, 0.0008, 0.1, p=-0.3 + 0.3 * i, n=f"tres: toque {i + 1}", e=0.45)
    # se arrodillan y dejan la pieza en el asfalto
    for i, q in enumerate(posada):
        put(modos(0.25, [(410 - 40 * i, 1, 0.022), (905, 0.7, 0.016), (1630, 0.5, 0.012), (2760, 0.3, 0.012)], i) + 0.3 * chas(0.25, 0.002, i, 3), q, -34 - 2 * i, 0.25, 0.001, 0.1, p=(0, 0.15, -0.15)[i], n=f"posan la pieza {i + 1}")
    # «el agua no llega»: palanca de la lanza, soplido hueco… y UNA gota
    def palanca(q0, q1, lu, p, n=None, sitio=0, pp=1.0):   # se suelta en q0 y da en su tope en q1
        if q0 is not None:
            x = modos(0.2, [(620 * pp, 1, 0.012), (1340 * pp, 0.8, 0.008), (2650 * pp, 0.5, 0.005)], 3) + 0.5 * chas(0.2, 0.001, 3)
            put(hazsitio(x, sitio), q0, lu - 3.5, 0.2, 0.0008, 0.08, p=p, n=n and n + ": se suelta")
        x = modos(0.25, [(300 * pp, 1, 0.026), (560 * pp, 0.9, 0.018), (1150 * pp, 0.7, 0.012), (2300 * pp, 0.5, 0.008), (4100 * pp, 0.3, 0.005)], 4) + 0.5 * chas(0.25, 0.0012, 4)
        put(hazsitio(x, sitio), q1, lu, 0.25, 0.0008, 0.1, p=p, n=n and n + ": tope", e=0.3)
    palanca(T.agua1, T.agua1 + 0.10, -27, 0.2, "palanca de la lanza")
    d = max(0.45, fin(2) - T.nollega + 0.02)
    t = _t(d)
    x = color(d, [(80, -34), (190, -9), (236, 0), (300, -11), (420, -8), (472, -2), (550, -13), (660, -10), (708, -5), (800, -17), (944, -11), (1100, -20), (2500, -22), (6000, -26), (12000, -36)], 210, junto=0.6)
    put(x * (cl(t / 0.05) * np.exp(-t / (0.42 * d)) * (1 - 0.35 * np.sin(PI2 * 13 * t) ** 2) * lento(d, 9, 211, 0.35))[:, None], T.nollega, -27.5, d, 0.02, 0.15, n="soplido hueco: solo aire", e=0.2)
    t = _t(0.3)
    x = np.sin(PI2 * np.cumsum(860 * (1 + 0.95 * cl(t / 0.055))) / SR) * np.exp(-t / 0.034) * cl(t / 0.0012) + 0.25 * chas(0.3, 0.0012, 5, 2)
    x[int(0.052 * SR):] += 0.22 * (np.sin(PI2 * np.cumsum(1500 * (1 + 0.7 * cl(t / 0.03))) / SR) * np.exp(-t / 0.016))[:-int(0.052 * SR)]
    put(x, fin(2) + 0.10, -25.5, 0.3, 0.0006, 0.1, p=0.15, n="UNA gota", e=0.8)

    # hueco 1: la gorda y la fina. Lona y metal al levantarlas, un toque grave y otro agudo, y una boca que no casa con la otra
    levanta(A1, 70, -29.5, -0.35, "levanta la gorda: lona y metal", 220)
    levanta(B1, 45, -30.5, 0.35, "levanta la fina: lona y metal", 222)
    put(toque(DO * 0.63, 0.050, 150) + 0.25 * modos(0.35, ARO[70], 1), T.gorda + 0.02, -24.5, 0.35, 0.0008, 0.12, p=-0.35, n="toque GORDO", e=0.3)
    put(toque(DO * 2.9966, 0.045, 330) + 0.25 * modos(0.35, ARO[45], 1), T.fina + 0.02, -28, 0.35, 0.0008, 0.12, p=0.35, n="toque FINO", e=0.3)
    put(filtra(modos(0.2, [(520, 1, 0.014), (840, 0.8, 0.010), (1470, 0.5, 0.006), (2460, 0.3, 0.006)], 6), None, 4000), B1[-1], -34, 0.2, 0.001, 0.08, n="boca contra boca: no casan")
    put(modos(0.2, [(1240, 1, 0.012), (2380, 0.7, 0.010), (4100, 0.4, 0.008)], 7) + 0.3 * chas(0.2, 0.001, 7), TB.coge1 + 0.24, -36, 0.2, 0.001, 0.08, n="coge la reducción")
    # hueco 2: igual de gordas (dos toques iguales)… ¡y no enganchan!
    levanta(A2, 45, -30.5, -0.35, "levanta las dos de 45: lona y metal", 224)
    levanta(B2, 45, -32, 0.35, None, 228)
    for i, q in enumerate((T.igual + 0.02, T.gordas + 0.02)):
        put(toque(DO * 0.75, 0.050, 180) + 0.25 * modos(0.35, ARO[45], 2), q, -25.5, 0.35, 0.0008, 0.12, p=(-0.35, 0.35)[i], n=f"igual de gordas: toque {i + 1}", e=0.3)
    choque(TB.choca1, -23, "choca1: no entra", 70)
    choque(TB.choca2, -21.5, "choca2: tampoco (y resbala)", 76, True)
    put(modos(0.2, [(1390, 1, 0.012), (2520, 0.7, 0.010), (4500, 0.4, 0.008)], 8) + 0.3 * chas(0.2, 0.001, 8), TB.coge2 + 0.24, -36, 0.2, 0.001, 0.08, n="coge el adaptador")
    # hueco 3: una de 45 y dos de 25
    levanta((T.manguera3 - 0.15, T.manguera3 + 0.25), 45, -30.5, 0.0, "levanta la de 45: lona y metal", 226)
    put(modos(0.2, [(980, 1, 0.014), (1890, 0.7, 0.010), (3600, 0.4, 0.008)], 9) + 0.3 * chas(0.2, 0.001, 9), TB.coge3 + 0.1, -35, 0.2, 0.001, 0.08, n="coge la bifurcación")
    # LOS CLACS
    clac(TB.a1, 70, "CLAC a1 (reducción, a la de 70)", -21.5, None, False, -0.12, 0.09, 1)
    clac(TB.b1, 45, "CLAC b1 (a la de 45): DO", -17.5, DO, True, 0.08, 0.1, 2)
    clac(TB.a2, 45, "CLAC a2 (adaptador, a la Barcelona)", -21.5, None, False, -0.12, 0.09, 3)
    clac(TB.b2, 45, "CLAC b2 (a la Storz): MI", -17.5, DO * 1.26, True, 0.08, 0.1, 4)
    clac(TB.a3, 45, "CLAC a3 (bifurcación, entrada)", -20.5, None, False, 0.0, 0.1, 5)
    clac(TB.b3, 25, "CLAC b3 (salida izquierda): SOL", -19, DO * 1.4983, True, -0.45, 0.1, 6, 0.30)
    clac(TB.b3d, 25, "CLAC b3d (salida derecha)", -19, DO * 2 * 1.4983, True, 0.45, 0.075, 7, 0.34)
    for i, q in enumerate((TB.b1 + 0.84, TB.b2 + 0.82, TB.a3 + 0.29)):                                  # y la deja en el asfalto
        put(modos(0.3, [(196, 1, 0.030), (372, 0.8, 0.022), (690, 0.5, 0.014), (1450, 0.25, 0.010)], 10 + i) + 0.2 * chas(0.3, 0.002, 10 + i, 4), q, -31.5, 0.3, 0.001, 0.12, n=f"posada la pieza {i + 1}", e=0.15)
    put(bom(0.4, 120, 58, 0.07, 1.6), TB.nombre3, -28, 0.4, 0.002, 0.15, n="cae el nombre: bifurcación")

    for i, (q, r) in enumerate(zip(enfila, (1, 1.26, 1.4983))):                                        # «Las tres puestas»: la melodía entera, bajito
        put(marimba(DO * r, 0.45, 0.13), q + 0.02, -31, 0.45, 0.001, 0.2, p=(-0.3, 0, 0.3)[i], n=f"las tres puestas: {i + 1}", en=q + 0.02, e=0.5)

    # ------------------------------------------------------------ 4 · ¡AGUA!: el maneral, el motor que sube, la ola que recorre la línea y los dos chorros
    put(denso(modos(0.3, [(212, 1, 0.030), (455, 0.9, 0.022), (980, 0.8, 0.014), (2140, 0.5, 0.008), (3900, 0.3, 0.005)], 20) + 0.6 * chas(0.3, 0.0014, 20) + 0.4 * bom(0.3, 150, 80, 0.04)), TB.abre - 0.06, -24, 0.3, 0.0008, 0.12, p=-0.4, n="el maneral de la bomba", e=0.2)
    d = 0.8 * d_bomba
    t = _t(d)
    put(pulsos(np.full(len(t), 62.0), modos(0.05, [(740, 1, 0.006), (1720, 0.7, 0.004), (3100, 0.4, 0.003)], 21), 21, 0.3, 0.002) * np.sin(np.pi * t / d), TB.abre - 0.03, -36, d, 0.03, 0.05, p=-0.4)   # gira…
    d = TB.lanza - TB.abre - 0.08
    t = _t(d)
    fr = s_frente(TB.abre + 0.08 + tk[:int(d * 200) + 2])
    fr = np.interp(t, np.arange(len(fr)) / 200, fr)                                                  # por qué tramo va el agua: 0–4
    u = fr / 4
    golpeo = lento(d, 13, 230, 0.45)
    linea = barrido(d, 430 * 2 ** (0.86 * fr), 0.62, 231, 2) * ((0.36 + 0.64 * u ** 1.4) * golpeo)[:, None]     # siseo que sube de tono de tramo en tramo
    linea += 0.55 * barrido(d, 150 * 2 ** (0.50 * fr), 0.5, 233, 2) * ((0.25 + 0.75 * u) * lento(d, 9, 234, 0.5))[:, None]   # y el agua que empuja por dentro
    sitio = np.interp(fr, [0, 1, 1.5, 2, 2.5, 3, 4], [-0.75, 0.05, 0.6, 0, -0.55, 0, 0])
    med, dif = linea.mean(1), (linea[:, 0] - linea[:, 1]) / 2
    x = pan(med, sitio) + np.stack([dif, -dif], 1) * (0.15 + 0.85 * cl(fr - 3))[:, None]              # del camión a cada hueco, siguiendo las eses; al final se abre en dos
    put(x, TB.abre + 0.08, -20.5, d, 0.04, 0.012, "agua", n="la ola corre por la línea")
    fc = np.cumsum(16 + 70 * u ** 1.5) / SR % 1                                                       # la lona se tensa: crujidos cada vez más juntos
    x = np.exp(-fc * 7) * sm(0, 0.12, fc) * (1 - sm(0.94, 1, fc)) * (np.sin(PI2 * np.cumsum(360 + 460 * u) / SR) + 0.6 * np.sin(PI2 * np.cumsum(880 + 760 * u) / SR)) * (0.3 + 0.7 * u) * lento(d, 11, 235, 0.5)
    put(pan(x, sitio), TB.abre + 0.08, -29, d, 0.05, 0.02, "agua")
    for i, (q, f) in enumerate(((TB.h1, DO), (TB.h2, DO * 1.26), (TB.h3, DO * 1.4983))):                # la ola golpea en cada pieza, y la pieza vuelve a cantar su nota
        x = modos(0.45, [(f / 4, 1, 0.10), (f / 2, 0.75, 0.075), (f * 1.06, 0.45, 0.040), (f * 1.73, 0.3, 0.025), (2460 + 900 * i, 0.10, 0.03)], 30 + i, 0.003) + 0.5 * bom(0.45, 190, 74, 0.06, 1.8)
        x += 0.22 * color(0.45, [(120, -10), (300, 0), (700, -3), (1800, -14), (5000, -30)], 240 + i, 1)[:, 0] * np.exp(-_t(0.45) / 0.045) * cl(_t(0.45) / 0.004)
        put(denso(x), q, -23 + 0.9 * i, 0.45, 0.001, 0.15, p=(-0.1, 0.05, 0)[i], n=f"la ola pasa por la pieza {i + 1}", e=0.35)
        put(marimba(f, 0.6, 0.2), q, -29 + i, 0.6, 0.001, 0.25, e=0.4)
    t = _t(0.16)
    put(color(0.16, [(100, -10), (250, 0), (600, -2), (1500, -8), (5000, -18)], 245, junto=0.5) * (cl(t / 0.004) * np.exp(-t / 0.022))[:, None] + est(bom(0.16, 170, 90, 0.03)) * 0.6, TB.lanza - 0.008, -26, 0.1, 0.002, 0.05, n="llega a las lanzas")
    palanca(*abren, -25, -0.6, "abren las dos lanzas")                                               # la misma palanca de «el agua no llega», y esta vez…
    palanca(abren[0] + 0.012, abren[1] + 0.018, -25, 0.6, None, 0, 1.12)
    # LOS DOS CHORROS: casi nada durante un suspiro… y revientan a la vez, uno a cada lado
    q = TB.chorro
    put(bom(1.0, 210, 45, 0.20, 3.2, 0.045), q, -21.5, 1.0, 0.0015, 0.4, "agua", n="REVIENTAN LOS DOS CHORROS", e=0.3)
    t = _t(0.7)
    put(color(0.7, [(50, -16), (130, 0), (360, 0), (800, -6), (2000, -14), (5000, -20), (12000, -26)], 250, junto=0.45) * (cl(t / 0.004) * np.exp(-t / 0.15))[:, None], q, -21.3, 0.7, 0.001, 0.25, "agua", e=0.3)
    d = 1.1
    t = _t(d)
    for i, (r, lado) in enumerate(((0.0, -0.8), (0.022, 0.8))):                                        # el del balcón y el de la calle
        fc = 900 * (6800 / 900) ** (1 - (1 - cl(t / 0.22)) ** 2)
        x = barrido(d, fc, 1.0, 252 + i) * cl(t / 0.004) * np.exp(-np.maximum(0, t - 0.10) / 0.38) + 0.5 * color(d, [(1500, -30), (4000, -4), (8000, 0), (13000, -2), (18000, -14)], 254 + i, 1)[:, 0] * cl(t / 0.002) * np.exp(-t / 0.10)
        put(pan(x, lado), q + r, -23.3, d, 0.001, 0.4, "agua")
    put(marimba(2 * DO, 1.2, 0.34) + 0.55 * marimba(DO, 1.2, 0.34) + 0.35 * campana(4 * DO, 1.2, 0.4), q + 0.004, -25, 1.2, 0.001, 0.5, e=0.6)   # y do otra vez, arriba: la melodía se cierra
    # el agua que sigue saliendo: dos siseos con cuerpo, el tamborileo en la chapa del contenedor y lo que chorrea
    kc = s_chorro(tk)
    kd = (16 / np.maximum(8, d_boca)) ** 0.5
    x = np.zeros((N2, 2))
    for i, lado in enumerate((-0.7, 0.7)):
        y = color(L, [(150, -36), (600, -20), (1500, -10), (3000, -3), (5500, 0), (9000, -1), (13000, -5), (18000, -16)], 260 + i, 1)[:, 0] * lento(L, 6, 262 + i, 0.16) + 0.55 * color(L, [(60, -24), (130, -8), (260, 0), (480, -1), (900, -6), (2000, -16), (5000, -30)], 264 + i, 1)[:, 0] * lento(L, 4, 266 + i, 0.25)
        x += pan(y, lado)
    x += 0.5 * pan(chasca(L, 260, 268, (240, 1300), (0.002, 0.009), 0.3, 0.8, k=kc[(np.arange(N2) / SR * 200).astype(int)]).mean(1), 0.5)
    pista["agua"] += x * (dB(-31.3) * al(kc * kd))[:, None]
    # «¡APAGADOS!»: el vapor estalla en cuanto el agua toca el fuego y se va; las brasas chisporrotean y se callan
    q = TB.chorro + 0.34                  # lo que tarda el agua en llegar
    d = 1.5
    t = _t(d)
    put(color(d, [(250, -26), (700, -8), (1600, -1), (3500, 0), (7000, -1), (11000, -5), (16000, -16)], 270, junto=0.15) * (cl(t / 0.05) ** 1.5 * np.exp(-np.maximum(0, t - 0.1) / 0.42) * lento(d, 10, 271, 0.25))[:, None], q, -23.5, d, 0.004, 0.5, "agua", n="el agua toca el fuego: vapor")
    kv = s_vapor ** 1.6 * (0.35 + 0.65 * np.exp(-np.maximum(0, tk - T.apagados - 0.35) / 1.1))
    x = color(L, [(300, -34), (800, -17), (1600, -8), (3400, -2), (6000, 0), (9500, -1), (13000, -6), (17000, -18)], 272) * lento(L, 2.2, 273, 0.35)[:, None] + granos(carga("vapor"), L, 274) * 0.5
    pista["agua"] += x * (dB(-29) * al(kv * (18 / np.maximum(9, d_piso)) ** 0.4))[:, None]
    ks = sm(TB.chorro + 0.30, TB.chorro + 0.50, tk) * np.exp(-np.maximum(0, tk - T.apagados - 0.15) / 0.75)
    x = chasca(L, 330, 276, (1800, 9000), (0.0006, 0.005), 0.9, 0.35, 1.6, k=ks[(np.arange(N2) / SR * 200).astype(int)])
    pista["agua"] += np.tanh(x / 5) * 5 * (dB(-24) * al(np.sqrt(ks)))[:, None] * 0.5
    x = barrido(2.2, 5200 * 2 ** (-2.2 * _t(2.2) / 2.2), 0.9, 278, 2) * (cl(_t(2.2) / 0.25) * np.exp(-np.maximum(0, _t(2.2) - 0.3) / 0.75))[:, None]
    put(x, T.apagados + 0.05, -24, 2.2, 0.05, 0.6, "agua", n="apagados: el vapor se va")
    put(marimba(DO, 0.6, 0.2) + marimba(DO * 1.4983, 0.6, 0.2), T.apagados + 0.02, -28, 0.6, 0.001, 0.25, n="apagados: los dos ✔", e=0.4)
    # unos pocos vecinos aplauden, lejos: cada uno con su mano y su ritmo
    rg = np.random.default_rng(33)
    d = max(1.6, T.vertical + 0.25 - T.apagados - 0.45)
    y = np.zeros((int((d + 0.3) * SR), 2))
    q0 = T.apagados + 0.45
    for i in range(9):
        f, pp, r, g = rg.uniform(850, 2000), rg.uniform(-0.8, 0.8), rg.uniform(3.1, 4.9), rg.uniform(0.4, 1)
        if i == 0:                        # el primero es el que se ve: sus manos se juntan en t = (m − fase) / ritmo
            pp, r, g, m0 = -0.55, PALMAS[0], 1.15, np.ceil(q0 * PALMAS[0] + PALMAS[1])
        for m in range(int(d * r)):
            q = (m0 + m - PALMAS[1]) / r - q0 if i == 0 else 0.25 * rg.random() + 0.04 * i + (m + 0.10 * rg.standard_normal()) / r
            if 0 < q < d:
                k = _t(0.05)
                k = (rg.standard_normal(len(k)) * 1.6 + np.sin(PI2 * f * k) + 0.6 * np.sin(PI2 * 0.53 * f * k)) * np.exp(-k / rg.uniform(0.003, 0.006)) * cl(k / 0.0005)
                _put(y, pan(k, pp), q, g * rg.uniform(0.6, 1.1) * cl(q / 0.15) * np.exp(-max(0, q0 + q - T.pero2 + 0.05) / 0.55))     # fuerte en el hueco de la voz; con «Pero…» se van apagando
    put(filtra(y, 350, 4800), q0, -26, d + 0.2, 0.05, 0.3, "calle", n="los vecinos aplauden (lejos)", e=0.9)
    y = np.zeros(int(1.3 * SR))
    for i, (f, q) in enumerate(((128, 0.0), (163, 0.07), (221, 0.12), (248, 0.03))):                      # y sueltan el aire: «¡eeeh!»
        t = _t(1.05)
        fa = np.cumsum(f * (0.94 + 0.16 * np.sin(np.pi * cl(t / 0.9)) ** 0.8) * (1 + 0.006 * np.sin(PI2 * 5.1 * t + i))) / SR
        k = sum(np.sin(PI2 * h * fa + h * h) / h ** 0.5 * sum(a * np.exp(-((h * f - c) / b) ** 2) for c, b, a in ((520, 130, 1), (1750, 220, 0.42), (2450, 260, 0.25))) for h in range(1, 22))
        _put(y, (k + 0.05 * rg.standard_normal(len(t))) * cl(t / 0.10) * np.exp(-np.maximum(0, t - 0.30) / 0.13), q)
    put(filtra(y, 250, 2600), min(T.apagados + 0.62, T.pero2 - 0.40), -32, 1.3, 0.05, 0.3, "calle", p=-0.3, e=0.7)

    # ------------------------------------------------------------ 5 · CALMA: los chorros mueren, se para la bomba, se cierra una llave y queda el goteo
    d = d_corta + 0.55
    t = _t(d)
    for i, lado in enumerate((-0.6, 0.6)):
        x = barrido(d, 5200 * (260 / 5200) ** cl(t / (d - 0.1)) ** 0.8, 0.8, 280 + i) * np.exp(-t / 0.26) * np.where(t > 0.7 * d_corta, cl(np.sin(PI2 * (7.5 + 1.5 * i) * t) * 1.6 + 0.3), 1.0)
        put(pan(x, lado), TB.corta + 0.02 + 0.03 * i, -31, d, 0.03, 0.15, "agua", n=None if i else "corta: los chorros mueren", en=TB.corta)
    palanca(None, cierran, -31, -0.55, "cierran las dos lanzas", 6)
    palanca(None, cierran + 0.03, -31, 0.55, None, 6, 1.12)
    put(modos(0.25, [(480, 1, 0.022), (1010, 0.8, 0.016), (2240, 0.6, 0.010), (4300, 0.3, 0.007)], 22) + 0.4 * chas(0.25, 0.0012, 22), TB.cierra + 0.85 * d_llave, -30, 0.25, 0.001, 0.1, p=0.1, n="se cierra la llave del contenedor", e=0.25)
    rg = np.random.default_rng(29)
    q, lista = TB.corta + 0.45, []
    while q < FIN - 0.75:
        lista.append(q)
        q += rg.exponential(1) * (0.10 + 0.42 * (1 - np.exp(-(q - TB.corta) / 3.5)))
    y = np.zeros((N2, 2))
    for q in lista:
        f, k = 700 * 3.2 ** rg.random(), _t(0.13)
        x = (np.sin(PI2 * np.cumsum(f * (1 + rg.uniform(0.3, 1.0) * cl(k / 0.05))) / SR) * np.exp(-k / rg.uniform(0.010, 0.028)) * cl(k / 0.001) + 0.35 * chas(0.13, 0.0014, int(q * 1000), 2)) * (0.25 + 0.75 * rg.random() ** 1.6)
        _put(y, pan(x, rg.uniform(-0.75, 0.75)), q)
    pista["agua"] += y * (dB(-10) * al((9 / np.maximum(5, d_boca)) ** 0.5 * (1 - 0.45 * sm(T.con, T.elite, tk))))[:, None]
    x = color(L, [(300, -30), (900, -8), (2000, 0), (4500, -3), (9000, -12)], 284) * 0.3 + chasca(L, 90, 285, (900, 4200), (0.001, 0.005), 0.9, 0.8)
    pista["agua"] += x * (dB(-36) * al(sm(TB.corta + 0.1, TB.corta + 0.5, tk) * np.exp(-np.maximum(0, tk - TB.corta - 0.5) / 1.3)))[:, None]   # lo que chorrea de la fachada

    # ------------------------------------------------------------ 6 · LA VERTICAL: dos tirones que no pueden, la columna que se llena, la presión y el cerrojo
    CHIRRIA = modos(0.09, [(188, 1, 0.016), (302, 0.6, 0.012), (640, 0.45, 0.009), (1130, 0.45, 0.007), (1870, 0.45, 0.006), (2740, 0.5, 0.005), (4600, 0.5, 0.004), (6900, 0.35, 0.003)], 60)
    for i, (q, D, lu) in enumerate(((TB.tiron1, d_tira[0], -31), (TB.tiron2, d_tira[1], -23))):
        s, pre = D * 0.5 ** (1 / 0.6), 0.07 + 0.03 * i                                               # sube hasta «s» y no hay más
        d = s + pre
        t = _t(d)
        u = t / d
        x = pulsos((46 - 6 * i) * (3.1 + 0.6 * i) ** u * lento(d, 14, 290 + i, 0.18), CHIRRIA, 291 + i, 0.35, 0.0006, u ** 0.6)
        x += 0.35 * np.tanh(2 * np.sin(PI2 * np.cumsum(78 * 1.5 ** u) / SR)) * u ** 1.4
        put(hazsitio(x, 7 - 5 * i), q - pre, lu - 1.5, d, 0.01, 0.002, p=-0.12, n=f"tirón {i + 1}: el metal se queja", en=q, e=0.2)
        x = modos(0.3, [(142, 0.7, 0.030), (236, 0.75, 0.026), (415, 0.6, 0.016), (690, 0.5, 0.011), (1240, 0.6, 0.008), (2350, 0.7, 0.006), (4700, 0.6, 0.005)], 62 + i) + 1.1 * chas(0.3, 0.0015, 62 + i) + 0.35 * bom(0.3, 130, 70, 0.04)
        put(denso(hazsitio(x, 7 - 6 * i)), q + s, lu, 0.3, 0.0008, 0.12, p=-0.12, n=f"tirón {i + 1}: para en seco", e=0.3)
        put(tela(0.3, 294 + i), q + s + 0.03, lu - 15, 0.3, 0.02, 0.1, p=-0.12)
    t = _t(d_col)
    u = e3(t / d_col)
    f = 158 / (1 - 0.90 * u)                                                                         # el aire que queda encima es cada vez más corto: por eso el tubo canta cada vez más agudo
    x = barrido(d_col, f, 0.20, 300, 2, 0.25) * 0.8 + barrido(d_col, 3 * f, 0.18, 301, 2, 0.25) * 0.35 + barrido(d_col, 900 * 2 ** (1.6 * u), 0.8, 302, 2) * 0.22
    x = x * (lento(d_col, 12, 303, 0.4) * (0.85 + 0.15 * u) * cl(t / 0.05))[:, None] + est(np.sin(PI2 * np.cumsum(f * (1 + 0.02 * np.sin(PI2 * 9 * t))) / SR) * (0.45 + 0.25 * u) * lento(d_col, 10, 304, 0.4))
    rg = np.random.default_rng(37)
    for i in range(17):                                                                              # y borbotea
        q = d_col * (0.04 + 0.86 * (i + rg.random()) / 17)
        k, j = _t(0.07), int(q * SR)
        _put(x, est(np.sin(PI2 * np.cumsum(np.interp(j, np.arange(len(f)), f) * rg.uniform(1.3, 2.4) * (1 + 0.6 * cl(k / 0.04))) / SR) * np.exp(-k / 0.014) * cl(k / 0.002)), q, rg.uniform(0.4, 1.1))
    put(x, T.llena, -23, d_col, 0.03, 0.03, p=-0.15, n="llena hasta arriba: de grave a agudo", e=0.2)
    q = T.llena + 0.90 * d_col
    put(marimba(DO * 2, 0.4, 0.09) * 0.6 + tono(0.4, 1580, 0.03) * 0.5, q, -30, 0.35, 0.001, 0.12, p=-0.15, n="hasta arriba", e=0.4)
    a, b = T.presion - 0.05, cerrojo
    d = max(0.25, b - a)
    t = _t(d)
    u = t / d
    x = np.tanh(3 * np.sin(PI2 * np.cumsum(46 * 1.75 ** u) / SR) + 1.2 * np.sin(PI2 * np.cumsum(69.4 * 1.75 ** u) / SR)) * u ** 0.9 + 0.75 * pulsos(28 * 4 ** u, CHIRRIA, 310, 0.3, 0.001, u ** 1.3)
    put(filtra(x, None, 2600), a, -23.5, d, 0.05, 0.002, n="la presión aprieta", e=0.1)
    # el cerrojo: acero gordo que corre y cae en su sitio, sin eco ni remate
    t = _t(0.062)
    put(color(0.062, [(600, -22), (1500, -4), (3000, 0), (6000, -6), (12000, -20)], 312, 1)[:, 0] * (t / 0.062) ** 0.8 * (0.6 + 0.4 * np.sin(PI2 * 170 * t)), b - 0.075, -30, 0.062, 0.004, 0.002)
    d = 0.4
    x = modos(d, [(165, 1, 0.050), (256, 0.7, 0.030), (411, 0.55, 0.013), (640, 0.5, 0.009), (985, 0.8, 0.008), (1530, 0.9, 0.007), (2350, 0.85, 0.007), (3700, 0.7, 0.006), (5600, 0.5, 0.005)], 64) * 1.15 + 1.9 * chas(d, 0.0018, 64, 1) + 0.60 * bom(d, 150, 58, 0.070, 2.6, 0.025)
    x[int(0.034 * SR):] += 0.30 * (modos(d, [(212, 1, 0.03), (530, 0.9, 0.014), (1260, 0.7, 0.008), (2900, 0.5, 0.005)], 65) + chas(d, 0.001, 65, 1))[:-int(0.034 * SR)]
    put(denso(x, 2.2), b, -20, d, 0.0005, 0.12, n="CERROJO: bloquea", e=0.12)
    capa("cepo", b, -26, 0.2)

    # ------------------------------------------------------------ 7 · LA PREGUNTA Y LA VENTA
    for q, f, w in sorted(zip(abc, (2 * DO * 0.7492, 2 * DO, 2 * DO * 1.3348), "ABC")):                # sol, do, fa: cuartas, que no resuelven; las tres igual de fuertes, la misma campana y en el mismo sitio (ninguna suena a «la buena»)
        put(campana(f, 0.6, 0.35), q + 0.05, -26, 0.55, 0.002, 0.3, p=-0.2, n=f"letra {w}", en=q + 0.05, e=0.4)
    put(campana(2 * DO * 1.6818, 0.5, 0.3), T.comenta - 0.02, -27, 0.45, 0.002, 0.2, p=-0.05, n="Comenta: aviso", e=0.4)
    put(campana(4 * DO * 1.26, 0.9, 0.3), T.comenta + 0.09, -24.5, 0.85, 0.002, 0.45, p=0.05, e=0.5)
    d = 0.45                              # el dron se va deprisa al mupi
    t = _t(d)
    put(barrido(d, 400 * 4 ** (t / d), 0.7, 345) * np.sin(np.pi * t / d), T.comenta + 0.62, -27, d, 0.03, 0.08, n="el dron barre hacia el mupi", en=T.comenta + 0.62)
    d = 0.33                              # «TODO EL TEMARIO» se enciende de izquierda a derecha
    t = _t(d)
    put(pan(barrido(d, 1200 * 4 ** (t / d), 0.6, 336) * np.sin(np.pi * t / d), 1.6 * t / d - 0.8), T.todo - 0.06, -31, d, 0.02, 0.05, n="se enciende TODO EL TEMARIO", en=T.todo - 0.06)
    # el mupi: el motorcillo del rollo sigue la velocidad del cartel y el cartel da en su tope
    d = d_cartel
    t = _t(d)
    v = np.gradient(e3(t / d), 1 / SR) * d / 3
    x = 0.30 * tono(d, 62 + 150 * v ** 0.6, 9, (0.8, 1, 0.7, 0.55, 0.4, 0.3, 0.22, 0.15, 0.1)) * v ** 0.5 + 0.55 * pulsos(18 + 120 * v, modos(0.05, [(310, 1, 0.007), (720, 0.9, 0.005), (1480, 0.7, 0.004), (3300, 0.4, 0.002)], 23), 323, 0.4, 0.0015, v ** 0.5) + 0.42 * color(d, [(300, -20), (900, -4), (1800, 0), (4200, -5), (9000, -20)], 320, 1)[:, 0] * v * (0.7 + 0.3 * np.sin(PI2 * np.cumsum(30 + 90 * v) / SR))
    x += 0.5 * color(d, [(80, -10), (180, 0), (420, -4), (1200, -20)], 321, 1)[:, 0] * v * lento(d, 18, 322, 0.6)     # la lona del cartel, que pandea
    put(hazsitio(x, 3), TB.cartel, -24.5, d, 0.02, 0.03, p=0.1, n="el rollo del cartel corre")
    q = TB.cartel + d_tope
    x = modos(0.45, [(118, 1, 0.045), (243, 0.9, 0.040), (402, 0.7, 0.026), (715, 0.7, 0.016), (1290, 0.8, 0.010), (2380, 0.9, 0.008), (4150, 0.7, 0.006)], 66) + 1.4 * chas(0.45, 0.0016, 66) + 0.5 * bom(0.45, 150, 74, 0.05)
    for r, g in ((0.030, 0.30), (0.055, 0.18), (0.076, 0.10)):                                         # y el cristal retiembla
        _put(x, modos(0.2, [(1850, 1, 0.010), (3120, 0.8, 0.008), (5300, 0.5, 0.006)], int(r * 1000)), r, g)
    put(hazsitio(np.tanh(x * 0.8), 7), q, -23, 0.45, 0.0008, 0.15, p=0.1, n="el cartel da en su tope", e=0.25)     # cae en plena «Élite»: golpe grave y chasquido claro, sin medios
    # LOS 75 €: se corta el aire, se enciende de golpe y brilla. El do grande con el que acaba la melodía
    q, d = TB.clava, 0.40
    t = _t(d)
    x = color(d, [(3000, -40), (5500, -6), (9000, 0), (14000, -4)], 330) * (np.exp((t - d) / 0.10) * cl((d - t) / 0.004))[:, None] + 0.5 * est(np.sin(PI2 * np.cumsum(62 * 2.6 ** (t / d)) / SR) * np.exp((t - d) / 0.13) * cl((d - t) / 0.006))
    put(x, q - d - 0.012, -27, d, 0.05, 0.002, n="coge aire antes del precio", en=q - d - 0.012)
    d = 1.6
    t = _t(d)
    x = est(0.95 * bom(d, 185, 44, 0.19, 2.8, 0.035))
    k = modos(0.5, [(172, 1, 0.060), (268, 0.85, 0.045), (430, 0.75, 0.030), (690, 0.6, 0.018), (1080, 0.55, 0.012), (1720, 0.5, 0.009), (2700, 0.42, 0.008), (4300, 0.32, 0.007), (7100, 0.22, 0.005)], 68) * 0.62 + chas(0.5, 0.0015, 68, 1) * 1.1   # un interruptor de los gordos
    k[int(0.028 * SR):] += 0.35 * (modos(0.5, ARO[45], 69) + chas(0.5, 0.001, 69, 1))[:-int(0.028 * SR)]
    _put(x, est(k), 0)
    for i, (r, a, tau) in enumerate(((1, 0.42, 0.13), (2, 0.55, 0.15), (2.52, 0.42, 0.14), (2.9966, 0.42, 0.14), (4, 0.56, 0.36), (5.04, 0.42, 0.40), (5.993, 0.38, 0.40), (8, 0.40, 0.50))):   # do mayor, de abajo arriba; lo que se queda sonando es lo de arriba, que no estorba al «setenta y cinco»
        _put(x, pan(np.sin(PI2 * DO * r * t) * np.exp(-t / tau) * cl(t / 0.0015) + 0.25 * np.sin(PI2 * DO * r * 1.003 * t) * np.exp(-t / tau), (0, -0.3, 0.3, 0, -0.5, 0.5, 0.2, -0.2)[i]) * a * 0.55, 0)
    x += color(d, [(2500, -40), (5000, -8), (9000, 0), (14000, -1), (19000, -10)], 332) * (np.exp(-t / 0.15) * cl(t / 0.001))[:, None] * 0.55
    rg = np.random.default_rng(75)
    for i in range(24):                                                                              # destellos: unos con el golpe y el resto corriendo de izquierda a derecha con el brillo que cruza las letras (mupi.js: de 0,21 a 0,54 s)
        u = (i - 7 + rg.random()) / 17
        f, k = 4 * DO * (1, 1.26, 1.4983, 2, 2.52, 2.9966)[i % 6 if i < 8 else min(5, int(6 * u))] * (1 if i % 3 else 2), _t(0.35)
        _put(x, pan(np.sin(PI2 * f * k) * np.exp(-k / rg.uniform(0.05, 0.12)) * cl(k / 0.002), rg.uniform(-0.95, 0.95) if i < 8 else 1.7 * u - 0.85), 0.012 * i if i < 8 else 0.21 + 0.33 * u, 0.17 * (1 - 0.4 * max(0, u)))
    put(np.tanh(x * 0.8), q, -10.5, d, 0.0005, 0.7, n="LOS 75 €: se encienden de golpe", e=0.35)
    # «¡Mándaselo!»: aire que sale volando y una campanita que llega
    d = 0.42
    t = _t(d)
    put(pan(barrido(d, 520 * 7 ** (t / d), 0.65, 340) * np.sin(np.pi * (t / d) ** 0.8) ** 1.4, -0.1 + 0.8 * t / d), T.mandaselo + 0.01, -24.5, d, 0.03, 0.1, n="Mándaselo: aire", en=T.mandaselo + 0.01)
    put(campana(4 * DO * 0.7492, 0.5, 0.3), T.mandaselo + 0.12, -27, 0.45, 0.002, 0.2, p=0.25, e=0.5)
    put(campana(4 * DO, 1.0, 0.8), T.mandaselo + 0.24, -23, 0.95, 0.002, 0.45, p=0.4, n="Mándaselo: campanita", e=0.6)
    d = 0.34                                                                                         # la placa baja de la fachada a la calzada y se posa; salen las otras dos
    t = _t(d)
    put(pan(barrido(d, 1500 * 0.3 ** (t / d), 0.7, 341) * np.sin(np.pi * (t / d) ** 1.3) ** 1.3, 0.05), T.mandaselo + 0.58, -31, d, 0.03, 0.08, n="Mándaselo: baja la placa", en=T.mandaselo + 0.58)
    put(campana(2 * DO * 1.4983, 0.5, 0.3), T.mandaselo + 0.86, -31, 0.45, 0.002, 0.2, p=-0.1, n="sale la placa de Élite", e=0.4)
    put(campana(2 * DO * 1.6818, 0.6, 0.35), T.contigo + 0.04, -26, 0.55, 0.002, 0.25, p=0.05, n="¿con cuál la vacías?: aviso", e=0.5)
    # el último segundo: el fuego coge aire hacia atrás… y el vídeo vuelve a empezar con su llamarada
    d = 1.0
    t = _t(d)
    x = color(d, [(40, -14), (110, 0), (260, 0), (600, -8), (1500, -20), (4000, -34)], 350, junto=0.4) * (0.75 * np.exp((t - d) / 0.30))[:, None] + barrido(d, 240 * 9 ** (t / d) ** 1.5, 0.8, 351, 2) * (0.55 * np.exp((t - d) / 0.26))[:, None]
    x += chasca(d, 160, 352, (1600, 8000)) * (0.30 * np.exp((t - d) / 0.28))[:, None] + est(bom(d, 150, 58, 0.25)[::-1]) * 0.5
    put(x, FIN - d, -20, d, 0.05, 0.006, "fuego", n="coge aire: enlaza con el principio", en=FIN - d)
    # el aire del dron: sube y se aclara con la velocidad de la cámara, así que cuadra con cualquier retoque de la toma
    pista["calle"] += barrido(L, al(250 * 2 ** cl(vel / 5.5, 0, 2.6)), 0.75, 151, 2) * al(dB(-38.5) * cl(vel / 8, 0, 1.7) ** 1.6)[:, None]

    # ------------------------------------------------------------ 8 · MEZCLA
    # lo que rebota: la fachada y el camión devuelven el golpe (cuatro ecos cortos) y un rastro de calle
    d = 0.75
    t = _t(d)
    IR = np.random.default_rng(3).standard_normal((len(t), 2)) * (np.exp(-t / 0.12) * cl((t - 0.03) / 0.03))[:, None] * 0.016
    for q, a, p in ((0.041, 0.30, -0.6), (0.068, 0.24, 0.55), (0.097, 0.20, 0.05), (0.139, 0.13, -0.35)):
        IR[int(q * SR):int(q * SR) + 40] += pan(np.hanning(40) / 20 * a, p)
    for k, x in eco.items():
        pista[k] += filtra(conv(x, IR)[:N2], 260, 3800)
    # huecos: justo antes de un golpe grande todo lo que suena seguido se aparta un instante (así el golpe parece el doble)
    hueco = np.ones(len(tk))
    for q, a, d in ((TB.b1, 0.35, 0.05), (TB.b2, 0.35, 0.05), (TB.b3, 0.35, 0.05), (cerrojo, 0.6, 0.06), (TB.chorro, 0.93, 0.034), (TB.clava, 0.7, 0.06)):
        hueco *= 1 - a * sm(q - 2.2 * d, q - d, tk) * (1 - sm(q - 0.008, q + 0.004, tk))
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
    sp = np.min([np.roll(np.max([np.roll(sp, j) for j in range(-12, 13)], 0), j) for j in range(-12, 13)], 0)   # las pausas de menos de 0,24 s no cuentan: si no, el fondo bombea
    sp = np.max([np.roll(sp, j) for j in range(-5, 8)], 0)                                            # se aparta un pelo antes y vuelve un pelo después
    libre = np.min([np.roll(1 - sp, j) for j in range(-14, 15)], 0)                                    # huecos largos de la voz (más de 0,3 s)
    suave = lambda y, k: np.convolve(np.pad(y, k, "edge"), np.hanning(2 * k + 1) / k, "same")[k:-k]  # noqa: E731
    sp, libre = np.interp(ts * 100, np.arange(len(sp)), suave(sp, 7)), suave(libre, 8)
    sp *= 0.35 + 0.65 * sm(0.12, 0.6, ts)
    # el «realce» de compose.py (los efectos bajan 8 dB mientras la voz sube 3): aquí se devuelve casi todo, para que el gancho y el precio no se queden sin golpe
    rs, tm = realce(), np.arange(N2 // 48 + 2) / 1000
    env = sum((cl((tm - a) / 0.08) * cl((b - tm) / 0.08) for a, b in rs), np.zeros(len(tm)))
    venta = sum((((tm > a - 0.1) & (tm < b + 0.1)) * 1.0 for a, b in rs if a > 1), np.zeros(len(tm)))
    vuelve = {k: np.interp(ts * 1000, np.arange(len(tm)), (1 - 0.6 * env) ** -(0.75 + (g - 0.75) * venta)) for k, g in (("golpes", 1.0), ("fuego", 0.35), ("agua", 0.35), ("calle", 0.35))}
    f = np.fft.rfftfreq(N2, 1 / SR)
    H, suelo = (sm(240, 420, f) * (1 - sm(3400, 5200, f)))[:, None], sm(14, 32, f)[:, None]             # la banda de la voz; y nada por debajo de 25 Hz, que solo gasta techo
    y = np.zeros((N2, 2))
    for k, x in pista.items():
        fuera, dentro = (0, 0.25) if k == "golpes" else (0.5, 0.75 if k == "agua" else 0.66)                                       # cuánto baja con la voz fuera y dentro de esa banda
        X = np.fft.rfft(x, axis=0) * suelo
        x, m = np.fft.irfft(X, N2, axis=0), np.fft.irfft(X * H, N2, axis=0)
        x = (x - m) * (1 - fuera * sp)[:, None] + m * (1 - dentro * sp)[:, None]
        pista[k] = x = x * ((al(hueco) if k != "golpes" else 1) * vuelve[k] * cl((FIN + 0.004 - ts) / 0.006))[:, None]
        y += x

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
    techo = -8.1 + 3.5 * np.interp(ms * 100, np.arange(len(libre)), libre)
    for q in (TB.a1, TB.b1, TB.a2, TB.b2, TB.a3, TB.b3, TB.b3d, cerrojo):
        techo += 3.4 * sm(q - 0.02, q - 0.008, ms) * (1 - sm(q + 0.05, q + 0.09, ms)) * (techo < -7)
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
