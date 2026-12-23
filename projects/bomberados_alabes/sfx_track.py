# Efectos de «¿Cóncavo o convexo?» (los álabes del rodete de la bomba de la autobomba, ficha de Adrián del miércoles 23, y la
# venta del temario Élite). compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop,
# _env, _lp, _t, tick, hiss, at, Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/alabes_real.js (setupTimes y
# omega): cada sonido empieza cuando sale en pantalla lo que lo produce.
# Sintetizado aquí: el silbido de la bomba (sube y baja con el giro del rodete), el barrido de cada álabe que pasa junto a la
# cámara al empezar, el rumor del agua dentro de la voluta, el «muac» del beso, el ✗ de la palma y el chorro de la purga y de la
# lanza (con hiss). De assets/sfx (copiados de bomberados_diametros): la calle, el motor, el fuego, los pasos, el agua, la llave,
# whoosh, un toque suave al salir cada rótulo, «acierto» en los ✓, destello y marca en la placa.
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

    def sm(a, b, x):
        k = cl((np.asarray(x, float) - a) / (b - a))
        return k * k * (3 - 2 * k)

    def wt(w, k, line, d):                # la palabra k-ésima de la línea (como wt() en la escena), o d si no está
        try:
            return at((w, k, line))
        except KeyError:
            return d

    def media(x, k):                      # media móvil rápida (k muestras)
        k = max(1, int(k))
        s = np.cumsum(np.concatenate([np.zeros(k), x, np.zeros(k)]))
        return ((s[k:] - s[:-k]) / k)[k // 2: k // 2 + len(x)]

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

    # ---- tiempos de la escena (setupTimes en alabes_real.js)
    a1 = c["alabe"] - 0.4
    b0 = c["alabe"] + 0.3
    b1 = c["comenta"] + 0.45
    mid = 0.5 * (b0 + b1)
    c1 = c["final"] + 0.5
    purga0, purga1 = c1 + 0.3, c["regla"] + 1.15
    bp0 = c1 + 0.3
    mano0 = wt("piensa", 1, 3, c["beso3"] - 0.75) - 0.05
    palma0, dorso0 = c["palma"] - 0.5, c["conbeso"] - 0.62
    beso0, beso1 = c["conbeso"] - 0.32, c["conbeso"] + 0.06
    morf0 = c["alabes5"] - 0.2
    vuela0 = morf0 + 0.55
    vuela1 = vuela0 + 0.7
    glow = vuela1 - 0.1
    llena = max(vuela1 + 0.05, c["agua5"] - 0.15)
    chorro = llena + 0.95                 # la manguera de ataque mide ~7,4 m y el agua corre por ella a 9 m/s
    ph0 = c["detras"] + 0.3
    aviso, pdf = c["estudiado"] - 0.7, c["estudiado"] + 0.35
    placa = c["elite"] - 0.3
    tt = np.arange(0, L, 0.05)
    ts = np.arange(N2) / SR

    # ---- el giro del rodete (omega en vueltas/s, como en la escena) y el ángulo del álabe 0
    tr = [(-99, .2), (a1 - .25, .2), (b0, .015), (b1 - .2, .015), (c1 - .3, .7), (c1 + .8, 1.6), (vuela0 - 1.2, 1.6),
          (vuela0 - .3, .12), (vuela1 + .1, .12), (glow + .2, .3), (llena + .8, .3), (chorro + .6, 1.2), (999, 1.2)]
    tk_, wk_ = np.array([a for a, _ in tr]), np.array([b for _, b in tr])

    def omega(t):
        i = np.clip(np.searchsorted(tk_, t) - 1, 0, len(tk_) - 2)
        u = cl((t - tk_[i]) / np.maximum(1e-3, tk_[i + 1] - tk_[i]))
        return wk_[i] + (wk_[i + 1] - wk_[i]) * u * u * (3 - 2 * u)
    om = omega(ts)
    vueltas = np.cumsum(om) / SR                                     # vueltas desde t = 0

    # 1 · DENTRO DE LA BOMBA: cada álabe que pasa junto a la cámara (su punta cruza los 200°) suena como un barrido con silbido
    Bk, R1, R2 = 1.033, 0.062, 0.198
    medio, punta = -Bk * np.log(0.13 / R1), -Bk * np.log(R2 / R1)
    i_mid = int(mid * SR)
    th = 2 * np.pi * (vueltas - vueltas[i_mid]) + np.radians(133) - medio   # TH(t)
    fase = (th + punta - np.radians(200)) / (2 * np.pi / 6)
    pasa = np.nonzero(np.diff(np.floor(fase[: int((b0 + 0.3) * SR)])) > 0)[0] / SR

    def barrido(d=0.62, seed=0):          # el álabe llega (sube el ruido de agua y un silbido que baja como un Doppler)
        t = _t(d)
        k = t / d
        a = np.where(k < 0.68, (k / 0.68) ** 2.2, np.exp(-(k - 0.68) * 14))
        w = np.random.default_rng(seed).standard_normal(len(t))
        ruido = media(w, 5) - media(w, 40)
        f = 1250 - 430 * sm(0.55, 0.8, k)
        ph = 2 * np.pi * np.cumsum(f) / SR
        silbo = np.sin(ph) + 0.3 * np.sin(2 * ph + 0.4)
        return mono((ruido * 1.4 + silbo * 0.22) * a)
    for n, tp in enumerate(pasa):
        if tp < 0.2 or tp > b0 + 0.2:
            continue
        lejos = 1.0 if tp < a1 + 0.1 else 0.55
        put(barrido(seed=n), tp - 0.68 * 0.62, -27 - 8 * (1 - lejos), 0.62, 0.01, 0.05)

    # el silbido continuo de la bomba (su tono sube con el giro) con el pulso de los álabes, y el rumor del agua en la voluta
    kd = 1 - sm(c1 - 0.3, c1 + 0.3, ts)                              # 1 dentro, 0 fuera
    f = 230 + 430 * cl(om / 1.6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    pulso = 1 + 0.45 * np.sin(2 * np.pi * 6 * vueltas) ** 2
    silbido = (np.sin(ph) + 0.45 * np.sin(2 * ph + 0.3) + 0.2 * np.sin(3 * ph + 1.1)) * pulso
    g_sil = (10 ** (-30 / 20)) * kd + (10 ** (-44 / 20)) * (1 - kd) * (0.6 + 0.4 * cl(om / 1.2))
    _put(amb, mono(silbido * g_sil * sm(0.0, 0.05, ts)), 0.0)
    w = np.random.default_rng(23).standard_normal(N2)
    rumor = media(w, 90) - media(w, 900)
    rumor *= (1 + 0.25 * np.sin(2 * np.pi * 0.4 * ts)) / (np.abs(rumor).max() + 1e-9)
    _put(amb, mono(rumor * 10 ** (-30 / 20) * 2.5 * kd * (0.7 + 0.3 * cl(om / 0.7)) * sm(0.0, 0.05, ts)), 0.0)
    rng = np.random.default_rng(7)
    t0 = 0.15
    while t0 < c1 - 0.2:                                             # burbujas sueltas
        put(_pitch(bub, 0.6 + 0.5 * rng.random()), t0, -41 - 4 * rng.random(), 0.12, 0.003, 0.05)
        t0 += 0.35 + 0.6 * rng.random()
    pop(c["dentro"] - 0.08, 0.85, -28)                               # 💧 DENTRO DE LA BOMBA
    # 2 · el álabe de cerca: A cóncavo, B convexo, el sentido de giro, comenta A o B
    pop(c["alabe"] - 0.1, 0.95, -28)
    put(_pitch(w2, 0.8), b0 - 0.55, -36, 0.8, 0.02, 0.3)             # la cámara se posa encima del álabe
    pop(c["concavo"] - 0.08, 1.0, -27)
    pop(c["convexo2"] - 0.08, 1.08, -27)
    pop(c["comenta"] - 0.1, 1.0, -28)
    tk(c["letraA"] - 0.06, -35)
    tk(c["letraB"] - 0.06, -35)
    pop(c["respuesta"] - 0.1, 1.04, -30)
    # 3 · sale con el agua por la voluta y la boca del costado; el chorro de la purga cae al asfalto
    put(agua, b1 - 0.1, -30, c1 - b1 + 0.5, 0.25, 0.3)
    put(_pitch(wh, 0.75), c1 - 0.75, -29, 0.9, 0.05, 0.3)
    put(mono(hiss(purga1 - purga0 + 0.3, 3)), purga0, -31, purga1 - purga0 + 0.3, 0.03, 0.3)
    put(agua, purga0 + 0.25, -38, purga1 - purga0, 0.1, 0.3)         # el agua salpicando en el suelo
    put(_pitch(pasos, 1.0), bp0 + 0.2, -40, 2.3, 0.1, 0.3)            # el bombero va al panel
    put(_pitch(llave, 1.15), bp0 + 2.75, -38, 0.35, 0.005, 0.15)      # la palanca
    # 4 · la mano: la regla, la palma (✗) y el dorso con el beso (✓)
    pop(c["regla"] - 0.1, 0.95, -28)
    put(_pitch(w2, 1.0), mano0 - 0.1, -31, 0.7, 0.02, 0.25)          # aparece la mano
    put(_pitch(wh, 1.25), palma0, -36, 0.5, 0.02, 0.2)                # enseña la palma
    pop(c["palma"] - 0.08, 0.95, -27)

    def mal(d=0.34):                      # ✗: dos notas graves
        t = _t(d)
        fr = np.where(t < 0.15, 233.0, 185.0)
        p = 2 * np.pi * np.cumsum(fr) / SR
        y = media(np.sign(np.sin(p)) * 0.5 + np.sin(p) * 0.5, 8)
        g = np.where(t < 0.15, cl(t / 0.006) * cl((0.15 - t) / 0.01), cl((t - 0.17) / 0.006) * cl((d - t) / 0.04))
        return mono(y * g)
    put(mal(), c["sentido"] - 0.05, -30, 0.34, 0.003, 0.03)
    put(_pitch(wh, 1.1), dorso0, -35, 0.6, 0.02, 0.2)                 # gira: el dorso

    def muac():                           # el beso: un «mmm» corto y el chasquido de los labios
        d = 0.36
        t = _t(d)
        hum = (np.sin(2 * np.pi * 205 * t) + 0.4 * np.sin(2 * np.pi * 410 * t)) * cl(t / 0.04) * cl((0.17 - t) / 0.03) * 0.25
        y = hum.copy()
        for t1, f0, f1, g in [(0.17, 1900, 700, 1.0), (0.215, 1300, 900, 0.35)]:
            u = np.maximum(t - t1, 0.0)
            on = (t >= t1).astype(float)
            fr = f0 + (f1 - f0) * cl(u / 0.03)
            p = 2 * np.pi * np.cumsum(fr * on) / SR
            y += g * on * np.sin(p) * np.exp(-u / 0.011) * cl(u / 0.0008)
            nz = np.random.default_rng(int(t1 * 1000)).standard_normal(len(t))
            y += g * 0.5 * on * (nz - media(nz, 6)) * np.exp(-u / 0.004)
        return mono(y)
    put(muac(), beso1 - 0.17, -24, 0.36, 0.002, 0.04)
    pop(c["conbeso"] + 0.02, 1.05, -28)
    bien(c["convexo5"] + 0.05, -26)                                  # CON BESO 💋 = CONVEXO ✓
    # 5 · la mano se transforma en álabe y vuela a su sitio; las caras convexas empujan el agua; la lanza
    put("destello", morf0 - 0.05, -30, 0.7, 0.01, 0.25)
    put(_pitch(w2, 0.7), morf0 + 0.1, -34, 0.6, 0.02, 0.2)
    put(_pitch(wh, 0.9), vuela0, -30, 0.75, 0.02, 0.25)
    put(mono(sfx.clack(2)), vuela1 - 0.02, -30, 0.12, 0.001, 0.05)   # encaja en el rodete
    pop(c["alabes5"] - 0.1, 0.95, -29)
    put(_pitch(toque, 1.2), glow, -32, 0.3, 0.003, 0.12)             # se encienden las caras convexas
    pop(glow + 0.1, 1.1, -30)                                        # EMPUJA EL AGUA
    put(agua, llena, -33, chorro - llena + 0.6, 0.15, 0.4)           # el agua llena la manguera
    fin_chorro = ph0 + 1.2
    put(mono(hiss(fin_chorro - chorro, 9)), chorro, -30, fin_chorro - chorro, 0.04, 0.6)
    put(agua, chorro + 0.75, -40, fin_chorro - chorro - 0.75, 0.2, 0.6)   # el agua en la balconera
    pop(c["agua5"] - 0.1, 1.0, -30)
    bien(c["convexo5b"] + 0.05, -24)                                 # B · CONVEXO ✓
    # 6 · el móvil: la pregunta de examen con su cuenta atrás; el aviso del temario y el PDF
    put(_pitch(wh, 0.65), ph0, -33, 0.7, 0.02, 0.25)
    t0 = ph0 + 0.8
    while t0 < aviso - 0.2:
        tk(t0, -42, False)
        t0 += 1.0
    pop(c["pregunta6"] - 0.1, 1.0, -30)
    pop(c["examen"] - 0.1, 1.05, -31)
    put(_pitch(toque, 1.25), aviso - 0.03, -33, 0.25, 0.003, 0.1)
    tk(pdf - 0.22, -31)
    put(_pitch(w2, 1.5), pdf, -36, 0.35, 0.01, 0.12)
    # 7 · la placa y el precio
    put("destello", placa - 0.12, -26, 0.6, 0.004, 0.2)
    put("marca", placa - 0.1, -26, 1.0, 0.004, 0.25)
    pop(c["temario"] - 0.08, 1.0, -31)
    pop(c["escape"] - 0.08, 1.05, -31)
    pop(c["precio"] - 0.08, 1.1, -28)
    pop(c["euros"] - 0.1, 1.0, -30)

    # ---- el FONDO de la calle (entra al salir de la bomba): la ciudad, el motor de la autobomba, el fuego; baja con el móvil
    movil = sm(ph0 - 0.2, ph0 + 0.8, tt)
    kc = sm(c1 - 0.4, c1 + 0.3, tt) * (1 - 0.55 * movil)
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -41), list(zip(tt, kc))), 0.0)
    _put(amb, _env(_to(_loop(_load("motor"), L), -43), list(zip(tt, kc * (1 + 0.3 * sm(chorro, chorro + 0.8, tt))))), 0.0)
    _put(amb, _env(_to(_loop(_load("fuego"), L), -42), list(zip(tt, kc))), 0.0)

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
