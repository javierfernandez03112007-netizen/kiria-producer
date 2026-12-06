"""Pega la última frase («Mándaselo a quien dice que lo de la Luna fue mentira.») al final de la toma de Javi: ElevenLabs la cortó en la
primera toma (6-12) y Javi la genera aparte junto con la frase 9 (para que el tono enlace). Se reconoce la toma nueva, se corta justo antes
de «Mándaselo» (en el silencio), se iguala el volumen al de la primera toma y se añade detrás con un silencio (ajustar_voz.py lo deja en
PAUSE[9]). Las palabras reconocidas se añaden a asr_original.json con su desfase (no se vuelve a reconocer la primera toma).
    python3 pegar_cierre.py <toma_nueva.mp3>        → assets/voz_original.mp3 (+ copias: assets/voz_toma1.mp3, assets/voz_toma2.mp3)
Después: python3 ajustar_voz.py && python3 marcas.py"""
import json
import os
import shutil
import subprocess
import sys

import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "..", ".."))
from engine.audio import silences  # noqa: E402
from engine.subs import norm  # noqa: E402

SR = 44100
A = os.path.join(ROOT, "assets")


def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def level(x):                                     # volumen de la voz (RMS de los trozos de 20 ms con voz)
    f = int(0.02 * SR); n = len(x) // f
    r = np.sqrt((x[:n * f].reshape(n, f) ** 2).mean(1))
    return float(np.sqrt(np.mean(r[r > r.max() * 0.1] ** 2)))


def main(nueva):
    t1 = os.path.join(A, "voz_toma1.mp3")
    if not os.path.exists(t1):
        shutil.copy(os.path.join(A, "voz_original.mp3"), t1)
    shutil.copy(nueva, os.path.join(A, "voz_toma2.mp3"))
    # 1) reconocer la toma nueva y buscar «Mándaselo»
    js = os.path.join(ROOT, "out", "asr_toma2.json"); os.makedirs(os.path.dirname(js), exist_ok=True)
    subprocess.run([sys.executable, os.path.join(ROOT, "asr_parakeet.py")], check=True,
                   env={**os.environ, "ENTRADA": os.path.join(A, "voz_toma2.mp3"), "SALIDA": js,
                        "PARAKEET": os.environ.get("PARAKEET", "/root/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8")})
    W = json.load(open(js))
    k = next((i for i, w in enumerate(W) if norm(w["w"]).startswith(("mand", "mánd"))), None)
    if k is None:
        sys.exit("no encuentro «Mándaselo» en la toma nueva: " + " ".join(w["w"] for w in W))
    y = load(os.path.join(A, "voz_toma2.mp3"))
    gaps, _, _ = silences(y, SR)
    t0 = W[k]["start"]
    g = [(a, b) for a, b in gaps if b <= t0 + 0.08 and a >= (W[k - 1]["start"] if k else 0)]
    cut = (g[-1][0] + g[-1][1]) / 2 if g else max(0.0, t0 - 0.12)      # en mitad del silencio de antes de «Mándaselo»
    seg = y[int(cut * SR):]
    # 2) igualar el volumen a la primera toma y pegar detrás con 0,6 s de silencio
    x = load(t1)
    seg = seg * (level(x) / max(level(seg), 1e-6))
    pad = int(0.6 * SR)
    z = np.concatenate([x, np.zeros(pad, np.float32), seg.astype(np.float32)])
    off = (len(x) + pad) / SR - cut
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "192k",
                    os.path.join(A, "voz_original.mp3")], input=z.tobytes(), check=True)
    # 3) las palabras nuevas, con su desfase, detrás de las de la primera toma
    asr = json.load(open(os.path.join(ROOT, "asr_original.json")))
    asr = [w for w in asr if w["start"] < len(x) / SR]
    asr += [dict(w=w["w"], start=round(w["start"] + off, 3), end=round(w["end"] + off, 3)) for w in W[k:]]
    json.dump(asr, open(os.path.join(ROOT, "asr_original.json"), "w"), ensure_ascii=False, indent=0)
    print(f"cierre: corte en {cut:.2f} s de la toma nueva; pegado en {(len(x) + pad) / SR:.2f} s; volumen ×{level(x) / max(level(y[int(cut * SR):]), 1e-6):.2f}")
    print("palabras añadidas:", " ".join(w["w"] for w in W[k:]))


if __name__ == "__main__":
    main(sys.argv[1])
