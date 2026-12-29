#!/bin/bash
# LLEGA LA VOZ: todo lo que se hace siempre con ella, de una vez y en orden (unos 30 s). Después solo queda mirar, guardar y repartir el render.
#   bomberados/plantillas/pregunta/voz.sh projects/<p> [voz.mp3] [--tempo auto|1.08] [--sin-nivelar]
# 1 copia la toma · 2 la reconoce y dice qué palabras faltan o cambian · 3 la ajusta (tiempos.json) · 4 elige el tempo si se le pide «auto»
# (4,9–5,4 sílabas/s con pausas y vídeo de 40 s como mucho) · 5 mide la venta · 6 iguala las frases bajas · 7 comprueba los cues y el
# comprueba_voz.mjs del proyecto. No toca nada más que assets/, asr_original.json, tiempos.json y, con --tempo, voz.tempo de video.json.
set -o pipefail
H="$(cd "$(dirname "$0")" && pwd)"; P="$1"; shift; [ -f "$P/script.txt" ] && [ -f "$P/video.json" ] || { echo "uso: voz.sh projects/<p> [voz.mp3] [--tempo auto|x]"; exit 1; }
MP3=""; TEMPO=""; NIV=1
while [ $# -gt 0 ]; do case "$1" in --tempo) TEMPO="$2"; shift 2;; --sin-nivelar) NIV=0; shift;; *) MP3="$1"; shift;; esac; done
A="$(cd "$P" && pwd)"; mkdir -p "$A/assets"
if [ -n "$MP3" ]; then [ -s "$MP3" ] || { echo "no está la voz: $MP3"; exit 1; }; rm -f "$A/assets/voz_original.mp3"; cp "$MP3" "$A/assets/voz_original.mp3" || exit 1; fi
[ -s "$A/assets/voz_original.mp3" ] || { echo "falta $P/assets/voz_original.mp3"; exit 1; }
echo "== 1 · la toma"; ffprobe -v error -show_entries format=duration,bit_rate -of csv=p=0 "$A/assets/voz_original.mp3" | tr ',' ' '
echo "== 2 · lo que dice"; [ -z "$MP3" ] && [ -s "$A/asr_original.json" ] || python3 "$H/asr.py" "$A/assets/voz_original.mp3" "$A/asr_original.json" || exit 1
python3 - "$A" <<'PY'
import difflib, json, re, sys, unicodedata
A = sys.argv[1]
def n(w): return re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn"))
g = open(A + "/script.txt", encoding="utf-8").read().split(); o = [q["w"] for q in json.load(open(A + "/asr_original.json"))]
d = [(" ".join(g[a:b]) or "—", " ".join(o[c:e]) or "—") for t, a, b, c, e in difflib.SequenceMatcher(None, [n(w) for w in g], [n(w) for w in o], autojunk=False).get_opcodes() if t != "equal"]
print("   igual que el guion" if not d else "\n".join(f"   guion «{x}» · se oye «{y}»" for x, y in d))
PY
pon() { python3 - "$A/video.json" "$1" <<'PY'
import re, sys
f, x = sys.argv[1:]; s = open(f, encoding="utf-8").read(); s2, k = re.subn(r'("tempo"\s*:\s*)[0-9.]+', lambda m: m.group(1) + x, s, count=1)
assert k == 1, "video.json no tiene voz.tempo"; open(f, "w", encoding="utf-8").write(s2)
PY
}
echo "== 3 · los tiempos"; if [ "$TEMPO" = auto ]; then pon 1.0; elif [ -n "$TEMPO" ]; then pon "$TEMPO"; fi
python3 "$H/ajustar_voz.py" "$A" || exit 1
if [ "$TEMPO" = auto ]; then
  X=$(python3 - "$A" <<'PY'
import json, re, sys
T = json.load(open(sys.argv[1] + "/tiempos.json")); W = [w["w"] for l in T for w in l["words"]]
syl = lambda w: max(1, len(re.findall(r"[aeiouáéíóúü]+", w.lower())) + len(re.findall(r"\d", w)))
d = T[-1]["end"] - T[0]["start"]; r = sum(map(syl, W)) / d
t = max(1.0, min(1.12, 5.05 / r)); t = max(t, min(1.16, (T[-1]["end"] + json.load(open(sys.argv[1] + "/video.json")).get("cola", 1.2)) / 39.9))      # el ritmo de los virales; y de 40 s no se pasa
print(f"{round(t, 2):.2f}")
PY
); echo "   tempo elegido: $X"; pon "$X"; python3 "$H/ajustar_voz.py" "$A" | tail -2; fi
echo "== 4 · la venta, lo más fuerte"; python3 "$H/medir_voz.py" "$A" | tail -14
if [ $NIV = 1 ]; then echo "== 5 · las frases bajas"; python3 "$H/nivelar_voz.py" "$A" | tail -14; fi
echo "== 6 · los cues"; python3 "$H/revisar_cues.py" "$A" | tail -4
if [ -f "$A/comprueba_voz.mjs" ]; then echo "== 7 · la escena con esta voz"; (cd "$A" && W="$A/" node comprueba_voz.mjs | grep -v "^ok"); fi
python3 - "$A" <<'PY'
import json, math, sys
T = json.load(open(sys.argv[1] + "/tiempos.json")); e = math.floor((T[-1]["end"] + json.load(open(sys.argv[1] + "/video.json")).get("cola", 1.2)) * 60) / 60
print(f"== vídeo de {e:.2f} s · {round(e * 60)} fotogramas")
print("   faltan: tiempos_sfx.mjs y compose.py --sfx · fotos con --test · supermuestreo 2 en video.json · guardar y repartir el render")
PY
