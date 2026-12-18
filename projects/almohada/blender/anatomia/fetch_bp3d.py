"""Baja las mallas de BodyParts3D (CC BY-SA 2.1 JP, uso comercial con atribución; ver FUENTES.md) a cache/bp3d/.
Mismo espejo que github.com/Kevin-Mattheus-Moerman/BodyParts3D (STL en milímetros, sistema de BodyParts3D)."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(HERE, "cache", "bp3d")
URL = "https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/main/assets/BodyParts3D_data/stl/{}.stl"
PIEZAS = {
    # huesos
    "occipital": "FMA52735", "parietal_d": "FMA52788", "parietal_i": "FMA52789", "temporal_d": "FMA52738",
    "temporal_i": "FMA52739", "frontal": "FMA52734", "esfenoides": "FMA52736", "mandibula": "FMA52748", "hioides": "FMA52749",
    "C1": "FMA12519", "C2": "FMA12520", "C3": "FMA12521", "C4": "FMA12522", "C5": "FMA12523", "C6": "FMA12524",
    "C7": "FMA12525", "T1": "FMA9165", "T2": "FMA9187", "T3": "FMA9209",
    "clavicula_d": "FMA13322", "clavicula_i": "FMA13323", "escapula_d": "FMA13395", "escapula_i": "FMA13396",
    "costilla1_d": "FMA7857", "costilla1_i": "FMA7987", "costilla2_d": "FMA7882", "costilla2_i": "FMA8012",
    "manubrio": "FMA7486",
    "maxilar_d": "FMA53649", "maxilar_i": "FMA53650", "cigomatico_d": "FMA52892", "cigomatico_i": "FMA52893",
    "nasal_d": "FMA53647", "nasal_i": "FMA53648", "etmoides": "FMA52740", "vomer": "FMA9710", "palatino_d": "FMA53655",
    "palatino_i": "FMA53656", "lagrimal_d": "FMA53645", "lagrimal_i": "FMA53646",
    # delante de la columna
    "traquea": "FMA7394", "esofago": "FMA7131", "tiroides": "FMA55099",
    # discos (BodyParts3D: «disco del axis» = C2-C3, «de C3» = C3-C4 … «de T1» = T1-T2)
    "disco_C2": "FMA25058", "disco_C3": "FMA13896", "disco_C4": "FMA13897", "disco_C5": "FMA13898",
    "disco_C6": "FMA13899", "disco_C7": "FMA13900", "disco_T1": "FMA10458", "disco_T2": "FMA13495", "disco_T3": "FMA13500",
    # músculos
    "esternocleido_d": "FMA13408", "esternocleido_i": "FMA13409",
    "trapecio_desc_d": "FMA33586", "trapecio_desc_i": "FMA33587", "trapecio_trans_d": "FMA33584", "trapecio_trans_i": "FMA33585",
    "elevador_d": "FMA32540", "elevador_i": "FMA32541", "esplenio_d": "FMA22728", "esplenio_i": "FMA22729",
    "semiespinoso_d": "FMA22876", "semiespinoso_i": "FMA22877",
    # músculos profundos (para que el lateral sea completo)
    "escaleno_ant_d": "FMA13392", "escaleno_ant_i": "FMA13393", "escaleno_med_d": "FMA13390", "escaleno_med_i": "FMA13391",
    "escaleno_post_d": "FMA13388", "escaleno_post_i": "FMA13389", "largo_cabeza_d": "FMA46309", "largo_cabeza_i": "FMA46310",
    "largo_cuello_sup_d": "FMA46283", "largo_cuello_sup_i": "FMA46284", "largo_cuello_ver_d": "FMA46285",
    "largo_cuello_ver_i": "FMA46286", "largo_cuello_inf_d": "FMA46287", "largo_cuello_inf_i": "FMA46288",
}
if __name__ == "__main__":
    os.makedirs(DST, exist_ok=True)
    for n, f in PIEZAS.items():
        p = os.path.join(DST, f + ".stl")
        if os.path.exists(p) and os.path.getsize(p) > 1000:
            continue
        for i in range(4):
            if subprocess.run(["curl", "-sfL", "--max-time", "200", "-o", p + ".part", URL.format(f)]).returncode == 0:
                os.replace(p + ".part", p); break
        else:
            sys.exit(f"no pude bajar {n} ({f})")
    print("bp3d listo:", len(PIEZAS), "piezas")
