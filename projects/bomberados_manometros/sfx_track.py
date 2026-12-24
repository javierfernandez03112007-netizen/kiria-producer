# Efectos de «¿Se ha roto?» (los tres relojes de la bomba, ficha de Adrián del sábado 26, y la venta del temario Élite).
# compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, hiss,
# Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/manometros_real.js (setupTimes, valor, xrDe) y web/camara.js:
# cada sonido empieza cuando sale en pantalla lo que lo produce.
# Sintetizado aquí: el agua que chupa el mangote (rumor grave que respira, el remolino que gira, borboteo), el giro de cada aguja
# (zumbido suave que baja en el azul y sube en el verde y en el morado, con un tic al pararse), el agua que corre por el mangote
# en rayos X. De assets/sfx (copiados de bomberados_valvulas): la calle, el motor de la autobomba, los pasos, el agua, whoosh, un
# toque suave al salir cada rótulo, «acierto» en el ✓, destello y marca en la placa.
# Las cues de video.json van sin tildes («si», «detras»…): aquí se buscan en tiempos.json sin distinguirlas (el «at» de
# compose.py las distingue). Nada con ataque seco: todo entra con un fundido de milisegundos; el pico real queda en ≈ −8 dBTP.


def sfx_track(path):
    import unicodedata
    import wave
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    L = END + 0.5
    ts = np.arange(N2) / SR
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    cl = lambda x, a=0.0, b=1.0: np.minimum(b, np.maximum(a, x))  # noqa: E731

    def nn(w):
        return "".join(ch for ch in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(ch) != "Mn" and ch.isalnum())

    def wt(line, word, k=1, dflt=None):   # inicio de la k-ésima «word» de la frase «line» (−0,03 s, como las cues)
        hits = [w for w in WORDS if w["line"] == line and nn(w["w"]) == nn(word)]
        return hits[k - 1]["start"] - 0.03 if len(hits) >= k else dflt

    c = {k: wt(v[2], v[0], v[1]) for k, v in Q["cues"].items()}
    falta = [k for k, v in c.items() if v is None]
    if falta:
        raise KeyError(f"cues sin palabra en tiempos.json: {falta}")

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def media(x, k):                      # media móvil rápida (k muestras)
        k = max(1, int(k))
        s = np.cumsum(np.concatenate([np.zeros(k), x, np.zeros(k)]))
        return ((s[k:] - s[:-k]) / k)[k // 2: k // 2 + len(x)]

    bub, acierto = _onset(_load("burbuja")), _onset(_load("acierto"))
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

    def zumbido(t0, dur, f0, f1, db=-36):  # una aguja que gira: zumbido suave (barrido de tono) y un tic al pararse
        t = _t(dur)
        u = cl(t / dur)
        f = f0 + (f1 - f0) * (1 - (1 - u) ** 2)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
        y *= np.sin(np.pi * u) ** 0.6
        put(mono(y), t0, db, dur, 0.02, 0.06)
        tk(t0 + dur * 0.92, db + 2, f1 > f0)

    # ---- tiempos de la escena (setupTimes, valor y xrDe en web/manometros_real.js; claves de web/camara.js)
    bc1 = c["tres"] + 0.4
    ba1 = c["roto"] + 3.0
    bpE = c["detras"] + 0.1
    bp1 = bpE + 1.2
    bp0 = bpE - 3.0
    ph0 = bp1 + 0.1
    tema = c["estudiado"] - 0.05
    placa = c["elite"] - 0.3
    baja = wt(1, "baja", 1, c["cero"] - 0.45)
    xr0, xr1 = c["manovacuometro"] + 0.35, c["cero2"]           # el mangote en rayos X
    tl = c["aspiracion"] + 0.23                                  # la cámara, encima del agua

    # 1 · EL AGUA QUE CHUPA EL MANGOTE: rumor grave que respira (fuerte a ras del agua al principio y en la vuelta por encima del
    #     depósito; de fondo en los relojes), el remolino que gira (soplido que late a la vuelta de la espuma) y algún borboteo
    wr = np.random.default_rng(31).standard_normal(N2)
    rumor = media(wr, 90) - media(wr, 900)
    rumor *= (1 + 0.35 * np.sin(2 * np.pi * 0.7 * ts)) / (np.abs(rumor).max() + 1e-9)
    cerca = (1 - sm(0.9, c["aguja"], ts)) + 0.8 * sm(xr0, tl, ts) * (1 - sm(tl + 0.4, xr1 + 0.2, ts))
    kr = 0.22 + 0.78 * cerca
    _put(amb, mono(rumor * 10 ** (-30 / 20) * 2.2 * kr * sm(0.0, 0.06, ts)), 0.0)
    rem = mono(hiss(3.0, 9)) * (1 + 0.5 * np.sin(2.3 * _t(3.0)))[:, None]
    put(rem, 0.0, -38, c["aguja"] + 0.3, 0.02, 0.8)
    put(rem, tl - 0.7, -40, 1.6, 0.4, 0.6)
    for t0, pp in [(0.35, 0.55), (1.05, 0.5), (1.7, 0.6), (tl - 0.35, 0.55), (tl + 0.25, 0.5)]:
        put(_pitch(bub, pp), t0, -36, 0.25, 0.01, 0.12)

    # 2 · LAS AGUJAS: el azul baja de 0 (y se queda temblando en el rojo); el verde sube a 8; el morado, a 40
    zumbido(baja, c["cero"] + 0.1 - baja, 760.0, 430.0, -35)
    zumbido(c["verde"] - 0.02, 0.62, 420.0, 820.0, -35)
    zumbido(c["morado"] - 0.02, 0.62, 440.0, 900.0, -35)
    zumbido(c["eso"], 0.45, 520.0, 450.0, -40)                   # «por eso baja de 0»: baja otro poco

    # 3 · RAYOS X: se ve el agua subir por el mangote (corre por dentro) y se apaga al volver al azul
    put(_pitch(w2, 1.1), xr0 - 0.05, -35, 0.6, 0.02, 0.25)
    put(mono(hiss(xr1 - xr0, 4)), xr0, -36, xr1 - xr0, 0.3, 0.4)
    put(agua, xr0 + 0.1, -38, xr1 - xr0 - 0.1, 0.3, 0.4)
    put(_pitch(w2, 0.95), xr1 - 0.45, -38, 0.5, 0.02, 0.2)

    # 4 · la cámara: sube por el mangote, se abre a los tres relojes, va al verde, al morado, vuelve al azul, baja por el mangote,
    #     da la vuelta encima del agua, sube al azul y se retira hacia la acera (el del móvil)
    put(_pitch(wh, 0.7), 0.6, -33, 1.5, 0.1, 0.45)
    put(_pitch(wh, 0.85), c["aguja"] - 0.3, -33, 1.0, 0.05, 0.35)
    put(_pitch(wh, 0.8), c["tres"] - 0.25, -32, 1.0, 0.05, 0.35)
    put(_pitch(w2, 1.0), c["verde"] - 0.35, -36, 0.7, 0.05, 0.3)
    put(_pitch(w2, 1.05), c["morado"] - 0.35, -36, 0.7, 0.05, 0.3)
    put(_pitch(wh, 0.9), c["azul"] - 0.2, -33, 0.9, 0.05, 0.35)
    put(_pitch(wh, 0.75), c["manovacuometro"] + 0.4, -32, 1.3, 0.1, 0.4)
    put(_pitch(wh, 0.85), tl + 0.15, -32, 1.2, 0.08, 0.4)
    put(_pitch(wh, 0.8), c["detras"] - 0.8, -31, 1.5, 0.1, 0.45)

    # 5 · los rótulos: el gancho, «esta aguja», «baja de 0»; la pregunta, la «?», sí/no, comenta; 3 relojes (1·2·3); el verde, el
    #     morado y el azul con sus nombres; el chip de la aspiración; «por eso baja de 0», el chip «bajo 0 = aspirando» y la
    #     respuesta ✓; la frase del examen
    pop(c["bomba"] - 0.08, 0.9, -29)
    pop(c["aspirando"] - 0.08, 1.0, -31)
    pop(c["aguja"] - 0.08, 0.85, -29)
    pop(baja, 0.75, -28)
    pop(c["roto"] - 0.08, 1.0, -27)
    tk(c["roto"] + 0.05, -33, False)
    tk(c["si"] - 0.06, -34)
    tk(c["no"] - 0.06, -34, False)
    pop(c["comenta"] - 0.1, 1.0, -28)
    pop(c["respuesta"] - 0.1, 1.04, -31)
    pop(c["tres"] - 0.08, 0.95, -28)
    for i in range(3):
        tk(c["tres"] - 0.05 + i * 0.16, -33)
    pop(c["diferenciarlos"] - 0.08, 1.05, -31)
    pop(c["verde"] - 0.08, 0.9, -28)
    tk(c["baja"] - 0.06, -35)
    pop(c["morado"] - 0.08, 0.95, -28)
    tk(c["alta"] - 0.06, -35)
    pop(c["azul"] - 0.08, 1.0, -28)
    pop(c["manovacuometro"] - 0.08, 0.9, -29)
    pop(c["aspiracion"] - 0.08, 1.05, -30)
    pop(c["eso"] - 0.08, 0.95, -28)
    pop(c["cero2"] - 0.1, 0.75, -29)
    bien(c["noroto"] + 0.1, -23)                                         # NO ESTÁ ROTO ✓
    pop(c["detras"] - 0.08, 0.95, -30)
    pop(c["examen"] - 0.08, 1.0, -30)
    tk(c["estudiado"] - 0.06, -34)

    # 6 · la venta: el bombero enseña el móvil; el toque y la página nueva dentro del móvil; la placa, el temario y el precio
    tk(tema - 0.3, -31)
    put(_pitch(wh, 1.45), tema - 0.05, -36, 0.45, 0.02, 0.2)
    put("destello", placa, -26, 1.2, 0.004, 0.4)
    pop(c["temario"] - 0.1, 1.0, -30)
    pop(c["escape"] - 0.08, 0.95, -32)
    put("marca", c["precio"] - 0.08, -27, 0.8, 0.004, 0.3)

    # 7 · los pasos: el del rollo por la acera, el del otro lado de la autobomba y el del móvil (más cerca cuando la cámara lo sigue)
    put(_pitch(pasos, 0.95), 0.0, -44, bc1 - 0.2, 0.3, 0.4)
    put(_pitch(pasos, 1.05), 0.2, -47, ba1 - 0.4, 0.3, 0.4)
    kp = [(0.0, 0.35), (bpE - 0.3 - (bp0 + 0.2), 0.35), (bpE + 0.2 - (bp0 + 0.2), 1.0), (bp1 - (bp0 + 0.2), 1.0)]
    _put(out, _env(_tramo(_to(_pitch(pasos, 1.0), -40), bp1 - bp0, 0.3, 0.3), kp), bp0 + 0.2)

    # 8 · ambiente: la calle y el motor de la autobomba (la bomba aspirando), todo el vídeo; baja un poco con el móvil
    tt = np.linspace(0, L, 900)
    kc = 1 - 0.45 * sm(ph0 - 0.2, ph0 + 0.8, tt)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -40), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -42), list(zip(tt, kc))), 0.0)

    # el fondo baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.45 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    fo = 1 - sm(END - 0.35, END, ts)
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
