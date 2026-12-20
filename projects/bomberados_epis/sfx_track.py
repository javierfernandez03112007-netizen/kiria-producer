# Efectos de «¿Qué nivel de traje?» (EPI: el traje para líquidos inflamables, el guante con la H y la UNE-EN 388; ficha de
# Adrián del miércoles 16). compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch,
# _loop, _env, _lp, _t, tick, blip, hiss, at, Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/epis_real.js
# (setupTimes): cada sonido empieza cuando sale en pantalla lo que lo produce. De assets/sfx (copiados de bomberados_rociador):
# la calle y el motor de la autobomba al ralentí, lejos; un toque suave al salir cada etiqueta u opción; «acierto» en cada
# ✓; las lupas, los toques y las pantallas del móvil; el destello y la placa BOMBERADOS. Sintetizados aquí: el CHORRO que
# sale de la válvula y cae al asfalto (no para en todo el vídeo: fuerte en el primer plano, más lejos al abrirse la cámara,
# más bajo con el móvil) y el GOTEO de la válvula. Nada con ataque seco: todo entra con un fundido de milisegundos y el
# pico real queda por debajo de −1 dBTP.


def sfx_track(path):
    import wave
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731
    rng = np.random.default_rng(16)

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)
    bub, toque, acierto = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("acierto"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.006, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def pop(t0, pp=1.0, db=-27):          # sale una etiqueta u opción: toque suave
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.003, 0.05)

    def tk(t0, db=-33, hi=True):
        put(mono(tick(hi)), t0, db, 0.05, 0.002, 0.02)

    def bien(t0, db=-25):                 # cada ✓
        put(acierto, t0 - 0.01, db, 0.9, 0.004, 0.3)

    # ---- sonidos sintetizados
    def chorro(d):                        # el líquido sale a presión y cae al asfalto: chapoteo continuo que pulsa con el caudal
        t = _t(d)
        w = rng.standard_normal(len(t))
        caudal = 0.82 + 0.12 * np.sin(2 * np.pi * 0.97 * t) + 0.06 * np.sin(2 * np.pi * 2.43 * t + 1.0)
        cuerpo = (_lp(w, 5) - _lp(w, 36)) * 0.9                       # el agua que rompe contra el suelo (medios)
        salp = (w - _lp(w, 3)) * 0.22 * (0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * t))   # salpicaduras (agudos)
        gl = np.zeros(len(t))                                         # borboteo: burbujas cortas que suben de tono
        for _ in range(int(d * 11)):
            t0 = rng.random() * d
            m = (t >= t0) & (t < t0 + 0.06)
            u = t[m] - t0
            f = 220 + rng.random() * 520
            gl[m] += 0.3 * np.sin(2 * np.pi * f * u * (1 + 4 * u)) * np.exp(-u / 0.013)
        x = (cuerpo + salp) * caudal + gl + hiss(d, seed=11) * 0.35
        return mono(x * np.minimum(1, t / 0.08))

    def gota():                           # una gota de la válvula que cae en el charco: «plip»
        t = _t(0.12)
        f = 1300 * np.exp(-t / 0.03) + 600
        return mono(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.025) * 0.5)

    # ---- tiempos de la escena (setupTimes en epis_real.js)
    ph0 = max(c["dos6"] + 0.9, c["estudiar"] - 0.2)
    t_placa = c["marca"] - 0.15
    spn = t_placa - ph0
    taps = [ph0 + 0.17 * spn, ph0 + 0.5 * spn, ph0 + 0.83 * spn]
    sl = [ph0 + 0.33 * spn, ph0 + 0.66 * spn]
    tt = np.arange(0, L, 0.05)

    # 1 · la fuga: el chorro suena desde el primer fotograma (más fuerte con el teleobjetivo); «⚠ FUGA»
    pop(0.02, 0.85, -30)
    # 2 · los cuatro niveles al oírlos; «comenta tu letra» y «respuesta al final»
    for i, k in enumerate(("uno", "dos", "tres", "cuatro")):
        pop(c[k] - 0.08, 0.9 + 0.08 * i, -27)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["respuesta"] - 0.12, -35)
    # 3 · la cámara pasa al otro bombero; la lupa sobre el guante aislante, «MARCADO H» y las cuatro opciones al oírlas
    put(_pitch(wh, 0.55), c["respuesta"] + 0.45, -38, 1.8, 0.35, 0.7)
    put(_pitch(w2, 1.35), c["guante"] - 0.15, -36, 0.35, 0.01, 0.12)
    pop(c["guante"] - 0.05, 0.95, -31)
    pop(c["h"] - 0.08, 1.05, -27)
    for i, k in enumerate(("acido", "aceite1", "ozono", "lostres")):
        tk(c[k] - 0.08, -35 + 0.5 * i)
    # 4 · B · ACEITE ✓
    bien(c["aceite2"] - 0.05)
    # 5 · la lupa sobre el guante de trabajo (EN 388), la tarjeta y C ✓
    put(_pitch(w2, 1.35), c["une"] - 0.2, -36, 0.35, 0.01, 0.12)
    for i in range(4):
        tk(c["une"] + 0.05 + i * 0.13, -36)
    pop(c["en388"] - 0.08, 1.05, -28)
    bien(c["mecanicos"] - 0.05)
    # 6 · vuelta al bombero del traje; vuelven las etiquetas; B · NIVEL II ✓ al oír «dos»
    put(_pitch(wh, 0.6), c["mecanicos"] + 0.3, -38, 1.6, 0.3, 0.6)
    pop(c["y6"] - 0.05, 0.9, -29)
    for i in range(4):
        tk(c["y6"] - 0.05 + i * 0.08, -37)
    bien(c["dos6"] - 0.05, -24)
    # 7 · el móvil sube; un toque en cada respuesta buena (✓), las pantallas que entran, la placa y el precio
    put(_pitch(wh, 0.65), ph0, -33, 0.7, 0.02, 0.25)
    for t0 in taps:
        tk(t0 - 0.03, -31)
        put(_pitch(toque, 1.25), t0 - 0.03, -34, 0.25, 0.003, 0.1)
        bien(t0 + 0.05, -29)
    for t0 in sl:
        put(_pitch(w2, 1.5), t0, -37, 0.35, 0.01, 0.12)
    put("destello", t_placa - 0.12, -26, 0.6, 0.004, 0.2)
    put("marca", t_placa - 0.1, -26, 1.0, 0.004, 0.25)
    pop(c["precio"] - 0.05, 1.1, -29)

    # ---- el FONDO: el chorro (fuerte en el primer plano, luego lejos; baja con el móvil) y el goteo; la calle; el motor
    lejos = sm(c["inflamable"], c["uno"] + 0.6, tt)
    movil = sm(ph0 - 0.2, ph0 + 0.8, tt)
    kj = sm(0.0, 0.1, tt) * (1 - 0.55 * lejos) * (1 - 0.6 * movil)
    _put(amb, _env(_to(chorro(L), -27), list(zip(tt, kj))), 0.0)
    gt = np.zeros((N2, 2))
    for i in range(2):                    # las dos gotas de la válvula (periodo 0,85 s), cuando llegan al suelo
        t0 = 0.32 + 0.447 - i * 0.43
        while t0 < L:
            if t0 > 0.05:
                put(_pitch(gota(), 0.9 + 0.2 * i), t0, -40, 0.12, 0.002, 0.05, track=gt)
            t0 += 0.85
    _put(amb, _env(gt, list(zip(tt, kj))), 0.0)
    kc = sm(0.0, 0.12, tt) * (1 - 0.5 * movil)
    km = kc * (1 + 0.5 * lejos)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -42), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -46), list(zip(tt, km))), 0.0)

    # el fondo baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.45 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out)

    # pico real (×4 con interpolación por FFT) por debajo de −1 dBTP: si se pasa, se baja todo
    def pico_real(x):
        n = len(x)
        X = np.fft.rfft(x, axis=0)
        Z = np.zeros((4 * n // 2 + 1, x.shape[1]), complex)
        Z[:len(X)] = X
        return np.abs(np.fft.irfft(Z, 4 * n, axis=0) * 4).max()
    tp = pico_real(y)
    lim = 10 ** (-1.3 / 20)
    if tp > lim:
        y = y * (lim / tp)
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
