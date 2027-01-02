"""¿Se entiende TODO en un móvil, con los efectos encima? Transcribe la mezcla sin nada por debajo de 380 Hz (como suena un altavoz pequeño) y dice qué palabras del guion se han perdido.
Uso: python3 oir_movil.py projects/<p> [vídeo o audio]        (sin archivo: el mp4 ya montado, out/<nombre>.mp4)
Si falta una palabra en la mezcla, mira si también falta en la voz sola (python3 oir_movil.py projects/<p> projects/<p>/assets/voz.mp3): entonces es la voz (nivelar_voz.py); si no, la tapa un efecto (sfx_track.py).
"""
import difflib, glob, json, os, re, subprocess, sys, tempfile, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__)); P = os.path.abspath(sys.argv[1])
F = sys.argv[2] if len(sys.argv) > 2 else (glob.glob(os.path.join(P, "out", os.path.basename(P) + ".mp4")) or sorted(glob.glob(os.path.join(P, "out", "*.mp4"))))[0]


def norma(w):
    w = "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn"); w = re.sub(r"(?<=\d)[.,](?=\d)", "", w)
    return re.sub(r"[^\w]", "", w)


def oye(wav):
    j = wav[:-4] + ".json"; subprocess.run([sys.executable, os.path.join(AQUI, "asr.py"), wav, j], check=True, stdout=subprocess.DEVNULL); return [q["w"] for q in json.load(open(j))]


def faltan(dicho, oido):
    a = [IGUAL.get(x[0], x[0]) for x in dicho]; b = [IGUAL.get(norma(x), norma(x)) for x in oido if norma(x)]
    return [(dicho[i1][2], dicho[i1][3], " ".join(x[1] for x in dicho[i1:i2]), " ".join(b[j1:j2])) for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if tag in ("delete", "replace")]


IGUAL = {"boom": "bum", "six": "seis", "6": "seis", "5": "cinco", "4": "cuatro", "3": "tres", "2": "dos", "1": "uno", "be": "b", "ce": "c"}
L = json.load(open(os.path.join(P, "tiempos.json"))); dicho = [(norma(q["w"]), q["w"], q["start"], i + 1) for i, l in enumerate(L) for q in l["words"] if norma(q["w"])]
with tempfile.TemporaryDirectory() as d:
    w = os.path.join(d, "movil.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", F, "-vn", "-af", "highpass=f=380:poles=2,highpass=f=380:poles=2,lowpass=f=7000", "-ac", "1", "-ar", "16000", w], check=True)
    mal = faltan(dicho, oye(w)); falsas = 0
    for n in sorted({m[1] for m in mal}):      # segunda escucha, la frase suelta: con todo seguido y efectos debajo, el reconocedor se pasa al inglés a ratos («pero» → «but») y parece que falta una palabra que se oye perfectamente
        ws = L[n - 1]["words"]; a = max(0, ws[0]["start"] - 0.3); t = os.path.join(d, f"f{n}.wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{ws[-1]['end'] + 0.3 - a:.3f}", "-i", w, t], check=True)
        otra = faltan([x for x in dicho if x[3] == n], oye(t)); falsas += not otra; mal = [m for m in mal if m[1] != n] + otra
print(f"{os.path.basename(F)}: {len(dicho)} palabras del guion;", "se entienden todas" if not mal else f"{len(mal)} sitios que mirar", f"({falsas} frases, a la segunda escucha: era el reconocedor, no un efecto)" if falsas else "")
for t, n, s, o in sorted(mal): print(f"  {t:6.2f} s (frase {n}): «{s}» → {'no se oye' if not o else 'se oye «' + o + '»'}")
