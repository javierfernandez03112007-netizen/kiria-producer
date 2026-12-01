"""Tiempos PROVISIONALES de este vídeo: como bomberados/plantillas/pregunta/tiempos_prov.py, pero los códigos de las normas
cuentan las sílabas que se DICEN («14043» = «catorce mil cuarenta y tres»), no los dígitos. Lo sustituye ajustar_voz.py
cuando llega la voz de Javi.   python3 projects/bomberados_normas/tiempos_prov_normas.py"""
import json, os, re
ROOT = os.path.dirname(os.path.abspath(__file__))
Q = json.load(open(os.path.join(ROOT, "video.json"))); V = Q["voz"]
DICHO = {"14043": "catorce mil cuarenta y tres", "14044": "catorce mil cuarenta y cuatro", "14339": "catorce mil trescientos treinta y nueve",
         "14384": "catorce mil trescientos ochenta y cuatro", "14387": "catorce mil trescientos ochenta y siete", "15090": "quince mil noventa",
         "234001": "veintitrés mil cuatrocientos guion uno", "23500": "veintitrés mil quinientos", "60903": "sesenta mil novecientos tres",
         "151821": "quince mil ciento ochenta y dos guion uno", "uneen": "une en"}
def syl(w):
    k = re.sub(r"[^0-9a-záéíóúü]", "", w.lower()); w = DICHO.get(k, w)
    return max(1, len(re.findall(r"[aeiouáéíóúü]+", w.lower())))
SPS = 6.3
lines = [l.strip() for l in open(os.path.join(ROOT, "script.txt"), encoding="utf-8") if l.strip()]
venta = {Q["cues"][k][2] - 1 for k in Q.get("realce", [])}
out, t = [], 0.0
for i, l in enumerate(lines):
    sps = 5.0 if i in venta else SPS
    ws, t0 = [], t
    for w in l.split():
        d = syl(w) / sps + 0.04
        ws.append({"w": w, "start": round(t, 3), "end": round(t + d, 3)}); t += d
        t += 0.3 if w.endswith("…") else 0.18 if w[-1] in ":;" else 0.1 if w[-1] in ",.?!" else 0
    out.append({"text": l, "start": round(t0, 3), "end": ws[-1]["end"], "words": ws})
    t = ws[-1]["end"] + V.get("pause_def", 0.24)
json.dump(out, open(os.path.join(ROOT, "tiempos.json"), "w"), ensure_ascii=False, indent=1)
print(f"tiempos provisionales → tiempos.json ({out[-1]['end']:.2f} s)")
