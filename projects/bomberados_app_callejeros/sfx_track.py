# Efectos del DÍA 6/7 · CALLEJEROS, escena de VIDA REAL (web/callejeros_real.js). compose.py ejecuta este archivo con sus
# funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, at, Q, END, WORDS…) y llama a
# sfx_track(path). Cada sonido empieza cuando empieza en pantalla lo que lo produce (los mismos instantes que la escena).
# De assets/sfx: el ambiente de ciudad de día, la sirena y el motor de la autobomba (que cruzan de derecha a izquierda,
# como en el plano), los toques, golpes y aires. Sintetizados aquí: las teclas del comentario y el contador que sube.


def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))                 # ambiente: baja cuando habla la voz
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    SR = sfx.SR
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: min(b, max(a, x))  # noqa: E731
    mx = lambda a, b, k: a + (b - a) * k  # noqa: E731
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2, tic = _onset(_load("whoosh")), _onset(_load("whoosh2")), _onset(_load("tic"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def pan(x, t0, pts):                    # paneo por puntos [(t absoluto, p)], p = −1 izquierda … +1 derecha
        t = t0 + np.arange(len(x)) / SR
        ts, ps = zip(*pts)
        p = np.interp(t, ts, ps)
        y = x.copy()
        y[:, 0] *= np.sqrt((1 - p) / 2) * 1.414
        y[:, 1] *= np.sqrt((1 + p) / 2) * 1.414
        return y
    tt = np.arange(0, L, 0.05)
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))  # noqa: E731

    # ---- la CIUDAD de día (tráfico lejano, gente): baja al subir el dron, se queda muy lejos con el mapa (sin silencios
    # muertos) y vuelve con la ciudad
    kc = (1 - 0.45 * sm(c["muchas"], c["callejero"], tt)) * (1 - 0.45 * sm(c["geografia"] - 0.2, c["geografia"] + 0.5, tt)) \
        + 0.45 * sm(c["cual"] - 0.3, c["cual"] + 0.45, tt)
    kc = kc * (1 - sm(END - 0.6, END - 0.1, tt))
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -31), list(zip(tt, kc))), 0.0)

    # ---- la AUTOBOMBA cruza el cruce de derecha a izquierda (entra por la derecha en t = 0, sale por la izquierda ≈ 3,4 s):
    # sirena corta y motor, con paneo; luego sigue por la C/ MAYOR, lejos, mientras el dron sube
    PAN = [(0.0, 0.7), (1.2, 0.15), (2.4, -0.55), (3.4, -0.85), (8.0, -0.6)]
    sir = _to(_loop(_onset(_load("sirena")), 7.0), -25)
    sir = _env(sir, [(0, 1), (2.2, 1), (3.6, 0.45), (5.2, 0.18), (6.8, 0.0)])
    _put(out, pan(sir, -0.08, PAN), -0.08)
    mot = _to(_loop(_load("motor"), 6.0), -29)
    mot = _env(mot, [(0, 0.7), (1.2, 1.0), (2.6, 0.6), (4.0, 0.25), (5.8, 0.0)])
    _put(out, pan(mot, 0.0, PAN), 0.0)
    cp = _to(_onset(_load("coche_pasa")), -30)
    _put(out, pan(_tramo(cp, 1.3, 0.02, 0.3), 0.55, PAN), 0.55)

    # ---- RÓTULOS: un toque al salir cada uno (los instantes de captions() en la escena)
    T1 = max(1.55, c["calle"] + 0.15)
    ROT = [0.0, T1, c["muchas"] - 0.12, c["bomberados3"] - 0.1, c["ayuntamientos"] - 0.12, c["practica"] - 0.12, c["modos"] - 0.1,
           c["ademas"] - 0.12, c["examenes"] - 0.12, c["zona"] - 0.12, c["cual"] - 0.12, c["comenta"] - 0.1]
    for i, tr in enumerate(ROT):
        put(_pitch(toque, 1.0 + 0.04 * (i % 4)), tr + 0.01, -31, 0.35)
    put(_pitch(golpe, 0.8), 0.0, -30, 0.45, 0.002, 0.2)                    # el primer fotograma: golpe seco con «SI OPOSITAS…»

    # ---- la PLACA de la C/ MAYOR (sale al decir «calle») y el GPS tachado
    put(_pitch(bub, 0.95), c["calle"] - 0.12, -25, 0.14, 0.001, 0.05)
    put("fallo", c["gps"] - 0.12, -29, 0.6, 0.002, 0.2)
    put(mono(tick(False)), c["gps"] - 0.1, -31, 0.05, 0.001, 0.02)

    # ---- el DRON sube («muchas»): aire; los NOMBRES de las calles salen uno tras otro (el callejero)
    put(_pitch(wh, 0.8), c["muchas"] - 0.05, -29, 0.8, 0.03, 0.3)
    put(_pitch(w2, 0.9), (c["muchas"] + c["callejero"]) / 2, -33, 0.9, 0.05, 0.3)
    for fase_t0 in (c["callejero"] - 0.12, c["cual"] + 0.2):
        for n in range(5):
            put(_pitch(bub, 1.0 + 0.07 * n), fase_t0 + 0.06 * n + 0.03, -29 - 0.8 * n, 0.14, 0.001, 0.05)
    # «interactivos»: el dedo toca la C/ MAYOR, se ilumina a lo largo y ✓
    put(toque, c["interactivos"] - 0.07, -26, 0.4)
    put(_pitch(w2, 1.6), c["interactivos"] + 0.05, -34, 0.6, 0.02, 0.25)
    put("acierto", c["interactivos"] + 0.14, -26, 0.6)

    # ---- el MAPA de España: la ciudad se va a su chincheta y caen las de ayuntamientos y consorcios
    put(wh, c["geografia"] - 0.28, -27, 0.8, 0.02, 0.3)
    put(_pitch(bub, 0.8), c["geografia"] + 0.08, -25, 0.16, 0.001, 0.06)
    put(_pitch(golpe, 0.7), c["geografia"] + 0.08, -35, 0.35, 0.002, 0.15)
    CIU = (-2.75, 39.45)
    PINES = [(-8.4, 43.35, 0), (-7.55, 43.0, 1), (-8.55, 42.85, 0), (-8.65, 42.25, 0), (-7.85, 42.35, 1), (-6.6, 42.55, 0), (-5.85, 43.35, 0), (-4.8, 43.4, 1),
             (-3.8, 43.45, 0), (-2.95, 43.25, 0), (-1.98, 43.3, 1), (-2.67, 42.85, 0), (-1.65, 42.8, 0), (-2.45, 42.45, 1), (-3.7, 42.35, 0), (-4.53, 42.0, 0),
             (-5.57, 42.6, 1), (-4.73, 41.65, 0), (-5.75, 41.5, 0), (-2.47, 41.75, 1), (-0.88, 41.65, 0), (0.62, 41.62, 0), (1.25, 41.12, 1), (2.17, 41.39, 0),
             (2.82, 41.98, 0), (-3.12, 40.63, 1), (-4.0, 40.95, 0), (-4.68, 40.65, 0), (-3.7, 40.42, 0), (-2.13, 40.07, 1), (-1.1, 40.34, 0), (-0.05, 39.98, 0),
             (-0.38, 39.47, 1), (-1.86, 38.99, 0), (-0.48, 38.35, 0), (-1.13, 37.98, 1), (-3.93, 38.98, 0), (-4.78, 37.88, 0), (-3.79, 37.77, 1), (-3.6, 37.18, 0),
             (-2.46, 36.84, 0), (-4.42, 36.72, 1), (-5.98, 37.39, 0), (-6.95, 37.26, 0), (-6.29, 36.53, 1), (-5.35, 36.14, 0), (2.65, 39.57, 0), (1.43, 38.91, 1),
             (4.1, 39.89, 0), (-3.6, 35.25, 0), (-1.2, 35.25, 1), (-0.4, 35.55, 0)]
    caen = []
    for lo, la, tipo in PINES:                      # tPin() de la escena + el primer bote (0,36 s × 1/2,75)
        d = cl(np.hypot(lo - CIU[0], la - CIU[1]) / 8.5)
        t0 = mx(c["consorcios"] - 0.12, c["espana"] + 0.05, d) if tipo else mx(c["ayuntamientos"] - 0.12, c["espana"] - 0.15, d)
        caen.append((t0 + 0.13, tipo))
    caen.sort()
    ult = -9.0
    rng = np.random.default_rng(5)
    for tp, tipo in caen:                           # como mucho un «plop» cada 0,11 s (si no, es un redoble)
        if tp - ult < 0.11:
            continue
        ult = tp
        put(_pitch(bub, (1.25 if tipo else 1.05) + rng.uniform(-0.05, 0.05)), tp - 0.01, -31 + rng.uniform(-1.5, 1.0), 0.12, 0.001, 0.04)
    for k in ("ayuntamientos", "consorcios"):       # la leyenda
        put(tic, c[k] - 0.05, -32, 0.2, 0.001, 0.05)

    # ---- el MÓVIL: entra; el juego (¿dónde está…? → toque → ✓), los modos y la siguiente pregunta
    put(_pitch(w2, 1.1), c["practica"] - 0.47, -28, 0.6, 0.02, 0.2)
    put(toque, c["ayuntamiento"] + 0.24, -26, 0.4)
    put("acierto", c["ayuntamiento"] + 0.38, -25, 0.6)
    put(tic, c["modos"] + 0.02, -29, 0.2, 0.001, 0.05)
    put(_pitch(toque, 1.25), c["modos"] + 0.03, -33, 0.3)
    put(tic, c["avanzados"] - 0.08, -28, 0.2, 0.001, 0.05)
    put(_pitch(toque, 1.4), c["avanzados"] - 0.07, -32, 0.3)
    put("flip", c["ponerte"] + 0.08, -31, 0.35, 0.002, 0.1)
    # «además»: la pantalla de las preguntas entra desde la derecha
    put("flip", c["ademas"] - 0.22, -28, 0.4, 0.002, 0.1)
    put(_pitch(w2, 1.3), c["ademas"] - 0.22, -34, 0.5, 0.02, 0.2)
    # el CONTADOR: sube a +1.000 en 1,2 s (n = 1000·(1 − (1 − k)^2,2)): un tic cada 40 preguntas, cada vez más espaciados
    t0 = c["miles"] - 0.1
    for j in range(1, 26):
        kc_ = 1 - (1 - j / 25) ** (1 / 2.2)
        put(mono(tick(j % 2 == 0)), t0 + 1.2 * kc_, -33 + 4 * j / 25, 0.05, 0.001, 0.02)
    put("nota", t0 + 1.2, -27, 0.9, 0.002, 0.3)
    for i in range(3):                              # Callejero · Geografía · Carreteras
        put(_pitch(bub, 1.1 + 0.1 * i), c["territorio"] - 0.1 + 0.1 * i, -31, 0.12, 0.001, 0.04)
    # los EXÁMENES OFICIALES (tarjetas) y los sellos de GRATIS
    put("papeles", c["examenes"] - 0.12, -31, 0.6, 0.01, 0.2)
    for i in range(3):
        put(_pitch(golpe, 1.0 + 0.1 * i), c["gratis"] - 0.1 + 0.12 * i + 0.08, -26 - 1.5 * i, 0.3, 0.002, 0.12)
    put(_pitch(bub, 1.2), c["comunidad"] - 0.1, -30, 0.12, 0.001, 0.04)
    put(_pitch(wh, 1.1), c["todo"] - 0.3, -30, 0.6, 0.02, 0.2)              # el móvil sale

    # ---- el PRECIO: la etiqueta cae, bota y suena la caja
    D = c["once"] - c["solo"] + 0.4
    ts = c["solo"] - 0.25
    put(_pitch(wh, 1.2), ts - 0.05, -29, 0.5, 0.02, 0.15)
    for kk, db in ((0.3636, -24), (0.7273, -31), (0.9091, -36)):
        put(_pitch(golpe, 0.9), ts + D * kk - 0.01, db, 0.35, 0.002, 0.15)
    put("moneda", c["once"] + 0.02, -25, 0.6, 0.002, 0.15)

    # ---- ¿TU ZONA? (el círculo sin chincheta) y la chincheta que cae: SEGUIMOS AMPLIANDO
    put(tic, c["zona"] - 0.1, -29, 0.2, 0.001, 0.05)
    put(_pitch(toque, 0.85), c["zona"] - 0.08, -31, 0.35)
    put(_pitch(bub, 0.9), c["ampliando"] - 0.08 + 0.13, -23, 0.16, 0.001, 0.06)
    put("logro", c["ampliando"] + 0.15, -28, 1.0, 0.005, 0.3)

    # ---- vuelta a la CIUDAD (el mapa se mete en la chincheta) y el COMENTARIO que se escribe solo
    put(wh, c["cual"] - 0.55, -26, 0.8, 0.02, 0.3)
    put(_pitch(w2, 0.8), c["cual"] - 0.1, -31, 0.8, 0.05, 0.3)
    put(_pitch(toque, 1.1), c["comenta"] - 0.2, -31, 0.35)

    def tecla(seed):                                # tecla de móvil: clic corto y claro
        t = _t(0.03)
        w = np.random.default_rng(seed).standard_normal(len(t))
        return ((w - _lp(w, 3)) * 0.6 + np.sin(2 * np.pi * 1500 * t) * 0.4) * np.exp(-t / 0.004)
    s = "Mi ciudad es…"
    for i in range(1, len(s) + 1):
        ti = c["ciudad8"] - 0.1 + 0.55 * (i - 0.5) / len(s)
        put(mono(tecla(60 + i)), ti, -34, 0.03, 0.0005, 0.01)
    put(_pitch(bub, 1.2), c["ciudad8"] + 0.5, -27, 0.14, 0.001, 0.05)
    put("avion", c["ciudad8"] + 0.52, -32, 0.6, 0.02, 0.2)

    # ---- la PLACA: BOMBERADOS
    put("destello", c["marca"] - 0.12, -25, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.1, -26, 1.0, 0.002, 0.25)

    # el ambiente baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out) * 0.98
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
