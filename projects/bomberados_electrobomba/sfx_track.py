# Efectos de «¿Se para sola?» (la electrobomba, ficha de Adrián del jueves 24, y la venta del temario Élite). compose.py ejecuta
# este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, hiss, at, Q, END,
# WORDS…) y llama a sfx_track(path). Tiempos como en web/electrobomba_real.js (setupTimes, nivel, tGiro): cada sonido empieza
# cuando sale en pantalla lo que lo produce.
# Sintetizado aquí: el zumbido del motor eléctrico de la bomba con su tono SIEMPRE IGUAL (no se regula) y la parada (el tono cae
# en 0,9 s), el rumor y el burbujeo bajo el agua (todo más apagado mientras la cámara está sumergida), el «plof» al salir del agua,
# el chasquido del ⚡, el clic del flotador y el chorro de la manguera en el imbornal (con hiss). De assets/sfx (copiados de
# bomberados_alabes): la calle, el motor de la autobomba, los pasos, el agua, whoosh, un toque suave al salir cada rótulo,
# «acierto» en los ✓, destello y marca en la placa.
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

    def curva(pts):                       # ganancia lineal a partir de puntos (t, dB)
        tt = np.array([p[0] for p in pts]); db = np.array([p[1] for p in pts])
        return 10 ** (np.interp(ts, tt, db) / 20)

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

    # ---- tiempos de la escena (setupTimes en electrobomba_real.js)
    c1 = c["inundado"] + 0.1
    reve = c["sola"] + 0.25
    pie = c["superficie"] - 0.1
    sube = pie + 0.7
    puerta = c["achique"] - 0.12
    baja0 = max(puerta + 0.6, c["velocidad"] - 0.15)
    x1 = c["regula"] - 0.25
    sale = c["laB"] + 0.35
    bh0, bh1 = puerta - 1.9, puerta - 0.25
    bc0 = c["prepara"] - 0.2
    ph0 = c["prepara"] + 0.25
    marca = ph0 + 0.7
    aviso, pdf, pag = c["material"] - 0.45, c["organizado"] + 0.05, c["cientos"] - 0.25
    placa = c["elite"] - 0.3
    corta, PARA = c["corta"], 0.9
    # la cámara bajo el agua: dentro de la bomba y al salir (hasta que asoma), y junto a la bomba (rayos X) hasta que el nivel
    # baja por debajo de ella (las claves de web/camara.js y nivel() de la escena)
    asoma = (c1 + 0.95) + 0.7 * (c["girando"] - (c1 + 0.95))
    zambu = x1 + 0.16
    asoma2 = c["falta"] + 0.59 * (corta - c["falta"])
    kw = sm(-1, -0.9, ts) * (1 - sm(asoma - 0.04, asoma + 0.04, ts)) + sm(zambu - 0.04, zambu + 0.04, ts) * (1 - sm(asoma2 - 0.05, asoma2 + 0.05, ts))
    kd = 1 - sm(c1 - 0.3, c1 + 0.3, ts)                              # 1 dentro de la bomba, 0 fuera

    # 1 · EL MOTOR: zumbido eléctrico de 100 Hz con armónicos y el silbido del rodete; el tono NO cambia (velocidad siempre igual)
    #     y, cuando la boya corta, la velocidad cae a cero en 0,9 s (el tono y el volumen bajan con ella)
    r = 1 - cl((ts - corta) / PARA)
    fase = 2 * np.pi * np.cumsum(r) / SR
    w = np.random.default_rng(5).standard_normal(N2)
    flujo = media(w, 30) - media(w, 260)
    flujo /= np.abs(flujo).max() + 1e-9
    zum = (np.sin(100 * fase) + 0.55 * np.sin(200 * fase + 0.4) + 0.3 * np.sin(300 * fase + 1.3) + 0.14 * np.sin(600 * fase + 0.2)
           + 0.06 * np.sin(1450 * fase) + 0.5 * flujo * (0.8 + 0.2 * np.sin(2 * np.pi * 1.25 * ts)))
    nivel_db = [(0, -26), (c1 - 0.3, -26), (c1 + 0.5, -31), (reve, -36), (c["final"], -37), (c["examen"], -33), (c["motor"], -30),
                (c["lejos"], -34), (pie, -37), (sube, -42), (puerta, -46), (baja0, -45), (x1, -33), (zambu + 0.3, -29), (corta, -29), (END + 1, -29)]
    g_zum = curva(nivel_db) * (r ** 1.3) * sm(0.0, 0.08, ts)
    zum_s = mono(zum * g_zum)
    apagado = np.stack([media(zum_s[:, 0], 22), media(zum_s[:, 1], 22)], axis=1) * 1.6   # bajo el agua: sin agudos
    _put(amb, zum_s * (1 - kw)[:, None] + apagado * kw[:, None], 0.0)
    # el ⚡ al oír «eléctrico»: un chisporroteo corto que recorre el cable
    te = c["electrico"] - 0.1
    tz = _t(0.75)
    zz = np.random.default_rng(9).standard_normal(len(tz))
    chis = (zz - _lp(zz, 3)) * (np.random.default_rng(10).random(len(tz)) < 0.08) * 1.0 + 0.25 * np.sign(np.sin(2 * np.pi * 100 * tz))
    put(mono(chis * np.exp(-tz / 0.35) * cl(tz / 0.004)), te, -31, 0.75, 0.003, 0.2)
    # el clic del flotador (dos chasquidos de relé) y la parada
    put(mono(sfx.clack(4)), corta - 0.02, -27, 0.12, 0.001, 0.05)
    put(mono(sfx.clack(6)), corta + 0.07, -31, 0.12, 0.001, 0.05)
    tk(corta + 0.01, -32, False)

    # 2 · EL AGUA: rumor grave y burbujas mientras la cámara está sumergida; el «plof» al salir
    wr = np.random.default_rng(23).standard_normal(N2)
    rumor = media(wr, 90) - media(wr, 900)
    rumor *= (1 + 0.25 * np.sin(2 * np.pi * 0.4 * ts)) / (np.abs(rumor).max() + 1e-9)
    _put(amb, mono(rumor * 10 ** (-29 / 20) * 2.5 * cl(kw * (0.55 + 0.45 * kd) * (0.4 + 0.6 * r)) * sm(0.0, 0.05, ts)), 0.0)
    rng = np.random.default_rng(7)
    for a0, a1, db in [(0.12, asoma - 0.1, -39), (zambu + 0.1, asoma2 - 0.1, -43)]:
        t0 = a0
        while t0 < a1:                                                 # burbujas sueltas (dentro de la bomba, más)
            put(_pitch(bub, 0.55 + 0.5 * rng.random()), t0, db - 4 * rng.random(), 0.12, 0.003, 0.05)
            t0 += (0.25 if t0 < c1 else 0.45) + 0.5 * rng.random()

    def plof(t0, db=-27):                 # la cámara asoma: «plof» grave que sube y gotas
        t = _t(0.32)
        f = 160 + 520 * (t / 0.32) ** 0.6
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07) * cl(t / 0.004)
        put(mono(y), t0 - 0.03, db, 0.32, 0.002, 0.1)
        put(_pitch(bub, 1.3), t0 + 0.06, db - 9, 0.14, 0.003, 0.05)
        put(agua, t0 - 0.05, db - 9, 0.7, 0.05, 0.35)
    plof(asoma)
    plof(zambu, -31)                                                    # entra al agua junto a la bomba
    plof(asoma2, -32)                                                   # el nivel baja por debajo de la cámara

    # 3 · la manguera echa el agua al imbornal: se oye al subir por la rampa y en la puerta; se acaba cuando la bomba para
    ch0, ch1 = pie + 0.2, min(baja0 + 0.9, corta + 0.7)
    put(mono(hiss(ch1 - ch0 + 0.3, 3)), ch0, -33, ch1 - ch0 + 0.3, 0.6, 0.6)
    put(agua, ch0 + 0.3, -36, ch1 - ch0, 0.5, 0.5)
    put(_pitch(pasos, 1.0), max(bh0, sube - 0.3) + 0.1, -41, bh1 - max(bh0, sube - 0.3), 0.15, 0.25)   # el bombero baja al imbornal
    put(_pitch(pasos, 0.95), bc0 + 0.3, -45, 3.3, 0.2, 0.4)               # el del rollo, por la acera

    # 4 · la cámara: los movimientos rápidos (sale de la bomba, se aleja, sube y baja la rampa, sale a la calle)
    put(_pitch(wh, 0.75), c1 - 0.7, -30, 0.9, 0.05, 0.3)
    put(_pitch(w2, 0.85), c["girando"], -35, 1.2, 0.1, 0.4)
    put(_pitch(wh, 0.9), pie - 0.1, -31, 1.0, 0.05, 0.35)
    put(_pitch(wh, 0.8), baja0 + 0.05, -32, 1.0, 0.05, 0.35)
    put(_pitch(wh, 0.85), sale - 0.1, -31, 1.2, 0.05, 0.4)
    put(_pitch(w2, 1.1), c["motor"] - 0.3, -36, 0.6, 0.02, 0.25)         # rayos X
    put(_pitch(w2, 1.1), x1 - 0.8, -37, 0.6, 0.02, 0.25)

    # 5 · los rótulos: gancho, pregunta, A y B, comenta; lo que sale en examen (1/6 … 6/6) y sus chips; la respuesta
    pop(c["dentro"] - 0.1, 0.85, -28)
    pop(c["garaje"] - 0.08, 0.9, -29)
    pop(c["sinagua"] - 0.08, 1.0, -28)
    tk(c["girando"] - 0.06, -35)
    tk(c["parara"] - 0.06, -35, False)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["letraA"] - 0.06, -35)
    tk(c["letraB"] - 0.06, -35)
    pop(c["respuesta"] - 0.1, 1.04, -30)
    pop(c["sale"] - 0.1, 0.95, -28)
    for n, k in enumerate(["motor", "permite", "generalmente", "principalmente", "velocidad", "entrada"]):
        pop(c[k] - 0.1, 0.92 + 0.04 * n, -28)
    for k in ["electrico", "lejos", "ventilacion", "sumergible", "superficie", "achique", "salida", "axial", "bajas"]:
        tk(c[k] - 0.06, -36)
    pop(c["regula"] - 0.08, 0.8, -30)                                    # el mando tachado
    pop(c["falta"] - 0.1, 1.0, -28)
    pop(c["interruptor"] - 0.08, 0.95, -28)
    tk(c["boya"] - 0.06, -34)
    pop(c["vacio"] - 0.1, 1.05, -29)
    bien(c["laB"])                                                       # B · SE PARA SOLA ✓

    # 6 · el móvil: sube, la B marcada ✓, el aviso del temario, el toque y la ventana nueva, la página; la placa
    put(_pitch(w2, 1.15), ph0 - 0.05, -33, 0.7, 0.02, 0.25)
    bien(marca + 0.05, -30)
    put(_pitch(toque, 1.0), aviso, -27, 0.5, 0.004, 0.2)
    tk(pdf - 0.25, -31)
    put(_pitch(wh, 1.4), pdf - 0.05, -36, 0.45, 0.02, 0.2)
    tk(pag - 0.3, -31)
    put(_pitch(wh, 1.5), pag - 0.05, -37, 0.45, 0.02, 0.2)
    put("destello", placa, -26, 1.2, 0.004, 0.4)
    put("marca", c["precio"] - 0.08, -27, 0.8, 0.004, 0.3)
    pop(c["todo10"] - 0.1, 1.0, -30)

    # 7 · ambiente: la calle y el motor de la autobomba, que entran al acercarse a la puerta y bajan con el móvil
    tt = np.linspace(0, L, 900)
    kc = sm(sube - 0.6, puerta, tt) * (1 - sm(baja0 + 0.2, baja0 + 1.1, tt)) + sm(sale + 1.0, sale + 2.2, tt)
    movil = sm(ph0 - 0.2, ph0 + 0.8, tt)
    kc = kc * (1 - 0.5 * movil)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -40), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -44), list(zip(tt, kc))), 0.0)
    # el garaje: un eco grave muy bajo mientras la cámara está abajo y fuera del agua
    kg = (1 - kd) * (1 - kw) * (1 - sm(sube - 0.3, puerta, ts)) * (1 - sm(sale + 0.6, sale + 1.8, ts)) + sm(baja0 + 0.3, baja0 + 0.9, ts) * (1 - sm(x1 - 0.3, x1 + 0.2, ts)) * (1 - kw)
    wg = np.random.default_rng(31).standard_normal(N2)
    eco = media(wg, 300) - media(wg, 2400)
    eco /= np.abs(eco).max() + 1e-9
    _put(amb, mono(eco * 10 ** (-38 / 20) * 2 * cl(kg)), 0.0)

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
