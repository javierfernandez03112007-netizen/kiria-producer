# Efectos de «Le cortan el agua» (el PTT de la emisora; ficha de Adrián del jueves 31, vídeo 1).
# compose.py ejecuta este archivo con sus funciones (_put, _tramo, _onset, _pitch, _t, sfx, realce, Q, END, WORDS, LINES, AUDIO, PROJ, REPO) y llama a
# sfx_track(path): escribe el WAV entero (estéreo, 48 kHz, END + 1 s). NINGÚN segundo a mano: con node se EJECUTAN web/estado.js, web/camara.js y web/sitios.js
# (los mismos que pintan la escena): TB, curvas (S.chorro, S.muere, S.fuego, S.vapor, S.palanca, S.sube, S.lona) y dónde está el dron. Sin node se leen las fórmulas de TB
# y las claves de la cámara del texto de esos archivos, y las curvas salen de la copia de aquí (que, con node, se comprueba contra las de verdad: si difieren, avisa).
# Sintetizado todo lo que manda. De archivo, por debajo (assets/sfx de otros vídeos de este repositorio): fuego, brasas, agua, vapor y cristales.
# EL AGUA es la protagonista: ruge en el primer fotograma, se muere con «cortan» (baja de tono, tose, gorgotea y gotea) y revienta con «¡Y vuelve!».
# TODO LO TONAL va afinado con el SUBTONO: 88,5 Hz (un subtono CTCSS de verdad) es la nota de casa, y encima, fa mayor: la voz son cuatro notas, «A-HO-RA NO» = do-fa-la-DO.
# Cuando el NO se pierde, la orden llega coja (do-fa-la y un «ding» agrio); entera, el «ding» bueno la cierra; la pregunta la deja colgada; y los 75 € la resuelven en fa.
# Niveles: cada suceso se pide en LUFS momentáneos (put) y se mezcla en seis pistas. Con la voz (se mide su mp3) todas se apartan, sobre todo entre 300 y 4000 Hz, y una guardia
# final mide voz y efectos cada 10 ms. compose.py baja 8 dB los efectos en los tramos de «realce»: aquí se devuelve lo justo.
# Lo que suena seguido es periódico con la duración del vídeo: el último fotograma enlaza con el primero.
# Para mirar sin oído: PISTAS=<carpeta> escribe cada pista suelta y sucesos.json (nombre, instante, nivel, pista). SIN_NODE=1 prueba el camino sin node.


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
    PISTAS = ("agua", "fuego", "aire", "radio", "tono", "golpes")
    pista = {k: np.zeros((N2, 2)) for k in PISTAS}
    eco = {k: np.zeros((N2, 2)) for k in ("golpes", "valle")}    # lo que rebota: «golpes», en la avenida (corto); «valle», en el cerro del repetidor (largo)
    suc = []                             # los sucesos con nombre: [nombre, instante, LUFS, pista]
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    dB = lambda x: 10 ** (np.asarray(x, float) / 20)  # noqa: E731

    # ------------------------------------------------------------ los tiempos: se ejecutan estado.js, camara.js y sitios.js con node (a 200 Hz)
    class N(dict):
        __getattr__ = dict.__getitem__

    def nn(w):
        return "".join(ch for ch in unicodedata.normalize("NFD", w.lower().replace("ñ", "\0")) if unicodedata.category(ch) != "Mn" and (ch.isalnum() or ch == "\0"))

    def wt(line, word, k=1):              # palabra k-ésima de una frase, −0,03 s como la escena
        hits = [w for w in WORDS if w["line"] == line and nn(w["w"]) == nn(word)]
        return hits[k - 1]["start"] - 0.03 if len(hits) >= k else None

    T = N({k: wt(v[2], v[0], v[1]) for k, v in Q["cues"].items()})
    falta = [k for k, v in T.items() if v is None]
    for k in falta:
        T[k] = min((w["start"] for w in WORDS if w["line"] == Q["cues"][k][2]), default=END) - 0.03
    if falta:
        print(f"sfx: cues sin palabra en tiempos.json (suenan al empezar su frase): {falta}")
    T["end"] = END
    fin = lambda i: LINES[i - 1]["end"]  # noqa: E731      donde acaba la voz de la frase i
    nk = int(L * 200) + 2
    tk = np.arange(nk) / 200
    pr = lambda t, t0, d: cl((np.asarray(t, float) - t0) / d)  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def bk(x, c):
        x = cl(x)
        return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
    JS = """
      import { readFileSync } from 'fs'; const W = process.argv[1], lee = f => JSON.parse(readFileSync(W + '/../' + f, 'utf8'));
      const E = await import('file://' + W + '/estado.js'), C = await import('file://' + W + '/camara.js'), Z = await import('file://' + W + '/sitios.js');
      const T = E.tiemposDe(lee('tiempos.json'), lee('video.json')), S = E.makeEstado(T), V = (x, y, z) => ({ x, y, z }), K = C.keysCamara(T, S.TB, S, V), n = +process.argv[2];
      const c = ['chorro', 'muere', 'fuego', 'vapor', 'palanca', 'sube', 'lona'], r = { TB: S.TB, cam: [], mira: [], Z: { CESTA: Z.CESTA, MONITOR: Z.MONITOR, BLANCO: Z.BLANCO, RADIO: Z.RADIO, OPERADOR: Z.OPERADOR, PALANCA: Z.PALANCA, NOCAE: Z.NOCAE, REPE: Z.REPE, OTRO: Z.OTRO, LONA: Z.LONA, BOMBA: Z.BOMBA } };
      for (const k of c) r[k] = [];
      for (let i = 0; i < n; i++) { const t = Math.min(i / 200, T.end), q = C.toma(K, t); r.cam.push(q.p); r.mira.push(q.f); for (const k of c) r[k].push(S[k](t)); }
      console.log(JSON.stringify(r));"""
    ESC = None
    nodos = [shutil.which("node")]
    try:
        import playwright
        nodos.append(os.path.join(os.path.dirname(playwright.__file__), "driver", "node"))           # el node que trae Playwright, si está
    except Exception:
        pass
    for q in filter(None, nodos if not os.environ.get("SIN_NODE") else []):
        try:
            r = subprocess.run([q, "--input-type=module", "-e", JS, os.path.join(PROJ, "web"), str(nk)], capture_output=True, text=True, check=True, timeout=90)
            ESC = json.loads(r.stdout)
            break
        except Exception as e:
            print("sfx: no pude ejecutar la escena con", q, (getattr(e, "stderr", "") or str(e))[-300:])
    # la copia: las fórmulas de TB se leen del texto de estado.js; las curvas, calcadas
    js = lambda f: re.sub(r"//.*", "", open(os.path.join(PROJ, "web", f), encoding="utf-8").read())  # noqa: E731
    TB = N()
    trozos, prof_, ini = [], 0, 0                                                                        # se parte por las comas de fuera: hay fórmulas con Math.max(…, …)
    cuerpo = re.search(r"const TB = \{(.*?)\};", js("estado.js"), re.S).group(1) + ","
    for i, ch in enumerate(cuerpo):
        prof_ += (ch == "(") - (ch == ")")
        if ch == "," and prof_ == 0:
            trozos.append(cuerpo[ini:i])
            ini = i + 1
    for z in trozos:
        m = re.fullmatch(r"\s*(\w+): (.+?)\s*", z, re.S)
        if m:
            TB[m.group(1)] = float(eval(m.group(2).replace("Math.max", "max").replace("Math.min", "min"), {"__builtins__": {}}, {"T": T, "max": max, "min": min}))

    def kf(t, K):
        y = np.full(len(t), float(K[0][1]))
        for (a, u), (b, v) in zip(K, K[1:]):
            y = np.where(t >= a, u + (v - u) * sm(a, b, t), y)
        return np.where(t >= K[-1][0], K[-1][1], y)

    def curvas(t):
        c = N()
        c["muere"] = np.where(t < TB.atras, pr(t, TB.corta, TB.seca - TB.corta), np.where(t < TB.vuelve, pr(t, TB.baja + 0.15, 0.9), 0))
        c["chorro"] = np.where(t < TB.vuelve, 1 - sm(0, 1, c.muere), bk(pr(t, TB.vuelve, 0.55), 1.1))
        c["fuego"] = kf(t, [[TB.corta + 0.35, 0.72], [T.justo, 1.05], [T.no, 1.15], [T.preguntan, 1.1], [T.corto, 0.75], [TB.baja, 0.75], [T.perdio, 1.05], [TB.vuelve + 0.15, 1.12], [TB.vuelve + 1.5, 0.45], [T.repetidor, 0.22], [T.precio, 0.2], [T.contigo - 0.1, 0.72]])
        c["vapor"] = np.maximum(0.55 * c.chorro * (t < TB.vuelve), sm(TB.vuelve + 0.42, TB.vuelve + 0.85, t) * (1 - 0.75 * sm(T.semiduplex, T.repetidor + 1, t)))
        c["palanca"] = np.where(t < TB.llega, 0, np.where(t < TB.abre, sm(TB.baja, TB.baja + 0.35, t), 1 - sm(TB.abre, TB.abre + 0.3, t)))
        c["sube"] = pr(t, TB.abre + 0.12, max(0.15, TB.vuelve - TB.abre - 0.12))
        u, x = (np.asarray(t, float) - TB.lona) / 0.68, np.maximum(0, np.asarray(t, float) - TB.lona - 0.68)
        c["lona"] = np.where(u <= 0, 0, np.where(u < 1, 0.25 * u + 0.75 * u * u, 1 + 0.035 * np.exp(-7 * x) * np.sin(19 * x))) * (1 - sm(TB.casa, TB.casa + 0.55, t))
        return c
    te = np.minimum(tk, T.end)
    C = curvas(te)
    if ESC:
        mal = [k for k, v in ESC["TB"].items() if abs(v - TB.get(k, 1e9)) > 1e-6]
        if mal:
            print("sfx: OJO, no leo bien estas fórmulas de TB (mando las de node):", mal)
        TB.update(ESC["TB"])
        for k in C:
            if (e := np.abs(np.array(ESC[k], float) - C[k]).max()) > 1e-3:
                print(f"sfx: la copia de S.{k} ya no es la de estado.js (se aparta {e:.3f}); mando la de estado.js")
            C[k] = np.array(ESC[k], float)
        Z = N({k: N(v) for k, v in ESC["Z"].items()})
        P, MIRA = np.array(ESC["cam"], float), np.array(ESC["mira"], float)
    else:
        print("sfx: SIN NODE: leo las fórmulas de TB y las claves de la cámara del texto")
        Z = N()
        for k in ("CESTA", "MONITOR", "BLANCO", "RADIO", "OPERADOR", "PALANCA", "NOCAE", "REPE", "OTRO", "LONA", "BOMBA"):
            Z[k] = N({a: float(b) for a, b in re.findall(r"(\w+): (-?[\d.]+)", re.search(r"\b" + k + r" = \{([^}]*)\}", js("sitios.js")).group(1))})
        pq = dict(HE=(-0.05, Z.CESTA.y + 1.3, 5.75), RA=(Z.RADIO.x, Z.RADIO.y, Z.RADIO.z), OP=(Z.OPERADOR.x, 1.35, Z.OPERADOR.z), NO=(Z.NOCAE.x, 0.6, Z.NOCAE.z), TR=(Z.REPE.x, Z.REPE.y + 15, Z.REPE.z), LO=(Z.LONA.x, 13.9, -7.9))
        K = []
        for a, p, r in re.findall(r"^\s*k\(([^,\[]+), \[([^\]]+)\], [\d.]+, (\w\w|\[[^\]]+\])", js("camara.js"), re.M):
            K.append((float(eval(a, {"__builtins__": {}}, {"T": T})), [float(x) for x in p.split(",")], pq[r] if r in pq else json.loads(r)))
        K.sort(key=lambda q: q[0])
        K.append((T.end, K[0][1], K[0][2]))
        P, MIRA = (np.stack([np.interp(te, [q[0] for q in K], [q[j][i] for q in K]) for i in range(3)], 1) for j in (1, 2))

    # ------------------------------------------------------------ las curvas que mandan en el sonido (a 200 Hz)
    al = lambda y: np.interp(ts, tk, y)  # noqa: E731    de 200 Hz a audio
    DER = np.cross(MIRA - P, [0, 1, 0])                                                              # la derecha del cuadro
    DER /= np.linalg.norm(DER, axis=1)[:, None]

    def donde(q):                         # metros de la cámara a un punto fijo y a qué lado cae (−1…1)
        v = (np.asarray(q, float) if not isinstance(q, dict) else np.array([q.x, q.get("y", 1.5), q.z])) - P
        d = np.linalg.norm(v, axis=1)
        return d, cl((v * DER).sum(1) / d * 1.5, -0.85, 0.85)
    vel = np.linalg.norm(np.gradient(P, 1 / 200, axis=0), axis=1) * (tk < FIN)
    vel = np.convolve(np.pad(vel, 20, "edge"), np.hanning(41) / 20, "same")[20:-20]
    en = lambda y, t: float(np.interp(t, tk, y))  # noqa: E731
    d_mon, p_mon = donde(Z.MONITOR)                                                                  # el cañón
    d_fue, p_fue = donde((4.0, 21.0, -0.5))                                                          # el piso que arde
    d_bom, p_bom = donde((Z.BOMBA.x0, 1.5, Z.BOMBA.z))
    d_op, p_op = donde((Z.OPERADOR.x, 1.6, Z.OPERADOR.z))
    d_no, p_no = donde(Z.NOCAE)

    # ------------------------------------------------------------ ladrillos
    memo = {}

    def carga(n):                         # del proyecto; si no está copiado, de otros dos de este repositorio
        if n not in memo:
            for p in (PROJ, os.path.join(REPO, "projects", "bomberados_forestal"), os.path.join(REPO, "projects", "bomberados_alfabeto")):
                f = os.path.join(p, "assets", "sfx", n + ".mp3")
                if os.path.exists(f):
                    break
            if not os.path.exists(f):     # sin archivo: ruido parecido por debajo, y avisa
                print("sfx: falta el archivo", n)
                memo[n] = color(3.0, [(100, -12), (400, 0), (2000, -4), (8000, -14)], 1) * 0.1
                return memo[n]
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

    def capa(que, t0, lu, dur=0.3, pp=1.0, fo=0.08, corte=None, **k):   # un sonido de archivo colocado por su golpe más fuerte, no por su principio; corte = (Hz graves, Hz agudos)
        x = carga(que) if pp == 1 else _pitch(carga(que), pp)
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
    CTCSS = 88.5
    FA = 4 * CTCSS                        # 354 Hz: la nota de casa (el subtono, dos octavas más arriba)
    MOT = (0.75, 1.0, 1.26, 1.4983)       # A-HO-RA NO


    def lee(f, patron, dflt):             # lo que otros módulos escriben con números (cuándo da la letra en la lona, cada cuánto sale un anillo): se busca en su texto; si cambia de forma, avisa y vale el de aquí
        m = re.search(patron, js(f)) if os.path.exists(os.path.join(PROJ, "web", f)) else None
        if not m:
            print("sfx: no encuentro en", f, patron, "→ uso", dflt)
        return float(m.group(1)) if m else dflt
    HIT = lee("lona.js", r"const HIT = ([\d.]+)", 0.07)                                                # el 75 € da en la tela este rato después de TB.precio
    PASO = lee("voces.js", r"\bPASO = ([\d.]+)", 0.17)                                                 # cada cuánto sale un anillo de la antena
    P_VUELO = lee("voces.js", r"b = TB\.alza - [\d.]+; b < T\.y9; b \+?= (?:b < [^?]+\? )?(?:b \+ )?([\d.]+)", 0.15)                 # y cada cuánto pasa uno camino del cerro
    P_REP = lee("voces.js", r"corona\(TB\.repite \+ [\d.]+ \+ i \* ([\d.]+)", 0.17)                    # las coronas de la torre que repite
    D_GIRA = lee("voces.js", r"pr\(t, TB\.gira, ([\d.]+)\)", 0.36)                                     # lo que tarda la llave en dar la vuelta

    # ------------------------------------------------------------ 1 · EL CHORRO: un cañón a presión visto desde un dron. Cuatro bandas que se mueren a destiempo: primero el filo, luego el cuerpo, al final el ronquido
    ch, mu = C.chorro, C.muere
    lej = (4.6 / np.maximum(3.2, d_mon)) ** 0.62                                                     # de lejos, menos…
    fil = (4.6 / np.maximum(3.2, d_mon)) ** 1.15                                                     # …y sobre todo menos agudos
    # cuánto se oye según lo que se cuenta: en la frase 9 se aparta para dejar sola la pregunta, sigue bajo en la oferta y vuelve a su sitio al volver a casa
    cede = lambda m: 1 - (1 - m) * sm(T.semiduplex - 0.1, T.repetidor, tk) * (1 - sm(T.quien, T.contigo + 0.25, tk))  # noqa: E731
    calla = 1 - 0.45 * sm(T.y9 + 0.2, TB.duda1, tk) * (1 - sm(TB.casa, T.contigo, tk))
    cede_a = cede(0.62) * calla
    v = lento(L, 7, 11, 0.13) * lento(L, 1.3, 12, 0.10)
    cuerpo = bucle(color(L, [(35, -16), (70, -4), (120, 0), (240, 0), (450, -4), (800, -12), (1600, -26)], 13, junto=0.5) * v[:, None])
    medio = bucle(color(L, [(180, -26), (420, -7), (800, -1), (1500, 0), (2600, -2), (4800, -9), (9000, -22)], 14, junto=0.35) * v[:, None])
    filo = bucle(color(L, [(1800, -30), (3800, -7), (6500, 0), (10000, -2), (14000, -9), (18000, -24)], 15, junto=0.15) * lento(L, 14, 16, 0.12)[:, None])
    # la tos: cuando la presión cae, el cañón escupe a golpes (cada máquina calcula lo mismo: va con S.muere)
    tos = np.ones(len(tk))
    for u, a, w in ((0.36, 0.55, 0.045), (0.55, 0.85, 0.05), (0.72, 0.95, 0.045), (0.86, 1.0, 0.04)):
        tos *= 1 - a * np.exp(-((mu - u) / w) ** 2) * (mu > 0) * (mu < 1)
    vivo = lambda e, m: cl(ch, 0, 1.1) ** e * tos ** m  # noqa: E731
    pista["agua"] += cuerpo * al(dB(-27.0) * lej * cede_a * vivo(0.8, 1.0))[:, None]
    pista["agua"] += medio * al(dB(-28.5) * lej * cede_a * vivo(1.35, 1.2))[:, None]
    pista["agua"] += filo * al(dB(-34.0) * fil * cede_a * vivo(2.3, 1.4))[:, None]
    suc.append(["el chorro ruge (primer fotograma)", 0.0, -24.0, "agua"])

    def agoniza(q, d, lu, p, seed, n, corte=None):   # el tubo se vacía: cae de tono, tose tres veces, gorgotea
        k = int((d + 0.55) * SR)
        t = np.arange(k) / SR
        u = cl(t / d)
        x = barrido(k / SR + 1e-6, 1500 * (130 / 1500) ** (u ** 0.75), 0.55, seed)[:k] * np.sin(np.pi * cl(u * 0.98 + 0.02) ** 0.55) ** 1.1 * 0.8
        fs = 520 * (88.5 / 520) ** (u ** 0.8)                                                        # la columna de agua dentro del tubo: una nota que se desinfla
        x += 0.42 * (np.sin(PI2 * np.cumsum(fs) / SR) + 0.5 * np.sin(PI2 * np.cumsum(2.01 * fs) / SR) + 0.25 * np.sin(PI2 * np.cumsum(3.02 * fs) / SR)) * np.sin(np.pi * u ** 0.7) ** 1.2 * lento(k / SR + 1e-6, 16, seed + 1, 0.45)[:k]
        x = est(x)
        rg = np.random.default_rng(seed + 2)
        for a, w, g in ((0.45, 0.075, 0.9), (0.63, 0.085, 1.15), (0.80, 0.07, 0.95), (0.95, 0.05, 0.6)):   # escupitajos
            z = _t(w * 2.2)
            e = cl(z / 0.006) * np.exp(-z / (0.45 * w))
            _put(x, est((color(len(z) / SR + 1e-6, [(120, -8), (300, 0), (700, -1), (1600, -5), (4000, -14)], seed + int(100 * a), 1)[:len(z), 0] + 1.2 * np.sin(PI2 * np.cumsum(180 + 160 * np.exp(-z / 0.02)) / SR)) * e) * g, a * d)
        i, q_ = 0, 0.38 * d
        while q_ < d + 0.42:                                                                         # glu-glu: burbujas que suben por el tubo, cada vez más graves y más sueltas
            f = rg.uniform(230, 520) * (1 - 0.3 * q_ / (d + 0.4))
            z = _t(0.11)
            _put(x, pan(np.sin(PI2 * np.cumsum(f * (1 + 0.9 * cl(z / 0.05))) / SR) * np.exp(-z / 0.026) * cl(z / 0.003), rg.uniform(-0.25, 0.25)), q_, rg.uniform(0.7, 1.5) * (1 - 0.45 * q_ / (d + 0.42)))
            q_ += rg.uniform(0.032, 0.075) * (1 + 1.2 * q_ / d)
        if corte:
            x = filtra(x, *corte)
        put(x, q, lu, None, 0.03, 0.12, "agua", p=p, n=n, e=0.2)

    def gota(q, lu, seed, p, f=None, n=None):
        rg = np.random.default_rng(seed)
        f, z = f or rg.uniform(700, 1500), _t(0.16)
        put(np.sin(PI2 * np.cumsum(f * (1 + 1.1 * (z / 0.05) * np.exp(-z / 0.03))) / SR) * np.exp(-z / 0.024) * cl(z / 0.0015) + 0.12 * chas(0.16, 0.001, seed), q, lu, None, 0.001, 0.04, p=p, n=n, e=0.6)
    d = TB.seca - TB.corta
    # el golpe de ariete: la llave de abajo se cierra y todo el tubo pega un tirón
    put(denso(bom(0.6, 165, 92, 0.09, 2.6) + 0.45 * modos(0.6, [(212, 1, 0.09), (331, 0.8, 0.07), (540, 0.5, 0.05), (1130, 0.3, 0.02)], 21)), TB.corta - 0.01, -21.5, 0.6, 0.001, 0.25, p=en(p_mon, TB.corta), n="el tubo pega un tirón: se corta", en=TB.corta, e=0.3)
    agoniza(TB.corta + 0.04, d - 0.04, -20.0, en(p_mon, TB.corta), 31, "EL CHORRO SE MUERE: tose y gorgotea")
    q, i = TB.seca + 0.04, 0                                                                         # goteo: cada vez más despacio, y se calla en cuanto el dron se tira
    while q < T.preguntan:
        gota(q, -29.5 - 0.8 * i, 40 + i, en(p_mon, q) + (-1) ** i * 0.15, n="gotea el cañón" if i == 0 else None)
        q += 0.13 + 0.055 * i
        i += 1
    # el agua que ya iba por el aire cae a la calle, veinte metros más abajo
    q = TB.corta + 0.35 * d
    put(color(1.1, [(250, -20), (700, -5), (1600, 0), (3500, -3), (8000, -12)], 48) * (np.sin(np.pi * cl(_t(1.1) / 1.1) ** 0.6) ** 1.5 * lento(1.1, 17, 49, 0.5))[:, None], q, -30.5, 1.1, 0.1, 0.4, "agua", n="la parábola se cae a la calle", e=0.3)
    # segunda muerte (la de «cinco segundos antes»): lejos, oída desde abajo
    agoniza(TB.baja + 0.17, 0.88, -27.5, en(p_mon, TB.baja + 0.4) * 0.6, 51, "arriba, el chorro se muere otra vez (lejos)", (None, 2600))

    # ---- LA VUELTA: tos de aire, golpe grave y rugido, con el siseo del vapor detrás. El golpe sonoro del vídeo
    q = TB.vuelve
    pm = en(p_mon, q)
    d = max(0.15, q - TB.abre - 0.12)                                                                # la ola que sube por la manguera de la escala: S.sube
    k0 = min(0.12, 0.6 * (q - TB.abre))
    d = d + k0
    t = _t(d)
    u = t / d
    x = barrido(d, 260 * (3600 / 260) ** (u ** 1.15), 0.5, 61, 2) * (0.20 + 0.8 * u ** 1.6)[:, None]
    fs = CTCSS * 2 * 4 ** (u ** 1.1)
    x += est(0.65 * (np.sin(PI2 * np.cumsum(fs) / SR) + 0.6 * np.sin(PI2 * np.cumsum(2 * fs) / SR) + 0.35 * np.sin(PI2 * np.cumsum(3 * fs) / SR)) * (0.25 + 0.75 * u))
    x *= (0.75 + 0.25 * np.sin(PI2 * np.cumsum(22 + 46 * u) / SR))[:, None]
    put(x, q - d, -21.0, d, 0.02, 0.006, "agua", n="la ola sube por la manguera", en=TB.abre + 0.12)
    # tos: dos escupitajos de aire en las dos últimas décimas y uno después
    for i, (r, lu) in enumerate(((-0.075, -24.0), (0.0, -21.5), (0.085, -23.0))):
        z = _t(0.2)
        put(color(0.2, [(90, -10), (190, 0), (500, -1), (1200, -3), (4000, -7), (10000, -14)], 62 + i, junto=0.6) * (cl(z / 0.004) * np.exp(-z / (0.02 + 0.008 * i)))[:, None] + est(bom(0.2, 210, 110, 0.03)) * 0.8, q + r, lu, 0.2, 0.001, 0.05, p=pm * 0.5, n="tose aire" if i == 0 else None)
    d = 1.9
    t = _t(d)
    k = 0.115                                                                                        # la columna llega a la boca un suspiro después de la tos
    x = est(1.25 * bom(d, 250, 88.5, 0.24, 3.4, 0.05) + 0.85 * bom(d, 178, 118, 0.19, 3.0, 0.09) + 0.6 * bom(d, 360, 177, 0.13, 2.5, 0.03))   # armónicos de 90–200 Hz (y más): en el móvil se nota
    x += color(d, [(50, -10), (90, 0), (190, 0), (330, -4), (700, -14), (1500, -30)], 65, junto=0.6) * (cl(t / 0.012) * np.exp(-t / 0.33) * lento(d, 10, 66, 0.3))[:, None] * 0.75
    x += color(d, [(300, -18), (700, -3), (1500, 0), (3200, 0), (6500, -4), (12000, -11)], 67, junto=0.25) * (cl(t / 0.004) * (0.75 * np.exp(-t / 0.07) + 0.34 * np.exp(-t / 0.4)))[:, None] * 0.8
    x += pan(barrido(d, 700 * (6200 / 700) ** (1 - (1 - cl(t / 0.3)) ** 2), 1.0, 68), pm * 0.6) * (cl(t / 0.01) * np.exp(-np.maximum(0, t - 0.16) / 0.42))[:, None] * 0.55
    x += est(chas(d, 0.004, 69, 1)) * 0.6
    put(hazsitio(np.tanh(x * 0.9), 3), q + k - 0.004, -13.0, d, 0.0005, 0.8, n="¡VUELVE EL AGUA!: revienta el chorro", en=q + k, e=0.35)
    _put(eco["valle"], x * 0.05, q + k)
    k = np.where(tk < q + 0.1, 0, np.exp(-np.maximum(0, tk - fin(6) - 0.25) / 0.6)) * (0.6 * cl((tk - q - 0.1) / 0.25) + 0.6 * sm(fin(6) - 0.08, fin(6) + 0.06, tk))     # el rugido recién nacido va crecido hasta que el dron se da la vuelta (y llena el hueco entre frases)
    pista["agua"] += (cuerpo * dB(-28) + medio * dB(-31) + filo * dB(-35)) * al(k * lej)[:, None]
    # el vapor
    d = 2.2
    t = _t(d)
    put(color(d, [(400, -28), (1200, -11), (2600, -3), (4800, 0), (8000, -1), (12000, -5), (17000, -16)], 71, junto=0.15) * (cl(t / 0.14) ** 1.4 * np.exp(-np.maximum(0, t - 0.25) / 0.62) * lento(d, 9, 72, 0.25))[:, None], q + 0.17, -22.0, d, 0.01, 0.7, "agua", n="el agua toca el fuego: vapor")
    kv = np.where(tk < q, 0.35 * C.vapor, C.vapor) ** 1.25 * (18 / np.maximum(8, d_fue)) ** 0.6 * cede_a
    x = bucle(color(L, [(700, -30), (1600, -13), (3400, -4), (6000, 0), (9500, -1), (13000, -6), (17000, -18)], 73) * lento(L, 2.2, 74, 0.32)[:, None] + granos(carga("vapor"), L, 75) * 0.45)
    pista["agua"] += x * al(kv * dB(-34.5))[:, None]
    ks = np.where(tk < q, 0, sm(q + 0.2, q + 0.4, tk) * np.exp(-np.maximum(0, tk - q - 0.6) / 0.6))
    pista["agua"] += np.tanh(chasca(L, 260, 76, (1800, 9000), (0.0006, 0.005), 0.9, 0.35, 1.6, k=np.interp(ts, tk, ks)) / 5) * al(ks ** 0.5 * dB(-14.5))[:, None] * 0.5   # brasas que se ahogan

    # ------------------------------------------------------------ 2 · EL FUEGO: el piso que arde, según S.fuego y lo lejos que está el dron
    f_ = C.fuego
    f0 = 0.72
    fu = f_ / f0
    dl = (19.0 / np.maximum(9, d_fue)) ** 0.7 * np.where(cede(0.0) < 0.999, np.maximum(cede(0.42), 0.42), 1) * calla ** 0.5
    dl = dl * (1 + 1.5 * sm(T.este, T.boton, tk) * (1 - sm(T.dure, T.transmision2, tk)))   # de cara al fuego, las llamas llenan el cuadro: rugen
    ka, kc = al(fu ** 1.15 * dl), al(cl(fu, 0, 1.7) ** 1.7 * dl)
    x = color(L, [(25, -24), (55, -5), (95, 0), (190, 0), (320, -4), (520, -12), (950, -34)], 81, junto=0.5) * (lento(L, 1.1, 82, 0.30) * 0.66)[:, None]                                           # el tiro de la fachada: ronco, ondea
    x += np.tanh(granos(_pitch(carga("fuego"), 0.78), L, 89) / 2.5) * 0.75
    pista["fuego"] += pan(bucle(x).mean(1), al(p_fue) * 0.7) * (ka * dB(-31.0))[:, None] + bucle(x) * (ka * dB(-35.0))[:, None]
    x = color(L, [(120, -34), (260, -6), (500, 0), (950, -4), (1700, -11), (3200, -23), (6500, -38)], 83, junto=0.25) * (lento(L, 6.5, 84, 0.45) * 0.42)[:, None]                                  # las lenguas: aletean
    x += color(L, [(1500, -40), (3500, -8), (7000, 0), (11000, -5), (16000, -20)], 85) * (lento(L, 9, 86, 0.5) * 0.07)[:, None]
    x += chasca(L, 34, 87, (1400, 8000)) * 0.26 + chasca(L, 3.2, 88, (420, 1900), (0.003, 0.012), 0.8, 0.75) * 0.20 + granos(carga("brasas"), L, 90) * 0.16                                       # y crepita
    pista["fuego"] += np.tanh(bucle(x) / 3) * 3 * (kc * dB(-30.5))[:, None]
    suc.append(["el fuego ruge (primer fotograma)", 0.0, -27.0, "fuego"])
    # sin agua, sale a por la cesta: llamarada en «justo», otra con el grito y otra cuando el dron vuelve a subir
    fogonazo(T.justo - 0.08, -21.0, 101, 1.6, 0.16, 0.6, 0.5, 0.7, p=en(p_fue, T.justo) * 0.7, n="sin agua, las llamas crecen", e=0.2)
    fogonazo(TB.grita + 0.10, -19.0, 111, 1.5, 0.11, 0.7, 0.6, 0.8, p=en(p_fue, T.no) * 0.6, n="las llamas van a por él", e=0.25)
    fogonazo(T.perdio, -26.0, 121, 1.5, 0.2, 0.5, 0.45, 0.6, p=en(p_fue, T.perdio) * 0.6, n="arriba, el fuego sigue")

    def cristal(q, lu, seed, n, p):       # una luna que salta: crujido, estallido y trozos que caen por la fachada
        rg = np.random.default_rng(seed)
        x = est(0.7 * chas(1.1, 0.005, seed, 1) + 0.5 * modos(1.1, [(2150, 1, 0.03), (3420, 0.9, 0.028), (5130, 0.7, 0.02), (7700, 0.5, 0.014)], seed))
        for i in range(24):
            u = rg.random() ** 1.5
            f = 2400 * 3 ** rg.random()
            _put(x, pan(modos(0.16, [(f, 1, 0.022), (f * 1.52, 0.6, 0.015), (f * 2.31, 0.4, 0.008)], i) + 0.2 * chas(0.16, 0.001, i), rg.uniform(-0.6, 0.6)), 0.02 + 0.8 * u, (0.55 - 0.3 * u) * (0.4 + 0.6 * rg.random()))
        put(filtra(x, 1500), q, lu, 1.1, 0.0005, 0.3, p=None, n=n, e=0.45)
    capa("cristales", fin(1) + 0.10, -27, 0.8, 1.0, 0.3, (1800, None), p=en(p_fue, fin(1)) * 0.5, n="salta una luna de la fachada", e=0.4)
    cristal(T.justo + 0.10, -31, 131, "cruje el vidrio", 0)

    # ------------------------------------------------------------ 3 · «5 SEGUNDOS ANTES»: rebobinado cortísimo (cinta y aire al revés) que se para en seco en TB.atras
    d = 0.35
    t = _t(d)
    u = t / d
    x = barrido(d, 700 * (4600 / 700) ** (np.sin(np.pi * u ** 1.3) ** 0.8), 0.4, 141, 2) * (0.35 + 0.65 * np.abs(np.sin(PI2 * np.cumsum(16 + 26 * u) / SR)))[:, None]
    fs = 420 * (1 + 2.6 * np.sin(np.pi * u ** 1.2)) * (1 + 0.16 * np.sign(np.sin(PI2 * 31 * t)) + 0.10 * np.sin(PI2 * 53 * t))      # el parloteo de la cinta
    x += est(np.tanh(1.6 * np.sin(PI2 * np.cumsum(fs) / SR)) * 0.5 * (0.5 + 0.5 * np.sin(PI2 * 24 * t)))
    x += color(d, [(300, -12), (900, 0), (3000, -3), (9000, -10)], 142) * (np.exp((t - d) / 0.07) * 1.3)[:, None]                       # el golpe al revés
    q = TB.atras - d
    put(pan(x.mean(1), np.linspace(0.7, -0.6, len(x))) * 0.7 + x * 0.4, q, -21.0, d, 0.03, 0.004, n="REBOBINA: 5 segundos antes", en=q)
    put(modos(0.12, [(620, 1, 0.010), (1480, 0.8, 0.006), (3100, 0.5, 0.003)], 143) + 0.5 * chas(0.12, 0.001, 143) + 0.6 * bom(0.12, 190, 110, 0.03), TB.atras, -24, 0.12, 0.0005, 0.03, n="la cinta se para", e=0.2)

    # ------------------------------------------------------------ 4 · LA EMISORA
    def tubo(x):                          # por un altavoz de emisora: 450–3000 Hz, apretado
        return np.tanh(2.2 * filtra(filtra(x, 520, 2700), 520, 2700) / (np.abs(x).max() + 1e-9) * 1.6)

    def canal(d, seed, k=1.0):            # ruidito de canal abierto: siseo estrecho que respira, con crujidos
        x = color(d, [(300, -20), (700, -4), (1500, 0), (2600, -2), (4000, -20)], seed, 1)[:, 0] * lento(d, 22, seed + 1, 0.45)
        return tubo(0.6 * x + 0.5 * k * chasca(d, 24, seed + 2, (800, 2600), (0.0006, 0.003), 0.1, 0.4).mean(1))
    pito = lambda d, f: np.sin(PI2 * f * _t(d)) * cl(_t(d) / 0.004) * cl((d - _t(d)) / 0.006)  # noqa: E731
    cola = lambda seed, d=0.17: tubo(color(d, [(400, -8), (1500, 0), (3000, -3)], seed, 1)[:, 0] * (1 - 0.35 * sm(0, d * 0.7, _t(d))) * cl((d - _t(d)) / 0.012))  # noqa: E731     el «kssht» al cerrarse el canal

    def clic(baja, seed):                 # EL BOTÓN: goma que cede, cúpula metálica que salta y tope. Al soltar, más agudo y más flojo
        d = 0.09
        x = 0.8 * modos(d, [(1750, 1, 0.0035), (3150, 0.8, 0.0022), (5300, 0.5, 0.0014)] if baja else [(2350, 1, 0.003), (4100, 0.8, 0.002), (6700, 0.5, 0.0012)], seed, 0.0002) + 0.5 * chas(d, 0.0007, seed, 1)
        y = np.zeros(int(0.16 * SR))
        _put(y, x, 0.018, 1.0)
        _put(y, modos(d, [(410 if baja else 560, 1, 0.011), (930, 0.7, 0.007), (1900, 0.3, 0.003)], seed + 1, 0.0006), 0.018, 0.75)       # el cuerpo de la emisora
        _put(y, bom(d, 230, 150, 0.014, 1.5), 0.019, 0.5 if baja else 0.2)                                                           # el dedo
        _put(y, color(0.02, [(400, -10), (1200, 0), (4000, -8)], seed + 2, 1)[:, 0] * np.sin(np.pi * _t(0.02) / 0.02) ** 2, 0.0, 0.05)      # el roce del guante
        return np.tanh(1.8 * y / np.abs(y).max())              # apretado: se oye cerca sin gastar pico

    def concede(q, lu, p, n):             # pitido de «ya puedes hablar» (dos notas de la casa: do-fa)
        put(tubo(np.concatenate([pito(0.036, 3 * FA), pito(0.055, 4 * FA)])), q, lu, None, 0.002, 0.004, p=p, n=n, e=0.15)
    p_ra = 0.05
    # frase 2: el de la bomba pregunta; él contesta (el sonido no delata si pulsó tarde o soltó pronto); y abajo llega «¡Ahora!»
    a, b = TB.pregunta, T.grita2 - 0.02
    put(clic(True, 151), a - 0.09, -27, None, 0.0005, 0.03, "radio", p=en(p_op, a) * 0.6)
    put(canal(b - a, 152), a - 0.03, -29.5, b - a, 0.004, 0.01, "radio", p=en(p_op, a) * 0.5, n="emisora: «¿Corto el agua?»")
    put(cola(155, 0.12), b - 0.02, -27.5, None, 0.001, 0.02, "radio", p=en(p_op, b) * 0.5, n="emisora: corto")
    a, b = T.ahora2 - 0.05, fin(2) + 0.06
    put(canal(b - a, 161, 1.6), a, -28.0, b - a, 0.003, 0.01, "radio", p=en(p_op, a) * 0.5, n="emisora: «¡Ahora!»")
    put(cola(165), b - 0.01, -25.0, None, 0.001, 0.02, p=en(p_op, b) * 0.5, n="emisora: cola de ruido")
    # frase 3: el botón se enciende y sale la placa
    put(campana(8 * FA, 0.7, 0.4, 0.25) + 0.5 * campana(12 * FA, 0.7, 0.2, 0.2), TB.boton, -29.5, 0.7, 0.003, 0.3, "radio", p=-0.05, n="el botón se enciende", e=0.3)
    put(marimba(2 * FA, 0.5, 0.12) + 0.5 * marimba(3 * FA, 0.5, 0.1), TB.ptt, -26.5, 0.5, 0.001, 0.2, p=0.05, n="placa PTT", e=0.3)
    # EL GESTO DEL VÍDEO: el clic
    put(clic(True, 171), TB.pulsa1 - 0.019, -26.0, None, 0.0004, 0.03, p=p_ra, n="CLIC: hunde el botón", en=TB.pulsa1)
    concede(TB.pulsa1 + 0.035, -25.5, p_ra, "pitido de concesión")
    d = TB.ondas - TB.pulsa1 - 0.1
    put(canal(d, 172, 0.6), TB.pulsa1 + 0.12, -33.0, d, 0.02, 0.2, "radio", p=p_ra)
    put(clic(False, 175), TB.suelta - 0.019, -28.0, None, 0.0004, 0.03, p=p_ra, n="clic: suelta el botón", en=TB.suelta)
    put(cola(176, 0.15), TB.suelta + 0.02, -25.5, None, 0.001, 0.02, p=p_ra, n="cola de ruido")
    put(clic(True, 181), TB.pulsa2 - 0.019, -25.5, None, 0.0004, 0.03, p=p_ra, n="CLIC: pulsa y no suelta", en=TB.pulsa2)
    concede(TB.pulsa2 + 0.035, -25.0, p_ra, "pitido de concesión (2)")
    d = TB.llega2 - TB.pulsa2 - 0.1                                                                  # y se queda abierto: la portadora sigue ahí hasta que la orden llega entera
    put(canal(d, 182, 0.5), TB.pulsa2 + 0.12, -33.0, d, 0.02, 0.05, "radio", p=p_ra, n="canal abierto: no suelta")

    # ------------------------------------------------------------ 5 · LAS PALABRAS: bajan con aire; el NO se desprende, cae y se estrella; «¡AHORA!» llega coja
    def ding(bueno):
        if bueno:                         # fa mayor, limpio: la orden está entera
            x = 0.8 * campana(4 * FA, 1.6, 0.6, 0.36) + 0.5 * marimba(2 * FA, 1.6, 0.3)
            _put(x, campana(4 * FA * 1.26, 1.4, 0.55, 0.34), 0.075, 0.8)
            _put(x, campana(6 * FA, 1.3, 0.5, 0.34), 0.15, 0.8)
            _put(x, campana(8 * FA, 1.2, 0.5, 0.3), 0.225, 0.6)
            return x
        x = 0.8 * campana(4 * FA * 1.26, 0.5, 0.7, 0.18) + 0.75 * campana(4 * FA * 1.335, 0.5, 0.7, 0.16)          # la y si bemol a la vez: roza, y se corta
        _put(x, 0.8 * campana(4 * FA * 1.1892, 0.4, 0.6, 0.16) + 0.5 * tono(0.4, 2 * FA * 1.1225 * 2 ** (-_t(0.4) * 0.5), 0.09), 0.10)
        return x
    d = TB.parte - TB.sale                                                                           # sale de su emisora y baja
    put(pan(soplido(d + 0.15, 1500, 420, 191, 0.7, 0.7), np.linspace(-0.3, 0.2, int((d + 0.15) * SR))), TB.sale, -24.5, None, 0.03, 0.15, "aire", n="«¡AHORA NO!» baja del cielo")
    for i in range(3):                                                                               # A-HO-RA
        put(nota(2 * FA * MOT[i], 0.6, 0.14, 0.7) + 0.25 * chapa(2 * FA * MOT[i], 0.6, 0.06, 192 + i, 0.6, 0.3), TB.sale + 0.06 + i * max(0.09, 0.30 * d), -26.0, 0.6, 0.001, 0.2, p=-0.1 + 0.1 * i, n="A-HO-RA (do-fa-la…)" if i == 0 else None, e=0.35)
    q = TB.parte                                                                                     # chasquido metálico: se suelta
    x = 0.9 * modos(0.9, [(1130, 1, 0.05), (1780, 0.9, 0.045), (2890, 0.7, 0.03), (4310, 0.6, 0.022), (6800, 0.4, 0.014), (3 * CTCSS, 0.8, 0.08)], 201) + chas(0.9, 0.0025, 202, 1) + 0.6 * bom(0.9, 210, 110, 0.05)
    _put(x, modos(0.5, [(1480, 1, 0.03), (2470, 0.8, 0.025), (5200, 0.5, 0.012)], 203) + 0.6 * chas(0.5, 0.0015, 204, 1), 0.042, 0.7)
    put(hazsitio(denso(x, 1.4), 4), q - 0.003, -19.5, 0.9, 0.0005, 0.35, p=0.1, n="el NO se desprende: chasca", en=q, e=0.4)
    d = TB.golpe - TB.parte - 0.04                                                                   # silbido de caída
    t = _t(d)
    fs = 2350 * (420 / 2350) ** (t / d) ** 1.2
    x = 0.6 * tono(d, fs * (1 + 0.012 * np.sin(PI2 * 9 * t)), 99, (1, 0.3, 0.12)) * np.exp((t - d) / 0.45)
    x += barrido(d, 3000 * (380 / 3000) ** (t / d) ** 1.2, 0.6, 205) * np.exp((t - d) / 0.3) * (0.7 + 0.3 * np.sin(PI2 * np.cumsum(7 + 9 * t / d) / SR))   # da vueltas
    put(pan(x, np.linspace(0, en(p_no, TB.golpe), len(x))), TB.parte + 0.03, -23.0, d, 0.05, 0.012, "aire", n="silbido de la caída")
    # EL ESTRELLÓN: plancha de una tonelada contra el asfalto
    q, d = TB.golpe, 1.7
    t = _t(d)
    x = est(1.2 * bom(d, 240, 88, 0.15, 3.4, 0.035) + 0.75 * bom(d, 150, 118, 0.11, 3.0, 0.06) + 0.9 * modos(d, [(147, 0.8, 0.16), (231, 1, 0.15), (352, 0.9, 0.13), (517, 0.8, 0.10), (803, 0.65, 0.08), (1240, 0.5, 0.055), (1930, 0.4, 0.04), (3050, 0.3, 0.025), (5100, 0.2, 0.014)], 211))
    x += color(d, [(80, -8), (200, 0), (500, -2), (1200, -3), (3000, -5), (7000, -9), (14000, -18)], 212, junto=0.5) * (cl(t / 0.0015) * (np.exp(-t / 0.028) + 0.16 * np.exp(-t / 0.16)))[:, None] * 1.3      # la piedra
    x += est(chas(d, 0.003, 213, 1))
    _put(x, est(0.8 * modos(0.8, [(263, 1, 0.09), (421, 0.8, 0.07), (977, 0.5, 0.04), (2210, 0.4, 0.02)], 214) + 0.6 * bom(0.8, 170, 100, 0.05) + 0.7 * chas(0.8, 0.002, 215, 1)), 0.135, 0.42)                    # rebota una vez
    put(hazsitio(np.tanh(x * 0.8), 2), q - 0.003, -12.0, d, 0.0004, 0.6, p=None, n="EL NO SE ESTRELLA en el asfalto", en=q, e=0.5)
    rg = np.random.default_rng(22)
    x = np.zeros((int(1.5 * SR), 2))
    for i in range(30):                                                                              # trozos: saltan, ruedan y se paran
        u = rg.random() ** 1.6
        f = 700 * 5 ** rg.random()
        g = modos(0.18, [(f, 1, 0.022), (f * 1.59, 0.7, 0.016), (f * 2.83, 0.4, 0.009)], i) + 0.5 * chas(0.18, 0.0015, 220 + i)
        lado, a, h = rg.uniform(-0.85, 0.85), 0.05 + 0.75 * u, rg.uniform(0.05, 0.13)
        for j in range(4):                                                                           # cada uno, tres o cuatro botes cada vez más juntos
            _put(x, pan(g, lado * (1 + 0.1 * j)), a, (0.7 - 0.4 * u) * 0.55 ** j)
            a += h * 0.62 ** j
    put(x, q, -21.5, 1.5, 0.002, 0.4, n="trozos que ruedan", e=0.3)
    capa("cristales", q + 0.01, -27, 0.5, 0.7, 0.2, (900, None))
    q = TB.llega                                                                                     # la orden coja entra en la emisora de abajo
    put(pan(soplido(0.22, 500, 1900, 231, 1.3), en(p_op, q) * 0.5), q - 0.20, -28, 0.22, 0.03, 0.03, "aire")
    put(ding(False), q, -21.5, 0.5, 0.001, 0.12, p=en(p_op, q) * 0.5, n="«¡AHORA!» llega: ding agrio", e=0.3)

    # la orden entera, en la frase 6: las cuatro notas, y la última pesa
    d = TB.llega2 - TB.sale2
    put(pan(soplido(d, 1700, 380, 241, 1.1, 0.8), np.linspace(-0.4, en(p_op, TB.llega2) * 0.5, int(d * SR))), TB.sale2, -23.0, None, 0.06, 0.05, "aire", n="la orden ENTERA baja")
    for i, r in enumerate(MOT):
        q = TB.sale2 + 0.06 + i * (T.no6 - TB.sale2 - 0.02) / 3                                      # el NO, con su palabra
        x = nota(2 * FA * r, 0.9, 0.18 if i < 3 else 0.26, 0.8) + 0.3 * chapa(2 * FA * r, 0.9, 0.07, 242 + i, 0.8, 0.3)
        if i == 3:
            x += 0.9 * bom(0.9, 190, 88.5, 0.08) + 0.5 * chapa(FA * r, 0.9, 0.12, 248, 1.0, 0.4)
        put(x, q, (-26, -25.5, -25, -22)[i], 0.9, 0.001, 0.3, p=-0.15 + 0.1 * i, n=("¡AHORA NO!: do-fa-la-DO", None, None, "…y esta vez el NO también llega")[i], e=0.35)
    put(ding(True), TB.llega2, -19.5, 1.6, 0.001, 0.5, p=en(p_op, TB.llega2) * 0.3, n="ding BUENO: la oye entera", e=0.4)

    # ------------------------------------------------------------ 6 · LA PALANCA y la bomba
    def hierro(d, sube, seed):            # palanca de válvula: recorre (roza y trinca) y hace tope
        t = _t(d)
        u = t / d
        f = 620 * (1.7 if sube else 0.62) ** u
        r = pulsos(30 + 55 * np.sin(np.pi * u), modos(0.06, [(740, 1, 0.006), (1720, 0.7, 0.004), (3100, 0.4, 0.003)], seed), seed, 0.35, 0.002) * np.sin(np.pi * u) ** 0.7
        y = np.zeros(int((d + 0.6) * SR))
        _put(y, r / (np.abs(r).max() + 1e-9) * 0.30 + 0.10 * np.sin(PI2 * np.cumsum(f * (1 + 0.02 * np.sin(PI2 * 27 * t))) / SR) * np.sin(np.pi * u) ** 2, 0)
        top = modos(0.6, [(196, 1, 0.055), (437, 0.95, 0.045), (905, 0.8, 0.032), (1870, 0.55, 0.018), (3300, 0.35, 0.010), (5200, 0.2, 0.006)], seed + 1) + 0.7 * chas(0.6, 0.0018, seed + 2, 1) + 0.8 * bom(0.6, 175, 95, 0.05)
        _put(y, top, d * 0.93)
        return denso(y, 1.7)
    put(hierro(0.35, False, 251), TB.baja, -19.5, None, 0.01, 0.2, p=en(p_op, TB.baja) * 0.6 + 0.1, n="LA PALANCA BAJA: corta el agua", e=0.35)
    put(filtra(color(0.7, [(60, -8), (120, 0), (260, -2), (600, -10)], 255, junto=0.5) * (np.exp(-_t(0.7) / 0.13) * cl(_t(0.7) / 0.01))[:, None], None, 900) + est(bom(0.7, 150, 92, 0.12)), TB.baja + 0.34, -23, 0.7, 0.002, 0.3, p=None, n="golpe de ariete en la manguera", e=0.3)
    d = max(0.14, min(0.28, TB.vuelve - TB.abre - 0.02))
    put(hierro(d, True, 261), TB.abre, -20.0, None, 0.008, 0.2, p=0.35, n="LA PALANCA SUBE: ¡abre!", e=0.35)
    # el motor de la autobomba: diésel al ralentí acelerado, solo se nota con el dron abajo
    rpm = 27.0 * (1 + 0.012 * np.sin(PI2 * 0.23 * ts) + 0.008 * np.sin(PI2 * 1.7 * ts))
    x = pulsos(rpm, modos(0.12, [(54, 0.9, 0.03), (81, 1, 0.026), (135, 0.9, 0.02), (216, 0.6, 0.014), (351, 0.35, 0.008), (640, 0.16, 0.004)], 271, 0.002), 271, 0.25, 0.0012)[:N2]
    x = pan(x / x.std(), al(p_bom) * 0.7) + 0.10 * color(L, [(300, -10), (800, 0), (2000, -4), (6000, -16)], 272)
    pista["aire"] += bucle(x) * al(dB(-34.0) * cl(8.0 / np.maximum(6, d_bom), 0, 1) ** 1.5 * (1 - 0.5 * C.palanca))[:, None]

    # ------------------------------------------------------------ 7 · LOS ANILLOS DE LA VOZ: pulsos afinados; al soltar se quedan quietos, se rompen como cristal y se caen; y en la frase 7 viajan al cerro
    def pulso(f, d=0.5, brillo=0.3):      # un anillo que se abre: nota redonda con ataque de aire
        t = _t(d)
        return np.sin(PI2 * f * t + 0.5 * np.sin(PI2 * 2 * f * t) * np.exp(-t / 0.05)) * np.exp(-t / (0.26 * d)) * cl(t / 0.012) + brillo * 0.5 * np.sin(PI2 * 2.0 * f * t) * np.exp(-t / (0.14 * d)) * cl(t / 0.012)
    q, i, paso = TB.ondas, 0, PASO * max(1, round(0.16 / PASO))
    for j, q_ in enumerate(np.arange(TB.pulsa1 + 0.05, TB.ondas - 0.15, 0.27)):                       # los primeros, tímidos, nada más pulsar
        put(pulso(FA * MOT[(0, 2, 1, 3)[j % 4]] * 2), q_, -31.0 - 0.5 * min(j, 5), 0.5, 0.004, 0.2, "radio", p=(-0.4, 0.4)[j % 2], n="salen las primeras ondas" if j == 0 else None, e=0.3)
    for j, q_ in enumerate(np.arange(TB.pulsa2 + 0.03, TB.sale2 - 0.1, 2.3 * PASO * max(1, round(0.16 / PASO)))):                 # y mientras dura la transmisión, no paran
        put(pulso(FA * MOT[j % 4] * 2), q_, -34.0, 0.5, 0.004, 0.2, "radio", p=(-0.5, 0.35, -0.2, 0.5)[j % 4], n="pulsado: las ondas no paran" if j == 0 else None, e=0.3)
    while q < TB.suelta - 0.06:
        put(pulso(2 * FA * MOT[i % 4]), q, -28.0 + 0.2 * min(i, 5), 0.5, 0.004, 0.2, "radio", p=(-0.5, 0.35, -0.2, 0.5)[i % 4], n="los anillos de la voz" if i == 0 else None, e=0.4)
        q += paso
        i += 1
    d = TB.tira - TB.suelta                                                                          # sin pulsar: la última nota se queda sin fuerza y baja
    t = _t(d)
    x = tono(d, 2 * FA * MOT[3] * 2 ** (-0.75 * (t / d) ** 2) * (1 + 0.012 * np.sin(PI2 * 7 * t)), 0.55 * d, (1, 0.15, 0.03))
    put(x, TB.suelta + 0.05, -29.5, d, 0.02, 0.1, "radio", p=0, n="los anillos se quedan sin fuerza", e=0.4)
    rg = np.random.default_rng(28)
    x = np.zeros((int(1.5 * SR), 2))                                                                 # cristal fino: crac, y una lluvia de esquirlas que baja de tono
    _put(x, est(0.8 * chas(0.3, 0.0025, 281, 1) + 0.7 * modos(0.3, [(3050, 1, 0.03), (4470, 0.9, 0.025), (6900, 0.7, 0.018), (9800, 0.4, 0.01)], 282)), 0)
    for i in range(46):
        u = rg.random() ** 1.15
        f = 7600 * (0.33 ** u) * rg.uniform(0.75, 1.3)
        _put(x, pan(modos(0.3, [(f, 1, 0.045), (f * 2.76, 0.35, 0.02), (f * 1.51, 0.3, 0.03)], i), rg.uniform(-0.9, 0.9)), 0.01 + 0.85 * u, (0.5 - 0.32 * u) * (0.35 + 0.65 * rg.random()))
    put(x, TB.tira, -21.5, 1.5, 0.0005, 0.5, n="LA VOZ SE ROMPE: cristal fino que cae", e=0.45)
    # frase 7: do-fa-la-DO vuela de izquierda a derecha y se aleja…
    d7 = TB.repite - TB.alza
    i, paso = 0, P_VUELO * max(1, round(0.15 / P_VUELO))
    while (q := TB.alza + paso * i) < TB.repite - 0.12:
        u = (q - TB.alza) / d7
        x = filtra(pulso(2 * FA * MOT[i % 4], 0.55), None, 7000 * 0.35 ** u)
        put(x, q, -24.5 - 6.5 * u, 0.55, 0.004, 0.25, "radio", p=-0.75 + 1.35 * u, n="la voz vuela al cerro" if i == 0 else None, e=0.3 + 0.4 * u)
        _put(eco["valle"], est(x) * (0.02 + 0.04 * u), q)
        i += 1
    d = d7 + 0.1
    put(pan(soplido(d, 500, 2100, 291, 1.2, 0.7), np.linspace(-0.6, 0.5, int(d * SR))), TB.alza, -27.5, None, 0.15, 0.25, "aire", n="aire: por encima de la ciudad")
    # …y la torre la repite, más fuerte y con eco de valle; al otro camión le llega de lejos
    for i in range(4):
        q = TB.repite + 0.02 + P_REP * i
        x = pulso(4 * FA * MOT[i], 0.8, 0.5) + 0.5 * pulso(2 * FA * MOT[i], 0.8) + 0.25 * campana(8 * FA * MOT[i], 0.8, 0.3)
        put(x, q, -22.0 - 1.0 * i, 0.8, 0.003, 0.35, p=(-0.35, 0.35, -0.2, 0.2)[i], n="EL REPETIDOR la repite" if i == 0 else None, e=0.4)
        _put(eco["valle"], est(x) * 0.10, q)
        x = filtra(pulso(2 * FA * MOT[i], 0.5), 300, 2600)
        put(x, TB.repite + 0.75 + 0.11 * i, -33, 0.5, 0.004, 0.2, "radio", p=0.55, n="y le llega al otro camión" if i == 0 else None, e=0.7)
    put(bom(1.0, 170, 88.5, 0.14, 2.2), TB.repite, -25, 1.0, 0.002, 0.4, e=0.2)

    # ------------------------------------------------------------ 8 · EL SUBTONO: 88,5 Hz, dorado, muy por debajo de la voz; la LLAVE se forma, gira y el CANDADO salta
    q = T.mientras2 - 0.02                                                                           # el candado se cierra sobre la torre: golpe de acero y cadena
    x = modos(0.7, [(205, 1, 0.07), (486, 0.9, 0.06), (1015, 0.7, 0.045), (1890, 0.5, 0.03), (3300, 0.35, 0.018)], 307) + 0.7 * chas(0.7, 0.0015, 307, 1) + 0.8 * bom(0.7, 180, 95, 0.07)
    for i in range(5):
        _put(x, modos(0.25, [(2100 + 330 * i, 1, 0.02), (3900 + 210 * i, 0.6, 0.012)], 320 + i), 0.06 + 0.045 * i, 0.14)
    put(hazsitio(denso(x, 1.2), 3), q, -23.0, 0.7, 0.0005, 0.25, n="EL CANDADO se cierra en la torre", e=0.3)
    a, b = TB.tono, T.y9 + 0.55                                                                      # dura mientras pulsa: se va con el dron
    kt_ = sm(a, a + 0.35, tk) * (1 - sm(T.y9 + 0.1, b, tk)) * (1 + 0.25 * sm(TB.llave, TB.gira, tk) + 0.35 * sm(TB.abierto, TB.abierto + 0.1, tk))
    x = np.zeros((N2, 2))
    for i, a_ in enumerate((1.0, 0.95, 0.62, 0.42, 0.22, 0.16, 0.07, 0.06)):                         # 88,5 · 177 · 265 · 354…: el móvil da de 177 para arriba y el oído pone el resto
        h = i + 1
        for lado in (-1, 1):
            x += pan(np.sin(PI2 * CTCSS * h * (1 + lado * 0.0006 * (h > 1)) * ts + h + lado) * (1 + 0.10 * np.sin(PI2 * (0.9 + 0.13 * h) * ts + h)), lado * 0.25 * (h > 1)) * a_
    x /= np.sqrt((x ** 2).mean())
    pista["tono"] += x * al(kt_ * dB(-31.0))[:, None]
    suc.append(["SUBTONO: 88,5 Hz", float(a), -29.0, "tono"])
    d = max(0.3, TB.gira - TB.llave - 0.04)                                                          # la onda se cuaja en llave: brillos sueltos que se afinan en fa y un «ting» de metal
    t = _t(d)
    x = np.zeros((int((d + 0.5) * SR), 2))
    for i, r in enumerate((4, 5.04, 6, 8, 10.08, 12)):
        f = FA * r * (1 + (0.22 if i % 2 else -0.18) * (1 - sm(0, d * 0.8, t)))
        _put(x, pan(np.sin(PI2 * np.cumsum(f) / SR + i) * (t / d) ** 1.6 * (0.7 + 0.3 * np.sin(PI2 * (9 + 2 * i) * t)), (-1) ** i * 0.5) * (0.5 / (1 + 0.25 * i)), 0)
    _put(x, est(modos(0.5, [(8 * FA, 1, 0.09), (8 * FA * 1.52, 0.6, 0.06), (8 * FA * 2.4, 0.4, 0.03)], 301) + 0.3 * chas(0.5, 0.001, 301)), d * 0.9, 0.9)
    put(x, TB.llave, -26.0, None, 0.03, 0.25, n="LA LLAVE se forma: metal", e=0.35)
    q = TB.gira                                                                                      # entra y gira: roce de guardas y dos clics
    d = max(0.2, min(D_GIRA * 0.85, TB.abierto - TB.gira - 0.1))
    x = pulsos(np.linspace(46, 26, int(d * SR)), modos(0.05, [(1320, 1, 0.005), (2480, 0.8, 0.0035), (4350, 0.5, 0.002)], 302), 302, 0.4, 0.002)
    put(x * np.sin(np.pi * _t(d)[:len(x)] / d) ** 0.6, q, -29, d, 0.01, 0.05, p=0)
    for i, (r, lu) in enumerate(((-0.03, -25.0), (0.95 * d, -24.0))):
        x = modos(0.3, [(560 + 90 * i, 1, 0.022), (1240, 0.9, 0.016), (2380, 0.7, 0.010), (4600, 0.5, 0.005), (225, 0.8, 0.03)], 303 + i) + 0.6 * chas(0.3, 0.0012, 303 + i, 1)
        put(x, q + r, lu, 0.3, 0.0004, 0.08, p=0, n=("LA LLAVE GIRA: clic…", "…clic")[i], e=0.3)
    q = TB.abierto                                                                                   # el candado salta: arco de acero y acorde que se abre (fa mayor con novena)
    x = modos(1.1, [(318, 1, 0.10), (742, 0.9, 0.08), (1330, 0.8, 0.06), (2290, 0.6, 0.04), (3870, 0.5, 0.025), (6200, 0.3, 0.012)], 305) + 0.9 * chas(1.1, 0.002, 305, 1) + 1.0 * bom(1.1, 215, 88.5, 0.09)
    _put(x, modos(0.5, [(905, 1, 0.05), (1660, 0.8, 0.04), (3100, 0.5, 0.02)], 306), 0.075, 0.45)
    put(hazsitio(denso(x, 1.5), 3), q, -18.5, 1.1, 0.0005, 0.4, n="EL CANDADO SALTA", e=0.4)
    d = 2.2
    t = _t(d)
    x = np.zeros((len(t), 2))
    for i, r in enumerate((0.5, 1, 1.4983, 2, 2.52, 3, 4.49, 6)):
        z = _t(d - 0.045 * i)
        g = sum(np.sin(PI2 * FA * r * h * z + h) / h ** 1.8 for h in range(1, 5)) * cl(z / 0.03) * np.exp(-z / (0.8 - 0.05 * i))
        _put(x, pan(g, (-1) ** i * 0.09 * i), 0.045 * i, (0.7, 0.7, 0.6, 0.55, 0.5, 0.42, 0.26, 0.2)[i])
    put(x, q + 0.05, -23.0, d, 0.004, 0.8, "tono", n="el acorde se abre", e=0.3)

    # ------------------------------------------------------------ 9 · LA PREGUNTA: casi sola; dos toques (uno por bocadillo) y una nota que se queda colgada
    put(marimba(2 * FA * 1.26, 0.7, 0.16) + 0.4 * campana(4 * FA * 1.26, 0.7, 0.3), TB.duda1, -25.5, 0.7, 0.001, 0.3, p=-0.4, n="¿PULSÓ TARDE?", e=0.4)
    put(marimba(2 * FA * 1.4983, 0.7, 0.16) + 0.4 * campana(4 * FA * 1.4983, 0.7, 0.3), TB.duda2, -25.5, 0.7, 0.001, 0.3, p=0.4, n="¿SOLTÓ PRONTO?", e=0.4)
    a, b = T.pronto + 0.25, T.elite + 0.15                                                           # do con su séptima: pide fa… y no llega hasta el precio
    d = b - a
    t = _t(d)
    x = sum(pan(np.sin(PI2 * FA * r * t + i) + 0.3 * np.sin(PI2 * FA * 2 * r * 1.0015 * t) + 0.12 * np.sin(PI2 * FA * 3 * r * t), (-1) ** i * 0.45) * g for i, (r, g) in enumerate(((0.75, 0.9), (1.4983, 0.8), (2.997, 0.45), (3.367, 0.30))))
    put(x * (sm(0, 0.35, t) * (1 - sm(d - 0.35, d, t)) * (1 + 0.12 * np.sin(PI2 * 4.6 * t) * sm(0.4, 1.0, t)))[:, None], a, -26.0, d, 0.02, 0.05, "tono", n="la nota colgada: espera respuesta", e=0.4)
    put(campana(4 * FA * 1.4983, 0.9, 0.45, 0.3) + 0.4 * modos(0.9, [(8 * FA * 1.4983, 1, 0.05)], 1), T.comenta, -25, 0.9, 0.002, 0.4, p=0.1, n="¡Comenta!", e=0.6)

    # ------------------------------------------------------------ 10 · LA OFERTA: la lona cae desenrollándose, latigazo, y EL PRECIO
    q = TB.lona
    k = np.flatnonzero((tk > q) & (C.lona >= 0.985))
    pico = float(tk[k[0]]) if len(k) else q + 0.5                                                     # cuándo da el tirón de abajo (S.lona hace tope, como en lona.js)
    d = float(pico - q)
    t = _t(d)
    u = t / d
    x = color(d, [(120, -14), (300, -2), (700, 0), (1600, -3), (4000, -9), (10000, -20)], 311, junto=0.3) * ((0.25 + 0.75 * u) * lento(d, 26, 312, 0.45))[:, None]
    fa = np.cumsum(13 + 24 * u) / SR % 1                                                              # las vueltas del rollo: cada vez más deprisa
    x *= (0.45 + 0.9 * np.exp(-fa * 5) * sm(0, 0.08, fa))[:, None]
    x += barrido(d, 380 * (1500 / 380) ** u, 0.6, 313, 2) * (0.5 * u)[:, None]
    put(x, q, -21.0, d, 0.03, 0.03, p=None, n="LA LONA cae desenrollándose", e=0.3)
    x = est(1.0 * bom(0.9, 180, 92, 0.09, 2.6) + 0.9 * chas(0.9, 0.006, 314, 1)) + color(0.9, [(150, -6), (400, 0), (1100, -2), (3000, -4), (8000, -10)], 315, junto=0.4) * (cl(_t(0.9) / 0.001) * (np.exp(-_t(0.9) / 0.022) + 0.12 * np.exp(-_t(0.9) / 0.15)))[:, None] * 1.3
    _put(x, color(0.3, [(200, -4), (600, 0), (2000, -5), (6000, -14)], 316, junto=0.3) * (np.exp(-_t(0.3) / 0.03))[:, None], 0.11, 0.4)
    _put(x, color(0.3, [(200, -4), (600, 0), (2000, -6), (6000, -16)], 317, junto=0.3) * (np.exp(-_t(0.3) / 0.03))[:, None], 0.20, 0.2)
    put(hazsitio(np.tanh(x * 0.9), 4), pico - 0.004, -17.5, 0.9, 0.0005, 0.35, n="latigazo: la lona se tensa", en=pico, e=0.5)
    # las palabras de la lona: un toque con «todo», subiendo
    for i, (w, r) in enumerate((("elite", 1.0), ("bomberos", 1.1225), ("todo", 1.26), ("temario", 1.4983))):
        put(nota(2 * FA * r, 0.7, 0.14, 0.6), T[w] + 0.02, -27.5 + 0.4 * i, 0.7, 0.001, 0.3, p=-0.3 + 0.2 * i, n="la oferta: sube hacia el precio" if i == 0 else None, e=0.35)
    a, b = T.elite + 0.35, TB.precio + HIT + 0.05                                                     # la nota colgada vuelve por debajo de la oferta y empuja hacia el precio
    d = b - a
    t = _t(d)
    x = sum(pan((np.sin(PI2 * FA * r * t + i) + 0.35 * np.sin(PI2 * FA * 2 * r * 1.002 * t) + 0.15 * np.sin(PI2 * FA * 3 * r * t)) * sm(q0 * d, q0 * d + 0.6, t), (-1) ** i * 0.4) * g for i, (r, g, q0) in enumerate(((0.375, 0.7, 0), (0.75, 0.9, 0), (1.1225, 0.55, 0.25), (1.4983, 0.6, 0.45), (1.8877, 0.4, 0.62))))
    put(x * (sm(0, 0.3, t) * (0.45 + 0.55 * (t / d) ** 1.5) * cl((d - t) / 0.03))[:, None], a, -22.0, d, 0.02, 0.02, "tono", n="el acorde empuja hacia el precio", e=0.2)
    # EL PRECIO
    q = TB.precio + HIT
    d = 0.55
    t = _t(d)
    x = color(d, [(3000, -40), (5500, -6), (9000, 0), (14000, -4)], 330) * (np.exp((t - d) / 0.10) * cl((d - t) / 0.004))[:, None] + 0.5 * est(np.sin(PI2 * np.cumsum(66 * 2.7 ** (t / d)) / SR) * np.exp((t - d) / 0.13) * cl((d - t) / 0.006))
    put(x, q - d - 0.012, -25, d, 0.05, 0.002, n="coge aire antes del precio", en=q - d - 0.012)
    d = 2.0
    t = _t(d)
    x = est(1.1 * bom(d, 215, 88.5, 0.20, 3.0, 0.035) + 0.5 * chapa(FA, d, 0.16, 331, 0.9, 0.9) + 0.3 * chapa(2 * FA, d, 0.10, 332, 0, 0.9))
    for i, r in enumerate(MOT + (2,)):                                                                # el motivo entero, deprisa… y ahora sí: FA
        _put(x, pan(nota(FA * 2 * r, 1.4, 0.28 if i < 4 else 0.55, 1.0), -0.4 + 0.2 * i), 0.05 * i, 0.42 if i < 4 else 0.85)
    for i, (r, a, tau) in enumerate(((0.5, 0.40, 0.18), (1, 0.42, 0.2), (2, 0.55, 0.22), (2.52, 0.40, 0.2), (2.9966, 0.42, 0.2), (4, 0.56, 0.45), (5.04, 0.42, 0.5), (5.993, 0.38, 0.5), (8, 0.36, 0.6))):
        _put(x, pan(np.sin(PI2 * FA * r * t) * np.exp(-t / tau) * cl(t / 0.0015) + 0.25 * np.sin(PI2 * FA * r * 1.003 * t) * np.exp(-t / tau), (0, 0, -0.3, 0.3, 0, -0.5, 0.5, 0.2, -0.2)[i]) * a * 0.5, 0)
    x += color(d, [(2500, -40), (5000, -8), (9000, 0), (14000, -1), (19000, -10)], 333) * (np.exp(-t / 0.15) * cl(t / 0.001))[:, None] * 0.5
    rg = np.random.default_rng(75)
    for i in range(26):                                                                              # el sol en las letras
        u = (i - 7 + rg.random()) / 19
        f, k = 8 * FA * (1, 1.26, 1.4983, 2, 2.52, 2.9966)[i % 6 if i < 8 else min(5, int(6 * u))], _t(0.35)
        _put(x, pan(np.sin(PI2 * f * k) * np.exp(-k / rg.uniform(0.05, 0.12)) * cl(k / 0.002), rg.uniform(-0.95, 0.95) if i < 8 else 1.7 * u - 0.85), 0.012 * i if i < 8 else 0.25 + 0.5 * u, 0.16 * (1 - 0.4 * max(0, u)))
    put(np.tanh(x * 0.75), q, -10.0, d, 0.0005, 0.8, n="75 €: EL GOLPE QUE RESUELVE", en=q, e=0.35)
    # la lona se recoge, suave
    d = 0.8
    u = _t(d) / d
    put(color(d, [(150, -14), (400, 0), (1000, -3), (3000, -12), (8000, -24)], 341, junto=0.3) * (np.sin(np.pi * u) ** 1.2 * (0.55 + 0.45 * np.sin(PI2 * np.cumsum(20 - 9 * u) / SR)))[:, None], TB.casa + 0.1, -28.5, d, 0.05, 0.15, "aire", n="la lona se recoge")

    # ------------------------------------------------------------ 11 · «¡Mándaselo!», EL DRON y la vuelta a casa
    q = TB.casa + 0.04
    put(pan(soplido(0.5, 520, 3400, 351, 0.8, 0.65), np.linspace(-0.2, 0.75, int(0.5 * SR))), q + 0.01, -25, 0.5, 0.03, 0.12, "aire", n="¡Mándaselo!: sale volando", en=q)
    for i, r in enumerate((1.4983, 2, 2.52)):
        put(campana(4 * FA * r, 0.9, 0.6), q + 0.12 + 0.1 * i, -25.5 + i, 0.9, 0.002, 0.4, p=0.1 + 0.2 * i, n="¡Mándaselo!: tres campanitas" if i == 0 else None, e=0.5)
    # el viento en el dron: sube y se aclara con la velocidad de la cámara (picado, subida, vuelo al cerro, vuelta, vuelta a casa)
    pista["aire"] += bucle(barrido(L, al(190 * 2 ** cl(vel / 7, 0, 2.7)), 0.75, 361, 2) * lento(L, 3, 362, 0.25)[:, None]) * al(dB(-39.0) * cl(0.18 + vel / 8.5, 0, 2.4) ** 1.5)[:, None]
    lv = vel > 8
    for i in np.flatnonzero(np.diff(lv.astype(int)) == 1):
        j = i + 1 + int(np.argmin(lv[i + 1:])) if not lv[i + 1:].all() else nk
        if j - i > 40:
            k = i + int(np.argmax(vel[i:j]))
            suc.append([f"el dron vuela ({vel[k]:.0f} m/s)", float(tk[k]), float(round(-39 + 30 * np.log10(min(2.4, 0.18 + vel[k] / 8.5)), 1)), "aire"])
    # aire de altura y rumor de ciudad, siempre debajo: ningún hueco se queda en silencio de estudio. Arriba del cerro sopla más
    pista["aire"] += bucle(color(L, [(60, -20), (140, -4), (300, 0), (700, -3), (1500, -10), (3500, -20), (9000, -36)], 371, junto=0.25) * lento(L, 0.6, 372, 0.3)[:, None]) * al(dB(-41) * (1 + 0.8 * sm(T.pasa, TB.tono, tk) * (1 - sm(T.y9, TB.duda1, tk))))[:, None]
    # la última bocanada: el fuego se reaviva y enlaza con el primer fotograma
    d = FIN - T.contigo
    t = _t(d)
    put(color(d, [(60, -8), (120, 0), (260, -2), (600, -8), (1400, -20)], 381, junto=0.5) * (sm(0, 0.7 * d, t) * (1 - sm(0.8 * d, d, t)) * lento(d, 7, 382, 0.35))[:, None], T.contigo, -29, d, 0.1, 0.1, "fuego", n="el fuego se reaviva: vuelta a empezar")

    # ------------------------------------------------------------ 12 · MEZCLA
    # lo que rebota: la avenida (cuatro ecos cortos y un rastro) y el cerro, de lejos y tarde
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
    for q, a, d in ((TB.golpe, 0.75, 0.05), (TB.precio + HIT, 0.75, 0.06)):
        hueco *= 1 - a * sm(q - 2.2 * d, q - d, tk) * (1 - sm(q - 0.008, q + 0.004, tk))
    # el silencio que deja el agua: al secarse el cañón, el fuego también contiene el aliento un momento
    calma = 1 - 0.72 * sm(TB.corta + 0.25, TB.seca - 0.15, tk) * (1 - sm(max(TB.seca + 0.3, T.justo - 0.45), T.justo + 0.05, tk))
    aguanta = 1 - 0.7 * sm(TB.vuelve - 0.02, TB.vuelve + 0.1, tk) * (1 - sm(TB.vuelve + 0.5, TB.vuelve + 1.4, tk))   # y el chorro que revienta tapa las llamas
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
    cierra = lambda y, m: np.min([np.roll(np.max([np.roll(y, j) for j in range(-m, m + 1)], 0), j) for j in range(-m, m + 1)], 0)  # noqa: E731
    justo = cierra(sp, 6)                                                                            # para la guardia: cuándo hay voz de verdad
    sp = cierra(sp, 23)                                                                              # para apartarse: las pausas de menos de 0,45 s (también las que hay entre frases) no cuentan; si no, el fondo bombea
    sp = np.max([np.roll(sp, j) for j in range(-5, 8)], 0)                                            # se aparta un pelo antes y vuelve un pelo después
    libre = np.min([np.roll(1 - sp, j) for j in range(-12, 13)], 0)                                    # huecos largos de la voz
    suave = lambda y, k: np.convolve(np.pad(y, k, "edge"), np.hanning(2 * k + 1) / k, "same")[k:-k]  # noqa: E731
    cs = np.arange(len(sp)) / 100
    sp, libre = suave(sp, 7), suave(libre, 8)
    habla = np.interp(ts, cs, suave(np.max([np.roll(justo, j) for j in range(-3, 4)], 0), 4))                                                                    # la voz, sin retoques: para la guardia
    sp = sp * (0.45 + 0.55 * sm(0.12, 0.6, cs))
    k = sm(FIN - 0.6, FIN - 0.02, cs)
    sp = np.interp(ts, cs, sp * (1 - k) + sp[1] * k)                                                 # el último fotograma, igual de apartado que el primero: el nivel enlaza
    # el «realce» de compose.py (los efectos bajan 8 dB mientras la voz sube 3): a los golpes se les devuelve casi todo; a lo que suena seguido, lo justo
    rs, tm = realce(), np.arange(N2 // 48 + 2) / 1000
    env = np.minimum(1, sum((cl((tm - a) / 0.08) * cl((b - tm) / 0.08) for a, b in rs), np.zeros(len(tm))))
    quien_sube = dict(golpes=0.92, agua=0.80, fuego=0.55, aire=0.50, radio=0.70, tono=0.6)
    vuelve = {k: np.interp(ts * 1000, np.arange(len(tm)), (1 - 0.6 * env) ** -g) for k, g in quien_sube.items()}
    f = np.fft.rfftfreq(N2, 1 / SR)
    H, suelo = (sm(240, 420, f) * (1 - sm(3400, 5200, f)))[:, None], sm(16, 36, f)[:, None]             # la banda de la voz; y nada por debajo de 28 Hz, que solo gasta techo
    yf, ym = np.zeros((N2, 2)), np.zeros((N2, 2))    # fuera y dentro de la banda de la voz
    CEDE = dict(golpes=(0.0, 0.28), agua=(0.28, 0.62), fuego=(0.45, 0.74), aire=(0.35, 0.65), radio=(0.1, 0.35), tono=(0.0, 0.30))   # cuánto baja cada pista con la voz, fuera y dentro de esa banda
    for k, x in pista.items():
        fuera, dentro = CEDE[k]
        X = np.fft.rfft(x, axis=0) * suelo
        x, m = np.fft.irfft(X, N2, axis=0), np.fft.irfft(X * H, N2, axis=0)
        g = al(hueco * (calma * aguanta if k == "fuego" else 1)) if k != "golpes" else 1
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
        libra = lambda q, d, f: sm(q - 0.03, q - 0.01, tc) * (1 - sm(q + d, q + d + f, tc))  # noqa: E731   los tres golpes del vídeo tienen bula un instante
        bg, bv, bp = libra(TB.golpe, 0.10, 0.14), libra(TB.vuelve + 0.10, 0.16, 0.30), libra(TB.precio + HIT, 0.14, 0.2)      # el NO, el chorro y el precio
        ya = np.fft.irfft(np.fft.rfft(yf, axis=0) * sm(1800, 2600, f)[:, None], N2, axis=0)            # lo de arriba (agua, vapor, brillo) aparte de los graves: la cola del golpe se va siseando, no de un tijeretazo
        yf -= ya
        for x, e, m, b in ((yf, ek, 11.5 - 6 * bg - 3.5 * bv - 8 * bp, bg + bv), (ya, ek, 12.5 - 5 * bg - 3 * bv - 9 * bp, bv), (ym, eb, 11.0 - 2 * bg - 1.5 * bv - 5 * bp, bg + bv)):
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
    techo += (-1.8 - techo) * sm(TB.vuelve + 0.08, TB.vuelve + 0.10, ms) * (1 - sm(TB.vuelve + 0.45, TB.vuelve + 0.7, ms))   # el golpe del vídeo (¡vuelve el agua!) tiene su propio techo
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
