# Efectos de «¿Para qué se usa?» (la Halligan v2: la barra sola, en un plató claro, hace cada uso sobre el objeto de
# verdad). compose.py ejecuta este archivo con sus funciones (_load, _to, _put, _tramo, _onset, _pitch, _t, _lp, tick, at,
# Q, END, WORDS…) y llama a sfx_track(path). Tiempos como en web/halligan_usos.js (setupTimes): cada sonido empieza cuando
# empieza en pantalla lo que lo produce. Sin calle, fuego ni motor: solo el hierro y lo que toca. Sintetizados aquí: los
# chasquidos del hierro, el crujido de la palanca y de la puerta, el corte de metal, el golpe seco, la perforación, el bombín
# y el candado que caen, la chapa que se dobla, las lamas de la persiana y el golpe de calzar. De assets/sfx: los toques de
# los rótulos, los whoosh de la barra, los folios, el destello y la placa.


def sfx_track(path):
    import wave
    SR = sfx.SR
    N2 = int((END + 1) * SR)
    out = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731

    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))

    def put(x, t0, db, dur, fi=0.005, fo=0.1, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def ruido(seed, d):
        return np.random.default_rng(seed).standard_normal(len(_t(d)))

    def clack(seed, f=420, dec=0.03):              # el hierro toca algo: chasquido y dos parciales
        t = _t(0.16); w = ruido(seed, 0.16)
        return ((w - _lp(w, 4)) * np.exp(-t / 0.01) + np.sin(2 * np.pi * f * t) * np.exp(-t / dec) * 0.8
                + np.sin(2 * np.pi * f * 2.71 * t) * np.exp(-t / (dec * 0.6)) * 0.4)

    def seco(seed, f=95):                           # golpe seco y grave (la base contra la tapa; la persiana sobre la barra)
        t = _t(0.3); w = ruido(seed, 0.3)
        return (np.sin(2 * np.pi * f * t * (1 - 0.25 * t)) * np.exp(-t / 0.06) + _lp(w, 12) * np.exp(-t / 0.02) * 2.5
                + (w - _lp(w, 3)) * np.exp(-t / 0.004) * 0.5)

    def cruje(d, seed, f0=180, df=90):              # madera o bisagra que cede: tono áspero que tiembla
        t = _t(d); w = ruido(seed, d)
        ph = np.cumsum(f0 + df * np.sin(np.pi * t / d) + 25 * np.sin(2 * np.pi * 11 * t)) / SR
        y = np.sign(np.sin(2 * np.pi * ph)) * 0.35 * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 23 * t))) + (_lp(w, 3) - _lp(w, 12)) * 0.5
        return _lp(y, 3) * np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.1)

    def raspa(d, seed):                             # metal que corta metal: ruido agudo y áspero, a tirones
        t = _t(d); w = ruido(seed, d)
        y = (w - _lp(w, 3)) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 38 * t))) + np.sin(2 * np.pi * (3100 + 500 * t / d) * t) * 0.12
        return y * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.06)

    def chapa(d, seed):                             # la chapa que se dobla: retumbo metálico que ondula
        t = _t(d); w = ruido(seed, d)
        y = (_lp(w, 40) * 6 * (1 + 0.6 * np.sin(2 * np.pi * 9 * t)) + np.sin(2 * np.pi * (140 + 60 * t / d) * t) * 0.4
             + (_lp(w, 4) - _lp(w, 16)) * 0.35)
        return y * np.minimum(1, t / 0.03) * np.exp(-t / (d * 0.8))

    def lamas(d, n, seed):                          # la persiana que se mueve: lamas que golpean, cada vez más seguidas
        y = np.zeros(len(_t(d)))
        for i in range(n):
            s0 = int(d * (i / n) ** 0.8 * SR); x = clack(seed + i, 760 + 40 * (i % 3), 0.012) * 0.6
            e = min(len(y), s0 + len(x)); y[s0:e] += x[:e - s0]
        return y

    def ding(f=1318.5, d=0.9):
        t = _t(d)
        return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t / 0.25) * 0.5

    def pop(t0, pp=1.0, db=-25):                    # aparece un rótulo
        put(_pitch(bub, pp), t0 - 0.02, db, 0.14, 0.001, 0.05)

    def tk(t0, db=-31):
        put(mono(tick(True)), t0, db, 0.05, 0.001, 0.02)

    def vuela(t0, pp=1.0, db=-32, x=None):          # la barra cruza el aire
        put(_pitch(wh if x is None else x, pp), t0, db, 0.4, 0.01, 0.15)

    def hierro(seed, f, dec, t0, db):
        put(mono(clack(seed, f, dec)), t0, db, 0.16, 0.001, 0.06)

    # ---- tiempos de la escena (setupTimes en halligan_usos.js)
    land = max(1.35, c["herramienta"] - 0.05)
    lupa0, lupa1 = c["extremo"] - 0.25, c["abre"] - 0.15
    cerr, cand = c["cerraduras"] + 0.24, c["candados"] + 0.16
    perf = c["corta4"] + 0.06
    flap0 = max(perf + 0.12, c["chapa"] - 0.02); flap1 = flap0 + 0.42
    sube0, sube1 = c["apuntala"] - 0.42, c["apuntala"] - 0.04
    baja0, baja1 = c["apuntala"] + 0.32, c["apuntala"] + 0.5

    # ---- 1. la barra entra girando en el aire (cada vuelta corta el aire), sale el «?» y cae de pie
    for i, t0 in enumerate((0.0, 0.38, 0.85)):
        vuela(t0, 1.0 + 0.15 * i, -31 + i, w2)
    pop(0.02, 0.95, -24)
    hierro(3, 610, 0.05, land, -28)
    put(_pitch(golpe, 1.2), land, -31, 0.4, 0.002, 0.2)

    # ---- 2. ES LA HALLIGAN; sus cuatro usos (fichas), cada uno hecho sobre la caja de chapa
    pop(c["halligan"], 1.0); tk(c["halligan"] + 0.02)
    for k, pp in (("palanca", 1.0), ("corta", 1.08), ("golpea", 1.16), ("perfora", 1.24)):
        pop(c[k], pp, -27); tk(c[k] + 0.02, -34)
    vuela(c["palanca"] - 0.32, 1.1, -33)
    hierro(5, 300, 0.05, c["palanca"] - 0.02, -29)                                   # la garra entra bajo el canto
    put(mono(cruje(0.36, 6, 150, 70)), c["palanca"], -33, 0.36, 0.02, 0.08)          # la caja se levanta
    vuela(c["corta"] - 0.3, 1.2, -34)
    put(mono(raspa(0.42, 7)), c["corta"] - 0.06, -33, 0.42, 0.01, 0.06)              # la parte plana raja la tapa
    vuela(c["golpea"] - 0.25, 0.9, -32)
    put(mono(seco(8)), c["golpea"] + 0.04, -24, 0.3, 0.001, 0.1)                     # golpe seco con la base
    hierro(9, 520, 0.06, c["golpea"] + 0.04, -31)
    hierro(10, 880, 0.03, c["perfora"] + 0.06, -28)                                  # el pico entra en la tapa
    put(mono(raspa(0.18, 11)), c["perfora"] + 0.07, -36, 0.18, 0.005, 0.05)

    # ---- 3. la lupa: PICO, PARTE PLANA (BASE PARA GOLPEAR), GARRA (EN FORMA DE TENAZA)
    vuela(lupa0 - 0.08, 1.4, -31, w2)
    pop(c["pico"] - 0.05, 1.05); tk(c["pico"] - 0.03)
    pop(c["plana"] - 0.12, 1.12); tk(c["plana"] - 0.1)
    pop(c["plana"] + 0.25, 1.2, -29)
    pop(c["garra"] - 0.05, 1.18); tk(c["garra"] - 0.03)
    pop(c["tenaza"] - 0.1, 1.26, -29)
    vuela(lupa1 - 0.05, 1.25, -32)

    # ---- 4. los seis usos, cada uno sobre su objeto (USOS n/6 y la palabra)
    for i, k in enumerate(("puertas", "ventanas", "cerraduras", "candados", "corta4", "apuntala")):
        pop(c[k], 1.0 + 0.06 * i, -28); tk(c[k] + 0.02, -33)
    # PUERTAS: la garra entra en la rendija y la hoja de madera se abre hacia dentro
    hierro(12, 340, 0.04, c["puertas"] - 0.1, -29)
    put(mono(cruje(0.42, 13, 210, 120)), c["puertas"] - 0.04, -32, 0.42, 0.02, 0.1)
    # VENTANAS: el cierre salta y la hoja gira
    hierro(14, 980, 0.02, c["ventanas"] - 0.06, -29)
    put(mono(cruje(0.36, 15, 520, 160)), c["ventanas"] - 0.02, -38, 0.36, 0.02, 0.08)
    # CERRADURAS: la garra muerde el bombín, tira, el bombín salta y cae al suelo (y rebota)
    hierro(16, 640, 0.04, c["cerraduras"] - 0.09, -30)
    hierro(17, 1250, 0.025, cerr, -27)
    hierro(18, 1900, 0.02, cerr + 0.45, -31)
    hierro(19, 2100, 0.015, cerr + 0.53, -37)
    # CANDADOS: el pico entra en el arco, la barra gira, se parte y el candado cae con la argolla
    hierro(20, 720, 0.03, c["candados"] - 0.06, -30)
    hierro(21, 560, 0.08, cand, -24)
    put(_pitch(golpe, 1.5), cand, -30, 0.3, 0.002, 0.15)
    hierro(22, 1400, 0.03, cand + 0.46, -29)
    hierro(23, 1700, 0.02, cand + 0.56, -36)
    # CORTA CHAPA: el pico perfora el vértice y la parte plana abre la uve: la chapa se dobla
    vuela(perf - 0.14, 1.2, -34)
    hierro(24, 820, 0.04, perf + 0.02, -26)
    dr = max(0.12, flap0 - perf - 0.04)
    put(mono(raspa(dr, 25)), perf + 0.05, -34, dr, 0.01, 0.04)
    put(mono(chapa(flap1 - flap0 + 0.2, 26)), flap0, -28, flap1 - flap0 + 0.2, 0.01, 0.12)
    hierro(27, 380, 0.07, flap1, -32)
    # APUNTALA: la garra sube la persiana por el riel (lamas) y la persiana baja sobre la barra de pie: golpe de calzar
    vuela(sube0 - 0.15, 1.1, -33)
    hierro(28, 500, 0.03, sube0, -30)
    put(mono(lamas(sube1 - sube0, 9, 30)), sube0 + 0.02, -31, sube1 - sube0, 0.005, 0.05)
    put(mono(lamas(baja1 - baja0, 5, 50)), baja0, -34, baja1 - baja0, 0.005, 0.03)
    put(mono(seco(60, 80)), baja1, -23, 0.3, 0.001, 0.12)
    hierro(61, 450, 0.06, baja1, -30)

    # ---- 5. ¿CUÁNTOS SABÍAS? · botones 0–6 · COMENTA TU NÚMERO
    vuela(c["cuantos"] - 0.2, 0.8, -33)
    pop(c["cuantos"] - 0.08, 0.95, -24)
    put(_pitch(toque, 1.1), c["cuantos"] - 0.06, -30, 0.4)
    for i in range(7):
        pop(c["comenta"] - 0.1 + i * 0.05, 0.9 + 0.07 * i, -28)
    put(_pitch(toque, 1.2), c["numero"] - 0.1, -29, 0.4)

    # ---- 6–8. el tocho de apuntes crece (folios) → se encoge en la ficha del temario → ÉLITE BOMBEROS → 75 €/mes
    vuela(c["todavia"] - 0.15, 0.7, -33)
    dt = max(0.6, c["nunca"] + 0.4 - c["todavia"])
    put("papeles", c["todavia"] - 0.1, -31, dt, 0.05, 0.3)
    pop(c["apuntes"] - 0.1, 0.9, -26)
    put(_pitch(golpe, 0.8), c["nunca"] - 0.04, -30, 0.4, 0.002, 0.2)
    vuela(c["temario"] - 0.15, 1.3, -31, w2)
    put("papeles", c["temario"] - 0.1, -30, 0.5, 0.01, 0.15)
    put("destello", c["marca"] - 0.12, -25, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.1, -26, 1.0, 0.002, 0.25)
    for i, k in enumerate(("resumido", "organizado", "actualizado")):
        pop(c[k] - 0.06, 1.05 + 0.08 * i, -26); tk(c[k] - 0.04, -32)
    put(mono(ding()), c["prueba"] - 0.06, -25, 0.9, 0.001, 0.3)
    pop(c["prueba"] - 0.06, 1.1, -24)
    put(_pitch(toque, 1.2), c["todo"] - 0.12, -28, 0.4)
    pop(c["minuto"] - 0.08, 1.15, -26)
    pop(c["pdf"] - 0.1, 1.25, -25); tk(c["pdf"] - 0.08, -31)

    y = np.tanh(out) * 0.98
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
