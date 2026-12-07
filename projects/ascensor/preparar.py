"""Baja (con caché) lo que «El ascensor de Otis» usa además del kit de realismo de Bomberados (Poly Haven, CC0): los HDRI de cada escenario
(palacio de hierro y cristal de 1854, fábrica de 1852, estudio blanco, hueco de un ascensor de hoy) y las texturas que añada cada pieza
(apuntadas con el nombre de la pieza). Lo deja en bomberados/plantillas/realismo/cache/ (fuera del repo), con los mismos nombres que usa el kit.

    bash bomberados/plantillas/realismo/preparar.sh && python3 projects/ascensor/preparar.py
"""
import importlib.util
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "../../bomberados/plantillas/realismo/fetch_assets.py")
spec = importlib.util.spec_from_file_location("kit_fetch", KIT)
K = importlib.util.module_from_spec(spec)
spec.loader.exec_module(K)

HDRIS = [
    "leadenhall_market",                                              # palacio: luz de día que entra por un techo de hierro y cristal
    "abandoned_workshop", "industrial_wooden_attic",                  # fábrica de 1852: ladrillo, columnas de hierro, vigas y ventanales
    "white_studio_05", "white_studio_03",                             # freno: estudio blanco (referencia 3 de engine/REFERENCIAS.md)
    "concrete_tunnel",                                                # ascensor de hoy: hueco de hormigón con luz de obra
    "studio_small_09", "monochrome_studio_02", "ferndale_studio_11", "machine_shop_02",   # comodines (ya usados en la Luna y el Niágara)
]
FONDOS = ["leadenhall_market"]   # la misma foto en JPG (más nítida) por si se ve de fondo: <nombre>_fondo.jpg
TEXTURES = {   # nombre corto → id de Poly Haven (diff, nor, rough, ao a 2k). Del kit ya hay: metal, chapa, hormigon, ladrillo, madera…
    # palacio.js: tarima del suelo de la exposición, hierro fundido pintado de las columnas y arcos, roble de la torre y las guías
    "tarima": "old_wood_floor", "hierro_pintado": "rusty_painted_metal", "roble": "oak_veneer_01",
    # fabrica.js: ladrillo de la nave, vigas y pies derechos de madera basta, suelo de tablas gastadas
    "ladrillo_fabrica": "factory_brick", "viga": "rough_wood", "tablas": "worn_planks",
    "suelo_fabrica": "raw_wooden_floor_01", "tablas_grises": "brown_planks_09",   # fabrica.js: suelo basto con nudos y polvo; tablero de la plataforma
    # freno.js: madera limpia de catálogo para la plataforma y las guías dentadas en el estudio blanco; hierro forjado de las garras
    "madera_fina": "fine_grained_wood", "hierro_forjado": "rusty_metal_02",
    # ascensor.js: hormigón del hueco, chapa de la cabina y de las guías
    "hormigon_hueco": "concrete_wall_008", "chapa_lisa": "metal_plate",
}
RES = "2k"


def main():
    n = 0
    for h in HDRIS:
        f = K.api("files/" + h)["hdri"]["2k"]["hdr"]
        n += K.fetch(f["url"], os.path.join(K.CACHE, "ph", "hdri", h + "_2k.hdr"), f["size"])
    for h in FONDOS:
        t = K.api("files/" + h)["tonemapped"]
        n += K.fetch(t["url"], os.path.join(K.CACHE, "ph", "hdri", h + "_fondo.jpg"), t["size"])
    for name, pid in TEXTURES.items():
        d = K.api("files/" + pid)
        for key, short in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
            if key in d and RES in d[key]:
                f = d[key][RES]["jpg"]
                n += K.fetch(f["url"], os.path.join(K.CACHE, "ph", "tex", name, f"{short}.jpg"), f["size"])
        json.dump({"id": pid, "res": RES}, open(os.path.join(K.CACHE, "ph", "tex", name, "info.json"), "w"))
    print(f"assets del ascensor al día ({n} archivos nuevos)")


if __name__ == "__main__":
    main()
