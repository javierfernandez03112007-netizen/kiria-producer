"""Reloj del vídeo «La pieza más cara» (segundos de vídeo). Lo usan las escenas, el montaje y el sonido.
PAUSAS = [(segundo de la voz original, silencio que se añade ahí), …]; N(x) pasa de la voz original al vídeo."""
FPS = 30
PAUSAS = [(0.00, .10), (4.12, .25), (6.20, .15), (7.33, .35), (8.34, .35), (9.80, .25), (13.90, .20), (18.06, .35), (21.92, .30), (25.10, .30), (26.55, .15), (28.15, .55), (30.85, .35), (31.68, .10), (33.08, .45), (36.35, .30), (40.80, .55), (44.30, .25), (48.20, .45)]
VOZ = 50.36                                                  # lo que dura el MP3


def N(x): return x + sum(s for a, s in PAUSAS if a <= x)


DUR = 56.40; TOTAL = round(DUR * FPS)
# escena: (desde, hasta) — una sola toma; los cambios de decorado caen dentro de un movimiento o a oscuras
TOMAS = dict(
    gancho=(0.00, 4.40),            # el móvil revienta en el aire y la cámara vuela entre sus piezas
    movil=(4.40, 15.50),            # se cierra (es un móvil barato); pantalla, cámaras y procesador se apartan; queda la memoria: una uña
    chip=(15.50, 25.30),            # aplicaciones y fotos caen dentro del chip; se abre: chips finos como hojas
    cubos=(25.30, 31.70),           # miles de cubos: lleno o vacío; juntos dibujan una foto
    balanza=(31.70, 38.30),         # hace un año un 20 %; hoy, un 54 %
    centro=(38.30, 49.70),          # seis mil móviles se abren y levantan un armario de IA; armarios hasta el horizonte: 2028
    bateria=(49.70, 56.40))         # batería nueva, todo encaja; y revienta otra vez
