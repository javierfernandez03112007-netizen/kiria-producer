"""Primera muestra en movimiento: el antebrazo en calidad final, con sonido."""
from monta import montar

A = 'avion/%s'
montar('muestra_antebrazo', [('v2_f.mp4', 0.0, 5.04, 1.0, -3)], [
    (0.05, 'robot_neuronas/servo', -13, 0.85),
    (0.45, 'robot_neuronas/despiece', -11, 0.95),
    (0.80, 'cerradura/clunk', -8, 0.80),
    (1.10, A % 'servo', -14, 0.80),
    (1.62, 'cerradura/clunk', -4, 0.90), (1.64, 'robot_neuronas/monta', -9, 1.0),
    (2.06, 'gafas/cierre', -6, 0.90), (2.08, A % 'impacto', -7, 0.80),
    (2.38, A % 'whoosh', -13, 1.10),
    (2.86, A % 'clic', -10, 1.10), (2.98, 'gafas/clic', -9, 1.00), (3.10, A % 'clic', -9, 1.22), (3.20, 'gafas/clic', -9, 1.15), (3.29, A % 'clic', -8, 0.95),
    (2.92, 'quimica/encendido', -17, 1.10),
    (3.36, 'robot_neuronas/monta', -7, 0.92),
    (3.75, 'robot_neuronas/servo', -11, 0.72),
    (4.52, 'cerradura/clunk', -4, 0.72), (4.54, A % 'impacto', -5, 0.62),
])
