# Efectos del DÍA 4/7 · TESTS PRO (compose.py ejecuta este archivo y llama a sfx_track). Instantes de web/tests.js.
exec(open(os.path.join(REPO, "projects", "bomberados_app_comun", "sfx_comun.py"), encoding="utf-8").read())


def sfx_track(path):
    out, amb, put, c, L = nueva()
    t1, t2, t3, t4, t5, t6, t7 = (L[i][0] for i in range(1, 8))
    # la ruleta gira en el móvil y detrás; en «corta» encoge
    put("ruleta", 0.0, -28, c["corta"] - 0.1, 0.02, 0.2)
    put("whoosh2", c["corta"] - 0.15, -27, 0.6)
    put("glitch", c["corta"] + 0.25, -32, 0.2, 0.002, 0.05)
    # la placa PRO cae
    put("whoosh", t1 - 0.05, -28, 0.4)
    put("golpe", t1 + 0.4, -23, 0.7, 0.002, 0.3)
    put("destello", t1 + 0.38, -27, 0.6, 0.002, 0.2)
    # cortes de plano y toques en la app
    for k in ("tema", "numero", "respuestas", "simulacros", "tiempo5", "correccion"):
        put("whoosh", c[k] - 0.25, -33, 0.35)
        put("toque", c[k] + 0.1, -29, 0.3)
    put("barra", c["numero"] + 0.25, -31, 0.6)                     # el deslizador de preguntas
    # aciertos y fallos
    k0 = t3 - 0.1
    put("acierto", k0 + (L[3][1] - t3 + 0.4) * 0.2, -29, 0.6)
    put("fallo", k0 + (L[3][1] - t3 + 0.4) * 0.62, -28, 0.6)
    # simulacro: el reloj del examen
    put("whoosh2", t4 - 0.2, -28, 0.6)
    put("reloj", c["simulacros"], -31, c["tiempo5"] - c["simulacros"] - 0.1, 0.05, 0.1)
    put("tension", t4, -38, t5 - t4, 0.3, 0.3, track=amb)
    # tres sesiones
    for i in range(3):
        put("burbuja", t5 + i * 0.35, -26, 0.3, 0.001, 0.08, pitch=1.0 + 0.12 * i)
    # la pregunta
    put("nota", c["cuantas"] - 0.05, -30, 0.8)
    for i in range(3):
        put("toque", c["simulacro7"] - 0.3 + i * 0.15, -29, 0.25, pitch=1.0 + 0.1 * i)
    # «Comenta tu número»: el rótulo cambia a COMENTA TU NÚMERO (un golpe suave, como un comentario que entra)
    put("burbuja", c["comenta"] - 0.02, -28, 0.3, 0.001, 0.08)
    put("golpe", c["comenta"], -35, 0.5, 0.002, 0.2)
    # venta
    put("destello", c["marca"] - 0.04, -24, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.05, -25, 1.2, 0.002, 0.3)
    put(_loop(LD("aire"), END + 0.5), 0.0, -44, END, 0.4, 0.8, track=amb)   # aire de la habitación (como en el ELO y los retos; antes, brasas del plató)
    cierre(path, out, amb)
