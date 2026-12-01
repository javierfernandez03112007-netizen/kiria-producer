# Efectos del DÍA 5/7 · RANKING ELO (compose.py ejecuta este archivo y llama a sfx_track). Instantes de web/elo.js.
exec(open(os.path.join(REPO, "projects", "bomberados_app_comun", "sfx_comun.py"), encoding="utf-8").read())


def sfx_track(path):
    out, amb, put, c, L = nueva()
    t1, t2, t3, t4, t5, t6, t7, t8 = (L[i][0] for i in range(1, 9))
    # el mapa de España se enciende desde el centro (chispazos que se alejan)
    put("encendido", 0.02, -26, 1.6, 0.005, 0.4)
    for i in range(10):
        put("tic", 0.1 + i * 0.2, -34 + i * 0.3, 0.2, pitch=0.9 + 0.05 * i)
    put("tension", 0.0, -38, t2, 0.3, 0.5, track=amb)
    put("nota", c["numero"] - 0.05, -29, 0.8)                     # aparece tu ficha TÚ · ?
    put("whoosh", t1 - 0.25, -29, 0.5)
    put("destello", c["elo"] - 0.05, -25, 0.6, 0.002, 0.2)         # se destapa el 1.200
    put("monedas", c["elo"], -32, 0.6, 0.01, 0.2)
    # duelo en el móvil
    put("whoosh2", t2 - 0.25, -28, 0.6)
    put("golpe", c["enfrentas"] - 0.05, -30, 0.5, 0.002, 0.25)
    put("barra", c["mueve"] - 0.05, -31, 0.6)
    put("logro", c["conseguir"] - 0.1, -26, 1.2)                   # +24
    put("monedas", c["conseguir"] + 0.1, -31, 0.6, 0.01, 0.2)
    put("fallo", c["perderlos"] - 0.15, -27, 0.6)                  # −8
    # cada partida cuenta: subes en el ranking
    put("whoosh", t4 - 0.25, -30, 0.4)
    put("barra", t4 + 0.2, -29, 0.7)
    for k in ("provincia6", "nacional"):
        put("toque", c[k] - 0.1, -28, 0.3)
        put("whoosh", c[k] - 0.15, -33, 0.35)
    put("toque", c["reta"] + 0.15, -25, 0.3, pitch=1.15)
    put("burbuja", c["reta"] + 0.25, -27, 0.3)
    # líneas a toda España
    put("whoosh2", t6 - 0.1, -27, 0.8)
    put("encendido", t6, -30, 1.2, 0.01, 0.4)
    # podio
    for i in range(3):
        put("golpe", t7 + 0.1 + i * 0.12, -30 + i, 0.4, 0.002, 0.2, pitch=1.0 + 0.1 * i)
    put("nota", c["uno"] - 0.05, -28, 0.8)
    # venta
    put("destello", c["marca"] - 0.04, -24, 0.6, 0.002, 0.2)
    put("marca", c["marca"] - 0.05, -25, 1.2, 0.002, 0.3)
    put("brasas", 0.0, -41, END, 0.5, 0.6, track=amb)
    cierre(path, out, amb)
