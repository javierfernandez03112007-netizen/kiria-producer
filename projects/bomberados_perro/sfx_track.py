# Efectos de «¿Y si dentro está tu perro?» (el bombero que no entra). compose.py ejecuta este archivo con sus funciones
# (_load, _to, _put, _tramo, _onset, _pitch, _loop, _env, tick, blip, stamp_hit, at, Q, END, WORDS…) y llama a sfx_track(path).
# Tiempos como en web/perro_real.js (setupTimes): cada plano empieza 0,3 s antes de su palabra (cortes secos). Cada sonido
# empieza cuando empieza en pantalla lo que lo produce y acaba cuando acaba. (La clave de ElevenLabs no llega el 7 dic:
# sin ladrido ni murmullo nuevos; la gente es el ambiente de calle de la biblioteca.)
def sfx_track(path):
    import wave
    N2 = int((END + 1) * sfx.SR)
    out = np.zeros((N2, 2))
    amb = np.zeros((N2, 2))
    c = {k: at(v) for k, v in Q["cues"].items()}
    L = END + 0.5
    mono = lambda y: np.repeat(np.asarray(y, float)[:, None], 2, axis=1)  # noqa: E731
    bub, toque, golpe = _onset(_load("burbuja")), _onset(_load("toque")), _onset(_load("golpe"))
    wh, w2 = _onset(_load("whoosh")), _onset(_load("whoosh2"))
    # planos (como en perro_real.js)
    s = {"caseta": c["perro1"] - 0.25, "noentra": c["y1"] - 0.2, "mando": c["no2"] - 0.3, "vida": c["arriesgar"] - 0.3,
         "cosas": c["poco"] - 0.3, "perdido": c["y3"] - 0.3, "oxigeno": c["muchas"] - 0.3, "polemica": c["pero"] - 0.3,
         "ley": c["desde"] - 0.3, "ventana": c["es5"] - 0.3, "dueno": c["entonces"] - 0.3, "entrarias": c["si7"] - 0.3,
         "silueta": c["c"] - 0.3, "cierre": c["compartir"] - 0.3}
    cortes = [v for k, v in s.items()]

    def put(x, t0, db, dur, fi=0.005, fo=0.1, track=None, g=1.0):
        x = _onset(_load(x)) if isinstance(x, str) else x
        _put(out if track is None else track, _tramo(_to(x, db), max(0.05, dur), fi, fo), max(0.0, t0), g)

    def nivel(pts):                       # escalones de volumen (dB) por plano, con rampas de 80 ms en cada corte
        q = []
        for t, gdb in pts:
            q += [(max(0.0, t - 0.04), None), (t + 0.04, 10 ** (gdb / 20))]
        out_pts, last = [], 10 ** (pts[0][1] / 20)
        for t, gg in q:
            out_pts.append((t, last if gg is None else gg))
            if gg is not None:
                last = gg
        return out_pts + [(L, last)]
    # el INCENDIO, todo el vídeo: más fuerte cuanto más cerca está la cámara de las llamas o de la puerta
    fuego_env = nivel([(0, -2), (s["caseta"], -4), (s["noentra"], 1), (s["mando"], -1), (s["vida"], -8), (s["cosas"], -6),
                       (s["perdido"], 3), (s["oxigeno"], -6), (s["polemica"], -9), (s["ley"], -5), (s["ventana"], -2),
                       (s["dueno"], -4), (s["entrarias"], 2), (s["silueta"], 3), (s["cierre"], -10)])
    _put(amb, _env(_to(_loop(_load("fuego"), L), -30), fuego_env), 0.0)
    _put(amb, _env(_to(_loop(_load("brasas"), L), -35), fuego_env), 0.0)
    # la calle: gente y ciudad, más presentes en los planos abiertos y junto al dueño
    calle_env = nivel([(0, 0), (s["caseta"], -6), (s["noentra"], -8), (s["vida"], 2), (s["cosas"], -8), (s["oxigeno"], -2),
                       (s["polemica"], 3), (s["ley"], -6), (s["dueno"], 0), (s["entrarias"], -12), (s["cierre"], 2)])
    _put(amb, _env(_to(_loop(_load("ciudad"), L), -38), calle_env), 0.0)
    # la autobomba: el motor y la bomba en marcha (más cerca en el plano de la mascarilla)
    motor_env = nivel([(0, -6), (s["oxigeno"], 4), (s["polemica"], -2), (s["ley"], -8), (s["cierre"], -3)])
    _put(amb, _env(_to(_loop(_load("motor"), L), -41), motor_env), 0.0)
    # el gancho: crujidos y un cristal que estalla arriba; la radio del mando en «manda una regla»
    put("cristales", 0.35, -33, 1.1, 0.005, 0.4)
    put(golpe, c["no1"] - 0.04, -26, 0.6, 0.002, 0.3)                               # «el bombero NO entra»
    put(_pitch(_load("radio"), 1.0), s["mando"] + 0.1, -33, c["regla"] - s["mando"] + 0.2, 0.02, 0.2)
    put(_pitch(toque, 0.9), c["regla"] - 0.04, -26, 0.4)                            # «REGLA» y la tabla
    # las tres filas de la regla: una nota que baja (MUCHO, POCO, NADA)
    for kk, pp in (("mucho", 1.25), ("poco", 1.0), ("nada", 0.75)):
        put(_pitch(bub, pp), c[kk] - 0.12, -24, 0.14, 0.001, 0.05)
        put(_pitch(_load("barra"), pp), c[kk] - 0.08, -31, 0.5, 0.005, 0.15)
    put("llave", c["cosas"] - 0.05, -36, 0.4, 0.005, 0.15)                          # algo se mueve en el salón
    put("whoosh2", s["perdido"] + 0.05, -27, 0.9, 0.02, 0.35)                       # la llamarada de la ventana quemada
    put("cristales", c["nada"] + 0.1, -31, 0.9, 0.005, 0.35)
    # la mascarilla: el siseo del oxígeno al abrir la botella
    put(_pitch(_load("aire"), 1.4), c["reaniman"] - 0.1, -33, c["pero"] - c["reaniman"] - 0.25, 0.08, 0.25)
    put(_pitch(toque, 1.1), c["muchas"] - 0.05, -28, 0.35)
    # la polémica: golpe grave; la ley: el sello y el subrayado
    put(_pitch(golpe, 0.75), c["polemica"] - 0.04, -26, 0.6, 0.002, 0.3)
    put("papeles", c["desde"] - 0.12, -31, 0.45, 0.01, 0.15)                        # la ficha del Código Civil
    put(mono(stamp_hit()), c["anio"] - 0.03, -22, 0.25, 0.001, 0.08)                 # «DESDE 2022»
    put("whoosh", c["cosa5"] + 0.08, -30, 0.45, 0.01, 0.15)                          # se tacha «COSA»
    put(_pitch(_load("papeles"), 1.3), c["ser"] - 0.05, -34, 0.9, 0.02, 0.2)         # el subrayado
    # ¿vida o cosa?: la ficha del perro salta de una fila a otra (un tic en cada cambio)
    put(_pitch(toque, 0.85), c["entonces"] - 0.05, -27, 0.4)
    for kk in ("vida6", "cosa6"):
        put(mono(tick(True)), c[kk] - 0.02, -27, 0.05, 0.001, 0.02)
        put(_pitch(bub, 1.2 if kk == "vida6" else 0.9), c[kk] - 0.04, -27, 0.14, 0.001, 0.05)
    # ¿entrarías?: el rugido del pasillo y la respiración en el ERA
    put(_pitch(golpe, 0.85), c["entrarias"] - 0.05, -27, 0.6, 0.002, 0.3)
    put(_pitch(_load("aire"), 0.7), s["entrarias"] + 0.1, -36, s["cierre"] - s["entrarias"] - 0.2, 0.3, 0.3)
    # cortes de sitio: un golpe de aire corto
    for i, tc in enumerate(cortes):
        put(_pitch(w2 if i % 2 else wh, 1.3), tc - 0.12, -32, 0.4, 0.02, 0.15)
    # la pregunta y la venta
    for kk, pp in (("a", 1.0), ("b", 1.15), ("c", 1.3)):
        put(_pitch(bub, pp), c[kk] - 0.12, -23, 0.14, 0.001, 0.05)
        put(mono(tick(True)), c[kk] - 0.1, -29, 0.05, 0.001, 0.02)
    for kk in ("compartir", "marca"):
        put("destello", c[kk] - 0.04, -24, 0.6, 0.002, 0.2)
    av = _onset(_load("avion"))
    put(av, c["compartir"], -28, 0.62, 0.02, 0.1)
    put(av, c["compartir"] + 0.6, -30, 0.6, 0.08, 0.15)
    put(bub, c["compartir"] + 1.2, -24, 0.12, 0.001, 0.04)
    put("marca", c["marca"] - 0.05, -26, 1.0, 0.002, 0.25)
    # el ambiente baja cuando habla la voz
    sp = np.zeros(N2 // 480 + 1)
    for w in WORDS:
        sp[int((w["start"] - 0.06) * 100):int((w["end"] + 0.06) * 100)] = 1
    sp = np.convolve(sp, np.ones(14) / 14, "same")
    duck = 1 - 0.5 * np.interp(np.arange(N2) / sfx.SR * 100, np.arange(len(sp)), sp)
    out += amb * duck[:, None]
    y = np.tanh(out) * 0.98
    with wave.open(path, "wb") as wv:
        wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sfx.SR)
        wv.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
