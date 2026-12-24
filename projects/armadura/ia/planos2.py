# Los planos de la versión 2, en orden. Lo ejecuta montaje2.py (ahí están T, choque, metal y plan). Entre corchetes, los fotogramas del vídeo que ocupa cada uno; c = fotograma del clip.
# Rejilla: un pulso = 15 fotogramas; compases en 45, 105, 165 (guante), 225, 285, 345, 405, 465, 525, 585, 645 (se cierra el casco); 660 luz; 690, 720; 780 despegue; 840; 900 aterriza; 930 rótulo.
F = 1 / FPS

# [0–60] levita, arqueado, y se endereza; estallido de luz a su espalda en 45
plan('d1', 'n1b_p.mp4', [T(2 * F, 62 * F, 60, (598, 790, 1.0, 1.10))],
     son=[(0, GO, -5, .52), (0, AV + 'aire', -10, .55), (3, GA + 'onda', -13, .55), (17, AV + 'subida', -12, 1.75, 1.18), (45, GO, -2, .58), (45, AV + 'whoosh_largo', -5, .72), (45, LU, -8, .60), (46, AV + 'impacto', -8, .5)],
     golpes=[(45, 7)], capas=[('destello', 45 / FPS, 560, 930, 520, .55), ('ascuas', 1.9, 2.5, 26, 3)])

# [60–165] la cámara persigue al guante hasta él: cada vez más deprisa, y el último tramo se le echa encima
plan('d2', 'n2_p.mp4', [T(0, 30 * F, 30), T(30 * F, 66 * F, 32, None, True), T(66 * F, 109 * F, 36, None, True), T(109 * F, 118 * F, 7, (600, 640, 1.0, 1.30))],
     son=[(0, AV + 'jet', -7, 1.05), (0, AV + 'whoosh_largo', -8, .80), (46, AV + 'jet', -7, 1.18, 2.38), (30, AV + 'whoosh', -11, .80), (45, AV + 'subida', -5, .98, 2.42), (62, AV + 'whoosh', -10, .95), (80, RO + 'servo', -12, 1.1),
          (95, AV + 'whoosh', -4, 1.15, .36)],
     extra=('Rafaga', 620, 590, 84, 104, .15, .010), vibra=(1.2, 5.0))

# [165–225] golpe del guante; segundo choque en 180; se cierra pieza a pieza; puño y luz en 217
plan('d3', 'n3_p.mp4', [T(0, 1 * F, 3, (520, 930, 1.05, 1.05)), T(1 * F, 6 * F, 5, (520, 930, 1.05, 1.045)), T(6 * F, 20.4 * F, 5, (520, 930, 1.045, 1.04)), T(20.4 * F, 67.4 * F, 47, (520, 930, 1.04, 1.0))],
     son=metal(0, 0, .60) + [(0, GO, 0, .50), (0, AV + 'whoosh_largo', -8, .65), (4, RO + 'despiece', -10, 1.10)] + metal(15, -1, .78)
     + [(20, RO + 'monta', -8, 1.05), (25, AV + 'clic', -9, 1.0), (28, RO + 'servo', -11, .95), (31, GA + 'clic', -9, 1.12), (35, AV + 'clic', -9, 1.18), (41, CE + 'clunk', -4, .84), (41, AV + 'impacto', -9, .8),
        (45, GA + 'clic', -8, .9), (52, GA + 'cierre', -4, .80), (52, AV + 'impacto', -7, .72), (54, LU, -8, 1.05), (54, FO, -11, .90)],
     golpes=[(0, 20), (15, 14), (41, 4), (52, 6)], capas=choque(0, 480, 950, 170, 1.9, (.3, -.6), 1.0, 520, .75) + choque(15, 545, 905, 70, 1.6, (0, -.5), 1.0, 520, .15))

# [225–276] brazo derecho: cuatro choques en cascada (225, 240, 248, 262) y el puño en 270
plan('d6', 'n6_p.mp4', [T(0, 1 * F, 3, (526, 760, 1.13, 1.13)), T(1 * F, 13 * F, 12, (526, 760, 1.13, 1.135)), T(13 * F, 23.5 * F, 8, (526, 760, 1.135, 1.14)), T(23.5 * F, 44 * F, 14, (526, 760, 1.14, 1.15)),
                        T(44 * F, 54 * F, 8, (530, 765, 1.15, 1.155)), T(54 * F, 60 * F, 6, (530, 765, 1.155, 1.16))],
     son=metal(0, -1, .66) + [(8, AV + 'whoosh', -8, 1.15)] + metal(15, -2, .82) + [(17, AV + 'whoosh', -9, 1.0)] + metal(23, -2, .72)
     + [(28, RO + 'monta', -7, 1.0), (31, AV + 'clic', -9, 1.1), (34, GA + 'clic', -9, 1.2), (37, CE + 'clunk', -3, .88), (37, AV + 'impacto', -8, .85), (45, GA + 'cierre', -3, .82), (45, AV + 'impacto', -7, .72)],
     golpes=[(0, 13), (15, 9), (23, 11), (37, 5), (45, 6)], capas=choque(0, 330, 880, 60, 1.3, (-.4, -.5), 1.0, 420, .45) + choque(15, 352, 1215, 80, 1.4, (.2, -.3), 1.0, 460, .45) + choque(23, 585, 1200, 80, 1.4, (.5, -.3), 1.0, 460, .45)
     + choque(37, 770, 1130, 50, 1.0, (.4, -.6), .9, 300, .45))

# [276–324] botas: las piezas entran (tramo al revés), chocan en 285, y más cerca se cierran las espinillas (300) y prenden los propulsores (315)
plan('d5', 'n5_p.mp4', [T(12 * F, 0, 9, (560, 1080, 1.0, 1.05)), T(0, 3 * F, 3, (560, 1080, 1.05, 1.05)), T(22 * F, 36 * F, 12, (560, 1060, 1.26, 1.29)), T(36 * F, 46 * F, 10, (560, 1080, 1.29, 1.31)),
                        T(46 * F, 53 * F, 5, (560, 1100, 1.31, 1.31)), T(53 * F, 62 * F, 9, (560, 1110, 1.31, 1.33))],
     son=[(0, AV + 'whoosh', -6, 1.05)] + metal(9, -1, .66) + [(12, AV + 'whoosh_largo', -8, 1.05), (17, RO + 'despiece', -9, 1.0)] + metal(24, -1, .58)
     + [(29, RO + 'servo', -9, .90), (32, AV + 'clic', -8, .95), (35, GA + 'cierre', -5, .86), (39, LU, -4, .72), (39, AV + 'jet', -5, .92, .9), (39, GO, -5, .60)],
     golpes=[(9, 13), (24, 14), (35, 4), (39, 6)], capas=choque(9, 700, 1270, 110, 1.5, (0, -.2), 1.0, 520, .9) + choque(24, 440, 1090, 60, 1.3, (-.6, -.5), .8, 420, .6) + choque(24, 690, 1090, 60, 1.3, (.6, -.5), .8, 420, .6))

# [324–420] la tormenta: todo viene hacia él y choca en 345 (al revés), piernas de cerca (muslos en 390) y cuerpo entero (hombros y caderas en 405)
plan('d4a', 'n4_p.mp4', [T(42 * F, 15 * F, 21, (560, 760, 1.0, 1.06)), T(15 * F, 0, 15, (560, 760, 1.06, 1.12))],
     son=[(0, AV + 'whoosh_largo', -5, .90), (9, AV + 'whoosh', -6, 1.15)] + metal(21, 0, .56) + [(21, GO, -2, .50), (25, CE + 'clunk', -6, 1.05), (26, CH, -8, 1.1), (29, CE + 'clunk', -7, .95), (32, CE + 'clunk', -7, 1.12), (31, AV + 'whoosh', -9, .9)],
     golpes=[(21, 20), (29, 6)], capas=choque(21, 440, 480, 80, 1.5, (-.5, -.6), .9, 480, .8) + choque(21, 690, 520, 80, 1.5, (.6, -.5), .9, 480, .8) + choque(21, 750, 850, 60, 1.4, (.6, 0), .9, 380, .6) + choque(21, 470, 960, 60, 1.4, (-.6, .1), .9, 380, .6))
plan('d4b', 'n4_p.mp4', [T(56 * F, 90 * F, 30, (560, 1240, 1.55, 1.62)), T(90 * F, 101 * F, 10, (560, 1200, 1.62, 1.66))],
     son=[(0, AV + 'whoosh', -8, .95), (6, CH, -8, 1.0), (9, CE + 'clunk', 0, .88), (9, AV + 'impacto', -8, .8), (12, CH, -10, 1.2), (15, RO + 'monta', -8, .90), (21, RO + 'servo', -10, .90)] + metal(30, -1, .60) + [(35, GA + 'cierre', -5, .85)],
     golpes=[(9, 5), (30, 13), (35, 4)], capas=choque(9, 420, 1130, 60, 1.1, (-.3, -.7), 1.0, 300, .5) + choque(30, 600, 1040, 90, 1.2, (0, -.5), 1.0, 420, .8))
plan('d4c', 'n4_p.mp4', [T(101 * F, 106 * F, 5, (560, 900, 1.12, 1.12)), T(106 * F, 119 * F, 15, (560, 900, 1.12, 1.06))],
     son=[(0, AV + 'whoosh', -6, 1.05, .3)] + metal(5, 0, .70) + [(5, CH, -3, .90), (12, RO + 'servo', -11, .70)],
     golpes=[(5, 12)], capas=choque(5, 400, 470, 60, 1.2, (-.5, -.7), .9, 380, .6) + choque(5, 720, 470, 60, 1.2, (.5, -.7), .9, 380, .6) + choque(5, 700, 790, 50, 1.0, (.6, -.3), .9, 300, .5) + choque(5, 420, 790, 50, 1.0, (-.6, -.3), .9, 300, .5))

# [420–488] espalda: las vértebras se cierran en cascada, encajan las placas (465 y 473) y se enciende la línea (483)
plan('v9', 'v9_p.mp4', [T(18 * F, 63 * F, 45, (540, 860, 1.0, 1.06)), T(63 * F, 73 * F, 10, (540, 860, 1.06, 1.07)), T(73 * F, 88 * F, 5, (540, 860, 1.07, 1.08)), T(88 * F, 96 * F, 8, (540, 860, 1.08, 1.09))],
     son=[(0, RO + 'servo', -10, .72), (4, AV + 'servo', -11, .80)] + [(6.5 + 2.35 * i, (AV if i % 2 else GA) + 'clic', -8 + .25 * i, .78 + .055 * i) for i in range(10)]
     + [(20, RO + 'despiece', -8, .80), (31, CE + 'clunk', 0, .95), (31, AV + 'impacto', -7, .85), (37, AV + 'whoosh', -9, .75)] + metal(45, 0, .58) + [(53, GA + 'cierre', -3, .78), (63, LU, -4, .78), (63, FO, -7, .72)],
     golpes=[(31, 4), (45, 14), (53, 6)], capas=choque(45, 540, 640, 80, 1.3, (0, -.8), 1.0, 480, .8) + choque(45, 540, 1050, 80, 1.3, (0, -.2), 1.0, 480, .7) + [('destello', 63.5 / FPS, 540, 900, 560, .5, (1.0, .97, .92))])

# [488–555] pecho: primer choque, llegan los hombros (505) y la coraza se cierra de golpe en 525
plan('d8', 'n8_p.mp4', [T(0, 3 * F, 3), T(10.4 * F, 44.4 * F, 34, None), T(44.4 * F, 74.4 * F, 30, None)],
     son=metal(0, -3, .80, False) + [(11, AV + 'whoosh', -8, .90), (17, CE + 'clunk', 0, .85), (17, AV + 'impacto', -7, .8), (17, CH, -10, 1.1), (22, RO + 'despiece', -8, .90), (27, AV + 'whoosh_largo', -6, 1.15)] + metal(37, 0, .54)
     + [(37, GO, -1, .48), (37, LU, -7, .85), (42, GA + 'cierre', -5, .90), (50, RO + 'monta', -8, .90), (55, CE + 'clunk', -1, .80), (57, AV + 'clic', -9, 1.0)],
     golpes=[(0, 8), (17, 4), (37, 20), (55, 3)], capas=choque(0, 630, 960, 60, 1.2, (.2, -.6), 1.0, 420, .6) + choque(37, 640, 960, 170, 1.8, (0, -.5), 1.0, 640, 1.1) + choque(37, 700, 1180, 60, 1.3, (.3, .1), 1.0, 360, .4))

# [555–600] casco: los costados se cierran en 570 y la corona cae en 585; la cara queda a la vista
plan('d10', 'n10_p.mp4', [T(5 * F, 20 * F, 15, (540, 820, 1.0, 1.02)), T(20 * F, 36 * F, 15, (540, 820, 1.02, 1.05)), T(36 * F, 46.5 * F, 15, (540, 820, 1.05, 1.08), True)],
     son=[(0, AV + 'whoosh', -7, 1.0), (4, RO + 'servo', -9, .9)] + metal(15, -2, .76, False) + [(15, GA + 'cierre', -5, .85), (18, RO + 'servo', -9, .78), (23, AV + 'whoosh', -7, .82)] + metal(30, 0, .60)
     + [(30, GO, -4, .55), (35, AV + 'clic', -8, .90), (38, GA + 'clic', -8, 1.0), (41, AV + 'clic', -9, 1.1)],
     golpes=[(15, 9), (30, 14)], capas=choque(15, 330, 830, 50, 1.1, (-.7, -.4), .8, 320, .5) + choque(15, 755, 830, 50, 1.1, (.7, -.4), .8, 320, .5) + choque(30, 330, 480, 60, 1.2, (-.6, -.6), .8, 380, .6) + choque(30, 750, 480, 60, 1.2, (.6, -.6), .8, 380, .6))

# [600–648] su cara de cerca; baja la placa y se cierra en 645
plan('d9', 'n9_p.mp4', [T(14 * F, 58.5 * F, 45, (541, 800, 1.26, 1.40)), T(58.5 * F, 60.5 * F, 3, (541, 800, 1.40, 1.41))],
     son=[(3, RO + 'servo', -13, .60), (32, RO + 'servo', -4, .68), (33, AV + 'sube', -9, .85)] + metal(45, 0, .50) + [(45, GO, 0, .48), (45, GA + 'cierre', -3, .68)],
     golpes=[(45, 18)], capas=choque(45, 440, 1020, 45, 1.0, (-.6, -.3), .8, 380, .5) + choque(45, 645, 1020, 45, 1.0, (.6, -.3), .8, 380, .5))

# [648–690] dentro: a oscuras, parpadea y se enciende en 660
plan('v11', 'dentro', [T(0, 0, 42)],
     son=[(.5, GO, -5, .55), (3, AV + 'clic', -9, .80), (5, GO, -9, .50), (8, GA + 'clic', -8, .75), (8, LU, -9, .75), (12, RO + 'zumbido', -7, .80), (13, AV + 'subida', -9, 1.55, 1.2), (12, FO, -6, .68), (26, AV + 'brillo', -14, .70)])

# [690–720] la visera se enciende: fogonazo y la cámara se acerca
plan('d9b', 'n9_p.mp4', [T(69 * F, 96 * F, 30, (541, 800, 1.30, 1.56), True)],
     son=[(0, FO, -3, .62), (0, AV + 'impacto', -1, .48), (0, LU, -5, .70), (0, GO, -4, .55), (14, RO + 'servo', -10, .65), (15, AV + 'subida', -8, 2.6, .62)],
     golpes=[(0, 8)], capas=[('destello', 0, 541, 830, 620, 1.5, (1.0, .97, .93)), ('ascuas', 0, 1.25, 30, 8)])

# [720–800] suspendido sobre cuatro chorros de luz, se encoge y sale disparado en 780
plan('d11', 'n11_p.mp4', [T(0, 60 * F, 60), T(60 * F, 80 * F, 20)],
     son=[(0, AV + 'jet', -3, .90, 2.5), (0, 'quimica/vapor', -6, .70), (0, AV + 'impacto', -3, .52), (0, GO, -4, .55), (34, RO + 'servo', -7, .62), (35, AV + 'subida', -5, 1.55, 1.04), (60, AV + 'impacto', 0, .40), (60, GO, 0, .45),
          (60, AV + 'jet', 0, .72, 2.2), (61, AV + 'whoosh_largo', -2, .68), (66, 'quimica/vapor', -7, .55)],
     golpes=[(0, 7), (60, 20), (64, 16), (69, 10)], capas=[('destello', 60 / FPS, 540, 1500, 700, .8, (1.0, .95, .88)), ('ascuas', 2.6, 3.4, 40, 11)])

# [800–871] vuela entre las nubes, gira sobre sí mismo y pasa rozando la cámara
plan('d12', 'n12_p.mp4', [T(0, 71 * F, 71)],
     son=[(0, AV + 'jet', -4, 1.10), (0, AV + 'whoosh_largo', -6, .90), (20, AV + 'whoosh_largo', -3, .74), (38, AV + 'whoosh', 0, .62), (44, AV + 'jet', -4, .82, 1.15), (50, AV + 'whoosh', 0, .80), (52, AV + 'whoosh_largo', -1, .85), (58, AV + 'jet', -3, .95, .55)],
     golpes=[(40, 5), (54, 4)], vibra=(1.0, 3.0), extra=('Borra', [(20, 612, 420, 14, 60), (22, 606, 428, 22, 72), (26, 592, 452, 34, 86), (30, 585, 480, 44, 92), (33, 580, 486, 92, 92), (37, 576, 490, 128, 100), (38, 582, 495, 128, 100)]))

# [871–1000] cae, puño al suelo en 900, el polvo se levanta despacio y kiria.ai se enciende letra a letra desde 930 (completo en 965)
LETRAS = (59, 64, 67, 71, 76, 83, 88, 94)
plan('d13', 'n13_p.mp4', [T(0, 29 * F, 29), T(29 * F, 43 * F, 30, (540, 0, 1.0, 1.02), True), T(43 * F, 95 * F, 52, (540, 0, 1.02, 1.06))], cola=18,
     son=[(0, AV + 'jet', -4, .95, .85), (3, AV + 'whoosh_largo', -3, .92), (18, CE + 'clunk', 0, .62), (22, CE + 'clunk', -1, .54), (22, 'robo_banco/hormigon', -2, .72), (29, AV + 'impacto', 0, .36), (29, GO, 0, .42), (29, 'robo_banco/hormigon', -1, .80),
          (29, 'robo_banco/rotura', -5, .72), (33, 'quimica/vapor', -8, .60), (38, AV + 'humo', -11, .80)]
     + [(f, GA + 'clic', -11, .90 + .05 * i) for i, f in enumerate(LETRAS)] + [(59, LU, -3, .95), (59, FO, -4, .80), (94, FO, 0, .66), (94, GO, -2, .60), (95, AV + 'brillo', -12, .80), (60, RO + 'zumbido', -13, .62)],
     golpes=[(18, 4), (22, 6), (29, 24), (34, 9), (94, 3)], capas=[('destello', 29 / FPS, 380, 1650, 520, .7), ('ascuas', 1.25, 5.4, 60, 21)], extra=[('Rotulo', 94, 80, 210, 1010, 490, .55), ('Chorro', [(11, 911, 1196, 912, 1240, 20, .7), (12, 911, 1186, 911, 1262, 20, .95), (13, 901, 1172, 912, 1300, 19, .8), (14, 898, 1160, 918, 1372, 16, .5), (15, 891, 1142, 928, 1455, 12, .2), (16, 885, 1115, 927, 1520, 10, 0)])])

HUECOS += [(165 / FPS - .10, 165 / FPS, 11), (900 / FPS - .07, 900 / FPS, 7)]
