# Efectos del DÍA 6/7 · CALLEJEROS (compose.py ejecuta este archivo y llama a sfx_track). Instantes de web/callejeros.js.
exec(open(os.path.join(REPO, "projects", "bomberados_app_comun", "sfx_comun.py"), encoding="utf-8").read())


def sfx_track(path):
    out, amb, put, c, L = nueva()
    t1, t2, t3, t4, t5, t6, t7, t8 = (L[i][0] for i in range(1, 9))
    # gancho: la autobomba por la ciudad (motor y sirena lejana) hasta el plano de arriba
    put("motor", 0.0, -27, c["calle"] - 0.2, 0.1, 0.3)
    put("sirena", 0.0, -36, c["calle"] - 0.2, 0.3, 0.3)
    put("ciudad", 0.0, -36, t2, 0.4, 0.4, track=amb)
    put("whoosh2", c["calle"] - 0.3, -27, 0.7)
    put("encendido", c["calle"] + 0.05, -31, 0.9, 0.01, 0.3)       # la calle se ilumina
    put("fallo", c["gps"] - 0.05, -31, 0.5)                         # GPS tachado
    for i in range(5):                                              # los nombres de las calles
        put("toque", t1 + 0.1 + i * 0.25, -32, 0.25, pitch=1.0 + 0.06 * i)
    put("nota", c["callejero"] - 0.05, -29, 0.8)
    # el móvil (grabación real)
    put("whoosh", t2 - 0.25, -29, 0.4)
    put("toque", c["geografia"] - 0.1, -29, 0.3)
    # el juego: ¿dónde está…? → ✓
    put("whoosh2", t3 - 0.2, -28, 0.6)
    put("toque", c["ayuntamiento"] + 0.3, -26, 0.3)
    put("acierto", c["ayuntamiento"] + 0.38, -24, 0.6)
    put("reloj", c["modos"] - 0.05, -32, t4 - c["modos"], 0.05, 0.1)
    # preguntas y exámenes
    put("whoosh", t4 - 0.25, -29, 0.4)
    put("papeles", c["examenes"] - 0.1, -30, 1.0, 0.01, 0.3)
    # precio
    put("whoosh", c["once"] - 0.3, -28, 0.5)
    put("golpe", c["once"] + 0.2, -23, 0.7, 0.002, 0.3)
    put("monedas", c["once"] + 0.22, -30, 1.0, 0.01, 0.3)
    # chinchetas por España; la nueva
    for i in range(24):
        put("tic", t6 + i * 0.05 + 0.3, -33, 0.15, pitch=0.9 + 0.02 * i)
    put("caida", c["preguntanos"] + 0.55, -26, 0.5)
    put("logro", c["preguntanos"] + 0.6, -29, 1.2)
    # pregunta y venta
    put("nota", c["cual"] - 0.05, -29, 0.8)
    put("destello", c["marca"] - 0.04, -24, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.05, -25, 1.2, 0.002, 0.3)
    put("brasas", t2, -41, END - t2, 0.5, 0.6, track=amb)
    cierre(path, out, amb)
