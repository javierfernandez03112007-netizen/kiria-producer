# Efectos de «¿Un pavo real?» (el formador de cortina, ficha de Adrián del lunes 28, y la venta del temario Élite).
# compose.py ejecuta este archivo con sus funciones (_put, _tramo, _onset, _pitch, _t, sfx, Q, END, WORDS, PROJ, REPO) y llama a
# sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s). NINGÚN segundo a mano: las cues salen de video.json + tiempos.json y de tres
# archivos de la escena se LEEN los sucesos (web/estado.js, bloque «const TB = {…};»), la toma (web/camara.js, líneas «k(…);»: el nivel del agua y de
# los fuegos sigue a la distancia de la cámara, y el aire del dron, a su velocidad) y las lamas del poste (web/gasolinera_poste.js, «d: …, dur: …»).
# Si alguno falta o cambia de forma, avisa y usa la copia de aquí. Una cue sin su palabra suena al empezar su frase, con aviso.
# Sintetizado: los dos incendios (rugido, llamaradas y crepitar, lejos y cerca), la cola de agua (siseo, cuerpo y gotas), los fogonazos, el rebobinado
# (lo que sonaba, leído hacia atrás, y el parloteo de la cinta), el aparato contra el asfalto, la manguera que se hincha, EL GOLPE y el abanico que se abre
# de centro a lados, lamas, marcador y campanitas (todo lo tonal, en mi mayor pentatónica). De archivo (assets/sfx del proyecto o, si no está, de
# bomberados_turbobomba): fuego, brasas, vapor, lluvia_fuera, burbuja, destello, pasos.
# Niveles: cada suceso se pide en LUFS momentáneos (put), se mezcla en cuatro pistas (fuego, agua, cinta, golpes); con la voz, las tres primeras bajan a la mitad
# (entre 300 y 4000 Hz, a un tercio) y los golpes solo ceden un poco en esa banda. Pico real ≤ −8 dBTP. PISTAS=<carpeta> escribe además cada pista suelta.


def sfx_track(path):
    import re
    import unicodedata
    import wave
    SR = sfx.SR

    def rap(n):                           # el primer tamaño ≥ n con factores 2, 3 y 5 (la FFT va diez veces más deprisa)
        return min(q for a in range(12) for b in range(6) if (q := 3 ** a * 5 ** b * 2 ** max(0, int(np.ceil(np.log2(n / (3 ** a * 5 ** b)))))) >= n)
    N2 = rap(int((END + 1) * SR))
    L = (N2 + 0.5) / SR                  # para que int(L · SR) = N2
    ts = np.arange(N2) / SR
    PI2 = 2 * np.pi
    pista = {k: np.zeros((N2, 2)) for k in ("fuego", "agua", "cinta", "golpes")}
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731

    # ------------------------------------------------------------ los tiempos: cues, TB (web/estado.js) y cámara (web/camara.js)
    class N(dict):
        __getattr__ = dict.__getitem__

    def nn(w):
        return "".join(ch for ch in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(ch) != "Mn" and ch.isalnum())

    def wt(line, word, k=1, dflt=None):   # palabra k-ésima de una frase, −0,03 s como la escena
        hits = [w for w in WORDS if w["line"] == line and nn(w["w"]) == nn(word)]
        return hits[k - 1]["start"] - 0.03 if len(hits) >= k else dflt

    T = N({k: wt(v[2], v[0], v[1]) for k, v in Q["cues"].items()})
    falta = [k for k, v in T.items() if v is None]
    for k in falta:
        T[k] = min((w["start"] for w in WORDS if w["line"] == Q["cues"][k][2]), default=END) - 0.03
    if falta:
        print(f"sfx: cues sin palabra en tiempos.json (suenan al empezar su frase): {falta}")
    T["end"] = END
    TB = N(copa=T.fuego - 0.02, brillo=T.gasolina - 0.05, reb0=T.lo - 0.62, reb1=T.colocas + 0.12, pon=T.suelo + 0.12, suelta=T.suelo + 0.34, llena=T.agua - 0.04,
           abre=T.abre + 0.05, corta=T.pavo2 + 0.3, f2=T.fuego2 - 0.05, gira=T.temario - 0.12, clava=T.precio + 0.08)

    def js(nombre):                       # un archivo de la escena, sin comentarios (vacío si no está)
        f = os.path.join(PROJ, "web", nombre)
        return re.sub(r"//.*", "", open(f, encoding="utf-8").read()) if os.path.exists(f) else ""
    try:
        blq = re.search(r"const TB = \{(.*?)\n\s*\};", js("estado.js"), re.S).group(1)
        TB.update({k: float(eval(v, {"__builtins__": {}}, {"T": T})) for k, v in re.findall(r"(\w+):\s*([\w.+\-*/() ]+)", blq)})
    except Exception as e:
        print("sfx: no pude leer los sucesos de web/estado.js, uso las fórmulas copiadas:", e)
    CAM = []
    try:
        for ln in re.findall(r"^\s*k\((.*)\);", js("camara.js"), re.M):
            eval(f"k({ln})", {"__builtins__": {}}, {"T": T, "TB": TB, "V": lambda *a: np.array(a, float), "k": lambda t, p, *_: CAM.append((float(t), p))})
        CAM.sort(key=lambda q: q[0])
        assert len(CAM) > 8
    except Exception as e:
        print("sfx: no pude leer la toma de web/camara.js, uso una resumida:", e)
        CAM = [(t, np.array(p, float)) for t, p in [(-0.7, (-4.6, 16.4, 38.6)), (T.solo - 0.2, (-6.6, 11, 29)), (T.llama - 0.25, (-6.5, 5.6, 20)), (T.esta + 0.05, (-4.4, 2.5, 12.3)), (TB.reb0 + 0.15, (-4.1, 2.1, 7.8)),
               (T.das, (-1.5, 1, 2)), (TB.abre - 0.3, (-1.9, 1.3, 3.4)), (TB.abre + 1.6, (-5.9, 5.7, 17.8)), (T.g180 + 0.25, (-8, 12.3, 30.2)), (T.es, (-7.5, 9.4, 25.9)), (TB.corta, (-8.9, 13.8, 34)), (T.fuego2 + 0.3, (-11, 20.2, 42.8)),
               (T.comenta + 0.2, (-10.5, 21, 46.5)), (T.todo + 0.1, (-11.6, 6.9, 27)), (T.euros + 0.3, (-10.4, 4.2, 22.2)), (T.contigo + 0.2, (-7.4, 13.2, 41)), (END + 0.3, (-6, 17, 50))]]

    # ------------------------------------------------------------ las curvas de estado.js que mandan en el sonido (a 200 Hz)
    tk = np.arange(int(L * 200) + 2) / 200
    al = lambda y: np.interp(ts, tk, y)  # noqa: E731    de 200 Hz a audio
    pr = lambda t, t0, d: cl((t - t0) / d)  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def e3(x):
        x = cl(x)
        return np.where(x < 0.5, 4 * x ** 3, 1 - (2 - 2 * x) ** 3 / 2)

    def bk(x, c=1.1):
        x = cl(x)
        return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
    antes = TB.abre - 0.2
    s_agua = lambda t: np.where(t < antes, 1 - e3(pr(t, TB.reb0 + 0.08, 0.54)), e3(pr(t, TB.abre, 0.3))) * (1 - e3(pr(t, TB.corta, 0.6)))  # noqa: E731
    s_abre = lambda t: np.where(t < antes, 1 - e3(pr(t, TB.reb0 + 0.02, 0.5)), bk(pr(t, TB.abre + 0.08, 0.95)))  # noqa: E731
    s_fuego1 = lambda t: 1 - pr(t, T.alias, TB.f2 + 0.2 - T.alias)  # noqa: E731

    def camara(t):                        # el mismo Hermite que pavoreal_real.js (solo la posición)
        kt, kp = np.array([q[0] for q in CAM]), np.stack([q[1] for q in CAM])
        n = len(kt)
        a, b = np.maximum(0, np.arange(n) - 1), np.minimum(n - 1, np.arange(n) + 1)
        sl = (kp[b] - kp[a]) / (kt[b] - kt[a])[:, None]
        i = np.clip(np.searchsorted(kt, t, "right") - 1, 0, n - 2)
        h = (kt[i + 1] - kt[i])[:, None]
        u = cl((t - kt[i])[:, None] / h)
        return kp[i] * (2 * u ** 3 - 3 * u ** 2 + 1) + sl[i] * h * (u ** 3 - 2 * u ** 2 + u) + kp[i + 1] * (3 * u ** 2 - 2 * u ** 3) + sl[i + 1] * h * (u ** 3 - u ** 2)
    P = camara(tk)
    caja = lambda x0, x1, y1, z0, z1: np.sqrt(np.maximum(0, np.maximum(x0 - P[:, 0], P[:, 0] - x1)) ** 2 + np.maximum(0, P[:, 1] - y1) ** 2 + np.maximum(0, np.maximum(z0 - P[:, 2], P[:, 2] - z1)) ** 2)  # noqa: E731
    d_agua, d_f1, d_f2 = caja(-8, 8, 7.8, -0.3, 0.3), caja(-25, 25, 8, -34, -12.5), caja(-17, 14, 3, 31.2, 38)   # metros de la cámara a la cola, al pinar y al matorral

    # ------------------------------------------------------------ ladrillos
    memo = {}

    def carga(n):                         # del proyecto; si no está copiado, de bomberados_turbobomba
        if n not in memo:
            for p in (PROJ, os.path.join(REPO, "projects", "bomberados_turbobomba")):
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

    def barrido(d, fc, ancho, seed, ch=1):   # ruido cuya banda se mueve: fc(t) en Hz (curva), ancho en octavas
        n = len(_t(d))
        m = rap(n)
        X = np.fft.rfft(np.random.default_rng(seed).standard_normal((m, ch)), axis=0)
        lf, lc, y = np.log2(np.maximum(np.fft.rfftfreq(m, 1 / SR), 5)), np.log2(np.asarray(fc, float)), np.zeros((n, ch))
        for b in np.arange(6, 14, 0.5):
            g = np.exp(-((b - lc) / ancho) ** 2)
            if g.max() > 0.003:
                y += np.fft.irfft(X * (np.cos(np.pi * cl(lf - b, -0.5, 0.5)) * 2 ** (-b / 2))[:, None], m, axis=0)[:n] * g[:, None]
        y /= np.sqrt((y ** 2).mean()) + 1e-12
        return y if ch > 1 else y[:, 0]

    def chasca(d, ritmo, seed, f=(900, 7000), tau=(0.0006, 0.004), ancho=0.9, puro=0.6, pocos=1.9):   # crepitar: chasquidos sueltos y en racimo, muchos flojos y pocos fuertes, repartidos en estéreo
        n, rng, y, golpes = int(d * SR), np.random.default_rng(seed), np.zeros((int(d * SR), 2)), []
        for _ in range(48):
            fk, tk_ = f[0] * (f[1] / f[0]) ** rng.random(), tau[0] * (tau[1] / tau[0]) ** rng.random()
            t = np.arange(int(8 * tk_ * SR) + 60) / SR
            w = np.exp(-t / tk_) * cl(t / 0.0008)
            k = (np.sin(PI2 * fk * t * (1 - 0.15 * t / t[-1])) * puro + rng.standard_normal(len(t)) * (1 - puro)) * w
            k -= w * k.sum() / w.sum()    # sin continua: nada retumba
            golpes.append(k / np.sqrt((k ** 2).sum()))
        m = max(1, rng.poisson(ritmo * d))
        p, r = rng.uniform(0, n, m), rng.random(m) < 0.4
        p[r] = p[rng.integers(0, m, r.sum())] + rng.exponential(0.02, r.sum()) * SR
        a, q = np.minimum(7, rng.pareto(pocos, m) + 0.3), (rng.uniform(-ancho, ancho, m) + 1) * np.pi / 4
        for i, j, a_, q_ in zip(p.astype(int) % n, rng.integers(0, 48, m), a, q):
            k = golpes[j][:n - i] * a_
            y[i:i + len(k), 0] += k * np.cos(q_)
            y[i:i + len(k), 1] += k * np.sin(q_)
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

    def put(x, t0, lu, dur=None, fi=0.006, fo=0.1, a="golpes", p=None):   # un sonido corto a «lu» LUFS (momentáneos, él solo)
        x = carga(x) if isinstance(x, str) else est(x)
        x = _tramo(x if p is None else pan(x.mean(1), p), min(len(x) / SR, dur or 99), fi, fo)
        _put(pista[a], x * dB(lu - sonoridad(x)), t0)

    def campana(f, d=1.2, brillo=0.5):    # campanita suave: parciales de barra con el ataque redondeado
        t = _t(d)
        return sum(a * np.sin(PI2 * f * m * t + m) * np.exp(-t / (d * 0.3 / m ** 0.6)) for m, a in [(1, 1), (2.0, 0.28 * brillo), (2.76, 0.3 * brillo), (5.4, 0.16 * brillo)] if f * m < 15000) * cl(t / 0.004)

    def tono(d, f, tau, arm=(1, 0.25, 0.1)):   # tono de altura f (número o curva) que se apaga en tau
        t = _t(d)
        fa = np.cumsum(np.broadcast_to(np.asarray(f, float), t.shape)) / SR
        return sum(a * np.sin(PI2 * (i + 1) * fa) for i, a in enumerate(arm)) * np.exp(-t / tau) * cl(t / 0.004)

    def metal(d, fs, taus):               # pieza de metal: parciales que no casan y se apagan antes cuanto más agudos
        t = _t(d)
        return sum(a * np.sin(PI2 * f * t + f) * np.exp(-t / q) for f, a, q in zip(fs, (1, 0.8, 0.55, 0.4, 0.25), taus)) * cl(t / 0.0025)

    def clac(seed, f1=1250, f2=2700, cuerpo=190, k=1.0, gc=0.9):   # dos piezas rígidas que se tocan (gc: cuánto cuerpo grave)
        t = _t(0.12 * k)
        w = np.random.default_rng(seed).standard_normal(len(t))
        return (0.55 * (w - np.roll(w, 2)) * np.exp(-t / (0.0030 * k)) + np.sin(PI2 * f1 * t) * np.exp(-t / (0.009 * k)) + 0.6 * np.sin(PI2 * f2 * t) * np.exp(-t / (0.005 * k)) + gc * np.sin(PI2 * cuerpo * t) * np.exp(-t / (0.018 * k))) * cl(t / 0.0015)

    def bom(d, f0, f1, tau, sat=2.2):     # golpe grave con armónicos (para que se note también en el altavoz del móvil)
        t = _t(d)
        return np.tanh(sat * np.sin(PI2 * np.cumsum(f1 + (f0 - f1) * np.exp(-t / 0.05)) / SR) * np.exp(-t / tau) * cl(t / 0.006)) * np.exp(-t / tau)

    def fogonazo(t0, lu, seed, d=1.8, sube=0.07, bajo=0.7):   # algo grande prende de golpe: soplo, rugido grave que ondea, aire y un puñado de chasquidos
        t = _t(d)
        ond = 1 + (lento(d, 9, seed, 0.5) - 1) * cl((t - 0.12) / 0.2)
        x = est(bom(d, 160, 60, 0.26)) * bajo
        en = lambda q: (cl(t / sube) ** 1.5 * np.exp(-np.maximum(0, t - sube) / q) * ond)[:, None]  # noqa: E731
        x += color(d, [(30, -20), (70, -3), (150, 0), (260, -2), (420, -12), (800, -32)], seed + 1, junto=0.5) * en(0.42)
        x += color(d, [(150, -26), (300, -3), (520, 0), (900, -5), (1600, -14), (3200, -30)], seed + 4, junto=0.4) * en(0.13) * 0.62   # el soplo: fuerte y breve, deja sitio a la voz
        x += color(d, [(400, -40), (2500, -14), (5000, 0), (9000, 0), (15000, -8)], seed + 2, junto=0.1) * (cl(t / (sube * 1.4)) * np.exp(-t / 0.26) * ond)[:, None] * 0.16
        x += chasca(d, 150, seed + 3, (1500, 8000)) * (cl(t / 0.12) * np.exp(-t / 0.6))[:, None] * 0.24
        r = 2.1 * np.sqrt((x[:int(0.4 * SR)] ** 2).mean())
        put(np.tanh(x / r), t0, lu, d, 0.004, 0.5)

    def pop(t0, pp=1.0, lu=-33, p=0.0):   # sale un rótulo: toque suave
        put(_pitch(carga("burbuja"), pp), t0 - 0.02, lu, 0.16, 0.003, 0.06, p=p)

    # ------------------------------------------------------------ 1 · LOS FUEGOS (dos: el pinar y, al final, el matorral de detrás)
    def incendio(seed, cerca):            # rugido que ondea por bandas + crepitar; «cerca» 0–1 (curva): más presencia y más chasquidos
        x = color(L, [(25, -26), (55, -5), (95, 0), (190, 0), (300, -5), (480, -14), (900, -38)], seed, junto=0.55) * lento(L, 1.1, seed + 1, 0.32)[:, None] * 0.62
        x += color(L, [(120, -34), (260, -5), (480, 0), (900, -5), (1600, -13), (3000, -25), (6000, -40)], seed + 2, junto=0.25) * (lento(L, 6, seed + 3, 0.42) * (0.27 + 0.27 * cerca))[:, None]
        x += color(L, [(1500, -40), (3500, -8), (7000, 0), (11000, -5), (16000, -20)], seed + 4) * (lento(L, 8, seed + 5, 0.5) * (0.04 + 0.05 * cerca))[:, None]
        x += chasca(L, 34, seed + 6, (1400, 8500)) * (0.10 + 0.17 * cerca)[:, None]
        x += chasca(L, 1.7, seed + 7, (500, 2600), (0.002, 0.009), 0.7) * (0.04 + 0.12 * cerca)[:, None]
        x += granos(carga("brasas"), L, seed + 8) * (0.07 + 0.12 * cerca)[:, None]
        return x + np.tanh(granos(_pitch(carga("fuego"), 0.85), L, seed + 9) / 2.5) * 2.5 * (0.24 + 0.18 * cerca)[:, None]
    gancho = 1 - sm(0.45, 1.4, tk)
    callado = sm(TB.reb1 - 0.1, TB.reb1 + 0.1, tk) * (1 - sm(TB.abre - 0.1, TB.abre, tk))          # tras el rebobinado: solo el fuego, cerca
    kf = (20 / np.maximum(12, d_f1)) ** 0.7 * np.maximum(0.06, s_fuego1(tk)) ** 0.8 * (1 + 0.9 * gancho - 0.25 * callado)
    pista["fuego"] += incendio(41, al(cl(1.15 - d_f1 / 45 + 0.35 * callado + 0.9 * gancho, 0.1, 1.2))) * (dB(-31.8) * al(kf) * (0.3 + 0.7 * cl(ts / 0.03)))[:, None]   # entra de golpe
    fogonazo(0.0, -22.5, 60, 0.9, 0.035, 0.35)
    d = max(0.15, min(0.4, TB.copa - 0.12))
    put(barrido(d, 260 * 4 ** (_t(d) / d), 0.8, 63, 2) * np.exp((_t(d) - d) / 0.11)[:, None], TB.copa - 0.04 - d, -31, d, 0.05, 0.02)   # coge aire…
    fogonazo(TB.copa - 0.03, -19, 64)
    kf2 = sm(TB.f2, TB.f2 + 0.35, tk) * (12 / np.maximum(9, d_f2 + 2)) ** 0.6 * (1 + 0.5 * sm(T.contigo, T.end - 0.4, tk)) * (1 + 0.6 * sm(T.donde - 0.2, T.donde + 0.2, tk) * (1 - sm(T.elite - 0.3, T.elite + 0.1, tk)))   # en la pregunta, más cerca: la prisa
    pista["fuego"] += incendio(47, al(cl(1.9 - d_f2 / 30, 0.3, 1.4))) * (dB(-31.3) * al(kf2))[:, None]
    fogonazo(TB.f2 - 0.03, -18, 72, 2.2, 0.05, 0.7)

    pista["fuego"] = np.tanh(pista["fuego"] / 0.18) * 0.18                                            # ningún chasquido sobresale
    kc = 0.7 * gancho + 0.9 * callado + kf2 * (0.8 + 0.4 * sm(T.elite - 0.3, T.temario, tk))         # el crepitar de cerca: al empezar, tras el rebobinado y, sobre todo, el matorral; chasquidos de 1–4 ms, que no tapan la voz
    x = chasca(L, 24, 57, (1300, 8500), (0.0005, 0.003), 0.95, 0.5) + 0.7 * chasca(L, 4, 58, (650, 3000), (0.0015, 0.006), 0.7, 0.6)
    cerca_ = np.tanh(x / 7) * 7 * (dB(-41) * al(kc))[:, None]

    # ------------------------------------------------------------ 2 · LA COLA DE AGUA: siseo a presión, cuerpo y gotas que caen al suelo un segundo después
    a_ = np.arange(0.45, 1.45, 0.1)
    k_agua, k_got = s_agua(tk), sum(s_agua(tk - q) for q in a_) / len(a_)
    k_got = np.where(tk < antes, k_agua, k_got * (tk > TB.abre))                                     # en el rebobinado se pliega entera a la vez
    kd = (9 / (np.maximum(3.5, d_agua) + 3)) ** 0.52 * (1 + 1.1 * sm(TB.abre, TB.abre + 0.4, tk) * np.exp(-np.maximum(0, tk - TB.abre - 0.7) / 1.0))   # al abrir entra fuerte y se asienta en un par de segundos
    ancho = al((0.12 + 0.88 * cl(s_abre(tk))) * cl(20 / (np.maximum(1, d_agua) + 5), 0.45, 1))[:, None]   # plegada suena en el centro; abierta y de cerca, de lado a lado
    sis = color(L, [(150, -40), (600, -22), (1500, -11), (3000, -4), (5500, 0), (9000, -1), (13000, -6), (18000, -18)], 81) * (0.80 * lento(L, 5, 82, 0.13))[:, None] + granos(carga("vapor"), L, 86) * 0.34
    cue = color(L, [(60, -26), (130, -8), (250, 0), (450, -1), (800, -5), (1600, -13), (4000, -28)], 83, junto=0.3) * (0.55 * lento(L, 3, 84, 0.22))[:, None]
    got = chasca(L, 420, 85, (1600, 6500), (0.0008, 0.0035), 1.0, 0.75) * 0.24 + granos(carga("lluvia_fuera"), L, 88) * 0.26
    x = (sis + cue) * al(k_agua)[:, None] + got * al(k_got)[:, None]
    med = x.mean(1, keepdims=True)
    pista["agua"] += (med + (x - med) * ancho) * (dB(-28.0) * al(kd * (1 - 0.4 * gancho)))[:, None]

    # ------------------------------------------------------------ 3 · EL REBOBINADO: lo que sonaba, leído hacia atrás y deprisa; el parloteo de la cinta; el agua, tragada hacia el aparato
    r0, r1 = TB.reb0, TB.reb1
    d = r1 - r0 + 0.04
    t = _t(d)
    d1 = r1 - r0
    v = np.interp(t, [0, 0.06, 0.09, 0.24, 0.62 * d1, d1 - 0.02, d], [1, 0, 0, -2.6, -4.6, 0, 0])     # velocidad de la cinta: se para, corre hacia atrás cada vez más deprisa y frena
    v = np.convolve(np.pad(v, 1200, "edge"), np.hanning(2400) / np.hanning(2400).sum(), "same")[1200:-1200]
    vv = np.abs(v) / 4.6
    pos = (r0 + np.cumsum(v) / SR) * SR
    lo, hi = max(0, int(pos.min()) - 99), int(pos.max()) + 99
    prev = pista["fuego"][lo:hi] + pista["agua"][lo:hi] * 1.6
    y = np.stack([np.interp(pos - lo, np.arange(len(q)), np.convolve(q, np.hanning(13) / 6, "same")) for q in prev.T], 1)   # sin los agudos que se doblarían al leer casi cinco veces más deprisa
    y *= (cl(np.abs(v) / 0.4) * (1 - 0.6 * sm(0.45, 0.62, t)) * (1 + 0.45 * np.sin(PI2 * np.cumsum(30 * vv) / SR)))[:, None]
    _put(pista["cinta"], _tramo(y, d, 0.02, 0.04), r0)
    # el parloteo: una voz de mentira (vocales al azar) a cinco veces su velocidad, con el tono atado a la cinta
    rg = np.random.default_rng(5)
    m = int(d * 21) + 3
    sil = t * 21
    lee = lambda a, b: np.interp(sil, np.arange(m), rg.uniform(a, b, m))  # noqa: E731
    f0, F1, F2, amp = 760 * vv * 2 ** lee(-0.75, 0.55) + 1, 2300 * vv * 2 ** lee(-0.7, 0.5) + 60, 5600 * vv * 2 ** lee(-0.5, 0.4) + 90, lee(0.35, 1.0)
    fa, par = np.cumsum(f0) / SR, 0.0
    for k in range(1, 17):
        lf = np.log2(k * f0)
        par = par + np.sin(PI2 * k * fa + k * k) * (np.exp(-((lf - np.log2(F1)) / 0.55) ** 2) + 0.6 * np.exp(-((lf - np.log2(F2)) / 0.4) ** 2)) * cl((15000 - k * f0) / 4000)
    par = par * amp * (0.08 + 0.92 * np.abs(np.sin(np.pi * sil)) ** 0.9) * cl(vv / 0.2)
    put(pan(par, 0.35 * np.sin(PI2 * 1.4 * t)), r0, -23.5, d, 0.02, 0.05, "cinta")
    put(tono(d, 20 + 560 * vv, 9, (0.7, 1, 0.6, 0.45, 0.3, 0.2)) * cl(vv / 0.1) * (1 + 0.35 * np.sin(PI2 * np.cumsum(30 * vv) / SR)), r0, -28.5, d, 0.01, 0.05, "cinta")   # el motor: baja, sube y vuelve a bajar
    put(clac(31, 1500, 3100, 240), r0 - 0.01, -33)
    put(clac(32, 1150, 2500, 170, 1.3), r1 - 0.03, -29)                                               # la cinta se para
    d = 0.64
    t = _t(d)
    tra = barrido(d, 7000 * (380 / 7000) ** (t / d), 0.8, 91, 2)
    m_ = tra.mean(1, keepdims=True)
    put((m_ * 1.2 + (tra - m_) * (1 - t / d)[:, None]) * np.exp((t - d) / 0.17)[:, None], r0 + 0.01, -26.5, d, 0.05, 0.02, "cinta")   # crece hasta que el aparato se lo traga…
    put(tono(0.18, 330 * np.exp(-_t(0.18) / 0.05) + 90, 0.045), r0 + 0.62, -29, 0.18, 0.004, 0.05)     # …glup
    corte = al(1 - sm(r0, r0 + 0.05, tk) * (1 - 0.35 * sm(r1 - 0.03, r1 + 0.15, tk) - 0.65 * sm(r1 + 0.1, r1 + 0.75, tk)))[:, None]   # al parar la cinta, casi silencio; el fuego vuelve poco a poco
    pista["fuego"] *= corte
    pista["agua"] *= corte

    pista["golpes"] += cerca_ * corte

    def rama(q, g, p):                    # una rama que se parte, con su puñado de chispas
        k = int(abs(q) * 1000) % 997
        put(clac(1000 + k, 900 + 150 * p, 2100 + 300 * p, 150, 1.4, 0.6), q, g, p=p)
        put(np.tanh(chasca(0.3, 70, 2000 + k, (1500, 7000), (0.001, 0.005), 0.3) / 3) * np.exp(-_t(0.3) / 0.09)[:, None], q + 0.01, g - 3, 0.3, 0.002, 0.1, p=p)
    for q, g, p in ((r1 + 0.34, -32, -0.6), (r1 + 0.66, -33, 0.45), (0.5 * (TB.pon + TB.llena) + 0.05, -33, -0.3)):   # el fuego, solo y cerca
        rama(q, g, p)
    huecos = [(a, b) for a, b in zip([w["end"] for w in WORDS], [w["start"] for w in WORDS[1:]] + [END - 0.35]) if a > TB.f2 + 0.6 and b - a > 0.14 and not T.a - 0.5 < a < T.comenta]   # el matorral, en las pausas de la voz (salvo entre A, B y C: que ninguna suene distinta)
    for i, (a, b) in enumerate(huecos + [(huecos[-1][0] + 0.45, END - 0.35)] if huecos else []):
        rama(a + 0.35 * (b - a), -30 - i % 2, (-0.5, 0.35, -0.2, 0.6)[i % 4])

    # ------------------------------------------------------------ 4 · EL APARATO se apoya en el asfalto y la manguera se hincha
    for q, g in ((0.0, 0), (0.09, -9)):
        put(metal(0.4, (318, 742, 1190, 1874, 2660), (0.07, 0.055, 0.04, 0.03, 0.02)), TB.pon - 0.15 + q, -28 + g, 0.35, 0.002, 0.15)
        put(tono(0.2, 95 + 90 * np.exp(-_t(0.2) / 0.02), 0.05, (1, 0.6, 0.4, 0.2)), TB.pon - 0.15 + q, -27 + g, 0.2, 0.003, 0.08)
    put(color(0.12, [(800, -30), (2500, 0), (6000, 0), (12000, -12)], 101) * np.exp(-_t(0.12) / 0.03)[:, None], TB.pon - 0.142, -34, 0.12, 0.004, 0.05)   # arenilla
    for i in range(3):                    # TÚ se levanta y retrocede (gente.js: camina de suelta + 0,3 a + 0,92 de lo que falta para abrir)
        t = _t(0.16)
        put(tono(0.16, 78 + 60 * np.exp(-t / 0.015), 0.03, (1, 0.7, 0.4, 0.2)) + 0.35 * color(0.16, [(400, -20), (1500, 0), (4000, -3), (9000, -14)], 105 + i, 1)[:, 0] * np.exp(-t / 0.025) * cl(t / 0.004),
            TB.suelta + (0.4 + 0.2 * i) * (TB.abre - TB.suelta), -38 - i, 0.16, 0.004, 0.06, p=-0.1 - 0.15 * i)
    d = max(0.4, TB.abre - TB.llena - 0.02)
    t = _t(d)
    u = t / d
    cor = barrido(d, 300 * 7 ** (u ** 1.3), 0.9, 111) * (0.10 + 0.90 * u ** 1.7) * lento(d, 14, 112, 0.35)   # el agua corre por dentro
    put(pan(cor, 0.75 * (1 - u) ** 0.8), TB.llena, -26.5, d, 0.08, 0.03)
    fr = np.cumsum(24 + 80 * u ** 1.6) / SR % 1                                                            # la tela se tensa: crujidos cada vez más juntos
    cru = np.exp(-fr * 7) * sm(0, 0.12, fr) * (1 - sm(0.94, 1, fr)) * (np.sin(PI2 * np.cumsum(380 + 420 * u) / SR) + 0.6 * np.sin(PI2 * np.cumsum(900 + 700 * u) / SR)) * u ** 1.6 * (0.6 + 0.4 * lento(d, 11, 113, 0.5))
    put(pan(cru, 0.5 * (1 - u)), TB.llena, -30, d, 0.05, 0.03)

    # ------------------------------------------------------------ 5 · ABRE LA COLA: tensión, un hueco, el golpe contra la placa y el abanico que se abre a los lados
    d = 0.33
    t = _t(d)
    ten = barrido(d, 600 * 9 ** (t / d), 0.7, 121, 2) + 0.4 * est(tono(d, 330 * 2.4 ** (t / d), 9, (1, 0.4, 0.2)))
    put(ten * np.exp((t - d) / 0.1)[:, None], TB.abre - d - 0.03, -24, d, 0.03, 0.015)
    hueco = al(1 - 0.85 * sm(TB.abre - 0.09, TB.abre - 0.03, tk) * (1 - sm(TB.abre - 0.012, TB.abre + 0.01, tk)))[:, None]
    for k in ("fuego", "agua", "golpes"):
        pista[k] *= hueco
    put(bom(0.7, 230, 62, 0.15, 3.2), TB.abre - 0.004, -22, 0.7, 0.003, 0.3)
    t = _t(0.6)
    put(color(0.6, [(80, -10), (200, -2), (450, 0), (900, -3), (2200, -9), (5000, -8), (10000, -6), (15000, -14)], 123, junto=0.8) * (cl(t / 0.006) * np.exp(-t / 0.075))[:, None], TB.abre, -24, 0.5, 0.003, 0.2)
    put(metal(0.5, (288, 655, 1040, 1590, 2380), (0.10, 0.08, 0.05, 0.035, 0.025)), TB.abre, -27, 0.5, 0.003, 0.2)      # la placa
    put(color(0.6, [(60, -20), (160, 0), (420, -1), (900, -12), (3000, -36)], 124, junto=0.4) * (cl(t / 0.07) * np.exp(-np.maximum(0, t - 0.07) / 0.18))[:, None], TB.abre + 0.01, -22, 0.6, 0.01, 0.2)   # la masa de agua que sale
    d = 1.6
    t = _t(d)
    ab = cl(s_abre(TB.abre + t))
    fc = 620 * (8200 / 620) ** (1 - (1 - cl(t / 0.6)) ** 2)                                              # se aclara deprisa para no pisar «abre»
    en = cl(t / 0.05) * np.where(t < 0.5, 0.6 + 0.4 * np.sin(np.pi * cl(t)), np.exp(-(t - 0.5) / 0.42))
    for s_, lado in ((125, -1), (126, 1)):                                                               # dos mitades que van del centro a cada lado
        put(pan(barrido(d, fc, 0.95, s_) * en, 0.97 * lado * ab), TB.abre + 0.01, -21, d, 0.01, 0.5)

    # ------------------------------------------------------------ 6 · SUCESOS CORTOS (los rótulos salen ≈ 0,06 s antes de su palabra, como en rotulos.js)
    MI = dict(e5=659.26, fs5=739.99, gs5=830.61, b5=987.77, cs6=1108.73, e6=1318.51, fs6=1479.98, gs6=1661.22, b6=1975.53, cs7=2217.46, e7=2637.02, gs7=3322.44, b7=3951.07)

    def ristra(dur, notas, d=0.7, brillo=0.6, p0=-0.8, p1=0.8):   # campanitas seguidas de un lado a otro
        y = np.zeros((round((dur + d) * SR) + 1, 2))
        for i, f in enumerate(notas):
            u = i / max(1, len(notas) - 1)
            _put(y, pan(_tramo(est(campana(MI[f], d, brillo)), d, 0.004, 0.3)[:, 0], p0 + (p1 - p0) * u) * (1 - 0.25 * (i % 2)), dur * u)
        return y
    rz = lambda c: 7 * (c in Q.get("realce", ()))  # noqa: E731   compose.py baja 8 dB los efectos desde esa cue hasta el fin de su frase: aquí se compensan casi enteros
    # el resplandor barre el letrero: brillo metálico de izquierda a derecha
    d = 0.95
    t = _t(d + 0.4)
    y = np.zeros((len(t), 2))
    for i, f in enumerate((2310, 3170, 2790, 4120, 3650, 5230, 4710, 6380, 7450, 6900)):
        q = np.maximum(0, t - 0.62 * i / 9)
        y += pan((np.sin(PI2 * f * q) + 0.6 * np.sin(PI2 * f * 1.006 * q)) * cl(q / 0.05) * np.exp(-q / 0.17), -0.75 + 1.5 * i / 9)
    u = cl(t / d)
    put(y * 0.5 + 0.6 * pan(barrido(d + 0.4, 3000 * 2.6 ** u, 0.5, 131) * np.sin(np.pi * u) ** 2, -0.75 + 1.5 * u), TB.brillo, -28.5, d + 0.4, 0.04, 0.3)
    # la cola se llena de ojos
    put(ristra(0.36, ("b5", "e6", "fs6", "gs6", "b6", "cs7", "e7", "gs7")), T.pavo - 0.12, -27 + rz("pavo"))
    put("destello", T.pavo + 0.02, -32 + rz("pavo"), 0.9, 0.03, 0.4)
    pop(T.pavo - 0.08, 0.75, -27)
    # la oleada de pavesas que se apaga en el agua (fuego.js: cruzan entre protegerte − 0,2 y + 0,7)
    rg = np.random.default_rng(17)
    q = T.protegerte - 0.45
    d = max(0.3, TB.reb0 - q + 0.02)
    t = _t(d)
    y = color(d, [(900, -34), (2600, -10), (5500, 0), (10000, -2), (16000, -14)], 139, 2) * (0.3 * sm(0, 0.8 * d, t) * lento(d, 40, 138, 0.5))[:, None]
    for i in range(11):
        e = 0.10 + 0.16 * rg.random()
        k = _t(e)
        k = color(e, [(900, -34), (2400, -8), (5500, 0), (10000, -2), (16000, -14)], 140 + i, 1)[:, 0] * cl(k / 0.006) * np.exp(-k / (0.3 * e)) * lento(e, 45, 160 + i, 0.6)
        _put(y, pan(k, 1.7 * rg.random() - 0.85) * (0.5 + 0.8 * rg.random()), d * (0.05 + 0.85 * i / 11))
    put(y[:int(d * SR)], q, -27, d, 0.03, 0.05)
    pop(T.esta - 0.06, 0.9)
    pop(T.suelo - 0.08, 0.85)
    pop(T.agua - 0.08, 1.1)
    # 180: la línea recorre el borde de suelo a suelo (rotulos.js: de proteccion − 0,02 a g180 + 0,07), una nota por cada 30º, y campanada al llegar
    q, d = T.proteccion - 0.02, T.g180 + 0.07 - T.proteccion + 0.02
    x_ = np.linspace(0, 1, 400)
    kx = x_ + (cl(x_) ** 2 * (3 - 2 * x_) - x_) * 0.7
    for i in range(1, 18):
        u = i / 18
        put(clac(230 + i, 2400 + 1500 * u, 5200, 900, 0.35, 0.1), q + d * np.interp(u, kx, x_), -41 + 3 * u, p=-0.85 + 1.7 * u)
    for i, f in enumerate(("e5", "fs5", "gs5", "b5", "cs6", "e6")):
        put(campana(MI[f], 0.3, 0.4), q + d * np.interp(i / 6, kx, x_), -34 + 0.5 * i, 0.28, 0.004, 0.15, p=-0.85 + 0.28 * i)
    put(campana(MI["gs6"], 1.5) + 0.7 * campana(MI["e6"], 1.5) + 0.25 * campana(MI["b6"], 1.5), q + d, -28, 1.4, 0.004, 0.7)
    pop(T.proteccion - 0.1, 0.9)
    # ojo: aviso de trampa
    for q, f in ((-0.05, 246.94), (0.10, 233.08)):
        put(tono(0.35, f, 0.09, (1, 0.8, 0.45, 0.25)), T.ojo + q, -28, 0.32, 0.004, 0.12)
    pop(T.alias - 0.08, 1.0)
    # los alias: burbuja y nota, cada una más alta que la anterior, donde sale cada ojo
    for q, f, pp, p in (("formador", "e5", 0.85, -0.5), ("hidroshield", "gs5", 1.05, 0.0), ("acortinador", "b5", 1.3, 0.5)):
        put(campana(MI[f], 0.8, 0.35) + 0.3 * campana(MI[f] * 2, 0.8, 0.2), T[q] - 0.06, -28.5, 0.75, 0.004, 0.35, p=p)
        pop(T[q] - 0.05, pp, -30, p)
    # «es el mismo pavo»: la cola se llena otra vez, resbalan todos hasta el tubo y golpe seco, amable
    put(ristra(0.34, ("e6", "gs6", "b6", "e7")), T.es - 0.12, -30)
    d = max(0.5, T.pavo2 - T.mismo + 0.28)
    t = _t(d)
    u = e3(t / d)
    baj = tono(d, 1250 * (240 / 1250) ** u, 9, (1, 0.2, 0.05)) * np.sin(np.pi * cl(t / d)) ** 0.6 * (0.75 + 0.25 * np.sin(PI2 * 17 * t))
    put(baj, T.mismo - 0.08, -29, d, 0.04, 0.06)
    put(barrido(d, 4200 * (450 / 4200) ** u, 0.7, 161, 2) * (np.sin(np.pi * t / d) ** 1.2)[:, None], T.mismo - 0.08, -30, d, 0.05, 0.08)
    q = T.mismo - 0.08 + 0.9 * d
    put(tono(0.3, 165 + 120 * np.exp(-_t(0.3) / 0.025), 0.07, (1, 0.5, 0.3, 0.15)), q, -24, 0.3, 0.003, 0.12)
    put(metal(0.25, (392, 880, 1420, 2100, 2900), (0.05, 0.035, 0.025, 0.02, 0.015)), q, -31, 0.25, 0.003, 0.1)
    # se corta el agua: la presión cae, tose, chorrea y gotea
    d = 0.95
    t = _t(d)
    cae = barrido(d, 5200 * (230 / 5200) ** (t / d) ** 0.8, 0.8, 171, 2) * (np.exp(-t / 0.3) * np.where(t > 0.3, cl(np.sin(PI2 * 8.5 * t) * 1.7 + 0.25), 1.0))[:, None]
    put(cae, TB.corta - 0.02, -27, d, 0.02, 0.2, "agua")
    for i in range(5):
        put(tono(0.1, (620 + 700 * rg.random()) * (1 + 0.6 * cl(_t(0.1) / 0.04)), 0.018, (1, 0.1)), TB.corta + 0.36 + 0.9 * rg.random(), -40 - i, 0.1, 0.003, 0.04, p=1.2 * rg.random() - 0.6)
    # la pavesa que cruza hacia el matorral: una mecha que se acerca
    q = T.acortinador + 0.3
    d = max(0.6, TB.f2 - q)
    t = _t(d)
    put(pan(color(d, [(1200, -30), (3500, 0), (8000, 0), (14000, -14)], 181, 1)[:, 0] * lento(d, 30, 182, 0.6) * (t / d) ** 2.2, -0.35 + 0.25 * t / d), q, -31, d, 0.1, 0.05)
    # los curiosos salen corriendo
    put(_pitch(carga("pasos"), 1.35), TB.f2 + 0.4, -36, 2.0, 0.15, 0.8, p=-0.55)
    # A, B, C: la misma nota tres veces (ninguna suena a «correcta»)
    pop(T.donde - 0.06, 0.8)
    for q in (T.a, T.b, T.c):
        put(campana(MI["b5"], 0.45, 0.25), q - 0.05, -28.5, 0.42, 0.004, 0.2)
        pop(q - 0.04, 0.95, -31)
    pop(T.comenta - 0.08, 1.3, -26)
    pop(T.elite - 0.04, 0.7, -28)
    put(pan(barrido(0.42, 420 * 4 ** (_t(0.42) / 0.42), 0.7, 184) * np.sin(np.pi * _t(0.42) / 0.42) ** 1.4, -0.2), TB.gira - 0.42, -33, 0.42, 0.04, 0.04)   # la placa ÉLITE BOMBEROS vuela a su lama
    # el poste: las lamas se dan la vuelta, los números corren y se frenan, y la campanita de la caja
    lam = [(float(a), float(b)) for a, b in re.findall(r"\bd: ([\d.]+), dur: ([\d.]+)", js("gasolinera_poste.js"))]
    if not lam:
        print("sfx: no pude leer las lamas de web/gasolinera_poste.js, uso las copiadas")
        lam = [(0, 0.42), (0.1, 0.45)]
    for i, (r, d) in enumerate(lam):
        q, p = TB.gira + r, 0.3 * (2 * i - 1)
        t = _t(d)
        put(clac(188 + i, 1500, 3300, 300, 0.7, 0.4), q, -38, p=p)                                        # se suelta…
        put(pan(barrido(d, 350 + 900 * (t / d) ** 1.8, 0.8, 186 + i) * (t / d) ** 1.4 * (0.6 + 0.4 * np.sin(PI2 * np.cumsum(9 + 26 * t / d) / SR)), p), q, -35, d, 0.04, 0.02)
        for k, g in ((0, 0), (1, -10), (2, -18)):                                                         # …y da en el tope: clac, y dos rebotes
            put(clac(190 + 10 * i + k, 860 + 140 * i, 2050 + 350 * i, 150 + 25 * i, 1.7 - 0.4 * k), q + d + k * np.pi / 15, -27.5 + g, p=p)
    q0, d = TB.gira + 0.15, max(0.4, TB.clava - TB.gira - 0.15)
    for m, ex, f1, g, p in ((16, 2.5, 2300, 0, 0.15), (6, 2.1, 1500, 1.5, -0.15)):                           # unidades y decenas: cada cifra tarda más que la anterior
        for i in range(m):
            u = 1 - (1 - (i + 0.5) / m) ** (1 / ex)
            put(clac(210 + 20 * (m > 9) + i, f1 * (1 + 0.05 * (i % 3)), 2.1 * f1, 480, 0.5, 0.15 + 0.4 * u), q0 + d * u, -37.5 + g + 5 * u, p=p)
    q = q0 + d
    put(clac(209, 1050, 2400, 190, 1.5), q - 0.005, -27.5 + rz("precio"))
    caja = campana(MI["e6"], 1.5, 0.8)
    _put(caja, campana(MI["b6"], 1.5, 0.8), 0.09)
    put(caja, q, -24 + rz("precio"), 1.5, 0.003, 0.7)
    put(ristra(0.3, ("e7", "gs7", "b7", "gs7", "b7"), 0.8, 0.2, -0.6, 0.6), q + 0.14, -30 + rz("precio"))
    # mándaselo: sale volando y «tilín»
    d = 0.34
    t = _t(d)
    put(pan(barrido(d, 700 * 5.5 ** (t / d), 0.6, 201) * np.sin(np.pi * t / d) ** 1.3, 0.1 + 0.7 * t / d), T.mandaselo - 0.12, -28, d, 0.03, 0.1)
    put(campana(MI["b5"], 0.4, 0.2), T.mandaselo + 0.10, -29, 0.4, 0.004, 0.2, p=0.2)
    put(campana(MI["e6"], 0.7, 0.2), T.mandaselo + 0.18, -27, 0.7, 0.004, 0.35, p=0.35)
    pop(T.mandaselo - 0.06, 0.85, -29)
    # contigo: el móvil salta de TÚ a TU COMPAÑERO (rotulos.js: sale en contigo − 0,1, tarda 0,62 s y vuelve a salir a los 0,85 s)
    pop(T.contigo - 0.28, 1.1, -31)
    for i in range(2):
        q, d = T.contigo - 0.1 + 0.85 * i, 0.5
        if q + 0.62 < END - 0.1:
            put(pan(barrido(d, 600 * 3 ** (_t(d) / d), 0.6, 205 + i) * np.sin(np.pi * _t(d) / d) ** 1.3, -0.15 + 0.4 * _t(d) / d), q + 0.06, -33, d, 0.04, 0.06)
            put(campana(MI["gs6"], 0.5, 0.2), q + 0.6, -31, 0.5, 0.004, 0.25, p=0.25)
    # el aire del dron: sube y se aclara con la velocidad de la cámara, así que cuadra con cualquier retoque de la toma
    vel = np.linalg.norm(np.gradient(P, 1 / 200, axis=0), axis=1)
    vel = np.convolve(np.pad(vel, 20, "edge"), np.hanning(41) / 20, "same")[20:-20]
    pista["golpes"] += barrido(L, al(250 * 2 ** cl(vel / 5.5, 0, 2.6)), 0.75, 151, 2) * al(dB(-38) * cl(vel / 8, 0, 1.7) ** 1.6)[:, None] * corte * hueco

    # ------------------------------------------------------------ mezcla: los fuegos, el agua y la cinta se apartan cuando habla la voz; entre 300 y 4000 Hz, más, y ahí también los golpes
    sp = np.zeros(N2 // 480 + 2)
    for wd in WORDS:
        sp[int(max(0, wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.interp(ts * 100, np.arange(len(sp)), np.convolve(sp, np.ones(14) / 14, "same")) * (0.3 + 0.7 * sm(0.15, 0.6, ts))
    f = np.fft.rfftfreq(N2, 1 / SR)
    H = (sm(240, 420, f) * (1 - sm(3400, 5200, f)))[:, None]
    y = np.zeros((N2, 2))
    for k, x in pista.items():
        fuera, dentro = (0, 0.28) if k == "golpes" else (0.5, 0.65)                                       # cuánto baja con la voz fuera y dentro de esa banda
        m = np.fft.irfft(np.fft.rfft(x, axis=0) * H, N2, axis=0)
        pista[k] = x = (x - m) * (1 - fuera * sp)[:, None] + m * (1 - dentro * sp)[:, None]
        y += x
    y *= (dB(-1.9) * cl(ts / 0.004) * (1 - sm(END - 0.32, END - 0.01, ts)))[:, None]

    # techo a −8 dBTP: limitador con anticipación (baja solo el golpe que se pasa) que mira el pico REAL de cada milisegundo (×4 por FFT)
    def picos(x):
        r = 0
        for c in x.T:
            Z = np.zeros(2 * len(c) + 1, complex)
            Z[:len(c) // 2 + 1] = np.fft.rfft(c)
            r = np.maximum(r, np.maximum.reduceat(np.abs(np.fft.irfft(Z, 4 * len(c))), np.arange(0, 4 * len(c), 192)) * 4)
        return r
    pk = picos(y)
    g = np.minimum(1, dB(-8.15) / np.maximum(pk, 1e-9))
    g = np.min(np.stack([np.roll(g, j) for j in range(-9, 10)]), 0)
    g = np.convolve(np.pad(g, 30, "edge"), np.hanning(17) / np.hanning(17).sum(), "same")[30:-30]
    y *= np.interp(ts * 1000, np.arange(len(g)) + 0.5, g)[:, None]
    tp = picos(y).max()
    y *= min(1, dB(-8.0) / tp)
    print(f"sfx: pico real {20 * np.log10(min(tp, dB(-8.0))):.1f} dBTP (antes de limitar {20 * np.log10(pk.max()):.1f}); limitador, como mucho {20 * np.log10(g.min()):.1f} dB en t = {g.argmin() / 1000:.2f} s, y {int((g < dB(-1)).sum())} ms por debajo de −1 dB")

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
