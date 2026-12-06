"""Pega la 1.ª frase («Si quieres ser bombero, fíjate: este lo saca él solo… y de la mandíbula»), grabada aparte, delante de la
toma de Javi del 6 dic 08:39, que llegó sin ella (empieza en «La maniobra de Rautek»).
Uso: python3 projects/bomberados_rautek/unir_frase1.py <frase1.mp3> [desde_s hasta_s]
  (desde/hasta: recorte a mano de la frase dentro de su archivo, si la toma trae más cosas)
→ assets/voz_original.mp3 (frase 1 + pausa + toma) y asr_original.json (palabras de las dos), listos para ajustar_voz.py."""
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, REPO)
from engine.audio import silences  # noqa: E402

SR = 44100
PAUSA = 0.40          # entre la frase 1 y «La maniobra…» (las pausas entre frases de la toma: 0,35–0,6 s)


def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def main():
    f1 = sys.argv[1]
    toma = os.path.join(HERE, "assets", "voz_toma_0839.mp3")
    a1 = os.path.join(HERE, "asr_frase1.json")
    subprocess.run(["python3", os.path.join(REPO, "bomberados", "plantillas", "pregunta", "asr.py"), f1, a1], check=True)
    w1 = json.load(open(a1))
    w2 = json.load(open(os.path.join(HERE, "asr_toma_0839.json")))
    x1, x2 = load(f1), load(toma)
    if len(sys.argv) > 3:
        t0, t1 = float(sys.argv[2]), float(sys.argv[3])
        w1 = [w for w in w1 if t0 - 0.1 <= w["start"] <= t1]
    else:
        gaps, sp0, sp1 = silences(x1, SR)
        t0 = max(0.0, w1[0]["start"] - 0.06)
        t1 = sp1 + 0.05                               # hasta que acaba la voz
    seg = x1[int(t0 * SR):int(t1 * SR)]
    off = len(seg) / SR + PAUSA
    y = np.concatenate([seg, np.zeros(int(PAUSA * SR), np.float32), x2])
    words = [dict(w=w["w"], start=round(w["start"] - t0, 3), end=round(w["end"] - t0, 3)) for w in w1]
    words += [dict(w=w["w"], start=round(w["start"] + off, 3), end=round(w["end"] + off, 3)) for w in w2]
    json.dump(words, open(os.path.join(HERE, "asr_original.json"), "w"), ensure_ascii=False, indent=1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame",
                    "-b:a", "192k", os.path.join(HERE, "assets", "voz_original.mp3")], input=y.tobytes(), check=True)
    print(f"frase 1: {t0:.2f}–{t1:.2f} s ({t1 - t0:.2f} s) · {' '.join(w['w'] for w in w1)}")
    print(f"la toma empieza en {off:.2f} s · total {len(y) / SR:.2f} s")


if __name__ == "__main__":
    main()
