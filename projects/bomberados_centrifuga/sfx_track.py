# Efectos de «¡Ni una gota!» (la bomba centrífuga, ficha de Adrián del domingo 27, y la venta del temario Élite).
# compose.py ejecuta este archivo con sus funciones (_to, _put, _tramo, _onset, _pitch, _loop, _env, _t, tick, hiss, bell, Q, END,
# WORDS, PROJ, REPO…) y llama a sfx_track(path). Todos los instantes salen de las cues (video.json) y de las palabras de tiempos.json;
# si una cue no encuentra su palabra, no se para: avisa y usa el principio de su frase. Los momentos de la escena están juntos en MOMENTOS (mismos que el TL de la escena).
# Sintetizado aquí: la persiana, el pistón de cebado, el agua que sube por el mangote, el rodete que coge velocidad, las gotas de la
# lanza, el chorro (golpe, siseo y toses al cortarse), los folios que se ordenan y la campanita del precio. De archivo: río, fuego,
# brasas, motor, burbuja, vapor, papeles, golpe, whoosh, acierto y destello (assets/sfx del proyecto o, si no están, los de bomberados_turbobomba).
# Nada con ataque seco; el fondo, el agua y el chorro bajan a la mitad cuando habla la voz; pico real ≤ −8 dBTP.


def sfx_track(path):
    import unicodedata
    import wave
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))               # golpes cortos
    amb = np.zeros((N2, 2))               # fondo, agua y chorro: bajan con la voz
    L = END + 0.5
    ts = np.arange(N2) / SR
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    azar = np.random.default_rng(27)

    # ---- archivos: los del proyecto; si no están copiados, los de bomberados_turbobomba
    memo = {}

    def carga(n):
        if n not in memo:
            for p in (PROJ, os.path.join(REPO, "projects", "bomberados_turbobomba")):
                f = os.path.join(p, "assets", "sfx", n + ".mp3")
                if os.path.exists(f):
                    break
            raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", f, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
            memo[n] = _onset(np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64))
        return memo[n]

    # ---- palabras y cues (−0,03 s, como la escena)
    def nn(w):
        return "".join(ch for ch in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(ch) != "Mn" and ch.isalnum())

    def wt(line, word, k=1, dflt=None):
        hits = [w for w in WORDS if w["line"] == line and nn(w["w"]) == nn(word)]
        return hits[k - 1]["start"] - 0.03 if len(hits) >= k else dflt

    c = {k: wt(v[2], v[0], v[1]) for k, v in Q["cues"].items() if not isinstance(v[0], list)}
    falta = [k for k, v in c.items() if v is None]
    for k in falta:                       # sin palabra: el principio de su frase
        c[k] = min((w["start"] for w in WORDS if w["line"] == Q["cues"][k][2]), default=END) - 0.03
    if falta:
        print(f"sfx: cues sin palabra en tiempos.json (suenan al empezar su frase): {falta}")

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def media(x, k):                      # media móvil rápida (k muestras)
        k = max(1, int(k))
        s = np.cumsum(np.concatenate([np.zeros(k), x, np.zeros(k)]))
        return ((s[k:] - s[:-k]) / k)[k // 2: k // 2 + len(x)]

    def ruido(d, a, b, seed=1):           # ruido entre dos medias móviles (a < b muestras: más agudo cuanto menores)
        w = np.random.default_rng(seed).standard_normal(len(_t(d)))
        y = (media(w, a) if a > 1 else w) - media(w, b)
        return y / (np.abs(y).max() + 1e-9)

    def put(x, t0, db, dur=None, fi=0.006, fo=0.1, track=None, g=1.0):
        if t0 is None:
            return
        x = carga(x) if isinstance(x, str) else x
        dur = len(x) / SR if dur is None else max(0.05, dur)
        _put(out if track is None else track, _tramo(_to(x, db), dur, fi, fo), max(0.0, t0), g)

    def curva(x, db, pts, track):         # un sonido largo desde t = 0 con su envolvente (tiempos del vídeo)
        pts = sorted((max(0.0, a), b) for a, b in pts if a is not None)
        _put(track, _env(_to(_loop(x, L), db), pts), 0.0)

    def pop(t0, pp=1.0, db=-29):          # sale un rótulo: toque suave
        if t0 is not None:
            put(_pitch(carga("burbuja"), pp), t0 - 0.02, db, 0.14, 0.003, 0.05)

    def tk(t0, db=-34, hi=True):
        if t0 is not None:
            put(mono(tick(hi)), t0, db, 0.05, 0.002, 0.02)

    def vuelo(t0, pp=0.8, db=-34, d=1.1):  # la cámara (el dron) que pasa al plano siguiente
        if t0 is not None:
            put(_pitch(carga("whoosh"), pp), t0, db, d, 0.08, 0.4)

    # ---- MOMENTOS: los de web/centrifuga_real.js (setupTimes, estado, kChorro, update). Si allí cambian, cambian aquí
    per0, per1 = c["auto"] - 0.75, c["auto"] + 0.3                 # la persiana sube
    ceb0, ceb1, ritmo = c["otra"] + 0.125, c["centro"] + 0.3, np.pi / 9.5   # la de cebado: media vuelta de cigüeñal cada 0,33 s
    sub0, sub1 = c["cebarla"] - 0.05, c["volumetrica"] + 0.1       # el agua sube por el mangote
    llena = c["ahora"] + 0.12                                      # la grande, llena
    gir0, gir1 = c["giro"] - 0.05, c["fuera"] + 0.5                # el rodete coge velocidad
    mor0 = c["difusor"] - 0.1                                      # la voluta se convierte en carcasa con difusor (0,95 s)
    cho0 = c["caudal"] + 0.12                                      # la lanza suelta el chorro
    vap0 = c["caudal"] + 0.5                                       # llega a la casa: vapor
    cor0 = c["tu"] - 0.12                                          # el chorro se corta (0,6 s)
    fol0, ord0, ord1 = c["cuantas"] - 0.35, c["ya"] - 0.05, c["hecho"] + 0.3   # los folios: caen, se ordenan
    tapa = c["hecho"] + 0.69                                       # la tapa toca las hojas en la pausa, antes de «Todo» (la escena la cierra de hecho + 0,1 a hecho + 0,75)
    fin = c["mandaselo"]

    # 1 · FONDO: el río (fuerte con el dron encima del agua: principio, pregunta y final), el fuego y el motor del camión
    rio = mono(ruido(12.0, 14, 160, 31) * (1 + 0.3 * np.sin(2 * np.pi * 0.6 * _t(12.0))) * (1 + 0.2 * np.sin(2 * np.pi * 1.7 * _t(12.0) + 1)))
    curva(rio, -36, [(0, 1), (c["auto"] - 0.6, 1), (c["auto"] + 0.3, 0.4), (c["caudal"], 0.35), (cor0, 0.45), (cor0 + 0.8, 0.7), (ord0, 0.5), (fin, 0.6), (fin + 0.8, 1), (END, 1)], amb)
    curva(carga("agua"), -40, [(0, 1), (c["auto"] - 0.6, 1), (c["auto"] + 0.3, 0.25), (cor0, 0.3), (cor0 + 0.8, 0.5), (fin, 0.4), (fin + 0.8, 0.9), (END, 0.9)], amb)
    k_f = [(0, 1), (c["auto"] - 0.5, 0.9), (c["auto"] + 0.4, 0.32), (c["caudal"] - 0.3, 0.3), (cho0, 1.0), (vap0 + 0.7, 0.45), (cor0, 0.45), (cor0 + 1.0, 1.1), (c["cuantas"], 0.9), (ord0, 0.5), (fin, 0.5), (fin + 0.8, 0.8), (END, 0.8)]
    curva(carga("fuego"), -36, k_f, amb)
    curva(carga("brasas"), -38, k_f, amb)
    curva(carga("motor"), -41, [(0, 0.8), (per0, 0.9), (per1, 1.2), (gir0, 1.2), (gir1, 0.35), (cor0, 0.35), (cor0 + 0.6, 1), (ord0, 0.6), (END, 0.5)], amb)
    curva(_pitch(carga("motor"), 1.28), -40, [(0, 0), (gir0, 0), (gir1, 1), (c["trampa"], 0.6), (c["caudal"], 0.9), (cor0, 0.9), (cor0 + 0.6, 0), (END, 0)], amb)   # acelerado

    # 2 · LA LANZA SECA: gotas sueltas (mismos instantes que chorro.js: 2 por ciclo de tc + 0,75 s, desde 1,25 m)
    tc = np.sqrt(2 * 1.25 / 9.8)
    ciclo = tc + 0.75

    def plic(f0, d=0.12):
        t = _t(d)
        return mono(np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.1 * cl(t / 0.05))) / SR) * np.exp(-t / 0.026) * cl(t / 0.002))
    caidas = [ciclo * (n + (tc + 0.45) / ciclo - i / 2) for n in range(int(END / ciclo) + 2) for i in range(2)]
    for j, tg in enumerate(sorted(caidas)):
        if 0.5 < tg < c["auto"] - 0.45 or cor0 + 0.9 < tg < c["cuantas"] - 0.2:
            put(plic(900 + 260 * (j % 3)), tg, -31, 0.12, 0.002, 0.04)

    # 3 · LA PERSIANA: lamas que repiquetean cada vez más deprisa, el rodar de chapa y el tope de arriba
    d = max(0.4, per1 - per0)
    y = np.zeros(len(_t(d + 0.3)))
    rod = ruido(d, 8, 90, 5) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(np.linspace(15, 27, len(_t(d)))) / SR)) * np.sin(np.pi * cl(_t(d) / d)) ** 0.4
    y[:len(rod)] += rod * 0.5
    lamas = 26                            # una lama = un golpecito, al ritmo con que sube (acelera y frena como en la escena)
    for n in range(1, lamas):
        k_ = n / lamas
        tt = d * ((k_ / 4) ** (1 / 3) if k_ < 0.5 else 1 - (2 * (1 - k_)) ** (1 / 3) / 2)
        q = _t(0.05)
        i0 = int(tt * SR)
        e = (np.random.default_rng(500 + n).standard_normal(len(q)) * 0.5 + np.sin(2 * np.pi * 1730 * q) * 0.5 + np.sin(2 * np.pi * 2610 * q) * 0.3) * np.exp(-q / 0.008) * cl(q / 0.0015)
        y[i0:i0 + len(e)] += e * (0.45 + 0.4 * azar.random())
    put(mono(y), per0, -31, d + 0.1, 0.03, 0.12)
    put(_pitch(carga("golpe"), 1.5), per1 - 0.12, -33, 0.35, 0.003, 0.2)

    # 4 · CEBAR: el pistón (soplido, golpe sordo y válvula), burbujas y el agua que sube borboteando por el mangote
    def embolo(fuerte=True):
        t = _t(0.26)
        s_ = ruido(0.26, 5, 60, 8 if fuerte else 9) * np.exp(-((t - 0.07) / 0.05) ** 2) * (0.8 if fuerte else 0.4)
        return mono(s_ + np.sin(2 * np.pi * (78 if fuerte else 110) * t) * np.exp(-t / 0.05) * cl(t / 0.004) * 0.7)
    t0 = ceb0 + ritmo
    n = 0
    while t0 < ceb1:
        lejos = 5 * float(sm(c["ahora"], ceb1, t0))                # al irse la cámara a la grande, se aleja
        put(embolo(n % 2 == 0), t0 - 0.07, (-28 if n % 2 == 0 else -32) - lejos, 0.26, 0.004, 0.08, amb)
        tk(t0 + 0.05, -41 - lejos, n % 2 == 0)
        t0 += ritmo
        n += 1
    t0 = ceb0 + 0.35
    while t0 < llena:
        put(_pitch(carga("burbuja"), 0.7 + 0.9 * azar.random()), t0, -34 - 4 * azar.random(), 0.2, 0.004, 0.08)
        t0 += 0.09 + 0.16 * azar.random()
    d = max(0.5, sub1 - sub0)
    t = _t(d)
    u = t / d
    f = 170 * 2 ** (1.7 * u)                                       # el tono sube como al llenar una botella
    gl = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(6 + 5 * u) / SR)
    y = (np.sin(2 * np.pi * np.cumsum(f * (1 + 0.10 * gl)) / SR) * 0.55 + np.sin(2 * np.pi * np.cumsum(2.02 * f) / SR) * 0.16) * (0.25 + 0.75 * gl) + ruido(d, 6, 80, 12) * 0.45 * (0.5 + 0.5 * gl)
    put(mono(y * (0.35 + 0.65 * u)), sub0, -32, d, 0.15, 0.08)
    t = _t(0.3)
    put(mono(np.sin(2 * np.pi * np.cumsum(330 * np.exp(-t / 0.16) + 70) / SR) * np.exp(-t / 0.09) * cl(t / 0.008)), llena - 0.04, -30, 0.3, 0.004, 0.1)   # ¡llena!

    # 5 · EL AGUA POR DENTRO: entra por el ojo (golpe de agua) y corre hasta que se corta
    put(_pitch(carga("agua"), 1.15), c["ahora"] + 0.12, -30, 1.3, 0.03, 0.6, amb)
    curva(_pitch(carga("agua"), 1.3), -35, [(0, 0), (c["ahora"] + 0.1, 0), (c["ahora"] + 0.8, 1), (c["sale"], 1), (c["trampa"], 0.45), (c["caudal"] - 0.2, 0.5), (cho0, 0.8), (cor0, 0.5), (cor0 + 0.35, 0), (END, 0)], amb)

    # 6 · EL RODETE: silbido de turbina que sube con las vueltas y el batir de los álabes; baja al hablar de la trampa
    v = 0.22 * sm(c["ahora"], c["centro"] + 0.4, ts) + 0.78 * sm(gir0, gir1, ts)
    kv = v * (1 - 0.55 * sm(c["tangencial"], c["trampa"], ts)) * (1 - 0.75 * sm(c["caudal"], cho0 + 0.3, ts)) * (1 - sm(cor0, cor0 + 1.4, ts))
    fr = 55 + 250 * v
    fa = np.cumsum(fr) / SR
    y = 0.5 * np.sin(2 * np.pi * fa) + 0.26 * np.sin(2 * np.pi * 2 * fa) + 0.12 * np.sin(2 * np.pi * 3.01 * fa)
    y += media(np.random.default_rng(6).standard_normal(N2), 7) * 1.1 * (0.5 + 0.5 * np.sin(2 * np.pi * fa / 9))
    _put(amb, mono(y * kv * 10 ** (-33 / 20)), 0.0)

    # 7 · LA TRAMPA: la carcasa cambia de forma (chapa que se desliza y encaja)
    put(_pitch(carga("whoosh2"), 0.8), mor0, -32, 0.8, 0.04, 0.3)
    t = _t(0.7)
    put(mono(ruido(0.7, 3, 30, 14) * np.sin(np.pi * cl(t / 0.7)) * (0.6 + 0.4 * np.sin(2 * np.pi * 34 * t))), mor0 + 0.1, -36, 0.7, 0.05, 0.15)
    put(_pitch(carga("golpe"), 1.3), mor0 + 0.8, -32, 0.4, 0.004, 0.2)

    # 8 · EL CHORRO: el agua corre por el tubo, golpe al salir, siseo grande, vapor en la casa; se corta tosiendo
    put(_pitch(carga("whoosh"), 0.9), cho0 - 0.55, -31, 0.7, 0.1, 0.2)
    put(_pitch(carga("golpe"), 0.85), cho0 - 0.03, -26, 0.9, 0.006, 0.5)
    d = max(0.6, cor0 + 0.75 - cho0)
    t = _t(d)
    y = ruido(d, 3, 45, 21) + 0.8 * ruido(d, 20, 300, 22)
    tos = np.where(t > cor0 - cho0, np.clip(np.sin(2 * np.pi * 9.0 * (t - (cor0 - cho0)) + 1.2) * 1.6, 0, 1), 1.0)   # las toses al cortarse
    en = cl(t / 0.06) * (0.62 + 0.38 * np.exp(-t / 0.35)) * tos * (1 - sm(cor0 - cho0, d, t))
    _put(amb, _to(mono(y * en), -27), max(0.0, cho0))
    put("vapor", vap0, -31, max(0.6, cor0 + 1.0 - vap0), 0.25, 0.8, amb)
    for k_, t_ in enumerate((0.42, 0.58, 0.8)):
        put(_pitch(carga("burbuja"), 0.55 + 0.1 * k_), cor0 + t_, -33 - 2 * k_, 0.2, 0.006, 0.08)

    # 9 · LOS FOLIOS: revuelo de papeles; al ordenarse, hojas que entran cada vez más deprisa, y el golpe del tomo al cerrarse
    d = max(0.5, ord0 + 0.35 - fol0)
    put(_loop(carga("papeles"), d + 0.2, 0.3), fol0, -29, d, 0.25, 0.4)
    t = _t(d)
    put(mono(ruido(d, 2, 26, 41) * (0.45 + 0.55 * np.abs(np.sin(2 * np.pi * 4.3 * t + 2 * np.sin(2 * np.pi * 0.9 * t))))), fol0, -37, d, 0.3, 0.4)
    tt, d = ord0 + 0.05, max(0.4, ord1 - ord0)
    j = 0
    while tt < ord1 + 0.12:
        q = _t(0.045)
        h_ = np.random.default_rng(300 + j).standard_normal(len(q))
        put(mono((h_ - media(h_, 5)) * np.exp(-q / 0.011) * cl(q / 0.003)), tt, -33 - 3 * azar.random(), 0.045, 0.002, 0.015)
        tt += 0.085 - 0.055 * cl((tt - ord0) / d)
        j += 1
    put(_pitch(carga("whoosh2"), 1.1), ord1 - 0.35, -34, 0.6, 0.06, 0.25)
    t = _t(0.35)
    put(mono(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t / 0.05) + 62) / SR) * np.exp(-t / 0.075) * cl(t / 0.003) + 0.35 * ruido(0.35, 4, 60, 51) * np.exp(-t / 0.02)), tapa - 0.02, -27, 0.35, 0.002, 0.1)
    put(_pitch(carga("golpe"), 1.15), tapa - 0.02, -31, 0.5, 0.004, 0.3)

    # 10 · EL PRECIO: una campanita de dos notas
    put(mono(bell(1318.5, 1.1)), c["precio"] - 0.06, -31, 1.0, 0.003, 0.5)
    put(mono(bell(1975.5, 1.3)), c["precio"] + 0.05, -32, 1.2, 0.003, 0.6)

    # 11 · la cámara entre planos y los rótulos (rotulos.js)
    for t_, pp, db in [(0.15, 0.7, -36), (c["auto"] - 0.55, 0.85, -34), (c["otra"] - 0.3, 0.95, -36), (c["ahora"] - 0.15, 0.9, -34), (c["giro"] - 0.3, 0.95, -36), (c["tangencial"] - 0.3, 1.0, -37),
                       (c["trampa"] - 0.25, 0.85, -35), (cor0 - 0.1, 0.8, -35), (ord0 - 0.1, 0.9, -36), (fin - 0.1, 0.7, -33)]:
        vuelo(t_, pp, db)
    pop(c["rio"] - 0.08, 0.9)
    pop(wt(1, "ni", 1, c["gota"] - 0.45), 0.7, -26)                 # ¡NI UNA GOTA!
    pop(c["auto"] - 0.12, 0.8, -27)
    pop(c["siempre"] - 0.1, 0.7, -28)
    tk(c["siempre"] - 0.02, -33, False)
    pop(wt(3, "bomba", 1, c["otra"] + 0.2), 0.95)
    tk(c["general"] - 0.06, -35)
    pop(c["volumetrica"] - 0.1, 0.85, -28)
    tk(c["centro"] - 0.1, -35)
    pop(wt(4, "entrada", 1, c["axial"] - 0.35) - 0.06, 0.9, -28)
    pop(c["giro"] - 0.06, 1.05, -31)
    tk(c["fuera"] - 0.12, -35)
    pop(c["centrifuga"] - 0.1, 0.85, -28)
    pop(c["tangencial"] - 0.12, 0.95, -28)
    tk(c["mayoria"] - 0.1, -35)
    pop(c["trampa"] - 0.2, 0.65, -25)                               # ⚠
    pop(c["trampa"] + 0.12, 1.0, -31)
    put("acierto", c["difusor"] + 0.05, -33, 0.6, 0.004, 0.3)
    put("acierto", c["radial"] - 0.08, -26, 0.9, 0.004, 0.3)         # ✔ radial
    pop(c["caudal"] - 0.1, 0.95, -28)
    pop(c["presion"] - 0.1, 1.05, -28)
    put("acierto", c["adecuada"] - 0.08, -28, 0.9, 0.004, 0.3)
    pop(wt(9, "manguera", 1, c["seca"] - 0.35), 0.8, -29)
    pop(c["aceleras"] - 0.12, 0.9, -26)
    pop(c["cebas"] - 0.12, 1.1, -26)
    pop(c["comenta"] - 0.1, 1.25, -28)
    pop(c["cuantas"] - 0.06, 0.7, -27)
    put("destello", c["ya"] - 0.1, -28, 1.0, 0.01, 0.4)              # la placa ÉLITE
    pop(fin - 0.06, 0.95, -26)
    tk(fin + 0.06, -32)

    # el fondo, el agua y el chorro bajan cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int(max(0, wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(ts * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    fo = sm(0.0, 0.03, ts) * (1 - sm(END - 0.35, END, ts))
    y = np.tanh(out) * fo[:, None]

    # pico real (×4 con interpolación por FFT): como mucho −8 dBTP (si se pasa, se baja todo)
    def pico_real(x):
        n = len(x)
        X = np.fft.rfft(x, axis=0)
        Z = np.zeros((4 * n // 2 + 1, x.shape[1]), complex)
        Z[:len(X)] = X
        return np.abs(np.fft.irfft(Z, 4 * n, axis=0) * 4).max()
    tp = pico_real(y)
    lim = 10 ** (-8.0 / 20)
    if tp > lim:
        y = y * (lim / tp)
    print(f"sfx: pico real {20 * np.log10(max(1e-9, min(tp, lim))):.1f} dBTP (antes del ajuste {20 * np.log10(max(1e-9, tp)):.1f})")
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())

