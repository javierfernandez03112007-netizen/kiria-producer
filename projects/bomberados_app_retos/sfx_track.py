# Efectos del DÍA 7/7 · RETOS DIARIOS (compose.py ejecuta este archivo y llama a sfx_track). Instantes de web/retos.js.
exec(open(os.path.join(REPO, "projects", "bomberados_app_comun", "sfx_comun.py"), encoding="utf-8").read())


def sfx_track(path):
    out, amb, put, c, L = nueva()
    t1, t2, t3, t4, t5, t6, t7 = (L[i][0] for i in range(1, 8))
    # gancho: la columna de 10 H sube de golpe; la torre crece bloque a bloque (un día cada uno) hasta pasarla
    put("golpe", 0.02, -22, 0.9, 0.002, 0.4)
    put("whoosh2", 0.0, -25, 0.6)
    put("destello", 0.25, -28, 0.6, 0.002, 0.2)
    t0s, t1s = 0.7, c["constancia"] + 0.2
    for i in range(30):
        put("tic", t0s + (t1s - t0s) * i / 30 + 0.12, -31 + 3 * i / 30, 0.15, pitch=0.85 + 0.02 * i)
    put("logro", c["constancia"] - 0.05, -25, 1.3)
    put("tension", 0.0, -39, t2, 0.3, 0.4, track=amb)
    # el reto de hoy: tic por pregunta y ¡reto completado!
    put("whoosh", t2 - 0.25, -29, 0.4)
    d = (L[2][1] - t2) * 0.75
    for q in range(10):
        put("toque", t2 + 0.2 + d * (q + 0.6) / 10, -30, 0.2, pitch=1.0 + 0.03 * q)
    put("logro", t2 + 0.2 + d, -24, 1.3)
    put("monedas", t2 + 0.3 + d, -31, 0.8, 0.01, 0.3)
    # calendario: la racha se marca
    put("whoosh", t3 - 0.25, -29, 0.4)
    for i in range(12):
        put("tic", t3 + 0.25 + (L[3][1] - t3) * (1 - (1 - i / 12) ** 2), -32, 0.15, pitch=1.0 + 0.03 * i)
    # 0/90 → 90/90 y el regalo que se abre
    put("whoosh2", t4 - 0.2, -28, 0.6)
    put("barra", c["noventa"] - 0.6, -28, 1.0)
    put("acierto", c["noventa"] + 0.4, -27, 0.6)
    put("golpe", c["gratis"] - 0.85, -27, 0.6, 0.002, 0.3)
    put("destello", c["gratis"] - 0.8, -24, 0.8, 0.002, 0.3)
    put("logro", c["gratis"] - 0.6, -23, 1.4)
    # las columnas otra vez; ¿aceptas el reto?
    put("whoosh2", t5 - 0.2, -29, 0.6)
    put("encendido", c["rinde"] - 0.4, -30, 1.0, 0.01, 0.3)
    put("nota", c["aceptas"] - 0.05, -29, 0.8)
    put("toque", c["aceptas"] + 1.1, -26, 0.3)
    # venta
    put("destello", c["marca"] - 0.04, -24, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.05, -25, 1.2, 0.002, 0.3)
    put("brasas", 0.0, -41, END, 0.5, 0.6, track=amb)
    cierre(path, out, amb)
