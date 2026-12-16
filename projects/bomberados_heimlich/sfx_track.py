# Efectos de «¿Dónde va el puño?» (maniobra de Heimlich, ficha de Adrián del martes 15). compose.py ejecuta este archivo
# con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, _lp, _t, tick, at, Q, END, WORDS…) y llama a
# sfx_track(path). Tiempos como en web/heimlich_real.js (setupTimes): cada sonido empieza cuando empieza en pantalla lo que
# lo produce. Sintetizados aquí: los pasos del bombero en el hormigón, el roce de las mangas al rodear la cintura, el guante
# que agarra el puño, el golpe sordo de cada compresión con el aire que ella suelta, el aire que sube por la tráquea en el
# esquema, el soplo con el que sale el trozo y su toque en el suelo, la respiración de alivio, la aguja de FUERZA que baja y
# el ambiente del patio (viento, pájaros lejos y la ciudad de fondo). De assets/sfx (copiados de la manta): los toques de
# los rótulos, los whoosh, los folios, el destello y la placa de Élite Bomberos. Nada con ataque seco: todo entra con un
# fundido de unos milisegundos y la pista se deja con el pico real por debajo de −1 dBTP.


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

    def caja(x, k):                       # media móvil rápida (paso bajo) para ventanas largas
        k = max(1, int(k))
        cs = np.cumsum(np.concatenate([np.zeros(1), x]))
        y = (cs[k:] - cs[:-k]) / k
        return np.concatenate([np.full(k // 2, y[0]), y, np.full(len(x) - len(y) - k // 2, y[-1])])[:len(x)]
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.006, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def ruido(seed, d):
        return np.random.default_rng(seed).standard_normal(len(_t(d)))

    def banda(w, a, b):                   # ruido de banda (resta de dos medias móviles: a < b muestras)
        return _lp(w, a) - _lp(w, b)

    def reson(x, f, q=8.0):              # resonador de dos polos (formante): da «voz» al ruido del aire
        r = np.exp(-np.pi * f / q / SR)
        a1, a2 = 2 * r * np.cos(2 * np.pi * f / SR), -r * r
        y = np.zeros(len(x)); y1 = y2 = 0.0
        for i, v in enumerate(x):
            y0 = v + a1 * y1 + a2 * y2
            y[i] = y0; y2, y1 = y1, y0
        return y * (1 - r)

    def pop(t0, pp=1.0, db=-26):          # aparece un rótulo
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.002, 0.05)

    def tk(t0, db=-32):
        put(mono(tick(True)), t0, db, 0.05, 0.002, 0.02)

    # ---- tiempos de la escena (setupTimes en heimlich_real.js)
    fuerte = [c["fuerte"] + 0.02, c["rapido"] + 0.02]
    pulm = [c["comprime"] + 0.05, c["aire"] + 0.02]
    t2 = c["salga"] + 0.02
    t0c = min(c["hasta"] - 0.22, t2 - 0.92)
    cuenta = [t0c, (t0c + t2) / 2, t2]
    sale = cuenta[2] + 0.1
    alivio0 = sale + 0.6
    paso0 = c["detras"] - 0.18
    paso1 = paso0 + max(0.6, min(0.8, c["rodeando"] + 0.1 - paso0))
    pico = lambda t: t + 0.08              # noqa: E731  el puño llega al fondo de la compresión (pulsoJ)
    vv, y0, g0 = 0.45, 1.45, 9.8           # el trozo (animarTrozo): cae al suelo y rebota una vez
    toca1 = sale + (vv + (vv * vv + 2 * g0 * (y0 - 0.011)) ** 0.5) / g0
    toca2 = toca1 + 2 * 0.55 / g0
    tt = np.arange(0, L, 0.05)

    # ---- sonidos sintetizados
    def paso_bota(seed):                  # bota en hormigón: golpe blando y un roce
        t = _t(0.22); w = ruido(seed, 0.22)
        y = np.sin(2 * np.pi * 95 * t * (1 - 0.6 * t)) * np.exp(-t / 0.035) + banda(w, 6, 40) * np.exp(-t / 0.05) * 1.6
        return y * np.minimum(1, t / 0.004)

    def roce(seed, d):                    # mangas del chaquetón que rozan (tela gruesa)
        t = _t(d); w = ruido(seed, d)
        a = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 7.3 * t) ** 2)
        return banda(w, 5, 26) * a

    def sordo(seed, f=62, d=0.32):        # la compresión: golpe sordo de cuerpo (grave, con un poco de tela)
        t = _t(d); w = ruido(seed, d)
        y = np.sin(2 * np.pi * f * t * (1 - 0.25 * t)) * np.exp(-t / 0.075) + _lp(w, 24) * np.exp(-t / 0.05) * 2.4
        y += banda(w, 4, 30) * np.exp(-t / 0.03) * 0.35
        return y * np.minimum(1, t / 0.006)

    def jadeo(seed, d=0.26, f=650):       # el aire que se le escapa con cada compresión («¡hh!»)
        t = _t(d); w = ruido(seed, d)
        y = reson(w, f, 5) * 0.8 + banda(w, 2, 12) * 0.25
        return y * np.minimum(1, t / 0.02) * np.exp(-np.clip(t - 0.03, 0, None) / 0.08)

    def ahogo(seed, d=0.42):              # intenta coger aire y no puede: silbido corto y ahogado
        t = _t(d); w = ruido(seed, d)
        f = 1150 + 380 * t / d
        y = sum(reson(w, ff, 14) for ff in (float(f[len(f) // 3]), 2300.0)) * 0.7 + banda(w, 2, 8) * 0.12
        return y * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.2

    def soplo(seed, d=0.5):               # sale el trozo: golpe de aire por la boca (tos)
        t = _t(d); w = ruido(seed, d)
        y = reson(w, 520, 4) * 1.1 + banda(w, 2, 10) * 0.45 + np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.05) * 0.25
        return y * np.minimum(1, t / 0.012) * np.exp(-np.clip(t - 0.04, 0, None) / 0.12)

    def toc(seed, f=820):                 # el trozo toca el hormigón (blando, pequeño)
        t = _t(0.12); w = ruido(seed, 0.12)
        y = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.018) * 0.6 + banda(w, 3, 14) * np.exp(-t / 0.012)
        return y * np.minimum(1, t / 0.003)

    def inspira(seed, d=0.75):            # respira por fin (alivio)
        t = _t(d); w = ruido(seed, d)
        y = reson(w, 900 + 500 * float(np.mean(t / d)), 6) * 0.9 + banda(w, 3, 16) * 0.3
        return y * sm(0, d * 0.7, t) * (1 - sm(d * 0.78, d, t))

    def aire_sube(seed, d):               # el aire que sube por la tráquea (esquema): soplo que sube de tono
        t = _t(d); w = ruido(seed, d)
        k = t / d
        y = banda(w, 2, 9) * (0.4 + 0.6 * k) + reson(w, 500 + 900 * float(k.mean()), 3) * 0.5
        return y * np.sin(np.pi * np.clip(k, 0, 1)) ** 0.8

    def baja(d=0.55):                     # la aguja de FUERZA que baja (tono que desciende, suave)
        t = _t(d)
        f = 880 * 2 ** (-1.2 * t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.minimum(1, t / 0.03) * np.exp(-t / (d * 0.6))

    # ---- 1 · ¿DÓNDE VA EL PUÑO? (el «?», ella sin poder respirar, el bombero que llega con el puño cerrado)
    pop(0.03, 0.95, -25)
    for i, ta in enumerate((0.35, 1.55, 2.85)):
        put(mono(ahogo(10 + i)), ta, -37 - i, 0.42, 0.02, 0.1)
    for i, tp in enumerate((0.3, 0.9)):                                        # sus pasos al llegar (pr(t,−0,3,0,6) y (0,3,0,6))
        put(mono(paso_bota(20 + i)), tp, -33, 0.22, 0.004, 0.06)
    pop(c["puno1"] - 0.08, 1.08, -26); tk(c["puno1"] - 0.06)

    # ---- 2 · MANIOBRA DE HEIMLICH · DETRÁS · RODEA LA CINTURA
    pop(c["maniobra"] - 0.12, 0.92, -25)
    put(_pitch(toque, 1.05), c["maniobra"] - 0.1, -31, 0.4)
    pop(c["heimlich"] - 0.03, 1.15, -29)
    h = (paso1 - paso0) / 2
    for i, tp in enumerate((paso0 + h, paso0 + 2 * h)):                        # se pone detrás (dos pasos)
        put(mono(paso_bota(30 + i)), tp, -33, 0.22, 0.004, 0.06)
    pop(c["detras"] - 0.06, 1.02, -27)
    d = max(0.45, c["cintura"] + 0.2 - (c["rodeando"] - 0.12))
    put(mono(roce(40, d)), c["rodeando"] - 0.12, -33, d, 0.03, 0.12)          # los brazos rodean la cintura
    put(_pitch(w2, 0.8), c["rodeando"] - 0.1, -37, 0.45, 0.02, 0.12)
    pop(c["cintura"] - 0.02, 1.1, -27)

    # ---- 3 · OMBLIGO · ENCIMA DEL OMBLIGO · el puño · LA OTRA MANO, AGARRÁNDOLO
    pop(c["justo"] - 0.12, 1.0, -26)
    put(mono(roce(41, 0.6)), c["puno2"] - 0.05, -36, 0.6, 0.03, 0.15)          # la mano va al centro
    pop(c["encima"] - 0.1, 1.12, -27); tk(c["encima"] - 0.08)
    pop(c["ombligo"] - 0.07, 1.2, -28)                                         # el aro en el puño
    pop(c["otra"] - 0.1, 0.98, -26)
    put(mono(roce(42, 0.5)), c["otra"] - 0.05, -36, 0.5, 0.03, 0.15)
    put(mono(sordo(43, 140, 0.12)), c["agarrandolo"] + 0.1, -35, 0.12, 0.006, 0.05)   # el guante se cierra sobre el puño

    # ---- 4 · HACIA DENTRO Y HACIA ARRIBA (despacio) · FUERTE Y RÁPIDO (dos compresiones) · COMO UNA J
    pop(c["hacia1"] - 0.1, 0.95, -27)
    put(mono(sordo(50, 55, 0.4)), c["dentro"] + 0.05, -31, 0.4, 0.01, 0.15)    # empuja hacia dentro…
    put(_pitch(wh, 1.15), c["arriba"] - 0.02, -33, 0.5, 0.02, 0.15)           # …y hacia arriba
    pop(c["arriba"] - 0.06, 1.1, -28)
    pop(c["fuerte"] - 0.1, 0.9, -26)
    for i, tf in enumerate(fuerte):
        put(mono(sordo(51 + i)), pico(tf) - 0.03, -24, 0.32, 0.006, 0.12)
        put(mono(jadeo(55 + i)), pico(tf) + 0.02, -31, 0.26, 0.02, 0.1)
    put(_pitch(w2, 1.15), c["como"] - 0.05, -31, 0.45, 0.01, 0.15)            # la J se dibuja
    pop(c["j"] - 0.06, 1.2, -26); tk(c["j"] - 0.04)

    # ---- 5 · COMPRIME LOS PULMONES · EL AIRE LO EXPULSA (esquema por dentro)
    pop(c["comprime"] - 0.18, 0.92, -27)
    for i, tp in enumerate(pulm):
        put(mono(sordo(60 + i)), pico(tp) - 0.03, -26, 0.32, 0.006, 0.12)
        put(mono(jadeo(62 + i, 0.22, 600)), pico(tp) + 0.02, -33, 0.22, 0.02, 0.08)
    pop(c["pulmones"] - 0.15, 1.05, -28)
    d = max(0.35, c["expulsa"] + 0.1 - c["aire"])
    put(mono(aire_sube(64, d)), c["aire"] - 0.05, -31, d, 0.03, 0.1)
    put(mono(soplo(65, 0.4)), c["expulsa"] + 0.25, -32, 0.4, 0.01, 0.12)      # el trozo (dibujado) sale por la boca

    # ---- 6 · ×1 ×2 ×3 HASTA QUE SALGA ✓ · O PIERDA LA CONCIENCIA · EN NIÑOS: MENOS FUERZA
    for i, tc in enumerate(cuenta):
        put(mono(sordo(70 + i, 60 + 3 * i)), pico(tc) - 0.03, -23, 0.32, 0.006, 0.12)
        if i < 2:
            put(mono(jadeo(73 + i)), pico(tc) + 0.02, -31, 0.26, 0.02, 0.1)
        pop(tc - 0.02, 1.0 + 0.12 * i, -27); tk(tc, -33)
    put(mono(soplo(76)), sale - 0.02, -24, 0.5, 0.008, 0.15)                   # ¡sale!
    put(mono(toc(77)), toca1, -33, 0.12, 0.003, 0.05)                          # el trozo en el suelo
    put(mono(toc(78, 1020)), toca2, -38, 0.12, 0.003, 0.05)
    put(mono(inspira(79)), alivio0, -31, 0.75, 0.05, 0.15)                     # respira
    pop(sale + 0.55, 1.15, -26); tk(sale + 0.57)                               # FUERA ✓
    pop(c["pierda"] - 0.27, 0.9, -29)
    put(mono(roce(80, 0.7)), sale + 0.6, -38, 0.7, 0.05, 0.2)                  # la suelta
    pop(c["ninos"] - 0.32, 0.95, -25)
    put(_pitch(toque, 0.95), c["ninos"] - 0.3, -31, 0.4)
    put(mono(baja()), c["menos"] - 0.08, -33, 0.55, 0.02, 0.15)               # la aguja de FUERZA baja
    pop(c["fuerza"] - 0.05, 0.85, -29)

    # ---- 7 · ¿LO SABÍAS? · SÍ / NO
    pop(c["lo"] - 0.08, 0.95, -25)
    put(_pitch(toque, 1.1), c["lo"] - 0.06, -30, 0.4)
    pop(c["comenta"] - 0.1, 1.0, -27)
    pop(c["si"] - 0.06, 1.15, -25); tk(c["si"] - 0.04)
    pop(c["no"] - 0.06, 0.95, -25); tk(c["no"] - 0.04)

    # ---- 8 · el tocho de apuntes crece (folios) → ÉLITE BOMBEROS → la ficha del temario → 75 €/mes · TODO DESDE EL MINUTO 1 · PDF
    put(_pitch(wh, 0.7), c["apuntes"] - 0.15, -33, 0.4, 0.01, 0.15)
    dt = max(0.6, c["nunca"] + 0.4 - c["apuntes"])
    put("papeles", c["apuntes"] - 0.1, -31, dt, 0.05, 0.3)
    pop(c["apuntes"] - 0.1, 0.9, -26)
    put(_pitch(golpe, 0.8), c["nunca"] - 0.04, -30, 0.4, 0.004, 0.2)
    put("destello", c["marca"] - 0.12, -25, 0.6, 0.004, 0.2)
    put("marca", c["marca"] - 0.1, -26, 1.0, 0.004, 0.25)
    put(_pitch(w2, 1.3), c["temario"] - 0.15, -31, 0.4, 0.01, 0.15)
    put("papeles", c["temario"] - 0.1, -30, 0.5, 0.01, 0.15)
    for i, k in enumerate(("resumido", "organizado", "actualizado")):
        pop(c[k] - 0.06, 1.05 + 0.08 * i, -26); tk(c[k] - 0.04, -32)
    t = _t(0.9)
    ding = (np.sin(2 * np.pi * 1318.5 * t) + 0.4 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t / 0.25) * 0.5 * np.minimum(1, t / 0.004)
    put(mono(ding), c["prueba"] - 0.06, -25, 0.9, 0.004, 0.3)
    pop(c["prueba"] - 0.06, 1.1, -24)
    put(_pitch(toque, 1.2), c["mes"] - 0.12, -28, 0.4)                         # TODO DESDE EL MINUTO 1
    pop(c["mes"] + 0.2, 1.25, -25); tk(c["mes"] + 0.22, -31)                   # PDF

    # ---- el AMBIENTE del patio: viento a rachas, algún pájaro lejos y la ciudad de fondo (baja en la venta)
    w = np.random.default_rng(3).standard_normal(int(L * SR))
    tw = np.arange(len(w)) / SR
    racha = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * tw + 1.3) * np.sin(2 * np.pi * 0.047 * tw + 0.4)
    viento = caja(w, 160) * 6.0 * racha + (w - caja(w, 9)) * 0.05 * racha ** 2
    kv = 1 - 0.5 * sm(c["apuntes"] - 0.2, c["apuntes"] + 0.6, tt)
    _put(amb, _env(_to(mono(viento), -38), list(zip(tt, kv))), 0.0)
    ciudad = caja(caja(np.random.default_rng(4).standard_normal(int(L * SR)), 400), 200)
    _put(amb, _env(_to(mono(ciudad), -46), list(zip(tt, kv))), 0.0)
    rngp = np.random.default_rng(8)
    for tp in (1.9, 5.2, 9.3, 13.4, 18.2, 23.9, 26.2):
        t = _t(0.5)
        y = np.zeros(len(t))
        for j in range(int(rngp.integers(2, 5))):
            a = j * rngp.uniform(0.07, 0.11)
            u = np.clip(t - a, 0, None)
            f0 = rngp.uniform(3000, 4600)
            y += np.sin(2 * np.pi * (f0 * u + 9000 * u * u)) * np.minimum(1, u / 0.004) * np.exp(-u / 0.025) * (t >= a)
        put(mono(y), tp, -44, 0.5, 0.004, 0.1, track=amb)

    # el ambiente baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for wd in WORDS:
        sp[int((wd["start"] - 0.06) * 100):int((wd["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / SR * 100, np.arange(len(sp)), sp)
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
