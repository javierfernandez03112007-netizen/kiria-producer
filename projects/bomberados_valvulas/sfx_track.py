# Efectos de «¿Se escapa el agua?» (las 4 válvulas, ficha de Adrián del viernes 25, y la venta del temario Élite). compose.py
# ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, hiss, at, Q, END,
# WORDS…) y llama a sfx_track(path). Tiempos como en web/valvulas_real.js (setupTimes y animValvulas): cada sonido empieza cuando
# sale en pantalla lo que lo produce.
# Sintetizado aquí: el rumor del agua dentro de la manguera llena (más cerca al principio y en la colectora), el agua que empieza
# a pasar por cada válvula, el ¼ de vuelta de la mariposa y de la bola (chasquido metálico al llegar), el carraca suave del volante
# del asiento (lento), el golpe de la clapeta al cerrarse y el del agua que choca contra la clapeta de la colectora. De assets/sfx
# (copiados de bomberados_electrobomba): la calle, el motor de la autobomba, los pasos, el agua, whoosh, un toque suave al salir
# cada rótulo, «acierto» en los ✓, destello y marca en la placa.
# Nada con ataque seco: todo entra con un fundido de milisegundos y el pico real queda por debajo de −1 dBTP.


def sfx_track(path):
    import wave
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    ts = np.arange(N2) / SR
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def media(x, k):                      # media móvil rápida (k muestras)
        k = max(1, int(k))
        s = np.cumsum(np.concatenate([np.zeros(k), x, np.zeros(k)]))
        return ((s[k:] - s[:-k]) / k)[k // 2: k // 2 + len(x)]

    bub, toque, acierto = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("acierto"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    pasos, agua = _onset(_load("pasos")), _onset(_load("agua"))

    def put(x, t0, db, dur, fi=0.006, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def pop(t0, pp=1.0, db=-28):          # sale un rótulo: toque suave
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.003, 0.05)

    def tk(t0, db=-34, hi=True):
        put(mono(tick(hi)), t0, db, 0.05, 0.002, 0.02)

    def bien(t0, db=-25):                 # el ✓
        put(acierto, t0 - 0.01, db, 0.9, 0.004, 0.3)

    def golpe(t0, db=-28, f0=95.0, dur=0.22):   # golpe metálico grave (la clapeta contra su asiento, el agua que choca)
        t = _t(dur)
        f = f0 * (1 + 0.6 * np.exp(-t / 0.02))
        y = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * np.sin(2 * np.pi * np.cumsum(2.7 * f) / SR) * np.exp(-t / 0.03))
        y *= np.exp(-t / (dur * 0.35)) * cl(t / 0.003)
        put(mono(y), t0 - 0.01, db, dur, 0.002, 0.06)

    def giro(t0, db=-29):                 # ¼ de vuelta: roce corto y chasquido al llegar
        put(mono(hiss(0.26, 7)), t0 - 0.28, db - 12, 0.28, 0.05, 0.08)
        put(mono(sfx.clack(3)), t0, db, 0.12, 0.001, 0.05)
        put(mono(sfx.clack(5)), t0 + 0.035, db - 6, 0.1, 0.001, 0.04)

    def pasa(t0, db=-33, dur=1.2):        # el agua empieza a pasar por la válvula: soplido que crece
        put(mono(hiss(dur, 4)), t0, db, dur, min(0.35, dur * 0.4), min(0.4, dur * 0.4))
        put(agua, t0 + 0.05, db - 5, dur, 0.25, 0.35)

    # ---- tiempos de la escena (setupTimes y animValvulas en web/valvulas_real.js)
    bc1 = c["hay"] + 0.4
    ba1 = c["escapa"] + 3.0
    bp0 = c["bifurcacion"] - 0.6
    bp1 = max(bp0 + 3.6, c["necesitas"] - 1.0)
    ph0 = c["necesitas"] - 0.45
    tema = c["temario"] - 0.05
    placa = c["elite"] - 0.3
    colFin = max(c["vuelve"] + 0.5, c["necesitas"] - 0.35)

    # 1 · EL AGUA DE LA MANGUERA LLENA: rumor grave que late (la onda de presión de la escena, 9 rad/s); fuerte a ras del suelo
    #     al principio, de fondo en el cuerpo de bomba y otra vez cerca en la colectora
    wr = np.random.default_rng(23).standard_normal(N2)
    rumor = media(wr, 70) - media(wr, 700)
    rumor *= (1 + 0.3 * np.sin(9.0 * ts)) / (np.abs(rumor).max() + 1e-9)
    kr = (0.25 + 0.75 * (1 - sm(c["escapa"] - 0.3, c["clave"], ts)) + 0.6 * sm(c["bifurcacion"], c["colectora"] + 0.3, ts) * (1 - sm(colFin, colFin + 0.8, ts)))
    _put(amb, mono(rumor * 10 ** (-31 / 20) * 2.2 * kr * sm(0.0, 0.06, ts)), 0.0)

    # 2 · LAS VÁLVULAS
    put(_pitch(w2, 1.1), c["mariposa"] + 0.05, -36, 0.6, 0.02, 0.25)     # rayos X (cada tipo)
    put(_pitch(w2, 1.15), c["bola"], -36, 0.6, 0.02, 0.25)
    put(_pitch(w2, 1.2), c["asiento"], -36, 0.6, 0.02, 0.25)
    put(_pitch(w2, 1.25), c["clapeta"], -36, 0.6, 0.02, 0.25)
    put(_pitch(w2, 1.05), c["bifurcacion"] + 0.2, -35, 0.7, 0.02, 0.3)
    # mariposa: ¼ de vuelta rápido (las dos a la vez) y pasa el agua
    giro(c["cuarto"] + 0.27, -28)
    pasa(c["cuarto"] + 0.15, -34, max(0.8, c["bola"] - c["cuarto"] - 0.4))
    # bola: pasa el agua y choca (cerrada); ¼ de vuelta: abierta, pasa; perpendicular: cerrada, el agua choca y rebota
    golpe(c["bola"] + 0.45, -36, 80.0)
    giro(c["cuarto2"] + 0.25, -28)
    pasa(c["cuarto2"] + 0.2, -34, max(0.8, c["perpendicular"] - c["cuarto2"]))
    giro(c["perpendicular"] + 0.25, -28)
    golpe(c["perpendicular"] + 0.3, -30, 85.0)
    # asiento: el volante gira despacio (carraca suave) mientras el husillo sube … y baja
    for a0, a1, paso in [(c["husillo"] - 0.2, c["apertura"] + 0.25, 0.16), (c["apertura"] + 0.45, c["clapeta"] - 0.15, 0.2)]:
        t0 = a0
        while t0 < a1:
            tk(t0, -40, False)
            t0 += paso
    pasa(c["volante"], -36, max(0.8, c["clapeta"] - c["volante"] - 0.2))
    # clapeta: el agua la abre (pasa); al volver, se cierra de golpe contra su asiento
    put(mono(sfx.clack(2)), c["abre"] - 0.05, -33, 0.12, 0.001, 0.05)
    pasa(c["abre"] - 0.1, -34, max(0.6, c["solo"] - c["abre"]))
    golpe(c["solo"] + 0.12, -26, 70.0, 0.3)
    put(mono(sfx.clack(4)), c["solo"] + 0.1, -30, 0.12, 0.001, 0.05)
    # colectora: la clapeta de la llena se abre y entra el agua; el agua que intenta salir por la suelta choca y para
    put(mono(sfx.clack(2)), c["colectora"] - 0.1, -33, 0.12, 0.001, 0.05)
    pasa(c["colectora"] - 0.1, -33, max(0.8, colFin - c["colectora"]))
    golpe(c["tipo"] + 0.05, -29, 75.0, 0.3)
    golpe(c["vuelve"] - 0.02, -33, 80.0, 0.22)

    # 3 · la cámara: corre entre las mangueras, sube, entra al cuerpo de bomba, pasa de una válvula a otra, vuelve, gira al móvil
    put(_pitch(wh, 0.7), 0.25, -33, 1.3, 0.08, 0.4)
    put(_pitch(wh, 0.85), c["suelta"] - 0.6, -32, 1.0, 0.05, 0.35)
    put(_pitch(w2, 0.9), c["escapa"] - 0.1, -35, 1.0, 0.1, 0.4)
    put(_pitch(wh, 0.8), c["clave"] - 0.2, -32, 1.0, 0.05, 0.35)
    for k in ["bola", "asiento", "clapeta"]:
        put(_pitch(w2, 1.0), c[k] - 0.35, -37, 0.7, 0.05, 0.3)
    put(_pitch(wh, 0.85), c["bifurcacion"] - 0.4, -31, 1.1, 0.05, 0.4)
    put(_pitch(wh, 0.9), colFin, -31, 1.0, 0.05, 0.35)

    # 4 · los rótulos: gancho, «trae agua», «suelta», la pregunta, sí/no, comenta; la clave; los 4 tipos (n/4) y sus chips;
    #     la colectora y la respuesta
    pop(c["dos"] + 0.02, 0.85, -28)
    pop(c["bomba"] - 0.08, 0.9, -30)
    pop(c["suelta"] - 0.08, 0.8, -28)
    pop(c["escapa"] - 0.1, 1.0, -27)
    tk(c["agua"] - 0.06, -33)
    tk(c["si"] - 0.06, -34)
    tk(c["no"] - 0.06, -34, False)
    pop(c["comenta"] - 0.1, 1.0, -28)
    pop(c["respuesta"] - 0.1, 1.04, -31)
    pop(c["clave"] - 0.08, 0.95, -28)
    tk(c["hay"] - 0.06, -33)
    for n, k in enumerate(["mariposa", "bola", "asiento", "clapeta"]):
        pop(c[k] - 0.1, 0.9 + 0.05 * n, -27)
    for k in ["cisterna", "exterior", "maneral", "husillo", "volante", "antirretorno", "sentido"]:
        tk(c[k] - 0.06, -35)
    for k in ["rapida", "linea", "lento"]:
        tk(c[k] - 0.06, -36, False)
    bien(c["abierta"], -29)
    pop(c["cerrada"] - 0.06, 0.75, -29)
    bien(c["abre"], -30)
    pop(c["solo"] + 0.13, 0.75, -30)
    pop(c["bifurcacion"] - 0.1, 0.95, -28)
    tk(c["tipo"] - 0.06, -33)
    bien(c["entra"], -29)
    pop(c["vuelve"] - 0.06, 0.75, -29)
    bien(c["noescapa"], -23)                                             # NO SE ESCAPA ✓

    # 5 · la venta: el bombero enseña el móvil; tachados; el toque y la página nueva; la placa
    pop(c["necesitas"] - 0.1, 0.95, -30)
    for k in ["libros", "academias"]:
        pop(c[k] - 0.08, 0.8, -29)
        put(_pitch(w2, 1.35), c[k] + 0.1, -36, 0.35, 0.01, 0.15)        # la raya que tacha
    tk(tema - 0.3, -31)
    put(_pitch(wh, 1.45), tema - 0.05, -36, 0.45, 0.02, 0.2)
    put("destello", placa, -26, 1.2, 0.004, 0.4)
    pop(c["temario"] - 0.1, 1.0, -30)
    put("marca", c["precio"] - 0.08, -27, 0.8, 0.004, 0.3)

    # 6 · los pasos: el del rollo por la acera, el de la calzada y el del móvil
    put(_pitch(pasos, 0.95), 0.0, -44, bc1 - 0.2, 0.3, 0.4)
    put(_pitch(pasos, 1.05), 0.2, -47, ba1 - 0.4, 0.3, 0.4)
    put(_pitch(pasos, 1.0), bp0 + 0.2, -46, bp1 - bp0 - 0.2, 0.3, 0.4)

    # 7 · ambiente: la calle y el motor de la autobomba (la bomba trabajando), todo el vídeo; baja un poco con el móvil
    tt = np.linspace(0, L, 900)
    kc = 1 - 0.45 * sm(ph0 - 0.2, ph0 + 0.8, tt)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -40), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -43), list(zip(tt, kc))), 0.0)

    # el fondo baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.45 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    fo = 1 - sm(END - 0.35, END, ts)
    y = np.tanh(out) * fo[:, None]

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
