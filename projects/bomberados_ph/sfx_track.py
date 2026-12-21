# Efectos de «¿Cuándo es ácido?» (química: el pH, la caloría y la sublimación; ficha de Adrián del sábado 19).
# compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick,
# blip, hiss, at, Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/ph_real.js (setupTimes): cada sonido
# empieza cuando sale en pantalla lo que lo produce. De assets/sfx (copiados de bomberados_epis): la calle y el motor de la
# autobomba al ralentí, lejos; un toque suave al salir cada etiqueta u opción; «acierto» en cada ✓; las tarjetas, la lupa,
# los toques y las pantallas del móvil; el destello y la placa BOMBERADOS. Sintetizados aquí: el LÍQUIDO que sale a
# borbotones por la boca del bidón volcado y cae al suelo (no para en todo el vídeo: fuerte en el primer plano, más lejos
# al abrirse la cámara, más bajo con el móvil) y el «plip» de la tira al meterse en el charco. Nada con ataque seco: todo
# entra con un fundido de milisegundos y el pico real queda por debajo de −1 dBTP.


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
    rng = np.random.default_rng(19)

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
    def borbotones(d):                    # el líquido sale a borbotones por la boca (el bidón traga aire) y cae al suelo
        t = _t(d)
        w = rng.standard_normal(len(t))
        pulso = 0.78 + 0.16 * np.sin(7.3 * t) + 0.06 * np.sin(17.1 * t + 1.0)     # el mismo pulso que el chorro (ph_real.js)
        cuerpo = (_lp(w, 4) - _lp(w, 30)) * 0.8                                  # el chorro que rompe contra el charco
        salp = (w - _lp(w, 3)) * 0.18 * (0.7 + 0.3 * np.sin(2 * np.pi * 2.9 * t))
        gl = np.zeros(len(t))                                                     # los «glu-glu»: burbujas graves que suben de tono
        t0 = 0.12
        while t0 < d:
            for j in range(2 + int(rng.random() * 2)):
                tj = t0 + j * (0.045 + 0.03 * rng.random())
                m = (t >= tj) & (t < tj + 0.11)
                u = t[m] - tj
                f = 150 + rng.random() * 110
                gl[m] += (0.55 - 0.12 * j) * np.sin(2 * np.pi * f * u * (1 + 3.2 * u)) * np.exp(-u / 0.03) * np.minimum(1, u / 0.004)
            t0 += 2 * np.pi / 7.3 * (0.85 + 0.3 * rng.random())
        x = (cuerpo + salp) * pulso + gl + hiss(d, seed=19) * 0.25
        return mono(x * np.minimum(1, t / 0.08))

    def plip():                           # la tira entra en el charco
        t = _t(0.18)
        f = 900 * np.exp(-t / 0.04) + 420
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035) * 0.55
        return mono(s + (_lp(rng.standard_normal(len(t)), 2) * np.exp(-t / 0.02)) * 0.25)

    # ---- tiempos de la escena (setupTimes y la tira en ph_real.js)
    ph0 = max(c["siete5"] + 0.9, c["estudiar"] - 0.2)
    t_placa = c["marca"] - 0.15
    spn = t_placa - ph0
    taps = [ph0 + 0.17 * spn, ph0 + 0.5 * spn, ph0 + 0.83 * spn]
    sl = [ph0 + 0.33 * spn, ph0 + 0.66 * spn]
    t_dentro = c["y5"] + 0.5
    t_sale = max(c["d5"] - 0.1, t_dentro + 0.6)
    tt = np.arange(0, L, 0.05)

    # 1 · la fuga: «⚠️ FUGA» y, al oír «desconocido», «⚠️ LÍQUIDO DESCONOCIDO»
    pop(c["bidon"] - 0.12, 0.85, -29)
    pop(c["desconocido"] - 0.08, 0.95, -29)
    # 2 · las cuatro opciones al oírlas (el tramo de la escala se llena con un toque); «comenta» y «respuesta al final»
    for i, k in enumerate(("opA", "opB", "opC", "opD")):
        pop(c[k] - 0.08, 0.9 + 0.08 * i, -27)
        tk(c[k] + 0.02, -37)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["respuesta"] - 0.12, -35)
    # 3 · la tarjeta de la caloría: entra, sus cuatro opciones y D ✓ al oír «cuatro»
    put(_pitch(wh, 0.6), c["caloria"] - 0.25, -36, 0.8, 0.05, 0.3)
    for i in range(4):
        tk(c["caloria"] + i * 0.09, -36)
    bien(c["cuatro"] - 0.05)
    # 4 · la tarjeta de sólido a gas y B ✓ al oír «sublimación»
    put(_pitch(w2, 1.3), c["solido"] - 0.15, -36, 0.35, 0.01, 0.12)
    for i in range(4):
        tk(c["solido"] + i * 0.09, -36)
    bien(c["sublimacion"] - 0.05)
    # 5 · vuelven las opciones y sale la lupa; la tira entra en el charco; la D se resalta; D ✓ al oír «menor»
    put(_pitch(wh, 0.62), c["y5"] - 0.35, -37, 1.0, 0.2, 0.4)
    pop(c["y5"] - 0.1, 0.95, -30)
    for i in range(4):
        tk(c["y5"] - 0.05 + i * 0.08, -37)
    put(plip(), t_dentro - 0.12, -30, 0.18, 0.002, 0.06)
    put(_pitch(bub, 0.7), t_sale, -35, 0.14, 0.003, 0.05)
    pop(c["d5"] - 0.08, 1.15, -28)
    bien(c["menor5"] - 0.05, -24)
    # 6 · el móvil sube; un toque en cada respuesta buena (✓), las pantallas que entran, la placa y el precio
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

    # ---- el FONDO: los borbotones (fuertes en el primer plano, luego lejos; bajan con el móvil); la calle; el motor
    lejos = sm(c["desconocido"], c["opC"], tt)
    movil = sm(ph0 - 0.2, ph0 + 0.8, tt)
    kj = sm(0.0, 0.1, tt) * (1 - 0.55 * lejos) * (1 - 0.6 * movil)
    _put(amb, _env(_to(borbotones(L), -26), list(zip(tt, kj))), 0.0)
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
