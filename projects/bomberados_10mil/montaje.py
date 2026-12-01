# Vídeo del sorteo (carrusel de Instagram, 4:5, 1080×1350, 30 fps): los 4 clips en orden con el estudio de bombero detrás,
# un acercamiento distinto en cada clip (tapa los saltos), los subtítulos de lo que dice y los rótulos importantes.
#   python3 montaje.py <clip> [desde] [hasta]   → out/partes/c<clip>.mp4 (solo imagen)
#   python3 montaje.py prueba <t1,t2,…>         → out/prueba/*.jpg (fotogramas sueltos, tiempo global en segundos)
import json, os, subprocess, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import estudio_comp as E
cv2.setNumThreads(int(os.environ.get('HILOS_CV', '1')))
import rotulos as RT

FPS = 30
CLIPS = [(1, 327), (2, 314), (3, 283), (4, 339)]            # fotogramas de cada clip (enteros)
OFF = {}; _o = 0
for c, n in CLIPS: OFF[c] = _o; _o += n
HOLD = 72                                                     # 2,4 s más al final para leer el cierre
END = (_o + HOLD) / FPS
ZOOM = {1: (1.00, 1.05), 2: (1.14, 1.18), 3: (1.00, 1.04), 4: (1.10, 1.14)}
WORDS = json.load(open(os.path.join(HERE, "palabras.json"), encoding="utf-8"))   # [{"w","start","end"}] en tiempo global
GRUPOS = RT.grupos(WORDS)

def w_at(txt, n=1):
    """inicio (global) de la n-ésima palabra que empieza por txt."""
    k = 0
    for w in WORDS:
        if w["w"].lower().strip("¡!¿?.,…:") == txt.lower():
            k += 1
            if k == n: return w["start"]
    raise KeyError(txt)

T = dict(diezmil=w_at("10.000"), elite=w_at("élite"), bomberados=w_at("bomberados"), tres=w_at("tres"), quien=w_at("quién"),
         gracias=w_at("gracias"), elite2=w_at("élite", 2), bomberados2=w_at("bomberados", 2), sorteo=w_at("sorteo"),
         plazas=w_at("tres", 2), pro=w_at("pro"), gratuita=w_at("completamente"), requisitos=w_at("requisitos"),
         animo=w_at("mucho"), todas=w_at("todas", 3), constancia=w_at("constancia"), disciplina=w_at("disciplina"),
         motivacion=w_at("motivación"), conseguir=w_at("conseguir"))

def zona_sub(t):
    """dónde van los subtítulos (y) según lo que haya en pantalla."""
    if T["sorteo"] - 0.1 <= t < OFF[4] / FPS: return 860
    if T["requisitos"] - 0.1 <= t < T["todas"] - 0.6: return 662
    if t >= T["conseguir"] + 0.45: return None
    return 1060

def rotulos(t):
    cap = RT.Capa()
    # +10.000 personas en la comunidad (y las dos cuentas a los lados de la cabeza)
    a = RT.env(t, T["diezmil"] - 0.12, T["tres"] - 0.15, 0.15, 0.2)
    if a > 0:
        k = RT.ease_out((t - T["diezmil"] + 0.1) / 0.7)
        n = int(round(10000 * k / 100.0)) * 100
        num = RT.texto(f"+{n:,}".replace(",", "."), RT.BEBAS, 150, color=RT.BLANCO, sombra_glow=(255, 120, 30, 170))
        cap.pegar(num, RT.OW / 2, 92, escala=0.85 + 0.15 * RT.ease_out_back((t - T["diezmil"] + 0.12) / 0.3), alfa=a)
        cap.pegar(RT.pastilla("PERSONAS EN LA COMUNIDAD", RT.BLACK, 30, (226, 48, 36, 235)), RT.OW / 2, 172, alfa=a * RT.ease_out((t - T["diezmil"] - 0.2) / 0.3))
    for key, x, txt in (("elite", 190, "ÉLITE BOMBEROS"), ("bomberados", 890, "BOMBERADOS")):
        for kk in (key, key + "2"):
            a = RT.env(t, T[kk] - 0.05, T[kk] + 2.2, 0.12, 0.25)
            if a > 0:
                cap.pegar(RT.pastilla(txt, RT.BLACK, 30, (20, 16, 12, 225), color=RT.AMA, borde=(255, 150, 60)), x, 400,
                          escala=RT.ease_out_back((t - T[kk] + 0.05) / 0.3), alfa=a)
    # +3 años
    a = RT.env(t, T["tres"] - 0.05, T["quien"] + 0.2, 0.12, 0.25)
    if a > 0:
        cap.pegar(RT.texto("+3 AÑOS", RT.BEBAS, 150, sombra_glow=(255, 120, 30, 170)), RT.OW / 2, 92, escala=RT.ease_out_back((t - T["tres"] + 0.05) / 0.3), alfa=a)
        cap.pegar(RT.pastilla("DE PROYECTO", RT.BLACK, 30, (226, 48, 36, 235)), RT.OW / 2, 172, alfa=a)
    # ¡GRACIAS! con corazones
    a = RT.env(t, T["gracias"] - 0.05, T["gracias"] + 1.9, 0.1, 0.3)
    if a > 0:
        cap.pegar(RT.texto("¡GRACIAS!", RT.BEBAS, 170, sombra_glow=(255, 70, 50, 190)), RT.OW / 2, 105, escala=RT.ease_out_back((t - T["gracias"] + 0.05) / 0.3), alfa=a)
        rng = np.random.default_rng(3)
        for j in range(9):
            t0 = T["gracias"] + j * 0.08; u = (t - t0) / 1.4
            if 0 < u < 1:
                x = RT.OW / 2 + (rng.uniform(-1, 1)) * 470; y0 = 240 + rng.uniform(0, 120)
                cap.pegar(RT.corazon(int(46 + rng.uniform(0, 30))), x, y0 - u * 170, escala=RT.ease_out_back(u * 4), alfa=a * (1 - u ** 2), sombra=False)
    # SORTEO + las 3 tarjetas de Bomberados PRO (+ brillo + GRATIS)
    t1 = OFF[4] / FPS
    a = RT.env(t, T["sorteo"] - 0.05, t1 + 0.0, 0.12, 0.2)
    a4 = RT.env(t, T["requisitos"] - 0.1, T["todas"] - 0.5, 0.2, 0.3)
    if a > 0 or a4 > 0:
        aa = max(a, a4)
        cap.pegar(RT.texto("SORTEO", RT.BEBAS, 160, sombra_glow=(255, 120, 30, 200)), RT.OW / 2, 84, escala=RT.ease_out_back((t - T["sorteo"] + 0.05) / 0.3) if a > 0 else 1.0, alfa=aa)
        cap.pegar(RT.pastilla("3 ACCESOS A BOMBERADOS PRO", RT.BLACK, 30, (226, 48, 36, 235)), RT.OW / 2, 172, alfa=aa * RT.ease_out((t - T["sorteo"] - 0.25) / 0.3) if a > 0 else aa)
    if a > 0:
        for j in range(3):
            tj = T["plazas"] + j * 0.22; u = (t - tj) / 0.45
            if u > 0:
                x = RT.OW / 2 + (j - 1) * 330; y = 1110 + (1 - RT.ease_out(u)) * 300
                br = (t - T["pro"] - j * 0.1) / 0.7
                gr = (t - T["gratuita"] - 0.35 - j * 0.12) / 0.25
                cap.pegar(RT.tarjeta(j + 1, gratis=max(0.0, min(1.0, gr)), brillo=br if 0 < br < 1 else 0.0), x, y,
                          escala=0.9 + 0.1 * RT.ease_out_back(u), alfa=a * min(1.0, u * 2))
    # requisitos
    a = RT.env(t, T["requisitos"] - 0.1, T["todas"] - 0.5, 0.2, 0.3)
    if a > 0:
        k = (t - T["requisitos"] - 0.1) / 1.6
        cap.pegar(RT.panel_requisitos(max(0.0, min(1.0, k))), RT.OW / 2, 1010 + (1 - RT.ease_out((t - T["requisitos"] + 0.1) / 0.35)) * 200, alfa=a)
    # ¡A POR TODAS!
    a = RT.env(t, T["todas"] - 0.4, T["constancia"] - 0.1, 0.1, 0.2)
    if a > 0:
        cap.pegar(RT.texto("¡A POR TODAS!", RT.BEBAS, 150, sombra_glow=(255, 120, 30, 190)), RT.OW / 2, 98, escala=RT.ease_out_back((t - T["todas"] + 0.4) / 0.3), alfa=a)
    # constancia · disciplina · motivación
    for j, (key, txt) in enumerate((("constancia", "CONSTANCIA"), ("disciplina", "DISCIPLINA"), ("motivacion", "MOTIVACIÓN"))):
        a = RT.env(t, T[key] - 0.05, T["conseguir"] + 0.8, 0.1, 0.25)
        if a > 0:
            cap.pegar(RT.pastilla(txt, RT.BLACK, 40, (226, 48, 36, 240) if j == 1 else (20, 16, 12, 230), color=RT.BLANCO if j == 1 else RT.AMA, borde=(255, 150, 60)),
                      RT.OW / 2 + (j - 1) * 345, 92 + j * 0, escala=RT.ease_out_back((t - T[key] + 0.05) / 0.3), alfa=a)
    # final: el resumen del sorteo
    a = RT.env(t, T["conseguir"] + 0.45, END + 1, 0.25, 0.2)
    if a > 0:
        u = (t - T["conseguir"] - 0.45)
        cap.pegar(RT.texto("SORTEO", RT.BEBAS, 160, sombra_glow=(255, 120, 30, 200)), RT.OW / 2, 84, escala=RT.ease_out_back(u / 0.3), alfa=a)
        cap.pegar(RT.pastilla("3 ACCESOS A BOMBERADOS PRO", RT.BLACK, 30, (226, 48, 36, 235)), RT.OW / 2, 172, alfa=a)
        for j in range(3):
            uj = (u - 0.1 - j * 0.1) / 0.35
            if uj > 0: cap.pegar(RT.tarjeta(j + 1, gratis=1.0), RT.OW / 2 + (j - 1) * 330, 1030, escala=0.9 + 0.1 * RT.ease_out_back(uj), alfa=a * min(1, uj * 2))
        cap.pegar(RT.pastilla("HASTA EL DOMINGO · REQUISITOS EN LA DESCRIPCIÓN ↓", RT.BOLD, 30, (20, 16, 12, 230), color=RT.BLANCO, borde=(255, 150, 60)),
                  RT.OW / 2, 1235, alfa=a * RT.ease_out((u - 0.4) / 0.3))
    # subtítulos
    y = zona_sub(t)
    if y is not None:
        act = [g for g in GRUPOS if g[0]["start"] - 0.1 <= t <= g[-1]["end"] + 0.15]
        if act: RT.subtitulo(cap, max(act, key=lambda g: g[0]["start"]), t, y)
    return cap.im

def zoom(img, c, i, n):
    z0, z1 = ZOOM[c]; u = i / max(1, n - 1); z = z0 + (z1 - z0) * (u * u * (3 - 2 * u))
    w, h = E.W / z, E.H / z
    x0 = (E.W - w) / 2; y0 = (E.H - h) * 0.3
    s = RT.OW / w
    M = np.array([[s, 0, -x0 * s], [0, s, -y0 * s]], np.float32)
    return cv2.warpAffine(img, M, (RT.OW, RT.OH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

def oscurecer_abajo(img, t):
    """degradado oscuro abajo cuando hay tarjetas o panel (que se lean bien)."""
    k = max(RT.env(t, T["sorteo"] + 0.3, OFF[4] / FPS, 0.4, 0.1), RT.env(t, T["requisitos"] - 0.1, T["todas"] - 0.5, 0.3, 0.3),
            RT.env(t, T["conseguir"] + 0.45, END + 1, 0.3, 0.2))
    top = 0.32
    yy = np.linspace(0, 1, RT.OH, dtype=np.float32)[:, None, None]
    g = 1 - k * 0.55 * np.clip((yy - 0.55) / 0.35, 0, 1) - top * np.clip((0.2 - yy) / 0.2, 0, 1)
    return (img.astype(np.float32) * g).astype(np.uint8)

def frame(est, clip, c, i, n):
    t = (OFF[c] + i) / FPS
    o, _ = E.compose(clip, min(i, n - 1), t, est, E.P0)
    o = zoom(o, c, min(i, n - 1), n)
    if i >= n - 6:                                            # el final: la imagen se desenfoca y oscurece bajo el cierre
        k = RT.ease_out((i - (n - 6)) / 30.0)
        o = (cv2.GaussianBlur(o, (0, 0), 0.1 + 9 * k).astype(np.float32) * (1 - 0.35 * k)).astype(np.uint8)
    o = oscurecer_abajo(o, t)
    ov = rotulos(t)
    rgb = Image.fromarray(o[:, :, ::-1]).convert("RGBA"); rgb.alpha_composite(ov)
    return np.array(rgb.convert("RGB"))[:, :, ::-1]

if __name__ == "__main__":
    est = E.Estudio(E.P0)
    if sys.argv[1] == "prueba":
        os.makedirs(f"{E.OUT}/prueba", exist_ok=True)
        for ts in sys.argv[2].split(","):
            g = int(round(float(ts) * FPS))
            for c, n in CLIPS:
                if OFF[c] <= g < OFF[c] + n + (HOLD if c == 4 else 0):
                    cl = E.Clip(c); i = g - OFF[c]
                    if i > 0: E.compose(cl, min(i, n) - 1, (g - 1) / FPS, est, E.P0)   # el alfa del anterior (suavizado)
                    cv2.imwrite(f"{E.OUT}/prueba/t{float(ts):06.2f}.jpg", frame(est, cl, c, i, n), [cv2.IMWRITE_JPEG_QUALITY, 92])
        sys.exit(0)
    if sys.argv[1] == "arreglo":
        c = int(sys.argv[2]); n = dict(CLIPS)[c]; tag = sys.argv[4] if len(sys.argv) > 4 else "0"
        rangos = [tuple(map(int, r.split("-"))) for r in sys.argv[3].split(",")]
        os.makedirs(f"{E.OUT}/partes/fix", exist_ok=True)
        out = f"{E.OUT}/partes/fix/c{c}_{tag}.mp4"
        ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{RT.OW}x{RT.OH}", "-r", str(FPS), "-i", "-",
                               "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
        cl = E.Clip(c)
        for a, b in rangos:
            cl.prev = None
            if a > 0: E.compose(cl, min(a, n) - 1, (OFF[c] + a - 1) / FPS, est, E.P0)
            for i in range(a, b): ff.stdin.write(frame(est, cl, c, i, n).tobytes())
            print(c, a, b, flush=True)
        ff.stdin.close(); ff.wait(); print("ok", out, flush=True); sys.exit(0)
    c = int(sys.argv[1]); n = dict(CLIPS)[c]
    a = int(sys.argv[2]) if len(sys.argv) > 2 else 0; b = int(sys.argv[3]) if len(sys.argv) > 3 else n + (HOLD if c == 4 else 0)
    os.makedirs(f"{E.OUT}/partes", exist_ok=True)
    out = f"{E.OUT}/partes/c{c}_{a:04d}.mp4"
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{RT.OW}x{RT.OH}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    cl = E.Clip(c)
    if a > 0: E.compose(cl, min(a, n) - 1, (OFF[c] + a - 1) / FPS, est, E.P0)
    for i in range(a, b):
        ff.stdin.write(frame(est, cl, c, i, n).tobytes())
        if i % 30 == 0: print(c, i, flush=True)
    ff.stdin.close(); ff.wait(); print("ok", out, flush=True)
