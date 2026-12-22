# Efectos de «¿Qué manguera subes?» (las mangueras de 25, 38, 45 y 70 de la ficha de Adrián del martes 22 y la venta del
# temario Élite). compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp,
# _t, tick, hiss, at, Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/diametros_real.js (setupTimes): cada sonido
# empieza cuando sale en pantalla lo que lo produce y se apaga cuando acaba. De assets/sfx (copiados de bomberados_racor y
# bomberados_hemorragias, hechos con ElevenLabs): la calle, el motor de la autobomba, el fuego que crepita arriba, una sirena
# lejos al empezar, los pasos (corriendo y andando), el agua que entra en las mangueras, el metal de la llave del hidrante, un
# toque suave al salir cada rótulo, «acierto» en el ✓ de la de 38 y al terminar la descarga, el móvil, el PDF y la placa.
# Sintetizado aquí: el roce de la manguera arrastrada por el asfalto y el carraco de la devanadera al soltar la de 25.
# Nada con ataque seco: todo entra con un fundido de milisegundos y el pico real queda por debajo de −1 dBTP.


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
    rng = np.random.default_rng(22)

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def wt(w, k, line, d):                # la palabra k-ésima de la línea (como wt() en la escena), o d si no está
        try:
            return at((w, k, line)) + 0.03
        except KeyError:
            return d
    bub, toque, acierto = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("acierto"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    pasos, agua, llave = _onset(_load("pasos")), _onset(_load("agua")), _onset(_load("llave"))

    def put(x, t0, db, dur, fi=0.006, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def pop(t0, pp=1.0, db=-27):          # sale un rótulo: toque suave
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.003, 0.05)

    def tk(t0, db=-33, hi=True):
        put(mono(tick(hi)), t0, db, 0.05, 0.002, 0.02)

    def bien(t0, db=-25):                 # el ✓
        put(acierto, t0 - 0.01, db, 0.9, 0.004, 0.3)

    def correr(t0, t1, db, pp=1.0):       # pasos: corriendo (pp > 1, más rápidos) o andando
        if t1 > t0 + 0.1:
            put(_pitch(pasos, pp), t0, db, t1 - t0, 0.08, 0.25)

    def arrastre(d, paso=1.6, seed=3):    # la manguera por el asfalto: roce grave a tirones, al ritmo de los pasos
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        x = (_lp(w, 4) - _lp(w, 60)) * (0.45 + 0.55 * np.abs(np.sin(np.pi * paso * t)) ** 0.7)
        return mono(x * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.3))

    def carraca(d, f0=11.0, f1=5.0):      # la devanadera girando: clics que se espacian al frenar
        x = np.zeros(len(_t(d)))
        tt, k = 0.0, mono(tick(False))[:, 0] * 0.8
        while tt < d - 0.05:
            i = int(tt * SR)
            x[i:i + len(k)] += k[: len(x) - i]
            tt += 1.0 / (f0 + (f1 - f0) * tt / d)
        return mono(x)

    def flujo(d, seed=5):                 # el agua corriendo dentro de una manguera llena: rumor grave que respira
        t = _t(d)
        w = np.random.default_rng(seed).standard_normal(len(t))
        x = (_lp(w, 8) - _lp(w, 90)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.7 * t))
        return mono(x * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4))

    # ---- tiempos de la escena (setupTimes en diametros_real.js)
    b1run = c["d25"] - 0.45
    b1put = c["menos"] + 0.25
    b1walk = b1put + 0.55
    b2drag = (c["menos"] + c["d45"]) / 2 - 0.4
    b2fin = c["alimentacion"] - 0.4
    b3d = c["ojo"] - 8.0
    gira = c["ojo"] - 0.95 + 1.05
    abre = gira + 0.45
    b3atras = c["alimentacion"] + 0.5
    c38 = c["d38"] - 1.1
    b4av = c["d38"] + 0.05
    b1av = b4av + 1.25
    c45 = b2fin + 0.6
    ph0 = c["dominarlo"] - 0.3
    dl = c["temario"] - 0.05
    dl1 = c["elite"] + 0.45
    pdf = dl1 + 0.2
    placa = c["elaborado"] - 0.35
    tt = np.arange(0, L, 0.05)

    # 1 · ALARMA: los dos de la de 38 llegan corriendo; los rótulos del gancho
    correr(0.0, 2.4, -31, 1.3)
    put(arrastre(2.3, 2.2, 1), 0.05, -41, 2.3, 0.1, 0.3)        # la de 38 detrás de ellos
    pop(0.03, 0.85, -29)                                             # ¡FUEGO EN UN PISO!
    pop(c["manguera"] - 0.15, 0.95, -28)                             # las cuatro bocas
    for i in range(4):
        tk(c["manguera"] - 0.05 + 0.09 * i, -38)
    pop(wt("qué", 1, 1, c["manguera"] - 0.2) - 0.1, 1.05, -29)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["letra"] - 0.08, -35)
    tk(c["respuesta"] - 0.1, -36)
    correr(3.0, 5.6, -36, 1.25)                                      # el de la de 25 vuelve a la autobomba
    correr(b3d + 6.2, b3d + 7.0, -41, 1.0)                           # el del hidrante, a la llave
    # 2 · «la más grande…»: el hidrante abre y la de 70 se hincha hasta la autobomba
    pop(c["ojo"] - 0.1, 0.9, -28)
    pop(c["ojo"] + 0.1, 1.1, -31)                                    # D · 70 mm
    for n in range(14):                                              # cada golpe de 90° de la llave (lejos en la 2, cerca en la 5)
        t0 = gira + n
        if t0 > b3atras - 0.4:
            break
        cerca = c["d70"] - 0.1 < t0 < b3atras
        put(_pitch(llave, 0.78 + 0.04 * (n % 3)), t0 + 0.05, -33 if cerca else -42, 0.5, 0.01, 0.2)
    put(agua, abre, -30, 3.0, 0.15, 0.8)                             # el agua entra a chorro y la hincha
    put(flujo(3.2), abre + 0.2, -34, 3.2, 0.3, 0.6)
    # 3 · la de 25: la devanadera suelta, corre con ella y la deja en el suelo
    pop(c["d25"] - 0.1, 0.95, -28)
    correr(b1run, b1run + 2.6, -30, 1.35)
    put(carraca(2.3), b1run + 0.05, -37, 2.3, 0.01, 0.3)
    put(arrastre(2.5, 2.4, 2), b1run + 0.1, -38, 2.5, 0.1, 0.3)
    put(_pitch(llave, 1.4), b1put + 0.15, -38, 0.3, 0.005, 0.15)     # la lanza en el suelo
    correr(b1walk, b1walk + 2.1, -37, 1.0)
    tk(c["menos"] - 0.06, -34)
    # 4 · la de 45: al hombro y arrastrándola, despacio
    pop(c["d45"] - 0.1, 0.95, -28)
    correr(b2drag, b2fin, -33, 0.88)
    put(arrastre(b2fin - b2drag, 1.1, 4), b2drag, -31, b2fin - b2drag, 0.2, 0.4)
    tk(c["cuesta"] - 0.06, -34)
    # 5 · la de 70 llena: grandes caudales, alimentación (el agua corre hacia la autobomba)
    pop(c["d70"] - 0.1, 0.9, -28)
    put(flujo(b3atras - c["d70"] + 0.6, 6), c["d70"] - 0.2, -36, b3atras - c["d70"] + 0.6, 0.4, 0.6)
    correr(b3atras, b3atras + 1.0, -38, 0.95)
    # 6 · la de 38 se carga y los dos entran por el portal
    put(agua, c45, -42, 1.6, 0.1, 0.5)                               # la de 45 se carga (lejos)
    put(agua, c38, -36, 1.8, 0.1, 0.6)                               # la de 38 se carga: el agua llega a la lanza
    pop(c["d38"] - 0.1, 0.9, -27)
    bien(c["d38"] + 0.12, -24)                                       # B · 38 mm ✓
    pop(c["equilibrio"] - 0.15, 1.05, -29)
    for k in ("manejo", "peso", "caudal6", "lineas"):
        tk(c[k] - 0.06, -37)
    correr(b4av, c["ataque"] + 0.9, -36, 1.0)
    correr(b1av, b1av + 5.6, -39, 1.05)
    put(arrastre(c["ataque"] + 0.9 - b4av, 1.2, 5), b4av, -40, c["ataque"] + 0.9 - b4av, 0.2, 0.4)
    # 7 · la tabla: entra fila a fila; la de 38 destaca
    put(_pitch(w2, 0.9), c["depende"] - 0.35, -36, 0.45, 0.01, 0.15)
    for j in range(4):
        tk(c["depende"] - 0.3 + j * 0.12, -37)
    pop(c["intervencion"] - 0.1, 1.0, -30)
    bien(c["destaca"], -29)
    # 8 · el móvil sube; los apuntes; la descarga; el PDF con la ficha; la placa y el precio
    put(_pitch(wh, 0.65), ph0, -33, 0.7, 0.02, 0.25)
    t0 = ph0 + 0.6
    while t0 < dl - 0.1:
        tk(t0, -41, False)
        t0 += max(0.08, 0.24 - 0.05 * (t0 - ph0))
    put(_pitch(toque, 1.25), dl - 0.03, -33, 0.25, 0.003, 0.1)
    bien(dl1, -29)
    tk(pdf - 0.22, -31)
    put(_pitch(w2, 1.5), pdf, -36, 0.35, 0.01, 0.12)
    put("destello", placa - 0.12, -26, 0.6, 0.004, 0.2)
    put("marca", placa - 0.1, -26, 1.0, 0.004, 0.25)
    pop(c["porbomberos"] - 0.08, 1.05, -30)
    pop(c["precio"] - 0.08, 1.1, -28)
    pop(c["euros"] - 0.1, 1.0, -30)

    # ---- el FONDO: la calle, el motor de la autobomba, el fuego arriba y una sirena lejos al empezar (bajan con el móvil)
    movil = sm(ph0 - 0.2, ph0 + 0.8, tt)
    kc = sm(0.0, 0.08, tt) * (1 - 0.55 * movil)
    bomba = 1 + 0.4 * sm(abre, abre + 1.0, tt)                       # con el hidrante abierto, la bomba trabaja más
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -41), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -44), list(zip(tt, kc * bomba))), 0.0)
    _put(amb, _env(_to(_loop(_load("fuego"), L), -40), list(zip(tt, kc * (1 - 0.35 * sm(c["ojo"], c["ojo"] + 1.0, tt))))), 0.0)
    _put(amb, _env(_to(_load("sirena"), -37), [(0, 1), (2.6, 0.7), (4.0, 0.0)]), 0.0)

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
