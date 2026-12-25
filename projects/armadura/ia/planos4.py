# La toma única: tomas (qué clip, a qué ritmo y dónde mira la cámara) y uniones (cómo se pasa de una a otra). Lo ejecuta seguido.py. Todo en fotogramas; un pulso de la música = 15.
# Golpes grandes: 45, 165 (el guante le toca el dedo), 225, 285, 345, 405, 465, 525, 585, 645 (casco). Luego la máscara se queda cerrada 2 s (Javi, 24-12): 705 (luz dentro), 735 (visera), 825 (despegue).
# Versión 4 (Javi, 25-12: sin cortes, que desaparezca al despegar y salga en la estratosfera): 844 ya no se le ve, 885 sale de las nubes y está el planeta, 945 se lanza, 1005 aterriza, 1035–1070 rótulo.
# Caras: en n6 (hasta el 44), n4 (hasta el 86) y n8 (17–57) aprieta los dientes; ahí la cámara va pegada al metal y su cara queda fuera de cuadro.
AV, CE, RO, GA = M2.AV, M2.CE, M2.RO, M2.GA
CH, GO, LU, FO = M2.CH, M2.GO, M2.LU, M2.FO
choque, metal = M2.choque, M2.metal
ESPERA = 45                                                 # fotogramas que se alarga la máscara cerrada respecto a la versión 2


class Barrido:
    """Un reflejo que recorre la visera a oscuras, de lado a lado: el casco arranca."""
    BANDA = [(338, 772), (372, 775), (420, 812), (480, 832), (540, 838), (600, 834), (660, 812), (717, 775), (744, 772), (738, 822), (640, 890), (540, 903), (455, 893), (342, 822)]

    def __init__(self, f0, f1, fuerza):
        self.f0, self.f1, self.fuerza, self.m = f0, f1, fuerza, None

    def __call__(self, im, k):
        if not self.f0 <= k <= self.f1:
            return im
        if self.m is None:                                  # solo el cristal: lo negro dentro de la banda
            m = np.zeros(im.shape[:2], np.uint8)
            cv2.fillPoly(m, [np.int32(self.BANDA)], 255)
            m = np.where(im.max(2) < 46, m, 0).astype(np.uint8)
            m = cv2.erode(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), np.ones((3, 3), np.uint8)).astype(np.float32) / 255
            self.m = cv2.GaussianBlur(m, (0, 0), 2.2)
        u = (k - self.f0) / (self.f1 - self.f0)
        xc = 300 + 500 * suave(u)
        x = np.arange(im.shape[1], dtype=np.float32) - xc
        g = np.exp(-(x / 26) ** 2) + .45 * np.exp(-np.abs(x) / 90) * (x < 0) + .30 * np.exp(-(x / 70) ** 2)          # cabeza brillante y estela detrás
        luz = self.m * g[None] * self.fuerza * min(1, 5 * u, 5 * (1 - u))
        luz = luz + .5 * cv2.GaussianBlur(luz, (0, 0), 14) + .35 * cv2.GaussianBlur(luz, (0, 0), 40)
        r = (im.astype(np.float32) / 255) ** 2.2 + luz[..., None] * np.float32([1.0, .93, .86])
        return (np.clip(r, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)


capas.Barrido = Barrido


class Tormenta:
    """Piezas y chispas de los primeros fotogramas de n4 (cuando estalla la tormenta), por detrás de él. puntos = (k de la toma, fotograma del clip); fuera = de qué k a qué k se van apagando."""
    def __init__(self, puntos, fuera):
        self.p, self.fuera, self.m = puntos, fuera, {}

    def tapa(self, q):
        j = int(np.clip(round(q / 4) * 4, 0, 44))
        if j not in self.m:                                 # su cuerpo en ese fotograma (con lo que lleva pegado) no cuenta
            import mate
            m = cv2.dilate(mate.lee('n4_p', j), np.ones((21, 21), np.uint8))
            self.m[j] = 1 - cv2.GaussianBlur(m, (0, 0), 5)[..., None]
        return self.m[j]

    def __call__(self, im, k):
        if not self.p[0][0] <= k <= self.p[-1][0]:
            return im
        q = float(np.interp(k, *zip(*self.p)))
        v, j = clip('n4_p.mp4'), int(q)
        z = v[j] if q - j < .1 else v[j + 1] if q - j > .9 else M2.medio(v[j], v[j + 1], q - j)
        g = self.tapa(q) * (1 - suave((k - self.fuera[0]) / (self.fuera[1] - self.fuera[0])))
        return np.maximum(im, (z * g + .5).astype(np.uint8))


capas.Tormenta = Tormenta

toma('d1', 'n1b_p.mp4', 0, 60, [(2, 62, 60)], [(0, 598, 800, 1.02), (60, 590, 800, 1.10)],
     son=[(0, GO, -5, .52), (0, AV + 'aire', -10, .55), (3, GA + 'onda', -13, .55), (17, AV + 'subida', -12, 1.75, 1.18), (45, GO, -2, .58), (45, AV + 'whoosh_largo', -5, .72), (45, LU, -8, .60), (46, AV + 'impacto', -8, .5)],
     golpes=[(45, 7)], capas=[('destello', 45 / FPS, 560, 930, 560, .30), ('ascuas', 1.9, 2.5, 26, 3)])

toma('d2', 'n2_p.mp4', 60, 165, [(0, 30, 28), (30, 66, 26, True), (66, 100, 24, True), (100, 118, 27)], [(0, 540, 960, 1.02), (60, 552, 925, 1.04), (78, 566, 890, 1.075), (105, 600, 800, 1.2)],
     son=[(0, AV + 'jet', -7, 1.05), (0, AV + 'whoosh_largo', -8, .80), (46, AV + 'jet', -7, 1.18, 2.38), (30, AV + 'whoosh', -11, .80), (45, AV + 'subida', -5, .98, 2.42), (62, AV + 'whoosh', -10, .95),
          (80, RO + 'servo', -12, 1.1), (95, AV + 'whoosh', -4, 1.15, .36)], vibra=(1.2, 5.0))

toma('d3', 'n3_p.mp4', 165, 225, [(0, 0, 5), (0, 1, 2), (1, 6, 3), (6, 20.4, 5), (20.4, 59, 30, True), (59, 72, 15)], [(0, 520, 930, 1.17, -2.2), (15, 525, 930, 1.12, -1.3), (45, 548, 930, 1.08, .7), (60, 540, 930, 1.10, 1.3)],
     son=[(0, AV + 'impacto', -2, .45), (0, GO, 0, .50), (0, AV + 'whoosh_largo', -8, .65), (5.5, RO + 'despiece', -5, 1.10), (5.5, CE + 'clunk', -4, .92), (5.5, GO, -5, .70)] + metal(15, -1, .78)
     + [(19, RO + 'monta', -8, 1.05), (23, AV + 'clic', -9, 1.0), (26, RO + 'servo', -11, .95), (28, GA + 'clic', -9, 1.12), (32, AV + 'clic', -9, 1.18), (37, CE + 'clunk', -2, .84), (37, AV + 'impacto', -9, .8),
        (41, GA + 'clic', -8, .9), (45, GA + 'cierre', -3, .80), (45, AV + 'impacto', -6, .72), (47, LU, -8, 1.05), (47, FO, -11, .90)],
     golpes=[(15, 14), (37, 4), (45, 7)], capas=choque(15, 545, 905, 70, 1.6, (0, -.5), 1.0, 520, .15))

# brazo derecho: la cámara corre por el brazo detrás de los golpes y, cuando ya está tranquilo, sube a la cara
toma('d6', 'n6_p.mp4', 225, 276, [(0, 1, 3), (1, 13, 12), (13, 23.5, 8), (23.5, 44, 14, True), (44, 54, 8, True), (54, 60, 6)],
     [(0, 392, 1210, 1.94), (15, 410, 1208, 1.92), (23, 505, 1205, 1.86), (32, 630, 1205, 1.78), (37, 650, 1175, 1.66), (46, 545, 860, 1.14), (51, 540, 850, 1.10)],
     son=metal(0, -1, .66) + [(8, AV + 'whoosh', -8, 1.15)] + metal(15, -2, .82) + [(17, AV + 'whoosh', -9, 1.0)] + metal(23, -2, .72)
     + [(28, RO + 'monta', -7, 1.0), (31, AV + 'clic', -9, 1.1), (34, GA + 'clic', -9, 1.2), (37, CE + 'clunk', -2, .88), (37, AV + 'impacto', -8, .85), (45, GA + 'cierre', -2, .82), (45, AV + 'impacto', -6, .72)],
     golpes=[(0, 13), (15, 9), (23, 11), (37, 5), (45, 6)], capas=choque(0, 330, 880, 60, 1.3, (-.4, -.5), 1.0, 420, .45) + choque(15, 352, 1215, 80, 1.4, (.2, -.3), 1.0, 460, .45)
     + choque(23, 585, 1200, 80, 1.4, (.5, -.3), 1.0, 460, .45) + choque(37, 770, 1130, 50, 1.0, (.4, -.6), .9, 300, .45))

toma('d5', 'n5_p.mp4', 276, 324, [(12, 0, 9), (0, 3, 3), (3, 20, 5), (20, 36, 7), (36, 46, 10), (46, 53, 5), (53, 62, 9)], [(0, 560, 1080, 1.05), (9, 560, 1080, 1.08), (24, 560, 1065, 1.26), (39, 560, 1090, 1.31), (48, 560, 1110, 1.34)],
     son=metal(9, -1, .66) + [(12, AV + 'whoosh_largo', -8, 1.05), (17, RO + 'despiece', -9, 1.0)] + metal(24, -1, .58)
     + [(29, RO + 'servo', -9, .90), (32, AV + 'clic', -8, .95), (35, GA + 'cierre', -4, .86), (39, LU, -4, .72), (39, AV + 'jet', -5, .92, .9), (39, GO, -5, .60)],
     golpes=[(9, 13), (24, 14), (35, 4), (39, 6)], capas=choque(9, 700, 1270, 110, 1.5, (0, -.2), 1.0, 520, .9) + choque(24, 440, 1090, 60, 1.3, (-.6, -.5), .8, 420, .6) + choque(24, 690, 1090, 60, 1.3, (.6, -.5), .8, 420, .6))

# sube con él por el pantalón negro, retrocede y ahí está entero, flotando: la tormenta de piezas le cae encima (345), rodillas, muslos (390) y hombros y caderas (405). Una sola toma, hacia delante.
# La tormenta sale de los primeros fotogramas del mismo clip, al revés, puestos por detrás de él (tiene la misma postura): así no hay que volver atrás en lo que ya lleva puesto.
toma('d4', 'n4_p.mp4', 324, 420, [(62, 68, 21, True), (68, 74.5, 15, True), (74.5, 80, 15, True), (80, 88, 15, True), (88, 106, 15, True), (106, 119, 15)],
     [(0, 525, 845, 2.80), (4, 525, 848, 2.76), (15, 540, 1195, 1.38), (21, 540, 1200, 1.36), (36, 505, 1230, 1.52), (51, 500, 1220, 1.70), (60, 528, 1190, 1.62), (66, 545, 1140, 1.46), (74, 545, 1000, 1.20), (81, 545, 900, 1.09), (96, 560, 880, 1.10)],
     son=[(9, AV + 'whoosh', -6, 1.15)] + metal(21, 0, .56) + [(21, GO, -2, .50), (24, CE + 'clunk', -6, 1.05), (27, CH, -8, 1.1), (30, CE + 'clunk', -8, .95)]
     + [(36, CE + 'clunk', -1, .92), (36, AV + 'impacto', -9, .85), (36, CH, -8, 1.0), (42, RO + 'servo', -11, .95), (46, CH, -10, 1.2), (51, CE + 'clunk', 0, .88), (51, AV + 'impacto', -8, .8), (53, RO + 'monta', -8, .90), (58, RO + 'servo', -10, .90)] + metal(66, -1, .60)
     + [(71, GA + 'cierre', -5, .85), (76, AV + 'whoosh', -6, 1.05, .3)] + metal(81, 0, .70) + [(81, CH, -3, .90)],
     golpes=[(21, 20), (36, 5), (51, 5), (66, 13), (71, 4), (81, 12)],
     capas=choque(21, 372, 1175, 90, 1.5, (-.4, -.6), 1.0, 520, .8) + choque(21, 610, 1190, 90, 1.5, (.5, -.5), 1.0, 520, .8) + choque(21, 745, 850, 70, 1.4, (.6, -.2), .9, 420, .6) + choque(21, 470, 960, 70, 1.4, (-.6, -.1), .9, 420, .6)
     + choque(36, 390, 1180, 50, 1.2, (-.3, -.6), 1.0, 380, .4) + choque(51, 600, 1190, 50, 1.1, (.4, -.6), 1.0, 320, .45) + choque(66, 600, 1040, 90, 1.2, (0, -.5), 1.0, 420, .8)
     + choque(81, 400, 470, 60, 1.2, (-.5, -.7), .9, 380, .6) + choque(81, 720, 470, 60, 1.2, (.5, -.7), .9, 380, .6) + choque(81, 700, 790, 50, 1.0, (.6, -.3), .9, 300, .5) + choque(81, 420, 790, 50, 1.0, (-.6, -.3), .9, 300, .5),
     extra=[('Tormenta', [(2, 44), (20, 21), (24, 13), (62, 0)], (44, 62))])

toma('v9', 'v9_p.mp4', 420, 495, [(18, 63, 45), (63, 73, 10), (73, 88, 5), (88, 96, 8), (96, 96, 7)], [(0, 515, 900, 1.05), (12, 535, 985, 1.10), (45, 540, 900, 1.17), (75, 552, 835, 1.24)],
     son=[(0, RO + 'servo', -10, .72), (4, AV + 'servo', -11, .80)] + [(6.5 + 2.35 * i, (AV if i % 2 else GA) + 'clic', -8 + .25 * i, .78 + .055 * i) for i in range(10)]
     + [(20, RO + 'despiece', -8, .80), (31, CE + 'clunk', 0, .95), (31, AV + 'impacto', -7, .85), (37, AV + 'whoosh', -9, .75)] + metal(45, 0, .58) + [(53, GA + 'cierre', -3, .78), (63, LU, -4, .78), (63, FO, -7, .72)],
     golpes=[(31, 4), (45, 14), (53, 6)], capas=choque(45, 540, 640, 80, 1.3, (0, -.8), 1.0, 480, .8) + choque(45, 540, 1050, 80, 1.3, (0, -.2), 1.0, 480, .7) + [('destello', 63.5 / FPS, 540, 900, 560, .5, (1.0, .97, .92))])

# pecho: pegada al metal hasta que la coraza se cierra (525); con la cara ya tranquila, sube a ella
toma('d8', 'n8_p.mp4', 495, 555, [(0, 3, 3), (3, 44.4, 27, True), (44.4, 74.4, 30)], [(0, 600, 1172, 1.72), (15, 605, 1172, 1.72), (30, 640, 1158, 1.68), (48, 622, 1205, 1.60), (60, 612, 1195, 1.52)],
     son=metal(0, -2, .80, False) + [(9, AV + 'whoosh', -8, .90), (15, CE + 'clunk', 0, .85), (15, AV + 'impacto', -7, .8), (15, CH, -10, 1.1), (18, RO + 'despiece', -8, .90), (20, AV + 'whoosh_largo', -6, 1.15)] + metal(30, 0, .54)
     + [(30, GO, -1, .48), (30, LU, -7, .85), (35, GA + 'cierre', -5, .90), (43, RO + 'monta', -8, .90), (48, CE + 'clunk', -1, .80), (50, AV + 'clic', -9, 1.0)],
     golpes=[(0, 8), (15, 4), (30, 20), (48, 3)], capas=choque(0, 630, 960, 60, 1.2, (.2, -.6), 1.0, 420, .6) + choque(30, 640, 960, 170, 1.8, (0, -.5), 1.0, 640, 1.0) + choque(30, 700, 1180, 60, 1.3, (.3, .1), 1.0, 360, .4))

toma('d10', 'n10_p.mp4', 555, 600, [(5, 20, 15), (20, 36, 15), (36, 46.5, 15, True)], [(0, 540, 830, 1.03), (15, 540, 825, 1.03), (45, 541, 812, 1.12)],
     son=[(4, RO + 'servo', -9, .9)] + metal(15, -2, .76, False) + [(15, GA + 'cierre', -5, .85), (18, RO + 'servo', -9, .78), (23, AV + 'whoosh', -7, .82)] + metal(30, 0, .60)
     + [(30, GO, -4, .55), (35, AV + 'clic', -8, .90), (38, GA + 'clic', -8, 1.0), (41, AV + 'clic', -9, 1.1)],
     golpes=[(15, 9), (30, 14)], capas=choque(15, 330, 830, 50, 1.1, (-.7, -.4), .8, 320, .5) + choque(15, 755, 830, 50, 1.1, (.7, -.4), .8, 320, .5) + choque(30, 330, 480, 60, 1.2, (-.6, -.6), .8, 380, .6) + choque(30, 750, 480, 60, 1.2, (.6, -.6), .8, 380, .6))

# se cierra (645) y se queda cerrada 2 s: la cámara se acerca despacio, se le encienden las líneas de la cara, un reflejo le recorre la visera… y entra
toma('d9', 'n9_p.mp4', 600, 693, [(14, 58.5, 45), (58.5, 60, 3), (60, 67, 45, True)], [(0, 541, 812, 1.14), (45, 541, 806, 1.36), (58, 541, 812, 1.41), (93, 541, 826, 1.74, .9)],
     son=[(3, RO + 'servo', -13, .60), (32, RO + 'servo', -4, .68), (33, AV + 'sube', -9, .85)] + metal(45, 0, .50) + [(45, GO, 0, .48), (45, GA + 'cierre', -3, .68), (50, GA + 'clic', -9, .80), (53, AV + 'clic', -10, .90), (54, 'quimica/vapor', -19, .62), (57, LU, -15, 1.25)]
     + [(60, GO, -14, .55), (64, GO, -18, .50), (75, GO, -12, .55), (79, GO, -16, .50), (90, GO, -9, .55), (72, RO + 'servo', -19, .55), (73, AV + 'brillo', -17, .85), (74, GA + 'onda', -22, .60)],
     golpes=[(45, 18)], extra=[('Barrido', 73, 88, .85)], capas=choque(45, 440, 1020, 45, 1.0, (-.6, -.3), .8, 380, .5) + choque(45, 645, 1020, 45, 1.0, (.6, -.3), .8, 380, .5))

toma('v11', 'dentro', 693, 735, [(0, 42, 42)], [(0, 540, 960, 1.03), (42, 540, 950, 1.07)],
     son=[(1, GO, -13, .50), (3, AV + 'clic', -11, .80), (8, GA + 'clic', -8, .75), (8, LU, -9, .75), (12, RO + 'zumbido', -7, .80), (13, AV + 'subida', -9, 1.55, 1.2), (12, FO, -6, .68), (26, AV + 'brillo', -14, .70)])

toma('d9b', 'n9_p.mp4', 735, 765, [(69, 96, 30, True)], [(8, 541, 800, 1.30), (16, 541, 798, 1.24), (30, 541, 795, 1.18)],
     son=[(0, FO, -3, .62), (0, AV + 'impacto', -1, .48), (0, LU, -5, .70), (0, GO, -4, .55), (14, RO + 'servo', -10, .65), (15, AV + 'subida', -8, 2.6, .62)],
     golpes=[(0, 8)], capas=[('ascuas', 0, 1.25, 30, 8)])

toma('d11', 'n11_p.mp4', 765, 845, [(0, 60, 74, True), (60, 86, 26)], [(0, 540, 960, 1.03, -.8), (30, 540, 940, 1.09, .2), (58, 540, 930, 1.15, .9), (64, 540, 955, 1.04, .2), (80, 540, 960, 1.04)], desde=-14,
     son=[(0, AV + 'jet', -3, .90, 2.5), (0, 'quimica/vapor', -6, .70), (0, AV + 'impacto', -3, .52), (0, GO, -4, .55), (34, RO + 'servo', -7, .62), (35, AV + 'subida', -5, 1.55, 1.04), (60, AV + 'impacto', 0, .40), (60, GO, 0, .45),
          (60, AV + 'jet', 0, .72, 2.2), (61, AV + 'whoosh_largo', -2, .68), (66, 'quimica/vapor', -7, .55)],
     golpes=[(0, 7), (60, 20), (64, 16), (69, 10)], capas=[('destello', 60 / FPS, 540, 1500, 700, .8, (1.0, .95, .88)), ('ascuas', 2.6, 3.4, 40, 11)])

# el vuelo por la estratosfera (845–1005) es un enlace: enlaces.Estratos

LETRAS = (59, 64, 67, 71, 76, 83, 88, 94)
toma('d13', 'n13_p.mp4', 976, 1105, [(0, 0, 3), (0, 17.6, 17), (17.6, 29, 9), (29, 43, 30, True), (43, 95, 52), (95, 95, 18)], [(0, 540, 960, 1.05), (29, 540, 960, 1.05), (36, 540, 955, 1.05), (59, 540, 940, 1.06), (129, 540, 905, 1.11)],
     son=[(0, AV + 'jet', -4, .95, .85), (20.5, CE + 'clunk', 0, .62), (23, CE + 'clunk', -1, .54), (21, 'robo_banco/hormigon', -2, .72), (29, AV + 'impacto', 0, .36), (29, GO, 0, .42), (29, 'robo_banco/hormigon', -1, .80),
          (29, 'robo_banco/rotura', -5, .72), (33, 'quimica/vapor', -8, .60), (38, AV + 'humo', -11, .80)]
     + [(f, GA + 'clic', -11, .90 + .05 * i) for i, f in enumerate(LETRAS)] + [(59, LU, -3, .95), (59, FO, -4, .80), (94, FO, 0, .66), (94, GO, -2, .60), (95, AV + 'brillo', -12, .80), (60, RO + 'zumbido', -13, .62)],
     golpes=[(21, 11), (29, 24), (34, 9), (94, 3)], capas=[('destello', 29 / FPS, 380, 1650, 520, .7), ('ascuas', 1.25, 5.4, 60, 21)],
     extra=[('Rotulo', 94, 80, 210, 1010, 490, .55), ('Chorro', [(13.6, 911, 1196, 912, 1240, 20, 0.7), (14.6, 911, 1186, 911, 1262, 20, 0.95), (15.6, 901, 1172, 912, 1300, 19, 0.8), (16.5, 898, 1160, 918, 1372, 16, 0.5), (17.5, 891, 1142, 928, 1455, 12, 0.2), (18.5, 885, 1115, 927, 1520, 10, 0)])])

# lo que se mira tan de cerca que hay que rehacerlo al doble (toma: de qué k a qué k); solo el metal: su cara no se toca
CERCA = {'d6': (0, 37), 'd8': (0, 42), 'd4': (30, 68), 'd5': (22, 46)}
CERCA_CLIP = [('n9_p.mp4', range(59, 69), (136, 92, 948, 1500))]                                       # y estos fotogramas del clip, porque ahí va muy despacio (la máscara cerrada)

# ---------- uniones ----------
union('d1', 'd2', 49, 69, (530, 870), (541, 843), 14.75, p=2.1, orden='A', wa=(.66, .90), wb=(.44, .70), borde=((300, 300, 300, 1), 1), silueta=(0, (0, 60, 1080, 1700)), techo=(900, 0))       # la cámara retrocede de golpe: él queda diminuto y el guante entra por delante
union('d2', 'd3', 159, 168, (700, 745), (520, 930), .30, p=2.0, orden='B', wa=(.575, .635), wb=(.56, .62), borde=(1, 260),
      blanco=dict(x=535, y=985, r=300, t=[(163.4, 0), (164.2, 1.5), (164.7, 2.2), (165.3, .9), (166.3, .16), (167.5, 0)]))        # se mete en su mano justo en el choque
# d3 → d6: baja el brazo y ya es el que le cuelga al lado (enlaces.Baja)
union('d6', 'd5', 271, 285, (540, 2520), (560, 1080), .55, p=2.3, borde=(200, 200))                                                           # cae por las piernas hasta los pies
union('d5', 'd4', 315, 329, (560, 269), (520, 1010), 1.9, p=1.9, orden='A', wa=(.80, .94), borde=((160, 260, 160, 1), (160, 160, 160, (640, 260))))                   # sube con él por el pantalón negro: las botas salen por abajo y ya es la otra toma
union('d4', 'v9', 407, 429, (545, 470), (540, 600), .485, p=1.6, borde=(1, (70, 1, 70, 300)), telon=(417, 423, 4.8, 'espinilla', 4), cortejo=(5, 9), techo=(0, 900))                    # le da la vuelta mientras se acerca: las piezas cruzan por delante y una tapa el paso de la cara a la espalda
union('v9', 'd8', 480, 497, (545, 600), (575, 780), .97, p=1.7, borde=(1, 1), telon=(485.5, 491.5, 5.6, 'pua', -46), cortejo=(12, 8))                    # sigue girando hasta el pecho
union('d8', 'd10', 545, 566, (562, 366), (540, 840), 1.22, p=1.5, borde=(1, 1), techo=(300, 0), telon=(550, 557.5, 6.2))                                       # cara con cara: una placa pasa rozando el objetivo y tapa el cambio
union('d10', 'd9', 591, 605, (541, 850), (541, 850), 1.0, p=1.6, wa=(.3, .7), wb=(.3, .7), borde=(1, 1))
union('d9', 'v11', 691, 698, (541, 863), (540, 930), .12, p=2.2, curva='entra', orden='B', wa=(.86, 1), wb=(.86, 1), borde=(1, 300), luz=[(691, 1), (694, .85), (695.5, .4), (696.7, 0), (698.5, 0)])   # entra por la ranura de la visera, a oscuras
union('v11', 'd9b', 729, 745, (540, 900), (541, 857), 8.3, p=2.0, orden='A', wa=(.29, .32), wb=(.27, .30), borde=(200, 1), luz=[(729, 1), (731.5, 1.8), (733, 5), (734.3, 14), (735.5, 5), (737.5, 1.9), (741, 1)],
      blanco=[(733.2, 0), (733.7, .9), (734.3, 1), (735.7, 0)])                                                # la visera se enciende y sale por ella
union('d9b', 'd11', 748, 769, (547, 800), (551, 222), 2.78, p=2.1, orden='A', wa=(.52, .80), wb=(.22, .50), borde=(240, 1), silueta=(0, (0, 200, 1080, 1920)), techo=(500, 700))                 # se aleja hasta verlo entero, suspendido
# lo que no va con una toma, en fotogramas del vídeo: la electricidad del toque, los barridos de cámara (con el pico en lo más rápido) y el viaje por la estratosfera (efectos.py)
AR = 'armadura/'
SILBIDOS += [(52, AV + 'whoosh_largo', -4, .80), (149, AR + 'arco', -4, 1.0), (165, AR + 'chispazo', 1, 1.0), (170.5, AR + 'restos', -4, 1.0),
             (213.5, AV + 'whoosh', -6, 1.0), (220.5, AV + 'whoosh', -7, 1.2), (273, AV + 'whoosh', -5, .95), (319, AV + 'whoosh_largo', -4, .95), (326, AV + 'whoosh_largo', -6, 1.1),
             (409, AV + 'whoosh', -10, 1.3), (412, AV + 'whoosh', -8, 1.1), (418.5, AV + 'whoosh', -3, .78), (424, AV + 'whoosh', -9, 1.2),
             (481.5, AV + 'whoosh', -9, 1.2), (487, AV + 'whoosh', -3, .85), (493.5, AV + 'whoosh', -11, 1.3),
             (550, AV + 'whoosh', -4, .88), (691, AV + 'whoosh', -4, 1.10), (751, AV + 'whoosh_largo', -5, .80), (829, AV + 'whoosh_largo', -3, .78),
             (850, AR + 'nubes', -2, 1.0), (885, AR + 'altura', -12, 1.0), (881, AR + 'estela', -2, 1.0), (904, AV + 'jet', -9, 1.0, 1.8), (943, AV + 'whoosh_largo', -4, .82), (954, AV + 'whoosh', -5, .80),
             (967, AR + 'roza', 1, 1.0), (979, AR + 'caida', -1, 1.0)]
M2.HUECOS[:] = [(165 / FPS - .10, 165 / FPS, 11), (885 / FPS - .07, 885 / FPS, 6), (1005 / FPS - .07, 1005 / FPS, 7)]           # un instante de aire antes de cada golpe grande

# ---------- enlaces con capas propias ----------
import enlaces
ENLACES += [enlaces.Toque(sys.modules[__name__]), enlaces.Baja(sys.modules[__name__]), enlaces.Estratos(sys.modules[__name__])]
