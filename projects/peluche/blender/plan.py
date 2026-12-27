"""Reloj del vídeo «El peluche» (segundos de vídeo). Lo usan las escenas, el montaje y el sonido.
Voces: P = peluche (voz2_original), N = narrador (voz_original); cada trozo: (voz, desde, hasta, dónde empieza en el vídeo)."""
FPS = 30
VOCES = [('P', 0.00, 4.20, 0.00), ('N', 0.00, 8.72, 4.45), ('P', 4.22, 8.04, 13.10), ('N', 8.72, 50.91, 16.67)]
DUR = 58.80; TOTAL = round(DUR * FPS)


def N(x): return x + 4.45 if x < 8.72 else x + 7.95
def P(x): return x if x < 4.2 else x + 8.88


# escena: (desde, hasta) — cada una es un decorado; los cambios caen en negro o tapados por algo que pasa por delante
TOMAS = dict(
    gancho=(0.00, 4.30),            # el panda vigila al niño, gira la cabeza, cuchillos en el ojo, cierra el párpado
    cama=(4.30, 10.00),             # ojos-comillas, sale hacia arriba: niño dormido, globo del 3
    casita=(10.00, 18.20),          # casa de muñecas: una luz, diez luces, los tres sitios; el ojo en la puerta del garaje
    costura=(18.20, 27.45),         # por fuera un panda; por dentro: no hay grabación, un micrófono, internet y la IA para adultos
    normas=(27.45, 34.45),          # la hoja de normas; obedece
    mesa=(34.45, 45.50),            # siguen hablándole: 10, 20, 40; el papel entierra las normas; las olvida
    tienda=(45.50, 47.05),          # retirado
    calle=(47.05, 50.45),           # sigue en las casas
    regalo=(50.45, 53.15),          # regalos de Navidad
    silla=(53.15, 58.80))           # siéntate con él; vuelve al principio
