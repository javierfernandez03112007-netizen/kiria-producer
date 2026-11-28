"""Efectos de sonido realistas con ElevenLabs (POST /v1/sound-generation) → assets/sfx/<nombre>.mp3 (la biblioteca del canal).
«Intento 200»: monopatín (ruedas, pop, giro, caída limpia, tabla que rebota), golpes del cuerpo, risas y gritos de los amigos (sin palabras),
lluvia, ambiente de la plaza por la tarde, de noche y al amanecer. Clave: la añade el entorno a api.elevenlabs.io (no va en el código)."""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import requests

ROOT = os.path.dirname(os.path.abspath(__file__))
SFX = {     # uno por suceso; en compose_intento.py se recortan a lo que dura cada cosa (con fundido)
    "ruedas": ("skateboard wheels rolling fast on smooth stone pavement, steady rumble, close, no music", 3.0),
    "empuje": ("skateboarder pushing: foot scraping and pushing on stone pavement, wheels rolling, one push", 1.0),
    "pop": ("skateboard ollie pop: tail snapping hard on concrete, single sharp wooden crack, close", 0.5),
    "giro": ("skateboard kickflip in the air: board spinning, quick airy whir, close", 0.6),
    "aterriza": ("skateboard landing clean on concrete after a big jump: loud deck slap and wheels hitting, then rolling", 1.2),
    "tabla_cae": ("empty skateboard falling and clattering on stone pavement, wooden deck bouncing and sliding", 1.5),
    "golpe": ("a person falling hard onto stone pavement, heavy body thud with clothes, close", 0.8),
    "derrape": ("body sliding and scraping across rough concrete ground, clothes friction", 1.0),
    "espinilla": ("skateboard hitting a shin bone, dull painful wooden smack, close", 0.5),
    "risas": ("two young friends laughing hard together outdoors, natural laughter, no words", 2.5),
    "oooh": ("two friends groaning in sympathy, short disappointed gasp, no words", 1.2),
    "gritan": ("two young friends cheering and screaming with joy outdoors, ecstatic celebration, no words", 3.0),
    "lluvia": ("steady rain falling on a stone city square at night, drops on puddles, no thunder", 6.0),
    "charco": ("body falling hard into a shallow puddle, big water splash on stone", 1.0),
    "pasos": ("footsteps of sneakers walking on stone pavement, slow, close", 2.0),
    "ciudad_tarde": ("quiet city square ambience at sunset, distant traffic, a few birds, people far away, no music", 6.0),
    "ciudad_noche": ("quiet empty city square at night, distant traffic hum, very calm, no music", 6.0),
    "amanecer": ("early morning in a city square, birds chirping, distant traffic starting, calm, no music", 6.0),
    "camara_lenta": ("deep cinematic slow motion whoosh, low and airy, building tension, no music", 2.0),
    "whoosh": ("fast cinematic whoosh for a quick cut, short airy swish, clean", 0.5),
    "latido": ("single deep heartbeat thump, close, cinematic", 0.6),
}


def key():
    if os.environ.get("ELEVENLABS_API_KEY"):
        return os.environ["ELEVENLABS_API_KEY"]
    f = os.environ.get("ELEVENLABS_KEY_FILE")
    return open(f).read().strip() if f and os.path.exists(f) else "x"


def gen(item):
    name, (text, d) = item
    out = os.path.join(ROOT, "assets", "sfx", name + ".mp3")
    if os.path.exists(out) and "--force" not in sys.argv:
        return name, "ya estaba"
    r = requests.post("https://api.elevenlabs.io/v1/sound-generation", headers={"xi-api-key": key()},
                      json={"text": text, "duration_seconds": d, "prompt_influence": 0.5}, timeout=180)
    if r.status_code != 200:
        return name, f"error {r.status_code}: {r.text[:200]}"
    open(out, "wb").write(r.content)
    return name, f"{len(r.content) // 1024} KB"


if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "assets", "sfx"), exist_ok=True)
    names = [a for a in sys.argv[1:] if not a.startswith("--")]
    items = [(n, SFX[n]) for n in names] if names else list(SFX.items())
    with ThreadPoolExecutor(4) as ex:
        for n, s in ex.map(gen, items):
            print(n, s)
